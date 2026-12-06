/**
 * ice_palace_mind.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 意识空间 · 冰晶宫殿 (Mindscape · Crystal Ice Palace)
 *
 * 5阶段精制打磨：
 * 1. 精制：无垠镜面玄冰湖、雪瓷浮雕主步道、12根切面哥特冰晶柱廊与尖拱肋、中央冰晶宝座台、7枚记忆晶棱、远景七座山冰峰与水镜倒影、5大连通晶门精确落位
 * 2. 再精细化：7套专属程序化 CanvasTexture（雪瓷八芒星阵、雪瓷步道、罗马霜纹日晷、3幅冰镜门倒影画卷、双界前世棱镜、哥特冰雕浮纹、六芒星冰尘与浮空冰牌）、高空双冰晶星环吊灯与前景移轴冰棱微景深点缀
 * 3. 高质量化：4套自定义 GLSL ShaderMaterial（镜面玄冰湖含脚下冰莲追踪、内部星空冰穹、双层流动极光幕、立体时空静止霜波），全面接入三时段/五天气与雷电响应
 * 4. 创意化：双核创意演出（「冻结记忆晶棱·时停审视」7卷章飞跃放大+霜波冻场、「七座山极光交响」4乐章柱廊峰群级联晶鸣）+ 意识时停冰晷(0x/0.25x/1x) + 凝望前世棱镜(双色光束与槐叶光影) + 冰凌竖琴独奏
 * 5. 检查：所有 Geometry / Material / Texture 全部纳入 tracker 并在 dispose() 零泄漏释放
 * 终章精修增补：闭合古典冰晶竖琴骨架与九弦精密锚定、统一右侧柱廊与棱镜圣龛极光冰蓝/星辉紫清冽色温、
 *               重排 7 枚钻石棱线记忆晶棱至柱间开阔空隙并升级三层七峰流动 GLSL 极光幕帘
 */

export const SCENE_META = Object.freeze({
  id: 'ice_palace_mind',
  name: '意识空间 · 冰晶宫殿',
  walkBounds: { minX: -18, maxX: 18, minZ: -2.8, maxZ: 2.8 },
  camera: { height: 5.0, dist: 15.8, fov: 38, lookY: 2.7, minX: -11.5, maxX: 11.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['冻结记忆晶棱·时停审视', '七座山极光交响'],
});

/* ============================================================================
 * 常量与剧本数据：7 枚冻结记忆晶棱 & 4 套极光交响乐章 & 3 档时间流速
 * ============================================================================ */
const MEMORY_PRISMS_DATA = Object.freeze([
  {
    index: 1,
    chapter: '第一记忆 · 前世',
    title: '槐树窗畔与雨夜斑马线',
    color: 0xfb923c,
    emissive: 0xea580c,
    coreHex: '#ffedd5',
    shape: 'spireCluster',
    whisper: '【记忆晶棱 I · 琥珀暖橙】夕阳把教室窗外的槐树照得发亮，下一瞬却是冰凉的雨夜斑马线——正因记得告别，才格外珍惜如今的悠闲。',
  },
  {
    index: 2,
    chapter: '第二记忆 · 初生',
    title: '公爵府育婴室的银发初啼',
    color: 0xf9a8d4,
    emissive: 0xec4899,
    coreHex: '#fff1f2',
    shape: 'teardrop',
    whisper: '【记忆晶棱 II · 柔粉象牙】穿过轻纱摇篮的一缕晨光、银发初生时的温暖怀抱，维斯特利亚公爵府从此成了柔软的起点。',
  },
  {
    index: 3,
    chapter: '第三记忆 · 羁绊',
    title: '三姐妹的红茶与月季花园',
    color: 0xfbbf24,
    emissive: 0xd97706,
    coreHex: '#fef3c7',
    shape: 'chaliceSpire',
    whisper: '【记忆晶棱 III · 暖金绯红】花园白石喷泉旁飘散的伯爵红茶香、三姐妹并肩的笑声，是冰晶宫殿深处永不结霜的暖意。',
  },
  {
    index: 4,
    chapter: '第四记忆 · 启程',
    title: '圣阿斯拉冰系八座静室',
    color: 0x38bdf8,
    emissive: 0x0284c7,
    coreHex: '#e0f2fe',
    shape: 'frostObelisk',
    whisper: '【记忆晶棱 IV · 湛蓝冰晶】高耸尖窗斜落冬日清辉，八座静室里第一次凝成剔透的冰莲魔纹——冷静，是守护一切的利刃。',
  },
  {
    index: 5,
    chapter: '第五记忆 · 盛夜',
    title: '王都星辰祭的漫天祈愿灯',
    color: 0xc084fc,
    emissive: 0x9333ea,
    coreHex: '#f3e8ff',
    shape: 'starSpindle',
    whisper: '【记忆晶棱 V · 星辰紫金】千盏祈愿天灯顺着王都晚风升上星河，那一夜许下的愿望很朴素：愿珍视之人皆能平安长久。',
  },
  {
    index: 6,
    chapter: '第六记忆 · 远旅',
    title: '澄岚溪街与漂流草叶小船',
    color: 0x34d399,
    emissive: 0x059669,
    coreHex: '#d1fae5',
    shape: 'lotusDrop',
    whisper: '【记忆晶棱 VI · 翡翠青岚】澄岚水街的烟火肉饼香、霁馆庭院的清脆风铃，以及载着心事顺溪远去的翠绿草叶小船。',
  },
  {
    index: 7,
    chapter: '第七记忆 · 终章',
    title: '七座山极光下的自由之约',
    color: 0xe0f2fe,
    emissive: 0x7dd3fc,
    coreHex: '#ffffff',
    shape: 'royalCrownSpire',
    whisper: '【记忆晶棱 VII · 极光莹白】越过极北赫兰的漫天风雪与七座山峰，当极光铺满天穹之时，属于自己的悠闲人生才真正启航。',
  },
]);

const AURORA_MOVEMENTS = Object.freeze([
  {
    name: '第一乐章 · 极光翡翠与冰蓝',
    colorA: 0x2dd4bf,
    colorB: 0x38bdf8,
    pillarCol: 0x5eead4,
    pulseCol: 0x34d399,
    desc: '翡翠丝幕与冰蓝星潮席卷穹顶，十二柱冰脉与远方七座山峰齐声晶鸣！',
  },
  {
    name: '第二乐章 · 星辰绯紫与雪青',
    colorA: 0xc084fc,
    colorB: 0x60a5fa,
    pillarCol: 0xd8b4fe,
    pulseCol: 0xa855f7,
    desc: '绯紫星纱与雪青寒辉交错漫舞，整座意识殿堂化作浩瀚梦境星海！',
  },
  {
    name: '第三乐章 · 晨曦鎏金与玫瑰',
    colorA: 0xfbbf24,
    colorB: 0xf472b6,
    pillarCol: 0xfde68a,
    pulseCol: 0xf59e0b,
    desc: '破晓鎏金与蔷薇晨霞融进万年玄冰，极寒深处涌动起温柔的暖光交响！',
  },
  {
    name: '第四乐章 · 圣洁冰白与银辉',
    colorA: 0xf0f9ff,
    colorB: 0x93c5fd,
    pillarCol: 0xe0f2fe,
    pulseCol: 0xbae6fd,
    desc: '万籁归于空灵莹白，七座山峰与玄冰水镜映出纤尘不染的银色极光！',
  },
]);

const TIME_MODES = Object.freeze([
  {
    id: 'normal',
    label: '正常流动 (1.0x)',
    scale: 1.0,
    color: 0x60a5fa,
    sfx: 'wind',
    msg: '【意识时停冰晷 · 恢复流转】冰晶星尘重新轻盈飘舞，极光与记忆再度缓缓苏醒。',
  },
  {
    id: 'frozen',
    label: '绝对静止 (0.0x)',
    scale: 0.0,
    color: 0xe0f2fe,
    sfx: 'crystal',
    msg: '【意识时停冰晷 · 绝对静止】满殿星尘与极光骤然凝滞于刹那——万物停顿，唯有冷静的思绪澄澈如镜。',
  },
  {
    id: 'slow',
    label: '梦境慢流 (0.25x)',
    scale: 0.25,
    color: 0x818cf8,
    sfx: 'magic',
    msg: '【意识时停冰晷 · 梦境慢流】时间延展如琥珀丝绒，每一粒漂浮冰尘都清晰可辨。',
  },
]);

const PAST_LIFE_WHISPERS = Object.freeze([
  '【凝望前世棱镜 · Ⅰ】棱镜深处透出温热的橘色夕阳——课桌边缘晃动着窗外槐树叶的斑驳投影，粉笔灰在光束里静静沉浮。',
  '【凝望前世棱镜 · Ⅱ】潮湿的沥青气息混着夏末晚雨扑面而来，红蓝霓虹在湿滑的斑马线上拉出迷离的倒影，远处隐约传来电车叮当。',
  '【凝望前世棱镜 · Ⅲ】那一瞬刺目的白炽车灯被封存在冰棱最深处……如今伸手触碰，不再寒冷，只余跨越两世的轻声告别。',
]);

const HARP_MELODIES = Object.freeze([
  { sfx: 'chime', color: 0x7dd3fc, msg: '【冰凌竖琴 · 清霜摇篮曲】指尖轻拂透明冰弦，澄澈如雪水滴落玄冰的音阶在穹顶回荡。' },
  { sfx: 'crystal', color: 0xc4b5fd, msg: '【冰凌竖琴 · 星河变奏】七弦依次亮起微蓝颤光，周围星尘循着旋律聚拢旋舞。' },
  { sfx: 'magic', color: 0x5eead4, msg: '【冰凌竖琴 · 悠闲午后】极寒宫殿难得响起轻快悠然的华尔兹碎片，连风霜都柔和了几分。' },
]);

/* ============================================================================
 * 确定性伪随机数（保证每次载入构图 100% 稳定优雅）
 * ============================================================================ */
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ============================================================================
 * 专属程序化 CanvasTexture 工具组（全部登记 tracker.tex）
 * ============================================================================ */
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function registerCanvasTex(THREE, tracker, canvas, { repeat = false, rx = 1, ry = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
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
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 1. 雪瓷浮雕八芒星与星轨冰砖纹理 */
function createSnowPorcelainSigilTex(THREE, tracker) {
  const sz = 1024;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const cx = sz * 0.5;
  const cy = sz * 0.5;

  // 雪瓷珍珠底渐变
  const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, sz * 0.52);
  bg.addColorStop(0, '#f4fbff');
  bg.addColorStop(0.55, '#dceeff');
  bg.addColorStop(0.88, '#b9daf8');
  bg.addColorStop(1, '#8fbde8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sz, sz);

  // 细密雪瓷大理石晶脉
  const rng = makeRng(90421);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 36; i++) {
    ctx.beginPath();
    let x = rng() * sz;
    let y = rng() * sz;
    ctx.moveTo(x, y);
    for (let k = 0; k < 5; k++) {
      x += (rng() - 0.5) * 180;
      y += (rng() - 0.5) * 180;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // 同心银蓝星轨环
  const rings = [468, 438, 360, 344, 240, 142];
  rings.forEach((r, idx) => {
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(56, 152, 232, 0.72)' : 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = idx === 0 ? 5 : idx === 2 ? 3.5 : 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 外圈 24 刻度符文点
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const x1 = cx + Math.cos(a) * 438;
    const y1 = cy + Math.sin(a) * 438;
    const x2 = cx + Math.cos(a) * 468;
    const y2 = cy + Math.sin(a) * 468;
    ctx.strokeStyle = 'rgba(30, 110, 190, 0.7)';
    ctx.lineWidth = i % 3 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 400, cy + Math.sin(a) * 400, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 中央交错八芒冰星
  const drawStar = (pts, outerR, innerR, rot, fill, stroke) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < pts * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / pts;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.restore();
  };
  drawStar(8, 340, 128, 0, 'rgba(125, 211, 252, 0.24)', 'rgba(37, 134, 214, 0.85)');
  drawStar(8, 280, 96, Math.PI / 8, 'rgba(255, 255, 255, 0.35)', 'rgba(56, 189, 248, 0.92)');
  drawStar(6, 138, 56, 0, 'rgba(224, 242, 254, 0.72)', '#0284c7');

  return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 2. 雪瓷冰晶步道纹砖 */
function createIceWalkwayTex(THREE, tracker) {
  const w = 512;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#c8e4fb');
  grad.addColorStop(0.15, '#eaf6ff');
  grad.addColorStop(0.5, '#f7fcff');
  grad.addColorStop(0.85, '#eaf6ff');
  grad.addColorStop(1, '#c8e4fb');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 镶边冰蓝导光带
  ctx.fillStyle = 'rgba(56, 189, 248, 0.78)';
  ctx.fillRect(0, 22, w, 12);
  ctx.fillRect(0, h - 34, w, 12);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.fillRect(0, 38, w, 5);
  ctx.fillRect(0, h - 43, w, 5);

  // 菱形雪瓷地砖拼花与中心冰莲菱纹
  ctx.strokeStyle = 'rgba(96, 165, 250, 0.42)';
  ctx.lineWidth = 2.5;
  const step = 128;
  for (let x = 0; x <= w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 46);
    ctx.lineTo(x, h - 46);
    ctx.stroke();

    // 中轴菱形雕花
    const mx = x + step * 0.5;
    const my = h * 0.5;
    if (mx < w) {
      ctx.beginPath();
      ctx.moveTo(mx, my - 72);
      ctx.lineTo(mx + 44, my);
      ctx.lineTo(mx, my + 72);
      ctx.lineTo(mx - 44, my);
      ctx.closePath();
      ctx.fillStyle = 'rgba(186, 230, 253, 0.32)';
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(mx, my, 12, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.65)';
      ctx.fill();
    }
  }

  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 10, ry: 1, srgb: true });
}

/** 3. 意识时停冰晷 · 罗马数字星象盘面 */
function createSundialFaceTex(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const cx = sz * 0.5;
  const cy = sz * 0.5;

  const g = ctx.createRadialGradient(cx, cy, 18, cx, cy, sz * 0.5);
  g.addColorStop(0, '#0c2747');
  g.addColorStop(0.55, '#123d6b');
  g.addColorStop(0.86, '#26689e');
  g.addColorStop(1, '#7dd3fc');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, 240, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 184, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 112, 0, Math.PI * 2); ctx.stroke();

  const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * 210, cy + Math.sin(a) * 210);
    ctx.rotate(a + Math.PI * 0.5);
    ctx.fillText(romans[i], 0, 0);
    ctx.restore();

    ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 114, cy + Math.sin(a) * 114);
    ctx.lineTo(cx + Math.cos(a) * 182, cy + Math.sin(a) * 182);
    ctx.stroke();
  }

  // 中心六瓣冰莲
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(22, -46, 0, -96);
    ctx.quadraticCurveTo(-22, -46, 0, 0);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
    ctx.fill();
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 4. 左侧三座冰镜门 · 专属倒影画卷（ownroom / study / ice_class） */
function createMirrorPortalTex(THREE, tracker, kind) {
  const w = 512;
  const h = 768;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 基础水银冰镜梯度
  const g = ctx.createLinearGradient(0, 0, 0, h);
  if (kind === 'ownroom') {
    g.addColorStop(0, '#1e2752');
    g.addColorStop(0.45, '#434a85');
    g.addColorStop(0.8, '#93a8d8');
    g.addColorStop(1, '#dbeafe');
  } else if (kind === 'study') {
    g.addColorStop(0, '#2a1c17');
    g.addColorStop(0.45, '#6b4226');
    g.addColorStop(0.8, '#c78a4c');
    g.addColorStop(1, '#fde68a');
  } else {
    g.addColorStop(0, '#0c2d52');
    g.addColorStop(0.5, '#1d5fa3');
    g.addColorStop(0.82, '#60a5fa');
    g.addColorStop(1, '#e0f2fe');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 各场景具象倒影剪影
  if (kind === 'ownroom') {
    // 窗帘垂幔 + 月窗 + 梳妆镜剪影
    ctx.fillStyle = 'rgba(219, 234, 254, 0.42)';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.34, 108, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(25, 34, 72, 0.65)';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(150, 0); ctx.quadraticCurveTo(95, h * 0.45, 130, h); ctx.lineTo(0, h); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w, 0); ctx.lineTo(w - 150, 0); ctx.quadraticCurveTo(w - 95, h * 0.45, w - 130, h); ctx.lineTo(w, h); ctx.fill();
    // 星芒
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.arc(140 + ((i * 67) % 240), 110 + ((i * 53) % 260), 2.5 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'study') {
    // 挑高书架格栅 + 暖灯天球仪
    ctx.fillStyle = 'rgba(38, 22, 14, 0.55)';
    for (let row = 0; row < 6; row++) {
      ctx.fillRect(34, 96 + row * 98, w - 68, 14);
    }
    for (let col = 0; col < 3; col++) {
      ctx.fillRect(34 + col * 218, 96, 16, 610);
    }
    const lamp = ctx.createRadialGradient(w * 0.5, h * 0.48, 12, w * 0.5, h * 0.48, 150);
    lamp.addColorStop(0, 'rgba(255, 242, 194, 0.92)');
    lamp.addColorStop(1, 'rgba(255, 196, 92, 0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, w, h);
    // 天球仪圆环
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.54, 78, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.54, 78, 28, -0.35, 0, Math.PI * 2); ctx.stroke();
  } else {
    // 圣阿斯拉冰系教室尖窗 + 冰莲魔阵
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.8)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(110, h);
    ctx.lineTo(110, 240);
    ctx.quadraticCurveTo(w * 0.5, 42, w - 110, 240);
    ctx.lineTo(w - 110, h);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.46, 95, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.46, 56, 0, Math.PI * 2); ctx.stroke();
  }

  // 斜向冰镜高光带与外框霜花
  const sheen = ctx.createLinearGradient(0, 0, w, h);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
  sheen.addColorStop(0.32, 'rgba(255, 255, 255, 0.04)');
  sheen.addColorStop(0.46, 'rgba(224, 242, 254, 0.34)');
  sheen.addColorStop(0.62, 'rgba(255, 255, 255, 0.03)');
  sheen.addColorStop(1, 'rgba(125, 211, 252, 0.28)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 5. 前世棱镜 · 双界冷暖融合纹理（左冰霜蓝 / 右夕阳槐叶+雨夜霓虹） */
function createPastLifePrismTex(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

  // 左半极寒霜蓝
  const gLeft = ctx.createLinearGradient(0, 0, sz * 0.52, sz);
  gLeft.addColorStop(0, '#0ea5e9');
  gLeft.addColorStop(0.5, '#38bdf8');
  gLeft.addColorStop(1, '#e0f2fe');
  ctx.fillStyle = gLeft;
  ctx.fillRect(0, 0, sz * 0.52, sz);

  // 右半夕阳琥珀 + 雨夜红蓝霓虹
  const gRight = ctx.createLinearGradient(sz * 0.48, 0, sz, sz);
  gRight.addColorStop(0, '#f97316');
  gRight.addColorStop(0.42, '#fb923c');
  gRight.addColorStop(0.7, '#ec4899');
  gRight.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = gRight;
  ctx.fillRect(sz * 0.48, 0, sz * 0.52, sz);

  // 中缝能量光带
  const seam = ctx.createLinearGradient(sz * 0.42, 0, sz * 0.58, 0);
  seam.addColorStop(0, 'rgba(255,255,255,0)');
  seam.addColorStop(0.5, 'rgba(255,250,235,0.92)');
  seam.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = seam;
  ctx.fillRect(sz * 0.42, 0, sz * 0.16, sz);

  // 右侧斑马线与霓虹条纹暗示
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(sz * 0.58 + i * 32, sz * 0.68, 16, sz * 0.24);
  }
  ctx.fillStyle = 'rgba(255, 237, 213, 0.72)';
  ctx.beginPath();
  ctx.arc(sz * 0.74, sz * 0.26, 46, 0, Math.PI * 2);
  ctx.fill();

  // 左侧霜花晶棱线
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 10; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * 54);
    ctx.lineTo(sz * 0.48, i * 54 + 68);
    ctx.stroke();
  }

  return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 6. 哥特冰晶切面纹理 & 六芒星尘贴图 */
function createGothicIceReliefTex(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rng = makeRng(44109);

  const g = ctx.createLinearGradient(0, 0, sz, sz);
  g.addColorStop(0, '#c8ebff');
  g.addColorStop(0.5, '#eef8ff');
  g.addColorStop(1, '#9cd8fb');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);

  // 纵横哥特冰晶棱线与内部霜裂
  for (let i = 0; i < 42; i++) {
    const x1 = rng() * sz;
    const y1 = rng() * sz;
    const x2 = x1 + (rng() - 0.5) * 220;
    const y2 = y1 + (rng() - 0.5) * 220;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.52)' : 'rgba(56,189,248,0.28)';
    ctx.lineWidth = 1 + rng() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  for (let k = 0; k < 8; k++) {
    const x = (k / 8) * sz;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(x, 0, 10, sz);
  }

  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 1, ry: 2, srgb: true });
}

function createStarSparkleTex(THREE, tracker) {
  const sz = 128;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const cx = sz * 0.5;
  const cy = sz * 0.5;

  const rad = ctx.createRadialGradient(cx, cy, 2, cx, cy, sz * 0.48);
  rad.addColorStop(0, 'rgba(255,255,255,1)');
  rad.addColorStop(0.28, 'rgba(186,230,253,0.85)');
  rad.addColorStop(0.62, 'rgba(56,189,248,0.28)');
  rad.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, sz, sz);

  // 六芒星锐利光束
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(a) * 52, cy - Math.sin(a) * 52);
    ctx.lineTo(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52);
    ctx.stroke();
  }

  return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 7. 浮空冰雕铭文挂牌贴图（门楣与圣龛地标导视） */
function createIcePlaqueTex(THREE, tracker, title, sub, accentHex = '#7dd3fc') {
  const w = 512;
  const h = 160;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, 'rgba(8, 28, 56, 0.86)');
  bg.addColorStop(0.5, 'rgba(14, 48, 86, 0.92)');
  bg.addColorStop(1, 'rgba(8, 28, 56, 0.86)');
  ctx.fillStyle = bg;
  ctx.fillRect(6, 6, w - 12, h - 12);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16, 16, w - 32, h - 32);

  [[22, 22], [w - 22, 22], [22, h - 22], [w - 22, h - 22]].forEach(([px, py]) => {
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.moveTo(px, py - 8); ctx.lineTo(px + 8, py); ctx.lineTo(px, py + 8); ctx.lineTo(px - 8, py);
    ctx.closePath();
    ctx.fill();
  });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f0f9ff';
  ctx.font = 'bold 40px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText(title, w * 0.5, h * 0.42);

  ctx.fillStyle = accentHex;
  ctx.font = '600 22px Georgia, serif';
  ctx.fillText(sub, w * 0.5, h * 0.75);

  return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 8. 宝座专属程序化「皇家蓝菱格拉扣天鹅绒」漫反射 + 法线贴图组 */
function createTuftedRoyalVelvetTextures(THREE, tracker) {
  const sz = 512;
  const cells = 5;
  const cDiff = makeCanvas(sz, sz);
  const ctx = cDiff.getContext('2d');

  // 深邃皇家蓝丝绒基底
  ctx.fillStyle = '#1449c8';
  ctx.fillRect(0, 0, sz, sz);

  const step = sz / cells;
  // 菱格蓬松绒垫明暗立体填充
  for (let row = -1; row <= cells + 1; row++) {
    for (let col = -1; col <= cells + 1; col++) {
      const cx = (col + (row % 2 === 0 ? 0 : 0.5)) * step;
      const cy = row * step * 0.5;
      const rad = ctx.createRadialGradient(cx, cy - step * 0.06, 2, cx, cy, step * 0.54);
      rad.addColorStop(0.0, '#2c72ff');
      rad.addColorStop(0.45, '#1658eb');
      rad.addColorStop(0.84, '#0c3599');
      rad.addColorStop(1.0, '#072268');
      ctx.fillStyle = rad;
      ctx.beginPath();
      ctx.moveTo(cx, cy - step * 0.5);
      ctx.lineTo(cx + step * 0.5, cy);
      ctx.lineTo(cx, cy + step * 0.5);
      ctx.lineTo(cx - step * 0.5, cy);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 柔和深褶菱格压线
  ctx.strokeStyle = 'rgba(5, 22, 68, 0.72)';
  ctx.lineWidth = 3.2;
  for (let k = -cells; k <= cells * 2; k++) {
    ctx.beginPath();
    ctx.moveTo(k * step, 0);
    ctx.lineTo(k * step + sz, sz);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(k * step, 0);
    ctx.lineTo(k * step - sz, sz);
    ctx.stroke();
  }

  // 绒面极细金丝明线与香槟金拉扣圆钮
  for (let row = 0; row <= cells * 2; row++) {
    for (let col = 0; col <= cells; col++) {
      const bx = (col + (row % 2 === 0 ? 0.5 : 0)) * step;
      const by = row * step * 0.5;
      // 拉扣凹陷柔影
      const dimple = ctx.createRadialGradient(bx, by, 1, bx, by, 12);
      dimple.addColorStop(0, 'rgba(4, 16, 48, 0.85)');
      dimple.addColorStop(0.6, 'rgba(8, 28, 82, 0.35)');
      dimple.addColorStop(1, 'rgba(8, 28, 82, 0)');
      ctx.fillStyle = dimple;
      ctx.beginPath();
      ctx.arc(bx, by, 12, 0, Math.PI * 2);
      ctx.fill();

      // 香槟金镶钻拉扣钮
      ctx.fillStyle = '#f3dca0';
      ctx.beginPath();
      ctx.arc(bx, by, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff9e6';
      ctx.beginPath();
      ctx.arc(bx - 1.2, by - 1.2, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const map = registerCanvasTex(THREE, tracker, cDiff, { repeat: true, rx: 1, ry: 1, srgb: true });

  // 解析切线空间法线贴图（256x256 菱格圆鼓高度场导数，SwiftShader 下绒垫起伏极清晰）
  const nSz = 256;
  const cNorm = makeCanvas(nSz, nSz);
  const nCtx = cNorm.getContext('2d');
  if (nCtx && typeof nCtx.createImageData === 'function') {
    const img = nCtx.createImageData(nSz, nSz);
    const data = img.data;
    const strength = 0.52;
    for (let py = 0; py < nSz; py++) {
      const ny = py / nSz;
      for (let px = 0; px < nSz; px++) {
        const nx = px / nSz;
        let u = (nx + ny) * cells;
        let v = (nx - ny + 2.0) * cells;
        u = u - Math.floor(u);
        v = v - Math.floor(v);
        const su = Math.sin(u * Math.PI);
        const sv = Math.sin(v * Math.PI);
        const cu = Math.cos(u * Math.PI);
        const cv = Math.cos(v * Math.PI);
        const dhdu = Math.PI * cu * sv;
        const dhdv = Math.PI * su * cv;
        const dhdx = (dhdu + dhdv) * strength * 0.22;
        const dhdy = (dhdu - dhdv) * strength * 0.22;
        const invLen = 1.0 / Math.hypot(-dhdx, dhdy, 1.0);
        const idx = (py * nSz + px) * 4;
        data[idx]     = Math.round(((-dhdx * invLen) * 0.5 + 0.5) * 255);
        data[idx + 1] = Math.round(((dhdy * invLen) * 0.5 + 0.5) * 255);
        data[idx + 2] = Math.round(((1.0 * invLen) * 0.5 + 0.5) * 255);
        data[idx + 3] = 255;
      }
    }
    nCtx.putImageData(img, 0, 0);
  } else if (nCtx) {
    nCtx.fillStyle = '#8080ff';
    nCtx.fillRect(0, 0, nSz, nSz);
  }
  const normalMap = registerCanvasTex(THREE, tracker, cNorm, { repeat: true, rx: 1, ry: 1, srgb: false });
  return { map, normalMap };
}

/** 创建浮空铭牌网格 */
function createFloatingPlaque(THREE, tracker, title, sub, accentHex = '#7dd3fc', width = 2.05) {
  const tex = createIcePlaqueTex(THREE, tracker, title, sub, accentHex);
  const mat = tracker.mat(new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  }));
  const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width, width * 0.3125)), mat);
  return { mesh, mat };
}

/** 创建高空悬吊「多面体星霜吊灯」（晶莹星霜晶核 + 6 弯臂水晶灯盏 + 清透香槟金雕花环，零白框线、零额外 PointLight） */
function createIceHaloChandelier(THREE, tracker, worldTex, texLib) {
  const g = new THREE.Group();
  const pbrIce = texLib?.iceCrystal || null;
  const fallbackNorm = worldTex?.normals?.marble || null;

  const iceRingMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbce6ff,
    emissive: 0x0b4c80,
    emissiveIntensity: 0.24,
    normalMap: pbrIce?.normalMap || fallbackNorm || null,
    normalScale: new THREE.Vector2(0.36, 0.36),
    roughnessMap: pbrIce?.roughnessMap || null,
    roughness: 0.08,
    metalness: 0.10,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 0.65,
    transparent: true,
    opacity: 0.84,
  }));
  const goldFiligreeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf3dca0,
    metalness: 0.50,
    roughness: 0.28,
    emissive: 0x6b5320,
    emissiveIntensity: 0.28,
    envMapIntensity: 0.70,
  }));
  const royalAccentMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1658eb,
    emissive: 0x0c3499,
    emissiveIntensity: 0.36,
    roughness: 0.14,
    metalness: 0.22,
    clearcoat: 0.9,
  }));
  const glowGemMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe6f5ff,
    transparent: true,
    opacity: 0.80,
  }));

  // 1. 细长顺滑水晶悬杆与穹顶锁石花结（向上无缝连接四分肋拱穹顶）
  const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.040, 8.4, 12)), iceRingMat);
  stem.position.y = 4.2;
  g.add(stem);
  const knotGeo = tracker.geo(new THREE.OctahedronGeometry(0.125, 0));
  [1.15, 2.75, 4.45, 6.25, 7.85].forEach((ky, ki) => {
    const knot = new THREE.Mesh(knotGeo, ki % 2 === 0 ? iceRingMat : goldFiligreeMat);
    knot.scale.set(0.92, 1.35, 0.92);
    knot.position.y = ky;
    g.add(knot);
  });
  const canopyCrown = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.30, 0.11, 0.32, 16)), goldFiligreeMat);
  canopyCrown.position.y = 0.78;
  g.add(canopyCrown);

  // 2. 中心嵌套星霜水晶核心（洁净折光无白线框）
  const starCore = new THREE.Group();
  starCore.position.y = -0.18;
  const octGeo = tracker.geo(new THREE.OctahedronGeometry(0.56, 0));
  const octStar = new THREE.Mesh(octGeo, iceRingMat);
  octStar.scale.set(0.76, 1.34, 0.76);
  octStar.rotation.y = Math.PI * 0.25;

  const crossStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.46, 0)), iceRingMat);
  crossStar.scale.set(1.06, 0.78, 1.06);

  const heartCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), glowGemMat);
  heartCore.scale.set(0.85, 1.25, 0.85);
  starCore.add(octStar, crossStar, heartCore);
  g.add(starCore);

  // 3. 外层水晶皇冠环 + 香槟金双丝细环 + 6 支 Bézier 水晶卷臂星盏
  const outerCrown = new THREE.Group();
  const outerFacetRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.42, 0.056, 10, 36)), iceRingMat);
  outerFacetRing.rotation.x = Math.PI * 0.5;
  const outerGoldTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.44, 0.020, 8, 36)), goldFiligreeMat);
  outerGoldTop.rotation.x = Math.PI * 0.5;
  outerGoldTop.position.y = 0.058;
  const outerGoldBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.44, 0.020, 8, 36)), goldFiligreeMat);
  outerGoldBot.rotation.x = Math.PI * 0.5;
  outerGoldBot.position.y = -0.058;
  outerCrown.add(outerFacetRing, outerGoldTop, outerGoldBot);

  const podGeo = tracker.geo(new THREE.OctahedronGeometry(0.155, 0));
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.052, 0.66, 8));
  const candleStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.082, 0));
  const collarGeo = tracker.geo(new THREE.CylinderGeometry(0.13, 0.085, 0.08, 12));
  const armCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0.38, 0.14, 0),
    new THREE.Vector3(0.82, 0.38, 0),
    new THREE.Vector3(1.16, -0.16, 0),
    new THREE.Vector3(1.42, 0.0, 0)
  );
  const armGeo = tracker.geo(new THREE.TubeGeometry(armCurve, 16, 0.028, 8, false));

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const armHolder = new THREE.Group();
    armHolder.rotation.y = a;

    const armMesh = new THREE.Mesh(armGeo, iceRingMat);
    armHolder.add(armMesh);

    const collar = new THREE.Mesh(collarGeo, goldFiligreeMat);
    collar.position.set(1.42, 0.06, 0);
    const pod = new THREE.Mesh(podGeo, iceRingMat);
    pod.scale.set(0.82, 1.38, 0.82);
    pod.position.set(1.42, 0.22, 0);
    const candle = new THREE.Mesh(candleStarGeo, glowGemMat);
    candle.scale.set(0.68, 1.42, 0.68);
    candle.position.set(1.42, 0.24, 0);
    const drop = new THREE.Mesh(icicleGeo, iceRingMat);
    drop.rotation.x = Math.PI;
    drop.position.set(1.42, -0.40, 0);

    armHolder.add(collar, pod, candle, drop);
    outerCrown.add(armHolder);
  }
  g.add(outerCrown);

  // 4. 下层内敛星环廊 + 皇家蓝宝石环钮 + 底部水晶垂钻
  const innerCrown = new THREE.Group();
  innerCrown.position.y = -0.54;
  const innerFacetRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.86, 0.042, 10, 32)), iceRingMat);
  innerFacetRing.rotation.x = Math.PI * 0.5;
  const innerGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.86, 0.017, 8, 32)), goldFiligreeMat);
  innerGoldRing.rotation.x = Math.PI * 0.5;
  innerGoldRing.position.y = 0.042;
  innerCrown.add(innerFacetRing, innerGoldRing);

  const subDropGeo = tracker.geo(new THREE.ConeGeometry(0.046, 0.52, 8));
  const gemAccentGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const rx = Math.cos(a) * 0.86;
    const rz = Math.sin(a) * 0.86;
    const subDrop = new THREE.Mesh(subDropGeo, iceRingMat);
    subDrop.rotation.x = Math.PI;
    subDrop.position.set(rx, -0.30, rz);
    const blueGem = new THREE.Mesh(gemAccentGeo, royalAccentMat);
    blueGem.position.set(rx, 0.055, rz);
    innerCrown.add(subDrop, blueGem);
  }
  g.add(innerCrown);

  // 底部大型星霜垂钻与克制微光 Halo（严防高光过曝）
  const finialGeo = tracker.geo(new THREE.OctahedronGeometry(0.28, 0));
  const centerDrop = new THREE.Mesh(finialGeo, iceRingMat);
  centerDrop.scale.set(0.72, 1.95, 0.72);
  centerDrop.position.y = -1.16;

  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.y = -0.22;
  halo.scale.set(3.0, 3.0, 1);
  g.add(centerDrop, halo);

  return { group: g, iceRingMat, haloMat, starCore, outerCrown, innerCrown };
}

/* ============================================================================
 * 四大自定义 GLSL ShaderMaterial 构造器
 * ============================================================================ */

/** Shader A：内部冰晶星空穹顶（包裹全场景，支持昼夜三时段 + 极光余晖 + 闪电） */
function createIceStarryDome(THREE, tracker) {
  const geo = tracker.geo(new THREE.SphereGeometry(96, 48, 32));
  const mat = tracker.mat(new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uZenithColor: { value: new THREE.Color(0x040b1d) },
      uMidColor: { value: new THREE.Color(0x0b1f44) },
      uHorizonColor: { value: new THREE.Color(0x16396b) },
      uAuroraTint: { value: new THREE.Color(0x38bdf8) },
      uAuroraBoost: { value: 0.45 },
      uFlash: { value: 0 },
      uStarBright: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uZenithColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uAuroraTint;
      uniform float uAuroraBoost;
      uniform float uFlash;
      uniform float uStarBright;
      varying vec3 vDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      void main() {
        float h = clamp(vDir.y, -0.35, 1.0);
        float upperH = clamp(vDir.y, 0.0, 1.0);

        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.34, upperH));
        col = mix(col, uZenithColor, smoothstep(0.30, 0.86, upperH));

        // 地平线以下延伸深蓝湖底镜像底色，绝无黑洞断层
        if (h < 0.0) {
          col = mix(uHorizonColor * 0.72, uZenithColor * 0.55, smoothstep(0.0, -0.35, h));
        }

        // 倾斜银河星云带
        float galAxis = vDir.y * 0.78 + vDir.x * 0.46 - vDir.z * 0.25;
        float milky = exp(-galAxis * galAxis * 14.0) * smoothstep(-0.05, 0.35, vDir.y);
        float nebula = 0.5 + 0.5 * sin(vDir.x * 9.0 + vDir.z * 7.0) * cos(vDir.y * 11.0 - vDir.x * 6.0);
        col += mix(vec3(0.16, 0.30, 0.58), uAuroraTint, 0.42) * milky * (0.28 + 0.24 * nebula);

        // 极光映照穹顶柔和辉光（克制亮度防青白过曝）
        float horizonGlow = exp(-abs(vDir.y - 0.14) * 5.2) * (0.55 + 0.45 * sin(vDir.x * 3.2 + uTime * 0.25));
        col += uAuroraTint * horizonGlow * uAuroraBoost * 0.18;

        // 程序化双层闪烁星辰
        vec2 sphUv = vec2(atan(vDir.z, vDir.x) * 9.5, asin(clamp(vDir.y, -1.0, 1.0)) * 18.0);
        vec2 id1 = floor(sphUv * 3.2);
        vec2 lv1 = fract(sphUv * 3.2) - 0.5;
        float rnd1 = hash21(id1);
        if (rnd1 > 0.84 && vDir.y > -0.02) {
          float d = length(lv1);
          float tw = 0.55 + 0.45 * sin(uTime * (2.2 + rnd1 * 4.0) + rnd1 * 62.8);
          float star = smoothstep(0.16, 0.01, d) * tw * uStarBright;
          vec3 sCol = mix(vec3(0.78, 0.92, 1.0), vec3(1.0, 0.96, 0.86), fract(rnd1 * 17.3));
          col += sCol * star * 0.92;
        }

        vec2 id2 = floor(sphUv * 6.5 + 17.0);
        vec2 lv2 = fract(sphUv * 6.5 + 17.0) - 0.5;
        float rnd2 = hash21(id2);
        if (rnd2 > 0.89 && vDir.y > 0.04) {
          float d2 = length(lv2);
          float tw2 = 0.6 + 0.4 * cos(uTime * 3.5 + rnd2 * 40.0);
          col += vec3(0.75, 0.90, 1.0) * smoothstep(0.12, 0.01, d2) * tw2 * uStarBright * 0.60;
        }

        col += vec3(0.76, 0.90, 1.0) * uFlash * 0.28;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  return { mesh, mat };
}

/** Shader B：双层丝绸流动极光幕（Aurora Curtain Shader · 柔和丝纱不冲白远景画卷） */
function createAuroraCurtain(THREE, tracker, {
  radius = 40,
  arcAngle = Math.PI * 0.92,
  height = 18,
  yPos = 15.5,
  zOffset = -6,
  phaseOffset = 0,
  baseOpacity = 0.24,
} = {}) {
  const segX = 96;
  const segY = 20;
  const geo = tracker.geo(new THREE.PlaneGeometry(1, height, segX, segY));
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) + 0.5; // 0..1
    const y = pos.getY(i);
    const angle = (u - 0.5) * arcAngle;
    const rWave = radius + Math.sin(u * Math.PI * 3.0 + phaseOffset) * 3.4;
    const x = Math.sin(angle) * rWave;
    const z = -Math.cos(angle) * rWave + zOffset;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(0x2dd4bf) },
      uColorB: { value: new THREE.Color(0x38bdf8) },
      uOpacity: { value: baseOpacity },
      uPhase: { value: phaseOffset },
      uBoost: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPhase;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = sin(uv.x * 12.0 + uTime * 0.55 + uPhase) * 1.15
                   + cos(uv.x * 23.0 - uTime * 0.38 + uPhase * 1.7) * 0.55;
        p.z += sway * (0.35 + uv.y * 0.75);
        p.y += sin(uv.x * 8.0 - uTime * 0.42 + uPhase) * 0.7;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uOpacity;
      uniform float uPhase;
      uniform float uBoost;
      varying vec2 vUv;

      void main() {
        float x = vUv.x;
        float w1 = sin(x * 26.0 + uTime * 0.65 + uPhase) * 0.5 + 0.5;
        float w2 = sin(x * 54.0 - uTime * 0.92 + uPhase * 2.1 + sin(x * 11.0 + uTime * 0.3) * 2.2) * 0.5 + 0.5;
        float w3 = cos(x * 96.0 + uTime * 1.25 - vUv.y * 4.5 + sin(x * 19.0 - uTime * 0.4) * 1.8) * 0.5 + 0.5;
        float streaks = pow(sin(x * 138.0 + uTime * 0.85 + uPhase * 3.1) * 0.5 + 0.5, 3.0);
        float curtains = pow(w1 * 0.42 + w2 * 0.36 + w3 * 0.22, 1.45) + streaks * 0.16;

        float edgeBottom = smoothstep(0.0, 0.16, vUv.y);
        float edgeTop = smoothstep(1.0, 0.18, vUv.y);
        float brightRim = exp(-pow((vUv.y - 0.16) * 6.0, 2.0)) * 0.68;
        float upperVeil = exp(-pow((vUv.y - 0.52) * 3.4, 2.0)) * 0.28;

        float sideFade = smoothstep(0.0, 0.12, x) * smoothstep(1.0, 0.88, x);

        float gradMix = clamp(vUv.y * 1.15 + 0.22 * sin(x * 10.0 + uTime * 0.4), 0.0, 1.0);
        vec3 violetHighlight = vec3(0.58, 0.48, 0.94);
        vec3 col = mix(uColorA, uColorB, gradMix);
        col = mix(col, violetHighlight, smoothstep(0.58, 0.96, vUv.y) * 0.34);
        col += vec3(0.74, 0.90, 0.98) * (brightRim * 0.16 + streaks * 0.06);

        float alpha = (curtains * 0.72 + brightRim * 0.36 + upperVeil * w2) * edgeBottom * edgeTop * sideFade * uOpacity * min(uBoost, 1.45);
        gl_FragColor = vec4(col * (0.76 + 0.16 * min(uBoost, 1.4)), clamp(alpha, 0.0, 0.40));
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = yPos;
  mesh.renderOrder = 0;
  return { mesh, mat };
}

/** Shader C：无垠镜面玄冰湖地面着色器（含冰裂结晶、极光水镜倒影、主角脚下冰莲霜纹、时停波纹与前世冷暖投影） */
function createMirrorIceLake(THREE, tracker) {
  const geo = tracker.geo(new THREE.PlaneGeometry(88, 62, 1, 1));
  geo.rotateX(-Math.PI * 0.5);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uRealTime: { value: 0 },
      uPlayerPos: { value: new THREE.Vector2(0, 0.5) },
      uDeepColor: { value: new THREE.Color(0x06162b) },
      uShallowColor: { value: new THREE.Color(0x0e335c) },
      uAuroraColorA: { value: new THREE.Color(0x2dd4bf) },
      uAuroraColorB: { value: new THREE.Color(0x38bdf8) },
      uAuroraBoost: { value: 0.72 },
      uWaveOrigin: { value: new THREE.Vector2(0, 0) },
      uWaveRadius: { value: -5.0 },
      uWaveStrength: { value: 0.0 },
      uWaveColor: { value: new THREE.Color(0xbae6fd) },
      uPastGlow: { value: 0.35 },
      uSunFactor: { value: 0.0 },
      uDuskFactor: { value: 0.0 },
      uFlash: { value: 0.0 },
      uFogDensity: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uRealTime;
      uniform vec2 uPlayerPos;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uAuroraColorA;
      uniform vec3 uAuroraColorB;
      uniform float uAuroraBoost;
      uniform vec2 uWaveOrigin;
      uniform float uWaveRadius;
      uniform float uWaveStrength;
      uniform vec3 uWaveColor;
      uniform float uPastGlow;
      uniform float uSunFactor;
      uniform float uDuskFactor;
      uniform float uFlash;
      uniform float uFogDensity;

      varying vec3 vWorldPos;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      // 细密晶格 Voronoi 冰裂纹
      float iceCracks(vec2 p) {
        vec2 n = floor(p);
        vec2 f = fract(p);
        float md1 = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + 19.7));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md1) {
              md2 = md1;
              md1 = d;
            } else if (d < md2) {
              md2 = d;
            }
          }
        }
        float edge = sqrt(md2) - sqrt(md1);
        return 1.0 - smoothstep(0.015, 0.085, edge);
      }

      void main() {
        vec2 wp = vWorldPos.xz;
        float distFromCenter = length(wp * vec2(0.032, 0.045));

        // 1. 玄冰基础深浅琉璃渐变 + 昼夜微调
        vec3 baseDeep = mix(uDeepColor, vec3(0.11, 0.27, 0.46), uSunFactor * 0.55);
        baseDeep = mix(baseDeep, vec3(0.16, 0.14, 0.28), uDuskFactor * 0.45);
        vec3 baseShallow = mix(uShallowColor, vec3(0.32, 0.58, 0.80), uSunFactor * 0.55);
        baseShallow = mix(baseShallow, vec3(0.36, 0.26, 0.44), uDuskFactor * 0.45);
        vec3 col = mix(baseShallow, baseDeep, smoothstep(0.0, 1.35, distFromCenter));

        // 2. 双层玄冰结晶裂纹（近细远广）
        float crackFine = iceCracks(wp * 0.52);
        float crackWide = iceCracks(wp * 0.16 + 3.1);
        float crackVis = smoothstep(32.0, 4.0, length(wp));
        col += vec3(0.38, 0.72, 0.96) * (crackFine * 0.10 + crackWide * 0.15) * crackVis;

        // 3. 实时倒映头顶极光丝绸色带（洁净水镜微光，无伪穿底锥体）
        float aurBand1 = sin(wp.x * 0.19 + uTime * 0.55 + sin(wp.y * 0.14) * 2.1) * 0.5 + 0.5;
        float aurBand2 = cos(wp.x * 0.34 - uTime * 0.72 + wp.y * 0.18) * 0.5 + 0.5;
        float aurMask = pow(aurBand1 * 0.55 + aurBand2 * 0.45, 1.85) * (0.22 + 0.78 * smoothstep(8.0, -24.0, wp.y));
        vec3 aurRefl = mix(uAuroraColorA, uAuroraColorB, clamp(0.5 + 0.5 * sin(wp.x * 0.12 - uTime * 0.3), 0.0, 1.0));
        col += aurRefl * aurMask * (0.20 + 0.22 * uAuroraBoost);

        // 4. 冰湖微星点倒影
        vec2 starCell = floor(wp * 1.45);
        vec2 starLv = fract(wp * 1.45) - 0.5;
        float sr = hash21(starCell);
        if (sr > 0.92) {
          float tw = 0.5 + 0.5 * sin(uTime * 3.0 + sr * 40.0);
          col += vec3(0.78, 0.90, 1.0) * smoothstep(0.14, 0.02, length(starLv)) * tw * 0.36;
        }

        // 5. 玩家脚下实时绽放的六瓣「冰莲霜纹光环」（清雅克制不刺眼）
        vec2 dP = wp - uPlayerPos;
        float rP = length(dP);
        if (rP < 4.5) {
          float ang = atan(dP.y, dP.x) + uRealTime * 0.55;
          float lotus = 0.5 + 0.5 * cos(ang * 6.0);
          float petalRing = smoothstep(0.24, 0.0, abs(rP - (0.72 + lotus * 0.36)));
          float innerGlow = exp(-rP * rP * 1.35) * 0.24;
          float outerPulse = smoothstep(0.08, 0.0, abs(rP - fract(uRealTime * 0.45) * 2.8)) * (1.0 - rP / 2.8) * 0.30;
          col += vec3(0.55, 0.86, 0.98) * (petalRing * 0.30 + innerGlow + outerPulse);
        }

        // 6. 交互扩张霜波 / 极光共鸣环
        if (uWaveStrength > 0.01) {
          float rw = length(wp - uWaveOrigin);
          float ring = smoothstep(1.15, 0.0, abs(rw - uWaveRadius));
          float subRing = smoothstep(0.55, 0.0, abs(rw - (uWaveRadius - 1.6)));
          float hexPat = 0.65 + 0.35 * sin(atan(wp.y - uWaveOrigin.y, wp.x - uWaveOrigin.x) * 12.0 + uRealTime * 2.0);
          col += uWaveColor * (ring * 0.68 + subRing * 0.32) * hexPat * uWaveStrength;
        }

        // 7. 最右深处「前世棱镜」的清冽极光冰蓝与星辉紫水面倒影
        vec2 dPast = wp - vec2(17.5, -2.4);
        float rPast = length(dPast);
        float warmRefl = exp(-rPast * rPast * 0.055) * uPastGlow;
        vec3 pastCol = mix(vec3(0.28, 0.72, 1.0), vec3(0.58, 0.44, 0.98), smoothstep(-3.0, 2.0, dPast.y));
        col += pastCol * warmRefl * 0.42;

        // 8. 掠射菲涅尔清澈高光 + 闪电瞬亮 + 远景雾气融合 + 电影级高光压肩（绝不过曝冲白）
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - clamp(viewDir.y, 0.0, 1.0), 3.4);
        vec3 sheenTint = mix(vec3(0.42, 0.74, 0.96), uAuroraColorB, 0.35);
        col += sheenTint * fresnel * (0.14 + 0.08 * crackFine);

        col += vec3(0.52, 0.72, 0.92) * uFlash * 0.20;
        vec3 fogTint = mix(vec3(0.08, 0.18, 0.34), vec3(0.44, 0.58, 0.76), uSunFactor * 0.58 + uDuskFactor * 0.24);
        col = mix(col, fogTint, clamp(uFogDensity * 0.38 * smoothstep(4.0, 32.0, length(wp)), 0.0, 0.65));

        // 柔和电影压肩：保留深蓝玄冰镜面与极光色阶层次，严防高光冲失切面
        col = col / (vec3(1.0) + col * 0.42);

        // 深邃洁净冰湖半透明，呈现无垠镜面玄冰质感
        float alpha = mix(0.92, 0.84, smoothstep(-4.0, -24.0, wp.y));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -0.02, -4.0);
  mesh.renderOrder = 2;
  return { mesh, mat };
}

/** Shader D：时空静止立体霜波扩张球壳（创意亮点①核心特效） */
function createChronoFrostSphere(THREE, tracker) {
  const geo = tracker.geo(new THREE.SphereGeometry(1.0, 36, 24));
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0x7dd3fc) },
      uAlpha: { value: 0.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying vec3 vLocal;
      void main() {
        vLocal = normalize(position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uAlpha;
      uniform float uTime;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying vec3 vLocal;
      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewPos))), 2.2);
        float lattice = 0.55 + 0.45 * sin(vLocal.x * 24.0 + uTime * 3.0) * cos(vLocal.y * 24.0 - uTime * 2.5);
        float a = (fresnel * 0.95 + lattice * 0.22) * uAlpha;
        gl_FragColor = vec4(uColor * 1.35, clamp(a, 0.0, 0.92));
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  mesh.renderOrder = 6;
  return { mesh, mat };
}

/* ============================================================================
 * 精细几何构件工厂：冰晶哥特柱廊、七座山冰峰与镜像、记忆晶棱、冰镜门、前世圣龛
 * ============================================================================ */

/** 创建通透冰蓝自发光星霜晶簇（纯雪瓷冰底 + 7 支非对称切割六棱冰晶，零焦黑母岩！） */
function createLuminousIceCluster(THREE, tracker, worldTex, texLib, {
  scale = 1.0,
  color = 0xbae6fd,
  emissive = 0x1d8cf8,
} = {}) {
  const g = new THREE.Group();
  const sc = Math.max(0.12, scale);
  const pbrIce = texLib?.iceCrystal || null;

  const mat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color,
    emissive,
    emissiveIntensity: 0.44,
    normalMap: pbrIce?.normalMap || null,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: pbrIce?.roughnessMap || null,
    roughness: 0.07,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.86,
  }));

  const frostBedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdff2ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.20,
    roughness: 0.24,
    metalness: 0.06,
  }));

  const bed = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.28 * sc, 0.38 * sc, 0.14 * sc, 16)),
    frostBedMat
  );
  bed.position.y = 0.07 * sc;
  g.add(bed);

  const spires = [
    [0.0,   0.04,  0.0,   0.15, 0.96,  0.04, 0.15, -0.04],
    [-0.18, 0.03,  0.10,  0.11, 0.72,  0.16, 0.85,  0.22],
    [0.19,  0.03, -0.07,  0.12, 0.78, -0.14, 1.75, -0.20],
    [0.05,  0.02,  0.19,  0.095, 0.56, 0.26, 2.50,  0.06],
    [-0.12, 0.02, -0.17,  0.10, 0.60, -0.24, 3.25,  0.12],
    [0.20,  0.02,  0.14,  0.085, 0.44, 0.30, 4.15, -0.26],
    [-0.24, 0.02, -0.05,  0.08, 0.40, -0.15, 5.10,  0.34],
  ];
  for (let i = 0; i < spires.length; i++) {
    const [ox, oy, oz, r, h, rx, ry, rz] = spires[i];
    const shaftH = h * 0.68;
    const tipH = h * 0.32;
    const holder = new THREE.Group();
    holder.position.set(ox * sc, oy * sc, oz * sc);
    holder.rotation.set(rx, ry, rz);
    const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(r * 0.86 * sc, r * sc, shaftH * sc, 6)), mat);
    body.position.y = shaftH * 0.5 * sc;
    const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(r * 0.86 * sc, tipH * sc, 6)), mat);
    tip.position.y = (shaftH + tipH * 0.5) * sc;
    holder.add(body, tip);
    g.add(holder);
  }

  return { group: g, mat };
}

/** 创建单根晶莹哥特水晶簇柱（顺滑雪瓷单座柱础 + 1+4 晶莹冰柱 + 柔和冰脉微辉，彻底移除刺眼荧光管与白色竖线框） */
function createGothicIcePillar(THREE, tracker, H, worldTex, iceReliefTex, texLib, {
  height = 12.2,
  radius = 0.62,
  withIcicles = true,
  isBackRow = false,
} = {}) {
  const g = new THREE.Group();
  const pbrIce = texLib?.iceCrystal || null;
  const pbrMarble = texLib?.marble || null;
  const fallbackMarbleNorm = worldTex?.normals?.marble || null;
  const fallbackMarbleRough = worldTex?.roughness?.marble || null;

  // 顺滑雪瓷石材（严格移除 flatShading）
  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf4ff,
    normalMap: pbrMarble?.normalMap || fallbackMarbleNorm || null,
    normalScale: new THREE.Vector2(0.36, 0.36),
    roughnessMap: pbrMarble?.roughnessMap || fallbackMarbleRough || null,
    emissive: 0x8bbcf8,
    emissiveIntensity: 0.04,
    roughness: 0.28,
    metalness: 0.08,
    envMapIntensity: 0.58,
  }));

  const royalInlayMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1658eb,
    emissive: 0x0a2b78,
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.22,
    clearcoat: 0.9,
    envMapIntensity: 0.60,
  }));

  const goldTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf3dca0,
    metalness: 0.50,
    roughness: 0.28,
    emissive: 0x6b5320,
    emissiveIntensity: 0.28,
    envMapIntensity: 0.68,
  }));

  const iceBodyMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: isBackRow ? 0x8cccf8 : 0xb0e0ff,
    map: iceReliefTex,
    normalMap: pbrIce?.normalMap || fallbackMarbleNorm || null,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: pbrIce?.roughnessMap || null,
    emissive: 0x0a3c62,
    emissiveIntensity: 0.12,
    roughness: 0.10,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 0.88,
    envMapIntensity: 0.60,
    flatShading: true,
    transparent: true,
    opacity: isBackRow ? 0.64 : 0.74,
  }));

  // 柔和通透冰脉微辉（彻底取代刺眼白色荧光柱芯）
  const coreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x5eb8f8,
    transparent: true,
    opacity: 0.15,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  // 1. 唯一精雕顺滑 24 段车削雪瓷多阶柱础 + 皇家蓝/香槟金嵌边（彻底消除与 near.js 重叠穿模）
  const subPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.76, radius * 1.96, 0.22, 24)), porcelainMat);
  subPlinth.position.y = 0.11;
  const plinthTrim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.62, radius * 1.70, 0.08, 24)), royalInlayMat);
  plinthTrim.position.y = 0.26;

  const baseProfile = [
    new THREE.Vector2(radius * 1.56, 0.0),
    new THREE.Vector2(radius * 1.54, 0.10),
    new THREE.Vector2(radius * 1.32, 0.22),
    new THREE.Vector2(radius * 1.24, 0.34),
    new THREE.Vector2(radius * 1.34, 0.44),
    new THREE.Vector2(radius * 1.12, 0.56),
    new THREE.Vector2(radius * 0.96, 0.64),
  ];
  const moldedBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(baseProfile, 24)), porcelainMat);
  moldedBase.position.y = 0.30;
  const baseGoldCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(radius * 1.00, 0.032, 10, 28)), goldTrimMat);
  baseGoldCollar.rotation.x = Math.PI * 0.5;
  baseGoldCollar.position.y = 0.94;
  g.add(subPlinth, plinthTrim, moldedBase, baseGoldCollar);

  // 2. 中心晶莹六棱冰主柱身（彻底移除白色竖直 shaftEdges 线框！）
  const shaftBaseY = 0.94;
  const shaftGeo = tracker.geo(new THREE.CylinderGeometry(radius * 0.76, radius * 0.88, height, 6));
  const shaft = new THREE.Mesh(shaftGeo, iceBodyMat);
  shaft.position.y = shaftBaseY + height * 0.5;
  g.add(shaft);

  // 3. 四根对称「附晶柱」
  const satRadiusTop = radius * 0.23;
  const satRadiusBot = radius * 0.27;
  const satHeight = height * 0.965;
  const satGeo = tracker.geo(new THREE.CylinderGeometry(satRadiusTop, satRadiusBot, satHeight, 6));
  const satPlinthGeo = tracker.geo(new THREE.CylinderGeometry(radius * 0.34, radius * 0.40, 0.38, 16));
  const satTipGeo = tracker.geo(new THREE.ConeGeometry(satRadiusTop * 1.12, 0.46, 6));
  const satOffset = radius * 0.94;

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const sx = Math.cos(a) * satOffset;
    const sz = Math.sin(a) * satOffset;

    const satPlinth = new THREE.Mesh(satPlinthGeo, porcelainMat);
    satPlinth.position.set(sx, 0.50, sz);
    const satShaft = new THREE.Mesh(satGeo, iceBodyMat);
    satShaft.position.set(sx, shaftBaseY + satHeight * 0.5, sz);
    satShaft.rotation.y = a;
    const satCrownTip = new THREE.Mesh(satTipGeo, iceBodyMat);
    satCrownTip.position.set(sx, shaftBaseY + satHeight + 0.22, sz);
    satCrownTip.rotation.y = a;
    g.add(satPlinth, satShaft, satCrownTip);
  }

  // 束柱顺滑雪瓷冰晶环箍（annulets）
  const annuletGeo = tracker.geo(new THREE.CylinderGeometry(radius * 1.24, radius * 1.20, 0.16, 24));
  const annuletGoldGeo = tracker.geo(new THREE.TorusGeometry(radius * 1.24, 0.024, 8, 28));
  [0.34, 0.67].forEach((hf) => {
    const ay = shaftBaseY + height * hf;
    const ann = new THREE.Mesh(annuletGeo, porcelainMat);
    ann.position.y = ay;
    const ag = new THREE.Mesh(annuletGoldGeo, goldTrimMat);
    ag.rotation.x = Math.PI * 0.5;
    ag.position.y = ay + 0.08;
    g.add(ann, ag);
  });

  // 前排中段（y = 7.45）顺滑雪瓷哥特托座环，承接下层冰晶尖拱肋
  if (!isBackRow) {
    const midCorbel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.40, radius * 1.10, 0.34, 24)), porcelainMat);
    midCorbel.position.y = 7.38;
    const midCorbelTrim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.44, radius * 1.44, 0.06, 24)), royalInlayMat);
    midCorbelTrim.position.y = 7.56;
    const midCorbelGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(radius * 1.43, 0.022, 8, 28)), goldTrimMat);
    midCorbelGold.rotation.x = Math.PI * 0.5;
    midCorbelGold.position.y = 7.59;
    g.add(midCorbel, midCorbelTrim, midCorbelGold);
  }

  // 内嵌纤细柔光冰脉（微弱通透脉动，绝不呈刺眼荧光灯管）
  const core = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 0.12, radius * 0.15, height * 0.86, 12)), coreMat);
  core.position.y = shaftBaseY + height * 0.5;
  g.add(core);

  // 4. 顺滑雕花雪瓷柱头
  const capY = shaftBaseY + height;
  const neckGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(radius * 1.08, 0.032, 8, 28)), goldTrimMat);
  neckGold.rotation.x = Math.PI * 0.5;
  neckGold.position.y = capY + 0.02;

  const capProfile = [
    new THREE.Vector2(radius * 0.96, 0.0),
    new THREE.Vector2(radius * 1.04, 0.16),
    new THREE.Vector2(radius * 1.24, 0.42),
    new THREE.Vector2(radius * 1.56, 0.68),
    new THREE.Vector2(radius * 1.68, 0.80),
  ];
  const capitalBell = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(capProfile, 24)), iceBodyMat);
  capitalBell.position.y = capY + 0.06;

  const crocketGeo = tracker.geo(new THREE.OctahedronGeometry(radius * 0.28, 0));
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(crocketGeo, k % 2 === 0 ? porcelainMat : iceBodyMat);
    leaf.scale.set(0.65, 1.55, 0.48);
    leaf.position.set(Math.cos(a) * radius * 1.22, capY + 0.44, Math.sin(a) * radius * 1.22);
    leaf.rotation.set(Math.sin(a) * 0.36, -a, -Math.cos(a) * 0.36);
    g.add(leaf);
  }

  const abacusLower = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.82, radius * 1.58, 0.22, 24)), porcelainMat);
  abacusLower.position.y = capY + 0.92;
  const abacusTrim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.88, radius * 1.88, 0.07, 24)), royalInlayMat);
  abacusTrim.position.y = capY + 1.06;
  const abacusTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.94, radius * 1.82, 0.14, 24)), porcelainMat);
  abacusTop.position.y = capY + 1.15;
  g.add(neckGold, capitalBell, abacusLower, abacusTrim, abacusTop);

  const springY = capY + 1.18;

  // 柱中上部极柔光晕 Sprite
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0, capY - 1.2, 0.2);
  halo.scale.set(2.8, 4.2, 1);
  g.add(halo);

  // 柱脚洁净抬升的冰蓝自发光星霜晶簇（彻底取代发黑炭块母岩！）
  const c1 = createLuminousIceCluster(THREE, tracker, worldTex, texLib, {
    scale: isBackRow ? 0.72 : 0.88,
    color: 0xbfe9ff,
    emissive: 0x1d8cf8,
  });
  c1.group.position.set(radius * 1.38, 0.16, radius * 0.68);
  c1.group.rotation.y = 0.5;
  g.add(c1.group);

  const c2 = createLuminousIceCluster(THREE, tracker, worldTex, texLib, {
    scale: isBackRow ? 0.58 : 0.72,
    color: 0x93d8ff,
    emissive: 0x1658eb,
  });
  c2.group.position.set(-radius * 1.32, 0.16, -radius * 0.58);
  c2.group.rotation.y = -1.2;
  g.add(c2.group);

  // 柱头悬垂水晶冰凌吊饰
  if (withIcicles) {
    const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.082, 1.12, 6));
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
      const ic = new THREE.Mesh(icicleGeo, iceBodyMat);
      const lenScale = 0.62 + (k % 3) * 0.28;
      ic.scale.set(0.82, lenScale, 0.82);
      ic.rotation.x = Math.PI;
      ic.position.set(Math.cos(a) * radius * 1.48, capY + 0.02 - 0.34 * lenScale, Math.sin(a) * radius * 1.48);
      g.add(ic);
    }
  }

  return { group: g, coreMat, haloMat, iceBodyMat, clusterMats: [c1.mat, c2.mat], springY };
}

/** 创建 Bézier TubeGeometry 透明冰晶哥特尖肋拱（双段三次贝塞尔直起锐尖，纯水晶圣礼拜堂质感） */
function createBezierGothicRib(THREE, tracker, pA, pB, apexY, tubeR, iceMat, {
  radialSegs = 6,
  tubularSegs = 20,
  spineMat = null,
  goldMat = null,
  withKeystone = true,
  keystoneScale = 1.0,
} = {}) {
  const g = new THREE.Group();
  const horiz = Math.hypot(pB.x - pA.x, pB.z - pA.z);
  if (!Number.isFinite(horiz) || horiz < 0.08) return g;

  const midX = (pA.x + pB.x) * 0.5;
  const midZ = (pA.z + pB.z) * 0.5;
  const safeApexY = Math.max(apexY, Math.max(pA.y, pB.y) + 0.65);
  const pApex = new THREE.Vector3(midX, safeApexY, midZ);

  const buildHalf = (pStart) => {
    const dy = Math.max(0.55, safeApexY - pStart.y);
    const cp1 = new THREE.Vector3(
      THREE.MathUtils.lerp(pStart.x, midX, 0.14),
      pStart.y + dy * 0.66,
      THREE.MathUtils.lerp(pStart.z, midZ, 0.14)
    );
    const cp2 = new THREE.Vector3(
      THREE.MathUtils.lerp(pStart.x, midX, 0.62),
      pStart.y + dy * 0.96,
      THREE.MathUtils.lerp(pStart.z, midZ, 0.62)
    );
    const curve = new THREE.CubicBezierCurve3(pStart.clone(), cp1, cp2, pApex.clone());
    const ribMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(curve, tubularSegs, tubeR, radialSegs, false)),
      iceMat
    );
    g.add(ribMesh);

    if (spineMat) {
      const innerCurve = new THREE.CubicBezierCurve3(
        new THREE.Vector3(pStart.x, pStart.y - tubeR * 0.55, pStart.z),
        new THREE.Vector3(cp1.x, cp1.y - tubeR * 0.55, cp1.z),
        new THREE.Vector3(cp2.x, cp2.y - tubeR * 0.55, cp2.z),
        new THREE.Vector3(pApex.x, pApex.y - tubeR * 0.55, pApex.z)
      );
      const spineMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(innerCurve, Math.max(12, tubularSegs - 4), tubeR * 0.34, 5, false)),
        spineMat
      );
      g.add(spineMesh);
    }
  };

  buildHalf(pA);
  buildHalf(pB);

  if (withKeystone) {
    const boss = createVaultKeystoneBoss(THREE, tracker, iceMat, spineMat || iceMat, goldMat || iceMat, keystoneScale);
    boss.position.copy(pApex);
    g.add(boss);
  }
  return g;
}

/** 创建圣礼拜堂星霜穹顶锁石花结（切面八芒晶核 + 淡金雕环 + 垂尖） */
function createVaultKeystoneBoss(THREE, tracker, iceMat, spineMat, goldMat, scale = 1.0) {
  const b = new THREE.Group();
  const core = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.38 * scale, 0)), iceMat);
  core.scale.set(0.95, 1.38, 0.95);
  const cross = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.32 * scale, 0)), spineMat);
  cross.rotation.y = Math.PI * 0.25;
  cross.scale.set(1.25, 0.72, 1.25);
  const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42 * scale, 0.032 * scale, 6, 12)), goldMat);
  ring.rotation.x = Math.PI * 0.5;
  const drop = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.10 * scale, 0.48 * scale, 6)), iceMat);
  drop.rotation.x = Math.PI;
  drop.position.y = -0.44 * scale;
  b.add(core, cross, ring, drop);
  return b;
}

/** 创建四分肋拱水晶穹顶单跨（2 条对角交叉 Bézier 透明冰晶肋 + 穹顶脊肋 + 细雅半透明冰晶穹幕 + 中央星霜花结） */
function createQuadripartiteCrystalVaultBay(THREE, tracker, pFL, pFR, pBL, pBR, bossY, iceMat, spineMat, goldMat, webMat) {
  const bayGroup = new THREE.Group();

  const centerX = (pFL.x + pFR.x + pBL.x + pBR.x) * 0.25;
  const centerZ = (pFL.z + pFR.z + pBL.z + pBR.z) * 0.25;
  const maxSpringY = Math.max(pFL.y, pFR.y, pBL.y, pBR.y);
  const safeBossY = Math.max(bossY, maxSpringY + 1.85);
  const pBoss = new THREE.Vector3(centerX, safeBossY, centerZ);

  // 1. 两条对角交叉 Bézier 透明冰晶主肋（pFL -> pBoss -> pBR 与 pFR -> pBoss -> pBL）
  const diagA = createBezierGothicRib(THREE, tracker, pFL, pBR, safeBossY, 0.145, iceMat, {
    radialSegs: 6,
    tubularSegs: 22,
    spineMat,
    withKeystone: false,
  });
  const diagB = createBezierGothicRib(THREE, tracker, pFR, pBL, safeBossY, 0.145, iceMat, {
    radialSegs: 6,
    tubularSegs: 22,
    spineMat,
    withKeystone: false,
  });
  bayGroup.add(diagA, diagB);

  // 2. 四向脊肋（连接前后左右四边尖拱顶点至中央穹顶星霜花结）
  const frontApex = new THREE.Vector3((pFL.x + pFR.x) * 0.5, Math.max(pFL.y, pFR.y) + Math.abs(pFR.x - pFL.x) * 0.30, (pFL.z + pFR.z) * 0.5);
  const backApex = new THREE.Vector3((pBL.x + pBR.x) * 0.5, Math.max(pBL.y, pBR.y) + Math.abs(pBR.x - pBL.x) * 0.28, (pBL.z + pBR.z) * 0.5);
  const leftApex = new THREE.Vector3((pFL.x + pBL.x) * 0.5, Math.max(pFL.y, pBL.y) + 2.15, (pFL.z + pBL.z) * 0.5);
  const rightApex = new THREE.Vector3((pFR.x + pBR.x) * 0.5, Math.max(pFR.y, pBR.y) + 2.15, (pFR.z + pBR.z) * 0.5);

  const ridgePairs = [
    [frontApex, backApex],
    [leftApex, rightApex],
  ];
  ridgePairs.forEach(([rA, rB]) => {
    const rLen = rA.distanceTo(rB);
    if (rLen > 0.2) {
      const rCurve = new THREE.QuadraticBezierCurve3(
        rA.clone(),
        new THREE.Vector3(centerX, safeBossY + 0.18, centerZ),
        rB.clone()
      );
      const ridgeMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(rCurve, 18, 0.088, 6, false)),
        iceMat
      );
      bayGroup.add(ridgeMesh);
    }
  });

  // 3. 中央四分肋拱星霜锁石花结
  const boss = createVaultKeystoneBoss(THREE, tracker, iceMat, spineMat, goldMat, 1.32);
  boss.position.copy(pBoss);
  bayGroup.add(boss);

  // 4. 极轻盈半透明冰晶穹幕轻瓣（4 片折面穹顶冰幕，保留天空与极光通透度，凸显圣礼拜堂玻璃穹顶折射感）
  if (webMat) {
    const webPos = [];
    const pushTri = (a, b, c) => {
      webPos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    };
    pushTri(pFL, frontApex, pBoss);
    pushTri(frontApex, pFR, pBoss);
    pushTri(pFR, rightApex, pBoss);
    pushTri(rightApex, pBR, pBoss);
    pushTri(pBR, backApex, pBoss);
    pushTri(backApex, pBL, pBoss);
    pushTri(pBL, leftApex, pBoss);
    pushTri(leftApex, pFL, pBoss);
    const webGeo = tracker.geo(new THREE.BufferGeometry());
    webGeo.setAttribute('position', new THREE.Float32BufferAttribute(webPos, 3));
    webGeo.computeVertexNormals();
    const webMesh = new THREE.Mesh(webGeo, webMat);
    bayGroup.add(webMesh);
  }

  return { group: bayGroup, boss };
}

/** 创建远方「七座山」极光共鸣星辉信标（彻底移除遮挡 ice_palace_mind_far.webp 的巨型五棱锥与水下倒立锥体） */
function createSevenMountainsWithReflection(THREE, tracker, worldTex) {
  const group = new THREE.Group();
  const peakSpecs = [
    { x: -32.0, z: -40.0, y: 11.2, s: 5.2 },
    { x: -21.5, z: -41.0, y: 13.6, s: 5.8 },
    { x: -11.0, z: -42.0, y: 15.8, s: 6.4 },
    { x: 0.2,   z: -43.5, y: 18.8, s: 7.4 }, // 中央最高主峰圣殿尖顶星辉
    { x: 11.2,  z: -42.0, y: 15.8, s: 6.4 },
    { x: 21.8,  z: -41.0, y: 13.4, s: 5.8 },
    { x: 32.2,  z: -40.0, y: 11.0, s: 5.2 },
  ];

  const peaks = [];
  peakSpecs.forEach((spec, idx) => {
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.055,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(spec.x, spec.y, spec.z);
    halo.scale.set(spec.s, spec.s, 1);
    halo.renderOrder = -3;
    group.add(halo);

    peaks.push({
      idx,
      x: spec.x,
      distFromCenter: Math.abs(idx - 3),
      haloMat,
      baseH: spec.y,
    });
  });

  return { group, peaks };
}

/** 构造精致修长非对称双尖切割水晶簇子构件（彻底取代 D12/D20 与六棱汽水罐） */
function buildCrystalSpireUnit(THREE, tracker, radius, botH, midH, topH, sides = 6) {
  const profile = [
    new THREE.Vector2(0.001, -botH - midH * 0.5),
    new THREE.Vector2(radius * 0.82, -midH * 0.5),
    new THREE.Vector2(radius, 0.0),
    new THREE.Vector2(radius * 0.88, midH * 0.5),
    new THREE.Vector2(0.001, topH + midH * 0.5),
  ];
  return tracker.geo(new THREE.LatheGeometry(profile, sides));
}

/** 构造优雅水滴形切割宝石几何（LatheGeometry 纤长梨形切面） */
function buildCrystalTeardropGeo(THREE, tracker, maxR, totalH, radialSegs = 12) {
  const pts = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = (t - 0.45) * totalH;
    // 底部丰盈圆润，向上优雅收束为尖顶水滴
    const r = t <= 0.001 || t >= 0.999
      ? 0.001
      : maxR * Math.sin(Math.pow(t, 0.72) * Math.PI) * (1.0 - t * 0.38);
    pts.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  return tracker.geo(new THREE.LatheGeometry(pts, radialSegs));
}

/** 创建 7 枚纤雅修长、造型各异的「冻结记忆晶棱圣遗物」（整体缩窄精雕 30%，零白线笼、香槟金游丝星轨） */
function createMemoryPrismMesh(THREE, tracker, worldTex, spec) {
  const g = new THREE.Group();

  const shellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: spec.color,
    emissive: spec.emissive,
    emissiveIntensity: 0.40,
    roughness: 0.05,
    metalness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 0.95,
    iridescence: 0.76,
    iridescenceIOR: 1.42,
    transparent: true,
    opacity: 0.84,
    flatShading: spec.shape !== 'teardrop' && spec.shape !== 'lotusDrop',
  }));

  const filigreeGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf3dca0,
    metalness: 0.50,
    roughness: 0.28,
    emissive: 0x6b5320,
    emissiveIntensity: 0.28,
  }));

  const crystalGroup = new THREE.Group();

  if (spec.shape === 'spireCluster') {
    // Ⅰ 琥珀非对称三棱晶簇
    const main = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.21, 0.34, 0.34, 0.44, 6), shellMat);
    const s1 = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.12, 0.20, 0.22, 0.30, 6), shellMat);
    s1.position.set(-0.18, -0.06, 0.07);
    s1.rotation.set(0.14, 0.4, 0.28);
    const s2 = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.11, 0.18, 0.20, 0.26, 6), shellMat);
    s2.position.set(0.17, 0.04, -0.08);
    s2.rotation.set(-0.16, 1.2, -0.24);
    const s3 = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.085, 0.14, 0.16, 0.22, 5), shellMat);
    s3.position.set(0.05, -0.14, 0.16);
    s3.rotation.set(0.28, 2.2, -0.12);
    crystalGroup.add(main, s1, s2, s3);
  } else if (spec.shape === 'teardrop') {
    // Ⅱ 柔粉象牙皇家水滴泪晶 + 香槟金细颈冠
    const drop = new THREE.Mesh(buildCrystalTeardropGeo(THREE, tracker, 0.27, 1.04, 14), shellMat);
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.13, 0.015, 8, 24)), filigreeGoldMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 0.26;
    const dew = new THREE.Mesh(buildCrystalTeardropGeo(THREE, tracker, 0.075, 0.26, 10), shellMat);
    dew.position.y = -0.64;
    crystalGroup.add(drop, collar, dew);
  } else if (spec.shape === 'chaliceSpire') {
    // Ⅲ 暖金绯红双尖菱晶 + 四瓣环抱水晶羽萼
    const main = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.20, 0.36, 0.32, 0.44, 6), shellMat);
    crystalGroup.add(main);
    const finGeo = buildCrystalSpireUnit(THREE, tracker, 0.085, 0.14, 0.18, 0.26, 5);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.3;
      const fin = new THREE.Mesh(finGeo, shellMat);
      fin.position.set(Math.cos(a) * 0.19, -0.05 + (k % 2) * 0.08, Math.sin(a) * 0.19);
      fin.rotation.set(Math.sin(a) * 0.32, -a, -Math.cos(a) * 0.32);
      crystalGroup.add(fin);
    }
  } else if (spec.shape === 'frostObelisk') {
    // Ⅳ 湛蓝非对称冰川细棱针簇（彻底取代六棱汽水罐！）
    const spear = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.18, 0.36, 0.44, 0.48, 6), shellMat);
    const wingL = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.10, 0.22, 0.26, 0.34, 6), shellMat);
    wingL.position.set(-0.17, 0.06, 0.04);
    wingL.rotation.set(0.08, 0.5, 0.19);
    const wingR = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.095, 0.20, 0.24, 0.30, 6), shellMat);
    wingR.position.set(0.16, -0.08, -0.06);
    wingR.rotation.set(-0.12, 1.4, -0.22);
    const belt = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.013, 8, 24)), filigreeGoldMat);
    belt.rotation.set(Math.PI * 0.5 + 0.16, 0, 0.12);
    crystalGroup.add(spear, wingL, wingR, belt);
  } else if (spec.shape === 'starSpindle') {
    // Ⅴ 星辰紫金纤细纺锤星晶 + 十字晶翼（彻底取代正二十面体骰子！）
    const spindle = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.22, 0.42, 0.24, 0.46, 8), shellMat);
    const wingGeo = buildCrystalSpireUnit(THREE, tracker, 0.09, 0.18, 0.16, 0.24, 4);
    const wA = new THREE.Mesh(wingGeo, shellMat);
    wA.rotation.z = Math.PI * 0.42;
    wA.position.set(0.18, 0.02, 0);
    const wB = new THREE.Mesh(wingGeo, shellMat);
    wB.rotation.z = -Math.PI * 0.42;
    wB.position.set(-0.18, -0.02, 0);
    const crownBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.012, 8, 24)), filigreeGoldMat);
    crownBand.rotation.x = Math.PI * 0.5;
    crystalGroup.add(spindle, wA, wB, crownBand);
  } else if (spec.shape === 'lotusDrop') {
    // Ⅵ 翡翠青岚纤长水滴 + 三叶上扬翡翠晶瓣
    const drop = new THREE.Mesh(buildCrystalTeardropGeo(THREE, tracker, 0.23, 1.00, 12), shellMat);
    crystalGroup.add(drop);
    const leafGeo = buildCrystalSpireUnit(THREE, tracker, 0.085, 0.12, 0.18, 0.28, 5);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const lf = new THREE.Mesh(leafGeo, shellMat);
      lf.position.set(Math.cos(a) * 0.18, -0.08, Math.sin(a) * 0.18);
      lf.rotation.set(Math.sin(a) * 0.36, -a, -Math.cos(a) * 0.36);
      crystalGroup.add(lf);
    }
  } else {
    // Ⅶ 极光莹白终章圣冠三联星霜晶塔（中央最高主圣遗物）
    const main = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.22, 0.42, 0.38, 0.52, 6), shellMat);
    const sL = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.11, 0.24, 0.24, 0.36, 6), shellMat);
    sL.position.set(-0.20, -0.04, 0.04);
    sL.rotation.z = 0.20;
    const sR = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.11, 0.24, 0.24, 0.36, 6), shellMat);
    sR.position.set(0.20, -0.04, -0.04);
    sR.rotation.z = -0.20;
    const finialCrown = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.014, 8, 28)), filigreeGoldMat);
    finialCrown.rotation.x = Math.PI * 0.5;
    finialCrown.position.y = 0.12;
    crystalGroup.add(main, sL, sR, finialCrown);
  }

  g.add(crystalGroup);

  // 内置柔光记忆晶核（纤细不刺眼，零线框内胆）
  const coreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: new THREE.Color(spec.coreHex),
    transparent: true,
    opacity: 0.78,
  }));
  const core = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), coreMat);
  core.scale.set(0.55, 1.65, 0.55);
  g.add(core);

  // 纤细香槟金游丝星轨双环（各异倾角，带 2 枚微小星钻，彻底取代粗大土星环）
  const ringMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf3dca0,
    transparent: true,
    opacity: 0.54,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ringSubMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf7ebd2,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const tiltSeed = (spec.index || 1) * 0.37;
  const ring1 = new THREE.Group();
  const r1Torus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.66, 0.0085, 8, 48)), ringMat);
  const starBeadGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));
  const beadA = new THREE.Mesh(starBeadGeo, filigreeGoldMat);
  beadA.position.set(0.66, 0, 0);
  const beadB = new THREE.Mesh(starBeadGeo, coreMat);
  beadB.position.set(-0.66, 0, 0);
  ring1.add(r1Torus, beadA, beadB);
  ring1.rotation.set(Math.PI * 0.32 + Math.sin(tiltSeed) * 0.22, tiltSeed * 0.5, Math.cos(tiltSeed) * 0.18);

  const ring2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.80, 0.006, 8, 48, Math.PI * 1.45)), ringSubMat);
  ring2.rotation.set(-Math.PI * 0.28 + Math.cos(tiltSeed) * 0.20, -tiltSeed * 0.6, Math.PI * 0.22);
  g.add(ring1, ring2);

  // 柔和克制光晕 Sprite
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: spec.color,
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(2.0, 2.0, 1);
  g.add(halo);

  return { group: g, shellMat, coreMat, ringMat, haloMat, ring1, ring2, core };
}

/** 创建左侧哥特冰镜传送门（内嵌专属倒影画卷 + 顺滑雪瓷香槟金镜框） */
function createIceMirrorPortalArch(THREE, tracker, worldTex, portalTex, accentColor) {
  const g = new THREE.Group();
  const frameMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f4ff,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.22,
    roughness: 0.16,
    metalness: 0.12,
    clearcoat: 1.0,
  }));
  const goldAccentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf3dca0,
    metalness: 0.50,
    roughness: 0.28,
    emissive: 0x6b5320,
    emissiveIntensity: 0.28,
  }));
  const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: portalTex,
    emissiveMap: portalTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.88,
    roughness: 0.08,
    metalness: 0.22,
    transparent: true,
    opacity: 0.92,
  }));

  // 门面（面向右侧 +X 供主角步入）
  const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.36, 2.75)), glassMat);
  pane.rotation.y = Math.PI * 0.5;
  pane.position.set(0.06, 1.52, 0);
  g.add(pane);

  // 两侧顺滑冰瓷立柱框 + 香槟金颈环 + 尖顶弧框
  const postGeo = tracker.geo(new THREE.CylinderGeometry(0.105, 0.135, 2.95, 16));
  const collarGeo = tracker.geo(new THREE.TorusGeometry(0.125, 0.018, 8, 20));
  [-0.76, 0.76].forEach((oz) => {
    const post = new THREE.Mesh(postGeo, frameMat);
    post.position.set(0, 1.48, oz);
    const colTop = new THREE.Mesh(collarGeo, goldAccentMat);
    colTop.rotation.x = Math.PI * 0.5;
    colTop.position.set(0, 2.86, oz);
    g.add(post, colTop);
  });
  const arch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.11, 12, 28, Math.PI)), frameMat);
  arch.rotation.y = Math.PI * 0.5;
  arch.position.set(0, 2.86, 0);
  g.add(arch);

  const spire = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.20, 0)), goldAccentMat);
  spire.scale.set(0.78, 1.65, 0.78);
  spire.position.set(0, 3.85, 0);
  g.add(spire);

  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: accentColor,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0.18, 1.75, 0);
  halo.scale.set(2.8, 3.8, 1);
  g.add(halo);

  return { group: g, glassMat, haloMat };
}

/** 创建最右深处「前世棱镜」圣龛（顺滑双阶圣坛 + 清冽星辉紫双环 + 克制体积光束） */
function createPastLifePrismShrine(THREE, tracker, H, worldTex, pastTex) {
  const g = new THREE.Group();

  const coldBaseMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8f0ff,
    emissive: 0x0b4c80,
    emissiveIntensity: 0.24,
    roughness: 0.14,
    clearcoat: 1.0,
  }));
  const warmBaseMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc4b5fd,
    emissive: 0x4f46e5,
    emissiveIntensity: 0.30,
    roughness: 0.14,
    clearcoat: 1.0,
  }));
  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf3dca0,
    metalness: 0.50,
    roughness: 0.28,
    emissive: 0x6b5320,
    emissiveIntensity: 0.28,
  }));

  const step1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.7, 2.02, 0.32, 32)), coldBaseMat);
  step1.position.y = 0.16;
  const step1Trim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.72, 0.028, 8, 40)), goldMat);
  step1Trim.rotation.x = Math.PI * 0.5;
  step1Trim.position.y = 0.32;
  const step2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.18, 1.42, 0.44, 32)), warmBaseMat);
  step2.position.y = 0.54;
  const step2Trim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.20, 0.024, 8, 36)), goldMat);
  step2Trim.rotation.x = Math.PI * 0.5;
  step2Trim.position.y = 0.76;
  g.add(step1, step1Trim, step2, step2Trim);

  // 后方双界圣龛背屏晶棱
  for (let i = 0; i < 6; i++) {
    const isWarm = i >= 3;
    const angle = ((i - 2.5) / 5) * 1.45;
    const h = 3.6 + (2.5 - Math.abs(i - 2.5)) * 1.10;
    const shard = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(0.28, h, 6)),
      isWarm ? warmBaseMat : coldBaseMat
    );
    shard.position.set(Math.cos(angle) * 0.65 + 0.55, h * 0.48 + 0.2, Math.sin(angle) * 1.65);
    shard.rotation.z = isWarm ? -0.14 : 0.14;
    g.add(shard);
  }

  // 中央悬浮主棱镜
  const prismMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: pastTex,
    emissiveMap: pastTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.85,
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.94,
  }));
  const mainPrism = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(1.10, 0)), prismMat);
  mainPrism.scale.set(0.72, 1.85, 0.72);
  mainPrism.position.set(0, 3.05, 0);
  g.add(mainPrism);

  // 纤雅星辉双环
  const warmRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf3dca0,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const neonRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xa78bfa,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ringA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.62, 0.022, 8, 48)), warmRingMat);
  ringA.position.y = 3.05;
  ringA.rotation.set(0.45, 0.3, 0);
  const ringB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.90, 0.018, 8, 48)), neonRingMat);
  ringB.position.y = 3.05;
  ringB.rotation.set(-0.52, -0.4, 0.25);
  g.add(ringA, ringB);

  // 克制双色体积光束
  const warmShaft = H.createVolumetricShaft(tracker, {
    topR: 0.30,
    botR: 2.10,
    height: 15.0,
    color: 0x7dd3fc,
    opacity: 0.08,
  });
  warmShaft.mesh.position.set(-5.2, 1.9, 1.35);
  warmShaft.mesh.rotation.set(0.18, 0, -1.28);
  g.add(warmShaft.mesh);

  const neonShaft = H.createVolumetricShaft(tracker, {
    topR: 0.24,
    botR: 1.60,
    height: 14.0,
    color: 0xa78bfa,
    opacity: 0.06,
  });
  neonShaft.mesh.position.set(-4.8, 2.35, 1.75);
  neonShaft.mesh.rotation.set(0.28, 0, -1.22);
  g.add(neonShaft.mesh);

  const warmHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x818cf8,
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const warmHalo = new THREE.Sprite(warmHaloMat);
  warmHalo.position.set(0, 3.05, 0.2);
  warmHalo.scale.set(4.4, 4.4, 1);
  g.add(warmHalo);

  return {
    group: g,
    mainPrism,
    prismMat,
    ringA,
    ringB,
    warmShaft,
    neonShaft,
    warmHaloMat,
  };
}

/* ============================================================================
 * 主场景构建函数
 * ============================================================================ */
export function buildScene(THREE, ctx) {
  const { worldTex, texLib, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  // 共享 PBR 贴图安全引用（严禁传入 tracker.tex() 以防污染共享池）
  const pbrIce = texLib?.iceCrystal || null;
  const pbrMarble = texLib?.marble || null;
  const fbMarbleNorm = worldTex?.normals?.marble || null;
  const fbMarbleRough = worldTex?.roughness?.marble || null;

  // ---------- 专属高精 Canvas 纹理集 ----------
  const sigilTex = createSnowPorcelainSigilTex(THREE, tracker);
  const walkwayTex = createIceWalkwayTex(THREE, tracker);
  const sundialTex = createSundialFaceTex(THREE, tracker);
  const iceReliefTex = createGothicIceReliefTex(THREE, tracker);
  const pastLifeTex = createPastLifePrismTex(THREE, tracker);
  const sparkleTex = createStarSparkleTex(THREE, tracker);
  const mirrorTexOwn = createMirrorPortalTex(THREE, tracker, 'ownroom');
  const mirrorTexStudy = createMirrorPortalTex(THREE, tracker, 'study');
  const mirrorTexIce = createMirrorPortalTex(THREE, tracker, 'ice_class');

  /* ------------------------------------------------------------------------
   * 1. 内部星空冰穹 + 三层 GLSL 流动极光幕 + 远方七座山冰峰与镜像
   * ------------------------------------------------------------------------ */
  const starryDome = createIceStarryDome(THREE, tracker);
  group.add(starryDome.mesh);

  const auroraFront = createAuroraCurtain(THREE, tracker, {
    radius: 33.5,
    arcAngle: Math.PI * 0.94,
    height: 14.8,
    yPos: 11.0,
    zOffset: -3.2,
    phaseOffset: 0.0,
    baseOpacity: 0.24,
  });
  const auroraMid = createAuroraCurtain(THREE, tracker, {
    radius: 39.5,
    arcAngle: Math.PI * 1.00,
    height: 16.5,
    yPos: 12.6,
    zOffset: -4.6,
    phaseOffset: 4.15,
    baseOpacity: 0.18,
  });
  const auroraBack = createAuroraCurtain(THREE, tracker, {
    radius: 47.0,
    arcAngle: Math.PI * 1.08,
    height: 19.5,
    yPos: 14.2,
    zOffset: -6.2,
    phaseOffset: 2.35,
    baseOpacity: 0.14,
  });
  group.add(auroraFront.mesh, auroraMid.mesh, auroraBack.mesh);

  const sevenMountains = createSevenMountainsWithReflection(THREE, tracker, worldTex);
  group.add(sevenMountains.group);

  /* ------------------------------------------------------------------------
   * 2. 无垠镜面玄冰湖 + PBR 冰晶法线高光覆层 + 雪瓷浮雕主步道与中庭八芒星台
   * ------------------------------------------------------------------------ */
  const iceLake = createMirrorIceLake(THREE, tracker);
  group.add(iceLake.mesh);

  // PBR 镜面冰晶法线清澈高光层（直接缩放几何 UV 实现 14×10 精细平铺，绝不篡改共享 texLib 贴图 repeat！）
  const pbrLakeGeo = tracker.geo(new THREE.PlaneGeometry(88, 62, 1, 1));
  pbrLakeGeo.rotateX(-Math.PI * 0.5);
  const lakeUvAttr = pbrLakeGeo.attributes.uv;
  for (let i = 0; i < lakeUvAttr.count; i++) {
    lakeUvAttr.setXY(i, lakeUvAttr.getX(i) * 14, lakeUvAttr.getY(i) * 10);
  }
  lakeUvAttr.needsUpdate = true;
  const pbrLakeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1a4876,
    normalMap: pbrIce?.normalMap || pbrMarble?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.34, 0.34),
    roughnessMap: pbrIce?.roughnessMap || pbrMarble?.roughnessMap || fbMarbleRough || null,
    roughness: 0.22,
    metalness: 0.14,
    clearcoat: 0.88,
    clearcoatRoughness: 0.10,
    reflectivity: 0.84,
    envMapIntensity: 0.56,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  }));
  const pbrLakeSheen = new THREE.Mesh(pbrLakeGeo, pbrLakeMat);
  pbrLakeSheen.position.set(0, -0.011, -4.0);
  pbrLakeSheen.receiveShadow = true;
  pbrLakeSheen.renderOrder = 2;
  group.add(pbrLakeSheen);

  // 贯穿东西的雪瓷大理石 PBR 拼花主步道（10 跨精工雪瓷石板，1:1 匹配 marble PBR 法线与粗糙度，顶面 y=0.014 不遮光阵）
  walkwayTex.repeat.set(1, 1);
  const walkwayMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd6eafb,
    map: walkwayTex,
    normalMap: pbrMarble?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.34, 0.34),
    roughnessMap: pbrMarble?.roughnessMap || fbMarbleRough || null,
    roughness: 0.28,
    metalness: 0.12,
    envMapIntensity: 0.56,
    transparent: true,
    opacity: 0.94,
  }));
  const walkwayTileGeo = tracker.geo(new THREE.BoxGeometry(3.60, 0.028, 3.35));
  const walkwayGoldJointMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf3dca0,
    metalness: 0.50,
    roughness: 0.28,
    emissive: 0x6b5320,
    emissiveIntensity: 0.28,
    envMapIntensity: 0.68,
  }));
  const walkwayJointGeo = tracker.geo(new THREE.BoxGeometry(0.045, 0.030, 3.32));
  for (let b = 0; b < 10; b++) {
    const bx = -16.38 + b * 3.64;
    const tile = new THREE.Mesh(walkwayTileGeo, walkwayMat);
    tile.position.set(bx, 0.0, 0.35);
    tile.receiveShadow = true;
    group.add(tile);
    const jx = bx + 1.82;
    if (b < 9 && (jx < -4.4 || jx > 4.8)) {
      const joint = new THREE.Mesh(walkwayJointGeo, walkwayGoldJointMat);
      joint.position.set(jx, 0.001, 0.35);
      group.add(joint);
    }
  }

  // 步道南北两侧柔和冰蓝导光边线：严格于中央八芒星台外侧 (x ∈ [-4.6, 5.0]) 优雅断开并沿星台外缘弧绕，绝不刺穿星阵！
  const edgeGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x52b6f5,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const daisCx = 0.2;
  const daisCz = -0.75;
  const daisTrimR = 4.50;
  [-1.34, 2.04].forEach((ez) => {
    // 左侧直段 [-18.2, -4.6]
    const leftStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(13.6, 0.018, 0.046)), edgeGlowMat);
    leftStrip.position.set(-11.4, 0.018, ez);
    // 右侧直段 [5.0, 18.2]
    const rightStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(13.2, 0.018, 0.046)), edgeGlowMat);
    rightStrip.position.set(11.6, 0.018, ez);
    group.add(leftStrip, rightStrip);

    // 柔弧过渡段：自 (-4.6, ez) 与 (5.0, ez) 平滑切入星台外缘环
    const dz = ez - daisCz;
    const rimDx = Math.sqrt(Math.max(0.25, daisTrimR * daisTrimR - dz * dz));
    const leftRimX = daisCx - rimDx;
    const rightRimX = daisCx + rimDx;
    const curveL = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-4.6, 0.019, ez),
      new THREE.Vector3(THREE.MathUtils.lerp(-4.6, leftRimX, 0.55), 0.019, ez + (ez > 0 ? 0.16 : -0.10)),
      new THREE.Vector3(leftRimX, 0.019, ez)
    );
    const curveR = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(5.0, 0.019, ez),
      new THREE.Vector3(THREE.MathUtils.lerp(5.0, rightRimX, 0.55), 0.019, ez + (ez > 0 ? 0.16 : -0.10)),
      new THREE.Vector3(rightRimX, 0.019, ez)
    );
    const filL = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curveL, 12, 0.022, 6, false)), edgeGlowMat);
    const filR = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curveR, 12, 0.022, 6, false)), edgeGlowMat);
    filL.scale.y = 0.45;
    filR.scale.y = 0.45;
    group.add(filL, filR);
  });

  // 环绕中央八芒星圆台的香槟金镶边环 + 柔和冰蓝光边环（精准贴合星台外周）
  const daisGoldRim = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(4.46, 0.028, 10, 72)),
    walkwayGoldJointMat
  );
  daisGoldRim.rotation.x = Math.PI * 0.5;
  daisGoldRim.scale.z = 0.55;
  daisGoldRim.position.set(daisCx, 0.018, daisCz);
  const daisGlowRing = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(4.47, 4.54, 72)),
    edgeGlowMat
  );
  daisGlowRing.rotation.x = -Math.PI * 0.5;
  daisGlowRing.position.set(daisCx, 0.020, daisCz);
  group.add(daisGoldRim, daisGlowRing);

  // 中央雪瓷八芒星阵圆台（挂 marble PBR 法线 + 微微抬升零穿插 + 克制自发光保留清晰星纹）
  const sigilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcedfc,
    map: sigilTex,
    normalMap: pbrMarble?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: pbrMarble?.roughnessMap || fbMarbleRough || null,
    emissiveMap: sigilTex,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.14,
    roughness: 0.26,
    metalness: 0.12,
    envMapIntensity: 0.54,
  }));
  const centerSigilDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(4.2, 4.45, 0.03, 64)), sigilMat);
  centerSigilDisc.position.set(daisCx, 0.006, daisCz);
  centerSigilDisc.receiveShadow = true;
  group.add(centerSigilDisc);

  // =========================================================================
  // 中央「高台精雕哥特雪瓷羽翼王座」（位于 x: 0.2, z: -3.15）
  // 全面精制：顺滑 32 段雪瓷圆润踏步 + 哥特尖拱雪瓷雕框 + 菱格拉扣皇家蓝丝绒靠背/坐垫
  //          + 鎏金雪徽浮雕 + 三维弧曲通透冰羽（零白线框） + 哥特金丝雪冠（彻底移除三锥皇冠与水下倒立锥）
  // =========================================================================
  const throneGroup = new THREE.Group();
  throneGroup.position.set(0.2, 0, -3.15);

  const tuftedVelvetTex = createTuftedRoyalVelvetTextures(THREE, tracker);

  // 顺滑雪瓷王座石材（严格移除 flatShading）
  const thronePorcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef6ff,
    normalMap: pbrMarble?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: pbrMarble?.roughnessMap || fbMarbleRough || null,
    emissive: 0x8cbdf8,
    emissiveIntensity: 0.04,
    roughness: 0.26,
    metalness: 0.08,
    envMapIntensity: 0.58,
  }));
  const throneIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xb6e4ff,
    map: iceReliefTex,
    normalMap: pbrIce?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughnessMap: pbrIce?.roughnessMap || null,
    emissive: 0x0e5490,
    emissiveIntensity: 0.20,
    roughness: 0.08,
    metalness: 0.10,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    iridescence: 0.65,
    iridescenceIOR: 1.38,
    envMapIntensity: 0.66,
    transparent: true,
    opacity: 0.78,
  }));
  const throneFeatherInnerMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd4f1ff,
    normalMap: pbrIce?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.32, 0.32),
    emissive: 0x1658eb,
    emissiveIntensity: 0.22,
    roughness: 0.06,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    iridescence: 0.78,
    iridescenceIOR: 1.42,
    envMapIntensity: 0.68,
    transparent: true,
    opacity: 0.72,
  }));
  const throneRoyalVelvetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tuftedVelvetTex.map,
    normalMap: tuftedVelvetTex.normalMap,
    normalScale: new THREE.Vector2(0.88, 0.88),
    emissive: 0x0b2b7a,
    emissiveIntensity: 0.20,
    roughness: 0.62,
    metalness: 0.06,
    envMapIntensity: 0.44,
  }));
  const throneRoyalSolidMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    emissive: 0x0a2566,
    emissiveIntensity: 0.20,
    roughness: 0.32,
    metalness: 0.20,
  }));
  const throneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf3dca0,
    metalness: 0.50,
    roughness: 0.28,
    emissive: 0x6b5320,
    emissiveIntensity: 0.28,
    envMapIntensity: 0.70,
  }));

  // 1. 三层顺滑 32 段圆润牛鼻倒角雪瓷高台 + 香槟金踏步镶条 + 皇家蓝宝石中环 + 四角精雕雪瓷小柱
  for (let i = 0; i < 3; i++) {
    const rTop = 2.66 - i * 0.44;
    const rBot = 2.80 - i * 0.44;
    const yBase = i * 0.22;
    const stepProf = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(rBot, 0.0),
      new THREE.Vector2(rBot - 0.03, 0.17),
      new THREE.Vector2(rTop + 0.02, 0.20),
      new THREE.Vector2(rTop, 0.22),
      new THREE.Vector2(0.002, 0.22),
    ];
    const step = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stepProf, 36)), thronePorcelainMat);
    step.position.y = yBase;
    step.receiveShadow = true;

    const goldNose = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(rTop + 0.01, 0.022, 10, 48)),
      throneGoldMat
    );
    goldNose.rotation.x = Math.PI * 0.5;
    goldNose.position.y = yBase + 0.21;

    throneGroup.add(step, goldNose);
    if (i === 1) {
      const sapphireRiser = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(rBot - 0.01, rBot + 0.005, 0.07, 36)),
        throneRoyalSolidMat
      );
      sapphireRiser.position.y = yBase + 0.09;
      throneGroup.add(sapphireRiser);
    }
  }

  // 高台前缘四枚顺滑车削雪瓷雕花矮墩
  const newelProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.15, 0.0),
    new THREE.Vector2(0.13, 0.08),
    new THREE.Vector2(0.085, 0.22),
    new THREE.Vector2(0.105, 0.36),
    new THREE.Vector2(0.13, 0.44),
    new THREE.Vector2(0.002, 0.44),
  ];
  const newelGeo = tracker.geo(new THREE.LatheGeometry(newelProfile, 20));
  [[-1.65, 1.42, 1.05], [1.65, 1.42, 1.05], [-2.18, 0.58, 0.82], [2.18, 0.58, 0.82]].forEach(([px, pz, sy]) => {
    const post = new THREE.Mesh(newelGeo, thronePorcelainMat);
    post.scale.set(1, sy, 1);
    post.position.set(px, 0.20, pz);
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.12, 0.015, 8, 20)), throneGoldMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(px, 0.20 + 0.44 * sy, pz);
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), throneIceMat);
    finial.scale.set(0.82, 1.48, 0.82);
    finial.position.set(px, 0.20 + 0.44 * sy + 0.14, pz);
    throneGroup.add(post, collar, finial);
  });

  // 2. 精雕倒角雪瓷座箱 + 菱格拉扣皇家蓝绒锦软垫（彻底告别生硬 BoxGeometry 方块！）
  const thronePlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.18, 1.32, 0.22, 32)), thronePorcelainMat);
  thronePlinth.position.set(0, 0.77, 0.02);
  const plinthGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.22, 0.022, 8, 36)), throneGoldMat);
  plinthGold.rotation.x = Math.PI * 0.5;
  plinthGold.position.set(0, 0.88, 0.02);

  const seatShape = new THREE.Shape();
  seatShape.moveTo(-0.74, -0.52);
  seatShape.lineTo(0.74, -0.52);
  seatShape.quadraticCurveTo(0.86, -0.52, 0.86, -0.34);
  seatShape.lineTo(0.82, 0.42);
  seatShape.quadraticCurveTo(0.82, 0.58, 0.62, 0.60);
  seatShape.quadraticCurveTo(0.0, 0.66, -0.62, 0.60);
  seatShape.quadraticCurveTo(-0.82, 0.58, -0.82, 0.42);
  seatShape.lineTo(-0.86, -0.34);
  seatShape.quadraticCurveTo(-0.86, -0.52, -0.74, -0.52);
  const seatBaseGeo = tracker.geo(new THREE.ExtrudeGeometry(seatShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 3,
    curveSegments: 16,
  }));
  seatBaseGeo.rotateX(Math.PI * 0.5);
  const seatBase = new THREE.Mesh(seatBaseGeo, thronePorcelainMat);
  seatBase.position.set(0, 1.18, 0.06);

  // 菱格拉扣皇家蓝丝绒坐垫（圆角饱满倒角 + 归一化 UV）
  const cushionShape = new THREE.Shape();
  cushionShape.moveTo(-0.62, -0.42);
  cushionShape.lineTo(0.62, -0.42);
  cushionShape.quadraticCurveTo(0.72, -0.42, 0.72, -0.28);
  cushionShape.lineTo(0.70, 0.34);
  cushionShape.quadraticCurveTo(0.70, 0.48, 0.52, 0.50);
  cushionShape.quadraticCurveTo(0.0, 0.54, -0.52, 0.50);
  cushionShape.quadraticCurveTo(-0.70, 0.48, -0.70, 0.34);
  cushionShape.lineTo(-0.72, -0.28);
  cushionShape.quadraticCurveTo(-0.72, -0.42, -0.62, -0.42);
  const seatCushionGeo = tracker.geo(new THREE.ExtrudeGeometry(cushionShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.055,
    bevelSegments: 4,
    curveSegments: 16,
  }));
  // 归一化坐垫顶面 UV，使菱格拉扣在坐垫上精致排布
  const scPos = seatCushionGeo.attributes.position;
  const scUv = seatCushionGeo.attributes.uv;
  for (let i = 0; i < scPos.count; i++) {
    scUv.setXY(i, (scPos.getX(i) + 0.78) / 1.56, (scPos.getY(i) + 0.52) / 1.12);
  }
  scUv.needsUpdate = true;
  seatCushionGeo.rotateX(Math.PI * 0.5);
  const seatCushion = new THREE.Mesh(seatCushionGeo, throneRoyalVelvetMat);
  seatCushion.position.set(0, 1.33, 0.08);

  // 座前雕花香槟金围边与垂饰纹徽
  const apronShape = new THREE.Shape();
  apronShape.moveTo(-0.42, 0.16);
  apronShape.lineTo(0.42, 0.16);
  apronShape.quadraticCurveTo(0.32, -0.06, 0.0, -0.22);
  apronShape.quadraticCurveTo(-0.32, -0.06, -0.42, 0.16);
  const apronGeo = tracker.geo(new THREE.ExtrudeGeometry(apronShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 12,
  }));
  const apron = new THREE.Mesh(apronGeo, throneGoldMat);
  apron.position.set(0, 1.02, 0.66);
  throneGroup.add(thronePlinth, plinthGold, seatBase, seatCushion, apron);

  // 3. 精雕哥特尖拱雪瓷靠背框架 + 菱格拉扣皇家蓝丝绒尖拱靠垫 + 鎏金雪徽浮雕（彻底告别 BoxGeometry 靠背板！）
  const outerBackW = 0.84;
  const innerBackW = 0.64;
  const backSpringY = 2.52;
  const backOuterApexY = 3.74;
  const backInnerApexY = 3.44;
  const backBaseY = 1.16;

  // 3a. 外层哥特尖拱雪瓷雕框（带尖拱内窗镂空）
  const gothicFrameShape = new THREE.Shape();
  gothicFrameShape.moveTo(-outerBackW, backBaseY);
  gothicFrameShape.lineTo(-outerBackW, backSpringY);
  gothicFrameShape.quadraticCurveTo(-outerBackW, backSpringY + 0.78, 0, backOuterApexY);
  gothicFrameShape.quadraticCurveTo(outerBackW, backSpringY + 0.78, outerBackW, backSpringY);
  gothicFrameShape.lineTo(outerBackW, backBaseY);
  gothicFrameShape.lineTo(innerBackW, backBaseY);
  gothicFrameShape.lineTo(innerBackW, backSpringY);
  gothicFrameShape.quadraticCurveTo(innerBackW, backSpringY + 0.58, 0, backInnerApexY);
  gothicFrameShape.quadraticCurveTo(-innerBackW, backSpringY + 0.58, -innerBackW, backSpringY);
  gothicFrameShape.lineTo(-innerBackW, backBaseY);
  gothicFrameShape.closePath();

  const gothicFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(gothicFrameShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 3,
    curveSegments: 24,
  }));
  gothicFrameGeo.translate(0, 0, -0.11);
  const gothicFrameMesh = new THREE.Mesh(gothicFrameGeo, thronePorcelainMat);
  gothicFrameMesh.position.z = -0.44;
  throneGroup.add(gothicFrameMesh);

  // 3b. 内嵌尖拱形「菱格拉扣皇家蓝天鹅绒」立体软靠背（归一化 UV 贴合菱格拉扣 + 法线凹凸）
  const velvetBackShape = new THREE.Shape();
  velvetBackShape.moveTo(-innerBackW - 0.01, backBaseY + 0.04);
  velvetBackShape.lineTo(-innerBackW - 0.01, backSpringY);
  velvetBackShape.quadraticCurveTo(-innerBackW - 0.01, backSpringY + 0.58, 0, backInnerApexY + 0.01);
  velvetBackShape.quadraticCurveTo(innerBackW + 0.01, backSpringY + 0.58, innerBackW + 0.01, backSpringY);
  velvetBackShape.lineTo(innerBackW + 0.01, backBaseY + 0.04);
  velvetBackShape.closePath();

  const velvetBackGeo = tracker.geo(new THREE.ExtrudeGeometry(velvetBackShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.035,
    bevelSegments: 4,
    curveSegments: 24,
  }));
  const vbPos = velvetBackGeo.attributes.position;
  const vbUv = velvetBackGeo.attributes.uv;
  for (let i = 0; i < vbPos.count; i++) {
    const u = (vbPos.getX(i) + innerBackW) / (innerBackW * 2);
    const v = (vbPos.getY(i) - backBaseY) / (backInnerApexY - backBaseY);
    vbUv.setXY(i, u * 0.92, v * 1.45);
  }
  vbUv.needsUpdate = true;
  velvetBackGeo.translate(0, 0, -0.07);
  const velvetBackMesh = new THREE.Mesh(velvetBackGeo, throneRoyalVelvetMat);
  velvetBackMesh.position.z = -0.37;
  throneGroup.add(velvetBackMesh);

  // 3c. 贴合哥特尖拱内缘的香槟金镶边管线 + 上拱室「鎏金八芒雪徽浮雕」
  const goldPipingL = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-innerBackW, backBaseY + 0.04, -0.31),
    new THREE.Vector3(-innerBackW, backSpringY + 0.12, -0.31),
    new THREE.Vector3(-innerBackW * 0.68, backSpringY + 0.62, -0.31),
    new THREE.Vector3(0, backInnerApexY + 0.02, -0.31)
  );
  const goldPipingR = new THREE.CubicBezierCurve3(
    new THREE.Vector3(innerBackW, backBaseY + 0.04, -0.31),
    new THREE.Vector3(innerBackW, backSpringY + 0.12, -0.31),
    new THREE.Vector3(innerBackW * 0.68, backSpringY + 0.62, -0.31),
    new THREE.Vector3(0, backInnerApexY + 0.02, -0.31)
  );
  throneGroup.add(
    new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(goldPipingL, 24, 0.028, 10, false)), throneGoldMat),
    new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(goldPipingR, 24, 0.028, 10, false)), throneGoldMat)
  );

  // 靠背上方鎏金雪徽浮雕圆章（8 芒金丝雪花星芒 + 冰蓝宝钻中心）
  const crestGroup = new THREE.Group();
  crestGroup.position.set(0, 2.94, -0.28);
  const crestRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.022, 10, 32)), throneGoldMat);
  const crestRayGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));
  for (let r = 0; r < 8; r++) {
    const a = (r / 8) * Math.PI * 2;
    const isMajor = r % 2 === 0;
    const ray = new THREE.Mesh(crestRayGeo, throneGoldMat);
    ray.scale.set(0.45, isMajor ? 2.55 : 1.75, 0.35);
    ray.position.set(Math.cos(a) * (isMajor ? 0.15 : 0.12), Math.sin(a) * (isMajor ? 0.15 : 0.12), 0.01);
    ray.rotation.z = a - Math.PI * 0.5;
    crestGroup.add(ray);
  }
  const crestGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), throneIceMat);
  crestGem.scale.set(0.9, 1.25, 0.55);
  crestGem.position.z = 0.025;
  crestGroup.add(crestRing, crestGem);
  throneGroup.add(crestGroup);

  // 3d. 精雕三维弧曲通透冰羽双翼（彻底移除白色 EdgesGeometry 线框，每片羽翼带真实三维弯弧曲率与柔和菲涅尔晶辉！）
  const createCurvedIceFeatherGeo = (len, width, depth, camber = 0.22) => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.bezierCurveTo(width * 0.56, len * 0.22, width * 0.72, len * 0.62, width * 0.16, len * 0.90);
    sh.lineTo(0, len);
    sh.lineTo(-width * 0.18, len * 0.80);
    sh.bezierCurveTo(-width * 0.44, len * 0.46, -width * 0.34, len * 0.16, 0, 0);
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: Math.min(0.028, depth * 0.45),
      bevelSize: Math.min(0.022, width * 0.10),
      bevelSegments: 2,
      curveSegments: 14,
    });
    // 施加优雅三维弯弧曲率（沿羽长柔和前拥、沿羽宽微微拱起，彻底摆脱纸板平面感！）
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const vz = p.getZ(i);
      const t = Math.max(0, Math.min(1, vy / Math.max(0.1, len)));
      const bendZ = camber * t * t - Math.abs(vx) * 0.14;
      p.setXYZ(i, vx, vy, vz + bendZ);
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  };

  // 外层 6 片舒展弧曲冰晶主翼（呈立体前拥弧度错落展开）
  const outerWingSpecs = [
    { len: 2.55, w: 0.36, d: 0.055, x: 0.46, y: 2.66, z: -0.66, rz: -0.26, ry: 0.24, camber: 0.28 },
    { len: 2.38, w: 0.34, d: 0.052, x: 0.64, y: 2.42, z: -0.63, rz: -0.48, ry: 0.30, camber: 0.26 },
    { len: 2.12, w: 0.31, d: 0.048, x: 0.78, y: 2.16, z: -0.59, rz: -0.70, ry: 0.34, camber: 0.24 },
    { len: 1.82, w: 0.28, d: 0.045, x: 0.86, y: 1.88, z: -0.54, rz: -0.94, ry: 0.32, camber: 0.20 },
    { len: 1.48, w: 0.25, d: 0.042, x: 0.88, y: 1.60, z: -0.49, rz: -1.18, ry: 0.26, camber: 0.16 },
    { len: 1.14, w: 0.21, d: 0.038, x: 0.84, y: 1.34, z: -0.44, rz: -1.42, ry: 0.18, camber: 0.12 },
  ];
  outerWingSpecs.forEach((ws) => {
    const fGeo = createCurvedIceFeatherGeo(ws.len, ws.w, ws.d, ws.camber);
    [-1, 1].forEach((side) => {
      const holder = new THREE.Group();
      holder.position.set(side * ws.x, ws.y, ws.z);
      holder.rotation.set(-0.06, -side * ws.ry, side * ws.rz);
      if (side < 0) holder.scale.x = -1;
      const mesh = new THREE.Mesh(fGeo, throneIceMat);
      holder.add(mesh);
      throneGroup.add(holder);
    });
  });

  // 内层 4 片前错虹彩雪瓷冰羽（层次丰满通透，零白线框）
  const innerWingSpecs = [
    { len: 1.84, w: 0.27, d: 0.045, x: 0.42, y: 2.38, z: -0.52, rz: -0.34, ry: 0.16, camber: 0.22 },
    { len: 1.56, w: 0.25, d: 0.042, x: 0.56, y: 2.08, z: -0.48, rz: -0.62, ry: 0.22, camber: 0.18 },
    { len: 1.26, w: 0.22, d: 0.038, x: 0.66, y: 1.78, z: -0.44, rz: -0.92, ry: 0.22, camber: 0.15 },
    { len: 0.96, w: 0.19, d: 0.034, x: 0.70, y: 1.50, z: -0.40, rz: -1.20, ry: 0.16, camber: 0.11 },
  ];
  innerWingSpecs.forEach((ws) => {
    const fGeo = createCurvedIceFeatherGeo(ws.len, ws.w, ws.d, ws.camber);
    [-1, 1].forEach((side) => {
      const holder = new THREE.Group();
      holder.position.set(side * ws.x, ws.y, ws.z);
      holder.rotation.set(-0.03, -side * ws.ry, side * ws.rz);
      if (side < 0) holder.scale.x = -1;
      const mesh = new THREE.Mesh(fGeo, throneFeatherInnerMat);
      holder.add(mesh);
      throneGroup.add(holder);
    });
  });

  // 3e. 哥特金丝弧曲雪冠（优雅曲线香槟金拱冠 + 5 瓣镂空哥特花丝弧 + 中央百合雪钻冠顶，彻底取代三棱锥汉堡王皇冠！）
  const tiaraGroup = new THREE.Group();
  tiaraGroup.position.set(0, 3.68, -0.42);

  // 弧曲雪冠额带
  const tiaraBandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.46, -0.08, -0.08),
    new THREE.Vector3(-0.24, -0.02, 0.04),
    new THREE.Vector3(0.0, 0.02, 0.08),
    new THREE.Vector3(0.24, -0.02, 0.04),
    new THREE.Vector3(0.46, -0.08, -0.08),
  ]);
  tiaraGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tiaraBandCurve, 28, 0.024, 10, false)), throneGoldMat));

  // 5 组交织香槟金哥特花丝拱弧
  const tiaraArches = [
    { x0: -0.42, x1: -0.18, h: 0.24, z: -0.02 },
    { x0: -0.22, x1: -0.02, h: 0.36, z: 0.04 },
    { x0: -0.12, x1:  0.12, h: 0.52, z: 0.07 },
    { x0:  0.02, x1:  0.22, h: 0.36, z: 0.04 },
    { x0:  0.18, x1:  0.42, h: 0.24, z: -0.02 },
  ];
  tiaraArches.forEach((ta, ti) => {
    const mx = (ta.x0 + ta.x1) * 0.5;
    const halfL = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(ta.x0, -0.04, ta.z - 0.02),
      new THREE.Vector3(THREE.MathUtils.lerp(ta.x0, mx, 0.35), ta.h * 0.72, ta.z + 0.02),
      new THREE.Vector3(mx, ta.h, ta.z + 0.02)
    );
    const halfR = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(ta.x1, -0.04, ta.z - 0.02),
      new THREE.Vector3(THREE.MathUtils.lerp(ta.x1, mx, 0.35), ta.h * 0.72, ta.z + 0.02),
      new THREE.Vector3(mx, ta.h, ta.z + 0.02)
    );
    tiaraGroup.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(halfL, 14, 0.015, 8, false)), throneGoldMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(halfR, 14, 0.015, 8, false)), throneGoldMat)
    );
    const pearl = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(ti === 2 ? 0.075 : 0.042, 0)),
      ti === 2 ? throneIceMat : throneGoldMat
    );
    pearl.scale.set(0.75, 1.48, 0.75);
    pearl.position.set(mx, ta.h + (ti === 2 ? 0.06 : 0.03), ta.z + 0.02);
    tiaraGroup.add(pearl);
  });
  throneGroup.add(tiaraGroup);

  // 4. 精雕顺滑 S 曲雪瓷水晶扶手（彻底移除 armEdges 白线框，升级 16 段圆润卷首与香槟金嵌条）
  const armSideShape = new THREE.Shape();
  armSideShape.moveTo(-0.56, 0.0);
  armSideShape.lineTo(0.64, 0.0);
  armSideShape.lineTo(0.76, 0.22);
  armSideShape.bezierCurveTo(0.84, 0.48, 0.68, 0.72, 0.44, 0.66);
  armSideShape.lineTo(-0.34, 0.62);
  armSideShape.lineTo(-0.56, 0.78);
  armSideShape.closePath();
  const armSideGeo = tracker.geo(new THREE.ExtrudeGeometry(armSideShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.025,
    bevelSegments: 3,
    curveSegments: 16,
  }));
  armSideGeo.translate(0, 0, -0.08);
  const armScrollGeo = tracker.geo(new THREE.CylinderGeometry(0.125, 0.125, 0.24, 18));
  const armFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.115, 0));
  const armColGeo = tracker.geo(new THREE.CylinderGeometry(0.060, 0.078, 0.52, 16));
  const armInlayGeo = tracker.geo(new THREE.BoxGeometry(0.036, 0.34, 0.72));

  [-0.88, 0.88].forEach((ax) => {
    const side = Math.sign(ax);
    const armHolder = new THREE.Group();
    armHolder.position.set(ax, 1.02, 0.14);

    const armMesh = new THREE.Mesh(armSideGeo, thronePorcelainMat);
    armMesh.rotation.y = -Math.PI * 0.5;
    armHolder.add(armMesh);

    const armCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.098, 1.18, 18)), thronePorcelainMat);
    armCap.rotation.x = Math.PI * 0.5;
    armCap.position.set(0, 0.66, 0.04);
    const armGoldBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.038, 1.08)), throneGoldMat);
    armGoldBar.position.set(side * 0.085, 0.62, 0.04);
    armHolder.add(armCap, armGoldBar);

    const scroll = new THREE.Mesh(armScrollGeo, thronePorcelainMat);
    scroll.rotation.z = Math.PI * 0.5;
    scroll.position.set(0, 0.58, 0.64);
    const scrollGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.128, 0.014, 8, 24)), throneGoldMat);
    scrollGold.rotation.y = Math.PI * 0.5;
    scrollGold.position.set(side * 0.12, 0.58, 0.64);
    const frontGem = new THREE.Mesh(armFinialGeo, throneFeatherInnerMat);
    frontGem.scale.set(0.82, 0.82, 1.32);
    frontGem.position.set(0, 0.58, 0.78);
    const frontCol = new THREE.Mesh(armColGeo, thronePorcelainMat);
    frontCol.position.set(0, 0.26, 0.54);
    const inlay = new THREE.Mesh(armInlayGeo, throneRoyalVelvetMat);
    inlay.position.set(side * 0.105, 0.32, 0.04);
    armHolder.add(scroll, scrollGold, frontGem, frontCol, inlay);

    throneGroup.add(armHolder);
  });

  // 宝座上方悬浮「极光共鸣棱球」（精致位于雪冠上方 y = 4.62）
  const auroraCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x5eead4,
    transparent: true,
    opacity: 0.86,
  }));
  const auroraOrb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.34, 0)), auroraCoreMat);
  auroraOrb.scale.set(0.82, 1.36, 0.82);
  auroraOrb.position.set(0, 4.62, -0.18);
  const auroraOrbRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf3dca0,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const auroraOrbRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.72, 0.014, 8, 42)), auroraOrbRingMat);
  auroraOrbRing.position.set(0, 4.62, -0.18);
  const auroraOrbHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const auroraOrbHalo = new THREE.Sprite(auroraOrbHaloMat);
  auroraOrbHalo.position.set(0, 4.62, -0.18);
  auroraOrbHalo.scale.set(2.5, 2.5, 1);
  throneGroup.add(auroraOrb, auroraOrbRing, auroraOrbHalo);

  // 宝座上空柔和极光体积光束（严控低透明防泛白，彻底移除水下倒立 throneRefl 锥体！）
  const throneShaft = H.createVolumetricShaft(tracker, {
    topR: 0.9,
    botR: 3.1,
    height: 17.5,
    color: 0x5eead4,
    opacity: 0.05,
  });
  throneShaft.mesh.position.set(0, 8.8, -0.2);
  throneGroup.add(throneShaft.mesh);
  group.add(throneGroup);

  // 中殿两侧悬吊「多面体星霜吊灯」（精准收拢至 x = ±5.4, y = 7.2, z = -4.8 安全入框 HUD 下方）
  const chandelierLeft = createIceHaloChandelier(THREE, tracker, worldTex, texLib);
  chandelierLeft.group.position.set(-5.4, 7.2, -4.8);
  const chandelierRight = createIceHaloChandelier(THREE, tracker, worldTex, texLib);
  chandelierRight.group.position.set(5.4, 7.2, -4.8);
  group.add(chandelierLeft.group, chandelierRight.group);

  /* ------------------------------------------------------------------------
   * 3. 12 根晶莹切面哥特水晶簇柱（1+4 六棱束柱）+ Bézier TubeGeometry 四分肋拱穹顶 + 水下柱影
   * ------------------------------------------------------------------------ */
  const pillarCoords = [
    // 前排 6 根（左右对称分布于中后景 z = -5.6）
    { x: -15.6, z: -5.6, h: 11.8, r: 0.62, back: false },
    { x: -9.6,  z: -5.6, h: 12.6, r: 0.65, back: false },
    { x: -4.2,  z: -5.8, h: 13.4, r: 0.68, back: false },
    { x: 4.6,   z: -5.8, h: 13.4, r: 0.68, back: false },
    { x: 10.0,  z: -5.6, h: 12.6, r: 0.65, back: false },
    { x: 16.0,  z: -5.6, h: 11.8, r: 0.62, back: false },
    // 后排 6 根（向纵深无限延伸 z = -12.8）
    { x: -18.2, z: -12.8, h: 13.2, r: 0.60, back: true },
    { x: -11.2, z: -12.8, h: 14.0, r: 0.62, back: true },
    { x: -4.8,  z: -13.0, h: 14.8, r: 0.66, back: true },
    { x: 5.2,   z: -13.0, h: 14.8, r: 0.66, back: true },
    { x: 11.6,  z: -12.8, h: 14.0, r: 0.62, back: true },
    { x: 18.4,  z: -12.8, h: 13.2, r: 0.60, back: true },
  ];

  const pillars = [];
  const archIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xa0dcff,
    normalMap: pbrIce?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: pbrIce?.roughnessMap || null,
    emissive: 0x0b4878,
    emissiveIntensity: 0.24,
    roughness: 0.10,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 0.60,
    flatShading: true,
    transparent: true,
    opacity: 0.78,
  }));
  const archSpineMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x9ce2ff,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const vaultWebMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x67b8f6,
    emissive: 0x0a2e5c,
    emissiveIntensity: 0.14,
    roughness: 0.12,
    metalness: 0.06,
    clearcoat: 1.0,
    envMapIntensity: 0.48,
    transparent: true,
    opacity: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));

  pillarCoords.forEach((cfg, idx) => {
    const p = createGothicIcePillar(THREE, tracker, H, worldTex, iceReliefTex, texLib, {
      height: cfg.h,
      radius: cfg.r,
      withIcicles: true,
      isBackRow: cfg.back,
    });
    p.group.position.set(cfg.x, 0, cfg.z);
    group.add(p.group);

    pillars.push({
      idx,
      x: cfg.x,
      z: cfg.z,
      springY: p.springY,
      distFromThrone: Math.hypot(cfg.x - 0.2, cfg.z + 3.15),
      ...p,
    });
  });

  // 3a. 前排中层「圣礼拜堂冰晶走廊尖拱」（自 y=7.52 托座跃起，英雄主视窗内即可一览透明冰晶 Bézier 尖拱韵律）
  const galleryPairs = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]];
  galleryPairs.forEach(([aIdx, bIdx]) => {
    const a = pillarCoords[aIdx];
    const b = pillarCoords[bIdx];
    const span = Math.abs(b.x - a.x);
    const isCenterBay = aIdx === 2 && bIdx === 3;
    const pA = new THREE.Vector3(a.x, 7.52, a.z);
    const pB = new THREE.Vector3(b.x, 7.52, b.z);
    const apexY = 7.52 + (isCenterBay ? 3.25 : Math.min(2.35, span * 0.36));
    const galleryArch = createBezierGothicRib(THREE, tracker, pA, pB, apexY, 0.115, archIceMat, {
      radialSegs: 6,
      tubularSegs: 20,
      spineMat: archSpineMat,
      goldMat: throneGoldMat,
      withKeystone: true,
      keystoneScale: isCenterBay ? 1.12 : 0.86,
    });
    group.add(galleryArch);
  });

  // 3b. 顶部横向 Bézier TubeGeometry 透明冰晶哥特尖拱（前排 5 跨 + 后排 5 跨）
  const archPairs = [
    [0, 1], [1, 2], [2, 3], [3, 4], [4, 5],
    [6, 7], [7, 8], [8, 9], [9, 10], [10, 11],
  ];
  archPairs.forEach(([aIdx, bIdx]) => {
    const a = pillars[aIdx];
    const b = pillars[bIdx];
    const span = Math.abs(b.x - a.x);
    const pA = new THREE.Vector3(a.x, a.springY, a.z);
    const pB = new THREE.Vector3(b.x, b.springY, b.z);
    const apexY = Math.max(a.springY, b.springY) + span * 0.32;
    const arch = createBezierGothicRib(THREE, tracker, pA, pB, apexY, 0.17, archIceMat, {
      radialSegs: 6,
      tubularSegs: 22,
      spineMat: archSpineMat,
      goldMat: throneGoldMat,
      withKeystone: true,
      keystoneScale: 1.05,
    });
    group.add(arch);
  });

  // 3c. 前后纵深 Bézier TubeGeometry 冰晶飞扶拱肋（连接前排与后排对应柱头）
  for (let i = 0; i < 6; i++) {
    const f = pillars[i];
    const b = pillars[i + 6];
    const pF = new THREE.Vector3(f.x, f.springY, f.z);
    const pB = new THREE.Vector3(b.x, b.springY, b.z);
    const apexY = Math.max(f.springY, b.springY) + 2.25;
    const depthArch = createBezierGothicRib(THREE, tracker, pF, pB, apexY, 0.155, archIceMat, {
      radialSegs: 6,
      tubularSegs: 20,
      spineMat: archSpineMat,
      goldMat: throneGoldMat,
      withKeystone: true,
      keystoneScale: 0.92,
    });
    group.add(depthArch);
  }

  // 3d. 五大开间「纯水晶圣礼拜堂四分肋拱穹顶」（Quadripartite Ribbed Crystal Vaults）
  const vaultBosses = [];
  for (let bay = 0; bay < 5; bay++) {
    const pFL = new THREE.Vector3(pillars[bay].x, pillars[bay].springY, pillars[bay].z);
    const pFR = new THREE.Vector3(pillars[bay + 1].x, pillars[bay + 1].springY, pillars[bay + 1].z);
    const pBL = new THREE.Vector3(pillars[bay + 6].x, pillars[bay + 6].springY, pillars[bay + 6].z);
    const pBR = new THREE.Vector3(pillars[bay + 7].x, pillars[bay + 7].springY, pillars[bay + 7].z);
    const isCenterBay = bay === 2;
    const bossY = Math.max(pFL.y, pFR.y, pBL.y, pBR.y) + (isCenterBay ? 3.45 : 2.65);
    const vaultBay = createQuadripartiteCrystalVaultBay(
      THREE,
      tracker,
      pFL,
      pFR,
      pBL,
      pBR,
      bossY,
      archIceMat,
      archSpineMat,
      throneGoldMat,
      vaultWebMat
    );
    group.add(vaultBay.group);
    vaultBosses.push(vaultBay.boss);
  }

  /* ------------------------------------------------------------------------
   * 4. 7 枚悬浮自转多面体「冻结记忆晶棱」+ 观测星盘台 + 时空静止霜波球
   * ------------------------------------------------------------------------ */
  // 精准落位至前排 6 根冰柱之间的五大开阔空隙（视线投影净空 >= 2.0m，零柱体遮挡！）
  const memoryPrismSlots = [
    { x: -13.6, y: 5.3, z: -7.6 }, // 开间 1（P0=-15.6 与 P1=-9.6 正中）
    { x: -7.5,  y: 6.0, z: -8.2 }, // 开间 2（P1=-9.6 与 P2=-4.2 正中）
    { x: -2.5,  y: 6.5, z: -8.6 }, // 开间 3 中殿左翼（距 P2 净空 2.0m）
    { x: 0.2,   y: 7.1, z: -9.0 }, // 开间 3 中央宝座上空正中
    { x: 2.9,   y: 6.5, z: -8.6 }, // 开间 3 中殿右翼（距 P3 净空 2.0m）
    { x: 7.9,   y: 6.0, z: -8.2 }, // 开间 4（P3=+4.6 与 P4=+10.0 正中）
    { x: 14.0,  y: 5.3, z: -7.6 }, // 开间 5（P4=+10.0 与 P5=+16.0 正中）
  ];
  const memoryPrisms = [];
  MEMORY_PRISMS_DATA.forEach((spec, idx) => {
    const slot = memoryPrismSlots[idx];
    const homeX = slot.x;
    const homeZ = slot.z;
    const homeY = slot.y;

    const pObj = createMemoryPrismMesh(THREE, tracker, worldTex, spec);
    pObj.group.position.set(homeX, homeY, homeZ);
    group.add(pObj.group);

    // 湖面对应柔和投影星环
    const spotMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: spec.color,
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const spot = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.45, 0.82, 24)), spotMat);
    spot.rotation.x = -Math.PI * 0.5;
    spot.position.set(homeX, 0.02, homeZ);
    group.add(spot);

    memoryPrisms.push({
      spec,
      homePos: new THREE.Vector3(homeX, homeY, homeZ),
      curPos: new THREE.Vector3(homeX, homeY, homeZ),
      curScale: 1.0,
      phase: idx * 1.05,
      spotMat,
      ...pObj,
    });
  });

  // 复用精雕 32 段车削凹槽雪瓷 × 香槟金高雅基座构造器（统一升级观测台、日晷、竖琴与前世观景座）
  function buildSculptedPorcelainStand({ baseR = 0.56, waistR = 0.24, topR = 0.54, height = 1.02, radialSegs = 32, flutes = 12 } = {}) {
    const sg = new THREE.Group();
    const prof = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(baseR, 0.0),
      new THREE.Vector2(baseR * 0.97, height * 0.09),
      new THREE.Vector2(baseR * 0.80, height * 0.17),
      new THREE.Vector2(baseR * 0.83, height * 0.23),
      new THREE.Vector2(waistR * 1.15, height * 0.36),
      new THREE.Vector2(waistR, height * 0.62),
      new THREE.Vector2(waistR * 1.16, height * 0.76),
      new THREE.Vector2(topR * 0.86, height * 0.88),
      new THREE.Vector2(topR, height * 0.95),
      new THREE.Vector2(topR * 0.97, height),
      new THREE.Vector2(0.002, height),
    ];
    const body = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(prof, radialSegs)), thronePorcelainMat);
    const royalBand = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(baseR * 0.825, baseR * 0.85, height * 0.06, radialSegs)),
      throneRoyalSolidMat
    );
    royalBand.position.y = height * 0.20;
    const goldBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(baseR * 0.83, 0.018, 10, radialSegs)), throneGoldMat);
    goldBot.rotation.x = Math.PI * 0.5;
    goldBot.position.y = height * 0.235;
    const goldNeck = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(waistR * 1.14, 0.015, 8, radialSegs)), throneGoldMat);
    goldNeck.rotation.x = Math.PI * 0.5;
    goldNeck.position.y = height * 0.76;
    const goldTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(topR * 0.99, 0.020, 10, radialSegs)), throneGoldMat);
    goldTop.rotation.x = Math.PI * 0.5;
    goldTop.position.y = height;
    sg.add(body, royalBand, goldBot, goldNeck, goldTop);

    // 古典细柱槽凹肋（立面质感精雅，拒绝素桶）
    if (flutes > 0 && height >= 0.75) {
      const fluteH = height * 0.40;
      const fluteGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, fluteH, 8));
      for (let f = 0; f < flutes; f++) {
        const a = (f / flutes) * Math.PI * 2;
        const fl = new THREE.Mesh(fluteGeo, throneGoldMat);
        fl.position.set(Math.cos(a) * (waistR * 1.06), height * 0.54, Math.sin(a) * (waistR * 1.06));
        sg.add(fl);
      }
    }
    return sg;
  }

  // 记忆观测星盘台（位于 x: -3.5, z: -0.55，32 段顺滑雪瓷香槟金立座 + 精致游丝星轨罗盘，彻底移除丑陋斜马桶圈！）
  const obsGroup = new THREE.Group();
  obsGroup.position.set(-3.5, 0, -0.55);
  const obsStand = buildSculptedPorcelainStand({ baseR: 0.54, waistR: 0.22, topR: 0.62, height: 1.02, radialSegs: 32, flutes: 12 });
  const obsTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.60, 0.64, 0.09, 36)), sigilMat);
  obsTop.position.y = 1.065;
  const obsTopGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.62, 0.022, 10, 40)), throneGoldMat);
  obsTopGold.rotation.x = Math.PI * 0.5;
  obsTopGold.position.y = 1.11;

  const obsCompassMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.90,
  }));
  const obsCompass = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.14, 0.22, 0.16, 0.28, 6), obsCompassMat);
  obsCompass.position.y = 1.62;

  // 精致纤细双轴香槟金星轨游丝环（替代笨重斜圈）
  const obsRing = new THREE.Group();
  obsRing.position.y = 1.62;
  const obsHairMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf3dca0,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const obsArcA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.009, 8, 40)), obsHairMat);
  const obsArcB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.25, 0.007, 8, 36)), obsHairMat);
  obsArcB.rotation.y = Math.PI * 0.5;
  obsRing.add(obsArcA, obsArcB);

  obsGroup.add(obsStand, obsTop, obsTopGold, obsCompass, obsRing);
  group.add(obsGroup);

  // 连接观测星盘与当前审视记忆晶棱的流光连线
  const tetherPts = new Float32Array(24 * 3);
  const tetherGeo = tracker.geo(new THREE.BufferGeometry());
  tetherGeo.setAttribute('position', new THREE.BufferAttribute(tetherPts, 3));
  const tetherMat = tracker.mat(new THREE.LineBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const tetherLine = new THREE.Line(tetherGeo, tetherMat);
  group.add(tetherLine);

  // 时空静止立体霜波球壳
  const chronoSphere = createChronoFrostSphere(THREE, tracker);
  group.add(chronoSphere.mesh);

  // 舞台正中「记忆晶棱全息展示光柱 + 双层星芒展示环」（创意亮点①激活时升腾绽放）
  const showcasePedestalGroup = new THREE.Group();
  showcasePedestalGroup.position.set(0.0, 0, -2.6);
  const showcaseShaft = H.createVolumetricShaft(tracker, {
    topR: 1.35,
    botR: 1.85,
    height: 9.2,
    color: 0x7dd3fc,
    opacity: 0.0,
  });
  showcaseShaft.mesh.position.y = 4.55;
  const showcaseHaloRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const showcaseRingA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.15, 0.026, 8, 48)), showcaseHaloRingMat);
  showcaseRingA.position.y = 4.55;
  const showcaseRingB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.58, 0.018, 8, 48)), showcaseHaloRingMat);
  showcaseRingB.position.y = 4.55;
  showcasePedestalGroup.add(showcaseShaft.mesh, showcaseRingA, showcaseRingB);
  group.add(showcasePedestalGroup);

  /* ------------------------------------------------------------------------
   * 5. 意识时停冰晷（精调至 x: -8.2, z: -0.5 完整入框左景）& 冰凌竖琴（x: 6.8, z: -0.4）
   * ------------------------------------------------------------------------ */
  const sundialGroup = new THREE.Group();
  sundialGroup.position.set(-8.2, 0, -0.5);
  const sdBase = buildSculptedPorcelainStand({ baseR: 0.64, waistR: 0.27, topR: 0.66, height: 0.96, radialSegs: 32, flutes: 12 });
  const sdDialMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: sundialTex,
    emissiveMap: sundialTex,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.72,
    roughness: 0.16,
    metalness: 0.20,
  }));
  const sdDial = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.84, 0.86, 0.08, 40)), sdDialMat);
  sdDial.position.y = 1.02;
  sdDial.rotation.x = 0.24;
  const sdDialRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.85, 0.026, 10, 48)), throneGoldMat);
  sdDialRim.rotation.x = Math.PI * 0.5 + 0.24;
  sdDialRim.position.set(0, 1.05, 0.01);

  const sdRingMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.08,
    metalness: 0.34,
    clearcoat: 1.0,
  }));
  const sdRingOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.92, 0.030, 12, 48)), throneGoldMat);
  sdRingOuter.position.y = 1.88;
  const sdRingMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.68, 0.024, 10, 40)), sdRingMat);
  sdRingMid.position.y = 1.88;
  const sdRingInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.44, 0.018, 10, 36)), throneGoldMat);
  sdRingInner.position.y = 1.88;
  // 中心悬停双锥冰沙漏
  const sdNeedle = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.13, 0.26, 0.14, 0.26, 6), obsCompassMat);
  sdNeedle.position.y = 1.88;
  sundialGroup.add(sdBase, sdDial, sdDialRim, sdRingOuter, sdRingMid, sdRingInner, sdNeedle);
  group.add(sundialGroup);

  // 冰凌竖琴台（彩蛋微交互⑤ —— 顺滑 32 段雪瓷台座 + 精雕 ExtrudeGeometry 曲背古典共鸣箱 + 九弦精准锚定）
  const harpGroup = new THREE.Group();
  harpGroup.position.set(6.8, 0, -0.4);
  const harpStand = buildSculptedPorcelainStand({ baseR: 0.74, waistR: 0.46, topR: 0.64, height: 0.64, radialSegs: 32, flutes: 0 });

  // 竖琴圆润倒角雪瓷底靴（ExtrudeGeometry 优雅弧脚，紧贴底座顶面 y = 0.64）
  const bootShape = new THREE.Shape();
  bootShape.moveTo(-0.32, 0.0);
  bootShape.lineTo(0.28, 0.0);
  bootShape.quadraticCurveTo(0.34, 0.08, 0.22, 0.16);
  bootShape.lineTo(-0.26, 0.16);
  bootShape.quadraticCurveTo(-0.36, 0.08, -0.32, 0.0);
  const bootGeo = tracker.geo(new THREE.ExtrudeGeometry(bootShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.024,
    bevelSegments: 3,
    curveSegments: 12,
  }));
  bootGeo.translate(0, 0, -0.12);
  const harpBoot = new THREE.Mesh(bootGeo, thronePorcelainMat);
  harpBoot.position.set(-0.22, 0.64, 0);

  // 左前精雕顺滑水晶立柱：底 (-0.44, 0.72) -> 顶 (-0.44, 2.86)
  const harpPillar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.092, 2.14, 20)), thronePorcelainMat);
  harpPillar.position.set(-0.44, 1.79, 0);
  const harpPillarGoldBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.098, 0.016, 8, 24)), throneGoldMat);
  harpPillarGoldBot.rotation.x = Math.PI * 0.5;
  harpPillarGoldBot.position.set(-0.44, 0.78, 0);
  const harpPillarCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.115, 0.082, 0.15, 20)), throneGoldMat);
  harpPillarCollar.position.set(-0.44, 2.78, 0);
  const harpPillarCap = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.12, 0)), throneIceMat);
  harpPillarCap.scale.set(0.90, 1.42, 0.90);
  harpPillarCap.position.set(-0.44, 2.96, 0);

  // 精雕曲线音乐会竖琴共鸣音箱（ExtrudeGeometry 优雅弧背锥形音箱，精准衔接底靴 C0=(-0.32, 0.74) 至右肩 C1=(0.50, 2.02)）
  const harpC0x = -0.32;
  const harpC0y = 0.74;
  const harpC1x = 0.50;
  const harpC1y = 2.02;
  const soundDx = harpC1x - harpC0x;
  const soundDy = harpC1y - harpC0y;
  const soundLen = Math.hypot(soundDx, soundDy);
  const soundRotZ = -Math.atan2(soundDx, soundDy);

  const soundShape = new THREE.Shape();
  soundShape.moveTo(-0.04, -soundLen * 0.5);
  soundShape.lineTo(0.16, -soundLen * 0.48);
  soundShape.bezierCurveTo(0.24, -soundLen * 0.12, 0.17, soundLen * 0.24, 0.08, soundLen * 0.5);
  soundShape.lineTo(-0.04, soundLen * 0.5);
  soundShape.bezierCurveTo(-0.07, soundLen * 0.12, -0.07, -soundLen * 0.22, -0.04, -soundLen * 0.5);
  const soundBoxGeo = tracker.geo(new THREE.ExtrudeGeometry(soundShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.042,
    bevelSize: 0.032,
    bevelSegments: 3,
    curveSegments: 20,
  }));
  soundBoxGeo.translate(0, 0, -0.11);
  const harpSoundBoard = new THREE.Mesh(soundBoxGeo, thronePorcelainMat);
  harpSoundBoard.position.set((harpC0x + harpC1x) * 0.5, (harpC0y + harpC1y) * 0.5, 0);
  harpSoundBoard.rotation.z = soundRotZ;

  // 共鸣音箱外脊香槟金弧线镶边与晶透冰饰面板
  const soundSpineCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(harpC0x + 0.14, harpC0y - 0.02, 0),
    new THREE.Vector3((harpC0x + harpC1x) * 0.5 + 0.22, (harpC0y + harpC1y) * 0.5 - 0.06, 0),
    new THREE.Vector3(harpC1x + 0.06, harpC1y, 0)
  );
  const harpSoundSpine = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(soundSpineCurve, 24, 0.022, 10, false)), throneGoldMat);
  const harpShoulderGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), throneGoldMat);
  harpShoulderGem.position.set(harpC1x, harpC1y, 0);

  // 顶部 S 形优雅谐波琴颈：精准闭合连接前柱顶 (-0.44, 2.84) 与共鸣箱顶肩 (0.50, 2.02)
  const harpNeckCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-0.44, 2.84, 0),
    new THREE.Vector3(-0.10, 2.98, 0),
    new THREE.Vector3(0.14, 2.22, 0),
    new THREE.Vector3(harpC1x, harpC1y, 0)
  );
  const harpNeck = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(harpNeckCurve, 36, 0.056, 14, false)),
    throneIceMat
  );
  const harpNeckGold = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(harpNeckCurve, 36, 0.022, 10, false)),
    throneGoldMat
  );
  harpNeckGold.position.y = 0.048;
  harpGroup.add(
    harpStand, harpBoot,
    harpPillar, harpPillarGoldBot, harpPillarCap, harpPillarCollar,
    harpSoundBoard, harpSoundSpine, harpShoulderGem, harpNeck, harpNeckGold
  );

  // 9 根水晶冰弦：二分求解曲线精确交点，严丝合缝连接琴颈与弧背共鸣音箱
  const harpStrings = [];
  const harpPinGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 10));
  const harpCount = 9;
  for (let s = 0; s < harpCount; s++) {
    const t = s / (harpCount - 1);
    const sx = THREE.MathUtils.lerp(-0.28, 0.40, t);
    let lo = 0;
    let hi = 1;
    let pt = harpNeckCurve.getPoint(0.5);
    for (let iter = 0; iter < 14; iter++) {
      const mid = (lo + hi) * 0.5;
      pt = harpNeckCurve.getPoint(mid);
      if (pt.x < sx) lo = mid;
      else hi = mid;
    }
    const yTop = pt.y - 0.02;
    const yBot = harpC0y + ((sx - harpC0x) / soundDx) * soundDy + 0.03;
    const sh = Math.max(0.28, yTop - yBot);

    const sMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: s % 3 === 0 ? 0xf3dca0 : 0x7dd3fc,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const str = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, sh, 6)), sMat);
    str.position.set(sx, (yTop + yBot) * 0.5, 0);

    const topPin = new THREE.Mesh(harpPinGeo, throneGoldMat);
    topPin.rotation.x = Math.PI * 0.5;
    topPin.position.set(sx, pt.y, 0);
    harpGroup.add(str, topPin);
    harpStrings.push({ mesh: str, mat: sMat, baseX: sx });
  }
  group.add(harpGroup);

  /* ------------------------------------------------------------------------
   * 6. 左侧三座冰镜门 + 右侧梦境星门 + 最右深处「前世棱镜」圣龛与观景石座
   * ------------------------------------------------------------------------ */
  const mirrorOwn = createIceMirrorPortalArch(THREE, tracker, worldTex, mirrorTexOwn, 0x7dd3fc);
  mirrorOwn.group.position.set(-17.85, 0, -2.0);
  const mirrorStudy = createIceMirrorPortalArch(THREE, tracker, worldTex, mirrorTexStudy, 0xfbbf24);
  mirrorStudy.group.position.set(-17.85, 0, 0.0);
  const mirrorIce = createIceMirrorPortalArch(THREE, tracker, worldTex, mirrorTexIce, 0x38bdf8);
  mirrorIce.group.position.set(-17.85, 0, 2.0);
  group.add(mirrorOwn.group, mirrorStudy.group, mirrorIce.group);

  // 右前梦境虚拟决斗场星门（x: 16.5, z: 1.9）
  const duelGateGroup = new THREE.Group();
  duelGateGroup.position.set(16.55, 0, 1.95);
  duelGateGroup.rotation.y = -0.32;
  const duelRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xa78bfa,
    transparent: true,
    opacity: 0.84,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const duelRing1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.52, 0.065, 10, 42)), duelRingMat);
  duelRing1.position.y = 1.95;
  duelRing1.rotation.y = Math.PI * 0.5;
  const duelRing2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.18, 0.04, 8, 36)), tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  duelRing2.position.y = 1.95;
  duelRing2.rotation.y = Math.PI * 0.5;
  const duelCoreDisc = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(1.12, 32)),
    tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }))
  );
  duelCoreDisc.position.y = 1.95;
  duelCoreDisc.rotation.y = Math.PI * 0.5;
  duelGateGroup.add(duelRing1, duelRing2, duelCoreDisc);
  group.add(duelGateGroup);

  // 最右深处「前世棱镜」圣龛（x: 17.5, z: -2.4，彻底移除水下倒立 pastRefl 锥体！）
  const pastShrine = createPastLifePrismShrine(THREE, tracker, H, worldTex, pastLifeTex);
  pastShrine.group.position.set(17.5, 0, -2.4);
  group.add(pastShrine.group);

  // 5 处典雅浮空霜雕导视铭牌（门楣与圣龛一目了然）
  const floatingPlaques = [];
  const addPlaque = (title, sub, accentHex, x, y, z, rotY = 0, width = 1.95) => {
    const pq = createFloatingPlaque(THREE, tracker, title, sub, accentHex, width);
    pq.mesh.position.set(x, y, z);
    pq.mesh.rotation.y = rotY;
    group.add(pq.mesh);
    floatingPlaques.push({ mesh: pq.mesh, baseY: y, phase: floatingPlaques.length * 1.15 });
  };
  addPlaque('归返 · 公爵府寝室', 'VESTERIA CHAMBER', '#7dd3fc', -17.45, 4.25, -2.0, Math.PI * 0.44, 1.85);
  addPlaque('归返 · 三千册书库', 'MANOR LIBRARY', '#fbbf24', -17.45, 4.25, 0.0, Math.PI * 0.46, 1.85);
  addPlaque('归返 · 学院冰系室', 'SAINT ASRA ICE HALL', '#38bdf8', -17.45, 4.25, 2.0, Math.PI * 0.44, 1.85);
  addPlaque('梦境虚拟决斗场', 'DREAM DUEL ARENA', '#a78bfa', 16.25, 4.15, 1.95, -Math.PI * 0.38, 2.1);
  addPlaque('前世棱镜 · 宿命裂隙', 'ECHO OF PAST LIFE', '#a78bfa', 16.85, 5.45, -2.35, -Math.PI * 0.28, 2.35);

  // 凝望前世棱镜的观景槐叶冰封石座（顺滑 28 段雪瓷香槟金立座）
  const pastPedestal = new THREE.Group();
  pastPedestal.position.set(12.6, 0, -1.55);
  const ppCol = buildSculptedPorcelainStand({ baseR: 0.42, waistR: 0.18, topR: 0.36, height: 0.94, radialSegs: 28, flutes: 8 });
  const ppCube = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 0.50, 0.50)), throneIceMat);
  ppCube.position.y = 1.28;
  ppCube.rotation.set(0.32, 0.65, 0.18);
  const ppLeafCore = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.28, 0.40)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xc4b5fd, side: THREE.DoubleSide }))
  );
  ppLeafCore.position.y = 1.28;
  pastPedestal.add(ppCol, ppCube, ppLeafCore);
  group.add(pastPedestal);

  /* ------------------------------------------------------------------------
   * 7. 前景微景深点缀（镜头远角洁净自发光冰晶簇，由 near.js 可逆升级）
   * ------------------------------------------------------------------------ */
  const fgSpots = [
    [-16.2, 4.9, 1.25],
    [-8.8,  5.5, 0.80],
    [9.4,   5.4, 0.86],
    [16.4,  4.8, 1.30],
  ];
  fgSpots.forEach(([fx, fz, sc], i) => {
    const cl = createLuminousIceCluster(THREE, tracker, worldTex, texLib, {
      scale: sc,
      color: i === 3 ? 0xc4b5fd : 0xbae6fd,
      emissive: i === 3 ? 0x6366f1 : 0x1d8cf8,
    });
    cl.group.position.set(fx, -0.1, fz);
    cl.group.rotation.y = i * 1.1;
    group.add(cl.group);
  });

  // 沿步道北缘点缀的 6 盏低矮精雕雪瓷冰晶莲灯座（总高 <= 1.24m，彻底取代丑陋六棱柱墩！）
  const lanternPositions = [-13.0, -6.6, -2.8, 3.2, 8.6, 13.8];
  const crystalLanterns = [];
  const baseLotusStandProf = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.26, 0.0),
    new THREE.Vector2(0.25, 0.06),
    new THREE.Vector2(0.19, 0.12),
    new THREE.Vector2(0.20, 0.17),
    new THREE.Vector2(0.12, 0.28),
    new THREE.Vector2(0.095, 0.48),
    new THREE.Vector2(0.13, 0.60),
    new THREE.Vector2(0.21, 0.70),
    new THREE.Vector2(0.23, 0.74),
    new THREE.Vector2(0.002, 0.74),
  ];
  const baseLotusStandGeo = tracker.geo(new THREE.LatheGeometry(baseLotusStandProf, 24));
  const baseLotusGoldBotGeo = tracker.geo(new THREE.TorusGeometry(0.205, 0.012, 8, 24));
  const baseLotusGoldTopGeo = tracker.geo(new THREE.TorusGeometry(0.23, 0.014, 8, 24));
  const baseLotusPetalShape = new THREE.Shape();
  baseLotusPetalShape.moveTo(0, 0);
  baseLotusPetalShape.bezierCurveTo(0.088, 0.065, 0.10, 0.20, 0, 0.31);
  baseLotusPetalShape.bezierCurveTo(-0.10, 0.20, -0.088, 0.065, 0, 0);
  const baseLotusPetalGeo = tracker.geo(new THREE.ExtrudeGeometry(baseLotusPetalShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.007,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  baseLotusPetalGeo.translate(0, 0, -0.009);
  const baseLotusRingGeo = tracker.geo(new THREE.TorusGeometry(0.20, 0.008, 8, 24));

  lanternPositions.forEach((lx, i) => {
    const lg = new THREE.Group();
    const isVioletAccent = i === lanternPositions.length - 1;
    const base = new THREE.Mesh(baseLotusStandGeo, thronePorcelainMat);
    const gBot = new THREE.Mesh(baseLotusGoldBotGeo, throneGoldMat);
    gBot.rotation.x = Math.PI * 0.5;
    gBot.position.y = 0.175;
    const gTop = new THREE.Mesh(baseLotusGoldTopGeo, throneGoldMat);
    gTop.rotation.x = Math.PI * 0.5;
    gTop.position.y = 0.74;
    lg.add(base, gBot, gTop);

    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      const ph = new THREE.Group();
      ph.position.y = 0.74;
      ph.rotation.y = a;
      const ptMesh = new THREE.Mesh(baseLotusPetalGeo, throneIceMat);
      ptMesh.position.set(0, 0, 0.14);
      ptMesh.rotation.x = 0.42;
      ph.add(ptMesh);
      lg.add(ph);
    }

    const gemMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: isVioletAccent ? 0xc4b5fd : 0xe0f2fe,
    }));
    const gem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), gemMat);
    gem.scale.set(0.80, 1.50, 0.80);
    gem.position.y = 1.00;
    const lRing = new THREE.Mesh(baseLotusRingGeo, throneGoldMat);
    lRing.position.y = 1.00;
    lRing.rotation.x = Math.PI * 0.36;
    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: isVioletAccent ? 0x818cf8 : 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(hMat);
    sp.position.y = 1.00;
    sp.scale.set(1.15, 1.15, 1);
    lg.add(gem, lRing, sp);
    lg.position.set(lx, 0, -2.62);
    group.add(lg);
    crystalLanterns.push({ gem, lRing, hMat, phase: i * 1.1 });
  });

  /* ------------------------------------------------------------------------
   * 8. 三大动态粒子系统：320 悬浮冰晶星尘 + 120 极光晶尘喷泉 + 48 虚幻槐叶
   * ------------------------------------------------------------------------ */
  const rngP = makeRng(202607);

  // 8.1 满殿 320 颗悬浮闪烁冰晶星尘（受「意识时停冰晷」timeScale 直接冻结/慢流）
  const DUST_COUNT = 320;
  const dustGeo = tracker.geo(new THREE.PlaneGeometry(0.19, 0.19));
  const dustMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: sparkleTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.54,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const dustInst = new THREE.InstancedMesh(dustGeo, dustMat, DUST_COUNT);
  const dustData = [];
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const dustPalette = [0xe0f2fe, 0x7dd3fc, 0x5eead4, 0xc4b5fd, 0xffffff];
  for (let i = 0; i < DUST_COUNT; i++) {
    const d = {
      x: (rngP() - 0.5) * 40,
      y: 0.6 + rngP() * 14.2,
      z: -16 + rngP() * 21.5,
      vx: (rngP() - 0.5) * 0.28,
      vy: 0.08 + rngP() * 0.22,
      phase: rngP() * Math.PI * 2,
      scale: 0.45 + rngP() * 1.05,
    };
    dustData.push(d);
    dummy.position.set(d.x, d.y, d.z);
    dummy.scale.setScalar(d.scale);
    dummy.updateMatrix();
    dustInst.setMatrixAt(i, dummy.matrix);
    tmpColor.setHex(dustPalette[i % dustPalette.length]);
    dustInst.setColorAt(i, tmpColor);
  }
  dustInst.instanceMatrix.needsUpdate = true;
  if (dustInst.instanceColor) dustInst.instanceColor.needsUpdate = true;
  group.add(dustInst);

  // 8.2 极光交响爆发 · 120 枚螺旋上升冰晶星花喷泉池
  const FOUNTAIN_COUNT = 120;
  const fountainGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  const fountainMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const fountainInst = new THREE.InstancedMesh(fountainGeo, fountainMat, FOUNTAIN_COUNT);
  const fountainData = [];
  for (let i = 0; i < FOUNTAIN_COUNT; i++) {
    fountainData.push({
      ang: (i / FOUNTAIN_COUNT) * Math.PI * 10,
      rad: 0.8 + rngP() * 3.8,
      y: rngP() * 12,
      speed: 2.8 + rngP() * 3.2,
      spin: 1.2 + rngP() * 2.4,
      scale: 0.6 + rngP() * 1.1,
    });
    tmpColor.setHex(0x5eead4);
    fountainInst.setColorAt(i, tmpColor);
    dummy.position.set(0.2, -10, -2.5);
    dummy.scale.setScalar(0.001);
    dummy.updateMatrix();
    fountainInst.setMatrixAt(i, dummy.matrix);
  }
  fountainInst.instanceMatrix.needsUpdate = true;
  if (fountainInst.instanceColor) fountainInst.instanceColor.needsUpdate = true;
  fountainInst.visible = false;
  group.add(fountainInst);

  // 8.3 前世棱镜 · 48 片暖金虚幻槐叶光影粒子池
  const LEAF_COUNT = 48;
  const leafGeo = tracker.geo(new THREE.PlaneGeometry(0.32, 0.18));
  const leafMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffc87c,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, LEAF_COUNT);
  const leafData = [];
  for (let i = 0; i < LEAF_COUNT; i++) {
    leafData.push({
      x: 17.5,
      y: 2.5 + rngP() * 2.5,
      z: -2.4,
      vx: -2.2 - rngP() * 3.0,
      vy: (rngP() - 0.42) * 1.1,
      vz: 0.4 + rngP() * 1.4,
      phase: rngP() * Math.PI * 2,
      life: 0,
      maxLife: 2.8 + rngP() * 2.0,
    });
    tmpColor.setHex(i % 3 === 0 ? 0xfb923c : i % 3 === 1 ? 0xfef08a : 0xf472b6);
    leafInst.setColorAt(i, tmpColor);
    dummy.position.set(17.5, -10, -2.4);
    dummy.scale.setScalar(0.001);
    dummy.updateMatrix();
    leafInst.setMatrixAt(i, dummy.matrix);
  }
  leafInst.instanceMatrix.needsUpdate = true;
  if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
  leafInst.visible = false;
  group.add(leafInst);

  /* ------------------------------------------------------------------------
   * 9. 精选 5 盏场景核心 PointLight（严控预算 <= 6 盏，均衡光比绝不过曝）
   * ------------------------------------------------------------------------ */
  const throneLight = new THREE.PointLight(0x2dd4bf, 2.0, 22, 1.6);
  throneLight.position.set(0.2, 3.8, -1.6);

  const showcaseLight = new THREE.PointLight(0x7dd3fc, 1.4, 18, 1.6);
  showcaseLight.position.set(0.0, 5.2, -2.4);

  const leftMirrorLight = new THREE.PointLight(0x60a5fa, 1.6, 16, 1.7);
  leftMirrorLight.position.set(-14.6, 3.2, 0.0);

  const rightHallLight = new THREE.PointLight(0x818cf8, 1.5, 16, 1.7);
  rightHallLight.position.set(10.8, 3.4, 0.4);

  const pastWarmLight = new THREE.PointLight(0x818cf8, 1.5, 14, 1.6);
  pastWarmLight.position.set(16.2, 2.8, -1.8);

  group.add(throneLight, showcaseLight, leftMirrorLight, rightHallLight, pastWarmLight);

  /* ------------------------------------------------------------------------
   * 10. 权威 5 连通出口（H.buildPortalsFromMeta）与 5 个微交互引导光阵
   * ------------------------------------------------------------------------ */
  const safeMeta = meta && Array.isArray(meta.connections)
    ? meta
    : {
        id: SCENE_META.id,
        connections: [
          { to: 'ownroom', label: '浮出意识·回到公爵府房间', side: 'left' },
          { to: 'study', label: '归返公爵府图书室', side: 'left' },
          { to: 'ice_class', label: '归返学院冰系教室', side: 'left' },
          { to: 'dream_duel_arena', label: '步入梦境虚拟决斗场', side: 'right' },
          { to: 'prologue_crosswalk', label: '凝望最深处棱镜·重溯前世记忆', side: 'right' },
        ],
      };

  const portalOverrides = {
    ownroom:            { x: -16.8, z: -2.0, spawnX: -14.5, spawnZ: -1.6, radius: 1.45, color: 0x7dd3fc },
    study:              { x: -16.8, z: 0.0,  spawnX: -14.5, spawnZ: 0.0,  radius: 1.45, color: 0xfbbf24 },
    ice_class:          { x: -16.8, z: 2.0,  spawnX: -14.5, spawnZ: 1.6,  radius: 1.45, color: 0x38bdf8 },
    dream_duel_arena:   { x: 15.8,  z: 1.5,  spawnX: 13.9,  spawnZ: 1.2,  radius: 1.70, color: 0xa78bfa },
    prologue_crosswalk: { x: 17.2,  z: -1.4, spawnX: 15.2,  spawnZ: -0.9, radius: 1.65, color: 0x818cf8 },
  };

  const portalPack = H.buildPortalsFromMeta(tracker, group, safeMeta, portalOverrides, SCENE_META.walkBounds);
  // 设定玩家初次进入冰晶宫殿的优雅中央落点
  portalPack.spawns.default = [0.2, 1.35];

  // 为全部 5 个微交互创建清晰的 H.createFloorMarker 地面引导光阵
  const interMarkers = [];
  const addInterMarker = (x, z, color, radius = 0.84) => {
    const mk = H.createFloorMarker(tracker, { color, radius, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    interMarkers.push(mk);
    return mk;
  };
  addInterMarker(-3.5, 0.7, 0x38bdf8, 0.88);  // 冻结记忆晶棱·时停审视
  addInterMarker(0.2, -0.6, 0x2dd4bf, 0.96);  // 七座山极光交响
  addInterMarker(-8.2, 0.6, 0x93c5fd, 0.82);  // 意识时停冰晷（与 sundialGroup x=-8.2 精准对齐）
  addInterMarker(12.6, -0.8, 0xa78bfa, 0.84); // 凝望前世棱镜
  addInterMarker(6.8, 0.9, 0xc4b5fd, 0.78);   // 冰凌竖琴独奏

  /* ------------------------------------------------------------------------
   * 11. 实时状态机与帧内安全音效调度队列（零内存泄漏、零切场幽灵音效）
   * ------------------------------------------------------------------------ */
  const state = {
    // 创意亮点①：冻结记忆晶棱·时停审视
    selectedPrismIdx: -1,
    inspectedCount: 0,
    freezePulseTimer: 0,      // 审视触发的短暂全场凝滞计时（秒）
    chronoWaveAge: -1,        // 立体霜波扩张进度（>=0 激活）
    chronoWaveOrigin: new THREE.Vector3(0, 1.5, -1.0),
    chronoWaveColor: new THREE.Color(0x7dd3fc),

    // 创意亮点②：七座山极光交响
    movementIdx: 0,
    curColorA: new THREE.Color(AURORA_MOVEMENTS[0].colorA),
    curColorB: new THREE.Color(AURORA_MOVEMENTS[0].colorB),
    targetColorA: new THREE.Color(AURORA_MOVEMENTS[0].colorA),
    targetColorB: new THREE.Color(AURORA_MOVEMENTS[0].colorB),
    symphonyBoost: 0,         // 交响爆发亮度衰减值
    cascadeAge: -1,           // 柱廊与七座山峰共鸣光浪扩散时间
    fountainTimer: 0,         // 螺旋极光星花喷泉持续计时

    // 微交互③：意识时停冰晷
    timeModeIdx: 0,
    timeScaleCur: 1.0,
    simTime: 0,

    // 微交互④：凝望前世棱镜
    pastWhisperIdx: 0,
    pastBeamBoost: 0,
    pastLeafTimer: 0,

    // 微交互⑤：冰凌竖琴
    harpMelodyIdx: 0,
    harpPluckTimer: 0,

    // 帧内安全音效队列 [{ delay, kind, fn }]
    sfxQueue: [],
  };

  function scheduleSfx(api, kind, delaySec) {
    state.sfxQueue.push({ remain: delaySec, kind, play: api.playSfx });
  }

  function spawnPastLeaves() {
    state.pastLeafTimer = 4.6;
    leafInst.visible = true;
    for (let i = 0; i < LEAF_COUNT; i++) {
      const ld = leafData[i];
      ld.x = 17.2 + (rngP() - 0.5) * 1.2;
      ld.y = 1.6 + rngP() * 3.4;
      ld.z = -2.4 + (rngP() - 0.5) * 1.6;
      ld.vx = -2.4 - rngP() * 3.2;
      ld.vy = (rngP() - 0.45) * 0.9;
      ld.vz = 0.35 + rngP() * 1.35;
      ld.life = 0;
    }
  }

  function triggerChronoWave(x, y, z, colHex) {
    state.chronoWaveOrigin.set(x, y, z);
    state.chronoWaveColor.setHex(colHex);
    state.chronoWaveAge = 0;
    iceLake.mat.uniforms.uWaveOrigin.value.set(x, z);
    iceLake.mat.uniforms.uWaveColor.value.setHex(colHex);
  }

  /* ------------------------------------------------------------------------
   * 12. 全部 5 个深度多阶段微交互定义
   * ------------------------------------------------------------------------ */
  const interactables = [
    // 创意亮点①：冻结记忆晶棱·时停审视
    {
      id: 'inspect_memory_prism',
      label: '冻结记忆晶棱·时停审视',
      prompt: '按 [E] 审视下一枚冻结记忆晶棱（1→7循环）',
      x: -3.5,
      z: 0.7,
      radius: 2.15,
      onInteract(api) {
        state.selectedPrismIdx = (state.selectedPrismIdx + 1) % MEMORY_PRISMS_DATA.length;
        state.inspectedCount += 1;
        const spec = MEMORY_PRISMS_DATA[state.selectedPrismIdx];

        // 启动 2.8 秒时停凝滞 + 立体霜波扩张环
        state.freezePulseTimer = 2.8;
        triggerChronoWave(-3.5, 1.6, -0.55, spec.color);

        api.playSfx('crystal');
        scheduleSfx(api, 'chime', 0.22);
        api.triggerAtmospherePulse({
          color: spec.color,
          intensity: 7.2,
          x: 0.0,
          y: 4.8,
          z: -2.5,
        });

        // 完成一整轮 7 枚审视的彩蛋全鸣
        if (state.inspectedCount > 0 && state.inspectedCount % 7 === 0) {
          scheduleSfx(api, 'magic', 0.45);
          state.symphonyBoost = Math.max(state.symphonyBoost, 0.85);
          api.notify(`${spec.whisper}（✦ 七重记忆全数共鸣！）`, 5600);
        } else {
          api.notify(spec.whisper, 5200);
        }
      },
    },

    // 创意亮点②：七座山极光交响
    {
      id: 'aurora_symphony',
      label: '七座山极光交响',
      prompt: '按 [E] 激活冰晶宝座 · 奏响七座山极光交响',
      x: 0.2,
      z: -0.6,
      radius: 2.2,
      onInteract(api) {
        state.movementIdx = (state.movementIdx + 1) % AURORA_MOVEMENTS.length;
        const mv = AURORA_MOVEMENTS[state.movementIdx];
        state.targetColorA.setHex(mv.colorA);
        state.targetColorB.setHex(mv.colorB);
        state.symphonyBoost = 1.65;
        state.cascadeAge = 0.0;
        state.fountainTimer = 5.4;
        fountainInst.visible = true;

        // 重置喷泉粒子高度与新乐章色相
        const cA = new THREE.Color(mv.colorA);
        const cB = new THREE.Color(mv.colorB);
        for (let i = 0; i < FOUNTAIN_COUNT; i++) {
          fountainData[i].y = (i / FOUNTAIN_COUNT) * 3.5;
          tmpColor.copy(cA).lerp(cB, (i % 10) / 10);
          fountainInst.setColorAt(i, tmpColor);
        }
        if (fountainInst.instanceColor) fountainInst.instanceColor.needsUpdate = true;

        triggerChronoWave(0.2, 1.8, -1.8, mv.pulseCol);

        // 管风琴 + 双重冰晶和弦交响编排
        api.playSfx('organ');
        scheduleSfx(api, 'chime', 0.28);
        scheduleSfx(api, 'crystal', 0.62);
        api.triggerAtmospherePulse({
          color: mv.pulseCol,
          intensity: 8.5,
          x: 0.2,
          y: 5.5,
          z: -2.0,
        });
        api.notify(`【${mv.name}】${mv.desc}`, 5000);
      },
    },

    // 微交互③：意识时停冰晷（与 sundialGroup x = -8.2 同步对齐）
    {
      id: 'time_sundial',
      label: '意识时停冰晷',
      prompt: '按 [E] 拨动意识时停冰晷（静止 / 慢流 / 流动）',
      x: -8.2,
      z: 0.6,
      radius: 2.05,
      onInteract(api) {
        state.timeModeIdx = (state.timeModeIdx + 1) % TIME_MODES.length;
        const mode = TIME_MODES[state.timeModeIdx];
        triggerChronoWave(-8.2, 1.8, -0.5, mode.color);
        api.playSfx(mode.sfx);
        api.triggerAtmospherePulse({
          color: mode.color,
          intensity: 5.4,
          x: -8.2,
          y: 2.4,
          z: -0.4,
        });
        api.notify(mode.msg, 4400);
      },
    },

    // 微交互④：凝望前世棱镜
    {
      id: 'past_life_prism',
      label: '凝望前世棱镜',
      prompt: '按 [E] 凝望前世棱镜深处的夕阳与雨夜霓虹',
      x: 12.6,
      z: -0.8,
      radius: 2.05,
      onInteract(api) {
        const msg = PAST_LIFE_WHISPERS[state.pastWhisperIdx % PAST_LIFE_WHISPERS.length];
        state.pastWhisperIdx += 1;
        state.pastBeamBoost = 1.65;
        spawnPastLeaves();
        triggerChronoWave(17.5, 2.8, -2.4, 0xfb923c);

        api.playSfx('bell');
        scheduleSfx(api, 'wind', 0.35);
        api.triggerAtmospherePulse({
          color: 0xfb923c,
          intensity: 7.0,
          x: 16.5,
          y: 3.2,
          z: -2.0,
        });
        api.notify(msg, 5200);
      },
    },

    // 微交互⑤：冰凌竖琴 · 静心独奏
    {
      id: 'frost_harp_resonance',
      label: '冰凌竖琴·静心独奏',
      prompt: '按 [E] 轻拨水晶冰弦 · 聆听宫殿清音',
      x: 6.8,
      z: 0.9,
      radius: 1.95,
      onInteract(api) {
        const mel = HARP_MELODIES[state.harpMelodyIdx % HARP_MELODIES.length];
        state.harpMelodyIdx += 1;
        state.harpPluckTimer = 2.4;
        triggerChronoWave(6.8, 1.2, -0.4, mel.color);

        api.playSfx(mel.sfx);
        scheduleSfx(api, 'chime', 0.24);
        api.triggerAtmospherePulse({
          color: mel.color,
          intensity: 4.6,
          x: 6.8,
          y: 2.2,
          z: -0.2,
        });
        api.notify(mel.msg, 4400);
      },
    },
  ];

  /* ------------------------------------------------------------------------
   * 13. 逐帧电影级动态更新 update(dt, elapsed, env)
   * ------------------------------------------------------------------------ */
  const tmpShowcaseTarget = new THREE.Vector3(0.0, 4.55, -2.6);
  const tmpObsOrigin = new THREE.Vector3(-3.5, 1.68, -0.55);
  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();
  const tmpZenith = new THREE.Color();
  const tmpMid = new THREE.Color();
  const tmpHor = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(dt, 0.08);
    const sun = env.sunFactor || 0;
    const dusk = env.duskFactor || 0;
    const night = env.nightFactor !== undefined ? env.nightFactor : 1;
    const flash = env.lightningFlash || 0;
    const fogD = env.fogDensity || 0;
    const px = env.playerX || 0;
    const pz = env.playerZ || 0.5;

    // 1. 帧内安全音效队列派发
    for (let i = state.sfxQueue.length - 1; i >= 0; i--) {
      state.sfxQueue[i].remain -= safeDt;
      if (state.sfxQueue[i].remain <= 0) {
        const item = state.sfxQueue.splice(i, 1)[0];
        if (typeof item.play === 'function') item.play(item.kind);
      }
    }

    // 2. 意识时停冰晷时间流速平滑过渡
    const targetScale = TIME_MODES[state.timeModeIdx].scale;
    state.timeScaleCur += (targetScale - state.timeScaleCur) * (1 - Math.exp(-safeDt * 6.5));
    state.simTime += safeDt * state.timeScaleCur;
    const simT = state.simTime;

    // 3. 极光乐章色彩平滑渐变 & 交响能量衰减
    const colLerp = 1 - Math.exp(-safeDt * 2.4);
    state.curColorA.lerp(state.targetColorA, colLerp);
    state.curColorB.lerp(state.targetColorB, colLerp);
    state.symphonyBoost = Math.max(0, state.symphonyBoost - safeDt * 0.34);
    state.pastBeamBoost = Math.max(0, state.pastBeamBoost - safeDt * 0.38);
    state.freezePulseTimer = Math.max(0, state.freezePulseTimer - safeDt);
    state.harpPluckTimer = Math.max(0, state.harpPluckTimer - safeDt);

    // 4. 更新内部星空冰穹（优雅呼应 清晨/黄昏/夜晚 与 闪电）
    tmpZenith.setHex(0x040b1d).lerp(tmpColA.setHex(0x16396b), sun * 0.65).lerp(tmpColB.setHex(0x1e1638), dusk * 0.55);
    tmpMid.setHex(0x0b1f44).lerp(tmpColA.setHex(0x3b78b8), sun * 0.62).lerp(tmpColB.setHex(0x4b2852), dusk * 0.52);
    tmpHor.setHex(0x16396b).lerp(tmpColA.setHex(0x8ec5ea), sun * 0.55).lerp(tmpColB.setHex(0x8a4b68), dusk * 0.50);

    starryDome.mesh.position.x = px * 0.25;
    starryDome.mat.uniforms.uTime.value = simT;
    starryDome.mat.uniforms.uZenithColor.value.copy(tmpZenith);
    starryDome.mat.uniforms.uMidColor.value.copy(tmpMid);
    starryDome.mat.uniforms.uHorizonColor.value.copy(tmpHor);
    starryDome.mat.uniforms.uAuroraTint.value.copy(state.curColorA);
    starryDome.mat.uniforms.uAuroraBoost.value = 0.45 + state.symphonyBoost * 0.55;
    starryDome.mat.uniforms.uFlash.value = flash;
    starryDome.mat.uniforms.uStarBright.value = (0.45 + night * 0.65 + dusk * 0.25) * (1.0 - fogD * 0.45);

    // 5. 更新三层 GLSL 流动极光幕（柔和丝纱轻拂，保留远景画卷通透度不冲白）
    const aurBase = (0.58 + night * 0.22 + dusk * 0.14 + sun * 0.08) * (1.0 - fogD * 0.24);
    const aurBoost = Math.min(1.50, aurBase + state.symphonyBoost * 0.40 + flash * 0.22);
    auroraFront.mat.uniforms.uTime.value = simT;
    auroraFront.mat.uniforms.uColorA.value.copy(state.curColorA);
    auroraFront.mat.uniforms.uColorB.value.copy(state.curColorB);
    auroraFront.mat.uniforms.uBoost.value = aurBoost;

    auroraMid.mat.uniforms.uTime.value = simT * 0.90;
    auroraMid.mat.uniforms.uColorA.value.copy(state.curColorA).lerp(tmpColA.setHex(0x818cf8), 0.32);
    auroraMid.mat.uniforms.uColorB.value.copy(state.curColorB);
    auroraMid.mat.uniforms.uBoost.value = aurBoost * 0.90;

    auroraBack.mat.uniforms.uTime.value = simT * 0.72;
    auroraBack.mat.uniforms.uColorA.value.copy(state.curColorB);
    auroraBack.mat.uniforms.uColorB.value.copy(state.curColorA);
    auroraBack.mat.uniforms.uBoost.value = aurBoost * 0.84;

    // 6. 更新无垠镜面玄冰湖着色器（含实时玩家脚步冰莲与交互波纹）
    const lakeU = iceLake.mat.uniforms;
    lakeU.uTime.value = simT;
    lakeU.uRealTime.value = elapsed;
    lakeU.uPlayerPos.value.set(px, pz);
    lakeU.uAuroraColorA.value.copy(state.curColorA);
    lakeU.uAuroraColorB.value.copy(state.curColorB);
    lakeU.uAuroraBoost.value = 0.46 + state.symphonyBoost * 0.55;
    lakeU.uPastGlow.value = 0.28 + state.pastBeamBoost * 0.52 + dusk * 0.18;
    lakeU.uSunFactor.value = sun;
    lakeU.uDuskFactor.value = dusk;
    lakeU.uFlash.value = flash;
    lakeU.uFogDensity.value = fogD;

    // 7. 时空静止立体霜波球与湖面冲击环扩张
    if (state.chronoWaveAge >= 0) {
      state.chronoWaveAge += safeDt;
      const dur = 1.95;
      const prog = state.chronoWaveAge / dur;
      if (prog >= 1.0) {
        state.chronoWaveAge = -1;
        chronoSphere.mesh.visible = false;
        lakeU.uWaveStrength.value = 0.0;
      } else {
        const ease = 1 - Math.pow(1 - prog, 2.4);
        const rad = 0.6 + ease * 24.5;
        chronoSphere.mesh.visible = true;
        chronoSphere.mesh.position.copy(state.chronoWaveOrigin);
        chronoSphere.mesh.scale.setScalar(rad * 0.58);
        chronoSphere.mat.uniforms.uColor.value.copy(state.chronoWaveColor);
        chronoSphere.mat.uniforms.uAlpha.value = (1.0 - prog) * 0.56;
        chronoSphere.mat.uniforms.uTime.value = elapsed;

        lakeU.uWaveRadius.value = rad;
        lakeU.uWaveStrength.value = (1.0 - prog) * 0.85;
      }
    }

    // 8. 创意亮点②：柱廊 12 柱柔和冰脉 + 远方七座山星辉共鸣级联传播
    if (state.cascadeAge >= 0) {
      state.cascadeAge += safeDt;
      if (state.cascadeAge > 5.2) state.cascadeAge = -1;
    }

    for (let i = 0; i < pillars.length; i++) {
      const pl = pillars[i];
      let wave = 0;
      if (state.cascadeAge >= 0) {
        const hitT = pl.distFromThrone * 0.085;
        const delta = state.cascadeAge - hitT;
        if (delta > 0 && delta < 1.8) {
          wave = Math.sin((delta / 1.8) * Math.PI);
        }
      }
      const idlePulse = 0.35 + 0.10 * Math.sin(simT * 1.4 + pl.idx * 0.7);
      const glow = idlePulse + wave * 0.90 + state.symphonyBoost * 0.20 + flash * 0.32;
      pl.coreMat.color.copy(state.curColorA).lerp(state.curColorB, (pl.idx % 4) / 3);
      pl.coreMat.opacity = Math.min(0.40, 0.10 + wave * 0.22 + state.symphonyBoost * 0.08);
      pl.haloMat.color.copy(pl.coreMat.color);
      pl.haloMat.opacity = Math.min(0.28, 0.08 + glow * 0.08);
      pl.iceBodyMat.emissive.copy(pl.coreMat.color);
      pl.iceBodyMat.emissiveIntensity = 0.10 + wave * 0.42 + state.symphonyBoost * 0.12;
      // 柱脚自发光冰蓝晶簇同步响应极光交响光浪
      for (let c = 0; c < pl.clusterMats.length; c++) {
        pl.clusterMats[c].emissive.copy(pl.coreMat.color);
        pl.clusterMats[c].emissiveIntensity = 0.38 + wave * 0.62 + state.symphonyBoost * 0.20;
      }
    }

    // 四分肋拱穹顶脉动与星霜锁石微旋
    archIceMat.emissive.copy(state.curColorA).lerp(state.curColorB, 0.4);
    archIceMat.emissiveIntensity = 0.14 + state.symphonyBoost * 0.18 + flash * 0.18;
    archSpineMat.color.copy(state.curColorB);
    archSpineMat.opacity = 0.28 + state.symphonyBoost * 0.18;
    for (let i = 0; i < vaultBosses.length; i++) {
      vaultBosses[i].rotation.y = simT * 0.22 * (i % 2 === 0 ? 1 : -1);
    }

    for (let i = 0; i < sevenMountains.peaks.length; i++) {
      const pk = sevenMountains.peaks[i];
      let pWave = 0;
      if (state.cascadeAge >= 0) {
        const hitT = 1.15 + pk.distFromCenter * 0.26;
        const delta = state.cascadeAge - hitT;
        if (delta > 0 && delta < 2.2) {
          pWave = Math.sin((delta / 2.2) * Math.PI);
        }
      }
      pk.haloMat.color.copy(state.curColorA).lerp(state.curColorB, pk.idx / 6);
      pk.haloMat.opacity = Math.min(0.32, 0.055 + pWave * 0.22 + state.symphonyBoost * 0.06);
    }

    // 中央冰晶宝座极光球与克制体积光束动画
    auroraOrb.rotation.y = simT * 0.95 + state.symphonyBoost * 0.6;
    auroraOrb.rotation.x = Math.sin(simT * 0.7) * 0.28;
    auroraOrb.position.y = 4.62 + Math.sin(simT * 1.8) * 0.14;
    auroraOrbRing.rotation.set(Math.PI * 0.35 + simT * 0.5, simT * 0.75, 0);
    auroraOrbRing.position.y = auroraOrb.position.y;
    auroraCoreMat.color.copy(state.curColorA);
    auroraOrbHaloMat.color.copy(state.curColorA);
    auroraOrbHaloMat.opacity = Math.min(0.46, 0.22 + state.symphonyBoost * 0.16);
    throneShaft.setState(state.curColorA.getHex(), 0.045 + state.symphonyBoost * 0.06 + night * 0.015, elapsed);
    throneLight.color.copy(state.curColorA);
    throneLight.intensity = 1.8 + state.symphonyBoost * 1.6 + Math.sin(elapsed * 2.2) * 0.15;

    // 两侧星霜吊灯随时间流速优雅旋动与极光共振
    chandelierLeft.group.rotation.z = Math.sin(simT * 0.45) * 0.022;
    chandelierLeft.outerCrown.rotation.y = simT * 0.24;
    chandelierLeft.innerCrown.rotation.y = -simT * 0.36;
    chandelierLeft.starCore.rotation.y = simT * 0.58;
    chandelierLeft.starCore.rotation.x = Math.sin(simT * 0.42) * 0.16;
    chandelierLeft.iceRingMat.emissive.copy(state.curColorA);
    chandelierLeft.iceRingMat.emissiveIntensity = 0.20 + state.symphonyBoost * 0.20;
    chandelierLeft.haloMat.color.copy(state.curColorA);
    chandelierLeft.haloMat.opacity = 0.16 + state.symphonyBoost * 0.12;

    chandelierRight.group.rotation.z = -Math.sin(simT * 0.45 + 1.2) * 0.022;
    chandelierRight.outerCrown.rotation.y = -simT * 0.24;
    chandelierRight.innerCrown.rotation.y = simT * 0.36;
    chandelierRight.starCore.rotation.y = -simT * 0.58;
    chandelierRight.starCore.rotation.x = Math.cos(simT * 0.42) * 0.16;
    chandelierRight.iceRingMat.emissive.copy(state.curColorB);
    chandelierRight.iceRingMat.emissiveIntensity = 0.20 + state.symphonyBoost * 0.20;
    chandelierRight.haloMat.color.copy(state.curColorB);
    chandelierRight.haloMat.opacity = 0.16 + state.symphonyBoost * 0.12;

    // 9. 创意亮点①：7 枚悬浮记忆晶棱（选中项飞至舞台中央 1.75x 展示，其余项审视期凝滞）
    const freezeOtherFactor = state.freezePulseTimer > 0 ? 0.04 : 1.0;
    const posK = 1 - Math.exp(-safeDt * 4.6);

    for (let i = 0; i < memoryPrisms.length; i++) {
      const mp = memoryPrisms[i];
      const isSelected = i === state.selectedPrismIdx;

      if (isSelected) {
        const hoverY = tmpShowcaseTarget.y + Math.sin(elapsed * 2.4) * 0.18;
        mp.curPos.lerp(tmpColTarget(tmpShowcaseTarget.x, hoverY, tmpShowcaseTarget.z), posK);
        mp.curScale += (1.75 - mp.curScale) * posK;
        mp.group.rotation.y += safeDt * 1.35;
        mp.ring1.rotation.z += safeDt * 1.8;
        mp.ring2.rotation.x -= safeDt * 1.4;
        mp.shellMat.emissive.setHex(mp.spec.emissive);
        mp.shellMat.emissiveIntensity = 0.88 + 0.24 * Math.sin(elapsed * 4.5);
        mp.haloMat.opacity = 0.56;
        mp.spotMat.opacity = 0.48;

        // 实时更新观测星盘到当前展示晶棱的流光弧线
        const arr = tetherGeo.attributes.position.array;
        for (let k = 0; k < 24; k++) {
          const u = k / 23;
          const arcY = Math.sin(u * Math.PI) * 1.35;
          arr[k * 3]     = THREE.MathUtils.lerp(tmpObsOrigin.x, mp.curPos.x, u);
          arr[k * 3 + 1] = THREE.MathUtils.lerp(tmpObsOrigin.y, mp.curPos.y, u) + arcY;
          arr[k * 3 + 2] = THREE.MathUtils.lerp(tmpObsOrigin.z, mp.curPos.z, u);
        }
        tetherGeo.attributes.position.needsUpdate = true;
        tetherMat.color.setHex(mp.spec.color);
        tetherMat.opacity = 0.62;

        showcaseLight.color.setHex(mp.spec.color);
        showcaseLight.intensity = 2.6 + 0.4 * Math.sin(elapsed * 4.0);
        obsCompassMat.color.setHex(mp.spec.color);

        // 舞台正中全息记忆光柱与双层旋转星芒展示环绽放
        showcaseShaft.setState(mp.spec.color, 0.14 + 0.04 * Math.sin(elapsed * 3.2), elapsed);
        showcaseHaloRingMat.color.setHex(mp.spec.color);
        showcaseHaloRingMat.opacity = 0.52 + 0.12 * Math.sin(elapsed * 3.8);
        showcaseRingA.rotation.set(Math.PI * 0.42, elapsed * 0.9, elapsed * 0.4);
        showcaseRingB.rotation.set(-Math.PI * 0.36, -elapsed * 0.72, 0.25);
      } else {
        const bobY = mp.homePos.y + Math.sin(simT * 1.25 + mp.phase) * 0.24 * freezeOtherFactor;
        mp.curPos.lerp(tmpColTarget(mp.homePos.x, bobY, mp.homePos.z), posK);
        mp.curScale += (1.0 - mp.curScale) * posK;
        const spin = safeDt * state.timeScaleCur * freezeOtherFactor;
        mp.group.rotation.y += spin * (0.55 + (i % 3) * 0.15);
        mp.ring1.rotation.z += spin * 0.85;
        mp.ring2.rotation.x -= spin * 0.65;
        const frostTint = Math.min(1.0, state.freezePulseTimer * 0.65);
        mp.shellMat.emissive.setHex(mp.spec.emissive).lerp(tmpColA.setHex(0xbae6fd), frostTint * 0.72);
        mp.shellMat.emissiveIntensity = 0.36 + 0.12 * Math.sin(simT * 2.0 + mp.phase) + frostTint * 0.35;
        mp.haloMat.opacity = 0.30;
        mp.spotMat.opacity = 0.18;
      }

      mp.group.position.copy(mp.curPos);
      mp.group.scale.setScalar(mp.curScale);
    }

    if (state.selectedPrismIdx < 0) {
      tetherMat.opacity = 0.0;
      showcaseShaft.setState(0x7dd3fc, 0.0, elapsed);
      showcaseHaloRingMat.opacity = 0.0;
      showcaseLight.color.copy(state.curColorB);
      showcaseLight.intensity = 1.2 + state.symphonyBoost * 1.0;
    }

    // 观测星盘小晶棱与纤细星轨游丝环旋转
    obsCompass.rotation.y = elapsed * 1.4;
    obsRing.rotation.y = elapsed * 0.7;
    obsRing.rotation.z = Math.sin(elapsed * 0.6) * 0.18;

    // 10. 意识时停冰晷三环动画（受 timeScaleCur 驱动，绝对静止时三环完美锁停！）
    sdRingOuter.rotation.y = simT * 0.65;
    sdRingOuter.rotation.x = Math.sin(simT * 0.4) * 0.35;
    sdRingMid.rotation.z = -simT * 1.05;
    sdRingMid.rotation.x = Math.PI * 0.35;
    sdRingInner.rotation.y = simT * 1.65;
    sdRingInner.rotation.z = simT * 0.85;
    sdNeedle.rotation.y = simT * 2.1;
    sdDialMat.emissiveIntensity = state.timeModeIdx === 1 ? 1.15 : 0.72;

    // 11. 冰凌竖琴琴弦震颤动画
    for (let s = 0; s < harpStrings.length; s++) {
      const hs = harpStrings[s];
      if (state.harpPluckTimer > 0) {
        const wave = Math.sin(elapsed * 42 + s * 1.3) * 0.025 * (state.harpPluckTimer / 2.4);
        hs.mesh.position.x = hs.baseX + wave;
        hs.mat.opacity = 0.94;
      } else {
        hs.mesh.position.x = hs.baseX;
        hs.mat.opacity = 0.60 + 0.12 * Math.sin(simT * 2.0 + s);
      }
    }

    // 12. 梦境星门与最右「前世棱镜」圣龛动态动画
    duelRing1.rotation.x = simT * 0.55;
    duelRing2.rotation.x = -simT * 0.85;

    pastShrine.mainPrism.rotation.y = elapsed * 0.52;
    pastShrine.mainPrism.position.y = 3.05 + Math.sin(elapsed * 1.4) * 0.16;
    pastShrine.ringA.rotation.z = elapsed * 0.72;
    pastShrine.ringB.rotation.z = -elapsed * 0.58;
    pastShrine.prismMat.emissiveIntensity = 0.80 + state.pastBeamBoost * 0.55 + dusk * 0.16;
    pastShrine.warmHaloMat.opacity = Math.min(0.62, 0.28 + state.pastBeamBoost * 0.24);
    pastShrine.warmShaft.setState(0x7dd3fc, 0.07 + state.pastBeamBoost * 0.12 + dusk * 0.03, elapsed);
    pastShrine.neonShaft.setState(0xa78bfa, 0.055 + state.pastBeamBoost * 0.10 + night * 0.025, elapsed);
    pastWarmLight.intensity = 1.4 + state.pastBeamBoost * 2.0 + Math.sin(elapsed * 3.1) * 0.15;
    ppCube.rotation.y = elapsed * 0.45;
    ppLeafCore.rotation.y = elapsed * 0.45;

    // 步道北缘雪瓷冰莲灯座柔和脉动
    for (let i = 0; i < crystalLanterns.length; i++) {
      const cl = crystalLanterns[i];
      cl.gem.rotation.y = simT * 0.9 + cl.phase;
      cl.gem.position.y = 1.00 + Math.sin(simT * 1.9 + cl.phase) * 0.04;
      if (cl.lRing) cl.lRing.rotation.z = -simT * 0.75 + cl.phase;
      cl.hMat.opacity = 0.20 + 0.08 * Math.sin(elapsed * 2.6 + cl.phase);
    }

    // 13. 更新 320 颗满殿悬浮冰晶星尘（绝对静止时完全悬停在半空！）
    const dustStep = safeDt * state.timeScaleCur * (state.freezePulseTimer > 0 ? 0.08 : 1.0);
    for (let i = 0; i < DUST_COUNT; i++) {
      const d = dustData[i];
      d.x += (d.vx + Math.sin(simT * 0.6 + d.phase) * 0.18) * dustStep;
      d.y += d.vy * dustStep;
      if (d.y > 15.2) {
        d.y = 0.5;
        d.x = (rngP() - 0.5) * 40;
      }
      if (d.x > 21) d.x = -21;
      if (d.x < -21) d.x = 21;

      // 竖琴弹奏时温和牵引近处星尘微旋
      if (state.harpPluckTimer > 0 && Math.abs(d.x - 6.8) < 5.0) {
        d.x += (6.8 - d.x) * safeDt * 0.35;
      }

      const tw = 0.62 + 0.38 * Math.sin(simT * 2.8 + d.phase);
      dummy.position.set(d.x, d.y, d.z);
      dummy.rotation.set(0, 0, simT * 0.5 + d.phase);
      dummy.scale.setScalar(d.scale * tw);
      dummy.updateMatrix();
      dustInst.setMatrixAt(i, dummy.matrix);
    }
    dustInst.instanceMatrix.needsUpdate = true;

    // 14. 更新极光交响 120 枚螺旋上升星花喷泉
    if (state.fountainTimer > 0) {
      state.fountainTimer = Math.max(0, state.fountainTimer - safeDt);
      const fade = Math.min(1.0, state.fountainTimer * 0.65);
      fountainMat.opacity = fade * 0.78;
      for (let i = 0; i < FOUNTAIN_COUNT; i++) {
        const f = fountainData[i];
        f.y += f.speed * safeDt;
        f.ang += f.spin * safeDt;
        if (f.y > 15.5) f.y = 0.3;
        const spiralR = f.rad * (0.45 + (f.y / 15.5) * 1.15);
        dummy.position.set(0.2 + Math.cos(f.ang) * spiralR, f.y, -2.5 + Math.sin(f.ang) * spiralR);
        dummy.rotation.set(f.ang, f.ang * 1.3, 0);
        dummy.scale.setScalar(f.scale * (0.5 + 0.5 * Math.sin(elapsed * 6 + i)));
        dummy.updateMatrix();
        fountainInst.setMatrixAt(i, dummy.matrix);
      }
      fountainInst.instanceMatrix.needsUpdate = true;
      if (state.fountainTimer <= 0) fountainInst.visible = false;
    }

    // 15. 更新前世棱镜 48 片暖金虚幻槐叶粒子
    if (state.pastLeafTimer > 0) {
      state.pastLeafTimer = Math.max(0, state.pastLeafTimer - safeDt);
      leafMat.opacity = Math.min(0.84, state.pastLeafTimer * 0.45);
      for (let i = 0; i < LEAF_COUNT; i++) {
        const ld = leafData[i];
        ld.life += safeDt;
        ld.x += ld.vx * safeDt;
        ld.y += (ld.vy + Math.sin(elapsed * 2.5 + ld.phase) * 0.45) * safeDt;
        ld.z += (ld.vz + Math.cos(elapsed * 2.0 + ld.phase) * 0.35) * safeDt;
        if (ld.life > ld.maxLife || ld.x < -12) {
          ld.x = 17.4;
          ld.y = 2.0 + (i % 7) * 0.4;
          ld.z = -2.4;
          ld.life = 0;
        }
        dummy.position.set(ld.x, ld.y, ld.z);
        dummy.rotation.set(elapsed * 2.2 + ld.phase, elapsed * 3.1 + ld.phase, Math.sin(elapsed * 2.4 + ld.phase));
        dummy.scale.setScalar(0.85 + 0.35 * Math.sin(ld.life * 2.5));
        dummy.updateMatrix();
        leafInst.setMatrixAt(i, dummy.matrix);
      }
      leafInst.instanceMatrix.needsUpdate = true;
      if (state.pastLeafTimer <= 0) leafInst.visible = false;
    }

    // 16. 更新全部传送门与微交互地面光阵动画
    for (let i = 0; i < portalPack.markers.length; i++) portalPack.markers[i].update(elapsed);
    for (let i = 0; i < interMarkers.length; i++) interMarkers[i].update(elapsed);

    // 左侧三扇冰镜门倒影微光呼吸 & 浮空导视铭牌轻盈沉浮
    const mGlow = 0.85 + 0.14 * Math.sin(elapsed * 1.9) + sun * 0.14 + flash * 0.42;
    mirrorOwn.glassMat.emissiveIntensity = mGlow;
    mirrorStudy.glassMat.emissiveIntensity = mGlow * 1.06;
    mirrorIce.glassMat.emissiveIntensity = mGlow * 1.04;

    for (let i = 0; i < floatingPlaques.length; i++) {
      const fp = floatingPlaques[i];
      fp.mesh.position.y = fp.baseY + Math.sin(elapsed * 1.6 + fp.phase) * 0.08;
    }
  }

  // 零GC临时目标向量复用工具
  const _tmpVec = new THREE.Vector3();
  function tmpColTarget(x, y, z) {
    return _tmpVec.set(x, y, z);
  }

  return {
    group,
    portals: portalPack.portals,
    spawns: portalPack.spawns,
    interactables,
    npcs: [],
    update,
    dispose() {
      state.sfxQueue.length = 0;
      tracker.dispose();
    },
  };
}
