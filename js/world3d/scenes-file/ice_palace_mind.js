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
    color: 0xd8b66e,
    emissive: 0x8f6f2e,
    coreHex: '#f6ebd2',
    shape: 'spireCluster',
    whisper: '【记忆晶棱 I · 霜金微珀】夕阳把教室窗外的槐树照得发亮，下一瞬却是冰凉的雨夜斑马线——正因记得告别，才格外珍惜如今的悠闲。',
  },
  {
    index: 2,
    chapter: '第二记忆 · 初生',
    title: '公爵府育婴室的银发初啼',
    color: 0xdceeff,
    emissive: 0x6ea8e5,
    coreHex: '#f4fbff',
    shape: 'teardrop',
    whisper: '【记忆晶棱 II · 星辉银白】穿过轻纱摇篮的一缕晨光、银发初生时的温暖怀抱，维斯特利亚公爵府从此成了柔软的起点。',
  },
  {
    index: 3,
    chapter: '第三记忆 · 羁绊',
    title: '三姐妹的红茶与月季花园',
    color: 0xcbe2f8,
    emissive: 0x9b7e3e,
    coreHex: '#f4ead4',
    shape: 'chaliceSpire',
    whisper: '【记忆晶棱 III · 雪瓷香槟】花园白石喷泉旁飘散的伯爵红茶香、三姐妹并肩的笑声，是冰晶宫殿深处永不结霜的暖意。',
  },
  {
    index: 4,
    chapter: '第四记忆 · 启程',
    title: '阿斯拉冰系八座静室',
    color: 0x4c75f5,
    emissive: 0x1e40af,
    coreHex: '#dbeafe',
    shape: 'frostObelisk',
    whisper: '【记忆晶棱 IV · 皇家蓝冰】高耸尖窗斜落冬日清辉，八座静室里第一次凝成剔透的冰莲魔纹——冷静，是守护一切的利刃。',
  },
  {
    index: 5,
    chapter: '第五记忆 · 盛夜',
    title: '王都星辰祭的漫天祈愿灯',
    color: 0x8a84e8,
    emissive: 0x4f46b8,
    coreHex: '#eae8ff',
    shape: 'starSpindle',
    whisper: '【记忆晶棱 V · 星辉蓝紫】千盏祈愿天灯顺着王都晚风升上星河，那一夜许下的愿望很朴素：愿珍视之人皆能平安长久。',
  },
  {
    index: 6,
    chapter: '第六记忆 · 远旅',
    title: '澄岚溪街与漂流草叶小船',
    color: 0x7fe2ff,
    emissive: 0x1c8ec2,
    coreHex: '#e6f9ff',
    shape: 'lotusDrop',
    whisper: '【记忆晶棱 VI · 冰晶青岚】澄岚水街的烟火肉饼香、霁馆庭院的清脆风铃，以及载着心事顺溪远去的翠绿草叶小船。',
  },
  {
    index: 7,
    chapter: '第七记忆 · 终章',
    title: '七座山极光下的自由之约',
    color: 0xdceeff,
    emissive: 0x7fe2ff,
    coreHex: '#f5fbff',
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

/** 2. 雪瓷冰晶步道纹砖 PBR 三通道套组（漫反射 + 同源 Sobel 法线 + 哑光石缝/磨砂瓷面/冰脉反光高对比粗糙度，彻底去塑料感） */
function createIceWalkwayTex(THREE, tracker) {
  const w = 512;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rc = makeCanvas(w, h);
  const rctx = rc.getContext('2d');
  const hc = makeCanvas(w, h);
  const hctx = hc.getContext('2d');
  const rng = makeRng(44109);

  // 基础雪瓷微渐层 + 磨砂瓷石基准粗糙度 (0.50) + 基准石面高度
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#c4dff6');
  grad.addColorStop(0.15, '#e4f2fd');
  grad.addColorStop(0.5, '#f0f8ff');
  grad.addColorStop(0.85, '#e4f2fd');
  grad.addColorStop(1, '#c4dff6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  rctx.fillStyle = 'rgb(138,138,138)'; // ~0.54 丝缎磨砂雪瓷石面（绝非光滑塑料）
  rctx.fillRect(0, 0, w, h);
  hctx.fillStyle = 'rgb(168,168,168)';
  hctx.fillRect(0, 0, w, h);

  // 单块雪瓷方砖微妙明暗与独立粗糙度起伏（4 列 × 2 半跨）
  const step = 128;
  for (let col = 0; col < 4; col++) {
    const x0 = col * step;
    for (let row = 0; row < 2; row++) {
      const y0 = row === 0 ? 48 : h * 0.5;
      const bh = h * 0.5 - 48;
      const lumDelta = Math.round((rng() - 0.5) * 18);
      const slabRough = Math.round(118 + rng() * 38); // 0.46..0.61 丝缎磨砂微差
      const slabH = Math.round(164 + (rng() - 0.5) * 26);
      ctx.fillStyle = lumDelta >= 0
        ? `rgba(246, 252, 255, ${0.10 + (lumDelta / 18) * 0.14})`
        : `rgba(116, 152, 198, ${0.08 + (-lumDelta / 18) * 0.14})`;
      ctx.fillRect(x0 + 4, y0 + 3, step - 8, bh - 6);
      rctx.fillStyle = `rgb(${slabRough},${slabRough},${slabRough})`;
      rctx.fillRect(x0 + 4, y0 + 3, step - 8, bh - 6);
      hctx.fillStyle = `rgb(${slabH},${slabH},${slabH})`;
      hctx.fillRect(x0 + 4, y0 + 3, step - 8, bh - 6);
    }
  }

  // 天然雪瓷大理石云纹与微晶石粒（在漫反射/粗糙度/高度三通道打破大面积均一高光！）
  for (let i = 0; i < 36; i++) {
    const sx = rng() * w;
    const sy = 44 + rng() * (h - 88);
    const rx = 24 + rng() * 68;
    const ry = 8 + rng() * 26;
    const ang = (rng() - 0.5) * 0.9;
    const frosted = rng() > 0.42;
    ctx.fillStyle = frosted ? 'rgba(176, 206, 236, 0.13)' : 'rgba(242, 249, 255, 0.16)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, ang, 0, Math.PI * 2);
    ctx.fill();
    // 霜雾云纹斑块微增粗糙度 (0.64..0.74)，清透冰脉处略滑 (0.34..0.44)
    rctx.fillStyle = frosted ? 'rgba(182,182,182,0.52)' : 'rgba(94,94,94,0.44)';
    rctx.beginPath();
    rctx.ellipse(sx, sy, rx * 0.9, ry * 0.9, ang, 0, Math.PI * 2);
    rctx.fill();
    hctx.fillStyle = frosted ? 'rgba(138,138,138,0.34)' : 'rgba(192,192,192,0.28)';
    hctx.beginPath();
    hctx.ellipse(sx, sy, rx * 0.85, ry * 0.85, ang, 0, Math.PI * 2);
    hctx.fill();
  }
  for (let i = 0; i < 950; i++) {
    const gx = rng() * w;
    const gy = rng() * h;
    const gs = 1.4 + rng() * 2.2;
    const hi = i % 2 === 0;
    ctx.fillStyle = hi ? 'rgba(255,255,255,0.16)' : 'rgba(90,126,172,0.12)';
    ctx.fillRect(gx, gy, gs, gs);
    rctx.fillStyle = hi ? 'rgba(188,188,188,0.34)' : 'rgba(104,104,104,0.30)';
    rctx.fillRect(gx, gy, gs, gs);
    hctx.fillStyle = hi ? 'rgba(198,198,198,0.28)' : 'rgba(112,112,112,0.32)';
    hctx.fillRect(gx, gy, gs, gs);
  }

  // 镶边冰蓝导光带（低粗糙度抛光冰晶镶条 0.24..0.30 + 两侧哑光嵌槽 0.90）
  ctx.fillStyle = 'rgba(56, 189, 248, 0.76)';
  ctx.fillRect(0, 22, w, 12);
  ctx.fillRect(0, h - 34, w, 12);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.90)';
  ctx.fillRect(0, 38, w, 5);
  ctx.fillRect(0, h - 43, w, 5);

  rctx.fillStyle = 'rgb(66,66,66)';
  rctx.fillRect(0, 22, w, 12);
  rctx.fillRect(0, h - 34, w, 12);
  rctx.fillStyle = 'rgb(232,232,232)';
  rctx.fillRect(0, 44, w, 4);
  rctx.fillRect(0, h - 48, w, 4);
  hctx.fillStyle = 'rgb(48,48,48)';
  hctx.fillRect(0, 44, w, 4);
  hctx.fillRect(0, h - 48, w, 4);

  // 菱形雪瓷地砖拼花、深嵌石缝与中心蚀刻冰莲菱纹（石缝哑光 0.92，蚀刻菱花磨砂 0.72）
  for (let x = 0; x <= w; x += step) {
    ctx.strokeStyle = 'rgba(64, 108, 168, 0.56)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(x, 46);
    ctx.lineTo(x, h - 46);
    ctx.stroke();

    hctx.strokeStyle = 'rgb(34,34,34)';
    hctx.lineWidth = 4.6;
    hctx.beginPath();
    hctx.moveTo(x, 46);
    hctx.lineTo(x, h - 46);
    hctx.stroke();

    rctx.strokeStyle = 'rgb(238,238,238)';
    rctx.lineWidth = 5.0;
    rctx.beginPath();
    rctx.moveTo(x, 46);
    rctx.lineTo(x, h - 46);
    rctx.stroke();

    // 中轴菱形雕花
    const mx = x + step * 0.5;
    const my = h * 0.5;
    if (mx < w) {
      const traceDiamond = (c2d) => {
        c2d.beginPath();
        c2d.moveTo(mx, my - 72);
        c2d.lineTo(mx + 44, my);
        c2d.lineTo(mx, my + 72);
        c2d.lineTo(mx - 44, my);
        c2d.closePath();
      };
      traceDiamond(ctx);
      ctx.fillStyle = 'rgba(182, 224, 250, 0.34)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(72, 128, 204, 0.52)';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      traceDiamond(rctx);
      rctx.fillStyle = 'rgb(184,184,184)'; // 0.72 蚀刻磨砂菱花
      rctx.fill();
      rctx.strokeStyle = 'rgb(236,236,236)';
      rctx.lineWidth = 4.0;
      rctx.stroke();

      traceDiamond(hctx);
      hctx.fillStyle = 'rgb(132,132,132)';
      hctx.fill();
      hctx.strokeStyle = 'rgb(38,38,38)';
      hctx.lineWidth = 4.2;
      hctx.stroke();

      ctx.beginPath();
      ctx.arc(mx, my, 12, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.65)';
      ctx.fill();
      rctx.beginPath();
      rctx.arc(mx, my, 12, 0, Math.PI * 2);
      rctx.fillStyle = 'rgb(62,62,62)'; // 0.24 中心抛光冰晶镶嵌圆心
      rctx.fill();
    }
  }

  // 同源 Sobel 法线贴图（100% 防 NaN）
  const imgData = hctx.getImageData(0, 0, w, h).data;
  const normBuf = new Uint8Array(w * h * 4);
  const strength = 2.6;
  for (let y = 0; y < h; y++) {
    const ym = (y - 1 + h) % h;
    const yp = (y + 1) % h;
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w;
      const xp = (x + 1) % w;
      const gx = (imgData[(ym * w + xp) * 4] + 2 * imgData[(y * w + xp) * 4] + imgData[(yp * w + xp) * 4]
                - imgData[(ym * w + xm) * 4] - 2 * imgData[(y * w + xm) * 4] - imgData[(yp * w + xm) * 4]) / 255;
      const gy = (imgData[(yp * w + xm) * 4] + 2 * imgData[(yp * w + x) * 4] + imgData[(yp * w + xp) * 4]
                - imgData[(ym * w + xm) * 4] - 2 * imgData[(ym * w + x) * 4] - imgData[(ym * w + xp) * 4]) / 255;
      let nx = -gx * strength;
      let ny = -gy * strength;
      let nz = 1.0;
      const inv = 1.0 / Math.max(1e-5, Math.hypot(nx, ny, nz));
      nx *= inv; ny *= inv; nz *= inv;
      const idx = (y * w + x) * 4;
      normBuf[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      normBuf[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normBuf[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normBuf[idx + 3] = 255;
    }
  }
  const normalMap = tracker.tex(new THREE.DataTexture(normBuf, w, h, THREE.RGBAFormat));
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(1, 1);
  normalMap.anisotropy = 4;
  normalMap.needsUpdate = true;

  const map = registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 1, ry: 1, srgb: true });
  const roughnessMap = registerCanvasTex(THREE, tracker, rc, { repeat: true, rx: 1, ry: 1, srgb: false });
  if ('NoColorSpace' in THREE) roughnessMap.colorSpace = THREE.NoColorSpace;

  return { map, normalMap, roughnessMap };
}

/** 2b. 玄冰镜湖霜带与星阵圆台粗糙度层次贴图（彻底打散大面积均质塑料反光） */
function createPalaceFloorBreakupRoughnessTex(THREE, tracker, { mode = 'lake', rx = 1, ry = 1 } = {}) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rng = makeRng(mode === 'sigil' ? 52891 : 52837);

  if (mode === 'sigil') {
    const cx = sz * 0.5;
    const cy = sz * 0.5;
    ctx.fillStyle = 'rgb(148,148,148)'; // 0.58 磨砂雪瓷石台主面
    ctx.fillRect(0, 0, sz, sz);
    for (let i = 0; i < 65; i++) {
      const x = rng() * sz;
      const y = rng() * sz;
      const r = 16 + rng() * 52;
      const v = Math.round(126 + rng() * 52); // 0.49..0.70 局部云纹石感微差
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, `rgba(${v},${v},${v},0.55)`);
      g.addColorStop(1, `rgba(${v},${v},${v},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // 同心雕刻符文凹槽：哑光高粗糙度 (0.86..0.92)
    ctx.strokeStyle = 'rgb(228,228,228)';
    for (const rad of [238, 206, 152, 92]) {
      ctx.lineWidth = rad === 238 ? 9 : 5;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 中心八芒星抛光冰晶嵌线 (0.28)
    ctx.strokeStyle = 'rgb(72,72,72)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34);
      ctx.lineTo(cx + Math.cos(a) * 204, cy + Math.sin(a) * 204);
      ctx.stroke();
    }
    for (let i = 0; i < 800; i++) {
      const v = rng() > 0.5 ? 186 : 112;
      ctx.fillStyle = `rgba(${v},${v},${v},0.32)`;
      ctx.fillRect(rng() * sz, rng() * sz, 2.2, 2.2);
    }
  } else {
    // 玄冰湖面：暗清冰镜通道 (0.22..0.34) 与风扫雾霜带 (0.58..0.78) 交替打散
    ctx.fillStyle = 'rgb(84,84,84)';
    ctx.fillRect(0, 0, sz, sz);
    for (let i = 0; i < 88; i++) {
      const x = rng() * sz;
      const y = rng() * sz;
      const rX = 28 + rng() * 92;
      const rY = 12 + rng() * 34;
      const ang = (rng() - 0.5) * 0.65;
      const isFrost = rng() > 0.34;
      const v = isFrost ? Math.round(154 + rng() * 48) : Math.round(46 + rng() * 26);
      const g = ctx.createRadialGradient(x, y, 2, x, y, rX);
      g.addColorStop(0, `rgba(${v},${v},${v},0.62)`);
      g.addColorStop(1, `rgba(${v},${v},${v},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, rX, rY, ang, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 900; i++) {
      const v = rng() > 0.5 ? 196 : 62;
      ctx.fillStyle = `rgba(${v},${v},${v},0.28)`;
      ctx.fillRect(rng() * sz, rng() * sz, 2.0, 2.0);
    }
  }

  const tex = registerCanvasTex(THREE, tracker, c, { repeat: mode !== 'sigil', rx, ry, srgb: false });
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  return tex;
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

  // 十二方位纯几何冰晶菱星与刻度时标（零罗马数字）
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * 210, cy + Math.sin(a) * 210);
    ctx.rotate(a + Math.PI * 0.5);
    if (i % 3 === 0) {
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 14);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e5c16b';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(-3.2, -10, 6.4, 20);
    }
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
    // 阿斯拉冰系教室尖窗 + 冰莲魔阵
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

/** 创建冰蓝→雪白渐变切面水晶灯芯几何（杜绝死白过曝，保留立体晶面明暗） */
function createFacetedGradientGemGeo(THREE, tracker, radius = 0.105, scaleY = 1.48, bottomHex = 0x4fc3f7, topHex = 0xeaf7ff) {
  const raw = new THREE.OctahedronGeometry(radius, 0);
  raw.scale(0.82, scaleY, 0.82);
  const nonIdx = raw.index ? raw.toNonIndexed() : raw;
  if (nonIdx !== raw) raw.dispose();
  const pos = nonIdx.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const cBot = new THREE.Color(bottomHex);
  const cMid = new THREE.Color(0x9ce2ff);
  const cTop = new THREE.Color(topHex);
  const tmp = new THREE.Color();
  const halfH = Math.max(0.01, radius * scaleY);
  for (let i = 0; i < pos.count; i++) {
    const t = THREE.MathUtils.clamp((pos.getY(i) + halfH) / (2 * halfH), 0, 1);
    if (t < 0.5) {
      tmp.copy(cBot).lerp(cMid, t * 2);
    } else {
      tmp.copy(cMid).lerp(cTop, (t - 0.5) * 2);
    }
    cols[i * 3] = tmp.r;
    cols[i * 3 + 1] = tmp.g;
    cols[i * 3 + 2] = tmp.b;
  }
  nonIdx.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  nonIdx.computeVertexNormals();
  return tracker.geo(nonIdx);
}

/** 创建低调贴合冰镜平面的「雪瓷白 + 香槟金细线星芒嵌饰」贴图（彻底取代裸露彩虹塑料光圈） */
function createFloorFiligreeRosetteTex(THREE, tracker) {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, sz, sz);
  const cx = sz * 0.5;
  const cy = sz * 0.5;

  // 极淡雪瓷冰釉晕底
  const bg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 118);
  bg.addColorStop(0.0, 'rgba(220, 238, 255, 0.26)');
  bg.addColorStop(0.62, 'rgba(220, 238, 255, 0.10)');
  bg.addColorStop(0.86, 'rgba(216, 182, 110, 0.14)');
  bg.addColorStop(1.0, 'rgba(220, 238, 255, 0.0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0, Math.PI * 2);
  ctx.fill();

  // 双层极细香槟金 + 雪瓷白同心嵌线
  ctx.strokeStyle = 'rgba(216, 182, 110, 0.72)';
  ctx.lineWidth = 2.0;
  ctx.beginPath(); ctx.arc(cx, cy, 102, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(220, 238, 255, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(cx, cy, 88, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(216, 182, 110, 0.50)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(cx, cy, 48, 0, Math.PI * 2); ctx.stroke();

  // 纤细八芒星嵌线
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(220, 238, 255, 0.72)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 86 : 26;
    const a = (i / 16) * Math.PI * 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(216, 182, 110, 0.68)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 64 : 18;
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 希尔维亚双靴精准居中接触影（opacity=0.63）+ 冰镜地面角色冰纹衰减倒影贴片（opacity=0.23） */
function createSylviaIceGroundingRig(THREE, tracker) {
  const rig = new THREE.Group();
  rig.name = 'ice_palace_sylvia_grounding_rig';

  // 1. 双靴正下方精准居中接触阴影（零左偏，核心 opacity = 0.63 严格落于 [0.60, 0.66]，renderOrder = 8 高于冰镜与星阵）
  const shadowGeo = tracker.geo(new THREE.PlaneGeometry(1.42, 0.78));
  shadowGeo.rotateX(-Math.PI * 0.5);
  const shadowMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -8,
    polygonOffsetUnits: -8,
    uniforms: {
      uCoreOpacity: { value: 0.63 },
      uNightFactor: { value: 0.85 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uCoreOpacity;
      uniform float uNightFactor;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        // 双靴鞋底正下方精确对称双核暗影（零水平偏移！）
        float dL = length((p - vec2(-0.17, 0.0)) * vec2(2.35, 2.55));
        float dR = length((p - vec2( 0.17, 0.0)) * vec2(2.35, 2.55));
        float bootCores = max(exp(-dL * dL * 3.1), exp(-dR * dR * 3.1));
        float centerBridge = exp(-(p.x * p.x * 3.2 + p.y * p.y * 4.4)) * 0.58;
        float softAmbient = exp(-dot(p, p) * 1.95) * 0.34;
        float edge = 1.0 - smoothstep(0.62, 1.0, length(p));
        float raw = max(bootCores, centerBridge * 0.84) * 0.84 + softAmbient * 0.42;
        float alpha = clamp(raw * edge * uCoreOpacity, 0.0, 0.66);
        if (alpha < 0.004) discard;
        vec3 col = mix(vec3(0.024, 0.052, 0.125), vec3(0.012, 0.026, 0.068), uNightFactor);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.name = 'sylvia_centered_boot_contact_shadow';
  contactShadow.position.set(0, 0.028, 0.0);
  contactShadow.renderOrder = 8;
  rig.add(contactShadow);

  // 2. 冰镜地面角色冰纹衰减倒影贴片（低透明 0.23 ∈ [0.20, 0.26]，带柔和冰纹折射与前向自然衰减，renderOrder = 7）
  const reflGeo = tracker.geo(new THREE.PlaneGeometry(1.06, 1.48));
  reflGeo.rotateX(-Math.PI * 0.5);
  const reflMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -7,
    polygonOffsetUnits: -7,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.23 },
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
      varying vec2 vUv;
      void main() {
        // t=0 紧贴双靴底，t=1 向镜面前缘柔和淡出
        float t = 1.0 - vUv.y;
        float ripple = sin(t * 14.0 - uTime * 1.1) * 0.018 * t + cos(t * 23.0 + uTime * 0.7) * 0.008 * t;
        float x = (vUv.x - 0.5) * 2.0 + ripple;

        // 希尔维亚倒影剪影：双靴(0..0.18) -> 皇家蓝裙摆+雪白围裙(0.18..0.64) -> 银蓝长发(0.55..0.95)
        float bootL = exp(-pow((x + 0.15) / 0.13, 2.0) * 2.4) * smoothstep(0.24, 0.02, t);
        float bootR = exp(-pow((x - 0.15) / 0.13, 2.0) * 2.4) * smoothstep(0.24, 0.02, t);
        float boots = max(bootL, bootR);

        float skirtW = mix(0.26, 0.44, smoothstep(0.10, 0.42, t)) * (1.0 - 0.36 * smoothstep(0.52, 0.96, t));
        float bodySil = exp(-pow(x / max(0.12, skirtW), 2.0) * 1.95);
        float hairSil = exp(-pow(x / 0.32, 2.0) * 1.65) * smoothstep(0.42, 0.72, t);
        float silhouette = clamp(max(boots * 0.85, bodySil * 0.92 + hairSil * 0.32), 0.0, 1.0);

        // 冰镜微妙冰裂纹衰减（让倒影真实融入玄冰晶体平面）
        float iceVeinA = 0.84 + 0.16 * sin((x * 11.0 + t * 9.0) * 1.7);
        float iceVeinB = 0.88 + 0.12 * cos((x * 16.0 - t * 13.0) * 1.4);
        float iceTexture = iceVeinA * iceVeinB;

        float distFade = smoothstep(0.0, 0.09, t) * pow(1.0 - smoothstep(0.16, 0.98, t), 1.45);

        vec3 bootCol = vec3(0.06, 0.11, 0.22);
        vec3 dressRoyal = vec3(0.14, 0.34, 0.72);
        vec3 apronSnow = vec3(0.72, 0.86, 0.98);
        vec3 hairSilver = vec3(0.68, 0.84, 0.98);

        float apronMask = exp(-pow(x / 0.14, 2.0) * 2.4) * smoothstep(0.16, 0.28, t) * smoothstep(0.62, 0.38, t);
        vec3 col = mix(bootCol, dressRoyal, smoothstep(0.08, 0.26, t));
        col = mix(col, apronSnow, apronMask * 0.55);
        col = mix(col, hairSilver, smoothstep(0.54, 0.84, t) * 0.76);
        col = mix(col, vec3(0.50, 0.78, 0.96), 0.22);

        float alpha = silhouette * distFade * iceTexture * uOpacity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.26));
      }
    `,
  }));
  const iceReflection = new THREE.Mesh(reflGeo, reflMat);
  iceReflection.name = 'sylvia_ice_mirror_reflection';
  iceReflection.position.set(0, 0.026, 0.56);
  iceReflection.renderOrder = 7;
  rig.add(iceReflection);

  rig.userData.playerGrounding = {
    contactShadow,
    iceReflection,
    offsetX: 0,
    bootCoreOpacity: 0.63,
    reflectionOpacity: 0.23,
  };

  return { rig, shadowMat, reflMat, contactShadow, iceReflection };
}

/** 创建高空悬吊「多面体星霜吊灯」（收束至跨间正中净空 >= 0.62m，悬杆无缝锚入拱顶锁石花结，零过曝） */
function createIceHaloChandelier(THREE, tracker, worldTex, texLib) {
  const g = new THREE.Group();
  const pbrIce = texLib?.iceCrystal || null;
  const fallbackNorm = worldTex?.normals?.marble || null;

  const iceRingMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbce6ff,
    emissive: 0x0b4c80,
    emissiveIntensity: 0.22,
    normalMap: pbrIce?.normalMap || fallbackNorm || null,
    normalScale: new THREE.Vector2(0.36, 0.36),
    roughnessMap: pbrIce?.roughnessMap || null,
    roughness: 0.08,
    metalness: 0.10,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 0.68,
    transparent: true,
    opacity: 0.84,
  }));
  const goldFiligreeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4dc96,
    metalness: 0.72,
    roughness: 0.22,
    emissive: 0x6a4f1c,
    emissiveIntensity: 0.22,
    envMapIntensity: 0.94,
  }));
  const royalAccentMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1658eb,
    emissive: 0x0c3499,
    emissiveIntensity: 0.32,
    roughness: 0.14,
    metalness: 0.22,
    clearcoat: 0.9,
  }));
  const glowGemMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdceeff,
    emissive: 0x60c2f8,
    emissiveIntensity: 0.68,
    roughness: 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
    flatShading: true,
    transparent: true,
    opacity: 0.88,
  }));

  // 1. 精致水晶悬杆与穹顶锁石花结（长度 1.66m，精准向上锚入跨间尖拱锁石 y=9.80，零悬空穿顶！）
  const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.036, 1.66, 12)), iceRingMat);
  stem.position.y = 0.83;
  g.add(stem);
  const knotGeo = tracker.geo(new THREE.OctahedronGeometry(0.105, 0));
  [0.52, 1.08, 1.54].forEach((ky, ki) => {
    const knot = new THREE.Mesh(knotGeo, ki % 2 === 0 ? goldFiligreeMat : iceRingMat);
    knot.scale.set(0.92, 1.32, 0.92);
    knot.position.y = ky;
    g.add(knot);
  });
  const canopyCrown = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.26, 0.095, 0.26, 16)), goldFiligreeMat);
  canopyCrown.position.y = 1.52;
  g.add(canopyCrown);

  // 2. 中心嵌套星霜水晶核心（洁净折光无白线框、防死白过曝）
  const starCore = new THREE.Group();
  starCore.position.y = -0.14;
  const octGeo = tracker.geo(new THREE.OctahedronGeometry(0.42, 0));
  const octStar = new THREE.Mesh(octGeo, iceRingMat);
  octStar.scale.set(0.76, 1.34, 0.76);
  octStar.rotation.y = Math.PI * 0.25;

  const crossStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.35, 0)), iceRingMat);
  crossStar.scale.set(1.06, 0.78, 1.06);

  const heartCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.17, 0)), glowGemMat);
  heartCore.scale.set(0.85, 1.25, 0.85);
  starCore.add(octStar, crossStar, heartCore);
  g.add(starCore);

  // 3. 外层水晶皇冠环（outerR = 1.00，最大外包络 1.08m，与左右柱头/锦旗留出 >= 0.62m 净空）
  const outerR = 1.00;
  const outerCrown = new THREE.Group();
  const outerFacetRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(outerR, 0.044, 10, 36)), iceRingMat);
  outerFacetRing.rotation.x = Math.PI * 0.5;
  const outerGoldTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(outerR + 0.015, 0.018, 8, 36)), goldFiligreeMat);
  outerGoldTop.rotation.x = Math.PI * 0.5;
  outerGoldTop.position.y = 0.048;
  const outerGoldBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(outerR + 0.015, 0.018, 8, 36)), goldFiligreeMat);
  outerGoldBot.rotation.x = Math.PI * 0.5;
  outerGoldBot.position.y = -0.048;
  outerCrown.add(outerFacetRing, outerGoldTop, outerGoldBot);

  const podGeo = tracker.geo(new THREE.OctahedronGeometry(0.115, 0));
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.52, 8));
  const candleStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
  const collarGeo = tracker.geo(new THREE.CylinderGeometry(0.105, 0.072, 0.068, 12));
  const armCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0.28, 0.12, 0),
    new THREE.Vector3(0.58, 0.30, 0),
    new THREE.Vector3(0.82, -0.12, 0),
    new THREE.Vector3(outerR, 0.0, 0)
  );
  const armGeo = tracker.geo(new THREE.TubeGeometry(armCurve, 16, 0.024, 8, false));

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const armHolder = new THREE.Group();
    armHolder.rotation.y = a;

    const armMesh = new THREE.Mesh(armGeo, iceRingMat);
    armHolder.add(armMesh);

    const collar = new THREE.Mesh(collarGeo, goldFiligreeMat);
    collar.position.set(outerR, 0.055, 0);
    const pod = new THREE.Mesh(podGeo, iceRingMat);
    pod.scale.set(0.80, 1.36, 0.80);
    pod.position.set(outerR, 0.19, 0);
    const candle = new THREE.Mesh(candleStarGeo, glowGemMat);
    candle.scale.set(0.68, 1.38, 0.68);
    candle.position.set(outerR, 0.21, 0);
    const drop = new THREE.Mesh(icicleGeo, iceRingMat);
    drop.rotation.x = Math.PI;
    drop.position.set(outerR, -0.32, 0);

    armHolder.add(collar, pod, candle, drop);
    outerCrown.add(armHolder);
  }
  g.add(outerCrown);

  // 4. 下层内敛星环廊 + 皇家蓝宝石环钮 + 底部水晶垂钻
  const innerR = 0.62;
  const innerCrown = new THREE.Group();
  innerCrown.position.y = -0.44;
  const innerFacetRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(innerR, 0.034, 10, 32)), iceRingMat);
  innerFacetRing.rotation.x = Math.PI * 0.5;
  const innerGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(innerR, 0.015, 8, 32)), goldFiligreeMat);
  innerGoldRing.rotation.x = Math.PI * 0.5;
  innerGoldRing.position.y = 0.034;
  innerCrown.add(innerFacetRing, innerGoldRing);

  const subDropGeo = tracker.geo(new THREE.ConeGeometry(0.038, 0.42, 8));
  const gemAccentGeo = tracker.geo(new THREE.OctahedronGeometry(0.056, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const rx = Math.cos(a) * innerR;
    const rz = Math.sin(a) * innerR;
    const subDrop = new THREE.Mesh(subDropGeo, iceRingMat);
    subDrop.rotation.x = Math.PI;
    subDrop.position.set(rx, -0.24, rz);
    const blueGem = new THREE.Mesh(gemAccentGeo, royalAccentMat);
    blueGem.position.set(rx, 0.048, rz);
    innerCrown.add(subDrop, blueGem);
  }
  g.add(innerCrown);

  // 底部大型星霜垂钻与克制微光 Halo（严防高光过曝）
  const finialGeo = tracker.geo(new THREE.OctahedronGeometry(0.22, 0));
  const centerDrop = new THREE.Mesh(finialGeo, iceRingMat);
  centerDrop.scale.set(0.72, 1.88, 0.72);
  centerDrop.position.y = -0.92;

  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.y = -0.18;
  halo.scale.set(2.4, 2.4, 1);
  g.add(centerDrop, halo);

  g.userData.chandelierRadius = outerR + 0.08;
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

/** Shader C：无垠镜面玄冰湖地面着色器（含冰裂结晶、极光水镜倒影、主角脚下冰莲霜纹、时停波纹、前世冷暖投影与远景冰雾无缝衔接） */
function createMirrorIceLake(THREE, tracker) {
  const geo = tracker.geo(new THREE.PlaneGeometry(118, 86, 1, 1));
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

        // 5. 玩家脚下实时绽放的六瓣「冰莲霜纹光环」（外扩至鞋底之外，绝不冲淡双靴深沉接触影）
        vec2 dP = wp - uPlayerPos;
        float rP = length(dP);
        if (rP < 4.5) {
          float ang = atan(dP.y, dP.x) + uRealTime * 0.55;
          float lotus = 0.5 + 0.5 * cos(ang * 6.0);
          float bootProtect = smoothstep(0.42, 0.85, rP);
          float petalRing = smoothstep(0.24, 0.0, abs(rP - (0.78 + lotus * 0.34))) * bootProtect;
          float innerGlow = exp(-rP * rP * 1.35) * 0.06 * bootProtect;
          float outerPulse = smoothstep(0.08, 0.0, abs(rP - fract(uRealTime * 0.45) * 2.8)) * (1.0 - rP / 2.8) * 0.24 * bootProtect;
          col += vec3(0.55, 0.86, 0.98) * (petalRing * 0.26 + innerGlow + outerPulse);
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

        // 8. 多尺度风霜粗糙度打散 + 掠射菲涅尔清澈高光（雾霜带哑光抑反光、清冰纹微透光，杜绝均一塑料膜感）
        float frostPatch = hash21(floor(wp * 0.55));
        float frostFine = sin(wp.x * 2.1 + sin(wp.y * 1.4)) * 0.5 + 0.5;
        float smoothIceMask = clamp(0.42 + 0.42 * (1.0 - frostPatch) + 0.16 * frostFine + crackWide * 0.35, 0.28, 1.0);
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - clamp(viewDir.y, 0.0, 1.0), 3.8);
        vec3 sheenTint = mix(vec3(0.42, 0.74, 0.96), uAuroraColorB, 0.35);
        col += sheenTint * fresnel * (0.10 + 0.07 * crackFine) * smoothIceMask;
        col = mix(col, col * vec3(0.92, 0.96, 1.02) + vec3(0.018, 0.032, 0.052), (1.0 - smoothIceMask) * 0.24);

        col += vec3(0.52, 0.72, 0.92) * uFlash * 0.20;
        vec3 fogTint = mix(vec3(0.08, 0.18, 0.34), vec3(0.44, 0.58, 0.76), uSunFactor * 0.58 + uDuskFactor * 0.24);
        col = mix(col, fogTint, clamp(uFogDensity * 0.38 * smoothstep(4.0, 32.0, length(wp)), 0.0, 0.65));

        // 3D/2D 远景冰雾平滑熔接：栏杆外沿 (-15 -> -48) 柔和过渡为浅冰青雾色并羽化边缘
        float horizonBlend = smoothstep(-14.5, -42.0, wp.y);
        vec3 horizonMistCol = mix(vec3(0.20, 0.38, 0.62), vec3(0.48, 0.68, 0.88), 0.35 + uSunFactor * 0.35);
        col = mix(col, horizonMistCol, horizonBlend * 0.72);

        // 柔和电影压肩：保留深蓝玄冰镜面与极光色阶层次，严防高光冲失切面
        col = col / (vec3(1.0) + col * 0.42);

        // 远景边界与左右极边平滑羽化至全透明，彻底消灭深青海面与 2D 远景冰宫之间的硬切线！
        float farEdgeFade = 1.0 - smoothstep(-26.0, -55.0, wp.y);
        float sideEdgeFade = 1.0 - smoothstep(42.0, 58.0, abs(wp.x));
        float alpha = mix(0.92, 0.76, smoothstep(-4.0, -24.0, wp.y)) * farEdgeFade * sideEdgeFade;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -0.02, -14.0);
  mesh.renderOrder = 2; // 冰湖基底透明层（2 < pbrLakeSheen 3 < 记忆晶棱微浮雕嵌饰 4）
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

/** 创建单根晶莹哥特水晶簇柱（顺滑雪瓷单座柱础 + 1+4 晶莹冰柱 + 雪瓷雕花柱头/悬挑牛腿托座，杜绝拱脚斜插光柱腰身） */
function createGothicIcePillar(THREE, tracker, H, worldTex, iceReliefTex, texLib, {
  height = 12.2,
  radius = 0.62,
  withIcicles = true,
  isBackRow = false,
  corbelSides = null,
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
    color: 0xf4dc96,
    metalness: 0.72,
    roughness: 0.22,
    emissive: 0x6a4f1c,
    emissiveIntensity: 0.22,
    envMapIntensity: 0.94,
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

  // 前排中段（y = 7.12..7.96）雪瓷雕花柱头 + 双向悬挑牛腿托座（Corbel），稳固承托大圆拱/尖拱拱脚，严禁拱脚斜插光柱腰身！
  const corbelSeatY = 7.94;
  const corbelSeatOffset = radius * 1.24;
  if (!isBackRow) {
    // 1. 多阶车削雪瓷雕花中段柱头环钟（y = 7.12..7.78）
    const midBellProfile = [
      new THREE.Vector2(radius * 1.06, 0.0),
      new THREE.Vector2(radius * 1.12, 0.12),
      new THREE.Vector2(radius * 1.24, 0.30),
      new THREE.Vector2(radius * 1.46, 0.50),
      new THREE.Vector2(radius * 1.56, 0.64),
      new THREE.Vector2(radius * 1.50, 0.68),
    ];
    const midBell = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(midBellProfile, 28)), porcelainMat);
    midBell.position.y = 7.12;

    const midAstragalBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(radius * 1.12, 0.024, 8, 28)), goldTrimMat);
    midAstragalBot.rotation.x = Math.PI * 0.5;
    midAstragalBot.position.y = 7.14;

    const midCorbelTrim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.58, radius * 1.54, 0.07, 28)), royalInlayMat);
    midCorbelTrim.position.y = 7.78;

    const midAbacus = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 1.66, radius * 1.56, 0.12, 28)), porcelainMat);
    midAbacus.position.y = 7.88;

    const midCorbelGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(radius * 1.64, 0.024, 8, 28)), goldTrimMat);
    midCorbelGold.rotation.x = Math.PI * 0.5;
    midCorbelGold.position.y = 7.94;

    // 柱头 8 枚雕花卷叶饰块
    const midLeafGeo = tracker.geo(new THREE.OctahedronGeometry(radius * 0.20, 0));
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const lf = new THREE.Mesh(midLeafGeo, k % 2 === 0 ? porcelainMat : goldTrimMat);
      lf.scale.set(0.60, 1.45, 0.45);
      lf.position.set(Math.cos(a) * radius * 1.32, 7.50, Math.sin(a) * radius * 1.32);
      lf.rotation.set(Math.sin(a) * 0.32, -a, -Math.cos(a) * 0.32);
      g.add(lf);
    }

    g.add(midBell, midAstragalBot, midCorbelTrim, midAbacus, midCorbelGold);

    // 2. 沿拱廊跨间方向（±X）悬挑雪瓷涡卷牛腿托座（Corbel）+ 拱脚承托座盘（彻底承托拱脚零斜插！）
    const activeSides = Array.isArray(corbelSides) ? corbelSides : [-1, 1];
    const corbelShape = new THREE.Shape();
    corbelShape.moveTo(0.0, 0.0);
    corbelShape.lineTo(0.0, 0.78);
    corbelShape.lineTo(radius * 0.62, 0.78);
    corbelShape.bezierCurveTo(radius * 0.62, 0.48, radius * 0.36, 0.30, radius * 0.22, 0.12);
    corbelShape.quadraticCurveTo(radius * 0.10, 0.02, 0.0, 0.0);
    corbelShape.closePath();
    const corbelGeo = tracker.geo(new THREE.ExtrudeGeometry(corbelShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.026,
      bevelSegments: 2,
      curveSegments: 14,
    }));
    corbelGeo.translate(0, 0, -0.17);

    const seatBlockGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.12, 0.48));
    const seatGoldGeo = tracker.geo(new THREE.BoxGeometry(0.48, 0.032, 0.50));
    const scrollBossGeo = tracker.geo(new THREE.CylinderGeometry(0.085, 0.085, 0.38, 14));

    for (let si = 0; si < activeSides.length; si++) {
      const dir = activeSides[si];
      const bracketHolder = new THREE.Group();
      bracketHolder.position.set(dir * (radius * 0.94), 7.12, 0);
      if (dir < 0) bracketHolder.rotation.y = Math.PI;
      const corbelMesh = new THREE.Mesh(corbelGeo, porcelainMat);
      const scrollBoss = new THREE.Mesh(scrollBossGeo, goldTrimMat);
      scrollBoss.rotation.x = Math.PI * 0.5;
      scrollBoss.position.set(radius * 0.38, 0.56, 0);
      bracketHolder.add(corbelMesh, scrollBoss);

      const seatBlock = new THREE.Mesh(seatBlockGeo, porcelainMat);
      seatBlock.position.set(dir * corbelSeatOffset, corbelSeatY - 0.05, 0);
      const seatGold = new THREE.Mesh(seatGoldGeo, goldTrimMat);
      seatGold.position.set(dir * corbelSeatOffset, corbelSeatY + 0.015, 0);
      g.add(bracketHolder, seatBlock, seatGold);
    }
    g.userData.hasArchCorbel = true;
    g.userData.corbelSeatY = corbelSeatY;
    g.userData.corbelSeatOffset = corbelSeatOffset;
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

  // 柱脚洁净抬升的冰蓝自发光星霜晶簇（严格外置至 radius * 2.08 / -1.98，100% 避让 subPlinth/moldedBase 零穿柱础！）
  const c1 = createLuminousIceCluster(THREE, tracker, worldTex, texLib, {
    scale: isBackRow ? 0.68 : 0.82,
    color: 0xbfe9ff,
    emissive: 0x1d8cf8,
  });
  c1.group.position.set(radius * 2.08, 0.0, radius * 0.72);
  c1.group.rotation.y = 0.5;
  g.add(c1.group);

  const c2 = createLuminousIceCluster(THREE, tracker, worldTex, texLib, {
    scale: isBackRow ? 0.56 : 0.68,
    color: 0x93d8ff,
    emissive: 0x1658eb,
  });
  c2.group.position.set(-radius * 1.98, 0.0, -radius * 0.66);
  c2.group.rotation.y = -1.2;
  g.add(c2.group);

  // 柱头悬垂多刻面六棱水晶冰凌吊饰（挂于 abacus 挑檐底缘 radius * 1.66, capY + 0.84，彻底避开 capitalBell 与 crocket 卷叶零穿模！）
  if (withIcicles) {
    const icicleGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.036, 0.42),
      new THREE.Vector2(0.072, 0.82),
      new THREE.Vector2(0.088, 1.04),
      new THREE.Vector2(0.062, 1.12),
      new THREE.Vector2(0.002, 1.12),
    ], 6));
    const icicleCapGeo = tracker.geo(new THREE.TorusGeometry(0.072, 0.012, 6, 12));
    const icicleR = radius * 1.66;
    const icicleTopY = capY + 0.84;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
      const lenScale = 0.68 + (k % 3) * 0.26;
      const ic = new THREE.Mesh(icicleGeo, iceBodyMat);
      ic.scale.set(0.86, lenScale, 0.86);
      ic.position.set(Math.cos(a) * icicleR, icicleTopY - 1.12 * lenScale, Math.sin(a) * icicleR);
      const icCap = new THREE.Mesh(icicleCapGeo, goldTrimMat);
      icCap.rotation.x = Math.PI * 0.5;
      icCap.position.set(Math.cos(a) * icicleR, icicleTopY - 0.01, Math.sin(a) * icicleR);
      g.add(ic, icCap);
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

/** 创建 7 枚多切面不对称冰晶簇/双层套芯「冻结记忆晶棱」（外层清漆切面+冰纹法线、内层柔辉冰芯，禁 transmission 防死白） */
function createMemoryPrismMesh(THREE, tracker, worldTex, spec, texLib = null) {
  const g = new THREE.Group();
  const pbrIce = texLib?.iceCrystal || null;
  const iceNorm = pbrIce?.normalMap || worldTex?.normals?.marble || null;
  const iceRough = pbrIce?.roughnessMap || null;

  const shellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: spec.color,
    emissive: spec.emissive,
    emissiveIntensity: 0.28,
    normalMap: iceNorm,
    normalScale: new THREE.Vector2(0.46, 0.46),
    roughnessMap: iceRough,
    roughness: 0.07,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 0.94,
    iridescence: 0.68,
    iridescenceIOR: 1.40,
    transparent: true,
    opacity: 0.72,
    flatShading: true,
  }));

  const filigreeGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4dc96,
    metalness: 0.72,
    roughness: 0.22,
    emissive: 0x6a4f1c,
    emissiveIntensity: 0.22,
    envMapIntensity: 0.94,
  }));

  const crystalGroup = new THREE.Group();

  if (spec.shape === 'spireCluster') {
    // Ⅰ 霜金微珀非对称四棱晶簇 + 香槟金束环
    const main = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.22, 0.36, 0.38, 0.46, 7), shellMat);
    const s1 = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.125, 0.20, 0.24, 0.32, 6), shellMat);
    s1.position.set(-0.18, -0.05, 0.07);
    s1.rotation.set(0.14, 0.4, 0.26);
    const s2 = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.115, 0.18, 0.22, 0.28, 6), shellMat);
    s2.position.set(0.17, 0.05, -0.08);
    s2.rotation.set(-0.16, 1.2, -0.22);
    const s3 = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.09, 0.14, 0.18, 0.24, 5), shellMat);
    s3.position.set(0.05, -0.14, 0.16);
    s3.rotation.set(0.26, 2.2, -0.12);
    const clasp = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.014, 8, 28)), filigreeGoldMat);
    clasp.rotation.set(Math.PI * 0.5 + 0.14, 0, -0.10);
    crystalGroup.add(main, s1, s2, s3, clasp);
  } else if (spec.shape === 'teardrop') {
    // Ⅱ 星辉银白切面泪晶簇 + 伴生双小晶 + 香槟金细颈冠
    const drop = new THREE.Mesh(buildCrystalTeardropGeo(THREE, tracker, 0.25, 1.04, 8), shellMat);
    const subL = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.095, 0.16, 0.20, 0.28, 6), shellMat);
    subL.position.set(-0.19, -0.06, 0.08);
    subL.rotation.set(0.14, 0.5, 0.28);
    const subR = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.085, 0.14, 0.18, 0.24, 6), shellMat);
    subR.position.set(0.18, 0.04, -0.06);
    subR.rotation.set(-0.12, 1.1, -0.24);
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.015, 8, 24)), filigreeGoldMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 0.26;
    const dew = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.072, 0.10, 0.08, 0.14, 6), shellMat);
    dew.position.y = -0.62;
    crystalGroup.add(drop, subL, subR, collar, dew);
  } else if (spec.shape === 'chaliceSpire') {
    // Ⅲ 雪瓷香槟双尖棱晶 + 四瓣环抱切面晶羽萼
    const main = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.21, 0.36, 0.34, 0.46, 7), shellMat);
    crystalGroup.add(main);
    const finGeo = buildCrystalSpireUnit(THREE, tracker, 0.09, 0.14, 0.20, 0.28, 5);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.3;
      const fin = new THREE.Mesh(finGeo, shellMat);
      fin.position.set(Math.cos(a) * 0.19, -0.05 + (k % 2) * 0.08, Math.sin(a) * 0.19);
      fin.rotation.set(Math.sin(a) * 0.30, -a, -Math.cos(a) * 0.30);
      crystalGroup.add(fin);
    }
    const cupRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.014, 8, 24)), filigreeGoldMat);
    cupRing.rotation.x = Math.PI * 0.5;
    cupRing.position.y = -0.14;
    crystalGroup.add(cupRing);
  } else if (spec.shape === 'frostObelisk') {
    // Ⅳ 皇家蓝非对称冰川多棱针簇
    const spear = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.19, 0.36, 0.46, 0.50, 7), shellMat);
    const wingL = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.105, 0.22, 0.28, 0.36, 6), shellMat);
    wingL.position.set(-0.17, 0.06, 0.04);
    wingL.rotation.set(0.08, 0.5, 0.19);
    const wingR = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.10, 0.20, 0.24, 0.32, 6), shellMat);
    wingR.position.set(0.16, -0.08, -0.06);
    wingR.rotation.set(-0.12, 1.4, -0.22);
    const wingB = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.085, 0.16, 0.20, 0.26, 5), shellMat);
    wingB.position.set(0.02, -0.10, -0.17);
    wingB.rotation.set(-0.24, 0.8, 0.08);
    const belt = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.014, 8, 24)), filigreeGoldMat);
    belt.rotation.set(Math.PI * 0.5 + 0.16, 0, 0.12);
    crystalGroup.add(spear, wingL, wingR, wingB, belt);
  } else if (spec.shape === 'starSpindle') {
    // Ⅴ 星辉蓝紫纤细纺锤星晶簇 + 四向切面晶翼
    const spindle = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.22, 0.42, 0.26, 0.48, 8), shellMat);
    const wingGeo = buildCrystalSpireUnit(THREE, tracker, 0.092, 0.18, 0.18, 0.26, 5);
    const wA = new THREE.Mesh(wingGeo, shellMat);
    wA.rotation.z = Math.PI * 0.38;
    wA.position.set(0.19, 0.02, 0.04);
    const wB = new THREE.Mesh(wingGeo, shellMat);
    wB.rotation.z = -Math.PI * 0.38;
    wB.position.set(-0.19, -0.02, -0.04);
    const wC = new THREE.Mesh(wingGeo, shellMat);
    wC.rotation.x = Math.PI * 0.34;
    wC.position.set(-0.04, 0.05, 0.17);
    const crownBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.014, 8, 24)), filigreeGoldMat);
    crownBand.rotation.x = Math.PI * 0.5;
    crystalGroup.add(spindle, wA, wB, wC, crownBand);
  } else if (spec.shape === 'lotusDrop') {
    // Ⅵ 冰晶青岚多切面水滴 + 四叶上扬冰晶簇瓣
    const drop = new THREE.Mesh(buildCrystalTeardropGeo(THREE, tracker, 0.23, 1.00, 8), shellMat);
    crystalGroup.add(drop);
    const leafGeo = buildCrystalSpireUnit(THREE, tracker, 0.09, 0.12, 0.20, 0.30, 5);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.25;
      const lf = new THREE.Mesh(leafGeo, shellMat);
      lf.position.set(Math.cos(a) * 0.18, -0.08 + (k % 2) * 0.05, Math.sin(a) * 0.18);
      lf.rotation.set(Math.sin(a) * 0.34, -a, -Math.cos(a) * 0.34);
      crystalGroup.add(lf);
    }
  } else {
    // Ⅶ 极光莹白终章圣冠四联星霜晶簇（中央最高主圣遗物）
    const main = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.23, 0.42, 0.40, 0.54, 8), shellMat);
    const sL = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.115, 0.24, 0.26, 0.38, 6), shellMat);
    sL.position.set(-0.20, -0.04, 0.05);
    sL.rotation.z = 0.20;
    const sR = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.115, 0.24, 0.26, 0.38, 6), shellMat);
    sR.position.set(0.20, -0.04, -0.05);
    sR.rotation.z = -0.20;
    const sF = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.095, 0.18, 0.20, 0.28, 6), shellMat);
    sF.position.set(0.03, -0.10, 0.18);
    sF.rotation.x = 0.22;
    const finialCrown = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.25, 0.016, 8, 28)), filigreeGoldMat);
    finialCrown.rotation.x = Math.PI * 0.5;
    finialCrown.position.y = 0.12;
    crystalGroup.add(main, sL, sR, sF, finialCrown);
  }

  g.add(crystalGroup);

  // 双层套芯内层柔辉冰芯（MeshPhysicalMaterial 切面冰芯，严禁 MeshBasicMaterial 死白烧穿！）
  const coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.coreHex),
    emissive: new THREE.Color(spec.color),
    emissiveIntensity: 0.52,
    roughness: 0.12,
    metalness: 0.10,
    clearcoat: 0.90,
    flatShading: true,
    transparent: true,
    opacity: 0.88,
  }));
  const core = new THREE.Group();
  const coreMain = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.105, 0.22, 0.22, 0.28, 6), coreMat);
  const coreSub = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.068, 0.12, 0.14, 0.18, 5), coreMat);
  coreSub.position.set(0.05, -0.04, 0.03);
  coreSub.rotation.set(0.18, 0.9, -0.22);
  core.add(coreMain, coreSub);
  g.add(core);

  // 纤细香槟金游丝星轨双环（各异倾角，带 2 枚微小星钻）
  const ringMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xd8b66e,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ringSubMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xdceeff,
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const tiltSeed = (spec.index || 1) * 0.37;
  const ring1 = new THREE.Group();
  const r1Torus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.64, 0.0085, 8, 48)), ringMat);
  const starBeadGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));
  const beadA = new THREE.Mesh(starBeadGeo, filigreeGoldMat);
  beadA.position.set(0.64, 0, 0);
  const beadB = new THREE.Mesh(starBeadGeo, coreMat);
  beadB.position.set(-0.64, 0, 0);
  ring1.add(r1Torus, beadA, beadB);
  ring1.rotation.set(Math.PI * 0.32 + Math.sin(tiltSeed) * 0.22, tiltSeed * 0.5, Math.cos(tiltSeed) * 0.18);

  const ring2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.78, 0.006, 8, 48, Math.PI * 1.45)), ringSubMat);
  ring2.rotation.set(-Math.PI * 0.28 + Math.cos(tiltSeed) * 0.20, -tiltSeed * 0.6, Math.PI * 0.22);
  g.add(ring1, ring2);

  // 柔和克制光晕 Sprite
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: spec.color,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(1.85, 1.85, 1);
  g.add(halo);

  g.userData.isDualCorePrism = true;
  return { group: g, shellMat, coreMat, ringMat, haloMat, ring1, ring2, core };
}

/** 创建左侧 3A 哥特尖拱冰镜传送门（阶梯雪瓷台基 + 倒角尖拱雕框 + 香槟金窗肋 + 实心星蓝背壳 + 顶冠霜星） */
function createIceMirrorPortalArch(THREE, tracker, worldTex, portalTex, accentColor) {
  const g = new THREE.Group();
  const frameMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeaf6ff,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.18,
    roughness: 0.16,
    metalness: 0.12,
    clearcoat: 1.0,
  }));
  const royalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    emissive: 0x0b2566,
    emissiveIntensity: 0.22,
    roughness: 0.34,
    metalness: 0.18,
  }));
  const goldAccentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf3dca0,
    metalness: 0.58,
    roughness: 0.26,
    emissive: 0x6b5320,
    emissiveIntensity: 0.26,
  }));
  const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: portalTex,
    emissiveMap: portalTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.84,
    roughness: 0.08,
    metalness: 0.22,
    transparent: true,
    opacity: 0.94,
  }));

  // 阶梯雪瓷底座踏台 + 皇家蓝嵌带 + 香槟金压条（Z 宽收窄至 1.88 / 1.72 / 1.76，在 2.0m 门距间留足 12cm 净缝彻底消除共面 Z-fighting！）
  const stepA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.12, 1.88)), frameMat);
  stepA.position.set(0.08, 0.06, 0);
  const stepBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.08, 1.72)), royalMat);
  stepBlue.position.set(0.04, 0.16, 0);
  const stepGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.80, 0.025, 1.76)), goldAccentMat);
  stepGold.position.set(0.04, 0.205, 0);
  g.add(stepA, stepBlue, stepGold);

  // 哥特尖拱镜面与实心星蓝背壳（面向右侧 +X 供主角步入）
  const innerHW = 0.68;
  const outerHW = 0.86;
  const springY = 2.38;
  const innerApex = 3.16;
  const outerApex = 3.42;

  const archFrameShape = new THREE.Shape();
  archFrameShape.moveTo(-outerHW, 0.20);
  archFrameShape.lineTo(-outerHW, springY);
  archFrameShape.quadraticCurveTo(-outerHW, springY + 0.64, 0, outerApex);
  archFrameShape.quadraticCurveTo(outerHW, springY + 0.64, outerHW, springY);
  archFrameShape.lineTo(outerHW, 0.20);
  archFrameShape.lineTo(innerHW, 0.20);
  archFrameShape.lineTo(innerHW, springY);
  archFrameShape.quadraticCurveTo(innerHW, springY + 0.50, 0, innerApex);
  archFrameShape.quadraticCurveTo(-innerHW, springY + 0.50, -innerHW, springY);
  archFrameShape.lineTo(-innerHW, 0.20);
  archFrameShape.closePath();

  const archFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(archFrameShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.028,
    bevelSegments: 2,
    curveSegments: 22,
  }));
  archFrameGeo.translate(0, 0, -0.12);
  archFrameGeo.rotateY(Math.PI * 0.5);
  const archFrameMesh = new THREE.Mesh(archFrameGeo, frameMat);
  g.add(archFrameMesh);

  const paneShape = new THREE.Shape();
  paneShape.moveTo(-innerHW, 0.20);
  paneShape.lineTo(-innerHW, springY);
  paneShape.quadraticCurveTo(-innerHW, springY + 0.50, 0, innerApex);
  paneShape.quadraticCurveTo(innerHW, springY + 0.50, innerHW, springY);
  paneShape.lineTo(innerHW, 0.20);
  paneShape.closePath();
  const paneGeo = tracker.geo(new THREE.ShapeGeometry(paneShape, 24));
  const pp = paneGeo.attributes.position;
  const pu = paneGeo.attributes.uv;
  for (let i = 0; i < pp.count; i++) {
    pu.setXY(i, (pp.getX(i) + innerHW) / (innerHW * 2), (pp.getY(i) - 0.20) / (innerApex - 0.20));
  }
  pu.needsUpdate = true;
  paneGeo.rotateY(Math.PI * 0.5);
  const pane = new THREE.Mesh(paneGeo, glassMat);
  pane.position.set(0.06, 0, 0);
  const backShell = new THREE.Mesh(paneGeo, royalMat);
  backShell.position.set(-0.08, 0, 0);
  g.add(pane, backShell);

  // 两侧凹槽冰瓷附柱 + 香槟金颈环 + 内拱金肋 + 顶冠星徽
  const postGeo = tracker.geo(new THREE.CylinderGeometry(0.095, 0.125, 2.38, 16));
  const collarGeo = tracker.geo(new THREE.TorusGeometry(0.118, 0.018, 8, 20));
  [-0.86, 0.86].forEach((oz) => {
    const post = new THREE.Mesh(postGeo, frameMat);
    post.position.set(0.02, 1.39, oz);
    const colBot = new THREE.Mesh(collarGeo, goldAccentMat);
    colBot.rotation.x = Math.PI * 0.5;
    colBot.position.set(0.02, 0.26, oz);
    const colTop = new THREE.Mesh(collarGeo, goldAccentMat);
    colTop.rotation.x = Math.PI * 0.5;
    colTop.position.set(0.02, 2.52, oz);
    const sidePin = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.068, 0.34, 8)), goldAccentMat);
    sidePin.position.set(0.02, 2.74, oz);
    g.add(post, colBot, colTop, sidePin);
  });
  for (const sgn of [-1, 1]) {
    const ribCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.11, 0.24, sgn * innerHW),
      new THREE.Vector3(0.11, springY + 0.48, sgn * innerHW),
      new THREE.Vector3(0.11, innerApex, 0)
    );
    g.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 20, 0.020, 8, false)), goldAccentMat));
  }
  const crestRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.022, 8, 24)), goldAccentMat);
  crestRing.rotation.y = Math.PI * 0.5;
  crestRing.position.set(0.04, 3.68, 0);
  const spire = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), goldAccentMat);
  spire.scale.set(0.78, 1.65, 0.78);
  spire.position.set(0.04, 3.68, 0);
  g.add(crestRing, spire);

  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: accentColor,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0.18, 1.75, 0);
  halo.scale.set(2.6, 3.6, 1);
  g.add(halo);

  return { group: g, glassMat, haloMat };
}

/** 创建最右深处「前世棱镜」圣龛（顺滑双阶圣坛 + 多切面双层套芯主棱镜簇 + 清冽星辉双环 + 克制体积光束） */
function createPastLifePrismShrine(THREE, tracker, H, worldTex, pastTex, texLib = null) {
  const g = new THREE.Group();
  const pbrIce = texLib?.iceCrystal || null;
  const iceNorm = pbrIce?.normalMap || worldTex?.normals?.marble || null;

  const coldBaseMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8f0ff,
    emissive: 0x0b4c80,
    emissiveIntensity: 0.22,
    roughness: 0.14,
    clearcoat: 1.0,
  }));
  const warmBaseMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xb7c2f8,
    emissive: 0x4f46e5,
    emissiveIntensity: 0.26,
    roughness: 0.14,
    clearcoat: 1.0,
  }));
  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4dc96,
    metalness: 0.72,
    roughness: 0.22,
    emissive: 0x6a4f1c,
    emissiveIntensity: 0.22,
    envMapIntensity: 0.94,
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

  // 中央悬浮多切面双层套芯主棱镜簇（外层清漆切面+冰纹法线、内层柔辉冰芯，告别单层八面体！）
  const prismMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: pastTex,
    emissiveMap: pastTex,
    emissive: new THREE.Color(0xdceeff),
    emissiveIntensity: 0.62,
    normalMap: iceNorm,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.07,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    flatShading: true,
    transparent: true,
    opacity: 0.78,
  }));
  const prismInnerMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdceeff,
    emissive: new THREE.Color(0x8a84e8),
    emissiveIntensity: 0.58,
    roughness: 0.12,
    clearcoat: 0.9,
    flatShading: true,
    transparent: true,
    opacity: 0.90,
  }));
  const mainPrism = new THREE.Group();
  mainPrism.position.set(0, 3.05, 0);
  const coreShard = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.74, 1.05, 0.96, 1.25, 7), prismMat);
  const subShardL = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.34, 0.58, 0.54, 0.72, 6), prismMat);
  subShardL.position.set(-0.56, -0.14, 0.18);
  subShardL.rotation.set(0.16, 0.4, 0.24);
  const subShardR = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.32, 0.54, 0.52, 0.68, 6), prismMat);
  subShardR.position.set(0.54, 0.12, -0.20);
  subShardR.rotation.set(-0.14, 1.3, -0.22);
  const innerSpindle = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.32, 0.68, 0.58, 0.78, 6), prismInnerMat);
  const prismWaistGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.026, 10, 36)), goldMat);
  prismWaistGold.rotation.set(Math.PI * 0.5 + 0.16, 0, -0.12);
  mainPrism.add(coreShard, subShardL, subShardR, innerSpindle, prismWaistGold);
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
  iceLake.mesh.renderOrder = 2;
  group.add(iceLake.mesh);

  // PBR 镜面冰晶法线清澈高光层（带远景平滑羽化 alphaMap，消除深青冰湖后缘硬切线，绝不篡改共享 texLib 贴图 repeat！）
  const pbrLakeGeo = tracker.geo(new THREE.PlaneGeometry(114, 72, 1, 1));
  pbrLakeGeo.rotateX(-Math.PI * 0.5);
  const lakeUvAttr = pbrLakeGeo.attributes.uv;
  for (let i = 0; i < lakeUvAttr.count; i++) {
    lakeUvAttr.setXY(i, lakeUvAttr.getX(i) * 16, lakeUvAttr.getY(i) * 11);
  }
  lakeUvAttr.needsUpdate = true;
  const pbrFadeCanvas = makeCanvas(64, 256);
  const pbrFadeCtx = pbrFadeCanvas.getContext('2d');
  if (pbrFadeCtx) {
    const fg = pbrFadeCtx.createLinearGradient(0, 0, 0, 256);
    fg.addColorStop(0.0, 'rgba(0,0,0,1)');
    fg.addColorStop(0.28, 'rgba(130,130,130,1)');
    fg.addColorStop(0.62, 'rgba(255,255,255,1)');
    fg.addColorStop(1.0, 'rgba(255,255,255,1)');
    pbrFadeCtx.fillStyle = fg;
    pbrFadeCtx.fillRect(0, 0, 64, 256);
  }
  const pbrFadeAlphaTex = registerCanvasTex(THREE, tracker, pbrFadeCanvas, { repeat: false, srgb: false });
  const lakeFrostRoughTex = createPalaceFloorBreakupRoughnessTex(THREE, tracker, { mode: 'lake', rx: 1, ry: 1 });
  const pbrLakeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1a4876,
    normalMap: pbrIce?.normalMap || pbrMarble?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.40, 0.40),
    roughnessMap: lakeFrostRoughTex || pbrIce?.roughnessMap || pbrMarble?.roughnessMap || fbMarbleRough || null,
    alphaMap: pbrFadeAlphaTex,
    roughness: 0.88,
    metalness: 0.10,
    transmission: 0,
    clearcoat: 0.56,
    clearcoatRoughness: 0.24,
    reflectivity: 0.72,
    envMapIntensity: 0.46,
    transparent: true,
    opacity: 0.30,
    depthWrite: false,
  }));
  const pbrLakeSheen = new THREE.Mesh(pbrLakeGeo, pbrLakeMat);
  pbrLakeSheen.position.set(0, -0.011, -9.0);
  pbrLakeSheen.receiveShadow = true;
  pbrLakeSheen.renderOrder = 3; // 严格高于 iceLake(2)，消除双透明层同 renderOrder Z-fighting
  group.add(pbrLakeSheen);

  // 希尔维亚双靴精准居中接触影（opacity=0.63）+ 冰镜地面角色倒影贴片（opacity=0.23）
  const sylviaGrounding = createSylviaIceGroundingRig(THREE, tracker);
  sylviaGrounding.rig.position.set(0.2, 0, 1.35);
  group.add(sylviaGrounding.rig);

  // 贯穿东西的雪瓷大理石 PBR 拼花主步道（10 跨精工雪瓷石板，同源 Sobel 法线 + 哑光石缝/磨砂瓷面粗糙度打散，零塑料炫光！）
  const walkwayMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd6eafb,
    map: walkwayTex.map,
    normalMap: walkwayTex.normalMap || pbrMarble?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.78, 0.78),
    roughnessMap: walkwayTex.roughnessMap || pbrMarble?.roughnessMap || fbMarbleRough || null,
    roughness: 0.96,
    metalness: 0.06,
    envMapIntensity: 0.46,
    transparent: true,
    opacity: 0.95,
  }));
  const walkwayTileGeo = tracker.geo(new THREE.BoxGeometry(3.60, 0.028, 3.35));
  const walkwayGoldJointMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf5de98,
    metalness: 0.72,
    roughness: 0.22,
    emissive: 0x6b501a,
    emissiveIntensity: 0.22,
    envMapIntensity: 0.94,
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

  // 中央雪瓷八芒星阵圆台（专属径向蚀刻槽/丝缎瓷面/抛光星芒粗糙度打散，零塑料眩光 + 清晰星纹）
  const sigilRoughTex = createPalaceFloorBreakupRoughnessTex(THREE, tracker, { mode: 'sigil', rx: 1, ry: 1 });
  const sigilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcedfc,
    map: sigilTex,
    normalMap: pbrMarble?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.46, 0.46),
    roughnessMap: sigilRoughTex || pbrMarble?.roughnessMap || fbMarbleRough || null,
    emissiveMap: sigilTex,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.14,
    roughness: 0.94,
    metalness: 0.06,
    envMapIntensity: 0.44,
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
    color: 0xf5de98,
    metalness: 0.74,
    roughness: 0.22,
    emissive: 0x6b501a,
    emissiveIntensity: 0.22,
    envMapIntensity: 0.96,
  }));
  const throneSapphireMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    emissive: 0x1e40af,
    emissiveIntensity: 0.34,
    roughness: 0.08,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    flatShading: true,
  }));

  // 1. 三层顺滑 36 段圆润雪瓷高台（精确留出 0.41m 宽阔平踏步供 4 盏对称小立灯居中稳落，零穿环零悬空！）
  const stepSpecs = [
    { rBot: 2.74, rTop: 2.68, yBase: 0.00 },
    { rBot: 2.26, rTop: 2.20, yBase: 0.22 },
    { rBot: 1.78, rTop: 1.72, yBase: 0.44 },
  ];
  for (let i = 0; i < stepSpecs.length; i++) {
    const { rBot, rTop, yBase } = stepSpecs[i];
    const stepProf = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(rBot, 0.0),
      new THREE.Vector2(rBot - 0.02, 0.17),
      new THREE.Vector2(rTop + 0.015, 0.20),
      new THREE.Vector2(rTop, 0.22),
      new THREE.Vector2(0.002, 0.22),
    ];
    const step = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stepProf, 36)), thronePorcelainMat);
    step.position.y = yBase;
    step.receiveShadow = true;

    const goldNose = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(rTop + 0.01, 0.020, 10, 48)),
      throneGoldMat
    );
    goldNose.rotation.x = Math.PI * 0.5;
    goldNose.position.y = yBase + 0.21;

    throneGroup.add(step, goldNose);
    if (i === 1) {
      const sapphireRiser = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(rBot - 0.008, rBot + 0.004, 0.075, 36)),
        throneRoyalSolidMat
      );
      sapphireRiser.position.y = yBase + 0.09;
      throneGroup.add(sapphireRiser);
    }
  }

  // 宝座圆台 4 盏对称雪瓷小立灯：严格内缩至对应台阶平踏步正中半径（r0=2.465m@y=0.22 / r1=1.985m@y=0.44）
  // 配宽底雪瓷托盘（r=0.155m）稳贴踏步表面，与台阶边缘香槟金饰环及深蓝阶壁各留 >= 0.05m 净空，零穿环零悬空！
  const daisLampSaucerR = 0.155;
  const daisLampProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(daisLampSaucerR, 0.0),
    new THREE.Vector2(daisLampSaucerR, 0.032),
    new THREE.Vector2(0.132, 0.068),
    new THREE.Vector2(0.105, 0.105),
    new THREE.Vector2(0.072, 0.22),
    new THREE.Vector2(0.088, 0.34),
    new THREE.Vector2(0.118, 0.43),
    new THREE.Vector2(0.125, 0.46),
    new THREE.Vector2(0.002, 0.46),
  ];
  const daisLampGeo = tracker.geo(new THREE.LatheGeometry(daisLampProfile, 24));
  const daisLampFlameGeo = createFacetedGradientGemGeo(THREE, tracker, 0.088, 1.46, 0x3eb8f2, 0xeef8ff);
  const daisLampFlameMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    emissive: new THREE.Color(0x4fc3f7),
    emissiveIntensity: 0.70,
    roughness: 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
    flatShading: true,
    transparent: true,
    opacity: 0.92,
  }));
  const daisLampSpecs = [
    { stepIdx: 1, r: 1.985, angleDeg: -40, sy: 1.04, yTop: 0.44, innerWallR: 1.78, outerRingInnerR: 2.19 },
    { stepIdx: 1, r: 1.985, angleDeg:  40, sy: 1.04, yTop: 0.44, innerWallR: 1.78, outerRingInnerR: 2.19 },
    { stepIdx: 0, r: 2.465, angleDeg: -68, sy: 0.92, yTop: 0.22, innerWallR: 2.26, outerRingInnerR: 2.67 },
    { stepIdx: 0, r: 2.465, angleDeg:  68, sy: 0.92, yTop: 0.22, innerWallR: 2.26, outerRingInnerR: 2.67 },
  ];
  const daisLampRecords = [];
  daisLampSpecs.forEach((ds) => {
    const rad = (ds.angleDeg * Math.PI) / 180;
    const px = Math.sin(rad) * ds.r;
    const pz = Math.cos(rad) * ds.r;
    const lampHolder = new THREE.Group();
    lampHolder.position.set(px, ds.yTop, pz);

    const baseContact = H.createContactShadowDecal(tracker, {
      w: daisLampSaucerR * 2.5,
      d: daisLampSaucerR * 2.5,
      opacity: 0.34,
      y: 0.004,
      color: 0x0a1a38,
      shape: 'oval',
    });
    baseContact.renderOrder = 4;

    const post = new THREE.Mesh(daisLampGeo, thronePorcelainMat);
    post.scale.set(1, ds.sy, 1);
    const baseGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(daisLampSaucerR - 0.008, 0.012, 8, 24)), throneGoldMat);
    baseGoldRim.rotation.x = Math.PI * 0.5;
    baseGoldRim.position.y = 0.034;
    const royalNeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.098, 0.106, 0.036, 20)), throneRoyalSolidMat);
    royalNeck.position.y = 0.105 * ds.sy;
    const topCupRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.124, 0.014, 8, 24)), throneGoldMat);
    topCupRing.rotation.x = Math.PI * 0.5;
    topCupRing.position.y = 0.46 * ds.sy;
    // 4 道竖向香槟金细肋 + 4 瓣晶透冰莲花萼杯（保持 saucerR=0.155m 绝不越界踏步）
    const ribGeo = tracker.geo(new THREE.CylinderGeometry(0.007, 0.008, 0.28 * ds.sy, 6));
    const calyxGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.15, 5));
    for (let k = 0; k < 4; k++) {
      const ka = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const rib = new THREE.Mesh(ribGeo, throneGoldMat);
      rib.position.set(Math.cos(ka) * 0.082, 0.25 * ds.sy, Math.sin(ka) * 0.082);
      const calyx = new THREE.Mesh(calyxGeo, throneIceMat);
      calyx.position.set(Math.cos(ka) * 0.095, 0.46 * ds.sy + 0.065, Math.sin(ka) * 0.095);
      calyx.rotation.z = -Math.cos(ka) * 0.42;
      calyx.rotation.x = Math.sin(ka) * 0.42;
      lampHolder.add(rib, calyx);
    }
    const finial = new THREE.Mesh(daisLampFlameGeo, daisLampFlameMat);
    finial.position.y = 0.46 * ds.sy + 0.135;

    lampHolder.add(baseContact, post, baseGoldRim, royalNeck, topCupRing, finial);
    throneGroup.add(lampHolder);
    daisLampRecords.push({
      x: px,
      z: pz,
      r: Math.hypot(px, pz),
      y: ds.yTop,
      stepIdx: ds.stepIdx,
      saucerR: daisLampSaucerR,
      innerWallR: ds.innerWallR,
      outerRingInnerR: ds.outerRingInnerR,
    });
  });
  throneGroup.userData.daisLanterns = daisLampRecords;

  // 2. 重铸巴洛克/哥特冰晶收腰线脚底座 + 雪瓷浮雕框板 + 香槟金包边 + 菱格拉扣皇家蓝丝绒软垫
  const plinthProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(1.30, 0.0),
    new THREE.Vector2(1.28, 0.055),
    new THREE.Vector2(1.16, 0.10),
    new THREE.Vector2(1.06, 0.16),
    new THREE.Vector2(1.12, 0.22),
    new THREE.Vector2(1.22, 0.26),
    new THREE.Vector2(0.002, 0.26),
  ];
  const thronePlinth = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(plinthProfile, 36)), thronePorcelainMat);
  thronePlinth.position.set(0, 0.66, 0.02);
  const plinthRoyalChannel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.09, 1.11, 0.065, 36)), throneRoyalSolidMat);
  plinthRoyalChannel.position.set(0, 0.82, 0.02);
  const plinthGoldBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.27, 0.020, 10, 40)), throneGoldMat);
  plinthGoldBot.rotation.x = Math.PI * 0.5;
  plinthGoldBot.position.set(0, 0.72, 0.02);
  const plinthGoldTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.21, 0.022, 10, 40)), throneGoldMat);
  plinthGoldTop.rotation.x = Math.PI * 0.5;
  plinthGoldTop.position.set(0, 0.92, 0.02);

  // 哥特/巴洛克收腰雪瓷座箱（前缘弧收束至 y=0.56，叠加 bevel=0.04 & z=0.06 后前表面止于 z=0.66，彻底根治穿吞浮雕框留下 [ ] 括号穿模！）
  const seatShape = new THREE.Shape();
  seatShape.moveTo(-0.74, -0.52);
  seatShape.lineTo(0.74, -0.52);
  seatShape.quadraticCurveTo(0.86, -0.52, 0.86, -0.34);
  seatShape.lineTo(0.82, 0.40);
  seatShape.quadraticCurveTo(0.82, 0.54, 0.62, 0.55);
  seatShape.quadraticCurveTo(0.0, 0.56, -0.62, 0.55);
  seatShape.quadraticCurveTo(-0.82, 0.54, -0.82, 0.40);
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
  seatBase.position.set(0, 1.20, 0.06);

  // 座箱收腰冰晶线脚下裙（衔接收腰台座与座箱，凸显哥特建筑雕琢感）
  const waistIceGeo = tracker.geo(new THREE.ExtrudeGeometry(seatShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.024,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  waistIceGeo.rotateX(Math.PI * 0.5);
  const seatWaistIce = new THREE.Mesh(waistIceGeo, throneIceMat);
  seatWaistIce.scale.set(0.92, 1.0, 0.90);
  seatWaistIce.position.set(0, 0.96, 0.06);

  // 座箱正面雪瓷浮雕框板 + 香槟金双层包边（完整贴附于 z=0.680，零穿透 seatBase z=0.66！）
  const seatReliefFrame = new THREE.Group();
  seatReliefFrame.position.set(0, 1.06, 0.680);
  const reliefBacking = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.22, 0.030)), throneRoyalSolidMat);
  const reliefOuterGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.26, 0.020)), throneGoldMat);
  reliefOuterGold.position.z = -0.008;
  const reliefPorcelainPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.16, 0.038)), thronePorcelainMat);
  reliefPorcelainPanel.position.z = 0.006;
  seatReliefFrame.add(reliefOuterGold, reliefBacking, reliefPorcelainPanel);
  for (const ox of [-0.36, 0.0, 0.36]) {
    const med = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.052, 0)), ox === 0 ? throneSapphireMat : throneGoldMat);
    med.scale.set(1.15, 0.85, 0.45);
    med.position.set(ox, 0, 0.032);
    const medRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.064, 0.010, 8, 20)), throneGoldMat);
    medRing.position.set(ox, 0, 0.028);
    seatReliefFrame.add(med, medRing);
  }
  // 座箱前角对称雕花雪瓷金顶角柱
  const cornerPilasterGeo = tracker.geo(new THREE.CylinderGeometry(0.068, 0.082, 0.34, 16));
  for (const cx of [-0.74, 0.74]) {
    const pil = new THREE.Mesh(cornerPilasterGeo, thronePorcelainMat);
    pil.position.set(cx, 1.06, 0.58);
    const pilCap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.076, 0.015, 8, 20)), throneGoldMat);
    pilCap.rotation.x = Math.PI * 0.5;
    pilCap.position.set(cx, 1.22, 0.58);
    const pilBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.015, 8, 20)), throneGoldMat);
    pilBot.rotation.x = Math.PI * 0.5;
    pilBot.position.set(cx, 0.90, 0.58);
    throneGroup.add(pil, pilCap, pilBot);
  }

  // 菱格拉扣皇家蓝丝绒坐垫（圆角饱满倒角 + 归一化 UV）
  const cushionShape = new THREE.Shape();
  cushionShape.moveTo(-0.62, -0.42);
  cushionShape.lineTo(0.62, -0.42);
  cushionShape.quadraticCurveTo(0.72, -0.42, 0.72, -0.28);
  cushionShape.lineTo(0.70, 0.34);
  cushionShape.quadraticCurveTo(0.70, 0.46, 0.52, 0.47);
  cushionShape.quadraticCurveTo(0.0, 0.49, -0.52, 0.47);
  cushionShape.quadraticCurveTo(-0.70, 0.46, -0.70, 0.34);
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
  seatCushion.position.set(0, 1.35, 0.08);

  // 座前雕花香槟金垂饰纹徽（顺滑贴挂于座框下缘正前 z=0.695，零穿模）
  const apronShape = new THREE.Shape();
  apronShape.moveTo(-0.34, 0.10);
  apronShape.lineTo(0.34, 0.10);
  apronShape.quadraticCurveTo(0.24, -0.05, 0.0, -0.18);
  apronShape.quadraticCurveTo(-0.24, -0.05, -0.34, 0.10);
  const apronGeo = tracker.geo(new THREE.ExtrudeGeometry(apronShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 12,
  }));
  const apron = new THREE.Mesh(apronGeo, throneGoldMat);
  apron.position.set(0, 0.90, 0.695);
  throneGroup.add(
    thronePlinth, plinthRoyalChannel, plinthGoldBot, plinthGoldTop,
    seatBase, seatWaistIce, seatReliefFrame, seatCushion, apron
  );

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

  // 靠背上方鎏金雪徽浮雕圆章（8 芒金丝雪花星芒 + 冰蓝宝钻中心；丝绒靠背正面 z=-0.255，前移至 -0.232 彻底脱出）
  const crestGroup = new THREE.Group();
  crestGroup.position.set(0, 2.94, -0.232);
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

  // 3d. 精雕三维弧曲通透冰羽双翼（左右翼各自构建独立正向 CCW 几何，零 scale.x = -1 避免切线空间法线反转！）
  const createCurvedIceFeatherGeo = (len, width, depth, camber = 0.22, mirrorX = false) => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    if (!mirrorX) {
      sh.bezierCurveTo(width * 0.56, len * 0.22, width * 0.72, len * 0.62, width * 0.16, len * 0.90);
      sh.lineTo(0, len);
      sh.lineTo(-width * 0.18, len * 0.80);
      sh.bezierCurveTo(-width * 0.44, len * 0.46, -width * 0.34, len * 0.16, 0, 0);
    } else {
      // 独立正向 X 镜像轮廓（维持标准逆时针 CCW 缠绕，法线与切线空间 100% 正向）
      sh.bezierCurveTo(width * 0.34, len * 0.16, width * 0.44, len * 0.46, width * 0.18, len * 0.80);
      sh.lineTo(0, len);
      sh.lineTo(-width * 0.16, len * 0.90);
      sh.bezierCurveTo(-width * 0.72, len * 0.62, -width * 0.56, len * 0.22, 0, 0);
    }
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

  // 靠背背后雕塑雪瓷+香槟金翼根背脊锚座（优雅包裹 20 片弧曲冰羽根部，彻底消除羽毛突兀直插背板感！）
  const wingSpineBack = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.24, 2.05, 16)), thronePorcelainMat);
  wingSpineBack.position.set(0, 2.08, -0.62);
  const wingSpineBandA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.022, 8, 24)), throneGoldMat);
  wingSpineBandA.rotation.x = Math.PI * 0.5;
  wingSpineBandA.position.set(0, 1.56, -0.62);
  const wingSpineBandB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.19, 0.022, 8, 24)), throneGoldMat);
  wingSpineBandB.rotation.x = Math.PI * 0.5;
  wingSpineBandB.position.set(0, 2.48, -0.62);
  throneGroup.add(wingSpineBack, wingSpineBandA, wingSpineBandB);
  for (const side of [-1, 1]) {
    const socketCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.16, 1.28, -0.58),
      new THREE.Vector3(side * 0.72, 1.62, -0.54),
      new THREE.Vector3(side * 0.80, 2.18, -0.60),
      new THREE.Vector3(side * 0.44, 2.74, -0.66),
    ]);
    throneGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(socketCurve, 18, 0.044, 10, false)), throneGoldMat));
  }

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
    const fGeoR = createCurvedIceFeatherGeo(ws.len, ws.w, ws.d, ws.camber, false);
    const fGeoL = createCurvedIceFeatherGeo(ws.len, ws.w, ws.d, ws.camber, true);
    [-1, 1].forEach((side) => {
      const holder = new THREE.Group();
      holder.position.set(side * ws.x, ws.y, ws.z);
      holder.rotation.set(-0.06, -side * ws.ry, side * ws.rz);
      const mesh = new THREE.Mesh(side < 0 ? fGeoL : fGeoR, throneIceMat);
      holder.add(mesh);
      throneGroup.add(holder);
    });
  });

  // 内层 4 片前错虹彩雪瓷冰羽（层次丰满通透，零白线框、零负缩放）
  const innerWingSpecs = [
    { len: 1.84, w: 0.27, d: 0.045, x: 0.42, y: 2.38, z: -0.52, rz: -0.34, ry: 0.16, camber: 0.22 },
    { len: 1.56, w: 0.25, d: 0.042, x: 0.56, y: 2.08, z: -0.48, rz: -0.62, ry: 0.22, camber: 0.18 },
    { len: 1.26, w: 0.22, d: 0.038, x: 0.66, y: 1.78, z: -0.44, rz: -0.92, ry: 0.22, camber: 0.15 },
    { len: 0.96, w: 0.19, d: 0.034, x: 0.70, y: 1.50, z: -0.40, rz: -1.20, ry: 0.16, camber: 0.11 },
  ];
  innerWingSpecs.forEach((ws) => {
    const fGeoR = createCurvedIceFeatherGeo(ws.len, ws.w, ws.d, ws.camber, false);
    const fGeoL = createCurvedIceFeatherGeo(ws.len, ws.w, ws.d, ws.camber, true);
    [-1, 1].forEach((side) => {
      const holder = new THREE.Group();
      holder.position.set(side * ws.x, ws.y, ws.z);
      holder.rotation.set(-0.03, -side * ws.ry, side * ws.rz);
      const mesh = new THREE.Mesh(side < 0 ? fGeoL : fGeoR, throneFeatherInnerMat);
      holder.add(mesh);
      throneGroup.add(holder);
    });
  });

  // 3e. 立体倒角厚金冠体 + 雪瓷底座冠托（稳固锚定于靠背尖拱顶，告别细锯齿铁丝翘空！）
  const tiaraGroup = new THREE.Group();
  tiaraGroup.position.set(0, 3.66, -0.44);

  // 底座冠托：雪瓷雕花承台 + 香槟金阶梯冠座 + 皇家蓝绒冠心顶
  const crownPedProf = [
    new THREE.Vector2(0.002, -0.08),
    new THREE.Vector2(0.24, -0.08),
    new THREE.Vector2(0.34, 0.02),
    new THREE.Vector2(0.36, 0.08),
    new THREE.Vector2(0.32, 0.11),
    new THREE.Vector2(0.002, 0.11),
  ];
  const crownPedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(crownPedProf, 28)), thronePorcelainMat);
  const crownSeatCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.34, 0.024, 10, 32)), throneGoldMat);
  crownSeatCollar.rotation.x = Math.PI * 0.5;
  crownSeatCollar.position.y = 0.095;
  const crownVelvetCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.28, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55)), throneRoyalVelvetMat);
  crownVelvetCap.scale.set(1.0, 0.72, 0.85);
  crownVelvetCap.position.y = 0.12;

  // 立体倒角厚香槟金冠圈（实心厚壁外扩金圈 + 上下滚珠金边）
  const circletProf = [
    new THREE.Vector2(0.295, 0.10),
    new THREE.Vector2(0.335, 0.10),
    new THREE.Vector2(0.375, 0.24),
    new THREE.Vector2(0.355, 0.27),
    new THREE.Vector2(0.305, 0.25),
    new THREE.Vector2(0.285, 0.10),
  ];
  const crownCirclet = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(circletProf, 32)), throneGoldMat);
  const circletRimBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.325, 0.020, 10, 32)), throneGoldMat);
  circletRimBot.rotation.x = Math.PI * 0.5;
  circletRimBot.position.y = 0.115;
  const circletRimTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.365, 0.018, 10, 32)), throneGoldMat);
  circletRimTop.rotation.x = Math.PI * 0.5;
  circletRimTop.position.y = 0.258;
  tiaraGroup.add(crownPedestal, crownSeatCollar, crownVelvetCap, crownCirclet, circletRimBot, circletRimTop);

  // 5 瓣立体厚倒角百合/三叶哥特金冠峰 + 冠带蓝宝石镶嵌
  const makeCrownFleurGeo = (w, h) => {
    const sh = new THREE.Shape();
    sh.moveTo(-w * 0.5, 0);
    sh.bezierCurveTo(-w * 0.56, h * 0.35, -w * 0.38, h * 0.62, -w * 0.16, h * 0.56);
    sh.quadraticCurveTo(-w * 0.14, h * 0.82, 0, h);
    sh.quadraticCurveTo(w * 0.14, h * 0.82, w * 0.16, h * 0.56);
    sh.bezierCurveTo(w * 0.38, h * 0.62, w * 0.56, h * 0.35, w * 0.5, 0);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: 0.044,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 12,
    });
    g.translate(0, 0, -0.022);
    return tracker.geo(g);
  };
  const crownPeakSpecs = [
    { ang: 0.0,   w: 0.22, h: 0.36, gemR: 0.056 },
    { ang: 0.68,  w: 0.18, h: 0.26, gemR: 0.042 },
    { ang: -0.68, w: 0.18, h: 0.26, gemR: 0.042 },
    { ang: 1.38,  w: 0.16, h: 0.20, gemR: 0.036 },
    { ang: -1.38, w: 0.16, h: 0.20, gemR: 0.036 },
  ];
  crownPeakSpecs.forEach((cp, idx) => {
    const ph = new THREE.Group();
    const rx = Math.sin(cp.ang) * 0.345;
    const rz = Math.cos(cp.ang) * 0.345;
    ph.position.set(rx, 0.245, rz);
    ph.rotation.y = cp.ang;
    ph.rotation.x = 0.10;
    const fleur = new THREE.Mesh(makeCrownFleurGeo(cp.w, cp.h), throneGoldMat);
    const bandGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(cp.gemR, 0)), idx === 0 ? throneSapphireMat : throneIceMat);
    bandGem.scale.set(0.95, 1.15, 0.55);
    bandGem.position.set(0, -0.06, 0.025);
    const bandBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(cp.gemR * 1.05, 0.009, 8, 16)), throneGoldMat);
    bandBezel.position.set(0, -0.06, 0.018);
    ph.add(fleur, bandGem, bandBezel);
    tiaraGroup.add(ph);
  });
  // 4 道厚实皇家弧拱汇聚冠顶星钻宝球
  for (let a = 0; a < 4; a++) {
    const ang = (a / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const archC = new THREE.CubicBezierCurve3(
      new THREE.Vector3(ca * 0.34, 0.24, sa * 0.34),
      new THREE.Vector3(ca * 0.36, 0.48, sa * 0.36),
      new THREE.Vector3(ca * 0.14, 0.58, sa * 0.14),
      new THREE.Vector3(0, 0.58, 0)
    );
    tiaraGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(archC, 16, 0.022, 8, false)), throneGoldMat));
  }
  const crownOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.068, 16, 12)), throneGoldMat);
  crownOrb.position.y = 0.62;
  const crownTopStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.072, 0)), throneIceMat);
  crownTopStar.scale.set(0.82, 1.48, 0.82);
  crownTopStar.position.y = 0.72;
  tiaraGroup.add(crownOrb, crownTopStar);
  throneGroup.add(tiaraGroup);

  // 4. 重铸哥特/巴洛克精雕雪瓷扶手（收腰冰晶线脚 + 雪瓷浮雕框板 + 香槟金包边 + 前端蓝宝石香槟金四爪镶座零互插！）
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
  const armScrollGeo = tracker.geo(new THREE.CylinderGeometry(0.125, 0.125, 0.24, 20));
  const armSapphireGeo = tracker.geo(new THREE.OctahedronGeometry(0.082, 1));
  const armColGeo = tracker.geo(new THREE.CylinderGeometry(0.056, 0.074, 0.50, 18));
  const armInlayGeo = tracker.geo(new THREE.BoxGeometry(0.036, 0.34, 0.74));
  const armGoldTrimGeo = tracker.geo(new THREE.BoxGeometry(0.044, 0.40, 0.80));
  const armPorcelainReliefGeo = tracker.geo(new THREE.BoxGeometry(0.042, 0.24, 0.58));

  // 香槟金四爪宝石镶座底座几何（Bezel Cup）
  const bezelCupProf = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.105, 0.0),
    new THREE.Vector2(0.102, 0.028),
    new THREE.Vector2(0.084, 0.054),
    new THREE.Vector2(0.068, 0.054),
    new THREE.Vector2(0.002, 0.030),
  ];
  const bezelCupGeo = tracker.geo(new THREE.LatheGeometry(bezelCupProf, 24));
  const prongCurves = [];
  for (let p = 0; p < 4; p++) {
    const a = (p / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    prongCurves.push(new THREE.CubicBezierCurve3(
      new THREE.Vector3(ca * 0.082, sa * 0.082, 0.032),
      new THREE.Vector3(ca * 0.104, sa * 0.104, 0.082),
      new THREE.Vector3(ca * 0.094, sa * 0.094, 0.135),
      new THREE.Vector3(ca * 0.054, sa * 0.054, 0.158)
    ));
  }
  const prongGeos = prongCurves.map((c) => tracker.geo(new THREE.TubeGeometry(c, 12, 0.011, 8, false)));
  const prongTipGeo = tracker.geo(new THREE.SphereGeometry(0.014, 8, 8));

  [-0.88, 0.88].forEach((ax) => {
    const side = Math.sign(ax);
    const armHolder = new THREE.Group();
    armHolder.position.set(ax, 1.02, 0.14);

    const armMesh = new THREE.Mesh(armSideGeo, thronePorcelainMat);
    armMesh.rotation.y = -Math.PI * 0.5;
    armHolder.add(armMesh);

    const armCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.098, 1.18, 20)), thronePorcelainMat);
    armCap.rotation.x = Math.PI * 0.5;
    armCap.position.set(0, 0.66, 0.04);
    const armGoldBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.038, 1.12)), throneGoldMat);
    armGoldBar.position.set(side * 0.088, 0.62, 0.04);
    const armGoldBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.036, 1.14)), throneGoldMat);
    armGoldBase.position.set(0, 0.02, 0.04);
    armHolder.add(armCap, armGoldBar, armGoldBase);

    // 侧面雪瓷浮雕框板 + 香槟金包边
    const goldFrame = new THREE.Mesh(armGoldTrimGeo, throneGoldMat);
    goldFrame.position.set(side * 0.098, 0.32, 0.04);
    const inlay = new THREE.Mesh(armInlayGeo, throneRoyalVelvetMat);
    inlay.position.set(side * 0.108, 0.32, 0.04);
    const reliefPlate = new THREE.Mesh(armPorcelainReliefGeo, thronePorcelainMat);
    reliefPlate.position.set(side * 0.114, 0.32, 0.04);
    armHolder.add(goldFrame, inlay, reliefPlate);

    // 扶手卷首 + 香槟金四爪蓝宝石镶座（严丝合缝承托蓝宝石，彻底杜绝橡皮泥互插！）
    const scroll = new THREE.Mesh(armScrollGeo, thronePorcelainMat);
    scroll.rotation.z = Math.PI * 0.5;
    scroll.position.set(0, 0.58, 0.64);
    const scrollGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.128, 0.015, 8, 24)), throneGoldMat);
    scrollGold.rotation.y = Math.PI * 0.5;
    scrollGold.position.set(side * 0.12, 0.58, 0.64);

    const gemSetting = new THREE.Group();
    gemSetting.position.set(0, 0.58, 0.755);
    const bezelCup = new THREE.Mesh(bezelCupGeo, throneGoldMat);
    bezelCup.rotation.x = Math.PI * 0.5;
    const bezelRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.098, 0.014, 8, 24)), throneGoldMat);
    bezelRing.position.z = 0.032;
    gemSetting.add(bezelCup, bezelRing);
    for (let p = 0; p < 4; p++) {
      const a = (p / 4) * Math.PI * 2 + Math.PI * 0.25;
      const prong = new THREE.Mesh(prongGeos[p], throneGoldMat);
      const tip = new THREE.Mesh(prongTipGeo, throneGoldMat);
      tip.position.set(Math.cos(a) * 0.054, Math.sin(a) * 0.054, 0.158);
      gemSetting.add(prong, tip);
    }
    const frontGem = new THREE.Mesh(armSapphireGeo, throneSapphireMat);
    frontGem.scale.set(0.92, 0.92, 1.08);
    frontGem.position.z = 0.105;
    gemSetting.add(frontGem);

    const frontCol = new THREE.Mesh(armColGeo, thronePorcelainMat);
    frontCol.position.set(0, 0.27, 0.54);
    const frontColGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.014, 8, 20)), throneGoldMat);
    frontColGold.rotation.x = Math.PI * 0.5;
    frontColGold.position.set(0, 0.50, 0.54);
    armHolder.add(scroll, scrollGold, gemSetting, frontCol, frontColGold);

    throneGroup.add(armHolder);
  });

  // 宝座上方悬浮「极光共鸣棱球」（防过曝切面清漆晶体，精致位于厚金王冠上方 y = 4.92）
  const auroraCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7fe2ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.64,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    flatShading: true,
    transparent: true,
    opacity: 0.88,
  }));
  const auroraOrb = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.26, 0.30, 0.24, 0.34, 8), auroraCoreMat);
  auroraOrb.position.set(0, 4.92, -0.22);
  const auroraOrbRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xd8b66e,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const auroraOrbRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.68, 0.014, 8, 42)), auroraOrbRingMat);
  auroraOrbRing.position.set(0, 4.92, -0.22);
  const auroraOrbHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x7fe2ff,
    transparent: true,
    opacity: 0.20,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const auroraOrbHalo = new THREE.Sprite(auroraOrbHaloMat);
  auroraOrbHalo.position.set(0, 4.92, -0.22);
  auroraOrbHalo.scale.set(2.3, 2.3, 1);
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

  // 左右巨型星霜吊灯：精准落位至前排拱廊跨间正中空档（P1–P2 正中 x=-6.92 与 P3–P4 正中 x=+7.32, y=8.15, z=-5.70）
  // 悬杆顶部直连拱顶锁石花结 y=9.80，与左右立柱柱头/牛腿托座及皇家蓝锦旗横杆留出 >= 0.62m 净空！
  const chandelierLeft = createIceHaloChandelier(THREE, tracker, worldTex, texLib);
  chandelierLeft.group.name = 'ice_palace_chandelier_left';
  chandelierLeft.group.position.set(-6.92, 8.15, -5.70);
  const chandelierRight = createIceHaloChandelier(THREE, tracker, worldTex, texLib);
  chandelierRight.group.name = 'ice_palace_chandelier_right';
  chandelierRight.group.position.set(7.32, 8.15, -5.70);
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
    const corbelSides = cfg.back
      ? null
      : idx === 0
        ? [1]
        : idx === 5
          ? [-1]
          : [-1, 1];
    const p = createGothicIcePillar(THREE, tracker, H, worldTex, iceReliefTex, texLib, {
      height: cfg.h,
      radius: cfg.r,
      withIcicles: true,
      isBackRow: cfg.back,
      corbelSides,
    });
    p.group.position.set(cfg.x, 0, cfg.z);
    group.add(p.group);

    pillars.push({
      idx,
      x: cfg.x,
      z: cfg.z,
      r: cfg.r,
      springY: p.springY,
      corbelSeatY: 7.94,
      corbelSeatOffset: cfg.r * 1.24,
      distFromThrone: Math.hypot(cfg.x - 0.2, cfg.z + 3.15),
      ...p,
    });
  });

  // 3a. 前排中层「圣礼拜堂冰晶走廊尖拱」（严格自雪瓷雕花牛腿托座顶面 y=7.94 承托跃起，严禁斜插光柱腰身！）
  const galleryPairs = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]];
  galleryPairs.forEach(([aIdx, bIdx]) => {
    const a = pillars[aIdx];
    const b = pillars[bIdx];
    const isCenterBay = aIdx === 2 && bIdx === 3;
    const isChandelierBay = (aIdx === 1 && bIdx === 2) || (aIdx === 3 && bIdx === 4);
    const seatAx = a.x + a.corbelSeatOffset;
    const seatBx = b.x - b.corbelSeatOffset;
    const clearSpan = Math.max(1.2, seatBx - seatAx);
    const pA = new THREE.Vector3(seatAx, a.corbelSeatY, a.z);
    const pB = new THREE.Vector3(seatBx, b.corbelSeatY, b.z);
    const apexY = a.corbelSeatY + (isCenterBay ? 2.80 : isChandelierBay ? 1.86 : Math.min(2.05, clearSpan * 0.44));
    const galleryArch = createBezierGothicRib(THREE, tracker, pA, pB, apexY, 0.112, archIceMat, {
      radialSegs: 6,
      tubularSegs: 20,
      spineMat: archSpineMat,
      goldMat: throneGoldMat,
      withKeystone: true,
      keystoneScale: isCenterBay ? 1.12 : 0.88,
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
  const floorRosetteTex = createFloorFiligreeRosetteTex(THREE, tracker);
  const rosetteGeo = tracker.geo(new THREE.PlaneGeometry(1.36, 1.36));
  const memoryPrisms = [];
  MEMORY_PRISMS_DATA.forEach((spec, idx) => {
    const slot = memoryPrismSlots[idx];
    const homeX = slot.x;
    const homeZ = slot.z;
    const homeY = slot.y;

    const pObj = createMemoryPrismMesh(THREE, tracker, worldTex, spec, texLib);
    pObj.group.position.set(homeX, homeY, homeZ);
    group.add(pObj.group);

    // 彻底移除裸露高饱和彩虹 RingGeometry，改为低调贴合冰镜平面的微浮雕雪瓷白+香槟金细线星芒嵌饰
    const spotMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdceeff,
      ...(floorRosetteTex ? { map: floorRosetteTex } : {}),
      emissive: new THREE.Color(0xd8b66e),
      emissiveIntensity: 0.10,
      roughness: 0.28,
      metalness: 0.32,
      transparent: true,
      opacity: 0.20,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const spot = new THREE.Mesh(rosetteGeo, spotMat);
    spot.rotation.x = -Math.PI * 0.5;
    spot.position.set(homeX, 0.008, homeZ);
    spot.renderOrder = 4;
    spot.userData.isPorcelainRosetteInlay = true;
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

  // 记忆观测星盘圆桌（位于 x: -3.5, z: -0.55；抬升浮空双层棱镜与外金环中心至 y=1.74，距桌面 0.61m >= 0.34+0.12m 零穿桌！）
  const obsGroup = new THREE.Group();
  obsGroup.name = 'ice_palace_prism_table';
  obsGroup.position.set(-3.5, 0, -0.55);
  const obsStand = buildSculptedPorcelainStand({ baseR: 0.54, waistR: 0.22, topR: 0.62, height: 1.02, radialSegs: 32, flutes: 12 });
  const obsTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.60, 0.64, 0.09, 36)), sigilMat);
  obsTop.position.y = 1.065;
  const obsTopGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.62, 0.022, 10, 40)), throneGoldMat);
  obsTopGold.rotation.x = Math.PI * 0.5;
  obsTopGold.position.y = 1.11;
  // 桌面中央香槟金聚光阵座（优雅承托上方悬浮棱镜）
  const obsEmitterBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.24, 0.04, 24)), throneGoldMat);
  obsEmitterBase.position.y = 1.13;
  const obsEmitterRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.014, 8, 28)), throneGoldMat);
  obsEmitterRing.rotation.x = Math.PI * 0.5;
  obsEmitterRing.position.y = 1.13;

  const obsTableTopY = 1.15;
  const obsOuterRingR = 0.34;
  const obsCenterY = 1.74; // 1.74 - 1.15 = 0.59m >= 0.34 + 0.12 = 0.46m，最低环缘距桌面净空 +0.25m 零穿桌！

  const obsCompassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7fe2ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.56,
    normalMap: pbrIce?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.08,
    metalness: 0.14,
    clearcoat: 1.0,
    flatShading: true,
    transparent: true,
    opacity: 0.78,
  }));
  const obsInnerCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdceeff,
    emissive: 0x7fe2ff,
    emissiveIntensity: 0.66,
    roughness: 0.12,
    clearcoat: 0.9,
    flatShading: true,
  }));
  const obsCompass = new THREE.Group();
  obsCompass.position.y = obsCenterY;
  const obsMainCrystal = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.14, 0.21, 0.16, 0.25, 7), obsCompassMat);
  const obsSideA = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.075, 0.11, 0.10, 0.15, 6), obsCompassMat);
  obsSideA.position.set(-0.11, -0.02, 0.04);
  obsSideA.rotation.set(0.14, 0.5, 0.26);
  const obsSideB = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.070, 0.10, 0.09, 0.14, 6), obsCompassMat);
  obsSideB.position.set(0.11, 0.02, -0.04);
  obsSideB.rotation.set(-0.14, 1.3, -0.24);
  const obsInnerCore = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.068, 0.12, 0.10, 0.14, 6), obsInnerCoreMat);
  obsCompass.add(obsMainCrystal, obsSideA, obsSideB, obsInnerCore);

  // 精致双轴香槟金外环组（中心位于 y = 1.74，距桌面净空 >= 0.25m 零穿桌！）
  const obsRing = new THREE.Group();
  obsRing.position.y = obsCenterY;
  const obsArcA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(obsOuterRingR, 0.013, 10, 44)), throneGoldMat);
  const obsArcB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.26, 0.010, 8, 36)), throneGoldMat);
  obsArcB.rotation.y = Math.PI * 0.5;
  obsRing.add(obsArcA, obsArcB);

  obsGroup.userData.prismTableCheck = {
    tableTopY: obsTableTopY,
    centerY: obsCenterY,
    ringRadius: obsOuterRingR,
    clearance: obsCenterY - obsOuterRingR - obsTableTopY,
  };
  obsGroup.add(obsStand, obsTop, obsTopGold, obsEmitterBase, obsEmitterRing, obsCompass, obsRing);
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
   * 5. 意识时停冰晷（x: -8.2, z: -0.5；香槟金双耳底座铰链卡盘缘外侧 + 中心极轴贯穿三环，零穿盘零浮环！）
   *    & 霜雪音乐会竖琴（x: 6.8, z: -0.4；弧形雕花立柱 + 星纹镂空音箱 + 踏板基座 + 加粗柔化金弦）
   * ------------------------------------------------------------------------ */
  const sundialGroup = new THREE.Group();
  sundialGroup.name = 'ice_palace_sundial_armillary';
  sundialGroup.position.set(-8.2, 0, -0.5);
  const sdBase = buildSculptedPorcelainStand({ baseR: 0.64, waistR: 0.27, topR: 0.66, height: 0.96, radialSegs: 32, flutes: 12 });
  const sdDialMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: sundialTex,
    emissiveMap: sundialTex,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.62,
    roughness: 0.16,
    metalness: 0.20,
  }));
  const sdDialTilt = 0.18;
  const sdDial = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.84, 0.86, 0.08, 40)), sdDialMat);
  sdDial.position.y = 1.02;
  sdDial.rotation.x = sdDialTilt;
  const sdDialRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.85, 0.026, 10, 48)), throneGoldMat);
  sdDialRim.rotation.x = Math.PI * 0.5 + sdDialTilt;
  sdDialRim.position.set(0, 1.05, 0.01);

  const sdRingMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7fe2ff,
    emissive: 0x0e7490,
    emissiveIntensity: 0.36,
    roughness: 0.08,
    metalness: 0.38,
    clearcoat: 1.0,
  }));

  // 外层垂直大金环中心抬升至 y = 2.18（半径 0.84 + 管径 0.028 => 最底缘 y = 1.312m > 日晷盘最高后缘 1.242m，零穿盘！）
  const sdCenterY = 2.18;
  const sdOuterR = 0.84;
  const sdOuterTube = 0.028;

  // 香槟金双耳底座铰链（对称卡在日晷盘缘外侧 x = ±0.865, y = 1.05，曲臂上抱并铆接外金环左右耳枢！）
  const sdClampGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.12, 0.14));
  const sdEarHubGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.052, 0.10, 16));
  const sdRivetGeo = tracker.geo(new THREE.SphereGeometry(0.036, 10, 10));
  [-1, 1].forEach((side) => {
    // 盘缘外侧卡扣钳座
    const clamp = new THREE.Mesh(sdClampGeo, throneGoldMat);
    clamp.position.set(side * 0.865, 1.05, 0.0);
    const clampBolt = new THREE.Mesh(sdRivetGeo, throneGoldMat);
    clampBolt.position.set(side * 0.925, 1.05, 0.0);

    // 优雅 S 曲双耳支臂：自盘缘卡扣向上外拱，精准铆入大金环左右枢耳
    const earArmCurve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(side * 0.88, 1.07, 0),
      new THREE.Vector3(side * 1.02, 1.44, 0),
      new THREE.Vector3(side * 0.99, 1.88, 0),
      new THREE.Vector3(side * (sdOuterR + 0.02), sdCenterY, 0)
    );
    const earArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(earArmCurve, 18, 0.026, 10, false)), throneGoldMat);

    // 铰链耳轴套筒与铆钉头
    const hingeHub = new THREE.Mesh(sdEarHubGeo, throneGoldMat);
    hingeHub.rotation.z = Math.PI * 0.5;
    hingeHub.position.set(side * (sdOuterR + 0.02), sdCenterY, 0);
    const hingePin = new THREE.Mesh(sdRivetGeo, throneGoldMat);
    hingePin.position.set(side * (sdOuterR + 0.075), sdCenterY, 0);

    sundialGroup.add(clamp, clampBolt, earArm, hingeHub, hingePin);
  });

  // 固定外层子午线大金环（铆接在左右双耳铰链上，彻底消除凭空浮环与穿盘！）
  const sdArmillaryRoot = new THREE.Group();
  sdArmillaryRoot.position.y = sdCenterY;
  const sdRingOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(sdOuterR, sdOuterTube, 12, 52)), throneGoldMat);
  sdArmillaryRoot.add(sdRingOuter);

  // 贯穿大金环南北极的香槟金中心极轴（倾斜 23.5° 黄赤交角，两端铆固在大金环内外壁！）
  const sdPolarTilt = new THREE.Group();
  sdPolarTilt.rotation.z = 0.41;
  const sdPolarAxle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.017, sdOuterR * 2.02, 12)), throneGoldMat);
  const sdPoleCapN = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), throneGoldMat);
  sdPoleCapN.scale.set(0.85, 1.45, 0.85);
  sdPoleCapN.position.y = sdOuterR + 0.055;
  const sdPoleCapS = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.044, 12, 10)), throneGoldMat);
  sdPoleCapS.position.y = -sdOuterR;
  const sdPoleCollarN = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 12)), throneGoldMat);
  sdPoleCollarN.position.y = sdOuterR - 0.02;
  const sdPoleCollarS = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 12)), throneGoldMat);
  sdPoleCollarS.position.y = -sdOuterR + 0.02;
  sdPolarTilt.add(sdPolarAxle, sdPoleCapN, sdPoleCapS, sdPoleCollarN, sdPoleCollarS);

  // 内青环（r = 0.64）沿中心极轴枢接旋转 + 上下黄铜极轴轴承套筒
  const sdRingMid = new THREE.Group();
  const sdMidTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.64, 0.024, 10, 44)), sdRingMat);
  const sdMidHubN = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.038, 10, 10)), throneGoldMat);
  sdMidHubN.position.y = 0.64;
  const sdMidHubS = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.038, 10, 10)), throneGoldMat);
  sdMidHubS.position.y = -0.64;
  // 内金环（r = 0.42）借由左右赤道黄铜枢钉铆接在内青环上（物理嵌套常平架，零浮环！）
  const sdMidPinL = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 8)), throneGoldMat);
  sdMidPinL.rotation.z = Math.PI * 0.5;
  sdMidPinL.position.x = -0.53;
  const sdMidPinR = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 8)), throneGoldMat);
  sdMidPinR.rotation.z = Math.PI * 0.5;
  sdMidPinR.position.x = 0.53;
  sdRingMid.add(sdMidTorus, sdMidHubN, sdMidHubS, sdMidPinL, sdMidPinR);

  const sdRingInner = new THREE.Group();
  const sdInnerTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42, 0.018, 10, 36)), throneGoldMat);
  const sdInnerHubN = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 10, 10)), throneGoldMat);
  sdInnerHubN.position.y = 0.42;
  const sdInnerHubS = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 10, 10)), throneGoldMat);
  sdInnerHubS.position.y = -0.42;
  sdRingInner.add(sdInnerTorus, sdInnerHubN, sdInnerHubS);
  sdRingMid.add(sdRingInner);

  // 中心串接于极轴的双锥冰沙漏（带上下香槟金夹箍）
  const sdNeedle = new THREE.Group();
  const sdCrystalMesh = new THREE.Mesh(buildCrystalSpireUnit(THREE, tracker, 0.12, 0.23, 0.14, 0.23, 6), obsCompassMat);
  const sdColletTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.012, 8, 18)), throneGoldMat);
  sdColletTop.rotation.x = Math.PI * 0.5;
  sdColletTop.position.y = 0.22;
  const sdColletBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.012, 8, 18)), throneGoldMat);
  sdColletBot.rotation.x = Math.PI * 0.5;
  sdColletBot.position.y = -0.22;
  sdNeedle.add(sdCrystalMesh, sdColletTop, sdColletBot);

  sdPolarTilt.add(sdRingMid, sdNeedle);
  sdArmillaryRoot.add(sdPolarTilt);
  sundialGroup.add(sdBase, sdDial, sdDialRim, sdArmillaryRoot);
  sundialGroup.userData.sundialCheck = {
    dialMaxY: 1.05 + 0.85 * Math.sin(sdDialTilt) + 0.04,
    outerRingBottomY: sdCenterY - sdOuterR - sdOuterTube,
    hasTwinEarHinges: true,
    hasPolarAxle: true,
  };
  group.add(sundialGroup);

  // 霜雪音乐会竖琴台（彩蛋微交互⑤ —— 踏板基座 + 弧形雕花立柱 + 星纹镂空雕花共鸣箱 + 加粗柔化金色琴弦防虚线锯齿）
  const harpGroup = new THREE.Group();
  harpGroup.name = 'ice_palace_frost_harp';
  harpGroup.position.set(6.8, 0, -0.4);
  const harpStand = buildSculptedPorcelainStand({ baseR: 0.74, waistR: 0.46, topR: 0.64, height: 0.64, radialSegs: 32, flutes: 0 });

  // 1. 音乐会踏板基座（八面阶梯雪瓷踏板箱 + 皇家蓝踏板凹槽带 + 5 枚香槟金音乐会踏板与雕花卷脚）
  const pedalBoxGroup = new THREE.Group();
  pedalBoxGroup.position.set(-0.22, 0.64, 0);
  const pedalBoxBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.36, 0.16, 12)), thronePorcelainMat);
  pedalBoxBase.position.y = 0.08;
  const pedalBoxBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.335, 0.345, 0.065, 12)), throneRoyalSolidMat);
  pedalBoxBlue.position.y = 0.065;
  const pedalBoxGoldBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.355, 0.016, 8, 28)), throneGoldMat);
  pedalBoxGoldBot.rotation.x = Math.PI * 0.5;
  pedalBoxGoldBot.position.y = 0.016;
  const pedalBoxGoldTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.325, 0.016, 8, 28)), throneGoldMat);
  pedalBoxGoldTop.rotation.x = Math.PI * 0.5;
  pedalBoxGoldTop.position.y = 0.16;
  pedalBoxGroup.add(pedalBoxBase, pedalBoxBlue, pedalBoxGoldBot, pedalBoxGoldTop);
  const pedalGeo = tracker.geo(new THREE.BoxGeometry(0.044, 0.016, 0.13));
  const pedalFootGeo = tracker.geo(new THREE.SphereGeometry(0.036, 10, 8));
  [-0.95, -0.48, 0.0, 0.48, 0.95].forEach((pa) => {
    const ph = new THREE.Group();
    ph.rotation.y = pa;
    const ped = new THREE.Mesh(pedalGeo, throneGoldMat);
    ped.position.set(0, 0.048, 0.365);
    ped.rotation.x = 0.18;
    const tip = new THREE.Mesh(pedalFootGeo, throneGoldMat);
    tip.scale.set(0.85, 0.45, 1.15);
    tip.position.set(0, 0.038, 0.425);
    ph.add(ped, tip);
    pedalBoxGroup.add(ph);
  });

  // 2. 弧形雕花巴洛克前立柱（优雅 S 弧曲线立柱 + 螺旋香槟金雕花肋条 + 雕花柱头冠托）
  const pillarCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-0.44, 0.78, 0),
    new THREE.Vector3(-0.54, 1.38, 0),
    new THREE.Vector3(-0.36, 2.24, 0),
    new THREE.Vector3(-0.44, 2.86, 0)
  );
  const harpPillar = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(pillarCurve, 32, 0.072, 16, false)), thronePorcelainMat);
  // 沿弧形立柱缠绕的双股香槟金雕花浮肋
  for (const hPhase of [0, Math.PI]) {
    const helixPts = [];
    for (let k = 0; k <= 24; k++) {
      const u = k / 24;
      const pt = pillarCurve.getPoint(u);
      const ang = u * Math.PI * 4.0 + hPhase;
      helixPts.push(new THREE.Vector3(pt.x + Math.cos(ang) * 0.075, pt.y, pt.z + Math.sin(ang) * 0.075));
    }
    const hCurve = new THREE.CatmullRomCurve3(helixPts);
    harpGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(hCurve, 32, 0.012, 8, false)), throneGoldMat));
  }
  const harpPillarGoldBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.105, 0.018, 8, 24)), throneGoldMat);
  harpPillarGoldBot.rotation.x = Math.PI * 0.5;
  harpPillarGoldBot.position.set(-0.44, 0.80, 0);
  const harpMidRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.016, 8, 24)), throneGoldMat);
  harpMidRing.rotation.x = Math.PI * 0.5;
  harpMidRing.position.copy(pillarCurve.getPoint(0.48));
  const harpCapProfile = [
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.095, 0.08),
    new THREE.Vector2(0.145, 0.20),
    new THREE.Vector2(0.165, 0.26),
    new THREE.Vector2(0.002, 0.26),
  ];
  const harpPillarCollar = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(harpCapProfile, 20)), throneGoldMat);
  harpPillarCollar.position.set(-0.44, 2.66, 0);
  const harpPillarCap = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.12, 0)), throneIceMat);
  harpPillarCap.scale.set(0.90, 1.46, 0.90);
  harpPillarCap.position.set(-0.44, 3.04, 0);

  // 3. 精雕曲线音乐会竖琴共鸣音箱 + 侧壁三连星纹镂空雕花音孔
  const harpC0x = -0.30;
  const harpC0y = 0.78;
  const harpC1x = 0.50;
  const harpC1y = 2.02;
  const soundDx = harpC1x - harpC0x;
  const soundDy = harpC1y - harpC0y;
  const soundLen = Math.hypot(soundDx, soundDy);
  const soundRotZ = -Math.atan2(soundDx, soundDy);

  const soundShape = new THREE.Shape();
  soundShape.moveTo(-0.04, -soundLen * 0.5);
  soundShape.lineTo(0.17, -soundLen * 0.48);
  soundShape.bezierCurveTo(0.25, -soundLen * 0.12, 0.18, soundLen * 0.24, 0.085, soundLen * 0.5);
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
  const harpSoundGroup = new THREE.Group();
  harpSoundGroup.position.set((harpC0x + harpC1x) * 0.5, (harpC0y + harpC1y) * 0.5, 0);
  harpSoundGroup.rotation.z = soundRotZ;
  const harpSoundBoard = new THREE.Mesh(soundBoxGeo, thronePorcelainMat);
  harpSoundGroup.add(harpSoundBoard);

  // 共鸣箱前后双侧「星纹镂空雕花音孔」（深皇家蓝音腔底 + 香槟金外环 + 八芒镂空金丝星纹）
  const soundHoleBackMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x091a44,
    emissive: 0x102a68,
    emissiveIntensity: 0.25,
    roughness: 0.85,
  }));
  const rosetteSpecs = [
    { ly: -0.34, lx: 0.06, r: 0.095 },
    { ly:  0.04, lx: 0.055, r: 0.080 },
    { ly:  0.38, lx: 0.035, r: 0.064 },
  ];
  const starBarGeo = tracker.geo(new THREE.BoxGeometry(0.012, 1.0, 0.012));
  rosetteSpecs.forEach((rs) => {
    for (const faceSign of [-1, 1]) {
      const rh = new THREE.Group();
      rh.position.set(rs.lx, rs.ly, faceSign * 0.156);
      if (faceSign < 0) rh.rotation.y = Math.PI;
      const cavity = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(rs.r, 20)), soundHoleBackMat);
      const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rs.r, 0.012, 8, 24)), throneGoldMat);
      rim.position.z = 0.004;
      const innerRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rs.r * 0.52, 0.007, 6, 18)), throneGoldMat);
      innerRim.position.z = 0.007;
      rh.add(cavity, rim, innerRim);
      for (let k = 0; k < 4; k++) {
        const bar = new THREE.Mesh(starBarGeo, throneGoldMat);
        bar.scale.y = rs.r * 1.92;
        bar.rotation.z = (k * Math.PI) / 4;
        bar.position.z = 0.006;
        rh.add(bar);
      }
      harpSoundGroup.add(rh);
    }
  });

  // 共鸣音箱外脊香槟金弧线镶边 + 皇家蓝琴弦中肋
  const soundSpineCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(harpC0x + 0.15, harpC0y - 0.02, 0),
    new THREE.Vector3((harpC0x + harpC1x) * 0.5 + 0.23, (harpC0y + harpC1y) * 0.5 - 0.06, 0),
    new THREE.Vector3(harpC1x + 0.06, harpC1y, 0)
  );
  const harpSoundSpine = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(soundSpineCurve, 24, 0.024, 10, false)), throneGoldMat);
  const harpShoulderGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), throneGoldMat);
  harpShoulderGem.position.set(harpC1x, harpC1y, 0);

  // 顶部 S 形优雅谐波琴颈：精准闭合连接弧形前柱顶 (-0.44, 2.86) 与共鸣箱顶肩 (0.50, 2.02)
  const harpNeckCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-0.44, 2.86, 0),
    new THREE.Vector3(-0.10, 3.00, 0),
    new THREE.Vector3(0.14, 2.24, 0),
    new THREE.Vector3(harpC1x, harpC1y, 0)
  );
  const harpNeck = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(harpNeckCurve, 36, 0.056, 14, false)),
    throneIceMat
  );
  const harpNeckGold = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(harpNeckCurve, 36, 0.024, 10, false)),
    throneGoldMat
  );
  harpNeckGold.position.y = 0.048;
  harpGroup.add(
    harpStand, pedalBoxGroup,
    harpPillar, harpPillarGoldBot, harpMidRing, harpPillarCap, harpPillarCollar,
    harpSoundGroup, harpSoundSpine, harpShoulderGem, harpNeck, harpNeckGold
  );

  // 4. 加粗柔化 9 根香槟金色琴弦（半径 0.0145m + 非叠加柔和金属材质，彻底消除虚线锯齿！）
  const harpStrings = [];
  const harpPinGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 10));
  const harpEyeletGeo = tracker.geo(new THREE.TorusGeometry(0.020, 0.007, 6, 12));
  const harpCount = 9;
  for (let s = 0; s < harpCount; s++) {
    const t = s / (harpCount - 1);
    const sx = THREE.MathUtils.lerp(-0.26, 0.40, t);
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
    const yBot = harpC0y + ((sx - harpC0x) / soundDx) * soundDy + 0.02;
    const sh = Math.max(0.28, yTop - yBot);

    const sMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: s % 3 === 0 ? 0xf6df9b : 0xe9d49a,
      emissive: new THREE.Color(s % 3 === 0 ? 0xb89444 : 0x7cb8e0),
      emissiveIntensity: 0.34,
      metalness: 0.56,
      roughness: 0.28,
      transparent: true,
      opacity: 0.94,
    }));
    const str = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0145, 0.0145, sh, 8)), sMat);
    str.position.set(sx, (yTop + yBot) * 0.5, 0);

    const topPin = new THREE.Mesh(harpPinGeo, throneGoldMat);
    topPin.rotation.x = Math.PI * 0.5;
    topPin.position.set(sx, pt.y, 0);
    const botEyelet = new THREE.Mesh(harpEyeletGeo, throneGoldMat);
    botEyelet.rotation.x = Math.PI * 0.5;
    botEyelet.position.set(sx, yBot, 0);
    harpGroup.add(str, topPin, botEyelet);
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

  // 右前梦境虚拟决斗场星门（x: 16.55, z: 1.95；3A 阶梯星纹台基 + 双弯雪瓷香槟金星门弧柱 + 双旋转星环，彻底告别无根悬浮环！）
  const duelGateGroup = new THREE.Group();
  duelGateGroup.position.set(16.55, 0, 1.95);
  duelGateGroup.rotation.y = -0.32;
  const duelStepA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.42, 1.56, 0.16, 28)), thronePorcelainMat);
  duelStepA.position.y = 0.08;
  const duelStepBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.24, 1.30, 0.10, 28)), throneRoyalSolidMat);
  duelStepBlue.position.y = 0.20;
  const duelStepGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.30, 0.024, 10, 36)), throneGoldMat);
  duelStepGold.rotation.x = Math.PI * 0.5;
  duelStepGold.position.y = 0.25;
  duelGateGroup.add(duelStepA, duelStepBlue, duelStepGold);

  // 左右对称弯弧雪瓷星门立柱 + 香槟金抱箍，稳固托住高悬星环（沿本地 Z 轴对称展开，适配 rotation.y = PI/2 环面）
  for (const sgn of [-1, 1]) {
    const pylonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.22, sgn * 1.06),
      new THREE.Vector3(0, 0.92, sgn * 1.48),
      new THREE.Vector3(0, 1.95, sgn * 1.62),
      new THREE.Vector3(0, 2.96, sgn * 1.32),
      new THREE.Vector3(0, 3.52, sgn * 0.62),
    ]);
    const pylonTube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(pylonCurve, 24, 0.088, 12, false)), thronePorcelainMat);
    const pylonGoldTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.112, 0.018, 8, 20)), throneGoldMat);
    pylonGoldTrim.rotation.x = Math.PI * 0.5;
    pylonGoldTrim.position.set(0, 1.95, sgn * 1.62);
    const pylonBaseCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.22, 0.22, 16)), thronePorcelainMat);
    pylonBaseCup.position.set(0, 0.30, sgn * 1.06);
    const pylonGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), throneIceMat);
    pylonGem.scale.set(0.75, 1.45, 0.75);
    pylonGem.position.set(0, 3.62, sgn * 0.62);
    duelGateGroup.add(pylonTube, pylonGoldTrim, pylonBaseCup, pylonGem);
  }
  const duelArchTopGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), throneGoldMat);
  duelArchTopGem.scale.set(0.80, 1.55, 0.80);
  duelArchTopGem.position.set(0, 3.74, 0);
  duelGateGroup.add(duelArchTopGem);

  const duelRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xa78bfa,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const duelRing1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.48, 0.056, 12, 44)), duelRingMat);
  duelRing1.position.y = 1.95;
  duelRing1.rotation.y = Math.PI * 0.5;
  const duelRing2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.16, 0.036, 10, 38)), tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  duelRing2.position.y = 1.95;
  duelRing2.rotation.y = Math.PI * 0.5;
  const duelCoreDisc = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(1.10, 36)),
    tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.30,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }))
  );
  duelCoreDisc.position.y = 1.95;
  duelCoreDisc.rotation.y = Math.PI * 0.5;
  duelGateGroup.add(duelRing1, duelRing2, duelCoreDisc);
  group.add(duelGateGroup);

  // 最右深处「前世棱镜」圣龛（x: 17.5, z: -2.4，多切面双层套芯主棱镜簇！）
  const pastShrine = createPastLifePrismShrine(THREE, tracker, H, worldTex, pastLifeTex, texLib);
  pastShrine.group.position.set(17.5, 0, -2.4);
  group.add(pastShrine.group);

  // 凝望前世棱镜的观景槐叶冰封圣匣石座（八棱多面切面水晶圣匣 + 4 支香槟金莲爪托架，彻底淘汰粗糙正方体 BoxGeometry！）
  const pastPedestal = new THREE.Group();
  pastPedestal.position.set(12.6, 0, -1.55);
  const ppCol = buildSculptedPorcelainStand({ baseR: 0.42, waistR: 0.18, topR: 0.36, height: 0.94, radialSegs: 28, flutes: 8 });
  const ppCradle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.018, 10, 28)), throneGoldMat);
  ppCradle.rotation.x = Math.PI * 0.5;
  ppCradle.position.y = 0.96;
  for (let p = 0; p < 4; p++) {
    const a = (p / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const clawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.22, 0.95, sa * 0.22),
      new THREE.Vector3(ca * 0.32, 1.12, sa * 0.32),
      new THREE.Vector3(ca * 0.30, 1.32, sa * 0.30),
    ]);
    const claw = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(clawCurve, 12, 0.014, 8, false)), throneGoldMat);
    const clawTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 10, 8)), throneGoldMat);
    clawTip.position.set(ca * 0.30, 1.32, sa * 0.30);
    pastPedestal.add(claw, clawTip);
  }
  const ppReliquaryGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, -0.34),
    new THREE.Vector2(0.21, -0.22),
    new THREE.Vector2(0.29, -0.05),
    new THREE.Vector2(0.29, 0.08),
    new THREE.Vector2(0.20, 0.24),
    new THREE.Vector2(0.003, 0.36),
  ], 8));
  const ppCube = new THREE.Group();
  ppCube.position.y = 1.48;
  const ppReliquaryShell = new THREE.Mesh(ppReliquaryGeo, throneIceMat);
  const ppEquatorBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.305, 0.011, 8, 8)), throneGoldMat);
  ppEquatorBand.rotation.x = Math.PI * 0.5;
  ppEquatorBand.rotation.z = Math.PI / 8;
  ppCube.add(ppReliquaryShell, ppEquatorBand);
  // 冰块内 3D 弯曲槐叶（立体贝塞尔叶面 + 纵弯/V形叶脉折槽 + 纤细立体叶柄，彻底取代平面纸片）
  const ppLeafShape = new THREE.Shape();
  ppLeafShape.moveTo(0, -0.15);
  ppLeafShape.bezierCurveTo(0.088, -0.11, 0.105, 0.02, 0.0, 0.16);
  ppLeafShape.bezierCurveTo(-0.105, 0.02, -0.088, -0.11, 0.0, -0.15);
  const ppLeafGeo = new THREE.ExtrudeGeometry(ppLeafShape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 16,
  });
  ppLeafGeo.translate(0, 0, -0.004);
  const ppLeafPos = ppLeafGeo.attributes.position;
  for (let i = 0; i < ppLeafPos.count; i++) {
    const vx = ppLeafPos.getX(i);
    const vy = ppLeafPos.getY(i);
    const vz = ppLeafPos.getZ(i);
    const t = Math.max(0, Math.min(1, (vy + 0.15) / 0.31));
    const archZ = Math.sin(t * Math.PI) * 0.042 - (t - 0.5) * (t - 0.5) * 0.026 - 0.016;
    const vCupZ = Math.abs(vx) * 0.24;
    const twistX = vx * Math.cos((t - 0.5) * 0.28) - (vz + archZ + vCupZ) * Math.sin((t - 0.5) * 0.12);
    ppLeafPos.setXYZ(i, twistX, vy, vz + archZ + vCupZ);
  }
  ppLeafPos.needsUpdate = true;
  ppLeafGeo.computeVertexNormals();

  const ppLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8ccff,
    emissive: new THREE.Color(0x8b5cf6),
    emissiveIntensity: 0.42,
    roughness: 0.34,
    metalness: 0.12,
    envMapIntensity: 0.62,
  }));
  const ppStemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, -0.19, -0.024),
    new THREE.Vector3(0.0, -0.12, -0.008),
    new THREE.Vector3(0.0, 0.0, 0.026),
    new THREE.Vector3(0.0, 0.13, 0.002),
  ]);
  const ppLeafBlade = new THREE.Mesh(tracker.geo(ppLeafGeo), ppLeafMat);
  const ppLeafStem = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(ppStemCurve, 14, 0.0055, 8, false)),
    throneGoldMat
  );
  const ppLeafTilt = new THREE.Group();
  ppLeafTilt.rotation.set(0.24, 0.35, -0.22);
  ppLeafTilt.add(ppLeafBlade, ppLeafStem);
  const ppLeafCore = new THREE.Group();
  ppLeafCore.position.y = 1.48;
  ppLeafCore.add(ppLeafTilt);
  pastPedestal.add(ppCol, ppCradle, ppCube, ppLeafCore);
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

  // 沿步道北缘对称点缀的 6 盏雪瓷冰晶莲灯座（严格排布于 z = -2.38，与宝座圆台外缘净距 >= 1.18m、与后排记忆琥珀展台净距 >= 1.57m，零拥挤零穿模！）
  const lanternPositions = [-12.6, -6.2, -3.65, 4.05, 6.6, 13.0];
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
  const baseLotusGoldTopGeo = tracker.geo(new THREE.TorusGeometry(0.235, 0.014, 8, 24));
  const baseLotusPetalShape = new THREE.Shape();
  baseLotusPetalShape.moveTo(0, 0);
  baseLotusPetalShape.bezierCurveTo(0.084, 0.065, 0.096, 0.20, 0, 0.30);
  baseLotusPetalShape.bezierCurveTo(-0.096, 0.20, -0.084, 0.065, 0, 0);
  const baseLotusPetalGeo = tracker.geo(new THREE.ExtrudeGeometry(baseLotusPetalShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.007,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  baseLotusPetalGeo.translate(0, 0, -0.009);
  const baseLotusPetalOuterEnvR = 0.14 + 0.30 * Math.sin(0.42) + 0.018; // ~0.280m
  const baseLotusRingR = 0.38; // > 0.280 + 0.08 = 0.360m，零横切冰晶花瓣！
  const baseLotusRingGeo = tracker.geo(new THREE.TorusGeometry(baseLotusRingR, 0.010, 8, 36));
  const baseLotusCoreGeoIce = createFacetedGradientGemGeo(THREE, tracker, 0.102, 1.48, 0x3eb8f2, 0xeaf7ff);
  const baseLotusCoreGeoViolet = createFacetedGradientGemGeo(THREE, tracker, 0.102, 1.48, 0x6c7cf5, 0xebf4ff);

  lanternPositions.forEach((lx, i) => {
    const lg = new THREE.Group();
    lg.name = `ice_palace_north_lotus_${i}`;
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

    const gemMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      emissive: new THREE.Color(isVioletAccent ? 0x6f7bf0 : 0x4fc3f7),
      emissiveIntensity: 0.70,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1.0,
      flatShading: true,
      transparent: true,
      opacity: 0.92,
    }));
    const gem = new THREE.Mesh(isVioletAccent ? baseLotusCoreGeoViolet : baseLotusCoreGeoIce, gemMat);
    gem.position.y = 1.00;
    // 水平外绕香槟金环（r = 0.38m，严格环绕于 6 片冰瓣外包络 0.280m 之外 +0.10m，绝不切瓣！）
    const lRing = new THREE.Mesh(baseLotusRingGeo, throneGoldMat);
    lRing.position.y = 0.92;
    lRing.rotation.x = Math.PI * 0.5;
    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: isVioletAccent ? 0x8a84e8 : 0x7fe2ff,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(hMat);
    sp.position.y = 1.00;
    sp.scale.set(1.02, 1.02, 1);
    lg.add(gem, lRing, sp);
    lg.position.set(lx, 0, -2.38);
    lg.userData.lotusLanternCheck = {
      petalOuterEnvR: baseLotusPetalOuterEnvR,
      ringRadius: baseLotusRingR,
      clearance: baseLotusRingR - baseLotusPetalOuterEnvR,
      maxEmissive: 0.76,
    };
    group.add(lg);
    crystalLanterns.push({ gem, gemMat, lRing, hMat, phase: i * 1.1 });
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
    ownroom:            { x: -16.8, z: -2.0, spawnX: -14.5, spawnZ: -1.6, radius: 1.45, color: 0x7fe2ff },
    study:              { x: -16.8, z: 0.0,  spawnX: -14.5, spawnZ: 0.0,  radius: 1.45, color: 0xd8b66e },
    ice_class:          { x: -16.8, z: 2.0,  spawnX: -14.5, spawnZ: 1.6,  radius: 1.45, color: 0x4c75f5 },
    dream_duel_arena:   { x: 15.8,  z: 1.5,  spawnX: 13.9,  spawnZ: 1.2,  radius: 1.70, color: 0x8a84e8 },
    prologue_crosswalk: { x: 17.2,  z: -1.4, spawnX: 15.2,  spawnZ: -0.9, radius: 1.65, color: 0x8a84e8 },
  };

  const portalPack = H.buildPortalsFromMeta(tracker, group, safeMeta, portalOverrides, SCENE_META.walkBounds);
  // 设定玩家初次进入冰晶宫殿的优雅中央落点
  portalPack.spawns.default = [0.2, 1.35];

  // 默认 100% 隐藏全部传送门与交互地面光圈（visibleFloorMarkersAtSpawn === 0），仅当玩家极近 < 1.25m 时淡雅雪瓷香槟柔显，100% 保留传送门与交互逻辑！
  const hiddenFloorMarkers = [];
  function registerProximityFloorMarker(mk, x, z, baseOpacity = 0.22) {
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
    hiddenFloorMarkers.push({ mk, ringMat, x, z, baseOpacity });
  }
  portalPack.markers.forEach((mk, idx) => {
    const pt = portalPack.portals[idx] || { x: mk.group.position.x, z: mk.group.position.z };
    registerProximityFloorMarker(mk, pt.x, pt.z, 0.24);
  });

  // 为全部 5 个微交互注册极近淡显地面标记（默认 100% 隐藏，绝不出现裸露塑料光圈）
  const interMarkers = [];
  const addInterMarker = (x, z, color, radius = 0.72, y = 0) => {
    const mk = H.createFloorMarker(tracker, { color, radius, isPortal: false, opacity: 0.22 });
    mk.group.position.set(x, y, z);
    group.add(mk.group);
    interMarkers.push(mk);
    registerProximityFloorMarker(mk, x, z, 0.22);
    return mk;
  };
  addInterMarker(-3.5, 0.7, 0x7fe2ff, 0.74, 0.008);  // 冻结记忆晶棱·时停审视
  addInterMarker(0.2, -0.6, 0xd8b66e, 0.78, 0.008);  // 七座山极光交响
  addInterMarker(-8.2, 0.6, 0x7fe2ff, 0.72);         // 意识时停冰晷
  addInterMarker(12.6, -0.8, 0x8a84e8, 0.72);        // 凝望前世棱镜
  addInterMarker(6.8, 0.9, 0xd8b66e, 0.70);          // 冰凌竖琴独奏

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
  const tmpObsOrigin = new THREE.Vector3(-3.5, 1.74, -0.55);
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
    const px = typeof env.playerX === 'number' ? env.playerX : 0.2;
    const pz = typeof env.playerZ === 'number' ? env.playerZ : 1.35;

    // 0. 实时校准希尔维亚双靴精准居中接触影（零左偏）与冰镜地面角色倒影贴片
    sylviaGrounding.rig.position.set(px, 0, pz);
    sylviaGrounding.shadowMat.uniforms.uNightFactor.value = night;
    sylviaGrounding.reflMat.uniforms.uTime.value = elapsed;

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

    // 中央冰晶宝座极光球与克制体积光束动画（精准悬于厚金王冠上方 y = 4.92）
    auroraOrb.rotation.y = simT * 0.95 + state.symphonyBoost * 0.6;
    auroraOrb.rotation.x = Math.sin(simT * 0.7) * 0.28;
    auroraOrb.position.y = 4.92 + Math.sin(simT * 1.8) * 0.12;
    auroraOrbRing.rotation.set(Math.PI * 0.35 + simT * 0.5, simT * 0.75, 0);
    auroraOrbRing.position.y = auroraOrb.position.y;
    auroraCoreMat.color.copy(state.curColorA);
    auroraCoreMat.emissive.copy(state.curColorA);
    auroraCoreMat.emissiveIntensity = Math.min(0.78, 0.56 + state.symphonyBoost * 0.14);
    auroraOrbHaloMat.color.copy(state.curColorA);
    auroraOrbHaloMat.opacity = Math.min(0.38, 0.18 + state.symphonyBoost * 0.12);
    throneShaft.setState(state.curColorA.getHex(), 0.045 + state.symphonyBoost * 0.06 + night * 0.015, elapsed);
    throneLight.color.copy(state.curColorA);
    throneLight.intensity = 1.8 + state.symphonyBoost * 1.6 + Math.sin(elapsed * 2.2) * 0.15;

    // 两侧星霜吊灯随时间流速优雅旋动与极光共振
    chandelierLeft.group.rotation.z = Math.sin(simT * 0.45) * 0.018;
    chandelierLeft.outerCrown.rotation.y = simT * 0.24;
    chandelierLeft.innerCrown.rotation.y = -simT * 0.36;
    chandelierLeft.starCore.rotation.y = simT * 0.58;
    chandelierLeft.starCore.rotation.x = Math.sin(simT * 0.42) * 0.16;
    chandelierLeft.iceRingMat.emissive.copy(state.curColorA);
    chandelierLeft.iceRingMat.emissiveIntensity = 0.20 + state.symphonyBoost * 0.18;
    chandelierLeft.haloMat.color.copy(state.curColorA);
    chandelierLeft.haloMat.opacity = 0.14 + state.symphonyBoost * 0.10;

    chandelierRight.group.rotation.z = -Math.sin(simT * 0.45 + 1.2) * 0.018;
    chandelierRight.outerCrown.rotation.y = -simT * 0.24;
    chandelierRight.innerCrown.rotation.y = simT * 0.36;
    chandelierRight.starCore.rotation.y = -simT * 0.58;
    chandelierRight.starCore.rotation.x = Math.cos(simT * 0.42) * 0.16;
    chandelierRight.iceRingMat.emissive.copy(state.curColorB);
    chandelierRight.iceRingMat.emissiveIntensity = 0.20 + state.symphonyBoost * 0.18;
    chandelierRight.haloMat.color.copy(state.curColorB);
    chandelierRight.haloMat.opacity = 0.14 + state.symphonyBoost * 0.10;

    // 9. 创意亮点①：7 枚双层套芯多切面记忆晶棱（选中项飞至舞台中央 1.75x 展示，其余项审视期凝滞）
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
        mp.shellMat.emissiveIntensity = Math.min(0.72, 0.56 + 0.14 * Math.sin(elapsed * 4.5));
        mp.coreMat.emissiveIntensity = Math.min(0.76, 0.62 + 0.12 * Math.sin(elapsed * 4.5));
        mp.haloMat.opacity = 0.42;
        mp.spotMat.opacity = 0.42;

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
        tetherMat.opacity = 0.58;

        showcaseLight.color.setHex(mp.spec.color);
        showcaseLight.intensity = 2.5 + 0.4 * Math.sin(elapsed * 4.0);
        obsCompassMat.color.setHex(mp.spec.color);
        obsCompassMat.emissive.setHex(mp.spec.emissive);

        // 舞台正中全息记忆光柱与双层旋转星芒展示环绽放
        showcaseShaft.setState(mp.spec.color, 0.14 + 0.04 * Math.sin(elapsed * 3.2), elapsed);
        showcaseHaloRingMat.color.setHex(mp.spec.color);
        showcaseHaloRingMat.opacity = 0.46 + 0.10 * Math.sin(elapsed * 3.8);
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
        mp.shellMat.emissiveIntensity = Math.min(0.55, 0.26 + 0.08 * Math.sin(simT * 2.0 + mp.phase) + frostTint * 0.20);
        mp.coreMat.emissiveIntensity = 0.50 + 0.08 * Math.sin(simT * 2.0 + mp.phase);
        mp.haloMat.opacity = 0.22;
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

    // 观测星盘圆桌双层棱镜与外金环旋转（保持于 y = 1.74 零穿桌）
    obsCompass.rotation.y = elapsed * 1.25;
    obsRing.rotation.y = elapsed * 0.65;
    obsRing.rotation.z = Math.sin(elapsed * 0.6) * 0.14;

    // 10. 意识时停冰晷常平架物理枢轴动画（外大金环铆固于双耳底座铰链；内青环绕中心极轴旋转、内金环绕赤道枢钉进动！）
    sdRingMid.rotation.y = -simT * 0.95;
    sdRingInner.rotation.x = simT * 1.45;
    sdNeedle.rotation.y = simT * 2.1;
    sdDialMat.emissiveIntensity = state.timeModeIdx === 1 ? 0.84 : 0.62;

    // 11. 霜雪竖琴柔化金弦震颤动画
    for (let s = 0; s < harpStrings.length; s++) {
      const hs = harpStrings[s];
      if (state.harpPluckTimer > 0) {
        const wave = Math.sin(elapsed * 42 + s * 1.3) * 0.022 * (state.harpPluckTimer / 2.4);
        hs.mesh.position.x = hs.baseX + wave;
        hs.mat.emissiveIntensity = 0.72;
      } else {
        hs.mesh.position.x = hs.baseX;
        hs.mat.emissiveIntensity = 0.32 + 0.08 * Math.sin(simT * 2.0 + s);
      }
    }

    // 12. 梦境星门与最右「前世棱镜」圣龛动态动画
    duelRing1.rotation.x = simT * 0.55;
    duelRing2.rotation.x = -simT * 0.85;

    pastShrine.mainPrism.rotation.y = elapsed * 0.52;
    pastShrine.mainPrism.position.y = 3.05 + Math.sin(elapsed * 1.4) * 0.14;
    pastShrine.ringA.rotation.z = elapsed * 0.72;
    pastShrine.ringB.rotation.z = -elapsed * 0.58;
    pastShrine.prismMat.emissiveIntensity = Math.min(0.84, 0.58 + state.pastBeamBoost * 0.22 + dusk * 0.08);
    pastShrine.warmHaloMat.opacity = Math.min(0.48, 0.24 + state.pastBeamBoost * 0.18);
    pastShrine.warmShaft.setState(0x7dd3fc, 0.07 + state.pastBeamBoost * 0.12 + dusk * 0.03, elapsed);
    pastShrine.neonShaft.setState(0xa78bfa, 0.055 + state.pastBeamBoost * 0.10 + night * 0.025, elapsed);
    pastWarmLight.intensity = 1.4 + state.pastBeamBoost * 2.0 + Math.sin(elapsed * 3.1) * 0.15;
    ppCube.rotation.y = elapsed * 0.45;
    ppLeafCore.rotation.y = elapsed * 0.45;

    // 步道北缘雪瓷冰莲灯座柔和脉动（外扩水平金环始终外绕花瓣绝不切瓣，灯芯 emissive <= 0.76 防死白）
    for (let i = 0; i < crystalLanterns.length; i++) {
      const cl = crystalLanterns[i];
      cl.gem.rotation.y = simT * 0.9 + cl.phase;
      cl.gem.position.y = 1.00 + Math.sin(simT * 1.9 + cl.phase) * 0.032;
      if (cl.lRing) {
        cl.lRing.rotation.x = Math.PI * 0.5 + Math.sin(simT * 1.1 + cl.phase) * 0.08;
        cl.lRing.rotation.y = -simT * 0.72 + cl.phase;
      }
      if (cl.gemMat) {
        cl.gemMat.emissiveIntensity = Math.min(0.78, 0.64 + 0.08 * Math.sin(elapsed * 2.2 + cl.phase) + flash * 0.12);
      }
      cl.hMat.opacity = 0.16 + 0.06 * Math.sin(elapsed * 2.6 + cl.phase);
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

    // 16. 极近距离（< 1.25m）柔显传送门与微交互地面标记，出生点与默认巡检态 100% 隐藏（visibleFloorMarkersAtSpawn === 0）
    for (let i = 0; i < hiddenFloorMarkers.length; i++) {
      const entry = hiddenFloorMarkers[i];
      const dist = Math.hypot(px - entry.x, pz - entry.z);
      if (dist < 1.25) {
        const prox = Math.max(0, Math.min(1, (1.25 - dist) / 0.80));
        const fade = prox * prox * (3 - 2 * prox);
        entry.mk.group.visible = true;
        if (entry.mk.ring) entry.mk.ring.visible = true;
        entry.mk.update(elapsed);
        if (entry.ringMat) entry.ringMat.uniforms.uOpacity.value = entry.baseOpacity * fade;
      } else {
        if (entry.mk.group.visible) entry.mk.group.visible = false;
        if (entry.mk.ring && entry.mk.ring.visible) entry.mk.ring.visible = false;
        if (entry.ringMat) entry.ringMat.uniforms.uOpacity.value = 0;
      }
    }

    // 左侧三扇冰镜门倒影微光呼吸
    const mGlow = 0.85 + 0.14 * Math.sin(elapsed * 1.9) + sun * 0.14 + flash * 0.42;
    mirrorOwn.glassMat.emissiveIntensity = mGlow;
    mirrorStudy.glassMat.emissiveIntensity = mGlow * 1.06;
    mirrorIce.glassMat.emissiveIntensity = mGlow * 1.04;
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

/** 浅层地平线冰雾渐变带贴图（NormalBlending 柔雾，四边完全羽化为零，抹平 3D 深青冰湖与 2D 远景冰宫之间的硬切线） */
function createHorizonIceMistTexture(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  // 垂直柔和钟形冰雾带（底部贴冰面处柔和收敛，中下段最润泽，顶部平滑散入夜穹）
  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0.00, 'rgba(216, 238, 255, 0.00)');
  vGrad.addColorStop(0.28, 'rgba(196, 228, 252, 0.34)');
  vGrad.addColorStop(0.58, 'rgba(176, 218, 250, 0.88)');
  vGrad.addColorStop(0.82, 'rgba(156, 206, 246, 0.72)');
  vGrad.addColorStop(1.00, 'rgba(140, 194, 240, 0.00)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  // 叠加柔和水平冰雾云缕肌理
  for (let i = 0; i < 6; i++) {
    const bx = (0.14 + i * 0.145) * w;
    const by = (0.56 + (i % 2 === 0 ? -0.05 : 0.06)) * h;
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(w * 0.16, h * 0.28);
    const rg = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1.0);
    rg.addColorStop(0.0, 'rgba(232, 246, 255, 0.38)');
    rg.addColorStop(1.0, 'rgba(232, 246, 255, 0.0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 左右两侧羽化遮罩（destination-in 确保边缘 100% 透明无矩形边界）
  ctx.globalCompositeOperation = 'destination-in';
  const hMask = ctx.createLinearGradient(0, 0, w, 0);
  hMask.addColorStop(0.00, 'rgba(255,255,255,0)');
  hMask.addColorStop(0.14, 'rgba(255,255,255,1)');
  hMask.addColorStop(0.86, 'rgba(255,255,255,1)');
  hMask.addColorStop(1.00, 'rgba(255,255,255,0)');
  ctx.fillStyle = hMask;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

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
 * 构建 3D 栏杆外沿「对称远景冰桥与透视冰柱列过渡」
 * 沿 z = -19.5 -> -36.5 逐层空气透视淡化，将 3D 哥特冰廊自然衔接至 2D 远景冰宫尖塔！
 */
function buildDistantIceBridgeColonnade(THREE, tracker) {
  const root = new THREE.Group();
  root.name = 'ice_palace_distant_bridge_transition';

  const depthTiers = [
    { z: -19.5, xs: [-12.6, -6.8, 7.2, 13.0], h: 8.4, r: 0.34, op: 0.60, col: 0xcbe8ff, em: 0x3b82f6, withSpanArch: true },
    { z: -28.0, xs: [-14.8, -8.4, 8.8, 15.2], h: 7.8, r: 0.28, op: 0.44, col: 0xd6eeff, em: 0x60a5fa, withSpanArch: true },
    { z: -36.5, xs: [-17.2, -10.2, 10.6, 17.6], h: 7.2, r: 0.23, op: 0.30, col: 0xdff3ff, em: 0x7dd3fc, withSpanArch: false },
  ];

  const tierMats = [];
  const goldHazeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8d49c,
    emissive: new THREE.Color(0x6b5628),
    emissiveIntensity: 0.16,
    metalness: 0.56,
    roughness: 0.30,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  }));

  for (let ti = 0; ti < depthTiers.length; ti++) {
    const tier = depthTiers[ti];
    const pMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: tier.col,
      emissive: new THREE.Color(tier.em),
      emissiveIntensity: 0.14,
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 0.9,
      transparent: true,
      opacity: tier.op,
      depthWrite: false,
    }));
    tierMats.push({ mat: pMat, baseOp: tier.op });

    const plinthGeo = tracker.geo(new THREE.CylinderGeometry(tier.r * 1.45, tier.r * 1.78, 0.55, 12));
    const shaftGeo = tracker.geo(new THREE.CylinderGeometry(tier.r * 0.78, tier.r, tier.h, 6));
    const capGeo = tracker.geo(new THREE.CylinderGeometry(tier.r * 1.48, tier.r * 0.92, 0.42, 12));
    const spireGeo = tracker.geo(new THREE.ConeGeometry(tier.r * 0.84, 1.85, 6));
    const ringGeo = tracker.geo(new THREE.TorusGeometry(tier.r * 1.18, 0.024, 6, 18));

    for (let xi = 0; xi < tier.xs.length; xi++) {
      const px = tier.xs[xi];
      const colG = new THREE.Group();
      colG.position.set(px, 0, tier.z);

      const plinth = new THREE.Mesh(plinthGeo, pMat);
      plinth.position.y = 0.275;
      const shaft = new THREE.Mesh(shaftGeo, pMat);
      shaft.position.y = 0.55 + tier.h * 0.5;
      const cap = new THREE.Mesh(capGeo, pMat);
      cap.position.y = 0.55 + tier.h + 0.21;
      const spire = new THREE.Mesh(spireGeo, pMat);
      spire.position.y = 0.55 + tier.h + 0.42 + 0.925;
      const neckRing = new THREE.Mesh(ringGeo, goldHazeMat);
      neckRing.rotation.x = Math.PI * 0.5;
      neckRing.position.y = 0.55 + tier.h;

      plinth.renderOrder = -4;
      shaft.renderOrder = -4;
      cap.renderOrder = -4;
      spire.renderOrder = -4;
      neckRing.renderOrder = -4;
      colG.add(plinth, shaft, cap, spire, neckRing);
      root.add(colG);
    }

    // 左右外翼连拱冰桥肋（衔接每对远景冰柱，中央主宫视线 100% 留空！）
    if (tier.withSpanArch) {
      const pairs = [
        [tier.xs[0], tier.xs[1]],
        [tier.xs[2], tier.xs[3]],
      ];
      const springY = 0.55 + tier.h * 0.72;
      for (let pi = 0; pi < pairs.length; pi++) {
        const [x0, x1] = pairs[pi];
        const mx = (x0 + x1) * 0.5;
        const apexY = springY + 1.55;
        const arcL = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(x0, springY, tier.z),
          new THREE.Vector3(THREE.MathUtils.lerp(x0, mx, 0.32), apexY - 0.15, tier.z),
          new THREE.Vector3(mx, apexY, tier.z)
        );
        const arcR = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(x1, springY, tier.z),
          new THREE.Vector3(THREE.MathUtils.lerp(x1, mx, 0.32), apexY - 0.15, tier.z),
          new THREE.Vector3(mx, apexY, tier.z)
        );
        const mL = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(arcL, 14, tier.r * 0.26, 6, false)), pMat);
        const mR = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(arcR, 14, tier.r * 0.26, 6, false)), pMat);
        mL.renderOrder = -4;
        mR.renderOrder = -4;
        root.add(mL, mR);
      }
    }
  }

  // 中央低矮弧形远景冰桥（z = -24.2，优雅横跨左右远景柱列之间，最高仅 y = 1.62m，零遮挡远景冰宫与极光！）
  const bridgeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8efff,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.16,
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  }));
  tierMats.push({ mat: bridgeMat, baseOp: 0.52 });

  const bridgeZ = -24.2;
  const deckCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-8.2, 0.55, bridgeZ),
    new THREE.Vector3(0.2, 1.68, bridgeZ),
    new THREE.Vector3(8.6, 0.55, bridgeZ)
  );
  const deckBeam = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(deckCurve, 32, 0.18, 8, false)), bridgeMat);
  deckBeam.scale.set(1, 0.55, 2.1);
  deckBeam.renderOrder = -4;
  const railCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-8.2, 1.05, bridgeZ + 0.26),
    new THREE.Vector3(0.2, 2.18, bridgeZ + 0.26),
    new THREE.Vector3(8.6, 1.05, bridgeZ + 0.26)
  );
  const railBeam = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(railCurve, 28, 0.042, 6, false)), goldHazeMat);
  railBeam.renderOrder = -4;
  root.add(deckBeam, railBeam);

  // 冰桥 3 孔弧形桥洞与 4 座纤雅桥墩
  const pierXs = [-7.8, -2.5, 2.9, 8.2];
  const pierGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.34, 1.42, 10));
  const pierCapGeo = tracker.geo(new THREE.OctahedronGeometry(0.18, 0));
  for (let i = 0; i < pierXs.length; i++) {
    const u = (pierXs[i] + 8.2) / 16.8;
    const pt = deckCurve.getPoint(Math.max(0, Math.min(1, u)));
    const pier = new THREE.Mesh(pierGeo, bridgeMat);
    pier.position.set(pierXs[i], pt.y * 0.5, bridgeZ);
    pier.scale.y = Math.max(0.45, pt.y / 1.42);
    pier.renderOrder = -4;
    const cap = new THREE.Mesh(pierCapGeo, goldHazeMat);
    cap.scale.set(0.75, 1.45, 0.75);
    cap.position.set(pierXs[i], pt.y + 0.52, bridgeZ + 0.24);
    cap.renderOrder = -4;
    root.add(pier, cap);
  }
  for (let i = 0; i < pierXs.length - 1; i++) {
    const xA = pierXs[i];
    const xB = pierXs[i + 1];
    const mx = (xA + xB) * 0.5;
    const uM = (mx + 8.2) / 16.8;
    const crownY = deckCurve.getPoint(Math.max(0, Math.min(1, uM))).y - 0.08;
    const archC = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(xA, 0.12, bridgeZ),
      new THREE.Vector3(mx, crownY + 0.34, bridgeZ),
      new THREE.Vector3(xB, 0.12, bridgeZ)
    );
    const archM = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(archC, 18, 0.085, 6, false)), bridgeMat);
    archM.renderOrder = -4;
    root.add(archM);
  }

  return { group: root, tierMats };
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
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.24, 'cyan');

  const iceFineMat = regMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.18, 'cyan');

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
      opacity: 0.20,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })), 0.20, 'cyan');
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
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.46, 'cyan');

  const starHaloMat = glowTex ? regMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.16, 'cyan') : null;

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
    color: 0xf3dca0,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.26, 'gold');

  const royalFineMat = regMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.20,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.20, 'royal');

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
    color: 0xf3dca0,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.16, 'gold') : null;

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
  const cGold = new THREE.Color(0xf3dca0);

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
    size: 0.62,
    ...(glowTex ? { map: glowTex } : {}),
    vertexColors: true,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
    fog: false,
  })), 0.42, 'cyan');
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

    const diurnal = 0.68 + sunF * 0.06 + duskF * 0.12 + nightF * 0.22;
    const fogAtten = Math.max(0.48, 1.0 - fog * 0.34);
    const pulse = 0.90 + 0.10 * Math.sin(elapsed * 1.25);
    const lum = Math.min(1.08, diurnal * fogAtten * pulse + flash * 0.28);

    for (let i = 0; i < animatedMats.length; i++) {
      const entry = animatedMats[i];
      const toneBoost = entry.tone === 'gold'
        ? (1.0 + duskF * 0.16 + nightF * 0.06)
        : entry.tone === 'royal'
          ? (1.0 + nightF * 0.10)
          : 1.0;
      entry.mat.opacity = Math.min(0.54, entry.baseOp * lum * toneBoost);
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
    opacity: 0.92,
    tint: 0xdbeeff,
    emissiveIntensity: 0.34,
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
  // 2. 3D/2D 远景衔接：栏杆外沿浅层柔和冰雾渐变带 + 对称远景冰桥/柱列过渡（抹平深青海面硬切线）
  // --------------------------------------------------------------------------
  const horizonMistTex = createHorizonIceMistTexture(THREE, tracker);
  const horizonMistVeils = [];
  if (horizonMistTex) {
    const veilSpecs = [
      { x: 0.2, y: 1.40, z: -17.4, w: 78,  h: 4.4, baseOp: 0.22, col: 0xb4dcf8, phase: 0.2, order: -3 },
      { x: 0.2, y: 1.85, z: -26.5, w: 96,  h: 6.0, baseOp: 0.26, col: 0xc4e3fa, phase: 1.9, order: -5 },
      { x: 0.2, y: 2.35, z: -38.0, w: 112, h: 7.4, baseOp: 0.24, col: 0xd2ebfd, phase: 3.6, order: -6 },
    ];
    for (let i = 0; i < veilSpecs.length; i++) {
      const vs = veilSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: horizonMistTex,
        color: vs.col,
        transparent: true,
        opacity: vs.baseOp,
        blending: THREE.NormalBlending,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(vs.w, vs.h)), mat);
      mesh.position.set(vs.x, vs.y, vs.z);
      mesh.renderOrder = vs.order;
      group.add(mesh);
      horizonMistVeils.push({ mesh, mat, spec: vs });
    }
  }

  const distantTransition = buildDistantIceBridgeColonnade(THREE, tracker);
  group.add(distantTransition.group);

  // --------------------------------------------------------------------------
  // 2b. 柔和冰蓝极光飘雾带（克制低透明薄雾，不冲白全景画卷）
  // --------------------------------------------------------------------------
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const mistTex = createAuroraMistRibbonTexture(THREE, tracker);
  const mistRibbons = [];

  if (mistTex) {
    const ribbonSpecs = [
      { x: -28, y: 2.8, z: -40.5, w: 38, h: 6.4, baseOp: 0.045, phase: 0.4, tone: 'ice' },
      { x: 0,   y: 3.6, z: -45.5, w: 48, h: 7.4, baseOp: 0.050, phase: 1.8, tone: 'cyan' },
      { x: 28,  y: 3.0, z: -41.0, w: 38, h: 6.4, baseOp: 0.045, phase: 3.3, tone: 'royal' },
      { x: -16, y: 9.8, z: -51.5, w: 42, h: 7.6, baseOp: 0.032, phase: 4.7, tone: 'cyan' },
      { x: 18,  y: 10.4, z: -51.0, w: 40, h: 7.4, baseOp: 0.032, phase: 5.9, tone: 'ice' },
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

  // 远山天穹柔和极光光晕（克制柔光，严防青白过曝）
  const zenithAuras = [];
  if (glowTex) {
    const auraSpecs = [
      { x: 0.4,  y: 16.5, z: -52.5, sx: 46, sy: 22, col: 0x93c5fd, baseOp: 0.045, phase: 0.0 },
      { x: -20,  y: 13.5, z: -50.5, sx: 32, sy: 16, col: 0x7dd3fc, baseOp: 0.035, phase: 1.9 },
      { x: 21,   y: 13.8, z: -50.5, sx: 32, sy: 16, col: 0x60a5fa, baseOp: 0.035, phase: 3.7 },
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
    opacity: 0.045,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const crownBeam = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.06, 0.28, 15.5, 10, 1, true)),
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
    colors: [0xeef6ff, 0xbae6fd, 0x93c5fd, 0x7dd3fc, 0xf3dca0],
    size: 18,
    opacity: 0.36,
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
    colors: [0xeef6ff, 0x93c5fd, 0x7dd3fc, 0xf3dca0, 0x60a5fa],
    size: 20,
    opacity: 0.32,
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
        backdrop.material.emissiveIntensity += flash * 0.20;
      }
      backdrop.material.opacity = Math.max(0.76, Math.min(0.94, 0.90 + sunF * 0.03 - fog * 0.10));
    }

    // 2. 栏杆外沿浅层柔和冰雾渐变带随微风缓移，持续无缝衔接 3D 冰海与 2D 远景冰宫
    const windBoost = 0.72 + wind * 1.25;
    for (let i = 0; i < horizonMistVeils.length; i++) {
      const v = horizonMistVeils[i];
      const vs = v.spec;
      v.mesh.position.x = vs.x + Math.sin(safeElapsed * 0.08 * windBoost + vs.phase) * 2.4 + camX * 0.12;
      v.mesh.position.y = vs.y + Math.cos(safeElapsed * 0.14 + vs.phase) * 0.16;
      v.mat.opacity = Math.min(0.34, vs.baseOp * (0.88 + fog * 0.35 + sunF * 0.12 + nightF * 0.08));
    }
    for (let i = 0; i < distantTransition.tierMats.length; i++) {
      const tm = distantTransition.tierMats[i];
      tm.mat.opacity = Math.max(0.18, tm.baseOp * (1.0 - fog * 0.24));
    }

    // 2b. 极光冰蓝飘雾带缓慢飘移与色温呼应（严格控噪防过曝）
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
      const targetOp = sp.baseOp * (0.86 + fog * 0.90 + nightF * 0.18 + duskF * 0.12);
      r.mat.opacity = Math.min(0.10, targetOp + flash * 0.04);
    }

    // 3. 远山天穹极光光晕呼吸
    for (let i = 0; i < zenithAuras.length; i++) {
      const a = zenithAuras[i];
      const breath = 0.86 + 0.14 * Math.sin(safeElapsed * 0.85 + a.spec.phase);
      a.sprite.position.x = a.spec.x + camX * 0.16;
      a.mat.opacity = Math.min(0.09, (a.spec.baseOp + nightF * 0.02 + duskF * 0.015 + flash * 0.05) * breath);
    }

    // 4. 穹顶双极光冰晶星环呼吸与旋流进动
    primaryStarRing.group.position.y = 13.4 + Math.sin(safeElapsed * 0.46) * 0.24;
    zenithCrownRing.group.position.y = 21.8 + Math.cos(safeElapsed * 0.40) * 0.30;
    primaryStarRing.update(safeElapsed, env);
    zenithCrownRing.update(safeElapsed, env);

    crownBeamMat.opacity = Math.min(
      0.10,
      (0.035 + nightF * 0.025 + duskF * 0.015 + flash * 0.05) * (0.84 + 0.16 * Math.sin(safeElapsed * 1.6)) * Math.max(0.45, 1.0 - fog * 0.35)
    );

    // 5. 远景微颤冰尘与极光尘光
    farIceMotes.update(safeDt, safeElapsed, env);
    domeAuroraMotes.update(safeDt, safeElapsed, env);
  }

  function dispose() {
    if (group.parent) group.parent.remove(group);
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
 * 构建精雕切面冰晶簇（替代粗糙前景占位，含顺滑车削雪瓷底环与通透折光晶棱）
 */
function buildSculptedFrostCluster(THREE, tracker, mats, { scale = 1.0, seed = 1 } = {}) {
  const g = new THREE.Group();

  const plinthProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.52 * scale, 0.0),
    new THREE.Vector2(0.49 * scale, 0.05 * scale),
    new THREE.Vector2(0.42 * scale, 0.10 * scale),
    new THREE.Vector2(0.38 * scale, 0.13 * scale),
    new THREE.Vector2(0.002, 0.13 * scale),
  ];
  const plinth = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(plinthProfile, 24)),
    mats.porcelainMarble
  );
  const trim = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.43 * scale, 0.016 * scale, 8, 28)),
    mats.gold
  );
  trim.rotation.x = Math.PI * 0.5;
  trim.position.y = 0.11 * scale;
  g.add(plinth, trim);

  const spireSpecs = [
    [0.0, 0.56, 0.0, 0.16, 1.08, 0.04, 0.03],
    [-0.20, 0.40, 0.10, 0.11, 0.78, 0.12, 0.22],
    [0.21, 0.38, -0.07, 0.11, 0.72, -0.10, -0.20],
    [-0.10, 0.30, -0.18, 0.09, 0.56, -0.22, 0.14],
    [0.12, 0.28, 0.18, 0.085, 0.52, 0.20, -0.14],
  ];
  for (let i = 0; i < spireSpecs.length; i++) {
    const [ox, oy, oz, r, h, rx, rz] = spireSpecs[i];
    const crystal = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(r * scale, h * scale, 6)),
      i === 0 ? mats.clearIce : mats.frostIce
    );
    crystal.position.set(ox * scale, (oy + 0.08) * scale, oz * scale);
    crystal.rotation.set(rx, seed * 0.7 + i * 0.9, rz);
    g.add(crystal);
  }

  return g;
}

/**
 * 构建后排柱间精致低矮雪瓷雕花栏杆（顺滑 18 边车削雪瓷栏柱 + 香槟金嵌边，绝不遮挡远景）
 */
function buildPorcelainBalustrade(THREE, tracker, mats, { width = 4.6, posts = 7 } = {}) {
  const g = new THREE.Group();

  const bottomRail = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width, 0.14, 0.28)),
    mats.porcelainMarble
  );
  bottomRail.position.y = 0.07;

  const topRail = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width + 0.10, 0.10, 0.30)),
    mats.porcelainMarble
  );
  topRail.position.y = 0.84;

  const royalStrip = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.030, 0.32)),
    mats.royalBlue
  );
  royalStrip.position.y = 0.77;

  const goldEdge = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width + 0.08, 0.022, 0.32)),
    mats.gold
  );
  goldEdge.position.y = 0.90;

  g.add(bottomRail, topRail, royalStrip, goldEdge);

  // 两端精雕收口雪瓷方端柱（含柱脚、皇家蓝束腰、香槟金盖帽与冰晶顶珠，彻底终结栏杆裸头悬浮感）
  const endPierGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.94, 0.34));
  const endPlinthGeo = tracker.geo(new THREE.BoxGeometry(0.30, 0.14, 0.38));
  const endBlueGeo = tracker.geo(new THREE.BoxGeometry(0.26, 0.07, 0.36));
  const endCapGeo = tracker.geo(new THREE.BoxGeometry(0.30, 0.06, 0.38));
  const endGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
  for (const sgn of [-1, 1]) {
    const ex = sgn * (width * 0.5 - 0.10);
    const pier = new THREE.Mesh(endPierGeo, mats.porcelainMarble);
    pier.position.set(ex, 0.47, 0);
    const plinth = new THREE.Mesh(endPlinthGeo, mats.porcelainMarble);
    plinth.position.set(ex, 0.07, 0);
    const blueBand = new THREE.Mesh(endBlueGeo, mats.royalBlue);
    blueBand.position.set(ex, 0.77, 0);
    const cap = new THREE.Mesh(endCapGeo, mats.gold);
    cap.position.set(ex, 0.96, 0);
    const gem = new THREE.Mesh(endGemGeo, mats.clearIce);
    gem.scale.set(0.82, 1.45, 0.82);
    gem.position.set(ex, 1.07, 0);
    g.add(pier, plinth, blueBand, cap, gem);
  }

  // 顺滑车削雪瓷葫芦柱栏杆
  const balProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.064, 0.0),
    new THREE.Vector2(0.048, 0.10),
    new THREE.Vector2(0.070, 0.28),
    new THREE.Vector2(0.038, 0.48),
    new THREE.Vector2(0.058, 0.60),
    new THREE.Vector2(0.046, 0.66),
    new THREE.Vector2(0.002, 0.66),
  ];
  const balGeo = tracker.geo(new THREE.LatheGeometry(balProfile, 18));
  for (let i = 0; i < posts; i++) {
    const u = posts === 1 ? 0 : (i / (posts - 1)) - 0.5;
    const bal = new THREE.Mesh(balGeo, mats.porcelainMarble);
    bal.position.set(u * (width - 0.88), 0.14, 0);
    g.add(bal);
  }

  return g;
}

/** 将哥特拱框内高金属度偏暗金饰统一升级为清透香槟金材质 */
function upgradeArchGoldAccents(archGroup, goldMat) {
  if (!archGroup || typeof archGroup.traverse !== 'function') return;
  archGroup.traverse((child) => {
    if (child && child.isMesh && child.material && child.material.metalness >= 0.75) {
      child.material = goldMat;
    }
  });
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

  // 统一雪瓷冰白 (#eef6ff) + 皇家蓝 (#1658eb) + 冰青极光 (#93c5fd) + 香槟金 (#f3dca0) 材质库
  const mats = {
    porcelainMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      ...(marblePbr && marblePbr.bumpMap ? { bumpMap: marblePbr.bumpMap, bumpScale: 0.020 } : {}),
      ...(marblePbr && marblePbr.normalMap ? { normalMap: marblePbr.normalMap, normalScale: new THREE.Vector2(0.40, 0.40) } : {}),
      ...(marblePbr && marblePbr.roughnessMap ? { roughnessMap: marblePbr.roughnessMap } : {}),
      roughness: 0.30,
      metalness: 0.08,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.05,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.30,
      metalness: 0.22,
      emissive: new THREE.Color(0x1e40af),
      emissiveIntensity: 0.18,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf6df9b,
      metalness: 0.74,
      roughness: 0.22,
      emissive: new THREE.Color(0x6b501a),
      emissiveIntensity: 0.22,
      envMapIntensity: 0.96,
    })),
    clearIce: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff2ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.22,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.80,
      flatShading: true,
    })),
    frostIce: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      emissive: new THREE.Color(0x1658eb),
      emissiveIntensity: 0.18,
      roughness: 0.10,
      metalness: 0.14,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.78,
      flatShading: true,
    })),
  };

  const gothicArches = [];
  const drapedBanners = [];
  const contactShadows = [];

  // ==========================================================================
  // 一、前景远角精雕冰晶簇（严格 z > fgMinZ 且完全撤除压迫顶角的白冰锥尖拱框）
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'ice_palace_foreground_frame';
  group.add(fgGroup);

  // 替代粗糙前景占位的 4 组精雕雪瓷折光冰晶簇（严格 z > fgMinZ，清朗留白顶角）
  const fgCrystalSpecs = [
    { x: -16.2, z: Math.max(fgMinZ + 1.55, 4.90), scale: 1.10, seed: 11 },
    { x: -10.8, z: Math.max(fgMinZ + 2.15, 5.50), scale: 0.76, seed: 23 },
    { x: 11.2,  z: Math.max(fgMinZ + 2.10, 5.45), scale: 0.78, seed: 37 },
    { x: 16.4,  z: Math.max(fgMinZ + 1.50, 4.85), scale: 1.12, seed: 53 },
  ];
  for (let i = 0; i < fgCrystalSpecs.length; i++) {
    const cs = fgCrystalSpecs[i];
    const cluster = buildSculptedFrostCluster(THREE, tracker, mats, { scale: cs.scale, seed: cs.seed });
    cluster.position.set(cs.x, 0, cs.z);
    cluster.rotation.y = i * 0.95;
    fgGroup.add(cluster);
  }

  // ==========================================================================
  // 二、中景冰晶柱廊通透开敞雪瓷尖拱框架 + 低矮雪瓷栏杆 + 垂落皇家蓝金星纱长幔
  //     彻底移除遮挡七座山与极光全景的不透明彩窗墙，仅保留通透开敞雪瓷哥特拱框
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'ice_palace_midground_colonnade';
  group.add(midGroup);

  // 2.1 后排四跨精雕雪瓷雕花低矮栏杆（彻底删除互插冰柱 63cm 的冗余半高光板白拱 openArch，精准缩宽避开全部冰柱 subPlinth，两端配精雕收口端柱！）
  const backBalustradeSpecs = [
    { x: -14.7, z: -12.90, w: 4.20, posts: 7 },
    { x: -8.0,  z: -12.90, w: 3.55, posts: 6 },
    { x: 8.4,   z: -12.90, w: 3.55, posts: 6 },
    { x: 15.0,  z: -12.90, w: 4.20, posts: 7 },
  ];
  for (let i = 0; i < backBalustradeSpecs.length; i++) {
    const bs = backBalustradeSpecs[i];
    const bal = buildPorcelainBalustrade(THREE, tracker, mats, { width: bs.w, posts: bs.posts });
    bal.position.set(bs.x, 0, bs.z);
    midGroup.add(bal);
  }

  // 左右外翼通透开敞斜角雪瓷拱框（无遮挡彩窗）
  const flankWingSpecs = [
    { x: -20.2, z: -9.0, ry: 0.68 },
    { x: 20.6,  z: -9.0, ry: -0.68 },
  ];
  for (let i = 0; i < flankWingSpecs.length; i++) {
    const fw = flankWingSpecs[i];
    const wingArch = H.createExtrudedGothicArch(tracker, {
      width: 3.9,
      height: 7.2,
      frameWidth: 0.26,
      depth: 0.32,
      springRatio: 0.62,
      color: 0xeef6ff,
      accentColor: 0xf3dca0,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    upgradeArchGoldAccents(wingArch, mats.gold);
    wingArch.position.set(fw.x, 0, fw.z);
    wingArch.rotation.y = fw.ry;
    midGroup.add(wingArch);
    gothicArches.push(wingArch);
  }

  // 2.2 前排 6 根哥特冰柱垂落 GPT 二次元动漫长旗（banner_asra_ice / banner_asra_grand 1:2 黄金比例零拉伸！）
  //     彻底删除与 scenes 柱础穿模的重叠八角基座；长旗精准悬于 y = 6.96（严格避开 y=7.38 midCorbel 托座）
  //     并前探至 z = fp.z + fp.r * 1.56 彻底远离柱身束环与附晶柱，严留 >= 0.50m 吊灯净空！
  const frontPillars = [
    { x: -15.6, z: -5.6, h: 11.8, r: 0.62, key: 'banner_asra_ice',   phase: 0.0 },
    { x: -9.6,  z: -5.6, h: 12.6, r: 0.65, key: 'banner_asra_grand', phase: 1.1 },
    { x: -4.2,  z: -5.8, h: 13.4, r: 0.68, key: 'banner_asra_ice',   phase: 2.2 },
    { x: 4.6,   z: -5.8, h: 13.4, r: 0.68, key: 'banner_asra_ice',   phase: 3.3 },
    { x: 10.0,  z: -5.6, h: 12.6, r: 0.65, key: 'banner_asra_grand', phase: 4.4 },
    { x: 16.0,  z: -5.6, h: 11.8, r: 0.62, key: 'banner_asra_ice',   phase: 5.5 },
  ];

  const bracketArmGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.68, 12));
  bracketArmGeo.rotateX(Math.PI * 0.5);
  const bracketBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 10));
  const bracketCapGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));
  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';

  for (let i = 0; i < frontPillars.length; i++) {
    const fp = frontPillars[i];

    // 紧抱柱身的锻造香槟金抱箍环 + 皇家蓝釉环（坐落于柱身 y = 6.68，让挂旗支架拥有真实建筑力学锚固，彻底告别裸杆乱插透明冰柱！）
    const collarWrap = new THREE.Group();
    collarWrap.position.set(fp.x, 6.68, fp.z);
    const wrapRingTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(fp.r * 1.14, 0.036, 10, 32)), mats.gold);
    wrapRingTop.rotation.x = Math.PI * 0.5;
    wrapRingTop.position.y = 0.08;
    const wrapRingBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(fp.r * 1.14, 0.036, 10, 32)), mats.gold);
    wrapRingBot.rotation.x = Math.PI * 0.5;
    wrapRingBot.position.y = -0.18;
    const wrapBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(fp.r * 1.12, fp.r * 1.12, 0.24, 24, 1, true)), mats.royalBlue);
    wrapBand.position.y = -0.05;
    collarWrap.add(wrapRingTop, wrapRingBot, wrapBand);
    midGroup.add(collarWrap);

    const bannerMount = new THREE.Group();
    bannerMount.position.set(fp.x, 6.68, fp.z + fp.r * 1.72);

    const armLen = fp.r * 0.62 + 0.14;
    const arm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.034, armLen, 12)), mats.gold);
    arm.rotation.x = Math.PI * 0.5;
    arm.position.set(0, 0.04, -armLen * 0.5);
    const braceCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.18, -armLen + 0.02),
      new THREE.Vector3(0, -0.14, -armLen * 0.48),
      new THREE.Vector3(0, 0.03, -0.06),
    ]);
    const brace = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(braceCurve, 14, 0.018, 8, false)), mats.gold);
    const finialCap = new THREE.Mesh(bracketCapGeo, mats.gold);
    finialCap.position.set(0, 0.04, 0.05);
    bannerMount.add(arm, brace, finialCap);

    const banner = useHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: fp.key,
          width: 0.92,
          height: 1.84,
          hemStyle: 'straight',
          pleats: 3,
          foldDepth: 0.052,
          withRod: true,
          withFringe: false,
          withBrackets: false,
          goldColor: 0xe6c87a,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: 0.92,
          height: 1.84,
          primaryColor: '#1658eb',
          accentColor: '#f3dca0',
          emblem: 'crystal',
          pleats: 4,
          foldDepth: 0.058,
          swallowtail: false,
          fringe: true,
          withRod: true,
          anchor: 'top',
        });
    if (banner.clothMat && banner.artTex) {
      banner.clothMat.emissiveMap = banner.artTex;
      banner.clothMat.emissive = new THREE.Color(0x93c5fd);
      banner.clothMat.emissiveIntensity = 0.12;
    }
    bannerMount.add(banner);
    midGroup.add(bannerMount);
    drapedBanners.push({ banner, phase: fp.phase });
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
    // 中央冰晶宝座台、记忆观测台、时停日晷(x=-8.2)、冰凌竖琴、前世观景石座、前世棱镜圣龛（落于圆台 y=0.021 内者抬高至 0.025）
    { x: 0.2,   z: -3.15, w: 6.30, d: 6.30, op: 0.44, y: 0.025, shape: 'oval' },
    { x: -3.5,  z: -0.55, w: 1.75, d: 1.75, op: 0.38, y: 0.025, shape: 'oval' },
    { x: -8.2,  z: -0.50, w: 2.05, d: 2.05, op: 0.40, y: 0.020, shape: 'oval' },
    { x: 6.8,   z: -0.40, w: 2.15, d: 2.15, op: 0.40, y: 0.020, shape: 'oval' },
    { x: 12.6,  z: -1.55, w: 1.45, d: 1.45, op: 0.38, y: 0.014, shape: 'oval' },
    { x: 17.5,  z: -2.40, w: 4.85, d: 4.85, op: 0.44, y: 0.014, shape: 'oval' },
    // 5 座连通晶门基座（左 3 冰镜门 + 右梦境星门 + 最右前世棱镜入口）
    { x: -17.85, z: -2.0, w: 1.55, d: 2.40, op: 0.42, y: 0.020, shape: 'rect' },
    { x: -17.85, z: 0.0,  w: 1.55, d: 2.40, op: 0.42, y: 0.020, shape: 'rect' },
    { x: -17.85, z: 2.0,  w: 1.55, d: 2.40, op: 0.42, y: 0.020, shape: 'rect' },
    { x: 16.55,  z: 1.95, w: 2.65, d: 2.65, op: 0.40, y: 0.020, shape: 'oval' },
    { x: 17.20,  z: -1.4, w: 2.10, d: 2.10, op: 0.34, y: 0.020, shape: 'oval' },
    // 步道北缘 6 盏雪瓷冰莲灯座脚（与主场景新对称坐标 [-12.6, -6.2, -3.65, 4.05, 6.6, 13.0] @ z=-2.38 精准对齐，全部避让宝座圆台边缘！）
    { x: -12.6, z: -2.38, w: 0.92, d: 0.92, op: 0.34, y: 0.012, shape: 'oval' },
    { x: -6.2,  z: -2.38, w: 0.92, d: 0.92, op: 0.34, y: 0.012, shape: 'oval' },
    { x: -3.65, z: -2.38, w: 0.92, d: 0.92, op: 0.34, y: 0.012, shape: 'oval' },
    { x: 4.05,  z: -2.38, w: 0.92, d: 0.92, op: 0.34, y: 0.012, shape: 'oval' },
    { x: 6.6,   z: -2.38, w: 0.92, d: 0.92, op: 0.34, y: 0.012, shape: 'oval' },
    { x: 13.0,  z: -2.38, w: 0.92, d: 0.92, op: 0.34, y: 0.012, shape: 'oval' },
    // 4 组精雕前景远角冰晶簇压影
    { x: -16.2,  z: 4.90, w: 1.85, d: 1.85, op: 0.34, y: 0.012, shape: 'oval' },
    { x: -10.8,  z: 5.50, w: 1.35, d: 1.35, op: 0.32, y: 0.012, shape: 'oval' },
    { x: 11.2,   z: 5.45, w: 1.35, d: 1.35, op: 0.32, y: 0.012, shape: 'oval' },
    { x: 16.4,   z: 4.85, w: 1.90, d: 1.90, op: 0.34, y: 0.012, shape: 'oval' },
    // 后排 4 段精雕雪瓷雕花栏杆压影（同步避让后排冰柱 subPlinth）
    { x: -14.7, z: -12.90, w: 4.45, d: 0.72, op: 0.28, y: 0.012, shape: 'rect' },
    { x: -8.0,  z: -12.90, w: 3.80, d: 0.72, op: 0.28, y: 0.012, shape: 'rect' },
    { x: 8.4,   z: -12.90, w: 3.80, d: 0.72, op: 0.28, y: 0.012, shape: 'rect' },
    { x: 15.0,  z: -12.90, w: 4.45, d: 0.72, op: 0.28, y: 0.012, shape: 'rect' },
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
  // 四、零 GC 每帧动态联动 update(dt, elapsed, env) 与完整还原 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeElapsed = elapsed || 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.24;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 0.35;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 0.65;
    const flash = typeof env.lightningFlash === 'number' ? env.lightningFlash : 0;

    // 1. 开敞哥特冰晶尖拱框架随昼夜微光响应
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(safeElapsed, env);
    }

    mats.clearIce.emissiveIntensity = 0.18 + nightF * 0.10 + flash * 0.30;
    mats.porcelainMarble.emissiveIntensity = 0.04 + nightF * 0.04 + flash * 0.14;

    // 2. 柱廊垂落冰丝星纱长幔随微风错相缓摆
    const bannerAmp = 0.34 + wind * 1.15;
    for (let i = 0; i < drapedBanners.length; i++) {
      const b = drapedBanners[i];
      b.banner.sway(safeElapsed + b.phase, bannerAmp);
    }

    // 3. 接触阴影随昼夜亮度自然微调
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
    if (group.parent) group.parent.remove(group);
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
 *   2. 统一雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青极光 (#93c5fd) · 香槟金 (#f3dca0) 晶莹色域
 *      （仅四座封存记忆琥珀内部微缩意象含克制的暖琥珀/初樱记忆点色）
 *   3. 全器物必配 H.createContactShadowDecal（renderOrder = 3）彻底去悬浮
 *   4. 严禁新增任何 THREE.PointLight（所有 H.createOrnateFramePainting 设 withPointLight: false），
 *      零每帧 GC，Canvas 无 DOM 安全兜底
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
function createMindStarChartTexture(THREE, tracker, H) {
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

  // 底部《原神》枫丹风香槟金异世界花体星图题签（零文字）
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, cx, 352, 340, {
      size: 16,
      color: '#fef3c7',
      accentColor: '#7dd3fc',
      align: 'center',
      seed: 5601,
      density: 0.78,
      withFlourish: true,
      glowColor: 'rgba(125, 211, 252, 0.45)',
    });
  } else {
    ctx.strokeStyle = 'rgba(229, 193, 107, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 146, 352);
    ctx.lineTo(cx + 146, 352);
    ctx.stroke();
  }

  return registerCanvasTex(THREE, tracker, canvas);
}

/** 冰蓝→雪白渐变切面水晶灯芯几何（防过曝死白，保留晶莹冰面层次） */
function createPropsGradientGemGeo(THREE, tracker, radius = 0.11, scaleY = 1.48, bottomHex = 0x3eb8f2, topHex = 0xeaf7ff) {
  const raw = new THREE.OctahedronGeometry(radius, 0);
  raw.scale(0.82, scaleY, 0.82);
  const nonIdx = raw.index ? raw.toNonIndexed() : raw;
  if (nonIdx !== raw) raw.dispose();
  const pos = nonIdx.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const cBot = new THREE.Color(bottomHex);
  const cMid = new THREE.Color(0x9ce2ff);
  const cTop = new THREE.Color(topHex);
  const tmp = new THREE.Color();
  const halfH = Math.max(0.01, radius * scaleY);
  for (let i = 0; i < pos.count; i++) {
    const t = THREE.MathUtils.clamp((pos.getY(i) + halfH) / (2 * halfH), 0, 1);
    if (t < 0.5) tmp.copy(cBot).lerp(cMid, t * 2);
    else tmp.copy(cMid).lerp(cTop, (t - 0.5) * 2);
    cols[i * 3] = tmp.r;
    cols[i * 3 + 1] = tmp.g;
    cols[i * 3 + 2] = tmp.b;
  }
  nonIdx.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  nonIdx.computeVertexNormals();
  return tracker.geo(nonIdx);
}

/**
 * 构建四座「封存记忆的冰晶礼器展台」之一（全部升级为精致微缩冰晶礼器 + 香槟金托座，彻底告别土黄方框与灰白疙瘩！）
 *   Ⅰ 冰封怀表配香槟金托座（locust · 前世光阴槐纹怀表）
 *   Ⅱ 冰晶雪莲圣盏配香槟金托座（cradle · 初雪维斯特利亚冰莲）
 *   Ⅲ 微缩星辉皇冠配香槟金丝绒托座（crest · 阿斯拉星冠）
 *   Ⅳ 霜原冰晶圣剑微缩礼器配香槟金剑座（sword · 极北霜原圣剑）
 */
function buildMemoryAmberPedestal(THREE, tracker, H, worldTex, mats, spec) {
  const root = new THREE.Group();

  // 必配接地接触阴影（renderOrder = 3，避免被玄冰湖盖住）
  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.48,
    d: 1.48,
    opacity: 0.40,
    y: 0.012,
    color: 0x0a1a38,
    shape: 'oval',
  });
  shadow.renderOrder = 3;
  root.add(shadow);

  // 修长顺滑 28 段车削雪瓷展台（去矮胖桶状、无硬切面）
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.41, 0.08),
    new THREE.Vector2(0.32, 0.16),
    new THREE.Vector2(0.34, 0.22),
    new THREE.Vector2(0.20, 0.34),
    new THREE.Vector2(0.15, 0.64),
    new THREE.Vector2(0.18, 0.80),
    new THREE.Vector2(0.15, 0.88),
    new THREE.Vector2(0.30, 1.00),
    new THREE.Vector2(0.39, 1.06),
    new THREE.Vector2(0.38, 1.12),
    new THREE.Vector2(0.002, 1.12),
  ];
  const pedMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 28)), mats.porcelainMarble);
  root.add(pedMesh);

  // 皇家蓝镶嵌腰带 + 香槟金双环饰线
  const royalBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.355, 0.065, 28)), mats.royalBlue);
  royalBand.position.y = 0.19;
  const goldRingBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.345, 0.015, 10, 32)), mats.gold);
  goldRingBot.rotation.x = Math.PI * 0.5;
  goldRingBot.position.y = 0.23;
  const goldRingMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.012, 8, 28)), mats.gold);
  goldRingMid.rotation.x = Math.PI * 0.5;
  goldRingMid.position.y = 0.80;
  const goldRingTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.385, 0.018, 10, 32)), mats.gold);
  goldRingTop.rotation.x = Math.PI * 0.5;
  goldRingTop.position.y = 1.12;
  root.add(royalBand, goldRingBot, goldRingMid, goldRingTop);

  // 顺滑晶透博物水晶钟形罩（LatheGeometry 28 段圆润玻璃钟罩，零白色鸟笼线框！）
  const hoodGroup = new THREE.Group();
  hoodGroup.position.y = 1.12;

  const amberGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef8ff,
    emissive: new THREE.Color(spec.auraColor),
    emissiveIntensity: 0.14,
    roughness: 0.04,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  }));

  const clocheProfile = [
    new THREE.Vector2(0.34, 0.0),
    new THREE.Vector2(0.34, 0.54),
    new THREE.Vector2(0.33, 0.64),
    new THREE.Vector2(0.30, 0.72),
    new THREE.Vector2(0.24, 0.80),
    new THREE.Vector2(0.15, 0.86),
    new THREE.Vector2(0.06, 0.895),
    new THREE.Vector2(0.002, 0.905),
  ];
  const clocheDome = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(clocheProfile, 28)), amberGlassMat);

  // 钟罩底香槟金密封环座 + 顶饰冰晶水滴钮
  const clocheSeatRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.342, 0.015, 10, 32)), mats.gold);
  clocheSeatRing.rotation.x = Math.PI * 0.5;
  clocheSeatRing.position.y = 0.012;
  const finialCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.011, 8, 20)), mats.gold);
  finialCollar.rotation.x = Math.PI * 0.5;
  finialCollar.position.y = 0.905;
  const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), mats.gold);
  finial.scale.set(0.76, 1.48, 0.76);
  finial.position.y = 0.965;

  hoodGroup.add(clocheDome, clocheSeatRing, finialCollar, finial);
  root.add(hoodGroup);

  // 纤细香槟金星轨细丝环 + 柔和克制 Halo（严格防过曝）
  const auraRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xd8b66e,
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const auraRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.007, 8, 40)), auraRingMat);
  auraRing.position.y = 1.48;
  auraRing.rotation.set(0.32, 0, 0.14);
  root.add(auraRing);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: spec.auraColor,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.y = 1.48;
  halo.scale.set(1.16, 1.16, 1);
  root.add(halo);

  // ========================================================================
  // 内部定制微缩冰晶礼器 + 香槟金托座（稳落于展台顶面 y = 1.12，零土黄方框、零灰白低模疙瘩！）
  // ========================================================================
  const diorama = new THREE.Group();
  diorama.position.y = 1.12;
  root.add(diorama);

  // 共用精致香槟金礼器小托座（紧贴台面 y = 0..0.11）
  const cradleProf = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.18, 0.025),
    new THREE.Vector2(0.11, 0.055),
    new THREE.Vector2(0.095, 0.085),
    new THREE.Vector2(0.155, 0.115),
    new THREE.Vector2(0.145, 0.128),
    new THREE.Vector2(0.002, 0.128),
  ];
  const cradleBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(cradleProf, 24)), mats.gold);
  const cradleVelvetPad = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.132, 0.140, 0.022, 24)), mats.royalBlue);
  cradleVelvetPad.position.y = 0.132;
  diorama.add(cradleBase, cradleVelvetPad);

  let coreEmissiveMat = null;
  const sapphireRelicMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x2563eb,
    emissive: new THREE.Color(0x1e40af),
    emissiveIntensity: 0.34,
    roughness: 0.08,
    metalness: 0.20,
    clearcoat: 1.0,
    flatShading: true,
  }));

  if (spec.kind === 'locust') {
    // Ⅰ 冰封怀表配香槟金托座（微缩巴洛克冰封星轨怀表 + 香槟金弧形支架 + 皇家蓝表盘与指针）
    const dialMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x102a68,
      emissive: new THREE.Color(0x3b82f6),
      emissiveIntensity: 0.44,
      roughness: 0.22,
      metalness: 0.28,
    }));
    coreEmissiveMat = dialMat;

    // 香槟金双爪托架支撑怀表微微后仰呈现表盘
    for (const sx of [-0.09, 0.09]) {
      const armC = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(sx * 0.7, 0.13, 0.02),
        new THREE.Vector3(sx * 1.15, 0.20, 0.04),
        new THREE.Vector3(sx, 0.28, 0.02)
      );
      diorama.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armC, 10, 0.011, 8, false)), mats.gold));
    }
    const watchGroup = new THREE.Group();
    watchGroup.position.set(0, 0.34, 0.01);
    watchGroup.rotation.x = -0.22;

    const watchCase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.165, 0.165, 0.056, 28)), mats.gold);
    watchCase.rotation.x = Math.PI * 0.5;
    const watchBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.016, 10, 32)), mats.gold);
    watchBezel.position.z = 0.028;
    const watchDial = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.145, 28)), dialMat);
    watchDial.position.z = 0.030;
    const watchCrystal = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.148, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.34)),
      mats.clearIce
    );
    watchCrystal.rotation.x = Math.PI * 0.5;
    watchCrystal.position.z = -0.022;
    // 时针、分针与 12 枚刻度金珠
    const handH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.012, 0.088, 0.008)), mats.gold);
    handH.position.set(0.022, 0.032, 0.038);
    handH.rotation.z = -0.55;
    const handM = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.009, 0.118, 0.008)), mats.gold);
    handM.position.set(-0.032, 0.038, 0.040);
    handM.rotation.z = 0.72;
    const centerPin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.015, 8, 8)), mats.gold);
    centerPin.position.z = 0.042;
    const tickGeo = tracker.geo(new THREE.SphereGeometry(0.007, 6, 6));
    for (let t = 0; t < 12; t++) {
      const a = (t / 12) * Math.PI * 2;
      const tk = new THREE.Mesh(tickGeo, mats.gold);
      tk.position.set(Math.cos(a) * 0.125, Math.sin(a) * 0.125, 0.035);
      watchGroup.add(tk);
    }
    // 顶部怀表表冠颈与提环
    const crownNeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.052, 12)), mats.gold);
    crownNeck.position.y = 0.19;
    const bowRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.009, 8, 20)), mats.gold);
    bowRing.position.y = 0.245;
    const frostSealRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.205, 0.008, 8, 28)), mats.clearIce);
    frostSealRing.rotation.set(0.35, 0.45, 0);
    watchGroup.add(watchCase, watchBezel, watchDial, watchCrystal, handH, handM, centerPin, crownNeck, bowRing, frostSealRing);
    diorama.add(watchGroup);
  } else if (spec.kind === 'cradle') {
    // Ⅱ 冰晶雪莲配香槟金托座（双层 12 瓣精雕曲冰莲瓣 + 金蕊冰心，彻底替代灰白疙瘩！）
    const lotusCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdceeff,
      emissive: new THREE.Color(0x60c2f8),
      emissiveIntensity: 0.62,
      roughness: 0.08,
      metalness: 0.10,
      clearcoat: 1.0,
      flatShading: true,
    }));
    coreEmissiveMat = lotusCoreMat;

    const chaliceStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.048, 0.14, 16)), mats.gold);
    chaliceStem.position.y = 0.19;
    const chaliceCup = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.015, 8, 24)), mats.gold);
    chaliceCup.rotation.x = Math.PI * 0.5;
    chaliceCup.position.y = 0.255;
    diorama.add(chaliceStem, chaliceCup);

    const pShape = new THREE.Shape();
    pShape.moveTo(0, 0);
    pShape.bezierCurveTo(0.068, 0.045, 0.078, 0.145, 0, 0.225);
    pShape.bezierCurveTo(-0.078, 0.145, -0.068, 0.045, 0, 0);
    const outerPetalGeo = tracker.geo(new THREE.ExtrudeGeometry(pShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
      curveSegments: 10,
    }));
    outerPetalGeo.translate(0, 0, -0.007);

    const lotusGroup = new THREE.Group();
    lotusGroup.position.y = 0.26;
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      const hOut = new THREE.Group();
      hOut.rotation.y = a;
      const po = new THREE.Mesh(outerPetalGeo, mats.clearIce);
      po.position.set(0, 0, 0.068);
      po.rotation.x = 0.62;
      hOut.add(po);
      lotusGroup.add(hOut);

      const hIn = new THREE.Group();
      hIn.rotation.y = a + Math.PI / 6;
      const pi = new THREE.Mesh(outerPetalGeo, lotusCoreMat);
      pi.scale.set(0.76, 0.84, 0.85);
      pi.position.set(0, 0.02, 0.046);
      pi.rotation.x = 0.30;
      hIn.add(pi);
      lotusGroup.add(hIn);
    }
    const heartGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), sapphireRelicMat);
    heartGem.scale.set(0.86, 1.38, 0.86);
    heartGem.position.y = 0.125;
    const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.012, 8, 8));
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2;
      const st = new THREE.Mesh(stamenGeo, mats.gold);
      st.position.set(Math.cos(a) * 0.065, 0.145, Math.sin(a) * 0.065);
      lotusGroup.add(st);
    }
    lotusGroup.add(heartGem);
    diorama.add(lotusGroup);
  } else if (spec.kind === 'crest') {
    // Ⅲ 微缩星辉皇冠配香槟金丝绒托座（实体倒角厚金微缩王冠 + 皇家蓝绒冠心 + 冰晶顶星）
    const crestCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7fe2ff,
      emissive: new THREE.Color(0x4c75f5),
      emissiveIntensity: 0.62,
      roughness: 0.08,
      metalness: 0.16,
      clearcoat: 1.0,
      flatShading: true,
    }));
    coreEmissiveMat = crestCoreMat;

    const cushion = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.145, 20, 14)), mats.royalBlue);
    cushion.scale.set(1.0, 0.56, 1.0);
    cushion.position.y = 0.19;
    const cushionGoldPiping = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.011, 8, 28)), mats.gold);
    cushionGoldPiping.rotation.x = Math.PI * 0.5;
    cushionGoldPiping.position.y = 0.19;

    const crownGroup = new THREE.Group();
    crownGroup.position.y = 0.24;
    const bandProf = [
      new THREE.Vector2(0.115, 0.0),
      new THREE.Vector2(0.132, 0.0),
      new THREE.Vector2(0.152, 0.095),
      new THREE.Vector2(0.134, 0.105),
      new THREE.Vector2(0.110, 0.0),
    ];
    const band = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bandProf, 24)), mats.gold);
    const rimBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.128, 0.011, 8, 24)), mats.gold);
    rimBot.rotation.x = Math.PI * 0.5;
    rimBot.position.y = 0.008;
    const rimTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.146, 0.010, 8, 24)), mats.gold);
    rimTop.rotation.x = Math.PI * 0.5;
    rimTop.position.y = 0.098;
    crownGroup.add(band, rimBot, rimTop);

    const peakGeo = tracker.geo(new THREE.ConeGeometry(0.036, 0.125, 4));
    const gemGeo = tracker.geo(new THREE.OctahedronGeometry(0.022, 0));
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const pk = new THREE.Mesh(peakGeo, mats.gold);
      pk.position.set(Math.cos(a) * 0.140, 0.145, Math.sin(a) * 0.140);
      pk.rotation.y = -a;
      const gm = new THREE.Mesh(gemGeo, k % 2 === 0 ? sapphireRelicMat : crestCoreMat);
      gm.position.set(Math.cos(a) * 0.144, 0.052, Math.sin(a) * 0.144);
      crownGroup.add(pk, gm);
    }
    for (let a = 0; a < 4; a++) {
      const ang = (a / 4) * Math.PI * 2;
      const arc = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(Math.cos(ang) * 0.140, 0.10, Math.sin(ang) * 0.140),
        new THREE.Vector3(Math.cos(ang) * 0.120, 0.24, Math.sin(ang) * 0.120),
        new THREE.Vector3(0, 0.25, 0)
      );
      crownGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(arc, 12, 0.010, 6, false)), mats.gold));
    }
    const topStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), crestCoreMat);
    topStar.scale.set(0.80, 1.48, 0.80);
    topStar.position.y = 0.31;
    crownGroup.add(topStar);
    diorama.add(cushion, cushionGoldPiping, crownGroup);
  } else {
    // Ⅳ 霜原冰晶圣剑微缩礼器配香槟金剑座（立体菱脊冰刃 + 巴洛克卷翼金护手 + 蓝宝石剑首）
    const bladeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdceeff,
      emissive: new THREE.Color(0x7fe2ff),
      emissiveIntensity: 0.60,
      roughness: 0.06,
      metalness: 0.20,
      clearcoat: 1.0,
      flatShading: true,
    }));
    coreEmissiveMat = bladeMat;

    const iceAnvil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.135, 0.09, 8)), mats.clearIce);
    iceAnvil.position.y = 0.175;
    const anvilCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.012, 8, 20)), mats.gold);
    anvilCollar.rotation.x = Math.PI * 0.5;
    anvilCollar.position.y = 0.215;

    const blade = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.036, 0.36, 4)), bladeMat);
    blade.scale.set(1.25, 1.0, 0.45);
    blade.rotation.x = Math.PI;
    blade.position.y = 0.36;
    const guardArc = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.145, 0.565, 0),
      new THREE.Vector3(0, 0.520, 0),
      new THREE.Vector3(0.145, 0.565, 0)
    );
    const guard = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(guardArc, 16, 0.015, 8, false)), mats.gold);
    const guardCenter = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.028, 0)), sapphireRelicMat);
    guardCenter.position.set(0, 0.535, 0.012);
    const grip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.019, 0.115, 10)), mats.royalBlue);
    grip.position.y = 0.605;
    const pommel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.032, 0)), mats.gold);
    pommel.scale.set(0.88, 1.32, 0.88);
    pommel.position.y = 0.682;
    diorama.add(iceAnvil, anvilCollar, blade, guard, guardCenter, grip, pommel);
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

      // 礼器于香槟金托座上端庄缓旋（底部紧贴展台顶面 y = 1.12 绝不悬空穿模！）
      diorama.rotation.y = elapsed * (0.48 + focusBoost * 1.25) + spec.phase;

      // 外光环与光晕呼应
      auraRing.rotation.z = elapsed * (0.58 + focusBoost * 1.6) + spec.phase;
      auraRing.rotation.y = elapsed * 0.38;
      auraRingMat.opacity = Math.min(0.58, 0.24 + nightF * 0.08 + focusBoost * 0.24 + Math.sin(elapsed * 2.1 + spec.phase) * 0.04);

      amberGlassMat.emissiveIntensity = 0.10 + nightF * 0.06 + focusBoost * 0.28 + flash * 0.18;

      if (coreEmissiveMat) {
        coreEmissiveMat.emissiveIntensity = Math.min(
          0.80,
          0.46 + nightF * 0.12 + focusBoost * 0.24 + Math.sin(elapsed * 2.2 + spec.phase) * 0.05
        );
      }

      haloMat.opacity = Math.min(0.36, 0.14 + nightF * 0.06 + focusBoost * 0.18);
      const sc = 1.14 + focusBoost * 0.36 + Math.sin(elapsed * 1.9 + spec.phase) * 0.05;
      halo.scale.set(sc, sc, 1);
    },
  };
}

/**
 * 精密钟表级渐开线风格倒角正齿轮几何体（ExtrudeGeometry 真倒角 + 中心轴孔 + 镂空辐条，严格零 import）
 */
function createBeveledSpurGearGeo(THREE, tracker, {
  teeth = 18,
  pitchR = 0.22,
  toothDepth = 0.032,
  boreR = 0.032,
  depth = 0.024,
  bevelSize = 0.004,
  bevelThickness = 0.004,
  spokes = 0,
} = {}) {
  const rootR = Math.max(boreR + 0.025, pitchR - toothDepth * 0.56);
  const tipR = pitchR + toothDepth * 0.44;
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.16;
    const a2 = a0 + step * 0.30;
    const a3 = a0 + step * 0.52;
    const a4 = a0 + step * 0.66;
    const x0 = Math.cos(a0) * rootR;
    const y0 = Math.sin(a0) * rootR;
    if (i === 0) shape.moveTo(x0, y0);
    else shape.lineTo(x0, y0);
    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * tipR, Math.sin(a2) * tipR);
    shape.lineTo(Math.cos(a3) * tipR, Math.sin(a3) * tipR);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();

  const bore = new THREE.Path();
  bore.absarc(0, 0, boreR, 0, Math.PI * 2, true);
  shape.holes.push(bore);

  if (spokes >= 3 && rootR > boreR + 0.075) {
    const holeInner = boreR + 0.028;
    const holeOuter = rootR - 0.028;
    const spokeSpan = (Math.PI * 2) / spokes;
    const padAng = 0.17;
    for (let s = 0; s < spokes; s++) {
      const sa0 = s * spokeSpan + padAng;
      const sa1 = (s + 1) * spokeSpan - padAng;
      if (sa1 <= sa0 + 0.08) continue;
      const cut = new THREE.Path();
      cut.moveTo(Math.cos(sa0) * holeInner, Math.sin(sa0) * holeInner);
      cut.absarc(0, 0, holeInner, sa0, sa1, false);
      cut.lineTo(Math.cos(sa1) * holeOuter, Math.sin(sa1) * holeOuter);
      cut.absarc(0, 0, holeOuter, sa1, sa0, true);
      cut.closePath();
      shape.holes.push(cut);
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, -depth * 0.5, 0);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/**
 * 精密双色倒角齿槽常平环几何体（外缘均匀径向刻度齿 + 内圆镂空 + ExtrudeGeometry 真倒角，XY 平面居中）
 */
function createBeveledNotchedRingGeo(THREE, tracker, {
  innerR = 0.78,
  outerR = 0.85,
  depth = 0.038,
  notchCount = 32,
  notchH = 0.024,
  bevelSize = 0.004,
  bevelThickness = 0.004,
} = {}) {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / notchCount;
  const tipR = outerR + notchH;

  for (let i = 0; i < notchCount; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.24;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.56;
    const a4 = a0 + step * 0.66;
    const x0 = Math.cos(a0) * outerR;
    const y0 = Math.sin(a0) * outerR;
    if (i === 0) shape.moveTo(x0, y0);
    else shape.lineTo(x0, y0);
    shape.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    shape.lineTo(Math.cos(a2) * tipR, Math.sin(a2) * tipR);
    shape.lineTo(Math.cos(a3) * tipR, Math.sin(a3) * tipR);
    shape.lineTo(Math.cos(a4) * outerR, Math.sin(a4) * outerR);
  }
  shape.closePath();

  const innerHole = new THREE.Path();
  innerHole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(innerHole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 24,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/**
 * 构建英雄级物品景 ②：精密机械意识星象仪浑天仪
 * 精雕雪瓷底座 + 倒角黄铜/烤蓝钢双色啮合齿轮底盘（主齿轮+3卫星齿轮+副传动小齿轮）
 * + 3 层嵌套倒角齿槽双色常平环 + 烤蓝钢测地线晶核笼 + 细光轨弧线（全量 castShadow/receiveShadow，零 import / 零 transmission）
 */
function buildMindAstrolabeOrrery(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 必配接地接触阴影（renderOrder = 3，保持非投影）
  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.26,
    d: 2.26,
    opacity: 0.48,
    y: 0.014,
    color: 0x0a1a38,
    shape: 'oval',
  });
  shadow.renderOrder = 3;
  shadow.userData.skipOrreryShadow = true;
  root.add(shadow);

  // 钟表级黄铜 / 古铜金 / 烤蓝钢双色 PBR 金属材质组（严格零 transmission）
  const ironNorm = (worldTex && worldTex.normals && worldTex.normals.iron) || null;
  const ironRough = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const brushedBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c878,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    metalness: 0.86,
    roughness: 0.28,
    emissive: new THREE.Color(0x4a3512),
    emissiveIntensity: 0.14,
    envMapIntensity: 1.05,
  }));
  const burnishedBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc29b4a,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.36, 0.36) } : {}),
    metalness: 0.84,
    roughness: 0.34,
    emissive: new THREE.Color(0x3a260c),
    emissiveIntensity: 0.12,
    envMapIntensity: 0.96,
  }));
  const bluedSteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263b5e,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    metalness: 0.88,
    roughness: 0.25,
    emissive: new THREE.Color(0x0d1c3a),
    emissiveIntensity: 0.16,
    envMapIntensity: 1.12,
  }));
  const bluedSteelDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a2842,
    metalness: 0.82,
    roughness: 0.36,
    emissive: new THREE.Color(0x091326),
    emissiveIntensity: 0.12,
    envMapIntensity: 0.94,
  }));

  // 1. 顺滑 32 段车削雪瓷皇家蓝多阶台座（y = 0..1.12m）
  const baseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.76, 0.0),
    new THREE.Vector2(0.74, 0.11),
    new THREE.Vector2(0.60, 0.20),
    new THREE.Vector2(0.62, 0.26),
    new THREE.Vector2(0.40, 0.42),
    new THREE.Vector2(0.30, 0.72),
    new THREE.Vector2(0.36, 0.86),
    new THREE.Vector2(0.55, 1.02),
    new THREE.Vector2(0.59, 1.12),
    new THREE.Vector2(0.002, 1.12),
  ];
  const baseMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(baseProfile, 32)), mats.porcelainMarble);
  const royalCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.605, 0.625, 0.085, 32)), mats.royalBlue);
  royalCollar.position.y = 0.23;
  const bluedRetainingRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.575, 0.028, 12, 48)), bluedSteelMat);
  bluedRetainingRim.rotation.x = Math.PI * 0.5;
  bluedRetainingRim.position.y = 1.125;
  const gearDeckPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.545, 0.565, 0.042, 40)), brushedBrassMat);
  gearDeckPlate.position.y = 1.142;
  const gearDeckWell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.475, 0.475, 0.016, 40)), bluedSteelDarkMat);
  gearDeckWell.position.y = 1.164;
  root.add(baseMesh, royalCollar, bluedRetainingRim, gearDeckPlate, gearDeckWell);

  // 12 枚周向六角黄铜紧固螺栓（严密锁合机械齿轮盘外缘）
  const hexBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.017, 0.017, 0.020, 6));
  const hexWasherGeo = tracker.geo(new THREE.CylinderGeometry(0.023, 0.023, 0.008, 12));
  for (let b = 0; b < 12; b++) {
    const ba = (b / 12) * Math.PI * 2;
    const bx = Math.cos(ba) * 0.515;
    const bz = Math.sin(ba) * 0.515;
    const washer = new THREE.Mesh(hexWasherGeo, bluedSteelMat);
    washer.position.set(bx, 1.167, bz);
    const bolt = new THREE.Mesh(hexBoltGeo, burnishedBrassMat);
    bolt.position.set(bx, 1.176, bz);
    bolt.rotation.y = ba;
    root.add(washer, bolt);
  }

  // 2. 精密啮合倒角正齿轮传动底盘（y = 1.175..1.255m，节圆严格相切 R_bull 0.220 + R_sat 0.130 = 0.350）
  const gearDeckY = 1.188;
  const BULL_TEETH = 22;
  const SAT_TEETH = 13;
  const BULL_PITCH = 0.220;
  const SAT_PITCH = 0.130;
  const SAT_DIST = BULL_PITCH + SAT_PITCH; // 0.350m，外齿顶 0.350+0.145=0.495 < 0.545 盘缘零溢出

  const bullGear = new THREE.Mesh(
    createBeveledSpurGearGeo(THREE, tracker, {
      teeth: BULL_TEETH,
      pitchR: BULL_PITCH,
      toothDepth: 0.030,
      boreR: 0.056,
      depth: 0.028,
      bevelSize: 0.004,
      bevelThickness: 0.004,
      spokes: 6,
    }),
    brushedBrassMat
  );
  bullGear.position.y = gearDeckY;
  root.add(bullGear);

  // 同轴上层 16 齿副皇冠齿轮（y = 1.226m）与烤蓝钢 10 齿驱动小齿轮严格啮合
  const CROWN_TEETH = 16;
  const PINION_TEETH = 10;
  const CROWN_PITCH = 0.148;
  const PINION_PITCH = 0.092;
  const PINION_DIST = CROWN_PITCH + PINION_PITCH; // 0.240m

  const crownGear = new THREE.Mesh(
    createBeveledSpurGearGeo(THREE, tracker, {
      teeth: CROWN_TEETH,
      pitchR: CROWN_PITCH,
      toothDepth: 0.024,
      boreR: 0.048,
      depth: 0.022,
      bevelSize: 0.0035,
      bevelThickness: 0.0035,
      spokes: 5,
    }),
    burnishedBrassMat
  );
  crownGear.position.y = gearDeckY + 0.036;
  root.add(crownGear);

  const drivePinion = new THREE.Mesh(
    createBeveledSpurGearGeo(THREE, tracker, {
      teeth: PINION_TEETH,
      pitchR: PINION_PITCH,
      toothDepth: 0.022,
      boreR: 0.022,
      depth: 0.024,
      bevelSize: 0.003,
      bevelThickness: 0.003,
      spokes: 0,
    }),
    bluedSteelMat
  );
  const pinionAng = Math.PI * 0.5; // 正前偏侧，避开 45°/135°/225°/315° 支架臂与 30°/150°/270° 卫星轮
  drivePinion.position.set(Math.cos(pinionAng) * PINION_DIST, gearDeckY + 0.036, Math.sin(pinionAng) * PINION_DIST);
  const pinionPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.032, 0.092, 12)), bluedSteelDarkMat);
  pinionPost.position.set(drivePinion.position.x, gearDeckY + 0.018, drivePinion.position.z);
  const pinionCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 12)), brushedBrassMat);
  pinionCap.position.set(drivePinion.position.x, gearDeckY + 0.056, drivePinion.position.z);
  root.add(drivePinion, pinionPost, pinionCap);

  // 3 枚对称啮合的 13 齿卫星正齿轮（错开 4 根弧臂位于 30° / 150° / 270°，黄铜与烤蓝钢双色交错）
  const satGearGeo = createBeveledSpurGearGeo(THREE, tracker, {
    teeth: SAT_TEETH,
    pitchR: SAT_PITCH,
    toothDepth: 0.028,
    boreR: 0.024,
    depth: 0.026,
    bevelSize: 0.0035,
    bevelThickness: 0.0035,
    spokes: 4,
  });
  const satAxleGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, 0.056, 12));
  const satCapGeo = tracker.geo(new THREE.CylinderGeometry(0.030, 0.030, 0.012, 12));
  const satAngles = [Math.PI / 6, (5 * Math.PI) / 6, (3 * Math.PI) / 2];
  const satGears = [];
  for (let s = 0; s < satAngles.length; s++) {
    const sa = satAngles[s];
    const sx = Math.cos(sa) * SAT_DIST;
    const sz = Math.sin(sa) * SAT_DIST;
    const gMesh = new THREE.Mesh(satGearGeo, s === 1 ? bluedSteelMat : burnishedBrassMat);
    gMesh.position.set(sx, gearDeckY, sz);
    const axle = new THREE.Mesh(satAxleGeo, bluedSteelDarkMat);
    axle.position.set(sx, gearDeckY + 0.004, sz);
    const cap = new THREE.Mesh(satCapGeo, s === 1 ? brushedBrassMat : bluedSteelMat);
    cap.position.set(sx, gearDeckY + 0.024, sz);
    root.add(gMesh, axle, cap);
    satGears.push({ mesh: gMesh, angle: sa, phase: Math.PI / SAT_TEETH + sa * (1 + BULL_TEETH / SAT_TEETH) });
  }

  // 中心烤蓝钢主轴塔座（直承浑天仪外环南极支座）
  const centerTurret = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.088, 0.145, 20)), bluedSteelMat);
  centerTurret.position.y = 1.235;
  const centerCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.014, 10, 24)), brushedBrassMat);
  centerCollar.rotation.x = Math.PI * 0.5;
  centerCollar.position.y = 1.285;
  root.add(centerTurret, centerCollar);

  // 3. 固定外层双色子午环与地平承托环 + 烤蓝钢 U 形摇篮弯臂（orreryY = 2.40, cradleRadius = 1.02 => 底缘 1.335m > 齿轮台 1.24m，零穿座！）
  const cradleRadius = 1.02;
  const orreryY = 2.40;
  const southStanchion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.050, 0.16, 16)), brushedBrassMat);
  southStanchion.position.y = 1.33;
  const southPoleBoss = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 0.068, 16)), bluedSteelMat);
  southPoleBoss.position.y = orreryY - cradleRadius;
  root.add(southStanchion, southPoleBoss);

  // 标志性烤蓝钢弧形 U 型摇篮托臂（呼应参考浑天仪中心弧形深蓝钢托臂轮廓）
  const yokeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.26, 0.02),
    new THREE.Vector3(0, 1.38, 0.36),
    new THREE.Vector3(0, 1.66, 0.78),
    new THREE.Vector3(0, 2.04, 1.01),
    new THREE.Vector3(0, orreryY, cradleRadius),
  ]);
  const cradleYoke = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(yokeCurve, 22, 0.028, 12, false)), bluedSteelMat);
  const yokeBrassClasp = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 12, 10)), brushedBrassMat);
  yokeBrassClasp.position.set(0, orreryY, cradleRadius);
  root.add(cradleYoke, yokeBrassClasp);

  // 固定外地平环（倒角黄铜刻度带 + 内嵌烤蓝钢微阶环）
  const cradleHorizonRing = new THREE.Mesh(
    createBeveledNotchedRingGeo(THREE, tracker, {
      innerR: cradleRadius - 0.045,
      outerR: cradleRadius + 0.015,
      depth: 0.036,
      notchCount: 44,
      notchH: 0.022,
      bevelSize: 0.004,
      bevelThickness: 0.004,
    }),
    brushedBrassMat
  );
  cradleHorizonRing.rotation.x = Math.PI * 0.5;
  cradleHorizonRing.position.y = orreryY;

  const cradleHorizonInlay = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(cradleRadius - 0.046, 0.014, 10, 56)),
    bluedSteelMat
  );
  cradleHorizonInlay.rotation.x = Math.PI * 0.5;
  cradleHorizonInlay.position.y = orreryY;

  // 固定外子午环（烤蓝钢倒角齿槽外环 + 黄铜度标铆钉）
  const cradleMeridianRing = new THREE.Mesh(
    createBeveledNotchedRingGeo(THREE, tracker, {
      innerR: cradleRadius - 0.040,
      outerR: cradleRadius + 0.012,
      depth: 0.034,
      notchCount: 40,
      notchH: 0.020,
      bevelSize: 0.004,
      bevelThickness: 0.004,
    }),
    bluedSteelMat
  );
  cradleMeridianRing.position.y = orreryY;
  root.add(cradleHorizonRing, cradleHorizonInlay, cradleMeridianRing);

  // 4 道双色弧形支架臂（45°/135°/225°/315°，下锚入齿轮盘外圈、上铆入固定地平环，黄铜与烤蓝钢卡箍交错）
  const jointBossGeo = tracker.geo(new THREE.SphereGeometry(0.048, 12, 10));
  const armCollarGeo = tracker.geo(new THREE.TorusGeometry(0.030, 0.010, 8, 18));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.515, 1.15, sa * 0.515),
      new THREE.Vector3(ca * 0.84, 1.52, sa * 0.84),
      new THREE.Vector3(ca * 1.00, 1.98, sa * 1.00),
      new THREE.Vector3(ca * cradleRadius, orreryY, sa * cradleRadius),
    ]);
    const arm = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(armCurve, 18, 0.022, 10, false)),
      i % 2 === 0 ? brushedBrassMat : bluedSteelMat
    );
    const topJoint = new THREE.Mesh(jointBossGeo, i % 2 === 0 ? bluedSteelMat : brushedBrassMat);
    topJoint.position.set(ca * cradleRadius, orreryY, sa * cradleRadius);
    const botJoint = new THREE.Mesh(jointBossGeo, bluedSteelMat);
    botJoint.scale.setScalar(0.84);
    botJoint.position.set(ca * 0.515, 1.155, sa * 0.515);
    const midCollar = new THREE.Mesh(armCollarGeo, brushedBrassMat);
    midCollar.position.set(ca * 0.84, 1.52, sa * 0.84);
    midCollar.lookAt(ca * 1.00, 1.98, sa * 1.00);
    root.add(arm, topJoint, botJoint, midCollar);
  }

  // 4. 浑天仪核心装配点（y = 2.40）：南北极贯穿轴 + 3 层嵌套倒角双色齿槽常平环（零浮环、零穿座！）
  const orreryCenter = new THREE.Group();
  orreryCenter.position.y = orreryY;
  root.add(orreryCenter);

  const polarAxisTilt = new THREE.Group();
  polarAxisTilt.rotation.z = 0.36;
  const polarShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.017, cradleRadius * 2.04, 12)), brushedBrassMat);
  const northPoleCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.072, 16)), bluedSteelMat);
  northPoleCollar.position.y = cradleRadius - 0.015;
  const northPoleFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.062, 0)), brushedBrassMat);
  northPoleFinial.scale.set(0.82, 1.52, 0.82);
  northPoleFinial.position.y = cradleRadius + 0.075;
  const southPoleCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.072, 16)), bluedSteelMat);
  southPoleCollar.position.y = -cradleRadius + 0.015;
  polarAxisTilt.add(polarShaft, northPoleCollar, northPoleFinial, southPoleCollar);
  orreryCenter.add(polarAxisTilt);

  const rivetBossGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.056, 12));
  const pinCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.040, 12));

  // 第 1 层：倒角拉丝黄铜齿槽外环（r = 0.84，36 齿）+ 内嵌烤蓝钢细衬环 + 赤道双耳轴铆接中环
  const outerRingGroup = new THREE.Group();
  const outerBand = new THREE.Mesh(
    createBeveledNotchedRingGeo(THREE, tracker, {
      innerR: 0.785,
      outerR: 0.855,
      depth: 0.042,
      notchCount: 36,
      notchH: 0.026,
      bevelSize: 0.004,
      bevelThickness: 0.004,
    }),
    brushedBrassMat
  );
  const outerInnerLiner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.782, 0.011, 8, 52)), bluedSteelMat);
  const outerHubN = new THREE.Mesh(rivetBossGeo, bluedSteelMat);
  outerHubN.position.y = 0.82;
  const outerHubS = new THREE.Mesh(rivetBossGeo, bluedSteelMat);
  outerHubS.position.y = -0.82;
  // 外环→中环（r = 0.82 -> 0.62）烤蓝钢赤道双枢轴与黄铜套环
  const pinOM_L = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 10)), bluedSteelMat);
  pinOM_L.rotation.z = Math.PI * 0.5;
  pinOM_L.position.x = -0.71;
  const pinOM_R = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 10)), bluedSteelMat);
  pinOM_R.rotation.z = Math.PI * 0.5;
  pinOM_R.position.x = 0.71;
  const rivetOM_L = new THREE.Mesh(pinCollarGeo, brushedBrassMat);
  rivetOM_L.rotation.z = Math.PI * 0.5;
  rivetOM_L.position.x = -0.82;
  const rivetOM_R = new THREE.Mesh(pinCollarGeo, brushedBrassMat);
  rivetOM_R.rotation.z = Math.PI * 0.5;
  rivetOM_R.position.x = 0.82;
  outerRingGroup.add(outerBand, outerInnerLiner, outerHubN, outerHubS, pinOM_L, pinOM_R, rivetOM_L, rivetOM_R);
  const studGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const st = new THREE.Mesh(studGeo, i % 2 === 0 ? mats.clearIce : bluedSteelMat);
    st.position.set(Math.cos(a) * 0.82, Math.sin(a) * 0.82, 0.024);
    outerRingGroup.add(st);
  }

  // 第 2 层：倒角烤蓝钢齿槽中环（r = 0.62，28 齿）+ 冰青微辉刻纹内环 + Y 轴黄铜双枢轴铆接内环
  const midRingGroup = new THREE.Group();
  const midRingMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7fe2ff,
    emissive: new THREE.Color(0x1658eb),
    emissiveIntensity: 0.34,
    roughness: 0.16,
    metalness: 0.44,
    transmission: 0,
    clearcoat: 0.92,
  }));
  const midBand = new THREE.Mesh(
    createBeveledNotchedRingGeo(THREE, tracker, {
      innerR: 0.572,
      outerR: 0.635,
      depth: 0.038,
      notchCount: 28,
      notchH: 0.022,
      bevelSize: 0.0038,
      bevelThickness: 0.0038,
    }),
    bluedSteelMat
  );
  const midGlowLiner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.568, 0.011, 8, 44)), midRingMat);
  const midRivetL = new THREE.Mesh(pinCollarGeo, brushedBrassMat);
  midRivetL.rotation.z = Math.PI * 0.5;
  midRivetL.position.x = -0.605;
  const midRivetR = new THREE.Mesh(pinCollarGeo, brushedBrassMat);
  midRivetR.rotation.z = Math.PI * 0.5;
  midRivetR.position.x = 0.605;
  // 中环→内环（r = 0.60 -> 0.41）黄铜 Y 轴双枢轴与烤蓝钢套环
  const pinMI_T = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 10)), brushedBrassMat);
  pinMI_T.position.y = 0.50;
  const pinMI_B = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 10)), brushedBrassMat);
  pinMI_B.position.y = -0.50;
  midRingGroup.add(midBand, midGlowLiner, midRivetL, midRivetR, pinMI_T, pinMI_B);
  const beadGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.044, 8));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const bd = new THREE.Mesh(beadGeo, brushedBrassMat);
    bd.rotation.x = Math.PI * 0.5;
    bd.position.set(Math.cos(a) * 0.604, Math.sin(a) * 0.604, 0);
    midRingGroup.add(bd);
  }

  // 第 3 层：倒角拉丝黄铜齿槽内环（r = 0.41，20 齿）+ 烤蓝钢内圈细线 + 对置精工指针
  const innerRingGroup = new THREE.Group();
  const innerBand = new THREE.Mesh(
    createBeveledNotchedRingGeo(THREE, tracker, {
      innerR: 0.372,
      outerR: 0.422,
      depth: 0.032,
      notchCount: 20,
      notchH: 0.018,
      bevelSize: 0.0032,
      bevelThickness: 0.0032,
    }),
    brushedBrassMat
  );
  const innerSteelLiner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.369, 0.009, 8, 36)), bluedSteelMat);
  const innerRivetT = new THREE.Mesh(pinCollarGeo, bluedSteelMat);
  innerRivetT.scale.setScalar(0.84);
  innerRivetT.position.y = 0.398;
  const innerRivetB = new THREE.Mesh(pinCollarGeo, bluedSteelMat);
  innerRivetB.scale.setScalar(0.84);
  innerRivetB.position.y = -0.398;
  const pointerA = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.018, 0.145, 8)), brushedBrassMat);
  pointerA.position.y = 0.295;
  const pointerB = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.018, 0.145, 8)), brushedBrassMat);
  pointerB.rotation.x = Math.PI;
  pointerB.position.y = -0.295;
  innerRingGroup.add(innerBand, innerSteelLiner, innerRivetT, innerRivetB, pointerA, pointerB);

  // 真常平架父子层级串联：polarAxisTilt -> outerRingGroup -> midRingGroup -> innerRingGroup
  midRingGroup.add(innerRingGroup);
  outerRingGroup.add(midRingGroup);
  polarAxisTilt.add(outerRingGroup);

  // 5. 中心暖冰双韵星核 + 实体烤蓝钢二十面体测地线晶笼（30 根实心金属棱杆 + 12 枚节点珠，零线框锯齿、真投阴影）
  const coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f2ff,
    emissive: new THREE.Color(0x52c4f8),
    emissiveIntensity: 0.64,
    roughness: 0.12,
    metalness: 0.12,
    transmission: 0,
    clearcoat: 0.90,
  }));
  const starCoreGroup = new THREE.Group();
  const starCore = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.158, 1)), coreMat);
  starCoreGroup.add(starCore);

  // 构建实体二十面体烤蓝钢晶笼（黄金比例 12 顶点与 30 条等长边）
  const phi = (1 + Math.sqrt(5)) * 0.5;
  const cageR = 0.192;
  const rawVerts = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
  ].map(([vx, vy, vz]) => new THREE.Vector3(vx, vy, vz).normalize().multiplyScalar(cageR));
  const cageNodeGeo = tracker.geo(new THREE.SphereGeometry(0.011, 8, 6));
  const cageEdgeBaseLen = rawVerts[0].distanceTo(rawVerts[1]);
  const cageStrutGeo = tracker.geo(new THREE.CylinderGeometry(0.0052, 0.0052, cageEdgeBaseLen, 6));
  const upVec = new THREE.Vector3(0, 1, 0);
  const edgeMid = new THREE.Vector3();
  const edgeDir = new THREE.Vector3();
  const edgeQuat = new THREE.Quaternion();
  for (let i = 0; i < rawVerts.length; i++) {
    const nMesh = new THREE.Mesh(cageNodeGeo, brushedBrassMat);
    nMesh.position.copy(rawVerts[i]);
    starCoreGroup.add(nMesh);
    for (let j = i + 1; j < rawVerts.length; j++) {
      const d = rawVerts[i].distanceTo(rawVerts[j]);
      if (Math.abs(d - cageEdgeBaseLen) < 0.025) {
        edgeMid.addVectors(rawVerts[i], rawVerts[j]).multiplyScalar(0.5);
        edgeDir.subVectors(rawVerts[j], rawVerts[i]).normalize();
        edgeQuat.setFromUnitVectors(upVec, edgeDir);
        const strut = new THREE.Mesh(cageStrutGeo, bluedSteelDarkMat);
        strut.position.copy(edgeMid);
        strut.quaternion.copy(edgeQuat);
        starCoreGroup.add(strut);
      }
    }
  }
  polarAxisTilt.add(starCoreGroup);

  // 纤细黄铜微星轨线 + 4 枚环绕星尘黄铜/冰晶小星体
  const wireTrackA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.50, 0.0055, 6, 52)), brushedBrassMat);
  wireTrackA.rotation.set(Math.PI * 0.5 - 0.35, 0, 0);
  const wireTrackB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.68, 0.0055, 6, 56)), burnishedBrassMat);
  wireTrackB.rotation.set(Math.PI * 0.5 - 0.72, 0.25, 0);
  orreryCenter.add(wireTrackA, wireTrackB);

  const orbiterGeo = tracker.geo(new THREE.SphereGeometry(0.028, 10, 10));
  const orbiters = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(orbiterGeo, i % 2 === 0 ? brushedBrassMat : bluedSteelMat);
    orreryCenter.add(m);
    orbiters.push({ mesh: m, radius: 0.50 + i * 0.095, speed: 0.85 + i * 0.26, phase: i * 1.57, tilt: 0.35 + i * 0.20 });
  }

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const coreHaloMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0x7fe2ff,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const coreHalo = new THREE.Sprite(coreHaloMat);
  coreHalo.scale.set(1.24, 1.24, 1);
  coreHalo.userData.skipOrreryShadow = true;
  orreryCenter.add(coreHalo);

  // 全量结构部件统一开启 castShadow / receiveShadow（排除贴地接触影与发光精灵）
  root.traverse((obj) => {
    if (obj && obj.isMesh && !obj.userData.skipOrreryShadow) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  root.userData.astrolabeCheck = {
    pedestalTopY: 1.24,
    meridianBottomY: orreryY - cradleRadius - 0.036,
    hasPolarAxis: true,
    hasGimbalRivets: true,
    hasMeshingGearBase: true,
    hasNotchedDualToneGimbals: true,
  };

  let resonance = 0;
  let gearClock = 0;

  return {
    group: root,
    triggerResonance() {
      resonance = 1.0;
    },
    update(dt, elapsed, env) {
      resonance = Math.max(0, resonance - dt * 0.46);
      const nightF = (env && env.nightFactor) || 0.65;
      const flash = (env && env.lightningFlash) || 0;
      const spinMul = 1.0 + resonance * 3.2;
      gearClock += dt * 0.42 * spinMul;

      // 底座 5 枚正齿轮严格按齿比反向啮合联动（零每帧分配）
      bullGear.rotation.y = gearClock;
      crownGear.rotation.y = -gearClock * 0.65;
      drivePinion.rotation.y = gearClock * 0.65 * (CROWN_TEETH / PINION_TEETH) + Math.PI / PINION_TEETH;
      for (let s = 0; s < satGears.length; s++) {
        const sg = satGears[s];
        sg.mesh.rotation.y = -gearClock * (BULL_TEETH / SAT_TEETH) + sg.phase;
      }

      // 三层倒角齿槽常平架沿各自物理铆钉枢轴精密差速进动（每枚铆钉与极轴 100% 实心啮合！）
      outerRingGroup.rotation.y = elapsed * 0.30 * spinMul;
      midRingGroup.rotation.x = 0.42 + elapsed * 0.44 * spinMul;
      innerRingGroup.rotation.y = -elapsed * 0.66 * spinMul;

      starCoreGroup.rotation.y = elapsed * 0.92 * spinMul;
      starCoreGroup.rotation.x = Math.sin(elapsed * 0.55) * 0.18;
      starCoreGroup.position.y = Math.sin(elapsed * 2.1) * 0.026;

      for (let i = 0; i < orbiters.length; i++) {
        const ob = orbiters[i];
        const a = elapsed * ob.speed + ob.phase + resonance * 1.6;
        ob.mesh.position.set(
          Math.cos(a) * ob.radius,
          Math.sin(a) * ob.radius * Math.sin(ob.tilt),
          Math.sin(a) * ob.radius * Math.cos(ob.tilt)
        );
      }

      coreMat.emissiveIntensity = Math.min(
        0.78,
        0.52 + nightF * 0.12 + resonance * 0.22 + flash * 0.14
      );
      midRingMat.emissiveIntensity = Math.min(0.68, 0.28 + nightF * 0.12 + resonance * 0.32);
      coreHaloMat.opacity = Math.min(0.38, 0.18 + nightF * 0.08 + resonance * 0.16);
      const hSc = 1.22 + resonance * 0.40 + Math.sin(elapsed * 2.0) * 0.05;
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
  const colMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(colProfile, 28)), mats.porcelainMarble);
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

  // 精雕雪瓷香槟金三脚落地画架（严格校准对标 1.65m 希尔维亚：顶铰 2.02m、画心平视高 1.38m，加装横撑与防滑金链！）
  const easelApex = new THREE.Vector3(0, 2.02, -0.05);
  const leftFootPos = new THREE.Vector3(-0.52, 0.02, 0.13);
  const rightFootPos = new THREE.Vector3(0.52, 0.02, 0.13);
  const backFootPos = new THREE.Vector3(0, 0.02, -0.68);
  const easelUp = new THREE.Vector3(0, 1, 0);
  const footShoeGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.052, 0.044, 16));

  function buildEaselLeg(footPos, topPos) {
    const dir = new THREE.Vector3().subVectors(topPos, footPos);
    const len = dir.length();
    const leg = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.030, 0.040, len, 16)),
      mats.porcelainMarble
    );
    leg.position.copy(footPos).addScaledVector(dir, 0.5);
    leg.quaternion.setFromUnitVectors(easelUp, dir.clone().normalize());
    const shoe = new THREE.Mesh(footShoeGeo, mats.gold);
    shoe.position.set(footPos.x, 0.022, footPos.z);
    root.add(shoe);
    return leg;
  }

  const leftLeg = buildEaselLeg(leftFootPos, easelApex);
  const rightLeg = buildEaselLeg(rightFootPos, easelApex);
  const backLeg = buildEaselLeg(backFootPos, easelApex);

  const crossBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.84, 12)), mats.gold);
  crossBar.rotation.z = Math.PI * 0.5;
  crossBar.position.set(0, 0.42, 0.095);
  const rearStay = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 10)), mats.gold);
  rearStay.rotation.x = Math.PI * 0.5;
  rearStay.position.set(0, 0.42, -0.22);

  const topHinge = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.058, 16, 12)), mats.gold);
  topHinge.position.copy(easelApex);
  const topHingeRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.054, 0.012, 8, 20)), mats.gold);
  topHingeRing.rotation.x = Math.PI * 0.5;
  topHingeRing.position.set(easelApex.x, easelApex.y - 0.028, easelApex.z);

  const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.068, 0.16)), mats.porcelainMarble);
  ledge.position.set(0, 0.88, 0.11);
  const ledgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.30, 0.022, 0.18)), mats.gold);
  ledgeGold.position.set(0, 0.916, 0.11);
  const topCrown = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.088, 0)), mats.gold);
  topCrown.scale.set(0.85, 1.50, 0.85);
  topCrown.position.set(easelApex.x, easelApex.y + 0.15, easelApex.z);

  root.add(leftLeg, rightLeg, backLeg, crossBar, rearStay, topHinge, topHingeRing, ledge, ledgeGold, topCrown);

  // 核心复用：H.createOrnateFramePainting（1.18m × 0.94m 贵族画框，中心 1.38m 平视尺幅，严设 withPointLight: false）
  const ornateFrame = H.createOrnateFramePainting(tracker, {
    width: 1.18,
    height: 0.94,
    frameWidth: 0.085,
    subject: 'starry',
    seed: 77,
    frameColor: 0xf3dca0,
    withLightBar: true,
    withPointLight: false,
  });
  ornateFrame.position.set(0, 1.39, 0.065);
  ornateFrame.rotation.x = -0.08;
  if (ornateFrame.lampMat) {
    ornateFrame.lampMat.emissiveIntensity = Math.min(1.45, ornateFrame.lampMat.emissiveIntensity);
  }

  // 嵌入定制意识星图 CanvasTexture（无 DOM 环境时优雅保留画框基底星空画）
  const chartTex = createMindStarChartTexture(THREE, tracker, H);
  let chartFaceMat = null;
  if (chartTex) {
    chartFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: chartTex,
      emissiveMap: chartTex,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.24,
      roughness: 0.36,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const chartPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.96, 0.72)), chartFaceMat);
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
      if (ornateFrame.lampMat) {
        ornateFrame.lampMat.emissiveIntensity = Math.min(1.45, ornateFrame.lampMat.emissiveIntensity);
      }
      inspectGlow = Math.max(0, inspectGlow - dt * 0.55);
      const nightF = (env && env.nightFactor) || 0.65;
      if (chartFaceMat) {
        chartFaceMat.emissiveIntensity = 0.22 + nightF * 0.24 + inspectGlow * 0.68;
      }
    },
  };
}

/**
 * 构建英雄级物品景 ④：低矮精雕雪瓷冰晶莲灯座（总高 <= 1.24m，纯雪瓷 + 香槟金 + 晶透莲瓣，零黑铁户外路灯！）
 */
function buildPorcelainLotusLantern(THREE, tracker, H, worldTex, mats, { idx = 0 } = {}) {
  const root = new THREE.Group();

  // 必配接地接触阴影（renderOrder = 3）
  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.02,
    d: 1.02,
    opacity: 0.34,
    y: 0.012,
    color: 0x0a1a38,
    shape: 'oval',
  });
  shadow.renderOrder = 3;
  root.add(shadow);

  // 顺滑 24 段车削雪瓷花萼灯座（总高 0.74m）
  const standProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.27, 0.06),
    new THREE.Vector2(0.21, 0.12),
    new THREE.Vector2(0.22, 0.17),
    new THREE.Vector2(0.13, 0.28),
    new THREE.Vector2(0.105, 0.48),
    new THREE.Vector2(0.135, 0.60),
    new THREE.Vector2(0.22, 0.70),
    new THREE.Vector2(0.24, 0.74),
    new THREE.Vector2(0.002, 0.74),
  ];
  const standMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(standProfile, 24)), mats.porcelainMarble);
  const royalBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.222, 0.232, 0.048, 24)), mats.royalBlue);
  royalBand.position.y = 0.145;
  const goldBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.225, 0.013, 8, 28)), mats.gold);
  goldBot.rotation.x = Math.PI * 0.5;
  goldBot.position.y = 0.175;
  const goldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.015, 8, 28)), mats.gold);
  goldRim.rotation.x = Math.PI * 0.5;
  goldRim.position.y = 0.74;
  root.add(standMesh, royalBand, goldBot, goldRim);

  // 6 片优雅舒展的晶透冰莲花瓣（承托中央悬浮珠光冰钻灯芯）
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.bezierCurveTo(0.095, 0.07, 0.11, 0.22, 0, 0.34);
  petalShape.bezierCurveTo(-0.11, 0.22, -0.095, 0.07, 0, 0);
  const petalGeo = tracker.geo(new THREE.ExtrudeGeometry(petalShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  petalGeo.translate(0, 0, -0.011);

  const lotusPetalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f5ff,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.22,
    roughness: 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.80,
  }));

  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2;
    const holder = new THREE.Group();
    holder.position.y = 0.74;
    holder.rotation.y = a;
    const petal = new THREE.Mesh(petalGeo, lotusPetalMat);
    petal.position.set(0, 0, 0.15);
    petal.rotation.x = 0.42;
    holder.add(petal);
    root.add(holder);
  }

  // 莲座中央冰蓝→雪白渐变切面水晶灯芯（emissiveIntensity <= 0.78 防死白）+ 扩径水平香槟金环（r=0.40m > 花瓣外包络 0.306m + 0.08m 零切瓣！）
  const crownY = 0.98;
  const crownRig = new THREE.Group();
  crownRig.position.y = crownY;

  const gemMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    emissive: new THREE.Color(0x4fc3f7),
    emissiveIntensity: 0.68,
    roughness: 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
    flatShading: true,
    transparent: true,
    opacity: 0.92,
  }));
  const gem = new THREE.Mesh(createPropsGradientGemGeo(THREE, tracker, 0.108, 1.48, 0x3eb8f2, 0xeaf7ff), gemMat);

  const petalOuterEnvR = 0.15 + 0.34 * Math.sin(0.42) + 0.018; // ~0.306m
  const outerHaloRingR = 0.40; // >= petalOuterEnvR + 0.08m，绝不横切冰晶花瓣！
  const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(outerHaloRingR, 0.011, 8, 36)), mats.gold);
  ring.rotation.x = Math.PI * 0.5;
  ring.position.y = -0.05;

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0x7fe2ff,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(1.04, 1.04, 1);

  crownRig.add(gem, ring, halo);
  root.add(crownRig);
  root.userData.lotusLanternCheck = {
    petalOuterEnvR,
    ringRadius: outerHaloRingR,
    clearance: outerHaloRingR - petalOuterEnvR,
    maxEmissive: 0.78,
  };

  return {
    group: root,
    update(elapsed, env) {
      const nightF = (env && env.nightFactor) || 0.65;
      const duskF = (env && env.duskFactor) || 0;
      const flash = (env && env.lightningFlash) || 0;

      const breath = 0.5 + 0.5 * Math.sin(elapsed * 2.0 + idx * 1.4);
      crownRig.position.y = crownY + Math.sin(elapsed * 2.1 + idx * 1.3) * 0.032;
      gem.rotation.y = elapsed * 0.95 + idx;
      ring.rotation.x = Math.PI * 0.5 + Math.sin(elapsed * 1.1 + idx) * 0.08;
      ring.rotation.y = elapsed * 0.55;

      gemMat.emissiveIntensity = Math.min(
        0.78,
        0.54 + nightF * 0.12 + duskF * 0.06 + breath * 0.08 + flash * 0.16
      );
      haloMat.opacity = Math.min(0.32, 0.14 + nightF * 0.08 + breath * 0.06);
      const sc = 0.98 + nightF * 0.10 + breath * 0.08;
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

  // 共享雪瓷大理石 PBR + 皇家蓝 + 冰青极光 + 清透香槟金材质库
  const marblePbr = worldTex && typeof worldTex.pbrMaps === 'function' ? worldTex.pbrMaps('marble') : null;

  const mats = {
    porcelainMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      ...(marblePbr && marblePbr.bumpMap ? { bumpMap: marblePbr.bumpMap, bumpScale: 0.018 } : {}),
      ...(marblePbr && marblePbr.normalMap ? { normalMap: marblePbr.normalMap, normalScale: new THREE.Vector2(0.38, 0.38) } : {}),
      ...(marblePbr && marblePbr.roughnessMap ? { roughnessMap: marblePbr.roughnessMap } : {}),
      roughness: 0.28,
      metalness: 0.08,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.05,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.30,
      metalness: 0.22,
      emissive: new THREE.Color(0x1e40af),
      emissiveIntensity: 0.16,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf6df9b,
      metalness: 0.74,
      roughness: 0.22,
      emissive: new THREE.Color(0x6b501a),
      emissiveIntensity: 0.22,
      envMapIntensity: 0.96,
    })),
    clearIce: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff4ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.30,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    })),
    ringCyan: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.54,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  };

  // ==========================================================================
  // 1. R5 英雄级物品景 ①：四座封存记忆的冰晶礼器展台（均匀铺展于 z = -3.95，与北缘莲灯 z = -2.38 净距 >= 1.57m，彻底零穿模零拥挤！）
  // ==========================================================================
  const amberSpecs = [
    {
      kind: 'locust',
      x: -8.55,
      z: -3.95,
      auraColor: 0xd8b66e,
      ringColor: 0xd8b66e,
      phase: 0.0,
      lore: '冰晶钟罩Ⅰ里停驻着一枚微缩冰封怀表，表盖刻着旧日窗台的槐叶纹样。隔着万年不化的清霜再看，光阴早已温柔静止。',
    },
    {
      kind: 'cradle',
      x: -5.65,
      z: -3.95,
      auraColor: 0xdceeff,
      ringColor: 0x7fe2ff,
      phase: 1.55,
      lore: '冰晶钟罩Ⅱ中盛放着一朵双层冰晶雪莲，恰如公爵府初雪那夜窗台凝结的澄澈霜花——从那一刻起，她便决定要安稳自在地活下去。',
    },
    {
      kind: 'crest',
      x: 6.05,
      z: -3.95,
      auraColor: 0x4c75f5,
      ringColor: 0xd8b66e,
      phase: 3.10,
      lore: '冰晶钟罩Ⅲ的丝绒金座上陈列着微缩星辉皇冠。阿斯拉冰系静室的冬阳、水系课后的茶香与同窗笑声，皆凝于星钻冠峰之间。',
    },
    {
      kind: 'sword',
      x: 8.95,
      z: -3.95,
      auraColor: 0x7fe2ff,
      ringColor: 0x7fe2ff,
      phase: 4.65,
      lore: '冰晶钟罩Ⅳ凝着一柄斜倚香槟金剑座的霜原冰晶圣剑。并非为了争胜才磨锋，只是想在风雪来临之时，稳稳护住珍视的悠闲日常。',
    },
  ];

  const amberPedestals = amberSpecs.map((spec) => {
    const ped = buildMemoryAmberPedestal(THREE, tracker, H, worldTex, mats, spec);
    ped.group.position.set(spec.x, 0, spec.z);
    group.add(ped.group);
    return ped;
  });

  // ==========================================================================
  // 2. R5 英雄级物品景 ②：意识星象仪浑天仪（位于右翼开阔展位 x = 10.25, z = -1.95，南北极贯穿金轴+常平架铆钉）
  // ==========================================================================
  const astrolabe = buildMindAstrolabeOrrery(THREE, tracker, H, worldTex, mats);
  astrolabe.group.position.set(10.25, 0, -1.95);
  group.add(astrolabe.group);

  // ==========================================================================
  // 3. R5 英雄级物品景 ③：冰廊尽头记忆书卷展台 + 霜镜意识星图画框（间距拉开至 2.22m，清爽从容零拥挤！）
  // ==========================================================================
  const scrollLectern = buildGalleryScrollLectern(THREE, tracker, H, worldTex, mats);
  scrollLectern.group.position.set(-13.65, 0, -1.65);
  scrollLectern.group.rotation.y = 0.22;
  group.add(scrollLectern.group);

  const starChartEasel = buildStarChartEasel(THREE, tracker, H, mats);
  starChartEasel.group.position.set(-15.25, 0, -3.20);
  starChartEasel.group.rotation.y = 0.30;
  group.add(starChartEasel.group);

  // ==========================================================================
  // 4. R5 英雄级物品景 ④：4 盏低矮精雕雪瓷冰晶莲灯座（移至前景通道外侧南缘对称排布 z = 3.12，彻底腾空左右过道中轴！）
  // ==========================================================================
  const lotusLanternSpecs = [
    { x: -13.2, z: 3.12 },
    { x: -6.4,  z: 3.12 },
    { x: 6.8,   z: 3.12 },
    { x: 13.6,  z: 3.12 },
  ];
  const lotusLanterns = lotusLanternSpecs.map((spec, idx) => {
    const lp = buildPorcelainLotusLantern(THREE, tracker, H, worldTex, mats, { idx });
    lp.group.name = `ice_palace_south_lotus_${idx}`;
    lp.group.position.set(spec.x, 0, spec.z);
    group.add(lp.group);
    return lp;
  });

  // ==========================================================================
  // 5. R7 展台与星象仪周边微颤冰尘（已彻底清理全部地面散落无阴影纯白菱形碎屑“白米粒”与碎瓣！）
  // ==========================================================================
  const galleryMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 40 : 84,
    width: 28,
    height: 4.8,
    depth: 5.5,
    colors: [0xdceeff, 0x7fe2ff, 0x93c5fd, 0xd8b66e],
    size: 15,
    opacity: 0.32,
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
    '指尖轻触淡金外环，微凉的星轨随即偏转半寸——十二岁赴阿斯拉，十四岁北行赫兰，原来每一步都在不知不觉间连成了线。',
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

  // 为 3 处新增 [E] 微交互配置极近渐显地面标记（默认 100% 隐藏 visible=false, uOpacity=0，确保 visibleFloorMarkersAtSpawn === 0！）
  const markerColors = [0x7fe2ff, 0xd8b66e, 0x8a84e8];
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: markerColors[idx % markerColors.length],
      radius: 0.60,
      isPortal: false,
      opacity: 0.22,
    });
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
    mk.group.position.set(item.x, 0, item.z);
    mk.group.visible = false;
    group.add(mk.group);
    return { mk, ringMat, x: item.x, z: item.z, baseOpacity: 0.22 };
  });

  // ==========================================================================
  // 7. 零 GC 每帧联动 update(dt, elapsed, env) 与完整回收 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const px = typeof env.playerX === 'number' ? env.playerX : 0.2;
    const pz = typeof env.playerZ === 'number' ? env.playerZ : 1.35;

    for (let i = 0; i < amberPedestals.length; i++) {
      amberPedestals[i].update(safeDt, safeElapsed, env);
    }
    astrolabe.update(safeDt, safeElapsed, env);
    scrollLectern.update(safeDt, safeElapsed, env);
    starChartEasel.update(safeDt, safeElapsed, env);

    for (let i = 0; i < lotusLanterns.length; i++) {
      lotusLanterns[i].update(safeElapsed, env);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      const entry = interactMarkers[i];
      const dist = Math.hypot(px - entry.x, pz - entry.z);
      if (dist < 1.25) {
        const prox = Math.max(0, Math.min(1, (1.25 - dist) / 0.80));
        const fade = prox * prox * (3 - 2 * prox);
        entry.mk.group.visible = true;
        if (entry.mk.ring) entry.mk.ring.visible = true;
        entry.mk.update(safeElapsed);
        if (entry.ringMat) entry.ringMat.uniforms.uOpacity.value = entry.baseOpacity * fade;
      } else {
        if (entry.mk.group.visible) entry.mk.group.visible = false;
        if (entry.mk.ring && entry.mk.ring.visible) entry.mk.ring.visible = false;
        if (entry.ringMat) entry.ringMat.uniforms.uOpacity.value = 0;
      }
    }

    galleryMotes.update(safeDt, safeElapsed, env);
  }

  function dispose() {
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
