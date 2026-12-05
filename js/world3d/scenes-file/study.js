(function(global){
'use strict';
/**
 * scenes/study.js
 * 《转生千金～到了异世界就要悠闲地生活》 HD-2D 3D 场景模块
 * 场景：公爵府 · 三千册图书室（Vesteria Duke's Three-Thousand-Volume Library）
 *
 * 五阶段匠心精雕：
 *   1. 精制：凡尔赛橡木拼花地板、双层挑高 15 组橡木书墙、二楼雕花木回廊、拱形橡木梁穹顶、三大实体出口架构
 *   2. 再精细化：程序化高精 Canvas 贴图（木地板/星盘圆毯/黄道刻度/魔导古籍/秘典封皮/家族挂毯）、公爵书案静物、石壁炉、祖先肖像、落地盆栽、待阅书摞
 *   3. 高质量化：双哥特彩绘花窗与丁达尔书尘光柱、室内金色浮尘粒子、冲天冰蓝光柱与冰晶螺旋粒子、星夜高窗门动态外景 Shader、全昼夜天气响应光源
 *   4. 创意化：
 *      - 创意亮点①：可旋转黄铜天球仪 + 4.2m 宏伟 3D 全息星座星穹投影（北境星冕 / 圣阿斯拉黄道星轨 / 收束待机三态切换）
 *      - 创意亮点②：抛光黄铜滑轨复古书梯 + 实心滚轮滑行 + 秘藏手稿《初级魔力通论》等三部藏书飞落展示与原著彩蛋
 *      - 微交互③：霜纹古籍阅览台 · 冲天冰蓝光柱共鸣与螺旋冰晶升腾
 *      - 微交互④：公爵书案绯红火漆密信（3 封原著伏笔密信轮换 + 台灯暖光聚焦 + 信笺悬展）
 *      - 微交互⑤：西侧雕花石壁炉拨火增暖（火星升腾 + 暖光扩散）
 *   5. 检查：全资源 tracker 严格托管、零共享纹理误销毁、零语法错误、玩家动线与交互半径无冲突
 */

const SCENE_META = {
  id: 'study',
  name: '公爵府 · 三千册图书室',
  subtitle: '双层挑高橡木书墙、滑动木梯与天球仪',
  isInterior: true,
  defaultTime: 'dusk',
  defaultWeather: 'clear',
  leafType: 'petal',
  walkBounds: { minX: -16.0, maxX: 16.0, minZ: -2.2, maxZ: 2.6 },
  camera: { height: 5.2, dist: 14.8, fov: 37, lookY: 2.6, minX: -10.5, maxX: 10.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['可旋转黄铜天球仪星穹投影', '滑动书梯与秘藏《初级魔力通论》'],
};

/* ============================================================================
 * 程序化高精 Canvas 贴图工坊（所有新建 CanvasTexture 统一登记进 tracker）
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

/** 凡尔赛几何拼花深橡木地板纹理 */
function buildVersaillesParquetTex(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#3b2416';
  ctx.fillRect(0, 0, sz, sz);

  const cell = sz / 2;
  for (let gy = 0; gy < 2; gy++) {
    for (let gx = 0; gx < 2; gx++) {
      const ox = gx * cell;
      const oy = gy * cell;
      ctx.save();
      ctx.translate(ox, oy);

      // 外框橡木边条
      ctx.fillStyle = '#5a3922';
      ctx.fillRect(4, 4, cell - 8, cell - 8);
      ctx.strokeStyle = '#25150c';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, cell - 8, cell - 8);

      // 内框斜向编织拼花
      ctx.save();
      ctx.beginPath();
      ctx.rect(22, 22, cell - 44, cell - 44);
      ctx.clip();

      const strip = 28;
      ctx.translate(cell * 0.5, cell * 0.5);
      ctx.rotate(Math.PI * 0.25);
      for (let i = -6; i <= 6; i++) {
        for (let j = -6; j <= 6; j++) {
          const shade = ((i * 7 + j * 13 + gx * 3 + gy * 5) & 7);
          const r = 92 + shade * 6;
          const g = 58 + shade * 4;
          const b = 34 + shade * 2;
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(i * strip, j * strip, strip - 2, strip - 2);
          ctx.fillStyle = 'rgba(255, 220, 175, 0.08)';
          ctx.fillRect(i * strip + 2, j * strip + 2, strip - 6, 3);
        }
      }
      ctx.restore();

      // 细木纹高光丝
      ctx.strokeStyle = 'rgba(28, 15, 8, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(22, 22, cell - 44, cell - 44);
      ctx.restore();
    }
  }

  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 10, ry: 4, srgb: true });
}

/** 维斯特利亚公爵纹章深蓝金绣挂毯 */
function buildCrestTapestryTex(THREE, tracker) {
  const w = 256, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#132147');
  bg.addColorStop(0.55, '#1b3166');
  bg.addColorStop(1, '#0f1a38');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 金线锦缎边框
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.lineWidth = 2.5;
  ctx.strokeRect(26, 26, w - 52, h - 52);

  // 顶部星冠
  ctx.fillStyle = '#f3d485';
  ctx.beginPath();
  ctx.moveTo(w * 0.5 - 38, 108);
  ctx.lineTo(w * 0.5 - 28, 72);
  ctx.lineTo(w * 0.5 - 10, 94);
  ctx.lineTo(w * 0.5, 62);
  ctx.lineTo(w * 0.5 + 10, 94);
  ctx.lineTo(w * 0.5 + 28, 72);
  ctx.lineTo(w * 0.5 + 38, 108);
  ctx.closePath();
  ctx.fill();

  // 中央盾徽与冰蓝六芒星霜花
  ctx.fillStyle = '#0c1836';
  ctx.strokeStyle = '#f0cc75';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w * 0.5 - 58, 134);
  ctx.lineTo(w * 0.5 + 58, 134);
  ctx.lineTo(w * 0.5 + 52, 240);
  ctx.quadraticCurveTo(w * 0.5, 294, w * 0.5, 294);
  ctx.quadraticCurveTo(w * 0.5, 294, w * 0.5 - 52, 240);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 盾内雪花圣徽
  const cx = w * 0.5, cy = 205;
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40);
    ctx.stroke();
    const mx = cx + Math.cos(a) * 26;
    const my = cy + Math.sin(a) * 26;
    ctx.beginPath();
    ctx.moveTo(mx + Math.cos(a + 0.7) * 10, my + Math.sin(a + 0.7) * 10);
    ctx.lineTo(mx, my);
    ctx.lineTo(mx + Math.cos(a - 0.7) * 10, my + Math.sin(a - 0.7) * 10);
    ctx.stroke();
  }

  // 下方金色藤蔓卷草与三颗星辰（象征公爵府三姐妹）
  ctx.fillStyle = '#bae6fd';
  [-34, 0, 34].forEach((dx, idx) => {
    const sy = idx === 1 ? 350 : 362;
    ctx.beginPath();
    ctx.arc(w * 0.5 + dx, sy, idx === 1 ? 9 : 6.5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.strokeStyle = 'rgba(229, 193, 107, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(48, 412);
  ctx.quadraticCurveTo(w * 0.5, 448, w - 48, 412);
  ctx.stroke();

  return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 霜纹魔导古籍翻开书页贴图 */
function buildFrostGrimoirePageTex(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

  // 象牙羊皮微蓝底色
  const g = ctx.createRadialGradient(sz * 0.5, sz * 0.5, 20, sz * 0.5, sz * 0.5, 300);
  g.addColorStop(0, '#f0f9ff');
  g.addColorStop(0.65, '#dbeafe');
  g.addColorStop(1, '#bfdbfe');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);

  // 古籍双线边框
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 6;
  ctx.strokeRect(22, 22, sz - 44, sz - 44);
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, sz - 68, sz - 68);

  // 中心冰晶魔法阵
  const cx = sz * 0.5, cy = sz * 0.44;
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, 126, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 104, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 46, 0, Math.PI * 2); ctx.stroke();

  // 六芒星符文
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + pass * Math.PI / 3 - Math.PI / 2;
      const x = cx + Math.cos(a) * 104;
      const y = cy + Math.sin(a) * 104;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // 下方手写体魔法咒文行
  ctx.fillStyle = '#1e3a8a';
  for (let r = 0; r < 5; r++) {
    const y = 374 + r * 20;
    const len = 320 - (r % 2) * 56;
    ctx.fillRect(sz * 0.5 - len * 0.5, y, len, 4);
  }

  return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 地面冰霜星芒共鸣法阵 + 星盘地毯通用贴图生成器 */
function buildCelestialRugTex(THREE, tracker, mode = 'armillary') {
  const sz = 512, cx = 256, cy = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

  if (mode === 'frostSigil') {
    ctx.clearRect(0, 0, sz, sz);
    const rg = ctx.createRadialGradient(cx, cy, 10, cx, cy, 240);
    rg.addColorStop(0, 'rgba(186, 230, 253, 0.72)');
    rg.addColorStop(0.55, 'rgba(56, 189, 248, 0.34)');
    rg.addColorStop(1, 'rgba(56, 189, 248, 0.0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(cx, cy, 240, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(cx, cy, 224, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, 188, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 118, 0, Math.PI * 2); ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 118, cy + Math.sin(a) * 118);
      ctx.lineTo(cx + Math.cos(a) * 224, cy + Math.sin(a) * 224);
      ctx.stroke();
    }
    return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
  }

  // 天球仪下方深靛蓝星盘绒毯
  ctx.clearRect(0, 0, sz, sz);
  const g = ctx.createRadialGradient(cx, cy, 18, cx, cy, 248);
  g.addColorStop(0, '#1e3a6d');
  g.addColorStop(0.75, '#132245');
  g.addColorStop(1, '#0b132b');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, 248, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(cx, cy, 236, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, 206, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 140, 0, Math.PI * 2); ctx.stroke();

  // 12宫黄道放射金丝
  ctx.strokeStyle = 'rgba(229, 193, 107, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52);
    ctx.lineTo(cx + Math.cos(a) * 206, cy + Math.sin(a) * 206);
    ctx.stroke();
  }
  return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 全息星穹旋转刻度环纹理 */
function buildHoloRingTex(THREE, tracker) {
  const w = 1024, h = 128;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(147, 213, 255, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 22); ctx.lineTo(w, 22);
  ctx.moveTo(0, h - 22); ctx.lineTo(w, h - 22);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
  for (let i = 0; i < 96; i++) {
    const x = (i / 96) * w;
    const major = i % 8 === 0;
    ctx.lineWidth = major ? 3 : 1.4;
    ctx.beginPath();
    ctx.moveTo(x, major ? 24 : 34);
    ctx.lineTo(x, major ? h - 24 : h - 34);
    ctx.stroke();
    if (major) {
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(x + 22, h * 0.5, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 1, ry: 1, srgb: true });
}

/** 秘藏古籍《初级魔力通论》等蓝金封皮贴图 */
function buildTomeCoverTex(THREE, tracker, titleText = '初级魔力通论', bgHex = '#173873') {
  const w = 256, h = 360;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#f2cc6f';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // 中央魔导徽记
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(w * 0.5, 130, 48, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#f2cc6f';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? 44 : 18;
    const x = w * 0.5 + Math.cos(a) * r;
    const y = 130 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  // 金字书名牌匾
  ctx.fillStyle = 'rgba(10, 20, 46, 0.72)';
  ctx.fillRect(34, 214, w - 68, 62);
  ctx.strokeStyle = '#f2cc6f';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 214, w - 68, 62);

  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 24px Georgia, "Microsoft YaHei", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(titleText, w * 0.5, 245);

  return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 黄铜天球仪子午环与黄道环精细刻度铭文贴图 */
function buildBrassScaleTex(THREE, tracker) {
  const w = 512, h = 64;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#dcb55a';
  ctx.fillRect(0, 0, w, h);

  // 上下暗金浮雕边线
  ctx.fillStyle = '#7c5a18';
  ctx.fillRect(0, 0, w, 6);
  ctx.fillRect(0, h - 6, w, 6);

  // 精细角度刻度与十二宫星符点
  ctx.strokeStyle = '#3d2807';
  for (let i = 0; i < 72; i++) {
    const x = (i / 72) * w;
    const major = i % 6 === 0;
    ctx.lineWidth = major ? 2.4 : 1.1;
    ctx.beginPath();
    ctx.moveTo(x, 8);
    ctx.lineTo(x, major ? 26 : 18);
    ctx.moveTo(x, h - 8);
    ctx.lineTo(x, major ? h - 26 : h - 18);
    ctx.stroke();
    if (major) {
      ctx.fillStyle = '#4a310a';
      ctx.beginPath();
      ctx.arc(x + 18, h * 0.5, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 3, ry: 1, srgb: true });
}

/** 公爵书桌翡翠绿压花皮面镶金桌垫贴图 */
function buildGildedLeatherPadTex(THREE, tracker) {
  const w = 512, h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 深翡翠绿渐变牛皮基底
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 24, w * 0.5, h * 0.5, 310);
  bg.addColorStop(0, '#1c5442');
  bg.addColorStop(0.7, '#143f31');
  bg.addColorStop(1, '#0d2b22');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 细腻荔枝皮纹噪点
  let seed = 91823;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 3400; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(rand() * w, rand() * h, 2, 2);
  }

  // 双道烫金外框与法式回纹点饰
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.lineWidth = 1.6;
  ctx.strokeRect(21, 21, w - 42, h - 42);

  // 四角烫金卷草冰莲角花
  ctx.strokeStyle = '#f2d382';
  ctx.fillStyle = '#e5c16b';
  [[26, 26, 1, 1], [w - 26, 26, -1, 1], [26, h - 26, 1, -1], [w - 26, h - 26, -1, -1]].forEach(([cx, cy, sx, sy]) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 32);
    ctx.quadraticCurveTo(6, 6, 32, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, 12, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 桌上黄铜地球仪古旧羊皮航海经纬图贴图 */
function buildAntiqueGlobeTex(THREE, tracker) {
  const w = 512, h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 古旧海蓝与羊皮纸晕染海洋
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#c8d6d8');
  bg.addColorStop(0.22, '#698fa3');
  bg.addColorStop(0.5, '#557b91');
  bg.addColorStop(0.78, '#698fa3');
  bg.addColorStop(1, '#d3dedf');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 异世界古典大陆轮廓（暖羊皮褐金镶边）
  const continents = [
    [[65, 58], [132, 46], [176, 82], [154, 134], [108, 152], [72, 118]],
    [[218, 66], [304, 52], [358, 92], [340, 146], [278, 168], [230, 126]],
    [[388, 108], [462, 96], [486, 148], [442, 186], [392, 164]],
    [[148, 166], [206, 158], [220, 206], [174, 218]],
  ];
  ctx.fillStyle = '#d9bf8e';
  ctx.strokeStyle = '#734f24';
  ctx.lineWidth = 2.4;
  continents.forEach((poly) => {
    ctx.beginPath();
    poly.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // 精细经纬线与鎏金赤道/黄道大圆
  ctx.strokeStyle = 'rgba(65, 44, 18, 0.36)';
  ctx.lineWidth = 1.2;
  for (let i = 1; i < 12; i++) {
    const x = (i / 12) * w;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let j = 1; j < 6; j++) {
    const y = (j / 6) * h;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  // 烫金赤道与倾斜黄道弧
  ctx.strokeStyle = '#eab955';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5); ctx.stroke();
  ctx.strokeStyle = 'rgba(185, 28, 28, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 8) {
    const y = h * 0.5 + Math.sin((x / w) * Math.PI * 2) * (h * 0.22);
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 1, ry: 1, srgb: true });
}

/* ============================================================================
 * 主场景构建器 buildScene(THREE, ctx)
 * ============================================================================ */

function buildScene(THREE, ctx) {
  const { texLib, worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();
  root.name = 'scene_study';

  // 共享材质库（全部登记 tracker，严禁传入共享缓存纹理至 tracker.tex）
  const parquetTex = buildVersaillesParquetTex(THREE, tracker);
  const crestTex = buildCrestTapestryTex(THREE, tracker);
  const grimoirePageTex = buildFrostGrimoirePageTex(THREE, tracker);
  const frostSigilTex = buildCelestialRugTex(THREE, tracker, 'frostSigil');
  const armillaryRugTex = buildCelestialRugTex(THREE, tracker, 'armillary');
  const holoRingTex = buildHoloRingTex(THREE, tracker);
  const brassScaleTex = buildBrassScaleTex(THREE, tracker);
  const gildedLeatherTex = buildGildedLeatherPadTex(THREE, tracker);
  const antiqueGlobeTex = buildAntiqueGlobeTex(THREE, tracker);

  // 克隆共享纹理以独立配置 repeat，确保不污染其他场景
  const cloneRepeatTex = (srcTex, rx, ry) => {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  };

  // 安全可选链 PBR 法线/粗糙度/凹凸通道装填
  const safePbr = (kind, rx = 1, ry = 1, normalScaleVal = 0.8) => {
    const out = {};
    try {
      const maps = typeof worldTex?.pbrMaps === 'function' ? worldTex.pbrMaps(kind) : null;
      const nSrc = maps?.normalMap || worldTex?.normals?.[kind] || null;
      const rSrc = maps?.roughnessMap || worldTex?.roughness?.[kind] || null;
      const bSrc = maps?.bumpMap || worldTex?.bumps?.[kind] || null;
      const nTex = cloneRepeatTex(nSrc, rx, ry);
      const rTex = cloneRepeatTex(rSrc, rx, ry);
      if (nTex) {
        out.normalMap = nTex;
        out.normalScale = new THREE.Vector2(normalScaleVal, normalScaleVal);
      } else {
        const bTex = cloneRepeatTex(bSrc, rx, ry);
        if (bTex) {
          out.bumpMap = bTex;
          out.bumpScale = 0.024 * normalScaleVal;
        }
      }
      if (rTex) out.roughnessMap = rTex;
    } catch (_) {}
    return out;
  };

  const safeNormalFromTex = (srcTex, strength = 1.6, rx = 1, ry = 1, normalScaleVal = 0.6) => {
    const out = {};
    try {
      if (srcTex && typeof worldTex?.createNormalFromCanvas === 'function') {
        const nTex = worldTex.createNormalFromCanvas(srcTex, strength, { repeat: true, rx, ry });
        if (nTex) {
          tracker.tex(nTex);
          out.normalMap = nTex;
          out.normalScale = new THREE.Vector2(normalScaleVal, normalScaleVal);
        }
      }
    } catch (_) {}
    return out;
  };

  // 安全 LatheGeometry 构造器（防零半径与重合点产生 NaN 法线）
  const makeSafeLathe = (pairs, segments = 16) => {
    const pts = [];
    for (let i = 0; i < pairs.length; i++) {
      const rx = Math.max(0.002, Number(pairs[i][0]) || 0.002);
      const ry = Number(pairs[i][1]) || 0;
      if (pts.length > 0) {
        const prev = pts[pts.length - 1];
        if (Math.hypot(rx - prev.x, ry - prev.y) < 1e-4) continue;
      }
      pts.push(new THREE.Vector2(rx, ry));
    }
    return tracker.geo(new THREE.LatheGeometry(pts, Math.max(6, segments)));
  };

  const wallDamaskTex = cloneRepeatTex(worldTex?.damaskWallpaper?.('#1a253d', '#2b3d63'), 12, 4);
  const darkWoodTex = cloneRepeatTex(worldTex?.woodPlanks?.('dark')?.map, 6, 2);
  const royalCarpetDeskTex = cloneRepeatTex(worldTex?.royalCarpet?.('#1e2f5e', '#e5c16b'), 1, 1);
  const runnerCarpetTex = cloneRepeatTex(worldTex?.royalCarpet?.('#22315c', '#e5c16b'), 7, 1);

  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: parquetTex,
    ...safeNormalFromTex(parquetTex, 1.5, 10, 4, 0.52),
    ...(() => {
      const r = safePbr('walnut', 10, 4, 0.5).roughnessMap;
      return r ? { roughnessMap: r } : {};
    })(),
    roughness: 0.42,
    metalness: 0.08,
  }));
  const darkOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3f2617,
    ...(darkWoodTex ? { map: darkWoodTex } : {}),
    ...safePbr('walnut', 4.0, 2.0, 0.78),
    roughness: 0.64,
    metalness: 0.06,
  }));
  const warmOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c3923,
    ...safePbr('walnut', 3.0, 2.0, 0.68),
    roughness: 0.58,
    metalness: 0.06,
  }));
  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x331d12,
    ...safePbr('walnut', 3.4, 2.2, 0.78),
    roughness: 0.52,
    metalness: 0.08,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2.0, 2.0, 0.22),
    color: 0xe3be67,
    roughness: 0.24,
    metalness: 0.88,
  }));
  const antiqueBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2.0, 2.0, 0.3),
    color: 0xb99142,
    roughness: 0.34,
    metalness: 0.82,
  }));
  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf1f5fa,
    ...(texLib?.marble?.map ? { map: texLib.marble.map } : {}),
    ...(texLib?.marble?.normalMap ? { normalMap: texLib.marble.normalMap, normalScale: new THREE.Vector2(0.55, 0.55) } : safePbr('marble', 1.6, 1.6, 0.55)),
    ...(texLib?.marble?.roughnessMap ? { roughnessMap: texLib.marble.roughnessMap } : {}),
    roughness: 0.35,
    metalness: 0.06,
  }));
  const carvedStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('ashlar', 2.4, 2.8, 0.82),
    color: 0xdbe2ee,
    roughness: 0.58,
    metalness: 0.06,
  }));
  const wallMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(wallDamaskTex ? { map: wallDamaskTex } : {}),
    ...safePbr('tapestry', 10, 3.5, 0.52),
    roughness: 0.78,
    metalness: 0.04,
  }));
  const velvetBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('tapestry', 3.6, 3.6, 0.58),
    color: 0x1b3670,
    roughness: 0.84,
    metalness: 0.05,
  }));
  const velvetCurtainDeepMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('tapestry', 3.2, 4.2, 0.62),
    color: 0x132856,
    roughness: 0.86,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));
  const greenLeatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: gildedLeatherTex,
    ...safePbr('plaster', 5, 5, 0.24),
    roughness: 0.44,
    metalness: 0.1,
  }));
  const parchmentMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('plaster', 2, 2, 0.16),
    color: 0xf5ebd6,
    roughness: 0.76,
    metalness: 0.02,
  }));

  /* ==========================================================================
   * 阶段 1 [精制]：宏伟三层纵深空间架构、双层挑高橡木书墙、二楼回廊与穹顶
   * ========================================================================== */

  // 1.1 主地板、踢脚线与三条贵族地毯
  const floor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(36.0, 14.5)), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, 0.8);
  floor.receiveShadow = true;
  root.add(floor);

  // 横向通行皇家长毯（引导左右出口动线）
  const runnerMat = tracker.mat(new THREE.MeshStandardMaterial({ map: runnerCarpetTex, roughness: 0.88 }));
  const runnerCarpet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(29.0, 1.85)), runnerMat);
  runnerCarpet.rotation.x = -Math.PI * 0.5;
  runnerCarpet.position.set(0, 0.012, 0.55);
  runnerCarpet.receiveShadow = true;
  root.add(runnerCarpet);

  // 公爵书案区皇家蓝金边地毯
  const deskCarpetMat = tracker.mat(new THREE.MeshStandardMaterial({ map: royalCarpetDeskTex, roughness: 0.88 }));
  const deskCarpet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.6, 4.3)), deskCarpetMat);
  deskCarpet.rotation.x = -Math.PI * 0.5;
  deskCarpet.position.set(-6.4, 0.016, -2.05);
  deskCarpet.receiveShadow = true;
  root.add(deskCarpet);

  // 天球仪下方星盘圆毯
  const armRugMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: armillaryRugTex,
    transparent: true,
    roughness: 0.85,
  }));
  const armRug = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.55, 42)), armRugMat);
  armRug.rotation.x = -Math.PI * 0.5;
  armRug.position.set(6.2, 0.018, -2.25);
  armRug.receiveShadow = true;
  root.add(armRug);

  // 中央阅览台雪瓷地砖镶嵌台毯
  const centerCarpet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.4, 4.6)), deskCarpetMat);
  centerCarpet.rotation.x = -Math.PI * 0.5;
  centerCarpet.position.set(0, 0.015, -1.5);
  centerCarpet.receiveShadow = true;
  root.add(centerCarpet);

  // 1.2 宏伟后墙、左右侧墙、护墙板与踢脚线
  const backWall = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(36.0, 11.4)), wallMat);
  backWall.position.set(0, 5.7, -5.55);
  backWall.receiveShadow = true;
  root.add(backWall);

  const leftWall = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(14.5, 11.4)), wallMat);
  leftWall.rotation.y = Math.PI * 0.5;
  leftWall.position.set(-17.15, 5.7, 1.0);
  root.add(leftWall);

  const rightWall = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(14.5, 11.4)), wallMat);
  rightWall.rotation.y = -Math.PI * 0.5;
  rightWall.position.set(17.15, 5.7, 1.0);
  root.add(rightWall);

  // 踢脚线 + 3D 胡桃木立体凹框护墙板（后墙与东西侧墙全覆盖，严格避开门洞与花窗）
  const baseBoardBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.6, 0.34, 0.24)), walnutMat);
  baseBoardBack.position.set(0, 0.17, -5.42);
  root.add(baseBoardBack);
  const baseGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.6, 0.042, 0.27)), brassMat);
  baseGoldTrim.position.set(0, 0.35, -5.41);
  root.add(baseGoldTrim);

  // 胡桃木 3D 凹框护墙板构造器（含哥特盲尖拱木雕线脚、立体凹框、鎏金细珠与双阶腰线）
  function buildWalnutWainscoting(width, xPos, zPos, rotY, dadoH = 1.88) {
    const wg = new THREE.Group();
    const backPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, dadoH, 0.14)), walnutMat);
    backPanel.position.set(0, dadoH * 0.5, 0);
    backPanel.receiveShadow = true;
    const basePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.28, 0.22)), walnutMat);
    basePlinth.position.set(0, 0.14, 0.03);
    const dadoRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.08, 0.12, 0.26)), darkOakMat);
    dadoRail.position.set(0, dadoH + 0.04, 0.05);
    const dadoGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.09, 0.034, 0.28)), antiqueBrassMat);
    dadoGold.position.set(0, dadoH + 0.11, 0.06);
    wg.add(backPanel, basePlinth, dadoRail, dadoGold);

    const panels = Math.max(1, Math.floor(width / 1.45));
    const pw = (width - 0.3) / panels;
    const bw = Math.max(0.42, pw * 0.8);
    const bh = dadoH - 0.62;
    const fT = 0.075;
    const fHGeo = tracker.geo(new THREE.BoxGeometry(bw, fT, 0.055));
    const fVGeo = tracker.geo(new THREE.BoxGeometry(fT, bh - fT * 2, 0.055));
    const coreGeo = tracker.geo(new THREE.BoxGeometry(bw - fT * 2.1, bh - fT * 2.1, 0.032));
    const beadGeo = tracker.geo(new THREE.BoxGeometry(bw - fT * 1.6, 0.02, 0.048));
    const archGeo = tracker.geo(new THREE.TorusGeometry((bw - fT * 2.4) * 0.44, 0.018, 6, 14, Math.PI));

    for (let i = 0; i < panels; i++) {
      const px = -width * 0.5 + 0.15 + (i + 0.5) * pw;
      const cy = 0.34 + bh * 0.5;
      const core = new THREE.Mesh(coreGeo, darkOakMat);
      core.position.set(px, cy, 0.082);
      const top = new THREE.Mesh(fHGeo, walnutMat);
      top.position.set(px, cy + bh * 0.5 - fT * 0.5, 0.092);
      const bot = new THREE.Mesh(fHGeo, walnutMat);
      bot.position.set(px, cy - bh * 0.5 + fT * 0.5, 0.092);
      const lf = new THREE.Mesh(fVGeo, walnutMat);
      lf.position.set(px - bw * 0.5 + fT * 0.5, cy, 0.092);
      const rt = new THREE.Mesh(fVGeo, walnutMat);
      rt.position.set(px + bw * 0.5 - fT * 0.5, cy, 0.092);
      const gTop = new THREE.Mesh(beadGeo, antiqueBrassMat);
      gTop.position.set(px, cy + bh * 0.5 - fT - 0.012, 0.095);
      const gBot = new THREE.Mesh(beadGeo, antiqueBrassMat);
      gBot.position.set(px, cy - bh * 0.5 + fT + 0.012, 0.095);
      // 护墙板内置哥特盲拱木雕线脚
      const blindArch = new THREE.Mesh(archGeo, warmOakMat);
      blindArch.position.set(px, cy + bh * 0.14, 0.098);
      wg.add(core, top, bot, lf, rt, gTop, gBot, blindArch);
    }

    wg.position.set(xPos, 0, zPos);
    wg.rotation.y = rotY;
    root.add(wg);
  }

  // 东西侧墙全段胡桃木护墙板（精准让开西门 z ∈ [-1.2, 2.0] 与东露台拱门 z ∈ [-1.35, 2.15]）
  buildWalnutWainscoting(4.5, -17.02, -3.55, Math.PI * 0.5, 2.05);
  buildWalnutWainscoting(4.2, -17.02, 4.35, Math.PI * 0.5, 2.05);
  buildWalnutWainscoting(4.3, 17.02, -3.65, -Math.PI * 0.5, 2.05);
  buildWalnutWainscoting(4.0, 17.02, 4.45, -Math.PI * 0.5, 2.05);
  // 后墙中央神龛与左右翼裸墙段胡桃木护墙板
  buildWalnutWainscoting(1.6, 0, -5.44, 0, 1.82);

  // 1.3 双层挑高橡木书墙（下层 7 组 + 上层 8 组 = 15 组高大藏书架，完整呈现“三千册图书室”气势！）
  const lowerShelfXs = [-14.75, -8.35, -2.3, 2.3, 8.35, 11.55, 14.75];
  const upperShelfXs = [-14.75, -11.55, -8.35, -2.3, 2.3, 8.35, 11.55, 14.75];

  lowerShelfXs.forEach((sx) => {
    const shelf = H.createBookshelf(tracker, { width: 2.8, height: 4.4, depth: 0.75 });
    shelf.position.set(sx, 0, -5.02);
    root.add(shelf);
  });

  upperShelfXs.forEach((sx) => {
    const shelf = H.createBookshelf(tracker, { width: 2.8, height: 4.4, depth: 0.75 });
    shelf.position.set(sx, 4.72, -5.02);
    root.add(shelf);
  });

  // 12 根贯通上下两层的哥特木雕簇柱壁柱（Carved Gothic Walnut Pilasters：Lathe 柱础 + 附柱簇 + 哥特雕花柱头与金箍）
  const pilasterXs = [-16.3, -13.15, -9.95, -6.78, -3.9, -0.82, 0.82, 3.9, 6.78, 9.95, 13.15, 16.3];
  const pilPlinthGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.42, 0.56));
  const pilLatheBaseGeo = makeSafeLathe([
    [0.23, 0.0], [0.23, 0.06], [0.19, 0.12], [0.21, 0.18], [0.16, 0.25],
  ], 8);
  const pilMainGeo = tracker.geo(new THREE.BoxGeometry(0.32, 9.0, 0.4));
  const pilFluteGeo = tracker.geo(new THREE.BoxGeometry(0.14, 8.4, 0.08));
  const pilColonnetteGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 9.0, 10));
  const pilRingBandGeo = tracker.geo(new THREE.BoxGeometry(0.44, 0.075, 0.52));
  const pilCapBellGeo = makeSafeLathe([
    [0.16, 0.0], [0.21, 0.14], [0.26, 0.28], [0.28, 0.36],
  ], 8);
  const pilCapAbacusGeo = tracker.geo(new THREE.BoxGeometry(0.54, 0.18, 0.62));
  const pilArchCarveGeo = tracker.geo(new THREE.TorusGeometry(0.1, 0.022, 6, 12, Math.PI));

  pilasterXs.forEach((px) => {
    const pg = new THREE.Group();
    pg.position.set(px, 0, -4.78);

    const plinth = new THREE.Mesh(pilPlinthGeo, walnutMat);
    plinth.position.y = 0.21;
    const baseLathe = new THREE.Mesh(pilLatheBaseGeo, warmOakMat);
    baseLathe.position.set(0, 0.42, 0.04);
    baseLathe.rotation.y = Math.PI / 8;

    const mainShaft = new THREE.Mesh(pilMainGeo, walnutMat);
    mainShaft.position.y = 5.05;
    mainShaft.castShadow = true;
    // 正面中心凹槽雕花竖筋
    const fluteRib = new THREE.Mesh(pilFluteGeo, darkOakMat);
    fluteRib.position.set(0, 5.05, 0.19);
    // 左右双根哥特木雕半圆附柱（Gothic Colonnettes）
    [-0.155, 0.155].forEach((ox) => {
      const col = new THREE.Mesh(pilColonnetteGeo, warmOakMat);
      col.position.set(ox, 5.05, 0.18);
      pg.add(col);
    });
    // 上下层壁柱正面哥特三叶尖拱木雕装饰
    [3.85, 8.72].forEach((ay) => {
      const archDec = new THREE.Mesh(pilArchCarveGeo, antiqueBrassMat);
      archDec.position.set(0, ay, 0.235);
      pg.add(archDec);
    });
    // 鎏金束腰木箍
    [0.72, 2.65, 4.48, 6.95, 9.18].forEach((ry) => {
      const band = new THREE.Mesh(pilRingBandGeo, ry === 4.48 || ry === 9.18 ? antiqueBrassMat : warmOakMat);
      band.position.set(0, ry, 0.04);
      pg.add(band);
    });
    // 回廊中层柱头与穹顶顶层哥特雕花柱头
    const capMid = new THREE.Mesh(pilCapAbacusGeo, warmOakMat);
    capMid.position.set(0, 4.64, 0.06);
    const capTopBell = new THREE.Mesh(pilCapBellGeo, warmOakMat);
    capTopBell.position.set(0, 9.22, 0.05);
    capTopBell.rotation.y = Math.PI / 8;
    const capTopAbacus = new THREE.Mesh(pilCapAbacusGeo, antiqueBrassMat);
    capTopAbacus.position.set(0, 9.62, 0.06);
    pg.add(plinth, baseLathe, mainShaft, fluteRib, capMid, capTopBell, capTopAbacus);

    root.add(pg);
  });

  // 正中央维斯特利亚纹章挂毯神龛（x = 0，作霜纹古籍阅览台的崇高背景）
  const tapestryFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 4.05, 0.14)), walnutMat);
  tapestryFrame.position.set(0, 2.38, -5.36);
  const tapestryMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: crestTex,
    roughness: 0.74,
    metalness: 0.12,
  }));
  const tapestryPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.32, 3.85)), tapestryMat);
  tapestryPlane.position.set(0, 2.38, -5.27);
  const tapestryRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.045, 1.72, 10)), brassMat);
  tapestryRod.rotation.z = Math.PI * 0.5;
  tapestryRod.position.set(0, 4.38, -5.24);
  root.add(tapestryFrame, tapestryPlane, tapestryRod);

  // 二楼正中央雕花时钟徽记（y = 6.95, x = 0）
  const clockDialMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.clockFace(),
    roughness: 0.35,
    metalness: 0.15,
  }));
  const libraryClock = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.68, 28)), clockDialMat);
  libraryClock.position.set(0, 7.1, -5.26);
  const clockRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.71, 0.06, 10, 28)), brassMat);
  clockRim.position.set(0, 7.1, -5.24);
  const clockHandHGeo = tracker.geo(new THREE.BoxGeometry(0.04, 0.36, 0.03));
  clockHandHGeo.translate(0, 0.14, 0);
  const clockHandH = new THREE.Mesh(clockHandHGeo, walnutMat);
  clockHandH.position.set(0, 7.1, -5.21);
  const clockHandMGeo = tracker.geo(new THREE.BoxGeometry(0.025, 0.52, 0.03));
  clockHandMGeo.translate(0, 0.22, 0);
  const clockHandM = new THREE.Mesh(clockHandMGeo, walnutMat);
  clockHandM.position.set(0, 7.1, -5.2);
  clockHandM.rotation.z = -0.68;
  const clockPin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.045, 8, 8)), brassMat);
  clockPin.position.set(0, 7.1, -5.19);
  root.add(libraryClock, clockRim, clockHandH, clockHandM, clockPin);

  // 1.4 二楼雕花深橡木回廊（y = 4.60：廊板、精致木栏杆、立柱、底部承托牛腿与 6 盏暖光壁灯）
  const galleryGroup = new THREE.Group();
  root.add(galleryGroup);

  // 主回廊平台（在两扇花窗处缩窄为优雅通透的观景栈桥，绝不遮挡花窗丁达尔光柱）
  const deckSegments = [
    { x: -11.65, w: 9.7, d: 1.35, z: -4.18 },
    { x: -5.35, w: 2.9, d: 0.72, z: -4.18 }, // 花窗前纤细通透栈桥
    { x: 0.0, w: 7.8, d: 1.35, z: -4.18 },
    { x: 5.35, w: 2.9, d: 0.72, z: -4.18 },  // 花窗前纤细通透栈桥
    { x: 11.65, w: 9.7, d: 1.35, z: -4.18 },
  ];
  deckSegments.forEach((seg) => {
    const deck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(seg.w, 0.24, seg.d)), darkOakMat);
    deck.position.set(seg.x, 4.6, seg.z);
    deck.castShadow = true;
    deck.receiveShadow = true;
    galleryGroup.add(deck);

    // 金色前沿装饰嵌条
    const trim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(seg.w, 0.045, 0.06)), antiqueBrassMat);
    trim.position.set(seg.x, 4.68, seg.z + seg.d * 0.5 + 0.01);
    galleryGroup.add(trim);
  });

  // 回廊顶部木扶手与中腰线
  const railZ = -3.56;
  const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.2, 0.11, 0.14)), walnutMat);
  topRail.position.set(0, 5.62, railZ);
  const botRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.2, 0.08, 0.11)), walnutMat);
  botRail.position.set(0, 4.78, railZ);
  galleryGroup.add(topRail, botRail);

  // 密集车旋细木栏杆柱（InstancedMesh 高性能精制）
  const balusterCount = 84;
  const balGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.034, 0.84, 8));
  const balInst = new THREE.InstancedMesh(balGeo, warmOakMat, balusterCount);
  const tmpObj = new THREE.Object3D();
  for (let i = 0; i < balusterCount; i++) {
    const bx = -16.2 + (i / (balusterCount - 1)) * 32.4;
    tmpObj.position.set(bx, 5.2, railZ);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1, 1, 1);
    tmpObj.updateMatrix();
    balInst.setMatrixAt(i, tmpObj.matrix);
  }
  balInst.instanceMatrix.needsUpdate = true;
  galleryGroup.add(balInst);

  // 回廊栏杆角柱（带黄铜球顶）与底部雕花承托牛腿
  const corbelGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.56, 0.72));
  const postGeo = tracker.geo(new THREE.BoxGeometry(0.16, 1.02, 0.16));
  const finialGeo = tracker.geo(new THREE.SphereGeometry(0.085, 10, 10));
  pilasterXs.forEach((px) => {
    const post = new THREE.Mesh(postGeo, walnutMat);
    post.position.set(px, 5.2, railZ);
    const fin = new THREE.Mesh(finialGeo, brassMat);
    fin.position.set(px, 5.76, railZ);
    galleryGroup.add(post, fin);

    // 底部承托牛腿
    const corbel = new THREE.Mesh(corbelGeo, darkOakMat);
    corbel.position.set(px, 4.24, -4.25);
    corbel.rotation.x = 0.26;
    galleryGroup.add(corbel);
  });

  // 6 盏二楼回廊暖光壁灯
  const sconceGlowMats = [];
  const sconceHaloMats = [];
  const sconceXs = [-13.15, -9.95, -0.82, 0.82, 9.95, 13.15];
  const sconceBackGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.32, 0.08));
  const sconceGlobeGeo = tracker.geo(new THREE.SphereGeometry(0.11, 10, 10));
  sconceXs.forEach((sx) => {
    const back = new THREE.Mesh(sconceBackGeo, brassMat);
    back.position.set(sx, 6.45, -4.54);
    const gMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: new THREE.Color(0xffc76e),
      emissiveIntensity: 1.9,
      roughness: 0.15,
    }));
    sconceGlowMats.push(gMat);
    const globe = new THREE.Mesh(sconceGlobeGeo, gMat);
    globe.position.set(sx, 6.52, -4.38);

    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffcf7a,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    sconceHaloMats.push(spMat);
    const halo = new THREE.Sprite(spMat);
    halo.position.set(sx, 6.52, -4.34);
    halo.scale.set(1.45, 1.45, 1);
    galleryGroup.add(back, globe, halo);
  });

  // 1.5 高耸天花木雕藻井横梁（胡桃木藻井格 + 哥特弧形大木拱肋 + 垂柱吊坠）+ 天顶星环穹眼
  const ceilingMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('walnut', 8, 4, 0.72),
    color: 0x24160e,
    roughness: 0.78,
  }));
  const ceiling = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(36.0, 14.5)), ceilingMat);
  ceiling.rotation.x = Math.PI * 0.5;
  ceiling.position.set(0, 10.12, 0.8);
  root.add(ceiling);

  // 7 道跨厅巨型胡桃木承重主横梁 + 哥特弧形大木拱托（Hammerbeam Arch Braces）+ 悬垂车花吊柱
  const beamXs = [-14.4, -9.6, -4.8, 0.0, 4.8, 9.6, 14.4];
  const mainBeamGeo = tracker.geo(new THREE.BoxGeometry(0.5, 0.54, 14.0));
  const mainBeamCapGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.1, 14.0));
  const mainBeamGoldGeo = tracker.geo(new THREE.BoxGeometry(0.54, 0.045, 14.0));
  const pendantFinialGeo = makeSafeLathe([
    [0.014, -0.44], [0.068, -0.34], [0.045, -0.24], [0.115, -0.14], [0.095, -0.04], [0.13, 0.0],
  ], 12);
  const spandrelRingGeo = tracker.geo(new THREE.TorusGeometry(0.32, 0.042, 8, 18));

  // 弧形哥特木雕大拱肋曲线（自后墙壁柱优雅拱向主梁底面）
  const archBraceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 7.65, -4.92),
    new THREE.Vector3(0, 8.65, -4.48),
    new THREE.Vector3(0, 9.25, -3.55),
    new THREE.Vector3(0, 9.48, -2.1),
  ]);
  const archBraceGeo = tracker.geo(new THREE.TubeGeometry(archBraceCurve, 18, 0.14, 8, false));
  const archBraceGoldGeo = tracker.geo(new THREE.TubeGeometry(archBraceCurve, 16, 0.036, 6, false));

  beamXs.forEach((bx) => {
    const beam = new THREE.Mesh(mainBeamGeo, walnutMat);
    beam.position.set(bx, 9.72, 0.4);
    const beamCap = new THREE.Mesh(mainBeamCapGeo, darkOakMat);
    beamCap.position.set(bx, 9.44, 0.4);
    const beamGold = new THREE.Mesh(mainBeamGoldGeo, antiqueBrassMat);
    beamGold.position.set(bx, 9.38, 0.4);
    // 哥特弧形大木拱托与拱肩镂空木雕圆环
    const braceArch = new THREE.Mesh(archBraceGeo, walnutMat);
    braceArch.position.x = bx;
    const braceGold = new THREE.Mesh(archBraceGoldGeo, antiqueBrassMat);
    braceGold.position.set(bx, -0.12, 0.05);
    const spandrelRing = new THREE.Mesh(spandrelRingGeo, warmOakMat);
    spandrelRing.rotation.y = Math.PI * 0.5;
    spandrelRing.position.set(bx, 9.06, -4.42);
    // 梁底悬垂车花胡桃木鎏金吊柱（Pendant Finials）与锻铁包箍
    [-3.1, 1.4].forEach((pz) => {
      const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.6, 0.22)), antiqueBrassMat);
      band.position.set(bx, 9.7, pz);
      const pend = new THREE.Mesh(pendantFinialGeo, warmOakMat);
      pend.position.set(bx, 9.38, pz);
      const pendTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 8, 8)), brassMat);
      pendTip.position.set(bx, 8.92, pz);
      root.add(band, pend, pendTip);
    });
    root.add(beam, beamCap, beamGold, braceArch, braceGold, spandrelRing);
  });

  // 4 道纵向木雕藻井次梁，与 7 道横向主梁交织成规整深凹藻井网格
  const cofferZs = [-4.6, -1.65, 1.45, 4.55];
  cofferZs.forEach((cz) => {
    const purlin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.0, 0.38, 0.42)), walnutMat);
    purlin.position.set(0, 9.8, cz);
    const purlinGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.0, 0.04, 0.46)), antiqueBrassMat);
    purlinGold.position.set(0, 9.6, cz);
    root.add(purlin, purlinGold);
  });

  // 藻井天花格内嵌双阶木雕凹框与中心八瓣鎏金玫瑰花结（避开中央 x=0, z=-2.85 的穹眼星环）
  const cofferRosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.28, 0.34, 0.08, 8));
  const cofferBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
  for (let ix = 0; ix < beamXs.length - 1; ix++) {
    const cx = (beamXs[ix] + beamXs[ix + 1]) * 0.5;
    const cw = beamXs[ix + 1] - beamXs[ix] - 0.85;
    for (let iz = 0; iz < cofferZs.length - 1; iz++) {
      const cz = (cofferZs[iz] + cofferZs[iz + 1]) * 0.5;
      const cd = cofferZs[iz + 1] - cofferZs[iz] - 0.72;
      if (Math.abs(cx) < 2.6 && Math.abs(cz - (-2.85)) < 1.9) continue; // 留空中央穹眼星环
      const stepFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cw, 0.14, cd)), darkOakMat);
      stepFrame.position.set(cx, 10.02, cz);
      const innerGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cw - 0.45, 0.04, cd - 0.45)), antiqueBrassMat);
      innerGold.position.set(cx, 9.94, cz);
      const innerRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cw - 0.62, 0.06, cd - 0.62)), walnutMat);
      innerRecess.position.set(cx, 9.95, cz);
      const rosette = new THREE.Mesh(cofferRosetteGeo, warmOakMat);
      rosette.position.set(cx, 9.91, cz);
      const boss = new THREE.Mesh(cofferBossGeo, brassMat);
      boss.scale.set(1, 0.55, 1);
      boss.position.set(cx, 9.85, cz);
      root.add(stepFrame, innerGold, innerRecess, rosette, boss);
    }
  }

  // 中央穹顶星芒承光金环（承接霜纹古籍的冲天冰蓝光柱）
  const oculusRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.75, 0.11, 10, 32)), brassMat);
  oculusRim.rotation.x = Math.PI * 0.5;
  oculusRim.position.set(0, 9.85, -2.85);
  const oculusGlassMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const oculusDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.68, 28)), oculusGlassMat);
  oculusDisc.rotation.x = Math.PI * 0.5;
  oculusDisc.position.set(0, 9.95, -2.85);
  root.add(oculusRim, oculusDisc);

  // 2 盏华丽大型烛台吊灯
  const chanL = H.createChandelier(tracker, { radius: 1.5, candles: 10, withLight: true });
  chanL.group.position.set(-6.0, 6.85, -0.5);
  const chanR = H.createChandelier(tracker, { radius: 1.5, candles: 10, withLight: true });
  chanR.group.position.set(6.0, 6.85, -0.5);
  root.add(chanL.group, chanR.group);

  // 1.6 两扇高耸哥特彩绘花窗 + 真 3D 拱窗深凹石套（Deep Stone Embrasure）+ 重磅垂褶皇家蓝丝绒窗帘
  const winL = H.createGothicWindow(tracker, {
    width: 2.5,
    height: 6.8,
    theme: 'starry',
    shaft: true,
    shaftAngleX: 0.46,
    shaftAngleZ: 0.16,
    frameColor: 0xd5deeb,
  });
  winL.group.position.set(-5.35, 5.05, -5.22);
  root.add(winL.group);

  const winR = H.createGothicWindow(tracker, {
    width: 2.5,
    height: 6.8,
    theme: 'cobalt',
    shaft: true,
    shaftAngleX: 0.46,
    shaftAngleZ: -0.16,
    frameColor: 0xd5deeb,
  });
  winR.group.position.set(5.35, 5.05, -5.22);
  root.add(winR.group);

  // 构造真 3D 哥特尖拱深凹石套（中空 U 型石拱挤出 + 楔形石拱券块 + 细附柱 + 石雕窗台牛腿）与垂褶丝绒长帘
  const winEmbrasureGeo = (() => {
    const iw = 1.24; // 与 2.5m 窗洞精确贴合，绝不遮挡彩璃与 far.js 远景
    const ow = 1.64;
    const spY = 5.45;
    const iApex = 6.72;
    const oApex = 7.18;
    const sh = new THREE.Shape();
    sh.moveTo(-ow, 0);
    sh.lineTo(-ow, spY);
    sh.quadraticCurveTo(-ow, spY + (oApex - spY) * 0.62, 0, oApex);
    sh.quadraticCurveTo(ow, spY + (oApex - spY) * 0.62, ow, spY);
    sh.lineTo(ow, 0);
    sh.lineTo(iw, 0);
    sh.lineTo(iw, spY);
    sh.quadraticCurveTo(iw, spY + (iApex - spY) * 0.62, 0, iApex);
    sh.quadraticCurveTo(-iw, spY + (iApex - spY) * 0.62, -iw, spY);
    sh.lineTo(-iw, 0);
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: 0.68,
      bevelEnabled: true,
      bevelThickness: 0.055,
      bevelSize: 0.048,
      bevelSegments: 3,
      curveSegments: 22,
    }));
    g.translate(0, 0, -0.34);
    return g;
  })();

  const winInnerStepGeo = (() => {
    const iw = 1.22;
    const ow = 1.38;
    const spY = 5.45;
    const iApex = 6.7;
    const oApex = 6.88;
    const sh = new THREE.Shape();
    sh.moveTo(-ow, 0);
    sh.lineTo(-ow, spY);
    sh.quadraticCurveTo(-ow, spY + (oApex - spY) * 0.62, 0, oApex);
    sh.quadraticCurveTo(ow, spY + (oApex - spY) * 0.62, ow, spY);
    sh.lineTo(ow, 0);
    sh.lineTo(iw, 0);
    sh.lineTo(iw, spY);
    sh.quadraticCurveTo(iw, spY + (iApex - spY) * 0.62, 0, iApex);
    sh.quadraticCurveTo(-iw, spY + (iApex - spY) * 0.62, -iw, spY);
    sh.lineTo(-iw, 0);
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: 0.78,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.022,
      bevelSegments: 2,
      curveSegments: 20,
    }));
    g.translate(0, 0, -0.39);
    return g;
  })();

  const winColShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.072, 0.082, 5.2, 10));
  const winColCapGeo = makeSafeLathe([[0.072, 0], [0.12, 0.14], [0.145, 0.24]], 10);
  const winCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.38, 0.42));
  const rodFinialGeo = makeSafeLathe([
    [0.03, 0.0], [0.085, 0.05], [0.065, 0.11], [0.092, 0.17], [0.018, 0.28],
  ], 12);

  // 构建 3D 束腰垂褶丝绒窗帘单侧（多频波浪垂褶 + 中腰优雅束拢 + 底部垂散）
  function buildVelvetCurtainSide(sideSign) {
    const cg = new THREE.Group();
    const cH = 7.45;
    const cW = 0.88;
    const geo = tracker.geo(new THREE.PlaneGeometry(cW, cH, 16, 28));
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const u = (x + cW * 0.5) / cW; // 0..1
      const v = (cH * 0.5 - y) / cH; // 0 top -> 1 bottom
      // 在 v ≈ 0.58 处受鎏金束带优雅向窗外侧束腰收拢
      const cinch = Math.exp(-Math.pow((v - 0.58) * 5.2, 2.0));
      const narrowedX = x * (1.0 - cinch * 0.54) + sideSign * cinch * 0.22;
      // 多频垂褶正弦起伏
      const pleat = Math.sin(u * Math.PI * 7.0) * (0.085 - cinch * 0.04) + Math.cos(u * Math.PI * 13.0) * 0.022;
      const depthLift = cinch * 0.08 + v * 0.04;
      pos.setX(i, narrowedX);
      pos.setZ(i, pleat + depthLift);
    }
    geo.computeVertexNormals();
    const drapeMesh = new THREE.Mesh(geo, velvetCurtainDeepMat);
    drapeMesh.position.y = -cH * 0.5;
    drapeMesh.castShadow = true;

    // 窗帘内侧香槟金滚边垂条
    const hemTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, cH * 0.96, 0.04)), brassMat);
    hemTrim.position.set(-sideSign * (cW * 0.42), -cH * 0.48, 0.07);
    // 腰部鎏金编织束带环与流苏坠
    const tieY = -cH * 0.58;
    const tieLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.032, 8, 16)), brassMat);
    tieLoop.rotation.x = Math.PI * 0.48;
    tieLoop.position.set(sideSign * 0.22, tieY, 0.14);
    const tasselCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.26, 6)), brassMat);
    tasselCord.position.set(sideSign * 0.02, tieY - 0.16, 0.26);
    const tasselCone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.048, 0.2, 8)), brassMat);
    tasselCone.position.set(sideSign * 0.02, tieY - 0.34, 0.26);
    cg.add(drapeMesh, hemTrim, tieLoop, tasselCord, tasselCone);
    return cg;
  }

  // 为左右两扇哥特拱窗加装真 3D 深凹石套、拱心石、雕花窗台、鎏金窗幔盒与垂褶丝绒长帘
  [-5.35, 5.35].forEach((wx) => {
    const embrGroup = new THREE.Group();
    embrGroup.position.set(wx, 1.62, -5.2);

    // 深凹阶梯哥特尖拱石套（外深 0.68m + 内阶梯拱套 0.78m）
    const outerStone = new THREE.Mesh(winEmbrasureGeo, carvedStoneMat);
    const innerStep = new THREE.Mesh(winInnerStepGeo, porcelainMat);
    embrGroup.add(outerStone, innerStep);

    // 拱顶浮雕石拱心石 + 鎏金星芒纹章
    const keystone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.12, 0.42, 6)), porcelainMat);
    keystone.position.set(0, 6.95, 0.28);
    const keyGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.095, 0)), brassMat);
    keyGem.position.set(0, 6.95, 0.44);
    embrGroup.add(keystone, keyGem);

    // 窗洞深凹两侧哥特细石附柱与小柱头
    [-1.28, 1.28].forEach((cx) => {
      const col = new THREE.Mesh(winColShaftGeo, porcelainMat);
      col.position.set(cx, 2.7, 0.24);
      const cap = new THREE.Mesh(winColCapGeo, carvedStoneMat);
      cap.position.set(cx, 5.3, 0.24);
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.105, 0.018, 6, 14)), brassMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.set(cx, 5.3, 0.24);
      embrGroup.add(col, cap, ring);
    });

    // 凸出厚重雕花石窗台与三座石牛腿托架
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.46, 0.18, 0.86)), carvedStoneMat);
    sill.position.set(0, -0.06, 0.06);
    const sillGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.38, 0.036, 0.88)), antiqueBrassMat);
    sillGold.position.set(0, -0.15, 0.07);
    embrGroup.add(sill, sillGold);
    [-1.25, 0, 1.25].forEach((cx) => {
      const cb = new THREE.Mesh(winCorbelGeo, carvedStoneMat);
      cb.position.set(cx, -0.28, 0.24);
      embrGroup.add(cb);
    });

    // 顶部雕花胡桃木鎏金窗幔盒 + 黄铜粗窗帘杆与车花矛头端饰
    const pelmetBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.75, 0.34, 0.42)), walnutMat);
    pelmetBox.position.set(0, 7.56, 0.56);
    const pelmetGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.82, 0.07, 0.46)), brassMat);
    pelmetGold.position.set(0, 7.4, 0.58);
    const curtainRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 4.1, 10)), brassMat);
    curtainRod.rotation.z = Math.PI * 0.5;
    curtainRod.position.set(0, 7.36, 0.58);
    embrGroup.add(pelmetBox, pelmetGold, curtainRod);

    [-1, 1].forEach((side) => {
      const fin = new THREE.Mesh(rodFinialGeo, brassMat);
      fin.rotation.z = -side * Math.PI * 0.5;
      fin.position.set(side * 2.04, 7.36, 0.58);
      embrGroup.add(fin);

      // 两侧重磅垂褶皇家蓝丝绒长帘（自然垂落至飘窗软垫两侧，中央完全敞开不挡采光）
      const curt = buildVelvetCurtainSide(side);
      curt.position.set(side * 1.48, 7.36, 0.62);
      embrGroup.add(curt);
    });

    root.add(embrGroup);

    // 花窗下方雕花矮书柜与皇家蓝丝绒飘窗软垫
    const lowCab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.65, 1.32, 0.72)), darkOakMat);
    lowCab.position.set(wx, 0.66, -5.04);
    const lowCabGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.45, 0.96, 0.04)), antiqueBrassMat);
    lowCabGold.position.set(wx, 0.66, -4.67);
    const lowCabInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.32, 0.84, 0.05)), walnutMat);
    lowCabInset.position.set(wx, 0.66, -4.66);
    const cushion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.45, 0.16, 0.64)), velvetBlueMat);
    cushion.position.set(wx, 1.39, -5.0);
    root.add(lowCab, lowCabGold, lowCabInset, cushion);
  });

  /* ==========================================================================
   * 阶段 1.7：三大实体出口建筑（严格对应 world-map-registry.js connections）
   * ========================================================================== */

  // 出口 A [left -> hallway]：高大胡桃木雕花双开大门 + 黄铜门环与纹章门楣
  const doorGroup = new THREE.Group();
  doorGroup.position.set(-16.95, 0, 0.4);
  doorGroup.rotation.y = Math.PI * 0.5;
  root.add(doorGroup);

  const doorFrameTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.35, 0.44, 0.48)), walnutMat);
  doorFrameTop.position.set(0, 4.95, 0);
  const doorFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 5.0, 0.42)), walnutMat);
  doorFrameL.position.set(-1.52, 2.5, 0);
  const doorFrameR = doorFrameL.clone();
  doorFrameR.position.x = 1.52;
  const doorStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2, 0.12, 0.85)), porcelainMat);
  doorStep.position.set(0, 0.06, 0.25);
  doorGroup.add(doorFrameTop, doorFrameL, doorFrameR, doorStep);

  // 双开门扇 + 凹凸雕花框 + 黄铜门环
  [-0.66, 0.66].forEach((dx) => {
    const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.28, 4.72, 0.16)), darkOakMat);
    leaf.position.set(dx, 2.38, -0.04);
    doorGroup.add(leaf);

    [1.25, 3.35].forEach((py) => {
      const panel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 1.48, 0.06)), warmOakMat);
      panel.position.set(dx, py, 0.06);
      const goldEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 1.54, 0.03)), antiqueBrassMat);
      goldEdge.position.set(dx, py, 0.045);
      doorGroup.add(panel, goldEdge);
    });

    const ringX = dx < 0 ? -0.18 : 0.18;
    const plate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 12)), brassMat);
    plate.rotation.x = Math.PI * 0.5;
    plate.position.set(ringX, 2.1, 0.08);
    const knocker = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.025, 8, 18)), brassMat);
    knocker.position.set(ringX, 1.98, 0.12);
    doorGroup.add(plate, knocker);
  });

  // 门楣纹章山形饰与门侧双壁灯
  const pediment = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.9, 0.95, 4)), walnutMat);
  pediment.rotation.y = Math.PI * 0.25;
  pediment.scale.set(1.2, 1.0, 0.22);
  pediment.position.set(0, 5.56, 0.04);
  const crestShield = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.36, 6)), brassMat);
  crestShield.position.set(0, 5.36, 0.26);
  const crestGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    emissive: 0x2563eb,
    emissiveIntensity: 0.9,
    roughness: 0.15,
  })));
  crestGem.position.set(0, 5.36, 0.34);
  doorGroup.add(pediment, crestShield, crestGem);

  const doorLampLight = new THREE.PointLight(0xffcb78, 2.0, 10, 1.6);
  doorLampLight.position.set(0, 3.8, 1.2);
  doorGroup.add(doorLampLight);

  // 出口 B [center -> ice_palace_mind]：中央雪瓷白石「霜纹古籍阅览台」
  const lecternGroup = new THREE.Group();
  lecternGroup.position.set(0, 0, -2.85);
  root.add(lecternGroup);

  // 双层八角雪瓷台座 + 发光冰蓝嵌槽
  const stepBase1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.42, 1.56, 0.18, 8)), porcelainMat);
  stepBase1.position.y = 0.09;
  const stepBase2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.06, 1.18, 0.16, 8)), porcelainMat);
  stepBase2.position.y = 0.26;
  const goldStepRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.12, 0.028, 8, 24)), brassMat);
  goldStepRing.rotation.x = Math.PI * 0.5;
  goldStepRing.position.y = 0.35;
  const pedShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.44, 1.05, 8)), porcelainMat);
  pedShaft.position.y = 0.86;
  const pedTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.14, 0.78)), porcelainMat);
  pedTop.position.set(0, 1.42, 0.04);
  pedTop.rotation.x = 0.26;
  lecternGroup.add(stepBase1, stepBase2, goldStepRing, pedShaft, pedTop);

  // 摊开的发光冰蓝魔导古籍（可悬浮共鸣！）
  const grimoireGroup = new THREE.Group();
  grimoireGroup.position.set(0, 1.54, 0.06);
  grimoireGroup.rotation.x = 0.26;
  lecternGroup.add(grimoireGroup);

  const grimoireCoverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x163d7a,
    roughness: 0.35,
    metalness: 0.35,
  }));
  const grimoirePageMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: grimoirePageTex,
    emissiveMap: grimoirePageTex,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.78,
    roughness: 0.35,
  }));

  const coverL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.035, 0.62)), grimoireCoverMat);
  coverL.position.set(-0.23, 0, 0);
  coverL.rotation.z = 0.12;
  const coverR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.035, 0.62)), grimoireCoverMat);
  coverR.position.set(0.23, 0, 0);
  coverR.rotation.z = -0.12;

  const pageL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.045, 0.56)), grimoirePageMat);
  pageL.position.set(-0.22, 0.038, 0);
  pageL.rotation.z = 0.14;
  const pageR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.045, 0.56)), grimoirePageMat);
  pageR.position.set(0.22, 0.038, 0);
  pageR.rotation.z = -0.14;
  const spineGold = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.035, 0.63, 8)), brassMat);
  spineGold.rotation.x = Math.PI * 0.5;
  grimoireGroup.add(coverL, coverR, pageL, pageR, spineGold);

  // 古籍周围 4 组悬浮冰晶簇 + 双层冰蓝符文光环 + 地面霜纹法阵
  const lecternCrystals = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const cl = H.createCrystalCluster(tracker, { scale: 0.34, color: 0xbae6fd, emissive: 0x0284c7 });
    cl.group.position.set(Math.cos(a) * 0.96, 1.55 + (i % 2) * 0.28, Math.sin(a) * 0.72);
    lecternGroup.add(cl.group);
    lecternCrystals.push({ obj: cl.group, mat: cl.mat, angle: a, baseY: cl.group.position.y });
  }

  const runeRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: holoRingTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const runeRing1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.88, 0.88, 0.18, 32, 1, true)), runeRingMat);
  runeRing1.position.y = 1.92;
  const runeRing2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.08, 0.02, 8, 36)), runeRingMat);
  runeRing2.rotation.x = Math.PI * 0.42;
  runeRing2.position.y = 1.82;
  lecternGroup.add(runeRing1, runeRing2);

  const frostFloorMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: frostSigilTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const frostFloorDecal = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.8, 3.8)), frostFloorMat);
  frostFloorDecal.rotation.x = -Math.PI * 0.5;
  frostFloorDecal.position.set(0, 0.025, 0.15);
  lecternGroup.add(frostFloorDecal);

  const lecternLight = new THREE.PointLight(0x7dd3fc, 2.2, 10, 1.5);
  lecternLight.position.set(0, 2.1, 0.4);
  lecternGroup.add(lecternLight);

  // 霜纹典籍冲天冰蓝魔力光柱（平时微弱待机，交互后震撼爆发直贯穹顶！）
  const resonancePillar = H.createVolumetricShaft(tracker, {
    topR: 0.68,
    botR: 1.05,
    height: 8.8,
    color: 0x7dd3fc,
    opacity: 0.0,
  });
  resonancePillar.mesh.position.set(0, 5.4, -2.85);
  root.add(resonancePillar.mesh);

  // 光柱螺旋上升冰晶粒子（120 颗）
  const icePartCount = 120;
  const icePosArr = new Float32Array(icePartCount * 3);
  const iceMeta = [];
  for (let i = 0; i < icePartCount; i++) {
    const ang = (i / icePartCount) * Math.PI * 12;
    const rad = 0.25 + Math.random() * 0.85;
    const h = Math.random() * 8.4;
    icePosArr[i * 3] = Math.cos(ang) * rad;
    icePosArr[i * 3 + 1] = 1.4 + h;
    icePosArr[i * 3 + 2] = -2.85 + Math.sin(ang) * rad;
    iceMeta.push({ ang, rad, h, spd: 1.3 + Math.random() * 2.2 });
  }
  const icePartGeo = tracker.geo(new THREE.BufferGeometry());
  icePartGeo.setAttribute('position', new THREE.BufferAttribute(icePosArr, 3));
  const icePartMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xbae6fd,
    size: 0.34,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const iceParticles = new THREE.Points(icePartGeo, icePartMat);
  root.add(iceParticles);

  // 出口 C [right -> balcony]：高挑落地格栅雕花高窗门 + 星月夜蓝辉光景深 + 薄纱轻幔
  const balconyDoorGroup = new THREE.Group();
  balconyDoorGroup.position.set(16.95, 0, 0.4);
  balconyDoorGroup.rotation.y = -Math.PI * 0.5;
  root.add(balconyDoorGroup);

  // 窗外星月动态 Shader 景深面板（响应清晨/黄昏/夜晚与闪电！）
  const balconySkyMat = tracker.mat(new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTopCol: { value: new THREE.Color(0x0d1b44) },
      uBotCol: { value: new THREE.Color(0x3b6cb5) },
      uNight: { value: 0.7 },
      uFlash: { value: 0.0 },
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
      uniform vec3 uTopCol;
      uniform vec3 uBotCol;
      uniform float uNight;
      uniform float uFlash;
      varying vec2 vUv;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      void main() {
        vec3 col = mix(uBotCol, uTopCol, smoothstep(0.0, 1.0, vUv.y));
        // 月盘辉光
        vec2 mp = vUv - vec2(0.68, 0.76);
        float mr = length(mp * vec2(1.0, 1.55));
        float moon = (1.0 - smoothstep(0.08, 0.11, mr)) * 0.95 + exp(-mr * mr * 16.0) * 0.55;
        col += vec3(0.85, 0.94, 1.0) * moon * (0.35 + uNight * 0.75);
        // 闪烁繁星
        vec2 grid = floor(vUv * vec2(22.0, 34.0));
        float h = hash(grid);
        if (h > 0.93) {
          float tw = 0.55 + 0.45 * sin(uTime * 3.2 + h * 40.0);
          col += vec3(0.9, 0.96, 1.0) * tw * (0.25 + uNight * 0.85);
        }
        col += vec3(0.75, 0.88, 1.0) * uFlash * 0.85;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const balconySkyPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.1, 5.4)), balconySkyMat);
  balconySkyPane.position.set(0, 2.72, -0.14);
  balconyDoorGroup.add(balconySkyPane);

  // 高窗门雪瓷白石雕花外框 + 细密欧式格栅
  const bFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 5.6, 0.44)), porcelainMat);
  bFrameL.position.set(-1.62, 2.8, 0);
  const bFrameR = bFrameL.clone();
  bFrameR.position.x = 1.62;
  const bFrameArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.62, 0.18, 10, 24, Math.PI)), porcelainMat);
  bFrameArch.position.set(0, 5.45, 0.04);
  const bThreshold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.45, 0.14, 0.82)), porcelainMat);
  bThreshold.position.set(0, 0.07, 0.2);
  balconyDoorGroup.add(bFrameL, bFrameR, bFrameArch, bThreshold);

  // 垂直与水平格栅条
  [-0.75, 0, 0.75].forEach((gx) => {
    const vBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(gx === 0 ? 0.1 : 0.05, 5.45, 0.08)), porcelainMat);
    vBar.position.set(gx, 2.75, -0.02);
    balconyDoorGroup.add(vBar);
  });
  [1.0, 2.1, 3.2, 4.3, 5.35].forEach((gy) => {
    const hBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.05, 0.055, 0.08)), porcelainMat);
    hBar.position.set(0, gy, -0.02);
    balconyDoorGroup.add(hBar);
  });

  // 两侧飘逸薄纱轻幔（风动动画）
  const sheerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6f0ff,
    emissive: 0x3b82f6,
    emissiveIntensity: 0.18,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
    roughness: 0.5,
  }));
  const sheerCurtains = [];
  [-1.36, 1.36].forEach((cx, idx) => {
    const curt = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.95, 5.4, 4, 12)), sheerMat);
    curt.position.set(cx, 2.75, 0.24);
    curt.rotation.y = idx === 0 ? 0.24 : -0.24;
    balconyDoorGroup.add(curt);
    sheerCurtains.push({ mesh: curt, sign: idx === 0 ? 1 : -1 });
  });

  // 窗门透入室内的星月体积光束 + 冷蓝点光源（窄端由高窗门上部射出，宽端斜落室内地面）
  const balconyShaft = H.createVolumetricShaft(tracker, {
    topR: 1.05,
    botR: 2.05,
    height: 7.4,
    color: 0x93c5fd,
    opacity: 0.2,
  });
  balconyShaft.mesh.position.set(0, 2.35, 3.1);
  balconyShaft.mesh.rotation.set(-1.05, 0, 0);
  balconyDoorGroup.add(balconyShaft.mesh);

  const balconyLight = new THREE.PointLight(0x7eb8ff, 2.4, 13, 1.5);
  balconyLight.position.set(0, 3.2, 1.4);
  balconyDoorGroup.add(balconyLight);

  /* ==========================================================================
   * 阶段 2 & 4 [再精细化 & 创意化]：核心家具、两大独家奇观与丰富细节道具
   * ========================================================================== */

  // --------------------------------------------------------------------------
  // 2.1 创意亮点②：贯穿全长的黄铜滑轨 + 复古滚动橡木书梯 + 3 部秘藏飞落古籍
  // --------------------------------------------------------------------------
  const railBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 32.0, 12)), brassMat);
  railBar.rotation.z = Math.PI * 0.5;
  railBar.position.set(0, 4.28, -4.08);
  root.add(railBar);

  // 11 个固定滑轨的雕花黄铜支架
  for (let i = 0; i < 11; i++) {
    const bx = -15.0 + i * 3.0;
    const brk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, 0.12, 0.42)), antiqueBrassMat);
    brk.position.set(bx, 4.28, -4.3);
    root.add(brk);
  }

  // 滑动木书梯（整体挂于滑轨，z = -3.48 搭配 -0.14 rad 倾角精准咬合 z = -4.08 的黄铜圆杆）
  const ladderGroup = new THREE.Group();
  ladderGroup.position.set(-2.6, 0, -3.48);
  root.add(ladderGroup);

  const ladderTilt = new THREE.Group();
  ladderTilt.rotation.x = -0.14; // 上端向 -z 书架微倾靠在滑轨上
  ladderGroup.add(ladderTilt);

  const ladderRailGeo = tracker.geo(new THREE.BoxGeometry(0.065, 4.52, 0.11));
  [-0.31, 0.31].forEach((lx) => {
    const sideRail = new THREE.Mesh(ladderRailGeo, warmOakMat);
    sideRail.position.set(lx, 2.28, 0);
    sideRail.castShadow = true;
    ladderTilt.add(sideRail);

    // 顶部黄铜挂钩环
    const hook = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.022, 8, 16, Math.PI * 1.3)), brassMat);
    hook.rotation.y = Math.PI * 0.5;
    hook.position.set(lx, 4.42, 0.02);
    ladderTilt.add(hook);

    // 优雅铜质侧扶手
    const grip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 2.6, 8)), brassMat);
    grip.position.set(lx * 1.18, 2.35, 0.12);
    ladderTilt.add(grip);
  });

  // 10 级加厚橡木踏板 + 黄铜防滑前缘条
  const stepGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.045, 0.15));
  const stepBrassGeo = tracker.geo(new THREE.BoxGeometry(0.6, 0.018, 0.022));
  for (let s = 0; s < 10; s++) {
    const sy = 0.42 + s * 0.39;
    const step = new THREE.Mesh(stepGeo, warmOakMat);
    step.position.set(0, sy, 0.01);
    const edge = new THREE.Mesh(stepBrassGeo, brassMat);
    edge.position.set(0, sy + 0.02, 0.082);
    ladderTilt.add(step, edge);
  }

  // 底部双实心黄铜滚轮（精准位于梯脚落地支点，滑行时同步转动！）
  const ladderWheels = [];
  const wheelGeo = tracker.geo(new THREE.CylinderGeometry(0.085, 0.085, 0.055, 14));
  wheelGeo.rotateX(Math.PI * 0.5);
  [-0.31, 0.31].forEach((wx) => {
    const axle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.16, 0.14)), antiqueBrassMat);
    axle.position.set(wx, 0.14, 0.02);
    const wheel = new THREE.Mesh(wheelGeo, brassMat);
    wheel.position.set(wx, 0.085, 0.02);
    const spoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.02, 0.065)), walnutMat);
    wheel.add(spoke);
    ladderGroup.add(axle, wheel);
    ladderWheels.push(wheel);
  });

  // 秘藏高格发光秘典《初级魔力通论》等三部藏书模型（支持飞落悬浮展示）
  const secretTomes = [
    {
      title: '初级魔力通论',
      ladderX: -2.05,
      shelfPos: new THREE.Vector3(-2.05, 3.65, -4.56),
      bg: '#153a7a',
      haloCol: 0x60a5fa,
      story: '木梯轻滚至秘藏格，蓝金封皮的《初级魔力通论》泛着微光缓缓飞落。希尔维亚记得幼年时总偷偷踩着这架书梯翻阅它——“魔力并非凭空呼唤，而是与水流同频的呼吸。”',
    },
    {
      title: '北境雪原星志',
      ladderX: 2.35,
      shelfPos: new THREE.Vector3(2.35, 3.82, -4.56),
      bg: '#1c4459',
      haloCol: 0x38bdf8,
      story: '书梯沿黄铜滑轨滑向东侧秘格，一本银蓝羊皮《北境雪原星志》轻盈飘下，夹页中记录着极北赫兰的冰原古道与“七座山”的传说手绘。',
    },
    {
      title: '维斯特利亚家史',
      ladderX: -8.2,
      shelfPos: new THREE.Vector3(-8.2, 3.55, -4.56),
      bg: '#5c1c2c',
      haloCol: 0xf59e0b,
      story: '木轮轻响滑至西翼高架，深绯鎏金封皮的《维斯特利亚家史》展翼浮落，卷首写着初代公爵留给后人的家训：“守土以仁，藏锋以静，纵遇风雪不折其志。”',
    },
  ];

  const tomeCoverTexList = secretTomes.map((t) => buildTomeCoverTex(THREE, tracker, t.title, t.bg));
  const floatingTomeGroup = new THREE.Group();
  floatingTomeGroup.position.copy(secretTomes[0].shelfPos);
  root.add(floatingTomeGroup);

  const tomeFrontMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: tomeCoverTexList[0],
    emissiveMap: tomeCoverTexList[0],
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.65,
    roughness: 0.32,
    metalness: 0.25,
  }));
  const tomeBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.62, 0.11)), tomeFrontMat);
  const tomePages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.56, 0.085)), parchmentMat);
  tomePages.position.x = 0.025;
  const tomeHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xfde68a,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const tomeHalo = new THREE.Sprite(tomeHaloMat);
  tomeHalo.scale.set(1.5, 1.5, 1);
  const tomeRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const tomeAuraRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.42, 0.54, 28)), tomeRingMat);
  floatingTomeGroup.add(tomeBody, tomePages, tomeHalo, tomeAuraRing);

  // 为 3 处高架秘藏格设置微光书脊提示星点（抬头可见书墙深处的秘典微光）
  const shelfSparkMats = [];
  secretTomes.forEach((t) => {
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: t.haloCol,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    sp.position.set(t.shelfPos.x, t.shelfPos.y, t.shelfPos.z + 0.06);
    sp.scale.set(0.68, 0.68, 1);
    root.add(sp);
    shelfSparkMats.push(sm);
  });

  // --------------------------------------------------------------------------
  // 2.2 创意亮点①：华丽旋转黄铜天球仪 + 4.2m 宏伟 3D 全息蓝色星座星穹投影
  // --------------------------------------------------------------------------
  const armillaryRoot = new THREE.Group();
  armillaryRoot.position.set(6.2, 0, -2.65);
  root.add(armillaryRoot);

  // 雪瓷大理石八角雕花底座 + 鎏金托座
  const armBase1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.84, 0.96, 0.24, 8)), porcelainMat);
  armBase1.position.y = 0.12;
  const armPedestal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.48, 0.66, 0.86, 8)), porcelainMat);
  armPedestal.position.y = 0.66;
  const armCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.62, 0.52, 0.14, 16)), brassMat);
  armCollar.position.y = 1.14;
  armillaryRoot.add(armBase1, armPedestal, armCollar);

  // 4 条优雅弧形黄铜支架托举子午环
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const strut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.64, 0.08)), brassMat);
    strut.position.set(Math.cos(a) * 0.34, 1.44, Math.sin(a) * 0.34);
    strut.rotation.z = -Math.cos(a) * 0.36;
    strut.rotation.x = Math.sin(a) * 0.36;
    armillaryRoot.add(strut);
  }

  // 三层相互嵌套旋转的精细刻度黄铜星环
  const scaledBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: brassScaleTex,
    color: 0xf4d88a,
    roughness: 0.26,
    metalness: 0.86,
  }));
  const armCenterY = 2.22;
  const ringOuterGroup = new THREE.Group();
  ringOuterGroup.position.y = armCenterY;
  armillaryRoot.add(ringOuterGroup);

  const ringOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.88, 0.044, 12, 42)), scaledBrassMat);
  ringOuterGroup.add(ringOuter);

  const ringMidGroup = new THREE.Group();
  ringMidGroup.rotation.z = 0.42;
  ringOuterGroup.add(ringMidGroup);
  const ringMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.73, 0.038, 12, 38)), scaledBrassMat);
  ringMid.rotation.x = Math.PI * 0.5;
  ringMidGroup.add(ringMid);

  // 12 颗黄道鎏金星芒铆钉 + 4 颗轨道公转小行星金球
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.038, 0)), brassMat);
    stud.position.set(Math.cos(a) * 0.73, 0, Math.sin(a) * 0.73);
    ringMidGroup.add(stud);
  }

  const ringInnerGroup = new THREE.Group();
  ringInnerGroup.rotation.x = 0.55;
  ringMidGroup.add(ringInnerGroup);
  const ringInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.03, 10, 32)), brassMat);
  ringInnerGroup.add(ringInner);

  const orbitPlanets = [];
  const planetRadii = [0.64, 0.48, 0.81, 0.38];
  planetRadii.forEach((r, idx) => {
    const pOrb = new THREE.Group();
    const sphere = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.055 + (idx % 2) * 0.018, 12, 12)),
      idx === 1 ? tracker.mat(new THREE.MeshStandardMaterial({ color: 0x93c5fd, emissive: 0x3b82f6, emissiveIntensity: 0.9, roughness: 0.15 })) : brassMat
    );
    sphere.position.set(r, 0, 0);
    pOrb.add(sphere);
    pOrb.rotation.z = 0.25 * (idx - 1.5);
    ringOuterGroup.add(pOrb);
    orbitPlanets.push({ group: pOrb, spd: 0.5 + idx * 0.38 });
  });

  // 中央蓝晶地球核 + 经纬金丝 + 底座魔导点光
  const earthCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x60a5fa,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.95,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.9,
  }));
  const earthCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.24, 20, 20)), earthCoreMat);
  earthCore.position.y = armCenterY;
  const earthWire = new THREE.Mesh(
    tracker.geo(new THREE.IcosahedronGeometry(0.265, 1)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xe5c16b, wireframe: true, transparent: true, opacity: 0.55 }))
  );
  earthWire.position.y = armCenterY;
  const armLight = new THREE.PointLight(0x60a5fa, 1.8, 12, 1.5);
  armLight.position.set(0, 2.7, 0.3);
  armillaryRoot.add(earthCore, earthWire, armLight);

  // 宏伟 3D 全息蓝色星座星穹投影系统（半径 4.2m，悬浮于图书室中上空！）
  const holoRoot = new THREE.Group();
  holoRoot.position.set(6.2, 4.9, -2.35);
  root.add(holoRoot);

  // 底部向上投射的全息光锥
  const holoConeMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0x60a5fa) },
      uAlpha: { value: 0.08 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uAlpha;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float scan = 0.72 + 0.28 * sin(vUv.y * 42.0 - uTime * 3.8);
        float fade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        gl_FragColor = vec4(uColor, fade * scan * uAlpha);
      }
    `,
  }));
  const holoCone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.8, 0.24, 2.8, 28, 1, true)), holoConeMat);
  holoCone.position.y = -1.35;
  holoRoot.add(holoCone);

  // 3 层宏大旋转刻度星环（最外环半径达 4.2 米！）
  const holoRingMats = [];
  const holoRingSpecs = [
    { r: 4.2, h: 0.34, rx: 0.18, rz: -0.14, col: 0x60a5fa, spd: 0.24 },
    { r: 3.15, h: 0.26, rx: -0.34, rz: 0.28, col: 0x93c5fd, spd: -0.36 },
    { r: 2.05, h: 0.22, rx: 0.48, rz: 0.12, col: 0xfde68a, spd: 0.52 },
  ];
  const holoRings = holoRingSpecs.map((spec) => {
    const m = tracker.mat(new THREE.MeshBasicMaterial({
      map: holoRingTex,
      color: spec.col,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    holoRingMats.push(m);
    const cyl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(spec.r, spec.r, spec.h, 48, 1, true)), m);
    cyl.rotation.set(spec.rx, 0, spec.rz);
    holoRoot.add(cyl);
    return { mesh: cyl, spd: spec.spd };
  });

  // 2 套真实 3D 星座连线图谱（THREE.LineSegments）：北境星冕 & 圣阿斯拉黄道星阵
  function buildConstellationLines(pointsArray, colorHex) {
    const verts = [];
    for (let i = 0; i < pointsArray.length; i++) {
      const chain = pointsArray[i];
      for (let k = 0; k < chain.length - 1; k++) {
        verts.push(...chain[k], ...chain[k + 1]);
      }
    }
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    const mat = tracker.mat(new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const lines = new THREE.LineSegments(geo, mat);
    return { lines, mat };
  }

  // 模式 1：北境星冕（七座山星冠 + 北斗冰匙 + 天鹅星翼）
  const constNorth = buildConstellationLines([
    [[-3.1, 0.9, 0.4], [-2.1, 1.45, -0.3], [-1.05, 1.25, 0.5], [0.0, 1.85, 0.0], [1.1, 1.3, -0.4], [2.25, 1.5, 0.35], [3.2, 0.85, -0.25]],
    [[-2.4, -0.7, 1.1], [-1.4, -0.35, 1.4], [-0.3, -0.6, 1.2], [0.7, -0.2, 1.5], [1.65, -0.75, 1.05], [0.95, -1.2, 0.75], [-0.3, -0.6, 1.2]],
    [[-1.8, 0.3, -1.7], [0.0, 0.75, -1.9], [1.9, 0.25, -1.6], [0.0, 0.75, -1.9], [0.0, -0.85, -1.55]],
  ], 0x7dd3fc);
  holoRoot.add(constNorth.lines);

  // 模式 2：圣阿斯拉星轨（八芒星黄金几何阵列 + 斜交星弧）
  const asraChains = [];
  const octA = [];
  const octB = [];
  for (let i = 0; i <= 4; i++) {
    const a1 = (i / 4) * Math.PI * 2;
    const a2 = a1 + Math.PI * 0.25;
    octA.push([Math.cos(a1) * 3.4, Math.sin(a1) * 1.55, Math.sin(a1 * 2) * 1.1]);
    octB.push([Math.cos(a2) * 3.4, Math.sin(a2) * 1.55, -Math.sin(a2 * 2) * 1.1]);
  }
  asraChains.push(octA, octB, [[-3.8, 0, 0], [0, 1.9, 0], [3.8, 0, 0], [0, -1.6, 0], [-3.8, 0, 0]]);
  const constAsra = buildConstellationLines(asraChains, 0xfde68a);
  constAsra.mat.opacity = 0.0;
  holoRoot.add(constAsra.lines);

  // 260 颗动态闪烁 3D 星辰点群（围绕全息星穹球壳）
  const holoStarCount = 260;
  const holoStarPos = new Float32Array(holoStarCount * 3);
  const holoStarCol = new Float32Array(holoStarCount * 3);
  const paletteStars = [new THREE.Color(0xe0f2fe), new THREE.Color(0x60a5fa), new THREE.Color(0xfde68a)];
  for (let i = 0; i < holoStarCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = (Math.random() - 0.5) * Math.PI * 0.72;
    const rad = 1.2 + Math.random() * 3.15;
    holoStarPos[i * 3] = Math.cos(phi) * Math.cos(theta) * rad;
    holoStarPos[i * 3 + 1] = Math.sin(phi) * rad * 0.55;
    holoStarPos[i * 3 + 2] = Math.cos(phi) * Math.sin(theta) * rad;
    const sc = paletteStars[i % paletteStars.length];
    holoStarCol[i * 3] = sc.r;
    holoStarCol[i * 3 + 1] = sc.g;
    holoStarCol[i * 3 + 2] = sc.b;
  }
  const holoStarGeo = tracker.geo(new THREE.BufferGeometry());
  holoStarGeo.setAttribute('position', new THREE.BufferAttribute(holoStarPos, 3));
  holoStarGeo.setAttribute('color', new THREE.BufferAttribute(holoStarCol, 3));
  const holoStarMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    size: 0.28,
    vertexColors: true,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const holoStars = new THREE.Points(holoStarGeo, holoStarMat);
  holoRoot.add(holoStars);

  // --------------------------------------------------------------------------
  // 2.3 宏伟公爵书桌（雕花侧板与前挡板 + 压花皮面镶金桌垫 + 桌上黄铜地球仪/浑天仪 + 雕花羽毛笔墨水瓶）
  // --------------------------------------------------------------------------
  const deskGroup = new THREE.Group();
  deskGroup.position.set(-6.4, 0, -2.65);
  root.add(deskGroup);

  // 三阶斜角雕花胡桃木桌面 + 翡翠绿压花皮面镶金桌垫 + 四角古铜包角
  const deskTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.38, 0.11, 1.44)), walnutMat);
  deskTop.position.y = 0.88;
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  const deskEdgeSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.26, 0.055, 1.34)), darkOakMat);
  deskEdgeSub.position.y = 0.805;
  const deskEdgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.3, 0.018, 1.38)), antiqueBrassMat);
  deskEdgeGold.position.y = 0.835;
  const leatherInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.022, 1.02)), greenLeatherMat);
  leatherInlay.position.y = 0.942;
  leatherInlay.receiveShadow = true;
  const goldTrimDesk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.82, 0.016, 1.09)), brassMat);
  goldTrimDesk.position.y = 0.936;
  deskGroup.add(deskTop, deskEdgeSub, deskEdgeGold, leatherInlay, goldTrimDesk);

  // 桌面四角古铜护角饰件
  const deskCornerGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.12, 0.18));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const cg = new THREE.Mesh(deskCornerGeo, antiqueBrassMat);
    cg.position.set(sx * 1.62, 0.88, sz * 0.65);
    deskGroup.add(cg);
  });

  // 正面面向玩家的宏伟雕花前挡板（Modesty Front Panel：3 格 3D 凹框木雕 + 中央公爵府鎏金盾徽）
  const modestyBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.72, 0.09)), walnutMat);
  modestyBack.position.set(0, 0.44, 0.44);
  const modestyPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.11, 0.14)), darkOakMat);
  modestyPlinth.position.set(0, 0.06, 0.46);
  deskGroup.add(modestyBack, modestyPlinth);
  [-0.48, 0, 0.48].forEach((mx, mIdx) => {
    const pw = mIdx === 1 ? 0.5 : 0.38;
    const pGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw + 0.05, 0.54, 0.03)), antiqueBrassMat);
    pGold.position.set(mx, 0.45, 0.495);
    const pRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw, 0.48, 0.04)), darkOakMat);
    pRecess.position.set(mx, 0.45, 0.502);
    deskGroup.add(pGold, pRecess);
  });
  const deskFrontShield = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.08, 0.05, 6)), brassMat);
  deskFrontShield.rotation.x = Math.PI * 0.5;
  deskFrontShield.position.set(0, 0.46, 0.535);
  const deskFrontGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.065, 0)), velvetBlueMat);
  deskFrontGem.scale.set(1, 1.25, 0.45);
  deskFrontGem.position.set(0, 0.46, 0.565);
  deskGroup.add(deskFrontShield, deskFrontGem);

  // 两侧雕花抽屉柜 + 8 根 Lathe 车花角柱 + 3D 雕花侧板 + 阶梯底座 + 古铜提环拉手
  const deskMiniPilGeo = makeSafeLathe([
    [0.038, 0.0], [0.048, 0.07], [0.034, 0.18], [0.044, 0.38], [0.034, 0.58], [0.052, 0.72],
  ], 10);
  const bailPullGeo = tracker.geo(new THREE.TorusGeometry(0.065, 0.013, 6, 12, Math.PI));
  [-1.14, 1.14].forEach((dx) => {
    const sign = dx > 0 ? 1 : -1;
    const cab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.9, 0.74, 1.22)), darkOakMat);
    cab.position.set(dx, 0.44, 0);
    cab.castShadow = true;
    const pedFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.0, 0.11, 1.32)), walnutMat);
    pedFoot.position.set(dx, 0.055, 0);
    deskGroup.add(cab, pedFoot);

    // 两侧外露雕花侧板（3D 凹框 + 金珠线）
    const sideGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.035, 0.52, 0.96)), antiqueBrassMat);
    sideGold.position.set(dx + sign * 0.455, 0.45, 0);
    const sideInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.44, 0.88)), walnutMat);
    sideInset.position.set(dx + sign * 0.462, 0.45, 0);
    deskGroup.add(sideGold, sideInset);

    // 抽屉柜四角车花胡桃木细壁柱
    [[-0.43, -0.59], [0.43, -0.59], [-0.43, 0.59], [0.43, 0.59]].forEach(([ox, oz]) => {
      const mp = new THREE.Mesh(deskMiniPilGeo, warmOakMat);
      mp.position.set(dx + ox, 0.1, oz);
      deskGroup.add(mp);
    });

    // 正面 3 层雕花抽屉面板 + 鎏金镶边 + 弧形古铜提环拉手
    [0.23, 0.46, 0.69].forEach((hy) => {
      const dTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.17, 0.03)), antiqueBrassMat);
      dTrim.position.set(dx, hy, 0.612);
      const dFace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.135, 0.04)), walnutMat);
      dFace.position.set(dx, hy, 0.62);
      const escutcheon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.055, 0.014)), brassMat);
      escutcheon.position.set(dx, hy, 0.644);
      const bail = new THREE.Mesh(bailPullGeo, brassMat);
      bail.rotation.z = Math.PI;
      bail.rotation.x = 0.35;
      bail.position.set(dx, hy - 0.005, 0.654);
      deskGroup.add(dTrim, dFace, escutcheon, bail);
    });
  });

  // 桌面细节①：黄铜翡翠绿玻璃罩银行家台灯（可暖光呼吸 & 交互聚焦增亮）
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-0.98, 0.94, -0.26);
  deskGroup.add(lampGroup);

  const lampFoot = new THREE.Mesh(
    makeSafeLathe([[0.18, 0], [0.18, 0.025], [0.13, 0.05], [0.06, 0.085], [0.032, 0.12]], 14),
    brassMat
  );
  const lampStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.032, 0.44, 10)), brassMat);
  lampStem.position.y = 0.32;
  const lampShadeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    emissive: 0x22c55e,
    emissiveIntensity: 0.65,
    roughness: 0.16,
    metalness: 0.1,
    side: THREE.DoubleSide,
  }));
  const lampShade = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.15, 0.36, 12, 1, false, 0, Math.PI)), lampShadeMat);
  lampShade.rotation.z = Math.PI * 0.5;
  lampShade.rotation.x = 0.25;
  lampShade.position.set(0.04, 0.56, 0.06);
  const lampBulb = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.055, 10, 10)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff4c2 }))
  );
  lampBulb.position.set(0.04, 0.51, 0.07);
  const deskLampLight = new THREE.PointLight(0xffcf78, 2.2, 9.5, 1.5);
  deskLampLight.position.set(0.12, 0.62, 0.18);
  lampGroup.add(lampFoot, lampStem, lampShade, lampBulb, deskLampLight);

  // 桌面细节②：绯红火漆密信（3 封信笺 + 立体火漆印，交互时信笺悬展）
  const letterHeroGroup = new THREE.Group();
  letterHeroGroup.position.set(-0.04, 0.956, 0.14);
  deskGroup.add(letterHeroGroup);

  const heroLetterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbf2dc,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.05,
    roughness: 0.72,
  }));
  const heroLetter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.014, 0.3)), heroLetterMat);
  const waxSealMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.25,
    roughness: 0.28,
  }));
  const waxSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.052, 0.022, 12)), waxSealMat);
  waxSeal.position.set(0.0, 0.015, 0.03);
  letterHeroGroup.add(heroLetter, waxSeal);

  // 旁侧两封叠加信封与黄铜火漆印章
  [-0.36, 0.3].forEach((lx, i) => {
    const envMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.016, 0.22)), parchmentMat);
    envMesh.position.set(lx, 0.952, -0.08 + i * 0.14);
    envMesh.rotation.y = (i - 0.5) * 0.32;
    const dot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.035, 0.018, 10)), waxSealMat);
    dot.position.set(lx, 0.964, -0.08 + i * 0.14);
    deskGroup.add(envMesh, dot);
  });

  // 桌面细节③：雕花黄铜墨水砚台 + Lathe 多面切晶蓝墨水瓶 + 弯曲真羽翎雪白鹅毛笔
  const inkstandGroup = new THREE.Group();
  inkstandGroup.position.set(0.52, 0.945, -0.24);
  deskGroup.add(inkstandGroup);

  const inkTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.028, 0.22)), antiqueBrassMat);
  inkTray.position.y = 0.014;
  const inkTrayInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.33, 0.032, 0.17)), walnutMat);
  inkTrayInset.position.y = 0.016;
  const inkBottleGeo = makeSafeLathe([
    [0.058, 0.0], [0.064, 0.022], [0.06, 0.072], [0.032, 0.098], [0.036, 0.12], [0.026, 0.128],
  ], 10);
  const inkBottleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x0f2147,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1.0,
  }));
  const inkwell = new THREE.Mesh(inkBottleGeo, inkBottleMat);
  inkwell.position.set(-0.07, 0.028, -0.01);
  const inkCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.008, 6, 12)), brassMat);
  inkCollar.rotation.x = Math.PI * 0.5;
  inkCollar.position.set(-0.07, 0.138, -0.01);
  const inkLid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 10)), brassMat);
  inkLid.position.set(-0.105, 0.155, -0.01);
  inkLid.rotation.z = 1.05; // 优雅掀开的小铜盖
  // 配套黄铜火漆印章座
  const sealHandle = new THREE.Mesh(
    makeSafeLathe([[0.036, 0], [0.032, 0.02], [0.018, 0.06], [0.03, 0.105], [0.014, 0.135]], 10),
    brassMat
  );
  sealHandle.position.set(0.095, 0.028, 0.01);
  inkstandGroup.add(inkTray, inkTrayInset, inkwell, inkCollar, inkLid, sealHandle);

  // 弯曲笔杆 + 镀金笔尖 + 真实弧形羽片雪白鹅毛笔
  const quillGroup = new THREE.Group();
  quillGroup.position.set(-0.07, 0.125, -0.01);
  quillGroup.rotation.set(0.12, 0.24, -0.34);
  const quillSpineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.02, 0),
    new THREE.Vector3(0.008, 0.12, 0),
    new THREE.Vector3(0.042, 0.28, 0.01),
    new THREE.Vector3(0.11, 0.44, 0.02),
  ]);
  const quillShaft = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(quillSpineCurve, 14, 0.007, 6, false)), parchmentMat);
  const quillNib = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.011, 0.052, 6)), brassMat);
  quillNib.rotation.x = Math.PI;
  quillNib.position.y = -0.035;
  const vaneShape = new THREE.Shape();
  vaneShape.moveTo(0.01, 0.12);
  vaneShape.quadraticCurveTo(-0.055, 0.22, -0.022, 0.34);
  vaneShape.quadraticCurveTo(0.04, 0.45, 0.12, 0.47);
  vaneShape.quadraticCurveTo(0.135, 0.36, 0.09, 0.26);
  vaneShape.lineTo(0.065, 0.25);
  vaneShape.lineTo(0.082, 0.22);
  vaneShape.quadraticCurveTo(0.045, 0.15, 0.01, 0.12);
  vaneShape.closePath();
  const quillVane = new THREE.Mesh(
    tracker.geo(new THREE.ShapeGeometry(vaneShape, 12)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48, side: THREE.DoubleSide }))
  );
  quillGroup.add(quillShaft, quillNib, quillVane);
  inkstandGroup.add(quillGroup);

  // 桌面细节④：精雕桌上黄铜地球仪 / 迷你浑天仪（Lathe 铜座 + 子午环 + 黄道刻度圈 + 缓慢自转古旧地球仪）
  const deskGlobeRoot = new THREE.Group();
  deskGlobeRoot.position.set(1.06, 0.942, 0.24);
  deskGroup.add(deskGlobeRoot);

  const globeBaseGeo = makeSafeLathe([
    [0.145, 0.0], [0.145, 0.02], [0.115, 0.04], [0.055, 0.068], [0.034, 0.135], [0.056, 0.17], [0.036, 0.195],
  ], 16);
  const globeStand = new THREE.Mesh(globeBaseGeo, brassMat);
  const globeMeridian = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.245, 0.016, 8, 28)), brassMat);
  globeMeridian.position.y = 0.43;
  const globeHorizon = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.275, 0.018, 8, 28)), antiqueBrassMat);
  globeHorizon.rotation.x = Math.PI * 0.5;
  globeHorizon.position.y = 0.43;
  // 4 根黄铜曲臂托承地平刻度环
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
    const arm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.01, 0.012, 0.3, 6)), brassMat);
    arm.position.set(Math.cos(a) * 0.15, 0.31, Math.sin(a) * 0.15);
    arm.rotation.z = -Math.cos(a) * 0.72;
    arm.rotation.x = Math.sin(a) * 0.72;
    deskGlobeRoot.add(arm);
  }
  const globeTiltGroup = new THREE.Group();
  globeTiltGroup.position.y = 0.43;
  globeTiltGroup.rotation.z = -0.41; // 真实 23.5° 黄赤交角
  const globeAxis = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.01, 0.01, 0.52, 8)), brassMat);
  const deskGlobeMesh = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.205, 22, 18)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: antiqueGlobeTex,
      roughness: 0.36,
      metalness: 0.12,
    }))
  );
  const globeEcliptic = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.222, 0.009, 6, 24)), brassMat);
  globeEcliptic.rotation.x = Math.PI * 0.5 + 0.35;
  globeTiltGroup.add(globeAxis, deskGlobeMesh, globeEcliptic);
  deskGlobeRoot.add(globeStand, globeMeridian, globeHorizon, globeTiltGroup);

  // 小型青铜星砂沙漏与银质拆信刀
  const hourglass = new THREE.Group();
  hourglass.position.set(0.6, 0.94, 0.34);
  const hgCapB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.072, 0.025, 10)), antiqueBrassMat);
  hgCapB.position.y = 0.014;
  const hgCapT = hgCapB.clone();
  hgCapT.position.y = 0.26;
  const hgGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.2,
    roughness: 0.1,
    transparent: true,
    opacity: 0.72,
  }));
  const hgConeB = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.12, 10)), hgGlassMat);
  hgConeB.position.y = 0.08;
  const hgConeT = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.12, 10)), hgGlassMat);
  hgConeT.rotation.x = Math.PI;
  hgConeT.position.y = 0.195;
  hourglass.add(hgCapB, hgCapT, hgConeB, hgConeT);
  const letterOpener = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.28, 0.012, 0.028)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.9 }))
  );
  letterOpener.position.set(0.26, 0.952, 0.36);
  letterOpener.rotation.y = -0.35;
  deskGroup.add(hourglass, letterOpener);

  // 书案右后精装法典摞 + 绑红带羊皮卷轴
  const deskBookCols = [0x1e3a8a, 0x7f1d1d, 0x14532d];
  deskBookCols.forEach((col, i) => {
    const bm = tracker.mat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 }));
    const bk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46 - i * 0.03, 0.085, 0.34)), bm);
    bk.position.set(1.12, 0.985 + i * 0.086, -0.26);
    bk.rotation.y = 0.14 * (i - 1);
    deskGroup.add(bk);
  });
  for (let r = 0; r < 2; r++) {
    const scroll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.52, 10)), parchmentMat);
    scroll.rotation.z = Math.PI * 0.5;
    scroll.rotation.y = 0.25 + r * 0.18;
    scroll.position.set(-0.62, 0.98 + r * 0.06, 0.24 - r * 0.09);
    const ribbon = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.046, 0.046, 0.06, 10)), waxSealMat);
    ribbon.rotation.copy(scroll.rotation);
    ribbon.position.copy(scroll.position);
    deskGroup.add(scroll, ribbon);
  }

  // 公爵深蓝丝绒雕花高背扶手椅（车花胡桃木椅腿 + 巴洛克弓形雕花冠顶 + 弧形软垫扶手）
  const chairGroup = new THREE.Group();
  chairGroup.position.set(-6.4, 0, -3.58);
  root.add(chairGroup);
  const cSeatFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.12, 0.88)), walnutMat);
  cSeatFrame.position.y = 0.46;
  const cSeat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.9, 0.16, 0.8)), velvetBlueMat);
  cSeat.position.y = 0.55;
  const cBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 1.2, 0.16)), velvetBlueMat);
  cBack.position.set(0, 1.2, -0.34);
  const cBackGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.94, 1.26, 0.12)), antiqueBrassMat);
  cBackGold.position.set(0, 1.2, -0.37);
  const cBackFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 1.34, 0.12)), walnutMat);
  cBackFrame.position.set(0, 1.2, -0.4);
  const cArchCrown = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.075, 8, 18, Math.PI)), walnutMat);
  cArchCrown.position.set(0, 1.84, -0.38);
  const cCrestGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.1, 0)), brassMat);
  cCrestGem.scale.set(1.1, 1.35, 0.45);
  cCrestGem.position.set(0, 2.34, -0.36);
  chairGroup.add(cSeatFrame, cSeat, cBack, cBackGold, cBackFrame, cArchCrown, cCrestGem);
  const dukeChairLegGeo = makeSafeLathe([
    [0.024, 0], [0.042, 0.05], [0.028, 0.15], [0.046, 0.28], [0.032, 0.42], [0.04, 0.46],
  ], 10);
  [-0.45, 0.45].forEach((cx) => {
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.1, 0.8)), walnutMat);
    arm.position.set(cx, 0.82, -0.02);
    const armPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.05, 0.56)), velvetBlueMat);
    armPad.position.set(cx, 0.88, -0.02);
    const armSup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.038, 0.34, 8)), warmOakMat);
    armSup.position.set(cx, 0.65, 0.3);
    const legF = new THREE.Mesh(dukeChairLegGeo, walnutMat);
    legF.position.set(cx, 0, 0.34);
    const legB = legF.clone(); legB.position.z = -0.34;
    chairGroup.add(arm, armPad, armSup, legF, legB);
  });

  // --------------------------------------------------------------------------
  // 2.4 西侧雕花雪瓷石壁炉（x = -11.55, z = -4.82）+ 初代公爵油画肖像 + 壁炉茶几
  // --------------------------------------------------------------------------
  const fireplace = H.createFireplace(tracker, { width: 2.5, height: 2.15, color: 0xe6dfd4 });
  fireplace.group.position.set(-11.55, 0, -4.82);
  root.add(fireplace.group);

  // 壁炉火星飞舞粒子（48 颗，拨火时瞬间爆发！）
  const emberCount = 48;
  const emberPosArr = new Float32Array(emberCount * 3);
  const emberData = [];
  for (let i = 0; i < emberCount; i++) {
    emberPosArr[i * 3] = -11.55 + (Math.random() - 0.5) * 1.1;
    emberPosArr[i * 3 + 1] = 0.4 + Math.random() * 1.6;
    emberPosArr[i * 3 + 2] = -4.5 + (Math.random() - 0.5) * 0.4;
    emberData.push({ spd: 0.45 + Math.random() * 0.9, phase: Math.random() * Math.PI * 2 });
  }
  const emberGeo = tracker.geo(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPosArr, 3));
  const emberMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xffa94d,
    size: 0.16,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const emberPoints = new THREE.Points(emberGeo, emberMat);
  root.add(emberPoints);

  // 壁炉上方祖先大幅油画（初代维斯特利亚公爵）+ 两侧祖先肖像画
  function createFramedPortrait(seed, w, h) {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.24, h + 0.24, 0.1)), antiqueBrassMat);
    const canvasMesh = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(w, h)),
      tracker.mat(new THREE.MeshStandardMaterial({ map: worldTex.portraitCanvas(seed), roughness: 0.45 }))
    );
    canvasMesh.position.z = 0.06;
    g.add(frame, canvasMesh);
    return g;
  }

  const heroPortrait = createFramedPortrait(1, 1.35, 1.75);
  heroPortrait.position.set(-11.55, 3.35, -5.25);
  root.add(heroPortrait);

  const sidePortraitL = createFramedPortrait(2, 1.05, 1.38);
  sidePortraitL.position.set(-16.95, 3.25, -2.5);
  sidePortraitL.rotation.y = Math.PI * 0.5;
  const sidePortraitR = createFramedPortrait(3, 1.05, 1.38);
  sidePortraitR.position.set(16.95, 3.25, -2.5);
  sidePortraitR.rotation.y = -Math.PI * 0.5;
  root.add(sidePortraitL, sidePortraitR);

  // 壁炉前小巧茶几与银壶红茶（呼应希尔维亚的悠闲日常）
  const teaTable = new THREE.Group();
  teaTable.position.set(-11.55, 0, -2.75);
  root.add(teaTable);
  const ttTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.55, 0.52, 0.07, 18)), walnutMat);
  ttTop.position.y = 0.66;
  const ttStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.14, 0.64, 10)), walnutMat);
  ttStem.position.y = 0.32;
  const ttFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.36, 0.06, 12)), walnutMat);
  ttFoot.position.y = 0.03;
  const teapot = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.11, 12, 10)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.85 }))
  );
  teapot.position.set(-0.1, 0.78, 0);
  const teacup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.04, 0.075, 10)), porcelainMat);
  teacup.position.set(0.16, 0.735, 0.1);
  teaTable.add(ttTop, ttStem, ttFoot, teapot, teacup);

  // --------------------------------------------------------------------------
  // 2.5 落地高大绿植盆栽、堆叠待阅书摞、落地铜烛台与前景低矮装饰
  // --------------------------------------------------------------------------
  function createPottedPlant(scale = 1.0) {
    const g = new THREE.Group();
    const pot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.25, 0.56, 12)), porcelainMat);
    pot.position.y = 0.28;
    const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.035, 8, 16)), brassMat);
    potRim.rotation.x = Math.PI * 0.5;
    potRim.position.y = 0.55;
    const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.065, 1.35, 8)), darkOakMat);
    stem.position.y = 1.08;
    g.add(pot, potRim, stem);

    const leafCols = [0x14532d, 0x166534, 0x15803d, 0x22c55e];
    const blobs = [
      [0, 1.85, 0, 0.48],
      [-0.3, 1.55, 0.15, 0.36],
      [0.32, 1.62, -0.1, 0.38],
      [0.08, 1.45, 0.28, 0.32],
      [-0.18, 2.08, -0.15, 0.34],
    ];
    blobs.forEach(([x, y, z, r], i) => {
      const lm = tracker.mat(new THREE.MeshStandardMaterial({ color: leafCols[i % leafCols.length], roughness: 0.75, flatShading: true }));
      const b = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(r, 1)), lm);
      b.position.set(x, y, z);
      g.add(b);
    });
    g.scale.setScalar(scale);
    return g;
  }

  [
    [-15.3, -3.5, 1.15],
    [-9.9, -3.75, 0.95],
    [9.9, -3.75, 0.95],
    [15.2, -3.5, 1.15],
  ].forEach(([px, pz, sc]) => {
    const plant = createPottedPlant(sc);
    plant.position.set(px, 0, pz);
    root.add(plant);
  });

  // 地面堆叠的待阅精装书摞（中景边缘 + 前景角隅，不阻挡行走动线）
  function createBookStack(count = 5, seed = 1) {
    const g = new THREE.Group();
    const cols = [0x7f1d1d, 0x1e3a8a, 0x14532d, 0x6b21a8, 0x78350f, 0x1e293b];
    for (let i = 0; i < count; i++) {
      const m = tracker.mat(new THREE.MeshStandardMaterial({ color: cols[(i + seed) % cols.length], roughness: 0.6 }));
      const w = 0.44 - i * 0.02;
      const d = 0.32 - i * 0.012;
      const bk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.082, d)), m);
      bk.position.set(Math.sin(i * 1.9 + seed) * 0.03, 0.042 + i * 0.084, Math.cos(i * 1.3 + seed) * 0.025);
      bk.rotation.y = (i * 0.24 + seed) % Math.PI;
      g.add(bk);
    }
    return g;
  }

  [
    [-13.6, -2.9, 6, 1],
    [-8.6, -3.4, 5, 2],
    [-3.7, -3.45, 7, 3],
    [3.8, -3.45, 6, 4],
    [8.8, -3.1, 5, 5],
    [12.4, -3.2, 7, 6],
    // 前景低矮装饰书堆（z = 3.7..4.2 营造 HD-2D 景深，绝不挡玩家与镜头）
    [-12.2, 3.85, 5, 7],
    [12.2, 3.85, 6, 8],
  ].forEach(([bx, bz, cnt, sd]) => {
    const st = createBookStack(cnt, sd);
    st.position.set(bx, 0, bz);
    root.add(st);
  });

  // 2 座高雅落地多头黄铜烛台（右侧阅读区与书案远侧）
  const candelabraFlames = [];
  const candelabraLights = [];
  [[-13.4, -2.5], [11.6, -2.65]].forEach(([cx, cz]) => {
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.28, 0.14, 10)), brassMat);
    foot.position.y = 0.07;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.055, 1.75, 8)), brassMat);
    pole.position.y = 0.95;
    cg.add(foot, pole);

    const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe08a }));
    const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 }));
    [-0.22, 0, 0.22].forEach((ox, idx) => {
      const h = idx === 1 ? 1.98 : 1.86;
      const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.035, 0.22, 8)), waxMat);
      wax.position.set(ox, h, 0);
      const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.038, 0.12, 6)), flameMat);
      fl.position.set(ox, h + 0.16, 0);
      cg.add(wax, fl);
      candelabraFlames.push(fl);
    });
    const pt = new THREE.PointLight(0xffcb74, 1.7, 9.5, 1.6);
    pt.position.set(0, 2.05, 0.2);
    cg.add(pt);
    candelabraLights.push(pt);
    root.add(cg);
  });

  // 前景两侧低矮雕花阅览脚凳与角柱（z = 4.1 两侧边缘，提升画面层次）
  [-15.2, 15.2].forEach((fx) => {
    const bench = H.createWoodenBench(tracker, { scale: 0.72 });
    bench.position.set(fx * 0.72, 0, 4.15);
    bench.rotation.y = fx < 0 ? 2.8 : -2.8;
    root.add(bench);
  });

  /* ==========================================================================
   * 阶段 3 [高质量化]：室内金色漂浮书尘粒子（240 颗）与氛围补光
   * ========================================================================== */
  const dustCount = 240;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeed = [];
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 30.0;
    dustPos[i * 3 + 1] = 0.5 + Math.random() * 8.2;
    dustPos[i * 3 + 2] = -4.2 + Math.random() * 7.4;
    dustSeed.push({
      baseX: dustPos[i * 3],
      baseY: dustPos[i * 3 + 1],
      spd: 0.18 + Math.random() * 0.35,
      phase: Math.random() * Math.PI * 2,
    });
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xffdf99,
    size: 0.14,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  root.add(dustPoints);

  /* ==========================================================================
   * 权威出口传送门（严格对齐 world-map-registry.js connections）
   * ========================================================================== */
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    root,
    meta,
    {
      hallway: { x: -14.6, z: 0.4, spawnX: -12.6, spawnZ: 0.5, radius: 2.1, color: 0xe5c16b },
      ice_palace_mind: { x: 0.0, z: -1.85, spawnX: 0.0, spawnZ: 1.25, radius: 1.38, color: 0x38bdf8 },
      balcony: { x: 14.6, z: 0.4, spawnX: 12.6, spawnZ: 0.5, radius: 2.1, color: 0x93c5fd },
    },
    SCENE_META.walkBounds
  );
  // 默认出生点置于图书室视野最宏阔的中前偏中位置
  spawns.default = [0.0, 1.35];

  /* ==========================================================================
   * 阶段 4 [创意化]：5 个高表现力微交互（含 2 项独家震撼机关奇观）
   * ========================================================================== */
  const interactMarkers = [];
  function addInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.68, isPortal: false });
    mk.group.position.set(x, 0, z);
    root.add(mk.group);
    interactMarkers.push(mk);
  }

  // 实时机关动画状态机
  const anim = {
    // 1. 黄铜天球仪 · 3D 全息星座星穹投影
    holoMode: 0, // 0=微弱待机, 1=北境星冕, 2=圣阿斯拉黄金星轨
    holoBlend: 0.0,
    holoAsraBlend: 0.0,
    armSpinBoost: 0.0,

    // 2. 滑动书梯 + 秘藏古籍飞落
    tomeIdx: -1, // -1=归位, 0..2=对应三部秘典
    ladderCurX: -2.6,
    ladderTargetX: -2.6,
    tomeFlyProg: 0.0, // 0=书架格内, 1=中空悬浮展示

    // 3. 霜纹古籍冰蓝光柱共鸣
    resonanceEnergy: 0.0,

    // 4. 公爵书案火漆密信
    letterIdx: 0,
    letterLift: 0.0,
    lampFocusBoost: 0.0,

    // 5. 壁炉炭火增暖
    emberBurst: 0.0,
  };

  const secretLetters = [
    '【王都来函 · 绯红火漆】「……财政大臣于议会再提北境军费分摊一事。公爵阁下，王都近来风向微妙，还请留意领地商队与贵族院动向。」——公爵在旁批注：“静观其变，先护领民。”',
    '【利维莫尔领地税簿密报】「今秋东郊丰收，西林水渠修缮已毕。依阁下吩咐，受早霜波及之三处村落已免除三成赋税，民众感念维斯特利亚家恩德。」——纸页边还沾着一点红茶渍。',
    '【极北边境加急密信】「赫兰防线回报：入冬前寒潮异动提前，雪原深处似有高阶魔兽迁徙迹象，亦有不明黑衣商旅借道北行。请公爵府暗中备好越冬魔晶与药剂。」——落款盖有霜鹰暗纹。',
  ];

  const interactables = [
    // 创意亮点①：可旋转黄铜天球仪 · 星穹投影
    {
      id: 'armillary_holo_projection',
      label: '旋转黄铜天球仪',
      prompt: '按 [E] 拨动黄铜天球仪 · 展开星穹投影',
      x: 6.2,
      z: -1.15,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        anim.holoMode = (anim.holoMode + 1) % 3;
        anim.armSpinBoost = 4.6;
        if (anim.holoMode === 1) {
          playSfx('magic');
          triggerAtmospherePulse({ color: 0x60a5fa, intensity: 6.0, x: 6.2, y: 4.5, z: -2.0 });
          notify('黄铜子午环铿然加速！冰蓝星辉自地球核涌出，宏伟的「北境星冕 · 七座山星图」在图书室半空绚丽绽放！', 4600);
        } else if (anim.holoMode === 2) {
          playSfx('magic');
          playSfx('crystal');
          triggerAtmospherePulse({ color: 0xfde68a, intensity: 6.2, x: 6.2, y: 4.8, z: -2.0 });
          notify('三层星环共振换轨！冰蓝与流金交织的「圣阿斯拉星轨 · 黄道阵列」在穹顶下缓缓旋转，星辰触手可及。', 4600);
        } else {
          playSfx('chime');
          notify('你轻按铜环制动栓，漫天旋转的星图收束成一缕微光，缓缓归回蓝晶地球核之中。', 3600);
        }
      },
    },

    // 创意亮点②：滑动书梯与秘藏手稿《初级魔力通论》
    {
      id: 'sliding_ladder_tome',
      label: '推动滑动书梯',
      prompt: '按 [E] 推动滑动书梯 · 取阅高架秘典',
      x: -2.4,
      z: -1.55,
      radius: 2.1,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        anim.tomeIdx = anim.tomeIdx >= secretTomes.length - 1 ? -1 : anim.tomeIdx + 1;
        playSfx('wood');
        if (anim.tomeIdx === -1) {
          anim.ladderTargetX = -2.6;
          playSfx('paper');
          notify('秘典沿着金色弧光优雅飞回高格，橡木书梯顺着黄铜滑轨平稳滑回原位。', 3600);
        } else {
          const t = secretTomes[anim.tomeIdx];
          anim.ladderTargetX = t.ladderX;
          tomeFrontMat.map = tomeCoverTexList[anim.tomeIdx];
          tomeFrontMat.emissiveMap = tomeCoverTexList[anim.tomeIdx];
          tomeFrontMat.emissive.setHex(t.haloCol);
          tomeFrontMat.needsUpdate = true;
          tomeHaloMat.color.setHex(t.haloCol);
          playSfx('chime');
          triggerAtmospherePulse({ color: t.haloCol, intensity: 4.8, x: t.ladderX, y: 3.4, z: -3.2 });
          notify(t.story, 5200);
        }
      },
    },

    // 微交互③：触碰霜纹典籍 · 冰蓝光柱共鸣
    {
      id: 'frost_grimoire_resonance',
      label: '共鸣霜纹典籍',
      prompt: '按 [E] 轻触霜纹典籍 · 唤起冰蓝光柱共鸣',
      x: 0.0,
      z: -0.25,
      radius: 1.45,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        anim.resonanceEnergy = 1.0;
        playSfx('crystal');
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 6.5, x: 0, y: 3.5, z: -2.2 });
        notify('指尖轻触霜纹古籍，冰蓝符文骤然绽放，一道澄澈光柱挟着螺旋冰晶直贯橡木穹顶！再向前一步，便能由此踏入意识深处的冰晶宫殿。', 4800);
      },
    },

    // 微交互④：翻查公爵书案火漆密信
    {
      id: 'duke_desk_sealed_letters',
      label: '翻查火漆密信',
      prompt: '按 [E] 翻阅公爵书案上的绯红火漆密信',
      x: -6.4,
      z: -1.1,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        const msg = secretLetters[anim.letterIdx];
        anim.letterIdx = (anim.letterIdx + 1) % secretLetters.length;
        anim.letterLift = 1.0;
        anim.lampFocusBoost = 1.0;
        playSfx('paper');
        triggerAtmospherePulse({ color: 0xffcf78, intensity: 3.6, x: -6.4, y: 1.8, z: -2.5 });
        notify(msg, 5600);
      },
    },

    // 微交互⑤：西侧雕花石壁炉拨火增暖
    {
      id: 'study_fireplace_stoke',
      label: '拨旺壁炉暖火',
      prompt: '按 [E] 拨动壁炉木炭 · 添一缕冬日书香暖意',
      x: -11.55,
      z: -1.45,
      radius: 2.05,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fireplace.stoke(1.9);
        anim.emberBurst = 1.0;
        playSfx('fire');
        triggerAtmospherePulse({ color: 0xff943d, intensity: 4.8, x: -11.55, y: 1.9, z: -3.6 });
        notify('你用黄铜火钳轻轻拨开橡木炭，橘金火舌欢快跃起，火星伴着红茶与旧纸的香气暖遍西翼书墙——真适合赖在这里读一整个下午的闲书。', 4600);
      },
    },
  ];

  // 为每个微交互配置地板微光符文标记
  addInteractMarker(6.2, -1.15, 0x60a5fa);
  addInteractMarker(-2.4, -1.55, 0xfbbf24);
  addInteractMarker(0.0, -0.25, 0x7dd3fc);
  addInteractMarker(-6.4, -1.1, 0xf59e0b);
  addInteractMarker(-11.55, -1.45, 0xfb923c);

  /* ==========================================================================
   * 实时驱动 update(dt, elapsed, env)
   * ========================================================================== */
  const tmpColor = new THREE.Color();
  const tomeDisplayPos = new THREE.Vector3();

  function update(dt, elapsed, env) {
    const cdt = Math.min(dt, 0.08);
    const px = env.playerX || 0;
    const pz = env.playerZ || 0;

    // 1. 更新全部传送门与交互点地板符文
    for (let i = 0; i < markers.length; i++) markers[i].update(elapsed);
    for (let i = 0; i < interactMarkers.length; i++) interactMarkers[i].update(elapsed);

    // 2. 哥特彩绘花窗与丁达尔书尘光柱随昼夜/闪电呼吸
    winL.update(elapsed, env);
    winR.update(elapsed, env);

    // 3. 吊灯、壁炉与落地烛台暖光律动
    const warmEnv = 0.72 + env.duskFactor * 0.42 + env.nightFactor * 0.58;
    chanL.setBoost(warmEnv);
    chanR.setBoost(warmEnv);
    chanL.update(elapsed);
    chanR.update(elapsed);
    fireplace.update(elapsed);

    // 玩家靠近壁炉自动微增暖意
    const distFire = Math.hypot(px - (-11.55), pz - (-1.8));
    if (distFire < 3.6 && Math.sin(elapsed * 2.5) > 0.96) {
      fireplace.stoke(1.22);
    }

    for (let i = 0; i < sconceGlowMats.length; i++) {
      const fl = 0.92 + 0.08 * Math.sin(elapsed * 6.5 + i * 1.4);
      sconceGlowMats[i].emissiveIntensity = 1.65 * warmEnv * fl;
      sconceHaloMats[i].opacity = Math.min(0.85, 0.42 * warmEnv * fl);
    }
    for (let i = 0; i < candelabraFlames.length; i++) {
      candelabraFlames[i].scale.y = 0.85 + 0.25 * Math.sin(elapsed * 10.2 + i * 1.8);
    }
    for (let i = 0; i < candelabraLights.length; i++) {
      candelabraLights[i].intensity = (1.5 + 0.2 * Math.sin(elapsed * 8.4 + i)) * warmEnv;
    }
    doorLampLight.intensity = 1.8 * warmEnv;

    // 4. 右出口露台高窗门外景、薄纱风动与月光束
    balconySkyMat.uniforms.uTime.value = elapsed;
    balconySkyMat.uniforms.uNight.value = env.nightFactor + env.duskFactor * 0.45;
    balconySkyMat.uniforms.uFlash.value = env.lightningFlash || 0;
    if (env.duskFactor > 0.45) {
      balconySkyMat.uniforms.uTopCol.value.setHex(0x1f2254);
      balconySkyMat.uniforms.uBotCol.value.setHex(0xe07a5f);
      balconyShaft.setState(0xffc288, 0.22, elapsed);
      balconyLight.color.setHex(0xffb878);
    } else if (env.nightFactor > 0.45) {
      balconySkyMat.uniforms.uTopCol.value.setHex(0x071029);
      balconySkyMat.uniforms.uBotCol.value.setHex(0x284d8f);
      balconyShaft.setState(0x7dd3fc, 0.24, elapsed);
      balconyLight.color.setHex(0x7eb8ff);
    } else {
      balconySkyMat.uniforms.uTopCol.value.setHex(0x3b82f6);
      balconySkyMat.uniforms.uBotCol.value.setHex(0xe0f2fe);
      balconyShaft.setState(0xfff4d6, 0.2, elapsed);
      balconyLight.color.setHex(0xfff2d6);
    }
    const windAmp = 0.05 + (env.windStrength || 0.25) * 0.16;
    for (let i = 0; i < sheerCurtains.length; i++) {
      const sc = sheerCurtains[i];
      sc.mesh.rotation.y = sc.sign * 0.24 + Math.sin(elapsed * (1.8 + (env.windStrength || 0.2) * 3.0) + i) * windAmp;
      sc.mesh.position.z = 0.24 + Math.sin(elapsed * 1.5 + i) * windAmp * 0.35;
    }

    // 5. 创意亮点①：黄铜天球仪旋转 + 4.2m 3D 全息星座星穹投影
    const distArm = Math.hypot(px - 6.2, pz - (-1.4));
    const nearArmBoost = Math.max(0, 1.0 - distArm / 4.5);
    anim.armSpinBoost = Math.max(0, anim.armSpinBoost - cdt * 1.35);

    const spinRate = 0.38 + nearArmBoost * 0.55 + (anim.holoMode > 0 ? 0.95 : 0) + anim.armSpinBoost;
    ringOuterGroup.rotation.y += cdt * spinRate * 0.65;
    ringMidGroup.rotation.y -= cdt * spinRate * 0.92;
    ringMidGroup.rotation.x = 0.25 * Math.sin(elapsed * 0.7);
    ringInnerGroup.rotation.z += cdt * spinRate * 1.28;
    earthCore.rotation.y += cdt * (0.5 + spinRate * 0.4);
    earthWire.rotation.y -= cdt * (0.35 + spinRate * 0.25);
    for (let i = 0; i < orbitPlanets.length; i++) {
      orbitPlanets[i].group.rotation.y += cdt * orbitPlanets[i].spd * (1 + spinRate * 0.5);
    }

    const targetHolo = anim.holoMode === 0 ? 0.0 : 1.0;
    const targetAsra = anim.holoMode === 2 ? 1.0 : 0.0;
    anim.holoBlend += (targetHolo - anim.holoBlend) * (1 - Math.exp(-cdt * 3.6));
    anim.holoAsraBlend += (targetAsra - anim.holoAsraBlend) * (1 - Math.exp(-cdt * 3.8));

    const holoScale = 0.38 + anim.holoBlend * 0.62;
    holoRoot.scale.setScalar(holoScale);
    holoRoot.position.y = 3.85 + anim.holoBlend * 1.08 + Math.sin(elapsed * 1.2) * 0.08;

    holoConeMat.uniforms.uTime.value = elapsed;
    holoConeMat.uniforms.uAlpha.value = 0.04 + nearArmBoost * 0.04 + anim.holoBlend * 0.24;
    tmpColor.setHex(0x60a5fa).lerp(new THREE.Color(0xfde68a), anim.holoAsraBlend * 0.55);
    holoConeMat.uniforms.uColor.value.copy(tmpColor);

    for (let i = 0; i < holoRings.length; i++) {
      holoRings[i].mesh.rotation.y += cdt * holoRings[i].spd * (1 + anim.holoBlend * 1.45);
      holoRingMats[i].opacity = 0.08 + nearArmBoost * 0.06 + anim.holoBlend * 0.64;
    }

    constNorth.lines.rotation.y += cdt * (0.14 + anim.holoBlend * 0.22);
    constAsra.lines.rotation.y -= cdt * (0.18 + anim.holoBlend * 0.28);
    constNorth.mat.opacity = (0.06 + anim.holoBlend * 0.78) * (1.0 - anim.holoAsraBlend * 0.65);
    constAsra.mat.opacity = anim.holoBlend * anim.holoAsraBlend * 0.85;

    holoStars.rotation.y += cdt * (0.08 + anim.holoBlend * 0.16);
    holoStarMat.opacity = 0.12 + nearArmBoost * 0.1 + anim.holoBlend * 0.78 * (0.85 + 0.15 * Math.sin(elapsed * 3.4));

    earthCoreMat.emissiveIntensity = 0.85 + nearArmBoost * 0.5 + anim.holoBlend * 1.15;
    armLight.intensity = 1.6 + nearArmBoost * 0.8 + anim.holoBlend * 2.4;
    armLight.color.copy(tmpColor);

    // 6. 创意亮点②：复古书梯沿黄铜滑轨平滑滑行 + 滚轮转动 + 秘典飞落展示
    const prevX = anim.ladderCurX;
    anim.ladderCurX += (anim.ladderTargetX - anim.ladderCurX) * (1 - Math.exp(-cdt * 3.2));
    const dxLadder = anim.ladderCurX - prevX;
    ladderGroup.position.x = anim.ladderCurX;
    if (Math.abs(dxLadder) > 0.0001) {
      const wheelRot = -dxLadder / 0.085;
      for (let i = 0; i < ladderWheels.length; i++) {
        ladderWheels[i].rotation.z += wheelRot;
      }
    }

    const activeTome = anim.tomeIdx >= 0 ? secretTomes[anim.tomeIdx] : secretTomes[0];
    const targetFly = anim.tomeIdx >= 0 ? 1.0 : 0.0;
    anim.tomeFlyProg += (targetFly - anim.tomeFlyProg) * (1 - Math.exp(-cdt * 2.8));

    tomeDisplayPos.set(activeTome.ladderX, 2.25 + Math.sin(elapsed * 2.4) * 0.12, -2.55);
    floatingTomeGroup.position.lerpVectors(activeTome.shelfPos, tomeDisplayPos, anim.tomeFlyProg);
    floatingTomeGroup.rotation.y = anim.tomeFlyProg * (Math.sin(elapsed * 1.4) * 0.45);
    floatingTomeGroup.rotation.x = anim.tomeFlyProg * 0.18;
    const distLadder = Math.hypot(px - (-2.4), pz - (-1.55));
    const nearLadder = Math.max(0, 1.0 - distLadder / 3.8);
    tomeFrontMat.emissiveIntensity = 0.45 + nearLadder * 0.45 + anim.tomeFlyProg * 0.85 + 0.12 * Math.sin(elapsed * 4.0);
    tomeHaloMat.opacity = 0.25 + nearLadder * 0.25 + anim.tomeFlyProg * 0.58;
    tomeRingMat.opacity = anim.tomeFlyProg * (0.45 + 0.2 * Math.sin(elapsed * 3.5));
    tomeAuraRing.rotation.z = elapsed * 1.2;
    for (let i = 0; i < shelfSparkMats.length; i++) {
      shelfSparkMats[i].opacity = 0.28 + 0.22 * Math.sin(elapsed * 2.8 + i * 2.1);
    }

    // 7. 微交互③：霜纹古籍阅览台呼吸 + 冲天冰蓝魔力光柱与螺旋冰晶粒子
    const distLectern = Math.hypot(px, pz - (-1.5));
    const nearLectern = Math.max(0, 1.0 - distLectern / 3.8);
    anim.resonanceEnergy = Math.max(0, anim.resonanceEnergy - cdt * 0.19);

    grimoireGroup.position.y = 1.54 + Math.sin(elapsed * 2.2) * 0.045 + nearLectern * 0.08 + anim.resonanceEnergy * 0.26;
    grimoirePageMat.emissiveIntensity = 0.65 + nearLectern * 0.45 + anim.resonanceEnergy * 1.55;
    runeRing1.rotation.y = elapsed * (0.55 + anim.resonanceEnergy * 2.2);
    runeRing2.rotation.z = -elapsed * (0.72 + anim.resonanceEnergy * 2.6);
    runeRingMat.opacity = 0.42 + nearLectern * 0.22 + anim.resonanceEnergy * 0.42;
    frostFloorDecal.rotation.z = elapsed * (0.25 + anim.resonanceEnergy * 1.1);
    frostFloorMat.opacity = 0.28 + nearLectern * 0.25 + anim.resonanceEnergy * 0.48;
    oculusGlassMat.opacity = 0.14 + anim.resonanceEnergy * 0.62;
    lecternLight.intensity = 1.9 + nearLectern * 0.9 + anim.resonanceEnergy * 3.4;

    for (let i = 0; i < lecternCrystals.length; i++) {
      const c = lecternCrystals[i];
      const a = c.angle + elapsed * (0.45 + anim.resonanceEnergy * 1.6);
      c.obj.position.set(Math.cos(a) * 0.96, c.baseY + Math.sin(elapsed * 2.5 + i) * 0.08 + anim.resonanceEnergy * 0.35, Math.sin(a) * 0.72);
      c.obj.rotation.y = elapsed * 0.9 + i;
      c.mat.emissiveIntensity = 0.5 + nearLectern * 0.35 + anim.resonanceEnergy * 1.1;
    }

    const pillarOp = 0.03 + nearLectern * 0.05 + anim.resonanceEnergy * 0.46;
    resonancePillar.setState(0x7dd3fc, pillarOp, elapsed);

    const iceArr = icePartGeo.attributes.position.array;
    const iceSpeedMul = 0.45 + anim.resonanceEnergy * 2.4;
    for (let i = 0; i < icePartCount; i++) {
      const im = iceMeta[i];
      im.h = (im.h + cdt * im.spd * iceSpeedMul) % 8.4;
      const a = im.ang + elapsed * (0.7 + anim.resonanceEnergy * 2.0);
      iceArr[i * 3] = Math.cos(a) * im.rad;
      iceArr[i * 3 + 1] = 1.45 + im.h;
      iceArr[i * 3 + 2] = -2.85 + Math.sin(a) * im.rad;
    }
    icePartGeo.attributes.position.needsUpdate = true;
    icePartMat.opacity = 0.1 + nearLectern * 0.18 + anim.resonanceEnergy * 0.78;

    // 8. 微交互④：公爵书案火漆密信悬展、桌上黄铜地球仪悠然自转与翡翠绿罩台灯呼吸聚焦
    anim.letterLift = Math.max(0, anim.letterLift - cdt * 0.28);
    anim.lampFocusBoost = Math.max(0, anim.lampFocusBoost - cdt * 0.32);

    letterHeroGroup.position.y = 0.956 + anim.letterLift * 0.34 + Math.sin(elapsed * 3.0) * anim.letterLift * 0.03;
    letterHeroGroup.rotation.x = anim.letterLift * 0.48;
    heroLetterMat.emissiveIntensity = 0.04 + anim.letterLift * 0.42;
    deskGlobeMesh.rotation.y += cdt * (0.26 + anim.lampFocusBoost * 0.9);
    const lampBreath = 0.94 + 0.06 * Math.sin(elapsed * 2.6);
    deskLampLight.intensity = (1.85 * warmEnv + anim.lampFocusBoost * 2.4) * lampBreath;
    lampShadeMat.emissiveIntensity = 0.55 + anim.lampFocusBoost * 0.85;

    // 9. 微交互⑤：壁炉火星飞舞动画
    anim.emberBurst = Math.max(0, anim.emberBurst - cdt * 0.45);
    const eArr = emberGeo.attributes.position.array;
    for (let i = 0; i < emberCount; i++) {
      const ed = emberData[i];
      eArr[i * 3 + 1] += cdt * ed.spd * (1.0 + anim.emberBurst * 2.6);
      eArr[i * 3] += Math.sin(elapsed * 3.2 + ed.phase) * cdt * 0.18;
      if (eArr[i * 3 + 1] > 2.2 + anim.emberBurst * 1.6) {
        eArr[i * 3] = -11.55 + (Math.random() - 0.5) * 1.1;
        eArr[i * 3 + 1] = 0.35 + Math.random() * 0.25;
        eArr[i * 3 + 2] = -4.52 + (Math.random() - 0.5) * 0.36;
      }
    }
    emberGeo.attributes.position.needsUpdate = true;
    emberMat.opacity = 0.5 + anim.emberBurst * 0.45;

    // 10. 室内金色丁达尔浮尘微粒（随昼夜平滑变色）
    const dArr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      const ds = dustSeed[i];
      dArr[i * 3] = ds.baseX + Math.sin(elapsed * ds.spd + ds.phase) * 0.65;
      dArr[i * 3 + 1] = ds.baseY + Math.cos(elapsed * ds.spd * 0.8 + ds.phase) * 0.38;
    }
    dustGeo.attributes.position.needsUpdate = true;
    const dustHex = env.duskFactor > 0.45 ? 0xffcf7a : env.nightFactor > 0.45 ? 0xb8dcff : 0xfff3cc;
    dustMat.color.setHex(dustHex);
    dustMat.opacity = 0.42 + env.duskFactor * 0.24 + env.sunFactor * 0.16;

    // 11. 时钟指针缓慢走动
    clockHandM.rotation.z = -elapsed * 0.08;
    clockHandH.rotation.z = -elapsed * 0.008;
  }

  return {
    group: root,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose() {
      tracker.dispose();
    },
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["study"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["study"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/study/far.js
 * 三层精修 · 远景层（R1 + R7）— 公爵府 · 三千册图书室（study）
 *
 * 核心层次：
 * 1. 无损探测 scenes/study.js 后墙（z=-5.55）与双哥特彩绘花窗（x=±5.35），
 *    实施可逆透窗开孔、深石窗洞内衬与半透彩璃改造（dispose() 100% 原样复原）。
 * 2. 挂载微弧全景画幅 assets/world3d/backdrops/study_far.webp 于窗外远景（全弧严格 z < -8.8，零穿墙漏边）。
 * 3. 构建窗外北境银装雪松视差树林、雪石檐台栏杆、暮蓝薄雾过渡光幕与高空星穹层次。
 * 4. 沿双哥特彩窗与右侧星月高窗门布置多层丁达尔金尘/冰蓝星尘粒子（H.createSunbeamDustMotes）及窗外飘雪微粒。
 * 5. 零新增 PointLight、零每帧 GC、全量 tracker 托管释放。
 */

const BACK_WALL_Z = -5.55;
const BACK_WALL_MIN_X = -18.0;
const BACK_WALL_WIDTH = 36.0;
const BACK_WALL_MIN_Y = 0.0;
const BACK_WALL_HEIGHT = 11.4;

// 与 scenes/study.js 中 winL (-5.35) 和 winR (+5.35) 精确对齐
const STUDY_WINDOWS = [
  { id: 'winL', x: -5.35, y: 5.05, w: 2.5, h: 6.8, archSpringY: 8.38, archRadius: 1.21, theme: 'starry', az: 0.16 },
  { id: 'winR', x: 5.35, y: 5.05, w: 2.5, h: 6.8, archSpringY: 8.38, archRadius: 1.21, theme: 'cobalt', az: -0.16 },
];

function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const sceneMeta = (ctx && (ctx.sceneMeta || ctx.meta)) || {};
  const camMeta = sceneMeta.camera || { minX: -10.5, maxX: 10.5 };
  const isSoftware = !!(ctx && ctx.isSoftware);

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'study_layer_far';

  // dispose() 时逆序完整恢复 built.group 原状
  const restorers = [];

  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => {
      mesh.visible = prevVisible;
    });
  }

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // 安全克隆共享纹理，防止污染 worldTex 缓存
  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  // ===========================================================================
  // 1. 探测 built.group 后墙与双哥特花窗，执行无损可逆透窗改造
  // ===========================================================================
  const found = {
    backWall: null,
    windowPanes: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - BACK_WALL_WIDTH) < 0.25 &&
        Math.abs((params.height || 0) - BACK_WALL_HEIGHT) < 0.25 &&
        Math.abs(tmpWorld.z - BACK_WALL_Z) < 0.15
      ) {
        found.backWall = obj;
        return;
      }

      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 2.5) < 0.15 &&
        Math.abs((params.height || 0) - 6.8) < 0.15 &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        obj.material.emissiveMap &&
        Math.abs(tmpWorld.z - (-5.22)) < 0.2 &&
        Math.abs(Math.abs(tmpWorld.x) - 5.35) < 0.35
      ) {
        found.windowPanes.push(obj);
      }
    });
  }

  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcad6e8,
    bumpMap: cloneRepeatMap(ashlarBump, 2, 4),
    bumpScale: 0.025,
    roughnessMap: cloneRepeatMap(ashlarRough, 2, 4),
    roughness: 0.62,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));
  const revealOakTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2316,
    bumpMap: worldTex && worldTex.bumps ? worldTex.bumps.walnut : null,
    bumpScale: 0.018,
    roughness: 0.56,
    metalness: 0.08,
  }));
  const revealGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3be67,
    roughness: 0.28,
    metalness: 0.86,
  }));

  // 1a. 后墙精准开挖双哥特尖拱高窗孔（保留原壁纸材质与 1:1 连续 UV）
  if (found.backWall) {
    hideTemporarily(found.backWall);

    const wallShape = new THREE.Shape();
    wallShape.moveTo(BACK_WALL_MIN_X, BACK_WALL_MIN_Y);
    wallShape.lineTo(BACK_WALL_MIN_X + BACK_WALL_WIDTH, BACK_WALL_MIN_Y);
    wallShape.lineTo(BACK_WALL_MIN_X + BACK_WALL_WIDTH, BACK_WALL_MIN_Y + BACK_WALL_HEIGHT);
    wallShape.lineTo(BACK_WALL_MIN_X, BACK_WALL_MIN_Y + BACK_WALL_HEIGHT);
    wallShape.closePath();

    const revealDepth = 0.52;
    const revealCenterZ = BACK_WALL_Z + 0.08;
    const revealThick = 0.09;

    for (let i = 0; i < STUDY_WINDOWS.length; i++) {
      const ws = STUDY_WINDOWS[i];
      // 内缩 0.04m 藏于哥特石框后，任意斜角零漏缝
      const halfW = ws.w * 0.5 - 0.04;
      const x0 = ws.x - halfW;
      const x1 = ws.x + halfW;
      const y0 = ws.y - ws.h * 0.5 + 0.04;
      const ySpring = ws.archSpringY;
      const yApex = ySpring + 1.12;

      const hole = new THREE.Path();
      hole.moveTo(x0, y0);
      hole.lineTo(x0, ySpring);
      hole.quadraticCurveTo(x0, ySpring + 0.72, ws.x, yApex);
      hole.quadraticCurveTo(x1, ySpring + 0.72, x1, ySpring);
      hole.lineTo(x1, y0);
      hole.closePath();
      wallShape.holes.push(hole);

      // 厚重石砌深窗洞侧壁与顶底衬板（消除单面薄纸感）
      const straightH = ySpring - y0;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, straightH + 0.14, revealDepth));
      const sillGeo = tracker.geo(new THREE.BoxGeometry(halfW * 2 + 0.22, revealThick, revealDepth + 0.08));

      const leftRev = new THREE.Mesh(sideGeo, revealStoneMat);
      leftRev.position.set(x0 - revealThick * 0.42, (y0 + ySpring) * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealStoneMat);
      rightRev.position.set(x1 + revealThick * 0.42, (y0 + ySpring) * 0.5, revealCenterZ);
      const botRev = new THREE.Mesh(sillGeo, revealStoneMat);
      botRev.position.set(ws.x, y0 - revealThick * 0.4, revealCenterZ + 0.02);

      // 深窗洞顶部圆拱内衬筒壁
      const archSoffitGeo = tracker.geo(
        new THREE.CylinderGeometry(halfW, halfW, revealDepth, 18, 1, true, -Math.PI * 0.5, Math.PI)
      );
      archSoffitGeo.rotateX(-Math.PI * 0.5);
      const archSoffit = new THREE.Mesh(archSoffitGeo, revealStoneMat);
      archSoffit.position.set(ws.x, ySpring, revealCenterZ);

      // 窗洞外侧第二层石棂与细金横档（前后双层窗格立体视差）
      const outerMullion = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.06, straightH + 1.02, 0.08)),
        revealStoneMat
      );
      outerMullion.position.set(ws.x, (y0 + yApex) * 0.5 - 0.04, BACK_WALL_Z - 0.16);

      const transomYs = [y0 + straightH * 0.34, y0 + straightH * 0.68, ySpring - 0.02];
      for (let t = 0; t < transomYs.length; t++) {
        const bar = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(halfW * 2.02, 0.055, 0.075)),
          t === 2 ? revealOakTrimMat : revealStoneMat
        );
        bar.position.set(ws.x, transomYs[t], BACK_WALL_Z - 0.15);
        const gilt = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(halfW * 2.04, 0.022, 0.082)),
          revealGoldMat
        );
        gilt.position.set(ws.x, transomYs[t] + 0.025, BACK_WALL_Z - 0.13);
        group.add(bar, gilt);
      }

      group.add(leftRev, rightRev, botRev, archSoffit, outerMullion);
    }

    const piercedGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 18));
    remapWallUv(piercedGeo, BACK_WALL_MIN_X, BACK_WALL_WIDTH, BACK_WALL_MIN_Y, BACK_WALL_HEIGHT);
    // 复用原壁纸材质（绝不交给 tracker.mat 销毁）
    const piercedWall = new THREE.Mesh(piercedGeo, found.backWall.material);
    piercedWall.position.set(0, 0, BACK_WALL_Z);
    piercedWall.receiveShadow = true;
    group.add(piercedWall);
  }

  // 1b. 将双哥特彩窗玻璃改为半透彩绘琉璃，留存星空/钴蓝花窗韵味同时清晰透视北境雪林与星穹远景
  const translucentPanes = [];
  for (let i = 0; i < found.windowPanes.length; i++) {
    const mat = found.windowPanes[i].material;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = 0.26;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    translucentPanes.push(mat);
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.needsUpdate = true;
    });
  }

  // ===========================================================================
  // 2. 窗外微弧全景远景画幅（assets/world3d/backdrops/study_far.webp）
  //    几何校验：width=58, curveRadius=104 => thetaMax=0.2788 rad =>
  //    deltaZ = (1 - cos(0.2788))*104 = 4.02m；中心放 z=-13.2 =>
  //    最前弧端 z = -9.18 < BACK_WALL_Z - 3.6，零穿墙、零漏边，抬高构图直对双高窗！
  // ===========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/study_far.webp',
    fallbackType: 'night',
    width: 58,
    height: 19.8,
    curveRadius: 104,
    fog: true,
    opacity: 1.0,
    tint: 0xecf4ff,
    edgeFade: false,
    emissiveIntensity: 0.56,
    parallax: 0.1,
    segsX: 36,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 6.85, -13.2);
  group.add(backdrop.group);

  // ===========================================================================
  // 3. 窗外 3D 北境雪林视差层（石砌积雪外檐、层叠雪松剪影、暮蓝薄雾光幕与繁星）
  //    严格布置于 z ∈ [-11.4, -6.05]，留空高窗中上段令远景弧幕与雪林星穹清晰通透
  // ===========================================================================
  const exteriorGroup = new THREE.Group();
  exteriorGroup.name = 'study_exterior_winter_forest';
  group.add(exteriorGroup);

  const extStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd0ddef,
    roughness: 0.65,
    metalness: 0.05,
  }));
  const extSnowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0f7ff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.24,
    roughness: 0.52,
    metalness: 0.04,
  }));
  const cedarTrunkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x242029,
    roughness: 0.9,
  }));
  const cedarMidMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26415c,
    emissive: new THREE.Color(0x1e3a5f),
    emissiveIntensity: 0.22,
    roughness: 0.84,
    flatShading: true,
  }));
  const cedarFarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3a5b82,
    emissive: new THREE.Color(0x3b6ba5),
    emissiveIntensity: 0.28,
    roughness: 0.88,
    flatShading: true,
  }));

  // 3a. 窗外石砌积雪外檐与细石护栏（位于两扇彩窗外侧底部，z = -6.28）
  const ledgeY = 1.48;
  const extLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(20.0, 0.26, 1.45)), extStoneMat);
  extLedge.position.set(0, ledgeY, -6.28);
  const extLedgeSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(19.8, 0.12, 1.28)), extSnowCapMat);
  extLedgeSnow.position.set(0, ledgeY + 0.16, -6.26);
  exteriorGroup.add(extLedge, extLedgeSnow);

  const railBarExt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(19.2, 0.1, 0.16)), extStoneMat);
  railBarExt.position.set(0, ledgeY + 0.72, -6.78);
  const railSnowExt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(19.0, 0.06, 0.14)), extSnowCapMat);
  railSnowExt.position.set(0, ledgeY + 0.79, -6.78);
  exteriorGroup.add(railBarExt, railSnowExt);

  const extBalGeo = tracker.geo(new THREE.CylinderGeometry(0.04, 0.055, 0.58, 7));
  for (let bx = -9.2; bx <= 9.21; bx += 0.74) {
    const b = new THREE.Mesh(extBalGeo, extStoneMat);
    b.position.set(bx, ledgeY + 0.42, -6.78);
    exteriorGroup.add(b);
  }

  // 3b. 多层 3D 北境雪松剪影树阵（夹窗分布于中下视野，清晰留出高窗上拱处的远景弧幕与雪夜苍穹）
  const trunkGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.24, 1.0, 7));
  const boughGeo = tracker.geo(new THREE.ConeGeometry(1.0, 1.0, 7));
  const snowTierGeo = tracker.geo(new THREE.ConeGeometry(0.92, 0.44, 7));

  const snowCedars = [
    // 左窗外侧夹框与低坡雪松（不遮挡 x=-5.35 窗心上部）
    { x: -8.65, z: -8.1, h: 6.4, r: 1.38, far: false, swayPhase: 0.4 },
    { x: -7.1, z: -7.65, h: 5.2, r: 1.15, far: false, swayPhase: 1.2 },
    { x: -5.45, z: -9.85, h: 4.9, r: 1.25, far: true, swayPhase: 2.1 },
    { x: -3.75, z: -7.85, h: 5.4, r: 1.18, far: false, swayPhase: 2.9 },
    { x: -2.25, z: -9.6, h: 6.5, r: 1.42, far: true, swayPhase: 3.7 },
    // 中央远景低松过渡
    { x: 0.0, z: -10.35, h: 6.2, r: 1.48, far: true, swayPhase: 4.5 },
    // 右窗外侧夹框与低坡雪松（不遮挡 x=+5.35 窗心上部）
    { x: 2.35, z: -9.55, h: 6.4, r: 1.4, far: true, swayPhase: 0.8 },
    { x: 3.8, z: -7.8, h: 5.3, r: 1.16, far: false, swayPhase: 1.7 },
    { x: 5.4, z: -9.8, h: 4.8, r: 1.24, far: true, swayPhase: 2.5 },
    { x: 7.15, z: -7.6, h: 5.2, r: 1.14, far: false, swayPhase: 3.3 },
    { x: 8.75, z: -8.2, h: 6.5, r: 1.4, far: false, swayPhase: 4.1 },
  ];

  const swayingCedars = [];
  for (let i = 0; i < snowCedars.length; i++) {
    const sc = snowCedars[i];
    const treeGroup = new THREE.Group();
    treeGroup.position.set(sc.x, 0.85, sc.z);

    const trunkH = sc.h * 0.42;
    const trunk = new THREE.Mesh(trunkGeo, cedarTrunkMat);
    trunk.scale.set(1, trunkH, 1);
    trunk.position.y = trunkH * 0.5;
    treeGroup.add(trunk);

    const boughMat = sc.far ? cedarFarMat : cedarMidMat;
    const tiers = 5;
    for (let t = 0; t < tiers; t++) {
      const ratio = t / (tiers - 1);
      const tierY = sc.h * (0.28 + ratio * 0.64);
      const tierR = sc.r * (1.0 - ratio * 0.62);
      const tierH = sc.h * (0.28 - ratio * 0.025);

      const bough = new THREE.Mesh(boughGeo, boughMat);
      bough.position.y = tierY;
      bough.scale.set(tierR, tierH, tierR);
      bough.rotation.y = i * 0.7 + t * 0.45;
      treeGroup.add(bough);

      // 覆雪冠顶（柔和积雪反射月光与暮霞）
      const snowCap = new THREE.Mesh(snowTierGeo, extSnowCapMat);
      snowCap.position.y = tierY + tierH * 0.24;
      snowCap.scale.set(tierR * 0.88, tierH * 0.66, tierR * 0.88);
      snowCap.rotation.y = bough.rotation.y + 0.2;
      treeGroup.add(snowCap);
    }

    exteriorGroup.add(treeGroup);
    swayingCedars.push({ group: treeGroup, phase: sc.swayPhase, amp: sc.far ? 0.01 : 0.016 });
  }

  // 3c. 窗外暮蓝薄雾与星月天光大气过渡层（z = -6.08，柔化雪林与背景弧幕衔接）
  const extMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color(0x1f3a72) },
      uBotColor: { value: new THREE.Color(0x9bc4f2) },
      uOpacity: { value: 0.22 },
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
      uniform vec3 uTopColor;
      uniform vec3 uBotColor;
      uniform float uOpacity;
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
        float drift1 = noise(vec2(vUv.x * 5.2 + uTime * 0.065, vUv.y * 2.4));
        float drift2 = noise(vec2(vUv.x * 10.5 - uTime * 0.04, vUv.y * 4.5 + 1.7));
        float mistWave = 0.62 + 0.38 * (drift1 * 0.65 + drift2 * 0.35);
        float lowBand = smoothstep(0.92, 0.14, vUv.y);
        vec3 col = mix(uBotColor, uTopColor, smoothstep(0.1, 0.9, vUv.y));
        float alpha = lowBand * mistWave * uOpacity;
        if (uLightning > 0.01) {
          col += vec3(0.84, 0.94, 1.0) * uLightning * 0.7;
          alpha = min(0.88, alpha + uLightning * 0.24);
        }
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const extMistPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(34.0, 11.2)), extMistMat);
  extMistPlane.position.set(0, 5.6, -6.08);
  exteriorGroup.add(extMistPlane);

  // ===========================================================================
  // 4. 体积光尘（H.createSunbeamDustMotes）、窗外飘雪星尘与窗框冷暖交辉晕光
  // ===========================================================================
  const moteDensity = isSoftware ? 0.65 : 1.0;
  const moteHandles = [];

  // 4a. 沿双哥特花窗斜射入室的丁达尔金尘书香粒子
  for (let i = 0; i < STUDY_WINDOWS.length; i++) {
    const ws = STUDY_WINDOWS[i];
    const beamMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(62 * moteDensity),
      width: ws.w * 1.18,
      height: 6.4,
      depth: 3.1,
      colors: ws.theme === 'starry'
        ? [0xffe7a8, 0xfff5db, 0x93c5fd, 0xbae6fd]
        : [0xffe49e, 0xbae6fd, 0xe0f2fe, 0xfff7df],
      size: 22,
      opacity: 0.68,
      speed: 0.25,
      seed: 411 + i * 37,
    });
    beamMotes.group.position.set(ws.x + Math.sin(ws.az) * 1.65, 3.65, -2.55);
    beamMotes.group.rotation.set(0.46, 0, ws.az);
    group.add(beamMotes.group);
    moteHandles.push({ handle: beamMotes, baseOpacity: 0.68, kind: 'interior' });
  }

  // 4b. 右侧星月露台高窗门斜入室内的银蓝星尘光雾
  const balconyMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(44 * moteDensity),
    width: 3.2,
    height: 4.4,
    depth: 3.4,
    colors: [0xbae6fd, 0xe0f2fe, 0x93c5fd, 0xfff2cc],
    size: 20,
    opacity: 0.56,
    speed: 0.22,
    seed: 589,
  });
  balconyMotes.group.position.set(14.6, 2.75, 0.4);
  group.add(balconyMotes.group);
  moteHandles.push({ handle: balconyMotes, baseOpacity: 0.56, kind: 'balcony' });

  // 4c. 窗外银蓝星尘微光层（严格位于 z = -8.4，衬托雪林与繁星）
  const extStarMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(92 * moteDensity),
    width: 24.0,
    height: 9.6,
    depth: 3.4,
    colors: [0xe0f2fe, 0x7dd3fc, 0xfff5cc, 0xc7d2fe],
    size: 26,
    opacity: 0.72,
    speed: 0.17,
    seed: 733,
  });
  extStarMotes.group.position.set(0, 5.7, -8.4);
  group.add(extStarMotes.group);
  moteHandles.push({ handle: extStarMotes, baseOpacity: 0.72, kind: 'exterior' });

  // 4d. 窗外持续轻盈飘落的北境细雪粒子（z ∈ [-10.4, -6.2]）
  const snowCount = Math.round(140 * moteDensity);
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount * 3);
  const snowPhase = new Float32Array(snowCount);
  let rngState = 27451;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let i = 0; i < snowCount; i++) {
    const i3 = i * 3;
    snowPos[i3] = (nextRand() - 0.5) * 24.0;
    snowPos[i3 + 1] = 1.2 + nextRand() * 9.8;
    snowPos[i3 + 2] = -6.25 - nextRand() * 4.1;
    snowVel[i3] = -0.24 - nextRand() * 0.26;
    snowVel[i3 + 1] = -0.45 - nextRand() * 0.48;
    snowVel[i3 + 2] = (nextRand() - 0.5) * 0.08;
    snowPhase[i] = nextRand() * Math.PI * 2;
  }
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0xeaf6ff,
    size: 0.31,
    transparent: true,
    opacity: 0.66,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  exteriorGroup.add(snowPoints);

  // 4e. 窗洞内口折射冷蓝/暮金柔辉精灵，强化室内暖炉与窗外雪夜的冷暖层次
  const windowGlows = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  for (let i = 0; i < STUDY_WINDOWS.length; i++) {
    const ws = STUDY_WINDOWS[i];
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: ws.theme === 'starry' ? 0xbae6fd : 0x93c5fd,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(ws.x, ws.y + 0.2, -5.36);
    sp.scale.set(ws.w * 2.1, ws.h * 1.22, 1);
    group.add(sp);
    windowGlows.push({ mat: spMat, phase: i * 1.9 });
  }

  // ===========================================================================
  // 5. 零 GC 预分配颜色 scratch 与实时帧更新
  // ===========================================================================
  const colMistTopDawn = new THREE.Color(0x4a7cc8);
  const colMistTopDusk = new THREE.Color(0x2b2d68);
  const colMistTopNight = new THREE.Color(0x0b1738);

  const colMistBotDawn = new THREE.Color(0xdbeafe);
  const colMistBotDusk = new THREE.Color(0x9a89cf);
  const colMistBotNight = new THREE.Color(0x2c5296);

  const colSnowIce = new THREE.Color(0xeaf6ff);
  const colSnowDusk = new THREE.Color(0xffdfc2);

  const colWinDawn = new THREE.Color(0xdbeafe);
  const colWinDusk = new THREE.Color(0xffcfa0);
  const colWinNight = new THREE.Color(0x7dd3fc);

  const tmpTop = new THREE.Color();
  const tmpBot = new THREE.Color();
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const fog = e.fogDensity || 0;
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.26;
    const lightning = e.lightningFlash || 0;

    // 5a. 更新窗外微弧全景画幅（精准跟随镜头 X 视差 + 昼夜调色）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -10.5, camMeta.maxX ?? 10.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      backdrop.material.emissiveIntensity =
        0.42 + sun * 0.24 + dusk * 0.18 + night * 0.16 + lightning * 0.55;
    }

    // 5b. 窗外暮蓝薄雾大气过渡层
    tmpTop.copy(colMistTopDawn);
    tmpBot.copy(colMistBotDawn);
    if (dusk > 0.01) {
      tmpTop.lerp(colMistTopDusk, dusk * 0.85);
      tmpBot.lerp(colMistBotDusk, dusk * 0.72);
    }
    if (night > 0.01) {
      tmpTop.lerp(colMistTopNight, night * 0.92);
      tmpBot.lerp(colMistBotNight, night * 0.88);
    }
    extMistMat.uniforms.uTime.value = elapsed;
    extMistMat.uniforms.uTopColor.value.copy(tmpTop);
    extMistMat.uniforms.uBotColor.value.copy(tmpBot);
    extMistMat.uniforms.uOpacity.value = 0.16 + fog * 0.26 + dusk * 0.09 + night * 0.1;
    extMistMat.uniforms.uLightning.value = lightning;

    // 5c. 窗外雪松随北境微风舒缓摇曳
    const windMul = 0.65 + wind * 1.45;
    for (let i = 0; i < swayingCedars.length; i++) {
      const sc = swayingCedars[i];
      sc.group.rotation.z = Math.sin(elapsed * 0.95 + sc.phase) * sc.amp * windMul;
    }

    // 5d. 室内外体积光尘粒子群
    for (let i = 0; i < moteHandles.length; i++) {
      const item = moteHandles[i];
      item.handle.update(safeDt, elapsed, e);
      if (item.handle.material && item.handle.material.uniforms && item.handle.material.uniforms.uOpacity) {
        const uOp = item.handle.material.uniforms.uOpacity;
        if (item.kind === 'exterior') {
          uOp.value = Math.min(0.94, item.baseOpacity * (0.72 + night * 0.42 + dusk * 0.26 + sun * 0.12));
        } else if (item.kind === 'balcony') {
          uOp.value = Math.min(0.85, item.baseOpacity * (0.68 + night * 0.36 + dusk * 0.24));
        }
      }
    }

    // 5e. 窗外北境轻雪飘落（零 GC 原地更新）
    tmpCol.copy(colSnowIce);
    if (dusk > 0.01) tmpCol.lerp(colSnowDusk, dusk * 0.36);
    snowMat.color.copy(tmpCol);
    snowMat.opacity = Math.min(0.88, 0.52 + night * 0.22 + dusk * 0.14 + fog * 0.12);

    const posAttr = snowGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.7 + wind * 1.3;
    for (let i = 0; i < snowCount; i++) {
      const i3 = i * 3;
      const ph = snowPhase[i];
      let x = arr[i3] + (snowVel[i3] * gust + Math.sin(elapsed * 0.9 + ph) * 0.26) * safeDt;
      let y = arr[i3 + 1] + snowVel[i3 + 1] * safeDt;
      let z = arr[i3 + 2] + (snowVel[i3 + 2] + Math.cos(elapsed * 0.6 + ph) * 0.07) * safeDt;

      if (y < 1.1) y = 11.0;
      if (x < -12.2) x = 12.2;
      else if (x > 12.2) x = -12.2;
      if (z < -10.5) z = -6.25;
      else if (z > -6.2) z = -10.4;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 5f. 窗洞折射光晕随昼夜与闪电柔和律动
    tmpCol.copy(colWinDawn);
    if (dusk > 0.01) tmpCol.lerp(colWinDusk, dusk * 0.68);
    if (night > 0.01) tmpCol.lerp(colWinNight, night * 0.82);
    const glowBase = 0.22 + sun * 0.12 + dusk * 0.14 + night * 0.12 + lightning * 0.36;
    for (let i = 0; i < windowGlows.length; i++) {
      const wg = windowGlows[i];
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.72, glowBase * (0.9 + 0.1 * Math.sin(elapsed * 1.9 + wg.phase)));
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
 * js/world3d/layers/study/near.js
 * 三层精修 · 近景框景与中景建筑精修层（R2 + R3 + R4 + R7）— 公爵府 · 三千册图书室（study）
 *
 * 核心层次：
 * 1. R2 前景电影级框景（严格 z = 4.25 > walkBounds.maxZ + 0.5，中央 11m 净空确保 4 机位零遮挡）：
 *    三跨橡木与雕花石材哥特拱廊（H.createExtrudedGothicArch）+ 深皇家蓝金流苏丝绒帷幕
 *    （H.createDrapedFabricBanner）+ 顶部雕花檐口横梁，吃足 HD-2D 移轴景深虚化。
 * 2. R3 中景建筑立面解积木化（仅用合法 PBR 键 walnut / ashlar / marble）：
 *    - 为双哥特彩绘花窗与中央纹章挂毯神龛加装斜角哥特窗肋/尖拱（H.createExtrudedGothicArch）；
 *    - 精修二楼木回廊雕花护栏面板、曲线牛腿托架、穹顶拱梁托饰与书架顶冠线脚；
 *    - 为西侧石壁炉增建雪瓷大理石哥特壁炉拱框、齿饰线脚与黄铜护火栏；
 *    - 为东西两侧实体出口门廊补充斜角哥特拱套。
 * 3. R4 地坪与扎根接触光影：
 *    - 长毯黄铜压毯杆、书案/中央地毯铜压角与星盘圆毯外缘黄铜刻度嵌环；
 *    - 为全部书架、立柱、书案、天球仪、阅览台、壁炉、盆栽、烛台、书堆与前景拱柱铺设 H.createContactShadowDecal。
 * 4. 零新增 PointLight、零每帧 GC、全量 tracker 托管释放。
 */

function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'study_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -16.0,
    maxX: 16.0,
    minZ: -2.2,
    maxZ: 2.6,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 0.5），稳坐于 z<=8.05 地板之上
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 1.65, 4.25);

  // 安全克隆共享 PBR 贴图，绝不污染 worldTex 共享缓存
  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;

  // ===========================================================================
  // 共享 PBR 微浮雕材质库（全由 tracker 统一托管释放）
  // ===========================================================================
  const mats = {
    carvedWalnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b2214,
      bumpMap: walnutBump,
      bumpScale: 0.028,
      roughnessMap: walnutRough,
      roughness: 0.54,
      metalness: 0.07,
    })),
    warmWalnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x56341f,
      bumpMap: walnutBump,
      bumpScale: 0.024,
      roughnessMap: walnutRough,
      roughness: 0.5,
      metalness: 0.07,
    })),
    friezeWalnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x341e12,
      bumpMap: cloneRepeatMap(walnutBump, 14, 1),
      bumpScale: 0.032,
      roughnessMap: cloneRepeatMap(walnutRough, 14, 1),
      roughness: 0.58,
      metalness: 0.06,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4dfee,
      bumpMap: ashlarBump,
      bumpScale: 0.034,
      roughnessMap: ashlarRough,
      roughness: 0.58,
      metalness: 0.07,
    })),
    snowMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xedf3fb,
      bumpMap: marbleBump,
      bumpScale: 0.024,
      roughnessMap: marbleRough,
      roughness: 0.3,
      metalness: 0.06,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe5f2,
      bumpMap: marbleBump,
      bumpScale: 0.028,
      roughnessMap: marbleRough,
      roughness: 0.38,
      metalness: 0.06,
    })),
    gildedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdcb45c,
      roughness: 0.26,
      metalness: 0.88,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8f6934,
      roughness: 0.36,
      metalness: 0.84,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xedd288,
      roughness: 0.22,
      metalness: 0.9,
    })),
  };

  // 垂坠织物动画队列
  const swayingFabrics = [];
  function registerFabric(bannerHandle, phase, draftScale = 1.0) {
    if (bannerHandle && typeof bannerHandle.update === 'function') {
      swayingFabrics.push({ handle: bannerHandle, phase, draftScale });
    }
  }

  // 接触阴影快捷放置器
  function addContactShadow(x, z, w, d, opacity = 0.42, { shape = 'oval', y = 0.009, rotY = 0, color = 0x101828 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // ===========================================================================
  // 1. R2 前景电影级框景：三跨哥特图书室门廊拱框 + 深皇家蓝金流苏丝绒帷幕
  //    中央主跨净宽 11.0m（内缘 ±5.50m），完整留空中央阅览台、双彩窗、公爵书案与天球仪！
  //    左右拱柱落于 ±6.02m、帷幕紧贴 ±5.16m，四机位（hero/near/props/far）零遮挡！
  // ===========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'study_near_foreground_portal';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -11.47, width: 9.86 },
    { x: 0.0, width: 11.0 },
    { x: 11.47, width: 9.86 },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const spec = frontArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 8.55,
      frameWidth: 0.52,
      depth: 0.54,
      springRatio: 0.62,
      color: 0x4b2e1c,
      accentColor: 0xe5c16b,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 双联拱柱接缝处精雕胡桃木线脚、雪瓷大理石柱础与鎏金星纹柱头
  const coupledPierXs = [-6.02, 6.02];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.22, 5.2, 0.72));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.38, 0.28, 0.84));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.26, 0.84));
  const seamGoldGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.07, 0.88));
  const seamCrestGeo = tracker.geo(new THREE.OctahedronGeometry(0.21, 0));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const shaft = new THREE.Mesh(seamShaftGeo, mats.carvedWalnut);
    shaft.position.set(px, 2.62, frontArchZ);
    const base = new THREE.Mesh(seamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.14, frontArchZ);
    const cap = new THREE.Mesh(seamCapGeo, mats.warmWalnut);
    cap.position.set(px, 5.32, frontArchZ);
    const goldBand = new THREE.Mesh(seamGoldGeo, mats.champagneGold);
    goldBand.position.set(px, 5.48, frontArchZ);
    const crest = new THREE.Mesh(seamCrestGeo, mats.champagneGold);
    crest.position.set(px, 7.62, frontArchZ + 0.36);
    crest.scale.set(0.85, 1.35, 0.45);
    fgGroup.add(shaft, base, cap, goldBand, crest);
  }

  // 前景顶部连续雕花橡木檐口横梁，严丝合缝衔接到 y=10.1 穹顶天花
  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.8, 1.32, 0.68)), mats.friezeWalnut);
  fgFrieze.position.set(0, 9.21, frontArchZ);
  const fgGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.9, 0.075, 0.74)), mats.champagneGold);
  fgGoldFillet.position.set(0, 8.54, frontArchZ);
  const fgCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.0, 0.22, 0.8)), mats.carvedWalnut);
  fgCrown.position.set(0, 9.96, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldFillet, fgCrown);

  // 前景深皇家蓝金流苏丝绒垂坠帷幕（z = frontArchZ - 0.52 = 3.73，紧贴拱柱内缘）
  const fgCurtainZ = frontArchZ - 0.52;
  const fgCurtains = [
    { x: -15.96, w: 0.92, side: -1, phase: 0.4 },
    { x: -6.86, w: 0.92, side: 1, phase: 1.2 },
    { x: -5.18, w: 0.9, side: -1, phase: 2.1 }, // 主景左侧框景帷幕（内缘 -4.73）
    { x: 5.18, w: 0.9, side: 1, phase: 3.0 },   // 主景右侧框景帷幕（内缘 +4.73）
    { x: 6.86, w: 0.92, side: -1, phase: 3.8 },
    { x: 15.96, w: 0.92, side: 1, phase: 4.6 },
  ];

  const tieBandGeo = tracker.geo(new THREE.TorusGeometry(0.26, 0.024, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.052, 8, 8));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.044, 0.24, 8));

  for (let i = 0; i < fgCurtains.length; i++) {
    const cc = fgCurtains[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: 5.26,
      primaryColor: '#122f78',
      accentColor: '#e8c776',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.14,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 2.94, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.68);

    const tieRing = new THREE.Mesh(tieBandGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.18, 0.56, 1.0);
    tieRing.position.set(cc.x, 2.28, fgCurtainZ + 0.03);
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.gildedBrass);
    tieBoss.position.set(cc.x - cc.side * 0.31, 2.28, fgCurtainZ + 0.06);
    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tieTassel.position.set(cc.x - cc.side * 0.31, 2.08, fgCurtainZ + 0.06);
    fgGroup.add(tieRing, tieBoss, tieTassel);
  }

  // 主跨上沿左右拱角斜挂丝绒金流苏垂幔（仅饰左上/右上景深角，绝不挡高窗与吊灯）
  [-1, 1].forEach((side, si) => {
    const swag = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 1.65,
      height: 0.72,
      primaryColor: '#122f78',
      accentColor: '#e8c776',
      emblem: 'none',
      pleats: 4,
      foldDepth: 0.08,
      tieBack: false,
      fringe: true,
      withRod: false,
      anchor: 'center',
    });
    swag.position.set(side * 4.46, 6.95, frontArchZ - 0.48);
    swag.rotation.z = side * 0.44;
    fgGroup.add(swag);
    registerFabric(swag, si * 1.9 + 0.6, 0.32);
  });

  // ===========================================================================
  // 2. R3 中景建筑立面解积木化：哥特窗肋、书阁尖拱、回廊雕花、壁炉雪瓷线脚
  // ===========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'study_near_midground_architecture';
  group.add(midGroup);

  // 2a. 双哥特彩绘花窗（x = ±5.35）加装立体斜角哥特窗肋与四叶草尖拱（z = -4.96，避让回廊栈桥 -4.54）
  [-5.35, 5.35].forEach((wx) => {
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 2.44,
      height: 7.72,
      frameWidth: 0.21,
      depth: 0.2,
      springRatio: 0.74,
      color: 0xdce6f4,
      accentColor: 0xe5c16b,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wx, 1.58, -4.96);
    midGroup.add(winArch);

    // 雕花雪瓷窗台滴水线与金色托条
    const sillTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.04, 0.12, 0.36)), mats.ashlarTrim);
    sillTrim.position.set(wx, 1.54, -4.94);
    const sillGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.08, 0.036, 0.39)), mats.champagneGold);
    sillGold.position.set(wx, 1.46, -4.93);
    midGroup.add(sillTrim, sillGold);
  });

  // 2b. 中央维斯特利亚纹章挂毯神龛加装雕花橡木尖拱龛框（x = 0, y = 0.35..4.55, z = -5.12）
  const shrineArch = H.createExtrudedGothicArch(tracker, {
    width: 1.54,
    height: 4.24,
    frameWidth: 0.15,
    depth: 0.18,
    springRatio: 0.72,
    color: 0x3b2214,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  shrineArch.position.set(0, 0.34, -5.12);
  midGroup.add(shrineArch);

  // 2c. 书墙上下层 15 组橡木书阁顶冠雕花线脚 + 鎏金藏书区铭牌（彻底打破方块书架边缘）
  const lowerShelfXs = [-14.75, -8.35, -2.3, 2.3, 8.35, 11.55, 14.75];
  const upperShelfXs = [-14.75, -11.55, -8.35, -2.3, 2.3, 8.35, 11.55, 14.75];
  const crownGeo = tracker.geo(new THREE.BoxGeometry(2.96, 0.14, 0.88));
  const crownGoldGeo = tracker.geo(new THREE.BoxGeometry(2.98, 0.038, 0.92));
  const shelfPlinthGeo = tracker.geo(new THREE.BoxGeometry(2.94, 0.14, 0.86));
  const shelfPlaqueGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.11, 0.04));

  for (let i = 0; i < lowerShelfXs.length; i++) {
    const sx = lowerShelfXs[i];
    const crown = new THREE.Mesh(crownGeo, mats.carvedWalnut);
    crown.position.set(sx, 4.44, -4.98);
    const gold = new THREE.Mesh(crownGoldGeo, mats.gildedBrass);
    gold.position.set(sx, 4.37, -4.97);
    const plinth = new THREE.Mesh(shelfPlinthGeo, mats.carvedWalnut);
    plinth.position.set(sx, 0.07, -4.98);
    const plaque = new THREE.Mesh(shelfPlaqueGeo, mats.champagneGold);
    plaque.position.set(sx, 4.44, -4.53);
    midGroup.add(crown, gold, plinth, plaque);
  }
  for (let i = 0; i < upperShelfXs.length; i++) {
    const sx = upperShelfXs[i];
    const crown = new THREE.Mesh(crownGeo, mats.carvedWalnut);
    crown.position.set(sx, 9.18, -4.98);
    const gold = new THREE.Mesh(crownGoldGeo, mats.gildedBrass);
    gold.position.set(sx, 9.1, -4.97);
    const plaque = new THREE.Mesh(shelfPlaqueGeo, mats.champagneGold);
    plaque.position.set(sx, 9.18, -4.53);
    midGroup.add(crown, gold, plaque);
  }

  // 2d. 二楼橡木回廊雕花精修：曲线卷草承托牛腿（ExtrudeGeometry）+ 护栏鎏金花饰 + 壁柱雪瓷柱础
  const corbelShape = new THREE.Shape();
  corbelShape.moveTo(0, 0);
  corbelShape.lineTo(0.82, 0);
  corbelShape.lineTo(0.82, -0.14);
  corbelShape.quadraticCurveTo(0.42, -0.22, 0.24, -0.58);
  corbelShape.quadraticCurveTo(0.14, -0.78, 0, -0.86);
  corbelShape.closePath();
  const scrollCorbelGeo = tracker.geo(new THREE.ExtrudeGeometry(corbelShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  // 将 2D +X 朝向 +Z（从后墙向前探出托住二楼回廊）
  scrollCorbelGeo.rotateY(-Math.PI * 0.5);
  scrollCorbelGeo.translate(0.08, 0, 0);

  const pilasterXs = [-16.3, -13.15, -9.95, -6.78, -3.9, -0.82, 0.82, 3.9, 6.78, 9.95, 13.15, 16.3];
  const pilBaseGeo = tracker.geo(new THREE.BoxGeometry(0.5, 0.26, 0.58));
  const pilFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 4.2, 8));
  const railRosetteGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));

  for (let i = 0; i < pilasterXs.length; i++) {
    const px = pilasterXs[i];
    // 雕花曲线承托牛腿（替换生硬斜块视觉）
    const scroll = new THREE.Mesh(scrollCorbelGeo, mats.warmWalnut);
    scroll.position.set(px, 4.48, -4.64);
    // 壁柱底层雪瓷大理石柱础 + 双道竖向半圆木肋
    const pBase = new THREE.Mesh(pilBaseGeo, mats.marblePlinth);
    pBase.position.set(px, 0.13, -4.74);
    const ribL = new THREE.Mesh(pilFluteGeo, mats.warmWalnut);
    ribL.position.set(px - 0.11, 2.38, -4.56);
    const ribR = new THREE.Mesh(pilFluteGeo, mats.warmWalnut);
    ribR.position.set(px + 0.11, 2.38, -4.56);
    // 二楼栏杆立柱鎏金菱徽
    const ros = new THREE.Mesh(railRosetteGeo, mats.champagneGold);
    ros.position.set(px, 5.2, -3.45);
    ros.scale.set(0.85, 1.25, 0.45);
    midGroup.add(scroll, pBase, ribL, ribR, ros);
  }

  // 二楼回廊檐口下沿连续木雕齿饰（InstancedMesh 高性能微浮雕，避开双花窗前栈桥）
  {
    const dentilXs = [];
    for (let dx = -16.1; dx <= 16.1; dx += 0.52) {
      if (Math.abs(Math.abs(dx) - 5.35) < 1.55) continue;
      dentilXs.push(dx);
    }
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.13, 0.15));
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.warmWalnut, dentilXs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentilXs.length; i++) {
      dummy.position.set(dentilXs[i], 4.42, -3.54);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentilInst);
  }

  // 穹顶 7 道承重横梁与上檐过渡处补建曲弧雕花拱托（消除直角生硬交接）
  const beamXs = [-14.4, -9.6, -4.8, 0.0, 4.8, 9.6, 14.4];
  const archBracketGeo = tracker.geo(new THREE.TorusGeometry(0.75, 0.09, 8, 16, Math.PI * 0.5));
  for (let i = 0; i < beamXs.length; i++) {
    const bx = beamXs[i];
    const bBack = new THREE.Mesh(archBracketGeo, mats.carvedWalnut);
    bBack.rotation.y = Math.PI * 0.5;
    bBack.rotation.z = Math.PI;
    bBack.position.set(bx, 9.55, -4.95);
    const bGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.06, 0.24)), mats.champagneGold);
    bGold.position.set(bx, 9.44, -4.1);
    midGroup.add(bBack, bGold);
  }

  // 2e. 西侧雕花雪瓷石壁炉（x = -11.55, z = -4.82）雪瓷大理石线脚与黄铜护火栏精修
  const hearthGroup = new THREE.Group();
  hearthGroup.position.set(-11.55, 0, -4.82);
  midGroup.add(hearthGroup);

  // 炉口斜角雪瓷哥特拱套
  const hearthArch = H.createExtrudedGothicArch(tracker, {
    width: 1.56,
    height: 1.98,
    frameWidth: 0.22,
    depth: 0.24,
    springRatio: 0.62,
    color: 0xf1f5fc,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  hearthArch.position.set(0, 0.04, 0.42);
  hearthGroup.add(hearthArch);

  // 雪瓷大理石炉台底板 + 炉楣分层雕花线脚 + 金线镶边
  const hearthSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.15, 0.08, 1.38)), mats.snowMarble);
  hearthSlab.position.set(0, 0.04, 0.28);
  hearthSlab.receiveShadow = true;
  const mantelMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.08, 0.14, 1.06)), mats.snowMarble);
  mantelMold.position.set(0, 2.24, 0.06);
  const mantelGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.12, 0.036, 1.1)), mats.champagneGold);
  mantelGold.position.set(0, 2.33, 0.07);
  hearthGroup.add(hearthSlab, mantelMold, mantelGold);

  // 炉楣下齿饰雪瓷雕块
  for (let dx = -1.26; dx <= 1.27; dx += 0.28) {
    const dent = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.1, 0.12)), mats.ashlarTrim);
    dent.position.set(dx, 2.02, 0.52);
    hearthGroup.add(dent);
  }

  // 精致低矮黄铜护火围栏（优雅曲线栏杆与球顶柱）
  const fenderBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 2.25, 10)), mats.gildedBrass);
  fenderBar.rotation.z = Math.PI * 0.5;
  fenderBar.position.set(0, 0.26, 0.78);
  const fenderLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.3, 0.04, 0.06)), mats.antiqueBronze);
  fenderLow.position.set(0, 0.1, 0.78);
  hearthGroup.add(fenderBar, fenderLow);
  [-1.12, -0.56, 0.0, 0.56, 1.12].forEach((fx) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, 0.24, 8)), mats.gildedBrass);
    post.position.set(fx, 0.2, 0.78);
    const orb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.04, 8, 8)), mats.champagneGold);
    orb.position.set(fx, 0.34, 0.78);
    hearthGroup.add(post, orb);
  });

  // 2f. 东西两侧实体出口门廊补充斜角哥特拱套（提升东西端墙立体建筑感）
  const westDoorArch = H.createExtrudedGothicArch(tracker, {
    width: 3.16,
    height: 6.15,
    frameWidth: 0.28,
    depth: 0.32,
    springRatio: 0.76,
    color: 0x3b2214,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  westDoorArch.position.set(-16.72, 0, 0.4);
  westDoorArch.rotation.y = Math.PI * 0.5;
  midGroup.add(westDoorArch);

  const eastDoorArch = H.createExtrudedGothicArch(tracker, {
    width: 3.22,
    height: 6.35,
    frameWidth: 0.28,
    depth: 0.32,
    springRatio: 0.76,
    color: 0xe3ebf6,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  eastDoorArch.position.set(16.72, 0, 0.4);
  eastDoorArch.rotation.y = -Math.PI * 0.5;
  midGroup.add(eastDoorArch);

  // ===========================================================================
  // 3. R4 地坪修边：长毯黄铜压杆、地毯铜压角与星盘圆毯外缘铜环
  // ===========================================================================
  const trimGroup = new THREE.Group();
  trimGroup.name = 'study_near_floor_brass_trim';
  group.add(trimGroup);

  // 3a. 横向通行皇家长毯（x∈[-14.5,+14.5], z∈[-0.375,+1.475]）低矮黄铜压毯杆（y <= 0.042m，绝不绊脚）
  const rodXs = [-14.25, -10.8, -7.2, -3.6, 3.6, 7.2, 10.8, 14.25];
  const rodGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.94, 10));
  rodGeo.rotateX(Math.PI * 0.5);
  const rodInst = new THREE.InstancedMesh(rodGeo, mats.gildedBrass, rodXs.length);
  const clampGeo = tracker.geo(new THREE.BoxGeometry(0.09, 0.022, 0.1));
  const clampInst = new THREE.InstancedMesh(clampGeo, mats.antiqueBronze, rodXs.length * 2);
  const finialGeo = tracker.geo(new THREE.SphereGeometry(0.028, 8, 8));
  const finialInst = new THREE.InstancedMesh(finialGeo, mats.champagneGold, rodXs.length * 2);
  const dummy = new THREE.Object3D();

  let endIdx = 0;
  for (let i = 0; i < rodXs.length; i++) {
    const rx = rodXs[i];
    dummy.position.set(rx, 0.028, 0.55);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rodInst.setMatrixAt(i, dummy.matrix);

    [-0.41, 1.51].forEach((ez) => {
      dummy.position.set(rx, 0.014, ez);
      dummy.updateMatrix();
      clampInst.setMatrixAt(endIdx, dummy.matrix);

      dummy.position.set(rx, 0.028, ez + (ez < 0.5 ? -0.05 : 0.05));
      dummy.updateMatrix();
      finialInst.setMatrixAt(endIdx, dummy.matrix);
      endIdx++;
    });
  }
  rodInst.instanceMatrix.needsUpdate = true;
  clampInst.instanceMatrix.needsUpdate = true;
  finialInst.instanceMatrix.needsUpdate = true;
  trimGroup.add(rodInst, clampInst, finialInst);

  // 3b. 公爵书案地毯与中央阅览台毯四角鎏金铜压角
  const cornerPlateGeo = tracker.geo(new THREE.BoxGeometry(0.26, 0.014, 0.26));
  const rectCarpets = [
    { cx: -6.4, cz: -2.05, hw: 2.74, hd: 2.09 },
    { cx: 0.0, cz: -1.5, hw: 2.14, hd: 2.24 },
  ];
  for (let c = 0; c < rectCarpets.length; c++) {
    const rc = rectCarpets[c];
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const cp = new THREE.Mesh(cornerPlateGeo, mats.gildedBrass);
      cp.position.set(rc.cx + sx * rc.hw, 0.022, rc.cz + sz * rc.hd);
      trimGroup.add(cp);
    });
  }

  // 3c. 天球仪星盘圆毯外缘低矮黄铜星环修边（r = 2.55, y = 0.02）
  const armRugRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.55, 0.022, 8, 56)), mats.gildedBrass);
  armRugRim.rotation.x = Math.PI * 0.5;
  armRugRim.position.set(6.2, 0.022, -2.25);
  trimGroup.add(armRugRim);

  // ===========================================================================
  // 4. R4 全面接触阴影贴片（H.createContactShadowDecal）：彻底消除全部悬浮感
  // ===========================================================================

  // 4a. 全部 7 组下层橡木书架 + 双花窗矮柜 + 12 根后墙壁柱
  for (let i = 0; i < lowerShelfXs.length; i++) {
    addContactShadow(lowerShelfXs[i], -4.64, 3.12, 1.18, 0.44, { shape: 'rect', y: 0.009 });
  }
  [-5.35, 5.35].forEach((wx) => {
    addContactShadow(wx, -4.66, 2.95, 1.12, 0.4, { shape: 'rect', y: 0.009 });
  });
  for (let i = 0; i < pilasterXs.length; i++) {
    addContactShadow(pilasterXs[i], -4.52, 0.86, 0.92, 0.42, { shape: 'rect', y: 0.01 });
  }

  // 4b. 核心家具：中央霜纹阅览台、公爵书案、高背扶手椅、黄铜天球仪、西侧壁炉与原有茶几
  addContactShadow(0.0, -2.85, 3.65, 3.65, 0.46, { shape: 'oval', y: 0.019 });
  addContactShadow(-6.4, -2.65, 3.85, 1.92, 0.48, { shape: 'rect', y: 0.02 });
  addContactShadow(-6.4, -3.55, 1.38, 1.28, 0.44, { shape: 'oval', y: 0.02 });
  addContactShadow(6.2, -2.65, 2.42, 2.42, 0.48, { shape: 'oval', y: 0.021 });
  addContactShadow(-11.55, -4.48, 3.45, 1.62, 0.48, { shape: 'rect', y: 0.01 });
  addContactShadow(-11.55, -2.75, 1.18, 1.18, 0.44, { shape: 'oval', y: 0.01 });

  // 4c. 原有 4 盆落地绿植、8 堆精装书摞、2 座落地多头烛台、2 张前景木凳与东西门阶
  [
    [-15.3, -3.5, 1.25],
    [-9.9, -3.75, 1.08],
    [9.9, -3.75, 1.08],
    [15.2, -3.5, 1.25],
  ].forEach(([px, pz, sz]) => {
    addContactShadow(px, pz, sz, sz, 0.44, { shape: 'oval', y: 0.01 });
  });

  [
    [-13.6, -2.9], [-8.6, -3.4], [-3.7, -3.45], [3.8, -3.45],
    [8.8, -3.1], [12.4, -3.2], [-12.2, 3.85], [12.2, 3.85],
  ].forEach(([bx, bz]) => {
    addContactShadow(bx, bz, 0.88, 0.82, 0.42, { shape: 'oval', y: 0.01 });
  });

  [[-13.4, -2.5], [11.6, -2.65]].forEach(([cx, cz]) => {
    addContactShadow(cx, cz, 0.96, 0.96, 0.44, { shape: 'oval', y: 0.01 });
  });

  [-10.94, 10.94].forEach((fx) => {
    addContactShadow(fx, 4.15, 1.85, 0.95, 0.42, { shape: 'rect', y: 0.01, rotY: fx < 0 ? 2.8 : -2.8 });
  });

  addContactShadow(-16.45, 0.4, 1.25, 3.55, 0.4, { shape: 'rect', y: 0.01 });
  addContactShadow(16.45, 0.4, 1.25, 3.55, 0.4, { shape: 'rect', y: 0.01 });

  // 4d. 前景拱柱接触阴影 + 长毯两侧与后墙踢脚线柔和咬地影带
  [-16.92, -6.02, 6.02, 16.92].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.82, 1.22, 0.46, { shape: 'rect', y: 0.009 });
  });

  for (let i = 0; i < 5; i++) {
    const segX = -11.6 + i * 5.8;
    addContactShadow(segX, -0.45, 6.1, 0.38, 0.3, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, 1.55, 6.1, 0.38, 0.3, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, -5.18, 6.4, 0.42, 0.28, { shape: 'rect', y: 0.007 });
  }

  // ===========================================================================
  // 5. 零 GC 实时帧更新：室内气流轻拂前景丝绒帷幕与垂幔
  // ===========================================================================
  const draftEnv = { windStrength: 0.22 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.34;
    const n = swayingFabrics.length;
    if (n === 0) return;

    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < n; i += stride) {
      const item = swayingFabrics[i];
      draftEnv.windStrength = baseDraft * item.draftScale;
      item.handle.update(elapsed + item.phase, draftEnv);
    }
    frameTick++;
  }

  function dispose() {
    swayingFabrics.length = 0;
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
 * js/world3d/layers/study/props.js
 * 三层精修 · 英雄级细致物品景、书香烟火与原著微交互层（R4 + R5 + R6 + R7 + R8）
 * 场景：公爵府 · 三千册图书室（study）
 *
 * 契约：
 * - 零外部模块引入语句；仅导出 enhanceProps(THREE, ctx, built)
 * - 全三层合计新增 PointLight <= 2（isSoftware 下严格为 0）
 * - 每件落地摆件与桌面器物均配备 H.createContactShadowDecal 接触阴影
 * - 全部新建几何体 / 材质 / 贴图由 H.createTracker() 托管并于 dispose() 彻底释放
 * - 严禁遮挡 walkBounds 通行廊道、3 处出口传送门与既有 5 处微交互
 */

const ASTRAL_MANUSCRIPT_NOTES = [
  '摊开羊皮星图手稿，空白处密密麻麻写着前些日子推演的水冰魔力回路——把元素视作流动的细丝而非蛮力倾泻，施法时的滞涩感果然轻了不少。',
  '指尖轻拨案头的微缩黄铜天文仪，北境冬季星位与圣阿斯拉王都的经纬在铜环间缓缓错位。过几年便要去那座学院念书了，在那之前，先把基础理论悄悄补扎实吧。',
  '星图夹页里压着一片风干的雪松针叶，纸角批着一行工整小字：“等掌握足够自保的冰系魔法，就能安心在暖烘烘的屋子里看书偷懒了。”',
];

const HEARTH_TEA_POETRY_NOTES = [
  '壁炉柴火噼啪作响，雪瓷茶壶里的蜜桃红茶还冒着细白热气。比起贵族茶会上的客套寒暄，果然还是捧着旧诗集赖在炉火边发呆最令人舒心。',
  '翻开书脊微微泛软的北境旧诗集，铜书签停在一首写冬日炉烟与雪原归灯的短诗上。转生到这个世界之后，能拥有这样安静温暖的午后，就已经很奢侈了呢。',
  '三层瓷盘里的奶油马卡龙只剩最后两枚，空气里混着红茶香、旧羊皮纸味与松木炭火的暖意。若以后的日子也能一直像这间图书室一样安稳悠闲，那就再好不过了。',
];

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'study_layer_props';

  const updaters = [];
  const restorers = [];

  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => {
      mesh.visible = prevVisible;
    });
  }

  // ===========================================================================
  // 0. 可逆替换原场景粗糙低模占位物（仅视觉网格，绝不动交互/出口/光源，dispose 100% 复原）
  //    ① 西侧石壁炉硬边圆锥火焰 -> 柔和多层 GLSL 流动有机炉火与炭火余晖
  //    ② 4 盆落地绿植低模多面体球块 -> 多层绘本感茂密室内绿植叶簇（H.createLayeredFoliageCluster）
  // ===========================================================================
  const plantAnchors = [
    { x: -15.3, z: -3.5, scale: 1.15, seed: 401 },
    { x: -9.9, z: -3.75, scale: 0.95, seed: 419 },
    { x: 9.9, z: -3.75, scale: 0.95, seed: 433 },
    { x: 15.2, z: -3.5, scale: 1.15, seed: 449 },
  ];
  let replacedCones = 0;
  let replacedPlantBlobs = 0;

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      obj.getWorldPosition(tmpW);

      // ① 识别壁炉硬边圆锥火焰（x≈-11.55, z≈-4.74, y∈[0.1,1.1]）
      if (
        gType === 'ConeGeometry' &&
        Math.abs(tmpW.x - (-11.55)) < 0.7 &&
        Math.abs(tmpW.z - (-4.75)) < 0.65 &&
        tmpW.y > 0.1 && tmpW.y < 1.15
      ) {
        hideTemporarily(obj);
        replacedCones++;
        return;
      }

      // ② 识别 4 盆落地绿植的平直着色二十面体球块（精准匹配坐标，绝不误伤天球仪地球核）
      if (gType === 'IcosahedronGeometry' && tmpW.y > 1.0 && tmpW.y < 2.95 && tmpW.z < -3.0) {
        for (let p = 0; p < plantAnchors.length; p++) {
          const pa = plantAnchors[p];
          if (Math.hypot(tmpW.x - pa.x, tmpW.z - pa.z) < 0.85) {
            hideTemporarily(obj);
            replacedPlantBlobs++;
            break;
          }
        }
      }
    });
  }

  // ① 柔和多层流动 GLSL 炉火火焰（零硬边圆锥感，含跃动火舌、炽金内核与暖红灰烬底光）
  let organicFlameMat = null;
  if (replacedCones > 0) {
    organicFlameMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 1.0 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float sway = sin(uTime * 5.2 + uv.y * 6.5 + position.x * 4.0) * 0.065 * uv.y;
          p.x += sway;
          p.z += cos(uTime * 4.4 + uv.y * 5.0) * 0.035 * uv.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uIntensity;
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
          vec2 uv = vUv;
          float n1 = noise(vec2(uv.x * 4.2, uv.y * 3.8 - uTime * 3.4));
          float n2 = noise(vec2(uv.x * 8.5 + 2.3, uv.y * 7.2 - uTime * 5.6));
          float turb = n1 * 0.65 + n2 * 0.35;

          float cx = abs(uv.x - 0.5) * 2.0;
          float taper = mix(0.88, 0.06, pow(uv.y, 0.85));
          float shape = smoothstep(taper + 0.14, max(0.0, taper - 0.22), cx + (turb - 0.5) * 0.42 * (0.35 + uv.y));
          float vFade = smoothstep(0.0, 0.18, uv.y) * smoothstep(1.0, 0.32, uv.y);
          float alpha = shape * vFade * (0.72 + 0.28 * turb);
          if (alpha < 0.02) discard;

          vec3 colOuter = vec3(0.95, 0.28, 0.05);
          vec3 colMid = vec3(1.0, 0.62, 0.14);
          vec3 colCore = vec3(1.0, 0.94, 0.68);
          float coreMask = smoothstep(0.62, 0.08, cx) * smoothstep(0.75, 0.1, uv.y);
          vec3 col = mix(colOuter, colMid, smoothstep(0.15, 0.72, alpha));
          col = mix(col, colCore, coreMask * 0.78);
          gl_FragColor = vec4(col * (0.95 + 0.25 * uIntensity), alpha * 0.86);
        }
      `,
    }));

    const flameGroup = new THREE.Group();
    flameGroup.position.set(-11.55, 0.26, -4.72);
    const flameGeo = tracker.geo(new THREE.PlaneGeometry(0.96, 1.08, 6, 10));
    flameGeo.translate(0, 0.48, 0);
    const flameAngles = [0.0, 0.48, -0.48];
    for (let f = 0; f < flameAngles.length; f++) {
      const fm = new THREE.Mesh(flameGeo, organicFlameMat);
      fm.rotation.y = flameAngles[f];
      fm.position.set((f - 1) * 0.14, 0, f === 0 ? 0.04 : -0.02);
      fm.scale.set(f === 0 ? 1.0 : 0.78, f === 0 ? 1.04 : 0.86, 1);
      flameGroup.add(fm);
    }
    group.add(flameGroup);
  }

  // ② 4 盆落地绿植替换冠层（绘本感深翠绿与银灰叶簇，协调胡桃木与雪瓷调性）
  const replacedPlantCanopies = [];
  if (replacedPlantBlobs > 0) {
    for (let i = 0; i < plantAnchors.length; i++) {
      const pa = plantAnchors[i];
      const canopy = H.createLayeredFoliageCluster(tracker, {
        variant: 'canopy',
        style: 'oak',
        width: 1.42 * pa.scale,
        height: 1.24 * pa.scale,
        depth: 1.26 * pa.scale,
        layers: 9,
        color: 0xd0e8dd,
        swayAmp: 0.018,
        withShadow: false,
        seed: pa.seed,
      });
      canopy.position.set(pa.x, 1.72 * pa.scale, pa.z);
      group.add(canopy);
      replacedPlantCanopies.push({ handle: canopy, phase: i * 1.4 });
    }
  }

  // ===========================================================================
  // 程序化高精 Canvas 贴图工坊（严格 DOM 防护，支持 Node 无 DOM 冒烟测试）
  // ===========================================================================
  function makeAstralScrollTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 320;
    const g = c.getContext('2d');
    if (!g) return null;

    // 温暖羊皮纸底色与做旧卷边暗影
    const bg = g.createLinearGradient(0, 0, 512, 320);
    bg.addColorStop(0.0, '#efe1c2');
    bg.addColorStop(0.5, '#f8efda');
    bg.addColorStop(1.0, '#ead7b2');
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 320);

    // 皇家蓝与暗金双框线
    g.strokeStyle = '#1b3f8c';
    g.lineWidth = 4;
    g.strokeRect(16, 16, 480, 288);
    g.strokeStyle = '#b98932';
    g.lineWidth = 1.6;
    g.strokeRect(24, 24, 464, 272);

    // 左侧：手绘北境星盘与冰晶魔力回路圆图
    const cx = 152;
    const cy = 160;
    g.strokeStyle = '#1d4ed8';
    g.lineWidth = 2.2;
    g.beginPath(); g.arc(cx, cy, 94, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(cx, cy, 74, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#b98932';
    g.lineWidth = 1.5;
    g.beginPath(); g.arc(cx, cy, 46, 0, Math.PI * 2); g.stroke();

    // 黄道星线与节点
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.strokeStyle = i % 2 === 0 ? 'rgba(29,78,216,0.55)' : 'rgba(185,137,50,0.45)';
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
      g.lineTo(cx + Math.cos(a) * 94, cy + Math.sin(a) * 94);
      g.stroke();
    }
    const stars = [
      [cx - 42, cy - 28], [cx - 8, cy - 48], [cx + 26, cy - 22],
      [cx + 46, cy + 16], [cx + 8, cy + 44], [cx - 34, cy + 28],
    ];
    g.strokeStyle = '#0284c7';
    g.lineWidth = 2.0;
    g.beginPath();
    for (let i = 0; i < stars.length; i++) {
      if (i === 0) g.moveTo(stars[i][0], stars[i][1]);
      else g.lineTo(stars[i][0], stars[i][1]);
    }
    g.closePath();
    g.stroke();
    g.fillStyle = '#0ea5e9';
    for (let i = 0; i < stars.length; i++) {
      g.beginPath();
      g.arc(stars[i][0], stars[i][1], 4.2, 0, Math.PI * 2);
      g.fill();
    }

    // 右侧：细腻手写魔导笔记与冰晶批注图样
    g.fillStyle = '#1e3a6d';
    g.fillRect(284, 52, 168, 6);
    g.fillStyle = '#334155';
    for (let r = 0; r < 11; r++) {
      const y = 76 + r * 18;
      const len = 172 - ((r * 29) % 48);
      g.fillRect(284, y, len, 3.2);
    }
    // 绯红小火漆记号
    g.fillStyle = '#9b1c2c';
    g.beginPath();
    g.arc(442, 258, 12, 0, Math.PI * 2);
    g.fill();

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeGrimoireSpreadTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 360;
    const g = c.getContext('2d');
    if (!g) return null;

    g.fillStyle = '#f6ecd7';
    g.fillRect(0, 0, 512, 360);

    // 书脊中缝渐变阴影
    const gutter = g.createLinearGradient(236, 0, 276, 0);
    gutter.addColorStop(0, 'rgba(60,36,18,0)');
    gutter.addColorStop(0.5, 'rgba(60,36,18,0.28)');
    gutter.addColorStop(1, 'rgba(60,36,18,0)');
    g.fillStyle = gutter;
    g.fillRect(236, 0, 40, 360);

    // 左右页烫金边框
    g.strokeStyle = '#c5983d';
    g.lineWidth = 3;
    g.strokeRect(20, 20, 218, 320);
    g.strokeRect(274, 20, 218, 320);

    // 左页：冰系六芒霜花插图
    const lcx = 129;
    const lcy = 150;
    g.strokeStyle = '#1658eb';
    g.lineWidth = 2.6;
    g.beginPath(); g.arc(lcx, lcy, 62, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.beginPath();
      g.moveTo(lcx, lcy);
      g.lineTo(lcx + Math.cos(a) * 56, lcy + Math.sin(a) * 56);
      g.stroke();
    }
    g.fillStyle = '#1e3a8a';
    g.font = 'bold 18px Georgia, "Microsoft YaHei", serif';
    g.textAlign = 'center';
    g.fillText('北境冰系魔导史', lcx, 266);

    // 右页：典籍章句排版
    g.fillStyle = '#7c2d12';
    g.fillRect(298, 46, 36, 36);
    g.fillStyle = '#2c221a';
    for (let r = 0; r < 12; r++) {
      const startX = r < 2 ? 344 : 298;
      const maxW = r < 2 ? 124 : 170;
      const w = maxW - ((r * 19) % 34);
      g.fillRect(startX, 52 + r * 21, w, 4);
    }

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makePorcelainPlanterTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 192;
    const g = c.getContext('2d');
    if (!g) return null;

    const bg = g.createLinearGradient(0, 0, 0, 192);
    bg.addColorStop(0, '#f8fbff');
    bg.addColorStop(0.7, '#e8f1fb');
    bg.addColorStop(1, '#d7e4f5');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 192);

    g.fillStyle = '#1658eb';
    g.fillRect(0, 12, 256, 9);
    g.fillRect(0, 168, 256, 8);
    g.strokeStyle = '#1e4fc2';
    g.lineWidth = 2.2;
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      g.beginPath();
      g.arc(cx, 96, 20, 0, Math.PI * 2);
      g.stroke();
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2;
        g.beginPath();
        g.moveTo(cx, 96);
        g.lineTo(cx + Math.cos(a) * 16, 96 + Math.sin(a) * 16);
        g.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // ===========================================================================
  // 共享精工材质库（仅使用合法 worldTex PBR 键，全部纳入 tracker）
  // ===========================================================================
  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;
  const darkWoodMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function'
    ? worldTex.glowDisc()
    : null;

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2d1b,
      map: darkWoodMap || null,
      bumpMap: walnutBump,
      bumpScale: 0.02,
      roughnessMap: walnutRough,
      roughness: 0.44,
      metalness: 0.08,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x351e12,
      bumpMap: walnutBump,
      bumpScale: 0.022,
      roughness: 0.42,
      metalness: 0.09,
    })),
    leatherBlotter: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x15364a,
      roughness: 0.46,
      metalness: 0.08,
    })),
    snowMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f8fe,
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.86,
      clearcoatRoughness: 0.12,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3be67,
      roughness: 0.24,
      metalness: 0.9,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb68d3e,
      roughness: 0.34,
      metalness: 0.84,
    })),
    velvetRoyal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x173473,
      bumpMap: worldTex && worldTex.bumps ? worldTex.bumps.tapestry : null,
      bumpScale: 0.012,
      roughness: 0.84,
      metalness: 0.04,
    })),
    crimsonRibbon: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x991b2e,
      roughness: 0.62,
    })),
    porcelainPot: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makePorcelainPlanterTex(),
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    })),
    sapphireGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x60a5fa,
      emissive: new THREE.Color(0x2563eb),
      emissiveIntensity: 0.85,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    })),
    lensGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.05,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.56,
    })),
    scrollPaper: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeAstralScrollTex(),
      color: 0xfffaf0,
      roughness: 0.8,
      side: THREE.DoubleSide,
    })),
    folioSpread: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeGrimoireSpreadTex(),
      color: 0xfffaf0,
      roughness: 0.82,
      side: THREE.DoubleSide,
    })),
    folioCover: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x163878,
      roughness: 0.5,
      metalness: 0.16,
    })),
    quillFeather: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.48,
    })),
  };

  // ===========================================================================
  // 公共精雕家具几何构件
  // ===========================================================================
  const turnedLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.042, 0.045),
    new THREE.Vector2(0.028, 0.09),
    new THREE.Vector2(0.034, 0.24),
    new THREE.Vector2(0.046, 0.28),
    new THREE.Vector2(0.031, 0.34),
    new THREE.Vector2(0.038, 0.58),
    new THREE.Vector2(0.05, 0.66),
    new THREE.Vector2(0.044, 0.76),
  ], 12));
  const brassCollarGeo = tracker.geo(new THREE.TorusGeometry(0.044, 0.0065, 6, 14));
  brassCollarGeo.rotateX(Math.PI * 0.5);

  function buildExtrudedPlanGeo(shape, thickness, bevel = 0.015) {
    const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 22,
    }));
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  function makeSalonShape(wHalf, dVal) {
    const sh = new THREE.Shape();
    const r = dVal * 0.5;
    const straight = Math.max(0.04, wHalf - r);
    sh.moveTo(-straight, -r);
    sh.lineTo(straight, -r);
    sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
    sh.lineTo(-straight, r);
    sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
    sh.closePath();
    return sh;
  }

  // ===========================================================================
  // 1. R5 英雄级核心细致物品景 ①：
  //    东中侧「学者魔导星图与微缩黄铜天文仪阅览桌」（x = 2.65, z = 2.55）
  //    hero / props 镜头黄金构图位，与场景右侧 4.2m 主天球仪形成近远呼应！
  // ===========================================================================
  const astralTable = new THREE.Group();
  astralTable.name = 'study_hero_astral_console';
  astralTable.position.set(2.65, 0, 2.55);
  group.add(astralTable);

  const tblW = 1.92;
  const tblD = 0.78;
  const tblH = 0.82;
  const tblBevel = 0.014;
  const tblSurfaceY = tblH + 0.002;

  const tblTop = new THREE.Mesh(buildExtrudedPlanGeo(makeSalonShape(tblW * 0.5, tblD), 0.044, tblBevel), mats.walnut);
  tblTop.position.y = tblH - tblBevel;
  tblTop.castShadow = true;
  tblTop.receiveShadow = true;
  const tblBlotter = new THREE.Mesh(buildExtrudedPlanGeo(makeSalonShape(tblW * 0.5 - 0.07, tblD - 0.08), 0.01, 0.004), mats.leatherBlotter);
  tblBlotter.position.y = tblH - 0.002;
  const tblApron = new THREE.Mesh(buildExtrudedPlanGeo(makeSalonShape(tblW * 0.5 - 0.06, tblD - 0.06), 0.105, 0.008), mats.walnutDark);
  tblApron.position.y = tblH - 0.062;
  const tblLowerShelf = new THREE.Mesh(buildExtrudedPlanGeo(makeSalonShape(tblW * 0.5 - 0.16, tblD - 0.16), 0.024, 0.006), mats.walnutDark);
  tblLowerShelf.position.y = 0.22;
  astralTable.add(tblTop, tblBlotter, tblApron, tblLowerShelf);

  const legScaleY = (tblH - 0.075) / 0.76;
  [
    [-tblW * 0.5 + 0.32, -tblD * 0.3],
    [tblW * 0.5 - 0.32, -tblD * 0.3],
    [-tblW * 0.5 + 0.32, tblD * 0.3],
    [tblW * 0.5 - 0.32, tblD * 0.3],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(turnedLegGeo, mats.walnut);
    leg.position.set(lx, 0, lz);
    leg.scale.set(1, legScaleY, 1);
    leg.castShadow = true;
    const c1 = new THREE.Mesh(brassCollarGeo, mats.brass);
    c1.position.set(lx, 0.06 * legScaleY, lz);
    const c2 = new THREE.Mesh(brassCollarGeo, mats.brass);
    c2.position.set(lx, 0.64 * legScaleY, lz);
    astralTable.add(leg, c1, c2);
  });

  // 桌底接触阴影 + 底层搁板待阅典籍
  astralTable.add(H.createContactShadowDecal(tracker, { w: tblW + 0.36, d: tblD + 0.34, opacity: 0.46, y: 0.008 }));
  const underShelfBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: false,
    leaning: 1,
    scale: 0.56,
    seed: 14,
    withShadow: false,
  });
  underShelfBooks.position.set(-0.22, 0.226, 0.02);
  astralTable.add(underShelfBooks);

  // 1a. 桌面定制车削微缩黄铜天文仪（LatheGeometry 底座 + 三重倾角黄道环 + 冰蓝晶核，可随交互加速自转）
  const miniArmGroup = new THREE.Group();
  miniArmGroup.position.set(-0.56, tblSurfaceY, -0.02);
  astralTable.add(miniArmGroup);

  const miniPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.102, 0.018),
    new THREE.Vector2(0.068, 0.042),
    new THREE.Vector2(0.028, 0.072),
    new THREE.Vector2(0.022, 0.145),
    new THREE.Vector2(0.045, 0.168),
    new THREE.Vector2(0.032, 0.184),
  ], 18));
  miniArmGroup.add(new THREE.Mesh(miniPedGeo, mats.antiqueBrass));
  miniArmGroup.add(H.createContactShadowDecal(tracker, { w: 0.28, d: 0.28, opacity: 0.36, y: 0.003 }));

  // 半圆弧托架
  const cradleArc = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.165, 0.01, 8, 24, Math.PI)),
    mats.brass
  );
  cradleArc.rotation.z = Math.PI;
  cradleArc.position.y = 0.345;
  miniArmGroup.add(cradleArc);

  const miniOuterSpin = new THREE.Group();
  miniOuterSpin.position.y = 0.345;
  miniArmGroup.add(miniOuterSpin);

  const miniRing1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.15, 0.009, 8, 28)), mats.brass);
  miniOuterSpin.add(miniRing1);

  const miniMidSpin = new THREE.Group();
  miniMidSpin.rotation.z = 0.42;
  miniOuterSpin.add(miniMidSpin);
  const miniRing2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.122, 0.008, 8, 24)), mats.brass);
  miniRing2.rotation.x = Math.PI * 0.5;
  miniMidSpin.add(miniRing2);

  for (let s = 0; s < 8; s++) {
    const a = (s / 8) * Math.PI * 2;
    const stud = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.011, 0)), mats.brass);
    stud.position.set(Math.cos(a) * 0.122, 0, Math.sin(a) * 0.122);
    miniMidSpin.add(stud);
  }

  const miniInnerSpin = new THREE.Group();
  miniInnerSpin.rotation.x = 0.55;
  miniMidSpin.add(miniInnerSpin);
  const miniRing3 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.0065, 8, 22)), mats.antiqueBrass);
  miniInnerSpin.add(miniRing3);

  const miniCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.044, 1)), mats.sapphireGlass);
  miniCore.position.y = 0.345;
  miniArmGroup.add(miniCore);

  // 1b. 展开的羊皮卷魔导星图手稿 + 卷轴木杆 + 黄铜放大镜 + 墨水羽毛笔
  const scrollGroup = new THREE.Group();
  scrollGroup.position.set(0.06, tblSurfaceY + 0.006, 0.04);
  scrollGroup.rotation.y = -0.06;
  astralTable.add(scrollGroup);

  const scrollGeo = tracker.geo(new THREE.PlaneGeometry(0.56, 0.36, 18, 4));
  scrollGeo.rotateX(-Math.PI * 0.5);
  const scPos = scrollGeo.attributes.position;
  for (let i = 0; i < scPos.count; i++) {
    const x = scPos.getX(i);
    const edgeT = Math.abs(x) / 0.28;
    const curl = Math.pow(edgeT, 3) * 0.022 + Math.sin(x * 11.0) * 0.003;
    scPos.setY(i, 0.005 + curl);
  }
  scPos.needsUpdate = true;
  scrollGeo.computeVertexNormals();
  scrollGroup.add(new THREE.Mesh(scrollGeo, mats.scrollPaper));

  // 左右卷轴木杆与鎏金轴头
  const rollerGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.4, 10));
  rollerGeo.rotateX(Math.PI * 0.5);
  const knobGeo = tracker.geo(new THREE.SphereGeometry(0.022, 8, 8));
  [-0.285, 0.285].forEach((rx) => {
    const rod = new THREE.Mesh(rollerGeo, mats.walnutDark);
    rod.position.set(rx, 0.022, 0);
    const k1 = new THREE.Mesh(knobGeo, mats.brass);
    k1.position.set(rx, 0.022, -0.21);
    const k2 = new THREE.Mesh(knobGeo, mats.brass);
    k2.position.set(rx, 0.022, 0.21);
    scrollGroup.add(rod, k1, k2);
  });

  // 黄铜放大镜斜置在星图右上角
  const loupe = new THREE.Group();
  loupe.position.set(0.14, 0.022, 0.11);
  loupe.rotation.y = 0.65;
  const loupeRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.008, 8, 20)), mats.brass);
  loupeRim.rotation.x = Math.PI * 0.5;
  const loupeGlass = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.052, 18)), mats.lensGlass);
  loupeGlass.rotation.x = -Math.PI * 0.5;
  const loupeHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.013, 0.13, 8)), mats.walnutDark);
  loupeHandle.rotation.z = Math.PI * 0.5;
  loupeHandle.position.set(0.115, 0, 0);
  loupe.add(loupeRim, loupeGlass, loupeHandle);
  scrollGroup.add(loupe);

  // 墨水瓶与银羽鹅毛笔
  const deskInk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.036, 0.068, 10)), mats.sapphireGlass);
  deskInk.position.set(-0.22, 0.036, -0.22);
  const deskQuill = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.022, 0.28, 6)), mats.quillFeather);
  deskQuill.position.set(-0.18, 0.155, -0.22);
  deskQuill.rotation.z = -0.34;
  scrollGroup.add(deskInk, deskQuill);

  // 1c. 桌面右侧精装参考典籍摞（H.createDetailedBookstack）
  const astralBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.58,
    seed: 21,
    withShadow: true,
  });
  astralBooks.position.set(0.64, tblSurfaceY, -0.02);
  astralBooks.rotation.y = -0.28;
  astralTable.add(astralBooks);

  // 微交互 ① 触发时的冰蓝星尘柔光脉动精灵
  const astralPulseMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const astralPulseSprite = new THREE.Sprite(astralPulseMat);
  astralPulseSprite.position.set(-0.18, tblSurfaceY + 0.42, 0.02);
  astralPulseSprite.scale.set(1.4, 1.2, 1);
  astralTable.add(astralPulseSprite);

  updaters.push((dt, elapsed) => {
    astralBooks.update(elapsed);
  });

  // ===========================================================================
  // 2. R5 英雄级核心细致物品景 ②：
  //    西中侧「胡桃木车削读经台与多层精装典籍书山」（x = -2.85, z = 2.55）
  //    与东侧星图桌左右对称平衡构图，中间留出 4.0m 宽阔主廊道！
  // ===========================================================================
  const readingNook = new THREE.Group();
  readingNook.name = 'study_hero_lectern_book_mountain';
  readingNook.position.set(-2.85, 0, 2.55);
  group.add(readingNook);

  // 2a. 定制车削胡桃木读经台（LatheGeometry 柱身 + 斜置烫金托板 + 摊开《北境冰系魔导史》）
  const lectPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.26, 0.04),
    new THREE.Vector2(0.18, 0.09),
    new THREE.Vector2(0.11, 0.16),
    new THREE.Vector2(0.068, 0.24),
    new THREE.Vector2(0.056, 0.56),
    new THREE.Vector2(0.088, 0.64),
    new THREE.Vector2(0.062, 0.72),
    new THREE.Vector2(0.058, 0.94),
    new THREE.Vector2(0.125, 1.02),
    new THREE.Vector2(0.002, 1.04),
  ], 16));
  const lectPed = new THREE.Mesh(lectPedGeo, mats.walnut);
  lectPed.castShadow = true;
  readingNook.add(lectPed);

  const lectRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.012, 8, 18)), mats.brass);
  lectRing.rotation.x = Math.PI * 0.5;
  lectRing.position.y = 0.64;
  readingNook.add(lectRing);

  const lectBoard = new THREE.Group();
  lectBoard.position.set(0, 1.08, 0.02);
  lectBoard.rotation.set(0.32, 0.18, 0);
  readingNook.add(lectBoard);

  const boardSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.045, 0.54)), mats.walnut);
  const boardLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.055, 0.036)), mats.brass);
  boardLip.position.set(0, 0.036, 0.255);
  lectBoard.add(boardSlab, boardLip);

  // 摊开烫金精装《北境冰系魔导史》
  const folioCoverL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.018, 0.44)), mats.folioCover);
  folioCoverL.position.set(-0.165, 0.036, 0);
  folioCoverL.rotation.z = 0.08;
  const folioCoverR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.018, 0.44)), mats.folioCover);
  folioCoverR.position.set(0.165, 0.036, 0);
  folioCoverR.rotation.z = -0.08;

  const spreadGeo = tracker.geo(new THREE.PlaneGeometry(0.6, 0.4, 18, 4));
  spreadGeo.rotateX(-Math.PI * 0.5);
  const fPos = spreadGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const x = fPos.getX(i);
    const t = Math.abs(x) / 0.3;
    fPos.setY(i, 0.052 + Math.sin(t * Math.PI) * 0.024);
  }
  fPos.needsUpdate = true;
  spreadGeo.computeVertexNormals();
  const folioSpread = new THREE.Mesh(spreadGeo, mats.folioSpread);

  const bookmarkRibbon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.004, 0.36)), mats.crimsonRibbon);
  bookmarkRibbon.position.set(0.02, 0.068, 0.14);
  bookmarkRibbon.rotation.y = 0.12;
  lectBoard.add(folioCoverL, folioCoverR, folioSpread, bookmarkRibbon);

  readingNook.add(H.createContactShadowDecal(tracker, { w: 0.92, d: 0.92, opacity: 0.46, y: 0.008 }));

  // 2b. 多组错落堆叠的精装典籍书山（H.createDetailedBookstack，带斜倚典籍与铜书签）
  const mountainSpecs = [
    { x: -0.68, z: 0.06, rotY: 0.35, count: 7, open: false, lean: 2, scale: 1.04, seed: 31 },
    { x: 0.64, z: 0.1, rotY: -0.42, count: 5, open: true, lean: 1, scale: 0.94, seed: 47 },
    { x: -0.22, z: 0.44, rotY: 0.18, count: 4, open: false, lean: 1, scale: 0.86, seed: 53 },
  ];
  for (let i = 0; i < mountainSpecs.length; i++) {
    const ms = mountainSpecs[i];
    const bs = H.createDetailedBookstack(tracker, {
      count: ms.count,
      openBook: ms.open,
      openLayout: 'top',
      bookmark: ms.open,
      leaning: ms.lean,
      scale: ms.scale,
      seed: ms.seed,
      withShadow: true,
    });
    bs.position.set(ms.x, 0, ms.z);
    bs.rotation.y = ms.rotY;
    readingNook.add(bs);
    if (ms.open) {
      updaters.push((dt, elapsed) => bs.update(elapsed));
    }
  }

  // 东翼补缀一簇待归档精装书山（x = 8.45, z = 2.52，丰富右翼远近景）
  const eastBookMountain = H.createDetailedBookstack(tracker, {
    count: 6,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 2,
    scale: 0.96,
    seed: 67,
    withShadow: true,
  });
  eastBookMountain.position.set(8.45, 0, 2.52);
  eastBookMountain.rotation.y = -0.35;
  group.add(eastBookMountain);
  updaters.push((dt, elapsed) => eastBookMountain.update(elapsed));

  // ===========================================================================
  // 3. R5 英雄级核心细致物品景 ③：
  //    壁炉旁「贵族晚茶矮几与旧诗集休憩角」（x = -9.25, z = 2.52）
  //    搭配 H.createTeaServiceSet 暖光雪瓷茶具 + 丝绒脚凳 + 旧诗集
  // ===========================================================================
  const teaLounge = new THREE.Group();
  teaLounge.name = 'study_hero_hearth_tea_lounge';
  teaLounge.position.set(-9.25, 0, 2.52);
  group.add(teaLounge);

  const lowH = 0.68;
  const lowSurfaceY = lowH + 0.002;
  const lowTop = new THREE.Mesh(buildExtrudedPlanGeo(makeSalonShape(0.68, 0.78), 0.038, 0.012), mats.walnut);
  lowTop.position.y = lowH - 0.012;
  lowTop.castShadow = true;
  lowTop.receiveShadow = true;
  const lowInlay = new THREE.Mesh(buildExtrudedPlanGeo(makeSalonShape(0.61, 0.7), 0.01, 0.004), mats.snowMarble);
  lowInlay.position.y = lowH - 0.002;
  const lowPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.28, 0.045),
    new THREE.Vector2(0.11, 0.1),
    new THREE.Vector2(0.078, 0.28),
    new THREE.Vector2(0.118, 0.38),
    new THREE.Vector2(0.072, 0.48),
    new THREE.Vector2(0.09, 0.64),
  ], 18));
  const lowPed = new THREE.Mesh(lowPedGeo, mats.walnut);
  lowPed.castShadow = true;
  const lowBrassRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.118, 0.012, 8, 20)), mats.brass);
  lowBrassRing.rotation.x = Math.PI * 0.5;
  lowBrassRing.position.y = 0.38;
  teaLounge.add(lowTop, lowInlay, lowPed, lowBrassRing);
  teaLounge.add(H.createContactShadowDecal(tracker, { w: 1.56, d: 1.06, opacity: 0.46, y: 0.008 }));

  // 贵族雪瓷银金边下午茶具组（含三层甜点架、天鹅嘴茶壶、缕缕热茶白汽）
  const hearthTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.7,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  hearthTeaSet.position.set(-0.16, lowSurfaceY, 0.02);
  teaLounge.add(hearthTeaSet);

  // 茶几一侧的北境旧诗集与铜书签
  const poetryBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.52,
    seed: 79,
    withShadow: true,
  });
  poetryBooks.position.set(0.38, lowSurfaceY, 0.04);
  poetryBooks.rotation.y = -0.35;
  teaLounge.add(poetryBooks);

  // 旁侧深皇家蓝丝绒雕花软榻脚凳（面向壁炉）
  const ottoman = new THREE.Group();
  ottoman.position.set(-1.12, 0, -0.04);
  ottoman.rotation.y = 0.24;
  const ottSeat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.4, 0.22, 18)), mats.velvetRoyal);
  ottSeat.position.y = 0.34;
  const ottPipe = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.385, 0.014, 8, 24)), mats.brass);
  ottPipe.rotation.x = Math.PI * 0.5;
  ottPipe.position.y = 0.44;
  const ottTrim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.41, 0.41, 0.05, 18)), mats.walnutDark);
  ottTrim.position.y = 0.22;
  ottoman.add(ottSeat, ottPipe, ottTrim);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const oLeg = new THREE.Mesh(turnedLegGeo, mats.walnut);
    oLeg.scale.set(0.65, 0.3, 0.65);
    oLeg.position.set(Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28);
    ottoman.add(oLeg);
  }
  ottoman.add(H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.44, y: 0.008 }));
  teaLounge.add(ottoman);

  // 微交互 ② 触发时的暖金余晖脉动精灵
  const hearthPulseMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffcf78,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthPulseSprite = new THREE.Sprite(hearthPulseMat);
  hearthPulseSprite.position.set(0.05, lowSurfaceY + 0.44, 0.02);
  hearthPulseSprite.scale.set(1.45, 1.25, 1);
  teaLounge.add(hearthPulseSprite);

  updaters.push((dt, elapsed) => {
    hearthTeaSet.update(elapsed);
    poetryBooks.update(elapsed);
  });

  // ===========================================================================
  // 4. R5 巴洛克描金精框挂画与东翼落地画架（H.createOrnateFramePainting，零额外点光）
  // ===========================================================================
  const paintings = [];

  // 4a. 东翼落地雕花胡桃木画架 + 北境雪原风物油画（位于 8.95, 0, -2.45，避开书梯与天球仪）
  const alpineEasel = new THREE.Group();
  alpineEasel.position.set(8.95, 0, -2.45);
  alpineEasel.rotation.y = -0.34;
  alpineEasel.add(H.createContactShadowDecal(tracker, { w: 1.48, d: 1.32, opacity: 0.44, y: 0.008 }));

  const easelTilt = new THREE.Group();
  easelTilt.rotation.x = -0.11;
  [-0.38, 0.38].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.058, 2.34, 0.062)), mats.walnut);
    leg.position.set(lx * 0.72, 1.18, 0);
    leg.rotation.z = lx > 0 ? 0.14 : -0.14;
    easelTilt.add(leg);
  });
  const eLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.28, 0.07, 0.16)), mats.walnut);
  eLedge.position.set(0, 0.92, 0.07);
  const eBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.055, 0.052)), mats.walnutDark);
  eBar.position.set(0, 0.4, 0);
  const eFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), mats.brass);
  eFinial.position.set(0, 2.46, 0);
  easelTilt.add(eLedge, eBar, eFinial);

  const eBackLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 2.24, 0.058)), mats.walnut);
  eBackLeg.position.set(0, 1.1, -0.32);
  eBackLeg.rotation.x = 0.28;
  alpineEasel.add(eBackLeg);

  const easelArt = H.createOrnateFramePainting(tracker, {
    width: 1.18,
    height: 1.42,
    frameWidth: 0.1,
    subject: 'alpine',
    seed: 12,
    frameColor: 0xe3be67,
    withLightBar: true,
    withPointLight: false,
  });
  easelArt.position.set(0, 1.68, 0.06);
  easelTilt.add(easelArt);
  alpineEasel.add(easelTilt);
  group.add(alpineEasel);
  paintings.push(easelArt);

  // 4b. 东西两侧留白高墙与侧墙 4 幅巴洛克描金框油画（精准避开既有肖像与门框）
  const wallPaintingSpecs = [
    { x: -17.02, y: 3.15, z: 3.15, rotY: Math.PI * 0.5, w: 1.32, h: 1.56, subject: 'estate', seed: 5 },
    { x: 17.02, y: 3.15, z: 3.15, rotY: -Math.PI * 0.5, w: 1.32, h: 1.56, subject: 'stilllife', seed: 8 },
    { x: -17.02, y: 7.05, z: -2.4, rotY: Math.PI * 0.5, w: 1.52, h: 1.24, subject: 'portrait', seed: 9 },
    { x: 17.02, y: 7.05, z: -2.4, rotY: -Math.PI * 0.5, w: 1.52, h: 1.24, subject: 'starry', seed: 11 },
  ];
  for (let i = 0; i < wallPaintingSpecs.length; i++) {
    const wp = wallPaintingSpecs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: wp.w,
      height: wp.h,
      frameWidth: 0.11,
      subject: wp.subject,
      seed: wp.seed,
      frameColor: 0xdcb45c,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(wp.x, wp.y, wp.z);
    p.rotation.y = wp.rotY;
    group.add(p);
    paintings.push(p);
  }

  // ===========================================================================
  // 5. R5 黄铜阅读立灯（H.createCarvedLanternPost）
  //    严格遵守全三层 PointLight <= 2 预算（仅前 2 盏在 !isSoftware 下启用点光）
  // ===========================================================================
  const lanternSpecs = [
    { x: 4.12, z: 2.54, rotY: -Math.PI * 0.85, height: 2.38, style: 'curved', color: 0xffd380, withLight: !isSoftware, scale: 0.92 },
    { x: -7.72, z: 2.5, rotY: -0.25, height: 2.34, style: 'curved', color: 0xffc470, withLight: !isSoftware, scale: 0.9 },
    { x: -4.18, z: 2.54, rotY: 0, height: 2.26, style: 'standing', color: 0xffd688, withLight: false, scale: 0.88 },
    { x: 10.15, z: 2.48, rotY: 0, height: 2.26, style: 'standing', color: 0xffd688, withLight: false, scale: 0.88 },
  ];
  const lanternPosts = [];
  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.height,
      style: ls.style,
      color: ls.color,
      ironColor: 0x3b2c1a,
      goldTrim: true,
      withLight: ls.withLight,
      withShadow: true,
      scale: ls.scale,
    });
    post.position.set(ls.x, 0, ls.z);
    if (ls.rotY) post.rotation.y = ls.rotY;
    group.add(post);
    lanternPosts.push(post);
  }

  // ===========================================================================
  // 6. R6 次级微细节与书香烟火气：
  //    - 窗畔与廊角青花雪瓷银叶蕨盆栽（H.createLayeredFoliageCluster）
  //    - 维斯特利亚家徽绒面书阁挂毯与高窗侧垂旗（H.createDrapedFabricBanner）
  //    - 壁炉暖光余晖与零星散落羊皮书页/花瓣（H.createGroundScatterCluster）
  // ===========================================================================
  const planterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.15, 0.0),
    new THREE.Vector2(0.145, 0.03),
    new THREE.Vector2(0.21, 0.14),
    new THREE.Vector2(0.23, 0.28),
    new THREE.Vector2(0.20, 0.36),
    new THREE.Vector2(0.225, 0.40),
    new THREE.Vector2(0.195, 0.41),
  ], 18));
  const planterRimGeo = tracker.geo(new THREE.TorusGeometry(0.215, 0.014, 8, 22));
  planterRimGeo.rotateX(Math.PI * 0.5);
  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2c1d13, roughness: 0.94 }));
  const soilGeo = tracker.geo(new THREE.CircleGeometry(0.19, 14));
  soilGeo.rotateX(-Math.PI * 0.5);

  const foliageClusters = [];
  const fernSpots = [
    // 落地大型青花雪瓷银叶蕨（前景两翼与露台高窗两侧）
    { x: -5.05, y: 0, z: 2.66, scale: 1.05, seed: 101, onFloor: true },
    { x: 5.05, y: 0, z: 2.66, scale: 1.05, seed: 113, onFloor: true },
    { x: 15.62, y: 0, z: -1.68, scale: 1.02, seed: 127, onFloor: true },
    { x: 15.62, y: 0, z: 2.38, scale: 1.02, seed: 139, onFloor: true },
    // 双哥特花窗矮柜飘窗台面精巧小银叶蕨
    { x: -6.32, y: 1.32, z: -4.96, scale: 0.62, seed: 151, onFloor: false },
    { x: 6.32, y: 1.32, z: -4.96, scale: 0.62, seed: 163, onFloor: false },
  ];

  for (let i = 0; i < fernSpots.length; i++) {
    const fs = fernSpots[i];
    const pg = new THREE.Group();
    pg.position.set(fs.x, fs.y, fs.z);

    const pot = new THREE.Mesh(planterGeo, mats.porcelainPot);
    pot.castShadow = true;
    const rim = new THREE.Mesh(planterRimGeo, mats.brass);
    rim.position.y = 0.402;
    const soil = new THREE.Mesh(soilGeo, soilMat);
    soil.position.y = 0.37;
    pg.add(pot, rim, soil);

    const fern = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'frostBloom',
      width: 0.72,
      height: 0.66,
      depth: 0.72,
      layers: 7,
      color: 0xd6ebf8,
      swayAmp: 0.022,
      withShadow: false,
      seed: fs.seed,
    });
    fern.position.y = 0.34;
    pg.add(fern);
    foliageClusters.push({ handle: fern, phase: i * 1.15 });

    pg.add(H.createContactShadowDecal(tracker, {
      w: fs.onFloor ? 0.72 : 0.42,
      d: fs.onFloor ? 0.72 : 0.42,
      opacity: fs.onFloor ? 0.42 : 0.3,
      y: 0.006,
    }));

    if (fs.scale !== 1.0) pg.scale.setScalar(fs.scale);
    group.add(pg);
  }

  // 6b. 维斯特利亚家徽绒面书阁垂旗与端墙挂毯（精准避让壁灯与滑动书梯）
  const banners = [];
  const bannerSpecs = [
    // 双花窗左右壁柱高处对称垂旗（z = -4.42，无壁灯且在二楼回廊之上）
    { x: -6.78, y: 7.42, z: -4.42, rotY: 0, style: 'banner', w: 0.66, h: 2.15, emblem: 'crystal', phase: 0.4 },
    { x: -3.9, y: 7.42, z: -4.42, rotY: 0, style: 'banner', w: 0.66, h: 2.15, emblem: 'crest', phase: 1.3 },
    { x: 3.9, y: 7.42, z: -4.42, rotY: 0, style: 'banner', w: 0.66, h: 2.15, emblem: 'crest', phase: 2.2 },
    { x: 6.78, y: 7.42, z: -4.42, rotY: 0, style: 'banner', w: 0.66, h: 2.15, emblem: 'crystal', phase: 3.1 },
    // 东西端墙门廊上方维斯特利亚公爵纹章绒面挂毯
    { x: -16.94, y: 7.45, z: 0.4, rotY: Math.PI * 0.5, style: 'tapestry', w: 1.56, h: 2.65, emblem: 'crest', phase: 0.9 },
    { x: 16.94, y: 7.55, z: 0.4, rotY: -Math.PI * 0.5, style: 'tapestry', w: 1.56, h: 2.55, emblem: 'crystal', phase: 2.6 },
  ];
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const bn = H.createDrapedFabricBanner(tracker, {
      style: bs.style,
      width: bs.w,
      height: bs.h,
      primaryColor: '#1646b8',
      accentColor: '#e8c776',
      emblem: bs.emblem,
      pleats: bs.style === 'tapestry' ? 4 : 3,
      foldDepth: bs.style === 'tapestry' ? 0.075 : 0.06,
      swallowtail: bs.style === 'banner',
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    bn.position.set(bs.x, bs.y, bs.z);
    if (bs.rotY) bn.rotation.y = bs.rotY;
    group.add(bn);
    banners.push({ handle: bn, phase: bs.phase });
  }

  // 6c. 壁炉余晖暖光晕（地面暖光漫反射 + 炉口摇曳暖晕，零 PointLight 消耗）
  const hearthGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffa64d,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthGlowSprite = new THREE.Sprite(hearthGlowMat);
  hearthGlowSprite.position.set(-11.55, 1.05, -4.22);
  hearthGlowSprite.scale.set(3.4, 2.5, 1);
  group.add(hearthGlowSprite);

  const hearthFloorGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xff9e42,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthFloorGlow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.8, 3.6)), hearthFloorGlowMat);
  hearthFloorGlow.rotation.x = -Math.PI * 0.5;
  hearthFloorGlow.position.set(-11.55, 0.022, -3.15);
  group.add(hearthFloorGlow);

  // 6d. 零星散落羊皮书页手稿与细碎干花瓣（H.createGroundScatterCluster）
  const scatterClusters = [];
  const paperSpots = [
    { x: 2.85, z: 1.92, w: 1.35, d: 0.65, count: 6, seed: 201 },
    { x: -2.95, z: 1.92, w: 1.35, d: 0.65, count: 7, seed: 215 },
    { x: -4.45, z: -2.55, w: 1.25, d: 0.85, count: 6, seed: 229 },
    { x: -9.3, z: 1.88, w: 1.15, d: 0.58, count: 5, seed: 243 },
  ];
  for (let i = 0; i < paperSpots.length; i++) {
    const ps = paperSpots[i];
    const pc = H.createGroundScatterCluster(tracker, {
      type: 'papers',
      count: ps.count,
      width: ps.w,
      depth: ps.d,
      scale: 0.82,
      color: 0x9b1c2c,
      y: 0.02,
      seed: ps.seed,
    });
    pc.position.set(ps.x, 0, ps.z);
    group.add(pc);
    scatterClusters.push(pc);
  }

  // 茶几与窗下极少许淡金干燥花瓣与羽屑点缀
  const petalScatter = H.createGroundScatterCluster(tracker, {
    type: 'petals',
    count: 10,
    width: 1.8,
    depth: 0.9,
    scale: 0.72,
    color: 0xfef3c7,
    y: 0.018,
    seed: 261,
  });
  petalScatter.position.set(-9.6, 0, 2.05);
  group.add(petalScatter);
  scatterClusters.push(petalScatter);

  // ===========================================================================
  // 7. R7 局部阅读区丁达尔微尘与炉火暖光浮尘（H.createSunbeamDustMotes）
  // ===========================================================================
  const moteDensity = isSoftware ? 0.65 : 1.0;
  const localMotes = [];
  const localMoteSpecs = [
    { x: 2.65, y: 1.75, z: 2.15, w: 2.4, h: 2.2, d: 1.8, count: 34, colors: [0xbae6fd, 0xffe9a8, 0xe0f2fe], seed: 311 },
    { x: -2.85, y: 1.75, z: 2.15, w: 2.4, h: 2.2, d: 1.8, count: 32, colors: [0xffe9a8, 0xfff6dc, 0xbae6fd], seed: 337 },
    { x: -10.35, y: 1.55, z: -2.25, w: 3.4, h: 2.6, d: 2.6, count: 38, colors: [0xffcf7a, 0xff9e54, 0xfff3d4], seed: 359 },
  ];
  for (let i = 0; i < localMoteSpecs.length; i++) {
    const ms = localMoteSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(ms.count * moteDensity),
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: ms.colors,
      size: 19,
      opacity: 0.62,
      speed: 0.22,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    localMotes.push(dm);
  }

  // ===========================================================================
  // 8. R8 新增 2 处原著感 [E] 微交互（精准避开既有 5 交互与 3 出口半径）
  // ===========================================================================
  const state = {
    astralIdx: 0,
    astralPulse: 0,
    miniSpinBoost: 0,
    hearthIdx: 0,
    hearthPulse: 0,
  };

  const interactDefs = [
    {
      id: 'study_astral_manuscript',
      label: '翻阅案头魔导星图手稿',
      prompt: '按 [E] 翻阅案头魔导星图手稿',
      x: 2.65,
      z: 1.65,
      radius: 1.42,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = ASTRAL_MANUSCRIPT_NOTES[state.astralIdx % ASTRAL_MANUSCRIPT_NOTES.length];
        state.astralIdx++;
        state.astralPulse = 1.0;
        state.miniSpinBoost = 3.8;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.4, x: 2.65, y: 1.35, z: 2.45 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 5200);
        }
      },
    },
    {
      id: 'study_hearthside_tea_poetry',
      label: '轻抚壁炉畔的午后红茶与旧诗集',
      prompt: '按 [E] 轻抚壁炉畔的午后红茶与旧诗集',
      x: -9.25,
      z: 1.72,
      radius: 1.42,
      markerColor: 0xffcf78,
      onInteract(api) {
        const msg = HEARTH_TEA_POETRY_NOTES[state.hearthIdx % HEARTH_TEA_POETRY_NOTES.length];
        state.hearthIdx++;
        state.hearthPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffc670, intensity: 4.2, x: -9.25, y: 1.25, z: 2.45 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 5200);
        }
      },
    },
  ];

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(d.x, 0, d.z);
    group.add(mk.group);
    interactMarkers.push(mk);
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

  // ===========================================================================
  // 9. 零 GC 实时帧更新
  // ===========================================================================
  const indoorEnv = {
    sunFactor: 0.5,
    duskFactor: 0.42,
    nightFactor: 0.0,
    fogDensity: 0.0,
    windStrength: 0.16,
  };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || indoorEnv;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.42);
    indoorEnv.nightFactor = e.nightFactor || 0;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = e.windStrength !== undefined ? e.windStrength : 0.16;

    // 9a. 桌面微缩黄铜天文仪缓慢自转（交互时优雅加速并亮起蓝晶核）
    state.miniSpinBoost = Math.max(0, state.miniSpinBoost - safeDt * 1.45);
    const spinSpd = 0.42 + state.miniSpinBoost;
    miniOuterSpin.rotation.y += safeDt * spinSpd * 0.65;
    miniMidSpin.rotation.y -= safeDt * spinSpd * 0.95;
    miniMidSpin.rotation.x = 0.2 * Math.sin(elapsed * 0.8);
    miniInnerSpin.rotation.z += safeDt * spinSpd * 1.28;
    miniCore.rotation.y += safeDt * (0.65 + state.miniSpinBoost * 0.5);
    mats.sapphireGlass.emissiveIntensity = 0.8 + Math.sin(elapsed * 2.2) * 0.15 + state.astralPulse * 1.15;

    // 9b. 画框画灯、阅读立灯烛焰呼吸
    for (let i = 0; i < paintings.length; i++) {
      paintings[i].update(elapsed + i * 0.45, indoorEnv);
    }
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.72, indoorEnv);
    }

    // 9c. 壁炉暖光余晖与柔和有机炉火呼吸
    const warmBoost = 0.78 + indoorEnv.duskFactor * 0.34 + indoorEnv.nightFactor * 0.42;
    const hearthFlk = 0.9 + 0.1 * Math.sin(elapsed * 6.8) + 0.05 * Math.sin(elapsed * 13.4);
    if (organicFlameMat) {
      organicFlameMat.uniforms.uTime.value = elapsed;
      organicFlameMat.uniforms.uIntensity.value = warmBoost * hearthFlk + state.hearthPulse * 0.45;
    }
    hearthGlowMat.opacity = Math.min(0.68, 0.36 * warmBoost * hearthFlk + state.hearthPulse * 0.18);
    const hSc = 3.25 + 0.28 * hearthFlk;
    hearthGlowSprite.scale.set(hSc, hSc * 0.74, 1);
    hearthFloorGlowMat.opacity = Math.min(0.42, 0.2 * warmBoost * hearthFlk + state.hearthPulse * 0.12);

    // 9d. 室内银叶蕨、替换高盆绿植与家徽挂毯微风轻摆
    for (let i = 0; i < foliageClusters.length; i++) {
      const fc = foliageClusters[i];
      fc.handle.sway(elapsed + fc.phase, 0.42 + indoorEnv.windStrength * 0.65);
    }
    for (let i = 0; i < replacedPlantCanopies.length; i++) {
      const rpc = replacedPlantCanopies[i];
      rpc.handle.sway(elapsed + rpc.phase, 0.38 + indoorEnv.windStrength * 0.55);
    }
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < banners.length; i += stride) {
      banners[i].handle.update(elapsed + banners[i].phase, indoorEnv);
    }
    frameTick++;

    // 9e. 散落书页、局部光尘与茶具/书签动画
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, e);
    }
    for (let i = 0; i < localMotes.length; i++) {
      localMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.9);
    }

    // 9f. 两处新增微交互的光晕脉冲衰减
    if (state.astralPulse > 0.001) {
      state.astralPulse = Math.max(0, state.astralPulse - safeDt * 0.68);
      const p = Math.sin(state.astralPulse * Math.PI);
      astralPulseMat.opacity = p * 0.52;
      const sc = 1.2 + (1.0 - state.astralPulse) * 0.52;
      astralPulseSprite.scale.set(sc, sc * 0.85, 1);
    } else if (astralPulseMat.opacity > 0) {
      astralPulseMat.opacity = 0;
    }

    if (state.hearthPulse > 0.001) {
      state.hearthPulse = Math.max(0, state.hearthPulse - safeDt * 0.65);
      const p = Math.sin(state.hearthPulse * Math.PI);
      hearthPulseMat.opacity = p * 0.52;
      const sc = 1.25 + (1.0 - state.hearthPulse) * 0.48;
      hearthPulseSprite.scale.set(sc, sc * 0.85, 1);
      if (lanternPosts[1] && lanternPosts[1].light) {
        lanternPosts[1].light.intensity += p * 0.85;
      }
    } else if (hearthPulseMat.opacity > 0) {
      hearthPulseMat.opacity = 0;
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    updaters.length = 0;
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
