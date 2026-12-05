(function(global){
'use strict';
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

const SCENE_META = Object.freeze({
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
    shape: 'octa',
    whisper: '【记忆晶棱 I · 琥珀暖橙】夕阳把教室窗外的槐树照得发亮，下一瞬却是冰凉的雨夜斑马线——正因记得告别，才格外珍惜如今的悠闲。',
  },
  {
    index: 2,
    chapter: '第二记忆 · 初生',
    title: '公爵府育婴室的银发初啼',
    color: 0xf9a8d4,
    emissive: 0xec4899,
    coreHex: '#fff1f2',
    shape: 'dodeca',
    whisper: '【记忆晶棱 II · 柔粉象牙】穿过轻纱摇篮的一缕晨光、银发初生时的温暖怀抱，维斯特利亚公爵府从此成了柔软的起点。',
  },
  {
    index: 3,
    chapter: '第三记忆 · 羁绊',
    title: '三姐妹的红茶与月季花园',
    color: 0xfbbf24,
    emissive: 0xd97706,
    coreHex: '#fef3c7',
    shape: 'bipyramid',
    whisper: '【记忆晶棱 III · 暖金绯红】花园白石喷泉旁飘散的伯爵红茶香、三姐妹并肩的笑声，是冰晶宫殿深处永不结霜的暖意。',
  },
  {
    index: 4,
    chapter: '第四记忆 · 启程',
    title: '圣阿斯拉冰系八座静室',
    color: 0x38bdf8,
    emissive: 0x0284c7,
    coreHex: '#e0f2fe',
    shape: 'hexPrism',
    whisper: '【记忆晶棱 IV · 湛蓝冰晶】高耸尖窗斜落冬日清辉，八座静室里第一次凝成剔透的冰莲魔纹——冷静，是守护一切的利刃。',
  },
  {
    index: 5,
    chapter: '第五记忆 · 盛夜',
    title: '王都星辰祭的漫天祈愿灯',
    color: 0xc084fc,
    emissive: 0x9333ea,
    coreHex: '#f3e8ff',
    shape: 'icosa',
    whisper: '【记忆晶棱 V · 星辰紫金】千盏祈愿天灯顺着王都晚风升上星河，那一夜许下的愿望很朴素：愿珍视之人皆能平安长久。',
  },
  {
    index: 6,
    chapter: '第六记忆 · 远旅',
    title: '澄岚溪街与漂流草叶小船',
    color: 0x34d399,
    emissive: 0x059669,
    coreHex: '#d1fae5',
    shape: 'bipyramid',
    whisper: '【记忆晶棱 VI · 翡翠青岚】澄岚水街的烟火肉饼香、霁馆庭院的清脆风铃，以及载着心事顺溪远去的翠绿草叶小船。',
  },
  {
    index: 7,
    chapter: '第七记忆 · 终章',
    title: '七座山极光下的自由之约',
    color: 0xe0f2fe,
    emissive: 0x7dd3fc,
    coreHex: '#ffffff',
    shape: 'starCrystal',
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

/** 创建高空悬吊「多面体星霜吊灯」（多层切面星芒多面体 + 6 弯臂水晶灯盏 + 淡金细雕花环，零额外 PointLight） */
function createIceHaloChandelier(THREE, tracker, worldTex, texLib) {
  const g = new THREE.Group();
  const pbrIce = texLib?.iceCrystal || null;
  const fallbackNorm = worldTex?.normals?.marble || null;

  const iceRingMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xaadfff,
    emissive: 0x0b4c80,
    emissiveIntensity: 0.36,
    normalMap: pbrIce?.normalMap || fallbackNorm || null,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: pbrIce?.roughnessMap || null,
    roughness: 0.10,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 0.68,
    flatShading: true,
    transparent: true,
    opacity: 0.86,
  }));
  const goldFiligreeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c87d,
    emissive: 0x3b2c0c,
    emissiveIntensity: 0.24,
    roughness: 0.26,
    metalness: 0.84,
    envMapIntensity: 0.72,
  }));
  const royalAccentMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1658eb,
    emissive: 0x0c3499,
    emissiveIntensity: 0.42,
    roughness: 0.14,
    metalness: 0.24,
    clearcoat: 0.9,
    flatShading: true,
  }));
  const edgeHighlightMat = tracker.mat(new THREE.LineBasicMaterial({
    color: 0xe0f5ff,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const glowGemMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xdbf4ff,
    transparent: true,
    opacity: 0.94,
  }));

  // 1. 细长六棱水晶悬杆与穹顶锁石花结（向上无缝连接四分肋拱穹顶）
  const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.044, 6.4, 6)), iceRingMat);
  stem.position.y = 3.2;
  g.add(stem);
  const knotGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
  [1.15, 2.55, 4.15, 5.85].forEach((ky, ki) => {
    const knot = new THREE.Mesh(knotGeo, ki % 2 === 0 ? iceRingMat : goldFiligreeMat);
    knot.scale.set(0.95, 1.35, 0.95);
    knot.position.y = ky;
    g.add(knot);
  });
  const canopyCrown = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.12, 0.34, 6)), goldFiligreeMat);
  canopyCrown.position.y = 0.78;
  g.add(canopyCrown);

  // 2. 中心嵌套星霜多面体核心（二十面体 + 错位八面体星芒 + 切面发光晶棱 + 内嵌十二面体星核）
  const starCore = new THREE.Group();
  starCore.position.y = -0.18;
  const icoGeo = tracker.geo(new THREE.IcosahedronGeometry(0.56, 0));
  const icoShell = new THREE.Mesh(icoGeo, iceRingMat);
  const icoEdges = new THREE.LineSegments(tracker.geo(new THREE.EdgesGeometry(icoGeo)), edgeHighlightMat);
  icoEdges.scale.setScalar(1.012);

  const octGeo = tracker.geo(new THREE.OctahedronGeometry(0.68, 0));
  const octStar = new THREE.Mesh(octGeo, iceRingMat);
  octStar.scale.set(0.86, 1.28, 0.86);
  octStar.rotation.y = Math.PI * 0.25;
  const octEdges = new THREE.LineSegments(tracker.geo(new THREE.EdgesGeometry(octGeo)), edgeHighlightMat);
  octEdges.scale.set(0.87, 1.29, 0.87);
  octEdges.rotation.y = Math.PI * 0.25;

  const heartCore = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.26, 0)), glowGemMat);
  starCore.add(icoShell, icoEdges, octStar, octEdges, heartCore);
  g.add(starCore);

  // 3. 外层十二边形切面水晶皇冠环 + 淡金双丝细环 + 6 支 Bézier 水晶卷臂多面体星盏
  const outerCrown = new THREE.Group();
  const outerFacetRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.52, 0.068, 6, 12)), iceRingMat);
  outerFacetRing.rotation.x = Math.PI * 0.5;
  const outerGoldTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.54, 0.022, 6, 24)), goldFiligreeMat);
  outerGoldTop.rotation.x = Math.PI * 0.5;
  outerGoldTop.position.y = 0.065;
  const outerGoldBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.54, 0.022, 6, 24)), goldFiligreeMat);
  outerGoldBot.rotation.x = Math.PI * 0.5;
  outerGoldBot.position.y = -0.065;
  outerCrown.add(outerFacetRing, outerGoldTop, outerGoldBot);

  const podGeo = tracker.geo(new THREE.OctahedronGeometry(0.18, 0));
  const podEdgeGeo = tracker.geo(new THREE.EdgesGeometry(podGeo));
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.062, 0.72, 6));
  const candleStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.095, 0));
  const collarGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.09, 0.08, 6));
  const armCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0.42, 0.16, 0),
    new THREE.Vector3(0.88, 0.42, 0),
    new THREE.Vector3(1.24, -0.18, 0),
    new THREE.Vector3(1.52, 0.0, 0)
  );
  const armGeo = tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.032, 6, false));

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const armHolder = new THREE.Group();
    armHolder.rotation.y = a;

    const armMesh = new THREE.Mesh(armGeo, iceRingMat);
    armHolder.add(armMesh);

    // 臂端多面体星盏 + 淡金灯托 + 星霜烛芯 + 下垂六棱冰坠
    const collar = new THREE.Mesh(collarGeo, goldFiligreeMat);
    collar.position.set(1.52, 0.06, 0);
    const pod = new THREE.Mesh(podGeo, iceRingMat);
    pod.scale.set(0.85, 1.35, 0.85);
    pod.position.set(1.52, 0.24, 0);
    const podEdge = new THREE.LineSegments(podEdgeGeo, edgeHighlightMat);
    podEdge.scale.set(0.86, 1.36, 0.86);
    podEdge.position.copy(pod.position);
    const candle = new THREE.Mesh(candleStarGeo, glowGemMat);
    candle.scale.set(0.7, 1.45, 0.7);
    candle.position.set(1.52, 0.26, 0);
    const drop = new THREE.Mesh(icicleGeo, iceRingMat);
    drop.rotation.x = Math.PI;
    drop.position.set(1.52, -0.44, 0);

    armHolder.add(collar, pod, podEdge, candle, drop);
    outerCrown.add(armHolder);
  }
  g.add(outerCrown);

  // 4. 下层内敛切面星环廊 + 皇家蓝宝石环钮 + 底部切割钻石垂坠
  const innerCrown = new THREE.Group();
  innerCrown.position.y = -0.58;
  const innerFacetRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.92, 0.048, 6, 12)), iceRingMat);
  innerFacetRing.rotation.x = Math.PI * 0.5;
  const innerGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.92, 0.018, 6, 24)), goldFiligreeMat);
  innerGoldRing.rotation.x = Math.PI * 0.5;
  innerGoldRing.position.y = 0.048;
  innerCrown.add(innerFacetRing, innerGoldRing);

  const subDropGeo = tracker.geo(new THREE.ConeGeometry(0.052, 0.58, 6));
  const gemAccentGeo = tracker.geo(new THREE.OctahedronGeometry(0.075, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const rx = Math.cos(a) * 0.92;
    const rz = Math.sin(a) * 0.92;
    const subDrop = new THREE.Mesh(subDropGeo, iceRingMat);
    subDrop.rotation.x = Math.PI;
    subDrop.position.set(rx, -0.34, rz);
    const blueGem = new THREE.Mesh(gemAccentGeo, royalAccentMat);
    blueGem.position.set(rx, 0.06, rz);
    innerCrown.add(subDrop, blueGem);
  }
  g.add(innerCrown);

  // 底部大型切面星霜垂钻与柔和星辉 Halo（严格节制透明度防过曝）
  const finialGeo = tracker.geo(new THREE.OctahedronGeometry(0.32, 0));
  const centerDrop = new THREE.Mesh(finialGeo, iceRingMat);
  centerDrop.scale.set(0.75, 1.95, 0.75);
  centerDrop.position.y = -1.24;
  const centerDropEdge = new THREE.LineSegments(tracker.geo(new THREE.EdgesGeometry(finialGeo)), edgeHighlightMat);
  centerDropEdge.scale.set(0.76, 1.96, 0.76);
  centerDropEdge.position.y = -1.24;

  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.y = -0.25;
  halo.scale.set(4.8, 4.8, 1);
  g.add(centerDrop, centerDropEdge, halo);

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

        // 极光映照穹顶柔和辉光
        float horizonGlow = exp(-abs(vDir.y - 0.14) * 5.2) * (0.55 + 0.45 * sin(vDir.x * 3.2 + uTime * 0.25));
        col += uAuroraTint * horizonGlow * uAuroraBoost * 0.34;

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
          col += sCol * star * 1.15;
        }

        vec2 id2 = floor(sphUv * 6.5 + 17.0);
        vec2 lv2 = fract(sphUv * 6.5 + 17.0) - 0.5;
        float rnd2 = hash21(id2);
        if (rnd2 > 0.89 && vDir.y > 0.04) {
          float d2 = length(lv2);
          float tw2 = 0.6 + 0.4 * cos(uTime * 3.5 + rnd2 * 40.0);
          col += vec3(0.75, 0.90, 1.0) * smoothstep(0.12, 0.01, d2) * tw2 * uStarBright * 0.72;
        }

        col += vec3(0.76, 0.90, 1.0) * uFlash * 0.55;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  return { mesh, mat };
}

/** Shader B：双层丝绸流动极光幕（Aurora Curtain Shader） */
function createAuroraCurtain(THREE, tracker, {
  radius = 40,
  arcAngle = Math.PI * 0.92,
  height = 18,
  yPos = 15.5,
  zOffset = -6,
  phaseOffset = 0,
  baseOpacity = 0.78,
} = {}) {
  const segX = 96;
  const segY = 20;
  const geo = tracker.geo(new THREE.PlaneGeometry(1, height, segX, segY));
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) + 0.5; // 0..1
    const y = pos.getY(i);
    const angle = (u - 0.5) * arcAngle;
    // 丝带S形柔和飘弯，增强立体层次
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
        // 多频垂直丝绸褶皱干涉与磁力垂幕光束
        float x = vUv.x;
        float w1 = sin(x * 26.0 + uTime * 0.65 + uPhase) * 0.5 + 0.5;
        float w2 = sin(x * 54.0 - uTime * 0.92 + uPhase * 2.1 + sin(x * 11.0 + uTime * 0.3) * 2.2) * 0.5 + 0.5;
        float w3 = cos(x * 96.0 + uTime * 1.25 - vUv.y * 4.5 + sin(x * 19.0 - uTime * 0.4) * 1.8) * 0.5 + 0.5;
        float streaks = pow(sin(x * 138.0 + uTime * 0.85 + uPhase * 3.1) * 0.5 + 0.5, 3.0);
        float curtains = pow(w1 * 0.42 + w2 * 0.36 + w3 * 0.22, 1.32) + streaks * 0.28;

        // 垂直光帘曲线：底部边缘锐亮，向上丝绒羽化
        float edgeBottom = smoothstep(0.0, 0.15, vUv.y);
        float edgeTop = smoothstep(1.0, 0.16, vUv.y);
        float brightRim = exp(-pow((vUv.y - 0.16) * 6.0, 2.0)) * 1.05;
        float upperVeil = exp(-pow((vUv.y - 0.52) * 3.4, 2.0)) * 0.42;

        // 左右两端柔和消隐避免硬边
        float sideFade = smoothstep(0.0, 0.11, x) * smoothstep(1.0, 0.89, x);

        float gradMix = clamp(vUv.y * 1.15 + 0.22 * sin(x * 10.0 + uTime * 0.4), 0.0, 1.0);
        vec3 violetHighlight = vec3(0.66, 0.52, 1.0);
        vec3 col = mix(uColorA, uColorB, gradMix);
        col = mix(col, violetHighlight, smoothstep(0.58, 0.96, vUv.y) * 0.38);
        col += vec3(0.86, 0.97, 1.0) * (brightRim * 0.52 + streaks * 0.18);

        float alpha = (curtains * 0.92 + brightRim * 0.62 + upperVeil * w2) * edgeBottom * edgeTop * sideFade * uOpacity * uBoost;
        gl_FragColor = vec4(col * (1.12 + 0.28 * uBoost), clamp(alpha, 0.0, 0.96));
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
        col += vec3(0.45, 0.80, 1.0) * (crackFine * 0.14 + crackWide * 0.22) * crackVis;

        // 3. 实时倒映头顶双层极光丝绸色带（近处轻盈透亮、远景深邃绚烂）
        float aurBand1 = sin(wp.x * 0.19 + uTime * 0.55 + sin(wp.y * 0.14) * 2.1) * 0.5 + 0.5;
        float aurBand2 = cos(wp.x * 0.34 - uTime * 0.72 + wp.y * 0.18) * 0.5 + 0.5;
        float aurMask = pow(aurBand1 * 0.55 + aurBand2 * 0.45, 1.75) * (0.26 + 0.74 * smoothstep(8.0, -24.0, wp.y));
        vec3 aurRefl = mix(uAuroraColorA, uAuroraColorB, clamp(0.5 + 0.5 * sin(wp.x * 0.12 - uTime * 0.3), 0.0, 1.0));
        col += aurRefl * aurMask * (0.36 + 0.42 * uAuroraBoost);

        // 4. 冰湖微星点倒影
        vec2 starCell = floor(wp * 1.45);
        vec2 starLv = fract(wp * 1.45) - 0.5;
        float sr = hash21(starCell);
        if (sr > 0.91) {
          float tw = 0.5 + 0.5 * sin(uTime * 3.0 + sr * 40.0);
          col += vec3(0.82, 0.94, 1.0) * smoothstep(0.14, 0.02, length(starLv)) * tw * 0.55;
        }

        // 5. 玩家脚下实时绽放的六瓣「冰莲霜纹光环」
        vec2 dP = wp - uPlayerPos;
        float rP = length(dP);
        if (rP < 4.5) {
          float ang = atan(dP.y, dP.x) + uRealTime * 0.55;
          float lotus = 0.5 + 0.5 * cos(ang * 6.0);
          float petalRing = smoothstep(0.24, 0.0, abs(rP - (0.72 + lotus * 0.36)));
          float innerGlow = exp(-rP * rP * 1.35) * 0.46;
          float outerPulse = smoothstep(0.08, 0.0, abs(rP - fract(uRealTime * 0.45) * 2.8)) * (1.0 - rP / 2.8) * 0.55;
          col += vec3(0.65, 0.93, 1.0) * (petalRing * 0.55 + innerGlow + outerPulse);
        }

        // 6. 交互扩张霜波 / 极光共鸣环
        if (uWaveStrength > 0.01) {
          float rw = length(wp - uWaveOrigin);
          float ring = smoothstep(1.15, 0.0, abs(rw - uWaveRadius));
          float subRing = smoothstep(0.55, 0.0, abs(rw - (uWaveRadius - 1.6)));
          float hexPat = 0.65 + 0.35 * sin(atan(wp.y - uWaveOrigin.y, wp.x - uWaveOrigin.x) * 12.0 + uRealTime * 2.0);
          col += uWaveColor * (ring * 0.95 + subRing * 0.45) * hexPat * uWaveStrength;
        }

        // 7. 最右深处「前世棱镜」的清冽极光冰蓝与星辉紫水面倒影（统一清冽宫殿色温）
        vec2 dPast = wp - vec2(17.5, -2.4);
        float rPast = length(dPast);
        float warmRefl = exp(-rPast * rPast * 0.055) * uPastGlow;
        vec3 pastCol = mix(vec3(0.28, 0.72, 1.0), vec3(0.58, 0.44, 0.98), smoothstep(-3.0, 2.0, dPast.y));
        col += pastCol * warmRefl * 0.68;

        // 8. 掠射菲涅尔清澈高光 + 闪电瞬亮 + 远景雾气融合 + 柔和高光压肩（绝不过曝冲白）
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - clamp(viewDir.y, 0.0, 1.0), 3.2);
        vec3 sheenTint = mix(vec3(0.46, 0.78, 0.98), uAuroraColorB, 0.35);
        col += sheenTint * fresnel * (0.18 + 0.12 * crackFine);

        col += vec3(0.58, 0.78, 0.96) * uFlash * 0.32;
        vec3 fogTint = mix(vec3(0.08, 0.18, 0.34), vec3(0.48, 0.62, 0.78), uSunFactor * 0.62 + uDuskFactor * 0.24);
        col = mix(col, fogTint, clamp(uFogDensity * 0.38 * smoothstep(4.0, 32.0, length(wp)), 0.0, 0.65));

        // 柔和电影压肩：保留深蓝冰镜与极光色阶层次，严防高光冲失切面
        col = col / (vec3(1.0) + col * 0.26);

        // 湖面半透明控制：远处略通透以优雅显现水下七座山镜像峰群
        float alpha = mix(0.78, 0.68, smoothstep(-4.0, -24.0, wp.y));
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

/** 创建单根晶莹切面哥特水晶簇柱（中心六棱柱 + 4 附晶柱 + 切面多阶柱础与雕花柱头 + 束柱环箍 + 内置极光冰脉芯） */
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

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4e7f8,
    normalMap: pbrMarble?.normalMap || fallbackMarbleNorm || null,
    normalScale: new THREE.Vector2(0.40, 0.40),
    roughnessMap: pbrMarble?.roughnessMap || fallbackMarbleRough || null,
    roughness: 0.30,
    metalness: 0.10,
    envMapIntensity: 0.58,
    flatShading: true,
  }));

  const royalInlayMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1658eb,
    emissive: 0x0a2b78,
    emissiveIntensity: 0.32,
    roughness: 0.16,
    metalness: 0.24,
    clearcoat: 0.9,
    envMapIntensity: 0.62,
    flatShading: true,
  }));

  const goldTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c77c,
    emissive: 0x352509,
    emissiveIntensity: 0.18,
    roughness: 0.28,
    metalness: 0.82,
    envMapIntensity: 0.68,
  }));

  const iceBodyMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: isBackRow ? 0x7ac3f6 : 0x9ad8ff,
    map: iceReliefTex,
    normalMap: pbrIce?.normalMap || fallbackMarbleNorm || null,
    normalScale: new THREE.Vector2(0.46, 0.46),
    roughnessMap: pbrIce?.roughnessMap || null,
    emissive: 0x0a3c62,
    emissiveIntensity: 0.20,
    roughness: 0.11,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
    reflectivity: 0.9,
    envMapIntensity: 0.62,
    flatShading: true,
    transparent: true,
    opacity: isBackRow ? 0.72 : 0.82,
  }));

  const facetEdgeMat = tracker.mat(new THREE.LineBasicMaterial({
    color: 0xdbf3ff,
    transparent: true,
    opacity: isBackRow ? 0.28 : 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const coreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  // 1. 切面多阶哥特水晶柱础（六棱倒角踏步 + 车床六棱凹槽柱座 + 皇家蓝/淡金环箍 + 4 附柱小基座）
  const subPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.78, radius * 1.98, 0.26, 6)), porcelainMat);
  subPlinth.position.y = 0.13;
  const plinthTrim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.62, radius * 1.72, 0.10, 6)), royalInlayMat);
  plinthTrim.position.y = 0.31;

  // 六棱哥特线脚柱脚（LatheGeometry 6 棱精确切面凹弧线脚）
  const baseProfile = [
    new THREE.Vector2(radius * 1.58, 0.0),
    new THREE.Vector2(radius * 1.56, 0.12),
    new THREE.Vector2(radius * 1.32, 0.22),
    new THREE.Vector2(radius * 1.24, 0.34),
    new THREE.Vector2(radius * 1.36, 0.44),
    new THREE.Vector2(radius * 1.12, 0.56),
    new THREE.Vector2(radius * 0.96, 0.62),
  ];
  const moldedBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(baseProfile, 6)), porcelainMat);
  moldedBase.position.y = 0.34;
  const baseGoldCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.02, radius * 1.08, 0.08, 6)), goldTrimMat);
  baseGoldCollar.position.y = 0.96;
  g.add(subPlinth, plinthTrim, moldedBase, baseGoldCollar);

  // 2. 中心六棱晶莹主柱身（strictly 6-sided faceted crystal prism + 切面棱线高光）
  const shaftBaseY = 0.94;
  const shaftGeo = tracker.geo(new THREE.CylinderGeometry(radius * 0.76, radius * 0.88, height, 6));
  const shaft = new THREE.Mesh(shaftGeo, iceBodyMat);
  shaft.position.y = shaftBaseY + height * 0.5;
  const shaftEdges = new THREE.LineSegments(tracker.geo(new THREE.EdgesGeometry(shaftGeo, 18)), facetEdgeMat);
  shaftEdges.position.copy(shaft.position);
  shaftEdges.scale.setScalar(1.006);
  g.add(shaft, shaftEdges);

  // 3. 四根对称「附晶柱」（6 棱水晶附柱，指向四分肋拱对角方向，自带独立六棱小柱础与上下切面晶尖）
  const satRadiusTop = radius * 0.24;
  const satRadiusBot = radius * 0.28;
  const satHeight = height * 0.965;
  const satGeo = tracker.geo(new THREE.CylinderGeometry(satRadiusTop, satRadiusBot, satHeight, 6));
  const satPlinthGeo = tracker.geo(new THREE.CylinderGeometry(radius * 0.36, radius * 0.44, 0.42, 6));
  const satTipGeo = tracker.geo(new THREE.ConeGeometry(satRadiusTop * 1.12, 0.46, 6));
  const satOffset = radius * 0.94;

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const sx = Math.cos(a) * satOffset;
    const sz = Math.sin(a) * satOffset;

    const satPlinth = new THREE.Mesh(satPlinthGeo, porcelainMat);
    satPlinth.position.set(sx, 0.52, sz);
    const satShaft = new THREE.Mesh(satGeo, iceBodyMat);
    satShaft.position.set(sx, shaftBaseY + satHeight * 0.5, sz);
    satShaft.rotation.y = a;
    const satCrownTip = new THREE.Mesh(satTipGeo, iceBodyMat);
    satCrownTip.position.set(sx, shaftBaseY + satHeight + 0.22, sz);
    satCrownTip.rotation.y = a;
    g.add(satPlinth, satShaft, satCrownTip);
  }

  // 束柱哥特冰晶环箍（annulets：于 34% / 67% 柱高处精密束合中心六棱柱与 4 附晶柱）
  const annuletGeo = tracker.geo(new THREE.CylinderGeometry(radius * 1.24, radius * 1.20, 0.16, 6));
  const annuletGoldGeo = tracker.geo(new THREE.CylinderGeometry(radius * 1.26, radius * 1.26, 0.045, 6));
  [0.34, 0.67].forEach((hf) => {
    const ay = shaftBaseY + height * hf;
    const ann = new THREE.Mesh(annuletGeo, porcelainMat);
    ann.position.y = ay;
    const ag = new THREE.Mesh(annuletGoldGeo, goldTrimMat);
    ag.position.y = ay + 0.08;
    g.add(ann, ag);
  });

  // 前排中段（y = 7.45）增设切面哥特托座环，承接英雄视窗可见的下层冰晶尖拱肋
  if (!isBackRow) {
    const midCorbel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.42, radius * 1.12, 0.34, 6)), porcelainMat);
    midCorbel.position.y = 7.38;
    const midCorbelTrim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.46, radius * 1.46, 0.06, 6)), royalInlayMat);
    midCorbelTrim.position.y = 7.56;
    g.add(midCorbel, midCorbelTrim);
  }

  // 内嵌「极光冰脉光核」：随交响乐章逐根点亮
  const core = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 0.20, radius * 0.24, height * 0.92, 6)), coreMat);
  core.position.y = shaftBaseY + height * 0.5;
  g.add(core);

  // 4. 切面哥特雕花柱头（颈环 + 六棱凹弧钟形柱头 + 6 片雕花水晶叶饰 + 斜角切面冠板）
  const capY = shaftBaseY + height;
  const neckGold = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.10, radius * 1.06, 0.10, 6)), goldTrimMat);
  neckGold.position.y = capY + 0.02;

  const capProfile = [
    new THREE.Vector2(radius * 0.96, 0.0),
    new THREE.Vector2(radius * 1.04, 0.16),
    new THREE.Vector2(radius * 1.24, 0.42),
    new THREE.Vector2(radius * 1.56, 0.68),
    new THREE.Vector2(radius * 1.68, 0.80),
  ];
  const capitalBell = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(capProfile, 6)), iceBodyMat);
  capitalBell.position.y = capY + 0.06;

  // 6 枚舒展切面水晶叶饰（哥特柱头 crocket 冰晶花萼）
  const crocketGeo = tracker.geo(new THREE.OctahedronGeometry(radius * 0.30, 0));
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(crocketGeo, k % 2 === 0 ? porcelainMat : iceBodyMat);
    leaf.scale.set(0.65, 1.55, 0.48);
    leaf.position.set(Math.cos(a) * radius * 1.22, capY + 0.44, Math.sin(a) * radius * 1.22);
    leaf.rotation.set(Math.sin(a) * 0.36, -a, -Math.cos(a) * 0.36);
    g.add(leaf);
  }

  const abacusLower = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.82, radius * 1.58, 0.22, 6)), porcelainMat);
  abacusLower.position.y = capY + 0.92;
  const abacusTrim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.88, radius * 1.88, 0.07, 6)), royalInlayMat);
  abacusTrim.position.y = capY + 1.06;
  const abacusTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.94, radius * 1.82, 0.14, 6)), porcelainMat);
  abacusTop.position.y = capY + 1.15;
  g.add(neckGold, capitalBell, abacusLower, abacusTrim, abacusTop);

  const springY = capY + 1.18;

  // 柱中上部柔和光晕 Sprite（替代多余点光源）
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0, capY - 1.2, 0.2);
  halo.scale.set(3.8, 5.6, 1);
  g.add(halo);

  // 柱脚晶簇簇拥（复用 H.createCrystalCluster）
  const c1 = H.createCrystalCluster(tracker, { scale: isBackRow ? 0.78 : 0.96, color: 0xbae6fd, emissive: 0x0284c7 });
  c1.group.position.set(radius * 1.25, 0.0, radius * 0.62);
  c1.group.rotation.y = 0.5;
  g.add(c1.group);

  const c2 = H.createCrystalCluster(tracker, { scale: isBackRow ? 0.62 : 0.78, color: 0x7dd3fc, emissive: 0x0369a1 });
  c2.group.position.set(-radius * 1.2, 0.0, -radius * 0.52);
  c2.group.rotation.y = -1.2;
  g.add(c2.group);

  // 柱头悬垂六棱水晶冰凌吊饰
  if (withIcicles) {
    const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.095, 1.28, 6));
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
      const ic = new THREE.Mesh(icicleGeo, iceBodyMat);
      const lenScale = 0.62 + (k % 3) * 0.32;
      ic.scale.set(0.84, lenScale, 0.84);
      ic.rotation.x = Math.PI;
      ic.position.set(Math.cos(a) * radius * 1.48, capY + 0.02 - 0.36 * lenScale, Math.sin(a) * radius * 1.48);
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

/** 创建远方地平线「七座山」水晶冰峰群 + 对称水镜倒影峰群 */
function createSevenMountainsWithReflection(THREE, tracker, worldTex) {
  const group = new THREE.Group();
  const peakSpecs = [
    { x: -30.5, z: -29.0, r: 5.6, h: 12.2, sub: 2 },
    { x: -20.2, z: -27.5, r: 6.4, h: 15.8, sub: 2 },
    { x: -10.0, z: -26.2, r: 6.8, h: 18.4, sub: 3 },
    { x: 0.4,   z: -28.0, r: 8.6, h: 24.5, sub: 3 }, // 中央最高主峰
    { x: 10.8,  z: -26.5, r: 6.9, h: 18.0, sub: 3 },
    { x: 21.0,  z: -27.8, r: 6.2, h: 15.2, sub: 2 },
    { x: 31.2,  z: -29.4, r: 5.4, h: 11.8, sub: 2 },
  ];

  const peaks = [];
  const rng = makeRng(77771);

  peakSpecs.forEach((spec, idx) => {
    const peakMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.52,
      roughness: 0.14,
      metalness: 0.16,
      clearcoat: 1.0,
      flatShading: true,
      transparent: true,
      opacity: 0.88,
    }));

    const reflMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }));

    const ridgeMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));

    const buildMountainCluster = (mat, isRefl) => {
      const mGroup = new THREE.Group();
      const mainCone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(spec.r, spec.h, 5 + (idx % 2))), mat);
      mainCone.position.y = spec.h * 0.5;
      mainCone.rotation.y = idx * 0.72;
      mGroup.add(mainCone);

      // 侧翼锐利冰晶副峰
      for (let s = 0; s < spec.sub; s++) {
        const side = s % 2 === 0 ? -1 : 1;
        const sr = spec.r * (0.45 + rng() * 0.22);
        const sh = spec.h * (0.42 + rng() * 0.26);
        const subCone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(sr, sh, 5)), mat);
        subCone.position.set(side * spec.r * (0.48 + s * 0.16), sh * 0.48, (s - 1) * 1.4);
        subCone.rotation.set((rng() - 0.5) * 0.12, rng() * Math.PI, side * -0.1);
        mGroup.add(subCone);
      }

      if (!isRefl) {
        // 山脊内部极光发光脊柱
        const spine = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(spec.r * 0.22, spec.h * 0.94, 4)), ridgeMat);
        spine.position.y = spec.h * 0.48;
        mGroup.add(spine);
      }
      return mGroup;
    };

    // 真实冰峰（湖面之上）
    const upper = buildMountainCluster(peakMat, false);
    upper.position.set(spec.x, -0.05, spec.z);
    group.add(upper);

    // 对称水镜倒影冰峰（湖面之下，垂直翻转）
    const lower = buildMountainCluster(reflMat, true);
    lower.scale.set(1.02, -0.82, 1.02);
    lower.position.set(spec.x, -0.12, spec.z);
    lower.renderOrder = 1;
    group.add(lower);

    // 峰顶星辉 Halo
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(spec.x, spec.h * 0.92, spec.z + 0.5);
    halo.scale.set(spec.r * 1.9, spec.r * 1.9, 1);
    group.add(halo);

    peaks.push({
      idx,
      x: spec.x,
      distFromCenter: Math.abs(idx - 3),
      peakMat,
      reflMat,
      ridgeMat,
      haloMat,
      baseH: spec.h,
    });
  });

  return { group, peaks };
}

/** 创建 7 枚造型各异的悬浮多面体「冻结记忆晶棱」 */
function createMemoryPrismMesh(THREE, tracker, worldTex, spec) {
  const g = new THREE.Group();

  let outerGeo;
  if (spec.shape === 'octa') outerGeo = new THREE.OctahedronGeometry(0.76, 0);
  else if (spec.shape === 'dodeca') outerGeo = new THREE.DodecahedronGeometry(0.72, 0);
  else if (spec.shape === 'icosa') outerGeo = new THREE.IcosahedronGeometry(0.74, 0);
  else if (spec.shape === 'hexPrism') outerGeo = new THREE.CylinderGeometry(0.52, 0.52, 1.48, 6);
  else if (spec.shape === 'starCrystal') outerGeo = new THREE.OctahedronGeometry(0.84, 0);
  else outerGeo = new THREE.ConeGeometry(0.58, 1.05, 6);

  const shellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: spec.color,
    emissive: spec.emissive,
    emissiveIntensity: 0.62,
    roughness: 0.04,
    metalness: 0.26,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 1.0,
    iridescence: 0.82,
    iridescenceIOR: 1.42,
    transparent: true,
    opacity: 0.84,
    flatShading: true,
  }));

  const edgeMat = tracker.mat(new THREE.LineBasicMaterial({
    color: new THREE.Color(spec.coreHex),
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  if (spec.shape === 'bipyramid') {
    const topGeo = tracker.geo(outerGeo);
    const topCone = new THREE.Mesh(topGeo, shellMat);
    topCone.position.y = 0.52;
    const topEdge = new THREE.LineSegments(tracker.geo(new THREE.EdgesGeometry(topGeo)), edgeMat);
    topEdge.position.y = 0.52;

    const botGeo = tracker.geo(new THREE.ConeGeometry(0.58, 1.05, 6));
    const botCone = new THREE.Mesh(botGeo, shellMat);
    botCone.rotation.x = Math.PI;
    botCone.position.y = -0.52;
    const botEdge = new THREE.LineSegments(tracker.geo(new THREE.EdgesGeometry(botGeo)), edgeMat);
    botEdge.rotation.x = Math.PI;
    botEdge.position.y = -0.52;
    g.add(topCone, topEdge, botCone, botEdge);
  } else {
    const regGeo = tracker.geo(outerGeo);
    const shell = new THREE.Mesh(regGeo, shellMat);
    const edgeLines = new THREE.LineSegments(tracker.geo(new THREE.EdgesGeometry(regGeo)), edgeMat);
    if (spec.shape === 'octa' || spec.shape === 'starCrystal') {
      shell.scale.set(0.82, 1.38, 0.82);
      edgeLines.scale.set(0.825, 1.385, 0.825);
    } else {
      edgeLines.scale.setScalar(1.01);
    }
    g.add(shell, edgeLines);
  }

  // 内置高亮多面切面记忆光核与星芒内胆
  const coreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: new THREE.Color(spec.coreHex),
    transparent: true,
    opacity: 0.96,
  }));
  const core = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.34, 0)), coreMat);
  core.scale.set(0.85, 1.25, 0.85);
  const innerFacetMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: spec.color,
    wireframe: true,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const innerFacet = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.46, 0)), innerFacetMat);
  g.add(core, innerFacet);

  // 双道倾斜环绕星轨细环
  const ringMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: spec.color,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ring1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.06, 0.024, 8, 36)), ringMat);
  ring1.rotation.set(Math.PI * 0.36, 0.25, 0);
  const ring2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.24, 0.018, 8, 36)), ringMat);
  ring2.rotation.set(-Math.PI * 0.28, -0.4, Math.PI * 0.2);
  g.add(ring1, ring2);

  // 柔和发光光晕 Sprite
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: spec.color,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(3.4, 3.4, 1);
  g.add(halo);

  return { group: g, shellMat, coreMat, ringMat, haloMat, ring1, ring2, core };
}

/** 创建左侧哥特冰镜传送门（内嵌专属倒影画卷） */
function createIceMirrorPortalArch(THREE, tracker, worldTex, portalTex, accentColor) {
  const g = new THREE.Group();
  const frameMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdbf0ff,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.35,
    roughness: 0.14,
    metalness: 0.18,
    clearcoat: 1.0,
  }));
  const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: portalTex,
    emissiveMap: portalTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.15,
    roughness: 0.08,
    metalness: 0.25,
    transparent: true,
    opacity: 0.92,
  }));

  // 门面（面向右侧 +X 供主角步入）
  const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.36, 2.75)), glassMat);
  pane.rotation.y = Math.PI * 0.5;
  pane.position.set(0.06, 1.52, 0);
  g.add(pane);

  // 两侧雕花冰柱框 + 尖顶弧框
  const postGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.14, 2.95, 6));
  [-0.76, 0.76].forEach((oz) => {
    const post = new THREE.Mesh(postGeo, frameMat);
    post.position.set(0, 1.48, oz);
    g.add(post);
  });
  const arch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.12, 8, 20, Math.PI)), frameMat);
  arch.rotation.y = Math.PI * 0.5;
  arch.position.set(0, 2.86, 0);
  g.add(arch);

  const spire = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), frameMat);
  spire.scale.set(0.8, 1.6, 0.8);
  spire.position.set(0, 3.85, 0);
  g.add(spire);

  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: accentColor,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0.18, 1.75, 0);
  halo.scale.set(3.2, 4.2, 1);
  g.add(halo);

  return { group: g, glassMat, haloMat };
}

/** 创建最右深处「前世棱镜」圣龛（半霜蓝极寒 / 半夕阳琥珀与雨夜霓虹 + 双色体积光束） */
function createPastLifePrismShrine(THREE, tracker, H, worldTex, pastTex) {
  const g = new THREE.Group();

  // 清冽极光冰蓝与星辉紫双层基座（消除右侧柱廊底座突兀暖橙红污染）
  const coldBaseMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x0369a1,
    emissiveIntensity: 0.45,
    roughness: 0.12,
    clearcoat: 1.0,
  }));
  const warmBaseMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc4b5fd,
    emissive: 0x4f46e5,
    emissiveIntensity: 0.48,
    roughness: 0.14,
    clearcoat: 1.0,
  }));

  const step1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.7, 2.05, 0.34, 8)), coldBaseMat);
  step1.position.y = 0.17;
  const step2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.18, 1.45, 0.46, 8)), warmBaseMat);
  step2.position.y = 0.54;
  g.add(step1, step2);

  // 后方双界尖拱圣龛背屏：左半霜蓝冰棱、右半暖橙霓虹棱柱
  for (let i = 0; i < 6; i++) {
    const isWarm = i >= 3;
    const angle = ((i - 2.5) / 5) * 1.45;
    const h = 3.8 + (2.5 - Math.abs(i - 2.5)) * 1.15;
    const shard = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(0.32, h, 5)),
      isWarm ? warmBaseMat : coldBaseMat
    );
    shard.position.set(Math.cos(angle) * 0.65 + 0.55, h * 0.48 + 0.2, Math.sin(angle) * 1.65);
    shard.rotation.z = isWarm ? -0.14 : 0.14;
    g.add(shard);
  }

  // 中央悬浮主棱镜（贴合双界纹理）
  const prismMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: pastTex,
    emissiveMap: pastTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.35,
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.94,
  }));
  const mainPrism = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(1.18, 0)), prismMat);
  mainPrism.scale.set(0.76, 1.85, 0.76);
  mainPrism.position.set(0, 3.05, 0);
  g.add(mainPrism);

  // 极光冰蓝与星辉紫交织旋转双环
  const warmRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.80,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const neonRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xa78bfa,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ringA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.68, 0.036, 8, 42)), warmRingMat);
  ringA.position.y = 3.05;
  ringA.rotation.set(0.45, 0.3, 0);
  const ringB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.96, 0.028, 8, 42)), neonRingMat);
  ringB.position.y = 3.05;
  ringB.rotation.set(-0.52, -0.4, 0.25);
  g.add(ringA, ringB);

  // 棱镜斜穿玄冰湖面的双色体积光束（清冽极光冰蓝 + 星辉紫韵）
  const warmShaft = H.createVolumetricShaft(tracker, {
    topR: 0.35,
    botR: 2.35,
    height: 15.5,
    color: 0x7dd3fc,
    opacity: 0.20,
  });
  warmShaft.mesh.position.set(-5.2, 1.9, 1.35);
  warmShaft.mesh.rotation.set(0.18, 0, -1.28);
  g.add(warmShaft.mesh);

  const neonShaft = H.createVolumetricShaft(tracker, {
    topR: 0.26,
    botR: 1.75,
    height: 14.2,
    color: 0xa78bfa,
    opacity: 0.14,
  });
  neonShaft.mesh.position.set(-4.8, 2.35, 1.75);
  neonShaft.mesh.rotation.set(0.28, 0, -1.22);
  g.add(neonShaft.mesh);

  // 星辉紫蓝 Halo Sprite
  const warmHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x818cf8,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const warmHalo = new THREE.Sprite(warmHaloMat);
  warmHalo.position.set(0, 3.05, 0.2);
  warmHalo.scale.set(5.8, 5.8, 1);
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
function buildScene(THREE, ctx) {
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
    baseOpacity: 0.88,
  });
  const auroraMid = createAuroraCurtain(THREE, tracker, {
    radius: 39.5,
    arcAngle: Math.PI * 1.00,
    height: 16.5,
    yPos: 12.6,
    zOffset: -4.6,
    phaseOffset: 4.15,
    baseOpacity: 0.78,
  });
  const auroraBack = createAuroraCurtain(THREE, tracker, {
    radius: 47.0,
    arcAngle: Math.PI * 1.08,
    height: 19.5,
    yPos: 14.2,
    zOffset: -6.2,
    phaseOffset: 2.35,
    baseOpacity: 0.68,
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
    color: 0xe2c37a,
    emissive: 0x2a1d06,
    emissiveIntensity: 0.2,
    roughness: 0.30,
    metalness: 0.82,
    envMapIntensity: 0.65,
  }));
  const walkwayJointGeo = tracker.geo(new THREE.BoxGeometry(0.045, 0.030, 3.32));
  for (let b = 0; b < 10; b++) {
    const bx = -16.38 + b * 3.64;
    const tile = new THREE.Mesh(walkwayTileGeo, walkwayMat);
    tile.position.set(bx, 0.0, 0.35);
    tile.receiveShadow = true;
    group.add(tile);
    if (b < 9) {
      const joint = new THREE.Mesh(walkwayJointGeo, walkwayGoldJointMat);
      joint.position.set(bx + 1.82, 0.001, 0.35);
      group.add(joint);
    }
  }

  // 步道南北两侧低矮发光冰蓝导光边线 + 皇家蓝细边镶线
  const edgeGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x67d0fc,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  [-1.34, 2.04].forEach((ez) => {
    const strip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 0.025, 0.075)), edgeGlowMat);
    strip.position.set(0, 0.018, ez);
    group.add(strip);
  });

  // 中央雪瓷八芒星阵圆台（挂 marble PBR 法线 + 克制自发光防止过白冲失纹路）
  const sigilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8ecfc,
    map: sigilTex,
    normalMap: pbrMarble?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: pbrMarble?.roughnessMap || fbMarbleRough || null,
    emissiveMap: sigilTex,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.24,
    roughness: 0.26,
    metalness: 0.14,
    envMapIntensity: 0.54,
  }));
  const centerSigilDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(4.2, 4.45, 0.03, 48)), sigilMat);
  centerSigilDisc.position.set(0.2, 0.002, -0.75);
  centerSigilDisc.receiveShadow = true;
  group.add(centerSigilDisc);

  // =========================================================================
  // 中央「高台精雕冰晶羽翼王座」（位于 x: 0.2, z: -3.15）
  // 升级：八角切面雪瓷冰阶高台 + 三层羽翼浮雕背屏 + 哥特尖拱花窗晕轮 + 切面 S 曲扶手
  // =========================================================================
  const throneGroup = new THREE.Group();
  throneGroup.position.set(0.2, 0, -3.15);

  const thronePorcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8ebfa,
    normalMap: pbrMarble?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughnessMap: pbrMarble?.roughnessMap || fbMarbleRough || null,
    roughness: 0.28,
    metalness: 0.12,
    envMapIntensity: 0.58,
    flatShading: true,
  }));
  const throneIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x90d5ff,
    map: iceReliefTex,
    normalMap: pbrIce?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.48, 0.48),
    roughnessMap: pbrIce?.roughnessMap || null,
    emissive: 0x0b4c80,
    emissiveIntensity: 0.30,
    roughness: 0.09,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 0.64,
    flatShading: true,
    transparent: true,
    opacity: 0.88,
  }));
  const throneFeatherInnerMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc2ecff,
    normalMap: pbrIce?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.38, 0.38),
    emissive: 0x1658eb,
    emissiveIntensity: 0.28,
    roughness: 0.08,
    metalness: 0.18,
    clearcoat: 1.0,
    iridescence: 0.65,
    envMapIntensity: 0.64,
    flatShading: true,
    transparent: true,
    opacity: 0.84,
  }));
  const throneRoyalVelvetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    emissive: 0x082266,
    emissiveIntensity: 0.25,
    roughness: 0.58,
    metalness: 0.08,
    envMapIntensity: 0.45,
  }));
  const throneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c77a,
    emissive: 0x3b2809,
    emissiveIntensity: 0.22,
    roughness: 0.26,
    metalness: 0.85,
    envMapIntensity: 0.70,
  }));
  const throneEdgeMat = tracker.mat(new THREE.LineBasicMaterial({
    color: 0xe0f5ff,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  // 1. 三层八角切面雪瓷高台 + 皇家蓝/淡金踏步嵌边 + 四角低矮切面水晶墩柱
  for (let i = 0; i < 3; i++) {
    const rTop = 2.66 - i * 0.44;
    const rBot = 2.86 - i * 0.44;
    const yMid = 0.11 + i * 0.22;
    const step = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(rTop, rBot, 0.22, 8)),
      thronePorcelainMat
    );
    step.position.y = yMid;
    step.receiveShadow = true;
    const riserInlay = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(rTop + 0.025, rTop + 0.045, 0.05, 8)),
      i === 1 ? throneRoyalVelvetMat : throneGoldMat
    );
    riserInlay.position.y = yMid + 0.09;
    throneGroup.add(step, riserInlay);
  }
  // 高台前缘对称水晶棱角墩（矮柱不挡座面）
  [[-1.65, 1.42], [1.65, 1.42], [-2.18, 0.58], [2.18, 0.58]].forEach(([px, pz], pi) => {
    const postH = pi < 2 ? 0.52 : 0.38;
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.16, postH, 6)), thronePorcelainMat);
    post.position.set(px, postH * 0.5 + 0.18, pz);
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.14, 0)), throneIceMat);
    finial.scale.set(0.85, 1.4, 0.85);
    finial.position.set(px, postH + 0.30, pz);
    throneGroup.add(post, finial);
  });

  // 2. 精雕宝座基座、斜面雪瓷座箱与皇家蓝绒锦坐垫
  const thronePlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.18, 1.32, 0.24, 6)), throneIceMat);
  thronePlinth.position.set(0, 0.78, 0.02);
  const seatBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.62, 0.34, 1.18)), thronePorcelainMat);
  seatBase.position.set(0, 1.04, 0.08);
  const seatGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.68, 0.06, 1.24)), throneGoldMat);
  seatGoldTrim.position.set(0, 1.21, 0.08);
  const seatCushion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.44, 0.14, 1.02)), throneRoyalVelvetMat);
  seatCushion.position.set(0, 1.28, 0.10);
  // 座前倒角皇家蓝垂饰纹板
  const apron = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.12, 0.34, 6)), throneRoyalVelvetMat);
  apron.position.set(0, 1.02, 0.68);
  apron.scale.set(1.4, 1.0, 0.25);
  throneGroup.add(thronePlinth, seatBase, seatGoldTrim, seatCushion, apron);

  // 3. 多层羽翼冰晶背雕（Layer 1 中央哥特尖拱花窗背框 + Layer 2 双侧 7 羽外翼 + Layer 3 双侧 4 羽前错冰虹内翼 + 星霜三尖王冠）
  // 3a. 中央六棱主脊柱 + 皇家蓝靠背雕板 + Bézier 尖拱背框
  const centerSpineGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.24, 3.65, 6));
  const centerSpine = new THREE.Mesh(centerSpineGeo, throneIceMat);
  centerSpine.position.set(0, 2.75, -0.48);
  const centerSpineTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.16, 0.92, 6)), throneIceMat);
  centerSpineTip.position.set(0, 5.02, -0.48);
  const backPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 1.85, 0.14)), throneRoyalVelvetMat);
  backPad.position.set(0, 2.22, -0.34);
  const backPadFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 1.96, 0.10)), throneGoldMat);
  backPadFrame.position.set(0, 2.22, -0.38);
  throneGroup.add(centerSpine, centerSpineTip, backPad, backPadFrame);

  // 靠背后方哥特尖拱冰晶光环（Bézier TubeGeometry + 中心霜花玫瑰环）
  const haloArchL = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-0.78, 1.24, -0.44),
    new THREE.Vector3(-0.92, 2.55, -0.44),
    new THREE.Vector3(-0.46, 3.45, -0.44),
    new THREE.Vector3(0, 3.82, -0.44)
  );
  const haloArchR = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0.78, 1.24, -0.44),
    new THREE.Vector3(0.92, 2.55, -0.44),
    new THREE.Vector3(0.46, 3.45, -0.44),
    new THREE.Vector3(0, 3.82, -0.44)
  );
  throneGroup.add(
    new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(haloArchL, 18, 0.068, 6, false)), throneIceMat),
    new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(haloArchR, 18, 0.068, 6, false)), throneIceMat)
  );
  const backRoseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.44, 0.032, 6, 12)), throneGoldMat);
  backRoseRing.position.set(0, 3.08, -0.36);
  throneGroup.add(backRoseRing);

  // 3b. 多层雕刻水晶羽翼叶片生成器（ExtrudeGeometry 倒角羽刃 + 发光晶棱勾边）
  const createWingFeatherGeo = (len, width, depth) => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.bezierCurveTo(width * 0.65, len * 0.24, width * 0.92, len * 0.62, width * 0.18, len * 0.92);
    sh.lineTo(0, len);
    sh.lineTo(-width * 0.24, len * 0.78);
    sh.bezierCurveTo(-width * 0.56, len * 0.45, -width * 0.42, len * 0.16, 0, 0);
    return tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: Math.min(0.035, depth * 0.45),
      bevelSize: Math.min(0.028, width * 0.12),
      bevelSegments: 1,
      curveSegments: 8,
    }));
  };

  // 外层宏伟展开羽翼（每侧 7 片逐级舒展，层叠成炽天使霜翼轮廓）
  const outerWingSpecs = [
    { len: 2.75, w: 0.42, d: 0.08, x: 0.34, y: 2.55, z: -0.58, rz: -0.22, ry: -0.18 },
    { len: 2.55, w: 0.40, d: 0.08, x: 0.54, y: 2.38, z: -0.56, rz: -0.44, ry: -0.22 },
    { len: 2.32, w: 0.38, d: 0.07, x: 0.72, y: 2.16, z: -0.53, rz: -0.66, ry: -0.26 },
    { len: 2.02, w: 0.35, d: 0.07, x: 0.84, y: 1.92, z: -0.49, rz: -0.88, ry: -0.28 },
    { len: 1.72, w: 0.31, d: 0.06, x: 0.90, y: 1.66, z: -0.45, rz: -1.10, ry: -0.24 },
    { len: 1.40, w: 0.28, d: 0.06, x: 0.92, y: 1.42, z: -0.41, rz: -1.32, ry: -0.18 },
    { len: 1.08, w: 0.24, d: 0.05, x: 0.88, y: 1.20, z: -0.37, rz: -1.52, ry: -0.12 },
  ];
  outerWingSpecs.forEach((ws) => {
    const fGeo = createWingFeatherGeo(ws.len, ws.w, ws.d);
    const fEdgeGeo = tracker.geo(new THREE.EdgesGeometry(fGeo, 24));
    [-1, 1].forEach((side) => {
      const holder = new THREE.Group();
      holder.position.set(side * ws.x, ws.y, ws.z);
      holder.rotation.set(-0.08, side * ws.ry, side * ws.rz);
      if (side < 0) holder.scale.x = -1;
      const mesh = new THREE.Mesh(fGeo, throneIceMat);
      const edges = new THREE.LineSegments(fEdgeGeo, throneEdgeMat);
      holder.add(mesh, edges);
      throneGroup.add(holder);
    });
  });

  // 内层前错虹彩冰羽（每侧 4 片错落叠于外翼前方，呈现丰满三层雕塑浮雕景深）
  const innerWingSpecs = [
    { len: 1.95, w: 0.30, d: 0.06, x: 0.30, y: 2.28, z: -0.42, rz: -0.30, ry: -0.10 },
    { len: 1.68, w: 0.28, d: 0.055, x: 0.48, y: 2.02, z: -0.39, rz: -0.58, ry: -0.14 },
    { len: 1.38, w: 0.25, d: 0.05, x: 0.62, y: 1.76, z: -0.35, rz: -0.86, ry: -0.16 },
    { len: 1.06, w: 0.22, d: 0.045, x: 0.70, y: 1.48, z: -0.31, rz: -1.14, ry: -0.12 },
  ];
  innerWingSpecs.forEach((ws) => {
    const fGeo = createWingFeatherGeo(ws.len, ws.w, ws.d);
    [-1, 1].forEach((side) => {
      const holder = new THREE.Group();
      holder.position.set(side * ws.x, ws.y, ws.z);
      holder.rotation.set(-0.04, side * ws.ry, side * ws.rz);
      if (side < 0) holder.scale.x = -1;
      const mesh = new THREE.Mesh(fGeo, throneFeatherInnerMat);
      holder.add(mesh);
      throneGroup.add(holder);
    });
  });

  // 顶冠星霜三尖羽冠（位于中央脊顶下方，呼应上方悬浮极光球）
  [[-0.24, 3.78, 0.28], [0, 3.96, 0], [0.24, 3.78, -0.28]].forEach(([cx, cy, rz], ci) => {
    const crownPt = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(ci === 1 ? 0.13 : 0.09, ci === 1 ? 0.56 : 0.40, 6)),
      throneGoldMat
    );
    crownPt.position.set(cx, cy, -0.36);
    crownPt.rotation.z = rz;
    throneGroup.add(crownPt);
  });

  // 4. 精雕切面 S 曲水晶扶手（ExtrudeGeometry 倒角扶手翼板 + 六棱前卷端饰 + 双细棱柱支托 + 皇家蓝/淡金嵌饰）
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
    bevelSegments: 1,
    curveSegments: 10,
  }));
  armSideGeo.translate(0, 0, -0.08);
  const armEdgeGeo = tracker.geo(new THREE.EdgesGeometry(armSideGeo, 22));
  const armScrollGeo = tracker.geo(new THREE.CylinderGeometry(0.13, 0.13, 0.24, 6));
  const armFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
  const armColGeo = tracker.geo(new THREE.CylinderGeometry(0.065, 0.085, 0.52, 6));
  const armInlayGeo = tracker.geo(new THREE.BoxGeometry(0.04, 0.34, 0.72));

  [-0.88, 0.88].forEach((ax) => {
    const side = Math.sign(ax);
    const armHolder = new THREE.Group();
    armHolder.position.set(ax, 1.02, 0.14);

    // 侧面切面水晶扶手主体（绕 Y 旋转使其轮廓沿 Z 向前伸展）
    const armMesh = new THREE.Mesh(armSideGeo, throneIceMat);
    armMesh.rotation.y = -Math.PI * 0.5;
    const armEdges = new THREE.LineSegments(armEdgeGeo, throneEdgeMat);
    armEdges.rotation.y = -Math.PI * 0.5;
    armHolder.add(armMesh, armEdges);

    // 顶部切面雪瓷扶手枕条 + 淡金饰线
    const armCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.105, 1.18, 6)), thronePorcelainMat);
    armCap.rotation.x = Math.PI * 0.5;
    armCap.position.set(0, 0.66, 0.04);
    const armGoldBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.045, 1.08)), throneGoldMat);
    armGoldBar.position.set(side * 0.08, 0.62, 0.04);
    armHolder.add(armCap, armGoldBar);

    // 前端六棱切面卷头与冰晶尖饰
    const scroll = new THREE.Mesh(armScrollGeo, thronePorcelainMat);
    scroll.rotation.z = Math.PI * 0.5;
    scroll.position.set(0, 0.58, 0.64);
    const frontGem = new THREE.Mesh(armFinialGeo, throneFeatherInnerMat);
    frontGem.scale.set(0.85, 0.85, 1.35);
    frontGem.position.set(0, 0.58, 0.78);
    // 前支托六棱水晶小柱
    const frontCol = new THREE.Mesh(armColGeo, thronePorcelainMat);
    frontCol.position.set(0, 0.26, 0.54);
    // 外侧皇家蓝浮雕嵌板
    const inlay = new THREE.Mesh(armInlayGeo, throneRoyalVelvetMat);
    inlay.position.set(side * 0.11, 0.32, 0.04);
    armHolder.add(scroll, frontGem, frontCol, inlay);

    throneGroup.add(armHolder);
  });

  // 宝座上方悬浮「极光共鸣棱球」
  const auroraCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x5eead4,
    transparent: true,
    opacity: 0.92,
  }));
  const auroraOrb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.46, 0)), auroraCoreMat);
  auroraOrb.position.set(0, 4.25, -0.1);
  const auroraOrbRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const auroraOrbRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.88, 0.028, 8, 36)), auroraOrbRingMat);
  auroraOrbRing.position.set(0, 4.25, -0.1);
  const auroraOrbHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.66,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const auroraOrbHalo = new THREE.Sprite(auroraOrbHaloMat);
  auroraOrbHalo.position.set(0, 4.25, -0.1);
  auroraOrbHalo.scale.set(3.8, 3.8, 1);
  throneGroup.add(auroraOrb, auroraOrbRing, auroraOrbHalo);

  // 宝座上空倾斜极光体积光束
  const throneShaft = H.createVolumetricShaft(tracker, {
    topR: 1.0,
    botR: 3.4,
    height: 18.0,
    color: 0x5eead4,
    opacity: 0.16,
  });
  throneShaft.mesh.position.set(0, 8.8, -0.2);
  throneGroup.add(throneShaft.mesh);

  // 宝座在镜面玄冰湖之下的水镜倒影残影
  const throneReflMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x5eead4,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const throneRefl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.4, 4.6, 6)), throneReflMat);
  throneRefl.rotation.x = Math.PI;
  throneRefl.position.set(0, -2.35, -0.2);
  throneRefl.renderOrder = 1;
  throneGroup.add(throneRefl);
  group.add(throneGroup);

  // 中殿高空两侧悬吊「多面体星霜吊灯」（y = 8.45 完美入框英雄视窗上三分位，长水晶悬杆直连穹顶肋拱！）
  const chandelierLeft = createIceHaloChandelier(THREE, tracker, worldTex, texLib);
  chandelierLeft.group.position.set(-7.1, 8.45, -4.1);
  const chandelierRight = createIceHaloChandelier(THREE, tracker, worldTex, texLib);
  chandelierRight.group.position.set(7.5, 8.45, -4.1);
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

    // 冰湖下方柔和倒影柱影（渲染在冰湖之下）
    const reflCylMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const reflCyl = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(cfg.r * 0.9, cfg.r * 0.75, cfg.h * 0.62, 6)),
      reflCylMat
    );
    reflCyl.position.set(cfg.x, -cfg.h * 0.32, cfg.z);
    reflCyl.renderOrder = 1;
    group.add(reflCyl);

    pillars.push({
      idx,
      x: cfg.x,
      z: cfg.z,
      springY: p.springY,
      distFromThrone: Math.hypot(cfg.x - 0.2, cfg.z + 3.15),
      ...p,
      reflCylMat,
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

  // 记忆观测星盘台（位于 x: -3.5, z: 0.7 稍后方 z: -0.35 处，留出正前方交互站位）
  const obsGroup = new THREE.Group();
  obsGroup.position.set(-3.5, 0, -0.55);
  const obsPillar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.44, 0.58, 1.05, 8)), thronePorcelainMat);
  obsPillar.position.y = 0.52;
  const obsTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.76, 0.62, 0.14, 16)), sigilMat);
  obsTop.position.y = 1.08;
  const obsCompassMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.9,
  }));
  const obsCompass = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), obsCompassMat);
  obsCompass.scale.set(0.7, 1.45, 0.7);
  obsCompass.position.y = 1.65;
  const obsRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.45, 0.022, 8, 28)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false }))
  );
  obsRing.position.y = 1.65;
  obsGroup.add(obsPillar, obsTop, obsCompass, obsRing);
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
  const showcaseRingA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.15, 0.036, 8, 48)), showcaseHaloRingMat);
  showcaseRingA.position.y = 4.55;
  const showcaseRingB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.58, 0.024, 8, 48)), showcaseHaloRingMat);
  showcaseRingB.position.y = 4.55;
  showcasePedestalGroup.add(showcaseShaft.mesh, showcaseRingA, showcaseRingB);
  group.add(showcasePedestalGroup);

  /* ------------------------------------------------------------------------
   * 5. 意识时停冰晷（x: -9.8, z: -0.45）& 冰凌竖琴（x: 6.8, z: -0.35）
   * ------------------------------------------------------------------------ */
  const sundialGroup = new THREE.Group();
  sundialGroup.position.set(-9.8, 0, -0.5);
  const sdBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.55, 0.74, 0.96, 8)), thronePorcelainMat);
  sdBase.position.y = 0.48;
  const sdDialMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: sundialTex,
    emissiveMap: sundialTex,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.85,
    roughness: 0.16,
    metalness: 0.22,
  }));
  const sdDial = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.86, 0.86, 0.08, 32)), sdDialMat);
  sdDial.position.y = 1.02;
  sdDial.rotation.x = 0.24;

  const sdRingMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x0284c7,
    emissiveIntensity: 0.65,
    roughness: 0.08,
    metalness: 0.4,
    clearcoat: 1.0,
  }));
  const sdRingOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.96, 0.036, 8, 36)), sdRingMat);
  sdRingOuter.position.y = 1.85;
  const sdRingMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.72, 0.028, 8, 32)), sdRingMat);
  sdRingMid.position.y = 1.85;
  const sdRingInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.022, 8, 28)), sdRingMat);
  sdRingInner.position.y = 1.85;
  // 中心悬停双锥冰沙漏
  const sdNeedle = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.2, 0)), obsCompassMat);
  sdNeedle.scale.set(0.6, 1.9, 0.6);
  sdNeedle.position.y = 1.85;
  sundialGroup.add(sdBase, sdDial, sdRingOuter, sdRingMid, sdRingInner, sdNeedle);
  group.add(sundialGroup);

  // 冰凌竖琴台（彩蛋微交互⑤ —— 精密闭合古典冰晶竖琴骨架与九弦锚定）
  const harpGroup = new THREE.Group();
  harpGroup.position.set(6.8, 0, -0.4);
  const harpPedestal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.68, 0.82, 0.52, 8)), thronePorcelainMat);
  harpPedestal.position.y = 0.26;
  const harpCapPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.60, 0.66, 0.14, 16)), thronePorcelainMat);
  harpCapPlinth.position.y = 0.59;
  const harpTrimRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.62, 0.024, 8, 28)), obsCompassMat);
  harpTrimRing.rotation.x = Math.PI * 0.5;
  harpTrimRing.position.y = 0.65;

  // 竖琴雪瓷底靴（紧贴底座顶面 y = 0.66，完整闭合连接前柱与斜向共鸣音箱）
  const harpBoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.16, 0.30)), thronePorcelainMat);
  harpBoot.position.set(-0.24, 0.72, 0);

  // 左前立柱：底 (-0.44, 0.72) -> 顶 (-0.44, 2.86)
  const harpPillar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.095, 2.14, 8)), throneIceMat);
  harpPillar.position.set(-0.44, 1.79, 0);
  const harpPillarCap = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.14, 0)), throneIceMat);
  harpPillarCap.scale.set(0.95, 1.35, 0.95);
  harpPillarCap.position.set(-0.44, 2.94, 0);
  const harpPillarCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.115, 0.09, 0.14, 8)), thronePorcelainMat);
  harpPillarCollar.position.set(-0.44, 2.78, 0);

  // 斜向共鸣音箱：精确自底靴 C0=(-0.32, 0.74) 连至右肩 C1=(0.50, 2.02)
  const harpC0x = -0.32;
  const harpC0y = 0.74;
  const harpC1x = 0.50;
  const harpC1y = 2.02;
  const soundDx = harpC1x - harpC0x;
  const soundDy = harpC1y - harpC0y;
  const soundLen = Math.hypot(soundDx, soundDy);
  const soundRotZ = -Math.atan2(soundDx, soundDy);
  const harpBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.17, soundLen, 6)), throneIceMat);
  harpBody.position.set((harpC0x + harpC1x) * 0.5, (harpC0y + harpC1y) * 0.5, 0);
  harpBody.rotation.z = soundRotZ;
  const harpSoundBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, soundLen * 0.96, 0.24)), thronePorcelainMat);
  harpSoundBoard.position.copy(harpBody.position);
  harpSoundBoard.rotation.z = soundRotZ;
  const harpShoulderGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.13, 0)), throneIceMat);
  harpShoulderGem.position.set(harpC1x, harpC1y, 0);

  // 顶部 S 形优雅谐波琴颈：精准闭合连接前柱顶 (-0.44, 2.84) 与共鸣箱顶肩 (0.50, 2.02)
  const harpNeckCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-0.44, 2.84, 0),
    new THREE.Vector3(-0.10, 2.98, 0),
    new THREE.Vector3(0.14, 2.22, 0),
    new THREE.Vector3(harpC1x, harpC1y, 0)
  );
  const harpNeck = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(harpNeckCurve, 32, 0.064, 10, false)),
    throneIceMat
  );
  harpGroup.add(
    harpPedestal, harpCapPlinth, harpTrimRing, harpBoot,
    harpPillar, harpPillarCap, harpPillarCollar,
    harpBody, harpSoundBoard, harpShoulderGem, harpNeck
  );

  // 9 根水晶冰弦：二分求解曲线精确交点，严丝合缝连接琴颈与斜向共鸣音箱
  const harpStrings = [];
  const harpPinGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 6));
  const harpPinMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.65,
  }));
  const harpCount = 9;
  for (let s = 0; s < harpCount; s++) {
    const t = s / (harpCount - 1);
    const sx = THREE.MathUtils.lerp(-0.28, 0.40, t);
    // 二分法求解琴颈曲线上精确对应 x = sx 的 yTop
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
      color: s % 3 === 0 ? 0xe0f2fe : 0x7dd3fc,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const str = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, sh, 5)), sMat);
    str.position.set(sx, (yTop + yBot) * 0.5, 0);

    // 上弦轴与下弦枕锚钉
    const topPin = new THREE.Mesh(harpPinGeo, harpPinMat);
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

  // 最右深处「前世棱镜」圣龛（x: 17.5, z: -2.4）+ 水下清冽星辉紫镜像倒影
  const pastShrine = createPastLifePrismShrine(THREE, tracker, H, worldTex, pastLifeTex);
  pastShrine.group.position.set(17.5, 0, -2.4);
  group.add(pastShrine.group);

  const pastReflMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x818cf8,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pastRefl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.15, 4.8, 6)), pastReflMat);
  pastRefl.rotation.x = Math.PI;
  pastRefl.position.set(17.5, -2.45, -2.4);
  pastRefl.renderOrder = 1;
  group.add(pastRefl);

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

  // 凝望前世棱镜的观景槐叶冰封石座（x: 12.6, z: -1.45，正前方 12.6, -0.8 为交互点）
  const pastPedestal = new THREE.Group();
  pastPedestal.position.set(12.6, 0, -1.55);
  const ppCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.44, 0.96, 6)), thronePorcelainMat);
  ppCol.position.y = 0.48;
  const ppCube = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.58, 0.58)), throneIceMat);
  ppCube.position.y = 1.28;
  ppCube.rotation.set(0.32, 0.65, 0.18);
  const ppLeafCore = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.32, 0.46)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xc4b5fd, side: THREE.DoubleSide }))
  );
  ppLeafCore.position.y = 1.28;
  pastPedestal.add(ppCol, ppCube, ppLeafCore);
  group.add(pastPedestal);

  /* ------------------------------------------------------------------------
   * 7. 前景微景深点缀（镜头角落低矮冰晶簇与两侧悬垂冰凌框架，绝不遮挡视线）
   * ------------------------------------------------------------------------ */
  const fgSpots = [
    [-16.2, 4.9, 1.35],
    [-8.8,  5.5, 0.85],
    [9.4,   5.4, 0.92],
    [16.4,  4.8, 1.4],
  ];
  fgSpots.forEach(([fx, fz, sc], i) => {
    const cl = H.createCrystalCluster(tracker, {
      scale: sc,
      color: i === 3 ? 0xc4b5fd : 0xbae6fd,
      emissive: i === 3 ? 0x6366f1 : 0x0284c7,
    });
    cl.group.position.set(fx, -0.1, fz);
    cl.group.rotation.y = i * 1.1;
    group.add(cl.group);
  });

  // 沿步道边缘点缀的 6 盏低矮发光雪瓷冰晶灯柱（纯 emissive + halo，零额外 PointLight）
  const lanternPositions = [-13.0, -6.6, -1.8, 2.4, 8.6, 13.8];
  const crystalLanterns = [];
  lanternPositions.forEach((lx, i) => {
    const lg = new THREE.Group();
    const isVioletAccent = i === lanternPositions.length - 1;
    const base = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.24, 0.95, 6)), thronePorcelainMat);
    base.position.y = 0.48;
    const gemMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: isVioletAccent ? 0xc4b5fd : 0xbae6fd,
    }));
    const gem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), gemMat);
    gem.scale.set(0.75, 1.35, 0.75);
    gem.position.y = 1.28;
    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: isVioletAccent ? 0x818cf8 : 0x38bdf8,
      transparent: true,
      opacity: 0.54,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(hMat);
    sp.position.y = 1.28;
    sp.scale.set(2.1, 2.1, 1);
    lg.add(base, gem, sp);
    lg.position.set(lx, 0, -2.55);
    group.add(lg);
    crystalLanterns.push({ gem, hMat, phase: i * 1.1 });
  });

  /* ------------------------------------------------------------------------
   * 8. 三大动态粒子系统：320 悬浮冰晶星尘 + 120 极光晶尘喷泉 + 48 虚幻槐叶
   * ------------------------------------------------------------------------ */
  const rngP = makeRng(202607);

  // 8.1 满殿 320 颗悬浮闪烁冰晶星尘（受「意识时停冰晷」timeScale 直接冻结/慢流）
  const DUST_COUNT = 320;
  const dustGeo = tracker.geo(new THREE.PlaneGeometry(0.26, 0.26));
  const dustMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: sparkleTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.88,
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
   * 9. 精选 5 盏场景核心 PointLight（严控预算 <= 6 盏，丝滑 60FPS）
   * ------------------------------------------------------------------------ */
  const throneLight = new THREE.PointLight(0x2dd4bf, 3.2, 22, 1.5);
  throneLight.position.set(0.2, 3.8, -1.6);

  const showcaseLight = new THREE.PointLight(0x7dd3fc, 2.2, 18, 1.6);
  showcaseLight.position.set(0.0, 5.2, -2.4);

  const leftMirrorLight = new THREE.PointLight(0x60a5fa, 2.4, 16, 1.7);
  leftMirrorLight.position.set(-14.6, 3.2, 0.0);

  const rightHallLight = new THREE.PointLight(0x818cf8, 2.1, 16, 1.7);
  rightHallLight.position.set(10.8, 3.4, 0.4);

  const pastWarmLight = new THREE.PointLight(0x818cf8, 2.2, 14, 1.6);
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
  addInterMarker(-9.8, 0.6, 0x93c5fd, 0.82);  // 意识时停冰晷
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

    // 微交互③：意识时停冰晷
    {
      id: 'time_sundial',
      label: '意识时停冰晷',
      prompt: '按 [E] 拨动意识时停冰晷（静止 / 慢流 / 流动）',
      x: -9.8,
      z: 0.6,
      radius: 2.05,
      onInteract(api) {
        state.timeModeIdx = (state.timeModeIdx + 1) % TIME_MODES.length;
        const mode = TIME_MODES[state.timeModeIdx];
        triggerChronoWave(-9.8, 1.8, -0.5, mode.color);
        api.playSfx(mode.sfx);
        api.triggerAtmospherePulse({
          color: mode.color,
          intensity: 5.4,
          x: -9.8,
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

    // 5. 更新三层 GLSL 流动极光幕（受时停流速 simT 驱动，在七座山上空交错流动）
    const aurBase = (0.82 + night * 0.42 + dusk * 0.26 + sun * 0.14) * (1.0 - fogD * 0.24);
    const aurBoost = aurBase + state.symphonyBoost * 0.72 + flash * 0.42;
    auroraFront.mat.uniforms.uTime.value = simT;
    auroraFront.mat.uniforms.uColorA.value.copy(state.curColorA);
    auroraFront.mat.uniforms.uColorB.value.copy(state.curColorB);
    auroraFront.mat.uniforms.uBoost.value = aurBoost;

    auroraMid.mat.uniforms.uTime.value = simT * 0.90;
    auroraMid.mat.uniforms.uColorA.value.copy(state.curColorA).lerp(tmpColA.setHex(0x818cf8), 0.32);
    auroraMid.mat.uniforms.uColorB.value.copy(state.curColorB);
    auroraMid.mat.uniforms.uBoost.value = aurBoost * 0.94;

    auroraBack.mat.uniforms.uTime.value = simT * 0.72;
    auroraBack.mat.uniforms.uColorA.value.copy(state.curColorB);
    auroraBack.mat.uniforms.uColorB.value.copy(state.curColorA);
    auroraBack.mat.uniforms.uBoost.value = aurBoost * 0.88;

    // 6. 更新无垠镜面玄冰湖着色器（含实时玩家脚步冰莲与交互波纹）
    const lakeU = iceLake.mat.uniforms;
    lakeU.uTime.value = simT;
    lakeU.uRealTime.value = elapsed;
    lakeU.uPlayerPos.value.set(px, pz);
    lakeU.uAuroraColorA.value.copy(state.curColorA);
    lakeU.uAuroraColorB.value.copy(state.curColorB);
    lakeU.uAuroraBoost.value = 0.6 + state.symphonyBoost * 0.85;
    lakeU.uPastGlow.value = 0.36 + state.pastBeamBoost * 0.72 + dusk * 0.24;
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
        chronoSphere.mat.uniforms.uAlpha.value = (1.0 - prog) * 0.68;
        chronoSphere.mat.uniforms.uTime.value = elapsed;

        lakeU.uWaveRadius.value = rad;
        lakeU.uWaveStrength.value = (1.0 - prog) * 0.95;
      }
    }

    // 8. 创意亮点②：柱廊 12 柱 + 远方七座山峰共鸣光浪级联传播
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
      const idlePulse = 0.52 + 0.14 * Math.sin(simT * 1.4 + pl.idx * 0.7);
      const glow = idlePulse + wave * 1.15 + state.symphonyBoost * 0.25 + flash * 0.5;
      pl.coreMat.color.copy(state.curColorA).lerp(state.curColorB, (pl.idx % 4) / 3);
      pl.coreMat.opacity = Math.min(0.92, 0.36 + glow * 0.42);
      pl.haloMat.color.copy(pl.coreMat.color);
      pl.haloMat.opacity = Math.min(0.76, 0.20 + glow * 0.28);
      pl.iceBodyMat.emissive.copy(pl.coreMat.color);
      pl.iceBodyMat.emissiveIntensity = 0.16 + wave * 0.62 + state.symphonyBoost * 0.16;
      pl.reflCylMat.color.copy(pl.coreMat.color);
      pl.reflCylMat.opacity = Math.min(0.42, 0.12 + wave * 0.22);
      // 柱脚晶簇同步响应极光交响光浪
      for (let c = 0; c < pl.clusterMats.length; c++) {
        pl.clusterMats[c].emissive.copy(pl.coreMat.color);
        pl.clusterMats[c].emissiveIntensity = 0.34 + wave * 0.78 + state.symphonyBoost * 0.24;
      }
    }

    // 四分肋拱穹顶脉动与星霜锁石微旋
    archIceMat.emissive.copy(state.curColorA).lerp(state.curColorB, 0.4);
    archIceMat.emissiveIntensity = 0.18 + state.symphonyBoost * 0.24 + flash * 0.25;
    archSpineMat.color.copy(state.curColorB);
    archSpineMat.opacity = 0.42 + state.symphonyBoost * 0.26;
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
      pk.peakMat.emissive.copy(state.curColorA).lerp(state.curColorB, pk.idx / 6);
      pk.peakMat.emissiveIntensity = 0.38 + pWave * 1.05 + state.symphonyBoost * 0.30 + flash * 0.55;
      pk.ridgeMat.color.copy(pk.peakMat.emissive);
      pk.ridgeMat.opacity = Math.min(0.92, 0.40 + pWave * 0.48);
      pk.reflMat.color.copy(pk.peakMat.emissive);
      pk.reflMat.opacity = Math.min(0.58, 0.26 + pWave * 0.28);
      pk.haloMat.color.copy(pk.peakMat.emissive);
      pk.haloMat.opacity = Math.min(0.86, 0.30 + pWave * 0.48 + state.symphonyBoost * 0.18);
    }

    // 中央冰晶宝座极光球与体积光束动画
    auroraOrb.rotation.y = simT * 0.95 + state.symphonyBoost * 0.6;
    auroraOrb.rotation.x = Math.sin(simT * 0.7) * 0.35;
    auroraOrb.position.y = 4.25 + Math.sin(simT * 1.8) * 0.18;
    auroraOrbRing.rotation.set(Math.PI * 0.35 + simT * 0.5, simT * 0.75, 0);
    auroraOrbRing.position.y = auroraOrb.position.y;
    auroraCoreMat.color.copy(state.curColorA);
    auroraOrbRingMat.color.copy(state.curColorB);
    auroraOrbHaloMat.color.copy(state.curColorA);
    auroraOrbHaloMat.opacity = Math.min(0.88, 0.52 + state.symphonyBoost * 0.32);
    throneShaft.setState(state.curColorA.getHex(), 0.13 + state.symphonyBoost * 0.14 + night * 0.05, elapsed);
    throneReflMat.color.copy(state.curColorA);
    throneReflMat.opacity = 0.20 + state.symphonyBoost * 0.20;
    throneLight.color.copy(state.curColorA);
    throneLight.intensity = 2.3 + state.symphonyBoost * 2.4 + Math.sin(elapsed * 2.2) * 0.2;

    // 高空双多面体星霜吊灯随时间流速优雅旋动与极光共振（星核与内外冠反向慢旋）
    chandelierLeft.group.rotation.z = Math.sin(simT * 0.45) * 0.025;
    chandelierLeft.outerCrown.rotation.y = simT * 0.24;
    chandelierLeft.innerCrown.rotation.y = -simT * 0.36;
    chandelierLeft.starCore.rotation.y = simT * 0.58;
    chandelierLeft.starCore.rotation.x = Math.sin(simT * 0.42) * 0.16;
    chandelierLeft.iceRingMat.emissive.copy(state.curColorA);
    chandelierLeft.iceRingMat.emissiveIntensity = 0.26 + state.symphonyBoost * 0.28;
    chandelierLeft.haloMat.color.copy(state.curColorA);
    chandelierLeft.haloMat.opacity = 0.38 + state.symphonyBoost * 0.24;

    chandelierRight.group.rotation.z = -Math.sin(simT * 0.45 + 1.2) * 0.025;
    chandelierRight.outerCrown.rotation.y = -simT * 0.24;
    chandelierRight.innerCrown.rotation.y = simT * 0.36;
    chandelierRight.starCore.rotation.y = -simT * 0.58;
    chandelierRight.starCore.rotation.x = Math.cos(simT * 0.42) * 0.16;
    chandelierRight.iceRingMat.emissive.copy(state.curColorB);
    chandelierRight.iceRingMat.emissiveIntensity = 0.26 + state.symphonyBoost * 0.28;
    chandelierRight.haloMat.color.copy(state.curColorB);
    chandelierRight.haloMat.opacity = 0.38 + state.symphonyBoost * 0.24;

    // 9. 创意亮点①：7 枚悬浮记忆晶棱（选中项飞至舞台中央 1.85x 展示，其余项审视期凝滞）
    const freezeOtherFactor = state.freezePulseTimer > 0 ? 0.04 : 1.0;
    const posK = 1 - Math.exp(-safeDt * 4.6);

    for (let i = 0; i < memoryPrisms.length; i++) {
      const mp = memoryPrisms[i];
      const isSelected = i === state.selectedPrismIdx;

      if (isSelected) {
        const hoverY = tmpShowcaseTarget.y + Math.sin(elapsed * 2.4) * 0.18;
        mp.curPos.lerp(tmpColTarget(tmpShowcaseTarget.x, hoverY, tmpShowcaseTarget.z), posK);
        mp.curScale += (1.85 - mp.curScale) * posK;
        mp.group.rotation.y += safeDt * 1.35;
        mp.ring1.rotation.z += safeDt * 2.1;
        mp.ring2.rotation.x -= safeDt * 1.7;
        mp.shellMat.emissive.setHex(mp.spec.emissive);
        mp.shellMat.emissiveIntensity = 1.35 + 0.35 * Math.sin(elapsed * 4.5);
        mp.haloMat.opacity = 0.92;
        mp.spotMat.opacity = 0.65;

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
        tetherMat.opacity = 0.72;

        showcaseLight.color.setHex(mp.spec.color);
        showcaseLight.intensity = 3.8 + 0.6 * Math.sin(elapsed * 4.0);
        obsCompassMat.color.setHex(mp.spec.color);

        // 舞台正中全息记忆光柱与双层旋转星芒展示环绽放
        showcaseShaft.setState(mp.spec.color, 0.22 + 0.06 * Math.sin(elapsed * 3.2), elapsed);
        showcaseHaloRingMat.color.setHex(mp.spec.color);
        showcaseHaloRingMat.opacity = 0.68 + 0.16 * Math.sin(elapsed * 3.8);
        showcaseRingA.rotation.set(Math.PI * 0.42, elapsed * 0.9, elapsed * 0.4);
        showcaseRingB.rotation.set(-Math.PI * 0.36, -elapsed * 0.72, 0.25);
      } else {
        const bobY = mp.homePos.y + Math.sin(simT * 1.25 + mp.phase) * 0.28 * freezeOtherFactor;
        mp.curPos.lerp(tmpColTarget(mp.homePos.x, bobY, mp.homePos.z), posK);
        mp.curScale += (1.0 - mp.curScale) * posK;
        const spin = safeDt * state.timeScaleCur * freezeOtherFactor;
        mp.group.rotation.y += spin * (0.55 + (i % 3) * 0.15);
        mp.ring1.rotation.z += spin * 0.9;
        mp.ring2.rotation.x -= spin * 0.7;
        // 时停霜波扫过时，其余 6 枚晶棱泛出晶莹冷白霜冻光泽以突出视觉冻结感
        const frostTint = Math.min(1.0, state.freezePulseTimer * 0.65);
        mp.shellMat.emissive.setHex(mp.spec.emissive).lerp(tmpColA.setHex(0xbae6fd), frostTint * 0.75);
        mp.shellMat.emissiveIntensity = 0.45 + 0.18 * Math.sin(simT * 2.0 + mp.phase) + frostTint * 0.45;
        mp.haloMat.opacity = 0.56;
        mp.spotMat.opacity = 0.24;
      }

      mp.group.position.copy(mp.curPos);
      mp.group.scale.setScalar(mp.curScale);
    }

    if (state.selectedPrismIdx < 0) {
      tetherMat.opacity = 0.0;
      showcaseShaft.setState(0x7dd3fc, 0.0, elapsed);
      showcaseHaloRingMat.opacity = 0.0;
      showcaseLight.color.copy(state.curColorB);
      showcaseLight.intensity = 1.6 + state.symphonyBoost * 1.4;
    }

    // 观测星盘小晶棱旋转
    obsCompass.rotation.y = elapsed * 1.5;
    obsRing.rotation.x = Math.PI * 0.3 + elapsed * 0.8;
    obsRing.rotation.y = elapsed * 0.6;

    // 10. 意识时停冰晷三环动画（受 timeScaleCur 驱动，绝对静止时三环完美锁停！）
    sdRingOuter.rotation.y = simT * 0.65;
    sdRingOuter.rotation.x = Math.sin(simT * 0.4) * 0.35;
    sdRingMid.rotation.z = -simT * 1.05;
    sdRingMid.rotation.x = Math.PI * 0.35;
    sdRingInner.rotation.y = simT * 1.65;
    sdRingInner.rotation.z = simT * 0.85;
    sdNeedle.rotation.y = simT * 2.1;
    sdDialMat.emissiveIntensity = state.timeModeIdx === 1 ? 1.45 : 0.85;

    // 11. 冰凌竖琴琴弦震颤动画
    for (let s = 0; s < harpStrings.length; s++) {
      const hs = harpStrings[s];
      if (state.harpPluckTimer > 0) {
        const wave = Math.sin(elapsed * 42 + s * 1.3) * 0.025 * (state.harpPluckTimer / 2.4);
        hs.mesh.position.x = hs.baseX + wave;
        hs.mat.opacity = 0.96;
      } else {
        hs.mesh.position.x = hs.baseX;
        hs.mat.opacity = 0.68 + 0.14 * Math.sin(simT * 2.0 + s);
      }
    }

    // 12. 梦境星门与最右「前世棱镜」圣龛动态动画
    duelRing1.rotation.x = simT * 0.55;
    duelRing2.rotation.x = -simT * 0.85;

    pastShrine.mainPrism.rotation.y = elapsed * 0.52;
    pastShrine.mainPrism.position.y = 3.05 + Math.sin(elapsed * 1.4) * 0.16;
    pastShrine.ringA.rotation.z = elapsed * 0.72;
    pastShrine.ringB.rotation.z = -elapsed * 0.58;
    pastShrine.prismMat.emissiveIntensity = 1.15 + state.pastBeamBoost * 0.75 + dusk * 0.22;
    pastShrine.warmHaloMat.opacity = Math.min(0.92, 0.54 + state.pastBeamBoost * 0.32);
    pastShrine.warmShaft.setState(0x7dd3fc, 0.16 + state.pastBeamBoost * 0.22 + dusk * 0.06, elapsed);
    pastShrine.neonShaft.setState(0xa78bfa, 0.12 + state.pastBeamBoost * 0.20 + night * 0.05, elapsed);
    pastWarmLight.intensity = 2.0 + state.pastBeamBoost * 3.0 + Math.sin(elapsed * 3.1) * 0.2;
    ppCube.rotation.y = elapsed * 0.45;
    ppLeafCore.rotation.y = elapsed * 0.45;

    // 步道冰晶小灯呼吸脉动
    for (let i = 0; i < crystalLanterns.length; i++) {
      const cl = crystalLanterns[i];
      cl.gem.rotation.y = simT * 0.9 + cl.phase;
      cl.gem.position.y = 1.28 + Math.sin(simT * 1.9 + cl.phase) * 0.07;
      cl.hMat.opacity = 0.46 + 0.14 * Math.sin(elapsed * 2.6 + cl.phase);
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
      fountainMat.opacity = fade * 0.92;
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
      leafMat.opacity = Math.min(0.88, state.pastLeafTimer * 0.45);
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
    const mGlow = 1.05 + 0.2 * Math.sin(elapsed * 1.9) + sun * 0.2 + flash * 0.8;
    mirrorOwn.glassMat.emissiveIntensity = mGlow;
    mirrorStudy.glassMat.emissiveIntensity = mGlow * 1.08;
    mirrorIce.glassMat.emissiveIntensity = mGlow * 1.04;
    pastReflMat.opacity = 0.26 + state.pastBeamBoost * 0.28 + dusk * 0.08;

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

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["ice_palace_mind"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["ice_palace_mind"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/ice_palace_mind/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 意识空间 · 冰晶宫殿 (ice_palace_mind) — 远景精修层（Far Layer）
 *
 * 设计铁律：
 *   1. 严格零 import 语句，所有 Three.js / Helper / 贴图能力由 (THREE, ctx, built) 注入
 *   2. 绝对保护原场景「七座山冰峰与镜像」「三层流动极光幕」「7 枚记忆晶棱」「12 根哥特冰柱廊」
 *      —— 零误藏任何基底网格，全景弧幕安置于远景深处与极光柔光叠加
 *   3. 统一雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青极光 (#93c5fd) · 淡金 (#e5c16b) 晶莹色域
 *   4. 零新增 THREE.PointLight、零每帧 GC、Canvas 操作具备无 DOM 兜底、全量 tracker.dispose()
 *
 * 1080p 视野校验（camera: height=5.0, dist=15.8, fov=38°, lookY=2.7）：
 *   - z = -60 处英雄视角可见顶界 y ≈ 19.6m；弧幕 height=32, y=11.2（纵跨 y ∈ [-4.8, +27.2]），
 *     画卷主峰/冰晶殿堂主体区（贴图 22%–78%）精准落于 y ∈ [2.2m, 20.1m]，于 1080p 英雄视角
 *     柱廊空隙及七座山外翼壮阔露头，上沿通透融入星空穹顶不裁切不糊死。
 *   - 穹顶主星环落位 (0.2, 13.4, -35.5)，前倾 0.22rad 使前弧优雅掠过 y ≈ 9.2..14.8m 上框，
 *     避让后排柱廊 (z=-12.8) 与 7 枚记忆晶棱 (y=5.3..7.1)，英雄与远景机位双可见。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 程序化高清「穹顶极光星轨符文环带」贴图（雪瓷冰白 × 冰青极光 × 淡金星刻，通透清冽） */
function createAuroraStarBandTexture(THREE, tracker) {
  const w = 1024;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  // 上下冰青与淡金双轨细边线
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.80)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 16); ctx.lineTo(w, 16);
  ctx.moveTo(0, h - 16); ctx.lineTo(w, h - 16);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(229, 193, 107, 0.62)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0, 25); ctx.lineTo(w, 25);
  ctx.moveTo(0, h - 25); ctx.lineTo(w, h - 25);
  ctx.stroke();

  // 84 等分极细星象刻度（7 的倍数，呼应七座山与七段记忆）
  for (let i = 0; i < 84; i++) {
    const x = (i / 84) * w;
    const isMajor = i % 12 === 0;
    const isMid = i % 4 === 0;
    const tickH = isMajor ? 18 : isMid ? 11 : 6;
    ctx.strokeStyle = isMajor
      ? 'rgba(229, 193, 107, 0.92)'
      : isMid
        ? 'rgba(147, 197, 253, 0.78)'
        : 'rgba(238, 246, 255, 0.48)';
    ctx.lineWidth = isMajor ? 2.2 : 1.1;
    ctx.beginPath();
    ctx.moveTo(x, 16); ctx.lineTo(x, 16 + tickH);
    ctx.moveTo(x, h - 16); ctx.lineTo(x, h - 16 - tickH);
    ctx.stroke();
  }

  // 7 组「七座山雪瓷星徽」与纤细星轨连弧
  const segCount = 7;
  const segW = w / segCount;
  const cy = h * 0.5;
  for (let i = 0; i < segCount; i++) {
    const cx = (i + 0.5) * segW;
    const isGold = i % 2 === 1;

    ctx.strokeStyle = isGold
      ? 'rgba(229, 193, 107, 0.92)'
      : 'rgba(147, 197, 253, 0.94)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 26);
    ctx.lineTo(cx + 16, cy);
    ctx.lineTo(cx, cy + 26);
    ctx.lineTo(cx - 16, cy);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(238, 246, 255, 0.96)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy); ctx.lineTo(cx + 26, cy);
    ctx.moveTo(cx, cy - 18); ctx.lineTo(cx, cy + 18);
    ctx.stroke();

    for (const off of [-42, 42]) {
      const gx = cx + off;
      ctx.fillStyle = isGold ? 'rgba(229, 193, 107, 0.84)' : 'rgba(147, 197, 253, 0.86)';
      ctx.beginPath();
      ctx.arc(gx, cy, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(238, 246, 255, 0.46)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(gx, cy, 8.2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 柔和羽化「冰蓝极光飘雾带」贴图（雪瓷冰白 × 冰青极光，四边全透明无硬边） */
function createAuroraMistRibbonTexture(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const puffs = [
    [0.18, 0.56, 0.20, 0.34, 0.34, '186, 230, 253'],
    [0.38, 0.48, 0.28, 0.40, 0.46, '147, 197, 253'],
    [0.58, 0.50, 0.29, 0.42, 0.44, '238, 246, 255'],
    [0.78, 0.54, 0.22, 0.36, 0.36, '125, 211, 252'],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [bx, by, rx, ry, alpha, rgb] = puffs[i];
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const grad = ctx.createRadialGradient(0, 0, 0.04, 0, 0, 1.0);
    grad.addColorStop(0.0, `rgba(${rgb}, ${alpha})`);
    grad.addColorStop(0.52, `rgba(${rgb}, ${(alpha * 0.44).toFixed(3)})`);
    grad.addColorStop(1.0, `rgba(${rgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建穹顶巨型「极光冰晶星环」组件
 * 外环冰青极光轨 (#93c5fd) + 内环雪瓷淡金逆向轨 (#e5c16b) + 七峰刻度符文带 + 冰钻星点
 */
function buildAuroraIceStarRing(THREE, tracker, {
  outerRadius = 19.5,
  innerRadius = 15.2,
  innerOffsetY = 0.92,
  outerTube = 0.078,
  innerTube = 0.056,
  outerStarCount = 14,
  innerGemCount = 7,
  sparkCount = 44,
  withRuneBand = true,
  runeBandTex = null,
  glowTex = null,
  outerSpeed = 0.048,
  innerSpeed = -0.072,
  tiltX = 0.22,
} = {}) {
  const root = new THREE.Group();
  root.rotation.x = tiltX;

  const outerPivot = new THREE.Group();
  const innerPivot = new THREE.Group();
  innerPivot.position.y = innerOffsetY;
  root.add(outerPivot, innerPivot);

  const animatedMats = [];
  const regMat = (mat, baseOp, tone = 'cyan') => {
    animatedMats.push({ mat, baseOp, tone });
    return mat;
  };

  // --- 外层冰青极光星环组 ---
  const cyanMainMat = regMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.46, 'cyan');

  const iceFineMat = regMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.34, 'cyan');

  const outerMain = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius, outerTube, 10, 108)),
    cyanMainMat
  );
  outerMain.rotation.x = Math.PI * 0.5;
  outerMain.renderOrder = -2;

  const outerHaloOut = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius + 0.72, outerTube * 0.40, 8, 96)),
    iceFineMat
  );
  outerHaloOut.rotation.x = Math.PI * 0.5;
  outerHaloOut.renderOrder = -2;

  const outerHaloIn = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius - 0.64, outerTube * 0.36, 8, 92)),
    iceFineMat
  );
  outerHaloIn.rotation.x = Math.PI * 0.5;
  outerHaloIn.renderOrder = -2;

  outerPivot.add(outerMain, outerHaloOut, outerHaloIn);

  if (withRuneBand && runeBandTex) {
    const bandMat = regMat(tracker.mat(new THREE.MeshBasicMaterial({
      map: runeBandTex,
      color: 0xeef6ff,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })), 0.36, 'cyan');
    const bandMesh = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(outerRadius - 1.45, outerRadius - 1.45, 0.96, 84, 1, true)),
      bandMat
    );
    bandMesh.position.y = innerOffsetY * 0.46;
    bandMesh.renderOrder = -2;
    outerPivot.add(bandMesh);
  }

  // 外环雪瓷冰晶菱星节点
  const starGeo = tracker.geo(new THREE.OctahedronGeometry(0.28, 0));
  const starWhiteMat = regMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.80,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.80, 'cyan');

  const starHaloMat = glowTex ? regMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.40,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.40, 'cyan') : null;

  const outerStars = [];
  for (let i = 0; i < outerStarCount; i++) {
    const angle = (i / outerStarCount) * Math.PI * 2;
    const isMajor = i % 2 === 0;
    const sx = Math.cos(angle) * outerRadius;
    const sz = Math.sin(angle) * outerRadius;

    const star = new THREE.Mesh(starGeo, isMajor ? starWhiteMat : cyanMainMat);
    const scaleBase = isMajor ? 1.22 : 0.78;
    star.scale.set(0.68 * scaleBase, 1.88 * scaleBase, 0.68 * scaleBase);
    star.position.set(sx, 0, sz);
    star.renderOrder = -2;
    outerPivot.add(star);
    outerStars.push({ mesh: star, phase: i * 0.83, scaleBase });

    if (starHaloMat) {
      const sp = new THREE.Sprite(starHaloMat);
      sp.position.set(sx, 0, sz);
      const spSize = isMajor ? 2.95 : 1.85;
      sp.scale.set(spSize, spSize, 1);
      sp.renderOrder = -2;
      outerPivot.add(sp);
    }
  }

  // --- 内层淡香槟金 + 皇家蓝辉逆向星环组 ---
  const goldMainMat = regMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe5c16b,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.42, 'gold');

  const royalFineMat = regMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.36, 'royal');

  const innerMain = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(innerRadius, innerTube, 10, 92)),
    goldMainMat
  );
  innerMain.rotation.x = Math.PI * 0.5;
  innerMain.renderOrder = -2;

  const innerSub = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(innerRadius - 0.58, innerTube * 0.44, 8, 80)),
    royalFineMat
  );
  innerSub.rotation.x = Math.PI * 0.5;
  innerSub.renderOrder = -2;
  innerPivot.add(innerMain, innerSub);

  // 7 段淡金星象弧段（对应七座山峰与七枚记忆晶棱）
  const arcGeo = tracker.geo(new THREE.TorusGeometry(innerRadius + 0.60, innerTube * 0.44, 8, 18, Math.PI * 0.17));
  for (let a = 0; a < 7; a++) {
    const arc = new THREE.Mesh(arcGeo, goldMainMat);
    arc.rotation.x = Math.PI * 0.5;
    arc.rotation.z = (a / 7) * Math.PI * 2;
    arc.renderOrder = -2;
    innerPivot.add(arc);
  }

  // 内环 7 枚淡金/冰青星钻节点
  const gemGeo = tracker.geo(new THREE.OctahedronGeometry(0.22, 0));
  const gemHaloMat = glowTex ? regMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xe5c16b,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.38, 'gold') : null;

  for (let i = 0; i < innerGemCount; i++) {
    const angle = (i / innerGemCount) * Math.PI * 2 + Math.PI / innerGemCount;
    const gx = Math.cos(angle) * innerRadius;
    const gz = Math.sin(angle) * innerRadius;
    const gem = new THREE.Mesh(gemGeo, i % 2 === 0 ? goldMainMat : royalFineMat);
    gem.scale.set(0.84, 1.58, 0.84);
    gem.position.set(gx, 0, gz);
    gem.renderOrder = -2;
    innerPivot.add(gem);

    if (gemHaloMat) {
      const sp = new THREE.Sprite(gemHaloMat);
      sp.position.set(gx, 0, gz);
      sp.scale.set(2.2, 2.2, 1);
      sp.renderOrder = -2;
      innerPivot.add(sp);
    }
  }

  // 双轨流转星芒微粒点阵
  const pPos = new Float32Array(sparkCount * 3);
  const pCol = new Float32Array(sparkCount * 3);
  const cPorcelain = new THREE.Color(0xeef6ff);
  const cIce = new THREE.Color(0x93c5fd);
  const cCyan = new THREE.Color(0x7dd3fc);
  const cGold = new THREE.Color(0xe5c16b);

  for (let i = 0; i < sparkCount; i++) {
    const onInner = i % 3 === 0;
    const rad = onInner
      ? innerRadius + ((i % 5) - 2) * 0.26
      : outerRadius + ((i % 7) - 3) * 0.24;
    const ang = (i / sparkCount) * Math.PI * 2 + (onInner ? 0.37 : 0);
    pPos[i * 3] = Math.cos(ang) * rad;
    pPos[i * 3 + 1] = (onInner ? innerOffsetY : 0) + Math.sin(i * 2.1) * 0.38;
    pPos[i * 3 + 2] = Math.sin(ang) * rad;
    const pick = onInner
      ? (i % 6 === 0 ? cGold : cPorcelain)
      : (i % 2 === 0 ? cIce : cCyan);
    pCol[i * 3] = pick.r;
    pCol[i * 3 + 1] = pick.g;
    pCol[i * 3 + 2] = pick.b;
  }

  const sparkGeo = tracker.geo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const sparkMat = regMat(tracker.mat(new THREE.PointsMaterial({
    size: 0.78,
    ...(glowTex ? { map: glowTex } : {}),
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
    fog: false,
  })), 0.72, 'cyan');
  const sparkPts = new THREE.Points(sparkGeo, sparkMat);
  sparkPts.renderOrder = -2;
  outerPivot.add(sparkPts);

  function update(elapsed, env = {}) {
    const sunF = env.sunFactor ?? 0.25;
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor ?? 0.75;
    const fog = env.fogDensity ?? 0;
    const flash = env.lightningFlash ?? 0;

    outerPivot.rotation.y = elapsed * outerSpeed;
    innerPivot.rotation.y = elapsed * innerSpeed;
    root.rotation.z = Math.sin(elapsed * 0.19) * 0.020;
    root.rotation.x = tiltX + Math.cos(elapsed * 0.16) * 0.016;

    const diurnal = 0.72 + sunF * 0.08 + duskF * 0.18 + nightF * 0.34;
    const fogAtten = Math.max(0.48, 1.0 - fog * 0.34);
    const pulse = 0.90 + 0.10 * Math.sin(elapsed * 1.25);
    const lum = Math.min(1.34, diurnal * fogAtten * pulse + flash * 0.50);

    for (let i = 0; i < animatedMats.length; i++) {
      const entry = animatedMats[i];
      const toneBoost = entry.tone === 'gold'
        ? (1.0 + duskF * 0.22 + nightF * 0.08)
        : entry.tone === 'royal'
          ? (1.0 + nightF * 0.14)
          : 1.0;
      entry.mat.opacity = Math.min(0.90, entry.baseOp * lum * toneBoost);
    }

    for (let i = 0; i < outerStars.length; i++) {
      const s = outerStars[i];
      const tw = 0.88 + 0.16 * Math.sin(elapsed * 2.0 + s.phase);
      s.mesh.rotation.y = elapsed * 0.75 + s.phase;
      s.mesh.scale.set(0.68 * s.scaleBase * tw, 1.88 * s.scaleBase * tw, 0.68 * s.scaleBase * tw);
    }
  }

  return { group: root, update };
}

/* ============================================================================
 * 远景增强主入口 enhanceFar(THREE, ctx, built)
 * ============================================================================ */
function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ice_palace_mind_far_layer';

  // --------------------------------------------------------------------------
  // 1. 远景无垠蓝白极光冰晶宫殿全景弧幕（严格保护七座山、三层极光幕与 12 柱廊）
  //    width=116, height=32, curveRadius=72, pos=(0, 11.2, -60.0), renderOrder=-8
  //    在 1080p 英雄视角（z=-60 可见顶界 y≈19.6m）及柱廊空隙壮阔露头、层次通透不糊死
  // --------------------------------------------------------------------------
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/ice_palace_mind_far.webp',
    fallbackType: 'alpine',
    width: 116,
    height: 32,
    curveRadius: 72,
    fog: false,
    edgeFade: true,
    opacity: 0.94,
    tint: 0xeef7ff,
    emissiveIntensity: 0.48,
    parallax: 0.16,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdrop.position.set(0, 11.2, -60.0);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -8;
  }
  group.add(backdrop);

  // --------------------------------------------------------------------------
  // 2. 柔和冰蓝极光飘雾带（环绕七座山脚与天际线，雪瓷冰白 × 冰青清冽透视）
  // --------------------------------------------------------------------------
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const mistTex = createAuroraMistRibbonTexture(THREE, tracker);
  const mistRibbons = [];

  if (mistTex) {
    const ribbonSpecs = [
      { x: -28, y: 2.8, z: -40.5, w: 38, h: 6.4, baseOp: 0.15, phase: 0.4, tone: 'ice' },
      { x: 0,   y: 3.6, z: -45.5, w: 48, h: 7.4, baseOp: 0.16, phase: 1.8, tone: 'cyan' },
      { x: 28,  y: 3.0, z: -41.0, w: 38, h: 6.4, baseOp: 0.15, phase: 3.3, tone: 'royal' },
      { x: -16, y: 9.8, z: -51.5, w: 42, h: 7.6, baseOp: 0.11, phase: 4.7, tone: 'cyan' },
      { x: 18,  y: 10.4, z: -51.0, w: 40, h: 7.4, baseOp: 0.11, phase: 5.9, tone: 'ice' },
    ];
    for (let i = 0; i < ribbonSpecs.length; i++) {
      const sp = ribbonSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistTex,
        color: sp.tone === 'cyan' ? 0x93c5fd : sp.tone === 'royal' ? 0x60a5fa : 0xeef6ff,
        transparent: true,
        opacity: sp.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.renderOrder = -4;
      group.add(mesh);
      mistRibbons.push({ mesh, mat, spec: sp });
    }
  }

  // 远山天穹柔和极光光晕（雪瓷冰蓝 + 淡金微辉，零 PointLight）
  const zenithAuras = [];
  if (glowTex) {
    const auraSpecs = [
      { x: 0.4,  y: 16.5, z: -52.5, sx: 46, sy: 22, col: 0x93c5fd, baseOp: 0.15, phase: 0.0 },
      { x: -20,  y: 13.5, z: -50.5, sx: 32, sy: 16, col: 0x7dd3fc, baseOp: 0.11, phase: 1.9 },
      { x: 21,   y: 13.8, z: -50.5, sx: 32, sy: 16, col: 0x60a5fa, baseOp: 0.11, phase: 3.7 },
    ];
    for (let i = 0; i < auraSpecs.length; i++) {
      const a = auraSpecs[i];
      const mat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: a.col,
        transparent: true,
        opacity: a.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }));
      const sp = new THREE.Sprite(mat);
      sp.position.set(a.x, a.y, a.z);
      sp.scale.set(a.sx, a.sy, 1);
      sp.renderOrder = -5;
      group.add(sp);
      zenithAuras.push({ sprite: sp, mat, spec: a });
    }
  }

  // --------------------------------------------------------------------------
  // 3. 穹顶巨型极光冰晶星环（主星环英雄/远景双可见 + 高冠星环呼应远山尖顶）
  // --------------------------------------------------------------------------
  const starBandTex = createAuroraStarBandTexture(THREE, tracker);

  const primaryStarRing = buildAuroraIceStarRing(THREE, tracker, {
    outerRadius: 19.5,
    innerRadius: 15.2,
    innerOffsetY: 0.92,
    outerTube: 0.076,
    innerTube: 0.056,
    outerStarCount: 14,
    innerGemCount: 7,
    sparkCount: isSoftware ? 24 : 44,
    withRuneBand: true,
    runeBandTex: starBandTex,
    glowTex,
    outerSpeed: 0.048,
    innerSpeed: -0.072,
    tiltX: 0.22,
  });
  primaryStarRing.group.position.set(0.2, 13.4, -35.5);
  group.add(primaryStarRing.group);

  const zenithCrownRing = buildAuroraIceStarRing(THREE, tracker, {
    outerRadius: 13.6,
    innerRadius: 9.8,
    innerOffsetY: 0.86,
    outerTube: 0.060,
    innerTube: 0.046,
    outerStarCount: 10,
    innerGemCount: 7,
    sparkCount: isSoftware ? 16 : 28,
    withRuneBand: false,
    glowTex,
    outerSpeed: -0.042,
    innerSpeed: 0.068,
    tiltX: 0.20,
  });
  zenithCrownRing.group.position.set(0.4, 21.8, -48.0);
  group.add(zenithCrownRing.group);

  // 贯通中央主峰与高冠星环的极细雪瓷冰光丝
  const crownBeamMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.13,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const crownBeam = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.07, 0.34, 15.5, 10, 1, true)),
    crownBeamMat
  );
  crownBeam.position.set(0.4, 20.4, -48.0);
  crownBeam.renderOrder = -3;
  group.add(crownBeam);

  // --------------------------------------------------------------------------
  // 4. 双纵深带 H.createSunbeamDustMotes 微颤冰尘与极光尘光
  // --------------------------------------------------------------------------
  const farIceMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 64 : 136,
    width: 54,
    height: 16,
    depth: 16,
    colors: [0xeef6ff, 0xbae6fd, 0x93c5fd, 0x7dd3fc, 0xe5c16b],
    size: 24,
    opacity: 0.66,
    speed: 0.22,
    seed: 709,
  });
  farIceMotes.position.set(0, 9.6, -24.0);
  if (farIceMotes.points) {
    farIceMotes.points.renderOrder = 1;
  }
  group.add(farIceMotes);

  const domeAuroraMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 46 : 96,
    width: 60,
    height: 16,
    depth: 14,
    colors: [0xeef6ff, 0x93c5fd, 0x7dd3fc, 0xe5c16b, 0x60a5fa],
    size: 27,
    opacity: 0.60,
    speed: 0.18,
    seed: 821,
  });
  domeAuroraMotes.position.set(0, 16.4, -42.0);
  if (domeAuroraMotes.points) {
    domeAuroraMotes.points.renderOrder = -1;
  }
  group.add(domeAuroraMotes);

  // --------------------------------------------------------------------------
  // 5. 零 GC 每帧联动 update(dt, elapsed, env) 与完整 dispose()
  // --------------------------------------------------------------------------
  const colIceDay = new THREE.Color(0xeef6ff);
  const colIceDusk = new THREE.Color(0xdbeafe);
  const colIceNight = new THREE.Color(0x93c5fd);
  const colCyanDay = new THREE.Color(0xbae6fd);
  const colCyanDusk = new THREE.Color(0xfde68a);
  const colCyanNight = new THREE.Color(0x7dd3fc);
  const colRoyalDay = new THREE.Color(0x93c5fd);
  const colRoyalDusk = new THREE.Color(0xbfdbfe);
  const colRoyalNight = new THREE.Color(0x3b82f6);
  const colFogTint = new THREE.Color(0x9ac5ea);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor !== undefined ? env.nightFactor : 0.72;
    const sunF = env.sunFactor ?? 0.25;
    const fog = env.fogDensity ?? 0;
    const wind = env.windStrength ?? 0.24;
    const flash = env.lightningFlash ?? 0;

    // 1. 全景环幕视差、昼夜色温与雾气柔融
    const camX = typeof env.cameraX === 'number'
      ? env.cameraX
      : Math.max(-14, Math.min(14, env.playerX || 0));
    backdrop.update(safeElapsed, env, camX);

    if (backdrop.material) {
      if (fog > 0.02) {
        backdrop.material.color.lerp(colFogTint, Math.min(0.32, fog * 0.32));
      }
      if (flash > 0.01) {
        backdrop.material.emissiveIntensity += flash * 0.42;
      }
      backdrop.material.opacity = Math.max(0.76, Math.min(0.96, 0.92 + sunF * 0.04 - fog * 0.10));
    }

    // 2. 极光冰蓝飘雾带缓慢飘移与色温呼应
    const windBoost = 0.72 + wind * 1.25;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      if (sp.tone === 'cyan') {
        tmpCol.copy(colCyanDay);
        if (duskF > 0.01) tmpCol.lerp(colCyanDusk, duskF * 0.36);
        if (nightF > 0.01) tmpCol.lerp(colCyanNight, nightF * 0.48);
      } else if (sp.tone === 'royal') {
        tmpCol.copy(colRoyalDay);
        if (duskF > 0.01) tmpCol.lerp(colRoyalDusk, duskF * 0.38);
        if (nightF > 0.01) tmpCol.lerp(colRoyalNight, nightF * 0.50);
      } else {
        tmpCol.copy(colIceDay);
        if (duskF > 0.01) tmpCol.lerp(colIceDusk, duskF * 0.38);
        if (nightF > 0.01) tmpCol.lerp(colIceNight, nightF * 0.44);
      }
      r.mat.color.copy(tmpCol);
      r.mesh.position.x = sp.x + Math.sin(safeElapsed * 0.12 * windBoost + sp.phase) * 4.4 + camX * 0.14;
      r.mesh.position.y = sp.y + Math.cos(safeElapsed * 0.19 + sp.phase) * 0.38;
      const targetOp = sp.baseOp * (0.86 + fog * 1.15 + nightF * 0.22 + duskF * 0.14);
      r.mat.opacity = Math.min(0.32, targetOp + flash * 0.12);
    }

    // 3. 远山天穹极光光晕呼吸
    for (let i = 0; i < zenithAuras.length; i++) {
      const a = zenithAuras[i];
      const breath = 0.86 + 0.14 * Math.sin(safeElapsed * 0.85 + a.spec.phase);
      a.sprite.position.x = a.spec.x + camX * 0.16;
      a.mat.opacity = Math.min(0.34, (a.spec.baseOp + nightF * 0.06 + duskF * 0.04 + flash * 0.16) * breath);
    }

    // 4. 穹顶双极光冰晶星环呼吸与旋流进动
    primaryStarRing.group.position.y = 13.4 + Math.sin(safeElapsed * 0.46) * 0.24;
    zenithCrownRing.group.position.y = 21.8 + Math.cos(safeElapsed * 0.40) * 0.30;
    primaryStarRing.update(safeElapsed, env);
    zenithCrownRing.update(safeElapsed, env);

    crownBeamMat.opacity = Math.min(
      0.32,
      (0.09 + nightF * 0.07 + duskF * 0.04 + flash * 0.16) * (0.84 + 0.16 * Math.sin(safeElapsed * 1.6)) * Math.max(0.45, 1.0 - fog * 0.35)
    );

    // 5. 远景微颤冰尘与极光尘光
    farIceMotes.update(safeDt, safeElapsed, env);
    domeAuroraMotes.update(safeDt, safeElapsed, env);
  }

  function dispose() {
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
 * js/world3d/layers/ice_palace_mind/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 意识空间 · 冰晶宫殿 (ice_palace_mind) — 近景框景与中景建筑精修层（Near Layer）
 *
 * 设计铁律：
 *   1. 严格零 import 语句，所有 Three.js / Helper / 贴图能力由 (THREE, ctx, built) 注入
 *   2. 严守保护原场景 7 枚记忆晶棱、12 柱廊、宝座、竖琴、日晷、前世棱镜、5 座晶门交互/出口；
 *      仅可逆隐藏基底 4 处静态低模前景晶锥占位（fgSpots，z ∈ [4.5, 6.0], y ≈ -0.1）并原地升级为
 *      精雕雪瓷冰晶尖拱与切面冰晶簇，dispose() 100% 恢复 prevVisible
 *   3. 统一雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青极光 (#93c5fd) · 淡金 (#e5c16b) 晶莹冰瓷色域
 *   4. 前景框景严格位于 z > walkBounds.maxZ + 0.55（即 z >= 3.35），100% 留空中央冰晶主步道与四机位视野
 *   5. 零新增 THREE.PointLight、零每帧 GC、全量 tracker.dispose()
 */

/**
 * 可逆隐藏基底 4 处静态粗糙前景冰锥占位群（ice_palace_mind.js `fgSpots`：y = -0.1, z = 4.8..5.5, |x| >= 8.0），
 * 严禁触及任何七座山、极光幕、记忆晶棱、12 柱廊、宝座、竖琴、日晷、前世棱镜或 5 座晶门。
 */
function hideRoughForegroundPlaceholders(built) {
  const hidden = [];
  if (!built || !built.group || !Array.isArray(built.group.children)) {
    return hidden;
  }
  const children = built.group.children;
  for (let i = 0; i < children.length; i++) {
    const obj = children[i];
    if (
      obj &&
      obj.isGroup &&
      obj.position &&
      obj.position.z >= 4.5 &&
      obj.position.z <= 6.0 &&
      Math.abs(obj.position.y + 0.1) < 0.05 &&
      Math.abs(obj.position.x) >= 8.0
    ) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
    }
  }
  return hidden;
}

/**
 * 构建精雕切面冰晶簇（替代粗糙前景占位，含雪瓷底环与透明折光晶棱）
 */
function buildSculptedFrostCluster(THREE, tracker, mats, { scale = 1.0, seed = 1 } = {}) {
  const g = new THREE.Group();

  const plinth = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.46 * scale, 0.58 * scale, 0.12 * scale, 8)),
    mats.porcelainMarble
  );
  plinth.position.y = 0.06 * scale;
  const trim = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.48 * scale, 0.018 * scale, 8, 8)),
    mats.gold
  );
  trim.rotation.x = Math.PI * 0.5;
  trim.rotation.z = Math.PI / 8;
  trim.position.y = 0.12 * scale;
  g.add(plinth, trim);

  const spireSpecs = [
    [0.0, 0.72, 0.0, 0.20, 1.38, 0.04, 0.03],
    [-0.24, 0.50, 0.12, 0.14, 0.96, 0.12, 0.24],
    [0.25, 0.46, -0.08, 0.13, 0.90, -0.10, -0.22],
    [-0.12, 0.36, -0.22, 0.11, 0.70, -0.24, 0.14],
    [0.14, 0.34, 0.22, 0.10, 0.66, 0.22, -0.16],
  ];
  for (let i = 0; i < spireSpecs.length; i++) {
    const [ox, oy, oz, r, h, rx, rz] = spireSpecs[i];
    const crystal = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(r * scale, h * scale, 6)),
      i === 0 ? mats.clearIce : mats.frostIce
    );
    crystal.position.set(ox * scale, (oy + 0.06) * scale, oz * scale);
    crystal.rotation.set(rx, seed * 0.7 + i * 0.9, rz);
    g.add(crystal);
  }

  return g;
}

/**
 * 构建前景上角悬浮「半弧淡金/冰青星环 + 晶透折光冰棱挂饰」
 */
function buildForegroundArcRingWing(THREE, tracker, mats, glowTex, { side = -1 } = {}) {
  const g = new THREE.Group();

  // 半弧淡金悬浮星环与内层冰青细弧
  const goldArc = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(2.35, 0.030, 8, 42, Math.PI * 0.62)),
    mats.ringGold
  );
  goldArc.rotation.z = side < 0 ? -Math.PI * 0.12 : Math.PI * 0.50;
  goldArc.rotation.x = 0.22;

  const cyanArc = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.92, 0.022, 8, 36, Math.PI * 0.52)),
    mats.ringCyan
  );
  cyanArc.rotation.z = side < 0 ? -Math.PI * 0.06 : Math.PI * 0.54;
  cyanArc.rotation.x = -0.16;

  g.add(goldArc, cyanArc);

  // 沿半弧悬点缀的 5 枚星钻光点 + 晶透折光垂挂冰棱
  const gemGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.065, 0.78, 6));
  const pendGems = [];

  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const baseAng = side < 0
      ? (-0.10 + t * 0.58) * Math.PI
      : (1.10 - t * 0.58) * Math.PI;
    const r = i % 2 === 0 ? 2.35 : 1.92;
    const px = Math.cos(baseAng) * r;
    const py = Math.sin(baseAng) * r;
    const pz = Math.sin(t * Math.PI) * 0.22;

    const gem = new THREE.Mesh(gemGeo, i % 2 === 0 ? mats.ringGold : mats.ringCyan);
    gem.scale.set(0.75, 1.55, 0.75);
    gem.position.set(px, py, pz);
    g.add(gem);
    pendGems.push({ mesh: gem, baseY: py, phase: i * 1.1 + (side < 0 ? 0 : 2.1) });

    if (glowTex && i % 2 === 0) {
      const sp = new THREE.Sprite(mats.haloIce);
      sp.position.set(px, py, pz);
      sp.scale.set(1.15, 1.15, 1);
      g.add(sp);
    }

    // 悬垂折光冰棱
    const ic = new THREE.Mesh(icicleGeo, mats.clearIce);
    const lenS = 0.65 + (i % 3) * 0.26;
    ic.scale.set(0.88, lenS, 0.88);
    ic.rotation.x = Math.PI;
    ic.position.set(px, py - 0.42 * lenS - 0.10, pz);
    g.add(ic);
  }

  return { group: g, goldArc, cyanArc, pendGems };
}

/**
 * 构建后排柱间低矮雪瓷冰纹雕花栏杆（采用 marble PBR + LatheGeometry 栏柱）
 */
function buildPorcelainBalustrade(THREE, tracker, mats, { width = 4.6, posts = 7 } = {}) {
  const g = new THREE.Group();

  const bottomRail = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width, 0.16, 0.34)),
    mats.porcelainMarble
  );
  bottomRail.position.y = 0.08;

  const topRail = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width + 0.12, 0.12, 0.36)),
    mats.porcelainMarble
  );
  topRail.position.y = 1.06;

  const royalStrip = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.036, 0.38)),
    mats.royalBlue
  );
  royalStrip.position.y = 0.97;

  const goldEdge = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width + 0.08, 0.024, 0.38)),
    mats.gold
  );
  goldEdge.position.y = 1.13;

  g.add(bottomRail, topRail, royalStrip, goldEdge);

  // 车削雪瓷葫芦柱栏杆
  const balProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.056, 0.12),
    new THREE.Vector2(0.082, 0.34),
    new THREE.Vector2(0.046, 0.62),
    new THREE.Vector2(0.068, 0.78),
    new THREE.Vector2(0.054, 0.84),
    new THREE.Vector2(0.002, 0.84),
  ];
  const balGeo = tracker.geo(new THREE.LatheGeometry(balProfile, 10));
  for (let i = 0; i < posts; i++) {
    const u = posts === 1 ? 0 : (i / (posts - 1)) - 0.5;
    const bal = new THREE.Mesh(balGeo, mats.porcelainMarble);
    bal.position.set(u * (width - 0.65), 0.16, 0);
    g.add(bal);
  }

  return g;
}

/* ============================================================================
 * 近景与中景精修层主入口 enhanceNear(THREE, ctx, built)
 * ============================================================================ */
function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ice_palace_mind_near_layer';

  // 可逆隐藏 4 处粗糙前景低模占位晶锥（dispose 时 100% 还原）
  const hiddenPlaceholders = hideRoughForegroundPlaceholders(built);

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -18,
    maxX: 18,
    minZ: -2.8,
    maxZ: 2.8,
  };
  const fgMinZ = walkBounds.maxZ + 0.55; // 3.35m，所有前景框景严格布置于 z > fgMinZ

  // 获取雪瓷大理石 PBR 质感贴图（安全兜底）
  const marblePbr = worldTex && typeof worldTex.pbrMaps === 'function' ? worldTex.pbrMaps('marble') : null;
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 统一雪瓷冰白 (#eef6ff) + 皇家蓝 (#1658eb) + 冰青极光 (#93c5fd) + 淡金 (#e5c16b) 材质库
  const mats = {
    porcelainMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      ...(marblePbr && marblePbr.bumpMap ? { bumpMap: marblePbr.bumpMap, bumpScale: 0.022 } : {}),
      ...(marblePbr && marblePbr.normalMap ? { normalMap: marblePbr.normalMap, normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
      ...(marblePbr && marblePbr.roughnessMap ? { roughnessMap: marblePbr.roughnessMap } : {}),
      roughness: 0.34,
      metalness: 0.08,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.06,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.30,
      metalness: 0.22,
      emissive: new THREE.Color(0x1e40af),
      emissiveIntensity: 0.18,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.86,
      emissive: new THREE.Color(0x9a7020),
      emissiveIntensity: 0.12,
    })),
    silverBracket: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcbe3ff,
      roughness: 0.26,
      metalness: 0.78,
    })),
    clearIce: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff2ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.32,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.84,
      flatShading: true,
    })),
    frostIce: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      emissive: new THREE.Color(0x1658eb),
      emissiveIntensity: 0.24,
      roughness: 0.10,
      metalness: 0.14,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.82,
      flatShading: true,
    })),
    ringGold: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xe5c16b,
      transparent: true,
      opacity: 0.76,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
    ringCyan: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
    haloIce: tracker.mat(new THREE.SpriteMaterial({
      ...(glowTex ? { map: glowTex } : {}),
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  };

  const gothicArches = [];
  const drapedBanners = [];
  const wetPuddles = [];
  const contactShadows = [];
  const fgArcWings = [];

  // ==========================================================================
  // 一、R2 前景电影级框景（严格 z > walkBounds.maxZ + 0.55，中央主步道 100% 留空）
  //     左右寒晶雪瓷尖拱柱角 + 半弧淡金/冰青悬浮星环 + 晶透折光冰棱挂饰 + 精雕冰晶簇
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'ice_palace_foreground_frame';
  group.add(fgGroup);

  const fgZMain = Math.max(fgMinZ + 2.50, 5.85);
  const fgArchSpecs = [
    { side: -1, x: -10.35, z: fgZMain, ry: 0.20 },
    { side: 1,  x: 10.75,  z: fgZMain, ry: -0.20 },
  ];

  const hangingIcicleGeo = tracker.geo(new THREE.ConeGeometry(0.085, 0.96, 6));
  const dropGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.15, 0));

  for (let i = 0; i < fgArchSpecs.length; i++) {
    const spec = fgArchSpecs[i];
    const fgArch = H.createExtrudedGothicArch(tracker, {
      width: 4.8,
      height: 9.2,
      frameWidth: 0.44,
      depth: 0.58,
      springRatio: 0.64,
      color: 0xeef6ff,
      accentColor: 0xe5c16b,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    fgArch.position.set(spec.x, 0, spec.z);
    fgArch.rotation.y = spec.ry;

    // 尖拱内柱肩增设雪瓷冰晶棱冠与垂落折光冰棱饰
    const innerPierX = -spec.side * (4.8 * 0.5 + 0.44 * 0.5);
    const iceCrown = new THREE.Mesh(dropGemGeo, mats.clearIce);
    iceCrown.scale.set(1.05, 1.85, 1.05);
    iceCrown.position.set(innerPierX, 5.95, 0.32);

    const royalBand = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.32, 0.34, 0.14, 8)),
      mats.royalBlue
    );
    royalBand.position.set(innerPierX, 5.56, 0);

    fgArch.add(iceCrown, royalBand);

    // 沿内拱肩下挂 4 枚高低错落折光冰棱挂饰（严格位于上角外缘，不侵入中央视野）
    for (let k = 0; k < 4; k++) {
      const frac = k / 3;
      const ix = innerPierX + spec.side * (0.35 + frac * 1.35);
      const iy = 6.25 + frac * 1.45;
      const ic = new THREE.Mesh(hangingIcicleGeo, k % 2 === 0 ? mats.clearIce : mats.frostIce);
      const ls = 0.72 + ((k + 1) % 3) * 0.24;
      ic.scale.set(0.88, ls, 0.88);
      ic.rotation.x = Math.PI;
      ic.position.set(ix, iy - 0.45 * ls, 0.16);
      fgArch.add(ic);
    }

    // 上角悬浮半弧淡金/冰青星环翼（紧贴左右顶角，中央天空 100% 留空）
    const arcWing = buildForegroundArcRingWing(THREE, tracker, mats, glowTex, { side: spec.side });
    arcWing.group.position.set(innerPierX - spec.side * 0.15, 6.25, -0.18);
    fgArch.add(arcWing.group);
    fgArcWings.push({ wing: arcWing, side: spec.side });

    fgGroup.add(fgArch);
    gothicArches.push(fgArch);
  }

  // 替代粗糙前景占位的 4 组精雕雪瓷折光冰晶簇（严格 z > fgMinZ）
  const fgCrystalSpecs = [
    { x: -16.2, z: Math.max(fgMinZ + 1.55, 4.90), scale: 1.25, seed: 11 },
    { x: -8.85, z: Math.max(fgMinZ + 2.10, 5.45), scale: 0.88, seed: 23 },
    { x: 9.35,  z: Math.max(fgMinZ + 2.05, 5.40), scale: 0.90, seed: 37 },
    { x: 16.4,  z: Math.max(fgMinZ + 1.50, 4.85), scale: 1.28, seed: 53 },
  ];
  for (let i = 0; i < fgCrystalSpecs.length; i++) {
    const cs = fgCrystalSpecs[i];
    const cluster = buildSculptedFrostCluster(THREE, tracker, mats, { scale: cs.scale, seed: cs.seed });
    cluster.position.set(cs.x, 0, cs.z);
    cluster.rotation.y = i * 0.95;
    fgGroup.add(cluster);
  }

  // ==========================================================================
  // 二、R3 中景冰晶柱廊侧翼解积木化（marble PBR 雕花拱肋 + 透光冰晶花窗屏 + 垂落星纱长幔）
  //     严禁侵入 7 枚记忆晶棱空隙 (z=-7.6..-9.0, y=5.3..7.1) 或遮挡任何晶门
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'ice_palace_midground_colonnade';
  group.add(midGroup);

  // 2.1 后排四跨透光冰晶花窗屏（z = -13.05，位于 7 枚记忆晶棱后方；中央宝座开间 x ∈ [-4.8, 5.2] 100% 留空）
  const backScreenSpecs = [
    { x: -14.7, z: -13.05, w: 4.5, h: 6.4 },
    { x: -8.0,  z: -13.05, w: 4.2, h: 6.0 },
    { x: 8.4,   z: -13.05, w: 4.2, h: 6.0 },
    { x: 15.0,  z: -13.05, w: 4.5, h: 6.4 },
  ];
  for (let i = 0; i < backScreenSpecs.length; i++) {
    const bs = backScreenSpecs[i];
    const screenArch = H.createExtrudedGothicArch(tracker, {
      width: bs.w,
      height: bs.h,
      frameWidth: 0.30,
      depth: 0.38,
      springRatio: 0.58,
      color: 0xeef6ff,
      accentColor: 0xe5c16b,
      tracery: true,
      stainedGlass: true,
      glassTheme: 'cobalt',
      pillarBases: true,
      withShadow: false,
    });
    screenArch.position.set(bs.x, 0, bs.z);
    midGroup.add(screenArch);
    gothicArches.push(screenArch);

    // 底部增设雪瓷大理石雕花栏杆，与冰晶花窗屏形成多层立体层次
    const bal = buildPorcelainBalustrade(THREE, tracker, mats, { width: bs.w + 0.1, posts: 7 });
    bal.position.set(bs.x, 0, bs.z + 0.24);
    midGroup.add(bal);
  }

  // 左右外翼斜角哥特雪瓷拱屏（优雅收束柱廊东西外沿，彻底远离 5 座连通晶门）
  const flankWingSpecs = [
    { x: -20.2, z: -9.0, ry: 0.68 },
    { x: 20.6,  z: -9.0, ry: -0.68 },
  ];
  for (let i = 0; i < flankWingSpecs.length; i++) {
    const fw = flankWingSpecs[i];
    const wingArch = H.createExtrudedGothicArch(tracker, {
      width: 3.8,
      height: 7.4,
      frameWidth: 0.34,
      depth: 0.42,
      springRatio: 0.62,
      color: 0xeef6ff,
      accentColor: 0xe5c16b,
      tracery: true,
      stainedGlass: true,
      glassTheme: 'cobalt',
      pillarBases: true,
      withShadow: false,
    });
    wingArch.position.set(fw.x, 0, fw.z);
    wingArch.rotation.y = fw.ry;
    midGroup.add(wingArch);
    gothicArches.push(wingArch);
  }

  // 2.2 前排 6 根哥特冰柱精雕雪瓷 PBR 基座套环 + 柱顶托臂 + 垂落冰丝星纱长幔（H.createDrapedFabricBanner）
  //     每面长幔宽度 0.72m，紧贴柱身正前方，零侵入 7 枚记忆晶棱空隙！
  const frontPillars = [
    { x: -15.6, z: -5.6, h: 11.8, r: 0.62, primary: '#1658eb', accent: '#e5c16b', emblem: 'crystal', phase: 0.0 },
    { x: -9.6,  z: -5.6, h: 12.6, r: 0.65, primary: '#2563eb', accent: '#e5c16b', emblem: 'star',    phase: 1.1 },
    { x: -4.2,  z: -5.8, h: 13.4, r: 0.68, primary: '#1658eb', accent: '#e5c16b', emblem: 'crystal', phase: 2.2 },
    { x: 4.6,   z: -5.8, h: 13.4, r: 0.68, primary: '#1658eb', accent: '#e5c16b', emblem: 'crystal', phase: 3.3 },
    { x: 10.0,  z: -5.6, h: 12.6, r: 0.65, primary: '#2563eb', accent: '#e5c16b', emblem: 'star',    phase: 4.4 },
    { x: 16.0,  z: -5.6, h: 11.8, r: 0.62, primary: '#1658eb', accent: '#e5c16b', emblem: 'crystal', phase: 5.5 },
  ];

  const bracketArmGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.10, 0.56));
  const bracketBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.50, 6));
  const corbelRingGeo = tracker.geo(new THREE.CylinderGeometry(0.92, 0.76, 0.24, 8));

  for (let i = 0; i < frontPillars.length; i++) {
    const fp = frontPillars[i];

    // 雪瓷大理石 PBR 柱脚加强台座与皇家蓝/淡金镶嵌线脚（解积木化细节）
    const collarBase = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(fp.r * 1.92, fp.r * 2.12, 0.20, 8)),
      mats.porcelainMarble
    );
    collarBase.position.set(fp.x, 0.10, fp.z);

    const blueInlay = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(fp.r * 1.72, fp.r * 1.78, 0.09, 8)),
      mats.royalBlue
    );
    blueInlay.position.set(fp.x, 0.36, fp.z);

    const goldRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(fp.r * 1.36, 0.028, 8, 16)),
      mats.gold
    );
    goldRing.rotation.x = Math.PI * 0.5;
    goldRing.position.set(fp.x, 0.78, fp.z);

    const capitalCorbel = new THREE.Mesh(corbelRingGeo, mats.porcelainMarble);
    capitalCorbel.position.set(fp.x, fp.h - 0.12, fp.z);

    midGroup.add(collarBase, blueInlay, goldRing, capitalCorbel);

    // 柱前垂落冰丝星纱长幔（挂于 y = 8.85，底摆落于 y ≈ 5.75，正对柱体不遮任何晶棱）
    const bannerMount = new THREE.Group();
    bannerMount.position.set(fp.x, 8.85, fp.z + fp.r + 0.26);

    const arm = new THREE.Mesh(bracketArmGeo, mats.silverBracket);
    arm.position.set(0, 0.03, -0.26);
    const brace = new THREE.Mesh(bracketBraceGeo, mats.silverBracket);
    brace.position.set(0, -0.16, -0.26);
    brace.rotation.x = 0.72;
    bannerMount.add(arm, brace);

    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.72,
      height: 3.10,
      primaryColor: fp.primary,
      accentColor: fp.accent,
      emblem: fp.emblem,
      pleats: 4,
      foldDepth: 0.064,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    bannerMount.add(banner);
    midGroup.add(bannerMount);
    drapedBanners.push({ banner, phase: fp.phase });
  }

  // 2.3 雪瓷主步道沿线精雕雪瓷大理石矮柱墩（避开全部交互点、灯柱与出口）
  const curbPierCoords = [
    [-14.8, 2.24], [-8.8, 2.24], [-2.2, 2.24], [2.6, 2.24], [9.0, 2.24], [14.4, 2.24],
    [-11.4, -1.52], [-4.8, -1.52], [4.2, -1.52], [11.4, -1.52],
  ];
  const curbBodyGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.19, 0.34, 8));
  const curbCapGeo = tracker.geo(new THREE.OctahedronGeometry(0.09, 0));
  const curbTrimGeo = tracker.geo(new THREE.TorusGeometry(0.15, 0.014, 6, 12));

  for (let i = 0; i < curbPierCoords.length; i++) {
    const [cx, cz] = curbPierCoords[i];
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    const body = new THREE.Mesh(curbBodyGeo, mats.porcelainMarble);
    body.position.y = 0.17;
    const trim = new THREE.Mesh(curbTrimGeo, mats.gold);
    trim.rotation.x = Math.PI * 0.5;
    trim.position.y = 0.33;
    const cap = new THREE.Mesh(curbCapGeo, mats.clearIce);
    cap.scale.set(0.85, 1.35, 0.85);
    cap.position.y = 0.44;
    cg.add(body, trim, cap);
    midGroup.add(cg);
  }

  // ==========================================================================
  // 三、R4 玄冰湖步道两翼静谧水镜倒影（H.createWetPuddleMirror，带踏冰晶涟漪）
  // ==========================================================================
  const puddleSpecs = [
    // 步道南翼沿线（玩家贴边行走即触发冰晶涟漪）
    { x: -11.0, z: 1.92, rx: 1.34, rz: 0.74, ry: 0.16, color: 0x93c5fd, opacity: 0.66, seed: 109 },
    { x: -5.4,  z: 2.02, rx: 1.42, rz: 0.78, ry: -0.14, color: 0x9bd2ff, opacity: 0.68, seed: 223 },
    { x: -1.5,  z: 2.28, rx: 1.28, rz: 0.72, ry: 0.22, color: 0xa5d8ff, opacity: 0.64, seed: 331 },
    { x: 2.1,   z: 2.28, rx: 1.28, rz: 0.72, ry: -0.20, color: 0xa5d8ff, opacity: 0.64, seed: 439 },
    { x: 5.8,   z: 2.02, rx: 1.42, rz: 0.78, ry: 0.18, color: 0x9bd2ff, opacity: 0.68, seed: 547 },
    { x: 11.4,  z: 1.92, rx: 1.34, rz: 0.74, ry: -0.15, color: 0x93c5fd, opacity: 0.66, seed: 653 },
    // 步道北翼静谧镜滩（倒映冰晶柱廊与极光）
    { x: -8.2,  z: -2.02, rx: 1.46, rz: 0.76, ry: 0.12, color: 0x8ec5fc, opacity: 0.65, seed: 761 },
    { x: 8.5,   z: -2.02, rx: 1.46, rz: 0.76, ry: -0.12, color: 0x8ec5fc, opacity: 0.65, seed: 877 },
  ];

  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.color,
      opacity: ps.opacity,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.018,
    });
    puddle.position.set(ps.x, 0, ps.z);
    puddle.rotation.y = ps.ry;
    if (puddle.mesh) {
      puddle.mesh.renderOrder = 3;
    }
    midGroup.add(puddle);
    wetPuddles.push({
      puddle,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      cosR: Math.cos(-ps.ry),
      sinR: Math.sin(-ps.ry),
      lastStepTime: -10,
    });
  }

  // ==========================================================================
  // 四、R4 全场结构接触阴影（H.createContactShadowDecal，renderOrder = 3 彻底去悬浮）
  //     覆盖 12 柱廊脚、宝座台、观测台、竖琴、日晷、前世棱镜、5 座晶门、6 低灯与前景拱脚
  // ==========================================================================
  const shadowCol = 0x0a1a38;
  const shadowSpecs = [
    // 前排 6 根哥特冰柱脚
    { x: -15.6, z: -5.6, w: 3.10, d: 3.10, op: 0.44, y: 0.012, shape: 'oval' },
    { x: -9.6,  z: -5.6, w: 3.25, d: 3.25, op: 0.44, y: 0.012, shape: 'oval' },
    { x: -4.2,  z: -5.8, w: 3.40, d: 3.40, op: 0.46, y: 0.012, shape: 'oval' },
    { x: 4.6,   z: -5.8, w: 3.40, d: 3.40, op: 0.46, y: 0.012, shape: 'oval' },
    { x: 10.0,  z: -5.6, w: 3.25, d: 3.25, op: 0.44, y: 0.012, shape: 'oval' },
    { x: 16.0,  z: -5.6, w: 3.10, d: 3.10, op: 0.44, y: 0.012, shape: 'oval' },
    // 后排 6 根哥特冰柱脚
    { x: -18.2, z: -12.8, w: 2.90, d: 2.90, op: 0.40, y: 0.012, shape: 'oval' },
    { x: -11.2, z: -12.8, w: 3.00, d: 3.00, op: 0.40, y: 0.012, shape: 'oval' },
    { x: -4.8,  z: -13.0, w: 3.15, d: 3.15, op: 0.42, y: 0.012, shape: 'oval' },
    { x: 5.2,   z: -13.0, w: 3.15, d: 3.15, op: 0.42, y: 0.012, shape: 'oval' },
    { x: 11.6,  z: -12.8, w: 3.00, d: 3.00, op: 0.40, y: 0.012, shape: 'oval' },
    { x: 18.4,  z: -12.8, w: 2.90, d: 2.90, op: 0.40, y: 0.012, shape: 'oval' },
    // 中央冰晶宝座台、记忆观测台、时停日晷、冰凌竖琴、前世观景石座、前世棱镜圣龛
    { x: 0.2,   z: -3.15, w: 6.30, d: 6.30, op: 0.46, y: 0.014, shape: 'oval' },
    { x: -3.5,  z: -0.55, w: 1.90, d: 1.90, op: 0.40, y: 0.020, shape: 'oval' },
    { x: -9.8,  z: -0.50, w: 2.15, d: 2.15, op: 0.42, y: 0.020, shape: 'oval' },
    { x: 6.8,   z: -0.40, w: 2.25, d: 2.25, op: 0.42, y: 0.020, shape: 'oval' },
    { x: 12.6,  z: -1.55, w: 1.55, d: 1.55, op: 0.40, y: 0.014, shape: 'oval' },
    { x: 17.5,  z: -2.40, w: 4.85, d: 4.85, op: 0.46, y: 0.014, shape: 'oval' },
    // 5 座连通晶门基座（左 3 冰镜门 + 右梦境星门 + 最右前世棱镜入口）
    { x: -17.85, z: -2.0, w: 1.55, d: 2.40, op: 0.42, y: 0.020, shape: 'rect' },
    { x: -17.85, z: 0.0,  w: 1.55, d: 2.40, op: 0.42, y: 0.020, shape: 'rect' },
    { x: -17.85, z: 2.0,  w: 1.55, d: 2.40, op: 0.42, y: 0.020, shape: 'rect' },
    { x: 16.55,  z: 1.95, w: 2.65, d: 2.65, op: 0.40, y: 0.020, shape: 'oval' },
    { x: 17.20,  z: -1.4, w: 2.10, d: 2.10, op: 0.34, y: 0.020, shape: 'oval' },
    // 步道北缘 6 盏基底低矮冰晶灯柱脚
    { x: -13.0, z: -2.55, w: 1.15, d: 1.15, op: 0.36, y: 0.012, shape: 'oval' },
    { x: -6.6,  z: -2.55, w: 1.15, d: 1.15, op: 0.36, y: 0.012, shape: 'oval' },
    { x: -1.8,  z: -2.55, w: 1.15, d: 1.15, op: 0.36, y: 0.012, shape: 'oval' },
    { x: 2.4,   z: -2.55, w: 1.15, d: 1.15, op: 0.36, y: 0.012, shape: 'oval' },
    { x: 8.6,   z: -2.55, w: 1.15, d: 1.15, op: 0.36, y: 0.012, shape: 'oval' },
    { x: 13.8,  z: -2.55, w: 1.15, d: 1.15, op: 0.36, y: 0.012, shape: 'oval' },
    // 前景双尖拱柱脚与 4 组精雕前景冰晶簇
    { x: -7.78,  z: 5.34, w: 1.85, d: 1.85, op: 0.42, y: 0.012, shape: 'rect', ry: 0.20 },
    { x: -12.92, z: 6.36, w: 1.85, d: 1.85, op: 0.40, y: 0.012, shape: 'rect', ry: 0.20 },
    { x: 8.18,   z: 5.34, w: 1.85, d: 1.85, op: 0.42, y: 0.012, shape: 'rect', ry: -0.20 },
    { x: 13.32,  z: 6.36, w: 1.85, d: 1.85, op: 0.40, y: 0.012, shape: 'rect', ry: -0.20 },
    { x: -16.2,  z: 4.90, w: 2.10, d: 2.10, op: 0.38, y: 0.012, shape: 'oval' },
    { x: -8.85,  z: 5.45, w: 1.55, d: 1.55, op: 0.36, y: 0.012, shape: 'oval' },
    { x: 9.35,   z: 5.40, w: 1.55, d: 1.55, op: 0.36, y: 0.012, shape: 'oval' },
    { x: 16.4,   z: 4.85, w: 2.15, d: 2.15, op: 0.38, y: 0.012, shape: 'oval' },
    // 后排 4 座冰晶花窗屏底部压影
    { x: -14.7, z: -13.05, w: 5.4, d: 1.45, op: 0.34, y: 0.012, shape: 'rect' },
    { x: -8.0,  z: -13.05, w: 5.1, d: 1.45, op: 0.34, y: 0.012, shape: 'rect' },
    { x: 8.4,   z: -13.05, w: 5.1, d: 1.45, op: 0.34, y: 0.012, shape: 'rect' },
    { x: 15.0,  z: -13.05, w: 5.4, d: 1.45, op: 0.34, y: 0.012, shape: 'rect' },
  ];

  for (let i = 0; i < shadowSpecs.length; i++) {
    const s = shadowSpecs[i];
    const decal = H.createContactShadowDecal(tracker, {
      w: s.w,
      d: s.d,
      opacity: s.op,
      y: s.y,
      color: shadowCol,
      shape: s.shape,
    });
    decal.position.x = s.x;
    decal.position.z = s.z;
    if (s.ry) decal.rotation.y = s.ry;
    decal.renderOrder = 3;
    midGroup.add(decal);
    contactShadows.push({ decal, baseOp: s.op });
  }

  // ==========================================================================
  // 五、零 GC 每帧动态联动 update(dt, elapsed, env) 与完整还原 dispose()
  // ==========================================================================
  let lastPlayerX = null;
  let lastPlayerZ = null;

  function update(dt, elapsed, env = {}) {
    const safeElapsed = elapsed || 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.24;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 0.35;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 0.65;
    const flash = typeof env.lightningFlash === 'number' ? env.lightningFlash : 0;

    // 1. 哥特冰晶尖拱与透光花窗屏随昼夜及闪电微光响应
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(safeElapsed, env);
    }

    // 2. 前景半弧淡金/冰青悬浮星环轻盈呼吸与星钻微旋
    for (let i = 0; i < fgArcWings.length; i++) {
      const item = fgArcWings[i];
      const dir = item.side;
      item.wing.goldArc.rotation.y = Math.sin(safeElapsed * 0.42 + dir) * 0.08;
      item.wing.cyanArc.rotation.y = -Math.cos(safeElapsed * 0.52 + dir) * 0.10;
      const gems = item.wing.pendGems;
      for (let gIdx = 0; gIdx < gems.length; gIdx++) {
        const gm = gems[gIdx];
        gm.mesh.rotation.y = safeElapsed * 1.15 + gm.phase;
        gm.mesh.position.y = gm.baseY + Math.sin(safeElapsed * 1.65 + gm.phase) * 0.045;
      }
    }

    mats.ringGold.opacity = Math.min(0.94, 0.62 + nightF * 0.18 + Math.sin(safeElapsed * 1.6) * 0.08 + flash * 0.25);
    mats.ringCyan.opacity = Math.min(0.94, 0.58 + nightF * 0.20 + Math.cos(safeElapsed * 1.8) * 0.08 + flash * 0.28);
    mats.clearIce.emissiveIntensity = 0.26 + nightF * 0.16 + flash * 0.55;
    mats.porcelainMarble.emissiveIntensity = 0.05 + nightF * 0.05 + flash * 0.22;

    // 3. 柱廊垂落冰丝星纱长幔随微风错相缓摆
    const bannerAmp = 0.36 + wind * 1.25;
    for (let i = 0; i < drapedBanners.length; i++) {
      const b = drapedBanners[i];
      b.banner.sway(safeElapsed + b.phase, bannerAmp);
    }

    // 4. 玄冰湖两翼水镜倒影与主角踩冰晶涟漪触发
    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    const playerMoved =
      hasPlayer &&
      (lastPlayerX === null || Math.hypot(env.playerX - lastPlayerX, env.playerZ - lastPlayerZ) > 0.04);

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      wp.puddle.update(safeElapsed, env);
      if (playerMoved && safeElapsed - wp.lastStepTime > 0.32) {
        const dx = env.playerX - wp.x;
        const dz = env.playerZ - wp.z;
        const lx = dx * wp.cosR - dz * wp.sinR;
        const lz = dx * wp.sinR + dz * wp.cosR;
        const normSq = (lx * lx) / (wp.rx * wp.rx) + (lz * lz) / (wp.rz * wp.rz);
        if (normSq < 0.92) {
          wp.puddle.triggerRipple(lx, lz);
          wp.lastStepTime = safeElapsed;
        }
      }
    }
    if (hasPlayer) {
      lastPlayerX = env.playerX;
      lastPlayerZ = env.playerZ;
    }

    // 5. 接触阴影随昼夜亮度自然微调
    const shadowScale = 0.80 + 0.20 * sunF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shadowScale);
    }
  }

  function dispose() {
    for (let i = 0; i < hiddenPlaceholders.length; i++) {
      const item = hiddenPlaceholders[i];
      try {
        if (item.obj) item.obj.visible = item.prevVisible;
      } catch (_) {}
    }
    hiddenPlaceholders.length = 0;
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
 * js/world3d/layers/ice_palace_mind/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 意识空间 · 冰晶宫殿 (ice_palace_mind) — 英雄级物品景与微交互层（Props Layer）
 *
 * 设计铁律：
 *   1. 严格零 import 语句，所有 Three.js / Helper / 贴图能力由 (THREE, ctx, built) 注入
 *   2. 统一雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青极光 (#93c5fd) · 淡金 (#e5c16b) 晶莹色域
 *      （仅四座封存记忆琥珀内部微缩意象含克制的暖琥珀/初樱记忆点色）
 *   3. 全器物必配 H.createContactShadowDecal（renderOrder = 3）彻底去悬浮
 *   4. 严禁新增任何 THREE.PointLight（所有 H.createCarvedLanternPost 设 withLight: false，
 *      所有 H.createOrnateFramePainting 设 withPointLight: false），零每帧 GC，Canvas 无 DOM 安全兜底
 *   5. 3 处原著感 [E] 微交互严格落位于 walkBounds（x ∈ [-18,18], z ∈ [-2.8,2.8]）内，
 *      与全部 5 座晶门出口及 5 处基底交互点保持 >= 2.39m 安全间距，均配 H.createFloorMarker
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function registerCanvasTex(THREE, tracker, canvas) {
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 确定性伪随机数（确保地面碎晶散落 100% 稳定优雅） */
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 程序化绘制：意识空间「七峰星穹与记忆星图」高精画布纹理（嵌入霜镜鎏金画框）
 */
function createMindStarChartTexture(THREE, tracker) {
  const w = 512;
  const h = 384;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 深皇家蓝极夜天穹底衬
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#09183e');
  bg.addColorStop(0.50, '#102b6e');
  bg.addColorStop(0.84, '#1b499c');
  bg.addColorStop(1, '#2d68bf');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 外双层淡金与冰青细框
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 3.2;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // 淡雅极光飘带
  const aurGrad = ctx.createRadialGradient(w * 0.5, h * 0.34, 14, w * 0.5, h * 0.34, 230);
  aurGrad.addColorStop(0, 'rgba(147, 197, 253, 0.34)');
  aurGrad.addColorStop(0.55, 'rgba(22, 88, 235, 0.14)');
  aurGrad.addColorStop(1, 'rgba(9, 24, 62, 0)');
  ctx.fillStyle = aurGrad;
  ctx.fillRect(20, 20, w - 40, h - 40);

  // 中央星象仪同心细环与方位十字
  const cx = w * 0.5;
  const cy = h * 0.44;
  const radii = [126, 98, 66, 32];
  for (let i = 0; i < radii.length; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(229, 193, 107, 0.78)' : 'rgba(147, 197, 253, 0.72)';
    ctx.lineWidth = i === 0 ? 2.0 : 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, radii[i], 0, Math.PI * 2);
    ctx.stroke();
  }

  // 倾斜黄道双椭圆轨
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(238, 246, 255, 0.56)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 150, 48, -0.28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(229, 193, 107, 0.62)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 144, 42, 0.32, 0, Math.PI * 2);
  ctx.stroke();

  // 中央雪瓷八芒冰星
  ctx.fillStyle = '#eef6ff';
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 24 : 9;
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 7 枚记忆晶棱星座节点连线
  const nodes = [
    [76, 176], [134, 128], [198, 96], [256, 74], [314, 96], [378, 128], [436, 176],
  ];
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < nodes.length; i++) {
    const [nx, ny] = nodes[i];
    if (i === 0) ctx.moveTo(nx, ny);
    else ctx.lineTo(nx, ny);
  }
  ctx.stroke();

  for (let i = 0; i < nodes.length; i++) {
    const [nx, ny] = nodes[i];
    ctx.fillStyle = i === 3 ? '#fef3c7' : '#eef6ff';
    ctx.beginPath();
    ctx.arc(nx, ny, i === 3 ? 5.2 : 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e5c16b';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(nx, ny, i === 3 ? 9.5 : 7.0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 下缘雪瓷七座山剪影与倒影水线
  const ridge = [
    [22, 330], [70, 286], [110, 314], [156, 266], [200, 304],
    [256, 232], [312, 304], [356, 266], [402, 314], [442, 286], [490, 330],
  ];
  ctx.fillStyle = 'rgba(238, 246, 255, 0.22)';
  ctx.beginPath();
  ctx.moveTo(22, 330);
  for (let i = 1; i < ridge.length; i++) ctx.lineTo(ridge[i][0], ridge[i][1]);
  ctx.lineTo(490, 330);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // 散落细星
  for (let i = 0; i < 48; i++) {
    const sx = 26 + ((i * 89) % (w - 52));
    const sy = 26 + ((i * 53) % 240);
    ctx.fillStyle = i % 4 === 0 ? 'rgba(229, 193, 107, 0.85)' : 'rgba(238, 246, 255, 0.78)';
    ctx.beginPath();
    ctx.arc(sx, sy, i % 5 === 0 ? 1.9 : 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // 底部古典铭文题签
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 16px "Microsoft YaHei", "PingFang SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('七峰极光星图 · 意识冰宫纪略', cx, 352);

  return registerCanvasTex(THREE, tracker, canvas);
}

/**
 * 构建四座「封存记忆的冰晶琥珀展台」之一
 *   Ⅰ 槐花暖窗微缩（locust）
 *   Ⅱ 公爵府初雪银摇篮微缩（cradle）
 *   Ⅲ 圣阿斯拉蓝金星徽微缩（crest）
 *   Ⅳ 极北霜原冰剑微缩（sword）
 */
function buildMemoryAmberPedestal(THREE, tracker, H, worldTex, mats, spec) {
  const root = new THREE.Group();

  // 必配接地接触阴影（renderOrder = 3，避免被玄冰湖盖住）
  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.62,
    d: 1.62,
    opacity: 0.44,
    y: 0.012,
    color: 0x0a1a38,
    shape: 'oval',
  });
  shadow.renderOrder = 3;
  root.add(shadow);

  // 精雕 LatheGeometry 雪瓷冰座
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.54, 0.0),
    new THREE.Vector2(0.52, 0.10),
    new THREE.Vector2(0.42, 0.18),
    new THREE.Vector2(0.44, 0.24),
    new THREE.Vector2(0.28, 0.36),
    new THREE.Vector2(0.22, 0.62),
    new THREE.Vector2(0.26, 0.78),
    new THREE.Vector2(0.21, 0.86),
    new THREE.Vector2(0.38, 1.00),
    new THREE.Vector2(0.48, 1.06),
    new THREE.Vector2(0.46, 1.14),
    new THREE.Vector2(0.002, 1.14),
  ];
  const pedMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 16)), mats.porcelainMarble);
  root.add(pedMesh);

  // 皇家蓝镶嵌腰带 + 淡金双环饰线
  const royalBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.44, 0.46, 0.075, 16)), mats.royalBlue);
  royalBand.position.y = 0.20;
  const goldRingBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.43, 0.018, 8, 24)), mats.gold);
  goldRingBot.rotation.x = Math.PI * 0.5;
  goldRingBot.position.y = 0.25;
  const goldRingTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.47, 0.020, 8, 24)), mats.gold);
  goldRingTop.rotation.x = Math.PI * 0.5;
  goldRingTop.position.y = 1.14;
  root.add(royalBand, goldRingBot, goldRingTop);

  // 透明多棱冰晶琥珀罩（六棱冰晶玻璃壳 + 发光棱线 + 顶部星尖）
  const hoodGroup = new THREE.Group();
  hoodGroup.position.y = 1.14;

  const amberGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff4ff,
    emissive: new THREE.Color(spec.auraColor),
    emissiveIntensity: 0.24,
    roughness: 0.05,
    metalness: 0.10,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.34,
    flatShading: true,
    depthWrite: false,
  }));

  const hoodBodyGeo = tracker.geo(new THREE.CylinderGeometry(0.34, 0.40, 0.66, 6));
  const hoodBody = new THREE.Mesh(hoodBodyGeo, amberGlassMat);
  hoodBody.position.y = 0.33;

  const hoodCapGeo = tracker.geo(new THREE.ConeGeometry(0.34, 0.26, 6));
  const hoodCap = new THREE.Mesh(hoodCapGeo, amberGlassMat);
  hoodCap.position.y = 0.79;

  const edgeMat = tracker.mat(new THREE.LineBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hoodBodyEdges = new THREE.LineSegments(tracker.geo(new THREE.EdgesGeometry(hoodBodyGeo)), edgeMat);
  hoodBodyEdges.position.y = 0.33;
  const hoodCapEdges = new THREE.LineSegments(tracker.geo(new THREE.EdgesGeometry(hoodCapGeo)), edgeMat);
  hoodCapEdges.position.y = 0.79;

  const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), mats.gold);
  finial.scale.set(0.8, 1.45, 0.8);
  finial.position.y = 0.96;

  hoodGroup.add(hoodBody, hoodCap, hoodBodyEdges, hoodCapEdges, finial);
  root.add(hoodGroup);

  // 外环绕微光光环 + 柔光 Halo
  const auraRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: spec.ringColor,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const auraRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.52, 0.015, 8, 32)), auraRingMat);
  auraRing.position.y = 1.50;
  auraRing.rotation.set(0.38, 0, 0.16);
  root.add(auraRing);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: spec.auraColor,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.y = 1.50;
  halo.scale.set(1.68, 1.68, 1);
  root.add(halo);

  // ========================================================================
  // 内部定制微缩封存意象（仅此琥珀内核含克制记忆点色，缓慢旋转呼吸）
  // ========================================================================
  const diorama = new THREE.Group();
  diorama.position.y = 1.46;
  root.add(diorama);

  let coreEmissiveMat = null;

  if (spec.kind === 'locust') {
    // Ⅰ 槐花暖窗微缩：夕阳暖窗框 + 弯曲槐枝 + 乳白槐花串
    const woodMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.72 }));
    const sunPaneMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: new THREE.Color(0xf59e0b),
      emissiveIntensity: 0.95,
      roughness: 0.25,
    }));
    coreEmissiveMat = sunPaneMat;
    const bloomMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: new THREE.Color(0xfde68a),
      emissiveIntensity: 0.35,
      roughness: 0.55,
    }));

    const pane = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.30, 0.025)), sunPaneMat);
    pane.position.set(0, 0.04, -0.05);
    const frameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.34, 0.04)), woodMat);
    frameL.position.set(-0.12, 0.04, -0.05);
    const frameR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.34, 0.04)), woodMat);
    frameR.position.set(0.12, 0.04, -0.05);
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.032, 0.09)), woodMat);
    sill.position.set(0, -0.13, -0.02);
    const mullionV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.015, 0.30, 0.035)), woodMat);
    mullionV.position.set(0, 0.04, -0.04);
    const mullionH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.015, 0.035)), woodMat);
    mullionH.position.set(0, 0.04, -0.04);
    diorama.add(pane, frameL, frameR, sill, mullionV, mullionH);

    // 探出窗前的曲槐枝与垂落乳白槐花串
    const boughCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.15, -0.06, 0.04),
      new THREE.Vector3(-0.04, 0.05, 0.08),
      new THREE.Vector3(0.08, 0.12, 0.06),
      new THREE.Vector3(0.16, 0.09, 0.03),
    ]);
    const bough = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(boughCurve, 12, 0.012, 6, false)), woodMat);
    diorama.add(bough);

    const budGeo = tracker.geo(new THREE.SphereGeometry(0.022, 6, 6));
    const budPos = [
      [-0.03, 0.02, 0.10], [-0.02, -0.02, 0.11], [0.07, 0.09, 0.08],
      [0.08, 0.04, 0.09], [0.14, 0.06, 0.05], [0.02, 0.10, 0.09],
    ];
    for (let i = 0; i < budPos.length; i++) {
      const b = new THREE.Mesh(budGeo, bloomMat);
      b.position.set(budPos[i][0], budPos[i][1], budPos[i][2]);
      diorama.add(b);
    }
  } else if (spec.kind === 'cradle') {
    // Ⅱ 公爵府初雪银摇篮微缩：银白摇篮弧架 + 轻纱华盖 + 淡樱象牙枕 + 飘浮初雪微晶
    const silverMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      roughness: 0.20,
      metalness: 0.72,
    }));
    const cushionMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfce7f3,
      emissive: new THREE.Color(0xf9a8d4),
      emissiveIntensity: 0.55,
      roughness: 0.65,
    }));
    coreEmissiveMat = cushionMat;
    const veilMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfff5f8,
      transparent: true,
      opacity: 0.58,
      roughness: 0.35,
      side: THREE.DoubleSide,
    }));

    // 摇篮船身与底弧摇杆
    const basket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.10, 0.15)), silverMat);
    basket.position.y = -0.04;
    const pillow = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.085, 10, 8)), cushionMat);
    pillow.scale.set(1.35, 0.45, 0.78);
    pillow.position.y = 0.01;

    const rockerGeo = tracker.geo(new THREE.TorusGeometry(0.14, 0.011, 6, 18, Math.PI * 0.75));
    for (const rz of [-0.075, 0.075]) {
      const rk = new THREE.Mesh(rockerGeo, silverMat);
      rk.rotation.z = Math.PI * 1.125;
      rk.position.set(0, -0.02, rz);
      diorama.add(rk);
    }
    const canopyArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.009, 6, 18, Math.PI)), mats.gold);
    canopyArch.position.set(-0.08, 0.04, 0);
    canopyArch.rotation.y = Math.PI * 0.5;
    const veil = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.22, 10, 1, true)), veilMat);
    veil.position.set(-0.08, 0.08, 0);

    // 环绕初雪微晶
    const flakeGeo = tracker.geo(new THREE.OctahedronGeometry(0.018, 0));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const fl = new THREE.Mesh(flakeGeo, mats.clearIce);
      fl.position.set(Math.cos(a) * 0.19, 0.05 + (i % 3) * 0.06, Math.sin(a) * 0.19);
      diorama.add(fl);
    }
    diorama.add(basket, pillow, canopyArch, veil);
  } else if (spec.kind === 'crest') {
    // Ⅲ 圣阿斯拉蓝金星徽微缩：皇家蓝双交八芒星 + 淡金天球环 + 冰蓝魔导晶核
    const crestCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x1658eb),
      emissiveIntensity: 0.92,
      roughness: 0.08,
      metalness: 0.22,
      clearcoat: 1.0,
    }));
    coreEmissiveMat = crestCoreMat;

    const starA = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), crestCoreMat);
    starA.scale.set(0.88, 1.38, 0.42);
    const starB = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), mats.gold);
    starB.scale.set(1.32, 0.84, 0.36);
    starB.rotation.z = Math.PI * 0.25;

    const outerHalo = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.015, 8, 28)), mats.gold);
    const tiltHalo = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.17, 0.010, 8, 24)), mats.ringCyan);
    tiltHalo.rotation.set(0.7, 0.5, 0);

    const gemGeo = tracker.geo(new THREE.OctahedronGeometry(0.026, 0));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const gm = new THREE.Mesh(gemGeo, mats.clearIce);
      gm.position.set(Math.cos(a) * 0.21, Math.sin(a) * 0.21, 0);
      diorama.add(gm);
    }
    diorama.add(starA, starB, outerHalo, tiltHalo);
  } else {
    // Ⅳ 极北霜原冰剑微缩：微缩雪丘底座 + 竖插晶透冰晶长剑 + 护手金饰
    const bladeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.85,
      roughness: 0.05,
      metalness: 0.24,
      clearcoat: 1.0,
    }));
    coreEmissiveMat = bladeMat;

    const mound = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.21, 0.12, 7)), mats.porcelainMarble);
    mound.position.y = -0.18;
    const blade = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.036, 0.34, 4)), bladeMat);
    blade.rotation.x = Math.PI;
    blade.position.y = -0.02;
    const guard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.19, 0.024, 0.034)), mats.gold);
    guard.position.y = 0.14;
    const grip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.017, 0.10, 8)), mats.royalBlue);
    grip.position.y = 0.20;
    const pommel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.028, 0)), bladeMat);
    pommel.position.y = 0.265;
    diorama.add(mound, blade, guard, grip, pommel);
  }

  let focusBoost = 0;

  return {
    group: root,
    spec,
    triggerFocus() {
      focusBoost = 1.0;
    },
    update(dt, elapsed, env) {
      focusBoost = Math.max(0, focusBoost - dt * 0.52);
      const nightF = (env && env.nightFactor) || 0.65;
      const flash = (env && env.lightningFlash) || 0;

      // 内部封存意象缓缓旋转与上下微浮
      diorama.rotation.y = elapsed * (0.58 + focusBoost * 1.45) + spec.phase;
      diorama.position.y = 1.46 + Math.sin(elapsed * 1.7 + spec.phase) * 0.042 + focusBoost * 0.055;

      // 外光环与光晕呼应
      auraRing.rotation.z = elapsed * (0.65 + focusBoost * 1.8) + spec.phase;
      auraRing.rotation.y = elapsed * 0.42;
      auraRingMat.opacity = Math.min(0.96, 0.46 + nightF * 0.16 + focusBoost * 0.44 + Math.sin(elapsed * 2.1 + spec.phase) * 0.08);

      amberGlassMat.emissiveIntensity = 0.20 + nightF * 0.12 + focusBoost * 0.62 + flash * 0.45;
      edgeMat.opacity = Math.min(0.95, 0.52 + focusBoost * 0.38);

      if (coreEmissiveMat) {
        coreEmissiveMat.emissiveIntensity = 0.68 + nightF * 0.22 + focusBoost * 0.95 + Math.sin(elapsed * 2.4 + spec.phase) * 0.12;
      }

      haloMat.opacity = Math.min(0.92, 0.34 + nightF * 0.14 + focusBoost * 0.48);
      const sc = 1.62 + focusBoost * 0.68 + Math.sin(elapsed * 1.9 + spec.phase) * 0.08;
      halo.scale.set(sc, sc, 1);
    },
  };
}

/**
 * 构建英雄级物品景 ②：意识星象仪光轨台
 * 精雕雪瓷黄铜台座 + 3 层嵌套 TorusGeometry 刻纹星环缓慢进动 + 中心浮空冰蓝星核 + 细光轨弧线
 */
function buildMindAstrolabeOrrery(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 必配接地接触阴影（renderOrder = 3）
  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.20,
    d: 2.20,
    opacity: 0.46,
    y: 0.014,
    color: 0x0a1a38,
    shape: 'oval',
  });
  shadow.renderOrder = 3;
  root.add(shadow);

  // 精雕雪瓷黄铜多阶台座
  const baseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.76, 0.0),
    new THREE.Vector2(0.74, 0.12),
    new THREE.Vector2(0.60, 0.22),
    new THREE.Vector2(0.62, 0.28),
    new THREE.Vector2(0.40, 0.44),
    new THREE.Vector2(0.32, 0.72),
    new THREE.Vector2(0.38, 0.86),
    new THREE.Vector2(0.56, 1.02),
    new THREE.Vector2(0.60, 1.12),
    new THREE.Vector2(0.002, 1.12),
  ];
  const baseMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(baseProfile, 18)), mats.porcelainMarble);
  const royalCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.61, 0.63, 0.09, 18)), mats.royalBlue);
  royalCollar.position.y = 0.24;
  const brassPlinthRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.59, 0.026, 10, 32)), mats.gold);
  brassPlinthRing.rotation.x = Math.PI * 0.5;
  brassPlinthRing.position.y = 1.12;
  root.add(baseMesh, royalCollar, brassPlinthRing);

  // 4 道承托星象仪的弧形黄铜支架臂
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.46, 1.10, Math.sin(a) * 0.46),
      new THREE.Vector3(Math.cos(a) * 0.58, 1.38, Math.sin(a) * 0.58),
      new THREE.Vector3(Math.cos(a) * 0.42, 1.66, Math.sin(a) * 0.42),
    ]);
    const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 12, 0.022, 6, false)), mats.gold);
    root.add(arm);
  }

  // 星象仪悬浮核心装配点（y = 2.15）
  const orreryCenter = new THREE.Group();
  orreryCenter.position.y = 2.15;
  root.add(orreryCenter);

  // 3 层嵌套刻纹星环（淡金外环 + 冰青中环 + 雪瓷淡金内环）
  const outerRingGroup = new THREE.Group();
  const outerTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.96, 0.032, 10, 48)), mats.gold);
  outerRingGroup.add(outerTorus);
  // 外环 8 枚刻纹方位星钉
  const studGeo = tracker.geo(new THREE.OctahedronGeometry(0.052, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const st = new THREE.Mesh(studGeo, i % 2 === 0 ? mats.clearIce : mats.gold);
    st.position.set(Math.cos(a) * 0.96, Math.sin(a) * 0.96, 0);
    outerRingGroup.add(st);
  }

  const midRingGroup = new THREE.Group();
  const midRingMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    emissive: new THREE.Color(0x1658eb),
    emissiveIntensity: 0.42,
    roughness: 0.14,
    metalness: 0.52,
    clearcoat: 1.0,
  }));
  const midTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.72, 0.026, 10, 42)), midRingMat);
  midRingGroup.add(midTorus);
  // 中环 12 枚微小冰蓝星刻度珠
  const beadGeo = tracker.geo(new THREE.SphereGeometry(0.024, 6, 6));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const bd = new THREE.Mesh(beadGeo, mats.gold);
    bd.position.set(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0);
    midRingGroup.add(bd);
  }

  const innerRingGroup = new THREE.Group();
  const innerTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.48, 0.020, 8, 36)), mats.gold);
  const pointerA = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.024, 0.24, 4)), mats.clearIce);
  pointerA.position.y = 0.36;
  const pointerB = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.024, 0.24, 4)), mats.clearIce);
  pointerB.rotation.x = Math.PI;
  pointerB.position.y = -0.36;
  innerRingGroup.add(innerTorus, pointerA, pointerB);

  orreryCenter.add(outerRingGroup, midRingGroup, innerRingGroup);

  // 中心浮空冰蓝星核 + 细光轨弧线 + 绕轨星珠
  const coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef6ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 1.15,
    roughness: 0.06,
    metalness: 0.16,
    clearcoat: 1.0,
  }));
  const starCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.20, 0)), coreMat);
  starCore.scale.set(0.86, 1.32, 0.86);
  orreryCenter.add(starCore);

  const trackMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const trackSpecs = [
    [1.14, 0.011, 0.52, 0.28, 0.0],
    [1.24, 0.009, -0.46, 0.62, 0.45],
    [0.86, 0.010, 0.95, -0.32, 0.18],
  ];
  const lightTracks = [];
  for (let i = 0; i < trackSpecs.length; i++) {
    const [rad, tube, rx, ry, rz] = trackSpecs[i];
    const tr = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rad, tube, 6, 48, Math.PI * 1.45)), trackMat);
    tr.rotation.set(rx, ry, rz);
    orreryCenter.add(tr);
    lightTracks.push(tr);
  }

  // 4 枚沿光轨环绕的星尘微珠
  const orbiterMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xeef6ff }));
  const orbiterGeo = tracker.geo(new THREE.SphereGeometry(0.032, 6, 6));
  const orbiters = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(orbiterGeo, orbiterMat);
    orreryCenter.add(m);
    orbiters.push({ mesh: m, radius: 0.64 + i * 0.16, speed: 0.85 + i * 0.28, phase: i * 1.57, tilt: 0.35 + i * 0.22 });
  }

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const coreHaloMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const coreHalo = new THREE.Sprite(coreHaloMat);
  coreHalo.scale.set(2.25, 2.25, 1);
  orreryCenter.add(coreHalo);

  let resonance = 0;

  return {
    group: root,
    triggerResonance() {
      resonance = 1.0;
    },
    update(dt, elapsed, env) {
      resonance = Math.max(0, resonance - dt * 0.46);
      const nightF = (env && env.nightFactor) || 0.65;
      const flash = (env && env.lightningFlash) || 0;
      const spinMul = 1.0 + resonance * 3.4;

      // 三层星环精密差速进动
      outerRingGroup.rotation.y = elapsed * 0.26 * spinMul;
      outerRingGroup.rotation.x = 0.28 + Math.sin(elapsed * 0.35) * 0.12;

      midRingGroup.rotation.x = 0.62 + elapsed * 0.42 * spinMul;
      midRingGroup.rotation.z = -elapsed * 0.34 * spinMul;

      innerRingGroup.rotation.y = -elapsed * 0.68 * spinMul;
      innerRingGroup.rotation.z = 0.45 + Math.cos(elapsed * 0.55) * 0.24;

      starCore.rotation.y = elapsed * 1.15 * spinMul;
      starCore.position.y = Math.sin(elapsed * 2.1) * 0.045;

      for (let i = 0; i < lightTracks.length; i++) {
        lightTracks[i].rotation.z += dt * (0.28 + i * 0.12) * spinMul;
      }

      for (let i = 0; i < orbiters.length; i++) {
        const ob = orbiters[i];
        const a = elapsed * ob.speed + ob.phase + resonance * 1.6;
        ob.mesh.position.set(
          Math.cos(a) * ob.radius,
          Math.sin(a) * ob.radius * Math.sin(ob.tilt),
          Math.sin(a) * ob.radius * Math.cos(ob.tilt)
        );
      }

      coreMat.emissiveIntensity = 0.95 + nightF * 0.30 + resonance * 1.45 + flash * 0.7;
      midRingMat.emissiveIntensity = 0.38 + nightF * 0.18 + resonance * 0.78;
      trackMat.opacity = Math.min(0.95, 0.44 + nightF * 0.16 + resonance * 0.46);
      coreHaloMat.opacity = Math.min(0.94, 0.48 + nightF * 0.16 + resonance * 0.42);
      const hSc = 2.15 + resonance * 0.95 + Math.sin(elapsed * 2.0) * 0.12;
      coreHalo.scale.set(hSc, hSc, 1);
    },
  };
}

/**
 * 构建英雄级物品景 ③A：冰廊雪瓷记忆书卷展台（H.createDetailedBookstack + 悬光雪瓷铭卷）
 */
function buildGalleryScrollLectern(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 必配接地接触阴影（renderOrder = 3）
  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.72,
    d: 1.48,
    opacity: 0.44,
    y: 0.014,
    color: 0x0a1a38,
    shape: 'oval',
  });
  shadow.renderOrder = 3;
  root.add(shadow);

  // 精雕雪瓷阅读台座
  const colProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.44, 0.10),
    new THREE.Vector2(0.32, 0.22),
    new THREE.Vector2(0.20, 0.42),
    new THREE.Vector2(0.18, 0.78),
    new THREE.Vector2(0.30, 0.92),
    new THREE.Vector2(0.002, 0.92),
  ];
  const colMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(colProfile, 14)), mats.porcelainMarble);
  const deskSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.08, 0.78)), mats.porcelainMarble);
  deskSlab.position.set(0, 0.96, 0);
  const deskTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 0.028, 0.82)), mats.gold);
  deskTrim.position.set(0, 0.92, 0);
  const deskBlueBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.036, 0.74)), mats.royalBlue);
  deskBlueBand.position.set(0, 0.99, 0);
  root.add(colMesh, deskSlab, deskTrim, deskBlueBand);

  // 核心复用：H.createDetailedBookstack（摊开手稿与精装书堆）
  const bookstack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.86,
    seed: 42,
    withShadow: false,
  });
  bookstack.position.set(-0.22, 1.005, 0.02);
  bookstack.rotation.y = 0.14;
  root.add(bookstack);

  // 右侧放置一卷系着皇家蓝火漆印的雪瓷铭卷（交互时轻柔浮光）
  const scrollRig = new THREE.Group();
  scrollRig.position.set(0.34, 1.045, 0.06);
  scrollRig.rotation.y = -0.32;

  const vellumMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.14,
    roughness: 0.52,
  }));
  const scrollBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.038, 0.34, 12)), vellumMat);
  scrollBody.rotation.z = Math.PI * 0.5;
  const scrollBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.041, 0.041, 0.038, 12)), mats.royalBlue);
  scrollBand.rotation.z = Math.PI * 0.5;
  const waxSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 10)), mats.gold);
  waxSeal.position.set(0, 0.042, 0.012);
  scrollRig.add(scrollBody, scrollBand, waxSeal);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const scrollGlowMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const scrollGlow = new THREE.Sprite(scrollGlowMat);
  scrollGlow.position.set(0, 0.12, 0);
  scrollGlow.scale.set(0.68, 0.68, 1);
  scrollRig.add(scrollGlow);
  root.add(scrollRig);

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 2.6;
    },
    update(dt, elapsed, env) {
      bookstack.update(elapsed);
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const lift = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 2.6) * Math.PI) : 0;
      const nightF = (env && env.nightFactor) || 0.65;

      scrollRig.position.y = 1.045 + lift * 0.18 + Math.sin(elapsed * 2.6) * (0.008 + lift * 0.02);
      scrollRig.rotation.x = lift * 0.22;
      vellumMat.emissiveIntensity = 0.12 + nightF * 0.12 + lift * 0.62;
      scrollGlowMat.opacity = Math.min(0.88, 0.22 + nightF * 0.14 + lift * 0.52);
      const gSc = 0.64 + lift * 0.55;
      scrollGlow.scale.set(gSc, gSc, 1);
    },
  };
}

/**
 * 构建英雄级物品景 ③B：霜镜画框落地画架（H.createOrnateFramePainting 嵌入意识星图 CanvasTexture）
 */
function buildStarChartEasel(THREE, tracker, H, mats) {
  const root = new THREE.Group();

  // 必配接地接触阴影（renderOrder = 3）
  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.15,
    d: 1.55,
    opacity: 0.44,
    y: 0.012,
    color: 0x0a1a38,
    shape: 'rect',
  });
  shadow.renderOrder = 3;
  root.add(shadow);

  // 精雕雪瓷淡金三脚落地画架
  const legGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.046, 2.55, 8));
  const leftLeg = new THREE.Mesh(legGeo, mats.porcelainMarble);
  leftLeg.position.set(-0.56, 1.24, 0.08);
  leftLeg.rotation.set(-0.08, 0, -0.09);

  const rightLeg = new THREE.Mesh(legGeo, mats.porcelainMarble);
  rightLeg.position.set(0.56, 1.24, 0.08);
  rightLeg.rotation.set(-0.08, 0, 0.09);

  const backLeg = new THREE.Mesh(legGeo, mats.porcelainMarble);
  backLeg.position.set(0, 1.20, -0.44);
  backLeg.rotation.x = 0.32;

  const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.08, 0.20)), mats.porcelainMarble);
  ledge.position.set(0, 1.05, 0.14);
  const ledgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.70, 0.025, 0.22)), mats.gold);
  ledgeGold.position.set(0, 1.09, 0.14);
  const topCrown = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), mats.gold);
  topCrown.scale.set(0.85, 1.55, 0.85);
  topCrown.position.set(0, 2.62, -0.02);

  root.add(leftLeg, rightLeg, backLeg, ledge, ledgeGold, topCrown);

  // 核心复用：H.createOrnateFramePainting（严设 withPointLight: false）
  const ornateFrame = H.createOrnateFramePainting(tracker, {
    width: 1.56,
    height: 1.24,
    frameWidth: 0.10,
    subject: 'starry',
    seed: 77,
    frameColor: 0xe5c16b,
    withLightBar: true,
    withPointLight: false,
  });
  ornateFrame.position.set(0, 1.72, 0.08);
  ornateFrame.rotation.x = -0.08;

  // 嵌入定制意识星图 CanvasTexture（无 DOM 环境时优雅保留画框基底星空画）
  const chartTex = createMindStarChartTexture(THREE, tracker);
  let chartFaceMat = null;
  if (chartTex) {
    chartFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: chartTex,
      emissiveMap: chartTex,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.24,
      roughness: 0.36,
      metalness: 0.08,
    }));
    const chartPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.26, 0.94)), chartFaceMat);
    chartPlane.position.z = 0.036;
    ornateFrame.add(chartPlane);
  }
  root.add(ornateFrame);

  let inspectGlow = 0;

  return {
    group: root,
    triggerInspect() {
      inspectGlow = 1.0;
    },
    update(dt, elapsed, env) {
      ornateFrame.update(elapsed, env);
      inspectGlow = Math.max(0, inspectGlow - dt * 0.55);
      const nightF = (env && env.nightFactor) || 0.65;
      if (chartFaceMat) {
        chartFaceMat.emissiveIntensity = 0.22 + nightF * 0.24 + inspectGlow * 0.68;
      }
    },
  };
}

/**
 * 构建英雄级物品景 ④：冰晶宫廷雕花灯柱（H.createCarvedLanternPost, withLight: false）
 */
function buildPalaceCrystalLantern(THREE, tracker, H, worldTex, mats, { height = 3.45, idx = 0 } = {}) {
  const root = new THREE.Group();

  // 必配接地接触阴影（renderOrder = 3）
  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.56,
    d: 1.56,
    opacity: 0.42,
    y: 0.012,
    color: 0x0a1a38,
    shape: 'oval',
  });
  shadow.renderOrder = 3;
  root.add(shadow);

  // 八角雪瓷石础 + 皇家蓝镶边 + 淡金圈线
  const plinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.44, 0.24, 8)), mats.porcelainMarble);
  plinth.position.y = 0.12;
  const blueRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.38, 0.065, 8)), mats.royalBlue);
  blueRim.position.y = 0.16;
  const goldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.33, 0.020, 8, 8)), mats.gold);
  goldRim.rotation.x = Math.PI * 0.5;
  goldRim.rotation.z = Math.PI / 8;
  goldRim.position.y = 0.24;
  root.add(plinth, blueRim, goldRim);

  // 核心复用：H.createCarvedLanternPost（严禁新增 PointLight -> withLight: false）
  const lantern = H.createCarvedLanternPost(tracker, {
    height,
    style: 'standing',
    color: 0x93c5fd,
    ironColor: 0x26467e,
    goldTrim: true,
    withLight: false,
    withShadow: false,
  });
  lantern.position.y = 0.24;
  root.add(lantern);

  // 顶部悬浮雪瓷冰晶冠饰与淡金细环 + Additive 柔光 Halo
  const crownY = 0.24 + height + 1.06;
  const crownRig = new THREE.Group();
  crownRig.position.y = crownY;

  const gemMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff4ff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.92,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const gem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.135, 0)), gemMat);
  gem.scale.set(0.84, 1.50, 0.84);
  const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.013, 8, 24)), mats.gold);
  ring.rotation.x = Math.PI * 0.36;

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(1.52, 1.52, 1);

  crownRig.add(gem, ring, halo);
  root.add(crownRig);

  return {
    group: root,
    update(elapsed, env) {
      lantern.update(elapsed, env);
      const nightF = (env && env.nightFactor) || 0.65;
      const duskF = (env && env.duskFactor) || 0;
      const flash = (env && env.lightningFlash) || 0;

      const breath = 0.5 + 0.5 * Math.sin(elapsed * 2.0 + idx * 1.4);
      crownRig.position.y = crownY + Math.sin(elapsed * 2.1 + idx * 1.3) * 0.055;
      gem.rotation.y = elapsed * 0.95 + idx;
      ring.rotation.z = -elapsed * 0.78 + idx;
      ring.rotation.y = elapsed * 0.55;

      gemMat.emissiveIntensity = 0.72 + nightF * 0.42 + duskF * 0.22 + breath * 0.28 + flash * 1.1;
      haloMat.opacity = Math.min(0.88, 0.32 + nightF * 0.24 + breath * 0.14);
      const sc = 1.42 + nightF * 0.26 + breath * 0.16;
      halo.scale.set(sc, sc, 1);
    },
  };
}

/* ============================================================================
 * 物品景与微交互层主入口 enhanceProps(THREE, ctx, built)
 * ============================================================================ */
function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ice_palace_mind_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  // 共享雪瓷大理石 PBR + 皇家蓝 + 冰青极光 + 淡金材质库
  const marblePbr = worldTex && typeof worldTex.pbrMaps === 'function' ? worldTex.pbrMaps('marble') : null;

  const mats = {
    porcelainMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      ...(marblePbr && marblePbr.bumpMap ? { bumpMap: marblePbr.bumpMap, bumpScale: 0.020 } : {}),
      ...(marblePbr && marblePbr.normalMap ? { normalMap: marblePbr.normalMap, normalScale: new THREE.Vector2(0.42, 0.42) } : {}),
      ...(marblePbr && marblePbr.roughnessMap ? { roughnessMap: marblePbr.roughnessMap } : {}),
      roughness: 0.30,
      metalness: 0.08,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.06,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.30,
      metalness: 0.22,
      emissive: new THREE.Color(0x1e40af),
      emissiveIntensity: 0.16,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.86,
      emissive: new THREE.Color(0x9a7020),
      emissiveIntensity: 0.12,
    })),
    clearIce: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff4ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.38,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    })),
    ringCyan: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  };

  // ==========================================================================
  // 1. R5 英雄级物品景 ①：四段封存记忆的冰晶琥珀展台（错位对称展位，零遮挡 7 枚高悬晶棱）
  // ==========================================================================
  const amberSpecs = [
    {
      kind: 'locust',
      x: -7.4,
      z: -3.55,
      auraColor: 0xfbbf24,
      ringColor: 0xe5c16b,
      phase: 0.0,
      lore: '冰晶琥珀Ⅰ里封着一格旧日窗台：晚风把槐花吹落桌角，阳光温热得像尚未散尽的午后。隔着万年不化的清霜再看，早已不必难过。',
    },
    {
      kind: 'cradle',
      x: -5.2,
      z: -3.25,
      auraColor: 0xf9a8d4,
      ringColor: 0x93c5fd,
      phase: 1.55,
      lore: '冰晶琥珀Ⅱ中停着公爵府初雪那夜的银摇篮。轻纱外落着细雪，屋里却燃着松木炉火——从那一刻起，她便暗暗决定要过得足够安稳。',
    },
    {
      kind: 'crest',
      x: 5.3,
      z: -3.25,
      auraColor: 0x38bdf8,
      ringColor: 0xe5c16b,
      phase: 3.10,
      lore: '冰晶琥珀Ⅲ悬浮着圣阿斯拉的蓝金八芒星徽。冰系静室的冬阳、水系课后的茶香与同窗的笑声，都被规整地收进了澄澈棱面之中。',
    },
    {
      kind: 'sword',
      x: 7.5,
      z: -3.55,
      auraColor: 0x93c5fd,
      ringColor: 0x7dd3fc,
      phase: 4.65,
      lore: '冰晶琥珀Ⅳ凝着一柄斜插在霜雪里的冰晶细剑。并非为了争胜才磨锋，只是想在风雪来临之时，稳稳护住身后想守住的悠闲日常。',
    },
  ];

  const amberPedestals = amberSpecs.map((spec) => {
    const ped = buildMemoryAmberPedestal(THREE, tracker, H, worldTex, mats, spec);
    ped.group.position.set(spec.x, 0, spec.z);
    group.add(ped.group);
    return ped;
  });

  // ==========================================================================
  // 2. R5 英雄级物品景 ②：意识星象仪光轨台（位于右翼开阔展位 x = 10.25, z = -1.95）
  // ==========================================================================
  const astrolabe = buildMindAstrolabeOrrery(THREE, tracker, H, worldTex, mats);
  astrolabe.group.position.set(10.25, 0, -1.95);
  group.add(astrolabe.group);

  // ==========================================================================
  // 3. R5 英雄级物品景 ③：冰廊尽头记忆书卷展台 + 霜镜意识星图画框
  // ==========================================================================
  const scrollLectern = buildGalleryScrollLectern(THREE, tracker, H, worldTex, mats);
  scrollLectern.group.position.set(-14.05, 0, -1.75);
  scrollLectern.group.rotation.y = 0.22;
  group.add(scrollLectern.group);

  const starChartEasel = buildStarChartEasel(THREE, tracker, H, mats);
  starChartEasel.group.position.set(-14.85, 0, -2.60);
  starChartEasel.group.rotation.y = 0.30;
  group.add(starChartEasel.group);

  // ==========================================================================
  // 4. R5 英雄级物品景 ④：4 盏对称冰晶宫廷雕花灯柱（withLight: false，零新增点光源）
  // ==========================================================================
  const palaceLanternSpecs = [
    { x: -11.8, z: 2.68, height: 3.40 },
    { x: -5.8,  z: 2.68, height: 3.55 },
    { x: 6.2,   z: 2.68, height: 3.55 },
    { x: 12.2,  z: 2.68, height: 3.40 },
  ];
  const palaceLanterns = palaceLanternSpecs.map((spec, idx) => {
    const lp = buildPalaceCrystalLantern(THREE, tracker, H, worldTex, mats, {
      height: spec.height,
      idx,
    });
    lp.group.position.set(spec.x, 0, spec.z);
    group.add(lp.group);
    return lp;
  });

  // ==========================================================================
  // 5. R6 次级微细节：晶化霜花丛（frostBloom）+ 地面散落霜瓣与微光冰晶碎片
  // ==========================================================================
  const frostBloomSpecs = [
    { x: -15.1, z: 2.58, w: 1.55, h: 0.92, d: 1.20, layers: 7, seed: 101 },
    { x: -8.4,  z: 2.66, w: 1.65, h: 0.96, d: 1.25, layers: 7, seed: 113 },
    { x: -2.9,  z: 2.68, w: 1.45, h: 0.84, d: 1.12, layers: 6, seed: 127 },
    { x: 3.3,   z: 2.68, w: 1.45, h: 0.84, d: 1.12, layers: 6, seed: 139 },
    { x: 8.8,   z: 2.66, w: 1.65, h: 0.96, d: 1.25, layers: 7, seed: 151 },
    { x: 14.1,  z: 2.64, w: 1.55, h: 0.90, d: 1.20, layers: 7, seed: 163 },
    { x: -11.6, z: -2.95, w: 1.60, h: 0.92, d: 1.22, layers: 6, seed: 179 },
    { x: 14.3,  z: -2.85, w: 1.55, h: 0.90, d: 1.18, layers: 6, seed: 191 },
  ];

  const frostBlooms = [];
  for (let i = 0; i < frostBloomSpecs.length; i++) {
    const fb = frostBloomSpecs[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'frostBloom',
      width: fb.w,
      height: fb.h,
      depth: fb.d,
      layers: fb.layers,
      seed: fb.seed,
      color: 0xeef6ff,
      swayAmp: 0.032,
      withShadow: false,
    });
    cluster.position.set(fb.x, 0, fb.z);
    group.add(cluster);
    frostBlooms.push(cluster);

    const sh = H.createContactShadowDecal(tracker, {
      w: fb.w * 1.05,
      d: fb.d * 1.05,
      opacity: 0.34,
      y: 0.011,
      color: 0x0a1a38,
      shape: 'oval',
    });
    sh.position.set(fb.x, 0.011, fb.z);
    sh.renderOrder = 3;
    group.add(sh);
  }

  // 地面散落晶莹霜瓣与浅雪堆（H.createGroundScatterCluster）
  const scatterSpecs = [
    { type: 'petals', x: -6.3,  z: -2.95, count: 16, radius: 2.2, scale: 0.92, color: 0xcbe9ff, seed: 301, y: 0.020 },
    { type: 'petals', x: 6.4,   z: -2.95, count: 16, radius: 2.2, scale: 0.92, color: 0xcbe9ff, seed: 317, y: 0.020 },
    { type: 'petals', x: 10.2,  z: -1.45, count: 14, radius: 1.8, scale: 0.88, color: 0xdbeafe, seed: 331, y: 0.020 },
    { type: 'petals', x: -13.9, z: -1.35, count: 14, radius: 1.8, scale: 0.88, color: 0xdbeafe, seed: 347, y: 0.020 },
    { type: 'snow',   x: -11.8, z: 2.55,  count: 10, radius: 1.4, scale: 0.62, color: 0xeef6ff, seed: 401, y: 0.004 },
    { type: 'snow',   x: 12.2,  z: 2.55,  count: 10, radius: 1.4, scale: 0.62, color: 0xeef6ff, seed: 419, y: 0.004 },
  ];
  const scatters = [];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const sp = scatterSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: sp.type,
      count: sp.count,
      radius: sp.radius,
      scale: sp.scale,
      color: sp.color,
      seed: sp.seed,
      y: sp.y,
    });
    sc.position.set(sp.x, 0, sp.z);
    group.add(sc);
    scatters.push(sc);
  }

  // 单次 Draw Call 地面散落微光冰晶碎片（InstancedMesh · 48 枚沿步道外缘与展台周边闪烁）
  const SHARD_COUNT = isSoftware ? 28 : 48;
  const shardGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  const shardMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff4ff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.55,
    roughness: 0.08,
    metalness: 0.16,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  }));
  const shardInst = new THREE.InstancedMesh(shardGeo, shardMat, SHARD_COUNT);
  const shardDummy = new THREE.Object3D();
  const shardCol = new THREE.Color();
  const shardRng = makeRng(60491);
  const shardAnchors = [
    [-7.4, -3.4], [-5.2, -3.1], [5.3, -3.1], [7.5, -3.4],
    [10.25, -1.9], [-14.0, -1.7], [-5.8, 2.55], [6.2, 2.55],
  ];
  const shardPalette = [0xeef6ff, 0x93c5fd, 0xbae6fd, 0xe5c16b];
  for (let i = 0; i < SHARD_COUNT; i++) {
    const anc = shardAnchors[i % shardAnchors.length];
    const a = shardRng() * Math.PI * 2;
    const rad = 0.65 + shardRng() * 1.35;
    const sx = anc[0] + Math.cos(a) * rad;
    const sz = anc[1] + Math.sin(a) * rad * 0.72;
    const sc = 0.52 + shardRng() * 0.92;
    shardDummy.position.set(sx, 0.04 * sc, sz);
    shardDummy.rotation.set(shardRng() * 0.6, shardRng() * Math.PI * 2, (shardRng() - 0.5) * 0.8);
    shardDummy.scale.set(sc * 0.75, sc * 1.45, sc * 0.75);
    shardDummy.updateMatrix();
    shardInst.setMatrixAt(i, shardDummy.matrix);
    shardCol.setHex(shardPalette[i % shardPalette.length]);
    shardInst.setColorAt(i, shardCol);
  }
  shardInst.instanceMatrix.needsUpdate = true;
  if (shardInst.instanceColor) shardInst.instanceColor.needsUpdate = true;
  group.add(shardInst);

  // R7 展台与星象仪周边微颤冰尘（H.createSunbeamDustMotes）
  const galleryMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 40 : 84,
    width: 28,
    height: 4.8,
    depth: 5.5,
    colors: [0xeef6ff, 0x93c5fd, 0x7dd3fc, 0xe5c16b],
    size: 18,
    opacity: 0.62,
    speed: 0.24,
    seed: 911,
  });
  galleryMotes.position.set(0, 2.5, -1.8);
  group.add(galleryMotes);

  // ==========================================================================
  // 6. R8 原著感 3 处 [E] 微交互（静谧澄澈的西幻轻小说意识独白，严格避让 >= 2.39m）
  // ==========================================================================
  const astrolabeLore = [
    '三层星环在无声的殿堂里彼此错开又重逢。现实里的四季走得很快，唯有意识深处这一方冰宫，肯把每一寸光阴都替她放慢些。',
    '指尖轻触淡金外环，微凉的星轨随即偏转半寸——十二岁赴圣阿斯拉，十四岁北行赫兰，原来每一步都在不知不觉间连成了线。',
    '中心那枚冰蓝星核安静地悬着，既不急于照亮远方，也不催促脚步；冷静下来细想，她真正想要的，从来不过是安稳自在地活着。',
  ];

  const scrollLore = [
    '雪瓷台上的铭卷并未写满宏大誓言，只以极细的银蓝墨迹记着琐碎日常：某年庭院初开的月季、图书室午后的一盏红茶，以及窗台落霜的日期。',
    '旁边霜镜画框里描着七座山峰与七枚记忆星点。抬头便是归返寝室、书库与学院教室的三面冰镜，只要推开，便能回到仍在继续的日子里。',
    '轻拂卷首淡金火漆，纸页泛起一层清冽微光。把珍视的人与事好好记在心里，走回现世时，步子也会更从容几分。',
  ];

  let amberCursor = 0;
  let astrolabeCursor = 0;
  let scrollCursor = 0;

  const interactables = [
    {
      id: 'memory_amber_gallery',
      label: '四段封存记忆的冰晶琥珀展台',
      prompt: '按 [E] 凝视四段封存记忆的冰晶琥珀（Ⅰ→Ⅳ）',
      x: -6.40,
      z: -1.35,
      radius: 2.05,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;

        const target = amberPedestals[amberCursor % amberPedestals.length];
        amberCursor += 1;

        for (let i = 0; i < amberPedestals.length; i++) {
          if (amberPedestals[i] === target) {
            amberPedestals[i].triggerFocus();
          }
        }
        sfx('crystal');
        pulse({
          color: target.spec.auraColor,
          intensity: 4.8,
          x: target.spec.x,
          y: 1.7,
          z: target.spec.z,
        });
        msg(target.spec.lore, 5200);
      },
    },
    {
      id: 'mind_astrolabe_orrery',
      label: '意识星象仪·时光光轨',
      prompt: '按 [E] 轻触意识星象仪 · 观察时光光轨',
      x: 10.25,
      z: -0.35,
      radius: 1.95,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;

        astrolabe.triggerResonance();
        sfx('chime');
        pulse({
          color: 0x93c5fd,
          intensity: 4.6,
          x: 10.25,
          y: 2.15,
          z: -1.95,
        });
        msg(astrolabeLore[astrolabeCursor % astrolabeLore.length], 5000);
        astrolabeCursor += 1;
      },
    },
    {
      id: 'ice_gallery_scrolls',
      label: '冰廊尽头的雪瓷铭卷',
      prompt: '按 [E] 翻阅冰廊尽头的雪瓷铭卷与星图',
      x: -13.35,
      z: -0.15,
      radius: 1.90,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;

        scrollLectern.triggerInspect();
        starChartEasel.triggerInspect();
        sfx('paper');
        pulse({
          color: 0x93c5fd,
          intensity: 4.2,
          x: -14.05,
          y: 1.45,
          z: -1.85,
        });
        msg(scrollLore[scrollCursor % scrollLore.length], 5000);
        scrollCursor += 1;
      },
    },
  ];

  // 为 3 处新增 [E] 微交互配置统一风格地面光阵（H.createFloorMarker）
  const markerColors = [0x7dd3fc, 0xe5c16b, 0x93c5fd];
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: markerColors[idx % markerColors.length],
      radius: 0.62,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
    group.add(mk.group);
    return mk;
  });

  // ==========================================================================
  // 7. 零 GC 每帧联动 update(dt, elapsed, env) 与完整回收 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const nightF = (env && env.nightFactor) || 0.65;
    const flash = (env && env.lightningFlash) || 0;

    for (let i = 0; i < amberPedestals.length; i++) {
      amberPedestals[i].update(safeDt, safeElapsed, env);
    }
    astrolabe.update(safeDt, safeElapsed, env);
    scrollLectern.update(safeDt, safeElapsed, env);
    starChartEasel.update(safeDt, safeElapsed, env);

    for (let i = 0; i < palaceLanterns.length; i++) {
      palaceLanterns[i].update(safeElapsed, env);
    }
    for (let i = 0; i < frostBlooms.length; i++) {
      frostBlooms[i].update(safeElapsed, env);
    }
    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(safeElapsed, env);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(safeElapsed);
    }

    shardMat.emissiveIntensity = 0.44 + nightF * 0.24 + Math.sin(safeElapsed * 2.2) * 0.12 + flash * 0.85;
    galleryMotes.update(safeDt, safeElapsed, env);
  }

  function dispose() {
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
