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

/** 创建高空悬吊「冰晶星环吊灯」（纯 emissive + halo，零额外 PointLight） */
function createIceHaloChandelier(THREE, tracker, worldTex) {
  const g = new THREE.Group();
  const iceRingMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdbf0ff,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.84,
  }));
  const glowGemMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
  }));

  // 悬链冰柱
  const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.04, 5.2, 6)), iceRingMat);
  chain.position.y = 2.6;
  g.add(chain);

  // 双层同心冰环
  const outerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.75, 0.075, 8, 36)), iceRingMat);
  outerRing.rotation.x = Math.PI * 0.5;
  const innerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.05, 0.055, 8, 28)), iceRingMat);
  innerRing.rotation.x = Math.PI * 0.5;
  innerRing.position.y = -0.35;
  g.add(outerRing, innerRing);

  // 垂坠冰凌与星火晶粒
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.08, 0.92, 5));
  const gemGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rx = Math.cos(a) * 1.75;
    const rz = Math.sin(a) * 1.75;
    const ic = new THREE.Mesh(icicleGeo, iceRingMat);
    ic.rotation.x = Math.PI;
    ic.position.set(rx, -0.48, rz);
    const gm = new THREE.Mesh(gemGeo, glowGemMat);
    gm.position.set(rx, 0.14, rz);
    g.add(ic, gm);
  }

  // 中心大型垂坠冰晶与柔和星辉 Halo
  const centerDrop = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.38, 0)), iceRingMat);
  centerDrop.scale.set(0.8, 1.9, 0.8);
  centerDrop.position.y = -0.95;
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.y = -0.3;
  halo.scale.set(5.4, 5.4, 1);
  g.add(centerDrop, halo);

  return { group: g, iceRingMat, haloMat };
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

        // 8. 闪电瞬亮 & 远景雾气融合
        col += vec3(0.7, 0.88, 1.0) * uFlash * 0.42;
        vec3 fogTint = mix(vec3(0.10, 0.20, 0.36), vec3(0.62, 0.72, 0.84), uSunFactor * 0.7 + uDuskFactor * 0.25);
        col = mix(col, fogTint, clamp(uFogDensity * 0.38 * smoothstep(4.0, 32.0, length(wp)), 0.0, 0.65));

        // 湖面半透明控制：远处略通透以优雅显现水下七座山镜像峰群
        float alpha = mix(0.76, 0.68, smoothstep(-4.0, -24.0, wp.y));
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

/** 创建单根半透明切面冰晶哥特高柱（含柱脚晶簇、内置极光冰脉芯、雕花柱头、悬垂冰凌） */
function createGothicIcePillar(THREE, tracker, H, worldTex, iceReliefTex, {
  height = 12.2,
  radius = 0.62,
  withIcicles = true,
  isBackRow = false,
} = {}) {
  const g = new THREE.Group();

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6f3ff,
    roughness: 0.24,
    metalness: 0.12,
  }));

  const iceBodyMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: isBackRow ? 0x93d5fd : 0xbbe6ff,
    map: iceReliefTex,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.28,
    roughness: 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: isBackRow ? 0.72 : 0.80,
  }));

  const coreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  // 八角多阶雪瓷柱座
  const plinth1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.65, radius * 1.85, 0.36, 8)), porcelainMat);
  plinth1.position.y = 0.18;
  const plinth2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.28, radius * 1.52, 0.42, 8)), porcelainMat);
  plinth2.position.y = 0.56;
  g.add(plinth1, plinth2);

  // 主切面八棱冰晶柱身
  const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 0.86, radius * 1.04, height, 8)), iceBodyMat);
  shaft.position.y = 0.75 + height * 0.5;
  g.add(shaft);

  // 4 道竖向凸起哥特冰晶肋条
  const ribGeo = tracker.geo(new THREE.CylinderGeometry(radius * 0.14, radius * 0.18, height * 0.96, 6));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const rib = new THREE.Mesh(ribGeo, iceBodyMat);
    rib.position.set(Math.cos(a) * radius * 0.92, 0.75 + height * 0.5, Math.sin(a) * radius * 0.92);
    g.add(rib);
  }

  // 内嵌「极光冰脉光核」：随交响乐章逐根点亮
  const core = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 0.22, radius * 0.26, height * 0.92, 6)), coreMat);
  core.position.y = 0.75 + height * 0.5;
  g.add(core);

  // 柱头星芒冠饰与托盘
  const capY = 0.75 + height;
  const capital = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.65, radius * 0.92, 0.78, 8)), porcelainMat);
  capital.position.y = capY + 0.32;
  const abacus = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(radius * 3.1, 0.24, radius * 3.1)), porcelainMat);
  abacus.position.y = capY + 0.82;
  g.add(capital, abacus);

  // 柱中上部光晕 Sprite（替代多余点光源，极佳 Bloom 表现）
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0, capY - 1.2, 0.2);
  halo.scale.set(4.2, 6.2, 1);
  g.add(halo);

  // 柱脚晶簇簇拥（复用 H.createCrystalCluster）
  const c1 = H.createCrystalCluster(tracker, { scale: isBackRow ? 0.78 : 0.96, color: 0xbae6fd, emissive: 0x0284c7 });
  c1.group.position.set(radius * 1.15, 0.0, radius * 0.55);
  c1.group.rotation.y = 0.5;
  g.add(c1.group);

  const c2 = H.createCrystalCluster(tracker, { scale: isBackRow ? 0.62 : 0.78, color: 0x7dd3fc, emissive: 0x0369a1 });
  c2.group.position.set(-radius * 1.1, 0.0, -radius * 0.45);
  c2.group.rotation.y = -1.2;
  g.add(c2.group);

  // 柱头悬垂冰凌吊饰
  if (withIcicles) {
    const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.11, 1.35, 5));
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const ic = new THREE.Mesh(icicleGeo, iceBodyMat);
      const lenScale = 0.65 + (k % 3) * 0.34;
      ic.scale.set(0.85, lenScale, 0.85);
      ic.rotation.x = Math.PI;
      ic.position.set(Math.cos(a) * radius * 1.35, capY - 0.35 * lenScale, Math.sin(a) * radius * 1.35);
      g.add(ic);
    }
  }

  return { group: g, coreMat, haloMat, iceBodyMat, clusterMats: [c1.mat, c2.mat] };
}

/** 创建连接两柱之间的尖顶哥特交叉冰拱肋 */
function createGothicIceArch(THREE, tracker, span, archH, iceMat) {
  const g = new THREE.Group();
  const segs = 14;
  const half = span * 0.5;
  for (let side of [-1, 1]) {
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const x0 = side * (half * (1 - t0));
      const y0 = Math.pow(Math.sin(t0 * Math.PI * 0.5), 0.78) * archH;
      const x1 = side * (half * (1 - t1));
      const y1 = Math.pow(Math.sin(t1 * Math.PI * 0.5), 0.78) * archH;
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.hypot(dx, dy);
      const seg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len * 1.06, 0.24, 0.32)), iceMat);
      seg.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, 0);
      seg.rotation.z = Math.atan2(dy, dx);
      g.add(seg);
    }
  }
  // 尖拱顶点菱形冰晶锁石
  const keystone = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.42, 0)), iceMat);
  keystone.position.set(0, archH, 0);
  keystone.scale.set(0.85, 1.5, 0.85);
  g.add(keystone);
  return g;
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
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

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
   * 1. 内部星空冰穹 + 双层 GLSL 流动极光幕 + 远方七座山冰峰与镜像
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
   * 2. 无垠镜面玄冰湖 + 雪瓷浮雕主步道与中庭八芒星台
   * ------------------------------------------------------------------------ */
  const iceLake = createMirrorIceLake(THREE, tracker);
  group.add(iceLake.mesh);

  // 贯穿东西的轻盈雪瓷主步道（顶面严控在 y = 0.014，绝不遮挡 y = 0.03 的地面光阵）
  const walkwayMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: walkwayTex,
    roughness: 0.22,
    metalness: 0.12,
    transparent: true,
    opacity: 0.93,
  }));
  const walkway = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 0.028, 3.35)), walkwayMat);
  walkway.position.set(0, 0.0, 0.35);
  walkway.receiveShadow = true;
  group.add(walkway);

  // 步道南北两侧低矮发光冰蓝导光边线
  const edgeGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  [-1.34, 2.04].forEach((ez) => {
    const strip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 0.025, 0.075)), edgeGlowMat);
    strip.position.set(0, 0.018, ez);
    group.add(strip);
  });

  // 中央雪瓷八芒星阵圆台（贴于地面 y = 0.016）
  const sigilMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: sigilTex,
    emissiveMap: sigilTex,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.38,
    roughness: 0.18,
    metalness: 0.14,
  }));
  const centerSigilDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(4.2, 4.45, 0.03, 48)), sigilMat);
  centerSigilDisc.position.set(0.2, 0.002, -0.75);
  group.add(centerSigilDisc);

  // 中央「意识冰晶宝座台」（位于 x: 0.2, z: -2.95，阶梯前缘延伸至 z: -0.6 供交互站立）
  const throneGroup = new THREE.Group();
  throneGroup.position.set(0.2, 0, -3.15);
  const thronePorcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xebf7ff,
    roughness: 0.18,
    metalness: 0.16,
  }));
  const throneIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xa5e0ff,
    map: iceReliefTex,
    emissive: 0x0284c7,
    emissiveIntensity: 0.42,
    roughness: 0.06,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86,
  }));

  // 三层弧形雪瓷台阶
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(2.6 - i * 0.42, 2.8 - i * 0.42, 0.22, 24)),
      thronePorcelainMat
    );
    step.position.y = 0.11 + i * 0.22;
    throneGroup.add(step);
  }
  // 宝座座椅与高耸哥特尖棱冰晶椅背
  const seat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.55, 0.48, 1.15)), thronePorcelainMat);
  seat.position.set(0, 0.9, 0.1);
  throneGroup.add(seat);
  const backSpireSpecs = [
    [0, 3.1, -0.45, 0.36, 4.3, 0],
    [-0.58, 2.65, -0.42, 0.26, 3.3, 0.12],
    [0.58, 2.65, -0.42, 0.26, 3.3, -0.12],
    [-1.02, 2.1, -0.35, 0.2, 2.3, 0.22],
    [1.02, 2.1, -0.35, 0.2, 2.3, -0.22],
  ];
  backSpireSpecs.forEach(([x, y, z, r, h, rz]) => {
    const sp = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(r, h, 6)), throneIceMat);
    sp.position.set(x, y, z);
    sp.rotation.z = rz;
    throneGroup.add(sp);
  });
  // 左右冰晶扶手
  [-0.86, 0.86].forEach((ax) => {
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.72, 1.18)), throneIceMat);
    arm.position.set(ax, 1.18, 0.15);
    throneGroup.add(arm);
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
    opacity: 0.72,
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
    opacity: 0.18,
  });
  throneShaft.mesh.position.set(0, 8.8, -0.2);
  throneGroup.add(throneShaft.mesh);

  // 宝座在镜面玄冰湖之下的水镜倒影残影
  const throneReflMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x5eead4,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const throneRefl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.4, 4.6, 6)), throneReflMat);
  throneRefl.rotation.x = Math.PI;
  throneRefl.position.set(0, -2.35, -0.2);
  throneRefl.renderOrder = 1;
  throneGroup.add(throneRefl);
  group.add(throneGroup);

  // 中殿高空两侧悬吊「冰晶星环吊灯」
  const chandelierLeft = createIceHaloChandelier(THREE, tracker, worldTex);
  chandelierLeft.group.position.set(-7.1, 10.6, -4.1);
  const chandelierRight = createIceHaloChandelier(THREE, tracker, worldTex);
  chandelierRight.group.position.set(7.5, 10.6, -4.1);
  group.add(chandelierLeft.group, chandelierRight.group);

  /* ------------------------------------------------------------------------
   * 3. 12 根半透明切面冰晶哥特高柱廊 + 交叉冰拱肋 + 水下微弱柱影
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
    color: 0xc2e9ff,
    emissive: 0x0369a1,
    emissiveIntensity: 0.3,
    roughness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.72,
  }));

  pillarCoords.forEach((cfg, idx) => {
    const p = createGothicIcePillar(THREE, tracker, H, worldTex, iceReliefTex, {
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
      distFromThrone: Math.hypot(cfg.x - 0.2, cfg.z + 3.15),
      ...p,
      reflCylMat,
    });
  });

  // 连接前排与后排各相邻柱顶的哥特尖拱冰肋
  const archPairs = [
    [0, 1], [1, 2], [2, 3], [3, 4], [4, 5],
    [6, 7], [7, 8], [8, 9], [9, 10], [10, 11],
  ];
  archPairs.forEach(([aIdx, bIdx]) => {
    const a = pillarCoords[aIdx];
    const b = pillarCoords[bIdx];
    const span = Math.abs(b.x - a.x);
    const arch = createGothicIceArch(THREE, tracker, span, span * 0.34, archIceMat);
    arch.position.set((a.x + b.x) * 0.5, Math.min(a.h, b.h) + 0.95, (a.z + b.z) * 0.5);
    group.add(arch);
  });

  // 前后纵深飞扶拱肋（连接前排与后排对应柱顶）
  for (let i = 0; i < 6; i++) {
    const f = pillarCoords[i];
    const b = pillarCoords[i + 6];
    const dz = Math.abs(f.z - b.z);
    const dx = b.x - f.x;
    const span = Math.hypot(dx, dz);
    const depthArch = createGothicIceArch(THREE, tracker, span, 2.35, archIceMat);
    depthArch.position.set((f.x + b.x) * 0.5, f.h + 0.95, (f.z + b.z) * 0.5);
    depthArch.rotation.y = Math.atan2(dx, dz) + Math.PI * 0.5;
    group.add(depthArch);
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
      pl.coreMat.opacity = Math.min(1.0, 0.42 + glow * 0.48);
      pl.haloMat.color.copy(pl.coreMat.color);
      pl.haloMat.opacity = Math.min(0.92, 0.24 + glow * 0.36);
      pl.iceBodyMat.emissive.copy(pl.coreMat.color);
      pl.iceBodyMat.emissiveIntensity = 0.22 + wave * 0.95 + state.symphonyBoost * 0.22;
      pl.reflCylMat.color.copy(pl.coreMat.color);
      pl.reflCylMat.opacity = Math.min(0.45, 0.12 + wave * 0.25);
      // 柱脚晶簇同步响应极光交响光浪
      for (let c = 0; c < pl.clusterMats.length; c++) {
        pl.clusterMats[c].emissive.copy(pl.coreMat.color);
        pl.clusterMats[c].emissiveIntensity = 0.45 + wave * 1.1 + state.symphonyBoost * 0.35;
      }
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
      pk.peakMat.emissiveIntensity = 0.42 + pWave * 1.25 + state.symphonyBoost * 0.35 + flash * 0.7;
      pk.ridgeMat.color.copy(pk.peakMat.emissive);
      pk.ridgeMat.opacity = Math.min(0.95, 0.42 + pWave * 0.52);
      pk.reflMat.color.copy(pk.peakMat.emissive);
      pk.reflMat.opacity = Math.min(0.62, 0.28 + pWave * 0.3);
      pk.haloMat.color.copy(pk.peakMat.emissive);
      pk.haloMat.opacity = Math.min(0.92, 0.32 + pWave * 0.55 + state.symphonyBoost * 0.2);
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
    auroraOrbHaloMat.opacity = Math.min(0.98, 0.58 + state.symphonyBoost * 0.38);
    throneShaft.setState(state.curColorA.getHex(), 0.14 + state.symphonyBoost * 0.16 + night * 0.06, elapsed);
    throneReflMat.color.copy(state.curColorA);
    throneReflMat.opacity = 0.22 + state.symphonyBoost * 0.24;
    throneLight.color.copy(state.curColorA);
    throneLight.intensity = 2.8 + state.symphonyBoost * 3.2 + Math.sin(elapsed * 2.2) * 0.25;

    // 高空双冰晶星环吊灯随时间流速旋动与极光共振
    chandelierLeft.group.rotation.y = simT * 0.28;
    chandelierLeft.group.rotation.z = Math.sin(simT * 0.45) * 0.03;
    chandelierLeft.iceRingMat.emissive.copy(state.curColorA);
    chandelierLeft.haloMat.color.copy(state.curColorA);
    chandelierLeft.haloMat.opacity = 0.48 + state.symphonyBoost * 0.3;

    chandelierRight.group.rotation.y = -simT * 0.28;
    chandelierRight.group.rotation.z = -Math.sin(simT * 0.45 + 1.2) * 0.03;
    chandelierRight.iceRingMat.emissive.copy(state.curColorB);
    chandelierRight.haloMat.color.copy(state.curColorB);
    chandelierRight.haloMat.opacity = 0.48 + state.symphonyBoost * 0.3;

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
})(window);
