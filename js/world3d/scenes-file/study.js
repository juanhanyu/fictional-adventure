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
  camera: { height: 4.35, dist: 15.8, fov: 41, lookY: 3.35, minX: -10.5, maxX: 10.5 },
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

/** 凡尔赛几何拼花深橡木地板纹理（温润手擦哑光木纹，柔和木缝无惨白反光沟槽） */
function buildVersaillesParquetTex(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#3d2618';
  ctx.fillRect(0, 0, sz, sz);

  let seed = 41927;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const cell = sz / 2;
  for (let gy = 0; gy < 2; gy++) {
    for (let gx = 0; gx < 2; gx++) {
      const ox = gx * cell;
      const oy = gy * cell;
      ctx.save();
      ctx.translate(ox, oy);

      // 外框温润橡木边条（柔化边缘缝线避免法线陡坡反白）
      ctx.fillStyle = '#563722';
      ctx.fillRect(2, 2, cell - 4, cell - 4);
      ctx.strokeStyle = '#362114';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, cell - 4, cell - 4);

      // 内框斜向编织拼花
      ctx.save();
      ctx.beginPath();
      ctx.rect(20, 20, cell - 40, cell - 40);
      ctx.clip();

      const strip = 28;
      ctx.translate(cell * 0.5, cell * 0.5);
      ctx.rotate(Math.PI * 0.25);
      for (let i = -6; i <= 6; i++) {
        for (let j = -6; j <= 6; j++) {
          const shade = ((i * 7 + j * 13 + gx * 3 + gy * 5) & 7);
          const r = 82 + shade * 5;
          const g = 52 + shade * 3;
          const b = 31 + shade * 2;
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(i * strip, j * strip, strip - 1, strip - 1);
          // 细腻柔和木纤维丝纹（暗色微纹理，严禁高光白条）
          ctx.fillStyle = 'rgba(42, 24, 13, 0.14)';
          for (let k = 0; k < 3; k++) {
            const fy = j * strip + 4 + k * 8 + rand() * 2;
            ctx.fillRect(i * strip + 1, fy, strip - 3, 1.2);
          }
        }
      }
      ctx.restore();

      // 柔和温棕内框嵌缝
      ctx.strokeStyle = 'rgba(46, 28, 17, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(20, 20, cell - 40, cell - 40);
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

/** 霜纹魔导古籍翻开羊皮烫金书页贴图 */
function buildFrostGrimoirePageTex(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

  // 典雅做旧象牙羊皮纸温润底色
  const g = ctx.createRadialGradient(sz * 0.5, sz * 0.5, 24, sz * 0.5, sz * 0.5, 320);
  g.addColorStop(0, '#fcf6e6');
  g.addColorStop(0.68, '#f0e2c3');
  g.addColorStop(1, '#d8c39b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);

  // 烫金双线泥金花框
  ctx.strokeStyle = '#c59638';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, sz - 40, sz - 40);
  ctx.strokeStyle = '#1e4fa8';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(32, 32, sz - 64, sz - 64);

  // 四角烫金泥金卷草饰纹
  ctx.fillStyle = '#c99b3d';
  [[38, 38], [sz - 38, 38], [38, sz - 38], [sz - 38, sz - 38]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  // 中心烫金与冰蓝霜纹六芒魔法阵
  const cx = sz * 0.5, cy = sz * 0.42;
  ctx.strokeStyle = '#c59638';
  ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.arc(cx, cy, 122, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#1d6fd8';
  ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.arc(cx, cy, 102, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 44, 0, Math.PI * 2); ctx.stroke();

  // 六芒星霜花符文
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + pass * Math.PI / 3 - Math.PI / 2;
      const x = cx + Math.cos(a) * 100;
      const y = cy + Math.sin(a) * 100;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }
  // 环周烫金符文刻点
  ctx.fillStyle = '#b88628';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 112, cy + Math.sin(a) * 112, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // 下方泥金首字母与手写体古籍咒文行
  ctx.fillStyle = '#9b2c2c';
  ctx.fillRect(66, 358, 34, 34);
  ctx.strokeStyle = '#c59638';
  ctx.lineWidth = 2;
  ctx.strokeRect(66, 358, 34, 34);
  ctx.fillStyle = '#2d241b';
  for (let r = 0; r < 6; r++) {
    const y = 362 + r * 18;
    const sx = r < 2 ? 112 : 66;
    const len = (r < 2 ? 326 : 374) - (r % 3) * 28;
    ctx.fillRect(sx, y, len, 3.4);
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

/** 秘藏古籍《初级魔力通论》等古典皮面鎏金压花封皮贴图 */
function buildTomeCoverTex(THREE, tracker, titleText = '初级魔力通论', bgHex = '#233554') {
  const w = 256, h = 360;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 做旧牛皮压花渐变基底
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 22, w * 0.5, h * 0.5, 230);
  bg.addColorStop(0, bgHex);
  bg.addColorStop(1, '#121826');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 古典烫金花边与四角铜包角
  ctx.strokeStyle = '#cfa95a';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = 'rgba(207, 169, 90, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // 中央细雕星盘徽记
  ctx.strokeStyle = '#d9b566';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(w * 0.5, 134, 46, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(w * 0.5, 134, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? 40 : 16;
    const x = w * 0.5 + Math.cos(a) * r;
    const y = 134 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  // 烫金压印古籍题签
  ctx.fillStyle = 'rgba(20, 14, 10, 0.52)';
  ctx.fillRect(36, 220, w - 72, 54);
  ctx.strokeStyle = '#cfa95a';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(36, 220, w - 72, 54);

  ctx.fillStyle = '#f3e3bd';
  ctx.font = 'bold 22px Georgia, "Microsoft YaHei", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(titleText, w * 0.5, 247);

  return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 天球仪中心深皇家蓝釉面鎏金星图球贴图（替代粗糙白色线框球） */
function buildCelestialEnamelGlobeTex(THREE, tracker) {
  const w = 512, h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 深邃皇家蓝珐琅釉面渐变
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#071436');
  g.addColorStop(0.24, '#0f2863');
  g.addColorStop(0.5, '#163c8a');
  g.addColorStop(0.76, '#0f2863');
  g.addColorStop(1.0, '#071436');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 细腻星云辉晕
  let seed = 73519;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let n = 0; n < 14; n++) {
    const nx = rand() * w;
    const ny = 28 + rand() * (h - 56);
    const nr = 24 + rand() * 52;
    const ng = ctx.createRadialGradient(nx, ny, 2, nx, ny, nr);
    ng.addColorStop(0, 'rgba(96, 180, 255, 0.22)');
    ng.addColorStop(1, 'rgba(96, 180, 255, 0)');
    ctx.fillStyle = ng;
    ctx.beginPath(); ctx.arc(nx, ny, nr, 0, Math.PI * 2); ctx.fill();
  }

  // 精细鎏金经纬线与黄道带
  ctx.strokeStyle = 'rgba(232, 196, 114, 0.34)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 12; i++) {
    const x = (i / 12) * w;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let j = 1; j < 6; j++) {
    const y = (j / 6) * h;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  // 鎏金赤道与正弦黄道大圆
  ctx.strokeStyle = 'rgba(244, 212, 130, 0.85)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5); ctx.stroke();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.78)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 6) {
    const y = h * 0.5 + Math.sin((x / w) * Math.PI * 2) * (h * 0.25);
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // 手绘鎏金星座连线与璀璨星辰
  const chains = [
    [[42, 74], [78, 56], [116, 68], [148, 48], [182, 78]],
    [[218, 92], [254, 72], [292, 94], [326, 70], [362, 102], [292, 94]],
    [[392, 152], [430, 134], [468, 158], [448, 192], [404, 184]],
    [[96, 162], [144, 146], [192, 174], [242, 158], [216, 198]],
  ];
  ctx.strokeStyle = 'rgba(248, 224, 154, 0.72)';
  ctx.lineWidth = 1.6;
  chains.forEach((pts) => {
    ctx.beginPath();
    pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
    pts.forEach(([x, y]) => {
      ctx.fillStyle = '#fff5d6';
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
    });
  });

  // 散落细碎星辉点
  for (let i = 0; i < 160; i++) {
    const sx = rand() * w;
    const sy = 14 + rand() * (h - 28);
    const sr = 0.8 + rand() * 1.8;
    ctx.fillStyle = rand() > 0.35 ? 'rgba(255, 244, 210, 0.82)' : 'rgba(186, 230, 253, 0.86)';
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
  }

  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 1, ry: 1, srgb: true });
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

/** 无缝通长走廊地毯纹理（仅沿上下长边绘制连续烫金卷草边与柔织菱纹，彻底消除横向截断竖金缝） */
function buildSeamlessRunnerCarpetTex(THREE, tracker) {
  const w = 512;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 皇家蓝毛绒底色
  ctx.fillStyle = '#22315c';
  ctx.fillRect(0, 0, w, h);

  // 水平无缝细腻经纬织纹
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = (y % 6 === 0) ? 'rgba(255, 246, 228, 0.04)' : 'rgba(6, 10, 24, 0.07)';
    ctx.fillRect(0, y, w, 1.5);
  }

  // 上下长边深宝蓝暗底镶边带（仅水平贯通，左右两端零截断）
  ctx.fillStyle = '#15203f';
  ctx.fillRect(0, 12, w, 28);
  ctx.fillRect(0, h - 40, w, 28);

  // 连续双线烫金长边（外粗内细，零竖向接缝）
  ctx.fillStyle = '#e5c16b';
  ctx.fillRect(0, 9, w, 4.5);
  ctx.fillRect(0, h - 13.5, w, 4.5);
  ctx.fillStyle = 'rgba(229, 193, 107, 0.85)';
  ctx.fillRect(0, 40, w, 2.2);
  ctx.fillRect(0, h - 42.2, w, 2.2);

  // 上下边带内连续烫金卷草波浪纹（精确 8 个 64px 整数周期，x=0 与 x=512 严丝合缝）
  const drawScrollBand = (cy, flip) => {
    ctx.strokeStyle = 'rgba(235, 202, 118, 0.78)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 4) {
      const sy = cy + Math.sin((x / 64) * Math.PI * 2) * 6.5 * flip;
      if (x === 0) ctx.moveTo(x, sy);
      else ctx.lineTo(x, sy);
    }
    ctx.stroke();

    ctx.fillStyle = 'rgba(242, 214, 138, 0.72)';
    for (let i = 0; i < 8; i++) {
      const bx = i * 64;
      // 波峰与波谷两侧小金叶点缀
      ctx.beginPath();
      ctx.arc(bx + 16, cy - 3.5 * flip, 2.4, 0, Math.PI * 2);
      ctx.arc(bx + 48, cy + 3.5 * flip, 2.4, 0, Math.PI * 2);
      ctx.fill();
      // 轻巧卷须短弧
      ctx.strokeStyle = 'rgba(229, 193, 107, 0.56)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(bx + 8, cy + 2 * flip);
      ctx.quadraticCurveTo(bx + 16, cy + 9 * flip, bx + 24, cy + 4 * flip);
      ctx.moveTo(bx + 40, cy - 2 * flip);
      ctx.quadraticCurveTo(bx + 48, cy - 9 * flip, bx + 56, cy - 4 * flip);
      ctx.stroke();
    }
  };
  drawScrollBand(26, 1);
  drawScrollBand(h - 26, -1);

  // 中央通长织锦菱花暗纹（整数周期 128px，周期无缝衔接）
  const drawMedallion = (cx, cy, r, alpha) => {
    ctx.strokeStyle = `rgba(235, 206, 136, ${alpha})`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx + r * 0.42, cy - r * 0.42, cx + r, cy);
    ctx.quadraticCurveTo(cx + r * 0.42, cy + r * 0.42, cx, cy + r);
    ctx.quadraticCurveTo(cx - r * 0.42, cy + r * 0.42, cx - r, cy);
    ctx.quadraticCurveTo(cx - r * 0.42, cy - r * 0.42, cx, cy - r);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = `rgba(235, 206, 136, ${alpha * 0.65})`;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  };

  for (let gx = 64; gx < w; gx += 128) {
    drawMedallion(gx, h * 0.5, 24, 0.30);
    drawMedallion(gx, h * 0.5, 11, 0.22);
  }
  for (let gx = 0; gx <= w; gx += 128) {
    drawMedallion(gx, h * 0.5 - 46, 14, 0.22);
    drawMedallion(gx, h * 0.5 + 46, 14, 0.22);
  }

  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 10, ry: 1, srgb: true });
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
  // 维斯特利亚公爵书房学术版分支纹章（母徽叠羽毛笔与黄铜星盘）
  const studyCrestRaw = typeof worldTex?.heraldryTexture === 'function'
    ? worldTex.heraldryTexture('crest_vesteria_study')
    : worldTex?.artTexture?.('crest_vesteria_study');
  const studyCrestTex = studyCrestRaw?.isTexture ? studyCrestRaw : (studyCrestRaw?.map || null);
  const grimoirePageTex = buildFrostGrimoirePageTex(THREE, tracker);
  const frostSigilTex = buildCelestialRugTex(THREE, tracker, 'frostSigil');
  const armillaryRugTex = buildCelestialRugTex(THREE, tracker, 'armillary');
  const holoRingTex = buildHoloRingTex(THREE, tracker);
  const brassScaleTex = buildBrassScaleTex(THREE, tracker);
  const gildedLeatherTex = buildGildedLeatherPadTex(THREE, tracker);
  const antiqueGlobeTex = buildAntiqueGlobeTex(THREE, tracker);
  const celestialEnamelTex = buildCelestialEnamelGlobeTex(THREE, tracker);

  // 克隆共享纹理以独立配置 repeat，确保不污染其他场景（异步图片纹理直接复用）
  const cloneRepeatTex = (srcTex, rx, ry) => {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    if (srcTex.userData?.url) return srcTex;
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

  // 精细暗纹丝绒大马士革壁纸（26×9 高密细纹 + 低反差深蓝基调，彻底消除挂钟背后大块“倒鸡爪”亮斑）
  const wallDamaskTex = cloneRepeatTex(worldTex?.damaskWallpaper?.('#172238', '#223152'), 26, 9);
  const shrineVelvetTex = cloneRepeatTex(worldTex?.damaskWallpaper?.('#0c1e54', '#163585'), 2.2, 4.8)
    || buildCrestTapestryTex(THREE, tracker);
  const darkWoodTex = cloneRepeatTex(worldTex?.woodPlanks?.('dark')?.map, 6, 2);
  const royalCarpetDeskTex = cloneRepeatTex(worldTex?.royalCarpet?.('#1e2f5e', '#e5c16b'), 1, 1);
  const runnerCarpetTex = buildSeamlessRunnerCarpetTex(THREE, tracker);

  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: parquetTex,
    ...safeNormalFromTex(parquetTex, 0.45, 10, 4, 0.16),
    roughness: 0.58,
    metalness: 0.0,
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
  const carvedMarbleRaw = worldTex?.carvedMarble?.();
  const carvedMarbleBase = carvedMarbleRaw?.isTexture ? carvedMarbleRaw : (carvedMarbleRaw?.map || texLib?.marble?.map || null);
  const carvedMarbleTex = cloneRepeatTex(carvedMarbleBase, 1.5, 2.0);
  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf1f5fa,
    ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
    ...(texLib?.marble?.normalMap ? { normalMap: texLib.marble.normalMap, normalScale: new THREE.Vector2(0.42, 0.42) } : safePbr('marble', 1.6, 1.6, 0.42)),
    ...(texLib?.marble?.roughnessMap ? { roughnessMap: texLib.marble.roughnessMap } : {}),
    roughness: 0.35,
    metalness: 0.06,
  }));
  const carvedStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
    ...safePbr('marble', 1.8, 2.2, 0.46),
    color: 0xe4ebf5,
    roughness: 0.42,
    metalness: 0.06,
  }));
  const wallMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(wallDamaskTex ? { map: wallDamaskTex } : {}),
    ...safePbr('tapestry', 22, 8, 0.36),
    roughness: 0.82,
    metalness: 0.03,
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

  // 横向通行皇家长毯（z ∈ [0.22, 1.62]，与后侧三张独立地毯严格保留 >= 0.52m 凡尔赛木地板净缝，零重叠！）
  const runnerMat = tracker.mat(new THREE.MeshStandardMaterial({ map: runnerCarpetTex, roughness: 0.88 }));
  const runnerCarpet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(29.0, 1.4)), runnerMat);
  runnerCarpet.rotation.x = -Math.PI * 0.5;
  runnerCarpet.position.set(0, 0.012, 0.92);
  runnerCarpet.receiveShadow = true;
  root.add(runnerCarpet);

  // 公爵书案区皇家蓝金边地毯（x ∈ [-9.0, -3.8], z ∈ [-4.45, -0.65]，零叠压）
  const deskCarpetMat = tracker.mat(new THREE.MeshStandardMaterial({ map: royalCarpetDeskTex, roughness: 0.88 }));
  const deskCarpet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.2, 3.8)), deskCarpetMat);
  deskCarpet.rotation.x = -Math.PI * 0.5;
  deskCarpet.position.set(-6.4, 0.016, -2.55);
  deskCarpet.receiveShadow = true;
  root.add(deskCarpet);

  // 天球仪下方星盘圆毯（r = 2.25, z ∈ [-4.80, -0.30]，零叠压）
  const armRugMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: armillaryRugTex,
    transparent: true,
    roughness: 0.85,
  }));
  const armRug = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.25, 42)), armRugMat);
  armRug.rotation.x = -Math.PI * 0.5;
  armRug.position.set(6.2, 0.018, -2.55);
  armRug.receiveShadow = true;
  root.add(armRug);

  // 中央阅览台皇家蓝金边方毯（x ∈ [-1.9, +1.9], z ∈ [-4.20, -0.60]，与长毯及左右毯零叠压）
  const centerCarpet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.8, 3.6)), deskCarpetMat);
  centerCarpet.rotation.x = -Math.PI * 0.5;
  centerCarpet.position.set(0, 0.015, -2.4);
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
  // （中央 x ∈ [-0.82, 0.82] 完整留空给维斯特利亚纹章挂毯神龛，彻底杜绝护墙板腰线穿模挂毯！）

  // 1.3 双层挑高橡木书墙（下层 7 组 + 上层 8 组 = 15 组各具差异化藏书排布与黄铜摆件的藏书架）
  const lowerShelfXs = [-14.75, -8.35, -2.3, 2.3, 8.35, 11.55, 14.75];
  const upperShelfXs = [-14.75, -11.55, -8.35, -2.3, 2.3, 8.35, 11.55, 14.75];

  // 微调宽/高/深（±2.5cm，视觉严丝合缝）为 15 组书架生成 15 个完全独立的内部随机种子，彻底打破橡皮图章复制！
  const lowerShelfDims = [
    { w: 2.76, h: 4.38, d: 0.73 },
    { w: 2.78, h: 4.39, d: 0.76 },
    { w: 2.81, h: 4.41, d: 0.74 },
    { w: 2.79, h: 4.37, d: 0.77 },
    { w: 2.82, h: 4.40, d: 0.73 },
    { w: 2.77, h: 4.42, d: 0.75 },
    { w: 2.80, h: 4.38, d: 0.76 },
  ];
  const upperShelfDims = [
    { w: 2.77, h: 4.41, d: 0.77 },
    { w: 2.82, h: 4.37, d: 0.74 },
    { w: 2.76, h: 4.42, d: 0.75 },
    { w: 2.81, h: 4.38, d: 0.72 },
    { w: 2.79, h: 4.42, d: 0.76 },
    { w: 2.83, h: 4.39, d: 0.73 },
    { w: 2.78, h: 4.40, d: 0.77 },
    { w: 2.80, h: 4.41, d: 0.74 },
  ];

  lowerShelfXs.forEach((sx, sIdx) => {
    const dim = lowerShelfDims[sIdx % lowerShelfDims.length];
    const shelf = H.createBookshelf(tracker, { width: dim.w, height: dim.h, depth: dim.d });
    shelf.position.set(sx, 0, -5.02);
    root.add(shelf);

    // 书架精修：为下层藏书架补建 Z 轴前后错落古籍、横叠大开本、胡桃木铜盖卷轴盒与雕花铜书挡
    const dressGroup = new THREE.Group();
    dressGroup.position.set(sx, 0, -5.02);
    const mutedLeatherPalette = [0x4c2422, 0x223452, 0x263c2e, 0x523925, 0x3f342c, 0x5f4b34];
    const shelfLedgeYs = [1.06, 1.88, 2.7, 3.52];
    shelfLedgeYs.forEach((ly, rowIdx) => {
      const seedK = sIdx * 7 + rowIdx * 3;
      const mode = seedK % 3;
      const baseX = ((seedK % 5) - 2) * 0.42;

      if (mode === 0) {
        // 横叠精装古籍 + 鎏金铜书挡
        let hy = ly + 0.02;
        for (let b = 0; b < 3; b++) {
          const bw = 0.34 - b * 0.03;
          const bh = 0.052;
          const bd = 0.28 - b * 0.015;
          const bMat = tracker.mat(new THREE.MeshStandardMaterial({
            color: mutedLeatherPalette[(seedK + b) % mutedLeatherPalette.length],
            roughness: 0.68,
            metalness: 0.04,
          }));
          const bk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, bh, bd)), bMat);
          bk.position.set(baseX, hy + bh * 0.5, 0.27 + (b % 2) * 0.025);
          bk.rotation.y = (b - 1) * 0.09;
          const pgEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw - 0.02, bh * 0.65, bd - 0.02)), parchmentMat);
          pgEdge.position.set(baseX + 0.008, hy + bh * 0.5, 0.278 + (b % 2) * 0.025);
          pgEdge.rotation.y = bk.rotation.y;
          dressGroup.add(bk, pgEdge);
          hy += bh;
        }
        // L 型黄铜雕花书挡
        const beV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.22, 0.16)), antiqueBrassMat);
        beV.position.set(baseX + 0.24, ly + 0.13, 0.28);
        const beBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.024, 0.16)), antiqueBrassMat);
        beBase.position.set(baseX + 0.28, ly + 0.032, 0.28);
        const beOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.038, 10, 10)), brassMat);
        beOrb.position.set(baseX + 0.255, ly + 0.15, 0.34);
        dressGroup.add(beV, beBase, beOrb);
      } else if (mode === 1) {
        // 胡桃木包铜卷轴盒（成对横置，铜盖反光点缀深色书格）
        for (let sc = 0; sc < 2; sc++) {
          const tube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.42, 12)), walnutMat);
          tube.rotation.z = Math.PI * 0.5;
          tube.rotation.y = 0.08 * (sc === 0 ? 1 : -1);
          tube.position.set(baseX, ly + 0.064 + sc * 0.072, 0.28 + sc * 0.018);
          const capL = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.046, 0.046, 0.04, 12)), brassMat);
          capL.rotation.copy(tube.rotation);
          capL.position.set(baseX - 0.19, tube.position.y, tube.position.z + 0.015);
          const capR = capL.clone();
          capR.position.set(baseX + 0.19, tube.position.y, tube.position.z - 0.015);
          dressGroup.add(tube, capL, capR);
        }
      } else {
        // Z 轴前后错落抽出的精装大开本（营造真实的日常取阅感）
        for (let v = 0; v < 4; v++) {
          const vh = 0.34 + (v % 2) * 0.07;
          const vw = 0.048 + (v % 3) * 0.01;
          const vMat = tracker.mat(new THREE.MeshStandardMaterial({
            color: mutedLeatherPalette[(seedK + v * 2) % mutedLeatherPalette.length],
            roughness: 0.66,
            metalness: 0.05,
          }));
          const vol = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(vw, vh, 0.28)), vMat);
          const pullZ = 0.25 + (v === 1 ? 0.068 : v === 3 ? 0.045 : 0.012);
          vol.position.set(baseX - 0.1 + v * 0.062, ly + 0.02 + vh * 0.5, pullZ);
          vol.rotation.z = v === 3 ? -0.14 : 0;
          const spineGoldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(vw * 0.9, 0.014, 0.01)), brassMat);
          spineGoldBand.position.set(vol.position.x, vol.position.y + vh * 0.24, pullZ + 0.141);
          dressGroup.add(vol, spineGoldBand);
        }
      }
    });
    root.add(dressGroup);
  });

  const upperCurioUrnGeo = makeSafeLathe([
    [0.002, 0.0], [0.065, 0.0], [0.055, 0.028], [0.092, 0.11], [0.072, 0.19], [0.045, 0.24], [0.062, 0.27], [0.002, 0.26],
  ], 14);
  upperShelfXs.forEach((sx, uIdx) => {
    const dim = upperShelfDims[uIdx % upperShelfDims.length];
    const shelf = H.createBookshelf(tracker, { width: dim.w, height: dim.h, depth: dim.d });
    shelf.position.set(sx, 4.72, -5.02);
    root.add(shelf);

    // 上层书架间隔点缀古典黄铜摆件（铜瓶/黄铜浑仪球/横叠大开本），令二楼书墙富有节奏变化
    const curioG = new THREE.Group();
    curioG.position.set(sx, 4.72, -5.02);
    const curioY = uIdx % 2 === 0 ? 1.88 : 2.70;
    const curioX = ((uIdx * 3) % 5 - 2) * 0.36;
    if (uIdx % 3 === 0) {
      const urn = new THREE.Mesh(upperCurioUrnGeo, antiqueBrassMat);
      urn.position.set(curioX, curioY + 0.02, 0.27);
      curioG.add(urn);
    } else if (uIdx % 3 === 1) {
      const orbBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.072, 0.06, 10)), antiqueBrassMat);
      orbBase.position.set(curioX, curioY + 0.05, 0.27);
      const orbRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.012, 6, 18)), brassMat);
      orbRing.position.set(curioX, curioY + 0.19, 0.27);
      const orbCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.065, 10, 8)), antiqueBrassMat);
      orbCore.position.set(curioX, curioY + 0.19, 0.27);
      curioG.add(orbBase, orbRing, orbCore);
    } else {
      for (let b = 0; b < 2; b++) {
        const bk = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(0.32 - b * 0.04, 0.055, 0.26)),
          b === 0 ? darkOakMat : velvetBlueMat
        );
        bk.position.set(curioX, curioY + 0.048 + b * 0.056, 0.27);
        bk.rotation.y = (b - 0.5) * 0.16;
        curioG.add(bk);
      }
    }
    root.add(curioG);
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
  const pilDiamondStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.042, 0));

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
    // 壁柱中上段克制鎏金菱形雕花纽（移除旧版孤立小半圆环）
    [3.92, 8.76].forEach((ay) => {
      const stud = new THREE.Mesh(pilDiamondStudGeo, antiqueBrassMat);
      stud.scale.set(0.85, 1.35, 0.4);
      stud.position.set(0, ay, 0.235);
      pg.add(stud);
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

  // 正中央维斯特利亚书房分支纹章挂毯神龛（x = 0：柔褶皇家蓝锦缎挂毯 + 1:1 精雕鎏金画框搭载 crest_vesteria_study）
  const shrineNicheBack = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.66, 4.24, 0.08)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1b110b, roughness: 0.9 }))
  );
  shrineNicheBack.position.set(0, 2.42, -5.46);
  const tapestryFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.5, 4.06, 0.12)), walnutMat);
  tapestryFrame.position.set(0, 2.38, -5.38);
  // 柔和深凹侧壁与暖金微辉暗槽（柔化中央拱门纵深层次）
  [-0.79, 0.79].forEach((nx) => {
    const cheek = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 4.2, 0.34)), darkOakMat);
    cheek.position.set(nx, 2.4, -5.28);
    const fillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, 3.96, 0.04)), antiqueBrassMat);
    fillet.position.set(nx * 0.92, 2.38, -5.24);
    root.add(cheek, fillet);
  });
  // 背景礼仪皇家蓝锦缎垂褶挂毯（与 crest_vesteria_study 蓝锦底色无缝呼应，垂感柔褶 + 鎏金穗边）
  const tapestryMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: shrineVelvetTex,
    ...safePbr('tapestry', 2.0, 3.6, 0.44),
    color: 0xeef3ff,
    roughness: 0.80,
    metalness: 0.08,
  }));
  const tapestryGeo = tracker.geo(new THREE.PlaneGeometry(1.28, 2.86, 16, 12));
  const tPos = tapestryGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const tx = tPos.getX(i);
    const ty = tPos.getY(i);
    const u = tx / 1.28 + 0.5;
    const downT = Math.max(0, Math.min(1, 0.5 - ty / 2.86));
    const pleatZ = Math.sin(u * 4 * Math.PI * 2) * 0.014 * (0.18 + 0.82 * downT);
    tPos.setZ(i, pleatZ);
  }
  tPos.needsUpdate = true;
  tapestryGeo.computeVertexNormals();
  // 挂毯精准悬挂于神龛尖拱起拱线（y=3.39）之内，横杆收窄至 1.42m 绝不插穿拱肩，且前置于护墙板平面零穿模
  const tapestryPlane = new THREE.Mesh(tapestryGeo, tapestryMat);
  tapestryPlane.position.set(0, 1.91, -5.25);
  const tapestryRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 1.42, 12)), brassMat);
  tapestryRod.rotation.z = Math.PI * 0.5;
  tapestryRod.position.set(0, 3.36, -5.21);
  [-0.71, 0.71].forEach((rx) => {
    const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.046, 10, 10)), antiqueBrassMat);
    cap.position.set(rx, 3.36, -5.21);
    root.add(cap);
  });
  // 挂毯左右鎏金编织镶边与底端金穗（严格高出踢脚线 y=0.35）
  [-0.632, 0.632].forEach((bx) => {
    const braid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 2.84, 0.018)), antiqueBrassMat);
    braid.position.set(bx, 1.91, -5.242);
    root.add(braid);
  });
  const hemBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.28, 0.044, 0.022)), antiqueBrassMat);
  hemBar.position.set(0, 0.50, -5.24);
  const tasselCount = 21;
  const tasselGeo = tracker.geo(new THREE.CylinderGeometry(0.005, 0.010, 0.092, 6));
  const tasselInst = new THREE.InstancedMesh(tasselGeo, brassMat, tasselCount);
  const tasselDummy = new THREE.Object3D();
  for (let i = 0; i < tasselCount; i++) {
    const u = i / (tasselCount - 1);
    tasselDummy.position.set((u - 0.5) * 1.20, 0.435, -5.24 + Math.sin(u * 4 * Math.PI * 2) * 0.012);
    tasselDummy.updateMatrix();
    tasselInst.setMatrixAt(i, tasselDummy.matrix);
  }
  tasselInst.instanceMatrix.needsUpdate = true;

  // 正中焦点：维斯特利亚公爵书房学术版分支纹章（母徽叠羽毛笔与黄铜星盘 · 严格 1:1 比例防拉伸）
  const studyCrestGroup = new THREE.Group();
  studyCrestGroup.name = 'study_vesteria_academic_crest';
  if (typeof H.createHeraldicPlaqueMesh === 'function') {
    const studyCrestPlaque = H.createHeraldicPlaqueMesh(tracker, {
      textureKey: 'crest_vesteria_study',
      width: 1.24,
      height: 1.24,
      depth: 0.068,
      title: '',
      subtitle: '',
      labelPlate: false,
      frameStyle: 'gold',
      frameColor: 0xdcb866,
      mounting: 'wall',
    });
    if (studyCrestPlaque.plateMesh && studyCrestPlaque.plateMesh.material) {
      const pm = studyCrestPlaque.plateMesh.material;
      const crestMap = studyCrestPlaque.artTex || studyCrestTex;
      if (crestMap) {
        pm.map = crestMap;
        pm.emissiveMap = crestMap;
        pm.emissive = new THREE.Color(0x3a3832);
        pm.emissiveIntensity = 0.20;
      }
      pm.roughness = 0.44;
      pm.metalness = 0.10;
    }
    studyCrestPlaque.position.set(0, 2.34, -5.18);
    studyCrestGroup.add(studyCrestPlaque);
  } else {
    const fallbackFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 1.24, 0.068)), brassMat);
    fallbackFrame.position.set(0, 2.34, -5.18);
    const fallbackArt = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(1.02, 1.02)),
      tracker.mat(new THREE.MeshStandardMaterial({
        map: studyCrestTex || shrineVelvetTex,
        emissiveMap: studyCrestTex || shrineVelvetTex,
        emissive: new THREE.Color(0x3a3832),
        emissiveIntensity: 0.20,
        roughness: 0.44,
        metalness: 0.10,
      }))
    );
    fallbackArt.position.set(0, 2.34, -5.14);
    studyCrestGroup.add(fallbackFrame, fallbackArt);
  }
  // 双股锻造黄铜吊杆 + 挂环将纹章框稳固悬接至神龛横杆，顶冠镶冰蓝徽钻呼应公爵纹章
  const hangerRodGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.41, 8));
  const hangerRingGeo = tracker.geo(new THREE.TorusGeometry(0.026, 0.007, 6, 12));
  const hangerBossGeo = tracker.geo(new THREE.SphereGeometry(0.024, 8, 8));
  [-0.44, 0.44].forEach((hx) => {
    const hRod = new THREE.Mesh(hangerRodGeo, antiqueBrassMat);
    hRod.position.set(hx, 3.16, -5.195);
    hRod.rotation.x = -0.075;
    const topRing = new THREE.Mesh(hangerRingGeo, brassMat);
    topRing.rotation.y = Math.PI * 0.5;
    topRing.position.set(hx, 3.36, -5.21);
    const frameBoss = new THREE.Mesh(hangerBossGeo, brassMat);
    frameBoss.position.set(hx, 2.96, -5.172);
    studyCrestGroup.add(hRod, topRing, frameBoss);
  });
  const crestTopFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.064, 0)), brassMat);
  crestTopFinial.scale.set(1.1, 1.48, 0.42);
  crestTopFinial.position.set(0, 3.02, -5.15);
  const crestTopGem = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.032, 0)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x2563eb,
      emissiveIntensity: 0.42,
      roughness: 0.18,
      metalness: 0.25,
    }))
  );
  crestTopGem.scale.set(0.95, 1.35, 0.45);
  crestTopGem.position.set(0, 3.02, -5.125);
  studyCrestGroup.add(crestTopFinial, crestTopGem);
  root.add(shrineNicheBack, tapestryFrame, tapestryPlane, tapestryRod, hemBar, tasselInst, studyCrestGroup);

  // 二楼正中央雕花巴洛克大挂钟（抬升至 y = 7.22 并略收短摆杆，钟摆底缘清晰高出二楼扶手透视切线！）
  const clockGroup = new THREE.Group();
  clockGroup.position.set(0, 7.22, -5.26);
  root.add(clockGroup);

  // 雕花胡桃木钟壳底板与哥特山形顶冠
  const clockCaseBack = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.84, 0.84, 0.14, 36)), walnutMat);
  clockCaseBack.rotation.x = Math.PI * 0.5;
  clockCaseBack.position.z = -0.06;
  const clockCarvedRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.81, 0.07, 12, 40)), darkOakMat);
  clockCarvedRim.position.z = -0.01;
  const clockRimOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.73, 0.048, 12, 40)), brassMat);
  clockRimOuter.position.z = 0.03;
  const clockRimInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.67, 0.018, 8, 36)), antiqueBrassMat);
  clockRimInner.position.z = 0.045;

  // 巴洛克雕花胡桃木钟顶山花、左右涡卷耳饰与黄铜冠尖
  const clockCrestBack = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.42, 0.42, 6)),
    walnutMat
  );
  clockCrestBack.scale.set(1.35, 1.0, 0.28);
  clockCrestBack.position.set(0, 0.98, -0.04);
  const clockFinial = new THREE.Mesh(
    makeSafeLathe([[0.002, 0], [0.065, 0.04], [0.045, 0.11], [0.075, 0.18], [0.022, 0.3], [0.002, 0.36]], 14),
    brassMat
  );
  clockFinial.position.set(0, 1.06, -0.01);
  [-1, 1].forEach((side) => {
    const volute = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.034, 8, 18, Math.PI * 1.4)), walnutMat);
    volute.position.set(side * 0.42, 0.78, -0.02);
    volute.rotation.z = side * 0.55;
    const volBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 10, 10)), brassMat);
    volBoss.position.set(side * 0.42, 0.78, 0.02);
    clockGroup.add(volute, volBoss);
  });

  // 钟壳下垂雕花木托与缓缓摆动的黄铜钟摆（高程完整避让二楼护栏透视切线）
  const clockApron = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.34, 0.38, 6)), walnutMat);
  clockApron.rotation.z = Math.PI;
  clockApron.scale.set(1.2, 1.0, 0.25);
  clockApron.position.set(0, -0.92, -0.05);
  const clockPendulumGroup = new THREE.Group();
  clockPendulumGroup.position.set(0, -0.72, 0.02);
  const pendRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.38, 8)), antiqueBrassMat);
  pendRod.position.y = -0.19;
  const pendBob = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.088, 0.032, 20)), brassMat);
  pendBob.rotation.x = Math.PI * 0.5;
  pendBob.position.y = -0.38;
  clockPendulumGroup.add(pendRod, pendBob);

  const clockFaceTex = worldTex.clockFace();
  const clockDialMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: clockFaceTex,
    emissiveMap: clockFaceTex,
    emissive: new THREE.Color(0xfff1d0),
    emissiveIntensity: 0.14,
    roughness: 0.36,
    metalness: 0.08,
  }));
  const libraryClock = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.68, 36)), clockDialMat);
  libraryClock.position.set(0, 0, 0.02);
  const clockHandHGeo = tracker.geo(new THREE.BoxGeometry(0.038, 0.36, 0.024));
  clockHandHGeo.translate(0, 0.14, 0);
  const clockHandH = new THREE.Mesh(clockHandHGeo, walnutMat);
  clockHandH.position.set(0, 0, 0.052);
  clockHandH.rotation.z = 0.72; // 初始指向 10 点 10 分优雅黄金夹角，100% 让出 XII
  const clockHandMGeo = tracker.geo(new THREE.BoxGeometry(0.024, 0.5, 0.024));
  clockHandMGeo.translate(0, 0.21, 0);
  const clockHandM = new THREE.Mesh(clockHandMGeo, walnutMat);
  clockHandM.position.set(0, 0, 0.062);
  clockHandM.rotation.z = -0.78;
  const clockPin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.046, 12, 12)), brassMat);
  clockPin.position.set(0, 0, 0.076);
  clockGroup.add(
    clockCaseBack, clockCarvedRim, clockRimOuter, clockRimInner,
    clockCrestBack, clockFinial, clockApron, clockPendulumGroup,
    libraryClock, clockHandH, clockHandM, clockPin
  );

  // 1.4 二楼雕花深橡木回廊（y = 4.60：廊板、精致木栏杆、立柱、底部承托牛腿与 6 盏黄铜雕花双臂烛台壁灯）
  const galleryGroup = new THREE.Group();
  root.add(galleryGroup);

  // 主回廊平台（在两扇花窗处缩窄为优雅通透的观景栈桥，前沿平滑对齐护栏 z=-3.56）
  const deckSegments = [
    { x: -11.65, w: 9.7, d: 1.35, z: -4.18 },
    { x: -5.35, w: 2.9, d: 0.78, z: -3.92 }, // 花窗前纤细通透栈桥，紧贴护栏零悬空缝
    { x: 0.0, w: 7.8, d: 1.35, z: -4.18 },
    { x: 5.35, w: 2.9, d: 0.78, z: -3.92 },  // 花窗前纤细通透栈桥，紧贴护栏零悬空缝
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

  // 6 盏二楼回廊黄铜雕花双臂烛台壁灯（雕花纹章背板 + 双弯臂 + 半透琥珀磨砂郁金香灯罩 + 微焰，告别白色乒乓球！）
  const sconceGlowMats = [];
  const sconceHaloMats = [];
  const sconceFlames = [];
  const sconceXs = [-13.15, -9.95, -0.82, 0.82, 9.95, 13.15];

  const sconcePlateShape = new THREE.Shape();
  sconcePlateShape.moveTo(0, 0.24);
  sconcePlateShape.quadraticCurveTo(0.11, 0.18, 0.095, 0.04);
  sconcePlateShape.quadraticCurveTo(0.08, -0.14, 0, -0.24);
  sconcePlateShape.quadraticCurveTo(-0.08, -0.14, -0.095, 0.04);
  sconcePlateShape.quadraticCurveTo(-0.11, 0.18, 0, 0.24);
  sconcePlateShape.closePath();
  const sconcePlateGeo = tracker.geo(new THREE.ExtrudeGeometry(sconcePlateShape, {
    depth: 0.038,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  const sconceArmGeos = [-1, 1].map((side) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.04, 0.03),
      new THREE.Vector3(side * 0.08, -0.12, 0.12),
      new THREE.Vector3(side * 0.16, -0.08, 0.2),
      new THREE.Vector3(side * 0.18, 0.04, 0.22),
    ]);
    return tracker.geo(new THREE.TubeGeometry(curve, 14, 0.014, 7, false));
  });
  const sconceCupGeo = makeSafeLathe([
    [0.018, 0], [0.056, 0.015], [0.064, 0.034], [0.032, 0.044],
  ], 14);
  const sconceShadeGeo = makeSafeLathe([
    [0.038, 0.0], [0.058, 0.045], [0.072, 0.11], [0.082, 0.175], [0.078, 0.185],
  ], 16);
  const sconceCandleGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.02, 0.11, 8));
  const sconceFlameGeo = tracker.geo(new THREE.ConeGeometry(0.016, 0.055, 7));
  const sconceWaxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfbf0d4, roughness: 0.65 }));
  const sconceFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe49e }));

  sconceXs.forEach((sx) => {
    const sg = new THREE.Group();
    sg.position.set(sx, 6.46, -4.55);

    const plate = new THREE.Mesh(sconcePlateGeo, antiqueBrassMat);
    const boss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 10, 10)), brassMat);
    boss.position.set(0, 0.0, 0.045);
    sg.add(plate, boss);

    const shadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf0b15c,
      emissive: new THREE.Color(0xd97706),
      emissiveIntensity: 0.42,
      roughness: 0.38,
      metalness: 0.04,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    }));
    sconceGlowMats.push(shadeMat);

    [-1, 1].forEach((side, idx) => {
      const arm = new THREE.Mesh(sconceArmGeos[idx], brassMat);
      const cup = new THREE.Mesh(sconceCupGeo, brassMat);
      cup.position.set(side * 0.18, 0.035, 0.22);
      const candle = new THREE.Mesh(sconceCandleGeo, sconceWaxMat);
      candle.position.set(side * 0.18, 0.11, 0.22);
      const flame = new THREE.Mesh(sconceFlameGeo, sconceFlameMat);
      flame.position.set(side * 0.18, 0.19, 0.22);
      const shade = new THREE.Mesh(sconceShadeGeo, shadeMat);
      shade.position.set(side * 0.18, 0.068, 0.22);
      sg.add(arm, cup, candle, flame, shade);
      sconceFlames.push(flame);
    });

    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xf5b864,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    sconceHaloMats.push(spMat);
    const halo = new THREE.Sprite(spMat);
    halo.position.set(0, 0.14, 0.26);
    halo.scale.set(0.86, 0.68, 1);
    sg.add(halo);

    galleryGroup.add(sg);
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

  // 8 道跨厅巨型胡桃木承重主横梁 + 哥特弧形大木拱托（严格对齐实体壁柱坐标，100% 避开彩窗 ±5.35 与大挂钟 x=0！）
  const beamXs = [-13.15, -9.95, -6.78, -3.9, 3.9, 6.78, 9.95, 13.15];
  const mainBeamGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.52, 14.0));
  const mainBeamCapGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.1, 14.0));
  const mainBeamGoldGeo = tracker.geo(new THREE.BoxGeometry(0.5, 0.042, 14.0));
  const pendantFinialGeo = makeSafeLathe([
    [0.014, -0.44], [0.068, -0.34], [0.045, -0.24], [0.115, -0.14], [0.095, -0.04], [0.13, 0.0],
  ], 12);
  const spandrelRingGeo = tracker.geo(new THREE.TorusGeometry(0.32, 0.042, 8, 18));

  // 弧形哥特木雕大拱肋曲线（自后墙壁柱优雅拱向主梁底面，绝不穿窗、绝不挡钟）
  const archBraceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 7.65, -4.84),
    new THREE.Vector3(0, 8.65, -4.42),
    new THREE.Vector3(0, 9.25, -3.5),
    new THREE.Vector3(0, 9.48, -2.05),
  ]);
  const archBraceGeo = tracker.geo(new THREE.TubeGeometry(archBraceCurve, 18, 0.13, 8, false));
  const archBraceGoldGeo = tracker.geo(new THREE.TubeGeometry(archBraceCurve, 16, 0.032, 6, false));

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
    braceGold.position.set(bx, -0.11, 0.05);
    const spandrelRing = new THREE.Mesh(spandrelRingGeo, warmOakMat);
    spandrelRing.rotation.y = Math.PI * 0.5;
    spandrelRing.position.set(bx, 9.06, -4.38);
    // 梁底悬垂车花胡桃木鎏金吊柱（Pendant Finials）与锻铁包箍
    [-3.1, 1.4].forEach((pz) => {
      const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.58, 0.22)), antiqueBrassMat);
      band.position.set(bx, 9.7, pz);
      const pend = new THREE.Mesh(pendantFinialGeo, warmOakMat);
      pend.position.set(bx, 9.38, pz);
      const pendTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 8, 8)), brassMat);
      pendTip.position.set(bx, 8.92, pz);
      root.add(band, pend, pendTip);
    });
    root.add(beam, beamCap, beamGold, braceArch, braceGold, spandrelRing);
  });

  // 4 道纵向木雕藻井次梁，与 8 道横向主梁交织成规整深凹藻井网格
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
    const cw = beamXs[ix + 1] - beamXs[ix] - 0.72;
    if (cw < 0.85) continue;
    for (let iz = 0; iz < cofferZs.length - 1; iz++) {
      const cz = (cofferZs[iz] + cofferZs[iz + 1]) * 0.5;
      const cd = cofferZs[iz + 1] - cofferZs[iz] - 0.72;
      if (Math.abs(cx) < 2.6 && Math.abs(cz - (-3.125)) < 1.2) continue; // 留空中央藻井格给八角星穹天窗
      const stepFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cw, 0.14, cd)), darkOakMat);
      stepFrame.position.set(cx, 10.02, cz);
      const innerGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cw - 0.42, 0.04, cd - 0.42)), antiqueBrassMat);
      innerGold.position.set(cx, 9.94, cz);
      const innerRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cw - 0.58, 0.06, cd - 0.58)), walnutMat);
      innerRecess.position.set(cx, 9.95, cz);
      const rosette = new THREE.Mesh(cofferRosetteGeo, warmOakMat);
      rosette.position.set(cx, 9.91, cz);
      const boss = new THREE.Mesh(cofferBossGeo, brassMat);
      boss.scale.set(1, 0.55, 1);
      boss.position.set(cx, 9.85, cz);
      root.add(stepFrame, innerGold, innerRecess, rosette, boss);
    }
  }

  // 中央藻井格内嵌八角星穹天窗与承光金环（精准居中 z = -3.125、半径 1.04，完全避开 cz=-4.6/-1.65 纵梁！）
  const oculusZ = -3.125;
  const oculusFrescoTex = (() => {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 256;
    const c = makeCanvas(sz, sz);
    const g = c.getContext('2d');
    if (!g) return null;
    const grd = g.createRadialGradient(sz * 0.5, sz * 0.5, 10, sz * 0.5, sz * 0.5, sz * 0.5);
    grd.addColorStop(0.0, '#173672');
    grd.addColorStop(0.58, '#0c1d45');
    grd.addColorStop(1.0, '#071128');
    g.fillStyle = grd;
    g.fillRect(0, 0, sz, sz);
    // 八芒金星穹罗盘与细腻星辰
    const cx = sz * 0.5, cy = sz * 0.5;
    g.strokeStyle = 'rgba(229, 193, 107, 0.55)';
    g.lineWidth = 2.0;
    g.beginPath(); g.arc(cx, cy, 98, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(cx, cy, 62, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
      g.lineTo(cx + Math.cos(a) * 96, cy + Math.sin(a) * 96);
      g.stroke();
    }
    g.fillStyle = '#e0f2fe';
    for (let s = 0; s < 36; s++) {
      const ang = s * 2.39996;
      const rad = 16 + ((s * 17) % 88);
      g.beginPath();
      g.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, (s % 3 === 0) ? 2.4 : 1.3, 0, Math.PI * 2);
      g.fill();
    }
    return registerCanvasTex(THREE, tracker, c, { repeat: false, srgb: true });
  })();
  // 八角胡桃木藻井窗框（内嵌于 y=9.96..10.08，绝不突兀下垂或被横梁切割）
  const oculusOctFrame = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.11, 0.075, 8, 8)), walnutMat);
  oculusOctFrame.rotation.x = Math.PI * 0.5;
  oculusOctFrame.rotation.z = Math.PI / 8;
  oculusOctFrame.position.set(0, 9.97, oculusZ);
  const oculusRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.02, 0.048, 10, 32)), antiqueBrassMat);
  oculusRim.rotation.x = Math.PI * 0.5;
  oculusRim.position.set(0, 9.94, oculusZ);
  // 实体不透明深邃星穹顶画（彻底隔绝上方天花板木纹透底！）
  const oculusFrescoMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(oculusFrescoTex ? { map: oculusFrescoTex, emissiveMap: oculusFrescoTex } : {}),
    emissive: new THREE.Color(0x28549c),
    emissiveIntensity: 0.32,
    roughness: 0.55,
    metalness: 0.12,
  }));
  const oculusFresco = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.04, 28)), oculusFrescoMat);
  oculusFresco.rotation.x = Math.PI * 0.5;
  oculusFresco.position.set(0, 10.03, oculusZ);
  // 仅共鸣爆发时亮起的冰蓝承光叠层
  const oculusGlassMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.05,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const oculusDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.98, 28)), oculusGlassMat);
  oculusDisc.rotation.x = Math.PI * 0.5;
  oculusDisc.position.set(0, 9.96, oculusZ);
  root.add(oculusOctFrame, oculusRim, oculusFresco, oculusDisc);

  // 2 盏华丽大型水晶烛台吊灯（微错开彩窗边缘至 x=±7.38、y=6.02、z=-1.65，并柔和烛焰高光令水晶吊坠纤毫毕现！）
  const refineChandelierCrystals = (ch) => {
    if (!ch || !ch.group) return;
    ch.group.traverse((obj) => {
      if (!obj.material) return;
      if (obj.isInstancedMesh && obj.material.isMeshPhysicalMaterial) {
        obj.material.color.setHex(0xe6f2ff);
        obj.material.emissive.setHex(0x60a5fa);
        obj.material.emissiveIntensity = 0.03;
        obj.material.opacity = 0.52;
        obj.material.roughness = 0.06;
        obj.material.clearcoat = 0.9;
        obj.material.depthWrite = false;
        obj.material.needsUpdate = true;
      } else if (obj.material.isMeshBasicMaterial) {
        if (obj.material.blending === THREE.AdditiveBlending) {
          obj.material.color.setHex(0xffb454);
          obj.material.opacity = 0.34;
          obj.material.needsUpdate = true;
        } else if (obj.material.toneMapped === false) {
          obj.material.toneMapped = true;
          obj.material.color.setHex(0xfff3c4);
          obj.material.needsUpdate = true;
        }
      }
    });
  };
  const chanL = H.createChandelier(tracker, { radius: 1.08, candles: 8, withLight: true });
  chanL.group.position.set(-7.38, 6.02, -1.65);
  refineChandelierCrystals(chanL);
  const chanR = H.createChandelier(tracker, { radius: 1.08, candles: 8, withLight: true });
  chanR.group.position.set(7.38, 6.02, -1.65);
  refineChandelierCrystals(chanR);
  root.add(chanL.group, chanR.group);

  // 1.6 两扇单层完整哥特尖拱彩绘花窗（y = 1.56..8.77）+ 落地垂褶皇家蓝丝绒长帘
  //     区分公爵府私宅与学院大教堂：显式绑定典雅克制的 stained_lancet_family_chapel（霜雪银百合+蓝紫调，呼应 crest_vesteria_study！）
  const familyChapelGlassTex =
    (typeof worldTex?.artTexture === 'function' ? worldTex.artTexture('stained_lancet_family_chapel') : null) ||
    (typeof worldTex?.stainedGlass === 'function' ? worldTex.stainedGlass('family_chapel') : null);
  const winL = H.createGothicWindow(tracker, {
    width: 2.4,
    height: 6.2,
    theme: 'family_chapel',
    shaft: true,
    shaftAngleX: -0.42,
    shaftAngleZ: 0.12,
    frameColor: 0xd9d2c5,
  });
  winL.group.position.set(-5.35, 4.66, -5.22);
  root.add(winL.group);

  const winR = H.createGothicWindow(tracker, {
    width: 2.4,
    height: 6.2,
    theme: 'family_chapel',
    shaft: true,
    shaftAngleX: -0.42,
    shaftAngleZ: -0.12,
    frameColor: 0xd9d2c5,
  });
  winR.group.position.set(5.35, 4.66, -5.22);
  root.add(winR.group);

  // 校准彩窗 GPT 贴图 PBR 通道与体积光（显式挂载 normalMap / emissiveMap / roughnessMap，绝不过曝抢戏）
  const tameWindowGlare = (winHandle, sideSign) => {
    if (winHandle.glassMat) {
      if (familyChapelGlassTex) {
        const ud = familyChapelGlassTex.userData || {};
        winHandle.glassMat.map = familyChapelGlassTex;
        winHandle.glassMat.emissiveMap = ud.emissiveMap || familyChapelGlassTex;
        if (ud.normalMap) {
          winHandle.glassMat.normalMap = ud.normalMap;
          winHandle.glassMat.normalScale = new THREE.Vector2(0.58, 0.58);
        }
        if (ud.roughnessMap) {
          winHandle.glassMat.roughnessMap = ud.roughnessMap;
        }
        winHandle.glassMat.emissive = new THREE.Color(0xf2f6ff);
      }
      winHandle.glassMat.emissiveIntensity = 0.44;
      winHandle.glassMat.roughness = 0.20;
      winHandle.glassMat.metalness = 0.06;
      winHandle.glassMat.needsUpdate = true;
    }
    if (winHandle.shaft && winHandle.shaft.mesh) {
      const rz = sideSign * 0.12;
      winHandle.shaft.mesh.scale.set(0.76, 0.70, 0.76);
      winHandle.shaft.mesh.rotation.set(-0.42, 0, rz);
      winHandle.shaft.mesh.position.set(Math.sin(rz) * 4.45, -1.49, 2.06);
    }
    if (winHandle.shaft && winHandle.shaft.material && winHandle.shaft.material.uniforms) {
      winHandle.shaft.material.uniforms.uOpacity.value = 0.065;
      winHandle.shaft.material.uniforms.uReadability.value = 0.58;
      if (winHandle.shaft.material.uniforms.uStreakIntensity) {
        winHandle.shaft.material.uniforms.uStreakIntensity.value = 0.85;
      }
    }
  };
  tameWindowGlare(winL, 1);
  tameWindowGlare(winR, -1);

  // 1.6b 公爵府书房木地板淡淡霜雪百合彩玻光斑（palette: 'family_chapel', opacity: 0.28，elevation 0.022 高于全部地毯零 Z-fighting！）
  const studyCaustics = [];
  if (typeof H.createStainedGlassCaustics === 'function') {
    [
      { x: -4.65, z: 0.35, skewX:  0.24 },
      { x:  4.65, z: 0.35, skewX: -0.24 },
    ].forEach((cs) => {
      const caustic = H.createStainedGlassCaustics(tracker, {
        palette: 'family_chapel',
        width: 3.6,
        length: 4.4,
        skewX: cs.skewX,
        opacity: 0.28,
        windowCount: 1,
        elevation: 0.022,
      });
      caustic.position.set(cs.x, 0, cs.z);
      root.add(caustic);
      studyCaustics.push(caustic);
    });
  }

  // 构建落地重磅垂褶丝绒长帘（自然垂落轻触地板 y=0.01，紧贴布面的编织束带环告别硬铁衣架）
  function buildVelvetCurtainSide(sideSign) {
    const cg = new THREE.Group();
    const cH = 8.94;
    const cW = 0.76;
    const geo = tracker.geo(new THREE.PlaneGeometry(cW, cH, 16, 32));
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const u = (x + cW * 0.5) / cW;
      const v = (cH * 0.5 - y) / cH; // 0 top (y=8.95) -> 1 floor (y=0.01)
      // 在下腰部 v ≈ 0.68（离地约 2.8m）向窗外侧优雅束拢，下摆自然散开轻拂地板
      const cinch = Math.exp(-Math.pow((v - 0.68) * 5.0, 2.0));
      const floorPool = Math.max(0, (v - 0.94) / 0.06);
      const narrowedX = x * (1.0 - cinch * 0.46 + floorPool * 0.14) + sideSign * cinch * 0.16;
      const pleat = Math.sin(u * Math.PI * 7.0) * (0.078 - cinch * 0.032) + Math.cos(u * Math.PI * 13.0) * 0.02;
      const depthLift = cinch * 0.07 + v * 0.035 + floorPool * 0.08;
      pos.setX(i, narrowedX);
      pos.setZ(i, pleat + depthLift);
    }
    geo.computeVertexNormals();
    const drapeMesh = new THREE.Mesh(geo, velvetCurtainDeepMat);
    drapeMesh.position.y = -cH * 0.5;
    drapeMesh.castShadow = true;

    // 窗帘内侧香槟金滚边垂条
    const hemTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.034, cH * 0.985, 0.035)), brassMat);
    hemTrim.position.set(-sideSign * (cW * 0.43), -cH * 0.492, 0.065);
    // 紧贴布面腰部收褶的椭圆鎏金编织束带环与垂坠流苏（严密贴合织物轮廓）
    const tieY = -cH * 0.68;
    const tieLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.195, 0.017, 8, 20)), brassMat);
    tieLoop.rotation.x = Math.PI * 0.5;
    tieLoop.scale.set(1.06, 0.44, 1.0);
    tieLoop.position.set(sideSign * 0.16, tieY, 0.092);
    const tasselCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.22, 6)), brassMat);
    tasselCord.position.set(sideSign * 0.04, tieY - 0.12, 0.175);
    const tasselCone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.036, 0.16, 8)), brassMat);
    tasselCone.position.set(sideSign * 0.04, tieY - 0.28, 0.175);
    cg.add(drapeMesh, hemTrim, tieLoop, tasselCord, tasselCone);
    return cg;
  }

  const rodFinialGeo = makeSafeLathe([
    [0.026, 0.0], [0.072, 0.045], [0.055, 0.095], [0.078, 0.15], [0.016, 0.24],
  ], 12);

  // 为左右两扇单层哥特彩窗装配窗顶外沿胡桃木檐口与落地丝绒长帘（完整呈现彩璃原生纹理与石窗棂，零人工黑线网格！）
  [-5.35, 5.35].forEach((wx) => {
    const winAcc = new THREE.Group();
    winAcc.position.set(wx, 0, -5.2);

    // 尖拱顶点之上（y = 9.32）的雕花胡桃木鎏金檐口，100% 避开 y=8.77 彩窗拱顶
    const headerCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.48, 0.24, 0.36)), walnutMat);
    headerCornice.position.set(0, 9.36, 0.32);
    const headerGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.54, 0.05, 0.39)), antiqueBrassMat);
    headerGold.position.set(0, 9.23, 0.34);
    winAcc.add(headerCornice, headerGold);

    // 窗侧独立雕花黄铜挂帘环托 + 落地重磅皇家蓝丝绒长帘（退至窗框外沿 ±1.62，自然垂触地板 y=0.01）
    [-1, 1].forEach((side) => {
      const shortRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.54, 10)), brassMat);
      shortRod.rotation.z = Math.PI * 0.5;
      shortRod.position.set(side * 1.44, 8.95, 0.56);
      const fin = new THREE.Mesh(rodFinialGeo, brassMat);
      fin.rotation.z = -side * Math.PI * 0.5;
      fin.scale.set(0.72, 0.48, 0.72);
      fin.position.set(side * 1.71, 8.95, 0.56);
      const med = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 14)), antiqueBrassMat);
      med.rotation.x = Math.PI * 0.5;
      med.position.set(side * 1.17, 8.95, 0.56);
      winAcc.add(shortRod, fin, med);

      const curt = buildVelvetCurtainSide(side);
      curt.position.set(side * 1.62, 8.95, 0.58);
      winAcc.add(curt);
    });

    root.add(winAcc);

    // 花窗下方雕花矮书柜与皇家蓝丝绒飘窗软垫（宽度精收至 2.34m，左右两侧完整让出落地长帘垂落空间）
    const lowCab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 1.32, 0.72)), darkOakMat);
    lowCab.position.set(wx, 0.66, -5.04);
    const lowCabGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.96, 0.04)), antiqueBrassMat);
    lowCabGold.position.set(wx, 0.66, -4.67);
    const lowCabInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.02, 0.84, 0.05)), walnutMat);
    lowCabInset.position.set(wx, 0.66, -4.66);
    const cushion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.22, 0.16, 0.64)), velvetBlueMat);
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

  // 出口 B [center -> ice_palace_mind]：深胡桃木镶暖金与深皇家蓝大理石嵌心「霜纹古籍阅览台」（底座外径优雅收束至 0.94m）
  const lecternGroup = new THREE.Group();
  lecternGroup.position.set(0, 0, -2.85);
  root.add(lecternGroup);

  const royalMarbleInlayMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x172c56,
    ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
    ...safePbr('marble', 1.6, 1.6, 0.34),
    roughness: 0.28,
    metalness: 0.12,
  }));

  // 高细分（44 段）雕花深胡桃木底座与凹槽古典立柱（外径严格收束至 0.94m，彻底告别惨白生日蛋糕！）
  const daisLatheGeo = makeSafeLathe([
    [0.94, 0.0], [0.94, 0.06], [0.89, 0.11], [0.85, 0.14], [0.85, 0.18],
    [0.73, 0.20], [0.71, 0.25], [0.46, 0.27], [0.38, 0.35], [0.33, 0.44],
    [0.27, 0.54], [0.25, 1.02], [0.31, 1.14], [0.40, 1.24], [0.44, 1.30], [0.38, 1.33], [0.002, 1.33],
  ], 44);
  const daisMesh = new THREE.Mesh(daisLatheGeo, walnutMat);
  daisMesh.castShadow = true;
  daisMesh.receiveShadow = true;
  lecternGroup.add(daisMesh);

  // 台阶顶面深皇家蓝大理石嵌心圆盘
  const royalInlayDeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.70, 0.72, 0.036, 44)), royalMarbleInlayMat);
  royalInlayDeck.position.y = 0.255;
  royalInlayDeck.receiveShadow = true;
  lecternGroup.add(royalInlayDeck);

  // 多阶圆台香槟金嵌环与立柱竖向凹槽浮雕肋
  const goldStepRing1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.87, 0.018, 10, 48)), antiqueBrassMat);
  goldStepRing1.rotation.x = Math.PI * 0.5;
  goldStepRing1.position.y = 0.165;
  const goldStepRing2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.715, 0.02, 10, 44)), brassMat);
  goldStepRing2.rotation.x = Math.PI * 0.5;
  goldStepRing2.position.y = 0.268;
  const pedWaistRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.02, 10, 36)), brassMat);
  pedWaistRing.rotation.x = Math.PI * 0.5;
  pedWaistRing.position.y = 0.46;
  const pedCapRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.425, 0.02, 10, 36)), brassMat);
  pedCapRing.rotation.x = Math.PI * 0.5;
  pedCapRing.position.y = 1.27;
  lecternGroup.add(goldStepRing1, goldStepRing2, pedWaistRing, pedCapRing);

  const daisFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.018, 0.54, 8));
  for (let f = 0; f < 12; f++) {
    const a = (f / 12) * Math.PI * 2;
    const fl = new THREE.Mesh(daisFluteGeo, warmOakMat);
    fl.position.set(Math.cos(a) * 0.268, 0.80, Math.sin(a) * 0.268);
    lecternGroup.add(fl);
  }

  // 深皇家蓝大理石嵌心与雕花胡桃木镶金斜置书案台面
  const pedDesk = new THREE.Group();
  pedDesk.position.set(0, 1.38, 0.04);
  pedDesk.rotation.x = 0.26;
  const pedTopBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 0.088, 0.72)), walnutMat);
  const pedTopBlueInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.94, 0.032, 0.62)), royalMarbleInlayMat);
  pedTopBlueInlay.position.y = 0.048;
  const pedTopGoldBorder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.02, 0.66)), antiqueBrassMat);
  pedTopGoldBorder.position.y = 0.044;
  const pedTopLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.05, 0.032)), brassMat);
  pedTopLip.position.set(0, 0.072, 0.325);
  pedDesk.add(pedTopBase, pedTopGoldBorder, pedTopBlueInlay, pedTopLip);
  lecternGroup.add(pedDesk);

  // 摊开的魔导古籍（温润羊皮纸克制微辉 emissiveIntensity <= 0.14，绝不刺白糊脸）
  const grimoireGroup = new THREE.Group();
  grimoireGroup.position.set(0, 1.48, 0.06);
  grimoireGroup.rotation.x = 0.26;
  lecternGroup.add(grimoireGroup);

  const grimoireCoverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x163468,
    roughness: 0.42,
    metalness: 0.26,
  }));
  const grimoirePageMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: grimoirePageTex,
    emissiveMap: grimoirePageTex,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.10,
    roughness: 0.66,
    side: THREE.DoubleSide,
  }));

  const coverL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.026, 0.58)), grimoireCoverMat);
  coverL.position.set(-0.225, 0, 0);
  coverL.rotation.z = 0.1;
  const coverR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.026, 0.58)), grimoireCoverMat);
  coverR.position.set(0.225, 0, 0);
  coverR.rotation.z = -0.1;

  // 书页底层厚实切口块 + 上层真实自然弧形翻页曲面
  const pageBlockL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.030, 0.53)), parchmentMat);
  pageBlockL.position.set(-0.21, 0.025, 0);
  pageBlockL.rotation.z = 0.1;
  const pageBlockR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.030, 0.53)), parchmentMat);
  pageBlockR.position.set(0.21, 0.025, 0);
  pageBlockR.rotation.z = -0.1;

  const buildCurvedPageGeo = (sideSign) => {
    const geo = tracker.geo(new THREE.PlaneGeometry(0.40, 0.52, 14, 6));
    geo.rotateX(-Math.PI * 0.5);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i);
      const lz = p.getZ(i);
      const t = sideSign < 0 ? (0.20 - lx) / 0.40 : (lx + 0.20) / 0.40;
      const arch = Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 0.04;
      const cornerLift = Math.pow(Math.max(0, t - 0.65) / 0.35, 2) * (0.012 + Math.max(0, lz) * 0.026);
      p.setY(i, 0.04 + arch + cornerLift - t * 0.016);
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  };
  const pageL = new THREE.Mesh(buildCurvedPageGeo(-1), grimoirePageMat);
  pageL.position.set(-0.205, 0.012, 0);
  const pageR = new THREE.Mesh(buildCurvedPageGeo(1), grimoirePageMat);
  pageR.position.set(0.205, 0.012, 0);
  const spineGold = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.59, 12)), brassMat);
  spineGold.rotation.x = Math.PI * 0.5;
  const bookmarkSilk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.03, 0.005, 0.38)), velvetBlueMat);
  bookmarkSilk.position.set(0.045, 0.068, 0.19);
  bookmarkSilk.rotation.y = 0.14;
  grimoireGroup.add(coverL, coverR, pageBlockL, pageBlockR, pageL, pageR, spineGold, bookmarkSilk);

  // 紧贴阅览台底座两侧的精雕黄铜承托水晶底座簇（平时稳坐铜托零半空鬼火刺球，交互共鸣时轻盈升腾！）
  const frostFresnelMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uCoreColor: { value: new THREE.Color(0x2563eb) },
      uRimColor: { value: new THREE.Color(0xbfe8ff) },
      uBoost: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      varying float vH;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        vH = clamp(position.y * 1.4, 0.0, 1.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uCoreColor;
      uniform vec3 uRimColor;
      uniform float uBoost;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      varying float vH;
      void main() {
        float ndv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
        float fresnel = pow(1.0 - ndv, 2.2);
        vec3 col = mix(uCoreColor, uRimColor, clamp(fresnel * 0.8 + vH * 0.25, 0.0, 1.0));
        col *= (0.85 + uBoost * 0.65);
        float alpha = clamp(0.28 + fresnel * 0.45 + uBoost * 0.2, 0.0, 0.86);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  function buildPureFresnelIceCluster(scale = 0.34) {
    const cg = new THREE.Group();
    const shards = [
      [0.0, 0.0, 0.0, 0.13, 0.84, 0.0, 0.0],
      [-0.12, -0.02, 0.04, 0.088, 0.58, 0.12, 0.26],
      [0.12, -0.02, -0.04, 0.092, 0.62, -0.1, -0.24],
      [0.02, -0.04, 0.1, 0.07, 0.44, 0.24, 0.08],
      [-0.05, -0.04, -0.09, 0.07, 0.46, -0.22, 0.12],
    ];
    shards.forEach(([sx, sy, sz, rad, h, rx, rz]) => {
      const sg = new THREE.Group();
      sg.position.set(sx * scale, sy * scale, sz * scale);
      sg.rotation.set(rx, 0, rz);
      const topCone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(rad * scale, h * scale, 6)), frostFresnelMat);
      topCone.position.y = h * 0.5 * scale;
      sg.add(topCone);
      cg.add(sg);
    });
    return cg;
  }

  const crystalCupGeo = makeSafeLathe([
    [0.002, 0.0], [0.12, 0.0], [0.11, 0.032], [0.078, 0.068], [0.105, 0.11], [0.09, 0.12], [0.002, 0.08],
  ], 14);
  const lecternCrystals = [];
  const crystalAnchors = [
    { x: -0.62, y: 0.27, z: 0.12, tiltZ: 0.08, sc: 0.36, phase: 0.0 },
    { x:  0.62, y: 0.27, z: 0.12, tiltZ: -0.08, sc: 0.36, phase: 3.1 },
    { x: -0.52, y: 0.27, z: -0.34, tiltZ: 0.06, sc: 0.28, phase: 1.55 },
    { x:  0.52, y: 0.27, z: -0.34, tiltZ: -0.06, sc: 0.28, phase: 4.65 },
  ];
  crystalAnchors.forEach((ca) => {
    const cup = new THREE.Mesh(crystalCupGeo, antiqueBrassMat);
    cup.position.set(ca.x, ca.y, ca.z);
    cup.scale.setScalar(ca.sc / 0.34);
    lecternGroup.add(cup);

    const cg = buildPureFresnelIceCluster(ca.sc);
    cg.position.set(ca.x, ca.y + 0.07, ca.z);
    cg.rotation.z = ca.tiltZ;
    lecternGroup.add(cg);
    lecternCrystals.push({ obj: cg, baseX: ca.x, baseY: ca.y + 0.07, baseZ: ca.z, phase: ca.phase });
  });

  // 符文光环待机彻底隐藏（避免侧视变脏条），仅在点击共鸣爆发时华丽展开！
  const runeRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: holoRingTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const runeRing1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.86, 0.86, 0.14, 36, 1, true)), runeRingMat);
  runeRing1.position.y = 2.28;
  runeRing1.visible = false;
  const runeRing2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.06, 0.015, 8, 40)), runeRingMat);
  runeRing2.rotation.x = Math.PI * 0.44;
  runeRing2.position.y = 2.32;
  runeRing2.visible = false;
  lecternGroup.add(runeRing1, runeRing2);

  const frostFloorMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: frostSigilTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const frostFloorDecal = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.8, 2.8)), frostFloorMat);
  frostFloorDecal.rotation.x = -Math.PI * 0.5;
  frostFloorDecal.position.set(0, 0.017, 0.1);
  lecternGroup.add(frostFloorDecal);

  const lecternLight = new THREE.PointLight(0x7dd3fc, 2.0, 10, 1.5);
  lecternLight.position.set(0, 2.25, 0.4);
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
  // 2.1 创意亮点②：分段式书架黄铜滑轨（严格截断于书架立柱之间，绝不横切左右彩绘玻璃窗！）
  // --------------------------------------------------------------------------
  const railSpans = [
    { x0: -16.25, x1: -6.82, brkXs: [-15.4, -12.6, -9.8, -7.2] },
    { x0: -3.86,  x1:  3.86, brkXs: [-3.5, -1.1, 1.1, 3.5] },
    { x0:  6.82,  x1: 16.25, brkXs: [7.2, 9.8, 12.6, 15.4] },
  ];
  const railEndCapGeo = tracker.geo(new THREE.SphereGeometry(0.056, 10, 10));
  const railBrkGeo = tracker.geo(new THREE.BoxGeometry(0.068, 0.11, 0.42));
  railSpans.forEach((sp) => {
    const len = sp.x1 - sp.x0;
    const cx = (sp.x0 + sp.x1) * 0.5;
    const segBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.034, len, 12)), brassMat);
    segBar.rotation.z = Math.PI * 0.5;
    segBar.position.set(cx, 4.28, -4.08);
    const capL = new THREE.Mesh(railEndCapGeo, brassMat);
    capL.position.set(sp.x0, 4.28, -4.08);
    const capR = new THREE.Mesh(railEndCapGeo, brassMat);
    capR.position.set(sp.x1, 4.28, -4.08);
    root.add(segBar, capL, capR);
    sp.brkXs.forEach((bx) => {
      const brk = new THREE.Mesh(railBrkGeo, antiqueBrassMat);
      brk.position.set(bx, 4.28, -4.3);
      root.add(brk);
    });
  });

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

    // 优雅铜质侧扶手 + 3 对横向黄铜支脚严密焊固于梯柱（彻底告别悬空扶手杆！）
    const gripX = lx * 1.18;
    const grip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 2.58, 8)), brassMat);
    grip.position.set(gripX, 2.35, 0.12);
    ladderTilt.add(grip);
    [1.06, 3.64].forEach((ey) => {
      const endBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), antiqueBrassMat);
      endBall.position.set(gripX, ey, 0.12);
      ladderTilt.add(endBall);
    });
    const dxGrip = gripX - lx;
    const dzGrip = 0.105;
    const brkLen = Math.hypot(dxGrip, dzGrip);
    const brkYaw = Math.atan2(dxGrip, dzGrip);
    [1.18, 2.35, 3.52].forEach((by) => {
      const standoff = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.012, brkLen, 8)), antiqueBrassMat);
      standoff.rotation.x = Math.PI * 0.5;
      standoff.rotation.z = -brkYaw;
      standoff.position.set((lx + gripX) * 0.5, by, 0.068);
      const railCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.036, 8)), brassMat);
      railCollar.rotation.x = Math.PI * 0.5;
      railCollar.position.set(lx, by, 0.052);
      const gripCollar = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.021, 8, 8)), brassMat);
      gripCollar.position.set(gripX, by, 0.12);
      ladderTilt.add(standoff, railCollar, gripCollar);
    });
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

  // 秘藏高格古典典籍《初级魔力通论》等三部藏书（平时隐于高架，以精致黄铜书格铭牌+柔和星芒微粒提示，告别现代蓝底白框小方牌！）
  const secretTomes = [
    {
      title: '初级魔力通论',
      ladderX: -2.05,
      shelfPos: new THREE.Vector3(-2.05, 3.65, -4.64),
      bg: '#1c3259',
      haloCol: 0xe5c16b,
      story: '木梯轻滚至秘藏格，蓝金皮面封皮的《初级魔力通论》泛着微光缓缓飞落。希尔维亚记得幼年时总偷偷踩着这架书梯翻阅它——“魔力并非凭空呼唤，而是与水流同频的呼吸。”',
    },
    {
      title: '北境雪原星志',
      ladderX: 2.35,
      shelfPos: new THREE.Vector3(2.35, 3.82, -4.64),
      bg: '#233f4f',
      haloCol: 0x7dd3fc,
      story: '书梯沿黄铜滑轨滑向东侧秘格，一本银蓝羊皮《北境雪原星志》轻盈飘下，夹页中记录着极北赫兰的冰原古道与“七座山”的传说手绘。',
    },
    {
      title: '维斯特利亚家史',
      ladderX: -3.15,
      shelfPos: new THREE.Vector3(-3.15, 3.55, -4.64),
      bg: '#4e1f2b',
      haloCol: 0xf0c26e,
      story: '木轮轻响滑至中厅西侧高架，深绯鎏金封皮的《维斯特利亚家史》展翼浮落，卷首写着初代公爵留给后人的家训：“守土以仁，藏锋以静，纵遇风雪不折其志。”',
    },
  ];

  const tomeCoverTexList = secretTomes.map((t) => buildTomeCoverTex(THREE, tracker, t.title, t.bg));
  const floatingTomeGroup = new THREE.Group();
  floatingTomeGroup.position.copy(secretTomes[0].shelfPos);
  floatingTomeGroup.visible = false; // 平时静卧书格内，绝不化作贴在书架上的“蓝底现代方牌”！
  root.add(floatingTomeGroup);

  const tomeFrontMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: tomeCoverTexList[0],
    emissiveMap: tomeCoverTexList[0],
    emissive: new THREE.Color(0xf0d28c),
    emissiveIntensity: 0.28,
    roughness: 0.44,
    metalness: 0.16,
  }));
  const tomeBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.56, 0.088)), tomeFrontMat);
  const tomeSpine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.56, 12)), walnutMat);
  tomeSpine.position.x = -0.21;
  const tomePages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.39, 0.52, 0.068)), parchmentMat);
  tomePages.position.x = 0.02;
  const tomeClasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.08, 0.098)), brassMat);
  tomeClasp.position.set(0.21, 0, 0);
  const tomeHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xfde68a,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const tomeHalo = new THREE.Sprite(tomeHaloMat);
  tomeHalo.scale.set(1.25, 1.25, 1);
  const tomeRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const tomeAuraRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.38, 0.48, 32)), tomeRingMat);
  floatingTomeGroup.add(tomeBody, tomeSpine, tomePages, tomeClasp, tomeHalo, tomeAuraRing);

  // 为 3 处高架秘藏格安装典雅细长黄铜铭牌与微弱星芒微粒提示（绝不使用现代蓝底小方牌）
  const shelfSparkMats = [];
  const brassPlaqueBackGeo = tracker.geo(new THREE.BoxGeometry(0.38, 0.068, 0.022));
  const brassPlaqueRimGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.082, 0.014));
  secretTomes.forEach((t) => {
    const pRim = new THREE.Mesh(brassPlaqueRimGeo, walnutMat);
    pRim.position.set(t.shelfPos.x, t.shelfPos.y - 0.14, -4.64);
    const pPlate = new THREE.Mesh(brassPlaqueBackGeo, antiqueBrassMat);
    pPlate.position.set(t.shelfPos.x, t.shelfPos.y - 0.14, -4.63);
    root.add(pRim, pPlate);

    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: t.haloCol,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    sp.position.set(t.shelfPos.x, t.shelfPos.y + 0.02, -4.58);
    sp.scale.set(0.36, 0.36, 1);
    root.add(sp);
    shelfSparkMats.push(sm);
  });

  // --------------------------------------------------------------------------
  // 2.2 创意亮点①：巴洛克精雕黄铜天球仪 + 4.2m 宏伟 3D 全息蓝色星座星穹投影
  //     高段数（40 段）雪瓷胡桃木镶铜仪座 + 涡卷铸铜四爪托臂 + 刻度子午环与轴承 + 深皇家蓝鎏金星图球心！
  // --------------------------------------------------------------------------
  const armillaryRoot = new THREE.Group();
  armillaryRoot.position.set(6.2, 0, -2.65);
  root.add(armillaryRoot);

  // 精细刻度黄铜材质（复用于星座腰箍、地平刻度圈与三层星环）
  const scaledBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: brassScaleTex,
    color: 0xf4d88a,
    roughness: 0.26,
    metalness: 0.86,
  }));

  // 1) 高细分（40 段）雕刻雪瓷大理石 + 嵌胡桃木与黄铜星座腰箍的多阶古典仪座
  const armBaseLatheGeo = makeSafeLathe([
    [0.98, 0.0], [0.98, 0.06], [0.92, 0.12], [0.85, 0.16], [0.84, 0.22],
    [0.72, 0.26], [0.64, 0.33], [0.56, 0.42], [0.46, 0.48],
    [0.44, 0.96], [0.51, 1.04], [0.62, 1.12], [0.66, 1.18], [0.58, 1.23], [0.002, 1.23],
  ], 40);
  const armPedMesh = new THREE.Mesh(armBaseLatheGeo, porcelainMat);
  armPedMesh.castShadow = true;
  armPedMesh.receiveShadow = true;
  armillaryRoot.add(armPedMesh);

  // 仪座嵌入深胡桃木鼓身饰环、16 道竖向古典凹槽柱肋与黄铜刻度星座腰箍
  const armWalnutDrum = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.75, 0.82, 0.14, 36)), walnutMat);
  armWalnutDrum.position.y = 0.23;
  const armZodiacBelt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.485, 0.485, 0.14, 40, 1, true)), scaledBrassMat);
  armZodiacBelt.position.y = 0.72;
  const armBeltTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.49, 0.018, 10, 40)), brassMat);
  armBeltTop.rotation.x = Math.PI * 0.5;
  armBeltTop.position.y = 0.79;
  const armBeltBot = armBeltTop.clone();
  armBeltBot.position.y = 0.65;
  const armBaseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.88, 0.022, 10, 44)), antiqueBrassMat);
  armBaseGold.rotation.x = Math.PI * 0.5;
  armBaseGold.position.y = 0.15;
  const armCrownGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.64, 0.026, 10, 40)), brassMat);
  armCrownGold.rotation.x = Math.PI * 0.5;
  armCrownGold.position.y = 1.19;
  const armTopBowl = new THREE.Mesh(
    makeSafeLathe([[0.002, 1.22], [0.34, 1.22], [0.22, 1.29], [0.16, 1.38], [0.24, 1.44], [0.002, 1.45]], 32),
    antiqueBrassMat
  );
  armillaryRoot.add(armWalnutDrum, armZodiacBelt, armBeltTop, armBeltBot, armBaseGold, armCrownGold, armTopBowl);

  const armFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.52, 8));
  for (let f = 0; f < 16; f++) {
    const a = (f / 16) * Math.PI * 2;
    const fl = new THREE.Mesh(armFluteGeo, carvedStoneMat);
    fl.position.set(Math.cos(a) * 0.452, 0.72, Math.sin(a) * 0.452);
    armillaryRoot.add(fl);
  }

  // 2) 巴洛克涡卷铸铜四爪托臂支架 + 水平雕刻刻度地平环 + 外子午承托弧与极轴轴承节点（彻底取代四根直筷子！）
  const armCenterY = 2.26;
  const horizonRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.98, 0.042, 14, 48)), scaledBrassMat);
  horizonRing.rotation.x = Math.PI * 0.5;
  horizonRing.position.y = armCenterY;
  const horizonTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.03, 0.014, 8, 48)), brassMat);
  horizonTrim.rotation.x = Math.PI * 0.5;
  horizonTrim.position.y = armCenterY;
  const fixedMeridianCradle = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.94, 0.032, 12, 42, Math.PI * 1.18)),
    antiqueBrassMat
  );
  fixedMeridianCradle.rotation.z = Math.PI * 0.91;
  fixedMeridianCradle.position.y = armCenterY;
  armillaryRoot.add(horizonRing, horizonTrim, fixedMeridianCradle);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a), sa = Math.sin(a);
    // 优雅 S 型涡卷铸铜爪臂（从仪座顶冠旋出，优雅托起地平刻度环）
    const clawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.34, 1.24, sa * 0.34),
      new THREE.Vector3(ca * 0.56, 1.38, sa * 0.56),
      new THREE.Vector3(ca * 0.86, 1.66, sa * 0.86),
      new THREE.Vector3(ca * 1.01, 1.98, sa * 1.01),
      new THREE.Vector3(ca * 0.98, armCenterY - 0.03, sa * 0.98),
    ]);
    const clawTube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(clawCurve, 22, 0.036, 10, false)), brassMat);
    // 内侧卷草涡旋肋饰
    const voluteCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.24, 1.36, sa * 0.24),
      new THREE.Vector3(ca * 0.54, 1.62, sa * 0.54),
      new THREE.Vector3(ca * 0.44, 1.82, sa * 0.44),
      new THREE.Vector3(ca * 0.32, 1.72, sa * 0.32),
    ]);
    const voluteTube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(voluteCurve, 16, 0.02, 8, false)), antiqueBrassMat);
    // 爪臂顶端铆接轴承托节
    const jointBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.056, 12, 12)), brassMat);
    jointBoss.position.set(ca * 0.98, armCenterY - 0.02, sa * 0.98);
    const baseScrollBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.052, 12, 12)), antiqueBrassMat);
    baseScrollBoss.position.set(ca * 0.46, 1.28, sa * 0.46);
    armillaryRoot.add(clawTube, voluteTube, jointBoss, baseScrollBoss);
  }

  // 倾斜地轴与南北极精密黄铜轴承节点 + 车花北极星矛尖
  const polarAxisGroup = new THREE.Group();
  polarAxisGroup.position.y = armCenterY;
  polarAxisGroup.rotation.z = -0.38;
  const polarRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 2.04, 10)), brassMat);
  const northBearing = new THREE.Mesh(
    makeSafeLathe([[0.016, 0], [0.068, 0.03], [0.048, 0.08], [0.072, 0.13], [0.014, 0.26], [0.002, 0.3]], 14),
    brassMat
  );
  northBearing.position.y = 0.88;
  const southBearing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.064, 0.044, 0.1, 14)), antiqueBrassMat);
  southBearing.position.y = -0.9;
  polarAxisGroup.add(polarRod, northBearing, southBearing);
  armillaryRoot.add(polarAxisGroup);

  // 3) 三层相互嵌套旋转的精细刻度黄铜星环
  const ringOuterGroup = new THREE.Group();
  ringOuterGroup.position.y = armCenterY;
  armillaryRoot.add(ringOuterGroup);

  const ringOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.86, 0.04, 14, 48)), scaledBrassMat);
  ringOuterGroup.add(ringOuter);

  const ringMidGroup = new THREE.Group();
  ringMidGroup.rotation.z = 0.42;
  ringOuterGroup.add(ringMidGroup);
  const ringMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.71, 0.034, 12, 42)), scaledBrassMat);
  ringMid.rotation.x = Math.PI * 0.5;
  ringMidGroup.add(ringMid);

  // 12 颗黄道鎏金星芒铆钉 + 4 颗轨道公转小行星金球
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.035, 0)), brassMat);
    stud.position.set(Math.cos(a) * 0.71, 0, Math.sin(a) * 0.71);
    ringMidGroup.add(stud);
  }

  const ringInnerGroup = new THREE.Group();
  ringInnerGroup.rotation.x = 0.55;
  ringMidGroup.add(ringInnerGroup);
  const ringInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.54, 0.026, 12, 36)), brassMat);
  ringInnerGroup.add(ringInner);

  const orbitPlanets = [];
  const planetRadii = [0.62, 0.46, 0.78, 0.37];
  planetRadii.forEach((r, idx) => {
    const pOrb = new THREE.Group();
    const sphere = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.052 + (idx % 2) * 0.016, 16, 14)),
      idx === 1 ? tracker.mat(new THREE.MeshStandardMaterial({ color: 0x93c5fd, emissive: 0x3b82f6, emissiveIntensity: 0.78, roughness: 0.16 })) : brassMat
    );
    sphere.position.set(r, 0, 0);
    pOrb.add(sphere);
    pOrb.rotation.z = 0.25 * (idx - 1.5);
    ringOuterGroup.add(pOrb);
    orbitPlanets.push({ group: pOrb, spd: 0.5 + idx * 0.38 });
  });

  // 4) 中央深皇家蓝釉面鎏金星图球 + 晶莹半透星辉水晶外罩与鎏金细星轨（彻底删除粗糙白色 wireframe 线框球！）
  const earthCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: celestialEnamelTex,
    emissiveMap: celestialEnamelTex,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.58,
    roughness: 0.12,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  }));
  const earthCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.26, 36, 24)), earthCoreMat);
  earthCore.position.y = armCenterY;

  const crystalShellGroup = new THREE.Group();
  crystalShellGroup.position.y = armCenterY;
  const crystalShellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.18,
    roughness: 0.04,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  }));
  const crystalShell = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.295, 32, 22)), crystalShellMat);
  const fineOrbitEq = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.305, 0.008, 8, 40)), brassMat);
  fineOrbitEq.rotation.x = Math.PI * 0.5;
  const fineOrbitEc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.312, 0.007, 8, 40)), brassMat);
  fineOrbitEc.rotation.set(Math.PI * 0.5 + 0.42, 0, 0.35);
  crystalShellGroup.add(crystalShell, fineOrbitEq, fineOrbitEc);

  const armLight = new THREE.PointLight(0x60a5fa, 1.8, 12, 1.5);
  armLight.position.set(0, 2.75, 0.3);
  armillaryRoot.add(earthCore, crystalShellGroup, armLight);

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

  // 桌面细节①：精工黄铜祖母绿套料玻璃罩银行家台灯（双叉铜臂 + 梯弧绿玻璃罩 + 暖白内衬 + 铜拉链开关）
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-0.98, 0.94, -0.26);
  deskGroup.add(lampGroup);

  const lampFoot = new THREE.Mesh(
    makeSafeLathe([
      [0.175, 0], [0.175, 0.024], [0.148, 0.042], [0.125, 0.056],
      [0.068, 0.088], [0.036, 0.128], [0.048, 0.145], [0.03, 0.165],
    ], 24),
    antiqueBrassMat
  );
  const lampStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.02, 0.028, 0.38, 14)), brassMat);
  lampStem.position.y = 0.33;
  // 双叉弯臂支架与调节旋钮
  [-0.17, 0.17].forEach((sideX) => {
    const yoke = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.44, 0),
      new THREE.Vector3(sideX * 0.65, 0.49, 0.02),
      new THREE.Vector3(sideX, 0.56, 0.055),
    ]);
    const yMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(yoke, 12, 0.011, 8, false)), brassMat);
    const knob = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.022, 10)), antiqueBrassMat);
    knob.rotation.z = Math.PI * 0.5;
    knob.position.set(sideX * 1.08, 0.56, 0.055);
    lampGroup.add(yMesh, knob);
  });
  // 真实梯弧形深祖母绿套料玻璃罩（ExtrudeGeometry）+ 暖象牙内反射面
  const shadeShape = new THREE.Shape();
  shadeShape.moveTo(-0.13, -0.05);
  shadeShape.quadraticCurveTo(-0.11, 0.085, 0.0, 0.095);
  shadeShape.quadraticCurveTo(0.11, 0.085, 0.13, -0.05);
  shadeShape.lineTo(0.11, -0.05);
  shadeShape.quadraticCurveTo(0.092, 0.064, 0.0, 0.074);
  shadeShape.quadraticCurveTo(-0.092, 0.064, -0.11, -0.05);
  shadeShape.closePath();
  const bankerShadeGeo = tracker.geo(new THREE.ExtrudeGeometry(shadeShape, {
    depth: 0.33,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  bankerShadeGeo.rotateY(Math.PI * 0.5);
  bankerShadeGeo.translate(-0.165, 0, 0);
  const lampShadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x0f5c3a,
    emissive: 0x157347,
    emissiveIntensity: 0.34,
    roughness: 0.14,
    metalness: 0.06,
    clearcoat: 0.9,
    side: THREE.DoubleSide,
  }));
  const lampShade = new THREE.Mesh(bankerShadeGeo, lampShadeMat);
  lampShade.rotation.x = 0.22;
  lampShade.position.set(0.0, 0.57, 0.06);
  const lampInnerGlow = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 10)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe8b0 }))
  );
  lampInnerGlow.rotation.z = Math.PI * 0.5;
  lampInnerGlow.position.set(0.0, 0.545, 0.068);
  // 下垂细铜珠拉链与橡果坠
  const pullChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 6)), brassMat);
  pullChain.position.set(0.07, 0.45, 0.05);
  const pullAcorn = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.014, 8, 8)), brassMat);
  pullAcorn.scale.set(0.85, 1.35, 0.85);
  pullAcorn.position.set(0.07, 0.375, 0.05);
  const deskLampLight = new THREE.PointLight(0xffcf78, 2.0, 9.5, 1.5);
  deskLampLight.position.set(0.12, 0.62, 0.18);
  lampGroup.add(lampFoot, lampStem, lampShade, lampInnerGlow, pullChain, pullAcorn, deskLampLight);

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

  // 典雅低饱和古籍精装构造器（覆皮硬壳 + 内凹羊皮书页 + 圆脊 + 烫金脊棱，绝非高饱和乐高方块！）
  function buildHeirloomFolio(w, h, d, colHex) {
    const fg = new THREE.Group();
    const coverMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: colHex,
      roughness: 0.66,
      metalness: 0.05,
    }));
    const boardT = Math.min(0.012, h * 0.18);
    const botCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, boardT, d)), coverMat);
    botCover.position.y = boardT * 0.5;
    const topCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, boardT, d)), coverMat);
    topCover.position.y = h - boardT * 0.5;
    const pageBlk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.02, h - boardT * 1.9, d - 0.024)), parchmentMat);
    pageBlk.position.set(0.006, h * 0.5, 0);
    const spine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(h * 0.5, h * 0.5, d, 10)), coverMat);
    spine.rotation.x = Math.PI * 0.5;
    spine.position.set(-w * 0.5, h * 0.5, 0);
    fg.add(botCover, topCover, pageBlk, spine);
    // 书脊 3 道微凸古铜烫金脊环
    [-d * 0.3, 0, d * 0.3].forEach((sz) => {
      const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(h * 0.505, 0.004, 6, 12, Math.PI)), antiqueBrassMat);
      band.rotation.z = Math.PI * 0.5;
      band.position.set(-w * 0.5, h * 0.5, sz);
      fg.add(band);
    });
    return fg;
  }

  // 书案右后典雅精装法典摞 + 绑红带羊皮卷轴
  const deskBookCols = [0x243656, 0x522528, 0x263f31];
  let deskStackY = 0.942;
  deskBookCols.forEach((col, i) => {
    const bh = 0.068 - i * 0.005;
    const bk = buildHeirloomFolio(0.44 - i * 0.03, bh, 0.32 - i * 0.015, col);
    bk.position.set(1.12, deskStackY, -0.26);
    bk.rotation.y = 0.14 * (i - 1);
    deskGroup.add(bk);
    deskStackY += bh;
  });
  // 精巧细羊皮卷轴（收细直径至 0.024m 搭配暗红丝带与胡桃木轴端，告别粗白擀面杖）
  const agedScrollMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6d6b4,
    roughness: 0.84,
    metalness: 0.02,
  }));
  for (let r = 0; r < 2; r++) {
    const scrollG = new THREE.Group();
    scrollG.position.set(-0.62, 0.968 + r * 0.044, 0.24 - r * 0.075);
    scrollG.rotation.y = 0.25 + r * 0.18;
    const scroll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.36, 12)), agedScrollMat);
    scroll.rotation.z = Math.PI * 0.5;
    const ribbon = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.027, 0.027, 0.034, 12)), waxSealMat);
    ribbon.rotation.z = Math.PI * 0.5;
    [-0.185, 0.185].forEach((ex) => {
      const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 8, 8)), antiqueBrassMat);
      cap.position.x = ex;
      scrollG.add(cap);
    });
    scrollG.add(scroll, ribbon);
    deskGroup.add(scrollG);
  }

  // 公爵深蓝丝绒菱格拉扣高背扶手椅（哑光丝绒 + 低反光古铜饰边，彻底压低过曝高光！）
  const chairVelvetMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('tapestry', 3.6, 3.6, 0.36),
    color: 0x152b59,
    roughness: 0.94,
    metalness: 0.0,
  }));
  const chairBronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8c6c34,
    roughness: 0.56,
    metalness: 0.52,
  }));
  const chairGroup = new THREE.Group();
  chairGroup.position.set(-6.4, 0, -3.58);
  root.add(chairGroup);
  const cSeatFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.12, 0.88)), walnutMat);
  cSeatFrame.position.y = 0.46;
  const cSeat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.9, 0.16, 0.8)), chairVelvetMat);
  cSeat.position.y = 0.55;
  const cBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 1.18, 0.14)), chairVelvetMat);
  cBack.position.set(0, 1.2, -0.34);
  const cBackGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.90, 1.22, 0.06)), chairBronzeMat);
  cBackGold.position.set(0, 1.2, -0.36);
  const cBackFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 1.34, 0.12)), walnutMat);
  cBackFrame.position.set(0, 1.2, -0.4);

  // 靠背 15 颗切斯特菲尔德菱格雕花拉扣与凹陷绒垫 + 哑光古铜泡钉装饰
  const tuftButtonGeo = tracker.geo(new THREE.SphereGeometry(0.018, 10, 8));
  const tuftRingGeo = tracker.geo(new THREE.TorusGeometry(0.030, 0.007, 6, 12));
  const nailStudGeo = tracker.geo(new THREE.SphereGeometry(0.009, 6, 6));
  const tuftRows = [0.84, 1.08, 1.32, 1.56];
  tuftRows.forEach((ty, rIdx) => {
    const xs = rIdx % 2 === 0 ? [-0.26, 0, 0.26] : [-0.14, 0.14];
    xs.forEach((tx) => {
      const btn = new THREE.Mesh(tuftButtonGeo, chairBronzeMat);
      btn.scale.set(1, 1, 0.5);
      btn.position.set(tx, ty, -0.264);
      const ring = new THREE.Mesh(tuftRingGeo, velvetCurtainDeepMat);
      ring.position.set(tx, ty, -0.268);
      chairGroup.add(btn, ring);
    });
  });
  for (let n = 0; n < 10; n++) {
    const ny = 0.68 + n * 0.115;
    [-0.435, 0.435].forEach((nx) => {
      const stud = new THREE.Mesh(nailStudGeo, chairBronzeMat);
      stud.position.set(nx, ny, -0.285);
      chairGroup.add(stud);
    });
  }

  // 巴洛克弓形雕花木冠顶 + 左右卷草肩饰与车花立柱顶珠
  const cArchCrown = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.068, 10, 24, Math.PI)), walnutMat);
  cArchCrown.position.set(0, 1.84, -0.38);
  const cArchGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.41, 0.016, 8, 22, Math.PI)), chairBronzeMat);
  cArchGold.position.set(0, 1.84, -0.34);
  const cCrestGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.062, 0)), chairBronzeMat);
  cCrestGem.scale.set(1.0, 1.25, 0.4);
  cCrestGem.position.set(0, 2.33, -0.36);
  [-0.5, 0.5].forEach((fx) => {
    const fin = new THREE.Mesh(
      makeSafeLathe([[0.04, 0], [0.055, 0.05], [0.032, 0.11], [0.05, 0.16], [0.008, 0.22]], 10),
      walnutMat
    );
    fin.position.set(fx, 1.86, -0.39);
    chairGroup.add(fin);
  });
  chairGroup.add(cSeatFrame, cSeat, cBack, cBackGold, cBackFrame, cArchCrown, cArchGold, cCrestGem);

  const dukeChairLegGeo = makeSafeLathe([
    [0.024, 0], [0.042, 0.05], [0.028, 0.15], [0.046, 0.28], [0.032, 0.42], [0.04, 0.46],
  ], 12);
  [-0.45, 0.45].forEach((cx) => {
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.095, 0.8)), walnutMat);
    arm.position.set(cx, 0.82, -0.02);
    const armPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.05, 0.56)), chairVelvetMat);
    armPad.position.set(cx, 0.88, -0.02);
    const armScroll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.045, 0.11, 12)), walnutMat);
    armScroll.rotation.z = Math.PI * 0.5;
    armScroll.position.set(cx, 0.82, 0.39);
    const armSup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.038, 0.34, 10)), warmOakMat);
    armSup.position.set(cx, 0.65, 0.3);
    const legF = new THREE.Mesh(dukeChairLegGeo, walnutMat);
    legF.position.set(cx, 0, 0.34);
    const legB = legF.clone(); legB.position.z = -0.34;
    chairGroup.add(arm, armPad, armScroll, armSup, legF, legB);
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
    const pTex = worldTex.portraitCanvas(seed);
    const canvasMesh = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(w, h)),
      tracker.mat(new THREE.MeshStandardMaterial({
        map: pTex,
        ...(pTex?.userData?.normalMap
          ? { normalMap: pTex.userData.normalMap, normalScale: new THREE.Vector2(0.18, 0.18) }
          : safePbr('tapestry', 4.0, 5.2, 0.16)),
        color: 0xffffff,
        roughness: 0.55,
        metalness: 0.04,
      }))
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

  // 壁炉前精雕圆茶几与纯银雕花茶具组（LatheGeometry 梨形壶身 + TubeGeometry 鹅颈壶嘴/卷耳把手/壶盖顶钮 + 瓷杯碟）
  const teaTable = new THREE.Group();
  teaTable.position.set(-11.55, 0, -2.75);
  root.add(teaTable);
  const ttTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.55, 0.52, 0.07, 22)), walnutMat);
  ttTop.position.y = 0.66;
  const ttRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.54, 0.012, 8, 28)), antiqueBrassMat);
  ttRim.rotation.x = Math.PI * 0.5;
  ttRim.position.y = 0.692;
  const ttStem = new THREE.Mesh(makeSafeLathe([
    [0.002, 0.0], [0.34, 0.0], [0.32, 0.04], [0.16, 0.09], [0.085, 0.24], [0.115, 0.34], [0.072, 0.46], [0.095, 0.63],
  ], 18), walnutMat);
  const silverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce4ee,
    roughness: 0.2,
    metalness: 0.88,
  }));
  const teaLiquidMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x9a4814,
    roughness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  }));
  const salverTray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.31, 0.014, 24)), silverMat);
  salverTray.position.set(0.0, 0.702, 0.02);
  const salverRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.335, 0.008, 6, 28)), antiqueBrassMat);
  salverRim.rotation.x = Math.PI * 0.5;
  salverRim.position.set(0.0, 0.71, 0.02);

  // 精雕纯银梨形茶壶（Lathe 壶身与壶盖 + 鹅颈壶嘴 + 卷耳把手 + 顶钮）
  const silverTeapot = new THREE.Group();
  silverTeapot.position.set(-0.11, 0.709, -0.01);
  silverTeapot.rotation.y = 0.38;
  const spBody = new THREE.Mesh(makeSafeLathe([
    [0.002, 0.0], [0.062, 0.0], [0.056, 0.016], [0.105, 0.055], [0.116, 0.102],
    [0.095, 0.148], [0.062, 0.174], [0.070, 0.186], [0.058, 0.194],
  ], 22), silverMat);
  const spLid = new THREE.Mesh(makeSafeLathe([
    [0.060, 0.188], [0.052, 0.212], [0.024, 0.228], [0.002, 0.232],
  ], 18), silverMat);
  const spFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.016, 10, 10)), brassMat);
  spFinial.position.y = 0.244;
  const spBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.115, 0.0045, 8, 24)), brassMat);
  spBand.rotation.x = Math.PI * 0.5;
  spBand.position.y = 0.102;
  const spSpoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.088, 0.062, 0),
    new THREE.Vector3(0.142, 0.084, 0),
    new THREE.Vector3(0.162, 0.148, 0),
    new THREE.Vector3(0.192, 0.182, 0),
  ]);
  const spSpout = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spSpoutCurve, 16, 0.012, 10, false)), silverMat);
  const spHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.068, 0.166, 0),
    new THREE.Vector3(-0.148, 0.178, 0),
    new THREE.Vector3(-0.168, 0.114, 0),
    new THREE.Vector3(-0.136, 0.060, 0),
    new THREE.Vector3(-0.090, 0.054, 0),
  ]);
  const spHandle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spHandleCurve, 18, 0.0095, 8, false)), silverMat);
  silverTeapot.add(spBody, spLid, spFinial, spBand, spSpout, spHandle);

  // 配套雪瓷红茶杯与杯碟
  const teacupGroup = new THREE.Group();
  teacupGroup.position.set(0.15, 0.709, 0.09);
  const saucer = new THREE.Mesh(makeSafeLathe([
    [0.002, 0.0], [0.044, 0.0], [0.072, 0.009], [0.078, 0.015], [0.072, 0.017], [0.036, 0.006], [0.002, 0.005],
  ], 18), porcelainMat);
  const cupBody = new THREE.Mesh(makeSafeLathe([
    [0.002, 0.008], [0.032, 0.008], [0.044, 0.036], [0.052, 0.070], [0.048, 0.072], [0.042, 0.060], [0.002, 0.014],
  ], 16), porcelainMat);
  const cupTea = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.044, 14)), teaLiquidMat);
  cupTea.rotation.x = -Math.PI * 0.5;
  cupTea.position.y = 0.058;
  const cupRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.050, 0.003, 6, 18)), brassMat);
  cupRim.rotation.x = Math.PI * 0.5;
  cupRim.position.y = 0.070;
  const cupEarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.048, 0.062, 0),
    new THREE.Vector3(0.074, 0.058, 0),
    new THREE.Vector3(0.072, 0.034, 0),
    new THREE.Vector3(0.042, 0.028, 0),
  ]);
  const cupEar = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cupEarCurve, 10, 0.0045, 6, false)), porcelainMat);
  teacupGroup.add(saucer, cupBody, cupTea, cupRim, cupEar);
  teaTable.add(ttTop, ttRim, ttStem, salverTray, salverRim, silverTeapot, teacupGroup);

  // --------------------------------------------------------------------------
  // 2.5 落地古典雪瓷花盆绿植、低饱和典雅古籍书摞、巴洛克弯臂多头黄铜烛台与前景低矮装饰
  // --------------------------------------------------------------------------
  const urnPotGeo = makeSafeLathe([
    [0.002, 0.0], [0.24, 0.0], [0.23, 0.05], [0.17, 0.11], [0.28, 0.24],
    [0.34, 0.38], [0.31, 0.48], [0.36, 0.55], [0.32, 0.58], [0.305, 0.50], [0.002, 0.50],
  ], 24);
  const urnSoilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2c1d13, roughness: 0.94, metalness: 0.0 }));
  const urnSoilGeo = tracker.geo(new THREE.CircleGeometry(0.315, 22));
  urnSoilGeo.rotateX(-Math.PI * 0.5);
  function createPottedPlant(scale = 1.0) {
    const g = new THREE.Group();
    const pot = new THREE.Mesh(urnPotGeo, porcelainMat);
    const potFootRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.235, 0.018, 8, 24)), antiqueBrassMat);
    potFootRing.rotation.x = Math.PI * 0.5;
    potFootRing.position.y = 0.045;
    const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.348, 0.024, 8, 24)), brassMat);
    potRim.rotation.x = Math.PI * 0.5;
    potRim.position.y = 0.55;
    const potSoil = new THREE.Mesh(urnSoilGeo, urnSoilMat);
    potSoil.position.y = 0.545;
    const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.062, 1.35, 10)), darkOakMat);
    stem.position.y = 1.08;
    g.add(pot, potFootRing, potRim, potSoil, stem);

    const leafCols = [0x1c452c, 0x255939, 0x2f6b44, 0x458056];
    const blobs = [
      [0, 1.85, 0, 0.48],
      [-0.3, 1.55, 0.15, 0.36],
      [0.32, 1.62, -0.1, 0.38],
      [0.08, 1.45, 0.28, 0.32],
      [-0.18, 2.08, -0.15, 0.34],
    ];
    blobs.forEach(([x, y, z, r], i) => {
      const lm = tracker.mat(new THREE.MeshStandardMaterial({ color: leafCols[i % leafCols.length], roughness: 0.78, flatShading: true }));
      const b = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(r, 1)), lm);
      b.position.set(x, y, z);
      g.add(b);
    });
    g.scale.setScalar(scale);
    return g;
  }

  [
    [-15.3, -3.5, 1.15],
    [-9.62, -3.75, 0.95],
    [10.95, -3.75, 0.95],
    [15.2, -3.5, 1.15],
  ].forEach(([px, pz, sc]) => {
    const plant = createPottedPlant(sc);
    plant.position.set(px, 0, pz);
    root.add(plant);
  });

  // 地面堆叠的低饱和典雅古籍书摞（覆皮硬壳 + 羊皮页边 + 圆脊烫金，告别墙角高饱和乐高书堆！）
  function createBookStack(count = 5, seed = 1) {
    const g = new THREE.Group();
    const cols = [0x4c2424, 0x243452, 0x273e30, 0x523925, 0x3f342c, 0x614c35];
    let accY = 0;
    for (let i = 0; i < count; i++) {
      const w = 0.44 - i * 0.02;
      const d = 0.32 - i * 0.012;
      const bh = 0.068 + ((i + seed) % 3) * 0.008;
      const bk = buildHeirloomFolio(w, bh, d, cols[(i + seed) % cols.length]);
      bk.position.set(Math.sin(i * 1.9 + seed) * 0.028, accY, Math.cos(i * 1.3 + seed) * 0.022);
      bk.rotation.y = (i * 0.24 + seed) % Math.PI;
      g.add(bk);
      accY += bh;
    }
    return g;
  }

  [
    [-13.6, -2.9, 6, 1],
    [-8.6, -3.4, 5, 2],
    [-3.7, -3.45, 7, 3],
    [3.8, -3.45, 6, 4],
    [9.75, -3.55, 5, 5],
    [12.4, -3.2, 7, 6],
    // 前景低矮装饰古籍书摞（z = 3.7..4.2 营造 HD-2D 景深，绝不挡玩家与镜头）
    [-12.2, 3.85, 5, 7],
    [12.2, 3.85, 6, 8],
  ].forEach(([bx, bz, cnt, sd]) => {
    const st = createBookStack(cnt, sd);
    st.position.set(bx, 0, bz);
    root.add(st);
  });

  // 2 座巴洛克车花弯臂多头黄铜落地烛台（右侧阅读区与书案远侧）
  const candelabraFlames = [];
  const candelabraLights = [];
  const candPedGeo = makeSafeLathe([
    [0.002, 0.0], [0.27, 0.0], [0.26, 0.04], [0.19, 0.09], [0.11, 0.18],
    [0.056, 0.36], [0.088, 0.44], [0.044, 0.56], [0.038, 1.25], [0.075, 1.35],
    [0.04, 1.48], [0.036, 1.72], [0.085, 1.78], [0.045, 1.82],
  ], 18);
  const candBranchGeos = [-1, 1].map((side) => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.56, 0),
      new THREE.Vector3(side * 0.14, 1.48, 0),
      new THREE.Vector3(side * 0.25, 1.62, 0),
      new THREE.Vector3(side * 0.24, 1.76, 0),
    ]);
    return tracker.geo(new THREE.TubeGeometry(c, 16, 0.018, 8, false));
  });
  const candCupGeo = makeSafeLathe([[0.016, 0], [0.068, 0.02], [0.076, 0.045], [0.036, 0.052]], 14);
  [[-13.4, -2.5], [11.6, -2.65]].forEach(([cx, cz]) => {
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    const ped = new THREE.Mesh(candPedGeo, antiqueBrassMat);
    const armL = new THREE.Mesh(candBranchGeos[0], brassMat);
    const armR = new THREE.Mesh(candBranchGeos[1], brassMat);
    cg.add(ped, armL, armR);

    // 双层柔和渐变泪滴烛焰 + 克制微光精灵（彻底告别死黄圆锥！）
    const innerFlameGeo = makeSafeLathe([
      [0.002, 0.0], [0.014, 0.014], [0.017, 0.034], [0.010, 0.062], [0.002, 0.082],
    ], 12);
    const outerFlameGeo = makeSafeLathe([
      [0.002, -0.006], [0.025, 0.014], [0.029, 0.042], [0.018, 0.082], [0.002, 0.112],
    ], 12);
    const innerFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff5d6 }));
    const outerFlameMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffa43c,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const candleHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffb85c,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 }));
    [[-0.24, 1.76], [0, 1.82], [0.24, 1.76]].forEach(([ox, cy]) => {
      const cup = new THREE.Mesh(candCupGeo, brassMat);
      cup.position.set(ox, cy, 0);
      const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.032, 0.22, 10)), waxMat);
      wax.position.set(ox, cy + 0.15, 0);
      const flGroup = new THREE.Group();
      flGroup.position.set(ox, cy + 0.26, 0);
      const flIn = new THREE.Mesh(innerFlameGeo, innerFlameMat);
      const flOut = new THREE.Mesh(outerFlameGeo, outerFlameMat);
      const flHalo = new THREE.Sprite(candleHaloMat);
      flHalo.position.y = 0.045;
      flHalo.scale.set(0.26, 0.30, 1);
      flGroup.add(flOut, flIn, flHalo);
      cg.add(cup, wax, flGroup);
      candelabraFlames.push(flGroup);
    });
    const pt = new THREE.PointLight(0xffcb74, 1.6, 9.5, 1.6);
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
      ice_palace_mind: { x: 0.0, z: -1.95, spawnX: -0.9, spawnZ: 1.35, radius: 1.28, color: 0x38bdf8 },
      balcony: { x: 14.6, z: 0.4, spawnX: 12.6, spawnZ: 0.5, radius: 2.1, color: 0x93c5fd },
    },
    SCENE_META.walkBounds
  );
  // 默认出生点微错至 [-0.90, 1.35]，让出中央阅览台轮廓，令希尔维亚银发白袖背靠深沉胡桃木/书墙暗底！
  spawns.default = [-0.90, 1.35];

  // 隐藏全部地板标记的悬浮八面体，并按玩家距离平滑渐显（远离彻底隐藏，绝不踩在出生点鞋底）
  function wrapProximityMarker(mk, x, z, isPortal) {
    let ringMat = null;
    mk.group.traverse((child) => {
      if (child.isMesh && child.geometry) {
        if (child.geometry.type === 'OctahedronGeometry') {
          child.visible = false;
        } else if (child.material && child.material.uniforms && child.material.uniforms.uOpacity) {
          ringMat = child.material;
        }
      }
    });
    mk.group.visible = false;
    return {
      mk,
      x,
      z,
      ringMat,
      fadeStart: isPortal ? 2.8 : 2.2,
      fadeFull: isPortal ? 1.4 : 1.1,
    };
  }
  const portalMarkerItems = markers.map((mk, idx) => {
    const p = portals[idx] || { x: mk.group.position.x, z: mk.group.position.z };
    return wrapProximityMarker(mk, p.x, p.z, true);
  });

  /* ==========================================================================
   * 阶段 4 [创意化]：5 个高表现力微交互（含 2 项独家震撼机关奇观）
   * ========================================================================== */
  const interactMarkers = [];
  function addInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    mk.group.position.set(x, 0, z);
    root.add(mk.group);
    interactMarkers.push(wrapProximityMarker(mk, x, z, false));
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

    // 微交互③：触碰霜纹典籍 · 冰蓝光柱共鸣（移开出生点鞋底至 z = -0.75，靠近渐显星环）
    {
      id: 'frost_grimoire_resonance',
      label: '共鸣霜纹典籍',
      prompt: '按 [E] 轻触霜纹典籍 · 唤起冰蓝光柱共鸣',
      x: 0.0,
      z: -0.75,
      radius: 1.3,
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

  // 为每个微交互配置地板微光符文标记（靠近渐显、远离隐去，无悬浮八面体）
  addInteractMarker(6.2, -1.15, 0x60a5fa);
  addInteractMarker(-2.4, -1.55, 0xfbbf24);
  addInteractMarker(0.0, -0.75, 0x7dd3fc);
  addInteractMarker(-6.4, -1.1, 0xf59e0b);
  addInteractMarker(-11.55, -1.45, 0xfb923c);

  /* ==========================================================================
   * 实时驱动 update(dt, elapsed, env)
   * ========================================================================== */
  const tmpColor = new THREE.Color();
  const tomeDisplayPos = new THREE.Vector3();

  function update(dt, elapsed, env) {
    const cdt = Math.min(dt, 0.08);
    const px = typeof env.playerX === 'number' ? env.playerX : -0.90;
    const pz = typeof env.playerZ === 'number' ? env.playerZ : 1.35;

    // 1. 按玩家近距平滑驱动传送门与微交互地板星环（远离隐藏，绝不破坏古雅宫廷地面）
    for (let i = 0; i < portalMarkerItems.length; i++) {
      const item = portalMarkerItems[i];
      const dist = Math.hypot(px - item.x, pz - item.z);
      const fade = Math.max(0, Math.min(1, (item.fadeStart - dist) / (item.fadeStart - item.fadeFull)));
      item.mk.group.visible = fade > 0.01;
      if (fade > 0.01) {
        item.mk.update(elapsed);
        if (item.ringMat && item.ringMat.uniforms && item.ringMat.uniforms.uOpacity) {
          item.ringMat.uniforms.uOpacity.value *= fade;
        }
      }
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      const item = interactMarkers[i];
      const dist = Math.hypot(px - item.x, pz - item.z);
      const fade = Math.max(0, Math.min(1, (item.fadeStart - dist) / (item.fadeStart - item.fadeFull)));
      item.mk.group.visible = fade > 0.01;
      if (fade > 0.01) {
        item.mk.update(elapsed);
        if (item.ringMat && item.ringMat.uniforms && item.ringMat.uniforms.uOpacity) {
          item.ringMat.uniforms.uOpacity.value *= fade;
        }
      }
    }

    // 2. 哥特彩绘花窗与丁达尔书尘光柱随昼夜/闪电呼吸（修正 .material 严格锁死 uOpacity <= 0.075, uReadability <= 0.62）
    winL.update(elapsed, env);
    winR.update(elapsed, env);
    const cappedWinEmissive = Math.min(0.54, 0.40 + (env.sunFactor || 0) * 0.07 + (env.duskFactor || 0) * 0.05 + (env.lightningFlash || 0) * 0.10);
    if (winL.glassMat) winL.glassMat.emissiveIntensity = cappedWinEmissive;
    if (winR.glassMat) winR.glassMat.emissiveIntensity = cappedWinEmissive;
    if (winL.shaft?.material?.uniforms?.uOpacity) {
      winL.shaft.material.uniforms.uOpacity.value = Math.min(0.07, winL.shaft.material.uniforms.uOpacity.value * 0.22);
    }
    if (winL.shaft?.material?.uniforms?.uReadability) {
      winL.shaft.material.uniforms.uReadability.value = 0.58;
    }
    if (winR.shaft?.material?.uniforms?.uOpacity) {
      winR.shaft.material.uniforms.uOpacity.value = Math.min(0.07, winR.shaft.material.uniforms.uOpacity.value * 0.22);
    }
    if (winR.shaft?.material?.uniforms?.uReadability) {
      winR.shaft.material.uniforms.uReadability.value = 0.58;
    }
    for (let i = 0; i < studyCaustics.length; i++) {
      studyCaustics[i].update(elapsed, env);
    }

    // 3. 吊灯、壁炉、双臂壁灯与落地烛台暖光律动
    const warmEnv = 0.72 + env.duskFactor * 0.42 + env.nightFactor * 0.58;
    chanL.setBoost(warmEnv * 0.85);
    chanR.setBoost(warmEnv * 0.85);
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
      sconceGlowMats[i].emissiveIntensity = Math.min(0.62, 0.36 * warmEnv * fl);
      sconceHaloMats[i].opacity = Math.min(0.32, 0.2 * warmEnv * fl);
    }
    for (let i = 0; i < sconceFlames.length; i++) {
      sconceFlames[i].scale.y = 0.88 + 0.18 * Math.sin(elapsed * 9.5 + i * 1.6);
    }
    for (let i = 0; i < candelabraFlames.length; i++) {
      candelabraFlames[i].scale.y = 0.85 + 0.25 * Math.sin(elapsed * 10.2 + i * 1.8);
    }
    for (let i = 0; i < candelabraLights.length; i++) {
      candelabraLights[i].intensity = (1.45 + 0.18 * Math.sin(elapsed * 8.4 + i)) * warmEnv;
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
    earthCore.rotation.y += cdt * (0.45 + spinRate * 0.35);
    crystalShellGroup.rotation.y -= cdt * (0.28 + spinRate * 0.22);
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

    earthCoreMat.emissiveIntensity = 0.5 + nearArmBoost * 0.35 + anim.holoBlend * 0.85;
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

    floatingTomeGroup.visible = anim.tomeFlyProg > 0.025;
    if (floatingTomeGroup.visible) {
      tomeDisplayPos.set(activeTome.ladderX, 2.25 + Math.sin(elapsed * 2.4) * 0.12, -2.55);
      floatingTomeGroup.position.lerpVectors(activeTome.shelfPos, tomeDisplayPos, anim.tomeFlyProg);
      floatingTomeGroup.rotation.y = anim.tomeFlyProg * (Math.sin(elapsed * 1.4) * 0.45);
      floatingTomeGroup.rotation.x = anim.tomeFlyProg * 0.18;
      tomeFrontMat.emissiveIntensity = 0.24 + anim.tomeFlyProg * 0.55 + 0.08 * Math.sin(elapsed * 4.0);
      tomeHaloMat.opacity = anim.tomeFlyProg * 0.52;
      tomeRingMat.opacity = anim.tomeFlyProg * (0.42 + 0.18 * Math.sin(elapsed * 3.5));
      tomeAuraRing.rotation.z = elapsed * 1.2;
    }
    const distLadder = Math.hypot(px - (-2.4), pz - (-1.55));
    const nearLadder = Math.max(0, 1.0 - distLadder / 3.8);
    for (let i = 0; i < shelfSparkMats.length; i++) {
      shelfSparkMats[i].opacity = 0.18 + nearLadder * 0.18 + 0.12 * Math.sin(elapsed * 2.8 + i * 2.1);
    }

    // 7. 微交互③：霜纹古籍阅览台呼吸 + 共鸣爆发光柱与底座水晶簇（待机克制优雅，绝无脏环与浮刺）
    const distLectern = Math.hypot(px, pz - (-1.6));
    const nearLectern = Math.max(0, 1.0 - distLectern / 3.4);
    anim.resonanceEnergy = Math.max(0, anim.resonanceEnergy - cdt * 0.19);

    grimoireGroup.position.y = 1.48 + Math.sin(elapsed * 2.0) * 0.018 + nearLectern * 0.04 + anim.resonanceEnergy * 0.24;
    grimoirePageMat.emissiveIntensity = 0.10 + nearLectern * 0.04 + anim.resonanceEnergy * 0.58;
    const showResRings = anim.resonanceEnergy > 0.015;
    runeRing1.visible = showResRings;
    runeRing2.visible = showResRings;
    if (showResRings) {
      runeRing1.rotation.y = elapsed * (0.48 + anim.resonanceEnergy * 2.0);
      runeRing2.rotation.z = -elapsed * (0.64 + anim.resonanceEnergy * 2.4);
      runeRingMat.opacity = Math.min(0.66, anim.resonanceEnergy * 0.72);
    }
    frostFloorDecal.rotation.z = elapsed * (0.18 + anim.resonanceEnergy * 1.0);
    frostFloorMat.opacity = 0.07 + nearLectern * 0.10 + anim.resonanceEnergy * 0.36;
    oculusGlassMat.opacity = 0.05 + anim.resonanceEnergy * 0.52;
    lecternLight.intensity = 1.4 + nearLectern * 0.5 + anim.resonanceEnergy * 3.0;

    frostFresnelMat.uniforms.uBoost.value = nearLectern * 0.24 + anim.resonanceEnergy * 1.15;
    for (let i = 0; i < lecternCrystals.length; i++) {
      const c = lecternCrystals[i];
      const liftY = anim.resonanceEnergy > 0.01
        ? anim.resonanceEnergy * 0.42 + Math.sin(elapsed * 2.4 + c.phase) * 0.04 * anim.resonanceEnergy
        : 0.0;
      c.obj.position.set(c.baseX, c.baseY + liftY, c.baseZ);
      c.obj.rotation.y = c.phase + anim.resonanceEnergy * elapsed * 0.9;
    }

    const pillarOp = anim.resonanceEnergy * 0.44;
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
    icePartMat.opacity = 0.02 + nearLectern * 0.08 + anim.resonanceEnergy * 0.65;

    // 8. 微交互④：公爵书案火漆密信悬展、桌上黄铜地球仪悠然自转与翡翠绿罩台灯呼吸聚焦
    anim.letterLift = Math.max(0, anim.letterLift - cdt * 0.28);
    anim.lampFocusBoost = Math.max(0, anim.lampFocusBoost - cdt * 0.32);

    letterHeroGroup.position.y = 0.956 + anim.letterLift * 0.34 + Math.sin(elapsed * 3.0) * anim.letterLift * 0.03;
    letterHeroGroup.rotation.x = anim.letterLift * 0.48;
    heroLetterMat.emissiveIntensity = 0.04 + anim.letterLift * 0.42;
    deskGlobeMesh.rotation.y += cdt * (0.26 + anim.lampFocusBoost * 0.9);
    const lampBreath = 0.94 + 0.06 * Math.sin(elapsed * 2.6);
    deskLampLight.intensity = (1.75 * warmEnv + anim.lampFocusBoost * 2.2) * lampBreath;
    lampShadeMat.emissiveIntensity = 0.3 + anim.lampFocusBoost * 0.55;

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

    // 11. 时钟指针缓慢走动与黄铜钟摆轻晃（基准避开 XII）
    clockHandM.rotation.z = -0.78 - elapsed * 0.06;
    clockHandH.rotation.z = 0.72 - elapsed * 0.005;
    clockPendulumGroup.rotation.z = Math.sin(elapsed * 2.2) * 0.14;
  }

  return {
    group: root,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose() {
      studyCaustics.length = 0;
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

// 与 scenes/study.js 中单层完整哥特尖拱彩窗 winL (-5.35) 和 winR (+5.35) 1:1 精确对齐
const STUDY_WINDOWS = [
  { id: 'winL', x: -5.35, y: 4.66, w: 2.4, h: 6.2, bottomY: 1.56, archSpringY: 6.9, archApexY: 8.77, theme: 'starry', az: 0.12 },
  { id: 'winR', x: 5.35, y: 4.66, w: 2.4, h: 6.2, bottomY: 1.56, archSpringY: 6.9, archApexY: 8.77, theme: 'cobalt', az: -0.12 },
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
        (gType === 'ShapeGeometry' || gType === 'PlaneGeometry') &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        obj.material.emissiveMap &&
        Math.abs(tmpWorld.z - (-5.27)) < 0.25 &&
        Math.abs(Math.abs(tmpWorld.x) - 5.35) < 0.4 &&
        Math.abs(tmpWorld.y - 4.66) < 0.8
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

    const revealDepth = 0.34;
    const revealCenterZ = BACK_WALL_Z + 0.12;
    const revealThick = 0.08;

    for (let i = 0; i < STUDY_WINDOWS.length; i++) {
      const ws = STUDY_WINDOWS[i];
      // 内缩 0.03m 严密藏于单层哥特石框后，任意斜角零漏缝且绝无水平黑切边
      const halfW = ws.w * 0.5 - 0.03;
      const x0 = ws.x - halfW;
      const x1 = ws.x + halfW;
      const y0 = ws.bottomY + 0.03;
      const ySpring = ws.archSpringY;
      const yApex = ws.archApexY - 0.03;

      const hole = new THREE.Path();
      hole.moveTo(x0, y0);
      hole.lineTo(x0, ySpring);
      hole.quadraticCurveTo(x0, ySpring + (yApex - ySpring) * 0.62, ws.x, yApex);
      hole.quadraticCurveTo(x1, ySpring + (yApex - ySpring) * 0.62, x1, ySpring);
      hole.lineTo(x1, y0);
      hole.closePath();
      wallShape.holes.push(hole);

      // 仅保留干净的石砌深窗洞侧壁与窗台底衬（彻底删除与彩窗贴图打架的旧圆筒内衬、外石棂与三道水平横档！）
      const straightH = ySpring - y0;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, straightH + 0.08, revealDepth));
      const sillGeo = tracker.geo(new THREE.BoxGeometry(halfW * 2 + 0.18, revealThick, revealDepth + 0.04));

      const leftRev = new THREE.Mesh(sideGeo, revealStoneMat);
      leftRev.position.set(x0 - revealThick * 0.45, (y0 + ySpring) * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealStoneMat);
      rightRev.position.set(x1 + revealThick * 0.45, (y0 + ySpring) * 0.5, revealCenterZ);
      const botRev = new THREE.Mesh(sillGeo, revealStoneMat);
      botRev.position.set(ws.x, y0 - revealThick * 0.45, revealCenterZ + 0.02);

      group.add(leftRev, rightRev, botRev);
    }

    const piercedGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 22));
    remapWallUv(piercedGeo, BACK_WALL_MIN_X, BACK_WALL_WIDTH, BACK_WALL_MIN_Y, BACK_WALL_HEIGHT);
    // 复用原壁纸材质（绝不交给 tracker.mat 销毁）
    const piercedWall = new THREE.Mesh(piercedGeo, found.backWall.material);
    piercedWall.position.set(0, 0, BACK_WALL_Z);
    piercedWall.receiveShadow = true;
    group.add(piercedWall);
  }

  // 1b. 单层哥特彩窗采用浓郁宝石琉璃半透度（0.82），保留完整饱和彩绘画面同时柔和透出窗外雪夜天光，绝不双层重影打架！
  const translucentPanes = [];
  for (let i = 0; i < found.windowPanes.length; i++) {
    const mat = found.windowPanes[i].material;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = 0.82;
    mat.depthWrite = true;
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

  // 4a. 沿双哥特花窗斜射入室的柔和丁达尔金尘书香粒子（克制不透明度防窗面白爆）
  for (let i = 0; i < STUDY_WINDOWS.length; i++) {
    const ws = STUDY_WINDOWS[i];
    const beamMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(44 * moteDensity),
      width: ws.w * 0.92,
      height: 5.4,
      depth: 2.1,
      colors: ws.theme === 'starry'
        ? [0xffe7a8, 0xfff5db, 0x93c5fd, 0xbae6fd]
        : [0xffe49e, 0xbae6fd, 0xe0f2fe, 0xfff7df],
      size: 16,
      opacity: 0.34,
      speed: 0.22,
      seed: 411 + i * 37,
    });
    // 严格沿后墙彩窗（z≈-5.0, y≈7.2）斜向下射向中景地面（z≈-1.2, y≈0.2），彻底避让双水晶吊灯
    beamMotes.group.position.set(ws.x + Math.sin(ws.az) * 0.55, 3.25, -3.15);
    beamMotes.group.rotation.set(-0.42, 0, ws.az);
    group.add(beamMotes.group);
    moteHandles.push({ handle: beamMotes, baseOpacity: 0.34, kind: 'interior' });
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

  // 已移除旧版窗洞加法大白光斑精灵（windowGlows），防止与体积光叠加导致彩窗烧白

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

  const walnutWoodRaw = worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('dark') : null;
  const walnutWoodTex = walnutWoodRaw && walnutWoodRaw.map ? walnutWoodRaw.map : null;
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
      color: 0x563520,
      ...(walnutWoodTex ? { map: cloneRepeatMap(walnutWoodTex, 2, 4) } : {}),
      bumpMap: cloneRepeatMap(walnutBump, 2, 4) || walnutBump,
      bumpScale: 0.03,
      roughnessMap: cloneRepeatMap(walnutRough, 2, 4) || walnutRough,
      roughness: 0.48,
      metalness: 0.06,
    })),
    warmWalnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6f462a,
      ...(walnutWoodTex ? { map: cloneRepeatMap(walnutWoodTex, 2, 3) } : {}),
      bumpMap: cloneRepeatMap(walnutBump, 2, 3) || walnutBump,
      bumpScale: 0.025,
      roughnessMap: cloneRepeatMap(walnutRough, 2, 3) || walnutRough,
      roughness: 0.44,
      metalness: 0.06,
    })),
    recessWalnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2e1b,
      ...(walnutWoodTex ? { map: cloneRepeatMap(walnutWoodTex, 2, 3) } : {}),
      bumpMap: cloneRepeatMap(walnutBump, 2, 3) || walnutBump,
      bumpScale: 0.026,
      roughnessMap: cloneRepeatMap(walnutRough, 2, 3) || walnutRough,
      roughness: 0.52,
      metalness: 0.05,
    })),
    friezeWalnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b2214,
      ...(walnutWoodTex ? { map: cloneRepeatMap(walnutWoodTex, 12, 1) } : {}),
      bumpMap: cloneRepeatMap(walnutBump, 14, 1),
      bumpScale: 0.032,
      roughnessMap: cloneRepeatMap(walnutRough, 14, 1),
      roughness: 0.54,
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
  // 1. R2 前景电影级框景：外推至 ±9.05m 的三跨纤雅哥特簇柱门廊 + 挑檐暗槽落地丝绒帷幕
  //    中央主跨净宽 17.58m（内缘 ±8.79m），完整释放西侧雕花石壁炉、茶歇角与东翼烛台视野！
  // ===========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'study_near_foreground_portal';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -12.95, width: 7.28 },
    { x: 0.0, width: 17.58 },
    { x: 12.95, width: 7.28 },
  ];

  // 为前景拱门覆上温润深胡桃木纹 PBR 材质（替换默认光滑石材贴图）
  const applyWalnutGrainToArch = (archObj) => {
    if (!archObj) return;
    archObj.traverse((child) => {
      if (child.isMesh && child.material && child.material === archObj.stoneMat) {
        child.material = mats.carvedWalnut;
      }
    });
  };

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const spec = frontArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 9.25,
      frameWidth: 0.26,
      depth: 0.48,
      springRatio: 0.64,
      color: 0x563520,
      accentColor: 0xe5c16b,
      tracery: false,
      pillarBases: false,
      withShadow: true,
    });
    applyWalnutGrainToArch(arch);
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 外推纤雅哥特簇柱（±9.05，宽度收细至 0.52m，阶梯斜角雪瓷柱础 + 附柱簇 + 完整柱脚木饰线框）
  const coupledPierXs = [-9.05, 9.05];
  const pierCoreGeo = tracker.geo(new THREE.BoxGeometry(0.52, 5.44, 0.54));
  const pierColonnetteGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 5.38, 10));
  const pierBaseMarbleLowGeo = tracker.geo(new THREE.BoxGeometry(0.86, 0.14, 0.82));
  const pierBaseChamferGeo = tracker.geo(new THREE.CylinderGeometry(0.49, 0.59, 0.10, 4));
  const pierBaseMarbleTopGeo = tracker.geo(new THREE.BoxGeometry(0.70, 0.10, 0.68));
  const pierBaseWalnutGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.18, 0.60));
  const pierBaseGoldGeo = tracker.geo(new THREE.BoxGeometry(0.66, 0.04, 0.64));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.22, 0.72));
  const pierGoldGeo = tracker.geo(new THREE.BoxGeometry(0.82, 0.055, 0.76));
  const pierCrestGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
  const pierChamferBeadGeo = tracker.geo(new THREE.BoxGeometry(0.022, 5.28, 0.022));
  const pierPanelStileGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 1.88, 8));
  const pierPanelFootGeo = tracker.geo(new THREE.BoxGeometry(0.048, 0.05, 0.036));
  const pierPanelMedallionGeo = tracker.geo(new THREE.OctahedronGeometry(0.046, 0));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const pg = new THREE.Group();
    pg.position.set(px, 0, frontArchZ);

    const core = new THREE.Mesh(pierCoreGeo, mats.carvedWalnut);
    core.position.y = 3.24;
    core.castShadow = true;
    core.receiveShadow = true;

    // 阶梯斜角线脚雪瓷大理石柱础（底台 + 45° 倒角斜坡 + 顶阶 + 胡桃木过渡座 + 鎏金束腰）
    const baseMarbleLow = new THREE.Mesh(pierBaseMarbleLowGeo, mats.marblePlinth);
    baseMarbleLow.position.y = 0.07;
    const baseChamfer = new THREE.Mesh(pierBaseChamferGeo, mats.snowMarble);
    baseChamfer.rotation.y = Math.PI * 0.25;
    baseChamfer.scale.set(1.02, 1.0, 0.98);
    baseChamfer.position.y = 0.19;
    const baseMarbleTop = new THREE.Mesh(pierBaseMarbleTopGeo, mats.snowMarble);
    baseMarbleTop.position.y = 0.29;
    const baseWalnut = new THREE.Mesh(pierBaseWalnutGeo, mats.warmWalnut);
    baseWalnut.position.y = 0.43;
    const baseGold = new THREE.Mesh(pierBaseGoldGeo, mats.gildedBrass);
    baseGold.position.y = 0.54;

    // 顶部雕花檐口柱头与鎏金星纹徽记
    const cap = new THREE.Mesh(pierCapGeo, mats.warmWalnut);
    cap.position.y = 5.96;
    const goldBand = new THREE.Mesh(pierGoldGeo, mats.champagneGold);
    goldBand.position.y = 6.10;
    const capSubGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.04, 0.66)), mats.gildedBrass);
    capSubGold.position.y = 5.80;
    const crest = new THREE.Mesh(pierCrestGeo, mats.champagneGold);
    crest.position.set(0, 7.65, 0.30);
    crest.scale.set(0.85, 1.32, 0.45);
    pg.add(core, baseMarbleLow, baseChamfer, baseMarbleTop, baseWalnut, baseGold, cap, goldBand, capSubGold, crest);

    // 四角哥特木雕附柱簇 + 细金倒角棱条
    [[-0.25, 0.25], [0.25, 0.25], [-0.25, -0.25], [0.25, -0.25]].forEach(([cx, cz]) => {
      const col = new THREE.Mesh(pierColonnetteGeo, mats.warmWalnut);
      col.position.set(cx, 3.24, cz);
      const bead = new THREE.Mesh(pierChamferBeadGeo, mats.gildedBrass);
      bead.position.set(cx * 1.12, 3.24, cz * 1.12);
      pg.add(col, bead);
    });

    // 正面（+Z）与内拱侧（±X）暖胡桃木双层凹凸框 + 完整带柱脚雕花木饰线（零孤立悬空半圆）
    [
      { cy: 1.88, h: 2.02 },
      { cy: 4.44, h: 2.04 },
    ].forEach((panel) => {
      const fTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, panel.h, 0.04)), mats.warmWalnut);
      fTrim.position.set(0, panel.cy, 0.28);
      const fGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, panel.h - 0.12, 0.046)), mats.gildedBrass);
      fGold.position.set(0, panel.cy, 0.285);
      const fRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, panel.h - 0.20, 0.036)), mats.recessWalnut);
      fRecess.position.set(0, panel.cy, 0.292);
      // 完整左右带柱脚垂向木饰柱 + 中央菱形鎏金雕花纽
      const med = new THREE.Mesh(pierPanelMedallionGeo, mats.gildedBrass);
      med.scale.set(0.85, 1.35, 0.35);
      med.position.set(0, panel.cy, 0.312);
      pg.add(fTrim, fGold, fRecess, med);
      [-0.105, 0.105].forEach((sx) => {
        const stile = new THREE.Mesh(pierPanelStileGeo, mats.warmWalnut);
        stile.scale.set(1, (panel.h - 0.26) / 1.88, 1);
        stile.position.set(sx, panel.cy, 0.308);
        const foot = new THREE.Mesh(pierPanelFootGeo, mats.warmWalnut);
        foot.position.set(sx, panel.cy - panel.h * 0.5 + 0.125, 0.308);
        const capMini = new THREE.Mesh(pierPanelFootGeo, mats.gildedBrass);
        capMini.position.set(sx, panel.cy + panel.h * 0.5 - 0.125, 0.308);
        pg.add(stile, foot, capMini);
      });

      const innerSign = px < 0 ? 1 : -1;
      const sTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.038, panel.h, 0.36)), mats.warmWalnut);
      sTrim.position.set(innerSign * 0.272, panel.cy, 0);
      const sGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, panel.h - 0.14, 0.28)), mats.gildedBrass);
      sGold.position.set(innerSign * 0.278, panel.cy, 0);
      const sRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, panel.h - 0.22, 0.22)), mats.recessWalnut);
      sRecess.position.set(innerSign * 0.284, panel.cy, 0);
      pg.add(sTrim, sGold, sRecess);
    });

    // 中腰横向鎏金分格饰带
    const midBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.12, 0.64)), mats.warmWalnut);
    midBand.position.y = 3.16;
    const midGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.036, 0.68)), mats.champagneGold);
    midGold.position.y = 3.16;
    pg.add(midBand, midGold);

    fgGroup.add(pg);
  }

  // 前景顶部连续雕花橡木檐口横梁与挑檐隐藏挂帘暗槽，严丝合缝衔接到 y=10.1 穹顶天花
  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.8, 0.86, 0.68)), mats.friezeWalnut);
  fgFrieze.position.set(0, 9.65, frontArchZ);
  const fgGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.9, 0.068, 0.74)), mats.champagneGold);
  fgGoldFillet.position.set(0, 9.22, frontArchZ);
  const fgCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.0, 0.18, 0.8)), mats.carvedWalnut);
  fgCrown.position.set(0, 10.04, frontArchZ);
  // 挑檐内侧隐藏挂帘暗槽挡板（令落地长帘自檐底暗槽自然垂落，零凌空杆与零悬空矛尖）
  const fgPelmetValance = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.6, 0.22, 0.16)), mats.carvedWalnut);
  fgPelmetValance.position.set(0, 9.16, frontArchZ - 0.34);
  const fgPelmetGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.6, 0.034, 0.18)), mats.gildedBrass);
  fgPelmetGold.position.set(0, 9.05, frontArchZ - 0.34);
  fgGroup.add(fgFrieze, fgGoldFillet, fgCrown, fgPelmetValance, fgPelmetGold);

  // 前景深皇家蓝金流苏落地长帷幕（由挑檐暗槽隐藏悬挂，withRod: false，底摆流苏顺垂轻触地板 y=0.01）
  const fgCurtainZ = frontArchZ - 0.44;
  const fgCurtains = [
    { x: -16.15, w: 0.78, side: -1, phase: 0.4 },
    { x: -9.68, w: 0.74, side: 1, phase: 1.2 },
    { x: -8.42, w: 0.72, side: -1, phase: 2.1 }, // 外推至 ±8.42，完整让出壁炉、茶歇角与东翼烛台
    { x: 8.42, w: 0.72, side: 1, phase: 3.0 },
    { x: 9.68, w: 0.74, side: -1, phase: 3.8 },
    { x: 16.15, w: 0.78, side: 1, phase: 4.6 },
  ];

  const tieBandGeo = tracker.geo(new THREE.TorusGeometry(0.195, 0.017, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.042, 8, 8));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.036, 0.20, 8));

  for (let i = 0; i < fgCurtains.length; i++) {
    const cc = fgCurtains[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: 9.02,
      primaryColor: '#122f78',
      accentColor: '#e8c776',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.11,
      tieBack: true,
      fringe: true,
      withRod: false,
      anchor: 'center',
    });
    // 顶部 y = 4.66 + 4.51 = 9.17 精准收入挑檐暗槽；底摆 y = 0.15 + 0.145m 金流苏顺垂轻触地板 y = 0.005
    curtain.position.set(cc.x, 4.66, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.48);

    // 每幅前景落地长帘底部柔和接触阴影
    addContactShadow(cc.x, fgCurtainZ, cc.w * 1.14, 0.56, 0.44, { shape: 'oval', y: 0.01 });

    // 紧贴束腰收褶处（downT = 0.62 -> y = 9.17 - 0.62 * 9.02 = 3.58）的鎏金编织束带环
    const tieY = 3.58;
    const tieRing = new THREE.Mesh(tieBandGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.06, 0.46, 1.0);
    tieRing.position.set(cc.x, tieY, fgCurtainZ + 0.045);
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.gildedBrass);
    tieBoss.position.set(cc.x - cc.side * 0.21, tieY, fgCurtainZ + 0.075);
    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tieTassel.position.set(cc.x - cc.side * 0.21, tieY - 0.16, fgCurtainZ + 0.075);
    fgGroup.add(tieRing, tieBoss, tieTassel);
  }

  // ===========================================================================
  // 2. R3 中景建筑立面解积木化：书阁尖拱、回廊雕花、壁炉雪瓷线脚
  //    （已彻底移除旧版双彩窗重复窗框 2a，由 study.js 单层哥特彩窗统一负责，零双层穿模！）
  // ===========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'study_near_midground_architecture';
  group.add(midGroup);

  // 2b. 中央维斯特利亚纹章挂毯神龛雕花胡桃木尖拱龛框（应用真实木纹柔化纵深衔接）
  const shrineArch = H.createExtrudedGothicArch(tracker, {
    width: 1.56,
    height: 4.24,
    frameWidth: 0.16,
    depth: 0.24,
    springRatio: 0.72,
    color: 0x3b2214,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  applyWalnutGrainToArch(shrineArch);
  shrineArch.position.set(0, 0.34, -5.18);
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

  // 穹顶 8 道承重横梁与上檐过渡处补建曲弧雕花拱托（严格对齐壁柱，100% 避开双彩窗 ±5.35 与中央大挂钟 x=0！）
  const beamXs = [-13.15, -9.95, -6.78, -3.9, 3.9, 6.78, 9.95, 13.15];
  const archBracketGeo = tracker.geo(new THREE.TorusGeometry(0.75, 0.09, 8, 16, Math.PI * 0.5));
  for (let i = 0; i < beamXs.length; i++) {
    const bx = beamXs[i];
    const bBack = new THREE.Mesh(archBracketGeo, mats.carvedWalnut);
    bBack.rotation.y = Math.PI * 0.5;
    bBack.rotation.z = Math.PI;
    bBack.position.set(bx, 9.55, -4.95);
    const bGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.056, 0.24)), mats.champagneGold);
    bGold.position.set(bx, 9.44, -4.1);
    midGroup.add(bBack, bGold);
  }

  // 2e. 西侧雕花雪瓷石壁炉（x = -11.55, z = -4.82）雪瓷大理石线脚与黄铜护火栏精修
  const hearthGroup = new THREE.Group();
  hearthGroup.position.set(-11.55, 0, -4.82);
  midGroup.add(hearthGroup);

  // 炉口斜角雪瓷哥特拱套（高度严丝合缝贴齐实际黑色炉口，完整露出上方古典壁炉楣板与家徽浮雕）
  const hearthArch = H.createExtrudedGothicArch(tracker, {
    width: 1.48,
    height: 1.54,
    frameWidth: 0.18,
    depth: 0.20,
    springRatio: 0.66,
    color: 0xf1f5fc,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  hearthArch.position.set(0, 0.04, 0.42);
  hearthGroup.add(hearthArch);

  // 雪瓷大理石炉台底板 + 原壁炉顶台金线镶边（移除重叠 mantelMold 防双层过曝）
  const hearthSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.15, 0.08, 1.38)), mats.snowMarble);
  hearthSlab.position.set(0, 0.04, 0.28);
  hearthSlab.receiveShadow = true;
  const mantelGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.00, 0.026, 1.16)), mats.champagneGold);
  mantelGold.position.set(0, 2.228, 0.11);
  hearthGroup.add(hearthSlab, mantelGold);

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

  // 3a. 横向通行皇家长毯（x∈[-14.5,+14.5], z∈[+0.22,+1.62]）仅保留两翼极远端画外收边黄铜压毯杆
  const rodXs = [-14.48, 14.48];
  const rodGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 1.48, 10));
  rodGeo.rotateX(Math.PI * 0.5);
  const rodInst = new THREE.InstancedMesh(rodGeo, mats.gildedBrass, rodXs.length);
  const clampGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.02, 0.09));
  const clampInst = new THREE.InstancedMesh(clampGeo, mats.antiqueBronze, rodXs.length * 2);
  const finialGeo = tracker.geo(new THREE.SphereGeometry(0.025, 8, 8));
  const finialInst = new THREE.InstancedMesh(finialGeo, mats.champagneGold, rodXs.length * 2);
  const dummy = new THREE.Object3D();

  let endIdx = 0;
  for (let i = 0; i < rodXs.length; i++) {
    const rx = rodXs[i];
    dummy.position.set(rx, 0.026, 0.92);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rodInst.setMatrixAt(i, dummy.matrix);

    [0.18, 1.66].forEach((ez) => {
      dummy.position.set(rx, 0.013, ez);
      dummy.updateMatrix();
      clampInst.setMatrixAt(endIdx, dummy.matrix);

      dummy.position.set(rx, 0.026, ez + (ez < 0.9 ? -0.045 : 0.045));
      dummy.updateMatrix();
      finialInst.setMatrixAt(endIdx, dummy.matrix);
      endIdx++;
    });
  }
  rodInst.instanceMatrix.needsUpdate = true;
  clampInst.instanceMatrix.needsUpdate = true;
  finialInst.instanceMatrix.needsUpdate = true;
  trimGroup.add(rodInst, clampInst, finialInst);

  // 3b. 公爵书案地毯与中央阅览台毯四角鎏金铜压角（与零重叠地毯边界 1:1 精确对齐）
  const cornerPlateGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.014, 0.24));
  const rectCarpets = [
    { cx: -6.4, cz: -2.55, hw: 2.54, hd: 1.84 },
    { cx: 0.0, cz: -2.4, hw: 1.84, hd: 1.74 },
  ];
  for (let c = 0; c < rectCarpets.length; c++) {
    const rc = rectCarpets[c];
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const cp = new THREE.Mesh(cornerPlateGeo, mats.gildedBrass);
      cp.position.set(rc.cx + sx * rc.hw, 0.022, rc.cz + sz * rc.hd);
      trimGroup.add(cp);
    });
  }

  // 3c. 天球仪星盘圆毯外缘低矮黄铜星环修边（r = 2.25, z = -2.55，与长毯严格留出 0.52m 木地板净缝）
  const armRugRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.25, 0.022, 8, 56)), mats.gildedBrass);
  armRugRim.rotation.x = Math.PI * 0.5;
  armRugRim.position.set(6.2, 0.022, -2.55);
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

  // 4b. 核心家具补强贴地接触阴影：收束后的中央胡桃木阅览台、公爵书案、高背扶手椅、巴洛克天球仪、西侧壁炉、茶几与窗侧落地长帘
  addContactShadow(0.0, -2.85, 2.24, 2.24, 0.56, { shape: 'oval', y: 0.02 });
  addContactShadow(-6.4, -2.65, 3.92, 1.98, 0.56, { shape: 'rect', y: 0.021 });
  addContactShadow(-6.4, -3.55, 1.46, 1.34, 0.52, { shape: 'oval', y: 0.021 });
  addContactShadow(6.2, -2.65, 2.52, 2.52, 0.56, { shape: 'oval', y: 0.022 });
  addContactShadow(-11.55, -4.48, 3.45, 1.62, 0.52, { shape: 'rect', y: 0.011 });
  addContactShadow(-11.55, -2.75, 1.24, 1.24, 0.48, { shape: 'oval', y: 0.011 });

  // 双哥特彩窗四幅落地皇家蓝长帘底摆软影
  [-6.97, -3.73, 3.73, 6.97].forEach((cx) => {
    addContactShadow(cx, -4.58, 0.96, 0.56, 0.44, { shape: 'oval', y: 0.011 });
  });

  // 4c. 原有 4 盆落地绿植、8 堆典雅古籍书摞、2 座落地多头烛台、2 张前景木凳与东西门阶
  [
    [-15.3, -3.5, 1.32],
    [-9.62, -3.75, 1.15],
    [10.95, -3.75, 1.15],
    [15.2, -3.5, 1.32],
  ].forEach(([px, pz, sz]) => {
    addContactShadow(px, pz, sz, sz, 0.5, { shape: 'oval', y: 0.011 });
  });

  [
    [-13.6, -2.9], [-8.6, -3.4], [-3.7, -3.45], [3.8, -3.45],
    [9.75, -3.55], [12.4, -3.2], [-12.2, 3.85], [12.2, 3.85],
  ].forEach(([bx, bz]) => {
    addContactShadow(bx, bz, 0.96, 0.9, 0.5, { shape: 'oval', y: 0.011 });
  });

  [[-13.4, -2.5], [11.6, -2.65]].forEach(([cx, cz]) => {
    addContactShadow(cx, cz, 1.04, 1.04, 0.5, { shape: 'oval', y: 0.011 });
  });

  [-10.94, 10.94].forEach((fx) => {
    addContactShadow(fx, 4.15, 1.92, 1.02, 0.48, { shape: 'rect', y: 0.011, rotY: fx < 0 ? 2.8 : -2.8 });
  });

  addContactShadow(-16.45, 0.4, 1.25, 3.55, 0.44, { shape: 'rect', y: 0.011 });
  addContactShadow(16.45, 0.4, 1.25, 3.55, 0.44, { shape: 'rect', y: 0.011 });

  // 4d. 前景外推哥特簇柱接触阴影 + 长毯两侧与后墙踢脚线柔和咬地影带
  [-16.82, -9.05, 9.05, 16.82].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.16, 1.06, 0.54, { shape: 'rect', y: 0.011 });
  });

  for (let i = 0; i < 5; i++) {
    const segX = -11.6 + i * 5.8;
    addContactShadow(segX, 0.16, 6.1, 0.32, 0.30, { shape: 'rect', y: 0.008 });
    addContactShadow(segX, 1.68, 6.1, 0.32, 0.30, { shape: 'rect', y: 0.008 });
    addContactShadow(segX, -5.18, 6.4, 0.42, 0.3, { shape: 'rect', y: 0.008 });
  }

  // 4e. 希尔维亚双靴底扎实贴地接触阴影（紧收双靴核心压实 0x04050a + 柔和短半影，实时贴合出生点与行走坐标）
  const playerFootShadowGroup = new THREE.Group();
  playerFootShadowGroup.name = 'study_player_contact_shadow';
  const pfCore = H.createContactShadowDecal(tracker, {
    w: 0.56,
    d: 0.26,
    opacity: 0.76,
    y: 0.028,
    shape: 'oval',
    color: 0x04050a,
  });
  pfCore.renderOrder = 3;
  const pfSoft = H.createContactShadowDecal(tracker, {
    w: 0.96,
    d: 0.48,
    opacity: 0.34,
    y: 0.026,
    shape: 'oval',
    color: 0x090c16,
  });
  pfSoft.renderOrder = 3;
  playerFootShadowGroup.add(pfSoft, pfCore);
  playerFootShadowGroup.position.set(-0.90, 0, 1.35);
  group.add(playerFootShadowGroup);

  // ===========================================================================
  // 5. 零 GC 实时帧更新：室内气流轻拂前景丝绒帷幕 + 同步希尔维亚双脚接触阴影
  // ===========================================================================
  const draftEnv = { windStrength: 0.22 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    if (env) {
      const px = typeof env.playerX === 'number' ? env.playerX : -0.90;
      const pz = typeof env.playerZ === 'number' ? env.playerZ : 1.35;
      playerFootShadowGroup.position.x = px;
      playerFootShadowGroup.position.z = pz;
    }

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
    { x: -9.62, z: -3.75, scale: 0.95, seed: 419 },
    { x: 10.95, z: -3.75, scale: 0.95, seed: 433 },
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

  // ② 4 盆落地绿植替换冠层（自然翠绿室内观叶树冠，协调胡桃木与雪瓷调性）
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
        color: 0xc2e2c8,
        swayAmp: 0.016,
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

  /** 古典雪瓷青花描金缠枝莲纹花盆贴图（彻底取代旧版“米字简笔画”白盆！） */
  function makePorcelainPlanterTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 512, h = 384;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;

    // 温润雪瓷釉面竖向过渡底色
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#fbfdff');
    bg.addColorStop(0.55, '#eef5fc');
    bg.addColorStop(0.86, '#dce8f6');
    bg.addColorStop(1.0, '#c9d9ee');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 盆口与盆底描金釉带 + 古典钴蓝青花弦纹
    g.fillStyle = '#d6b05c';
    g.fillRect(0, 8, w, 10);
    g.fillRect(0, h - 18, w, 9);
    g.fillStyle = '#1b479e';
    g.fillRect(0, 22, w, 6);
    g.fillRect(0, 48, w, 4);
    g.fillRect(0, h - 30, w, 5);
    g.fillRect(0, h - 62, w, 3);

    // 肩部古典回纹/如意云头青花边饰
    g.strokeStyle = '#1e4ea8';
    g.lineWidth = 2.4;
    for (let x = 0; x < w; x += 32) {
      g.beginPath();
      g.arc(x + 16, 48, 13, 0, Math.PI, false);
      g.stroke();
      g.fillStyle = '#c89f48';
      g.beginPath();
      g.arc(x + 16, 36, 3.2, 0, Math.PI * 2);
      g.fill();
    }

    // 腹部青花缠枝忍冬卷草与宝相花主纹（8 组连续古典卷草花蔓）
    g.strokeStyle = '#1c499c';
    g.lineWidth = 3.0;
    g.beginPath();
    for (let x = 0; x <= w; x += 4) {
      const y = 188 + Math.sin((x / w) * Math.PI * 4) * 44;
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();

    for (let i = 0; i < 4; i++) {
      const cx = 64 + i * 128;
      const cy = i % 2 === 0 ? 174 : 204;
      // 柔和釉下晕染青花花瓣（分层饱满花瓣而非线段！）
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        g.save();
        g.translate(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20);
        g.rotate(a);
        g.fillStyle = p % 2 === 0 ? 'rgba(28, 73, 156, 0.84)' : 'rgba(56, 108, 198, 0.65)';
        g.beginPath();
        g.ellipse(0, 0, 14, 7.5, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      // 描金花蕊与青花叶蔓
      g.fillStyle = '#e0be6a';
      g.beginPath(); g.arc(cx, cy, 8, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#193f8a';
      g.lineWidth = 2.0;
      g.beginPath(); g.arc(cx, cy, 8, 0, Math.PI * 2); g.stroke();

      // 两侧舒展青花卷叶
      [-1, 1].forEach((side) => {
        g.save();
        g.translate(cx + side * 44, cy + (i % 2 === 0 ? 18 : -16));
        g.rotate(side * 0.45);
        g.fillStyle = 'rgba(30, 78, 168, 0.72)';
        g.beginPath();
        g.ellipse(0, 0, 18, 6.5, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      });
    }

    // 底部仰莲瓣青花裙边
    g.strokeStyle = '#1c499c';
    g.lineWidth = 2.6;
    for (let x = 0; x < w; x += 32) {
      g.fillStyle = 'rgba(38, 90, 182, 0.24)';
      g.beginPath();
      g.moveTo(x + 2, h - 30);
      g.quadraticCurveTo(x + 16, h - 86, x + 30, h - 30);
      g.closePath();
      g.fill();
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  /** 蒂芙尼琥珀磨砂镶铜彩绘玻璃灯罩贴图（温润琥珀蜜糖光泽，绝不惨白死块爆光！） */
  function makeTiffanyShadeTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 512, h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;

    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#c67a28');
    bg.addColorStop(0.42, '#e6a84c');
    bg.addColorStop(0.74, '#f2c874');
    bg.addColorStop(1.0, '#b86820');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 16 瓣蒂芙尼温润琥珀/蜜桃/乳白渐变玻片 + 古铜细铅条分格
    const cols = 16;
    const cw = w / cols;
    const paneColors = ['#e8ac52', '#f3cd7e', '#d9933b', '#eec068'];
    for (let i = 0; i < cols; i++) {
      const x = i * cw;
      g.fillStyle = paneColors[i % paneColors.length];
      g.fillRect(x + 2, 16, cw - 4, 156);
      // 下缘古典琥珀与苔绿珠宝色镶边裙带
      g.fillStyle = i % 2 === 0 ? '#9c4e18' : '#3d6346';
      g.fillRect(x + 2, 178, cw - 4, 42);
      g.fillStyle = '#e5a448';
      g.fillRect(x + 2, 224, cw - 4, 24);
    }

    // 深青铜铅条网格线
    g.strokeStyle = '#332010';
    g.lineWidth = 4.2;
    for (let i = 0; i <= cols; i++) {
      g.beginPath(); g.moveTo(i * cw, 0); g.lineTo(i * cw, h); g.stroke();
    }
    [16, 92, 174, 222, 248].forEach((y) => {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    });

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  /** 3D 立体观叶蕨羽片透明贴图（鲜润翠绿羽状复叶，彻底替代“发霉黑点海绵球”！） */
  function makeFernFrondTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 128, h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;
    g.clearRect(0, 0, w, h);

    // 中心柔韧翠绿叶轴
    const stemGrad = g.createLinearGradient(0, h, 0, 8);
    stemGrad.addColorStop(0, '#1c4a2b');
    stemGrad.addColorStop(0.6, '#2f7242');
    stemGrad.addColorStop(1, '#5da363');
    g.strokeStyle = stemGrad;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(w * 0.5, h - 4);
    g.lineTo(w * 0.5, 14);
    g.stroke();

    // 11 对舒展羽状小叶（自然尖端渐小 + 浅脉纹）
    const pairs = 11;
    for (let i = 0; i < pairs; i++) {
      const t = i / (pairs - 1);
      const y = h - 22 - t * (h - 46);
      const env = Math.sin(Math.pow(t, 0.72) * Math.PI * 0.88 + 0.18);
      const len = 14 + env * 40;
      const wid = 5 + env * 5.2;
      const greens = ['#1f5633', '#2a6b3e', '#38824b', '#4d995c'];
      const leafCol = greens[Math.min(greens.length - 1, Math.floor(t * greens.length))];

      [-1, 1].forEach((side) => {
        g.save();
        g.translate(w * 0.5 + side * 2, y);
        g.rotate(side * (-0.34 - t * 0.14));
        g.fillStyle = leafCol;
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(side * len * 0.48, -wid, side * len, -wid * 0.18);
        g.quadraticCurveTo(side * len * 0.52, wid * 0.85, 0, 2);
        g.closePath();
        g.fill();
        // 细腻中脉高光
        g.strokeStyle = 'rgba(175, 224, 168, 0.42)';
        g.lineWidth = 1.1;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(side * len * 0.82, -wid * 0.12);
        g.stroke();
        g.restore();
      });
    }
    // 顶部尖叶
    g.fillStyle = '#53a160';
    g.beginPath();
    g.ellipse(w * 0.5, 14, 6, 12, 0, 0, Math.PI * 2);
    g.fill();

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  /** 散落地面微卷手写羊皮信纸贴图 */
  function makeCurledLetterTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 192, h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;

    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#f9f0dc');
    bg.addColorStop(0.65, '#f1e3c4');
    bg.addColorStop(1, '#e1cea7');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    g.strokeStyle = 'rgba(148, 114, 62, 0.45)';
    g.lineWidth = 2;
    g.strokeRect(10, 10, w - 20, h - 20);

    g.fillStyle = 'rgba(66, 46, 28, 0.58)';
    for (let r = 0; r < 11; r++) {
      const y = 32 + r * 16;
      const len = 128 - ((r * 23) % 44);
      g.fillRect(24, y, len, 2.6);
    }
    // 右下角微小绯红火漆印
    g.fillStyle = '#991b2e';
    g.beginPath();
    g.arc(w - 34, h - 34, 9, 0, Math.PI * 2);
    g.fill();

    const tex = new THREE.CanvasTexture(c);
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
      roughness: 0.46,
      side: THREE.DoubleSide,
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

  // 墨水瓶（Lathe 切晶瓶身 + 铜口）与真羽翎雪白鹅毛笔（TubeGeometry 弯笔杆 + 镀金笔尖 + ShapeGeometry 弧形羽片）
  const inkStand = new THREE.Group();
  inkStand.position.set(-0.22, 0.004, -0.22);
  const deskInkGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.034, 0.0),
    new THREE.Vector2(0.038, 0.016),
    new THREE.Vector2(0.035, 0.044),
    new THREE.Vector2(0.018, 0.058),
    new THREE.Vector2(0.022, 0.070),
    new THREE.Vector2(0.015, 0.074),
  ], 10));
  const deskInk = new THREE.Mesh(deskInkGeo, mats.sapphireGlass);
  const deskInkCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.02, 0.0045, 6, 12)), mats.brass);
  deskInkCollar.rotation.x = Math.PI * 0.5;
  deskInkCollar.position.y = 0.068;

  const astralQuillGroup = new THREE.Group();
  astralQuillGroup.position.set(0.0, 0.064, 0.0);
  astralQuillGroup.rotation.set(0.10, 0.28, -0.32);
  const aqSpineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.016, 0),
    new THREE.Vector3(0.006, 0.085, 0),
    new THREE.Vector3(0.032, 0.195, 0.008),
    new THREE.Vector3(0.082, 0.305, 0.016),
  ]);
  const aqShaft = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(aqSpineCurve, 14, 0.0048, 6, false)), mats.quillFeather);
  const aqNib = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.0075, 0.036, 6)), mats.brass);
  aqNib.rotation.x = Math.PI;
  aqNib.position.y = -0.026;
  const aqVaneShape = new THREE.Shape();
  aqVaneShape.moveTo(0.008, 0.082);
  aqVaneShape.quadraticCurveTo(-0.042, 0.155, -0.016, 0.238);
  aqVaneShape.quadraticCurveTo(0.030, 0.312, 0.088, 0.326);
  aqVaneShape.quadraticCurveTo(0.098, 0.252, 0.064, 0.184);
  aqVaneShape.lineTo(0.046, 0.176);
  aqVaneShape.lineTo(0.058, 0.154);
  aqVaneShape.quadraticCurveTo(0.034, 0.106, 0.008, 0.082);
  aqVaneShape.closePath();
  const aqVane = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(aqVaneShape, 12)), mats.quillFeather);
  astralQuillGroup.add(aqShaft, aqNib, aqVane);
  inkStand.add(deskInk, deskInkCollar, astralQuillGroup);
  scrollGroup.add(inkStand);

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
  //    壁炉旁「贵族晚茶矮几与旧诗集休憩角」（x = -10.85, z = 2.25，移入西侧拱跨净空彻底避开前景柱帘）
  //    搭配 H.createTeaServiceSet 暖光雪瓷茶具 + 丝绒脚凳 + 旧诗集
  // ===========================================================================
  const teaLounge = new THREE.Group();
  teaLounge.name = 'study_hero_hearth_tea_lounge';
  teaLounge.position.set(-10.85, 0, 2.25);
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

  const eBackLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 2.10, 0.058)), mats.walnut);
  eBackLeg.position.set(0, 1.02, -0.62);
  eBackLeg.rotation.x = 0.28;
  alpineEasel.add(eBackLeg);

  const easelArt = H.createOrnateFramePainting(tracker, {
    width: 1.18,
    height: 1.42,
    frameWidth: 0.1,
    subject: 'alpine',
    seed: 12,
    frameColor: 0xe3be67,
    withLightBar: false,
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
  // 5. R5 优雅低矮室内蒂芙尼琥珀磨砂玻璃落地灯（彻底删除室内户外维多利亚黑铁煤气路灯！）
  //    退让至靠柱/侧翼外缘（x = -8.15 / +7.85），100% 让出公爵书桌与天球仪完整正视轴！
  //    严格遵守全三层 PointLight <= 2 预算（isSoftware 下严格为 0）
  // ===========================================================================
  const tiffanyShadeTex = makeTiffanyShadeTex();
  const tiffanyBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.23, 0.032),
    new THREE.Vector2(0.18, 0.068),
    new THREE.Vector2(0.11, 0.12),
    new THREE.Vector2(0.048, 0.19),
    new THREE.Vector2(0.062, 0.24),
    new THREE.Vector2(0.036, 0.30),
    new THREE.Vector2(0.026, 0.96),
    new THREE.Vector2(0.05, 1.02),
    new THREE.Vector2(0.024, 1.08),
    new THREE.Vector2(0.022, 1.38),
    new THREE.Vector2(0.056, 1.44),
    new THREE.Vector2(0.034, 1.48),
  ], 22));
  const tiffanyDomeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.31, 0.0),
    new THREE.Vector2(0.295, 0.07),
    new THREE.Vector2(0.255, 0.16),
    new THREE.Vector2(0.18, 0.24),
    new THREE.Vector2(0.088, 0.29),
    new THREE.Vector2(0.028, 0.305),
  ], 16));
  const tiffanyCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.052, 0.0),
    new THREE.Vector2(0.035, 0.03),
    new THREE.Vector2(0.014, 0.09),
    new THREE.Vector2(0.002, 0.11),
  ], 12));

  const tiffanyLampSpecs = [
    { x: -8.15, z: 2.52, color: 0xffc470, withLight: !isSoftware, phase: 0.3 },
    { x:  7.85, z: 2.52, color: 0xffca7a, withLight: !isSoftware, phase: 2.1 },
  ];
  const tiffanyLamps = [];
  for (let i = 0; i < tiffanyLampSpecs.length; i++) {
    const ls = tiffanyLampSpecs[i];
    const lg = new THREE.Group();
    lg.name = `study_tiffany_floor_lamp_${i}`;
    lg.position.set(ls.x, 0, ls.z);

    const stand = new THREE.Mesh(tiffanyBaseGeo, mats.antiqueBrass);
    stand.castShadow = true;
    // 胡桃木车花饰节中段
    const woodSleeve = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.042, 0.42, 14)), mats.walnut);
    woodSleeve.position.y = 0.66;
    const brassRingMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.054, 0.008, 8, 18)), mats.brass);
    brassRingMid.rotation.x = Math.PI * 0.5;
    brassRingMid.position.y = 1.02;

    // 蒂芙尼琥珀磨砂彩绘玻璃罩（温润琥珀光泽，克制自发光绝不惨白爆光）
    const shadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4c26b,
      map: tiffanyShadeTex,
      emissiveMap: tiffanyShadeTex,
      emissive: new THREE.Color(0xe69632),
      emissiveIntensity: 0.46,
      roughness: 0.34,
      metalness: 0.06,
      clearcoat: 0.55,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    }));
    const shade = new THREE.Mesh(tiffanyDomeGeo, shadeMat);
    shade.position.y = 1.38;
    const cap = new THREE.Mesh(tiffanyCapGeo, mats.brass);
    cap.position.y = 1.68;

    // 罩内柔光磨砂灯泡与双股细黄铜拉链
    const innerBulb = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.052, 12, 10)),
      tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe6a8 }))
    );
    innerBulb.position.y = 1.48;
    [-0.08, 0.08].forEach((px) => {
      const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0038, 0.0038, 0.14, 6)), mats.brass);
      chain.position.set(px, 1.34, 0.02);
      const drop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.011, 8, 8)), mats.brass);
      drop.position.set(px, 1.265, 0.02);
      lg.add(chain, drop);
    });

    // 克制柔和的琥珀晕光精灵
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: ls.color,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 1.48, 0);
    halo.scale.set(1.15, 0.95, 1);

    let ptLight = null;
    if (ls.withLight) {
      ptLight = new THREE.PointLight(ls.color, 1.35, 8.8, 1.6);
      ptLight.position.set(0, 1.42, 0.12);
      lg.add(ptLight);
    }

    lg.add(stand, woodSleeve, brassRingMid, shade, cap, innerBulb, halo);
    lg.add(H.createContactShadowDecal(tracker, { w: 0.72, d: 0.72, opacity: 0.48, y: 0.01 }));
    group.add(lg);
    tiffanyLamps.push({ group: lg, shadeMat, haloMat, light: ptLight, phase: ls.phase });
  }

  // ===========================================================================
  // 6. R6 次级微细节与书香烟火气：
  //    - 古典雪瓷青花描金花盆 + 多片 3D 立体观叶蕨/雪瓷白玫瑰盆栽（微移避开窗帘穿插！）
  //    - 东西端墙维斯特利亚家徽挂毯（清理窗畔窄垂旗以免干扰哥特高窗）
  //    - 壁炉暖光余晖与微卷曲面压影羊皮信纸
  // ===========================================================================
  const planterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.165, 0.0),
    new THREE.Vector2(0.16, 0.036),
    new THREE.Vector2(0.12, 0.072),
    new THREE.Vector2(0.145, 0.11),
    new THREE.Vector2(0.225, 0.20),
    new THREE.Vector2(0.245, 0.30),
    new THREE.Vector2(0.205, 0.38),
    new THREE.Vector2(0.238, 0.43),
    new THREE.Vector2(0.205, 0.445),
    new THREE.Vector2(0.195, 0.38),
    new THREE.Vector2(0.002, 0.38),
  ], 28));
  const planterRimGeo = tracker.geo(new THREE.TorusGeometry(0.226, 0.015, 10, 28));
  planterRimGeo.rotateX(Math.PI * 0.5);
  const planterFootRingGeo = tracker.geo(new THREE.TorusGeometry(0.162, 0.013, 8, 24));
  planterFootRingGeo.rotateX(Math.PI * 0.5);
  const urnHandleGeo = tracker.geo(new THREE.TorusGeometry(0.068, 0.011, 8, 16, Math.PI * 1.15));
  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2c1d13, roughness: 0.95 }));
  const soilGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.196, -0.018),
    new THREE.Vector2(0.188, 0.0),
    new THREE.Vector2(0.135, 0.011),
    new THREE.Vector2(0.065, 0.017),
    new THREE.Vector2(0.002, 0.019),
  ], 22));

  // 3D 弧形弯曲蕨类羽片几何（真实拱起自然下垂叶姿）+ 雪瓷白玫瑰构造器
  const fernFrondTex = makeFernFrondTex();
  const fernFrondMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: fernFrondTex,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.32,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const curvedFrondGeo = (() => {
    const g = tracker.geo(new THREE.PlaneGeometry(0.26, 0.56, 3, 10));
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i);
      const ly = p.getY(i);
      const t = Math.max(0, Math.min(1, (ly + 0.28) / 0.56)); // 0 base -> 1 tip
      // 向上伸展后优雅外拱微垂，叶片沿中脉微成 V 型立体折角
      const archZ = Math.pow(t, 1.65) * 0.26;
      const archY = t * 0.52 - Math.pow(Math.max(0, t - 0.55), 2.1) * 0.22;
      const vFold = Math.abs(lx) * 0.18;
      p.setXYZ(i, lx * (0.86 + 0.22 * Math.sin(t * Math.PI)), archY, archZ - vFold);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  })();

  const rosePetalOuterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbfdff,
    emissive: 0xe6f0ff,
    emissiveIntensity: 0.08,
    roughness: 0.42,
    side: THREE.DoubleSide,
  }));
  const rosePetalInnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8eb,
    roughness: 0.38,
    side: THREE.DoubleSide,
  }));
  const roseCenterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xedd284,
    roughness: 0.45,
  }));
  const roseStemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x295c38,
    roughness: 0.76,
  }));
  const rosePetalGeo = tracker.geo(new THREE.SphereGeometry(0.042, 8, 6, 0, Math.PI * 1.1, 0, Math.PI * 0.65));

  function buildSculptedFernAndRosePlant(seed = 1) {
    const plantGroup = new THREE.Group();
    const fronds = [];
    let rngS = (seed * 2654435761) >>> 0;
    const rng = () => {
      rngS = (rngS * 1664525 + 1013904223) >>> 0;
      return rngS / 4294967296;
    };

    // 三层 18 片错落拱起 3D 观叶蕨羽片
    const tiers = [
      { count: 8, pitch: 0.46, sc: 1.05, yOff: 0.0 },
      { count: 6, pitch: 0.22, sc: 0.92, yOff: 0.04 },
      { count: 4, pitch: 0.05, sc: 0.78, yOff: 0.07 },
    ];
    tiers.forEach((tier, tIdx) => {
      for (let k = 0; k < tier.count; k++) {
        const ang = (k / tier.count) * Math.PI * 2 + tIdx * 0.52 + (rng() - 0.5) * 0.24;
        const pivot = new THREE.Group();
        pivot.position.set(Math.cos(ang) * 0.03, tier.yOff, Math.sin(ang) * 0.03);
        pivot.rotation.y = ang;
        const blade = new THREE.Mesh(curvedFrondGeo, fernFrondMat);
        const s = tier.sc * (0.86 + rng() * 0.24);
        blade.scale.set(s, s, s);
        blade.rotation.x = tier.pitch + (rng() - 0.5) * 0.12;
        pivot.add(blade);
        plantGroup.add(pivot);
        fronds.push({ mesh: blade, baseRx: blade.rotation.x, phase: rng() * Math.PI * 2 });
      }
    });

    // 5 朵层次饱满的雪瓷白玫瑰缀于翠绿蕨叶间（茎高压低并自然外倾融进蕨叶簇）
    const roseCount = 5;
    for (let r = 0; r < roseCount; r++) {
      const a = (r / roseCount) * Math.PI * 2 + 0.35 + (rng() - 0.5) * 0.3;
      const rad = r === 0 ? 0.03 : 0.11 + rng() * 0.07;
      const rh = r === 0 ? 0.33 : 0.24 + rng() * 0.08;
      const tilt = r === 0 ? 0.12 : 0.34 + rng() * 0.16;
      const rg = new THREE.Group();
      rg.position.set(Math.cos(a) * rad, 0.015, Math.sin(a) * rad);
      rg.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);

      const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.008, rh, 6)), roseStemMat);
      stem.position.y = rh * 0.5;
      rg.add(stem);

      const bloom = new THREE.Group();
      bloom.position.y = rh;
      // 外层 5 片雪瓷白花瓣 + 内层 4 片暖象牙卷瓣 + 淡金花蕊
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const pet = new THREE.Mesh(rosePetalGeo, rosePetalOuterMat);
        pet.position.set(Math.cos(pa) * 0.02, 0.006, Math.sin(pa) * 0.02);
        pet.rotation.set(0.42, pa, 0);
        bloom.add(pet);
      }
      for (let p = 0; p < 4; p++) {
        const pa = (p / 4) * Math.PI * 2 + 0.4;
        const pet = new THREE.Mesh(rosePetalGeo, rosePetalInnerMat);
        pet.scale.setScalar(0.68);
        pet.position.set(Math.cos(pa) * 0.01, 0.018, Math.sin(pa) * 0.01);
        pet.rotation.set(0.24, pa, 0);
        bloom.add(pet);
      }
      const center = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.016, 8, 6)), roseCenterMat);
      center.position.y = 0.02;
      bloom.add(center);

      rg.add(bloom);
      plantGroup.add(rg);
    }

    return {
      group: plantGroup,
      sway(elapsed, strength) {
        const amp = 0.022 * strength;
        for (let i = 0; i < fronds.length; i++) {
          const f = fronds[i];
          f.mesh.rotation.x = f.baseRx + Math.sin(elapsed * 1.45 + f.phase) * amp;
        }
      },
    };
  }

  const foliageClusters = [];
  const fernSpots = [
    // 前景两翼古典青花雪瓷盆栽（精准微移至 ±5.85, z=3.05，彻底避开前景丝绒窗帘穿插且不挡书桌/天球仪！）
    { x: -5.85, y: 0, z: 3.05, scale: 1.08, seed: 101, onFloor: true },
    { x:  5.85, y: 0, z: 3.05, scale: 1.08, seed: 113, onFloor: true },
    { x: 15.62, y: 0, z: -1.68, scale: 1.02, seed: 127, onFloor: true },
    { x: 15.62, y: 0, z: 2.38, scale: 1.02, seed: 139, onFloor: true },
    // 双哥特花窗矮柜飘窗台面精巧青花白玫瑰小盆栽（稳坐软垫顶 y=1.47 且内收至 ±4.58，彻底避开窗帘与天球仪底座右缘切线！）
    { x: -4.58, y: 1.47, z: -4.96, scale: 0.54, seed: 151, onFloor: false },
    { x:  4.58, y: 1.47, z: -4.96, scale: 0.54, seed: 163, onFloor: false },
  ];

  for (let i = 0; i < fernSpots.length; i++) {
    const fs = fernSpots[i];
    const pg = new THREE.Group();
    pg.position.set(fs.x, fs.y, fs.z);

    const pot = new THREE.Mesh(planterGeo, mats.porcelainPot);
    pot.castShadow = true;
    const rim = new THREE.Mesh(planterRimGeo, mats.brass);
    rim.position.y = 0.432;
    const footRing = new THREE.Mesh(planterFootRingGeo, mats.antiqueBrass);
    footRing.position.y = 0.036;
    const soil = new THREE.Mesh(soilGeo, soilMat);
    soil.position.y = 0.422;
    pg.add(pot, rim, footRing, soil);

    // 巴洛克花盆两侧描金涡卷提环耳
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(urnHandleGeo, mats.brass);
      ear.position.set(side * 0.235, 0.29, 0);
      ear.rotation.z = side > 0 ? -Math.PI * 0.58 : Math.PI * 0.58;
      pg.add(ear);
    });

    const sculpted = buildSculptedFernAndRosePlant(fs.seed);
    sculpted.group.position.y = 0.415;
    pg.add(sculpted.group);
    foliageClusters.push({ handle: sculpted, phase: i * 1.15 });

    pg.add(H.createContactShadowDecal(tracker, {
      w: fs.onFloor ? 0.82 : 0.44,
      d: fs.onFloor ? 0.82 : 0.44,
      opacity: fs.onFloor ? 0.5 : 0.32,
      y: 0.008,
    }));

    if (fs.scale !== 1.0) pg.scale.setScalar(fs.scale);
    group.add(pg);
  }

  // 6b. 东西端墙门廊上方维斯特利亚公爵纹章绒面挂毯（已清理旧版窗侧悬空窄旗，还高窗纯净构图）
  const banners = [];
  const bannerSpecs = [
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
      pleats: 4,
      foldDepth: 0.075,
      swallowtail: false,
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

  // 6d. 地面散落手写羊皮信纸（真实微卷曲面 + 每张独立柔和贴地压影，告别贴纸悬浮感！）
  const scatterClusters = [];
  const curledLetterTex = makeCurledLetterTex();
  const curledLetterMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: curledLetterTex,
    color: 0xfff8eb,
    roughness: 0.84,
    metalness: 0.0,
    side: THREE.DoubleSide,
  }));
  const curledLetterGeo = (() => {
    const g = tracker.geo(new THREE.PlaneGeometry(0.24, 0.31, 6, 6));
    g.rotateX(-Math.PI * 0.5);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i);
      const lz = p.getZ(i);
      // 模拟纸角微微上翘 + 轻柔 S 型纸张自然微卷
      const cornerCurl = Math.pow(Math.max(0, lx + 0.02), 2) * 0.85 + Math.pow(Math.max(0, lz + 0.03), 2) * 0.65;
      const wave = Math.sin(lx * 14.0 + lz * 8.0) * 0.004;
      p.setY(i, 0.004 + cornerCurl + Math.max(0, wave));
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  })();

  // 严格置于开阔拼花木地板净区，每张信纸与所有家具、桌腿、读经台、书山、茶几及压毯杆边缘净空 >= 0.45m
  const paperSpots = [
    { x: -2.85, z: -1.18, w: 0.46, d: 0.34, count: 2, seed: 201 },
    { x: 3.45, z: -0.35, w: 0.58, d: 0.44, count: 3, seed: 215 },
    { x: -10.15, z: -1.28, w: 0.54, d: 0.44, count: 3, seed: 229 },
    { x: 4.52, z: 2.48, w: 0.52, d: 0.36, count: 2, seed: 243 },
  ];
  for (let i = 0; i < paperSpots.length; i++) {
    const ps = paperSpots[i];
    const pg = new THREE.Group();
    pg.position.set(ps.x, 0, ps.z);
    let rSeed = (ps.seed * 1664525 + 1013904223) >>> 0;
    const pRand = () => {
      rSeed = (rSeed * 1664525 + 1013904223) >>> 0;
      return rSeed / 4294967296;
    };
    for (let k = 0; k < ps.count; k++) {
      const ox = (pRand() - 0.5) * ps.w;
      const oz = (pRand() - 0.5) * ps.d;
      const rotY = pRand() * Math.PI * 2;
      const sc = 0.78 + pRand() * 0.22;
      const sheetY = 0.018 + k * 0.0012;

      const sheet = new THREE.Mesh(curledLetterGeo, curledLetterMat);
      sheet.position.set(ox, sheetY, oz);
      sheet.rotation.y = rotY;
      sheet.scale.setScalar(sc);

      // 每张微卷信纸下方紧贴地板的专属柔和压影
      const sh = H.createContactShadowDecal(tracker, {
        w: 0.30 * sc,
        d: 0.38 * sc,
        opacity: 0.30,
        y: 0.011,
        shape: 'rect',
        color: 0x161210,
      });
      sh.position.set(ox + 0.012, 0.011, oz + 0.012);
      sh.rotation.y = rotY;

      pg.add(sh, sheet);
    }
    group.add(pg);
  }

  // 壁炉茶几前开阔地板少许淡金干燥花瓣点缀（严格避开前景晚茶几与长毯）
  const petalScatter = H.createGroundScatterCluster(tracker, {
    type: 'petals',
    count: 8,
    width: 1.05,
    depth: 0.58,
    scale: 0.68,
    color: 0xfef3c7,
    y: 0.016,
    seed: 261,
  });
  petalScatter.position.set(-11.45, 0, -1.62);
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
      x: -10.85,
      z: 1.85,
      radius: 1.28,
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
          api.triggerAtmospherePulse({ color: 0xffc670, intensity: 4.2, x: -10.85, y: 1.25, z: 2.25 });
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
    let ringMat = null;
    mk.group.traverse((child) => {
      if (child.isMesh && child.geometry) {
        if (child.geometry.type === 'OctahedronGeometry') {
          child.visible = false; // 隐藏悬浮八面体菱晶，保持宫廷古雅观感
        } else if (child.material && child.material.uniforms && child.material.uniforms.uOpacity) {
          ringMat = child.material;
        }
      }
    });
    mk.group.visible = false;
    group.add(mk.group);
    interactMarkers.push({ mk, x: d.x, z: d.z, ringMat });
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

    // 9b. 画框画灯、蒂芙尼琥珀室内落地灯温润呼吸
    const warmBoost = 0.78 + indoorEnv.duskFactor * 0.34 + indoorEnv.nightFactor * 0.42;
    for (let i = 0; i < paintings.length; i++) {
      paintings[i].update(elapsed + i * 0.45, indoorEnv);
    }
    for (let i = 0; i < tiffanyLamps.length; i++) {
      const tl = tiffanyLamps[i];
      const br = 0.94 + 0.06 * Math.sin(elapsed * 2.4 + tl.phase);
      tl.shadeMat.emissiveIntensity = Math.min(0.62, 0.42 * warmBoost * br);
      tl.haloMat.opacity = Math.min(0.30, 0.20 * warmBoost * br);
      if (tl.light) {
        tl.light.intensity = 1.25 * warmBoost * br;
      }
    }

    // 9c. 壁炉暖光余晖与柔和有机炉火呼吸
    const hearthFlk = 0.9 + 0.1 * Math.sin(elapsed * 6.8) + 0.05 * Math.sin(elapsed * 13.4);
    if (organicFlameMat) {
      organicFlameMat.uniforms.uTime.value = elapsed;
      organicFlameMat.uniforms.uIntensity.value = warmBoost * hearthFlk + state.hearthPulse * 0.45;
    }
    hearthGlowMat.opacity = Math.min(0.68, 0.36 * warmBoost * hearthFlk + state.hearthPulse * 0.18);
    const hSc = 3.25 + 0.28 * hearthFlk;
    hearthGlowSprite.scale.set(hSc, hSc * 0.74, 1);
    hearthFloorGlowMat.opacity = Math.min(0.42, 0.2 * warmBoost * hearthFlk + state.hearthPulse * 0.12);

    // 9d. 室内 3D 观叶蕨白玫瑰盆栽、替换高盆绿植与家徽挂毯微风轻摆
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

    // 9e. 散落干花瓣、局部光尘与茶具/书签动画
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, e);
    }
    for (let i = 0; i < localMotes.length; i++) {
      localMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    const pX = typeof e.playerX === 'number' ? e.playerX : -0.90;
    const pZ = typeof e.playerZ === 'number' ? e.playerZ : 1.35;
    for (let i = 0; i < interactMarkers.length; i++) {
      const item = interactMarkers[i];
      const dist = Math.hypot(pX - item.x, pZ - item.z);
      const fade = Math.max(0, Math.min(1, (2.3 - dist) / 1.15));
      item.mk.group.visible = fade > 0.01;
      if (fade > 0.01) {
        item.mk.update(elapsed + i * 0.9);
        if (item.ringMat && item.ringMat.uniforms && item.ringMat.uniforms.uOpacity) {
          item.ringMat.uniforms.uOpacity.value *= fade;
        }
      }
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
      if (tiffanyLamps[0] && tiffanyLamps[0].light) {
        tiffanyLamps[0].light.intensity += p * 0.72;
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
