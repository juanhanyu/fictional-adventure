(function(global){
'use strict';
/**
 * academy_gate.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉魔法大学核心场景 #1：阿斯拉 · 学院正门雪庭广场
 *
 * 区域统一美术语言：极致雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 香槟金 (#e5c16b)
 * 五阶段只增不减打磨工艺：
 *   【阶段 1：精制】宏观三层景深构图、湿润青石/雪瓷中轴大道、宏伟哥特锻铁纹章大门、
 *                  双塔雪瓷狮鹫雕像、西雪庭三层冰晶喷泉、6 座魔导火炬柱、5 出口地标与远景学院天际线
 *   【阶段 2：再精细化】4 张高精程序化 CanvasTexture（阿斯拉校徽、新生录取红榜、雪瓷星芒罗盘、
 *                  皇家蓝金挂旗）、雪松/冰蓝霜枫/红枫树阵、欧式铸铁灯、雪覆长椅、公告亭与围栏雕饰
 *   【阶段 3：高质量化】电影级冷暖分层 PBR 光影、3 道体积丁达尔光柱、动态 GLSL 喷泉涟漪水池、
 *                  远景大钟塔实时转针与暖窗渐亮、漫天霜尘微粒与昼夜/风雨/雷电全维度联动
 *   【阶段 4：创意化】5 个深度契合原著的微交互（含 2 项惊艳 3D 视觉核心亮点：
 *                  「阿斯拉校徽魔力报到碑」波次点亮 6 座皇家蓝火炬与校徽旋转光环；
 *                  「雪庭喷泉四季霜花切换」凛冬六角雪花结晶态 <-> 初春 3D 彩虹弧光晶雾态）
 *   【阶段 5：检查】零泄漏 tracker 回收、贴图克隆隔离、出口与交互零重叠验证
 *   【终章精修增补】外移前景双头路灯 ±2.85m 彻底让出喷泉与报到碑视野、门楼两侧显眼石基增补一对雪瓷展翅狮鹫卫士、
 *                   相机后撤约 8.8% 并微调仰角让主拱门顶校徽金冠与双塔狮鹫完整入镜不切顶
 */

const SCENE_META = {
  id: 'academy_gate',
  walkBounds: { minX: -20, maxX: 20, minZ: -2.8, maxZ: 3.4 },
  camera: { height: 5.1, dist: 17.6, fov: 41, lookY: 4.55, minX: -14, maxX: 14 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['阿斯拉校徽魔力报到碑', '雪庭喷泉四季霜花切换'],
};

/* ============================================================================
 * 安全 CanvasTexture 工厂与贴图克隆辅助函数
 * ============================================================================ */
function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeCanvasTex(THREE, tracker, canvas, { repeat = false, rx = 1, ry = 1 } = {}) {
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 严格遵守贴图克隆铁律：任何自定义 repeat 必须先 clone() 并由 tracker.tex 追踪 */
function cloneTexRepeat(tracker, origTex, rx, ry) {
  if (!origTex) return null;
  const t = origTex.clone();
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return tracker.tex(t);
}

/* ============================================================================
 * 程序化高精 CanvasTexture 绘制套件（阶段 2 核心美术资产）
 * ============================================================================ */

/** 定制贴图 ①：阿斯拉魔法大学皇家金蓝纹章（七星冠冕 + 冰晶法杖 + 书卷 + 桂冠） */
function createAcademyCrestTexture(THREE, tracker) {
  const sz = 512;
  const cx = 256;
  const cy = 256;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  // 外圈皇家蓝宝石底盘与香槟金双层浮雕边框
  const bgGrad = ctx.createRadialGradient(cx, cy - 30, 18, cx, cy, 240);
  bgGrad.addColorStop(0, '#2563eb');
  bgGrad.addColorStop(0.55, '#1644b8');
  bgGrad.addColorStop(1, '#0c1f5c');
  ctx.fillStyle = bgGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 236, 0, Math.PI * 2);
  ctx.fill();

  // 金色放射细纹背景
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(229, 193, 107, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 58, Math.sin(a) * 58);
    ctx.lineTo(Math.cos(a) * 218, Math.sin(a) * 218);
    ctx.stroke();
  }
  ctx.restore();

  // 外层香槟金纹饰双圈
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, 232, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#fef0c7';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 214, 0, Math.PI * 2);
  ctx.stroke();

  // 左右对称香槟金桂冠麦穗
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(cx, cy + 8);
    ctx.scale(side, 1);
    ctx.strokeStyle = '#e5c16b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 186, Math.PI * 0.62, Math.PI * 1.32);
    ctx.stroke();
    ctx.fillStyle = '#f5d78c';
    for (let k = 0; k < 9; k++) {
      const a = Math.PI * (0.68 + k * 0.072);
      const lx = Math.cos(a) * 186;
      const ly = Math.sin(a) * 186;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(a + 0.55);
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // 中央哥特尖盾
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - 104, cy - 92);
  ctx.lineTo(cx + 104, cy - 92);
  ctx.lineTo(cx + 104, cy + 16);
  ctx.quadraticCurveTo(cx + 98, cy + 112, cx, cy + 152);
  ctx.quadraticCurveTo(cx - 98, cy + 112, cx - 104, cy + 16);
  ctx.closePath();
  const shieldGrad = ctx.createLinearGradient(cx, cy - 92, cx, cy + 152);
  shieldGrad.addColorStop(0, '#1e4fd6');
  shieldGrad.addColorStop(0.55, '#13318c');
  shieldGrad.addColorStop(1, '#091847');
  ctx.fillStyle = shieldGrad;
  ctx.fill();
  ctx.strokeStyle = '#f2d282';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.restore();

  // 交叉冰晶法杖与魔导剑脊
  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 64, cy + 92);
  ctx.lineTo(cx + 64, cy - 52);
  ctx.moveTo(cx + 64, cy + 92);
  ctx.lineTo(cx - 64, cy - 52);
  ctx.stroke();

  // 中央摊开的雪白魔导书卷
  ctx.fillStyle = '#eef6ff';
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 12);
  ctx.quadraticCurveTo(cx - 42, cy - 8, cx - 72, cy + 8);
  ctx.lineTo(cx - 66, cy + 72);
  ctx.quadraticCurveTo(cx - 34, cy + 56, cx, cy + 76);
  ctx.quadraticCurveTo(cx + 34, cy + 56, cx + 66, cy + 72);
  ctx.lineTo(cx + 72, cy + 8);
  ctx.quadraticCurveTo(cx + 42, cy - 8, cx, cy + 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 中央冰晶六芒圣星
  ctx.save();
  ctx.translate(cx, cy - 26);
  ctx.fillStyle = '#e0f2fe';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const r = i % 2 === 0 ? 44 : 16;
    const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 顶部七星冠冕
  ctx.fillStyle = '#fde68a';
  for (let i = -3; i <= 3; i++) {
    const a = -Math.PI * 0.5 + i * 0.19;
    const r = i === 0 ? 154 : 146;
    const sx = cx + Math.cos(a) * r;
    const sy = cy + Math.sin(a) * r;
    const rad = i === 0 ? 14 : 9;
    ctx.beginPath();
    for (let p = 0; p < 8; p++) {
      const pr = p % 2 === 0 ? rad : rad * 0.4;
      const pa = (p / 8) * Math.PI * 2;
      if (p === 0) ctx.moveTo(sx + Math.cos(pa) * pr, sy + Math.sin(pa) * pr);
      else ctx.lineTo(sx + Math.cos(pa) * pr, sy + Math.sin(pa) * pr);
    }
    ctx.closePath();
    ctx.fill();
  }

  // 底部皇家蓝鎏金装饰丝带与星芒菱饰（纯纹章，零文字）
  ctx.fillStyle = '#153a9e';
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 4;
  ctx.fillRect(cx - 116, cy + 160, 232, 34);
  ctx.strokeRect(cx - 116, cy + 160, 232, 34);
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 98, cy + 177);
  ctx.lineTo(cx - 28, cy + 177);
  ctx.moveTo(cx + 28, cy + 177);
  ctx.lineTo(cx + 98, cy + 177);
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  [-62, 62].forEach((dx) => {
    ctx.beginPath();
    ctx.arc(cx + dx, cy + 177, 4.2, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 13 : 5;
    const a = (i / 8) * Math.PI * 2 - Math.PI * 0.5;
    const px = cx + Math.cos(a) * r;
    const py = cy + 177 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: false });
}

/** 定制贴图 ②：正门告示栏提瓦特/枫丹风异世界花体羊皮卷、蓝金蜡封与星芒纹章贴图 */
function createNoticeBoardTexture(THREE, tracker, H) {
  const w = 512;
  const h = 512;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  const hasFS = Boolean(H && typeof H.drawFantasyScript === 'function');
  const hasFGB = Boolean(H && typeof H.drawFantasyGlyphBlock === 'function');

  // 深胡桃木底板与内衬皇家蓝呢绒
  ctx.fillStyle = '#332016';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#18294a';
  ctx.fillRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 5;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  const drawStarEmblem = (cx, cy, outerR, innerR, pts, fillCol, strokeCol) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    for (let i = 0; i < pts * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i / (pts * 2)) * Math.PI * 2 - Math.PI * 0.5;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = fillCol;
    ctx.fill();
    if (strokeCol) {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  };

  // 顶部皇家蓝金星纹横带 + 提瓦特鎏金花体标题（零汉字/拉丁字）
  const headGrad = ctx.createLinearGradient(0, 34, 0, 96);
  headGrad.addColorStop(0, '#1e3a8a');
  headGrad.addColorStop(1, '#12265d');
  ctx.fillStyle = headGrad;
  ctx.fillRect(38, 36, w - 76, 58);
  ctx.strokeStyle = '#f3d078';
  ctx.lineWidth = 3;
  ctx.strokeRect(38, 36, w - 76, 58);
  if (hasFS) {
    H.drawFantasyScript(ctx, w * 0.5, 65, w - 128, {
      size: 20, color: '#fef3c7', accentColor: '#f3d078', align: 'center', seed: 1011, density: 0.76, withFlourish: true, glowColor: 'rgba(253, 230, 138, 0.45)',
    });
  } else {
    drawStarEmblem(w * 0.5, 65, 19, 7.5, 8, '#fef3c7', '#e5c16b');
  }

  // 左侧大张羊皮卷：提瓦特/枫丹风皇家公文花体排版 + 首字星徽 + 皇家蓝火漆蜡封
  ctx.fillStyle = '#f7efe0';
  ctx.fillRect(42, 114, 256, 352);
  ctx.strokeStyle = '#c9a66b';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(42, 114, 256, 352);
  ctx.strokeStyle = 'rgba(201, 166, 107, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(50, 122, 240, 336);
  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.arc(170, 126, 6, 0, Math.PI * 2);
  ctx.fill();
  if (hasFGB) {
    H.drawFantasyGlyphBlock(ctx, 58, 144, 224, 304, {
      size: 13.5,
      lineHeight: 24,
      lines: 9,
      color: '#2c3a56',
      titleColor: '#1e3a8a',
      accentColor: '#c89e4b',
      seed: 1024,
      withHeader: true,
      withDivider: true,
      withInitialCrest: true,
      crestBg: '#1658eb',
      withWaxSeal: true,
      sealColor: '#1658eb',
    });
  }

  // 右上浅冰蓝羊皮纸卡片（迷你几何星仪插图 + 提瓦特魔导课表花体）
  ctx.fillStyle = '#eef6ff';
  ctx.fillRect(312, 114, 158, 204);
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(312, 114, 158, 204);
  ctx.fillStyle = '#e5c16b';
  ctx.beginPath();
  ctx.arc(391, 126, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(391, 166, 25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(391, 166, 16, 0, Math.PI * 2);
  ctx.stroke();
  drawStarEmblem(391, 166, 11, 4.5, 8, '#38bdf8', '#1e40af');
  if (hasFGB) {
    H.drawFantasyGlyphBlock(ctx, 324, 202, 134, 108, {
      size: 10.5,
      lineHeight: 18,
      lines: 4,
      color: '#1e3a8a',
      titleColor: '#1658eb',
      accentColor: '#3b82f6',
      seed: 1039,
      withHeader: true,
      withDivider: false,
      withInitialCrest: false,
      withWaxSeal: false,
    });
  }

  // 右下歪斜贴着的暖黄便利贴（红图钉 + 提瓦特花体手写便签 + 小月牙涂鸦）
  ctx.save();
  ctx.translate(392, 396);
  ctx.rotate(-0.08);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(-74, -56, 148, 112);
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 2;
  ctx.strokeRect(-74, -56, 148, 112);
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(0, -44, 6, 0, Math.PI * 2);
  ctx.fill();
  if (hasFGB) {
    H.drawFantasyGlyphBlock(ctx, -62, -32, 124, 78, {
      size: 10.5,
      lineHeight: 18,
      lines: 3,
      color: '#713f12',
      titleColor: '#92400e',
      accentColor: '#d97706',
      seed: 1051,
      withHeader: true,
      withDivider: false,
      withInitialCrest: false,
      withWaxSeal: false,
    });
  }
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(46, 36, 9, 0.4, Math.PI * 1.6);
  ctx.stroke();
  ctx.restore();

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: false });
}

/** 定制贴图 ③：广场雪瓷星芒罗盘纹章地砖贴图（用于中轴广场与喷泉环道） */
function createCompassDecalTexture(THREE, tracker) {
  const sz = 512;
  const cx = 256;
  const cy = 256;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  // 雪瓷半透底盘
  const bg = ctx.createRadialGradient(cx, cy, 24, cx, cy, 244);
  bg.addColorStop(0, 'rgba(238, 246, 255, 0.92)');
  bg.addColorStop(0.7, 'rgba(218, 234, 252, 0.78)');
  bg.addColorStop(0.92, 'rgba(22, 88, 235, 0.36)');
  bg.addColorStop(1, 'rgba(22, 88, 235, 0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 244, 0, Math.PI * 2);
  ctx.fill();

  // 皇家蓝与香槟金同心罗盘环
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 224, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 206, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 148, 0, Math.PI * 2);
  ctx.stroke();

  // 24 刻度魔导星标
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = i % 3 === 0 ? 148 : 178;
    ctx.strokeStyle = i % 3 === 0 ? '#e5c16b' : 'rgba(22, 88, 235, 0.55)';
    ctx.lineWidth = i % 3 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * 204, cy + Math.sin(a) * 204);
    ctx.stroke();
  }

  // 八芒星罗盘主针
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const isMain = i % 2 === 0;
    const tipR = isMain ? 196 : 138;
    const halfW = isMain ? 24 : 15;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    // 左半亮金，右半皇家蓝
    ctx.fillStyle = isMain ? '#e5c16b' : '#93c5fd';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-halfW, -28);
    ctx.lineTo(0, -tipR);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = isMain ? '#1658eb' : '#3b82f6';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(halfW, -28);
    ctx.lineTo(0, -tipR);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 中心雪花宝石圆心
  ctx.fillStyle = '#eef6ff';
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: false });
}

/** 定制贴图 ④：皇家蓝金学院仪典挂旗 */
function createAcademyBannerTexture(THREE, tracker) {
  const w = 256;
  const h = 512;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // 燕尾旗轮廓
  ctx.beginPath();
  ctx.moveTo(16, 10);
  ctx.lineTo(w - 16, 10);
  ctx.lineTo(w - 16, h - 88);
  ctx.lineTo(w * 0.5, h - 18);
  ctx.lineTo(16, h - 88);
  ctx.closePath();
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#1e4fd6');
  bg.addColorStop(0.55, '#1640ad');
  bg.addColorStop(1, '#0e2872');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 10;
  ctx.stroke();

  // 内框香槟金细线
  ctx.strokeStyle = 'rgba(254, 240, 199, 0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(32, 26);
  ctx.lineTo(w - 32, 26);
  ctx.lineTo(w - 32, h - 98);
  ctx.lineTo(w * 0.5, h - 38);
  ctx.lineTo(32, h - 98);
  ctx.closePath();
  ctx.stroke();

  // 旗面中央雪白冰晶圣星与竖纹
  ctx.strokeStyle = 'rgba(229, 193, 107, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 46);
  ctx.lineTo(w * 0.5, h - 72);
  ctx.stroke();

  ctx.save();
  ctx.translate(w * 0.5, 200);
  ctx.fillStyle = '#eef6ff';
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 64 : 24;
    const a = (i / 16) * Math.PI * 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 旗尾三颗金星
  ctx.fillStyle = '#fde68a';
  [w * 0.5 - 38, w * 0.5, w * 0.5 + 38].forEach((sx, idx) => {
    ctx.beginPath();
    ctx.arc(sx, 338 + (idx === 1 ? 18 : 0), idx === 1 ? 9 : 6, 0, Math.PI * 2);
    ctx.fill();
  });

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: false });
}

/** 定制贴图 ⑤：阿斯拉雪庭石灰岩石砖与广场切石 3A 像素级 PBR 套件（单砖 ±10% 冷暖明暗微差 + 深陷冷灰砖缝阴影 AO + 无缝 Sobel 法线 + 0.74–0.92 高对比哑光颗粒粗糙度，零塑料反光） */
function createSnowFlagstoneSuite(THREE, tracker, rx = 24, ry = 17.5, opts = {}) {
  const isCobble = opts && opts.variant === 'cobble';
  const seedBase = isCobble ? 71000 : 48000;
  const sz = 512;
  const mapC = makeSafeCanvas(sz, sz);
  const normC = makeSafeCanvas(sz, sz);
  const bumpC = makeSafeCanvas(sz, sz);
  const roughC = makeSafeCanvas(sz, sz);
  if (!mapC || !normC || !bumpC || !roughC) {
    return { map: null, normalMap: null, bumpMap: null, roughnessMap: null };
  }

  const ctx = mapC.getContext('2d');
  const nCtx = normC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  if (!ctx || !nCtx || !bCtx || !rCtx || typeof ctx.createImageData !== 'function') {
    return { map: null, normalMap: null, bumpMap: null, roughnessMap: null };
  }

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };
  const fract = (x) => x - Math.floor(x);
  const hash2i = (ix, iy, seed) => {
    let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const makePeriodicGrid = (gx, gy, seed) => {
    const g = new Float32Array(gx * gy);
    for (let j = 0; j < gy; j++) {
      for (let i = 0; i < gx; i++) g[j * gx + i] = hash2i(i, j, seed);
    }
    return (u, v) => {
      const fx = fract(u) * gx;
      const fy = fract(v) * gy;
      const x0 = Math.floor(fx) % gx;
      const y0 = Math.floor(fy) % gy;
      const x1 = (x0 + 1) % gx;
      const y1 = (y0 + 1) % gy;
      const tx = fx - Math.floor(fx);
      const ty = fy - Math.floor(fy);
      const sx = tx * tx * (3 - 2 * tx);
      const sy = ty * ty * (3 - 2 * ty);
      const a = lerp(g[y0 * gx + x0], g[y0 * gx + x1], sx);
      const b = lerp(g[y1 * gx + x0], g[y1 * gx + x1], sx);
      return lerp(a, b, sy);
    };
  };
  const makePeriodicFBM = (gx, gy, octaves, gain, seed) => {
    const layers = [];
    let amp = 1.0;
    let total = 0;
    for (let o = 0; o < octaves; o++) {
      layers.push({ fn: makePeriodicGrid(gx << o, gy << o, seed + o * 97), amp });
      total += amp;
      amp *= gain;
    }
    const invTotal = 1 / total;
    return (u, v) => {
      let s = 0;
      for (let o = 0; o < layers.length; o++) s += layers[o].fn(u, v) * layers[o].amp;
      return s * invTotal;
    };
  };
  const makePeriodicWorley = (cx, cy, seed) => {
    const px = new Float32Array(cx * cy);
    const py = new Float32Array(cx * cy);
    for (let j = 0; j < cy; j++) {
      for (let i = 0; i < cx; i++) {
        const idx = j * cx + i;
        px[idx] = 0.1 + hash2i(i, j, seed) * 0.8;
        py[idx] = 0.1 + hash2i(i, j, seed + 53) * 0.8;
      }
    }
    return (u, v) => {
      const fu = fract(u) * cx;
      const fv = fract(v) * cy;
      const ix = Math.floor(fu);
      const iy = Math.floor(fv);
      const rx = fu - ix;
      const ry = fv - iy;
      let dMin = 9.0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = ((iy + dy) % cy + cy) % cy;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = ((ix + dx) % cx + cx) % cx;
          const idx = ny * cx + nx;
          const ddx = dx + px[idx] - rx;
          const ddy = dy + py[idx] - ry;
          const d2 = ddx * ddx + ddy * ddy;
          if (d2 < dMin) dMin = d2;
        }
      }
      return Math.sqrt(dMin);
    };
  };

  // flagstone: 8 行错缝 × 5 块不等宽雪庭石灰岩大石板 (40 砖); cobble: 10 行错缝 × 6 块精琢大道方石 (60 砖)
  const rowSplits = isCobble
    ? [
        [0.02, 0.19, 0.36, 0.54, 0.71, 0.87],
        [0.10, 0.27, 0.45, 0.62, 0.79, 0.94],
        [0.04, 0.22, 0.39, 0.57, 0.74, 0.90],
        [0.12, 0.29, 0.47, 0.64, 0.82, 0.96],
        [0.03, 0.20, 0.38, 0.55, 0.72, 0.88],
        [0.11, 0.28, 0.44, 0.63, 0.80, 0.95],
        [0.05, 0.23, 0.40, 0.58, 0.75, 0.91],
        [0.13, 0.31, 0.48, 0.66, 0.83, 0.97],
        [0.06, 0.24, 0.42, 0.59, 0.76, 0.92],
        [0.14, 0.32, 0.49, 0.67, 0.84, 0.96],
      ]
    : [
        [0.03, 0.24, 0.43, 0.66, 0.85],
        [0.12, 0.33, 0.55, 0.74, 0.94],
        [0.05, 0.28, 0.48, 0.70, 0.89],
        [0.16, 0.37, 0.59, 0.79, 0.96],
        [0.02, 0.22, 0.45, 0.64, 0.84],
        [0.13, 0.35, 0.53, 0.76, 0.93],
        [0.08, 0.27, 0.50, 0.69, 0.88],
        [0.17, 0.39, 0.58, 0.80, 0.95],
      ];
  const rows = rowSplits.length;
  const cols = rowSplits[0].length;
  const rowH = 1.0 / rows;

  // 哥特雪庭石灰岩四组冷暖基准锚点（温润象牙石灰岩 ↔ 清冽雪瓷灰 ↔ 淡霜方石 ↔ 冷青板岩灰，严控峰值 <= 228 绝不烧白）
  const anchors = isCobble
    ? [
        [220, 214, 210],
        [192, 203, 220],
        [170, 185, 208],
        [206, 202, 204],
      ]
    : [
        [220, 215, 211],
        [191, 203, 221],
        [208, 217, 228],
        [168, 183, 206],
      ];

  const totalBricks = rows * cols;
  const bR = new Float32Array(totalBricks);
  const bG = new Float32Array(totalBricks);
  const bB = new Float32Array(totalBricks);
  const bElev = new Float32Array(totalBricks);
  const bTiltX = new Float32Array(totalBricks);
  const bTiltY = new Float32Array(totalBricks);
  const bWear = new Float32Array(totalBricks);
  const bCornerR = new Float32Array(totalBricks);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const id = r * cols + c;
      const h1 = hash2i(c * 7 + 3, r * 11 + 5, seedBase + 271);
      const h2 = hash2i(c * 13 + 7, r * 17 + 11, seedBase + 313);
      const h3 = hash2i(c * 19 + 13, r * 23 + 17, seedBase + 353);
      const h4 = hash2i(c * 29 + 19, r * 31 + 23, seedBase + 407);
      const h5 = hash2i(c * 37 + 29, r * 41 + 31, seedBase + 463);
      const h6 = hash2i(c * 43 + 37, r * 47 + 41, seedBase + 523);

      const idxA = (r * 3 + c * 5 + Math.floor(h1 * 4)) & 3;
      const idxB = (idxA + 1 + Math.floor(h2 * 3)) & 3;
      const mixT = h2 * 0.50;
      const ar = lerp(anchors[idxA][0], anchors[idxB][0], mixT);
      const ag = lerp(anchors[idxA][1], anchors[idxB][1], mixT);
      const ab = lerp(anchors[idxA][2], anchors[idxB][2], mixT);

      // 单砖 ±13% 随机明暗微差 + 真实冷暖石灰岩色温偏移（峰值锁死防烧白，1080p 远视仍具清晰切石单砖色差）
      const lumMul = 0.87 + h1 * 0.26;
      const tempShift = (h4 - 0.5) * 18.0;
      bR[id] = clamp(ar * lumMul + tempShift * 0.90, 138, 226);
      bG[id] = clamp(ag * lumMul + tempShift * 0.24, 148, 229);
      bB[id] = clamp(ab * lumMul - tempShift * 0.90, 160, 234);

      // 每块石灰岩石砖独立高度起伏与微倾角，侧射晨光与门灯暖光掠过立显相邻切石层次
      bElev[id] = (h3 - 0.5) * 0.112;
      bTiltX[id] = (h5 - 0.5) * 0.165;
      bTiltY[id] = (h6 - 0.5) * 0.165;
      bWear[id] = hash2i(id, 59, seedBase + 593);
      bCornerR[id] = (isCobble ? 0.0064 : 0.0070) + hash2i(id, 71, seedBase + 619) * (isCobble ? 0.0034 : 0.0042);
    }
  }

  const warpX = makePeriodicGrid(12, 12, seedBase + 3101);
  const warpY = makePeriodicGrid(12, 12, seedBase + 3203);
  const chipN = makePeriodicGrid(64, 64, seedBase + 3307);
  const edgeWearN = makePeriodicGrid(32, 32, seedBase + 3383);
  const macroFBM = makePeriodicFBM(4, 4, 3, 0.55, seedBase + 3419);
  const grainFBM = makePeriodicFBM(16, 16, 3, 0.54, seedBase + 3517);
  const pitZoneFBM = makePeriodicFBM(8, 8, 3, 0.55, seedBase + 3593);
  const fineSpeckN = makePeriodicGrid(128, 128, seedBase + 3637);
  const microPitN = makePeriodicGrid(64, 64, seedBase + 3721);
  const frostDustFBM = makePeriodicFBM(6, 6, 2, 0.52, seedBase + 3803);
  const pitWorley = makePeriodicWorley(28, 28, seedBase + 3859);

  const mapImg = ctx.createImageData(sz, sz);
  const mapDst = mapImg.data;
  const roughImg = rCtx.createImageData(sz, sz);
  const roughDst = roughImg.data;
  const bumpImg = bCtx.createImageData(sz, sz);
  const bumpDst = bumpImg.data;
  const height = new Float32Array(sz * sz);

  const invSz = 1 / sz;
  // 深陷砖缝槽宽与立体倒角肩宽（10×6 广场切石与 8×5 石板按砖高等比优化，确保 1080p 镜头下砖缝深凹 AO 清晰锐利）
  const mortarHalf = isCobble ? 0.0044 : 0.0052;
  const baseBevelW = isCobble ? 0.0096 : 0.0124;

  for (let y = 0; y < sz; y++) {
    const v = y * invSz;
    const rowBase = y * sz;
    for (let x = 0; x < sz; x++) {
      const u = x * invSz;

      // 精琢手工切缝微抖动（保留贵族广场规整度同时消除生硬数码直线）
      const uw = fract(u + (warpX(u, v) - 0.5) * 0.0050);
      const vw = fract(v + (warpY(u, v) - 0.5) * 0.0050);

      const vScaled = vw * rows;
      const rIdx = Math.floor(vScaled) % rows;
      const lv = vScaled - Math.floor(vScaled);
      const distTop = lv * rowH;
      const distBot = (1.0 - lv) * rowH;
      const distY = distTop < distBot ? distTop : distBot;

      const sp = rowSplits[rIdx];
      let cIdx = cols - 1;
      let left = sp[cols - 1];
      let right = sp[0] + 1.0;
      if (uw < sp[0]) {
        cIdx = cols - 1;
        left = sp[cols - 1] - 1.0;
        right = sp[0];
      } else {
        for (let k = 1; k < cols; k++) {
          if (uw < sp[k]) {
            cIdx = k - 1;
            left = sp[k - 1];
            right = sp[k];
            break;
          }
        }
      }

      const spanW = Math.max(0.05, right - left);
      const lu = clamp01((uw - left) / spanW);
      const distLeft = uw - left;
      const distRight = right - uw;
      const distX = distLeft < distRight ? distLeft : distRight;
      const id = rIdx * cols + cIdx;

      // 圆角精琢石缘 SDF + 自然崩凿微磨损
      const cr = bCornerR[id];
      const cx = cr - distX;
      const cy = cr - distY;
      const edgeDist = (cx > 0 && cy > 0)
        ? cr - Math.sqrt(cx * cx + cy * cy)
        : (distX < distY ? distX : distY);

      const chip = (chipN(u, v) - 0.5) * 0.0028 + (edgeWearN(u, v) - 0.5) * 0.0014;
      const groutEdge = mortarHalf + chip;
      const bevelW = baseBevelW + (edgeWearN(u, v) - 0.5) * 0.0030;

      const brickMask = smoothstep(groutEdge, groutEdge + bevelW, edgeDist);
      const bevelDome = Math.sqrt(clamp01(brickMask));
      const creviceAO = smoothstep(groutEdge * 0.35, groutEdge + bevelW * 2.55, edgeDist);
      const underLip = smoothstep(groutEdge, groutEdge + bevelW * 0.72, edgeDist);

      // 天然石灰岩微颗粒、Worley 微凹坑、冰霜薄粉与黑云母矿物麻点
      const macro = macroFBM(u, v);
      const grain = grainFBM(u, v);
      const fineSpeck = fineSpeckN(u, v);
      const speck = hash2i(x, y, seedBase + 4103);
      const frostN = frostDustFBM(u, v);
      const pitZone = smoothstep(0.34, 0.72, pitZoneFBM(u, v) + (1.0 - bWear[id]) * 0.18);
      const pitMacro = (pitZone > 0.04 && brickMask > 0.05)
        ? (1.0 - smoothstep(0.06, 0.27, pitWorley(u, v))) * pitZone
        : 0;
      const mPitV = microPitN(u, v);
      const pitFine = mPitV < 0.24 ? ((0.24 - mPitV) / 0.24) * (0.44 + pitZone * 0.56) : 0;
      const pitDepth = clamp01(pitMacro * 0.76 + pitFine * 0.48);
      const darkFleck = fineSpeck < 0.20 ? (0.20 - fineSpeck) * 3.6 : 0;
      const quartzSpark = speck > 0.91 ? (speck - 0.91) * 3.4 : 0;

      // 高度场：深陷砂浆砖缝凹槽 (0.05..0.12) vs 微拱微倾斜精琢石灰岩石顶面 (0.68..0.90)
      const tiltOff = (lu - 0.5) * bTiltX[id] + (lv - 0.5) * bTiltY[id];
      const innerDome = smoothstep(0.0, 0.036, Math.max(0, edgeDist - groutEdge)) * (isCobble ? 0.082 : 0.072);
      const mortarH = 0.05 + grain * 0.055 + fineSpeck * 0.022;
      const stoneCrown = 0.72 + innerDome + bElev[id] + tiltOff
        + (macro - 0.5) * 0.068 + (grain - 0.5) * 0.056 + (fineSpeck - 0.5) * 0.026
        - pitDepth * 0.135 - darkFleck * 0.036;
      const hVal = clamp01(lerp(mortarH, stoneCrown, bevelDome));
      height[rowBase + x] = hVal;

      // 石灰岩砖面漫反射（清晰矿物颗粒、倒角微受光、双层深陷接触阴影 AO，严控绝不过曝）
      const surfVar = (macro - 0.5) * 20 + (grain - 0.5) * 16 + (fineSpeck - 0.5) * 10;
      let sr = bR[id] + surfVar - pitDepth * 26 - darkFleck * 38 + quartzSpark * 12;
      let sg = bG[id] + surfVar * 0.98 - pitDepth * 24 - darkFleck * 35 + quartzSpark * 13;
      let sb = bB[id] + surfVar * 0.96 - pitDepth * 21 - darkFleck * 30 + quartzSpark * 14;

      // 极薄轻霜微拂边角（绝不烧白）
      const frostMask = smoothstep(0.62, 0.90, frostN) * (1.0 - smoothstep(0.012, 0.042, edgeDist)) * brickMask * 0.20;
      sr = lerp(sr, 222, frostMask);
      sg = lerp(sg, 229, frostMask);
      sb = lerp(sb, 238, frostMask);

      const topLeftRim = (1.0 - smoothstep(groutEdge, groutEdge + bevelW * 1.24, Math.min(distTop, distLeft))) * brickMask;
      const botRightRim = (1.0 - smoothstep(groutEdge, groutEdge + bevelW * 1.24, Math.min(distBot, distRight))) * brickMask;
      const edgeLight = topLeftRim * 14.5 - botRightRim * 18.0;
      const aoShade = (0.58 + creviceAO * 0.42) * (0.82 + underLip * 0.18);
      sr = (sr + edgeLight) * aoShade;
      sg = (sg + edgeLight) * aoShade;
      sb = (sb + edgeLight * 1.04) * aoShade;

      // 深陷冷灰蓝砂浆砖缝阴影 AO（比砖面暗 ~68%–72%，立现真实哥特石板深邃砖缝与切角咬影！）
      const mGrit = (grain - 0.5) * 14 + (fineSpeck - 0.5) * 8;
      const mr = 48 + mGrit;
      const mg = 59 + mGrit;
      const mb = 78 + mGrit * 1.08;

      const r = clamp(lerp(mr, sr, brickMask), 0, 232) | 0;
      const g = clamp(lerp(mg, sg, brickMask), 0, 236) | 0;
      const b = clamp(lerp(mb, sb, brickMask), 0, 240) | 0;

      // 高对比哑光颗粒粗糙度：石灰岩砖面严锁 0.72–0.92（踏磨微雾中心 0.72–0.79 | 矿坑与切边 0.85–0.92），深陷砖缝 0.94–0.98（彻底杜绝塑料眩光！）
      const centerWear = smoothstep(0.010, 0.038, edgeDist) * (0.45 + bWear[id] * 0.55);
      let stoneRough = 0.83 - centerWear * 0.105 + (1.0 - macro) * 0.055 + (grain - 0.5) * 0.115
        + (fineSpeck - 0.5) * 0.045 + pitDepth * 0.13 + darkFleck * 0.075 - quartzSpark * 0.035
        + (1.0 - creviceAO) * 0.095;
      stoneRough = clamp(stoneRough, 0.72, 0.92);
      const groutRough = clamp(0.958 + (fineSpeck - 0.5) * 0.028 + (1.0 - grain) * 0.020, 0.94, 0.98);
      const finalRough = lerp(groutRough, stoneRough, brickMask);
      const rByte = (clamp01(finalRough) * 255 + 0.5) | 0;
      const bByte = (clamp01(hVal) * 255 + 0.5) | 0;

      const p = (rowBase + x) << 2;
      mapDst[p] = r;
      mapDst[p + 1] = g;
      mapDst[p + 2] = b;
      mapDst[p + 3] = 255;

      roughDst[p] = rByte;
      roughDst[p + 1] = rByte;
      roughDst[p + 2] = rByte;
      roughDst[p + 3] = 255;

      bumpDst[p] = bByte;
      bumpDst[p + 1] = bByte;
      bumpDst[p + 2] = bByte;
      bumpDst[p + 3] = 255;
    }
  }

  ctx.putImageData(mapImg, 0, 0);
  rCtx.putImageData(roughImg, 0, 0);
  bCtx.putImageData(bumpImg, 0, 0);

  // 无缝周期 3x3 Sobel 切线空间法线贴图（深凹砖缝与微粒琢面精准 1:1 像素对齐！）
  const normImg = nCtx.createImageData(sz, sz);
  const normDst = normImg.data;
  const sobelStrength = isCobble ? 5.2 : 5.0;
  const sampleH = (xx, yy) => height[((yy + sz) % sz) * sz + ((xx + sz) % sz)];
  for (let y = 0; y < sz; y++) {
    const rowBase = y * sz;
    for (let x = 0; x < sz; x++) {
      const tl = sampleH(x - 1, y - 1);
      const tc = sampleH(x, y - 1);
      const tr = sampleH(x + 1, y - 1);
      const ml = sampleH(x - 1, y);
      const mr = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1);
      const bc = sampleH(x, y + 1);
      const br = sampleH(x + 1, y + 1);

      const dx = ((tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl)) * sobelStrength;
      const dy = ((bl + 2.0 * bc + br) - (tl + 2.0 * tc + tr)) * sobelStrength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const p = (rowBase + x) << 2;
      normDst[p] = clamp((nx * 0.5 + 0.5) * 255 + 0.5, 0, 255) | 0;
      normDst[p + 1] = clamp((ny * 0.5 + 0.5) * 255 + 0.5, 0, 255) | 0;
      normDst[p + 2] = clamp((nz * 0.5 + 0.5) * 255 + 0.5, 0, 255) | 0;
      normDst[p + 3] = 255;
    }
  }
  nCtx.putImageData(normImg, 0, 0);

  const mapTex = finalizeCanvasTex(THREE, tracker, mapC, { repeat: true, rx, ry });
  if (mapTex) mapTex.anisotropy = 8;

  const makeDataTex = (cv) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 8;
    t.needsUpdate = true;
    return tracker.tex(t);
  };

  return {
    map: mapTex,
    normalMap: makeDataTex(normC),
    bumpMap: makeDataTex(bumpC),
    roughnessMap: makeDataTex(roughC),
  };
}

/** 定制贴图 ⑥：阿斯拉纯正校色玫瑰花窗（冰青 + 皇家蓝 + 香槟金，绝无红紫杂色） */
function createAsraRoseWindowTexture(THREE, tracker) {
  const sz = 512;
  const cx = 256;
  const cy = 256;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  const bg = ctx.createRadialGradient(cx, cy, 16, cx, cy, 242);
  bg.addColorStop(0.0, '#e6f7ff');
  bg.addColorStop(0.28, '#60c4ff');
  bg.addColorStop(0.62, '#1d56d8');
  bg.addColorStop(0.90, '#102d7c');
  bg.addColorStop(1.0, '#091844');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 242, 0, Math.PI * 2);
  ctx.fill();

  // 12 瓣冰青 / 皇家蓝 / 香槟金哥特花瓣彩格
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2;
    const a1 = ((i + 1) / 12) * Math.PI * 2;
    const am = (a0 + a1) * 0.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a0) * 64, cy + Math.sin(a0) * 64);
    ctx.arc(cx, cy, 224, a0, a1);
    ctx.lineTo(cx + Math.cos(a1) * 64, cy + Math.sin(a1) * 64);
    ctx.closePath();
    ctx.fillStyle = i % 3 === 0 ? 'rgba(125, 211, 252, 0.58)'
      : i % 3 === 1 ? 'rgba(37, 99, 235, 0.62)'
      : 'rgba(240, 210, 132, 0.42)';
    ctx.fill();
    ctx.strokeStyle = '#0c1b3a';
    ctx.lineWidth = 5;
    ctx.stroke();

    // 瓣内冰蓝/淡金宝石圆眼
    const px = cx + Math.cos(am) * 168;
    const py = cy + Math.sin(am) * 168;
    const g = ctx.createRadialGradient(px, py, 3, px, py, 24);
    g.addColorStop(0, i % 2 === 0 ? '#fef3c7' : '#e0f7ff');
    g.addColorStop(0.65, i % 2 === 0 ? '#e5c16b' : '#38bdf8');
    g.addColorStop(1, '#12338a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0c1b3a';
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  // 中央香槟金与雪白冰晶圣星
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#f0f9ff';
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 78 : 30;
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: false });
}

/** 定制贴图 ⑦：古典雕花导览读经台提瓦特/枫丹风狮鹫星徽羊皮卷贴图 */
function createGriffinLecternScrollTexture(THREE, tracker, H) {
  const w = 512;
  const h = 352;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');

  // 温润米白羊皮纸与鎏金双边框
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#f8f3e6');
  bg.addColorStop(1, '#ece2cc');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#c89e4c';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // 顶部皇家蓝鎏金提瓦特花体题铭带（零文字）
  ctx.fillStyle = '#1646b8';
  ctx.fillRect(36, 36, w - 72, 62);
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(36, 36, w - 72, 62);
  const cx = w * 0.5;
  if (H && typeof H.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, cx, 67, w - 120, {
      size: 20, color: '#fef3c7', accentColor: '#e5c16b', align: 'center', seed: 1088, density: 0.78, withFlourish: true,
    });
  }

  // 中央几何狮鹫双翼纹饰 + 下方提瓦特花体典故羊皮卷段落
  ctx.strokeStyle = '#c89e4c';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, 142, 28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, 142, 19, 0, Math.PI * 2);
  ctx.stroke();
  [-1, 1].forEach((side) => {
    for (let f = 0; f < 3; f++) {
      ctx.strokeStyle = f === 0 ? '#1658eb' : '#c89e4c';
      ctx.lineWidth = 2.4 - f * 0.4;
      ctx.beginPath();
      ctx.moveTo(cx + side * 30, 136 + f * 8);
      ctx.quadraticCurveTo(cx + side * (72 + f * 12), 124 + f * 10, cx + side * (110 - f * 10), 136 + f * 12);
      ctx.stroke();
    }
  });
  if (H && typeof H.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 56, 184, w - 112, 128, {
      size: 13.5,
      lineHeight: 24,
      lines: 4,
      color: '#1e3358',
      titleColor: '#1646b8',
      accentColor: '#c89e4c',
      seed: 1094,
      withHeader: false,
      withDivider: false,
      withInitialCrest: false,
      withWaxSeal: true,
      sealColor: '#1658eb',
    });
  }

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: false });
}

/** 定制贴图 ⑧：柔和边缘羽化薄雪过渡贴图（彻底替代穿插灯座的孤立扁面团雪堆） */
function createSoftSnowFeatherTexture(THREE, tracker) {
  const sz = 256;
  const cx = 128;
  const cy = 128;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  // 多团有机柔边薄雪叠加，边缘自然羽化为零
  const puffs = [
    [0, 0, 118, 0.72],
    [-34, -14, 78, 0.42],
    [38, 12, 82, 0.44],
    [-12, 30, 74, 0.36],
    [22, -26, 70, 0.34],
  ];
  for (const [ox, oy, rad, op] of puffs) {
    const g = ctx.createRadialGradient(cx + ox, cy + oy, rad * 0.08, cx + ox, cy + oy, rad);
    g.addColorStop(0.0, `rgba(232, 242, 252, ${op})`);
    g.addColorStop(0.55, `rgba(214, 230, 246, ${(op * 0.52).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(200, 222, 244, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx + ox, cy + oy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: false });
}

/** 定制贴图 ⑨：石砖地面暖金光池径向柔羽贴图（服务学院门灯、石柱提灯与广场双头铸铁路灯） */
function createWarmLightPoolTexture(THREE, tracker) {
  const sz = 256;
  const cx = 128;
  const cy = 128;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 124);
  g.addColorStop(0.0, 'rgba(255, 244, 206, 0.96)');
  g.addColorStop(0.24, 'rgba(255, 218, 138, 0.72)');
  g.addColorStop(0.56, 'rgba(248, 178, 86, 0.28)');
  g.addColorStop(0.84, 'rgba(232, 146, 56, 0.06)');
  g.addColorStop(1.0, 'rgba(232, 146, 56, 0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, 124, 0, Math.PI * 2);
  ctx.fill();

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: false });
}

/** 定制贴图 ⑩：三层仪典石阶深缝压角接触 AO 渐变带 */
function createStepCreaseAoTexture(THREE, tracker) {
  const w = 64;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const gy = ctx.createLinearGradient(0, 0, 0, h);
  gy.addColorStop(0.0, 'rgba(12, 22, 42, 0.78)');
  gy.addColorStop(0.26, 'rgba(14, 26, 48, 0.44)');
  gy.addColorStop(0.62, 'rgba(18, 32, 58, 0.14)');
  gy.addColorStop(1.0, 'rgba(18, 32, 58, 0.0)');
  ctx.fillStyle = gy;
  ctx.fillRect(0, 0, w, h);

  ctx.globalCompositeOperation = 'destination-in';
  const gx = ctx.createLinearGradient(0, 0, w, 0);
  gx.addColorStop(0.0, 'rgba(0, 0, 0, 0.0)');
  gx.addColorStop(0.07, 'rgba(0, 0, 0, 0.92)');
  gx.addColorStop(0.5, 'rgba(0, 0, 0, 1.0)');
  gx.addColorStop(0.93, 'rgba(0, 0, 0, 0.92)');
  gx.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = gx;
  ctx.fillRect(0, 0, w, h);

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: false });
}

/* ============================================================================
 * 精细雕塑与核心景观子构建器
 * ============================================================================ */

/** 辅助：沿 3D 样条曲线构建变径放样网格（用于狮鹫优雅渐细 S 形猛禽脖颈，彻底消灭卷纸筒！） */
function createTaperedCurveLoftGeo(THREE, tracker, curve, radiusFn, {
  segs = 20,
  radialSegs = 14,
  scaleX = 1.0,
  scaleZ = 1.0,
} = {}) {
  const frames = curve.computeFrenetFrames(segs, false);
  const cols = radialSegs + 1;
  const rows = segs + 1;
  const positions = new Float32Array(rows * cols * 3);
  const uvs = new Float32Array(rows * cols * 2);
  const indices = [];

  const pt = new THREE.Vector3();
  const n = new THREE.Vector3();
  const b = new THREE.Vector3();

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    curve.getPointAt(t, pt);
    const r = Math.max(0.004, radiusFn(t));
    n.copy(frames.normals[i]);
    b.copy(frames.binormals[i]);

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const ang = u * Math.PI * 2;
      const ca = Math.cos(ang) * scaleX;
      const sa = Math.sin(ang) * scaleZ;
      const idx = i * cols + j;
      positions[idx * 3] = pt.x + (n.x * ca + b.x * sa) * r;
      positions[idx * 3 + 1] = pt.y + (n.y * ca + b.y * sa) * r;
      positions[idx * 3 + 2] = pt.z + (n.z * ca + b.z * sa) * r;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = t;
    }
  }

  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * cols + j;
      const bIdx = a + 1;
      const c = a + cols;
      const d = c + 1;
      indices.push(a, c, bIdx);
      indices.push(bIdx, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/**
 * 辅助：构建博物馆级曲面叠羽雕塑翼壳（ExtrudeGeometry 流畅大翼剪影 + 3D 弧面弯曲形变）
 * 彻底消灭百叶窗雪糕棍缝隙、外露黄棍与翼尖白面饼！
 */
function createCurvedSculptedWingGeo(THREE, tracker, wSide, {
  tier = 'primary',
} = {}) {
  const shape = new THREE.Shape();
  if (tier === 'primary') {
    // 雄伟连续昂扬哥特雕塑主翼廓形（外缘 7 瓣自然波浪叠羽尖端，零缝隙！）
    shape.moveTo(0.0, 0.0);
    shape.bezierCurveTo(0.18, 0.44, 0.46, 0.96, 0.88, 1.38);
    shape.quadraticCurveTo(1.14, 1.56, 1.34, 1.54); // 最高翼冠尖端
    shape.quadraticCurveTo(1.18, 1.32, 1.24, 1.24); // 第 1 羽缺口
    shape.quadraticCurveTo(1.06, 1.06, 1.12, 0.96); // 第 2 羽瓣
    shape.quadraticCurveTo(0.95, 0.80, 0.99, 0.70); // 第 3 羽瓣
    shape.quadraticCurveTo(0.83, 0.56, 0.86, 0.46); // 第 4 羽瓣
    shape.quadraticCurveTo(0.70, 0.34, 0.72, 0.24); // 第 5 羽瓣
    shape.quadraticCurveTo(0.56, 0.14, 0.54, 0.05); // 第 6 羽瓣
    shape.quadraticCurveTo(0.32, -0.06, 0.08, -0.10);
    shape.closePath();
  } else if (tier === 'secondary') {
    // 中层叠羽浮雕翼带（紧贴主翼表面形成深邃博物馆雕像层阶阴影）
    shape.moveTo(0.02, 0.04);
    shape.bezierCurveTo(0.16, 0.40, 0.40, 0.84, 0.78, 1.16);
    shape.quadraticCurveTo(0.92, 1.24, 0.98, 1.14);
    shape.quadraticCurveTo(0.84, 0.92, 0.86, 0.82);
    shape.quadraticCurveTo(0.74, 0.66, 0.74, 0.56);
    shape.quadraticCurveTo(0.62, 0.42, 0.60, 0.32);
    shape.quadraticCurveTo(0.46, 0.18, 0.42, 0.10);
    shape.quadraticCurveTo(0.22, 0.02, 0.02, 0.04);
    shape.closePath();
  } else {
    // 肩部覆羽铠甲曲面（流畅包覆翼根，自然衔接狮鹫肩背）
    shape.moveTo(0.0, 0.06);
    shape.bezierCurveTo(0.14, 0.38, 0.36, 0.74, 0.66, 0.94);
    shape.quadraticCurveTo(0.74, 0.94, 0.66, 0.76);
    shape.quadraticCurveTo(0.54, 0.56, 0.50, 0.44);
    shape.quadraticCurveTo(0.36, 0.24, 0.24, 0.12);
    shape.quadraticCurveTo(0.12, 0.04, 0.0, 0.06);
    shape.closePath();
  }

  const depth = tier === 'primary' ? 0.085 : tier === 'secondary' ? 0.072 : 0.092;
  const bevel = tier === 'primary' ? 0.032 : 0.026;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 3,
    curveSegments: 16,
    steps: 2,
  });
  geo.translate(0, 0, -depth * 0.5);

  // 对网格顶点施加优雅的 3D 翼面拱度与向后掠卷（避免生硬平板，呈现雕塑曲面张力！）
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const xRaw = pos.getX(i); // 0 .. 1.34
    const yRaw = pos.getY(i); // -0.1 .. 1.56
    const zRaw = pos.getZ(i);
    const spanT = Math.max(0, Math.min(1, xRaw / 1.32));
    // 翼面向后方优雅弧卷 + 上端微微内拢抱持皇家剪影（精准收束掠角以防穿透门楼石墩与挂旗）
    const sweepBack = -Math.pow(spanT, 1.35) * 0.36 - Math.max(0, yRaw - 0.5) * 0.08;
    const archCup = Math.sin(spanT * Math.PI) * 0.11;
    const xOut = wSide * (xRaw * 0.86 + Math.sin(spanT * Math.PI) * 0.07);
    pos.setXYZ(i, xOut, yRaw, zRaw + sweepBack + archCup);
  }
  // 镜像侧（wSide < 0）需要翻转三角形绕序以保持正确法线朝外
  if (wSide < 0) {
    const idx = geo.index;
    if (idx) {
      for (let i = 0; i < idx.count; i += 3) {
        const b = idx.getX(i + 1);
        idx.setX(i + 1, idx.getX(i + 2));
        idx.setX(i + 2, b);
      }
      idx.needsUpdate = true;
    } else {
      for (let i = 0; i < pos.count; i += 3) {
        const x1 = pos.getX(i + 1), y1 = pos.getY(i + 1), z1 = pos.getZ(i + 1);
        const x2 = pos.getX(i + 2), y2 = pos.getY(i + 2), z2 = pos.getZ(i + 2);
        pos.setXYZ(i + 1, x2, y2, z2);
        pos.setXYZ(i + 2, x1, y1, z1);
      }
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 共享博物馆级雪瓷大理石狮鹫高精雕塑几何套件（4 尊共享，零卷纸筒/百叶窗/黄棍/白面饼） */
function createGriffinGeoPack(THREE, tracker) {
  // 1. 阶梯雕花八角大理石基座（含凹槽冷蓝阴影腰饰与鎏金线脚）
  const plinthProfile = [
    new THREE.Vector2(0.86, 0.0),
    new THREE.Vector2(0.86, 0.10),
    new THREE.Vector2(0.78, 0.15),
    new THREE.Vector2(0.70, 0.18),
    new THREE.Vector2(0.68, 0.35),
    new THREE.Vector2(0.77, 0.39),
    new THREE.Vector2(0.80, 0.45),
    new THREE.Vector2(0.72, 0.49),
    new THREE.Vector2(0.002, 0.49),
  ];
  const plinthGeo = tracker.geo(new THREE.LatheGeometry(plinthProfile, 8));
  const plinthRecessGeo = tracker.geo(new THREE.CylinderGeometry(0.692, 0.692, 0.145, 8));
  const plinthGoldLoGeo = tracker.geo(new THREE.CylinderGeometry(0.76, 0.73, 0.032, 8));
  const plinthGoldHiGeo = tracker.geo(new THREE.CylinderGeometry(0.80, 0.77, 0.036, 8));
  const plinthEmblemGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 6));
  plinthEmblemGeo.rotateX(Math.PI * 0.5);

  // 2. 饱满英雄比例雄狮躯干与宽阔雕羽胸甲（前胸挺拔饱满、腰腹紧收、臀部浑圆有力）
  const torsoProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.08),
    new THREE.Vector2(0.41, 0.24),
    new THREE.Vector2(0.35, 0.42),
    new THREE.Vector2(0.29, 0.56),
    new THREE.Vector2(0.42, 0.78),
    new THREE.Vector2(0.48, 0.96),
    new THREE.Vector2(0.41, 1.12),
    new THREE.Vector2(0.25, 1.22),
    new THREE.Vector2(0.002, 1.26),
  ];
  const torsoGeo = tracker.geo(new THREE.LatheGeometry(torsoProfile, 20));

  // 饱满挺拔前胸铠甲浮雕（雕塑感宽胸，彻底告别瘦长白鹅身！）
  const chestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.88, 0.30),
    new THREE.Vector3(0, 1.16, 0.42),
    new THREE.Vector3(0, 1.44, 0.34),
    new THREE.Vector3(0, 1.62, 0.22),
  ]);
  const chestGeo = createTaperedCurveLoftGeo(THREE, tracker, chestCurve, (t) => {
    return 0.22 + Math.sin(t * Math.PI) * 0.20 * (1 - t * 0.22);
  }, { segs: 16, radialSegs: 14, scaleX: 1.16, scaleZ: 0.90 });

  // 蹲踞强健后股大腿肌肉（流畅圆润倒角浮雕）
  const thighShape = new THREE.Shape();
  thighShape.moveTo(-0.24, -0.24);
  thighShape.quadraticCurveTo(-0.36, 0.06, -0.18, 0.32);
  thighShape.quadraticCurveTo(0.08, 0.42, 0.26, 0.16);
  thighShape.quadraticCurveTo(0.32, -0.12, 0.12, -0.26);
  thighShape.quadraticCurveTo(-0.08, -0.32, -0.24, -0.24);
  thighShape.closePath();
  const thighGeo = tracker.geo(new THREE.ExtrudeGeometry(thighShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.07,
    bevelSegments: 3,
    curveSegments: 16,
  }));
  thighGeo.translate(0, 0, -0.07);

  const hockCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.66, -0.34),
    new THREE.Vector3(0, 0.56, -0.50),
    new THREE.Vector3(0, 0.51, -0.26),
    new THREE.Vector3(0, 0.50, -0.06),
  ]);
  const hockGeo = createTaperedCurveLoftGeo(THREE, tracker, hockCurve, (t) => 0.095 - t * 0.028, {
    segs: 12,
    radialSegs: 10,
  });

  // 3. 强壮带爪前肢（饱满肩肌 + 渐细前胫 + 抓地狮鹰利爪）
  const forelegCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.34, 0.16),
    new THREE.Vector3(0, 1.04, 0.26),
    new THREE.Vector3(0, 0.72, 0.34),
    new THREE.Vector3(0, 0.52, 0.42),
  ]);
  const forelegGeo = createTaperedCurveLoftGeo(THREE, tracker, forelegCurve, (t) => {
    return 0.165 * (1 - t * 0.48) + Math.sin(t * Math.PI) * 0.022;
  }, { segs: 16, radialSegs: 12, scaleX: 0.92, scaleZ: 1.06 });

  const pawPadGeo = tracker.geo(new THREE.SphereGeometry(0.135, 14, 10));
  const toeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.035, 0.0),
    new THREE.Vector3(0, 0.06, 0.115),
    new THREE.Vector3(0, 0.015, 0.22),
  ]);
  const toeGeo = createTaperedCurveLoftGeo(THREE, tracker, toeCurve, (t) => 0.042 * (1 - t * 0.45), {
    segs: 8,
    radialSegs: 8,
  });
  const clawGeo = tracker.geo(new THREE.ConeGeometry(0.024, 0.095, 8));

  // 4. 雄健渐细 S 形弧颈（粗壮胸领过渡至修长昂扬颈项，彻底告别直卷纸筒！）
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.38, 0.14),
    new THREE.Vector3(0, 1.66, 0.08),
    new THREE.Vector3(0, 1.94, 0.18),
    new THREE.Vector3(0, 2.14, 0.31),
  ]);
  const neckGeo = createTaperedCurveLoftGeo(THREE, tracker, neckCurve, (t) => {
    return 0.31 * (1 - t * 0.50) + Math.sin(t * Math.PI) * 0.025;
  }, { segs: 20, radialSegs: 14, scaleX: 0.92, scaleZ: 1.06 });

  // 颈领与胸甲覆羽鳞片（精致倒角雕花羽片）
  const ruffFeatherShape = new THREE.Shape();
  ruffFeatherShape.moveTo(-0.085, 0.0);
  ruffFeatherShape.quadraticCurveTo(-0.12, 0.18, -0.065, 0.38);
  ruffFeatherShape.quadraticCurveTo(0.0, 0.50, 0.065, 0.38);
  ruffFeatherShape.quadraticCurveTo(0.12, 0.18, 0.085, 0.0);
  ruffFeatherShape.closePath();
  const ruffFeatherGeo = tracker.geo(new THREE.ExtrudeGeometry(ruffFeatherShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  ruffFeatherGeo.translate(0, 0, -0.018);

  // 5. 威严猛禽鹰首（雕塑感收束颅骨 + 锐利眉骨 + 饱满弧形鹰钩金喙 + 后掠狮鹫长耳羽）
  const skullProfile = [
    new THREE.Vector2(0.002, -0.26),
    new THREE.Vector2(0.17, -0.22),
    new THREE.Vector2(0.24, -0.06),
    new THREE.Vector2(0.225, 0.10),
    new THREE.Vector2(0.16, 0.22),
    new THREE.Vector2(0.095, 0.30),
    new THREE.Vector2(0.002, 0.32),
  ];
  const skullGeo = tracker.geo(new THREE.LatheGeometry(skullProfile, 18));
  skullGeo.rotateX(Math.PI * 0.5);

  const browShape = new THREE.Shape();
  browShape.moveTo(-0.015, -0.006);
  browShape.quadraticCurveTo(0.042, 0.026, 0.092, 0.004);
  browShape.quadraticCurveTo(0.045, 0.044, -0.022, 0.024);
  browShape.closePath();
  const browGeo = tracker.geo(new THREE.ExtrudeGeometry(browShape, {
    depth: 0.020,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 8,
  }));
  browGeo.translate(0, 0, -0.010);

  // 喙基平滑过渡蜡膜鼻脊（顺滑衔接颅骨前端与弧形鹰钩金喙，零生硬接缝）
  const beakCereCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.082, 0.142),
    new THREE.Vector3(0, 0.056, 0.238),
    new THREE.Vector3(0, 0.024, 0.326),
  ]);
  const beakCereGeo = createTaperedCurveLoftGeo(
    THREE,
    tracker,
    beakCereCurve,
    (t) => 0.116 * (1 - t * 0.38) + Math.sin(t * Math.PI) * 0.008,
    { segs: 12, radialSegs: 12, scaleX: 0.95, scaleZ: 0.76 }
  );

  // 锐利弧形渐细猛禽鹰钩金喙（createTaperedCurveLoftGeo 从喙基 0.11m 丝滑收尖至 0.012m 锐利钩尖，零扁平鸭嘴铲！）
  const upperBeakCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.026, -0.045),
    new THREE.Vector3(0, 0.036, 0.105),
    new THREE.Vector3(0, -0.012, 0.248),
    new THREE.Vector3(0, -0.132, 0.302),
    new THREE.Vector3(0, -0.194, 0.252),
  ]);
  const upperBeakGeo = createTaperedCurveLoftGeo(
    THREE,
    tracker,
    upperBeakCurve,
    (t) => 0.012 + 0.098 * Math.pow(1 - t, 1.28),
    { segs: 18, radialSegs: 12, scaleX: 0.94, scaleZ: 0.72 }
  );

  const lowerBeakCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.048, -0.035),
    new THREE.Vector3(0, -0.068, 0.088),
    new THREE.Vector3(0, -0.072, 0.205),
  ]);
  const lowerBeakGeo = createTaperedCurveLoftGeo(
    THREE,
    tracker,
    lowerBeakCurve,
    (t) => 0.012 + 0.064 * Math.pow(1 - t, 1.32),
    { segs: 12, radialSegs: 10, scaleX: 0.68, scaleZ: 0.64 }
  );

  const earTuftShape = new THREE.Shape();
  earTuftShape.moveTo(-0.034, 0.0);
  earTuftShape.quadraticCurveTo(-0.052, 0.16, -0.008, 0.34);
  earTuftShape.quadraticCurveTo(0.042, 0.20, 0.036, 0.0);
  earTuftShape.closePath();
  const earTuftGeo = tracker.geo(new THREE.ExtrudeGeometry(earTuftShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  earTuftGeo.translate(0, 0, -0.011);

  // 6. 纹章哥特尖盾（深皇家蓝 + 香槟金浮雕六芒圣星）
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(-0.27, 0.35);
  shieldShape.lineTo(0.27, 0.35);
  shieldShape.lineTo(0.27, 0.05);
  shieldShape.quadraticCurveTo(0.25, -0.22, 0.0, -0.40);
  shieldShape.quadraticCurveTo(-0.25, -0.22, -0.27, 0.05);
  shieldShape.closePath();
  const shieldRimGeo = tracker.geo(new THREE.ExtrudeGeometry(shieldShape, {
    depth: 0.065,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.028,
    bevelSegments: 3,
    curveSegments: 16,
  }));
  shieldRimGeo.translate(0, 0, -0.0325);
  const shieldFaceGeo = tracker.geo(new THREE.ExtrudeGeometry(shieldShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  shieldFaceGeo.translate(0, 0, -0.0275);

  const starShape = new THREE.Shape();
  for (let i = 0; i < 12; i++) {
    const r = i % 2 === 0 ? 0.145 : 0.058;
    const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  starShape.closePath();
  const shieldStarGeo = tracker.geo(new THREE.ExtrudeGeometry(starShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  }));

  // 7. 多层自然叠羽曲面双翼（主翼壳 + 中层次羽浮雕 + 肩部覆羽铠甲 —— 零百叶窗缝隙、零外露黄棍！）
  const wingPrimaryL = createCurvedSculptedWingGeo(THREE, tracker, -1, { tier: 'primary' });
  const wingPrimaryR = createCurvedSculptedWingGeo(THREE, tracker, 1, { tier: 'primary' });
  const wingSecondaryL = createCurvedSculptedWingGeo(THREE, tracker, -1, { tier: 'secondary' });
  const wingSecondaryR = createCurvedSculptedWingGeo(THREE, tracker, 1, { tier: 'secondary' });
  const wingCovertL = createCurvedSculptedWingGeo(THREE, tracker, -1, { tier: 'covert' });
  const wingCovertR = createCurvedSculptedWingGeo(THREE, tracker, 1, { tier: 'covert' });

  // 优雅包裹翼缘前沿的流畅雪瓷翼肩骨脊（与雕像同色大理石，绝非外露黄棍）
  const makeWingRidge = (wSide) => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0.02),
      new THREE.Vector3(wSide * 0.24, 0.44, -0.02),
      new THREE.Vector3(wSide * 0.56, 0.94, -0.18),
      new THREE.Vector3(wSide * 0.96, 1.38, -0.46),
    ]);
    return createTaperedCurveLoftGeo(THREE, tracker, c, (t) => 0.095 * (1 - t * 0.62), {
      segs: 16,
      radialSegs: 10,
    });
  };
  const wingRidgeL = makeWingRidge(-1);
  const wingRidgeR = makeWingRidge(1);

  // 8. 弧卷狮尾 + 火焰尾穗
  const makeTailGeo = (tSide) => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.74, -0.48),
      new THREE.Vector3(tSide * 0.07, 0.56, -0.75),
      new THREE.Vector3(tSide * 0.20, 0.85, -0.84),
      new THREE.Vector3(tSide * 0.25, 1.18, -0.72),
      new THREE.Vector3(tSide * 0.18, 1.34, -0.60),
    ]);
    return createTaperedCurveLoftGeo(THREE, tracker, c, (t) => 0.056 * (1 - t * 0.42), {
      segs: 18,
      radialSegs: 8,
    });
  };
  const tailGeoL = makeTailGeo(-1);
  const tailGeoR = makeTailGeo(1);

  const tailTuftProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.068, 0.04),
    new THREE.Vector2(0.102, 0.11),
    new THREE.Vector2(0.074, 0.19),
    new THREE.Vector2(0.028, 0.26),
    new THREE.Vector2(0.002, 0.31),
  ];
  const tailTuftGeo = tracker.geo(new THREE.LatheGeometry(tailTuftProfile, 12));

  const eyeGeo = tracker.geo(new THREE.SphereGeometry(0.052, 14, 10));
  const eyeSocketGeo = tracker.geo(new THREE.TorusGeometry(0.052, 0.014, 8, 16));
  const snowVeilGeo = tracker.geo(new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52));

  return {
    plinthGeo, plinthRecessGeo, plinthGoldLoGeo, plinthGoldHiGeo, plinthEmblemGeo,
    torsoGeo, chestGeo, thighGeo, hockGeo,
    forelegGeo, pawPadGeo, toeGeo, clawGeo,
    neckCurve, neckGeo, ruffFeatherGeo,
    skullGeo, browGeo, beakCereGeo, upperBeakGeo, lowerBeakGeo, earTuftGeo,
    shieldRimGeo, shieldFaceGeo, shieldStarGeo,
    wingPrimaryL, wingPrimaryR, wingSecondaryL, wingSecondaryR, wingCovertL, wingCovertR, wingRidgeL, wingRidgeR,
    tailGeoL, tailGeoR, tailTuftGeo,
    eyeGeo, eyeSocketGeo, snowVeilGeo,
  };
}

/** 构建博物馆级温润雪瓷大理石狮鹫雕像（冷蓝 AO 立体浮雕 + 自然曲面叠羽双翼 + 零黄棍零翼尖雪饼） */
function buildGriffinStatue(THREE, tracker, mats, side = 1, sharedGeo = null) {
  const G = sharedGeo || createGriffinGeoPack(THREE, tracker);
  const marbleMat = mats.statueMarble || mats.porcelain;
  const aoMat = mats.statueAO || mats.stoneShadow || mats.porcelainWarm;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // 1. 阶梯雕花八角基座 + 淡淡冷蓝凹槽阴影 + 香槟金浮雕线脚
  const plinth = new THREE.Mesh(G.plinthGeo, marbleMat);
  plinth.rotation.y = Math.PI / 8;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  const plinthRecess = new THREE.Mesh(G.plinthRecessGeo, aoMat);
  plinthRecess.rotation.y = Math.PI / 8;
  plinthRecess.position.y = 0.265;
  const plinthGoldLo = new THREE.Mesh(G.plinthGoldLoGeo, mats.goldTrim);
  plinthGoldLo.rotation.y = Math.PI / 8;
  plinthGoldLo.position.y = 0.178;
  const plinthGoldHi = new THREE.Mesh(G.plinthGoldHiGeo, mats.goldTrim);
  plinthGoldHi.rotation.y = Math.PI / 8;
  plinthGoldHi.position.y = 0.378;
  const plinthEmblem = new THREE.Mesh(G.plinthEmblemGeo, mats.goldTrim);
  plinthEmblem.position.set(0, 0.265, 0.68);
  root.add(plinth, plinthRecess, plinthGoldLo, plinthGoldHi, plinthEmblem);

  // 2. 饱满英雄躯干 + 雕塑宽胸甲 + 叠羽披领（双色冷蓝 AO 层次凸显博物馆雕刻感）
  const torso = new THREE.Mesh(G.torsoGeo, marbleMat);
  torso.position.set(0, 0.64, -0.34);
  torso.rotation.x = 0.52;
  torso.scale.set(0.95, 1.0, 1.05);
  torso.castShadow = true;
  torso.receiveShadow = true;
  const chest = new THREE.Mesh(G.chestGeo, marbleMat);
  chest.castShadow = true;
  chest.receiveShadow = true;
  body.add(torso, chest);

  // 胸前两层扇形雕花鹰羽铠领（下层淡冷蓝 AO 烘托上层雪瓷明暗）
  for (let row = 0; row < 2; row++) {
    const count = row === 0 ? 5 : 4;
    for (let k = 0; k < count; k++) {
      const frac = (k / (count - 1)) - 0.5;
      const bib = new THREE.Mesh(G.ruffFeatherGeo, row === 0 ? marbleMat : aoMat);
      bib.scale.set(0.86, 0.78 - row * 0.10, 0.92);
      bib.position.set(
        Math.sin(frac * 1.55) * 0.34,
        1.52 - row * 0.17 - Math.abs(frac) * 0.06,
        0.37 - Math.abs(frac) * 0.15 + row * 0.03
      );
      bib.rotation.set(Math.PI + 0.34, frac * 1.32, 0);
      body.add(bib);
    }
  }

  // 强健后股与伏地狮爪
  [-1, 1].forEach((s) => {
    const thigh = new THREE.Mesh(G.thighGeo, marbleMat);
    thigh.position.set(s * 0.32, 0.74, -0.22);
    thigh.rotation.set(0.16, Math.PI * 0.5, s * 0.08);
    thigh.castShadow = true;
    const hock = new THREE.Mesh(G.hockGeo, aoMat);
    hock.position.set(s * 0.32, 0, 0);
    const hindPad = new THREE.Mesh(G.pawPadGeo, marbleMat);
    hindPad.scale.set(0.96, 0.56, 1.24);
    hindPad.position.set(s * 0.32, 0.50, -0.08);
    body.add(thigh, hock, hindPad);
    for (let t = -1; t <= 1; t++) {
      const hToe = new THREE.Mesh(G.toeGeo, marbleMat);
      hToe.scale.setScalar(0.84);
      hToe.position.set(s * 0.32 + t * 0.056, 0.485, -0.02);
      hToe.rotation.y = t * 0.24;
      body.add(hToe);
    }
  });

  // 3. 雄健带爪前肢 + 前爪护持的皇家蓝金哥特尖盾
  [-1, 1].forEach((s) => {
    const leg = new THREE.Mesh(G.forelegGeo, marbleMat);
    leg.position.set(s * 0.265, 0, 0);
    leg.castShadow = true;
    leg.receiveShadow = true;

    const paw = new THREE.Mesh(G.pawPadGeo, marbleMat);
    paw.scale.set(1.02, 0.60, 1.24);
    paw.position.set(s * 0.265, 0.515, 0.43);
    body.add(leg, paw);

    for (let t = -1; t <= 1; t++) {
      const toe = new THREE.Mesh(G.toeGeo, marbleMat);
      toe.position.set(s * 0.265 + t * 0.06, 0.49, 0.46);
      toe.rotation.y = t * 0.34;
      const claw = new THREE.Mesh(G.clawGeo, mats.goldTrim);
      claw.position.set(s * 0.265 + t * 0.118, 0.50, 0.66 - Math.abs(t) * 0.025);
      claw.rotation.set(Math.PI * 0.64, t * 0.34, 0);
      body.add(toe, claw);
    }
  });

  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(0, 0.89, 0.52);
  shieldGroup.rotation.x = -0.08;
  const shieldRim = new THREE.Mesh(G.shieldRimGeo, mats.goldTrim);
  shieldRim.scale.set(1.07, 1.07, 1.0);
  const shieldFace = new THREE.Mesh(G.shieldFaceGeo, mats.royalBlue);
  shieldFace.position.z = 0.024;
  const shieldStar = new THREE.Mesh(G.shieldStarGeo, mats.goldTrim);
  shieldStar.position.set(0, 0.03, 0.056);
  shieldGroup.add(shieldRim, shieldFace, shieldStar);
  body.add(shieldGroup);

  // 4. 渐细雄健 S 形弧颈 + 颈背叠羽鬃 + 威严猛禽鹰首 + 弧形鹰钩金喙
  const neck = new THREE.Mesh(G.neckGeo, marbleMat);
  neck.castShadow = true;
  neck.receiveShadow = true;
  body.add(neck);

  for (let m = 0; m < 5; m++) {
    const t = 0.80 - m * 0.15;
    const pt = G.neckCurve ? G.neckCurve.getPoint(t) : null;
    const neckRBack = (0.31 * (1 - t * 0.50) + Math.sin(t * Math.PI) * 0.025) * 1.06;
    const mane = new THREE.Mesh(G.earTuftGeo, m % 2 === 0 ? marbleMat : aoMat);
    mane.scale.set(0.68, 0.66 - m * 0.03, 0.72);
    const mz = pt ? (pt.z - neckRBack + 0.015) : (-0.10 - m * 0.02);
    const my = pt ? pt.y : (2.04 - m * 0.14);
    mane.position.set(0, my, mz);
    mane.rotation.set(-2.18 - m * 0.08, 0, 0);
    body.add(mane);
  }

  // 威严猛禽鹰首组（微向广场中轴回望 + 颅骨外表面锐利金瞳 + 后掠贴颅王者鹰鬃，零五叉菠萝头！）
  const headGroup = new THREE.Group();
  headGroup.name = 'griffin_head';
  headGroup.position.set(0, 2.18, 0.32);
  headGroup.rotation.y = side * -0.14;
  body.add(headGroup);

  const head = new THREE.Mesh(G.skullGeo, marbleMat);
  head.scale.set(0.92, 0.94, 1.08);
  head.castShadow = true;
  const beakCere = new THREE.Mesh(G.beakCereGeo, marbleMat);
  beakCere.name = 'griffin_beak_cere';
  const upperBeak = new THREE.Mesh(G.upperBeakGeo, mats.goldTrim);
  upperBeak.name = 'griffin_upper_beak';
  upperBeak.position.set(0, -0.01, 0.20);
  const lowerBeak = new THREE.Mesh(G.lowerBeakGeo, mats.goldTrim);
  lowerBeak.name = 'griffin_lower_beak';
  lowerBeak.position.set(0, -0.025, 0.19);
  headGroup.add(head, beakCere, upperBeak, lowerBeak);

  const eyeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffea94,
    emissive: new THREE.Color(0xf5b82e),
    emissiveIntensity: 0.72,
    roughness: 0.16,
    metalness: 0.62,
  }));
  [-1, 1].forEach((es) => {
    const brow = new THREE.Mesh(G.browGeo, aoMat);
    brow.position.set(es * 0.148, 0.068, 0.138);
    brow.rotation.set(0.10, es * 1.02 + (es < 0 ? Math.PI : 0), -es * 0.12);
    const socket = new THREE.Mesh(G.eyeSocketGeo, aoMat);
    socket.position.set(es * 0.178, 0.020, 0.132);
    socket.rotation.y = es * 1.12;
    const eye = new THREE.Mesh(G.eyeGeo, eyeMat);
    eye.name = es < 0 ? 'griffin_eye_L' : 'griffin_eye_R';
    // 对应躯干空间 (x = ±0.185, y = 2.20, z = 0.455)，清晰露出颅骨表面！
    eye.position.set(es * 0.185, 0.020, 0.135);
    const ear = new THREE.Mesh(G.earTuftGeo, marbleMat);
    ear.scale.set(0.62, 0.68, 0.68);
    ear.position.set(es * 0.112, 0.072, -0.075);
    ear.rotation.set(-0.96, es * -0.18, es * 0.14);
    headGroup.add(brow, socket, eye, ear);
  });

  // 3 片紧密贴颅后掠的王者鹰冠鬃羽（流线型汇入颈鬃，绝不竖刺！）
  for (let c = 0; c < 3; c++) {
    const crest = new THREE.Mesh(G.earTuftGeo, c === 1 ? aoMat : marbleMat);
    crest.scale.set(0.66 - c * 0.06, 0.68 - c * 0.06, 0.68);
    crest.position.set(0, 0.115 - c * 0.055, -0.04 - c * 0.105);
    crest.rotation.set(-1.48 - c * 0.10, 0, 0);
    headGroup.add(crest);
  }

  // 5. 弧卷狮尾 + 雕花火焰尾穗
  const tailSide = side >= 0 ? 1 : -1;
  const tail = new THREE.Mesh(tailSide < 0 ? G.tailGeoL : G.tailGeoR, marbleMat);
  const tailTuft = new THREE.Mesh(G.tailTuftGeo, aoMat);
  tailTuft.position.set(tailSide * 0.18, 1.32, -0.60);
  tailTuft.rotation.set(0.55, 0, tailSide * 0.42);
  body.add(tail, tailTuft);

  // 6. 博物馆级多层自然叠羽曲面双翼（主翼 + 冷蓝 AO 次羽层 + 雪瓷肩甲覆羽，零外露黄棍、零百叶窗缝隙！）
  const wings = [];
  [-1, 1].forEach((wSide) => {
    const wingGroup = new THREE.Group();
    wingGroup.position.set(wSide * 0.26, 1.36, -0.06);

    const primaryMesh = new THREE.Mesh(wSide < 0 ? G.wingPrimaryL : G.wingPrimaryR, marbleMat);
    primaryMesh.castShadow = true;
    primaryMesh.receiveShadow = true;

    const secondaryMesh = new THREE.Mesh(wSide < 0 ? G.wingSecondaryL : G.wingSecondaryR, aoMat);
    secondaryMesh.position.set(wSide * 0.015, 0.02, 0.055);
    secondaryMesh.castShadow = true;

    const covertMesh = new THREE.Mesh(wSide < 0 ? G.wingCovertL : G.wingCovertR, marbleMat);
    covertMesh.position.set(wSide * 0.02, 0.04, 0.115);

    const ridgeMesh = new THREE.Mesh(wSide < 0 ? G.wingRidgeL : G.wingRidgeR, marbleMat);
    ridgeMesh.position.set(wSide * 0.01, 0.02, 0.04);
    ridgeMesh.castShadow = true;

    wingGroup.add(primaryMesh, secondaryMesh, covertMesh, ridgeMesh);
    body.add(wingGroup);
    wings.push({ group: wingGroup, side: wSide });
  });

  // 7. 贴合底座与肩背的极薄柔和微雪层（彻底删除翼尖扁白面饼！保留 [E] 抖雪交互联动）
  const snowCaps = new THREE.Group();
  const subtleFrostSpots = [
    [0, 1.46, -0.26, 0.24, 0.045, 0.28],
    [-0.46, 0.495, -0.28, 0.22, 0.036, 0.20],
    [0.46, 0.495, -0.28, 0.22, 0.036, 0.20],
  ];
  subtleFrostSpots.forEach(([sx, sy, sz, rx, ry, rz]) => {
    const veil = new THREE.Mesh(G.snowVeilGeo, mats.snowDrift);
    veil.scale.set(rx, ry, rz);
    veil.position.set(sx, sy, sz);
    snowCaps.add(veil);
  });
  body.add(snowCaps);

  root.rotation.y = side * -0.18;

  return { root, body, wings, snowCaps, eyeMat };
}

/* ============================================================================
 * 法国高哥特皇家学院建筑精雕构建套件（Sainte-Chapelle / Octopath II 标杆）
 * ============================================================================ */

/** 构建真正 3D 深凹尖拱哥特窗（实心倒角石窗框 + 中挺 + 花窗环饰 + 斜坡滴水窗台，零平面贴纸） */
function buildGothicWindowBay(THREE, tracker, mats, {
  width = 1.72,
  height = 3.4,
  depth = 0.34,
  paired = true,
  glassMat = mats.warmWindow,
  hoodGold = false,
} = {}) {
  const g = new THREE.Group();
  const hw = width * 0.5;
  const frameW = Math.max(0.16, width * 0.12);
  const ohw = hw + frameW;
  const springY = height * 0.68;
  const innerRise = height - springY;
  const outerApexY = height + frameW * 1.38;
  const outerRise = outerApexY - springY;

  // 外层倒角尖拱石窗框（ExtrudeGeometry U 型尖拱闭合轮廓）
  const frameShape = new THREE.Shape();
  frameShape.moveTo(-ohw, 0);
  frameShape.lineTo(-ohw, springY);
  frameShape.quadraticCurveTo(-ohw, springY + outerRise * 0.64, 0, outerApexY);
  frameShape.quadraticCurveTo(ohw, springY + outerRise * 0.64, ohw, springY);
  frameShape.lineTo(ohw, 0);
  frameShape.lineTo(hw, 0);
  frameShape.lineTo(hw, springY);
  frameShape.quadraticCurveTo(hw, springY + innerRise * 0.64, 0, height);
  frameShape.quadraticCurveTo(-hw, springY + innerRise * 0.64, -hw, springY);
  frameShape.lineTo(-hw, 0);
  frameShape.closePath();

  const frameGeo = tracker.geo(new THREE.ExtrudeGeometry(frameShape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  const frameMesh = new THREE.Mesh(frameGeo, mats.porcelainQuoin || mats.porcelain);
  frameMesh.position.z = -0.02;
  g.add(frameMesh);

  // 内凹暗石侧壁衬背（严格退至彩绘花窗玻璃 z=0.08 之后，绝不反突遮挡玻璃）
  const revealDepth = Math.min(0.06, depth * 0.20);
  const revealGeo = tracker.geo(new THREE.BoxGeometry(width + 0.04, springY, revealDepth));
  const revealBack = new THREE.Mesh(revealGeo, mats.stoneShadow || mats.porcelainWarm);
  revealBack.position.set(0, springY * 0.5, 0.02);
  g.add(revealBack);

  // 严格匹配尖拱轮廓的凹陷彩绘花窗玻璃（零多余矩形切角）
  const glassShape = new THREE.Shape();
  glassShape.moveTo(-hw, 0);
  glassShape.lineTo(-hw, springY);
  glassShape.quadraticCurveTo(-hw, springY + innerRise * 0.64, 0, height);
  glassShape.quadraticCurveTo(hw, springY + innerRise * 0.64, hw, springY);
  glassShape.lineTo(hw, 0);
  glassShape.closePath();
  const glassGeo = tracker.geo(new THREE.ShapeGeometry(glassShape, 14));
  const uv = glassGeo.attributes.uv;
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (uv.getX(i) + hw) / Math.max(0.1, width), uv.getY(i) / Math.max(0.1, height));
    }
    uv.needsUpdate = true;
  }
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.position.z = 0.08;
  g.add(glassMesh);

  // 3D 石雕中挺、横棂与拱顶四叶花窗环（双联花窗核心工艺）
  const stoneTrimMat = mats.porcelainQuoin || mats.porcelain;
  const barZ = 0.16;
  if (paired) {
    const mullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, springY + innerRise * 0.36, 0.16)), stoneTrimMat);
    mullion.position.set(0, (springY + innerRise * 0.36) * 0.5, barZ);
    g.add(mullion);

    // 双联子尖拱左右弧肋
    [-1, 1].forEach((s) => {
      const subCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, springY * 0.94, barZ),
        new THREE.Vector3(s * hw * 0.45, springY + innerRise * 0.38, barZ),
        new THREE.Vector3(s * hw * 0.96, springY * 0.94, barZ)
      );
      const subRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(subCurve, 8, 0.036, 6, false)), stoneTrimMat);
      g.add(subRib);
    });

    // 尖拱顶石雕圆花饰（oculus）
    const oculusR = Math.min(hw * 0.36, innerRise * 0.30);
    const oculus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(oculusR, 0.042, 8, 16)), stoneTrimMat);
    oculus.position.set(0, springY + innerRise * 0.48, barZ + 0.01);
    g.add(oculus);
  } else {
    const leadV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, height * 0.92, 0.10)), stoneTrimMat);
    leadV.position.set(0, height * 0.46, barZ);
    g.add(leadV);
  }

  // 水平石横棂（transom）
  const transom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, 0.085, 0.14)), stoneTrimMat);
  transom.position.set(0, springY * 0.52, barZ);
  g.add(transom);

  // 斜坡挑出石窗台（splayed drip sill + 双雕花托石）
  const sillBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + frameW * 2.8, 0.16, depth + 0.24)), stoneTrimMat);
  sillBase.position.set(0, -0.07, (depth + 0.16) * 0.5);
  const sillSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + frameW * 2.6, 0.08, depth + 0.20)), mats.porcelain);
  sillSlope.position.set(0, 0.03, (depth + 0.14) * 0.5);
  sillSlope.rotation.x = 0.22;
  g.add(sillBase, sillSlope);

  [-hw - frameW * 0.4, hw + frameW * 0.4].forEach((cx) => {
    const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.22, depth * 0.72)), stoneTrimMat);
    corbel.position.set(cx, -0.22, depth * 0.35);
    g.add(corbel);
  });

  // 拱顶金饰小尖苞（主礼堂 / 钟塔 / 东翼二层荣光点缀）
  if (hoodGold) {
    const apexFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.12, 0)), mats.goldTrim);
    apexFinial.scale.set(0.85, 1.6, 0.85);
    apexFinial.position.set(0, outerApexY + 0.16, depth * 0.58);
    g.add(apexFinial);
  }

  return g;
}

/** 构建法国哥特石雕小尖塔（Pinnacle，用于扶壁柱顶、山墙角、钟楼护栏） */
function buildGothicPinnacle(THREE, tracker, mats, { scale = 1.0, height = 2.0 } = {}) {
  const g = new THREE.Group();
  const stone = mats.porcelainQuoin || mats.porcelain;
  const shaftH = height * 0.42;
  const spireH = height * 0.58;

  const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46 * scale, 0.18 * scale, 0.46 * scale)), stone);
  base.position.y = 0.09 * scale;
  const shaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36 * scale, shaftH, 0.36 * scale)), mats.porcelain);
  shaft.position.y = 0.18 * scale + shaftH * 0.5;
  const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44 * scale, 0.12 * scale, 0.44 * scale)), mats.goldTrim);
  collar.position.y = 0.18 * scale + shaftH;
  const spire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24 * scale, spireH, 4)), stone);
  spire.rotation.y = Math.PI * 0.25;
  spire.position.y = 0.22 * scale + shaftH + spireH * 0.5;
  const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.10 * scale, 0)), mats.goldTrim);
  finial.scale.set(0.75, 1.6, 0.75);
  finial.position.y = 0.24 * scale + shaftH + spireH + 0.08 * scale;
  g.add(base, shaft, collar, spire, finial);
  return g;
}

/** 构建多层退台哥特扶壁柱（Stepped Gothic Buttress + 斜面滴水披水 + 可选顶小尖塔） */
function buildGothicButtress(THREE, tracker, mats, {
  width = 0.68,
  depth = 0.85,
  height = 9.4,
  tiers = 2,
  withPinnacle = true,
  pinnacleScale = 0.88,
} = {}) {
  const g = new THREE.Group();
  const stone = mats.porcelainQuoin || mats.porcelain;
  const tierH = height / tiers;

  for (let i = 0; i < tiers; i++) {
    const frac = i / tiers;
    const d = depth * (1 - frac * 0.34);
    const w = width * (1 - frac * 0.12);
    const seg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, tierH, d)), stone);
    seg.position.set(0, i * tierH + tierH * 0.5, d * 0.5);
    g.add(seg);

    // 退台斜坡滴水帽石（weathering cap）
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.12, 0.16, d + 0.14)), mats.porcelain);
    cap.position.set(0, (i + 1) * tierH, d * 0.52);
    cap.rotation.x = 0.24;
    g.add(cap);
  }

  if (withPinnacle) {
    const topD = depth * (1 - ((tiers - 1) / tiers) * 0.34);
    const pin = buildGothicPinnacle(THREE, tracker, mats, { scale: pinnacleScale, height: 1.85 * pinnacleScale });
    pin.position.set(0, height + 0.05, topD * 0.5);
    g.add(pin);
  }
  return g;
}

/** 构建法式高哥特弧形收束石板瓦尖塔顶（>=32 段哑光鱼鳞石板瓦，零反光雪糕筒塑料感） */
function buildFlaredGothicSpire(THREE, tracker, mats, {
  radius = 1.8,
  height = 6.2,
  sides = 36,
  withFinial = true,
  finialHeight = 1.6,
} = {}) {
  const g = new THREE.Group();
  const radialSegs = Math.max(32, sides);
  const profile = [
    new THREE.Vector2(radius * 1.12, 0.0),
    new THREE.Vector2(radius * 0.90, height * 0.11),
    new THREE.Vector2(radius * 0.68, height * 0.30),
    new THREE.Vector2(radius * 0.45, height * 0.54),
    new THREE.Vector2(radius * 0.23, height * 0.78),
    new THREE.Vector2(0.05, height * 0.95),
    new THREE.Vector2(0.015, height),
  ];
  const spireGeo = tracker.geo(new THREE.LatheGeometry(profile, radialSegs));
  const uv = spireGeo.attributes.uv;
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * 2.2, uv.getY(i) * 1.8);
    }
    uv.needsUpdate = true;
  }
  const spire = new THREE.Mesh(spireGeo, mats.royalRoof);
  g.add(spire);

  // 塔顶鎏金束环
  const collar = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(radius * 0.21, 0.055, 10, radialSegs)),
    mats.goldTrim
  );
  collar.rotation.x = Math.PI * 0.5;
  collar.position.y = height * 0.80;
  g.add(collar);

  if (withFinial) {
    const mast = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.058, finialHeight, 10)), mats.iron);
    mast.position.y = height + finialHeight * 0.48;
    const orb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.16, 16, 12)), mats.goldTrim);
    orb.position.y = height + finialHeight * 0.35;
    const star = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.42, 12)), mats.goldTrim);
    star.position.y = height + finialHeight + 0.12;
    const crossBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.055, 0.055)), mats.goldTrim);
    crossBar.position.y = height + finialHeight * 0.72;
    g.add(mast, orb, star, crossBar);
  }
  return g;
}

/** 构建法式哥特石雕老虎窗（Lucarne Dormer：尖山墙 + 双迷你小尖塔 + 凹陷花窗 + 穿插斜坡瓦顶） */
function buildGothicDormer(THREE, tracker, mats, { scale = 1.0 } = {}) {
  const g = new THREE.Group();
  const stone = mats.porcelainQuoin || mats.porcelain;

  // 窗台与两侧石腮墙
  const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 0.18, 0.82)), stone);
  sill.position.set(0, 0.09, 0.05);
  const bodyBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 1.72, 1.65)), mats.porcelainWarm);
  bodyBox.position.set(0, 1.02, -0.78);
  g.add(sill, bodyBox);

  // 正面深凹尖拱花窗
  const win = buildGothicWindowBay(THREE, tracker, mats, {
    width: 0.96,
    height: 1.58,
    depth: 0.22,
    paired: true,
    glassMat: mats.warmWindow,
    hoodGold: false,
  });
  win.position.set(0, 0.18, 0.04);
  g.add(win);

  // 陡峭哥特尖山墙楣饰（ExtrudeGeometry）
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-0.92, 0);
  gableShape.lineTo(0, 1.38);
  gableShape.lineTo(0.92, 0);
  gableShape.closePath();
  const gableGeo = tracker.geo(new THREE.ExtrudeGeometry(gableShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
  }));
  const gable = new THREE.Mesh(gableGeo, stone);
  gable.position.set(0, 1.82, -0.02);
  g.add(gable);

  // 山墙内嵌鎏金三叶徽饰 + 顶部鎏金尖顶针
  const badge = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), mats.goldTrim);
  badge.scale.set(1, 1, 0.35);
  badge.position.set(0, 2.34, 0.28);
  const finial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.08, 0.62, 6)), mats.goldTrim);
  finial.position.set(0, 3.48, 0.12);
  g.add(badge, finial);

  // 两侧迷你哥特小尖塔
  [-0.84, 0.84].forEach((px) => {
    const miniPin = buildGothicPinnacle(THREE, tracker, mats, { scale: 0.44, height: 1.25 });
    miniPin.position.set(px, 1.72, 0.08);
    g.add(miniPin);
  });

  // 后延双坡石板瓦老虎窗屋顶（自然插入主屋面）
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-0.96, 0);
  roofShape.lineTo(0, 1.34);
  roofShape.lineTo(0.96, 0);
  roofShape.closePath();
  const dormerRoofGeo = tracker.geo(new THREE.ExtrudeGeometry(roofShape, {
    depth: 2.15,
    bevelEnabled: false,
  }));
  const dormerRoof = new THREE.Mesh(dormerRoofGeo, mats.royalRoof);
  dormerRoof.position.set(0, 1.84, -2.14);
  g.add(dormerRoof);

  g.scale.setScalar(scale);
  return g;
}

/** 改建 1：正统法国高哥特学院东翼教学楼（彻底清除横放三棱锥屋顶，完整曼萨德双坡瓦顶+隅石+腰线+双联花窗+老虎窗+侧塔） */
function buildEastWingBuilding(THREE, tracker, mats) {
  const eastWing = new THREE.Group();
  eastWing.position.set(18.4, 0, -22.2);

  const W = 14.2;
  const D = 6.8;
  const wallH = 9.4;
  const stoneQuoin = mats.porcelainQuoin || mats.porcelain;

  // 1. 粗琢花岗石基座与斜面勒脚
  const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(W + 0.7, 1.05, D + 0.6)), mats.stoneShadow || mats.porcelainWarm);
  plinth.position.y = 0.525;
  const waterTable = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(W + 0.9, 0.18, D + 0.8)), stoneQuoin);
  waterTable.position.y = 1.12;
  eastWing.add(plinth, waterTable);

  // 2. 双层哥特方石主墙体
  const wallBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(W, wallH - 1.15, D)), mats.porcelainWarm);
  wallBody.position.y = 1.15 + (wallH - 1.15) * 0.5;
  eastWing.add(wallBody);

  // 3. 四角交错浅浮雕石材隅石（Quoins：紧贴壁面精致浅出 0.05m，杜绝厚重凸出大砖块）
  const quoinGeoLongX = tracker.geo(new THREE.BoxGeometry(0.56, 0.44, 0.32));
  const quoinGeoLongZ = tracker.geo(new THREE.BoxGeometry(0.32, 0.44, 0.56));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    for (let row = 0; row < 12; row++) {
      const qGeo = row % 2 === 0 ? quoinGeoLongX : quoinGeoLongZ;
      const q = new THREE.Mesh(qGeo, stoneQuoin);
      const qx = sx * (W * 0.5 - (row % 2 === 0 ? 0.23 : 0.11));
      const qz = sz * (D * 0.5 - (row % 2 === 0 ? 0.11 : 0.23));
      q.position.set(qx, 1.48 + row * 0.64, qz);
      eastWing.add(q);
    }
  });

  // 4. 层间腰线（Stringcourse）与多层挑檐檐口（Cornice）+ 15 枚挑檐椽头托石
  const midBelt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(W + 0.52, 0.28, D + 0.52)), stoneQuoin);
  midBelt.position.y = 4.92;
  const midBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(W + 0.36, 0.18, D + 0.36)), mats.royalBlue);
  midBlue.position.y = 4.68;
  const midGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(W + 0.60, 0.08, D + 0.60)), mats.goldTrim);
  midGold.position.y = 5.08;

  const topFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(W + 0.42, 0.26, D + 0.42)), stoneQuoin);
  topFrieze.position.y = wallH - 0.16;
  const eavesCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(W + 0.96, 0.24, D + 0.98)), mats.porcelain);
  eavesCornice.position.y = wallH + 0.12;
  const eavesGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(W + 1.04, 0.08, D + 1.04)), mats.goldTrim);
  eavesGold.position.y = wallH + 0.26;
  eastWing.add(midBelt, midBlue, midGold, topFrieze, eavesCornice, eavesGold);

  const rafterTailGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.22, 0.48));
  for (let r = -7; r <= 7; r++) {
    const tail = new THREE.Mesh(rafterTailGeo, stoneQuoin);
    tail.position.set(r * 0.96, wallH - 0.06, D * 0.5 + 0.26);
    eastWing.add(tail);
  }

  // 5. 正立面 6 道阶梯哥特扶壁柱（划出 5 间庄重哥特开间）
  const bayEdges = [-6.8, -4.1, -1.38, 1.38, 4.1, 6.8];
  bayEdges.forEach((bx) => {
    const bt = buildGothicButtress(THREE, tracker, mats, {
      width: 0.52,
      depth: 0.62,
      height: wallH - 0.1,
      tiers: 2,
      withPinnacle: true,
      pinnacleScale: 0.76,
    });
    bt.position.set(bx, 0, D * 0.5);
    eastWing.add(bt);
  });

  // 6. 双层共 10 扇深凹 3D 尖拱双联花窗（底层 5 扇 + 二层 5 扇带石中挺与斜坡窗台）
  const bayCenters = [-5.45, -2.74, 0, 2.74, 5.45];
  bayCenters.forEach((wx, idx) => {
    const lowWin = buildGothicWindowBay(THREE, tracker, mats, {
      width: 1.44,
      height: 2.55,
      depth: 0.26,
      paired: false,
      glassMat: mats.warmWindow,
      hoodGold: false,
    });
    lowWin.position.set(wx, 1.65, D * 0.5);
    eastWing.add(lowWin);

    const hiWin = buildGothicWindowBay(THREE, tracker, mats, {
      width: 1.68,
      height: 3.35,
      depth: 0.30,
      paired: true,
      glassMat: idx === 2 ? mats.coolWindow : mats.warmWindow,
      hoodGold: true,
    });
    hiWin.position.set(wx, 5.42, D * 0.5);
    eastWing.add(hiWin);
  });

  // 7. 正统法国曼萨德双坡石板瓦屋顶（ExtrudeGeometry 山墙断面 + 精准瓦片 UV 映射）
  const roofBaseY = wallH + 0.24;
  const roofHalfZ = D * 0.5 + 0.62; // 4.02m 挑檐
  const curbHalfZ = D * 0.5 - 0.65; // 2.75m 折坡线
  const curbH = 2.55;
  const ridgeH = 4.65;

  const mansardShape = new THREE.Shape();
  mansardShape.moveTo(-roofHalfZ, 0);
  mansardShape.lineTo(-curbHalfZ, curbH);
  mansardShape.lineTo(0, ridgeH);
  mansardShape.lineTo(curbHalfZ, curbH);
  mansardShape.lineTo(roofHalfZ, 0);
  mansardShape.closePath();

  const roofLen = W + 0.72;
  const roofGeo = tracker.geo(new THREE.ExtrudeGeometry(mansardShape, {
    depth: roofLen,
    bevelEnabled: false,
  }));
  roofGeo.translate(0, 0, -roofLen * 0.5);
  // 重排 UV 使石板瓦沿檐口横向排列、沿斜坡竖向垂落
  const rUv = roofGeo.attributes.uv;
  if (rUv) {
    for (let i = 0; i < rUv.count; i++) {
      const u = rUv.getX(i);
      const v = rUv.getY(i);
      rUv.setXY(i, v * 0.14, u * 0.17);
    }
    rUv.needsUpdate = true;
  }
  const roofMesh = new THREE.Mesh(roofGeo, mats.royalRoof);
  roofMesh.rotation.y = Math.PI * 0.5;
  roofMesh.position.y = roofBaseY;
  eastWing.add(roofMesh);

  // 左右实心石砌山墙端壁（ExtrudeGeometry 略缩石墙 + 挑出石压顶山墙边）
  const gableWallShape = new THREE.Shape();
  gableWallShape.moveTo(-(D * 0.5 + 0.08), 0);
  gableWallShape.lineTo(-(curbHalfZ - 0.08), curbH - 0.05);
  gableWallShape.lineTo(0, ridgeH - 0.08);
  gableWallShape.lineTo(curbHalfZ - 0.08, curbH - 0.05);
  gableWallShape.lineTo(D * 0.5 + 0.08, 0);
  gableWallShape.closePath();
  const gableEndGeo = tracker.geo(new THREE.ExtrudeGeometry(gableWallShape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  }));
  gableEndGeo.translate(0, 0, -0.21);
  [-1, 1].forEach((gs) => {
    const gWall = new THREE.Mesh(gableEndGeo, stoneQuoin);
    gWall.rotation.y = Math.PI * 0.5;
    gWall.position.set(gs * (W * 0.5 - 0.05), roofBaseY, 0);
    eastWing.add(gWall);
  });

  // 曼萨德折坡鎏金线脚 + 檐口轻覆积雪带
  const curbRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(roofLen + 0.08, 0.14, curbHalfZ * 2 + 0.14)), mats.goldTrim);
  curbRail.position.y = roofBaseY + curbH;
  const eavesSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(roofLen, 0.16, 0.42)), mats.snowDrift);
  eavesSnow.position.set(0, roofBaseY + 0.14, roofHalfZ - 0.15);
  eavesSnow.rotation.x = 0.45;
  const curbSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(roofLen - 0.4, 0.14, 0.34)), mats.snowDrift);
  curbSnow.position.set(0, roofBaseY + curbH + 0.1, curbHalfZ - 0.05);
  curbSnow.rotation.x = 0.36;
  eastWing.add(curbRail, eavesSnow, curbSnow);

  // 8. 屋脊石雕与鎏金脊饰（Ridge Cresting + 13 枚百合花脊尖 + 两端宏伟脊顶饰）
  const ridgeY = roofBaseY + ridgeH;
  const ridgeBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(roofLen, 0.24, 0.24)), stoneQuoin);
  ridgeBeam.position.y = ridgeY + 0.06;
  const ridgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(roofLen + 0.1, 0.10, 0.12)), mats.goldTrim);
  ridgeGold.position.y = ridgeY + 0.22;
  eastWing.add(ridgeBeam, ridgeGold);

  const crestSpikeGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  for (let k = -6; k <= 6; k++) {
    const spike = new THREE.Mesh(crestSpikeGeo, mats.goldTrim);
    spike.scale.set(0.65, 2.2, 0.65);
    spike.position.set(k * 1.08, ridgeY + 0.42, 0);
    eastWing.add(spike);
  }
  [-W * 0.5, W * 0.5].forEach((fx) => {
    const endFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.12, 1.35, 6)), mats.goldTrim);
    endFinial.position.set(fx, ridgeY + 0.85, 0);
    eastWing.add(endFinial);
  });

  // 9. 2 座精雕法式哥特石质老虎窗（Dormers，镶嵌于前坡屋面 x = ±2.74）
  [-2.74, 2.74].forEach((dx) => {
    const dormer = buildGothicDormer(THREE, tracker, mats, { scale: 1.06 });
    dormer.position.set(dx, roofBaseY - 0.06, D * 0.5 + 0.12);
    eastWing.add(dormer);
  });

  // 10. 东端八角高哥特尖顶侧塔（Corner Stair Turret + 弧形收束石板瓦尖顶 + 廊檐）
  const turret = new THREE.Group();
  turret.position.set(W * 0.5 - 0.55, 0, 0.85);
  const tBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.75, 1.98, 1.4, 8)), mats.stoneShadow || mats.porcelainWarm);
  tBase.position.y = 0.7;
  const tShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.52, 1.66, 11.4, 8)), mats.porcelain);
  tShaft.position.y = 7.1;
  turret.add(tBase, tShaft);

  // 八角塔角壁柱与双层鎏金腰环
  const tRibGeo = tracker.geo(new THREE.BoxGeometry(0.18, 11.2, 0.18));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rib = new THREE.Mesh(tRibGeo, stoneQuoin);
    rib.position.set(Math.cos(a) * 1.56, 7.1, Math.sin(a) * 1.56);
    rib.rotation.y = -a;
    turret.add(rib);
  }
  [5.0, 9.4, 12.6].forEach((ry, ri) => {
    const ring = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(1.66 + ri * 0.08, 1.62 + ri * 0.04, 0.24, 8)),
      ri === 2 ? stoneQuoin : mats.goldTrim
    );
    ring.position.y = ry;
    turret.add(ring);
  });

  // 侧塔挑檐灯笼廊与 3 层窄高哥特花窗
  const tCornice = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.92, 1.62, 0.65, 8)), stoneQuoin);
  tCornice.position.y = 13.05;
  const tBlueBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.88, 1.88, 0.22, 8)), mats.royalBlue);
  tBlueBand.position.y = 13.42;
  turret.add(tCornice, tBlueBand);

  [3.0, 6.4, 10.1].forEach((wy) => {
    const slit = buildGothicWindowBay(THREE, tracker, mats, {
      width: 0.64,
      height: 1.75,
      depth: 0.20,
      paired: false,
      glassMat: mats.warmWindow,
      hoodGold: false,
    });
    slit.position.set(0, wy, 1.48);
    turret.add(slit);
  });

  // 圆锥塔底简洁阶梯檐口线脚 + 香槟金檐环（严密遮合平灰底盘）
  const tEaveBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.14, 1.94, 0.20, 36)), stoneQuoin);
  tEaveBase.position.y = 13.46;
  const tEaveLip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.20, 2.15, 0.10, 36)), mats.porcelain);
  tEaveLip.position.y = 13.56;
  const tEaveGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.18, 0.048, 8, 36)), mats.goldTrim);
  tEaveGold.rotation.x = Math.PI * 0.5;
  tEaveGold.position.y = 13.57;
  turret.add(tEaveBase, tEaveLip, tEaveGold);

  const tSpire = buildFlaredGothicSpire(THREE, tracker, mats, {
    radius: 1.92,
    height: 6.1,
    sides: 36,
    withFinial: true,
    finialHeight: 1.55,
  });
  tSpire.position.y = 13.52;
  turret.add(tSpire);
  eastWing.add(turret);

  return eastWing;
}

/** 改建 3A：升级远景皇家星穹大礼堂（立体扶壁柱+小尖塔+真3D尖拱窗+圣礼拜堂式山墙玫瑰花窗+肋拱金顶） */
function buildRoyalAuditorium(THREE, tracker, worldTex, mats) {
  const audHall = new THREE.Group();
  audHall.position.set(0, 0, -25);
  const stoneQuoin = mats.porcelainQuoin || mats.porcelain;

  // 阶梯台基与主体大殿
  const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(20.4, 1.25, 10.8)), mats.stoneShadow || mats.porcelainWarm);
  plinth.position.y = 0.625;
  const audBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(19.6, 9.6, 10.0)), mats.porcelainWarm);
  audBody.position.y = 1.25 + 4.8;
  audHall.add(plinth, audBody);

  // 多层水平腰线与挑檐檐口 + 19 枚齿饰托石
  const midCourse = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(20.1, 0.30, 10.5)), stoneQuoin);
  midCourse.position.y = 5.35;
  const corniceA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(20.3, 0.34, 10.7)), stoneQuoin);
  corniceA.position.y = 10.75;
  const corniceBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(20.1, 0.24, 10.5)), mats.royalBlue);
  corniceBlue.position.y = 10.42;
  const corniceGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(20.5, 0.12, 10.9)), mats.goldTrim);
  corniceGold.position.y = 10.96;
  audHall.add(midCourse, corniceA, corniceBlue, corniceGold);

  const corbelGeo = tracker.geo(new THREE.BoxGeometry(0.20, 0.26, 0.52));
  for (let i = -9; i <= 9; i++) {
    const c = new THREE.Mesh(corbelGeo, stoneQuoin);
    c.position.set(i * 1.04, 10.52, 5.18);
    audHall.add(c);
  }

  // 6 道退台哥特扶壁柱与檐顶雕花小尖塔（夹抱 5 扇宏伟尖拱高窗）
  [-8.0, -4.8, -1.6, 1.6, 4.8, 8.0].forEach((bx) => {
    const buttress = buildGothicButtress(THREE, tracker, mats, {
      width: 0.64,
      depth: 0.86,
      height: 10.85,
      tiers: 2,
      withPinnacle: true,
      pinnacleScale: 0.96,
    });
    buttress.position.set(bx, 0, 5.0);
    audHall.add(buttress);
  });

  // 5 扇真 3D 深凹哥特双联尖拱高窗（中央圣星蓝冷光 + 两侧暖金烛光）
  for (let w = -2; w <= 2; w++) {
    const winBay = buildGothicWindowBay(THREE, tracker, mats, {
      width: w === 0 ? 2.15 : 1.92,
      height: w === 0 ? 6.1 : 5.45,
      depth: 0.38,
      paired: true,
      glassMat: w === 0 ? mats.coolWindow : mats.warmWindow,
      hoodGold: true,
    });
    winBay.position.set(w * 3.2, 2.55, 5.0);
    audHall.add(winBay);
  }

  // 圣礼拜堂式中央陡峭哥特山墙前殿（ExtrudeGeometry 山墙屋面 + 3D 发光玫瑰花窗）
  const gableW = 10.4;
  const gableH = 5.4;
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-gableW * 0.5, 0);
  gableShape.lineTo(0, gableH);
  gableShape.lineTo(gableW * 0.5, 0);
  gableShape.closePath();

  const gableRoofGeo = tracker.geo(new THREE.ExtrudeGeometry(gableShape, {
    depth: 5.2,
    bevelEnabled: false,
  }));
  const gableRoof = new THREE.Mesh(gableRoofGeo, mats.royalRoof);
  gableRoof.position.set(0, 10.92, -0.1);
  audHall.add(gableRoof);

  const frontGableGeo = tracker.geo(new THREE.ExtrudeGeometry(gableShape, {
    depth: 0.45,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 2,
  }));
  const frontGable = new THREE.Mesh(frontGableGeo, stoneQuoin);
  frontGable.position.set(0, 10.92, 4.92);
  audHall.add(frontGable);

  // 山墙斜边鎏金装饰线与顶十字圣星尖饰
  [-1, 1].forEach((gs) => {
    const slopeLen = Math.hypot(gableW * 0.5, gableH);
    const rake = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(slopeLen + 0.25, 0.16, 0.28)), mats.goldTrim);
    rake.position.set(gs * gableW * 0.25, 10.92 + gableH * 0.5 + 0.08, 5.32);
    rake.rotation.z = -gs * Math.atan2(gableH, gableW * 0.5);
    audHall.add(rake);
  });
  const gableFinial = buildGothicPinnacle(THREE, tracker, mats, { scale: 0.72, height: 1.9 });
  gableFinial.position.set(0, 10.92 + gableH - 0.1, 5.18);
  audHall.add(gableFinial);

  // 正立面宏伟 3D 镶框阿斯拉校色玫瑰花窗（纯冰青 + 皇家蓝 + 香槟金，绝无红紫马赛克）
  const roseTex = createAsraRoseWindowTexture(THREE, tracker);
  const roseMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(roseTex ? { map: roseTex, emissiveMap: roseTex } : { color: 0x60a5fa }),
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.72,
    roughness: 0.22,
    metalness: 0.10,
  }));
  const roseRadius = 1.68;
  const roseGroup = new THREE.Group();
  roseGroup.position.set(0, 12.88, 5.42);
  const roseGlass = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(roseRadius, 32)), roseMat);
  const roseStoneRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(roseRadius + 0.14, 0.18, 10, 32)), stoneQuoin);
  const roseGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(roseRadius + 0.02, 0.065, 8, 32)), mats.goldTrim);
  roseGoldRim.position.z = 0.08;
  const roseHub = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.055, 8, 16)), stoneQuoin);
  roseHub.position.z = 0.07;
  roseGroup.add(roseGlass, roseStoneRim, roseGoldRim, roseHub);

  const roseSpokeGeo = tracker.geo(new THREE.BoxGeometry(0.06, roseRadius * 2, 0.08));
  for (let s = 0; s < 4; s++) {
    const spoke = new THREE.Mesh(roseSpokeGeo, stoneQuoin);
    spoke.rotation.z = (s / 4) * Math.PI;
    spoke.position.z = 0.06;
    roseGroup.add(spoke);
  }
  audHall.add(roseGroup);

  // 皇家柱廊穹顶鼓座（12 根雕花小柱 + 肋拱穹顶 + 八角采光亭金尖顶）
  const domeGroup = new THREE.Group();
  domeGroup.position.set(0, 10.9, -1.2);
  const drumCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(4.15, 4.45, 3.4, 16)), mats.porcelain);
  drumCore.position.y = 1.7;
  const drumCornice = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(4.58, 4.35, 0.36, 16)), stoneQuoin);
  drumCornice.position.y = 3.45;
  const drumGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(4.52, 0.09, 8, 28)), mats.goldTrim);
  drumGold.rotation.x = Math.PI * 0.5;
  drumGold.position.y = 3.62;
  domeGroup.add(drumCore, drumCornice, drumGold);

  const drumColGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.16, 3.1, 8));
  const drumWinGeo = tracker.geo(new THREE.PlaneGeometry(0.75, 1.65));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const col = new THREE.Mesh(drumColGeo, stoneQuoin);
    col.position.set(Math.cos(a) * 4.42, 1.7, Math.sin(a) * 4.42);
    domeGroup.add(col);
    const wa = a + Math.PI / 12;
    const dw = new THREE.Mesh(drumWinGeo, mats.warmWindow);
    dw.position.set(Math.cos(wa) * 4.28, 1.75, Math.sin(wa) * 4.28);
    dw.rotation.y = Math.PI * 0.5 - wa;
    domeGroup.add(dw);
  }

  const audDome = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(4.32, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.54)),
    mats.royalRoof
  );
  audDome.position.y = 3.55;
  domeGroup.add(audDome);

  // 穹顶 12 道鎏金肋骨弧线
  const ribArcGeo = tracker.geo(new THREE.TorusGeometry(4.36, 0.065, 8, 28, Math.PI * 0.52));
  for (let i = 0; i < 12; i++) {
    const rib = new THREE.Mesh(ribArcGeo, mats.goldTrim);
    rib.position.y = 3.55;
    rib.rotation.y = (i / 12) * Math.PI * 2;
    domeGroup.add(rib);
  }

  // 穹顶八角采光亭（Cupola Lantern）与高段哑光石板尖顶
  const lanternBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.22, 1.38, 0.35, 16)), stoneQuoin);
  lanternBase.position.y = 7.72;
  const lanternCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.86, 0.86, 1.55, 16)), mats.coolWindow);
  lanternCore.position.y = 8.62;
  const lanternCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.32, 1.25, 36)), mats.royalRoof);
  lanternCap.position.y = 10.02;
  const lanternSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24, 2.5, 16)), mats.goldTrim);
  lanternSpire.position.y = 11.75;
  domeGroup.add(lanternBase, lanternCore, lanternCap, lanternSpire);
  const lColGeo = tracker.geo(new THREE.CylinderGeometry(0.08, 0.09, 1.55, 8));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const lc = new THREE.Mesh(lColGeo, stoneQuoin);
    lc.position.set(Math.cos(a) * 1.12, 8.62, Math.sin(a) * 1.12);
    domeGroup.add(lc);
  }
  audHall.add(domeGroup);

  // 两侧翼八角精雕尖塔（36 段哑光鱼鳞瓦高尖顶）
  const turretRibGeo = tracker.geo(new THREE.BoxGeometry(0.18, 12.6, 0.18));
  [-9.9, 9.9].forEach((tx) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0, 2.1);
    const tPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.68, 1.88, 1.3, 8)), mats.stoneShadow || mats.porcelainWarm);
    tPlinth.position.y = 0.65;
    const turret = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.42, 1.56, 11.6, 8)), mats.porcelain);
    turret.position.y = 7.1;
    const tBeltA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.60, 1.58, 0.24, 8)), mats.goldTrim);
    tBeltA.position.y = 5.4;
    const tBeltB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.74, 1.52, 0.56, 8)), stoneQuoin);
    tBeltB.position.y = 12.9;
    tGroup.add(tPlinth, turret, tBeltA, tBeltB);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const rib = new THREE.Mesh(turretRibGeo, stoneQuoin);
      rib.position.set(Math.cos(a) * 1.48, 7.1, Math.sin(a) * 1.48);
      rib.rotation.y = -a;
      tGroup.add(rib);
    }

    [3.1, 7.2].forEach((wy) => {
      const slit = buildGothicWindowBay(THREE, tracker, mats, {
        width: 0.62,
        height: 2.15,
        depth: 0.20,
        paired: false,
        glassMat: mats.warmWindow,
      });
      slit.position.set(0, wy, 1.40);
      tGroup.add(slit);
    });

    const tEaveRing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.94, 1.74, 0.18, 36)), stoneQuoin);
    tEaveRing.position.y = 13.10;
    const tEaveGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.95, 0.042, 8, 36)), mats.goldTrim);
    tEaveGold.rotation.x = Math.PI * 0.5;
    tEaveGold.position.y = 13.19;
    tGroup.add(tEaveRing, tEaveGold);

    const tSpire = buildFlaredGothicSpire(THREE, tracker, mats, {
      radius: 1.72,
      height: 5.8,
      sides: 36,
      withFinial: true,
      finialHeight: 1.45,
    });
    tSpire.position.y = 13.15;
    tGroup.add(tSpire);
    audHall.add(tGroup);
  });

  return { group: audHall, roseMat };
}

/** 改建 3B：阿斯拉标志性学院主钟塔（横向内收至 x=-12.8、表盘 y=13.0，完整避开左上角 UI 遮挡 + 36 段哑光鱼鳞瓦高尖顶） */
function buildMainClockTower(THREE, tracker, worldTex, mats) {
  const clockTower = new THREE.Group();
  clockTower.position.set(-12.8, 0, -27.5);
  const stoneQuoin = mats.porcelainQuoin || mats.porcelain;

  // 1. 宽厚阶梯台基与塔身
  const ctPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.6, 1.75, 6.6)), mats.stoneShadow || mats.porcelainWarm);
  ctPlinth.position.y = 0.875;
  const ctWaterTable = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.8, 0.22, 6.8)), stoneQuoin);
  ctWaterTable.position.y = 1.85;
  const ctBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.5, 14.5, 5.5)), mats.porcelainWarm);
  ctBase.position.y = 1.85 + 7.25;
  clockTower.add(ctPlinth, ctWaterTable, ctBase);

  // 2. 四转角三阶退台哥特扶壁柱 + 钟楼观景台四角大尖塔
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const corner = new THREE.Group();
    const t1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.10, 5.6, 1.10)), stoneQuoin);
    t1.position.set(sx * 2.80, 2.8, sz * 2.80);
    const cap1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 0.20, 1.22)), mats.porcelain);
    cap1.position.set(sx * 2.80, 5.68, sz * 2.80);

    const t2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.90, 4.9, 0.90)), stoneQuoin);
    t2.position.set(sx * 2.76, 8.2, sz * 2.76);
    const cap2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.18, 1.02)), mats.porcelain);
    cap2.position.set(sx * 2.76, 10.72, sz * 2.76);

    const t3 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 5.4, 0.76)), stoneQuoin);
    t3.position.set(sx * 2.72, 13.5, sz * 2.72);
    corner.add(t1, cap1, t2, cap2, t3);

    const cornerPin = buildGothicPinnacle(THREE, tracker, mats, { scale: 1.0, height: 2.75 });
    cornerPin.position.set(sx * 2.76, 16.55, sz * 2.76);
    corner.add(cornerPin);
    clockTower.add(corner);
  });

  // 3. 三层腰线与挑出托石檐口
  [5.6, 10.65, 16.30].forEach((by, bi) => {
    const extra = bi === 2 ? 0.92 : 0.44;
    const belt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.5 + extra, bi === 2 ? 0.40 : 0.26, 5.5 + extra)), stoneQuoin);
    belt.position.y = by;
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.5 + extra + 0.14, 0.12, 5.5 + extra + 0.14)), mats.goldTrim);
    goldBand.position.y = by + (bi === 2 ? 0.24 : 0.16);
    clockTower.add(belt, goldBand);
  });
  const ctCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.28, 0.46));
  for (let i = -3; i <= 3; i++) {
    const cb = new THREE.Mesh(ctCorbelGeo, stoneQuoin);
    cb.position.set(i * 0.75, 15.98, 2.88);
    clockTower.add(cb);
  }

  // 4. 塔身正立面两层深凹 3D 哥特尖拱花窗
  [-1.06, 1.06].forEach((wx) => {
    const lowLancet = buildGothicWindowBay(THREE, tracker, mats, {
      width: 0.94,
      height: 2.65,
      depth: 0.28,
      paired: false,
      glassMat: mats.warmWindow,
    });
    lowLancet.position.set(wx, 2.35, 2.75);
    clockTower.add(lowLancet);
  });
  const midLancet = buildGothicWindowBay(THREE, tracker, mats, {
    width: 2.15,
    height: 3.45,
    depth: 0.34,
    paired: true,
    glassMat: mats.coolWindow,
    hoodGold: true,
  });
  midLancet.position.set(0, 6.25, 2.75);
  clockTower.add(midLancet);

  // 5. 皇家发光大钟盘（y = 13.0，100% 完整避开左上角 UI 遮挡！）+ 鎏金钟罩 + 精雕指针
  const dialY = 13.0;
  const dialTex = worldTex.clockFace();
  const dialMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: dialTex,
    emissiveMap: dialTex,
    emissive: new THREE.Color(0xfff0c4),
    emissiveIntensity: 0.52,
    roughness: 0.28,
  }));
  const dialStoneSurround = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.34, 0.22, 12, 36)), stoneQuoin);
  dialStoneSurround.position.set(0, dialY, 2.78);
  const dialDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.12, 36)), dialMat);
  dialDisc.position.set(0, dialY, 2.82);
  const dialRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.18, 0.14, 12, 36)), mats.goldTrim);
  dialRim.position.set(0, dialY, 2.84);
  clockTower.add(dialStoneSurround, dialDisc, dialRim);

  const bossGeo = tracker.geo(new THREE.SphereGeometry(0.10, 10, 8));
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    const boss = new THREE.Mesh(bossGeo, mats.goldTrim);
    boss.scale.setScalar(h % 3 === 0 ? 1.25 : 0.85);
    boss.position.set(Math.cos(a) * 2.18, dialY + Math.sin(a) * 2.18, 2.98);
    clockTower.add(boss);
  }
  const clockHoodShape = new THREE.Shape();
  clockHoodShape.moveTo(-2.40, 0);
  clockHoodShape.lineTo(0, 1.98);
  clockHoodShape.lineTo(2.40, 0);
  clockHoodShape.lineTo(2.10, 0);
  clockHoodShape.lineTo(0, 1.66);
  clockHoodShape.lineTo(-2.10, 0);
  clockHoodShape.closePath();
  const clockHoodGeo = tracker.geo(new THREE.ExtrudeGeometry(clockHoodShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  }));
  const clockHood = new THREE.Mesh(clockHoodGeo, mats.goldTrim);
  clockHood.position.set(0, dialY + 1.12, 2.68);
  clockTower.add(clockHood);

  const hourHandPivot = new THREE.Group();
  hourHandPivot.position.set(0, dialY, 2.91);
  const hourShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 1.10, 0.055)), mats.iron);
  hourShaft.position.y = 0.44;
  const hourTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.36, 4)), mats.goldTrim);
  hourTip.position.y = 1.10;
  const hourCounter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.035, 6, 12)), mats.goldTrim);
  hourCounter.position.y = -0.22;
  hourHandPivot.add(hourShaft, hourTip, hourCounter);

  const minHandPivot = new THREE.Group();
  minHandPivot.position.set(0, dialY, 2.97);
  const minShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 1.60, 0.05)), mats.iron);
  minShaft.position.y = 0.66;
  const minTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.10, 0.32, 4)), mats.goldTrim);
  minTip.position.y = 1.58;
  const minCounter = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.10, 10, 8)), mats.goldTrim);
  minCounter.position.y = -0.26;
  const centerBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.18, 12, 10)), mats.goldTrim);
  centerBoss.scale.set(1, 1, 0.5);
  minHandPivot.add(minShaft, minTip, minCounter, centerBoss);
  clockTower.add(hourHandPivot, minHandPivot);

  // 6. 透空拱廊式高哥特钟楼层（y = 16.5..21.3，正面内缩留出敞开钟室与贯通钟轭横梁，零切穿彩窗、零悬空！）
  const belfryCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.35, 4.5, 3.00)), mats.stoneShadow || mats.porcelainWarm);
  belfryCore.position.set(0, 18.75, -0.175);
  clockTower.add(belfryCore);

  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 4.7, 0.84)), mats.porcelain);
    pier.position.set(sx * 1.98, 18.85, sz * 1.98);
    clockTower.add(pier);
  });
  for (let sideIdx = 0; sideIdx < 4; sideIdx++) {
    const face = new THREE.Group();
    face.rotation.y = sideIdx * Math.PI * 0.5;
    const isFrontBelfry = sideIdx === 0;
    const bWin = buildGothicWindowBay(THREE, tracker, mats, {
      width: 2.30,
      height: 3.75,
      depth: isFrontBelfry ? 0.24 : 0.38,
      paired: true,
      glassMat: isFrontBelfry ? mats.warmWindow : mats.stoneShadow || mats.warmWindow,
      hoodGold: isFrontBelfry,
    });
    // 正面暖光彩窗退贴内缩钟室背壁 z=1.36，前方敞开钟拱内悬垂青铜大钟，彻底杜绝大钟切穿彩窗！
    bWin.position.set(0, 16.8, isFrontBelfry ? 1.36 : 2.12);
    face.add(bWin);
    clockTower.add(face);
  }

  // 缩窄青铜大钟径（maxR = 0.36m）并置于钟拱净空 z = 2.02（z ∈ [1.66, 2.38]，距背窗最前缘 1.60 净距 +6cm，收于柱廊前缘 2.40 以内）
  const bellProfile = [
    new THREE.Vector2(0.002, 0.84),
    new THREE.Vector2(0.15, 0.78),
    new THREE.Vector2(0.20, 0.50),
    new THREE.Vector2(0.26, 0.24),
    new THREE.Vector2(0.34, 0.06),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.30, 0.0),
  ];
  const bell = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bellProfile, 18)), mats.goldTrim);
  bell.position.set(0, 18.42, 2.02);
  // 贯通左右石柱的承重钟梁 + 锻铁钟轭架与顶吊环（两端实嵌入 ±1.56 石柱，彻底消除悬空大钟！）
  const bellCrossBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.40, 0.22, 0.24)), mats.darkWood);
  bellCrossBeam.position.set(0, 19.44, 2.02);
  const bellYoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.16, 0.20)), mats.iron);
  bellYoke.position.set(0, 19.30, 2.02);
  const bellHanger = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.068, 0.18, 10)), mats.iron);
  bellHanger.position.set(0, 19.24, 2.02);
  [-0.36, 0.36].forEach((bx) => {
    const yokeStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.26, 0.26)), mats.iron);
    yokeStrap.position.set(bx, 19.38, 2.02);
    clockTower.add(yokeStrap);
  });
  clockTower.add(bell, bellCrossBeam, bellYoke, bellHanger);

  const belfryCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.55, 0.40, 5.55)), stoneQuoin);
  belfryCornice.position.y = 21.35;
  const belfryGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.72, 0.14, 5.72)), mats.goldTrim);
  belfryGold.position.y = 21.60;
  clockTower.add(belfryCornice, belfryGold);

  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const topPin = buildGothicPinnacle(THREE, tracker, mats, { scale: 0.76, height: 2.3 });
    topPin.position.set(sx * 2.40, 21.65, sz * 2.40);
    clockTower.add(topPin);
  });

  // 7. 法式高耸 36 段哑光鱼鳞石板瓦钟塔尖顶 + 四面屋脊小老虎窗
  const ctSpire = buildFlaredGothicSpire(THREE, tracker, mats, {
    radius: 3.02,
    height: 8.8,
    sides: 36,
    withFinial: true,
    finialHeight: 2.0,
  });
  ctSpire.position.y = 21.65;
  clockTower.add(ctSpire);

  for (let i = 0; i < 4; i++) {
    const luc = buildGothicDormer(THREE, tracker, mats, { scale: 0.70 });
    const a = i * Math.PI * 0.5;
    luc.position.set(Math.sin(a) * 1.92, 21.75, Math.cos(a) * 1.92);
    luc.rotation.y = a;
    clockTower.add(luc);
  }

  return { group: clockTower, hourHandPivot, minHandPivot, dialMat };
}

/** 改建 3C：升级右侧连廊拱门（簇柱双柱+立体哥特拱券块+纹章拱心石+三跨渐暗深邃回廊与暖灯，零深蓝平板堵死！） */
function buildCloisterPortalArch(THREE, tracker, worldTex, mats) {
  const cloisterPortalArch = new THREE.Group();
  cloisterPortalArch.position.set(19.6, 0, 0.2);
  cloisterPortalArch.rotation.y = -Math.PI * 0.5;
  const stoneQuoin = mats.porcelainQuoin || mats.porcelain;

  // 1. 左右簇柱（Compound Clustered Piers：中心方石核 + 4 根附壁细柱 + 雕花柱头与束环）
  // 注意：前端位于 local z <= +0.56，完全让开 local z = +0.75 处的双面蓝金学院挂旗！
  const shaftGeo = tracker.geo(new THREE.CylinderGeometry(0.135, 0.145, 3.85, 10));
  const bandGeo = tracker.geo(new THREE.TorusGeometry(0.155, 0.032, 6, 12));
  const capProfile = [
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.17, 0.12),
    new THREE.Vector2(0.24, 0.28),
    new THREE.Vector2(0.26, 0.36),
  ];
  const capGeo = tracker.geo(new THREE.LatheGeometry(capProfile, 10));

  [-1.88, 1.88].forEach((px) => {
    const pier = new THREE.Group();
    pier.position.set(px, 0, 0);

    const plinthA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.30, 1.12)), mats.stoneShadow || mats.porcelainWarm);
    plinthA.position.y = 0.15;
    plinthA.receiveShadow = true;
    const plinthB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.26, 0.96)), stoneQuoin);
    plinthB.position.y = 0.43;
    const core = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 3.92, 0.78)), mats.porcelain);
    core.position.y = 2.52;
    core.castShadow = true;
    core.receiveShadow = true;
    pier.add(plinthA, plinthB, core);

    // 4 根附壁簇柱（双柱簇列）
    [[-0.36, 0.36], [0.36, 0.36], [-0.36, -0.36], [0.36, -0.36]].forEach(([cx, cz]) => {
      const col = new THREE.Mesh(shaftGeo, stoneQuoin);
      col.position.set(cx, 2.48, cz);
      col.castShadow = true;
      const baseRing = new THREE.Mesh(bandGeo, mats.goldTrim);
      baseRing.rotation.x = Math.PI * 0.5;
      baseRing.position.set(cx, 0.62, cz);
      const midRing = new THREE.Mesh(bandGeo, mats.goldTrim);
      midRing.rotation.x = Math.PI * 0.5;
      midRing.position.set(cx, 2.42, cz);
      const cap = new THREE.Mesh(capGeo, mats.porcelain);
      cap.position.set(cx, 4.24, cz);
      pier.add(col, baseRing, midRing, cap);
    });

    // 柱头多层金饰挑檐（Impost）
    const abacusA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.20, 1.10)), stoneQuoin);
    abacusA.position.y = 4.66;
    const abacusGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.10, 1.16)), mats.goldTrim);
    abacusGold.position.y = 4.80;
    pier.add(abacusA, abacusGold);

    // 柱顶两侧哥特小尖塔
    const pierPin = buildGothicPinnacle(THREE, tracker, mats, { scale: 0.78, height: 2.35 });
    pierPin.position.set(px > 0 ? 0.18 : -0.18, 6.18, 0.08);
    pier.add(pierPin);

    cloisterPortalArch.add(pier);
  });

  // 2. 真立体哥特尖拱主框架（ExtrudeGeometry）+ 13 枚立体交替石拱券块（Voussoirs）+ 纹章拱心石（Keystone）
  const innerHW = 1.48;
  const outerHW = 2.26;
  const springY = 4.72;
  const innerApexY = 6.55;
  const outerApexY = 7.36;
  const innerRise = innerApexY - springY;
  const outerRise = outerApexY - springY;

  const archShape = new THREE.Shape();
  archShape.moveTo(-outerHW, springY);
  archShape.quadraticCurveTo(-outerHW, springY + outerRise * 0.64, 0, outerApexY);
  archShape.quadraticCurveTo(outerHW, springY + outerRise * 0.64, outerHW, springY);
  archShape.lineTo(innerHW, springY);
  archShape.quadraticCurveTo(innerHW, springY + innerRise * 0.64, 0, innerApexY);
  archShape.quadraticCurveTo(-innerHW, springY + innerRise * 0.64, -innerHW, springY);
  archShape.closePath();

  const mainArchGeo = tracker.geo(new THREE.ExtrudeGeometry(archShape, {
    depth: 0.88,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.045,
    bevelSegments: 2,
    curveSegments: 20,
  }));
  mainArchGeo.translate(0, 0, -0.44);
  const mainArch = new THREE.Mesh(mainArchGeo, mats.porcelain);
  mainArch.castShadow = true;
  cloisterPortalArch.add(mainArch);

  // 12 枚立体交错哥特石拱券块（Voussoirs，沿左右尖拱二次贝塞尔曲线精准切线排布）
  const vGeoA = tracker.geo(new THREE.BoxGeometry(0.46, 0.36, 1.02));
  const vGeoB = tracker.geo(new THREE.BoxGeometry(0.52, 0.34, 1.08));
  [-1, 1].forEach((side) => {
    const p0 = new THREE.Vector2(side * (innerHW + 0.34), springY + 0.08);
    const p1 = new THREE.Vector2(side * (innerHW + 0.36), springY + (innerRise + 0.35) * 0.64);
    const p2 = new THREE.Vector2(0, innerApexY + 0.42);
    const qCurve = new THREE.QuadraticBezierCurve(p0, p1, p2);
    for (let k = 0; k < 6; k++) {
      const t = (k + 0.48) / 6.35;
      const pos = qCurve.getPoint(t);
      const tan = qCurve.getTangent(t);
      const vMesh = new THREE.Mesh(k % 2 === 0 ? vGeoA : vGeoB, k % 2 === 0 ? stoneQuoin : mats.porcelain);
      vMesh.position.set(pos.x, pos.y, 0.02);
      vMesh.rotation.z = Math.atan2(tan.y, tan.x);
      cloisterPortalArch.add(vMesh);
    }
  });

  // 拱顶中央立体纹章拱心石（Sculpted Heraldic Keystone）
  const keystoneGroup = new THREE.Group();
  keystoneGroup.position.set(0, innerApexY + 0.38, 0.06);
  const ksBlock = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.24, 0.88, 6)), stoneQuoin);
  ksBlock.scale.set(1.0, 1.0, 1.48);
  const ksShield = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.44, 0.10)), mats.royalBlue);
  ksShield.position.set(0, 0.02, 0.50);
  const ksGoldRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.50, 0.07)), mats.goldTrim);
  ksGoldRim.position.set(0, 0.02, 0.47);
  const ksStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), mats.goldTrim);
  ksStar.scale.set(1, 1.2, 0.4);
  ksStar.position.set(0, 0.04, 0.56);
  keystoneGroup.add(ksBlock, ksGoldRim, ksShield, ksStar);
  cloisterPortalArch.add(keystoneGroup);

  // 拱门上方陡峭哥特石雕山墙（Pediment + 镂空三叶花饰 + 顶鎏金圣尖）
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-2.48, 6.25);
  pedShape.lineTo(0, 9.35);
  pedShape.lineTo(2.48, 6.25);
  pedShape.lineTo(2.14, 6.25);
  pedShape.lineTo(0, 8.85);
  pedShape.lineTo(-2.14, 6.25);
  pedShape.closePath();
  const pedTrimGeo = tracker.geo(new THREE.ExtrudeGeometry(pedShape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
  }));
  pedTrimGeo.translate(0, 0, -0.24);
  const pedTrim = new THREE.Mesh(pedTrimGeo, stoneQuoin);
  pedTrim.position.z = 0.22;
  const pedTympanumShape = new THREE.Shape();
  pedTympanumShape.moveTo(-2.22, 6.28);
  pedTympanumShape.lineTo(0, 9.02);
  pedTympanumShape.lineTo(2.22, 6.28);
  pedTympanumShape.closePath();
  const pedTympGeo = tracker.geo(new THREE.ExtrudeGeometry(pedTympanumShape, { depth: 0.32, bevelEnabled: false }));
  pedTympGeo.translate(0, 0, -0.16);
  const pedTymp = new THREE.Mesh(pedTympGeo, mats.porcelainWarm);
  pedTymp.position.z = 0.04;
  const pedRose = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.38, 0.07, 8, 18)), mats.goldTrim);
  pedRose.position.set(0, 7.72, 0.28);
  const pedGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.20, 0)), mats.iceCrystal);
  pedGem.scale.set(1, 1, 0.45);
  pedGem.position.set(0, 7.72, 0.28);
  const pedFinial = buildGothicPinnacle(THREE, tracker, mats, { scale: 0.56, height: 1.45 });
  pedFinial.position.set(0, 9.25, 0.16);
  cloisterPortalArch.add(pedTymp, pedTrim, pedRose, pedGem, pedFinial);

  // 3. 深邃三跨哥特尖拱回廊进深（z = 0 至 -10.8m：渐暗拱圈 + 石砌地面 + 侧花窗 + 垂吊暖灯火）
  const corridorLen = 10.8;

  // 延伸连廊石板地面与皇家迎宾地毯引道
  const cFloor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.3, 0.10, corridorLen + 0.8)), mats.porcelainWarm);
  cFloor.position.set(0, 0.01, -corridorLen * 0.5 + 0.2);
  cFloor.receiveShadow = true;
  const cRunner = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.75, corridorLen)), mats.royalBlue);
  cRunner.rotation.x = -Math.PI * 0.5;
  cRunner.position.set(0, 0.07, -corridorLen * 0.5 - 0.1);
  cloisterPortalArch.add(cFloor, cRunner);

  // 连廊双坡石板瓦屋顶（覆盖整个深邃回廊，完全取代粗糙四角锥顶！）
  const cRoofShape = new THREE.Shape();
  cRoofShape.moveTo(-2.62, 6.22);
  cRoofShape.lineTo(0, 9.28);
  cRoofShape.lineTo(2.62, 6.22);
  cRoofShape.closePath();
  const cRoofGeo = tracker.geo(new THREE.ExtrudeGeometry(cRoofShape, { depth: corridorLen + 0.6, bevelEnabled: false }));
  const cRoof = new THREE.Mesh(cRoofGeo, mats.royalRoof);
  cRoof.position.z = -corridorLen - 0.35;
  const cRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.22, corridorLen + 0.5)), mats.goldTrim);
  cRidge.position.set(0, 9.36, -corridorLen * 0.5 - 0.05);
  cloisterPortalArch.add(cRoof, cRidge);

  // 渐暗回廊石材阶梯（由浅灰雪石逐步过渡至深幽哥特回廊阴影，营造真实进深透视）
  const bayMats = [0xc2d3ea, 0x829bc0, 0x475f88].map((hex) => tracker.mat(new THREE.MeshStandardMaterial({
    color: hex,
    roughness: 0.72,
    metalness: 0.05,
  })));
  const deepVaultMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a2c50,
    roughness: 0.88,
    metalness: 0.04,
  }));

  // 共享内部横向尖拱肋形状
  const ribArchShape = new THREE.Shape();
  ribArchShape.moveTo(-1.82, 4.55);
  ribArchShape.quadraticCurveTo(-1.82, 5.85, 0, 6.72);
  ribArchShape.quadraticCurveTo(1.82, 5.85, 1.82, 4.55);
  ribArchShape.lineTo(1.48, 4.55);
  ribArchShape.quadraticCurveTo(1.48, 5.65, 0, 6.38);
  ribArchShape.quadraticCurveTo(-1.48, 5.65, -1.48, 4.55);
  ribArchShape.closePath();
  const innerArchGeo = tracker.geo(new THREE.ExtrudeGeometry(ribArchShape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  innerArchGeo.translate(0, 0, -0.22);

  // 3 跨回廊侧墙、内柱与哥特横向拱圈
  const sideWallGeo = tracker.geo(new THREE.BoxGeometry(0.46, 6.35, 3.55));
  const innerPierGeo = tracker.geo(new THREE.BoxGeometry(0.42, 4.65, 0.46));
  const vaultSlabGeo = tracker.geo(new THREE.BoxGeometry(2.35, 0.24, 3.65));

  for (let bay = 0; bay < 3; bay++) {
    const bz = -1.85 - bay * 3.45;
    const bMat = bayMats[bay];

    [-1.95, 1.95].forEach((sx) => {
      const sw = new THREE.Mesh(sideWallGeo, bMat);
      sw.position.set(sx, 3.18, bz);
      cloisterPortalArch.add(sw);

      // 内部附壁柱
      const ip = new THREE.Mesh(innerPierGeo, bMat);
      ip.position.set(sx > 0 ? 1.62 : -1.62, 2.32, bz - 1.55);
      cloisterPortalArch.add(ip);

      // 前两跨侧壁嵌入式暖光小花窗（丰富回廊层次）
      if (bay < 2) {
        const sideWin = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.15, 2.45)), mats.warmWindow);
        sideWin.position.set(sx > 0 ? 1.69 : -1.69, 3.05, bz);
        sideWin.rotation.y = sx > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
        cloisterPortalArch.add(sideWin);
      }
    });

    // 横向尖拱券圈
    const ribArch = new THREE.Mesh(innerArchGeo, bMat);
    ribArch.position.z = bz - 1.55;
    cloisterPortalArch.add(ribArch);

    // 尖拱斜坡内穹顶板（左右相交封闭顶面）
    [-1, 1].forEach((vs) => {
      const vSlab = new THREE.Mesh(vaultSlabGeo, bMat);
      vSlab.position.set(vs * 0.92, 5.75, bz);
      vSlab.rotation.z = -vs * 0.72;
      cloisterPortalArch.add(vSlab);
    });
  }

  // 回廊极深处（z = -10.7）幽暗纵深殿门与远方温暖室内玻璃透光（彻底告别纯蓝平板堵门！）
  const farWall = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.8, 6.8)), deepVaultMat);
  farWall.position.set(0, 3.4, -corridorLen + 0.15);
  const farPortalGlow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.55, 3.4)), mats.warmWindow);
  farPortalGlow.position.set(0, 2.3, -corridorLen + 0.22);
  cloisterPortalArch.add(farWall, farPortalGlow);

  // 回廊顶部悬吊 2 盏锻铁暖光吊灯（不增加 PointLight，以自发光灯芯+柔光光晕营造纵深暖意）
  const lanternMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: new THREE.Color(0xffbe58),
    emissiveIntensity: 1.55,
    roughness: 0.18,
  }));
  const lanternHalos = [];
  [-2.2, -5.8].forEach((lz, li) => {
    const lGroup = new THREE.Group();
    lGroup.position.set(0, 5.15, lz);
    const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 1.35, 6)), mats.iron);
    chain.position.y = 0.68;
    const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.28, 0.24, 6)), mats.iron);
    hood.position.y = 0.16;
    const core = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.12, 0.36, 6)), lanternMat);
    core.position.y = -0.10;
    const foot = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.18, 6)), mats.goldTrim);
    foot.rotation.x = Math.PI;
    foot.position.y = -0.35;
    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffcf78,
      transparent: true,
      opacity: li === 0 ? 0.56 : 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(hMat);
    halo.position.y = -0.08;
    halo.scale.set(li === 0 ? 2.4 : 2.0, li === 0 ? 2.4 : 2.0, 1);
    lGroup.add(chain, hood, core, foot, halo);
    cloisterPortalArch.add(lGroup);
    lanternHalos.push(hMat);
  });

  return { group: cloisterPortalArch, lanternMat, lanternHalos };
}

/** 改建 3D：多脊起伏阿尔卑斯雪岭山脉（细分棱线地形网格 + 高程坡度顶点着色，彻底取代 6 边路障圆锥） */
function buildAlpineMountainRange(THREE, tracker) {
  const rangeGroup = new THREE.Group();

  function buildRidgeLayer({
    width,
    depth,
    nx,
    nz,
    zCenter,
    peaks,
    seed,
    rockHex,
    shadowHex,
    snowHex,
    iceHex,
    emissiveHex,
    emissiveInt,
  }) {
    const geo = new THREE.BufferGeometry();
    const cols = nx + 1;
    const rows = nz + 1;
    const vCount = cols * rows;
    const positions = new Float32Array(vCount * 3);
    const colors = new Float32Array(vCount * 3);
    const indices = [];

    const ridgeHash = (x, z) => {
      const a = 1 - Math.abs(Math.sin(x * 0.17 + z * 0.11 + seed));
      const b = 1 - Math.abs(Math.sin(x * 0.39 - z * 0.27 + seed * 1.7));
      const c = 1 - Math.abs(Math.cos(x * 0.78 + z * 0.52 - seed * 0.9));
      return Math.pow(a, 1.45) * 0.56 + Math.pow(b, 1.35) * 0.30 + c * 0.14;
    };

    for (let iz = 0; iz <= nz; iz++) {
      const vz = iz / nz; // 0 = 前麓, 1 = 后背
      const localZ = (vz - 0.5) * depth;
      // 前后呈自然不对称脊线拱起（主山脊在 vz ≈ 0.55，前坡呈冰川支脊延展）
      const zEnvelope = Math.pow(Math.sin(vz * Math.PI), 0.78);
      for (let ix = 0; ix <= nx; ix++) {
        const vx = ix / nx;
        const localX = (vx - 0.5) * width;
        const edgeFade = Math.min(1, Math.min(vx, 1 - vx) * 6.5);

        // 主峰脊骨架叠加（每个峰由多条柔和辐射支脊构成，绝非单一圆锥）
        let baseH = 2.4;
        for (const [px, ph, pw, pzOff] of peaks) {
          const dx = (localX - px) / pw;
          const dz = (localZ - pzOff) / (depth * 0.42);
          const d2 = dx * dx + dz * dz * 0.72;
          // 锐利分叉脊线轮廓
          const spur = 1.0 + 0.24 * Math.cos(Math.atan2(dz, dx) * 3.0 + px * 0.2);
          const contrib = ph * Math.exp(-d2 * 1.18 * spur);
          if (contrib > baseH) {
            baseH = baseH * 0.32 + contrib * 0.92;
          } else {
            baseH += contrib * 0.18;
          }
        }

        // 多频锐利山脊起伏（自然形成冰斗、刃脊、雪槽）
        const nRidge = ridgeHash(localX, localZ);
        let h = (baseH * (0.68 + 0.52 * nRidge) + nRidge * 2.8) * zEnvelope * edgeFade;
        if (iz === 0 || iz === nz || ix === 0 || ix === nx) h = -0.8;

        const idx = iz * cols + ix;
        positions[idx * 3] = localX;
        positions[idx * 3 + 1] = h;
        positions[idx * 3 + 2] = zCenter + localZ;
      }
    }

    for (let iz = 0; iz < nz; iz++) {
      for (let ix = 0; ix < nx; ix++) {
        const a = iz * cols + ix;
        const b = a + 1;
        const c = a + cols;
        const d = c + 1;
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }

    geo.setIndex(indices);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.computeVertexNormals();

    // 依海拔与坡面法线做阿尔卑斯雪岩层次着色（峰顶与缓脊洁白耀雪、陡峭崖壁冷青岩色）
    const norms = geo.attributes.normal;
    const cRock = new THREE.Color(rockHex);
    const cShadow = new THREE.Color(shadowHex);
    const cSnow = new THREE.Color(snowHex);
    const cIce = new THREE.Color(iceHex);
    const tmp = new THREE.Color();

    for (let i = 0; i < vCount; i++) {
      const y = positions[i * 3 + 1];
      const x = positions[i * 3];
      const ny = norms.getY(i);
      const nxVal = norms.getX(i);

      const altFactor = THREE.MathUtils.clamp((y - 5.2) / 11.5, 0, 1);
      const slopeSnow = THREE.MathUtils.clamp((ny - 0.42) * 2.2, 0, 1);
      const streak = 0.08 * Math.sin(x * 0.45 + y * 0.55);
      const snowMix = THREE.MathUtils.clamp(altFactor * 0.85 + slopeSnow * 0.48 + streak, 0, 1);

      // 东西向受光冷暖层次
      tmp.copy(cShadow).lerp(cRock, THREE.MathUtils.clamp(0.5 + nxVal * 0.65, 0, 1));
      const highSnow = tmp.clone().copy(cIce).lerp(cSnow, THREE.MathUtils.clamp(altFactor * 1.15 + nxVal * 0.3, 0, 1));
      tmp.lerp(highSnow, snowMix);

      // 山脚微融雾蓝
      const mistMix = THREE.MathUtils.clamp(1 - y / 5.5, 0, 0.55);
      tmp.lerp(cIce, mistMix);

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.90,
      metalness: 0.02,
      flatShading: true,
      emissive: new THREE.Color(emissiveHex),
      emissiveIntensity: emissiveInt,
    }));

    const mesh = new THREE.Mesh(tracker.geo(geo), mat);
    rangeGroup.add(mesh);
  }

  // 前层主阿尔卑斯雪岭山脉（雄伟棱线环抱学院钟塔、礼堂与东翼教学楼）
  buildRidgeLayer({
    width: 118,
    depth: 20,
    nx: 66,
    nz: 12,
    zCenter: -43.5,
    peaks: [
      [-44, 19.5, 13.5, 1.5],
      [-26, 25.0, 12.5, -0.5],
      [-12, 16.5, 10.5, 2.0],
      [-1, 15.8, 12.0, -1.5],
      [13, 22.8, 12.0, 0.5],
      [32, 23.6, 13.0, -1.0],
      [48, 19.2, 12.5, 1.2],
    ],
    seed: 1.35,
    rockHex: 0x8ea9cf,
    shadowHex: 0x627ea8,
    snowHex: 0xf4f9ff,
    iceHex: 0xd0e4fa,
    emissiveHex: 0x8fb0db,
    emissiveInt: 0.08,
  });

  // 后层苍茫远景高岭（空气透视柔和叠影，彻底拉伸北境雪原天际线）
  buildRidgeLayer({
    width: 142,
    depth: 24,
    nx: 56,
    nz: 10,
    zCenter: -55.0,
    peaks: [
      [-52, 25.5, 16.0, 0],
      [-34, 28.0, 14.5, -2.0],
      [-16, 24.0, 15.0, 1.0],
      [5, 25.5, 15.5, -1.5],
      [23, 28.5, 15.0, 0.5],
      [44, 26.0, 16.0, -1.0],
    ],
    seed: 4.18,
    rockHex: 0x9eb8dc,
    shadowHex: 0x7d9ac4,
    snowHex: 0xeef6ff,
    iceHex: 0xc9dff7,
    emissiveHex: 0xa6c4ea,
    emissiveInt: 0.14,
  });

  return rangeGroup;
}

/** 辅助：构建喷泉半透明柔边弯曲水丝带几何体（严格取代死白硬塑料圆管！） */
function createWaterRibbonGeo(THREE, tracker, curve, widthStart = 0.055, widthEnd = 0.145, segs = 22) {
  const positions = new Float32Array((segs + 1) * 2 * 3);
  const uvs = new Float32Array((segs + 1) * 2 * 2);
  const indices = [];

  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const radial = new THREE.Vector3();
  const side = new THREE.Vector3();

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    curve.getPoint(t, pt);
    curve.getTangent(t, tan).normalize();
    radial.set(pt.x, 0, pt.z);
    if (radial.lengthSq() < 1e-5) radial.set(1, 0, 0);
    radial.normalize();
    side.crossVectors(tan, radial).normalize();
    if (side.lengthSq() < 1e-5) side.set(0, 0, 1);

    // 水带随下落略微展宽，营造自然水雾丝绸弧线
    const halfW = (widthStart + (widthEnd - widthStart) * Math.pow(t, 0.85)) * 0.5;
    const base = i * 2;
    positions[base * 3] = pt.x - side.x * halfW;
    positions[base * 3 + 1] = pt.y - side.y * halfW;
    positions[base * 3 + 2] = pt.z - side.z * halfW;
    positions[(base + 1) * 3] = pt.x + side.x * halfW;
    positions[(base + 1) * 3 + 1] = pt.y + side.y * halfW;
    positions[(base + 1) * 3 + 2] = pt.z + side.z * halfW;

    uvs[base * 2] = 0;
    uvs[base * 2 + 1] = t;
    uvs[(base + 1) * 2] = 1;
    uvs[(base + 1) * 2 + 1] = t;
  }

  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, c, b);
    indices.push(b, c, d);
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 构建 6 座对称冰晶魔导火炬立柱之一（支持报到碑依次波次点燃皇家蓝光焰与升腾火星） */
function buildArcaneTorchPillar(THREE, tracker, worldTex, mats, idx) {
  const g = new THREE.Group();

  // 阶梯八角雪瓷柱础、凹槽立柱、香槟金线脚与锻铁卷草火盆托架（3A 枫丹精细石雕）
  const basePlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.54, 0.58, 0.18, 8)), mats.stoneShadow);
  basePlinth.position.y = 0.09;
  basePlinth.receiveShadow = true;
  const base = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.50, 0.34, 8)), mats.porcelain);
  base.position.y = 0.34;
  const ringLo = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.40, 0.12, 8)), mats.goldTrim);
  ringLo.position.y = 0.56;
  const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.30, 3.24, 8)), mats.porcelain);
  shaft.position.y = 2.22;
  shaft.castShadow = true;
  // 八角柱身竖向精雕石棱与中腰皇家蓝金饰环
  const fluteGeo = tracker.geo(new THREE.BoxGeometry(0.055, 2.86, 0.045));
  for (let f = 0; f < 8; f++) {
    const fa = (f / 8) * Math.PI * 2 + Math.PI / 8;
    const fl = new THREE.Mesh(fluteGeo, mats.porcelainQuoin);
    fl.position.set(Math.cos(fa) * 0.265, 2.22, Math.sin(fa) * 0.265);
    fl.rotation.y = -fa;
    g.add(fl);
  }
  const midBlueRing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.295, 0.305, 0.14, 8)), mats.royalBlue);
  midBlueRing.position.y = 2.15;
  const midGoldA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.295, 0.018, 6, 16)), mats.goldTrim);
  midGoldA.rotation.x = Math.PI * 0.5;
  midGoldA.position.y = 2.24;
  const midGoldB = midGoldA.clone();
  midGoldB.position.y = 2.06;
  const capStone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.39, 0.27, 0.18, 8)), mats.porcelainQuoin);
  capStone.position.y = 3.86;
  const ringHi = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.41, 0.35, 0.10, 8)), mats.goldTrim);
  ringHi.position.y = 3.98;
  const bowl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.50, 0.26, 0.36, 12)), mats.iron);
  bowl.position.y = 4.20;
  const bowlRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.49, 0.042, 8, 20)), mats.goldTrim);
  bowlRim.rotation.x = Math.PI * 0.5;
  bowlRim.position.y = 4.36;
  // 四向锻铁 S 卷草承盆托架
  for (let b = 0; b < 4; b++) {
    const ba = (b / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(ba), sa = Math.sin(ba);
    const scCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.26, 3.62, sa * 0.26),
      new THREE.Vector3(ca * 0.44, 3.86, sa * 0.44),
      new THREE.Vector3(ca * 0.52, 4.18, sa * 0.52),
      new THREE.Vector3(ca * 0.48, 4.36, sa * 0.48),
    ]);
    g.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scCurve, 10, 0.020, 6, false)), mats.iron));
  }
  g.add(basePlinth, base, ringLo, shaft, midBlueRing, midGoldA, midGoldB, capStone, ringHi, bowl, bowlRim);

  // 冰晶火盆核心簇（高不透明 depthWrite 消除透明排序灰线，低矮精致托举柔光魔导蓝焰）
  const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xcbeeff,
    emissive: new THREE.Color(0x1658eb),
    emissiveIntensity: 0.58,
    roughness: 0.12,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.96,
    depthWrite: true,
  }));
  const shardGeoTall = tracker.geo(new THREE.ConeGeometry(0.095, 0.28, 6));
  const shardGeoLow = tracker.geo(new THREE.ConeGeometry(0.088, 0.24, 6));
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + 0.4;
    const isTall = c % 2 === 0;
    const shard = new THREE.Mesh(isTall ? shardGeoTall : shardGeoLow, crystalMat);
    shard.position.set(Math.cos(a) * 0.15, isTall ? 4.41 : 4.39, Math.sin(a) * 0.15);
    shard.rotation.set(Math.sin(a) * 0.24, a, -Math.cos(a) * 0.24);
    g.add(shard);
  }

  // 三层皇家蓝魔力火焰（由报到碑波次激昂点亮）
  const flameGroup = new THREE.Group();
  flameGroup.position.y = 4.45;
  const flameSpecs = [
    { r: 0.3, h: 1.15, col: 0x1658eb, op: 0.88 },
    { r: 0.21, h: 0.92, col: 0x38bdf8, op: 0.92 },
    { r: 0.12, h: 0.62, col: 0xeef6ff, op: 0.96 },
  ];
  const flameCones = [];
  flameSpecs.forEach((sp, fi) => {
    const fm = tracker.mat(new THREE.MeshBasicMaterial({
      color: sp.col,
      transparent: true,
      opacity: sp.op,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const cone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(sp.r, sp.h, 7)), fm);
    cone.position.y = sp.h * 0.46;
    flameGroup.add(cone);
    flameCones.push({ mesh: cone, mat: fm, baseOp: sp.op, idx: fi });
  });
  g.add(flameGroup);

  // Additive 皇家蓝光晕 Sprite
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.y = 4.95;
  halo.scale.set(2.4, 2.4, 1);
  g.add(halo);

  // 每座火炬专属升腾魔力火星（8 粒轻量 Mesh 复用于点燃庆典）
  const sparkGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));
  const sparkMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sparks = [];
  for (let s = 0; s < 8; s++) {
    const sp = new THREE.Mesh(sparkGeo, sparkMat);
    sp.visible = false;
    g.add(sp);
    sparks.push({
      mesh: sp,
      phase: s * 0.78 + idx * 1.3,
      angle: (s / 8) * Math.PI * 2,
      rad: 0.14 + (s % 3) * 0.1,
    });
  }

  return {
    group: g,
    litLevel: 0.12,
    targetLit: 0.12,
    update(dt, elapsed, env) {
      this.litLevel += (this.targetLit - this.litLevel) * (1 - Math.exp(-dt * 5.2));
      const nightBoost = (env.nightFactor || 0) * 0.22 + (env.duskFactor || 0) * 0.14;
      const lvl = Math.min(1.35, this.litLevel + nightBoost);
      const flick = 0.92 + 0.12 * Math.sin(elapsed * 11.4 + idx * 2.1);

      crystalMat.emissiveIntensity = 0.4 + lvl * 1.9 + (env.lightningFlash || 0) * 1.8;
      flameGroup.scale.set(0.35 + lvl * 0.78, (0.2 + lvl * 1.05) * flick, 0.35 + lvl * 0.78);
      flameCones.forEach((fc) => {
        fc.mat.opacity = Math.min(0.98, fc.baseOp * Math.min(1.0, lvl * 1.1));
        fc.mesh.rotation.y = elapsed * (2.2 + fc.idx) + idx;
      });
      haloMat.opacity = Math.min(0.95, (0.14 + lvl * 0.68) * flick);
      const hScale = 1.65 + lvl * 2.25;
      halo.scale.set(hScale, hScale, 1);

      // 升腾火星只在点亮度足够时显现
      const showSparks = this.litLevel > 0.3;
      sparkMat.opacity = showSparks ? Math.min(0.9, (this.litLevel - 0.25) * 1.1) : 0;
      for (const sp of sparks) {
        sp.mesh.visible = showSparks;
        if (!showSparks) continue;
        const cycle = (elapsed * 0.95 + sp.phase) % 1.0;
        const a = sp.angle + elapsed * 1.5;
        sp.mesh.position.set(
          Math.cos(a) * (sp.rad + cycle * 0.28),
          4.55 + cycle * 2.3,
          Math.sin(a) * (sp.rad + cycle * 0.28)
        );
        const sc = (1 - cycle) * 1.15;
        sp.mesh.scale.setScalar(Math.max(0.05, sc));
        sp.mesh.rotation.y = elapsed * 4;
      }
    },
  };
}

/**
 * 构建阿斯拉学院门柱挂装哥特锻铁提灯（石柱墙面法兰盘 + 双 S 卷草悬挑托臂 + 镂空六角灯笼 + 暖金双层体积光晕与柔和光锥）
 * 严格锚固于石门柱实心棱角，零悬空、零穿模！
 */
function buildGatePillarLantern(THREE, tracker, worldTex, mats, {
  anchorPos,
  hangPos,
  scale = 1.0,
  phase = 0,
} = {}) {
  const g = new THREE.Group();
  const aVec = new THREE.Vector3(anchorPos[0], anchorPos[1], anchorPos[2]);
  const hVec = new THREE.Vector3(hangPos[0], hangPos[1], hangPos[2]);
  const dx = hVec.x - aVec.x;
  const dz = hVec.z - aVec.z;
  const horizLen = Math.hypot(dx, dz) || 0.35;
  const yaw = Math.atan2(dx, dz);

  // 1. 锚固于石柱棱角的锻铁雕花墙座法兰盘与鎏金星花钉
  const plateGroup = new THREE.Group();
  plateGroup.position.copy(aVec);
  plateGroup.rotation.y = yaw;
  const backPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15 * scale, 0.44 * scale, 0.055 * scale)), mats.iron);
  const backPlateGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11 * scale, 0.34 * scale, 0.068 * scale)), mats.goldTrim);
  const topBolt = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024 * scale, 8, 6)), mats.goldTrim);
  topBolt.position.set(0, 0.16 * scale, 0.032 * scale);
  const botBolt = topBolt.clone();
  botBolt.position.y = -0.16 * scale;
  plateGroup.add(backPlate, backPlateGold, topBolt, botBolt);
  g.add(plateGroup);

  // 2. 上悬挑 S 卷草锻铁主臂 + 下撑斜弧铁艺涡卷（严密连结墙座与灯笼吊环）
  const hookY = hVec.y + 0.44 * scale;
  const topArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(aVec.x, aVec.y + 0.14 * scale, aVec.z),
    new THREE.Vector3(aVec.x + dx * 0.42, Math.max(aVec.y + 0.22 * scale, hookY + 0.10 * scale), aVec.z + dz * 0.42),
    new THREE.Vector3(aVec.x + dx * 0.84, hookY + 0.06 * scale, aVec.z + dz * 0.84),
    new THREE.Vector3(hVec.x, hookY, hVec.z),
  ]);
  const braceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(aVec.x, aVec.y - 0.16 * scale, aVec.z),
    new THREE.Vector3(aVec.x + dx * 0.46, aVec.y + 0.02 * scale, aVec.z + dz * 0.46),
    new THREE.Vector3(aVec.x + dx * 0.78, hookY - 0.02 * scale, aVec.z + dz * 0.78),
  ]);
  const scrollMid = new THREE.Vector3(
    aVec.x + dx * 0.46,
    (aVec.y + hookY) * 0.5 + 0.02 * scale,
    aVec.z + dz * 0.46
  );
  const scrollRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.062 * scale, 0.011 * scale, 6, 14)), mats.goldTrim);
  scrollRing.position.copy(scrollMid);
  scrollRing.rotation.y = yaw + Math.PI * 0.5;
  g.add(
    new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(topArmCurve, 14, 0.020 * scale, 7, false)), mats.iron),
    new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(braceCurve, 12, 0.014 * scale, 6, false)), mats.iron),
    scrollRing
  );

  // 3. 垂吊六角哥特铁艺玻璃提灯本体
  const lanternRig = new THREE.Group();
  lanternRig.position.set(hVec.x, hVec.y, hVec.z);

  const ringHook = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032 * scale, 0.009 * scale, 6, 14)), mats.goldTrim);
  ringHook.position.y = 0.42 * scale;
  const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012 * scale, 0.012 * scale, 0.10 * scale, 6)), mats.iron);
  stem.position.y = 0.36 * scale;
  const roof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24 * scale, 0.18 * scale, 6)), mats.iron);
  roof.position.y = 0.23 * scale;
  const roofGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22 * scale, 0.012 * scale, 6, 6)), mats.goldTrim);
  roofGold.rotation.x = Math.PI * 0.5;
  roofGold.position.y = 0.15 * scale;
  const basePan = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16 * scale, 0.10 * scale, 0.08 * scale, 6)), mats.iron);
  basePan.position.y = -0.20 * scale;
  const dropFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.042 * scale, 0.12 * scale, 6)), mats.goldTrim);
  dropFinial.rotation.x = Math.PI;
  dropFinial.position.y = -0.29 * scale;

  // 6 根纤细六角铁艺棱柱包裹暖光磨砂玻璃灯罩
  const cageBarGeo = tracker.geo(new THREE.CylinderGeometry(0.008 * scale, 0.007 * scale, 0.34 * scale, 5));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bar = new THREE.Mesh(cageBarGeo, mats.iron);
    bar.position.set(Math.cos(a) * 0.175 * scale, -0.02 * scale, Math.sin(a) * 0.175 * scale);
    lanternRig.add(bar);
  }

  const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8e2,
    emissive: new THREE.Color(0xffc966),
    emissiveIntensity: 1.45,
    roughness: 0.18,
    metalness: 0.04,
    transparent: true,
    opacity: 0.86,
  }));
  const glassMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.155 * scale, 0.120 * scale, 0.32 * scale, 6)), glassMat);
  glassMesh.position.y = -0.02 * scale;

  const coreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff8d6 }));
  const coreMesh = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.056 * scale, 10, 8)), coreMat);
  coreMesh.scale.set(0.85, 1.35, 0.85);
  coreMesh.position.y = -0.02 * scale;

  // 4. 双层暖金体积光晕（内暖白烛芯晕 + 外柔和琥珀金体积散射光晕）+ 轻柔向下暖金光锥
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const innerHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffe8a6,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const innerHalo = new THREE.Sprite(innerHaloMat);
  innerHalo.position.y = -0.02 * scale;
  innerHalo.scale.set(1.25 * scale, 1.25 * scale, 1);

  const outerHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffb958,
    transparent: true,
    opacity: 0.20,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const outerHalo = new THREE.Sprite(outerHaloMat);
  outerHalo.position.y = -0.06 * scale;
  outerHalo.scale.set(2.75 * scale, 2.75 * scale, 1);

  // 极轻柔向下倾洒的暖金体积微光锥（绝不遮挡门柱雕刻细节）
  const coneMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(0xffd284) },
      uOpacity: { value: 0.08 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        float vFade = smoothstep(0.0, 0.55, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
        float edge = pow(abs(dot(normalize(vNormalV), normalize(vViewDir))), 1.35);
        float alpha = vFade * edge * uOpacity;
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  }));
  const coneH = 2.65 * scale;
  const coneMesh = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.16 * scale, 1.05 * scale, coneH, 16, 1, true)),
    coneMat
  );
  coneMesh.position.y = -0.22 * scale - coneH * 0.5;
  coneMesh.renderOrder = 3;

  lanternRig.add(ringHook, stem, roof, roofGold, basePan, dropFinial, glassMesh, coreMesh, innerHalo, outerHalo, coneMesh);
  g.add(lanternRig);
  void horizLen;

  return {
    group: g,
    update(elapsed, env = {}) {
      const duskF = env.duskFactor ?? 0;
      const nightF = env.nightFactor ?? 0;
      const fog = env.fogDensity ?? 0;
      const rain = env.rainIntensity ?? 0;
      const flick = 0.94 + 0.06 * Math.sin(elapsed * 5.8 + phase) + 0.025 * Math.cos(elapsed * 11.2 + phase * 1.7);
      const warmLvl = 0.62 + duskF * 0.58 + nightF * 0.92 + fog * 0.32 + rain * 0.16;

      glassMat.emissiveIntensity = Math.min(2.6, 1.28 * warmLvl * flick);
      innerHaloMat.opacity = Math.min(0.82, 0.36 * warmLvl * flick);
      outerHaloMat.opacity = Math.min(0.46, 0.17 * warmLvl * flick);
      const sIn = (1.18 + duskF * 0.18 + nightF * 0.30) * scale * (0.97 + 0.03 * flick);
      const sOut = (2.55 + duskF * 0.45 + nightF * 0.72 + fog * 0.45) * scale;
      innerHalo.scale.set(sIn, sIn, 1);
      outerHalo.scale.set(sOut, sOut, 1);
      coneMat.uniforms.uOpacity.value = Math.min(0.145, (0.048 + duskF * 0.042 + nightF * 0.056 + fog * 0.032) * flick);
    },
  };
}

/* ============================================================================
 * 主场景构建函数 buildScene(THREE, ctx)
 * ============================================================================ */
function buildScene(THREE, ctx) {
  const { texLib, worldTex, H, meta, notify, playSfx, triggerAtmospherePulse, isSoftware } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  // ==========================================================================
  // 共享 PBR 材质库（高洁雪瓷冰白 RGB 230..246 · 皇家蓝 #1658eb · 香槟金 · 冰青）
  // 严格压控日光下白石反照率与零白昼自发光，彻底消除 #FFFFFF 死白烧穿与蓝帽悬空！
  // ==========================================================================
  function attachSafePbr(mat, tex, fallbackKey, rx = 1, ry = 1, nScale = 0.65) {
    const rawN = tex?.userData?.normalMap || worldTex?.normals?.[fallbackKey] || null;
    const rawR = tex?.userData?.roughnessMap || worldTex?.roughness?.[fallbackKey] || null;
    if (rawN && !mat.normalMap) {
      mat.normalMap = cloneTexRepeat(tracker, rawN, rx, ry);
      mat.normalScale = new THREE.Vector2(nScale, nScale);
    }
    if (rawR && !mat.roughnessMap) {
      mat.roughnessMap = cloneTexRepeat(tracker, rawR, rx, ry);
    }
    return mat;
  }

  // 1:1 等比冷暖石灰岩石板广场 + 精琢中轴大道切石 + 正门三层仪典台阶 PBR（单砖 ±10% 冷暖明暗微差 + 深陷砂浆阴影 AO + Sobel 法线 + 0.74–0.92 高对比哑光颗粒粗糙度，零塑料眩光！）
  const flagstone = createSnowFlagstoneSuite(THREE, tracker, 24, 17.5, { variant: 'flagstone' });
  const axialFlagstone = createSnowFlagstoneSuite(THREE, tracker, 2.0, 9.2, { variant: 'cobble' });
  const gateStepFlagstone = {
    map: cloneTexRepeat(tracker, flagstone.map, 3.4, 1.0),
    normalMap: cloneTexRepeat(tracker, flagstone.normalMap, 3.4, 1.0),
    roughnessMap: cloneTexRepeat(tracker, flagstone.roughnessMap, 3.4, 1.0),
  };
  const gateStepRiserFlagstone = {
    map: cloneTexRepeat(tracker, flagstone.map, 3.4, 0.22),
    normalMap: cloneTexRepeat(tracker, flagstone.normalMap, 3.4, 0.22),
    roughnessMap: cloneTexRepeat(tracker, flagstone.roughnessMap, 3.4, 0.22),
  };

  const carvedMarbleRaw = typeof worldTex.carvedMarble === 'function' ? worldTex.carvedMarble('porcelain') : null;
  const marbleRaw = texLib && texLib.marble ? texLib.marble : null;
  const rawPorcelainStone = worldTex.stoneWall('porcelain');
  const marbleMap = carvedMarbleRaw
    ? cloneTexRepeat(tracker, carvedMarbleRaw, 2, 2)
    : (marbleRaw ? cloneTexRepeat(tracker, marbleRaw.map, 2, 2) : cloneTexRepeat(tracker, rawPorcelainStone, 2, 2));
  const marbleNorm = carvedMarbleRaw?.userData?.normalMap
    ? cloneTexRepeat(tracker, carvedMarbleRaw.userData.normalMap, 2, 2)
    : (marbleRaw ? cloneTexRepeat(tracker, marbleRaw.normalMap, 2, 2) : null);
  const marbleRough = carvedMarbleRaw?.userData?.roughnessMap
    ? cloneTexRepeat(tracker, carvedMarbleRaw.userData.roughnessMap, 2, 2)
    : (marbleRaw ? cloneTexRepeat(tracker, marbleRaw.roughnessMap, 2, 2) : null);

  const snowRaw = texLib && texLib.snowGround ? texLib.snowGround : null;
  const snowMap = snowRaw ? cloneTexRepeat(tracker, snowRaw.map, 10, 6) : null;
  const snowNorm = snowRaw ? cloneTexRepeat(tracker, snowRaw.normalMap, 10, 6) : null;

  const rawSlateRoof = worldTex.slateRoof('#1e3d78');
  const slateBlueTex = cloneTexRepeat(tracker, rawSlateRoof, 6, 5);
  const ashlarStoneTex = cloneTexRepeat(tracker, rawPorcelainStone, 5, 3);
  const quoinStoneTex = cloneTexRepeat(tracker, rawPorcelainStone, 2, 2);
  const rawDarkWood = worldTex.woodPlanks('dark');
  const darkWoodMap = cloneTexRepeat(tracker, rawDarkWood.map, 2, 2);
  const warmWinTex = worldTex.windowPanes(true);
  const coolWinTex = worldTex.windowPanes(false);

  // 定制高精程序化 CanvasTexture（纯纹章与无字羊皮卷；全部学院旗帜保持完整）
  const crestTex = createAcademyCrestTexture(THREE, tracker);
  const noticeBoardTex = createNoticeBoardTexture(THREE, tracker, H);
  const lecternScrollTex = createGriffinLecternScrollTexture(THREE, tracker, H);
  const compassDecalTex = createCompassDecalTexture(THREE, tracker);
  const softSnowTex = createSoftSnowFeatherTexture(THREE, tracker);
  const warmPoolTex = createWarmLightPoolTexture(THREE, tracker);
  const stepAoTex = createStepCreaseAoTexture(THREE, tracker);

  const mats = {
    groundCobble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e2ee,
      ...(flagstone.map ? { map: flagstone.map } : {}),
      ...(flagstone.normalMap
        ? { normalMap: flagstone.normalMap, normalScale: new THREE.Vector2(1.36, 1.36) }
        : (flagstone.bumpMap ? { bumpMap: flagstone.bumpMap, bumpScale: 0.038 } : {})),
      ...(flagstone.roughnessMap ? { roughnessMap: flagstone.roughnessMap } : {}),
      roughness: flagstone.roughnessMap ? 1.0 : 0.84,
      metalness: 0.0,
      envMapIntensity: 0.24,
    })),
    axialPave: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdfe7f2,
      ...(axialFlagstone.map ? { map: axialFlagstone.map } : {}),
      ...(axialFlagstone.normalMap
        ? { normalMap: axialFlagstone.normalMap, normalScale: new THREE.Vector2(1.32, 1.32) }
        : (axialFlagstone.bumpMap ? { bumpMap: axialFlagstone.bumpMap, bumpScale: 0.036 } : {})),
      ...(axialFlagstone.roughnessMap ? { roughnessMap: axialFlagstone.roughnessMap } : {}),
      roughness: axialFlagstone.roughnessMap ? 1.0 : 0.84,
      metalness: 0.0,
      envMapIntensity: 0.26,
    })),
    gateStepPave: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdee7f2,
      ...(gateStepFlagstone.map ? { map: gateStepFlagstone.map } : {}),
      ...(gateStepFlagstone.normalMap ? { normalMap: gateStepFlagstone.normalMap, normalScale: new THREE.Vector2(1.34, 1.34) } : {}),
      ...(gateStepFlagstone.roughnessMap ? { roughnessMap: gateStepFlagstone.roughnessMap } : {}),
      roughness: gateStepFlagstone.roughnessMap ? 1.0 : 0.85,
      metalness: 0.0,
      envMapIntensity: 0.24,
    })),
    gateStepRiser: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xbccbe0,
      ...(gateStepRiserFlagstone.map ? { map: gateStepRiserFlagstone.map } : {}),
      ...(gateStepRiserFlagstone.normalMap ? { normalMap: gateStepRiserFlagstone.normalMap, normalScale: new THREE.Vector2(1.36, 1.36) } : {}),
      ...(gateStepRiserFlagstone.roughnessMap ? { roughnessMap: gateStepRiserFlagstone.roughnessMap } : {}),
      roughness: gateStepRiserFlagstone.roughnessMap ? 1.0 : 0.88,
      metalness: 0.0,
      envMapIntensity: 0.18,
    })),
    gateStepMortarLip: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x36445a,
      roughness: 0.96,
      metalness: 0.0,
      envMapIntensity: 0.10,
    })),
    curbLimestone: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd3dfee,
      map: quoinStoneTex,
      roughness: 0.84,
      metalness: 0.0,
      envMapIntensity: 0.24,
    })), rawPorcelainStone, 'ashlar', 2, 1, 0.82),
    porcelain: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4e1f0,
      ...(marbleMap ? { map: marbleMap } : {}),
      ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.56,
      metalness: 0.03,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.0,
    })), carvedMarbleRaw || marbleRaw?.map || rawPorcelainStone, 'marble', 2, 2, 0.52),
    statueMarble: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd9e4f2,
      ...(marbleMap ? { map: marbleMap } : {}),
      ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.52, 0.52) } : {}),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.44,
      metalness: 0.04,
    })), carvedMarbleRaw || rawPorcelainStone, 'marble', 2, 2, 0.48),
    statueAO: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xafc3dd,
      ...(marbleMap ? { map: marbleMap } : {}),
      roughness: 0.58,
      metalness: 0.03,
    })), carvedMarbleRaw || rawPorcelainStone, 'marble', 2, 2, 0.44),
    porcelainWarm: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc2d3e8,
      map: ashlarStoneTex,
      roughness: 0.68,
      metalness: 0.03,
    })), rawPorcelainStone, 'ashlar', 5, 3, 0.85),
    porcelainQuoin: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdae5f4,
      map: quoinStoneTex,
      roughness: 0.54,
      metalness: 0.04,
    })), rawPorcelainStone, 'ashlar', 2, 2, 0.62),
    stoneShadow: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7b93b5,
      map: quoinStoneTex,
      roughness: 0.78,
      metalness: 0.04,
    })), rawPorcelainStone, 'ashlar', 3, 2, 0.75),
    royalBlue: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1652d6,
      roughness: 0.46,
      metalness: 0.14,
    })), null, 'marble', 2, 2, 0.28),
    royalRoof: (() => {
      const mat = attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
        color: 0x2c56aa,
        map: slateBlueTex,
        roughness: 0.88,
        metalness: 0.02,
      })), rawSlateRoof, 'ashlar', 6, 5, 0.92);
      // 禁用光泽度偏低的石板 roughnessMap（0.36..0.54），锁死纯哑光 0.88 杜绝尖塔塑料高光竖条！
      mat.roughnessMap = null;
      return mat;
    })(),
    goldTrim: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0d284,
      roughness: 0.28,
      metalness: 0.72,
      emissive: new THREE.Color(0x6b4c14),
      emissiveIntensity: 0.14,
    })), null, 'iron', 2, 2, 0.20),
    iron: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1f2838,
      roughness: 0.42,
      metalness: 0.82,
    })), null, 'iron', 2, 2, 0.50),
    darkWood: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4f3220,
      map: darkWoodMap,
      roughness: 0.74,
    })), rawDarkWood.map, 'walnut', 2, 2, 0.55),
    snowDrift: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdde8f6,
      ...(snowMap ? { map: snowMap } : {}),
      ...(snowNorm ? { normalMap: snowNorm } : {}),
      roughness: 0.82,
      metalness: 0.01,
      emissive: new THREE.Color(0xbcd6f4),
      emissiveIntensity: 0.0,
    })), snowRaw?.map || null, 'plaster', 8, 5, 0.30),
    iceCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x8cd9ff,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.46,
      roughness: 0.10,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    })),
    warmWindow: tracker.mat(new THREE.MeshStandardMaterial({
      map: warmWinTex,
      emissiveMap: warmWinTex,
      emissive: new THREE.Color(0xffcf70),
      emissiveIntensity: 0.40,
      roughness: 0.24,
    })),
    coolWindow: tracker.mat(new THREE.MeshStandardMaterial({
      map: coolWinTex,
      emissiveMap: coolWinTex,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.48,
      roughness: 0.22,
    })),
  };

  // ==========================================================================
  // 【阶段 1：精制】广场冷雪灰石板地面 + 带倒角雪瓷路牙 + 晴天零肥皂水湿渍控管
  // ==========================================================================

  // 1.1 广场主地面与四周雪地延展（保持可行走平面严格贴齐 y = 0..0.016，绝不埋没主角与 NPC 接触阴影！）
  const mainGround = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(66, 48)), mats.groundCobble);
  mainGround.rotation.x = -Math.PI * 0.5;
  mainGround.position.set(0, 0, -10);
  mainGround.receiveShadow = true;
  group.add(mainGround);

  // 注册晴天严关、雨天及手动积水预览丝滑响应的受管湿润微光层，与引擎 y=0.012 有机 GLSL 水洼无缝兼容且杜绝晴天肥皂水糊斑！
  let rainOnlyWetOverlay = null;
  if (typeof H.createWetGroundSheenOverlay === 'function') {
    rainOnlyWetOverlay = H.createWetGroundSheenOverlay(tracker, {
      width: 52,
      depth: 16,
      y: 0.015,
      centerX: 0,
      centerZ: 0.2,
      baseWetness: 0,
      opacity: 0.34,
      lampPositions: [-11.6, -9.64, -2.48, 2.48, 9.64, 11.6],
    });
    rainOnlyWetOverlay.setWetness(0);
    if (rainOnlyWetOverlay.mesh) rainOnlyWetOverlay.mesh.visible = false;
    rainOnlyWetOverlay.userData.isWetGroundOverlay = true;
    rainOnlyWetOverlay.userData.isWetGroundSheenOverlay = true;
    rainOnlyWetOverlay.userData.update = (elapsed, env) => {
      const r = (env && typeof env.rainIntensity === 'number') ? env.rainIntensity : 0;
      const pLvl = (env && typeof env.puddleLevel === 'number') ? env.puddleLevel : 0;
      const wetDrive = Math.max(r, pLvl * 0.72);
      if (wetDrive < 0.12) {
        rainOnlyWetOverlay.setWetness(0);
        if (rainOnlyWetOverlay.mesh) rainOnlyWetOverlay.mesh.visible = false;
      } else {
        if (rainOnlyWetOverlay.mesh) rainOnlyWetOverlay.mesh.visible = true;
        rainOnlyWetOverlay.setWetness(Math.min(0.42, (wetDrive - 0.08) * 0.48));
        rainOnlyWetOverlay.update(elapsed, env);
      }
    };
    group.add(rainOnlyWetOverlay);
  }

  // 远景与外缘雪原底盘（微压低至 y=0.005，避免硬边切割石板广场）
  const snowFieldL = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(24, 42)), mats.snowDrift);
  snowFieldL.rotation.x = -Math.PI * 0.5;
  snowFieldL.position.set(-30, 0.005, -14);
  snowFieldL.receiveShadow = true;
  const snowFieldR = snowFieldL.clone();
  snowFieldR.position.x = 30;
  const snowFieldBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(92, 34)), mats.snowDrift);
  snowFieldBack.rotation.x = -Math.PI * 0.5;
  snowFieldBack.position.set(0, 0.004, -33);
  group.add(snowFieldL, snowFieldR, snowFieldBack);

  // 中轴皇家雪瓷仪典大道（顶面精确控于 y = 0.006，留足 6mm 净空兼容引擎 y = 0.012 有机雨天水洼零 Z-fighting！）
  const axialRoad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.2, 0.008, 24)), mats.axialPave);
  axialRoad.position.set(0, 0.002, -6.5);
  axialRoad.receiveShadow = true;
  group.add(axialRoad);

  // 带倒角雪瓷路牙（Beveled Carved Porcelain Curbstones：大道双侧 + 中央星盘环道倒角石路牙！）
  const curbProfile = new THREE.Shape();
  curbProfile.moveTo(-0.15, 0);
  curbProfile.lineTo(0.15, 0);
  curbProfile.lineTo(0.15, 0.068);
  curbProfile.lineTo(0.10, 0.095);
  curbProfile.lineTo(-0.10, 0.095);
  curbProfile.lineTo(-0.15, 0.068);
  curbProfile.closePath();

  const curbSegLen = 1.92;
  const curbSegGeo = tracker.geo(new THREE.ExtrudeGeometry(curbProfile, {
    depth: curbSegLen,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  curbSegGeo.translate(0, 0, -curbSegLen * 0.5);

  const curbRunZs = [-16.6, -14.55, -12.5, -10.45, -8.4, -6.35, -4.3, -2.55];
  [-2.74, 2.74].forEach((cx) => {
    // 嵌地皇家蓝金细饰线（顶面严格 <= 0.008，清晰高出中轴大道且完全避让 y = 0.012 有机雨天水洼！）
    const blueStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.006, 23.6)), mats.royalBlue);
    blueStrip.position.set(cx + (cx < 0 ? 0.28 : -0.28), 0.004, -6.5);
    const goldStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, 0.007, 23.6)), mats.goldTrim);
    goldStrip.position.set(cx + (cx < 0 ? 0.44 : -0.44), 0.0045, -6.5);
    group.add(blueStrip, goldStrip);

    // 逐段带倒角雪瓷石灰岩路牙石块（止于中央星盘北缘，让星盘南缘自然平滑融入蓝金嵌边大道）
    for (const cz of curbRunZs) {
      const curb = new THREE.Mesh(curbSegGeo, mats.curbLimestone);
      curb.position.set(cx, 0, cz);
      curb.castShadow = true;
      curb.receiveShadow = true;
      group.add(curb);
    }
  });

  // 广场中央皇家迎宾蓝金长毯踏阶（精准止步于 z = -2.25 紧贴中央星盘北缘，配香槟金嵌边门槛条，已移除 4 段断裂灰石弧！）
  const royalRunnerTex = cloneTexRepeat(tracker, worldTex.royalCarpet('#153b9c', '#e5c16b'), 1, 4);
  const runnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: royalRunnerTex,
    roughness: 0.80,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  const axialRunner = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.65, 8.0)), runnerMat);
  axialRunner.name = 'axial_runner';
  axialRunner.rotation.x = -Math.PI * 0.5;
  axialRunner.position.set(0, 0.013, -6.25);
  axialRunner.receiveShadow = true;
  group.add(axialRunner);

  // 迎宾毯南端（z = -2.25）香槟金收边门槛条 + 皇家蓝细嵌线 + 两侧雪瓷柱础端头
  const runnerThreshold = new THREE.Group();
  runnerThreshold.name = 'runner_gold_threshold';
  runnerThreshold.position.set(0, 0, -2.25);
  const thresholdGoldBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.84, 0.024, 0.14)), mats.goldTrim);
  thresholdGoldBar.position.y = 0.014;
  thresholdGoldBar.receiveShadow = true;
  const thresholdSapphireInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.68, 0.026, 0.036)), mats.royalBlue);
  thresholdSapphireInlay.position.y = 0.015;
  const thresholdCapGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.032, 0.20));
  const thresholdCapL = new THREE.Mesh(thresholdCapGeo, mats.curbLimestone);
  thresholdCapL.position.set(-1.44, 0.016, 0);
  const thresholdCapR = new THREE.Mesh(thresholdCapGeo, mats.curbLimestone);
  thresholdCapR.position.set(1.44, 0.016, 0);
  runnerThreshold.add(thresholdGoldBar, thresholdSapphireInlay, thresholdCapL, thresholdCapR);
  group.add(runnerThreshold);

  // 广场中央雪瓷星芒罗盘纹章贴地（4.55×4.55 严丝合缝内嵌于 ±2.30m 金边大道之间，y = 0.016，renderOrder=0）
  if (compassDecalTex) {
    const compassMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: compassDecalTex,
      transparent: true,
      roughness: 0.84,
      metalness: 0.01,
      envMapIntensity: 0.24,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }));
    const centerCompass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.55, 4.55)), compassMat);
    centerCompass.rotation.x = -Math.PI * 0.5;
    centerCompass.position.set(0, 0.016, 0.65);
    centerCompass.receiveShadow = true;
    centerCompass.renderOrder = 0;
    group.add(centerCompass);

    // 喷泉环道星芒地砖（同步西移至新喷泉位 -6.45, -3.25 并按 scale=0.90 精致收束）
    const fountainCompass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.58, 4.58)), compassMat);
    fountainCompass.rotation.x = -Math.PI * 0.5;
    fountainCompass.position.set(-6.45, 0.013, -3.25);
    fountainCompass.receiveShadow = true;
    fountainCompass.renderOrder = 0;
    group.add(fountainCompass);
  }

  // 1.2 中景核心地标 —— 阿斯拉哥特锻铁纹章大门 (z = -7.6)
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0, -7.6);
  group.add(gateGroup);

  // 门前宽阔三层精琢石灰岩仪典台阶（立面切石拼缝 + 倒角挑檐踏鼻 + 深陷踢脚阴槽 AO + 中轴香槟金台阶防滑镶条，精确保持原包络尺寸零穿模！）
  const stepRiserMats = [
    mats.gateStepRiser,
    mats.gateStepRiser,
    mats.gateStepPave,
    mats.gateStepRiser,
    mats.gateStepRiser,
    mats.gateStepRiser,
  ];
  const stepTreadMats = [
    mats.gateStepRiser,
    mats.gateStepRiser,
    mats.gateStepPave,
    mats.gateStepMortarLip,
    mats.gateStepRiser,
    mats.gateStepRiser,
  ];
  const stepAoMat = stepAoTex ? tracker.mat(new THREE.MeshBasicMaterial({
    map: stepAoTex,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })) : null;
  const riserJointGeo = tracker.geo(new THREE.BoxGeometry(0.022, 0.116, 0.014));

  for (let st = 0; st < 3; st++) {
    const stepW = 8.6 - st * 0.4;
    const stepD = 2.2 - st * 0.45;
    const stepZ = 1.35 - st * 0.42;
    const baseY = st * 0.14;
    const frontZ = stepZ + stepD * 0.5;

    const riser = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(stepW - 0.04, 0.128, stepD - 0.04)),
      stepRiserMats
    );
    riser.position.set(0, baseY + 0.064, stepZ);
    riser.castShadow = true;
    riser.receiveShadow = true;

    // 踢面竖向石块拼缝深沟（凸显逐块手工砌筑石灰岩块体层次）
    const jointCount = Math.floor((stepW - 0.6) / 1.12);
    for (let ji = 0; ji <= jointCount; ji++) {
      const jx = -((jointCount * 1.12) * 0.5) + ji * 1.12 + (st % 2 === 1 ? 0.34 : 0);
      if (Math.abs(jx) > stepW * 0.5 - 0.32) continue;
      const joint = new THREE.Mesh(riserJointGeo, mats.gateStepMortarLip);
      joint.position.set(jx, baseY + 0.064, frontZ - 0.018);
      gateGroup.add(joint);
    }

    const shadowLip = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(stepW - 0.015, 0.024, stepD - 0.015)),
      mats.gateStepMortarLip
    );
    shadowLip.position.set(0, baseY + 0.122, stepZ);
    shadowLip.receiveShadow = true;

    const tread = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(stepW, 0.036, stepD)),
      stepTreadMats
    );
    tread.position.set(0, baseY + 0.142, stepZ);
    tread.castShadow = true;
    tread.receiveShadow = true;

    // 踏面前沿微挑倒角石鼻（Bullnose Nosing）捕获暖金灯辉高光
    const nosingBar = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(stepW + 0.016, 0.026, 0.048)),
      mats.curbLimestone
    );
    nosingBar.position.set(0, baseY + 0.147, frontZ - 0.008);
    nosingBar.receiveShadow = true;

    // 中轴仪典长毯轴线香槟金嵌边踏步条（引导视线沿三级台阶步入正门）
    const goldNosing = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.68, 0.012, 0.028)),
      mats.goldTrim
    );
    goldNosing.position.set(0, baseY + 0.161, frontZ - 0.024);

    // 每级台阶踢面底脚深缝接触 AO 柔影带（底阶压贴广场石板，上两阶压贴下级踏面）
    if (stepAoMat) {
      const aoDepth = st === 0 ? 0.42 : 0.24;
      const aoStrip = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(stepW + 0.14, aoDepth)), stepAoMat);
      aoStrip.rotation.x = -Math.PI * 0.5;
      aoStrip.position.set(0, baseY + (st === 0 ? 0.0165 : 0.021), frontZ + aoDepth * 0.44);
      aoStrip.renderOrder = 2;
      gateGroup.add(aoStrip);
    }

    gateGroup.add(riser, shadowLip, tread, nosingBar, goldNosing);
  }

  // 4 座多层阶梯式雪瓷大理石塔墩（彻底去除门柱配电箱蓝方块，改雕立体凹陷尖拱壁龛与 36 段哑光鱼鳞尖顶！）
  const mainPillarSpecs = [
    { x: -3.65, h: 6.8, w: 1.65, isMain: true },
    { x: 3.65, h: 6.8, w: 1.65, isMain: true },
    { x: -8.6, h: 5.1, w: 1.32, isMain: false },
    { x: 8.6, h: 5.1, w: 1.32, isMain: false },
  ];
  mainPillarSpecs.forEach((p) => {
    const pg = new THREE.Group();
    pg.position.set(p.x, 0, 0);

    // 阶梯柱础
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(p.w + 0.46, 0.65, p.w + 0.46)), mats.stoneShadow);
    plinth.position.y = 0.325;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const plinthCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(p.w + 0.54, 0.14, p.w + 0.54)), mats.porcelainQuoin);
    plinthCap.position.y = 0.68;

    // 柱身主体与四角哥特壁柱凸棱
    const shaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(p.w, p.h, p.w)), mats.porcelain);
    shaft.position.y = p.h * 0.5;
    shaft.castShadow = true;
    shaft.receiveShadow = true;

    const ribGeo = tracker.geo(new THREE.BoxGeometry(0.22, p.h - 0.65, 0.22));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([rx, rz]) => {
      const rib = new THREE.Mesh(ribGeo, mats.porcelainQuoin);
      rib.position.set(rx * (p.w * 0.48), p.h * 0.5 + 0.1, rz * (p.w * 0.48));
      pg.add(rib);
    });

    // 典雅内收雕花腰饰（取代厚重突出蓝塑料框）
    const waistStone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(p.w + 0.14, 0.32, p.w + 0.14)), mats.porcelainQuoin);
    waistStone.position.y = p.h * 0.58;
    const waistSapphire = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(p.w + 0.18, 0.12, p.w + 0.18)), mats.royalBlue);
    waistSapphire.position.y = p.h * 0.58;
    const waistGoldA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(p.w + 0.22, 0.06, p.w + 0.22)), mats.goldTrim);
    waistGoldA.position.y = p.h * 0.58 + 0.17;
    const waistGoldB = waistGoldA.clone();
    waistGoldB.position.y = p.h * 0.58 - 0.17;

    // 柱头多层挑檐
    const capA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(p.w + 0.34, 0.26, p.w + 0.34)), mats.porcelainQuoin);
    capA.position.y = p.h + 0.08;
    const capGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(p.w + 0.44, 0.10, p.w + 0.44)), mats.goldTrim);
    capGold.position.y = p.h + 0.25;
    const capTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(p.w + 0.26, 0.18, p.w + 0.26)), mats.porcelain);
    capTop.position.y = p.h + 0.37;

    // 正面立体雕琢尖拱大理石凹龛（100% 删除配电箱发光蓝方块！）
    const nW = p.w * 0.44;
    const nH = p.h * 0.30;
    const nHalf = nW * 0.5;
    const nSpring = nH * 0.66;
    const nFrameW = 0.095;
    const nicheFrameShape = new THREE.Shape();
    nicheFrameShape.moveTo(-(nHalf + nFrameW), 0);
    nicheFrameShape.lineTo(-(nHalf + nFrameW), nSpring);
    nicheFrameShape.quadraticCurveTo(-(nHalf + nFrameW), nH * 0.92, 0, nH + nFrameW * 1.2);
    nicheFrameShape.quadraticCurveTo(nHalf + nFrameW, nH * 0.92, nHalf + nFrameW, nSpring);
    nicheFrameShape.lineTo(nHalf + nFrameW, 0);
    nicheFrameShape.lineTo(nHalf, 0);
    nicheFrameShape.lineTo(nHalf, nSpring);
    nicheFrameShape.quadraticCurveTo(nHalf, nH * 0.88, 0, nH);
    nicheFrameShape.quadraticCurveTo(-nHalf, nH * 0.88, -nHalf, nSpring);
    nicheFrameShape.lineTo(-nHalf, 0);
    nicheFrameShape.closePath();

    const nicheFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(nicheFrameShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.018,
      bevelSegments: 2,
      curveSegments: 12,
    }));
    const nicheBackShape = new THREE.Shape();
    nicheBackShape.moveTo(-nHalf, 0);
    nicheBackShape.lineTo(-nHalf, nSpring);
    nicheBackShape.quadraticCurveTo(-nHalf, nH * 0.88, 0, nH);
    nicheBackShape.quadraticCurveTo(nHalf, nH * 0.88, nHalf, nSpring);
    nicheBackShape.lineTo(nHalf, 0);
    nicheBackShape.closePath();
    const nicheBackGeo = tracker.geo(new THREE.ShapeGeometry(nicheBackShape, 12));

    const nicheGroup = new THREE.Group();
    nicheGroup.position.set(0, p.h * 0.18, p.w * 0.502);
    const nicheFrame = new THREE.Mesh(nicheFrameGeo, mats.porcelainQuoin);
    const nicheBack = new THREE.Mesh(nicheBackGeo, mats.stoneShadow);
    nicheBack.position.z = 0.015;
    const nicheSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(nW + 0.24, 0.09, 0.14)), mats.porcelainQuoin);
    nicheSill.position.set(0, -0.04, 0.05);
    const nicheRosette = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(nW * 0.24, 0.022, 8, 16)), mats.goldTrim);
    nicheRosette.position.set(0, nH * 0.62, 0.032);
    nicheGroup.add(nicheFrame, nicheBack, nicheSill, nicheRosette);

    pg.add(plinth, plinthCap, shaft, waistStone, waistSapphire, waistGoldA, waistGoldB, capA, capGold, capTop, nicheGroup);

    // 外副塔顶配 36 段哑光鱼鳞石板瓦弧形尖塔与优雅冰晶尖饰（告别 4 棱雪糕筒！）
    if (!p.isMain) {
      const spireRoof = buildFlaredGothicSpire(THREE, tracker, mats, {
        radius: 0.82,
        height: 2.35,
        sides: 36,
        withFinial: false,
      });
      spireRoof.position.y = p.h + 0.46;
      const finialCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.06, 0.18, 12)), mats.goldTrim);
      finialCup.position.y = p.h + 2.84;
      const finialCrystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.20, 0)), mats.iceCrystal);
      finialCrystal.scale.set(0.75, 1.75, 0.75);
      finialCrystal.position.y = p.h + 3.16;
      pg.add(spireRoof, finialCup, finialCrystal);
    }

    gateGroup.add(pg);
  });

  // 4 盏阿斯拉学院正门与副塔石柱挂装哥特锻铁提灯（精准锚固于石柱实心棱角，零穿模飘旗/铁门/狮鹫，自带暖金双层体积光晕与柔和光锥！）
  const gateLanterns = [];
  [
    { anchorPos: [-2.825, 4.18, 0.825], hangPos: [-2.48, 3.85, 0.95], scale: 1.06, phase: 0.4 },
    { anchorPos: [ 2.825, 4.18, 0.825], hangPos: [ 2.48, 3.85, 0.95], scale: 1.06, phase: 1.9 },
    { anchorPos: [-9.26,  3.44, 0.66],  hangPos: [-9.64, 3.12, 0.92], scale: 0.96, phase: 3.3 },
    { anchorPos: [ 9.26,  3.44, 0.66],  hangPos: [ 9.64, 3.12, 0.92], scale: 0.96, phase: 4.7 },
  ].forEach((spec) => {
    const gl = buildGatePillarLantern(THREE, tracker, worldTex, mats, spec);
    gateGroup.add(gl.group);
    gateLanterns.push(gl);
  });

  // 左右一对博物馆级雪瓷大理石狮鹫雕像（立于内主双塔顶端 y = 7.26，英姿 3/4 守护转向 ±0.36 rad！）
  const griffinGeoPack = createGriffinGeoPack(THREE, tracker);
  const griffins = [];
  [-1, 1].forEach((side) => {
    const griffin = buildGriffinStatue(THREE, tracker, mats, side, griffinGeoPack);
    griffin.root.position.set(side * 3.65, 7.26, 0);
    griffin.root.scale.setScalar(0.96);
    griffin.root.rotation.y = side * -0.36;
    gateGroup.add(griffin.root);
    griffins.push(griffin);
  });

  // 门楼两侧精雕哥特大理石基座迎宾狮鹫卫士（z = 2.12 即世界 z = -5.48，底足收至 1.76×1.80，scale=0.94 + 内转 ±0.24 rad 左右双翼彻底避让飘旗与门墩！）
  [-1, 1].forEach((side) => {
    const pedGroup = new THREE.Group();
    pedGroup.position.set(side * 3.65, 0, 2.12);

    const pedFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76, 0.24, 1.80)), mats.stoneShadow);
    pedFoot.position.y = 0.12;
    pedFoot.receiveShadow = true;
    const pedSubBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.62, 0.14, 1.66)), mats.porcelainQuoin);
    pedSubBase.position.y = 0.31;
    const pedBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.44, 0.88, 1.48)), mats.porcelain);
    pedBody.position.y = 0.82;
    pedBody.castShadow = true;
    pedBody.receiveShadow = true;
    // 四面立体凹龛、四角哥特壁棱与香槟金星徽浮雕
    const pedRecessZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.56, 1.51)), mats.stoneShadow);
    pedRecessZ.position.y = 0.82;
    const pedRecessX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.47, 0.56, 1.02)), mats.stoneShadow);
    pedRecessX.position.y = 0.82;
    const pedBlueBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.50, 0.08, 1.54)), mats.royalBlue);
    pedBlueBand.position.y = 1.24;
    const pedRosetteF = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.022, 8, 18)), mats.goldTrim);
    pedRosetteF.position.set(0, 0.82, 0.765);
    const pedRosetteStud = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.06, 0)), mats.goldTrim);
    pedRosetteStud.position.set(0, 0.82, 0.768);
    // 顶部多层哥特檐口线脚与香槟金冠饰
    const pedCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.60, 0.10, 1.64)), mats.porcelainQuoin);
    pedCornice.position.y = 1.32;
    const pedGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.68, 0.06, 1.72)), mats.goldTrim);
    pedGoldTrim.position.y = 1.39;
    const pedTopSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.58, 0.07, 1.62)), mats.porcelain);
    pedTopSlab.position.y = 1.45;
    pedGroup.add(
      pedFoot, pedSubBase, pedBody, pedRecessZ, pedRecessX, pedBlueBand,
      pedRosetteF, pedRosetteStud, pedCornice, pedGoldTrim, pedTopSlab
    );

    const guardGriffin = buildGriffinStatue(THREE, tracker, mats, side, griffinGeoPack);
    guardGriffin.root.position.set(0, 1.485, 0.08);
    guardGriffin.root.scale.setScalar(0.94);
    guardGriffin.root.rotation.y = side * -0.24;
    pedGroup.add(guardGriffin.root);

    gateGroup.add(pedGroup);
    griffins.push(guardGriffin);
  });

  // 优雅纤细的哥特尖拱卷草锻铁镂空门楣（彻底删除粗黑半圆铁管与厚重实心黑梁！）
  const makePointedArchRail = (spanX, baseY, apexY, radius, mat) => {
    const leftCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-spanX, baseY, 0),
      new THREE.Vector3(-spanX * 0.92, baseY + (apexY - baseY) * 0.68, 0),
      new THREE.Vector3(0, apexY, 0)
    );
    const rightCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(spanX, baseY, 0),
      new THREE.Vector3(spanX * 0.92, baseY + (apexY - baseY) * 0.68, 0),
      new THREE.Vector3(0, apexY, 0)
    );
    const mL = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(leftCurve, 26, radius, 8, false)), mat);
    const mR = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(rightCurve, 26, radius, 8, false)), mat);
    gateGroup.add(mL, mR);
    return { leftCurve, rightCurve };
  };

  // 双层纤细哥特尖拱铁艺主轨 + 鎏金内细轨
  const outerIronRail = makePointedArchRail(3.05, 6.42, 10.22, 0.046, mats.iron);
  const innerIronRail = makePointedArchRail(2.58, 6.42, 9.52, 0.030, mats.iron);
  makePointedArchRail(2.74, 6.42, 9.78, 0.018, mats.goldTrim);

  // 拱圈之间优雅卷草锻铁镂空 S 涡卷花饰（每侧 6 组对称卷草涡环）
  [-1, 1].forEach((side) => {
    const outerC = side < 0 ? outerIronRail.leftCurve : outerIronRail.rightCurve;
    const innerC = side < 0 ? innerIronRail.leftCurve : innerIronRail.rightCurve;
    for (let k = 0; k < 5; k++) {
      const t0 = 0.08 + k * 0.16;
      const t1 = Math.min(0.84, t0 + 0.14);
      const pOut0 = outerC.getPoint(t0);
      const pIn0 = innerC.getPoint(t0);
      const pOut1 = outerC.getPoint(t1);
      const pIn1 = innerC.getPoint(t1);
      const midA = pIn0.clone().lerp(pOut1, 0.5);
      const midB = pOut0.clone().lerp(pIn1, 0.5);
      const sCurve = new THREE.CatmullRomCurve3([pIn0, midB, midA, pOut1]);
      const sScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sCurve, 12, 0.018, 6, false)), mats.iron);
      gateGroup.add(sScroll);

      const curlCenter = pIn0.clone().lerp(pOut0, 0.5).lerp(pIn1.clone().lerp(pOut1, 0.5), 0.5);
      const curlRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.014, 6, 14)), k % 2 === 0 ? mats.goldTrim : mats.iron);
      curlRing.position.copy(curlCenter);
      gateGroup.add(curlRing);
    }
  });

  // 纤细镂空横楣花带（双细铁杆 + 交替卷草圆环，告别厚黑方梁！）
  const transomLo = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.9, 0.065, 0.10)), mats.iron);
  transomLo.position.set(0, 6.38, 0);
  const transomHi = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.9, 0.065, 0.10)), mats.iron);
  transomHi.position.set(0, 6.76, 0);
  const transomGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.85, 0.032, 0.12)), mats.goldTrim);
  transomGold.position.set(0, 6.57, 0);
  gateGroup.add(transomLo, transomHi, transomGold);
  const friezeRingGeo = tracker.geo(new THREE.TorusGeometry(0.145, 0.016, 6, 16));
  for (let i = -8; i <= 8; i++) {
    const r = new THREE.Mesh(friezeRingGeo, i % 2 === 0 ? mats.iron : mats.goldTrim);
    r.position.set(i * 0.34, 6.57, 0);
    gateGroup.add(r);
  }

  // 拱顶中央鎏金「ASRA」阿斯拉校徽圆盘（CanvasTexture ①，精雕皇冠尖饰，零孤立悬浮黄菱形！）
  const crestPivot = new THREE.Group();
  crestPivot.position.set(0, 9.65, 0.14);
  const crestFrame = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.14, 0.105, 12, 36)), mats.goldTrim);
  const crestBack = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.12, 1.12, 0.14, 32)), mats.royalBlue);
  crestBack.rotation.x = Math.PI * 0.5;
  const crestFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(crestTex ? { map: crestTex, emissiveMap: crestTex } : {}),
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.24,
    transparent: true,
    roughness: 0.30,
    metalness: 0.24,
  }));
  const crestFront = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.08, 36)), crestFaceMat);
  crestFront.position.z = 0.085;
  // 紧贴校徽顶缘的雅致哥特卷草小冠饰（无缝衔接，彻底消除孤立黄菱形）
  const crownNeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.26, 0.34, 0.16, 12)), mats.goldTrim);
  crownNeck.position.y = 1.24;
  const crestSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.18, 0.92, 12)), mats.iceCrystal);
  crestSpire.position.y = 1.76;
  const crestTipBead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.085, 12, 10)), mats.goldTrim);
  crestTipBead.position.y = 2.24;
  crestPivot.add(crestFrame, crestBack, crestFront, crownNeck, crestSpire, crestTipBead);

  // 报到碑激活时在阿斯拉校徽周围绽放的双层旋转魔法光环！
  const crestMagicRingA = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.56, 0.048, 8, 44)),
    tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }))
  );
  const crestMagicRingB = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.94, 0.032, 8, 36)),
    tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }))
  );
  const crestHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const crestHalo = new THREE.Sprite(crestHaloMat);
  crestHalo.scale.set(4.0, 4.0, 1);
  crestPivot.add(crestMagicRingA, crestMagicRingB, crestHalo);
  gateGroup.add(crestPivot);

  // 半敞开的左右精雕哥特卷草锻铁大门扇（弧形顶轨 + 三叶拱饰 + 上下 S 卷草花纹 + 鎏金校徽）
  const spearGeo = tracker.geo(new THREE.ConeGeometry(0.062, 0.28, 8));
  const trefoilGeo = tracker.geo(new THREE.TorusGeometry(0.125, 0.015, 6, 14, Math.PI));
  [-1, 1].forEach((side) => {
    const leaf = new THREE.Group();
    leaf.position.set(side * 2.82, 0.36, 0);
    leaf.rotation.y = side * -0.52;

    // 侧框竖柱与铰链铁扣
    const hingeStile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.095, 5.15, 0.095)), mats.iron);
    hingeStile.position.set(-side * 0.06, 2.58, 0);
    const lockStile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 5.65, 0.085)), mats.iron);
    lockStile.position.set(-side * 2.34, 2.82, 0);
    const frameBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 0.10, 0.08)), mats.iron);
    frameBot.position.set(-side * 1.20, 0.24, 0);
    const frameLockLo = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 0.075, 0.075)), mats.iron);
    frameLockLo.position.set(-side * 1.20, 1.38, 0);
    const frameMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 0.085, 0.075)), mats.iron);
    frameMid.position.set(-side * 1.20, 2.52, 0);
    const frameUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 0.07, 0.07)), mats.iron);
    frameUpper.position.set(-side * 1.20, 4.62, 0);
    leaf.add(hingeStile, lockStile, frameBot, frameLockLo, frameMid, frameUpper);

    // 优雅向门心昂扬弯曲的锻铁顶轨
    const topArcCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-side * 0.06, 5.02, 0),
      new THREE.Vector3(-side * 1.25, 5.26, 0),
      new THREE.Vector3(-side * 2.34, 5.62, 0)
    );
    leaf.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(topArcCurve, 18, 0.042, 8, false)), mats.iron));

    // 8 根渐高矛尖铁栅条 + 顶部哥特小尖拱饰带
    for (let b = 0; b < 8; b++) {
      const frac = (b + 0.5) / 8;
      const bx = -side * (0.14 + frac * 2.12);
      const topY = 5.02 + Math.pow(frac, 1.25) * 0.58;
      const barH = topY - 0.24;
      const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.028, barH, 8)), mats.iron);
      bar.position.set(bx, 0.24 + barH * 0.5, 0);
      const tip = new THREE.Mesh(spearGeo, mats.goldTrim);
      tip.position.set(bx, topY + 0.16, 0);
      leaf.add(bar, tip);

      if (b < 7) {
        const archlet = new THREE.Mesh(trefoilGeo, mats.iron);
        archlet.position.set(bx - side * 0.135, 4.62, 0);
        leaf.add(archlet);
      }
    }

    // 门扇上下两层哥特 S 卷草锻铁花饰（TubeGeometry 对称卷草涡卷）
    const addLeafScroll = (yCenter, spanH) => {
      for (const dir of [-1, 1]) {
        const sc = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-side * 1.20, yCenter, 0),
          new THREE.Vector3(-side * (1.20 + dir * 0.42), yCenter + spanH * 0.42, 0),
          new THREE.Vector3(-side * (1.20 + dir * 0.86), yCenter + spanH * 0.14, 0),
          new THREE.Vector3(-side * (1.20 + dir * 0.68), yCenter - spanH * 0.34, 0),
          new THREE.Vector3(-side * (1.20 + dir * 0.36), yCenter - spanH * 0.18, 0),
        ]);
        leaf.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sc, 16, 0.020, 6, false)), mats.iron));
      }
    };
    addLeafScroll(0.82, 0.86);
    addLeafScroll(3.62, 1.25);

    // 门扇中央镂空鎏金阿斯拉星徽
    const scrollRingOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42, 0.032, 8, 24)), mats.goldTrim);
    scrollRingOuter.position.set(-side * 1.20, 3.62, 0);
    const scrollRingInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.26, 0.020, 8, 20)), mats.iron);
    scrollRingInner.position.set(-side * 1.20, 3.62, 0);
    const medStarV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.56, 0.035)), mats.goldTrim);
    medStarV.position.set(-side * 1.20, 3.62, 0);
    const medStarH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.04, 0.035)), mats.goldTrim);
    medStarH.position.set(-side * 1.20, 3.62, 0);
    leaf.add(scrollRingOuter, scrollRingInner, medStarV, medStarH);

    gateGroup.add(leaf);
  });

  // 两侧副跨雪瓷矮墙与通透哥特锻铁护栏（后方彻底敞开，展露雪松庭院纵深！）
  const fenceBarGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 2.65, 8));
  [
    { x0: -8.0, x1: -4.4 },
    { x0: 4.4, x1: 8.0 },
    { x0: -18.2, x1: -9.2 },
    { x0: 9.2, x1: 18.2 },
  ].forEach(({ x0, x1 }) => {
    const span = x1 - x0;
    const midX = (x0 + x1) * 0.5;
    const wall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(span, 1.12, 0.56)), mats.porcelainWarm);
    wall.position.set(midX, 0.56, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(span + 0.14, 0.14, 0.70)), mats.porcelainQuoin);
    coping.position.set(midX, 1.19, 0);
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(span, 0.07, 0.07)), mats.iron);
    railTop.position.set(midX, 3.85, 0);
    const railMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(span, 0.045, 0.055)), mats.iron);
    railMid.position.set(midX, 3.52, 0);
    const railLo = railTop.clone();
    railLo.position.y = 1.48;
    gateGroup.add(wall, coping, railTop, railMid, railLo);

    const cnt = Math.max(4, Math.floor(span / 0.42));
    for (let i = 0; i <= cnt; i++) {
      const fx = x0 + (i / cnt) * span;
      const bar = new THREE.Mesh(fenceBarGeo, mats.iron);
      bar.position.set(fx, 2.66, 0);
      const spear = new THREE.Mesh(spearGeo, mats.goldTrim);
      spear.position.set(fx, 4.06, 0);
      gateGroup.add(bar, spear);
      if (i < cnt && i % 2 === 0) {
        const fRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.015, 6, 12)), mats.goldTrim);
        fRing.position.set(fx + (span / cnt) * 0.5, 3.68, 0);
        gateGroup.add(fRing);
      }
    }
  });

  // ==========================================================================
  // 1.3 西雪庭主景 —— 精雕巴洛克冰晶喷泉 (x = -6.45, z = -3.25, scale = 0.90，彻底避让西迎宾狮鹫石座与西告示亭！)
  // ==========================================================================
  const FOUNTAIN_X = -6.45;
  const FOUNTAIN_Z = -3.25;
  const FOUNTAIN_SCALE = 0.90;
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(FOUNTAIN_X, 0, FOUNTAIN_Z);
  fountainGroup.scale.setScalar(FOUNTAIN_SCALE);
  group.add(fountainGroup);

  // 高分段精雕旋体大理石水池壁与内凹深海蓝池底（透见半透明水波）
  const basinProfile = [
    new THREE.Vector2(2.14, 0.0),
    new THREE.Vector2(2.14, 0.14),
    new THREE.Vector2(1.98, 0.20),
    new THREE.Vector2(1.94, 0.48),
    new THREE.Vector2(2.08, 0.56),
    new THREE.Vector2(2.08, 0.65),
    new THREE.Vector2(1.72, 0.65),
    new THREE.Vector2(1.66, 0.56),
    new THREE.Vector2(1.64, 0.22),
  ];
  const poolBasin = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(basinProfile, 32)), mats.porcelain);
  poolBasin.castShadow = true;
  poolBasin.receiveShadow = true;
  const poolGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.98, 0.036, 10, 32)), mats.goldTrim);
  poolGoldRim.rotation.x = Math.PI * 0.5;
  poolGoldRim.position.y = 0.56;
  const poolFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x17488a,
    roughness: 0.42,
    metalness: 0.08,
  }));
  const poolFloor = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.65, 32)), poolFloorMat);
  poolFloor.rotation.x = -Math.PI * 0.5;
  poolFloor.position.y = 0.23;
  fountainGroup.add(poolBasin, poolGoldRim, poolFloor);

  // 新版 3A 水面引擎：主池 (r=1.66) + 中碗 (r=0.90) + 顶碗 (r=0.48)
  // 融合 Beer-Lambert 光学吸收、雪瓷/皇家蓝/香槟金马赛克池底、RGB 焦散、中柱接触 AO/泡沫与动态周期水落涟漪
  const fountainWater = H.createWaterPlane(tracker, {
    shape: 'circle',
    radius: 1.66,
    preset: 'fountain',
    bedStyle: 'mosaic',
    maxDepth: 0.68,
    waveAmp: 0.24,
    flowSpeed: 0.36,
    moonPath: false,
    obstacles: [
      { x: FOUNTAIN_X, z: FOUNTAIN_Z, r: 0.42 * FOUNTAIN_SCALE, kind: 0 },
    ],
    lanterns: [
      { x: FOUNTAIN_X, y: 2.65 * FOUNTAIN_SCALE, z: FOUNTAIN_Z, color: 0x7dd3fc, intensity: 0.34 },
      { x: -8.15, y: 3.85, z: -6.15, color: 0x60a5fa, intensity: 0.28 },
      { x: -10.80, y: 3.35, z: -3.35, color: 0xffcf7d, intensity: 0.26 },
    ],
  });
  fountainWater.mesh.position.y = 0.52;

  const tier1Water = H.createWaterPlane(tracker, {
    shape: 'circle',
    radius: 0.90,
    preset: 'fountain',
    bedStyle: 'mosaic',
    maxDepth: 0.44,
    waveAmp: 0.14,
    flowSpeed: 0.40,
    moonPath: false,
    obstacles: [
      { x: FOUNTAIN_X, z: FOUNTAIN_Z, r: 0.25 * FOUNTAIN_SCALE, kind: 0 },
    ],
  });
  tier1Water.mesh.position.y = 1.60;

  const tier2Water = H.createWaterPlane(tracker, {
    shape: 'circle',
    radius: 0.48,
    preset: 'fountain',
    bedStyle: 'mosaic',
    maxDepth: 0.36,
    waveAmp: 0.10,
    flowSpeed: 0.44,
    moonPath: false,
    obstacles: [
      { x: FOUNTAIN_X, z: FOUNTAIN_Z, r: 0.12 * FOUNTAIN_SCALE, kind: 0 },
    ],
  });
  tier2Water.mesh.position.y = 2.40;
  fountainGroup.add(fountainWater.mesh, tier1Water.mesh, tier2Water.mesh);

  // 预计算喷泉主池 12 处水丝带落点 + 中碗/顶碗周期落水波纹世界坐标（同步 scale=0.90，每帧零 GC）
  const fountainWaters = [fountainWater, tier1Water, tier2Water];
  const fountainMainDropPts = [];
  for (let i = 0; i < 6; i++) {
    const a1 = (i / 6) * Math.PI * 2;
    fountainMainDropPts.push({
      x: FOUNTAIN_X + Math.cos(a1) * 1.18 * FOUNTAIN_SCALE,
      z: FOUNTAIN_Z + Math.sin(a1) * 1.18 * FOUNTAIN_SCALE,
      strength: 0.78,
    });
    const a2 = a1 + Math.PI / 6;
    fountainMainDropPts.push({
      x: FOUNTAIN_X + Math.cos(a2) * 1.28 * FOUNTAIN_SCALE,
      z: FOUNTAIN_Z + Math.sin(a2) * 1.28 * FOUNTAIN_SCALE,
      strength: 0.62,
    });
  }
  const fountainTier1DropPts = [0, 1, 2].map((i) => {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    return { x: FOUNTAIN_X + Math.cos(a) * 0.56 * FOUNTAIN_SCALE, z: FOUNTAIN_Z + Math.sin(a) * 0.56 * FOUNTAIN_SCALE };
  });
  const fountainTier2DropPts = [0, 1, 2].map((i) => {
    const a = (i / 3) * Math.PI * 2 + 0.85;
    return { x: FOUNTAIN_X + Math.cos(a) * 0.22 * FOUNTAIN_SCALE, z: FOUNTAIN_Z + Math.sin(a) * 0.22 * FOUNTAIN_SCALE };
  });

  // 高分段古典旋体雕花喷泉中心立柱与双层莲瓣水盘
  const fPedestalProfile = [
    new THREE.Vector2(0.002, 0.22),
    new THREE.Vector2(0.54, 0.22),
    new THREE.Vector2(0.46, 0.44),
    new THREE.Vector2(0.32, 0.68),
    new THREE.Vector2(0.24, 1.05),
    new THREE.Vector2(0.34, 1.24),
    new THREE.Vector2(0.52, 1.36),
    new THREE.Vector2(1.02, 1.54),
    new THREE.Vector2(1.05, 1.64),
    new THREE.Vector2(0.92, 1.64),
    new THREE.Vector2(0.84, 1.54),
    new THREE.Vector2(0.26, 1.54),
    new THREE.Vector2(0.22, 1.88),
    new THREE.Vector2(0.28, 2.12),
    new THREE.Vector2(0.58, 2.34),
    new THREE.Vector2(0.60, 2.43),
    new THREE.Vector2(0.50, 2.43),
    new THREE.Vector2(0.42, 2.34),
    new THREE.Vector2(0.18, 2.36),
    new THREE.Vector2(0.002, 2.46),
  ];
  const fSculptColumn = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(fPedestalProfile, 32)), mats.statueMarble);
  fSculptColumn.castShadow = true;
  fSculptColumn.receiveShadow = true;
  const tier1Gold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.03, 0.028, 10, 32)), mats.goldTrim);
  tier1Gold.rotation.x = Math.PI * 0.5;
  tier1Gold.position.y = 1.60;
  const tier2Gold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.59, 0.022, 8, 28)), mats.goldTrim);
  tier2Gold.rotation.x = Math.PI * 0.5;
  tier2Gold.position.y = 2.40;
  const lotusCrystal = H.createCrystalCluster(tracker, { scale: 0.46, color: 0x93ddff, emissive: 0x0284c7 });
  lotusCrystal.group.position.y = 2.46;
  fountainGroup.add(fSculptColumn, tier1Gold, tier2Gold, lotusCrystal.group);

  // 半透明柔边动态弧线水丝带（NormalBlending + GLSL 高斯羽化边 + 流动水花纹，彻底告别不透明塑料面条！）
  const waterRibbonMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSpring: { value: 0 },
      uBaseCol: { value: new THREE.Color(0x7fd4ff) },
      uFoamCol: { value: new THREE.Color(0xeaf8ff) },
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
      uniform float uSpring;
      uniform vec3 uBaseCol;
      uniform vec3 uFoamCol;
      varying vec2 vUv;
      void main() {
        // 丝带横向柔和羽化边缘（两侧完全透明无硬切线！）
        float edge = sin(clamp(vUv.x, 0.0, 1.0) * 3.14159265);
        float softEdge = pow(edge, 1.45);
        // 沿弧线向下高速流淌的细密水丝与晶莹水沫
        float streamA = 0.5 + 0.5 * sin(vUv.y * 26.0 - uTime * 9.5 + sin(vUv.x * 9.0) * 1.4);
        float streamB = 0.5 + 0.5 * cos(vUv.y * 44.0 - uTime * 13.0 - vUv.x * 12.0);
        float foamStreak = smoothstep(0.42, 0.94, streamA * 0.62 + streamB * 0.38);
        // 起落两端自然淡入淡出
        float endFade = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        vec3 col = mix(uBaseCol, uFoamCol, foamStreak * 0.65);
        vec3 prism = vec3(
          0.78 + 0.22 * sin(vUv.y * 8.0 - uTime * 2.5),
          0.86 + 0.14 * sin(vUv.y * 8.0 - uTime * 2.5 + 2.09),
          0.96
        );
        col = mix(col, col * prism, uSpring * 0.45);
        float alpha = softEdge * endFade * (0.24 + foamStreak * 0.42);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.68));
      }
    `,
  }));

  // 6 股顶部晶莲抛物线水丝带（落于主池 r=1.18m 与涟漪中心精准对齐）+ 6 股中盘溢流水丝带
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const upperCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(ca * 0.16, 2.74, sa * 0.16),
      new THREE.Vector3(ca * 0.78, 3.16, sa * 0.78),
      new THREE.Vector3(ca * 1.18, 0.52, sa * 1.18)
    );
    const upperRibbon = new THREE.Mesh(createWaterRibbonGeo(THREE, tracker, upperCurve, 0.052, 0.145, 22), waterRibbonMat);
    upperRibbon.renderOrder = 3;
    fountainGroup.add(upperRibbon);

    const a2 = a + Math.PI / 6;
    const c2 = Math.cos(a2), s2 = Math.sin(a2);
    const midCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(c2 * 0.96, 1.60, s2 * 0.96),
      new THREE.Vector3(c2 * 1.18, 1.38, s2 * 1.18),
      new THREE.Vector3(c2 * 1.28, 0.52, s2 * 1.28)
    );
    const midRibbon = new THREE.Mesh(createWaterRibbonGeo(THREE, tracker, midCurve, 0.075, 0.14, 14), waterRibbonMat);
    midRibbon.renderOrder = 3;
    fountainGroup.add(midRibbon);
  }

  // 模式 B（初春彩虹晶雾态）：柔边水彩霓虹光雾弧（零硬塑料圆管！默认凛冬态隐藏）
  const rainbowVeilGeo = tracker.geo(new THREE.RingGeometry(1.72, 2.38, 48, 1, 0, Math.PI));
  const rainbowVeilMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uOpacity: { value: 0.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vPos;
      void main() {
        vPos = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vPos;
      void main() {
        if (uOpacity <= 0.005) discard;
        float r = length(vPos);
        float bandT = clamp((r - 1.72) / 0.66, 0.0, 1.0);
        float radialFade = sin(bandT * 3.14159265);
        float ang = atan(vPos.y, vPos.x);
        float arcFade = smoothstep(0.05, 0.42, ang) * smoothstep(3.09, 2.72, ang);
        vec3 col = 0.56 + 0.44 * cos(6.28318 * (bandT * 0.78 + vec3(0.0, 0.33, 0.67)));
        float shimmer = 0.88 + 0.12 * sin(ang * 8.0 - uTime * 1.6);
        float alpha = pow(radialFade, 1.5) * arcFade * uOpacity * shimmer * 0.48;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const rainbowVeilMesh = new THREE.Mesh(rainbowVeilGeo, rainbowVeilMat);
  rainbowVeilMesh.position.set(0, 1.28, 0);
  rainbowVeilMesh.rotation.y = 0.22;
  rainbowVeilMesh.visible = false;
  rainbowVeilMesh.renderOrder = 4;
  fountainGroup.add(rainbowVeilMesh);

  // 落点白色柔雾水花 + 细腻星霜晶尘 GPU Points 粒子（彻底告别浮空八边形 Debug 线框环与硬边方块纸屑！）
  const mistCount = 72;
  const mPos = new Float32Array(mistCount * 3);
  const mPhase = new Float32Array(mistCount);
  const mKind = new Float32Array(mistCount); // 0 = 落点水花白雾, 1 = 喷泉晶莲环绕冰雾星尘
  const mSize = new Float32Array(mistCount);
  for (let i = 0; i < mistCount; i++) {
    const isSplash = i < 42;
    mKind[i] = isSplash ? 0.0 : 1.0;
    if (isSplash) {
      const jet = i % 6;
      const a = (jet / 6) * Math.PI * 2 + ((i % 7) - 3) * 0.06;
      const rad = 1.18 + ((i % 5) - 2) * 0.06;
      mPos[i * 3] = Math.cos(a) * rad;
      mPos[i * 3 + 1] = 0.56;
      mPos[i * 3 + 2] = Math.sin(a) * rad;
      mSize[i] = 16.0 + (i % 4) * 5.0;
    } else {
      const k = i - 42;
      const a = (k / 30) * Math.PI * 2;
      const rad = 0.32 + (k % 5) * 0.22;
      mPos[i * 3] = Math.cos(a) * rad;
      mPos[i * 3 + 1] = 2.35 + (k % 4) * 0.24;
      mPos[i * 3 + 2] = Math.sin(a) * rad;
      mSize[i] = 10.0 + (k % 4) * 3.5;
    }
    mPhase[i] = (i * 0.37) % 1.0;
  }
  const fMistGeo = tracker.geo(new THREE.BufferGeometry());
  fMistGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  fMistGeo.setAttribute('aPhase', new THREE.BufferAttribute(mPhase, 1));
  fMistGeo.setAttribute('aKind', new THREE.BufferAttribute(mKind, 1));
  fMistGeo.setAttribute('aSize', new THREE.BufferAttribute(mSize, 1));

  const pixelRatio = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const fMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSpring: { value: 0 },
      uPulse: { value: 0 },
      uPixelRatio: { value: pixelRatio },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      attribute float aKind;
      attribute float aSize;
      uniform float uTime;
      uniform float uSpring;
      uniform float uPulse;
      uniform float uPixelRatio;
      varying float vAlpha;
      varying float vKind;
      varying float vPhase;
      void main() {
        vKind = aKind;
        vPhase = aPhase;
        vec3 p = position;
        if (aKind < 0.5) {
          float cyc = fract(uTime * 0.92 + aPhase);
          float spread = cyc * 0.26;
          vec2 dir = normalize(p.xz + vec2(0.0001));
          p.x += dir.x * spread + sin(uTime * 3.0 + aPhase * 12.0) * 0.04;
          p.z += dir.y * spread + cos(uTime * 2.7 + aPhase * 10.0) * 0.04;
          p.y += sin(cyc * 3.14159265) * 0.42;
          vAlpha = sin(cyc * 3.14159265) * 0.58;
        } else {
          float cyc = fract(uTime * 0.32 + aPhase);
          float ang = uTime * 0.38 + aPhase * 6.28318;
          float r = length(p.xz) + cyc * 0.22;
          p.x = cos(ang) * r;
          p.z = sin(ang) * r;
          p.y += cyc * 1.05;
          vAlpha = sin(cyc * 3.14159265) * (0.46 + uPulse * 0.32);
        }
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (10.0 / max(2.0, -mv.z)), 2.0, 26.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uSpring;
      varying float vAlpha;
      varying float vKind;
      varying float vPhase;
      void main() {
        vec2 c = (gl_PointCoord - 0.5) * 2.0;
        float r = length(c);
        if (r > 1.0) discard;
        // 柔和圆形高斯水雾软点（零硬边方块！）
        float soft = exp(-r * r * 3.8) * (1.0 - r);
        vec3 col = vKind < 0.5
          ? vec3(0.92, 0.97, 1.0)
          : mix(vec3(0.76, 0.93, 1.0), 0.68 + 0.32 * cos(6.28318 * (vPhase + vec3(0.0, 0.33, 0.67))), uSpring);
        gl_FragColor = vec4(col, clamp(soft * vAlpha, 0.0, 0.72));
      }
    `,
  }));
  const fountainMistPoints = new THREE.Points(fMistGeo, fMistMat);
  fountainMistPoints.renderOrder = 4;
  fountainGroup.add(fountainMistPoints);

  // 1.4 4 座对称冰晶魔导火炬立柱（已移除从左右告示亭屋顶后冒出的 ±12.2 冗余中排火炬！）
  const torchPositions = [
    { x: -8.15, z: -6.15, tier: 0 },
    { x: 8.15, z: -6.15, tier: 0 },
    { x: -16.0, z: -6.15, tier: 1 },
    { x: 16.0, z: -6.15, tier: 1 },
  ];
  const torches = torchPositions.map((tp, idx) => {
    const t = buildArcaneTorchPillar(THREE, tracker, worldTex, mats, idx);
    t.group.position.set(tp.x, 0, tp.z);
    t.tier = tp.tier;
    group.add(t.group);
    return t;
  });

  // ==========================================================================
  // 1.5 亮点① 载体 —— 修长高雅八棱哥特尖塔「阿斯拉校徽魔力报到碑」 (x = 5.65, z = -3.35)
  // 高宽比 > 4.6:1，多级阶梯底座 + 凹槽浮雕碑身 + 香槟金六爪星仪灯笼冠顶（0 蓝胶带、0 橄榄绿炮弹帽！）
  // ==========================================================================
  const obeliskGroup = new THREE.Group();
  obeliskGroup.position.set(5.65, 0, -3.35);
  obeliskGroup.rotation.y = -0.18;
  group.add(obeliskGroup);

  // 多级倒角八角阶梯基座（LatheGeometry 精雕线脚）
  const obBaseProfile = [
    new THREE.Vector2(1.24, 0.0),
    new THREE.Vector2(1.24, 0.14),
    new THREE.Vector2(1.16, 0.19),
    new THREE.Vector2(0.98, 0.21),
    new THREE.Vector2(0.98, 0.36),
    new THREE.Vector2(0.90, 0.41),
    new THREE.Vector2(0.76, 0.43),
    new THREE.Vector2(0.76, 0.56),
    new THREE.Vector2(0.66, 0.62),
    new THREE.Vector2(0.002, 0.62),
  ];
  const obBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(obBaseProfile, 8)), mats.porcelainWarm);
  obBase.rotation.y = Math.PI / 8;
  obBase.castShadow = true;
  obBase.receiveShadow = true;
  const obBaseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.026, 8, 8)), mats.goldTrim);
  obBaseGold.rotation.x = Math.PI * 0.5;
  obBaseGold.rotation.z = Math.PI / 8;
  obBaseGold.position.y = 0.58;

  // 雕花八角碑座墩身（y = 0.62..1.42）
  const obPedestal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.49, 0.58, 0.80, 8)), mats.porcelain);
  obPedestal.rotation.y = Math.PI / 8;
  obPedestal.position.y = 1.02;
  obPedestal.castShadow = true;
  obPedestal.receiveShadow = true;
  const obPedCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.55, 0.50, 0.12, 8)), mats.porcelainQuoin);
  obPedCap.rotation.y = Math.PI / 8;
  obPedCap.position.y = 1.44;
  obeliskGroup.add(obBase, obBaseGold, obPedestal, obPedCap);

  // 修长渐细八棱哥特碑身（y = 1.48..4.34，高 2.86m，上径 0.26 / 下径 0.44 -> 碑高宽比 > 4.6:1！）
  const obShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.26, 0.44, 2.86, 8)), mats.porcelain);
  obShaft.rotation.y = Math.PI / 8;
  obShaft.position.y = 2.91;
  obShaft.castShadow = true;
  obShaft.receiveShadow = true;
  obeliskGroup.add(obShaft);

  // 8 条垂直内凹浮雕石槽 + 8 根纤细附壁哥特小柱棱（丰富立体雕琢光影，彻底取代蓝电工胶带！）
  const obFluteGeo = tracker.geo(new THREE.BoxGeometry(0.065, 2.52, 0.04));
  const obRibGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.036, 2.78, 8));
  for (let i = 0; i < 8; i++) {
    const aFace = (i / 8) * Math.PI * 2;
    const aCorner = aFace + Math.PI / 8;
    // 正面留给校徽浮雕，其余 7 面饰深邃竖凹槽
    if (i !== 2) {
      const flute = new THREE.Mesh(obFluteGeo, mats.stoneShadow);
      flute.position.set(Math.cos(aFace) * 0.34, 2.91, Math.sin(aFace) * 0.34);
      flute.rotation.y = -aFace + Math.PI * 0.5;
      obeliskGroup.add(flute);
    }
    const rib = new THREE.Mesh(obRibGeo, mats.porcelainQuoin);
    rib.position.set(Math.cos(aCorner) * 0.365, 2.91, Math.sin(aCorner) * 0.365);
    obeliskGroup.add(rib);
  }

  // 碑顶雕花八角挑檐冠座（y = 4.28..4.48，彻底替代脏橄榄绿炮弹圆锥帽！）
  const obCrownSeatProfile = [
    new THREE.Vector2(0.26, 0.0),
    new THREE.Vector2(0.38, 0.08),
    new THREE.Vector2(0.42, 0.16),
    new THREE.Vector2(0.32, 0.22),
    new THREE.Vector2(0.002, 0.22),
  ];
  const obCrownSeat = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(obCrownSeatProfile, 8)), mats.porcelainQuoin);
  obCrownSeat.rotation.y = Math.PI / 8;
  obCrownSeat.position.y = 4.28;
  const obCrownRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.39, 0.024, 8, 24)), mats.goldTrim);
  obCrownRing.rotation.x = Math.PI * 0.5;
  obCrownRing.position.y = 4.44;
  obeliskGroup.add(obCrownSeat, obCrownRing);

  // 香槟金六爪星仪灯笼冠顶（6 条优雅弯曲金爪拱托起悬浮旋转冰晶！）
  const obLanternCrown = new THREE.Group();
  obLanternCrown.position.y = 4.44;
  for (let c = 0; c < 6; c++) {
    const a = (c / 6) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const clawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.36, 0.0, sa * 0.36),
      new THREE.Vector3(ca * 0.50, 0.34, sa * 0.50),
      new THREE.Vector3(ca * 0.44, 0.74, sa * 0.44),
      new THREE.Vector3(ca * 0.16, 1.02, sa * 0.16),
      new THREE.Vector3(0, 1.12, 0),
    ]);
    const clawMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(clawCurve, 18, 0.024, 8, false)), mats.goldTrim);
    obLanternCrown.add(clawMesh);
  }
  const obUpperBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.45, 0.020, 8, 28)), mats.goldTrim);
  obUpperBand.rotation.x = Math.PI * 0.5;
  obUpperBand.position.y = 0.56;
  const obApexFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.068, 12, 10)), mats.goldTrim);
  obApexFinial.position.y = 1.15;
  const obApexNeedle = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.036, 0.28, 10)), mats.goldTrim);
  obApexNeedle.position.y = 1.32;
  obLanternCrown.add(obUpperBand, obApexFinial, obApexNeedle);
  obeliskGroup.add(obLanternCrown);

  // 碑面精雕校徽感应浮雕圆盘与香槟金托架
  const obCrestMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(crestTex ? { map: crestTex, emissiveMap: crestTex } : {}),
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.42,
    transparent: true,
    roughness: 0.22,
  }));
  const obCrestDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.36, 28)), obCrestMat);
  obCrestDisc.position.set(0, 2.08, 0.425);
  const obCrestRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.38, 0.036, 10, 28)), mats.goldTrim);
  obCrestRim.position.set(0, 2.08, 0.41);
  const obCrestCorbel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.06, 0.20, 8)), mats.porcelainQuoin);
  obCrestCorbel.position.set(0, 1.62, 0.40);
  obeliskGroup.add(obCrestDisc, obCrestRim, obCrestCorbel);

  // 冠顶悬浮旋转冰晶核 + 精细星仪赤道环 + 地面感应波纹环
  const obCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbfeaff,
    emissive: new THREE.Color(0x1658eb),
    emissiveIntensity: 0.78,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const obCrystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), obCrystalMat);
  obCrystal.scale.set(0.82, 1.55, 0.82);
  obCrystal.position.y = 4.96;
  const obOrbitRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.018, 8, 28)), mats.goldTrim);
  obOrbitRing.position.y = 4.96;
  const obWaveMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const obWaveRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.85, 1.15, 36)), obWaveMat);
  obWaveRing.rotation.x = -Math.PI * 0.5;
  obWaveRing.position.y = 0.05;
  obeliskGroup.add(obCrystal, obOrbitRing, obWaveRing);

  // 报到碑晶核 -> 大门校徽的魔力传导流光弧线（精准同步新碑位 5.65, 4.96, -3.35）
  const conduitCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(5.65, 4.96, -3.35),
    new THREE.Vector3(3.1, 8.75, -5.2),
    new THREE.Vector3(0.0, 9.65, -7.46)
  );
  const conduitMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x60c5ff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const conduitBeam = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(conduitCurve, 28, 0.068, 8, false)),
    conduitMat
  );
  group.add(conduitBeam);

  // 1.6 精确出口衔接与 5 处专属地标结构
  const portalOverrides = {
    market: { x: -18.5, z: -1.8, spawnX: -16.2, spawnZ: -1.2, color: 0xf59e0b, radius: 1.55 },
    capital_belltower: { x: -18.5, z: 0.4, spawnX: -16.2, spawnZ: 0.5, color: 0x93c5fd, radius: 1.55 },
    star_festival_plaza: { x: -18.5, z: 2.4, spawnX: -16.2, spawnZ: 2.2, color: 0xfde68a, radius: 1.55 },
    auditorium: { x: 0.0, z: -2.4, spawnX: 0.0, spawnZ: -0.6, color: 0x38bdf8, radius: 1.95 },
    academy_cloister: { x: 18.5, z: 0.2, spawnX: 16.0, spawnZ: 0.4, color: 0x60a5fa, radius: 2.0 },
  };
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );
  spawns.default = [0, 1.35];

  // 左出口 ① 枫丹式王都大道哥特石基双坡牌坊 (near -19.8, -1.8，重铸替代 4 块简陋木方块！)
  const marketArch = new THREE.Group();
  marketArch.position.set(-19.8, 0, -1.8);
  [-0.82, 0.82].forEach((mz) => {
    const mPlinthA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.20, 0.46)), mats.stoneShadow);
    mPlinthA.position.set(0, 0.10, mz);
    const mPlinthB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.42, 0.38)), mats.porcelainQuoin);
    mPlinthB.position.set(0, 0.41, mz);
    const mSockGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.04, 0.40)), mats.goldTrim);
    mSockGold.position.set(0, 0.64, mz);
    const mPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.125, 0.145, 2.92, 8)), mats.darkWood);
    mPost.position.set(0, 2.10, mz);
    mPost.castShadow = true;
    const mCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.10, 0.32)), mats.goldTrim);
    mCap.position.set(0, 3.52, mz);
    // 锻铁卷草斜撑托架
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 2.86, mz),
      new THREE.Vector3(0, 3.24, mz * 0.72),
      new THREE.Vector3(0, 3.48, mz * 0.46),
    ]);
    const mScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bCurve, 10, 0.022, 6, false)), mats.iron);
    marketArch.add(mPlinthA, mPlinthB, mSockGold, mPost, mCap, mScroll);
  });
  const mLint = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.26, 2.24)), mats.darkWood);
  mLint.position.set(0, 3.60, 0);
  const mLintGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.05, 2.30)), mats.goldTrim);
  mLintGold.position.set(0, 3.48, 0);
  // 精致双坡皇家蓝石板瓦顶 + 香槟金脊饰与两端尖饰 + 檐下暖光六角挂灯
  const mSlopeGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.09, 2.54));
  const mSlopeL = new THREE.Mesh(mSlopeGeo, mats.royalRoof);
  mSlopeL.position.set(-0.28, 3.92, 0);
  mSlopeL.rotation.z = 0.56;
  const mSlopeR = new THREE.Mesh(mSlopeGeo, mats.royalRoof);
  mSlopeR.position.set(0.28, 3.92, 0);
  mSlopeR.rotation.z = -0.56;
  const mRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.10, 2.62)), mats.goldTrim);
  mRidge.position.set(0, 4.16, 0);
  [-1.22, 1.22].forEach((fz) => {
    const fTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.05, 0.26, 8)), mats.goldTrim);
    fTip.position.set(0, 4.32, fz);
    marketArch.add(fTip);
  });
  const mLanternRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 6)), mats.iron);
  mLanternRod.position.set(0, 3.30, 0);
  const mLanternHood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.16, 0.12, 6)), mats.iron);
  mLanternHood.position.set(0, 3.12, 0);
  const mLanternMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff7dc,
    emissive: new THREE.Color(0xffbe55),
    emissiveIntensity: 0.92,
    roughness: 0.26,
  }));
  const mLanternGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.10, 0.08, 0.22, 6)), mLanternMat);
  mLanternGlass.position.set(0, 2.96, 0);
  marketArch.add(mLint, mLintGold, mSlopeL, mSlopeR, mRidge, mLanternRod, mLanternHood, mLanternGlass);
  group.add(marketArch);

  // 左出口 ② 旧城区石灯路口 (near -19.7, 0.4)
  const bellLantern = H.createStoneLantern(tracker, { height: 2.05, color: 0x93c5fd, withLight: false });
  bellLantern.group.position.set(-19.7, 0, 0.4);
  group.add(bellLantern.group);

  // 左出口 ③ 星辰祭挂灯街口 (near -19.6, 2.65)
  const festPost = new THREE.Group();
  festPost.position.set(-19.6, 0, 2.65);
  const fPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.11, 3.4, 10)), mats.iron);
  fPole.position.y = 1.7;
  const fArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 0.07, 0.07)), mats.goldTrim);
  fArm.position.set(0.45, 3.25, 0);
  const fGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 0.92,
    roughness: 0.25,
  }));
  const fCapGeo = tracker.geo(new THREE.ConeGeometry(0.095, 0.07, 10));
  const fClampGeo = tracker.geo(new THREE.TorusGeometry(0.044, 0.010, 6, 12));
  const fTasselGeo = tracker.geo(new THREE.ConeGeometry(0.032, 0.08, 8));
  [0.25, 0.65, 0.98].forEach((ox, li) => {
    const ly = 2.95 - li * 0.08;
    const lantern = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 12, 10)), fGlowMat);
    lantern.position.set(ox, ly, 0);
    // 补建鎏金灯帽、垂直垂杆、横臂抱环与灯底小铜坠，彻底消除 3 盏球灯悬空 12–28cm！
    const lCap = new THREE.Mesh(fCapGeo, mats.iron);
    lCap.position.set(ox, ly + 0.155, 0);
    const rodTopY = 3.25;
    const rodBotY = ly + 0.17;
    const rodLen = Math.max(0.06, rodTopY - rodBotY);
    const lRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, rodLen, 8)), mats.iron);
    lRod.position.set(ox, (rodTopY + rodBotY) * 0.5, 0);
    const lClamp = new THREE.Mesh(fClampGeo, mats.goldTrim);
    lClamp.rotation.y = Math.PI * 0.5;
    lClamp.position.set(ox, 3.25, 0);
    const lTassel = new THREE.Mesh(fTasselGeo, mats.goldTrim);
    lTassel.rotation.x = Math.PI;
    lTassel.position.set(ox, ly - 0.17, 0);
    festPost.add(lantern, lCap, lRod, lClamp, lTassel);
  });
  festPost.add(fPole, fArm);
  group.add(festPost);

  // 右出口 ⑤ 高哥特簇柱尖拱连廊入口与三跨渐暗深邃回廊 (x = 19.6, z = 0.2)
  const cloisterBuilt = buildCloisterPortalArch(THREE, tracker, worldTex, mats);
  const cloisterPortalArch = cloisterBuilt.group;
  const cloisterLanternMat = cloisterBuilt.lanternMat;
  const cloisterLanternHalos = cloisterBuilt.lanternHalos;
  group.add(cloisterPortalArch);

  // 1.7 远景建筑群 (z = -17 ~ -58) —— 阿斯拉学院高哥特蓝瓦天际线与阿尔卑斯雪岭
  const skylineGroup = new THREE.Group();
  group.add(skylineGroup);

  const audBuilt = buildRoyalAuditorium(THREE, tracker, worldTex, mats);
  const audRoseMat = audBuilt.roseMat;
  skylineGroup.add(audBuilt.group);

  const { group: clockTower, hourHandPivot, minHandPivot, dialMat } = buildMainClockTower(THREE, tracker, worldTex, mats);
  skylineGroup.add(clockTower);

  const eastWing = buildEastWingBuilding(THREE, tracker, mats);
  skylineGroup.add(eastWing);

  const alpineRange = buildAlpineMountainRange(THREE, tracker);
  skylineGroup.add(alpineRange);

  // ==========================================================================
  // 【阶段 2：再精细化】哥特木雕双坡红榜亭、飘动挂旗、雪松冰玉兰树阵、外轴双头路灯、古典读经台与精雕栏柱
  // ==========================================================================

  // 2.1 正门新生录取红榜与课程告示亭 (西移至 x = -10.80, z = -3.35，彻底拉宽与西雪庭喷泉净距并精雕枫丹哥特檐齿与锻铁卷草托架！)
  const noticeKiosk = new THREE.Group();
  noticeKiosk.position.set(-10.80, 0, -3.35);
  noticeKiosk.rotation.y = 0.18;
  group.add(noticeKiosk);

  // 一体化阶梯雪瓷基台（增强落地建筑稳重感，告别单薄散脚）
  const kPlinthBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.04, 0.14, 0.86)), mats.stoneShadow);
  kPlinthBase.position.set(0, 0.07, 0);
  kPlinthBase.receiveShadow = true;
  const kPlinthStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.86, 0.10, 0.70)), mats.porcelainQuoin);
  kPlinthStep.position.set(0, 0.19, 0);
  kPlinthStep.receiveShadow = true;
  const kPlinthBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.90, 0.036, 0.74)), mats.royalBlue);
  kPlinthBlue.position.set(0, 0.148, 0);
  noticeKiosk.add(kPlinthBase, kPlinthStep, kPlinthBlue);

  [-1.24, 1.24].forEach((kx) => {
    const kBaseFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.12, 0.38)), mats.stoneShadow);
    kBaseFoot.position.set(kx, 0.28, 0);
    const kBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.28, 0.30)), mats.porcelain);
    kBase.position.set(kx, 0.46, 0);
    const kBaseGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.04, 0.32)), mats.goldTrim);
    kBaseGold.position.set(kx, 0.61, 0);
    // 倒角八棱胡桃木精雕立柱（直抵屋脊底梁，零断层！）
    const kPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.098, 2.98, 8)), mats.darkWood);
    kPost.position.set(kx, 2.09, 0);
    kPost.castShadow = true;
    const kCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.09, 0.24)), mats.goldTrim);
    kCollar.position.set(kx, 3.04, 0);
    // 枫丹锻铁 S 卷草角撑托架 + 香槟金中心圆花
    const dirIn = kx < 0 ? 1 : -1;
    const sCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(kx + dirIn * 0.04, 2.66, 0),
      new THREE.Vector3(kx + dirIn * 0.18, 2.86, 0),
      new THREE.Vector3(kx + dirIn * 0.36, 3.02, 0),
    ]);
    const kScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sCurve, 10, 0.018, 6, false)), mats.iron);
    const kScrollRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.012, 6, 14)), mats.goldTrim);
    kScrollRing.position.set(kx + dirIn * 0.19, 2.88, 0);
    noticeKiosk.add(kBaseFoot, kBase, kBaseGold, kPost, kCollar, kScroll, kScrollRing);
  });
  const kBoardFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.44, 1.94, 0.18)), mats.darkWood);
  kBoardFrame.position.set(0, 1.72, 0);
  kBoardFrame.castShadow = true;
  const kGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 1.84, 0.19)), mats.goldTrim);
  kGoldTrim.position.set(0, 1.72, 0.005);
  const kBoardMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(noticeBoardTex ? { map: noticeBoardTex } : {}),
    color: 0xffffff,
    roughness: 0.56,
    metalness: 0.06,
  }));
  const kBoardFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.24, 1.68)), kBoardMat);
  kBoardFace.name = 'academy_gate_notice_board';
  kBoardFace.position.set(0, 1.72, 0.105);
  const kLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.46, 0.09, 0.34)), mats.darkWood);
  kLedge.position.set(0, 0.76, 0.08);
  const kLedgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.48, 0.028, 0.36)), mats.goldTrim);
  kLedgeGold.position.set(0, 0.72, 0.08);
  noticeKiosk.add(kLedgeGold);

  // 精细哥特木雕双坡屋顶（前后哑光蓝石板双坡 + 檐口齿饰 + 香槟金屋脊 + 哥特三叶饰山墙！）
  const kRoofGroup = new THREE.Group();
  kRoofGroup.position.set(0, 3.06, 0);
  const kSlopeGeo = tracker.geo(new THREE.BoxGeometry(3.04, 0.10, 0.96));
  const kSlopeF = new THREE.Mesh(kSlopeGeo, mats.royalRoof);
  kSlopeF.position.set(0, 0.28, 0.38);
  kSlopeF.rotation.x = 0.58;
  kSlopeF.castShadow = true;
  const kSlopeB = new THREE.Mesh(kSlopeGeo, mats.royalRoof);
  kSlopeB.position.set(0, 0.28, -0.38);
  kSlopeB.rotation.x = -0.58;
  const kBeamEaveF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.96, 0.10, 0.12)), mats.darkWood);
  kBeamEaveF.position.set(0, 0.02, 0.72);
  const kBeamEaveB = kBeamEaveF.clone();
  kBeamEaveB.position.z = -0.72;
  const kEaveGoldF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.02, 0.032, 0.05)), mats.goldTrim);
  kEaveGoldF.position.set(0, -0.02, 0.76);
  const kEaveGoldB = kEaveGoldF.clone();
  kEaveGoldB.position.z = -0.76;
  // 哥特檐口精致齿饰（Dentils）
  const kDentilGeo = tracker.geo(new THREE.BoxGeometry(0.065, 0.065, 0.08));
  for (let d = -6; d <= 6; d++) {
    const dtF = new THREE.Mesh(kDentilGeo, mats.porcelainQuoin);
    dtF.position.set(d * 0.22, -0.05, 0.68);
    kRoofGroup.add(dtF);
  }
  const kTieBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.96, 0.12, 0.20)), mats.darkWood);
  kTieBeam.position.set(0, 0.02, 0);
  const kCrossBeamGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.10, 1.44));
  [-1.24, 1.24].forEach((kx) => {
    const kcb = new THREE.Mesh(kCrossBeamGeo, mats.darkWood);
    kcb.position.set(kx, 0.02, 0);
    kRoofGroup.add(kcb);
  });
  const kRidgeWood = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.12, 0.12, 0.14)), mats.darkWood);
  kRidgeWood.position.set(0, 0.56, 0);
  const kRidgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.16, 0.06, 0.08)), mats.goldTrim);
  kRidgeGold.position.set(0, 0.65, 0);
  kRoofGroup.add(kSlopeF, kSlopeB, kBeamEaveF, kBeamEaveB, kEaveGoldF, kEaveGoldB, kTieBeam, kRidgeWood, kRidgeGold);

  // 左右两侧哥特雕花山墙封板与鎏金悬鱼垂柱（King-post finials）
  const kGableShape = new THREE.Shape();
  kGableShape.moveTo(-0.76, 0);
  kGableShape.lineTo(0, 0.54);
  kGableShape.lineTo(0.76, 0);
  kGableShape.closePath();
  const kGableGeo = tracker.geo(new THREE.ExtrudeGeometry(kGableShape, { depth: 0.08, bevelEnabled: false }));
  kGableGeo.translate(0, 0, -0.04);
  [-1.42, 1.42].forEach((gx) => {
    const gable = new THREE.Mesh(kGableGeo, mats.darkWood);
    gable.rotation.y = Math.PI * 0.5;
    gable.position.set(gx, 0.02, 0);
    const bargeGold = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.06, 0.36, 8)), mats.goldTrim);
    bargeGold.position.set(gx, 0.80, 0);
    kRoofGroup.add(gable, bargeGold);
  });
  // 脊顶 5 枚微型哥特金莲尖饰
  for (let s = -2; s <= 2; s++) {
    const fSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.036, 0.18, 8)), mats.goldTrim);
    fSpire.position.set(s * 0.62, 0.76, 0);
    kRoofGroup.add(fSpire);
  }

  // 告示亭檐下精雕暖光六角铁艺挂灯（补锻铁垂杆 + 香槟金吊环 + 屋檐挂座直抵坡底 y=3.24，零悬空！）
  const kioskLampMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff7dc,
    emissive: new THREE.Color(0xffbe55),
    emissiveIntensity: 1.15,
    roughness: 0.22,
  }));
  const kioskLampMount = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.046, 0.04, 8)), mats.iron);
  kioskLampMount.position.set(0, 3.24, 0.44);
  const kioskLampStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 8)), mats.iron);
  kioskLampStem.position.set(0, 3.13, 0.44);
  const kioskLampRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.008, 6, 12)), mats.goldTrim);
  kioskLampRing.position.set(0, 3.05, 0.44);
  const kioskLampHood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.20, 0.14, 6)), mats.iron);
  kioskLampHood.position.set(0, 2.98, 0.44);
  const kioskLamp = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.12, 0.09, 0.24, 6)), kioskLampMat);
  kioskLamp.position.set(0, 2.81, 0.44);
  const kioskHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffcf70,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const kioskHalo = new THREE.Sprite(kioskHaloMat);
  kioskHalo.position.set(0, 2.81, 0.44);
  kioskHalo.scale.set(1.42, 1.42, 1);
  const kioskOuterHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffb854,
    transparent: true,
    opacity: 0.20,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const kioskOuterHalo = new THREE.Sprite(kioskOuterHaloMat);
  kioskOuterHalo.position.set(0, 2.78, 0.44);
  kioskOuterHalo.scale.set(2.65, 2.65, 1);
  noticeKiosk.add(
    kBoardFrame, kGoldTrim, kBoardFace, kLedge, kRoofGroup,
    kioskLampMount, kioskLampStem, kioskLampRing, kioskLampHood, kioskLamp, kioskHalo, kioskOuterHalo
  );

  // 2.2 阿斯拉二次元动漫纹章飘旗（贴实主门塔墩与东连廊双簇柱正立面，并逐面补建锻铁+鎏金双挑托臂/斜撑/墙法兰盘，零浮空！）
  const animatedBanners = [];
  const bannerPlacements = [
    { x: -3.65, y: 4.55, z: -6.62, ry: 0,               key: 'banner_asra_grand', w: 1.08, h: 2.16, hem: 'straight', armDepth: 0.24 },
    { x:  3.65, y: 4.55, z: -6.62, ry: 0,               key: 'banner_asra_grand', w: 1.08, h: 2.16, hem: 'straight', armDepth: 0.24 },
    { x: -8.60, y: 3.55, z: -6.78, ry: 0,               key: 'banner_asra_ice',   w: 0.98, h: 1.96, hem: 'pointed',  armDepth: 0.24 },
    { x:  8.60, y: 3.55, z: -6.78, ry: 0,               key: 'banner_asra_water', w: 0.98, h: 1.96, hem: 'straight', armDepth: 0.24 },
    { x: 18.88, y: 3.48, z: -1.68, ry: -Math.PI * 0.5,  key: 'banner_asra_water', w: 0.96, h: 1.92, hem: 'straight', armDepth: 0.28 },
    { x: 18.88, y: 3.48, z:  2.08, ry: -Math.PI * 0.5,  key: 'banner_asra_ice',   w: 0.96, h: 1.92, hem: 'pointed',  armDepth: 0.28 },
  ];
  const wallFlangeGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.26, 0.04));
  const wallCollarGeo = tracker.geo(new THREE.TorusGeometry(0.034, 0.010, 6, 12));
  wallCollarGeo.rotateY(Math.PI * 0.5);
  bannerPlacements.forEach((bp, bi) => {
    if (typeof H.createHeraldicBannerMesh === 'function') {
      const banner = H.createHeraldicBannerMesh(tracker, {
        textureKey: bp.key,
        width: bp.w,
        height: bp.h,
        hemStyle: bp.hem,
        pleats: 3,
        foldDepth: 0.056,
        withRod: true,
        withFringe: false,
        withBrackets: false,
        goldColor: 0xdcb65e,
        anchor: 'top',
      });
      banner.name = `academy_gate_banner_${bi}`;
      banner.position.set(bp.x, bp.y + 1.18, bp.z);
      banner.rotation.y = bp.ry;
      // 补建实心锻铁+鎏金双挑托臂、斜撑与方形墙面法兰盘，深度咬实石柱表面零悬空
      const armD = bp.armDepth || 0.24;
      const bArmGeo = tracker.geo(new THREE.BoxGeometry(0.042, 0.042, armD));
      const bStrutLen = Math.hypot(armD * 0.85, 0.16);
      const bStrutGeo = tracker.geo(new THREE.BoxGeometry(0.030, 0.030, bStrutLen));
      const bxOff = bp.w * 0.42;
      [-bxOff, bxOff].forEach((bx) => {
        const arm = new THREE.Mesh(bArmGeo, mats.iron);
        arm.position.set(bx, 0.032, -armD * 0.5);
        const flange = new THREE.Mesh(wallFlangeGeo, mats.iron);
        flange.position.set(bx, -0.04, -armD + 0.015);
        const strut = new THREE.Mesh(bStrutGeo, mats.goldTrim);
        strut.position.set(bx, -0.055, -armD * 0.46);
        strut.rotation.x = Math.atan2(0.16, armD * 0.85);
        const collar = new THREE.Mesh(wallCollarGeo, mats.goldTrim);
        collar.position.set(bx, 0.032, 0);
        banner.add(arm, flange, strut, collar);
      });
      if (banner.clothMat && banner.artTex) {
        banner.clothMat.emissiveMap = banner.artTex;
        banner.clothMat.emissive = new THREE.Color(0xcbdcff);
        banner.clothMat.emissiveIntensity = 0.10;
        banner.clothMat.needsUpdate = true;
      }
      group.add(banner);
      animatedBanners.push({ banner, phase: bi * 1.15 });
    }
  });

  // 2.3 雪庭多树种礼仪树阵 —— 确保至少 4 棵高辨识度银白黑纹双干白桦（birch / birchGold）、红枫（mapleRed）与冰紫树（iceViolet）
  //     自然落入默认 1080p 探索主镜头视野（x ∈ [-8.5, +8.5] 两翼与通透铁栅栏后院可见区），全部保留 >= 1.0m 净距，零穿模石门柱与铁艺栅栏！
  const trees = [];
  const treeSpecs = [
    // 默认 1080p 主视野核心两翼与后院可见区（x ∈ [-8.5, +8.5]：双干银白黑纹白桦 × 2 + 绯红红枫 × 1 + 冰紫雾叶 × 1）
    { style: 'birchGold', x: -6.25, z: -10.85, scale: 1.14, seed: 54 },
    { style: 'mapleRed',  x: -8.15, z: -13.55, scale: 1.12, seed: 47 },
    { style: 'birch',     x:  6.15, z: -10.85, scale: 1.14, seed: 62 },
    { style: 'iceViolet', x:  8.20, z: -13.55, scale: 1.12, seed: 68 },
    // 敞开铁栅栏左右延展纵深树阵（max.z <= -9.0，零围栏穿插、零背景建筑穿墙！）
    { style: 'snowPine',  x: -17.2, z: -12.2, scale: 1.10, seed: 11 },
    { style: 'birchGold', x: -14.8, z: -11.0, scale: 0.94, seed: 24 },
    { style: 'iceViolet', x: -11.4, z: -12.2, scale: 1.04, seed: 49 },
    { style: 'mapleRed',  x:  11.6, z: -12.0, scale: 1.04, seed: 89 },
    { style: 'birch',     x:  14.8, z: -11.2, scale: 0.94, seed: 84 },
    { style: 'snowPine',  x:  18.2, z: -12.2, scale: 1.08, seed: 97 },
    // 广场东西外缘礼仪框景雪松与银皮金桦（严守与西牌坊、东连廊、路灯、花坛及前景拱门的建筑净距）
    { style: 'snowPine',  x: -23.0, z: -6.6,  scale: 0.90, seed: 31 },
    { style: 'snowPine',  x:  23.6, z: -6.8,  scale: 0.92, seed: 139 },
    { style: 'birchGold', x: -20.8, z:  5.8,  scale: 0.74, seed: 128 },
    { style: 'snowPine',  x:  22.4, z:  5.6,  scale: 0.82, seed: 109 },
  ];

  // 新版 3A 双层立体树冠微调：
  //   - birch / birchGold 完整保留高对比银白黑纹树皮与暖金/春浅绿叶冠，精确收束外围离群叶簇确保与铁栅栏零穿模；
  //   - mapleRed 完整保留绯红/琥珀秋枫色相，轻提最暗内影防黑团并精确收束冠幅；
  //   - iceViolet 温和收敛外围离群花簇并轻柔提亮冰紫冷雪色调；
  //   - snowPine 保持覆雪松柏原生苍翠清冽层次。
  const tPos = new THREE.Vector3();
  const tQuat = new THREE.Quaternion();
  const tScale = new THREE.Vector3();
  const tMat4 = new THREE.Matrix4();
  const tCol = new THREE.Color();
  const tSnowTint = new THREE.Color(0xe6f4ff);
  const tBirchWarmTint = new THREE.Color(0xfff4d2);
  const tMapleWarmTint = new THREE.Color(0xffd2a6);

  function tuneSnowCourtyardTree(treeObj, style, scale = 1.0) {
    if (!treeObj || !treeObj.group) return;
    const isFrostMagnolia = style === 'frost' || style === 'mapleBlue' || style === 'iceViolet' || style === 'frostViolet';
    const isIceViolet = style === 'iceViolet' || style === 'frostViolet';
    const isBirch = style === 'birch' || style === 'birchGold' || style === 'birchGreen';
    const isMapleRed = style === 'mapleRed' || style === 'maple';
    const tightenBroadleaf = isFrostMagnolia || isBirch || isMapleRed;
    treeObj.group.traverse((obj) => {
      if (!obj.isInstancedMesh) return;
      if (tightenBroadleaf && obj.material) {
        obj.material.alphaTest = 0.36;
        obj.material.roughness = isBirch ? 0.74 : isMapleRed ? 0.76 : 0.80;
        obj.material.needsUpdate = true;
      }
      // 先计算阔叶/冰紫/红枫/白桦树冠重心，用以温和收敛脱离枝条的离群叶簇
      let cx = 0;
      let cy = 0;
      let cz = 0;
      if (tightenBroadleaf && obj.count > 0) {
        for (let i = 0; i < obj.count; i++) {
          obj.getMatrixAt(i, tMat4);
          tMat4.decompose(tPos, tQuat, tScale);
          cx += tPos.x;
          cy += tPos.y;
          cz += tPos.z;
        }
        cx /= obj.count;
        cy /= obj.count;
        cz /= obj.count;
      }
      const maxHorizR = (isBirch ? 1.60 : isMapleRed ? 1.82 : 1.92) * scale;
      const maxDist3D = (isBirch ? 2.12 : isMapleRed ? 2.18 : 2.24) * scale;

      for (let i = 0; i < obj.count; i++) {
        if (tightenBroadleaf) {
          obj.getMatrixAt(i, tMat4);
          tMat4.decompose(tPos, tQuat, tScale);
          const dx = tPos.x - cx;
          const dy = tPos.y - cy;
          const dz = tPos.z - cz;
          const horiz = Math.hypot(dx, dz);
          const dist3D = Math.hypot(dx, dy, dz);
          if (horiz > maxHorizR) {
            const pull = (maxHorizR + (horiz - maxHorizR) * 0.40) / horiz;
            tPos.x = cx + dx * pull;
            tPos.z = cz + dz * pull;
          }
          if (dist3D > maxDist3D) {
            const pull3 = (maxDist3D + (dist3D - maxDist3D) * 0.44) / dist3D;
            tPos.x = cx + (tPos.x - cx) * pull3;
            tPos.y = cy + dy * pull3;
            tPos.z = cz + (tPos.z - cz) * pull3;
          }
          if (isFrostMagnolia) {
            tScale.x *= 0.90;
            tScale.y *= 0.90;
            tScale.z *= 0.94;
          }
          tMat4.compose(tPos, tQuat, tScale);
          obj.setMatrixAt(i, tMat4);
        }

        if (obj.instanceColor) {
          obj.getColorAt(i, tCol);
          if (isBirch) {
            // 保护白桦原生暖金/春浅绿色相（绝不抬高蓝色通道冲淡金叶），仅温和提亮暗部内影
            tCol.lerp(tBirchWarmTint, 0.08);
          } else if (isMapleRed) {
            // 保护红枫高辨识度绯红/暖橙色相，仅轻提最暗内影避免暗沉
            tCol.r = Math.max(0.46, tCol.r);
            tCol.lerp(tMapleWarmTint, 0.07);
          } else {
            const minChan = isFrostMagnolia ? 0.48 : 0.36;
            tCol.r = Math.max(minChan, tCol.r);
            tCol.g = Math.max(minChan + 0.05, tCol.g);
            tCol.b = Math.max(minChan + 0.09, tCol.b);
            if (isFrostMagnolia) tCol.lerp(tSnowTint, isIceViolet ? 0.14 : 0.24);
          }
          obj.setColorAt(i, tCol);
        }
      }
      if (tightenBroadleaf) obj.instanceMatrix.needsUpdate = true;
      if (obj.instanceColor) obj.instanceColor.needsUpdate = true;
    });
  }

  treeSpecs.forEach((ts) => {
    const tr = H.createStylizedTree(tracker, { style: ts.style, scale: ts.scale, seed: ts.seed });
    tr.group.name = `academy_gate_tree_${ts.style}_${ts.seed}`;
    tuneSnowCourtyardTree(tr, ts.style, ts.scale);
    tr.group.position.set(ts.x, 0, ts.z);
    group.add(tr.group);
    trees.push(tr);
  });

  // 2.4 精简外缘礼仪轴线双头锻铁主路灯（4 盏对称外置，配双层暖金体积光晕与石砖地面暖光池，100% 避让 NPC、红榜与喷泉！）
  const lamps = [];
  const streetLampHalos = [];
  const lampSpecs = [
    { x: -11.6, z: 3.55, dh: true },
    { x: 11.6, z: 3.55, dh: true },
    { x: -16.8, z: -2.4, dh: true },
    { x: 17.0, z: -3.0, dh: true },
  ];
  const lampGlowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  lampSpecs.forEach((ls, li) => {
    const lp = H.createWroughtIronLamp(tracker, {
      height: 4.35,
      doubleHead: ls.dh,
      color: 0xffcf7d,
      withLight: false,
    });
    lp.group.position.set(ls.x, 0, ls.z);
    // 为双头路灯增补柔和宽幅暖金大气散射光晕（严格低不透明度防过曝，黄昏/夜晚丝滑绽放）
    if (lampGlowTex) {
      const bloomMat = tracker.mat(new THREE.SpriteMaterial({
        map: lampGlowTex,
        color: 0xffc668,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const bloom = new THREE.Sprite(bloomMat);
      bloom.position.set(0, 4.42, 0);
      bloom.scale.set(3.25, 2.65, 1);
      lp.group.add(bloom);
      streetLampHalos.push({ mat: bloomMat, sprite: bloom, phase: li * 1.4 });
    }
    group.add(lp.group);
    lamps.push(lp);
  });

  // 2.4b 学院门灯、石柱提灯、告示亭挂灯与广场路灯石砖地面暖金光池（Additive 柔羽投射于石板表面，雨天反射自然微增！）
  const warmGroundPools = [];
  if (warmPoolTex) {
    const poolGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
    poolGeo.rotateX(-Math.PI * 0.5);
    const poolSpecs = [
      // 正门双主石柱提灯与三层台阶迎宾暖光池
      { x: -2.48, z: -6.15, sx: 3.45, sz: 3.05, y: 0.0155, baseOp: 0.19, phase: 0.4 },
      { x:  2.48, z: -6.15, sx: 3.45, sz: 3.05, y: 0.0155, baseOp: 0.19, phase: 1.9 },
      { x:  0.00, z: -4.95, sx: 5.60, sz: 2.85, y: 0.0150, baseOp: 0.14, phase: 1.1 },
      // 外副塔石柱提灯地面暖光池
      { x: -9.64, z: -6.58, sx: 3.25, sz: 2.85, y: 0.0145, baseOp: 0.17, phase: 3.3 },
      { x:  9.64, z: -6.58, sx: 3.25, sz: 2.85, y: 0.0145, baseOp: 0.17, phase: 4.7 },
      // 告示亭檐下暖光挂灯地面暖光池
      { x: -10.80, z: -2.85, sx: 3.10, sz: 2.55, y: 0.0145, baseOp: 0.16, phase: 2.4 },
      // 4 座广场外轴双头铸铁路灯石砖地面暖光池
      { x: -11.6, z:  3.55, sx: 4.45, sz: 3.65, y: 0.0145, baseOp: 0.18, phase: 0.8 },
      { x:  11.6, z:  3.55, sx: 4.45, sz: 3.65, y: 0.0145, baseOp: 0.18, phase: 2.2 },
      { x: -16.8, z: -2.40, sx: 4.20, sz: 3.45, y: 0.0145, baseOp: 0.17, phase: 3.6 },
      { x:  17.0, z: -3.00, sx: 4.20, sz: 3.45, y: 0.0145, baseOp: 0.17, phase: 5.0 },
    ];
    for (let i = 0; i < poolSpecs.length; i++) {
      const ps = poolSpecs[i];
      const pm = tracker.mat(new THREE.MeshBasicMaterial({
        map: warmPoolTex,
        color: 0xffd78c,
        transparent: true,
        opacity: ps.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }));
      const mesh = new THREE.Mesh(poolGeo, pm);
      mesh.position.set(ps.x, ps.y, ps.z);
      mesh.scale.set(ps.sx, 1, ps.sz);
      mesh.renderOrder = 2;
      group.add(mesh);
      warmGroundPools.push({ mat: pm, baseOp: ps.baseOp, phase: ps.phase });
    }
  }

  // 2.5 广场外翼雕花长椅（删除椅背塑料方雪条）、古典雕花导览读经台与柔和边缘积雪过渡
  const benchPositions = [
    { x: 13.4, z: 2.25, ry: Math.PI - 0.18 },
    { x: -13.4, z: 2.25, ry: Math.PI + 0.18 },
  ];
  benchPositions.forEach((bp) => {
    const b = H.createWoodenBench(tracker, { scale: 1.05 });
    b.position.set(bp.x, 0, bp.z);
    b.rotation.y = bp.ry;
    group.add(b);
  });

  // 右侧修长古典雕花读经台 / 狮鹫导览架 (x = 9.45, z = -3.35，阶梯八角石础+凹槽柱身+鎏金卷草托臂，彻底告别白蘑菇观感！)
  const griffinPlaque = new THREE.Group();
  griffinPlaque.position.set(9.45, 0, -3.35);
  griffinPlaque.rotation.y = -0.14;

  const lectOctBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.40, 0.44, 0.10, 8)), mats.stoneShadow);
  lectOctBase.position.y = 0.05;
  lectOctBase.receiveShadow = true;
  const lectFootProfile = [
    new THREE.Vector2(0.35, 0.09),
    new THREE.Vector2(0.33, 0.16),
    new THREE.Vector2(0.24, 0.22),
    new THREE.Vector2(0.14, 0.30),
    new THREE.Vector2(0.11, 0.52),
    new THREE.Vector2(0.16, 0.64),
    new THREE.Vector2(0.105, 0.76),
    new THREE.Vector2(0.115, 1.04),
    new THREE.Vector2(0.21, 1.15),
    new THREE.Vector2(0.002, 1.18),
  ];
  const lectColumn = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(lectFootProfile, 20)), mats.statueMarble);
  lectColumn.castShadow = true;
  lectColumn.receiveShadow = true;
  const lectBlueCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.135, 0.135, 0.08, 12)), mats.royalBlue);
  lectBlueCollar.position.y = 0.64;
  const lectGoldRingLo = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.018, 8, 22)), mats.goldTrim);
  lectGoldRingLo.rotation.x = Math.PI * 0.5;
  lectGoldRingLo.position.y = 0.60;
  const lectGoldRingHi = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.19, 0.018, 8, 22)), mats.goldTrim);
  lectGoldRingHi.rotation.x = Math.PI * 0.5;
  lectGoldRingHi.position.y = 1.13;
  // 柱身四道纤细锻铁竖向扶肋
  for (let r = 0; r < 4; r++) {
    const ra = (r / 4) * Math.PI * 2 + Math.PI * 0.25;
    const rib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, 0.72, 0.024)), mats.porcelainQuoin);
    rib.position.set(Math.cos(ra) * 0.118, 0.66, Math.sin(ra) * 0.118);
    rib.rotation.y = -ra;
    griffinPlaque.add(rib);
  }

  // 四支锻铁鎏金卷草托臂承托斜置木雕书台
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
    const brCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.11, 0.86, Math.sin(a) * 0.11),
      new THREE.Vector3(Math.cos(a) * 0.26, 0.98, Math.sin(a) * 0.26),
      new THREE.Vector3(Math.cos(a) * 0.22, 1.16, Math.sin(a) * 0.22),
    ]);
    griffinPlaque.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(brCurve, 10, 0.016, 6, false)), mats.goldTrim));
  }

  // 斜置古典胡桃木镶金读经台书板 + 四角黄铜护角 + 精美狮鹫碑铭羊皮纸
  const deskRig = new THREE.Group();
  deskRig.position.set(0, 1.22, 0.02);
  deskRig.rotation.x = 0.42;
  const deskBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.048, 0.54)), mats.darkWood);
  deskBoard.castShadow = true;
  const deskLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.80, 0.064, 0.045)), mats.goldTrim);
  deskLip.position.set(0, 0.032, 0.255);
  const deskTrimRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.81, 0.024, 0.57)), mats.goldTrim);
  deskTrimRim.position.y = -0.01;
  [[-0.36, -0.23], [0.36, -0.23], [-0.36, 0.23], [0.36, 0.23]].forEach(([cx, cz]) => {
    const clasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 0.056, 0.065)), mats.goldTrim);
    clasp.position.set(cx, 0.006, cz);
    deskRig.add(clasp);
  });
  const lecternScrollMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(lecternScrollTex ? { map: lecternScrollTex } : {}),
    color: 0xffffff,
    roughness: 0.54,
    metalness: 0.06,
  }));
  const lecternScrollFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.68, 0.44)), lecternScrollMat);
  lecternScrollFace.name = 'academy_gate_griffin_lectern_scroll';
  lecternScrollFace.rotation.x = -Math.PI * 0.5;
  lecternScrollFace.position.set(0, 0.026, 0);
  deskRig.add(deskBoard, deskLip, deskTrimRim, lecternScrollFace);
  griffinPlaque.add(lectOctBase, lectColumn, lectBlueCollar, lectGoldRingLo, lectGoldRingHi, deskRig);
  group.add(griffinPlaque);

  // 柔和边缘羽化积雪过渡带（彻底删除穿插灯座的孤立扁面团雪堆，仅在院墙脚与外缘铺设自然柔边薄雪！）
  if (softSnowTex) {
    const softSnowMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: softSnowTex,
      color: 0xe2eefb,
      transparent: true,
      opacity: 0.86,
      roughness: 0.86,
      metalness: 0.01,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }));
    const snowEdgeSpecs = [
      [-15.2, -6.7, 5.2, 2.4, 0.08],
      [-10.8, -6.7, 4.4, 2.1, -0.06],
      [-6.2, -6.7, 3.6, 1.8, 0.04],
      [6.2, -6.7, 3.6, 1.8, -0.05],
      [10.8, -6.7, 4.4, 2.1, 0.07],
      [15.4, -6.7, 5.2, 2.4, -0.08],
      [-13.8, 4.55, 5.0, 2.2, 0.05],
      [13.8, 4.55, 5.0, 2.2, -0.05],
    ];
    snowEdgeSpecs.forEach(([sx, sz, sw, sd, rot]) => {
      const snowDecal = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sw, sd)), softSnowMat);
      snowDecal.rotation.x = -Math.PI * 0.5;
      snowDecal.rotation.z = rot;
      snowDecal.position.set(sx, 0.009, sz);
      snowDecal.receiveShadow = true;
      group.add(snowDecal);
    });
  }

  // 前景雪瓷栏杆矮柱（提高雪球柱头分段至 32×22 并增补雕花阶梯柱础、凹槽立面与旋体柱颈线脚！）
  const postNeckProfile = [
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.26, 0.05),
    new THREE.Vector2(0.17, 0.11),
    new THREE.Vector2(0.13, 0.16),
    new THREE.Vector2(0.18, 0.21),
  ];
  const postNeckGeo = tracker.geo(new THREE.LatheGeometry(postNeckProfile, 24));
  const postOrbGeo = tracker.geo(new THREE.SphereGeometry(0.22, 32, 22));
  [-12.8, -6.8, 6.8, 12.8].forEach((px) => {
    const pg = new THREE.Group();
    pg.position.set(px, 0, 4.25);
    const pFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.16, 0.60)), mats.stoneShadow);
    pFoot.position.y = 0.08;
    const pMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.08, 0.54)), mats.porcelainQuoin);
    pMolding.position.y = 0.20;
    const pShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.80, 0.44)), mats.porcelain);
    pShaft.position.y = 0.64;
    pShaft.castShadow = true;
    pShaft.receiveShadow = true;
    const pRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.52, 0.46)), mats.stoneShadow);
    pRecess.position.y = 0.64;
    const pRecessX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.52, 0.28)), mats.stoneShadow);
    pRecessX.position.y = 0.64;
    const pBlueBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.47, 0.06, 0.47)), mats.royalBlue);
    pBlueBand.position.y = 0.98;
    const pRosette = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.085, 0.015, 6, 14)), mats.goldTrim);
    pRosette.position.set(0, 0.64, -0.235);
    const pRosetteF = pRosette.clone();
    pRosetteF.position.z = 0.235;
    const pCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.10, 0.56)), mats.porcelainQuoin);
    pCap.position.y = 1.08;
    const pGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.59, 0.04, 0.59)), mats.goldTrim);
    pGold.position.y = 1.14;
    const pNeck = new THREE.Mesh(postNeckGeo, mats.porcelainQuoin);
    pNeck.position.y = 1.15;
    const pOrb = new THREE.Mesh(postOrbGeo, mats.statueMarble);
    pOrb.position.y = 1.48;
    pOrb.castShadow = true;
    const pBud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.05, 12, 10)), mats.goldTrim);
    pBud.position.y = 1.72;
    pg.add(pFoot, pMolding, pShaft, pRecess, pRecessX, pBlueBand, pRosette, pRosetteF, pCap, pGold, pNeck, pOrb, pBud);
    group.add(pg);
  });

  // ==========================================================================
  // 【阶段 3：高质量化】平衡冷暖点光（压控白昼防过曝）、柔和低不透明度体积光柱 (<=0.10)、霜尘与主角/NPC 接地投影
  // ==========================================================================

  // 3.1 严格控制 6 盏高质分层点光（新增门前暖金迎宾光柔和照亮三层仪典石阶与门柱提灯区，白昼轻柔提气不烧白）
  const gateCrestLight = new THREE.PointLight(0x60a5fa, 0.72, 20, 1.6);
  gateCrestLight.position.set(0, 8.8, -6.2);
  const gateWarmPoolLight = new THREE.PointLight(0xffcf82, isSoftware ? 0.72 : 0.95, 13.5, 1.6);
  gateWarmPoolLight.position.set(0, 3.35, -5.90);
  const fountainLight = new THREE.PointLight(0x7dd3fc, 0.78, 13, 1.6);
  fountainLight.position.set(-6.45, 2.4, -3.0);
  const obeliskLight = new THREE.PointLight(0x38bdf8, 0.75, 13, 1.6);
  obeliskLight.position.set(5.65, 4.4, -3.0);
  const noticeLampLight = new THREE.PointLight(0xffc978, 1.15, 13, 1.6);
  noticeLampLight.position.set(-10.6, 3.0, -2.5);
  const cloisterLampLight = new THREE.PointLight(0xffcf82, 1.15, 15, 1.6);
  cloisterLampLight.position.set(17.2, 4.2, 0.4);
  group.add(gateCrestLight, gateWarmPoolLight, fountainLight, obeliskLight, noticeLampLight, cloisterLampLight);

  // 3.2 3 道极柔和斜射体积丁达尔光柱（严格压控不透明度 <= 0.10，淡暖金/冰青柔和衰减，绝不烧穿哥特立面！）
  const shafts = [
    { x: -6.8, y: 8.6, z: -6.8, rz: -0.28, rx: 0.22, topR: 0.85, botR: 2.7, h: 15.5 },
    { x: 0.6, y: 9.2, z: -7.2, rz: -0.24, rx: 0.24, topR: 1.0, botR: 3.1, h: 16.5 },
    { x: 7.8, y: 8.4, z: -6.6, rz: -0.26, rx: 0.22, topR: 0.80, botR: 2.6, h: 15.0 },
  ].map((s) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: s.topR,
      botR: s.botR,
      height: s.h,
      color: 0xf4e3be,
      opacity: 0.065,
      readabilityBoost: 0.55,
    });
    sh.mesh.position.set(s.x, s.y, s.z);
    sh.mesh.rotation.set(s.rx, 0, s.rz);
    group.add(sh.mesh);
    return sh;
  });

  // 3.3 柔光霜尘/微雪空气粒子（轻盈通透，不糊化建筑立面）
  const snowAirCount = 96;
  const snowAirGeo = tracker.geo(new THREE.PlaneGeometry(0.14, 0.14));
  const snowAirMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.leafSprite('snow'),
    color: 0xe6f2ff,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const snowAirMesh = new THREE.InstancedMesh(snowAirGeo, snowAirMat, snowAirCount);
  const snowAirData = [];
  const aDummy = new THREE.Object3D();
  for (let i = 0; i < snowAirCount; i++) {
    snowAirData.push({
      x: (Math.random() - 0.5) * 42,
      y: Math.random() * 12,
      z: -12 + Math.random() * 17,
      vy: 0.32 + Math.random() * 0.52,
      vx: -0.18 - Math.random() * 0.28,
      phase: Math.random() * Math.PI * 2,
      scale: 0.50 + Math.random() * 0.78,
    });
  }
  group.add(snowAirMesh);

  // 3.4 狮鹫石像抖落积雪爆发粒子池（84 粒 3D 蓬松雪尘，由微交互④激发！）
  const griffinSnowCount = 84;
  const gSnowGeo = tracker.geo(new THREE.IcosahedronGeometry(0.095, 0));
  const gSnowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf0f8ff,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  }));
  const griffinSnowInst = new THREE.InstancedMesh(gSnowGeo, gSnowMat, griffinSnowCount);
  const gSnowData = [];
  for (let i = 0; i < griffinSnowCount; i++) {
    gSnowData.push({ x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, scale: 1 });
  }
  griffinSnowInst.visible = false;
  group.add(griffinSnowInst);

  // 3.5 主角希尔维亚 + 诺艾儿 + 红发 NPC 夏洛特 柔和椭圆形贴地接触阴影（严格浮于地面与星盘之上 y=0.024）
  const playerContactShadow = H.createContactShadowDecal(tracker, {
    w: 1.56,
    d: 0.78,
    opacity: 0.42,
    y: 0.024,
    color: 0x0e1c38,
    shape: 'oval',
  });
  playerContactShadow.position.set(0, 0.024, 1.35);
  playerContactShadow.renderOrder = 2;
  group.add(playerContactShadow);

  const npcShadows = [
    { x: -7.5, z: 0.85, w: 1.48, d: 0.74, op: 0.44 },
    { x: 15.2, z: -1.65, w: 1.54, d: 0.78, op: 0.45 },
  ].map((ns) => {
    const sh = H.createContactShadowDecal(tracker, {
      w: ns.w,
      d: ns.d,
      opacity: ns.op,
      y: 0.024,
      color: 0x0e1c38,
      shape: 'oval',
    });
    sh.position.set(ns.x, 0.024, ns.z);
    sh.renderOrder = 2;
    group.add(sh);
    return { decal: sh, baseOp: ns.op };
  });

  // ==========================================================================
  // 【阶段 4：创意化】5 个微交互 + 2 项惊艳 3D 动态奇观状态机与地板符印
  // ==========================================================================
  const fx = {
    ceremonyActive: false,
    ceremonyTimer: 0,
    crestRingAlpha: 0,
    obWaveProg: 1.5,

    fountainModeSpring: false,
    fountainBlend: 0,
    fountainPulse: 0,
    fountainMainDropTimer: 0.30,
    fountainMainDropIdx: 0,
    fountainTier1DropTimer: 0.48,
    fountainTier1DropIdx: 0,
    fountainTier2DropTimer: 0.62,
    fountainTier2DropIdx: 0,
    fountainLastElapsed: -1,

    noticeIdx: 0,
    kioskLampJump: 0,

    griffinShakeTimer: 0,
    griffinSnowCover: 1.0,
    griffinEyeGlow: 0.72,
    griffinParticlesActive: false,

    benchIdx: 0,
  };

  function spawnGriffinSnowBurst() {
    fx.griffinParticlesActive = true;
    griffinSnowInst.visible = true;
    for (let i = 0; i < griffinSnowCount; i++) {
      const side = i < griffinSnowCount * 0.5 ? -1 : 1;
      const d = gSnowData[i];
      d.x = side * 3.65 + (Math.random() - 0.5) * 1.9;
      d.y = 8.4 + Math.random() * 1.4;
      d.z = -7.6 + (Math.random() - 0.5) * 1.5;
      d.vx = (Math.random() - 0.5) * 2.4 + side * 0.65;
      d.vy = 0.6 + Math.random() * 1.6;
      d.vz = 0.6 + Math.random() * 1.8;
      d.maxLife = 2.4 + Math.random() * 1.9;
      d.life = d.maxLife;
      d.scale = 0.65 + Math.random() * 1.05;
    }
  }

  const noticeLore = [
    '【新生录取红榜】希尔维亚·维斯特利亚 —— 水/冰双系特招录用，请持校徽至右侧魔力报到碑感应入籍！',
    '【炽焰分院捷报】夏洛特·贝尔蒙以近乎满分的火焰掌控力位列榜首，附注：“实战课可免修基础吟唱。”',
    '【冰系教室公告】霍尔老师亲笔：“冰系静室仅有八个座位，怕冷或魔力回路不稳者慎选。”',
    '【角落黄色便签】“希尔维亚！食堂焦糖布丁下午两点整出炉，晚到三分钟就被抢空啦！——诺艾儿”',
    '【星辰祭迎新预告】暮色降临时王都星辰祭夜市点亮百盏星灯，欢迎学院新生结伴游览！',
  ];

  const benchLore = [
    '坐在雪松下的雕花长椅上，远方学院主钟塔的指针正不紧不慢地走着——难得的悠闲片刻。',
    '清晨的融雪气味混着冷松清香拂面而来，转生到异世界后的学院生活，似乎比想象中还要惬意呢。',
    '听着西雪庭冰晶喷泉的潺潺水声，连远处的课业与考核都变得遥远起来……再发一会儿呆吧。',
  ];

  const interactables = [
    {
      id: 'asra_checkin_obelisk',
      label: '阿斯拉校徽魔力报到碑',
      prompt: '按 [E] 按手感应 · 阿斯拉校徽魔力报到碑',
      x: 5.65,
      z: -1.45,
      radius: 2.05,
      onInteract(api) {
        const sfx = api.playSfx || playSfx;
        const pulse = api.triggerAtmospherePulse || triggerAtmospherePulse;
        const msg = api.notify || notify;
        fx.ceremonyActive = !fx.ceremonyActive;
        fx.obWaveProg = 0;
        if (fx.ceremonyActive) {
          fx.ceremonyTimer = 0.001;
          sfx('magic');
          pulse({ color: 0x1658eb, intensity: 6.5, x: 0, y: 5, z: -5 });
          msg('✦ 魔力感应成功！阿斯拉校徽焕发冰蓝光环，大门四座魔导火炬正依次燃起皇家欢迎礼焰！', 4400);
        } else {
          fx.ceremonyTimer = 0;
          torches.forEach((t) => { t.targetLit = 0.14; });
          sfx('crystal');
          pulse({ color: 0x7dd3fc, intensity: 3.2, x: 5.65, y: 4.2, z: -3.2 });
          msg('报到碑的冰蓝魔力缓缓收敛，雪庭四座火炬归于静谧守望态。', 3200);
        }
      },
    },
    {
      id: 'frost_fountain_cycle',
      label: '雪庭喷泉四季霜花切换',
      prompt: '按 [E] 轻触雪瓷栏杆 · 切换喷泉四季霜花奇观',
      x: -6.45,
      z: -1.10,
      radius: 2.15,
      onInteract(api) {
        const sfx = api.playSfx || playSfx;
        const pulse = api.triggerAtmospherePulse || triggerAtmospherePulse;
        const msg = api.notify || notify;
        fx.fountainModeSpring = !fx.fountainModeSpring;
        fx.fountainPulse = 1.0;
        // 切换瞬间在喷泉主池与两层上碗激发一圈清亮物理波纹
        const p0 = fountainMainDropPts[0];
        const p3 = fountainMainDropPts[6];
        fountainWater.triggerWave(p0.x, p0.z, { strength: 1.35 });
        fountainWater.triggerWave(p3.x, p3.z, { strength: 1.35 });
        tier1Water.triggerWave(fountainTier1DropPts[0].x, fountainTier1DropPts[0].z, { strength: 1.15 });
        tier2Water.triggerWave(fountainTier2DropPts[0].x, fountainTier2DropPts[0].z, { strength: 0.95 });
        if (fx.fountainModeSpring) {
          sfx('crystal');
          pulse({ color: 0xfde68a, intensity: 4.8, x: -6.45, y: 2.9, z: -3.25 });
          msg('✦ 初春冰晶彩虹喷雾态！水雾在晨光中折射出柔和的悬空彩虹晶雾与斑斓水色！', 4200);
        } else {
          sfx('water');
          pulse({ color: 0x7dd3fc, intensity: 4.4, x: -6.45, y: 2.7, z: -3.25 });
          msg('❄ 凛冬漫雪结晶态！喷泉涌起晶澈冰蓝波纹与清冽霜雾，寒水如琉璃垂瀑！', 4000);
        }
      },
    },
    {
      id: 'admission_notice_board',
      label: '正门新生录取红榜与课程告示',
      prompt: '按 [E] 翻阅 · 新生录取红榜与课程告示',
      x: -10.80,
      z: -1.60,
      radius: 2.0,
      onInteract(api) {
        const sfx = api.playSfx || playSfx;
        const msg = api.notify || notify;
        sfx('paper');
        fx.kioskLampJump = 1.0;
        msg(noticeLore[fx.noticeIdx % noticeLore.length], 4600);
        fx.noticeIdx++;
      },
    },
    {
      id: 'griffin_snow_shake',
      label: '仰望狮鹫石像·抖落积雪',
      prompt: '按 [E] 仰望大门狮鹫石像 · 轻唤抖落顶雪',
      x: 9.6,
      z: -2.0,
      radius: 2.0,
      onInteract(api) {
        const sfx = api.playSfx || playSfx;
        const pulse = api.triggerAtmospherePulse || triggerAtmospherePulse;
        const msg = api.notify || notify;
        sfx('wind');
        fx.griffinShakeTimer = 1.15;
        fx.griffinSnowCover = 0.08;
        fx.griffinEyeGlow = 3.0;
        spawnGriffinSnowBurst();
        pulse({ color: 0xe5c16b, intensity: 4.2, x: 0, y: 8.5, z: -7.2 });
        msg('四尊雪瓷狮鹫微微振翅，肩背薄雪化作漫天雪尘缓缓飘落，香槟金眼瞳闪耀一瞬微光！', 4200);
      },
    },
    {
      id: 'cedar_view_bench',
      label: '雪松长椅小憩观景',
      prompt: '按 [E] 在雪松长椅小憩 · 静观学院钟塔',
      x: 13.4,
      z: 1.25,
      radius: 1.9,
      onInteract(api) {
        const sfx = api.playSfx || playSfx;
        const pulse = api.triggerAtmospherePulse || triggerAtmospherePulse;
        const msg = api.notify || notify;
        sfx('chime');
        pulse({ color: 0xffe0a8, intensity: 2.6, x: 13.4, y: 2.2, z: 1.2 });
        msg(benchLore[fx.benchIdx % benchLore.length], 4200);
        fx.benchIdx++;
      },
    },
  ];

  // 为全部 5 个微交互放置呼吸旋转的地面光环符印
  const interactMarkers = interactables.map((item) => {
    const mk = H.createFloorMarker(tracker, { color: 0xfde68a, radius: 0.62, isPortal: false });
    mk.group.position.set(item.x, 0, item.z);
    group.add(mk.group);
    return mk;
  });

  // 2 位原著学院角色彩蛋 NPC（位置宽裕，绝不与出口、路灯或交互点重叠）
  const npcs = [
    {
      name: '诺艾儿',
      spriteId: 'noelle',
      x: -7.5,
      z: 0.85,
      facing: 1,
      height: 2.28,
      greeting: '希尔维亚！录取红榜就在左边告示亭，我还偷偷贴了食堂布丁出炉时间的小便签哦～',
    },
    {
      name: '夏洛特',
      spriteId: 'charlotte',
      x: 15.2,
      z: -1.65,
      facing: -1,
      height: 2.38,
      greeting: '别在广场上磨蹭了，维斯特利亚家的小姐。感应过校徽报到碑后，就速速进回廊听课吧。',
    },
  ];

  // ==========================================================================
  // 实时每帧动画与昼夜天气环境联动 update(dt, elapsed, env)
  // ==========================================================================
  const tmpColor = new THREE.Color();
  const springLightCol = new THREE.Color(0xfde68a);
  const fountainBaseSssCol = new THREE.Color(0x86e8ff);
  const fountainSpringShallowCol = new THREE.Color(0x88e6ea);
  const fountainSpringSssCol = new THREE.Color(0xdcf7c8);
  const fountainBaseRippleCol = new THREE.Color(0xdcf0ff);
  const fountainSpringRippleCol = new THREE.Color(0xfff1c6);
  const fountainIceLanternCol = new THREE.Color(0x7dd3fc);
  const dryGroundCol = new THREE.Color(0xd8e2ee);
  const dampGroundCol = new THREE.Color(0xb1c2d6);
  const dryAxialCol = new THREE.Color(0xdfe7f2);
  const dampAxialCol = new THREE.Color(0xb8c8dc);
  const dryStepCol = new THREE.Color(0xdee7f2);
  const dampStepCol = new THREE.Color(0xb6c7dc);

  function update(dt, elapsed, env = {}) {
    const sunF = env.sunFactor ?? 1;
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor ?? 0;
    const rain = env.rainIntensity ?? 0;
    const puddleLvl = env.puddleLevel ?? 0;
    const wetFactor = Math.min(1.0, Math.max(rain, puddleLvl * 0.78));
    const fog = env.fogDensity ?? 0;
    const wind = env.windStrength ?? 0.22;
    const flash = env.lightningFlash ?? 0;
    const px = env.playerX ?? 0;
    const pz = env.playerZ ?? 1.35;

    // 1. 地面雨天/水洼湿润物理响应（晴天 1.0 完整释放 roughnessMap 石灰岩砖面 0.72–0.92 / 深陷砖缝 0.94–0.98，零塑料反光；雨天润色增亮微反光并与引擎 y=0.012 有机水洼自然融接）
    const basePlazaRough = flagstone.roughnessMap ? 1.0 : 0.84;
    mats.groundCobble.roughness = THREE.MathUtils.lerp(basePlazaRough, 0.56, wetFactor);
    mats.axialPave.roughness = THREE.MathUtils.lerp(axialFlagstone.roughnessMap ? 1.0 : 0.84, 0.58, wetFactor);
    mats.gateStepPave.roughness = THREE.MathUtils.lerp(gateStepFlagstone.roughnessMap ? 1.0 : 0.85, 0.60, wetFactor);
    mats.gateStepRiser.roughness = THREE.MathUtils.lerp(gateStepRiserFlagstone.roughnessMap ? 1.0 : 0.88, 0.66, wetFactor);
    mats.groundCobble.color.copy(dryGroundCol).lerp(dampGroundCol, wetFactor * 0.34);
    mats.axialPave.color.copy(dryAxialCol).lerp(dampAxialCol, wetFactor * 0.32);
    mats.gateStepPave.color.copy(dryStepCol).lerp(dampStepCol, wetFactor * 0.28);
    mats.groundCobble.envMapIntensity = 0.24 + wetFactor * 0.24;
    mats.axialPave.envMapIntensity = 0.26 + wetFactor * 0.24;
    mats.gateStepPave.envMapIntensity = 0.24 + wetFactor * 0.20;
    mats.iceCrystal.emissiveIntensity = 0.42 + nightF * 0.48 + flash * 2.2;
    mats.porcelain.emissiveIntensity = flash * 0.38;
    playerContactShadow.position.set(px, 0.024, pz);
    const shScale = 0.78 + 0.22 * sunF;
    playerContactShadow.setOpacity(0.42 * shScale);
    for (let i = 0; i < npcShadows.length; i++) {
      npcShadows[i].decal.setOpacity(npcShadows[i].baseOp * shScale);
    }

    // 2. 远景学院主钟塔指针转动、玫瑰花窗与建筑暖窗/回廊吊灯昼夜渐亮
    minHandPivot.rotation.z = -elapsed * 0.18;
    hourHandPivot.rotation.z = -elapsed * 0.015 - 0.6;
    const winWarmLvl = 0.22 + duskF * 0.90 + nightF * 1.40 + fog * 0.30;
    mats.warmWindow.emissiveIntensity = winWarmLvl;
    mats.coolWindow.emissiveIntensity = 0.34 + nightF * 0.80 + flash * 1.2;
    dialMat.emissiveIntensity = 0.28 + duskF * 0.50 + nightF * 0.85;
    if (audRoseMat) audRoseMat.emissiveIntensity = 0.52 + duskF * 0.42 + nightF * 0.85 + flash * 1.1;
    if (cloisterLanternMat) {
      const flick = 0.94 + 0.08 * Math.sin(elapsed * 5.2);
      cloisterLanternMat.emissiveIntensity = (1.0 + duskF * 0.75 + nightF * 1.05) * flick;
      cloisterLanternHalos.forEach((hm, hi) => {
        hm.opacity = Math.min(0.84, ((hi === 0 ? 0.38 : 0.28) + duskF * 0.2 + nightF * 0.28) * flick);
      });
    }

    // 3. 体积丁达尔光柱柔和压控（严格 <= 0.10，淡暖金/冰青衰减，绝对保护哥特立面明暗清晰！）
    const shaftColor = duskF > 0.42 ? 0xf5c284 : nightF > 0.48 ? 0x8cc8ff : 0xf4e4c2;
    const shaftOp = Math.min(0.10, 0.045 + sunF * 0.032 + duskF * 0.038 + nightF * 0.022 + fog * 0.018 + flash * 0.05);
    for (const sh of shafts) {
      sh.setState(shaftColor, shaftOp, elapsed);
    }

    // 4. 树阵、学院门柱提灯、铸铁灯、暖金光晕与石砖地面暖光池、石灯与地面符印更新
    for (const tr of trees) tr.update(elapsed, env);
    for (const gl of gateLanterns) gl.update(elapsed, env);
    for (const lp of lamps) lp.update(elapsed, env);
    const warmAtmo = 0.68 + duskF * 0.65 + nightF * 0.98 + fog * 0.34 + wetFactor * 0.24;
    for (let i = 0; i < streetLampHalos.length; i++) {
      const sh = streetLampHalos[i];
      const flk = 0.95 + 0.05 * Math.sin(elapsed * 5.2 + sh.phase);
      sh.mat.opacity = Math.min(0.44, 0.15 * warmAtmo * flk);
      const sx = (3.15 + duskF * 0.42 + nightF * 0.68 + fog * 0.40) * (0.98 + 0.02 * flk);
      const sy = (2.55 + duskF * 0.34 + nightF * 0.56 + fog * 0.32) * (0.98 + 0.02 * flk);
      sh.sprite.scale.set(sx, sy, 1);
    }
    for (let i = 0; i < warmGroundPools.length; i++) {
      const wp = warmGroundPools[i];
      const flk = 0.95 + 0.05 * Math.sin(elapsed * 4.8 + wp.phase);
      wp.mat.opacity = Math.min(0.46, wp.baseOp * warmAtmo * flk);
    }
    bellLantern.update(elapsed, env);
    for (const mk of portalMarkers) mk.update(elapsed);
    for (const mk of interactMarkers) mk.update(elapsed);

    // 5. 学院二次元纹章挂旗随风波动
    const bannerSwayStrength = 0.45 + wind * 1.45;
    for (const bn of animatedBanners) {
      if (bn.banner && typeof bn.banner.sway === 'function') {
        bn.banner.sway(elapsed + bn.phase, bannerSwayStrength);
      } else if (bn.hinge) {
        bn.hinge.rotation.x = Math.sin(elapsed * (2.3 + wind * 3.0) + bn.phase) * (0.05 + wind * 0.24);
      }
    }

    // 6. 【亮点①】魔力报到碑波次点火 + 校徽旋转魔法光环 + 玩家靠近感应呼吸
    const distObelisk = Math.hypot(px - 5.65, pz + 3.35);
    const nearObBoost = distObelisk < 4.8 ? (1 - distObelisk / 4.8) * 0.75 : 0;
    obCrystal.position.y = 4.96 + Math.sin(elapsed * 2.5) * 0.085;
    obCrystal.rotation.y += dt * (fx.ceremonyActive ? 3.2 : 0.9 + nearObBoost * 1.4);
    obOrbitRing.position.y = obCrystal.position.y;
    obOrbitRing.rotation.x = Math.PI * 0.35 + Math.sin(elapsed * 1.4) * 0.2;
    obOrbitRing.rotation.y -= dt * (fx.ceremonyActive ? 2.4 : 0.7);
    obCrystalMat.emissiveIntensity = 0.62 + nearObBoost * 0.95 + (fx.ceremonyActive ? 1.35 : 0) + flash * 1.2;
    obCrestMat.emissiveIntensity = 0.32 + nearObBoost * 0.75 + (fx.ceremonyActive ? 0.95 : 0);

    if (fx.obWaveProg < 1.2) {
      fx.obWaveProg += dt * 1.15;
      const wScale = 0.8 + fx.obWaveProg * 5.2;
      obWaveRing.scale.setScalar(wScale);
      obWaveMat.opacity = Math.max(0, (1 - fx.obWaveProg / 1.2) * 0.82);
      conduitMat.opacity = fx.ceremonyActive
        ? Math.sin(Math.min(1, fx.obWaveProg / 1.1) * Math.PI) * 0.84
        : 0;
    } else {
      obWaveMat.opacity = 0;
      conduitMat.opacity = fx.ceremonyActive ? 0.12 + 0.06 * Math.sin(elapsed * 4.5) : 0;
    }

    if (fx.ceremonyActive) {
      fx.ceremonyTimer += dt;
      for (const t of torches) {
        if (fx.ceremonyTimer >= t.tier * 0.22) {
          t.targetLit = 1.12;
        }
      }
      fx.crestRingAlpha += (1.0 - fx.crestRingAlpha) * (1 - Math.exp(-dt * 3.8));
    } else {
      fx.crestRingAlpha += (0.0 - fx.crestRingAlpha) * (1 - Math.exp(-dt * 3.0));
    }
    for (const t of torches) t.update(dt, elapsed, env);

    crestMagicRingA.rotation.z = elapsed * 1.15;
    crestMagicRingB.rotation.z = -elapsed * 0.78;
    crestMagicRingA.material.opacity = fx.crestRingAlpha * (0.68 + 0.16 * Math.sin(elapsed * 5.2));
    crestMagicRingB.material.opacity = fx.crestRingAlpha * (0.58 + 0.18 * Math.cos(elapsed * 4.4));
    crestFaceMat.emissiveIntensity = 0.22 + fx.crestRingAlpha * 1.05 + nightF * 0.35 + flash * 1.0;
    crestHaloMat.opacity = 0.10 + fx.crestRingAlpha * 0.48 + nightF * 0.22;
    gateCrestLight.intensity = 0.68 + fx.crestRingAlpha * 2.8 + nightF * 1.15;
    obeliskLight.intensity = 0.68 + nearObBoost * 1.1 + (fx.ceremonyActive ? 1.85 : 0) + nightF * 0.75;

    // 7. 【亮点②】雪庭冰晶喷泉新版 3A 物理光学水面、周期水落波纹、动态水丝带与柔和雾化水花粒子联动
    const safeDt = Math.min(0.1, Math.max(0, Number.isFinite(dt) ? dt : 0.016));
    const springTarget = fx.fountainModeSpring ? 1.0 : 0.0;
    fx.fountainBlend += (springTarget - fx.fountainBlend) * (1 - Math.exp(-safeDt * 3.4));
    fx.fountainPulse = Math.max(0, fx.fountainPulse - safeDt * 1.6);

    // 7a. 同步 3 层圆形马赛克水体（主池 + 中碗 + 顶碗）至昼夜光影/风力/降雨，并叠加四季彩虹温和调色
    for (let wi = 0; wi < fountainWaters.length; wi++) {
      const fw = fountainWaters[wi];
      fw.update(elapsed, env);
      const u = fw.uniforms;
      if (fx.fountainBlend > 0.005) {
        u.uShallowColor.value.lerp(fountainSpringShallowCol, fx.fountainBlend * 0.28);
      }
      u.uSssColor.value.copy(fountainBaseSssCol).lerp(fountainSpringSssCol, fx.fountainBlend * 0.42);
      u.uRippleColor.value.copy(fountainBaseRippleCol).lerp(fountainSpringRippleCol, fx.fountainBlend * 0.46);
      u.uCausticStrength.value = 0.92 + fx.fountainBlend * 0.14 + fx.fountainPulse * 0.18;
    }

    // 7b. 主池附近 3 处真实灯影倒影随昼夜与喷泉模式平滑调制（严格防过曝烧白）
    const lPosArr = fountainWater.uniforms.uLanternPos.value;
    const lColArr = fountainWater.uniforms.uLanternCol.value;
    const duskNightBoost = Math.min(1, duskF * 0.65 + nightF * 1.0);
    lPosArr[0].w = Math.min(0.92, 0.26 + duskNightBoost * 0.36 + fx.fountainPulse * 0.28);
    lColArr[0].copy(fountainIceLanternCol).lerp(springLightCol, fx.fountainBlend * 0.62);
    lPosArr[1].w = Math.min(0.86, 0.18 + duskNightBoost * 0.38 + (fx.ceremonyActive ? 0.24 : 0));
    lPosArr[2].w = Math.min(0.84, 0.20 + duskNightBoost * 0.42 + fx.kioskLampJump * 0.20);

    // 7c. 每帧零 GC 周期水落波纹：主池 12 处水丝带落点交替激发，中碗/顶碗独立节拍落水涟漪
    if (fx.fountainLastElapsed >= 0 && elapsed < fx.fountainLastElapsed) {
      fx.fountainMainDropTimer = 0.30;
      fx.fountainTier1DropTimer = 0.48;
      fx.fountainTier2DropTimer = 0.62;
    }
    fx.fountainLastElapsed = elapsed;

    fx.fountainMainDropTimer += safeDt;
    if (fx.fountainMainDropTimer >= 0.30) {
      fx.fountainMainDropTimer -= 0.30;
      const pt = fountainMainDropPts[fx.fountainMainDropIdx];
      fx.fountainMainDropIdx = (fx.fountainMainDropIdx + 1) % fountainMainDropPts.length;
      fountainWater.triggerWave(pt.x, pt.z, { strength: pt.strength + fx.fountainPulse * 0.42 });
    }

    fx.fountainTier1DropTimer += safeDt;
    if (fx.fountainTier1DropTimer >= 0.48) {
      fx.fountainTier1DropTimer -= 0.48;
      const pt1 = fountainTier1DropPts[fx.fountainTier1DropIdx];
      fx.fountainTier1DropIdx = (fx.fountainTier1DropIdx + 1) % fountainTier1DropPts.length;
      tier1Water.triggerWave(pt1.x, pt1.z, { strength: 0.62 + fx.fountainPulse * 0.34 });
    }

    fx.fountainTier2DropTimer += safeDt;
    if (fx.fountainTier2DropTimer >= 0.62) {
      fx.fountainTier2DropTimer -= 0.62;
      const pt2 = fountainTier2DropPts[fx.fountainTier2DropIdx];
      fx.fountainTier2DropIdx = (fx.fountainTier2DropIdx + 1) % fountainTier2DropPts.length;
      tier2Water.triggerWave(pt2.x, pt2.z, { strength: 0.50 + fx.fountainPulse * 0.28 });
    }

    waterRibbonMat.uniforms.uTime.value = elapsed;
    waterRibbonMat.uniforms.uSpring.value = fx.fountainBlend;

    rainbowVeilMat.uniforms.uTime.value = elapsed;
    rainbowVeilMat.uniforms.uOpacity.value = fx.fountainBlend;
    rainbowVeilMesh.visible = fx.fountainBlend > 0.02;

    fMistMat.uniforms.uTime.value = elapsed;
    fMistMat.uniforms.uSpring.value = fx.fountainBlend;
    fMistMat.uniforms.uPulse.value = fx.fountainPulse;

    tmpColor.setHex(0x7dd3fc).lerp(springLightCol, fx.fountainBlend * 0.65);
    fountainLight.color.copy(tmpColor);
    fountainLight.intensity = 0.72 + fx.fountainPulse * 1.8 + nightF * 0.95;

    // 8. 【微交互③】公告亭顶灯暖光跳动
    fx.kioskLampJump = Math.max(0, fx.kioskLampJump - dt * 1.9);
    const jumpScale = 1 + Math.sin(fx.kioskLampJump * Math.PI * 3) * 0.22 * fx.kioskLampJump;
    kioskLamp.scale.setScalar(jumpScale);
    const warmBase = 0.52 + duskF * 0.78 + nightF * 1.15 + fog * 0.30;
    kioskLampMat.emissiveIntensity = warmBase * 1.48 + fx.kioskLampJump * 2.0;
    kioskHaloMat.opacity = Math.min(0.88, warmBase * 0.44 + fx.kioskLampJump * 0.32);
    kioskOuterHaloMat.opacity = Math.min(0.46, warmBase * 0.22 + fx.kioskLampJump * 0.18);
    gateWarmPoolLight.intensity = (isSoftware ? 0.72 : 0.95) * (0.85 + duskF * 0.65 + nightF * 1.05 + fog * 0.22);
    noticeLampLight.intensity = warmBase * 1.65 + fx.kioskLampJump * 2.2;
    cloisterLampLight.intensity = warmBase * 1.65;

    // 9. 【微交互④】狮鹫石像抖雪震颤、眼瞳微光与缓慢复雪 + 84 粒 3D 雪尘坠落
    if (fx.griffinShakeTimer > 0) {
      fx.griffinShakeTimer = Math.max(0, fx.griffinShakeTimer - dt);
    }
    fx.griffinSnowCover = Math.min(1.0, fx.griffinSnowCover + dt * 0.065);
    fx.griffinEyeGlow += (0.72 + nightF * 0.65 - fx.griffinEyeGlow) * (1 - Math.exp(-dt * 1.8));

    griffins.forEach((gr, gi) => {
      const sh = fx.griffinShakeTimer > 0 ? Math.sin(elapsed * 38 + gi) * 0.05 * fx.griffinShakeTimer : 0;
      gr.body.rotation.z = sh;
      gr.wings.forEach((w) => {
        const flap = fx.griffinShakeTimer > 0 ? Math.sin(fx.griffinShakeTimer * Math.PI * 4) * 0.22 : 0;
        w.group.rotation.z = -w.side * flap;
      });
      gr.snowCaps.scale.set(
        0.55 + fx.griffinSnowCover * 0.45,
        Math.max(0.05, fx.griffinSnowCover),
        0.55 + fx.griffinSnowCover * 0.45
      );
      gr.snowCaps.visible = fx.griffinSnowCover > 0.09;
      gr.eyeMat.emissiveIntensity = fx.griffinEyeGlow + flash * 1.6;
    });

    if (fx.griffinParticlesActive) {
      let aliveCount = 0;
      let maxRatio = 0;
      for (let i = 0; i < griffinSnowCount; i++) {
        const d = gSnowData[i];
        if (d.life > 0) {
          d.life -= dt;
          d.vy -= 2.35 * dt;
          d.vx += (Math.sin(elapsed * 3.5 + i) * 0.6 - wind * 0.9) * dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.z += d.vz * dt;
          if (d.y < 0.05) {
            d.y = 0.05;
            d.life = Math.min(d.life, 0.15);
          }
          const ratio = Math.max(0, d.life / d.maxLife);
          if (ratio > maxRatio) maxRatio = ratio;
          aliveCount++;
          aDummy.position.set(d.x, d.y, d.z);
          aDummy.rotation.set(elapsed * 3 + i, elapsed * 2.4, i);
          aDummy.scale.setScalar(d.scale * (0.35 + ratio * 0.8));
          aDummy.updateMatrix();
          griffinSnowInst.setMatrixAt(i, aDummy.matrix);
        } else {
          aDummy.position.set(0, -20, 0);
          aDummy.scale.setScalar(0.001);
          aDummy.updateMatrix();
          griffinSnowInst.setMatrixAt(i, aDummy.matrix);
        }
      }
      griffinSnowInst.instanceMatrix.needsUpdate = true;
      gSnowMat.opacity = Math.min(0.88, maxRatio * 1.1);
      if (aliveCount === 0) {
        fx.griffinParticlesActive = false;
        griffinSnowInst.visible = false;
      }
    }

    // 10. 柔光霜尘空气微粒飘落
    const gust = 0.5 + wind * 2.2;
    for (let i = 0; i < snowAirCount; i++) {
      const d = snowAirData[i];
      d.x += (d.vx * gust + Math.sin(elapsed * 1.4 + d.phase) * 0.25) * dt;
      d.y -= d.vy * (0.8 + wind * 0.45) * dt;
      if (d.y < 0.1 || d.x < -22 || d.x > 22) {
        d.x = (Math.random() - 0.5) * 40;
        d.y = 9.5 + Math.random() * 3.5;
        d.z = -11 + Math.random() * 16;
      }
      aDummy.position.set(d.x, d.y, d.z);
      aDummy.rotation.set(elapsed + d.phase, elapsed * 1.3 + d.phase, d.phase);
      aDummy.scale.setScalar(d.scale);
      aDummy.updateMatrix();
      snowAirMesh.setMatrixAt(i, aDummy.matrix);
    }
    snowAirMesh.instanceMatrix.needsUpdate = true;
  }

  // ==========================================================================
  // 【阶段 5：检查】零泄漏资源回收 dispose()
  // ==========================================================================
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
global.__WORLD3D_SCENES__["academy_gate"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["academy_gate"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/academy_gate/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 学院正门雪庭广场 — 远景精修层（Far Layer）
 *
 * 视觉构成（严格零 import，自包含供 ESM 与 file:// 双轨加载）：
 *   1. 阿斯拉学院全景远景（createPaintedBackdropPlane · 100×37 弧形环幕）
 *      精准对齐地平线与雪原底盘，呈现蓝白圣晶主塔群、大钟楼与覆雪远山；
 *      同步可逆隐藏基底 alpineRange 纯色/顶点色远山墙与旧锥形占位（绝不触碰 3D 礼堂/钟塔/东翼/雪原），彻底杜绝遮挡。
 *   2. 学院魔导结界双层星环（冰青 × 淡金）：
 *      - 主塔魔导结界双环（英雄视角与远景仰拍双可见）：纤细发光环轨、程序化星盘符文环带、
 *        12 枚冰晶菱星节点 + 8 枚香槟金符文星点与 36 粒流转星芒微粒，双向缓慢旋流。
 *      - 苍穹星冠远景高环（广角远景聚焦圣晶尖顶）：双层星环与极细光丝贯通天际。
 *   3. 远景光雾与柔亮雪晶微尘：
 *      - 多层半透明远景光雾飘带 + 塔尖天穹柔和光晕（随昼夜晨曦/暮霞/星夜与雾气动态融合）。
 *      - 远景圣晶钟楼与大礼堂斜射体积晨辉光束（3 道 H.createVolumetricShaft 随晨/昼/暮/夜平滑换色）。
 *      - 远空雪星微闪点阵（四芒微光自定义 Shader Points，昼间淡隐、暮夜渐明、雾雨柔衰）。
 *      - 双深度带 H.createSunbeamDustMotes 雪晶/淡金光尘缓慢升腾摇曳。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 程序化高清魔导星盘符文环带贴图（细线条冰青 + 淡金刻度与星印，通透不糊） */
function createArcaneRuneBandTexture(THREE, tracker) {
  const w = 1024;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  // 上下双层纤细冰青/淡金边线
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 18); ctx.lineTo(w, 18);
  ctx.moveTo(0, h - 18); ctx.lineTo(w, h - 18);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(253, 230, 138, 0.56)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 26); ctx.lineTo(w, 26);
  ctx.moveTo(0, h - 26); ctx.lineTo(w, h - 26);
  ctx.stroke();

  // 72 等分精细星盘刻度
  for (let i = 0; i < 72; i++) {
    const x = (i / 72) * w;
    const major = i % 6 === 0;
    const mid = i % 3 === 0;
    const tickH = major ? 16 : mid ? 10 : 6;
    ctx.strokeStyle = major
      ? 'rgba(254, 243, 199, 0.85)'
      : 'rgba(125, 211, 252, 0.62)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x, 18); ctx.lineTo(x, 18 + tickH);
    ctx.moveTo(x, h - 18); ctx.lineTo(x, h - 18 - tickH);
    ctx.stroke();
  }

  // 12 组阿斯拉几何星徽与魔法阵符纹节点
  const segCount = 12;
  const segW = w / segCount;
  const cy = h * 0.5;
  for (let i = 0; i < segCount; i++) {
    const cx = (i + 0.5) * segW;
    const isGold = i % 2 === 1;

    // 外细菱框
    ctx.strokeStyle = isGold
      ? 'rgba(253, 230, 138, 0.88)'
      : 'rgba(186, 230, 253, 0.92)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 24);
    ctx.lineTo(cx + 15, cy);
    ctx.lineTo(cx, cy + 24);
    ctx.lineTo(cx - 15, cy);
    ctx.closePath();
    ctx.stroke();

    // 中心星芒十字
    ctx.strokeStyle = isGold
      ? 'rgba(254, 249, 195, 0.95)'
      : 'rgba(224, 242, 254, 0.96)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy); ctx.lineTo(cx + 22, cy);
    ctx.moveTo(cx, cy - 16); ctx.lineTo(cx, cy + 16);
    ctx.stroke();

    // 节点之间精致细弧与几何点符
    const leftX = i * segW + 10;
    const rightX = (i + 1) * segW - 10;
    ctx.fillStyle = isGold
      ? 'rgba(253, 230, 138, 0.72)'
      : 'rgba(125, 211, 252, 0.76)';
    for (const gx of [leftX + 12, rightX - 12]) {
      ctx.beginPath();
      ctx.arc(gx, cy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(gx, cy, 7.5, 0, Math.PI * 2);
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

/** 柔和远景水平光雾飘带贴图（四边羽化无硬边） */
function createHorizonMistRibbonTexture(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  // 多团柔和叠加椭圆云雾，营造自然飘渺的远景光带
  const blobs = [
    [0.24, 0.54, 0.22, 0.36, 0.42],
    [0.44, 0.48, 0.28, 0.42, 0.56],
    [0.62, 0.52, 0.26, 0.38, 0.48],
    [0.78, 0.56, 0.20, 0.34, 0.36],
  ];
  for (const [bx, by, rx, ry, alpha] of blobs) {
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const grad = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1.0);
    grad.addColorStop(0.0, `rgba(240, 249, 255, ${alpha})`);
    grad.addColorStop(0.5, `rgba(204, 236, 255, ${(alpha * 0.48).toFixed(3)})`);
    grad.addColorStop(1.0, 'rgba(204, 236, 255, 0)');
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
 * 构建双层逆向旋转的魔导结界星环组件（冰青外环 + 淡金内环 + 菱星符文节点 + 轨迹光点）
 */
function buildArcaneStarRingAssembly(THREE, tracker, {
  outerRadius = 15.0,
  innerRadius = 11.8,
  innerOffsetY = 0.85,
  outerTube = 0.072,
  innerTube = 0.058,
  outerStarCount = 12,
  innerGemCount = 8,
  sparkCount = 36,
  withRuneBand = true,
  runeBandTex = null,
  glowTex = null,
  outerSpeed = 0.072,
  innerSpeed = -0.104,
} = {}) {
  const root = new THREE.Group();
  const outerPivot = new THREE.Group();
  const innerPivot = new THREE.Group();
  innerPivot.position.y = innerOffsetY;
  root.add(outerPivot, innerPivot);

  const animatedMats = [];
  const registerMat = (mat, baseOp, isGold = false) => {
    animatedMats.push({ mat, baseOp, isGold });
    return mat;
  };

  // --- 外层冰青魔导细环组 ---
  const cyanMainMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.56, false);

  const cyanFineMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.42, false);

  const cyanRingMain = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius, outerTube, 10, 96)),
    cyanMainMat
  );
  cyanRingMain.rotation.x = Math.PI * 0.5;
  cyanRingMain.renderOrder = 1;

  const cyanRingHaloOut = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius + 0.62, outerTube * 0.42, 8, 96)),
    cyanFineMat
  );
  cyanRingHaloOut.rotation.x = Math.PI * 0.5;
  cyanRingHaloOut.renderOrder = 1;

  const cyanRingHaloIn = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius - 0.58, outerTube * 0.36, 8, 84)),
    cyanFineMat
  );
  cyanRingHaloIn.rotation.x = Math.PI * 0.5;
  cyanRingHaloIn.renderOrder = 1;

  outerPivot.add(cyanRingMain, cyanRingHaloOut, cyanRingHaloIn);

  // 可选：精致星盘符文透光环带
  if (withRuneBand && runeBandTex) {
    const bandMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
      map: runeBandTex,
      color: 0xdff6ff,
      transparent: true,
      opacity: 0.46,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })), 0.46, false);
    const bandMesh = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(outerRadius - 1.45, outerRadius - 1.45, 0.86, 72, 1, true)),
      bandMat
    );
    bandMesh.position.y = innerOffsetY * 0.42;
    bandMesh.renderOrder = 1;
    outerPivot.add(bandMesh);
  }

  // 外环菱星符文光点（冰白主星 + 冰青辅星）
  const starGeo = tracker.geo(new THREE.OctahedronGeometry(0.26, 0));
  const starWhiteMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf0f9ff,
    transparent: true,
    opacity: 0.86,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.86, false);
  const starCyanHaloMat = glowTex ? registerMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.52, false) : null;

  const outerStars = [];
  for (let i = 0; i < outerStarCount; i++) {
    const angle = (i / outerStarCount) * Math.PI * 2;
    const isCardinal = i % Math.max(1, Math.round(outerStarCount / 4)) === 0;
    const sx = Math.cos(angle) * outerRadius;
    const sz = Math.sin(angle) * outerRadius;

    const star = new THREE.Mesh(starGeo, isCardinal ? starWhiteMat : cyanMainMat);
    const scaleBase = isCardinal ? 1.28 : 0.82;
    star.scale.set(0.72 * scaleBase, 1.85 * scaleBase, 0.72 * scaleBase);
    star.position.set(sx, 0, sz);
    star.renderOrder = 1;
    outerPivot.add(star);
    outerStars.push({ mesh: star, phase: i * 0.77, scaleBase });

    if (starCyanHaloMat) {
      const sp = new THREE.Sprite(starCyanHaloMat);
      sp.position.set(sx, 0, sz);
      const spSize = isCardinal ? 2.85 : 1.75;
      sp.scale.set(spSize, spSize, 1);
      sp.renderOrder = 1;
      outerPivot.add(sp);
    }
  }

  // --- 内层香槟淡金魔导星环组（逆向缓转） ---
  const goldMainMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.52, true);

  const goldFineMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf5d07a,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.36, true);

  const goldRingMain = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(innerRadius, innerTube, 10, 84)),
    goldMainMat
  );
  goldRingMain.rotation.x = Math.PI * 0.5;
  goldRingMain.renderOrder = 1;

  const goldRingIn = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(innerRadius - 0.55, innerTube * 0.42, 8, 72)),
    goldFineMat
  );
  goldRingIn.rotation.x = Math.PI * 0.5;
  goldRingIn.renderOrder = 1;
  innerPivot.add(goldRingMain, goldRingIn);

  // 6 段精致淡金外弧刻度轨
  const arcGeo = tracker.geo(new THREE.TorusGeometry(innerRadius + 0.52, innerTube * 0.46, 8, 18, Math.PI * 0.21));
  for (let a = 0; a < 6; a++) {
    const arc = new THREE.Mesh(arcGeo, goldFineMat);
    arc.rotation.x = Math.PI * 0.5;
    arc.rotation.z = (a / 6) * Math.PI * 2;
    arc.renderOrder = 1;
    innerPivot.add(arc);
  }

  // 内环香槟金符文星钻节点
  const gemGeo = tracker.geo(new THREE.OctahedronGeometry(0.21, 0));
  const goldHaloMat = glowTex ? registerMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xfde68a,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.48, true) : null;

  for (let i = 0; i < innerGemCount; i++) {
    const angle = (i / innerGemCount) * Math.PI * 2 + Math.PI / innerGemCount;
    const gx = Math.cos(angle) * innerRadius;
    const gz = Math.sin(angle) * innerRadius;

    const gem = new THREE.Mesh(gemGeo, goldMainMat);
    gem.scale.set(0.85, 1.55, 0.85);
    gem.position.set(gx, 0, gz);
    gem.renderOrder = 1;
    innerPivot.add(gem);

    if (goldHaloMat) {
      const sp = new THREE.Sprite(goldHaloMat);
      sp.position.set(gx, 0, gz);
      sp.scale.set(1.9, 1.9, 1);
      sp.renderOrder = 1;
      innerPivot.add(sp);
    }
  }

  // 双轨悬浮星芒符文微粒点阵（Points）
  const pPos = new Float32Array(sparkCount * 3);
  const pCol = new Float32Array(sparkCount * 3);
  const cIce = new THREE.Color(0xbae6fd);
  const cWhite = new THREE.Color(0xf0f9ff);
  const cGold = new THREE.Color(0xfde68a);
  for (let i = 0; i < sparkCount; i++) {
    const onInner = i % 3 === 0;
    const rad = onInner
      ? innerRadius + ((i % 5) - 2) * 0.24
      : outerRadius + ((i % 7) - 3) * 0.22;
    const ang = (i / sparkCount) * Math.PI * 2 + (onInner ? 0.31 : 0);
    pPos[i * 3] = Math.cos(ang) * rad;
    pPos[i * 3 + 1] = (onInner ? innerOffsetY : 0) + Math.sin(i * 1.9) * 0.34;
    pPos[i * 3 + 2] = Math.sin(ang) * rad;
    const pick = onInner ? cGold : (i % 2 === 0 ? cIce : cWhite);
    pCol[i * 3] = pick.r;
    pCol[i * 3 + 1] = pick.g;
    pCol[i * 3 + 2] = pick.b;
  }
  const sparkGeo = tracker.geo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const sparkMat = registerMat(tracker.mat(new THREE.PointsMaterial({
    size: 0.72,
    ...(glowTex ? { map: glowTex } : {}),
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
    fog: false,
  })), 0.78, false);
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  sparkPoints.renderOrder = 1;
  outerPivot.add(sparkPoints);

  function update(elapsed, env = {}) {
    const sunF = env.sunFactor ?? 1;
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor ?? 0;
    const fog = env.fogDensity ?? 0;
    const flash = env.lightningFlash ?? 0;

    // 缓慢优雅的双向星盘旋转 + 细微天球进动呼吸
    outerPivot.rotation.y = elapsed * outerSpeed;
    innerPivot.rotation.y = elapsed * innerSpeed;
    root.rotation.z = Math.sin(elapsed * 0.24) * 0.024;
    root.rotation.x = Math.cos(elapsed * 0.19) * 0.022;

    // 白天清透轻盈、黄昏暖金闪烁、夜晚星霜璀璨
    const dayScale = 0.68 + sunF * 0.06 + duskF * 0.24 + nightF * 0.54;
    const fogAtten = Math.max(0.45, 1.0 - fog * 0.38);
    const pulse = 0.90 + 0.10 * Math.sin(elapsed * 1.45);
    const lum = Math.min(1.38, dayScale * fogAtten * pulse + flash * 0.55);

    for (const entry of animatedMats) {
      const goldBoost = entry.isGold ? (1.0 + duskF * 0.18 + nightF * 0.12) : 1.0;
      entry.mat.opacity = Math.min(0.96, entry.baseOp * lum * goldBoost);
    }

    for (const s of outerStars) {
      const tw = 0.88 + 0.18 * Math.sin(elapsed * 2.2 + s.phase);
      s.mesh.rotation.y = elapsed * 0.9 + s.phase;
      s.mesh.scale.set(0.72 * s.scaleBase * tw, 1.85 * s.scaleBase * tw, 0.72 * s.scaleBase * tw);
    }
  }

  return { group: root, update };
}

/**
 * 判断材质是否具备漫反射贴图（用于严格区分带纹理建筑/雪原地面与无贴图纯色远山墙）
 */
function materialHasDiffuseMap(mat) {
  if (!mat) return false;
  if (Array.isArray(mat)) {
    for (let i = 0; i < mat.length; i++) {
      if (mat[i] && mat[i].map) return true;
    }
    return false;
  }
  return Boolean(mat.map);
}

/**
 * 可逆隐藏 academy_gate.js 基底中遮挡 GPT 弧幕的纯色远山墙：
 *   - buildAlpineMountainRange 产出的双层无贴图宽幅 BufferGeometry 山脉（世界包围盒 center.z ≈ -43.5 / -55.0，宽 118–142m，高 26–28m，注意其局部 position 为 (0,0,0) 故必须用世界 Box3 判定！）
 *   - 兼容历史低模圆锥占位（世界坐标 z <= -38 的 ConeGeometry）
 * 严格排除大礼堂(z=-25)、主钟塔(z=-26)、东翼教学楼(z=-22.2)与所有雪原地面（有贴图且薄片 height < 0.2m）。
 */
function hidePlaceholderMountainCones(THREE, built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return hidden;
  }
  if (typeof built.group.updateMatrixWorld === 'function') {
    built.group.updateMatrixWorld(true);
  }
  const hiddenSet = new Set();
  const tmpWorldPos = new THREE.Vector3();
  const tmpBox = new THREE.Box3();
  const tmpSize = new THREE.Vector3();
  const tmpCenter = new THREE.Vector3();

  built.group.traverse((obj) => {
    if (!obj || !obj.isMesh || obj.isInstancedMesh || !obj.geometry || hiddenSet.has(obj)) {
      return;
    }
    const gType = obj.geometry.type;
    obj.getWorldPosition(tmpWorldPos);

    const isLegacyCone = gType === 'ConeGeometry' && tmpWorldPos.z <= -38.0;
    let isAlpineRangeWall = false;
    if (
      !isLegacyCone &&
      (gType === 'BufferGeometry' || gType === 'PlaneGeometry') &&
      !materialHasDiffuseMap(obj.material)
    ) {
      if (!obj.geometry.boundingBox && typeof obj.geometry.computeBoundingBox === 'function') {
        obj.geometry.computeBoundingBox();
      }
      if (obj.geometry.boundingBox) {
        tmpBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
        tmpBox.getSize(tmpSize);
        tmpBox.getCenter(tmpCenter);
        if (
          tmpCenter.z <= -34.0 &&
          tmpBox.max.z <= -28.0 &&
          tmpSize.x >= 50.0 &&
          tmpSize.y >= 6.0
        ) {
          isAlpineRangeWall = true;
        }
      }
    }

    if (isLegacyCone || isAlpineRangeWall) {
      hiddenSet.add(obj);
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
    }
  });
  return hidden;
}

/**
 * 构建远空冬日雪星微闪点阵（自定义四芒微光 ShaderMaterial，零每帧对象分配）
 */
function buildDistantSkySnowStars(THREE, tracker, { count = 148, seed = 317 } = {}) {
  const n = Math.max(24, count);
  let s = seed >>> 0;
  const rnd = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const positions = new Float32Array(n * 3);
  const colors = new Float32Array(n * 3);
  const sizes = new Float32Array(n);
  const phases = new Float32Array(n);
  const palette = [
    new THREE.Color(0xf8fcff),
    new THREE.Color(0xdbeafe),
    new THREE.Color(0xbae6fd),
    new THREE.Color(0xfef3c7),
    new THREE.Color(0xe0f2fe),
  ];

  for (let i = 0; i < n; i++) {
    const i3 = i * 3;
    const u = rnd() * 2 - 1;
    const x = u * 48;
    // 随环幕弧度微微前抱，自然包裹圣晶主塔上空
    const zCurve = Math.min(8.5, (x * x) * 0.0034);
    positions[i3] = x;
    positions[i3 + 1] = 17.5 + Math.pow(rnd(), 0.78) * 22.5;
    positions[i3 + 2] = -52.5 + zCurve + (rnd() - 0.5) * 3.5;

    const pick = palette[Math.floor(rnd() * palette.length)];
    colors[i3] = pick.r;
    colors[i3 + 1] = pick.g;
    colors[i3 + 2] = pick.b;

    sizes[i] = 12 + Math.pow(rnd(), 1.6) * 22;
    phases[i] = rnd() * Math.PI * 2;
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const pixelRatio = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.22 },
      uPixelRatio: { value: pixelRatio },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        float w1 = 0.5 + 0.5 * sin(uTime * 1.45 + aPhase * 3.7);
        float w2 = 0.5 + 0.5 * cos(uTime * 2.35 + aPhase * 5.1);
        vTwinkle = 0.34 + 0.66 * (w1 * 0.65 + w2 * 0.35);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (18.0 / max(10.0, -mv.z)), 2.0, 26.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 p = (gl_PointCoord - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float core = exp(-r * r * 10.0);
        float crossH = exp(-abs(p.y) * 10.5) * exp(-abs(p.x) * 2.8);
        float crossV = exp(-abs(p.x) * 10.5) * exp(-abs(p.y) * 2.8);
        float glint = core * 0.85 + (crossH + crossV) * 0.38;
        float alpha = clamp(glint * vTwinkle * uOpacity, 0.0, 1.0);
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.renderOrder = -3;
  return { points, mat };
}

/* ============================================================================
 * 远景增强主入口 enhanceFar(THREE, ctx, built)
 * ============================================================================ */
function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'academy_gate_far_layer';

  // 1. 隐藏基底纯色远山墙（alpineRange）及低模圆锥占位，完整释放手绘阿斯拉远景天际线
  const hiddenCones = hidePlaceholderMountainCones(THREE, built);

  // 2. 挂载阿斯拉学院全景远景（100×37 弧形环幕，y = 14.5 → y ∈ [-4.0, +33.0]）
  //    雪原后沿落于 v ≈ 0.10 隐去画底前景灯柱，hero 顶缘（y ≈ 26.4）恰齐 v ≈ 0.82，
  //    使圣晶主塔、两侧雪山群峰与苍穹星环在 3D 门楼/钟塔/大礼堂背后清晰壮阔呈现
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/academy_gate_far.webp',
    fallbackType: 'academy',
    width: 100,
    height: 37,
    curveRadius: 64,
    fog: false,
    edgeFade: true,
    opacity: 0.99,
    tint: 0xdceafb,
    emissiveIntensity: 0.30,
    parallax: 0.24,
    segsX: 40,
    segsY: 6,
  });
  backdrop.position.set(0, 14.5, -54.5);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  group.add(backdrop);

  // 3. 远景光雾（柔和冷蓝衔接光雾飘带 + 压控不透明度 <= 0.10 的柔和晨辉光束 + 远空雪星）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const mistRibbonTex = createHorizonMistRibbonTexture(THREE, tracker);
  const mistRibbons = [];

  if (mistRibbonTex) {
    const ribbonSpecs = [
      { x: -24, y: 3.8, z: -47.5, w: 34, h: 6.0, baseOp: 0.065, speed: 0.42, phase: 0.3 },
      { x: 0,   y: 4.4, z: -48.2, w: 44, h: 6.4, baseOp: 0.070, speed: 0.34, phase: 1.7 },
      { x: 25,  y: 4.0, z: -47.0, w: 34, h: 6.0, baseOp: 0.062, speed: 0.38, phase: 3.1 },
      { x: -14, y: 9.4, z: -49.5, w: 36, h: 6.0, baseOp: 0.045, speed: -0.26, phase: 4.5 },
      { x: 16,  y: 9.8, z: -49.0, w: 34, h: 6.0, baseOp: 0.045, speed: -0.22, phase: 5.8 },
    ];
    for (const sp of ribbonSpecs) {
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistRibbonTex,
        color: 0xcce2f8,
        transparent: true,
        opacity: sp.baseOp,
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

  // 3.1 远景圣晶钟楼与大礼堂极柔和体积光束（严格压控不透明度 <= 0.10，绝不漂白前景/中景建筑！）
  const farSunbeams = [];
  if (typeof H.createVolumetricShaft === 'function') {
    const beamSpecs = [
      { x: -14.2, y: 21.5, z: -44.2, topR: 1.35, botR: 4.5, height: 26.0, rx: 0.16, rz: -0.30, baseOp: 0.058, phase: 0.4 },
      { x: 1.8,   y: 23.2, z: -45.6, topR: 1.65, botR: 5.2, height: 28.0, rx: 0.14, rz: -0.27, baseOp: 0.068, phase: 1.9 },
      { x: 17.6,  y: 20.8, z: -43.8, topR: 1.30, botR: 4.2, height: 25.0, rx: 0.16, rz: -0.25, baseOp: 0.052, phase: 3.4 },
    ];
    for (const bs of beamSpecs) {
      const shaft = H.createVolumetricShaft(tracker, {
        topR: bs.topR,
        botR: bs.botR,
        height: bs.height,
        color: 0xf4dfb8,
        opacity: bs.baseOp,
        readabilityBoost: 0.55,
      });
      shaft.mesh.position.set(bs.x, bs.y, bs.z);
      shaft.mesh.rotation.set(bs.rx, 0, bs.rz);
      shaft.mesh.renderOrder = -2;
      group.add(shaft.mesh);
      farSunbeams.push({ shaft, spec: bs });
    }
  }

  // 3.2 远空冬日雪星微闪点阵
  const skySnowStars = buildDistantSkySnowStars(THREE, tracker, {
    count: isSoftware ? 68 : 148,
    seed: 317,
  });
  group.add(skySnowStars.points);

  // 主塔群上空轻柔天光光晕（严格压低不透明度防过曝）
  let zenithAura = null;
  let zenithAuraMat = null;
  if (glowTex) {
    zenithAuraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.055,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    zenithAura = new THREE.Sprite(zenithAuraMat);
    zenithAura.position.set(0, 22.8, -49.5);
    zenithAura.scale.set(34, 18, 1);
    zenithAura.renderOrder = -4;
    group.add(zenithAura);
  }

  // 4. 学院魔导结界双层星环（主塔群中高层双环 + 苍穹尖顶星冠双环）
  const runeBandTex = createArcaneRuneBandTexture(THREE, tracker);

  // 4.1 主塔魔导结界双环（在英雄视角与远景仰拍视角均优雅环绕主塔上空）
  const primaryRings = buildArcaneStarRingAssembly(THREE, tracker, {
    outerRadius: 15.0,
    innerRadius: 11.8,
    innerOffsetY: 0.85,
    outerTube: 0.072,
    innerTube: 0.056,
    outerStarCount: 12,
    innerGemCount: 8,
    sparkCount: isSoftware ? 20 : 36,
    withRuneBand: true,
    runeBandTex,
    glowTex,
    outerSpeed: 0.068,
    innerSpeed: -0.098,
  });
  primaryRings.group.position.set(0, 16.4, -37.5);
  group.add(primaryRings.group);

  // 4.2 苍穹圣晶尖顶星冠双环（在广角远景中呼应远景手绘主塔尖顶）
  const upperCrownRings = buildArcaneStarRingAssembly(THREE, tracker, {
    outerRadius: 11.0,
    innerRadius: 8.2,
    innerOffsetY: 0.92,
    outerTube: 0.062,
    innerTube: 0.048,
    outerStarCount: 8,
    innerGemCount: 6,
    sparkCount: isSoftware ? 14 : 24,
    withRuneBand: false,
    glowTex,
    outerSpeed: -0.054,
    innerSpeed: 0.086,
  });
  upperCrownRings.group.position.set(0, 26.0, -43.0);
  group.add(upperCrownRings.group);

  // 贯通上下星环的极细圣晶星芒光丝
  const spireBeamMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const spireBeam = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.06, 0.24, 15.5, 10, 1, true)),
    spireBeamMat
  );
  spireBeam.position.set(0, 24.5, -43.0);
  spireBeam.renderOrder = 1;
  group.add(spireBeam);

  // 5. 飘荡的柔亮雪晶微尘（压低密度与透明度防糊化远景塔楼）
  const farMotesMain = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 48 : 96,
    width: 46,
    height: 18,
    depth: 14,
    colors: [0xeaf6ff, 0xbae6fd, 0x7dd3fc, 0xfef3c7],
    size: 20,
    opacity: 0.38,
    speed: 0.24,
    seed: 109,
  });
  farMotesMain.position.set(0, 12.6, -34.0);
  if (farMotesMain.points) {
    farMotesMain.points.renderOrder = 2;
  }
  group.add(farMotesMain);

  const farMotesCrown = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 32 : 68,
    width: 34,
    height: 15,
    depth: 10,
    colors: [0xeaf6ff, 0x7dd3fc, 0xf5dfa2, 0xbae6fd],
    size: 22,
    opacity: 0.34,
    speed: 0.20,
    seed: 211,
  });
  farMotesCrown.position.set(0, 22.4, -42.5);
  if (farMotesCrown.points) {
    farMotesCrown.points.renderOrder = 2;
  }
  group.add(farMotesCrown);

  // ==========================================================================
  // 昼夜 / 天气 / 风力 / 雷电每帧联动 update(dt, elapsed, env) —— 严格零每帧 GC
  // ==========================================================================
  const mistDayCol = new THREE.Color(0xe6f4ff);
  const mistDuskCol = new THREE.Color(0xffd4ad);
  const mistNightCol = new THREE.Color(0x5d86d6);
  const auraDayCol = new THREE.Color(0xbae6fd);
  const auraDuskCol = new THREE.Color(0xffe0a8);
  const auraNightCol = new THREE.Color(0x60a5fa);
  const beamDawnCol = new THREE.Color(0xffe7bc);
  const beamDayCol = new THREE.Color(0xf0f8ff);
  const beamDuskCol = new THREE.Color(0xffb978);
  const beamNightCol = new THREE.Color(0x7cc4ff);
  const tmpCol = new THREE.Color();
  const tmpBeamCol = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const sunF = env.sunFactor ?? 1;
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor ?? 0;
    const fog = env.fogDensity ?? 0;
    const wind = env.windStrength ?? 0.22;
    const flash = env.lightningFlash ?? 0;
    const isDawn = env.timeOfDay === 'dawn' ? 1.0 : 0.0;

    // 1. 全景环幕视差 + 昼夜调色 + 雾气自然融合
    const camX = typeof env.cameraX === 'number'
      ? env.cameraX
      : Math.max(-14, Math.min(14, env.playerX || 0));
    backdrop.update(elapsed, env, camX);

    if (backdrop.material) {
      if (fog > 0.02) {
        tmpCol.copy(mistDayCol);
        if (duskF > 0.01) tmpCol.lerp(mistDuskCol, duskF * 0.62);
        if (nightF > 0.01) tmpCol.lerp(mistNightCol, nightF * 0.72);
        backdrop.material.color.lerp(tmpCol, Math.min(0.32, fog * 0.32));
      }
      if (flash > 0.01) {
        backdrop.material.emissiveIntensity += flash * 0.48;
      }
    }

    // 2. 远景光雾飘带缓慢漂移与色温联动
    tmpCol.copy(mistDayCol);
    if (duskF > 0.01) tmpCol.lerp(mistDuskCol, duskF * 0.65);
    if (nightF > 0.01) tmpCol.lerp(mistNightCol, nightF * 0.68);

    const windBoost = 0.75 + wind * 1.4;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      const drift = Math.sin(elapsed * 0.14 * windBoost + sp.phase) * 4.2;
      r.mesh.position.x = sp.x + drift + camX * 0.16;
      r.mesh.position.y = sp.y + Math.cos(elapsed * 0.22 + sp.phase) * 0.35;
      r.mat.color.copy(tmpCol);
      const mistTarget = sp.baseOp * (0.85 + fog * 1.45 + duskF * 0.22 + nightF * 0.15);
      r.mat.opacity = Math.min(0.32, mistTarget + flash * 0.12);
    }

    if (zenithAura && zenithAuraMat) {
      tmpCol.copy(auraDayCol);
      if (duskF > 0.01) tmpCol.lerp(auraDuskCol, duskF * 0.65);
      if (nightF > 0.01) tmpCol.lerp(auraNightCol, nightF * 0.55);
      zenithAuraMat.color.copy(tmpCol);
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 0.9);
      zenithAuraMat.opacity = Math.min(0.11, (0.045 + duskF * 0.03 + nightF * 0.04 + flash * 0.08) * breath);
      zenithAura.position.x = camX * 0.18;
    }

    // 2.1 远景圣晶钟楼晨辉斜射光束（严格压控不透明度 <= 0.10，淡暖金/冰青柔和衰减！）
    if (farSunbeams.length > 0) {
      tmpBeamCol.copy(beamDayCol);
      if (isDawn > 0.5) tmpBeamCol.lerp(beamDawnCol, 0.80);
      if (duskF > 0.01) tmpBeamCol.lerp(beamDuskCol, Math.min(1, duskF * 0.90));
      if (nightF > 0.01) tmpBeamCol.lerp(beamNightCol, Math.min(1, nightF * 0.95));
      const beamEnvScale = (0.68 + sunF * 0.22 + isDawn * 0.16 + duskF * 0.24 + nightF * 0.08)
        * Math.max(0.45, 1.0 - fog * 0.28);
      for (let i = 0; i < farSunbeams.length; i++) {
        const fb = farSunbeams[i];
        const sway = 0.88 + 0.12 * Math.sin(elapsed * 0.65 + fb.spec.phase);
        const op = Math.min(0.10, fb.spec.baseOp * beamEnvScale * sway + flash * 0.04);
        fb.shaft.mesh.position.x = fb.spec.x + camX * 0.14;
        fb.shaft.mesh.rotation.z = fb.spec.rz + Math.sin(elapsed * 0.22 + fb.spec.phase) * 0.018;
        fb.shaft.setState(tmpBeamCol, op, elapsed);
      }
    }

    // 2.2 远空冬日雪星微闪（昼间冰晶微芒、暮色渐显、星夜璀璨）
    skySnowStars.mat.uniforms.uTime.value = elapsed;
    const starVis = (0.16 + isDawn * 0.10 + duskF * 0.42 + nightF * 0.78)
      * Math.max(0.28, 1.0 - fog * 0.55);
    skySnowStars.mat.uniforms.uOpacity.value = Math.min(0.96, starVis + flash * 0.18);
    skySnowStars.points.position.x = camX * 0.12;

    // 3. 双层学院魔导结界星环 + 苍穹星冠呼吸旋流
    primaryRings.group.position.y = 16.4 + Math.sin(elapsed * 0.55) * 0.22;
    upperCrownRings.group.position.y = 26.0 + Math.cos(elapsed * 0.48) * 0.28;
    primaryRings.update(elapsed, env);
    upperCrownRings.update(elapsed, env);

    spireBeamMat.opacity = Math.min(
      0.42,
      (0.11 + duskF * 0.06 + nightF * 0.14 + flash * 0.2) * (0.85 + 0.15 * Math.sin(elapsed * 1.8)) * Math.max(0.4, 1 - fog * 0.4)
    );

    // 4. 远景雪晶/淡金柔亮微尘飘荡
    farMotesMain.update(dt, elapsed, env);
    farMotesCrown.update(dt, elapsed, env);
  }

  function dispose() {
    for (const item of hiddenCones) {
      try {
        if (item.obj) item.obj.visible = item.prevVisible;
      } catch (_) {}
    }
    hiddenCones.length = 0;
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
 * layers/academy_gate/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 学院正门雪庭广场 — 近景框景与中景建筑精修插件层（Step B）
 *
 * 设计铁律：
 *   1. 严禁任何 import 语句，全部能力由 (THREE, ctx, built) 注入
 *   2. 严守只增不减、绝不改动原场景已有元素、绝不阻挡可行走区 (walkBounds) 与 5 处出口/交互
 *   3. 统一雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青 (#93c5fd) · 香槟金 (#e5c16b) · 冬日寒霜银叶视觉语言
 *   4. 所有资源经 H.createTracker() 闭环回收，零 WebGL 泄漏，每帧零对象分配
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'academy_gate_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -20,
    maxX: 20,
    minZ: -2.8,
    maxZ: 3.4,
  };
  const fgMinZ = walkBounds.maxZ + 0.6;

  // 共享精细 PBR 材质（冷灰褐古木枝干、压控白昼不过曝雪瓷石材、哑光覆雪、香槟金）
  const barkRaw = worldTex && typeof worldTex.bark === 'function' ? worldTex.bark('ancient') : null;
  const barkMap = barkRaw && barkRaw.isTexture ? barkRaw : (barkRaw && barkRaw.map ? barkRaw.map : null);
  const sharedMats = {
    weatheredBark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6e6055,
      ...(barkMap ? { map: barkMap } : {}),
      roughness: 0.88,
      metalness: 0.03,
    })),
    snowCap: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdde8f6,
      roughness: 0.80,
      metalness: 0.01,
      emissive: new THREE.Color(0xbcd6f4),
      emissiveIntensity: 0.0,
    })),
    porcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4e1f0,
      roughness: 0.64,
      metalness: 0.01,
      envMapIntensity: 0.32,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.0,
    })),
    stoneShadow: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7b93b5,
      roughness: 0.86,
      metalness: 0.0,
      envMapIntensity: 0.22,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1652d6,
      roughness: 0.46,
      metalness: 0.14,
    })),
    ironBracket: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1f2838,
      roughness: 0.42,
      metalness: 0.82,
    })),
    goldPin: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0d284,
      roughness: 0.28,
      metalness: 0.72,
      emissive: new THREE.Color(0x6b4c14),
      emissiveIntensity: 0.12,
    })),
  };

  // 隐藏 H.createExtrudedGothicArch 顶心孤立黄菱形（杜绝孤立黄菱形穿帮！）
  function stripIsolatedOctaGems(obj) {
    if (!obj || typeof obj.traverse !== 'function') return;
    obj.traverse((child) => {
      if (child && child.isMesh && child.geometry && child.geometry.type === 'OctahedronGeometry') {
        child.visible = false;
      }
    });
  }

  const softShrubs = [];

  /** 3A 双层立体雪松/雪柏灌木构建器（H.createLayeredFoliageCluster，3D 有机内核 + 球冠叶壳，彻底替换旧版 X 交叉卡片灌木！） */
  function buildSculptedSnowCedarShrub({ width = 2.0, height = 1.4, depth = 1.5, seed = 1, withShadow = true } = {}) {
    const g = new THREE.Group();

    if (withShadow) {
      const sh = H.createContactShadowDecal(tracker, {
        w: width * 1.05,
        d: depth * 1.05,
        opacity: 0.38,
        y: 0.018,
        color: 0x101c34,
        shape: 'oval',
      });
      g.add(sh);
      contactShadows.push({ decal: sh, baseOp: 0.38 });
    }

    // 底部真实木质灌丛短干（深藏于蓬松针叶群内部，稳固接地）
    const stem = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.05, 0.09, height * 0.36, 7)),
      sharedMats.weatheredBark
    );
    stem.position.y = height * 0.18;
    g.add(stem);

    // 采用新版 3A 体积叶簇引擎（style: 'snowPine'，双层 3D 多叶核心 + 凸面球冠叶壳，零 X 交叉纸片！）
    const layerCount = Math.max(7, Math.min(11, Math.round(Math.max(width, depth) * 3.8)));
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'snowPine',
      width,
      height,
      depth,
      layers: layerCount,
      seed,
      swayAmp: 0.032,
      withShadow: false,
    });
    g.add(cluster);

    softShrubs.push({ group: cluster, phase: seed * 0.83 });
    return g;
  }

  const gothicArches = [];
  const wetPuddles = [];
  const puddleShimmers = [];
  const contactShadows = [];
  const courtyardMotes = [];

  // ==========================================================================
  // 一、雪庭前景框景（外退至 x = ±12.60 彻底消除左右 20px 惨白切边与金矛戳屏！）
  //     精雕带柱础/凹槽/倒角哥特石柱 + 立体雪松灌木（已彻底移除画外无枝悬空蓝花探枝与边缘挂旗）
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'academy_gate_foreground_frame';
  group.add(fgGroup);

  // 1.1 前景左右精雕哥特石柱檐角（外退至 x = ±12.6，彻底杜绝默认视野边缘 20px 惨白切边！）
  const fgArchSpecs = [
    { side: -1, x: -12.6, z: Math.max(fgMinZ + 1.85, 5.85), ry: 0.20 },
    { side: 1, x: 12.6, z: Math.max(fgMinZ + 1.85, 5.85), ry: -0.20 },
  ];

  for (const spec of fgArchSpecs) {
    const fgArch = H.createExtrudedGothicArch(tracker, {
      width: 5.6,
      height: 9.0,
      frameWidth: 0.46,
      depth: 0.62,
      springRatio: 0.62,
      color: 0xd4e1f0,
      accentColor: 0xf0d284,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    stripIsolatedOctaGems(fgArch);
    fgArch.position.set(spec.x, 0, spec.z);
    fgArch.rotation.y = spec.ry;

    // 精雕内侧柱身阶梯石柱础、竖向双凹槽与倒角冠檐（彻底告别光面大白方块！）
    const innerPierX = -spec.side * (5.6 * 0.5 + 0.46 * 0.5);
    const pierPlinthA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.28, 0.94)), sharedMats.stoneShadow);
    pierPlinthA.position.set(innerPierX, 0.14, 0);
    const pierPlinthB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.24, 0.82)), sharedMats.porcelain);
    pierPlinthB.position.set(innerPierX, 0.40, 0);
    const pierPlinthGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.05, 0.86)), sharedMats.goldPin);
    pierPlinthGold.position.set(innerPierX, 0.54, 0);
    // 柱面双条垂直雕花凹槽（增加博物馆级石刻明暗起伏）
    [-0.12, 0.12].forEach((fx) => {
      const flute = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 4.45, 0.05)), sharedMats.stoneShadow);
      flute.position.set(innerPierX + fx, 2.95, 0.32);
      fgArch.add(flute);
    });
    // 柱肩挑出雕花倒角线脚檐口
    const pierCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.18, 0.86)), sharedMats.porcelain);
    pierCap.position.set(innerPierX, 5.56, 0);
    const pierCapGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.80, 0.05, 0.90)), sharedMats.goldPin);
    pierCapGold.position.set(innerPierX, 5.44, 0);

    // 内柱肩纤细锻铁卷草托架（零孤立黄菱形、零悬空 UFO 雪盘、零锯齿冰凌！）
    const scrollDir = -spec.side;
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(innerPierX - scrollDir * 0.12, 4.45, 0.22),
      new THREE.Vector3(innerPierX - scrollDir * 0.44, 4.92, 0.24),
      new THREE.Vector3(innerPierX - scrollDir * 0.58, 5.36, 0.22),
      new THREE.Vector3(innerPierX - scrollDir * 0.28, 5.52, 0.20),
    ]);
    const scrollMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(scrollCurve, 14, 0.022, 6, false)),
      sharedMats.ironBracket
    );
    const scrollRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.14, 0.016, 6, 16)),
      sharedMats.goldPin
    );
    scrollRing.position.set(innerPierX - scrollDir * 0.36, 5.18, 0.23);

    fgArch.add(pierPlinthA, pierPlinthB, pierPlinthGold, pierCap, pierCapGold, scrollMesh, scrollRing);
    fgGroup.add(fgArch);
    gothicArches.push(fgArch);
  }

  // 1.1b 前景雪瓷栏柱间精雕学院星穹铁艺护栏（删除粗糙方雪条与细锯齿冰凌！）
  function buildStarryBalustradeSpan(xStart, xEnd, zPos) {
    const spanGroup = new THREE.Group();
    const len = xEnd - xStart;
    const midX = (xStart + xEnd) * 0.5;
    spanGroup.position.set(midX, 0, zPos);

    const railShadow = H.createContactShadowDecal(tracker, {
      w: len + 0.25,
      d: 0.62,
      opacity: 0.28,
      y: 0.018,
      color: 0x101c34,
      shape: 'rect',
    });
    spanGroup.add(railShadow);
    contactShadows.push({ decal: railShadow, baseOp: 0.28 });

    // 底部精雕雪瓷石矮槛（承托铁艺护栏，告别铁杆悬空感）
    const stoneCurb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.18, 0.22)), sharedMats.porcelain);
    stoneCurb.position.y = 0.09;
    stoneCurb.receiveShadow = true;
    const curbCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + 0.04, 0.05, 0.26)), sharedMats.stoneShadow);
    curbCap.position.y = 0.20;
    const topBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.065, 0.08)), sharedMats.ironBracket);
    topBar.position.y = 0.96;
    const topGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len - 0.06, 0.022, 0.05)), sharedMats.goldPin);
    topGold.position.y = 1.00;
    const midBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.042, 0.055)), sharedMats.ironBracket);
    midBar.position.y = 0.78;
    const botBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.055, 0.065)), sharedMats.ironBracket);
    botBar.position.y = 0.28;
    spanGroup.add(stoneCurb, curbCap, topBar, topGold, midBar, botBar);

    const barCount = Math.max(8, Math.round(len / 0.36));
    const balGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.68, 8));
    const ringGeo = tracker.geo(new THREE.TorusGeometry(0.068, 0.012, 6, 14));
    const archletGeo = tracker.geo(new THREE.TorusGeometry(0.16, 0.013, 6, 12, Math.PI));
    for (let i = 1; i < barCount; i++) {
      const bx = -len * 0.5 + (i / barCount) * len;
      const bar = new THREE.Mesh(balGeo, sharedMats.ironBracket);
      bar.position.set(bx, 0.62, 0);
      spanGroup.add(bar);
      if (i % 2 === 0) {
        const ring = new THREE.Mesh(ringGeo, sharedMats.goldPin);
        ring.position.set(bx, 0.87, 0);
        spanGroup.add(ring);
        if (i < barCount - 1) {
          const archlet = new THREE.Mesh(archletGeo, sharedMats.ironBracket);
          archlet.position.set(bx + (len / barCount) * 0.5, 0.78, 0);
          spanGroup.add(archlet);
        }
      }
    }

    // 栏杆正中精雕星穹圆徽与两侧 S 卷草铁艺
    const emblemRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.020, 8, 22)), sharedMats.goldPin);
    emblemRing.position.set(0, 0.55, 0);
    const emblemInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.014, 6, 18)), sharedMats.ironBracket);
    emblemInner.position.set(0, 0.55, 0);
    [-1, 1].forEach((sd) => {
      const sc = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sd * 0.24, 0.55, 0),
        new THREE.Vector3(sd * 0.44, 0.69, 0),
        new THREE.Vector3(sd * 0.64, 0.52, 0),
        new THREE.Vector3(sd * 0.50, 0.38, 0),
      ]);
      spanGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sc, 10, 0.014, 6, false)), sharedMats.goldPin));
    });
    spanGroup.add(emblemRing, emblemInner);

    fgGroup.add(spanGroup);
  }
  buildStarryBalustradeSpan(-12.56, -7.04, 4.25);
  buildStarryBalustradeSpan(7.04, 12.56, 4.25);

  // 1.2 前景左右底部立体柔软雪松小灌木（精准避让前景拱门双墩 ±9.57/±15.63、栏柱 ±6.8 与护栏 z=4.25，零穿模！）
  const fgShrubSpecs = [
    { x: -8.10, z: Math.max(fgMinZ + 1.38, 5.38), w: 1.65, h: 1.40, d: 1.15, seed: 301 },
    { x: -12.60, z: Math.max(fgMinZ + 1.48, 5.48), w: 2.10, h: 1.58, d: 1.15, seed: 307 },
    { x: -17.45, z: Math.max(fgMinZ + 1.38, 5.38), w: 1.90, h: 1.62, d: 1.25, seed: 317 },
    { x: 8.10, z: Math.max(fgMinZ + 1.38, 5.38), w: 1.65, h: 1.40, d: 1.15, seed: 401 },
    { x: 12.60, z: Math.max(fgMinZ + 1.48, 5.48), w: 2.10, h: 1.58, d: 1.15, seed: 409 },
    { x: 17.45, z: Math.max(fgMinZ + 1.38, 5.38), w: 1.90, h: 1.62, d: 1.25, seed: 431 },
  ];
  for (const sb of fgShrubSpecs) {
    const shrub = buildSculptedSnowCedarShrub({ width: sb.w, height: sb.h, depth: sb.d, seed: sb.seed, withShadow: true });
    shrub.position.set(sb.x, 0, sb.z);
    fgGroup.add(shrub);
  }

  // 1.3 已移除画外高悬探枝 fgBranches（中景蓝樱树与远景雪山钟塔已构成自然通透天际画框，杜绝左上角无枝悬浮蓝花团）

  // ==========================================================================
  // 二、中景学院正门精修（保留通透雪松庭院铁栅栏纵深：彻底取消铁栅栏后方红紫马赛克彩窗与细锯齿冰凌！）
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'academy_gate_midground_polish';
  group.add(midGroup);

  // 2.1.1 主校门双塔墩与锻铁尖拱卷草门楣、东侧连廊簇柱哥特尖拱均已由 academy_gate.js 单一高精度实景构建，
  //       此处不再叠加重复 mainGateArch / cloisterGothicArch，彻底消除与主门塔墩、连廊簇柱及门牌吊链的穿模重影！

  // 院墙外翼脚下低矮立体雪松灌丛（避开 ±16.0 火炬基座与花坛，0 交叉硬纸板、0 穿模！）
  const wallBaseShrubSpecs = [
    { x: -11.4, z: -6.92, w: 1.60, h: 0.96, d: 0.88, seed: 701 },
    { x: 11.4, z: -6.92, w: 1.60, h: 0.96, d: 0.88, seed: 709 },
    { x: -13.9, z: -6.92, w: 1.48, h: 0.88, d: 0.84, seed: 719 },
    { x: 13.9, z: -6.92, w: 1.48, h: 0.88, d: 0.84, seed: 727 },
  ];
  for (const wf of wallBaseShrubSpecs) {
    const cl = buildSculptedSnowCedarShrub({ width: wf.w, height: wf.h, depth: wf.d, seed: wf.seed, withShadow: true });
    cl.position.set(wf.x, 0, wf.z);
    midGroup.add(cl);
  }

  // 2.1.5 石阶两侧低矮雪瓷护边墩与鎏金链饰（内收至 x=±2.36 彻底脱离路牙 ±2.74 与狮鹫座，并与花钵 ±1.76 留足净空！）
  const bollardFootGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.12, 0.28));
  const bollardShaftGeo = tracker.geo(new THREE.BoxGeometry(0.20, 0.56, 0.20));
  const bollardBlueGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.09, 0.22));
  const bollardCapGeo = tracker.geo(new THREE.BoxGeometry(0.26, 0.07, 0.26));
  const bollardFinialGeo = tracker.geo(new THREE.SphereGeometry(0.064, 16, 12));
  const chainBeadGeo = tracker.geo(new THREE.SphereGeometry(0.020, 6, 6));

  const bollardZs = [-4.76, -3.78, -2.84];
  const bollardXs = [2.36, 2.36, 2.36];
  const bollardHeights = [0.88, 0.84, 0.82];

  for (const side of [-1, 1]) {
    const chainAnchors = [];
    for (let bi = 0; bi < bollardZs.length; bi++) {
      const bx = side * bollardXs[bi];
      const bz = bollardZs[bi];
      const bh = bollardHeights[bi];
      const bg = new THREE.Group();
      bg.position.set(bx, 0, bz);

      const bShadow = H.createContactShadowDecal(tracker, {
        w: 0.78,
        d: 0.78,
        opacity: 0.36,
        y: 0.018,
        color: 0x101c34,
        shape: 'rect',
      });
      bg.add(bShadow);
      contactShadows.push({ decal: bShadow, baseOp: 0.36 });

      const foot = new THREE.Mesh(bollardFootGeo, sharedMats.stoneShadow);
      foot.position.y = 0.07;
      foot.receiveShadow = true;
      const shaft = new THREE.Mesh(bollardShaftGeo, sharedMats.porcelain);
      shaft.scale.y = (bh - 0.28) / 0.56;
      shaft.position.y = 0.14 + (bh - 0.28) * 0.5;
      shaft.castShadow = true;
      const blueRing = new THREE.Mesh(bollardBlueGeo, sharedMats.royalBlue);
      blueRing.position.y = bh * 0.56;
      const cap = new THREE.Mesh(bollardCapGeo, sharedMats.porcelain);
      cap.position.y = bh - 0.10;
      const goldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.016, 8, 16)), sharedMats.goldPin);
      goldRing.rotation.x = Math.PI * 0.5;
      goldRing.position.y = bh - 0.05;
      const finial = new THREE.Mesh(bollardFinialGeo, sharedMats.goldPin);
      finial.scale.set(0.95, 1.15, 0.95);
      finial.position.y = bh + 0.04;
      bg.add(foot, shaft, blueRing, cap, goldRing, finial);

      midGroup.add(bg);
      chainAnchors.push(new THREE.Vector3(bx, bh - 0.16, bz));
    }

    for (let ci = 0; ci < chainAnchors.length - 1; ci++) {
      const a = chainAnchors[ci];
      const b = chainAnchors[ci + 1];
      const midPt = new THREE.Vector3(
        (a.x + b.x) * 0.5,
        Math.min(a.y, b.y) - 0.22,
        (a.z + b.z) * 0.5
      );
      const q1 = new THREE.Vector3().lerpVectors(a, midPt, 0.52);
      q1.y -= 0.03;
      const q2 = new THREE.Vector3().lerpVectors(midPt, b, 0.48);
      q2.y -= 0.03;
      const chainCurve = new THREE.CatmullRomCurve3([a, q1, midPt, q2, b]);
      const chainMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(chainCurve, 14, 0.014, 6, false)),
        sharedMats.goldPin
      );
      midGroup.add(chainMesh);

      for (let k = 1; k <= 5; k++) {
        const pt = chainCurve.getPoint(k / 6);
        const bead = new THREE.Mesh(chainBeadGeo, sharedMats.goldPin);
        bead.position.copy(pt);
        midGroup.add(bead);
      }
    }

    const cheek0 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.24, 0.62)), sharedMats.porcelain);
    cheek0.position.set(side * 2.42, 0.28, -5.56);
    const cheek0Gold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.23, 0.04, 0.65)), sharedMats.goldPin);
    cheek0Gold.position.set(side * 2.42, 0.41, -5.56);
    const cheek1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.24, 0.58)), sharedMats.porcelain);
    cheek1.position.set(side * 2.42, 0.42, -6.20);
    const cheek1Gold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.23, 0.04, 0.61)), sharedMats.goldPin);
    cheek1Gold.position.set(side * 2.42, 0.55, -6.20);
    midGroup.add(cheek0, cheek0Gold, cheek1, cheek1Gold);
  }

  // 2.2 已移除屏幕边缘前景挂旗 bannerSpecs（x = ±8.68，消除左右边缘金色挂旗矛头戳屏穿帮）

  // 2.3 仅在雨天显形的地面融雪镜滩（晴朗天气下严格隐藏 visible = false，彻底消灭晴天奶白肥皂水糊斑！）
  const puddleSpecs = [
    { x: 6.95, z: -4.15, rx: 1.25, rz: 0.80, ry: 0.22, color: 0x7baae0, opacity: 0.56, seed: 107 },
    { x: -4.35, z: 0.35, rx: 1.28, rz: 0.82, ry: -0.18, color: 0x78a8de, opacity: 0.58, seed: 211 },
    { x: 4.45, z: 0.85, rx: 1.18, rz: 0.74, ry: 0.31, color: 0x79a6dc, opacity: 0.54, seed: 319 },
  ];
  for (const ps of puddleSpecs) {
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.color,
      opacity: ps.opacity,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.016,
    });
    puddle.position.set(ps.x, 0, ps.z);
    puddle.rotation.y = ps.ry;
    puddle.visible = false;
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

  // 2.3b 中近景极轻柔雪晶微尘带（低调通透不糊建筑）
  if (typeof H.createSunbeamDustMotes === 'function') {
    const midGateMotes = H.createSunbeamDustMotes(tracker, {
      count: isSoftware ? 28 : 52,
      width: 14.4,
      height: 5.8,
      depth: 5.0,
      colors: [0xeef6ff, 0xbae6fd, 0x93c5fd, 0xfef3c7],
      size: 16,
      opacity: 0.30,
      speed: 0.22,
      seed: 701,
    });
    midGateMotes.position.set(0, 3.25, -3.75);
    if (midGateMotes.points) midGateMotes.points.renderOrder = 3;
    midGroup.add(midGateMotes);
    courtyardMotes.push(midGateMotes);
  }

  // 2.4 全场门柱、雕像基座、石阶转角与设施接地阴影（精准同步喷泉 -5.65 / 报到碑 5.65 / 火炬 ±8.15..±16.0 / 外轴路灯！）
  const shadowColor = 0x101c34;
  const shadowSpecs = [
    // 主校门 4 座大理石塔墩基座
    { x: -3.65, z: -7.6, w: 3.15, d: 3.15, op: 0.44, y: 0.018, shape: 'rect' },
    { x: 3.65, z: -7.6, w: 3.15, d: 3.15, op: 0.44, y: 0.018, shape: 'rect' },
    { x: -8.6, z: -7.6, w: 2.7, d: 2.7, op: 0.42, y: 0.018, shape: 'rect' },
    { x: 8.6, z: -7.6, w: 2.7, d: 2.7, op: 0.42, y: 0.018, shape: 'rect' },
    // 门楼前左右迎宾狮鹫石像基座（同步收束至 z = -5.48, 底足 1.76×1.80）
    { x: -3.65, z: -5.48, w: 2.52, d: 2.60, op: 0.45, y: 0.019, shape: 'rect' },
    { x: 3.65, z: -5.48, w: 2.52, d: 2.60, op: 0.45, y: 0.019, shape: 'rect' },
    // 正门三层仪典石阶转角与前缘压地阴影
    { x: -4.15, z: -5.22, w: 1.65, d: 1.05, op: 0.36, y: 0.018, shape: 'rect' },
    { x: 4.15, z: -5.22, w: 1.65, d: 1.05, op: 0.36, y: 0.018, shape: 'rect' },
    { x: 0, z: -5.08, w: 8.9, d: 0.72, op: 0.28, y: 0.019, shape: 'rect' },
    // 两侧雪瓷院墙基础压角阴影
    { x: -6.2, z: -7.45, w: 3.9, d: 1.25, op: 0.34, y: 0.018, shape: 'rect' },
    { x: 6.2, z: -7.45, w: 3.9, d: 1.25, op: 0.34, y: 0.018, shape: 'rect' },
    { x: -13.7, z: -7.45, w: 9.3, d: 1.25, op: 0.32, y: 0.018, shape: 'rect' },
    { x: 13.7, z: -7.45, w: 9.3, d: 1.25, op: 0.32, y: 0.018, shape: 'rect' },
    // 喷泉 (-6.45, -3.25, scale=0.90)、报到碑 (5.65, -3.35)、古典读经台 (9.45, -3.35) 与录取红榜亭 (-10.80, -3.35)
    { x: -6.45, z: -3.25, w: 4.42, d: 4.42, op: 0.40, y: 0.019, shape: 'oval' },
    { x: 5.65, z: -3.35, w: 3.25, d: 3.25, op: 0.42, y: 0.019, shape: 'oval' },
    { x: 9.45, z: -3.35, w: 1.35, d: 1.35, op: 0.38, y: 0.019, shape: 'oval' },
    { x: -10.80, z: -3.35, w: 3.35, d: 1.35, op: 0.40, y: 0.019, shape: 'rect', ry: 0.18 },
    // 4 座对称魔导火炬立柱基座（已移除遮挡告示亭屋顶的 ±12.2 中排火炬）
    { x: -8.15, z: -6.15, w: 1.55, d: 1.55, op: 0.38, y: 0.018, shape: 'oval' },
    { x: 8.15, z: -6.15, w: 1.55, d: 1.55, op: 0.38, y: 0.018, shape: 'oval' },
    { x: -16.0, z: -6.15, w: 1.55, d: 1.55, op: 0.38, y: 0.018, shape: 'oval' },
    { x: 16.0, z: -6.15, w: 1.55, d: 1.55, op: 0.38, y: 0.018, shape: 'oval' },
    // 东连廊拱门门柱与西牌坊木柱
    { x: 19.6, z: -1.55, w: 1.55, d: 1.55, op: 0.40, y: 0.018, shape: 'rect' },
    { x: 19.6, z: 1.95, w: 1.55, d: 1.55, op: 0.40, y: 0.018, shape: 'rect' },
    { x: -19.8, z: -2.55, w: 0.95, d: 0.95, op: 0.36, y: 0.018, shape: 'oval' },
    { x: -19.8, z: -1.05, w: 0.95, d: 0.95, op: 0.36, y: 0.018, shape: 'oval' },
    // 前景雪瓷栏柱、雕花长椅与 4 座外轴双头铸铁路灯底座
    { x: -12.8, z: 4.25, w: 1.05, d: 1.05, op: 0.36, y: 0.018, shape: 'rect' },
    { x: -6.8, z: 4.25, w: 1.05, d: 1.05, op: 0.36, y: 0.018, shape: 'rect' },
    { x: 6.8, z: 4.25, w: 1.05, d: 1.05, op: 0.36, y: 0.018, shape: 'rect' },
    { x: 12.8, z: 4.25, w: 1.05, d: 1.05, op: 0.36, y: 0.018, shape: 'rect' },
    { x: -13.4, z: 2.25, w: 2.35, d: 1.15, op: 0.36, y: 0.018, shape: 'rect', ry: Math.PI + 0.18 },
    { x: 13.4, z: 2.25, w: 2.35, d: 1.15, op: 0.36, y: 0.018, shape: 'rect', ry: Math.PI - 0.18 },
    { x: -11.6, z: 3.55, w: 1.25, d: 1.25, op: 0.38, y: 0.018, shape: 'oval' },
    { x: 11.6, z: 3.55, w: 1.25, d: 1.25, op: 0.38, y: 0.018, shape: 'oval' },
    { x: -16.8, z: -2.4, w: 1.25, d: 1.25, op: 0.36, y: 0.018, shape: 'oval' },
    { x: 17.0, z: -3.0, w: 1.25, d: 1.25, op: 0.36, y: 0.018, shape: 'oval' },
  ];

  for (const s of shadowSpecs) {
    const decal = H.createContactShadowDecal(tracker, {
      w: s.w,
      d: s.d,
      opacity: s.op,
      y: s.y,
      color: shadowColor,
      shape: s.shape,
    });
    decal.position.x = s.x;
    decal.position.z = s.z;
    if (s.ry) decal.rotation.y = s.ry;
    midGroup.add(decal);
    contactShadows.push({ decal, baseOp: s.op });
  }

  // ==========================================================================
  // 三、每帧动态联动 update(dt, elapsed, env) 与资源回收 dispose() —— 零每帧 GC
  // ==========================================================================
  let lastPlayerX = null;
  let lastPlayerZ = null;

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.28;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 1.0;
    const rain = typeof env.rainIntensity === 'number' ? env.rainIntensity : 0;
    const flash = typeof env.lightningFlash === 'number' ? env.lightningFlash : 0;

    // 1. 3A 体积雪柏灌木微风摇曳
    const swayAmp = 0.016 + wind * 0.032;
    for (let i = 0; i < softShrubs.length; i++) {
      const sh = softShrubs[i];
      if (sh.group && typeof sh.group.update === 'function') {
        sh.group.update(elapsed, env);
      } else if (sh.group) {
        sh.group.rotation.z = Math.sin(elapsed * 1.6 + sh.phase) * swayAmp * 0.65;
      }
    }

    // 2. 哥特石拱更新
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(elapsed, env);
    }

    // 4. 雨天或手动积水预览时显现局域踩水涟漪镜滩，与引擎 y=0.012 全局有机水洼无缝兼容（晴天 100% 隐藏杜绝肥皂水斑块！）
    const puddleLvl = typeof env.puddleLevel === 'number' ? env.puddleLevel : 0;
    const showPuddles = rain >= 0.08 || puddleLvl >= 0.14;
    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    const playerMoved =
      hasPlayer &&
      (lastPlayerX === null || Math.hypot(env.playerX - lastPlayerX, env.playerZ - lastPlayerZ) > 0.04);

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      wp.puddle.visible = showPuddles;
      if (!showPuddles) continue;
      wp.puddle.update(elapsed, env);
      if (playerMoved && elapsed - wp.lastStepTime > 0.34) {
        const dx = env.playerX - wp.x;
        const dz = env.playerZ - wp.z;
        const lx = dx * wp.cosR - dz * wp.sinR;
        const lz = dx * wp.sinR + dz * wp.cosR;
        const normSq = (lx * lx) / (wp.rx * wp.rx) + (lz * lz) / (wp.rz * wp.rz);
        if (normSq < 0.88) {
          wp.puddle.triggerRipple(lx, lz);
          wp.lastStepTime = elapsed;
        }
      }
    }
    if (hasPlayer) {
      lastPlayerX = env.playerX;
      lastPlayerZ = env.playerZ;
    }
    void puddleShimmers;

    // 5. 中近景微尘带更新
    for (let i = 0; i < courtyardMotes.length; i++) {
      courtyardMotes[i].update(safeDt, elapsed, env);
    }

    // 6. 接触阴影与雷电微响应
    const shadowScale = 0.76 + 0.24 * sunF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shadowScale);
    }
    sharedMats.snowCap.emissiveIntensity = flash * 0.35;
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

return { "enhanceNear": enhanceNear };
  })(),
  props: (function(){
'use strict';
/**
 * js/world3d/layers/academy_gate/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * Step B 细致物品景与学院器物增强层 · 阿斯拉学院正门雪庭广场 (academy_gate)
 *
 * 严格遵循只增不减、不挡主路、全器物配接触阴影（H.createContactShadowDecal）与零 import 规范：
 *   1. 4 盏对称阿斯拉银蓝魔晶灯柱（H.createCarvedLanternPost + 顶悬冰青水晶，夜/晨自动呼吸）
 *   2. 东侧入学迎新告示亭与鎏金木框公告画板（H.createOrnateFramePainting + 学院星穹纹章与新生分院公告）
 *   3. 雪瓷雕花石凳 + 遗留的新生精装魔导教材书堆与皮带（H.createDetailedBookstack）+ 石凳上的《水系咏唱入门》
 *   4. 广场两侧 4 座石砌花坛中的耐寒雪松与冰蓝风铃草丛（H.createLayeredFoliageCluster flowerbed）
 *   5. 广场边缘自然落雪堆、散落新生信笺与冬日寒霜花瓣（H.createGroundScatterCluster snow / papers / winter petals，绝无突兀亮粉）
 *   6. R6–R8 精修增补：可逆替换基底 6 座火炬硬圆锥火焰为柔光精雕魔导火焰、东侧测魔晶球试测小架、西侧新生手提书袋与校图、
 *      石阶两侧覆雪小冬青雪瓷花钵、灯柱环绕冰晶微粒与告示亭微光星尘、系蓝丝带新生小皮箱与第 3 处原著感 [E] 微交互
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function createCanvasTex(THREE, tracker, canvas) {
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

/**
 * 程序化绘制：阿斯拉星穹纹章与十二岁新生魔导分院公告板贴图
 */
function createSortingBoardTexture(THREE, tracker, H) {
  const w = 512;
  const h = 384;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 深皇家蓝星穹丝绒底衬
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0c1d4c');
  bg.addColorStop(0.42, '#143380');
  bg.addColorStop(1, '#102459');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 鎏金双线细边框与四角冰晶星饰
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // 顶部星穹天幕与阿斯拉星穹纹章
  const cx = w * 0.5;
  const cy = 78;
  const skyGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 180);
  skyGrad.addColorStop(0, 'rgba(96, 165, 250, 0.36)');
  skyGrad.addColorStop(0.55, 'rgba(22, 88, 235, 0.16)');
  skyGrad.addColorStop(1, 'rgba(12, 29, 76, 0)');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(20, 20, w - 40, 118);

  // 星穹微星点缀
  for (let i = 0; i < 36; i++) {
    const sx = 28 + ((i * 73) % (w - 56));
    const sy = 26 + ((i * 41) % 98);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(254, 240, 199, 0.85)' : 'rgba(186, 230, 253, 0.78)';
    ctx.beginPath();
    ctx.arc(sx, sy, i % 4 === 0 ? 2.1 : 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 星穹纹章同心星环
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy - 8, 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy - 8, 27, 0, Math.PI * 2);
  ctx.stroke();

  // 八芒冰蓝星徽
  ctx.save();
  ctx.translate(cx, cy - 8);
  ctx.fillStyle = '#eef6ff';
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 1.6;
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

  // 横额提瓦特/枫丹风鎏金星穹花体标题（零汉字/拉丁字）
  const hasFS = Boolean(H && typeof H.drawFantasyScript === 'function');
  const hasFGB = Boolean(H && typeof H.drawFantasyGlyphBlock === 'function');
  if (hasFS) {
    H.drawFantasyScript(ctx, cx, 124, w - 88, {
      size: 17, color: '#fef3c7', accentColor: '#e5c16b', align: 'center', seed: 1120, density: 0.76, withFlourish: true, glowColor: 'rgba(253, 230, 138, 0.4)',
    });
  }

  // 左右两张精致提瓦特风羊皮纸告示单（顶部蓝金饰带 + 异世界花体公文 + 首字星徽与火漆蜡封）
  function drawParchmentCard(x, y, cw, ch, accentColor, seedOffset) {
    ctx.fillStyle = '#f8f2e4';
    ctx.fillRect(x, y, cw, ch);
    ctx.strokeStyle = '#cfa968';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, cw, ch);
    ctx.fillStyle = accentColor;
    ctx.fillRect(x + 8, y + 8, cw - 16, 24);
    if (hasFS) {
      H.drawFantasyScript(ctx, x + cw * 0.5, y + 20, cw - 36, {
        size: 12, color: '#f8fbff', accentColor: '#e5c16b', align: 'center', seed: 1130 + seedOffset, density: 0.74, withFlourish: true,
      });
    }
  }

  // 左卡：皇家蓝首字星徽 + 提瓦特花体分院公文
  drawParchmentCard(28, 146, 220, 206, '#1658eb', 1);
  if (hasFGB) {
    H.drawFantasyGlyphBlock(ctx, 40, 182, 196, 158, {
      size: 11.5,
      lineHeight: 20,
      lines: 6,
      color: '#253555',
      titleColor: '#14317d',
      accentColor: '#3b82f6',
      seed: 1141,
      withHeader: false,
      withDivider: false,
      withInitialCrest: true,
      crestBg: '#1658eb',
      withWaxSeal: false,
    });
  }

  // 右卡：提瓦特花体迎新须知 + 右下角皇家蓝鎏金火漆蜡封
  drawParchmentCard(264, 146, 220, 206, '#1d4ed8', 2);
  if (hasFGB) {
    H.drawFantasyGlyphBlock(ctx, 276, 182, 196, 158, {
      size: 11.5,
      lineHeight: 21,
      lines: 6,
      color: '#2e3f5e',
      titleColor: '#1d4ed8',
      accentColor: '#e5c16b',
      seed: 1142,
      withHeader: false,
      withDivider: false,
      withInitialCrest: false,
      withWaxSeal: true,
      sealColor: '#1658eb',
    });
  }

  return createCanvasTex(THREE, tracker, canvas);
}

/**
 * 程序化绘制：《水系咏唱入门》精装蓝金封面贴图（提瓦特/枫丹风烫金水纹与异世界花体书铭，零汉字/拉丁字）
 */
function createWaterPrimerCoverTexture(THREE, tracker, H) {
  const w = 256;
  const h = 320;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 皇家蓝烫金皮革封面
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#1d4ed8');
  g.addColorStop(0.55, '#153a9e');
  g.addColorStop(1, '#0d2366');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 双层香槟金烫金线框
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = 'rgba(254, 240, 199, 0.72)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // 中央水纹与冰晶法阵徽记
  const cx = w * 0.5;
  const cy = 128;
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 37, 0, Math.PI * 2);
  ctx.stroke();

  // 水滴冰晶核心
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 28);
  ctx.quadraticCurveTo(cx + 22, cy + 4, cx, cy + 26);
  ctx.quadraticCurveTo(cx - 22, cy + 4, cx, cy - 28);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#eef6ff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 下方烫金提瓦特花体书名与星芒副铭（零汉字/拉丁字）
  if (H && typeof H.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, cx, 218, w - 68, {
      size: 19, color: '#fef3c7', accentColor: '#e5c16b', align: 'center', seed: 1181, density: 0.76, withFlourish: true,
    });
    H.drawFantasyScript(ctx, cx, 250, w - 88, {
      size: 11, color: '#bae6fd', accentColor: '#e5c16b', align: 'center', seed: 1182, density: 0.74,
    });
    H.drawFantasyScript(ctx, cx, 274, w - 104, {
      size: 10, color: '#e5c16b', accentColor: '#fef3c7', align: 'center', seed: 1183, density: 0.68, withFlourish: true,
    });
  }

  return createCanvasTex(THREE, tracker, canvas);
}

/**
 * 构建单座：阿斯拉银蓝魔晶灯柱（H.createCarvedLanternPost + 顶悬冰青水晶 + 接触阴影）
 */
function buildSilverBlueCrystalLantern(THREE, tracker, H, worldTex, mats, { height = 3.5, idx = 0 } = {}) {
  const root = new THREE.Group();

  // 必配接地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.52,
    d: 1.52,
    opacity: 0.44,
    y: 0.008,
    shape: 'oval',
  });
  root.add(shadow);

  // 八角雪瓷石础与鎏金腰环
  const plinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.46, 0.24, 8)), mats.porcelain);
  plinth.position.y = 0.12;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  const plinthBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.40, 0.07, 8)), mats.royalBlue);
  plinthBand.position.y = 0.16;
  const plinthGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.35, 0.022, 8, 8)), mats.gold);
  plinthGold.rotation.x = Math.PI * 0.5;
  plinthGold.rotation.z = Math.PI / 8;
  plinthGold.position.y = 0.24;
  // 底座边缘薄雪点缀
  const baseSnow = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.18, 8, 6)), mats.snow);
  baseSnow.scale.set(1.4, 0.34, 1.1);
  baseSnow.position.set(0.24, 0.05, 0.18);
  root.add(plinth, plinthBand, plinthGold, baseSnow);

  // 银蓝雕花锻铁灯柱主体（复用 H.createCarvedLanternPost）
  const lantern = H.createCarvedLanternPost(tracker, {
    height,
    style: 'standing',
    color: 0x7dd3fc,
    ironColor: 0x2c4775,
    goldTrim: true,
    withLight: false,
    withShadow: false,
  });
  lantern.position.y = 0.24;
  root.add(lantern);

  // 顶部悬浮冰青水晶微光 + 星穹金环 + 柔光 Halo（夜/晨自动呼吸）
  const crystalAnchorY = 0.24 + height + 1.12;
  const crystalRig = new THREE.Group();
  crystalRig.position.y = crystalAnchorY;

  const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbfe9ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.95,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const coreCrystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.145, 0)), crystalMat);
  coreCrystal.scale.set(0.84, 1.48, 0.84);
  crystalRig.add(coreCrystal);

  const orbitRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.014, 8, 24)), mats.gold);
  orbitRing.rotation.x = Math.PI * 0.36;
  crystalRig.add(orbitRing);

  // 2 枚微小伴生冰晶碎钻
  const shardGeo = tracker.geo(new THREE.OctahedronGeometry(0.042, 0));
  const shards = [];
  for (let s = 0; s < 2; s++) {
    const sh = new THREE.Mesh(shardGeo, crystalMat);
    crystalRig.add(sh);
    shards.push({ mesh: sh, phase: s * Math.PI + idx * 0.9 });
  }

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(1.55, 1.55, 1);
  crystalRig.add(halo);

  // R7：灯柱顶冠环绕冰晶微粒（ShaderMaterial 驱动，零每帧 JS 对象分配）
  const moteCount = 12;
  const mPos = new Float32Array(moteCount * 3);
  const mPhase = new Float32Array(moteCount);
  const mRadius = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    const a = (i / moteCount) * Math.PI * 2;
    const rad = 0.28 + (i % 3) * 0.08;
    mPos[i * 3] = Math.cos(a) * rad;
    mPos[i * 3 + 1] = ((i % 4) - 1.5) * 0.14;
    mPos[i * 3 + 2] = Math.sin(a) * rad;
    mPhase[i] = a + idx * 1.1;
    mRadius[i] = rad;
  }
  const moteGeo = tracker.geo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  moteGeo.setAttribute('aPhase', new THREE.BufferAttribute(mPhase, 1));
  moteGeo.setAttribute('aRad', new THREE.BufferAttribute(mRadius, 1));
  const pixelRatio = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const moteMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.55 },
      uPixelRatio: { value: pixelRatio },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      attribute float aRad;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vTwinkle;
      void main() {
        float ang = aPhase + uTime * 1.15;
        vec3 p = vec3(
          cos(ang) * aRad,
          position.y + sin(uTime * 1.7 + aPhase * 2.0) * 0.09,
          sin(ang) * aRad
        );
        vTwinkle = 0.45 + 0.55 * sin(uTime * 3.1 + aPhase * 3.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(12.0 * uPixelRatio * (8.0 / max(1.0, -mv.z)), 2.0, 16.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float glow = pow(1.0 - d, 2.2);
        gl_FragColor = vec4(0.76, 0.93, 1.0, glow * vTwinkle * uOpacity);
      }
    `,
  }));
  const motePoints = new THREE.Points(moteGeo, moteMat);
  crystalRig.add(motePoints);

  root.add(crystalRig);

  return {
    group: root,
    update(elapsed, env) {
      lantern.update(elapsed, env);

      const isDawn = env && env.timeOfDay === 'dawn' ? 1.0 : 0.0;
      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;
      const fogF = (env && env.fogDensity) || 0;
      const flash = (env && env.lightningFlash) || 0;

      // 夜/晨自动呼吸加强，正午维持澄澈冰晶光泽
      const autoActive = Math.min(1.25, Math.max(nightF * 1.15, isDawn * 0.92, duskF * 0.72) + fogF * 0.35);
      const breath = 0.5 + 0.5 * Math.sin(elapsed * 2.15 + idx * 1.45);
      const fineShimmer = 0.94 + 0.06 * Math.sin(elapsed * 6.4 + idx * 2.3);

      crystalRig.position.y = crystalAnchorY + Math.sin(elapsed * 2.25 + idx * 1.2) * 0.065;
      coreCrystal.rotation.y = elapsed * (0.95 + autoActive * 0.55) + idx;
      orbitRing.rotation.z = -elapsed * 0.85 + idx;
      orbitRing.rotation.y = elapsed * 0.65;

      for (let i = 0; i < shards.length; i++) {
        const sh = shards[i];
        const a = elapsed * 1.85 + sh.phase;
        sh.mesh.position.set(Math.cos(a) * 0.25, Math.sin(a * 1.6) * 0.07, Math.sin(a) * 0.25);
        sh.mesh.rotation.y = elapsed * 2.8;
      }

      const glowLevel = (0.42 + breath * 0.24) + autoActive * (0.95 + breath * 0.85);
      crystalMat.emissiveIntensity = glowLevel * 1.35 * fineShimmer + flash * 1.6;
      haloMat.opacity = Math.min(0.92, (0.24 + autoActive * 0.44) * (0.72 + breath * 0.38) * fineShimmer);
      const hScale = 1.28 + autoActive * 0.52 + breath * (0.14 + autoActive * 0.24);
      halo.scale.set(hScale, hScale, 1);
      moteMat.uniforms.uTime.value = elapsed;
      moteMat.uniforms.uOpacity.value = Math.min(0.92, (0.34 + autoActive * 0.46) * fineShimmer);
    },
  };
}

/**
 * 构建东侧：入学迎新告示亭与木框公告画板（H.createOrnateFramePainting + 接触阴影）
 */
function buildWelcomePavilion(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 必配接地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.92,
    d: 1.56,
    opacity: 0.44,
    y: 0.008,
    shape: 'rect',
  });
  root.add(shadow);

  // 阶梯雪瓷石台底座
  const plinthA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.14, 1.06)), mats.porcelainStone);
  plinthA.position.y = 0.07;
  plinthA.receiveShadow = true;
  const plinthB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.16, 0.10, 0.88)), mats.porcelain);
  plinthB.position.y = 0.19;
  plinthB.receiveShadow = true;
  const plinthTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.22, 0.035, 0.92)), mats.royalBlue);
  plinthTrim.position.y = 0.145;
  root.add(plinthA, plinthB, plinthTrim);

  // 两侧八棱倒角胡桃木精雕立柱、石柱袜与锻铁 S 卷草角撑托架（直抵屋顶承重横梁，杜绝方块柱与浮空！）
  [-0.98, 0.98].forEach((px) => {
    const sock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.34, 0.26)), mats.porcelain);
    sock.position.set(px, 0.40, 0);
    const sockGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.036, 0.28)), mats.gold);
    sockGold.position.set(px, 0.58, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.090, 2.40, 8)), mats.walnut);
    post.position.set(px, 1.76, 0);
    post.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.09, 0.24)), mats.gold);
    cap.position.set(px, 2.86, 0);
    // 锻铁卷草角撑托架 + 香槟金圆花
    const dirIn = px < 0 ? 1 : -1;
    const scCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px + dirIn * 0.04, 2.50, 0),
      new THREE.Vector3(px + dirIn * 0.16, 2.68, 0),
      new THREE.Vector3(px + dirIn * 0.30, 2.82, 0),
    ]);
    const brace = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scCurve, 10, 0.017, 6, false)), mats.iron);
    const braceRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.011, 6, 14)), mats.gold);
    braceRing.position.set(px + dirIn * 0.16, 2.70, 0);
    root.add(sock, sockGold, post, cap, brace, braceRing);
  });

  // 厚实胡桃木公告背板与上下横枋
  const backBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 1.44, 0.11)), mats.walnut);
  backBoard.position.set(0, 1.72, 0);
  backBoard.castShadow = true;
  const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.18, 0.11, 0.20)), mats.walnut);
  topRail.position.set(0, 2.84, 0);
  const lowRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.98, 0.09, 0.18)), mats.walnut);
  lowRail.position.set(0, 0.96, 0);
  root.add(backBoard, topRail, lowRail);

  // 核心资产：H.createOrnateFramePainting 展示学院星穹纹章与新生分院公告
  const ornateBoard = H.createOrnateFramePainting(tracker, {
    width: 1.78,
    height: 1.32,
    frameWidth: 0.10,
    subject: 'starry',
    seed: 12,
    frameColor: 0xe5c16b,
    withLightBar: true,
    withPointLight: false,
  });
  ornateBoard.position.set(0, 1.72, 0.064);

  // 在巴洛克鎏金框与丝绒内衬之中嵌入纯无字星穹羊皮卷告示画板（移除顶部文字小匾）
  const sortingTex = createSortingBoardTexture(THREE, tracker, H);
  let boardFaceMat = null;
  if (sortingTex) {
    boardFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: sortingTex,
      emissiveMap: sortingTex,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.12,
      roughness: 0.48,
      metalness: 0.05,
    }));
    const boardFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.48, 1.11)), boardFaceMat);
    boardFace.name = 'academy_gate_welcome_board';
    boardFace.position.z = 0.036;
    ornateBoard.add(boardFace);
  }
  root.add(ornateBoard);

  // 双坡皇家蓝瓦小亭屋顶 + 香槟金脊饰 + 严密坐实柱顶的横梁/山墙封板/承脊柱（零浮空！）
  const roofGroup = new THREE.Group();
  roofGroup.position.set(0, 2.88, 0);
  const slopeGeo = tracker.geo(new THREE.BoxGeometry(2.58, 0.10, 0.88));
  const roofFront = new THREE.Mesh(slopeGeo, mats.slateRoof);
  roofFront.position.set(0, 0.14, 0.34);
  roofFront.rotation.x = 0.44;
  roofFront.castShadow = true;
  const roofBack = new THREE.Mesh(slopeGeo, mats.slateRoof);
  roofBack.position.set(0, 0.14, -0.34);
  roofBack.rotation.x = -0.44;
  const ridge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.64, 0.10, 0.13)), mats.gold);
  ridge.position.set(0, 0.35, 0);
  const crestFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.08, 0.34, 12)), mats.gold);
  crestFinial.position.set(0, 0.54, 0);
  const eaveTrimF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.06, 0.08)), mats.walnut);
  eaveTrimF.position.set(0, -0.04, 0.72);
  const eaveGoldF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.62, 0.026, 0.045)), mats.gold);
  eaveGoldF.position.set(0, -0.07, 0.75);
  const eaveTrimB = eaveTrimF.clone();
  eaveTrimB.position.z = -0.72;
  const eaveGoldB = eaveGoldF.clone();
  eaveGoldB.position.z = -0.75;
  // 哥特挑檐齿饰与屋脊两端金莲尖饰
  const pDentilGeo = tracker.geo(new THREE.BoxGeometry(0.056, 0.056, 0.07));
  for (let d = -5; d <= 5; d++) {
    const dt = new THREE.Mesh(pDentilGeo, mats.porcelain);
    dt.position.set(d * 0.22, -0.09, 0.68);
    roofGroup.add(dt);
  }
  [-1.24, 1.24].forEach((fx) => {
    const endFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.045, 0.24, 8)), mats.gold);
    endFinial.position.set(fx, 0.48, 0);
    roofGroup.add(endFinial);
  });
  // 压实柱顶 cap (y=2.86) 与 topRail (y=2.84) 的承重主横梁 + 两侧三角胡桃木山墙板 + 承脊柱 + 前后横挑梁
  const roofTieBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.36, 0.11, 0.22)), mats.walnut);
  roofTieBeam.position.set(0, 0.01, 0);
  const pavGableShape = new THREE.Shape();
  pavGableShape.moveTo(-0.72, -0.03);
  pavGableShape.lineTo(0, 0.33);
  pavGableShape.lineTo(0.72, -0.03);
  pavGableShape.closePath();
  const pavGableGeo = tracker.geo(new THREE.ExtrudeGeometry(pavGableShape, { depth: 0.12, bevelEnabled: false }));
  pavGableGeo.translate(0, 0, -0.06);
  const kingPostGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.34, 0.14));
  const crossBeamGeo = tracker.geo(new THREE.BoxGeometry(0.12, 0.08, 1.44));
  [-0.98, 0.98].forEach((gx) => {
    const gable = new THREE.Mesh(pavGableGeo, mats.walnut);
    gable.rotation.y = Math.PI * 0.5;
    gable.position.set(gx, 0, 0);
    const kingPost = new THREE.Mesh(kingPostGeo, mats.walnut);
    kingPost.position.set(gx, 0.17, 0);
    const crossBeam = new THREE.Mesh(crossBeamGeo, mats.walnut);
    crossBeam.position.set(gx, -0.01, 0);
    roofGroup.add(gable, kingPost, crossBeam);
  });
  roofGroup.add(roofFront, roofBack, ridge, crestFinial, eaveTrimF, eaveGoldF, eaveTrimB, eaveGoldB, roofTieBeam);
  root.add(roofGroup);

  // 前侧迎新导览搁架（放一叠入学折页与黄铜小镇纸）
  const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.07, 0.28)), mats.walnut);
  ledge.position.set(0, 0.92, 0.19);
  const paperMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.84 }));
  for (let i = 0; i < 4; i++) {
    const leaflet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.012, 0.17)), paperMat);
    leaflet.position.set(-0.46 + i * 0.008, 0.962 + i * 0.012, 0.21);
    leaflet.rotation.y = (i - 1.5) * 0.06;
    root.add(leaflet);
  }
  const paperWeight = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 8, 8)), mats.gold);
  paperWeight.scale.set(1.0, 0.72, 1.0);
  paperWeight.position.set(-0.44, 1.025, 0.21);
  // 搁架右侧小枚冰蓝晶石迎新镇座
  const welcomeGemMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.65,
    roughness: 0.12,
    clearcoat: 1.0,
  }));
  const welcomeGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.065, 0)), welcomeGemMat);
  welcomeGem.scale.set(0.85, 1.35, 0.85);
  welcomeGem.position.set(0.54, 1.02, 0.21);
  root.add(ledge, paperWeight, welcomeGem);

  // 交互高亮瞬息光晕
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const crestHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const crestHalo = new THREE.Sprite(crestHaloMat);
  crestHalo.position.set(0, 2.02, 0.24);
  crestHalo.scale.set(1.65, 1.25, 1);
  root.add(crestHalo);

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      ornateBoard.update(elapsed, env);
      inspectPulse = Math.max(0, inspectPulse - dt * 0.85);
      const nightBoost = ((env && env.nightFactor) || 0) * 0.32 + ((env && env.duskFactor) || 0) * 0.22;
      const isDawn = env && env.timeOfDay === 'dawn' ? 0.22 : 0;
      if (boardFaceMat) {
        boardFaceMat.emissiveIntensity = 0.12 + nightBoost + isDawn + inspectPulse * 0.52;
      }
      welcomeGem.rotation.y = elapsed * (1.1 + inspectPulse * 3.2);
      welcomeGemMat.emissiveIntensity = 0.55 + nightBoost * 1.1 + inspectPulse * 1.4;
      crestHaloMat.opacity = Math.min(0.75, 0.14 + nightBoost * 0.24 + inspectPulse * 0.45);
    },
  };
}

/**
 * 构建前景欧式雕花铸铁弯弧扶手 + 带倒角雪瓷大理石/雪松木座面 + 镂空校徽靠背长椅（彻底删除座面扁白大饼雪！）
 */
function buildPorcelainStoneBench(THREE, tracker, H, mats) {
  const g = new THREE.Group();
  const ironMat = mats.iron || tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.44,
    metalness: 0.52,
  }));

  // 柔和椭圆形贴地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.08,
    d: 1.12,
    opacity: 0.42,
    y: 0.018,
    shape: 'oval',
  });
  g.add(shadow);

  // 1. 按 1.65m 主角人体工学重校座高（座面顶 0.476m）：带倒角雪瓷大理石外框 + 精刨胡桃木条座面
  const seatW = 1.54;
  const seatD = 0.56;
  const marbleFrameProfile = new THREE.Shape();
  marbleFrameProfile.moveTo(-seatD * 0.5, 0);
  marbleFrameProfile.lineTo(seatD * 0.5, 0);
  marbleFrameProfile.lineTo(seatD * 0.5, 0.044);
  marbleFrameProfile.lineTo(seatD * 0.44, 0.076);
  marbleFrameProfile.lineTo(-seatD * 0.44, 0.076);
  marbleFrameProfile.lineTo(-seatD * 0.5, 0.044);
  marbleFrameProfile.closePath();
  const marbleSeatGeo = tracker.geo(new THREE.ExtrudeGeometry(marbleFrameProfile, {
    depth: seatW,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.013,
    bevelSegments: 2,
  }));
  marbleSeatGeo.translate(0, 0, -seatW * 0.5);
  marbleSeatGeo.rotateY(Math.PI * 0.5);
  const marbleSeat = new THREE.Mesh(marbleSeatGeo, mats.porcelain);
  marbleSeat.position.y = 0.368;
  marbleSeat.castShadow = true;
  marbleSeat.receiveShadow = true;
  g.add(marbleSeat);

  // 嵌于倒角石框顶部并高出石框顶面(0.457)的 4 条精刨胡桃木条座面（slat y=0.464，座面顶 0.476m！）
  for (let s = 0; s < 4; s++) {
    const sz = -0.174 + s * 0.116;
    const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(seatW - 0.12, 0.024, 0.094)), mats.walnut);
    slat.name = 'bench_walnut_slat_' + s;
    slat.position.set(0, 0.464, sz);
    slat.castShadow = true;
    slat.receiveShadow = true;
    g.add(slat);
  }
  const seatGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(seatW + 0.02, 0.018, seatD + 0.01)), mats.gold);
  seatGoldTrim.position.y = 0.390;
  g.add(seatGoldTrim);

  // 2. 两侧欧式雕花铸铁弯弧扶手、厚实卷草桌腿与香槟金狮爪底环
  [-0.63, 0.63].forEach((lx) => {
    const footPadF = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.058, 0.076, 0.05, 12)), mats.porcelainStone);
    footPadF.position.set(lx, 0.025, -0.23);
    const footRingF = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.046, 0.012, 6, 12)), mats.gold);
    footRingF.rotation.x = Math.PI * 0.5;
    footRingF.position.set(lx, 0.052, -0.23);
    const footPadB = footPadF.clone();
    footPadB.position.z = 0.24;
    const footRingB = footRingF.clone();
    footRingB.position.z = 0.24;
    g.add(footPadF, footRingF, footPadB, footRingB);

    // 前后 S 形弯弧铸铁腿（加粗至 0.026 消除 1080p 下细黑铁丝观感）
    const legF = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.04, -0.23),
      new THREE.Vector3(lx, 0.18, -0.19),
      new THREE.Vector3(lx, 0.38, -0.21),
      new THREE.Vector3(lx, 0.60, -0.21),
    ]);
    const legB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.04, 0.24),
      new THREE.Vector3(lx, 0.19, 0.20),
      new THREE.Vector3(lx, 0.40, 0.23),
      new THREE.Vector3(lx, 0.86, 0.29),
    ]);
    // 优雅卷涡弯弧扶手
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.63, 0.25),
      new THREE.Vector3(lx, 0.61, 0.02),
      new THREE.Vector3(lx, 0.60, -0.21),
      new THREE.Vector3(lx, 0.54, -0.27),
      new THREE.Vector3(lx, 0.48, -0.21),
      new THREE.Vector3(lx, 0.51, -0.15),
    ]);
    // 侧框内部 C 形卷草铁艺
    const sideScroll = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.14, -0.17),
      new THREE.Vector3(lx, 0.25, 0.02),
      new THREE.Vector3(lx, 0.14, 0.17),
    ]);
    const armScroll = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.44, -0.14),
      new THREE.Vector3(lx, 0.53, -0.02),
      new THREE.Vector3(lx, 0.48, 0.14),
    ]);
    g.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legF, 14, 0.026, 8, false)), ironMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legB, 16, 0.026, 8, false)), ironMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 18, 0.024, 8, false)), ironMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sideScroll, 12, 0.016, 6, false)), ironMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armScroll, 12, 0.015, 6, false)), mats.gold)
    );
  });

  // 3. 优雅通透镂空阿斯拉校徽靠背（按 1.65m 比例调校至 0.86–1.00m）
  const backTopCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.65, 0.86, 0.29),
    new THREE.Vector3(0, 1.00, 0.31),
    new THREE.Vector3(0.65, 0.86, 0.29)
  );
  const backLowBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.28, 0.032, 0.032)), ironMat);
  backLowBar.position.set(0, 0.54, 0.25);
  g.add(
    new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(backTopCurve, 22, 0.024, 8, false)), ironMat),
    backLowBar
  );

  // 靠背中央镂空香槟金阿斯拉星徽环 + 左右对称 S 卷草花饰
  const crestOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.15, 0.016, 8, 22)), mats.gold);
  crestOuter.position.set(0, 0.74, 0.28);
  const crestInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.011, 6, 18)), ironMat);
  crestInner.position.set(0, 0.74, 0.28);
  const crestCrossV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.22, 0.014)), mats.gold);
  crestCrossV.position.set(0, 0.74, 0.28);
  const crestCrossH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.018, 0.014)), mats.gold);
  crestCrossH.position.set(0, 0.74, 0.28);
  g.add(crestOuter, crestInner, crestCrossV, crestCrossH);

  [-1, 1].forEach((side) => {
    const bScroll = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.17, 0.74, 0.28),
      new THREE.Vector3(side * 0.35, 0.84, 0.285),
      new THREE.Vector3(side * 0.53, 0.72, 0.28),
      new THREE.Vector3(side * 0.41, 0.58, 0.265),
      new THREE.Vector3(side * 0.23, 0.64, 0.27),
    ]);
    g.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bScroll, 16, 0.015, 6, false)), ironMat));
  });

  // 底部加固横铁杆
  const underTie = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.017, 1.26, 6)), ironMat);
  underTie.rotation.z = Math.PI * 0.5;
  underTie.position.set(0, 0.20, 0);
  g.add(underTie);

  return g;
}

/**
 * 构建石凳上遗忘的精装《水系咏唱入门》（带冰蓝丝带书签与交互微光浮动）
 */
function buildForgottenWaterPrimer(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 坐面微弱接触阴影
  const seatShadow = H.createContactShadowDecal(tracker, {
    w: 0.44,
    d: 0.52,
    opacity: 0.28,
    y: 0.004,
    shape: 'rect',
  });
  root.add(seatShadow);

  const bookRig = new THREE.Group();
  const bw = 0.26;
  const bd = 0.34;
  const bh = 0.056;

  const coverTex = createWaterPrimerCoverTexture(THREE, tracker, H);
  const topCoverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(coverTex ? { map: coverTex } : { color: 0x1658eb }),
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.08,
    roughness: 0.42,
    metalness: 0.14,
  }));
  const leatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1641a6,
    roughness: 0.52,
    metalness: 0.12,
  }));
  const pageMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7efe0,
    roughness: 0.84,
  }));

  // 上下封板、书页块、圆润书脊与四条鎏金脊线
  const botBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, 0.009, bd)), leatherMat);
  botBoard.position.y = 0.005;
  const pages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw - 0.016, bh - 0.018, bd - 0.02)), pageMat);
  pages.position.set(0.004, bh * 0.5, 0);
  const topBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, 0.010, bd)), leatherMat);
  topBoard.position.y = bh - 0.005;

  const coverFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(bw * 0.96, bd * 0.96)), topCoverMat);
  coverFace.rotation.x = -Math.PI * 0.5;
  coverFace.position.y = bh + 0.0015;

  const spineGeo = tracker.geo(new THREE.CylinderGeometry(bh * 0.5, bh * 0.5, bd, 10, 1, false, 0, Math.PI));
  spineGeo.rotateX(Math.PI * 0.5);
  spineGeo.rotateZ(Math.PI * 0.5);
  const spine = new THREE.Mesh(spineGeo, leatherMat);
  spine.position.set(-bw * 0.5, bh * 0.5, 0);

  for (let b = 0; b < 4; b++) {
    const bz = -bd * 0.34 + (b / 3) * (bd * 0.68);
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(bh * 0.51, 0.0035, 6, 12, Math.PI)), mats.gold);
    band.rotation.z = Math.PI * 0.5;
    band.position.set(-bw * 0.5, bh * 0.5, bz);
    bookRig.add(band);
  }

  // 垂出书页外的冰蓝丝带书签
  const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.25,
    roughness: 0.48,
  }));
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, bh * 0.56, 0.04),
    new THREE.Vector3(0.04, bh * 0.52, bd * 0.52),
    new THREE.Vector3(0.05, 0.015, bd * 0.64),
    new THREE.Vector3(0.06, -0.055, bd * 0.72),
  ]);
  const ribbon = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribbonCurve, 12, 0.0055, 6, false)), ribbonMat);
  bookRig.add(botBoard, pages, topBoard, coverFace, spine, ribbon);

  // 书本上方水系微光符印与星尘微光
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const glintMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const glint = new THREE.Sprite(glintMat);
  glint.position.set(0, 0.16, 0);
  glint.scale.set(0.55, 0.55, 1);
  bookRig.add(glint);

  root.add(bookRig);

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 2.4;
    },
    update(dt, elapsed, env) {
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const liftRatio = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 2.4) * Math.PI) : 0;
      const nightBoost = ((env && env.nightFactor) || 0) * 0.22;

      bookRig.position.y = liftRatio * 0.16 + (liftRatio > 0.01 ? Math.sin(elapsed * 5.2) * 0.015 : 0);
      bookRig.rotation.z = Math.sin(elapsed * 3.4) * 0.06 * liftRatio;
      bookRig.rotation.x = -0.14 * liftRatio;

      topCoverMat.emissiveIntensity = 0.08 + nightBoost + liftRatio * 0.55;
      glintMat.opacity = 0.20 + 0.10 * Math.sin(elapsed * 2.8) + nightBoost * 0.4 + liftRatio * 0.58;
      const sc = 0.50 + liftRatio * 0.55 + 0.06 * Math.sin(elapsed * 3.2);
      glint.scale.set(sc, sc, 1);
    },
  };
}

/**
 * 构建石凳旁遗留的新生精装魔导教材书堆与皮带（H.createDetailedBookstack + 皮带搭扣 + 接触阴影）
 */
function buildStrappedBookstack(THREE, tracker, H, mats) {
  const root = new THREE.Group();

  // 必配接地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.02,
    d: 0.84,
    opacity: 0.42,
    y: 0.016,
    shape: 'oval',
  });
  shadow.position.set(0.20, 0.016, 0.06);
  root.add(shadow);

  // 核心资产：H.createDetailedBookstack（精装教材书堆 + 摊开插图魔导手稿 + 铜书签，零左侧凸出避让西长椅腿）
  const bookstack = H.createDetailedBookstack(tracker, {
    count: 5,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.94,
    seed: 12,
    withShadow: false,
  });

  // 为主书堆精密捆扎深棕牛皮书带与黄铜搭扣（挂在 bookstack 本地坐标下随 scale 同步缩放）
  const strapGroup = new THREE.Group();
  const stackH = 0.34;
  const strapW = 0.36;
  const strapD = 0.45;
  const bandT = 0.016;
  const bandW = 0.036;

  // 沿 X 方向环绕皮带（左/右竖带 + 顶带）
  [-strapW * 0.5, strapW * 0.5].forEach((sx) => {
    const vStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bandT, stackH, bandW)), mats.leather);
    vStrap.position.set(sx, stackH * 0.5, 0);
    strapGroup.add(vStrap);
  });
  const topStrapX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(strapW + bandT, bandT, bandW)), mats.leather);
  topStrapX.position.set(0, stackH, 0);

  // 沿 Z 方向十字交叉皮带（前/后竖带 + 顶带）
  [-strapD * 0.5, strapD * 0.5].forEach((sz) => {
    const vStrapZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bandW, stackH, bandT)), mats.leather);
    vStrapZ.position.set(0, stackH * 0.5, sz);
    strapGroup.add(vStrapZ);
  });
  const topStrapZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bandW, bandT, strapD + bandT)), mats.leather);
  topStrapZ.position.set(0, stackH + 0.008, 0);

  // 黄铜搭扣与松散皮带尾端
  const buckleRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 0.014, 0.056)), mats.gold);
  buckleRim.position.set(0, stackH + 0.018, 0);
  const bucklePin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, 0.018, 0.008)), mats.gold);
  bucklePin.position.set(0, stackH + 0.020, 0);

  // 皮带拱形手提环
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, stackH + 0.012, 0),
    new THREE.Vector3(-0.05, stackH + 0.095, 0.015),
    new THREE.Vector3(0.05, stackH + 0.095, -0.015),
    new THREE.Vector3(0.08, stackH + 0.012, 0),
  ]);
  const handleLoop = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(handleCurve, 14, 0.010, 6, false)), mats.leather);

  // 垂落皮带尾巴
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.03, stackH + 0.012, 0.02),
    new THREE.Vector3(0.11, stackH + 0.016, 0.06),
    new THREE.Vector3(0.17, stackH - 0.02, 0.09),
  ]);
  const strapTail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tailCurve, 10, 0.008, 6, false)), mats.leather);

  strapGroup.add(topStrapX, topStrapZ, buckleRim, bucklePin, handleLoop, strapTail);
  bookstack.add(strapGroup);
  root.add(bookstack);

  return {
    group: root,
    update(elapsed) {
      bookstack.update(elapsed);
    },
  };
}

/**
 * 共享微弯双翼针叶/寒霜花簇几何（全角度蓬松饱满，彻底替代橡胶球 DodecahedronGeometry！）
 */
function createCuppedTwinSprigGeo(THREE, tracker) {
  const buildVane = (rotY, rotX, sx, sy) => {
    const p = new THREE.PlaneGeometry(sx, sy, 2, 2);
    const pos = p.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      pos.setZ(i, (0.24 - (x * x + y * y)) * 0.16);
    }
    if (rotX) p.rotateX(rotX);
    if (rotY) p.rotateY(rotY);
    p.computeVertexNormals();
    return p;
  };
  const a = buildVane(0, 0.08, 1.0, 1.0);
  const b = buildVane(1.04, 0.34, 0.94, 0.92);
  const posA = a.attributes.position.array;
  const posB = b.attributes.position.array;
  const normA = a.attributes.normal.array;
  const normB = b.attributes.normal.array;
  const uvA = a.attributes.uv.array;
  const uvB = b.attributes.uv.array;
  const idxA = a.index.array;
  const idxB = b.index.array;
  const vertA = posA.length / 3;

  const mergedPos = new Float32Array(posA.length + posB.length);
  mergedPos.set(posA, 0);
  mergedPos.set(posB, posA.length);
  const mergedNorm = new Float32Array(normA.length + normB.length);
  mergedNorm.set(normA, 0);
  mergedNorm.set(normB, normA.length);
  const mergedUv = new Float32Array(uvA.length + uvB.length);
  mergedUv.set(uvA, 0);
  mergedUv.set(uvB, uvA.length);
  const mergedIdx = new Uint16Array(idxA.length + idxB.length);
  mergedIdx.set(idxA, 0);
  for (let i = 0; i < idxB.length; i++) mergedIdx[idxA.length + i] = idxB[i] + vertA;

  a.dispose();
  b.dispose();

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(mergedNorm, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(mergedUv, 2));
  geo.setIndex(new THREE.BufferAttribute(mergedIdx, 1));
  return tracker.geo(geo);
}

/**
 * 构建石砌花坛中的高密度霜松针叶簇与冰蓝风铃草丛（零橡胶球堆叠、微缩深绿内芯 <=0.28×！）
 */
function buildStoneFlowerbed(THREE, tracker, H, mats, {
  width = 1.85,
  depth = 1.0,
  height = 0.44,
  seed = 1,
  worldTex = null,
} = {}) {
  const root = new THREE.Group();

  // 必配接地接触阴影（y = 0.018 确保清晰不埋地）
  const shadow = H.createContactShadowDecal(tracker, {
    w: width + 0.58,
    d: depth + 0.58,
    opacity: 0.42,
    y: 0.018,
    shape: 'rect',
  });
  root.add(shadow);

  // 石砌花坛基座、四壁与雪瓷倒角压顶
  const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.14, 0.10, depth + 0.14)), mats.porcelainStone);
  foot.position.y = 0.05;
  foot.receiveShadow = true;

  const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, height - 0.10, depth)), mats.porcelain);
  body.position.y = 0.10 + (height - 0.10) * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;

  const blueBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.03, 0.08, depth + 0.03)), mats.royalBlue);
  blueBand.position.y = height * 0.56;

  const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.16, 0.09, depth + 0.16)), mats.porcelain);
  coping.position.y = height;
  coping.castShadow = true;
  coping.receiveShadow = true;

  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3a322e,
    roughness: 0.94,
  }));
  const soil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.16, 0.05, depth - 0.16)), soilMat);
  soil.position.y = height + 0.015;
  root.add(foot, body, blueBand, coping, soil);

  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, height + 0.02, 0.16)), mats.porcelainStone);
    pil.position.set(sx * (width * 0.5 - 0.02), height * 0.5, sz * (depth * 0.5 - 0.02));
    const stud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.034, 8, 6)), mats.gold);
    stud.position.set(sx * (width * 0.5 + 0.04), height * 0.56, sz * (depth * 0.5 + 0.04));
    root.add(pil, stud);
  });

  const bedY = height + 0.03;

  // 1. 高密度多层霜松针叶 + 寒霜花簇小灌木（彻底消灭橡胶球堆砌，微缩隐藏深绿内芯 <=0.28×！）
  const pineTrunkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c4c42, roughness: 0.90 }));
  const pineSprigTex = worldTex && typeof worldTex.serratedLeafCluster === 'function'
    ? worldTex.serratedLeafCluster('snowPine')
    : null;
  const frostBloomTex = worldTex && typeof worldTex.serratedLeafCluster === 'function'
    ? worldTex.serratedLeafCluster('frostBloom')
    : null;
  const sprigGeo = mats._twinSprigGeo || createCuppedTwinSprigGeo(THREE, tracker);
  const pineDeepCardMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(pineSprigTex ? { map: pineSprigTex } : { color: 0x2b554e }),
    color: 0x98bbb0,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.84,
  }));
  const pineMidCardMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(pineSprigTex ? { map: pineSprigTex } : { color: 0x467970 }),
    color: 0xd0e8e0,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.80,
  }));
  const pineFrostCardMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(pineSprigTex ? { map: pineSprigTex } : { color: 0xc2d8ec }),
    color: 0xf0f8ff,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.76,
  }));
  const frostAccentMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(frostBloomTex ? { map: frostBloomTex } : { color: 0xbfe2fc }),
    color: 0xe6f4ff,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.76,
  }));

  const shrubGroup = new THREE.Group();
  shrubGroup.position.set(-width * 0.22, bedY, -depth * 0.04);
  const pineTrunk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.056, 0.30, 7)), pineTrunkMat);
  pineTrunk.position.y = 0.15;
  shrubGroup.add(pineTrunk);

  const sW = Math.min(0.92, width * 0.50);
  const sH = 0.78;
  const sD = Math.min(0.72, depth * 0.72);
  let rState = (seed * 733 + 17) >>> 0;
  const rnd = () => { rState = (rState * 1664525 + 1013904223) >>> 0; return rState / 4294967296; };

  // 微缩隐藏深松绿核心（<= 0.26×，藏于针叶丛底绝不露球形！）
  const coreMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1d3f35, roughness: 0.94 }));
  const core = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(1, 8, 6)), coreMat);
  core.position.set(0, sH * 0.30, 0);
  core.scale.set(sW * 0.24, sH * 0.22, sD * 0.24);
  shrubGroup.add(core);

  const shrubTiers = [
    { n: 8, yf: 0.28, rf: 0.38, sc: 0.54, pitch: 0.34, mat: pineDeepCardMat },
    { n: 7, yf: 0.54, rf: 0.26, sc: 0.48, pitch: 0.22, mat: pineMidCardMat },
    { n: 5, yf: 0.76, rf: 0.12, sc: 0.38, pitch: 0.10, mat: pineFrostCardMat },
  ];
  const baseSpan = Math.max(sW, sD);
  for (const tCfg of shrubTiers) {
    for (let k = 0; k < tCfg.n; k++) {
      const a = (k / tCfg.n) * Math.PI * 2 + seed * 0.7 + tCfg.yf * 3.1 + (rnd() - 0.5) * 0.35;
      const r = tCfg.rf * (0.58 + rnd() * 0.52);
      const sprig = new THREE.Mesh(sprigGeo, tCfg.mat);
      sprig.position.set(
        Math.cos(a) * sW * r,
        sH * (tCfg.yf + (rnd() - 0.5) * 0.08),
        Math.sin(a) * sD * r
      );
      const sc = baseSpan * tCfg.sc * (0.82 + rnd() * 0.30);
      sprig.scale.set(sc, sc * (0.76 + rnd() * 0.18), sc * 0.86);
      sprig.rotation.set(
        (rnd() - 0.5) * 0.38 + tCfg.pitch * Math.sin(a),
        a + (rnd() - 0.5) * 0.7,
        (rnd() - 0.5) * 0.34 - tCfg.pitch * Math.cos(a)
      );
      sprig.castShadow = true;
      shrubGroup.add(sprig);
    }
  }
  for (let f = 0; f < 3; f++) {
    const a = (f / 3) * Math.PI * 2 + seed * 0.45;
    const bloom = new THREE.Mesh(sprigGeo, frostAccentMat);
    bloom.position.set(Math.cos(a) * sW * 0.24, sH * (0.56 + f * 0.08), Math.sin(a) * sD * 0.24);
    const bSc = baseSpan * 0.34;
    bloom.scale.set(bSc, bSc * 0.85, bSc * 0.85);
    bloom.rotation.set((rnd() - 0.5) * 0.4, a + 0.5, (rnd() - 0.5) * 0.35);
    shrubGroup.add(bloom);
  }
  root.add(shrubGroup);

  // 2. 立体弯茎铃兰 / 冰蓝风铃草丛（3D 拱弯狭长带状绿叶 + 多花弯茎垂坠铃兰花冠，零交叉硬纸板！）
  const leafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x356c58, roughness: 0.76, side: THREE.DoubleSide }));
  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2e6b56, roughness: 0.78 }));
  const bellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f4ff,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.22,
    roughness: 0.20,
    clearcoat: 0.75,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  }));
  const stamenMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));

  // 3D 拱弯铃兰宽长叶几何体
  const bladeGeo = tracker.geo(new THREE.PlaneGeometry(0.085, 0.38, 1, 6));
  {
    const bp = bladeGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const t = (bp.getY(i) + 0.19) / 0.38; // 0..1
      const wScale = Math.sin(Math.min(1, t * 0.92 + 0.08) * Math.PI);
      bp.setX(i, bp.getX(i) * (0.25 + wScale * 0.95));
      bp.setY(i, t * 0.34);
      bp.setZ(i, Math.pow(t, 1.8) * 0.16);
    }
    bladeGeo.computeVertexNormals();
  }

  const bellProfile = [
    new THREE.Vector2(0.004, 0.078),
    new THREE.Vector2(0.022, 0.066),
    new THREE.Vector2(0.036, 0.034),
    new THREE.Vector2(0.052, 0.008),
    new THREE.Vector2(0.058, 0.0),
  ];
  const bellGeo = tracker.geo(new THREE.LatheGeometry(bellProfile, 10));
  const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.012, 6, 6));

  const leafCount = width > 1.6 ? 14 : 10;
  for (let l = 0; l < leafCount; l++) {
    const a = (l / leafCount) * Math.PI * 2 + seed * 0.5;
    const rad = 0.06 + (l % 3) * 0.08;
    const blade = new THREE.Mesh(bladeGeo, leafMat);
    blade.position.set(width * 0.18 + Math.cos(a) * rad * 1.4, bedY, Math.sin(a) * rad);
    blade.rotation.y = a;
    blade.rotation.x = 0.15 + (l % 3) * 0.12;
    blade.scale.setScalar(0.82 + (l % 4) * 0.14);
    root.add(blade);
  }

  const bellStems = [];
  const stemCount = width > 1.6 ? 8 : 6;
  for (let i = 0; i < stemCount; i++) {
    const t = stemCount === 1 ? 0 : (i / (stemCount - 1)) - 0.5;
    const stemGroup = new THREE.Group();
    const ox = width * 0.18 + t * (width * 0.42);
    const oz = ((i % 2 === 0 ? 1 : -1) * depth * 0.16);
    const stemH = 0.42 + (i % 3) * 0.10;
    const archDir = i % 2 === 0 ? 1 : -1;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(archDir * 0.05, stemH * 0.58, 0.03),
      new THREE.Vector3(archDir * 0.15, stemH, 0.07),
      new THREE.Vector3(archDir * 0.24, stemH - 0.07, 0.11),
    ]);
    const stemMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 12, 0.008, 6, false)), stemMat);
    stemGroup.add(stemMesh);

    // 每枝弯茎自然垂挂 3 朵晶莹珍珠/冰蓝铃兰花钟！
    [0.62, 0.80, 0.98].forEach((bt, bi) => {
      const pt = curve.getPoint(bt);
      const bell = new THREE.Mesh(bellGeo, bellMat);
      const bSc = 0.92 - bi * 0.12;
      bell.scale.setScalar(bSc);
      bell.position.set(pt.x, pt.y - 0.068 * bSc, pt.z);
      bell.rotation.z = -archDir * (0.14 + bi * 0.08);
      const stamen = new THREE.Mesh(stamenGeo, stamenMat);
      stamen.position.set(pt.x, pt.y - 0.068 * bSc, pt.z);
      stemGroup.add(bell, stamen);
    });

    stemGroup.position.set(ox, bedY, oz);
    root.add(stemGroup);
    bellStems.push({ group: stemGroup, phase: seed * 1.7 + i * 1.35 });
  }

  return {
    group: root,
    update(elapsed, env) {
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.25;
      const nightBoost = ((env && env.nightFactor) || 0) * 0.40 + (env && env.timeOfDay === 'dawn' ? 0.18 : 0);
      bellMat.emissiveIntensity = 0.18 + nightBoost + 0.08 * Math.sin(elapsed * 2.2 + seed);
      const amp = 0.035 + wind * 0.08;
      shrubGroup.rotation.z = Math.sin(elapsed * 1.5 + seed) * amp * 0.35;
      for (let i = 0; i < bellStems.length; i++) {
        const bs = bellStems[i];
        bs.group.rotation.z = Math.sin(elapsed * 2.1 + bs.phase) * amp;
        bs.group.rotation.x = Math.cos(elapsed * 1.65 + bs.phase) * amp * 0.6;
      }
    },
  };
}

/**
 * 程序化绘制冬日寒霜冰花瓣贴图（纯粹雪白/冰蓝微晶质感，彻底替代默认亮粉花瓣）
 */
function createWinterFrostPetalTexture(THREE, tracker) {
  const sz = 128;
  const cx = 64;
  const cy = 64;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, sz, sz);

  const grad = ctx.createRadialGradient(cx, cy - 8, 4, cx, cy, 48);
  grad.addColorStop(0.0, '#ffffff');
  grad.addColorStop(0.55, '#e0f2fe');
  grad.addColorStop(0.88, '#93c5fd');
  grad.addColorStop(1.0, '#60a5fa');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 40);
  ctx.bezierCurveTo(cx - 40, cy + 10, cx - 30, cy - 40, cx, cy - 30);
  ctx.bezierCurveTo(cx + 30, cy - 40, cx + 40, cy + 10, cx, cy + 40);
  ctx.closePath();
  ctx.fill();

  // 细腻霜晶脉络
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 32);
  ctx.lineTo(cx, cy - 22);
  ctx.moveTo(cx, cy + 8);
  ctx.lineTo(cx - 16, cy - 10);
  ctx.moveTo(cx, cy + 8);
  ctx.lineTo(cx + 16, cy - 10);
  ctx.stroke();

  return createCanvasTex(THREE, tracker, canvas);
}

/**
 * 1080p 纠偏：可逆隐藏基底 6 座火炬的硬 7 棱圆锥火焰（prevVisible 记录并在 dispose() 还原），
 * 原位替换为柔光 Fresnel 体积水滴火焰 + 双螺旋魔导流光丝带 + 上浮冰晶火星，完全联动报到碑波次点火！
 */
function replaceHardConeTorchFlames(THREE, tracker, built) {
  const hidden = [];
  const torchRefs = [];
  const root = new THREE.Group();
  root.name = 'academy_gate_sculpted_torch_flames';

  if (built && built.group && typeof built.group.traverse === 'function') {
    const seenFlameGroups = new Set();
    built.group.traverse((obj) => {
      if (
        !obj ||
        !obj.isMesh ||
        !obj.geometry ||
        obj.geometry.type !== 'ConeGeometry' ||
        !obj.material ||
        obj.material.type !== 'MeshBasicMaterial' ||
        obj.material.blending !== THREE.AdditiveBlending
      ) {
        return;
      }
      const flameGrp = obj.parent;
      const torchGrp = flameGrp && flameGrp.parent;
      if (
        !flameGrp ||
        !torchGrp ||
        Math.abs(flameGrp.position.y - 4.45) > 0.25 ||
        Math.abs(torchGrp.position.z - (-6.15)) > 0.45
      ) {
        return;
      }
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
      if (!seenFlameGroups.has(flameGrp)) {
        seenFlameGroups.add(flameGrp);
        torchRefs.push({
          flameGrp,
          x: torchGrp.position.x,
          y: flameGrp.position.y,
          z: torchGrp.position.z,
        });
      }
    });
  }

  // 共享精雕流线水滴焰体几何（零棱角圆锥）
  const outerProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.22, 0.08),
    new THREE.Vector2(0.31, 0.26),
    new THREE.Vector2(0.25, 0.56),
    new THREE.Vector2(0.14, 0.88),
    new THREE.Vector2(0.04, 1.12),
    new THREE.Vector2(0.002, 1.24),
  ];
  const outerGeo = tracker.geo(new THREE.LatheGeometry(outerProfile, 20));
  const innerProfile = [
    new THREE.Vector2(0.002, 0.02),
    new THREE.Vector2(0.12, 0.09),
    new THREE.Vector2(0.16, 0.24),
    new THREE.Vector2(0.11, 0.48),
    new THREE.Vector2(0.03, 0.72),
    new THREE.Vector2(0.002, 0.82),
  ];
  const innerGeo = tracker.geo(new THREE.LatheGeometry(innerProfile, 16));

  // 双螺旋魔导流光焰带
  const helixPtsA = [];
  const helixPtsB = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const rad = (0.28 * (1 - t * 0.72)) * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.85 + 0.15);
    const ang = t * Math.PI * 2.6;
    const y = 0.06 + t * 1.06;
    helixPtsA.push(new THREE.Vector3(Math.cos(ang) * rad, y, Math.sin(ang) * rad));
    helixPtsB.push(new THREE.Vector3(Math.cos(ang + Math.PI) * rad, y, Math.sin(ang + Math.PI) * rad));
  }
  const helixGeoA = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPtsA), 20, 0.022, 6, false));
  const helixGeoB = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPtsB), 20, 0.018, 6, false));

  const flameUnits = [];
  for (let i = 0; i < torchRefs.length; i++) {
    const tr = torchRefs[i];
    const rig = new THREE.Group();
    rig.position.set(tr.x, tr.y, tr.z);

    const outerMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uLevel: { value: 0.35 },
        uPhase: { value: i * 1.37 },
        uWind: { value: 0.25 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        uniform float uWind;
        varying vec2 vUv;
        varying vec3 vNormV;
        varying vec3 vView;
        void main() {
          vUv = uv;
          vec3 p = position;
          float tip = smoothstep(0.08, 1.15, p.y);
          p.x += (sin(uTime * 4.8 + p.y * 5.2 + uPhase) * 0.075 + uWind * 0.14) * tip;
          p.z += cos(uTime * 4.1 + p.y * 4.6 + uPhase) * 0.055 * tip;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vView = -mv.xyz;
          vNormV = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uLevel;
        uniform float uPhase;
        varying vec2 vUv;
        varying vec3 vNormV;
        varying vec3 vView;
        void main() {
          vec3 V = normalize(vView);
          float fres = pow(abs(dot(normalize(vNormV), V)), 1.35);
          float h = clamp(vUv.y, 0.0, 1.0);
          float wave = 0.78 + 0.22 * sin(h * 14.0 - uTime * 7.2 + uPhase + vUv.x * 12.566);
          vec3 baseCol = mix(vec3(0.10, 0.40, 0.98), vec3(0.42, 0.84, 1.0), smoothstep(0.08, 0.62, h));
          baseCol = mix(baseCol, vec3(0.95, 0.99, 1.0), smoothstep(0.50, 0.92, h) * 0.76);
          float vFade = smoothstep(0.0, 0.12, h) * smoothstep(1.0, 0.56, h);
          float alpha = clamp(fres * vFade * wave * (0.44 + uLevel * 0.52), 0.0, 0.94);
          gl_FragColor = vec4(baseCol, alpha);
        }
      `,
    }));
    const outerMesh = new THREE.Mesh(outerGeo, outerMat);

    const innerMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xe6f7ff,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);

    const ribbonMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const helixA = new THREE.Mesh(helixGeoA, ribbonMat);
    const helixB = new THREE.Mesh(helixGeoB, ribbonMat);

    rig.add(outerMesh, innerMesh, helixA, helixB);
    root.add(rig);
    flameUnits.push({ rig, refGrp: tr.flameGrp, outerMat, innerMat, ribbonMat, helixA, helixB, idx: i });
  }

  return {
    group: root,
    hidden,
    update(elapsed, env) {
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.25;
      const nightBoost = ((env && env.nightFactor) || 0) * 0.25 + ((env && env.duskFactor) || 0) * 0.15;
      for (let i = 0; i < flameUnits.length; i++) {
        const u = flameUnits[i];
        const sy = u.refGrp ? u.refGrp.scale.y : 0.45;
        const sx = u.refGrp ? u.refGrp.scale.x : 0.55;
        const level = Math.max(0.38, Math.min(1.45, (sy - 0.14) / 1.02 + nightBoost));
        const flameSx = Math.max(0.68, sx * 1.18);
        const flameSy = Math.max(0.62, sy * 1.32);
        u.rig.scale.set(flameSx, flameSy, flameSx);
        u.outerMat.uniforms.uTime.value = elapsed;
        u.outerMat.uniforms.uLevel.value = level;
        u.outerMat.uniforms.uWind.value = wind;
        u.innerMat.opacity = Math.min(0.96, 0.46 + level * 0.48);
        u.ribbonMat.opacity = Math.min(0.88, 0.30 + level * 0.46);
        u.helixA.rotation.y = elapsed * (2.4 + level * 1.1) + u.idx;
        u.helixB.rotation.y = -elapsed * (1.9 + level * 0.85) + u.idx * 1.5;
      }
    },
    restore() {
      for (let i = 0; i < hidden.length; i++) {
        try {
          if (hidden[i].obj) hidden[i].obj.visible = hidden[i].prevVisible;
        } catch (_) {}
      }
      hidden.length = 0;
    },
  };
}

/**
 * R6 + R8 核心器物：东侧雪瓷石凳旁「系蓝丝带的十二岁新生手提小皮箱与维斯特利亚入学徽章匣」
 * 呼应第二卷 12 岁希尔维亚离家初赴阿斯拉学院，带铰链启合匣盖与星光微粒回馈
 */
function buildFreshmanValiseAndBadgeCase(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 接地接触阴影（紧贴皮箱底面）
  const shadow = H.createContactShadowDecal(tracker, {
    w: 0.80,
    d: 0.62,
    opacity: 0.42,
    y: 0.016,
    shape: 'rect',
  });
  root.add(shadow);

  const navyLeatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1b2d52,
    roughness: 0.58,
    metalness: 0.10,
  }));
  const silkRibbonMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: new THREE.Color(0x1d4ed8),
    emissiveIntensity: 0.18,
    roughness: 0.38,
    metalness: 0.08,
  }));
  const tagMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7efe0,
    roughness: 0.82,
  }));

  // 1. 精雕圆角倒角复古旅途手提皮箱主体（ExtrudeGeometry 柔润圆角箱壳 + 压缝皮边 + 球面铜钉护角，告别硬棱方盒子！）
  const vw = 0.52;
  const vh = 0.36;
  const vd = 0.32;
  const valise = new THREE.Group();
  const vr = 0.042;
  const vHalfW = vw * 0.5 - 0.016;
  const vHalfH = vh * 0.5 - 0.016;
  const valiseShape = new THREE.Shape();
  valiseShape.moveTo(-vHalfW + vr, -vHalfH);
  valiseShape.lineTo(vHalfW - vr, -vHalfH);
  valiseShape.quadraticCurveTo(vHalfW, -vHalfH, vHalfW, -vHalfH + vr);
  valiseShape.lineTo(vHalfW, vHalfH - vr);
  valiseShape.quadraticCurveTo(vHalfW, vHalfH, vHalfW - vr, vHalfH);
  valiseShape.lineTo(-vHalfW + vr, vHalfH);
  valiseShape.quadraticCurveTo(-vHalfW, vHalfH, -vHalfW, vHalfH - vr);
  valiseShape.lineTo(-vHalfW, -vHalfH + vr);
  valiseShape.quadraticCurveTo(-vHalfW, -vHalfH, -vHalfW + vr, -vHalfH);
  const valiseBodyGeo = tracker.geo(new THREE.ExtrudeGeometry(valiseShape, {
    depth: vd - 0.032,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 8,
  }));
  valiseBodyGeo.translate(0, 0, -(vd - 0.032) * 0.5);
  const body = new THREE.Mesh(valiseBodyGeo, navyLeatherMat);
  body.position.y = vh * 0.5 + 0.014;
  body.castShadow = true;
  body.receiveShadow = true;
  valise.add(body);

  // 箱身前后压线棕色滚边皮框与四颗落地黄铜圆脚钉
  const seamRimGeo = tracker.geo(new THREE.BoxGeometry(vw - 0.04, vh - 0.04, 0.014));
  [-1, 1].forEach((sz) => {
    const seamRim = new THREE.Mesh(seamRimGeo, mats.leather);
    seamRim.position.set(0, vh * 0.5 + 0.014, sz * (vd * 0.5 - 0.012));
    valise.add(seamRim);
  });
  const footStudGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.020, 0.016, 10));
  for (const fx of [-0.19, 0.19]) {
    for (const fz of [-0.11, 0.11]) {
      const fStud = new THREE.Mesh(footStudGeo, mats.gold);
      fStud.position.set(fx, 0.008, fz);
      valise.add(fStud);
    }
  }

  // 圆润包铜护角帽（球冠倒角替代粗糙小方丁）
  const cornerGeo = tracker.geo(new THREE.SphereGeometry(0.038, 10, 8));
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const c = new THREE.Mesh(cornerGeo, mats.gold);
        c.scale.set(1.15, 0.95, 0.95);
        c.position.set(sx * (vw * 0.5 - 0.024), vh * 0.5 + 0.014 + sy * (vh * 0.5 - 0.024), sz * (vd * 0.5 - 0.022));
        valise.add(c);
      }
    }
  }

  // 两条棕皮束箱皮带、黄铜日字扣与正中雕花锁舌
  for (const bx of [-0.15, 0.15]) {
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, vh + 0.014, vd + 0.014)), mats.leather);
    strap.position.set(bx, vh * 0.5 + 0.014, 0);
    const buckle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.024, 0.006, 6, 12)), mats.gold);
    buckle.position.set(bx, vh * 0.54, vd * 0.5 + 0.009);
    valise.add(strap, buckle);
  }
  const claspPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 0.056, 0.014)), mats.gold);
  claspPlate.position.set(0, vh * 0.62, vd * 0.5 + 0.008);
  const claspStud = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.018, 10)), mats.gold);
  claspStud.rotation.x = Math.PI * 0.5;
  claspStud.position.set(0, vh * 0.62, vd * 0.5 + 0.014);
  valise.add(claspPlate, claspStud);

  // 弧形手提皮柄 + 系在提柄一侧的皇家蓝丝带蝴蝶结与羊皮行李牌
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.09, vh + 0.014, 0),
    new THREE.Vector3(-0.065, vh + 0.092, 0),
    new THREE.Vector3(0.065, vh + 0.092, 0),
    new THREE.Vector3(0.09, vh + 0.014, 0),
  ]);
  valise.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(handleCurve, 14, 0.012, 7, false)), mats.leather));

  const ribbonKnot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), silkRibbonMat);
  ribbonKnot.position.set(0.075, vh + 0.056, 0.022);
  const bowL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.009, 6, 12)), silkRibbonMat);
  bowL.position.set(0.048, vh + 0.062, 0.032);
  bowL.rotation.set(0.2, 0.45, 0.35);
  const bowR = bowL.clone();
  bowR.position.set(0.102, vh + 0.062, 0.032);
  bowR.rotation.set(0.2, -0.45, -0.35);
  const tailCurveA = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.072, vh + 0.045, 0.025),
    new THREE.Vector3(0.058, vh - 0.025, 0.085),
    new THREE.Vector3(0.046, vh - 0.088, 0.145),
  ]);
  const tailCurveB = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.080, vh + 0.045, 0.025),
    new THREE.Vector3(0.108, vh - 0.020, 0.095),
    new THREE.Vector3(0.125, vh - 0.078, 0.155),
  ]);
  const ribTailA = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tailCurveA, 10, 0.007, 6, false)), silkRibbonMat);
  const ribTailB = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tailCurveB, 10, 0.007, 6, false)), silkRibbonMat);
  const tagCard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.082, 0.006)), tagMat);
  tagCard.position.set(0.118, vh - 0.04, 0.168);
  tagCard.rotation.set(0.12, 0.24, -0.18);
  valise.add(ribbonKnot, bowL, bowR, ribTailA, ribTailB, tagCard);

  // 2. 置放于皮箱顶面的「阿斯拉入学徽章匣」（胡桃木镶金 + 可启合铰链匣盖 + 银蓝冰晶校徽）
  const caseGroup = new THREE.Group();
  caseGroup.position.set(-0.075, vh + 0.015, 0.01);
  caseGroup.rotation.y = 0.22;

  const caseBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.19, 0.042, 0.15)), mats.walnut);
  caseBase.position.y = 0.021;
  const velvetMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x102556, roughness: 0.92 }));
  const velvetBed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.165, 0.010, 0.125)), velvetMat);
  velvetBed.position.y = 0.042;
  const caseGoldRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.198, 0.010, 0.158)), mats.gold);
  caseGoldRim.position.y = 0.040;
  caseGroup.add(caseBase, velvetBed, caseGoldRim);

  // 匣内银蓝冰晶校徽别针
  const badgeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdcf4ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.55,
    roughness: 0.10,
    metalness: 0.24,
    clearcoat: 1.0,
  }));
  const badgeRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.006, 6, 18)), mats.gold);
  badgeRing.rotation.x = Math.PI * 0.5;
  badgeRing.position.set(0, 0.052, 0);
  const badgeGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.024, 0)), badgeMat);
  badgeGem.scale.set(1.0, 0.45, 1.25);
  badgeGem.position.set(0, 0.056, 0);
  caseGroup.add(badgeRing, badgeGem);

  // 铰链匣盖（交互时优雅缓启）
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.044, -0.075);
  const lidMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.194, 0.024, 0.154)), mats.walnut);
  lidMesh.position.set(0, 0.012, 0.075);
  const lidCrest = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.006, 0.10)), mats.gold);
  lidCrest.position.set(0, 0.026, 0.075);
  lidPivot.add(lidMesh, lidCrest);
  caseGroup.add(lidPivot);
  valise.add(caseGroup);

  // 3. 精修行李箱旁小物件：移至皮箱 -X 侧与右长椅腿保持 >=0.55m 宽裕净空，同步更新椭圆接触阴影！
  const teaSet = new THREE.Group();
  teaSet.position.set(-0.46, 0.0, 0.08);
  const teaShadow = H.createContactShadowDecal(tracker, { w: 0.50, d: 0.46, opacity: 0.38, y: 0.016, shape: 'oval' });
  teaShadow.position.set(0.01, 0.016, 0.06);
  teaSet.add(teaShadow);

  // 雕花雪瓷托盘碟
  const saucer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.115, 0.072, 0.016, 20)), mats.porcelain);
  saucer.position.y = 0.008;
  const saucerGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.112, 0.005, 6, 22)), mats.gold);
  saucerGold.rotation.x = Math.PI * 0.5;
  saucerGold.position.y = 0.016;
  // 圆润贵族雪瓷茶壶身 + 鹅颈壶嘴 + 弯耳壶柄 + 穹盖金珠
  const potProfile = [
    new THREE.Vector2(0.002, 0.016),
    new THREE.Vector2(0.056, 0.016),
    new THREE.Vector2(0.088, 0.068),
    new THREE.Vector2(0.090, 0.118),
    new THREE.Vector2(0.062, 0.168),
    new THREE.Vector2(0.048, 0.184),
    new THREE.Vector2(0.056, 0.194),
    new THREE.Vector2(0.044, 0.214),
    new THREE.Vector2(0.002, 0.224),
  ];
  const pot = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(potProfile, 22)), mats.porcelain);
  pot.castShadow = true;
  const potBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.006, 8, 22)), mats.royalBlue);
  potBand.rotation.x = Math.PI * 0.5;
  potBand.position.y = 0.105;
  const potGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.089, 0.004, 6, 22)), mats.gold);
  potGold.rotation.x = Math.PI * 0.5;
  potGold.position.y = 0.116;
  const potKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.016, 10, 8)), mats.gold);
  potKnob.position.y = 0.236;
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.072, 0.078, 0),
    new THREE.Vector3(0.118, 0.105, 0),
    new THREE.Vector3(0.132, 0.162, 0),
    new THREE.Vector3(0.150, 0.174, 0),
  ]);
  const spout = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spoutCurve, 12, 0.012, 8, false)), mats.porcelain);
  const earCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.062, 0.165, 0),
    new THREE.Vector3(-0.125, 0.155, 0),
    new THREE.Vector3(-0.122, 0.085, 0),
    new THREE.Vector3(-0.072, 0.065, 0),
  ]);
  const ear = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(earCurve, 12, 0.009, 6, false)), mats.gold);

  // 配套精致迷你雪瓷茶杯 + 丝带旅行手札与入学卷轴
  const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.024, 0.056, 16)), mats.porcelain);
  cup.position.set(0.145, 0.030, 0.085);
  const cupGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.035, 0.0035, 6, 16)), mats.gold);
  cupGold.rotation.x = Math.PI * 0.5;
  cupGold.position.set(0.145, 0.056, 0.085);
  const journal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.028, 0.21)), mats.leather);
  journal.position.set(-0.06, 0.015, 0.19);
  journal.rotation.y = 0.32;
  const jRibbon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.166, 0.031, 0.022)), silkRibbonMat);
  jRibbon.position.set(-0.06, 0.015, 0.19);
  jRibbon.rotation.y = 0.32;
  const scrollTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.20, 10)), tagMat);
  scrollTube.rotation.z = Math.PI * 0.5;
  scrollTube.rotation.y = -0.24;
  scrollTube.position.set(-0.05, 0.044, 0.18);
  const scrollTie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.017, 0.004, 6, 12)), mats.royalBlue);
  scrollTie.rotation.y = Math.PI * 0.5 - 0.24;
  scrollTie.position.set(-0.05, 0.044, 0.18);

  teaSet.add(saucer, saucerGold, pot, potBand, potGold, potKnob, spout, ear, cup, cupGold, journal, jRibbon, scrollTube, scrollTie);
  valise.add(teaSet);

  // 4. 交互柔光光晕与升腾星尘 Shader 点阵（零每帧 GC）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const badgeHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const badgeHalo = new THREE.Sprite(badgeHaloMat);
  badgeHalo.position.set(-0.075, vh + 0.14, 0.01);
  badgeHalo.scale.set(0.52, 0.52, 1);
  valise.add(badgeHalo);

  const burstCount = 14;
  const bPos = new Float32Array(burstCount * 3);
  const bPhase = new Float32Array(burstCount);
  for (let i = 0; i < burstCount; i++) {
    const a = (i / burstCount) * Math.PI * 2;
    const r = 0.06 + (i % 3) * 0.05;
    bPos[i * 3] = -0.075 + Math.cos(a) * r;
    bPos[i * 3 + 1] = vh + 0.08 + (i % 4) * 0.04;
    bPos[i * 3 + 2] = 0.01 + Math.sin(a) * r;
    bPhase[i] = a;
  }
  const bGeo = tracker.geo(new THREE.BufferGeometry());
  bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  bGeo.setAttribute('aPhase', new THREE.BufferAttribute(bPhase, 1));
  const pixelRatio = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const bMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uBurst: { value: 0 },
      uPixelRatio: { value: pixelRatio },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      uniform float uTime;
      uniform float uBurst;
      uniform float uPixelRatio;
      varying float vFade;
      void main() {
        float lift = uBurst * (0.28 + 0.14 * sin(aPhase * 2.0 + uTime * 3.0));
        vec3 p = position + vec3(cos(uTime * 1.8 + aPhase) * 0.05 * uBurst, lift, sin(uTime * 1.8 + aPhase) * 0.05 * uBurst);
        vFade = uBurst * (0.55 + 0.45 * sin(uTime * 4.5 + aPhase * 3.0));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp((10.0 + uBurst * 8.0) * uPixelRatio * (6.0 / max(1.0, -mv.z)), 2.0, 18.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vFade;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float g = pow(1.0 - d, 2.0);
        gl_FragColor = vec4(0.80, 0.94, 1.0, g * vFade);
      }
    `,
  }));
  valise.add(new THREE.Points(bGeo, bMat));
  root.add(valise);

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 3.0;
    },
    update(dt, elapsed, env) {
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const openRatio = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 3.0) * Math.PI) : 0;
      const nightBoost = ((env && env.nightFactor) || 0) * 0.28 + ((env && env.duskFactor) || 0) * 0.15;

      // 匣盖柔和掀开约 76°，校徽微悬轻旋
      lidPivot.rotation.x = -0.18 - openRatio * 1.15;
      badgeGem.position.y = 0.056 + openRatio * 0.065;
      badgeGem.rotation.y = elapsed * (0.8 + openRatio * 3.4);
      badgeMat.emissiveIntensity = 0.48 + nightBoost + openRatio * 1.45;
      badgeHaloMat.opacity = Math.min(0.82, 0.14 + nightBoost * 0.28 + openRatio * 0.56);
      const sc = 0.44 + openRatio * 0.52 + 0.05 * Math.sin(elapsed * 2.6);
      badgeHalo.scale.set(sc, sc, 1);

      bMat.uniforms.uTime.value = elapsed;
      bMat.uniforms.uBurst.value = openRatio;
    },
  };
}

/**
 * R6 增补：东侧迎新告示亭旁「新生魔导测魔晶球试测小架」（胡桃木三足架 + 黄铜星弧 + 折射冰蓝晶球）
 */
function buildManaAffinityStand(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();
  const shadow = H.createContactShadowDecal(tracker, { w: 0.92, d: 0.92, opacity: 0.40, y: 0.008, shape: 'oval' });
  root.add(shadow);

  // 雕花雪瓷八角底座 + 胡桃木旋柱 + 3 支拱形撑足
  const plinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.30, 0.14, 8)), mats.porcelain);
  plinth.position.y = 0.07;
  const stemProfile = [
    new THREE.Vector2(0.002, 0.14),
    new THREE.Vector2(0.14, 0.14),
    new THREE.Vector2(0.065, 0.36),
    new THREE.Vector2(0.088, 0.52),
    new THREE.Vector2(0.052, 0.78),
    new THREE.Vector2(0.16, 0.94),
    new THREE.Vector2(0.19, 0.98),
    new THREE.Vector2(0.002, 0.99),
  ];
  const stem = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stemProfile, 12)), mats.walnut);
  stem.castShadow = true;
  const dishRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.016, 8, 20)), mats.gold);
  dishRim.rotation.x = Math.PI * 0.5;
  dishRim.position.y = 0.985;
  root.add(plinth, stem, dishRim);

  // 精雕加厚香槟金双交浑天仪测量弧环（清晰星仪轮廓，彻底告别过曝白蛋！）
  const armillaryGroup = new THREE.Group();
  armillaryGroup.position.y = 1.18;
  const arcRingOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.245, 0.022, 10, 28)), mats.gold);
  arcRingOuter.rotation.z = 0.34;
  const arcRingInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.212, 0.018, 10, 28)), mats.gold);
  arcRingInner.rotation.x = Math.PI * 0.42;
  arcRingInner.rotation.y = 0.55;
  const studGeo = tracker.geo(new THREE.SphereGeometry(0.024, 8, 6));
  for (let st = 0; st < 4; st++) {
    const sa = (st / 4) * Math.PI * 2;
    const stud = new THREE.Mesh(studGeo, mats.gold);
    stud.position.set(Math.cos(sa) * 0.245, Math.sin(sa) * 0.245, 0);
    arcRingOuter.add(stud);
  }
  armillaryGroup.add(arcRingOuter, arcRingInner);
  root.add(armillaryGroup);

  // 测魔晶球（浓郁半透明蓝宝石色 0x3b82f6 / opacity 0.72 + 柔和内核心，绝不泛白过曝！）
  const orbMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x3b82f6,
    emissive: new THREE.Color(0x1d4ed8),
    emissiveIntensity: 0.24,
    roughness: 0.08,
    metalness: 0.10,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.72,
  }));
  const orb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.155, 18, 16)), orbMat);
  orb.position.y = 1.18;
  const coreStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.062, 0)), mats.gold);
  coreStar.position.y = 1.18;
  root.add(orb, coreStar);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const orbHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const orbHalo = new THREE.Sprite(orbHaloMat);
  orbHalo.position.y = 1.18;
  orbHalo.scale.set(0.62, 0.62, 1);
  root.add(orbHalo);

  return {
    group: root,
    update(elapsed, env) {
      const nightBoost = ((env && env.nightFactor) || 0) * 0.45 + ((env && env.duskFactor) || 0) * 0.25;
      const pulse = 0.88 + 0.12 * Math.sin(elapsed * 2.2);
      arcRingOuter.rotation.y = elapsed * 0.52;
      arcRingInner.rotation.y = -elapsed * 0.38;
      coreStar.rotation.y = -elapsed * 1.4;
      coreStar.rotation.x = Math.sin(elapsed * 1.1) * 0.25;
      orbMat.emissiveIntensity = (0.22 + nightBoost * 0.65) * pulse;
      orbHaloMat.opacity = Math.min(0.45, (0.14 + nightBoost * 0.28) * pulse);
    },
  };
}

/**
 * R6 增补：石阶两侧「覆雪小冬青雪瓷花钵」（旋体雪瓷花钵 + 高密度霜松针叶与寒霜花簇 + 珍珠霜果 + 接触阴影）
 */
function buildSnowHollyPlanterUrn(THREE, tracker, H, mats, { seed = 1, worldTex = null } = {}) {
  const root = new THREE.Group();

  const shadow = H.createContactShadowDecal(tracker, {
    w: 0.94,
    d: 0.94,
    opacity: 0.42,
    y: 0.009,
    shape: 'oval',
  });
  root.add(shadow);

  // 精雕旋体雪瓷高脚花钵
  const urnProfile = [
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.22, 0.08),
    new THREE.Vector2(0.14, 0.18),
    new THREE.Vector2(0.16, 0.28),
    new THREE.Vector2(0.28, 0.46),
    new THREE.Vector2(0.32, 0.62),
    new THREE.Vector2(0.34, 0.68),
    new THREE.Vector2(0.28, 0.70),
    new THREE.Vector2(0.24, 0.64),
  ];
  const urn = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(urnProfile, 16)), mats.porcelain);
  urn.castShadow = true;
  urn.receiveShadow = true;
  const blueTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.295, 0.018, 8, 20)), mats.royalBlue);
  blueTrim.rotation.x = Math.PI * 0.5;
  blueTrim.position.y = 0.54;
  const goldTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.335, 0.015, 8, 22)), mats.gold);
  goldTrim.rotation.x = Math.PI * 0.5;
  goldTrim.position.y = 0.68;
  const rimSnow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.29, 0.020, 8, 16)), mats.snow);
  rimSnow.rotation.x = Math.PI * 0.5;
  rimSnow.scale.set(1, 1, 0.48);
  rimSnow.position.y = 0.695;
  root.add(urn, blueTrim, goldTrim, rimSnow);

  // 钵中蓬松霜松针叶 + 寒霜花簇（彻底告别薄荷冰淇淋 DodecahedronGeometry 球！）
  const pineSprigTex = worldTex && typeof worldTex.serratedLeafCluster === 'function'
    ? worldTex.serratedLeafCluster('snowPine')
    : null;
  const frostBloomTex = worldTex && typeof worldTex.serratedLeafCluster === 'function'
    ? worldTex.serratedLeafCluster('frostBloom')
    : null;
  const sprigGeo = mats._twinSprigGeo || createCuppedTwinSprigGeo(THREE, tracker);
  const urnDeepMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(pineSprigTex ? { map: pineSprigTex } : { color: 0x2b554e }),
    color: 0x96bab0,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.84,
  }));
  const urnMidMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(pineSprigTex ? { map: pineSprigTex } : { color: 0x467970 }),
    color: 0xd0e8e0,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.80,
  }));
  const urnFrostMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(pineSprigTex ? { map: pineSprigTex } : { color: 0xc2d8ec }),
    color: 0xf2f8ff,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.76,
  }));
  const urnBloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(frostBloomTex ? { map: frostBloomTex } : { color: 0xbfe2fc }),
    color: 0xe6f4ff,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.76,
  }));

  const urnCrown = new THREE.Group();
  urnCrown.position.y = 0.66;

  // 微缩隐藏深松绿核心（<= 0.28× 花冠径，藏于钵口针叶中心）
  const urnCoreMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1d3f35, roughness: 0.94 }));
  const urnCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 8, 6)), urnCoreMat);
  urnCore.position.y = 0.14;
  urnCore.scale.set(1.05, 0.85, 1.05);
  urnCrown.add(urnCore);

  let uState = (seed * 911 + 23) >>> 0;
  const uRnd = () => { uState = (uState * 1664525 + 1013904223) >>> 0; return uState / 4294967296; };

  const urnTiers = [
    { n: 7, y: 0.14, r: 0.18, s: 0.36, pitch: 0.36, mat: urnDeepMat },
    { n: 6, y: 0.28, r: 0.13, s: 0.32, pitch: 0.22, mat: urnMidMat },
    { n: 4, y: 0.42, r: 0.06, s: 0.25, pitch: 0.10, mat: urnFrostMat },
  ];
  for (const t of urnTiers) {
    for (let k = 0; k < t.n; k++) {
      const a = (k / t.n) * Math.PI * 2 + seed * 0.6 + t.y * 4.5 + (uRnd() - 0.5) * 0.3;
      const p = new THREE.Mesh(sprigGeo, t.mat);
      p.position.set(Math.cos(a) * t.r, t.y + (uRnd() - 0.5) * 0.04, Math.sin(a) * t.r);
      const sc = t.s * (0.86 + uRnd() * 0.28);
      p.scale.set(sc, sc * 0.84, sc * 0.88);
      p.rotation.set(t.pitch * Math.sin(a) + (uRnd() - 0.5) * 0.3, a + 0.4, -t.pitch * Math.cos(a));
      urnCrown.add(p);
    }
  }
  for (let b = 0; b < 4; b++) {
    const a = (b / 4) * Math.PI * 2 + seed * 0.33;
    const bloom = new THREE.Mesh(sprigGeo, urnBloomMat);
    bloom.position.set(Math.cos(a) * 0.15, 0.26 + (b % 2) * 0.10, Math.sin(a) * 0.15);
    bloom.scale.set(0.24, 0.22, 0.22);
    bloom.rotation.set(0.22, a, -0.18);
    urnCrown.add(bloom);
  }
  root.add(urnCrown);

  const berryWhiteMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef6ff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.18,
    roughness: 0.16,
    clearcoat: 1.0,
  }));
  const berryGeo = tracker.geo(new THREE.SphereGeometry(0.024, 8, 6));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + seed * 0.5;
    const rad = 0.14 + (i % 2) * 0.08;
    const b = new THREE.Mesh(berryGeo, berryWhiteMat);
    b.position.set(Math.cos(a) * rad, 0.84 + (i % 3) * 0.08, Math.sin(a) * rad);
    root.add(b);
  }

  return {
    group: root,
    update(elapsed, env) {
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.25;
      urnCrown.rotation.z = Math.sin(elapsed * 1.6 + seed) * (0.015 + wind * 0.028);
    },
  };
}

/**
 * R6 增补：西侧雪瓷石凳旁「新生冬日手提书袋」（配卷轴羊皮纸、冰蓝流苏与接触阴影）
 */
function buildFreshmanSatchel(THREE, tracker, H, mats) {
  const root = new THREE.Group();
  const shadow = H.createContactShadowDecal(tracker, { w: 0.52, d: 0.42, opacity: 0.36, y: 0.008, shape: 'oval' });
  root.add(shadow);

  const bagMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e3a6e, roughness: 0.72, metalness: 0.06 }));
  const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.25, 0.14)), bagMat);
  body.position.y = 0.125;
  body.rotation.x = -0.14;
  body.castShadow = true;
  const flap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.33, 0.12, 0.04)), mats.leather);
  flap.position.set(0, 0.19, 0.065);
  flap.rotation.x = -0.22;
  const clasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.036, 0.016)), mats.gold);
  clasp.position.set(0, 0.135, 0.092);

  // 书袋口斜探出的一卷羊皮纸课程手稿
  const scrollMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.85 }));
  const scroll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 10)), scrollMat);
  scroll.position.set(0.09, 0.27, -0.02);
  scroll.rotation.z = -0.32;
  const tie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.024, 0.005, 6, 12)), mats.royalBlue);
  tie.rotation.x = Math.PI * 0.5;
  tie.position.set(0.09, 0.27, -0.02);
  tie.rotation.z = -0.32;
  root.add(body, flap, clasp, scroll, tie);
  return root;
}

/* ============================================================================
 * Step B 增强层入口：enhanceProps(THREE, ctx, built)
 * ============================================================================ */
function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, texLib, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'academy_gate_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  // 共享纯净整石 carvedMarble / marble PBR + 皇家蓝 / 香槟金 / 胡桃木 / 皮革材质库（彻底移除 stoneWall 砖缝）
  const safeTex = (fn) => {
    try { return fn(); } catch (_) { return null; }
  };
  const carvedMarbleRaw = worldTex && typeof worldTex.carvedMarble === 'function' ? safeTex(() => worldTex.carvedMarble()) : null;
  const marblePbr = worldTex && typeof worldTex.pbrMaps === 'function' ? safeTex(() => worldTex.pbrMaps('marble')) : null;
  const marbleLib = texLib && texLib.marble ? texLib.marble : null;
  const carvedMarbleMap = (carvedMarbleRaw && (carvedMarbleRaw.isTexture ? carvedMarbleRaw : carvedMarbleRaw.map))
    || (marbleLib && marbleLib.map) || null;
  const marbleNormal = (carvedMarbleRaw && (carvedMarbleRaw.normalMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.normalMap)))
    || (marblePbr && marblePbr.normalMap) || (marbleLib && marbleLib.normalMap) || null;
  const marbleBump = (carvedMarbleRaw && (carvedMarbleRaw.bumpMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.bumpMap)))
    || (marblePbr && marblePbr.bumpMap) || null;
  const marbleRough = (carvedMarbleRaw && (carvedMarbleRaw.roughnessMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.roughnessMap)))
    || (marblePbr && marblePbr.roughnessMap) || (marbleLib && marbleLib.roughnessMap) || null;
  const slateTex = worldTex && typeof worldTex.slateRoof === 'function' ? safeTex(() => worldTex.slateRoof('#1e3d78')) : null;
  const woodRaw = worldTex && typeof worldTex.woodPlanks === 'function' ? safeTex(() => worldTex.woodPlanks('dark')) : null;

  const mats = {
    porcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4e1f0,
      ...(carvedMarbleMap ? { map: carvedMarbleMap } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.45, 0.45) } : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.016 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.62,
      metalness: 0.01,
      envMapIntensity: 0.32,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.0,
    })),
    porcelainStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc2d3e8,
      ...(carvedMarbleMap ? { map: carvedMarbleMap } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.56, 0.56) } : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.022 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.80,
      metalness: 0.0,
      envMapIntensity: 0.24,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1652d6,
      roughness: 0.44,
      metalness: 0.14,
    })),
    slateRoof: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2c56aa,
      ...(slateTex ? { map: slateTex } : {}),
      roughness: 0.88,
      metalness: 0.02,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0d284,
      roughness: 0.28,
      metalness: 0.72,
      emissive: new THREE.Color(0x6b4c14),
      emissiveIntensity: 0.12,
    })),
    iron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.44,
      metalness: 0.52,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6c4429,
      ...(woodRaw && woodRaw.map ? { map: woodRaw.map } : {}),
      roughness: 0.62,
      metalness: 0.04,
    })),
    leather: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c331c,
      roughness: 0.72,
      metalness: 0.08,
    })),
    snow: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdde8f6,
      roughness: 0.80,
      metalness: 0.01,
      emissive: new THREE.Color(0xbcd6f4),
      emissiveIntensity: 0.0,
    })),
    _twinSprigGeo: createCuppedTwinSprigGeo(THREE, tracker),
  };

  // ==========================================================================
  // 1. 已精简冗余次排蓝色单头路灯（彻底解除双排灯柱杂乱与 NPC/红榜视线遮挡！）
  // ==========================================================================
  const crystalLanterns = [];
  void buildSilverBlueCrystalLantern;

  // ==========================================================================
  // 2. 东侧入学迎新告示亭与木框公告画板（H.createOrnateFramePainting）+ 亭周星尘 + 测魔晶球试测小架
  // ==========================================================================
  const welcomePavilion = buildWelcomePavilion(THREE, tracker, H, worldTex, mats);
  welcomePavilion.group.position.set(11.55, 0, -3.55);
  welcomePavilion.group.rotation.y = -0.22;
  group.add(welcomePavilion.group);

  // R7：东侧迎新告示亭柔光星尘带
  let pavilionStardust = null;
  if (typeof H.createSunbeamDustMotes === 'function') {
    pavilionStardust = H.createSunbeamDustMotes(tracker, {
      count: isSoftware ? 16 : 30,
      width: 2.5,
      height: 2.1,
      depth: 1.3,
      colors: [0xf0f9ff, 0xbae6fd, 0xfef3c7, 0x93c5fd],
      size: 16,
      opacity: 0.48,
      speed: 0.18,
      seed: 419,
    });
    pavilionStardust.position.set(11.55, 1.85, -3.25);
    if (pavilionStardust.points) pavilionStardust.points.renderOrder = 3;
    group.add(pavilionStardust);
  }

  // R6：东侧迎新告示亭旁魔导测魔晶球试测小架（外移至 13.65, -2.45 彻底避让告示亭屋檐与东花坛！）
  const manaAffinityStand = buildManaAffinityStand(THREE, tracker, H, worldTex, mats);
  manaAffinityStand.group.position.set(13.65, 0, -2.45);
  manaAffinityStand.group.rotation.y = -0.35;
  group.add(manaAffinityStand.group);

  // ==========================================================================
  // 3. 对称雪瓷雕花石凳 + 石凳上《水系咏唱入门》 + 石凳旁书堆/皮带 + 新生蓝丝带手提皮箱与徽章匣 + 西侧手提书袋
  // ==========================================================================
  const westBench = buildPorcelainStoneBench(THREE, tracker, H, mats, { snowCorner: -1 });
  westBench.position.set(-4.28, 0, 3.60);
  westBench.rotation.y = 0.08;
  // R6：西侧石凳左侧轻放一份折页阿斯拉校园地图与黄铜镇纸（同步校高后的胡桃木条顶面 y=0.476）
  const campusMapMesh = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.24, 0.008, 0.18)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf6eedf, roughness: 0.84 }))
  );
  campusMapMesh.position.set(-0.26, 0.482, -0.02);
  campusMapMesh.rotation.y = 0.18;
  const mapWeight = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.025, 0.016, 10)), mats.gold);
  mapWeight.position.set(-0.22, 0.494, -0.03);
  westBench.add(campusMapMesh, mapWeight);
  group.add(westBench);

  const eastBench = buildPorcelainStoneBench(THREE, tracker, H, mats, { snowCorner: 1 });
  eastBench.position.set(4.28, 0, 3.60);
  eastBench.rotation.y = -0.08;
  // 东侧石凳轻放一封系着淡蓝缎带的入学欢迎信封作为对称雅致点缀
  const eastLetter = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.22, 0.012, 0.16)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8f1e3, roughness: 0.84 }))
  );
  eastLetter.position.set(-0.26, 0.484, -0.02);
  eastLetter.rotation.y = -0.26;
  const eastSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 10)), mats.royalBlue);
  eastSeal.position.set(-0.26, 0.492, -0.02);
  eastBench.add(eastLetter, eastSeal);
  group.add(eastBench);

  // 石凳上遗忘的《水系咏唱入门》
  const waterPrimer = buildForgottenWaterPrimer(THREE, tracker, H, worldTex, mats);
  waterPrimer.group.position.set(0.18, 0.477, 0.02);
  waterPrimer.group.rotation.y = 0.24;
  westBench.add(waterPrimer.group);

  // 石凳旁遗留的新生精装魔导教材书堆与皮带（对称内移至 -3.04 彻底避让西长椅！）
  const strappedBooks = buildStrappedBookstack(THREE, tracker, H, mats);
  strappedBooks.group.position.set(-3.04, 0, 3.44);
  strappedBooks.group.rotation.y = -0.62;
  group.add(strappedBooks.group);

  // R6：西侧石凳外侧安静斜放的新生冬日手提书袋
  const freshmanSatchel = buildFreshmanSatchel(THREE, tracker, H, mats);
  freshmanSatchel.position.set(-5.25, 0, 3.45);
  freshmanSatchel.rotation.y = 0.34;
  group.add(freshmanSatchel);

  // R6 + R8：东侧石凳旁系蓝丝带的新生手提小皮箱与维斯特利亚入学徽章匣（内移至 3.04 与右长椅腿保持宽裕净空！）
  const freshmanValise = buildFreshmanValiseAndBadgeCase(THREE, tracker, H, worldTex, mats);
  freshmanValise.group.position.set(3.04, 0, 3.48);
  freshmanValise.group.rotation.y = -0.08;
  group.add(freshmanValise.group);

  // ==========================================================================
  // 4. 广场两侧 4 座石砌花坛 + 石阶两侧一对覆雪小冬青雪瓷花钵（严密净距排布，零穿模！）
  // ==========================================================================
  const flowerbedSpecs = [
    { x: -5.78, z: 4.35, width: 1.04, depth: 0.72, height: 0.40, seed: 11 },
    { x: 5.78, z: 4.35, width: 1.04, depth: 0.72, height: 0.40, seed: 23 },
    { x: -14.20, z: -4.30, width: 1.84, depth: 0.94, height: 0.46, seed: 37 },
    { x: 14.95, z: -4.35, width: 1.84, depth: 0.94, height: 0.46, seed: 53 },
  ];
  const flowerbeds = flowerbedSpecs.map((spec) => {
    const fb = buildStoneFlowerbed(THREE, tracker, H, mats, { ...spec, worldTex });
    fb.group.position.set(spec.x, 0, spec.z);
    group.add(fb.group);
    return fb;
  });

  // R6：石阶两侧覆雪小冬青雪瓷花钵（精准居中于蓝金长毯 ±1.325 与护边墩 ±2.36 之间，零碰擦！）
  const hollyUrns = [
    { x: -1.76, z: -4.76, seed: 19 },
    { x: 1.76, z: -4.76, seed: 29 },
  ].map((spec) => {
    const urn = buildSnowHollyPlanterUrn(THREE, tracker, H, mats, { seed: spec.seed, worldTex });
    urn.group.position.set(spec.x, 0, spec.z);
    group.add(urn.group);
    return urn;
  });

  // ==========================================================================
  // 4.5 1080p 纠偏：可逆隐藏基底 4 座火炬硬圆锥火焰并原位替换为柔光精雕魔导火焰
  // ==========================================================================
  const sculptedTorchFlames = replaceHardConeTorchFlames(THREE, tracker, built);
  group.add(sculptedTorchFlames.group);

  // ==========================================================================
  // 5. 精致火漆羊皮纸信笺（大幅精简避免满地白纸屑）与冬日寒霜冰花瓣
  // ==========================================================================
  const paperScatterSpecs = [
    { x: 11.45, z: -2.42, count: 3, width: 0.88, depth: 0.56, scale: 0.72, color: 0x991b1b, seed: 211 },
    { x: -3.72, z: 3.05, count: 3, width: 0.82, depth: 0.52, scale: 0.70, color: 0x991b1b, seed: 223 },
  ];
  const frostPetalSpecs = [
    { x: 0.0, z: -4.55, count: 22, width: 5.2, depth: 1.5, scale: 0.95, seed: 311 },
    { x: -4.45, z: 2.15, count: 16, radius: 1.85, scale: 0.90, seed: 317 },
    { x: 4.15, z: 2.20, count: 16, radius: 1.85, scale: 0.90, seed: 331 },
    { x: -6.20, z: 3.85, count: 14, radius: 1.50, scale: 0.88, seed: 347 },
    { x: 6.20, z: 3.85, count: 14, radius: 1.50, scale: 0.88, seed: 353 },
  ];

  const scatters = [];
  for (const pp of paperScatterSpecs) {
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'papers',
      count: pp.count,
      width: pp.width,
      depth: pp.depth,
      scale: pp.scale,
      color: pp.color,
      seed: pp.seed,
      y: 0.014,
    });
    if (sc.mesh && sc.mesh.material && sc.mesh.material.color) {
      sc.mesh.material.color.setHex(0xdec496);
    }
    sc.position.set(pp.x, 0, pp.z);
    group.add(sc);
    scatters.push(sc);
  }

  // R6 + 1080p 纠偏：散落冬日寒霜冰花瓣（覆盖为纯净雪白/冰蓝贴图与实例色，绝无亮粉）
  const frostPetalTex = createWinterFrostPetalTexture(THREE, tracker);
  const winterPetalPalette = [0xf8fcff, 0xe0f2fe, 0xbae6fd, 0xdbeafe, 0xeef6ff];
  const initPetalCol = new THREE.Color();
  for (const fp of frostPetalSpecs) {
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'petals',
      count: fp.count,
      ...(fp.width !== undefined ? { width: fp.width, depth: fp.depth } : { radius: fp.radius }),
      scale: fp.scale,
      color: 0xffffff,
      seed: fp.seed,
      y: 0.015,
    });
    if (sc.mesh) {
      if (frostPetalTex && sc.mesh.material) {
        sc.mesh.material.map = frostPetalTex;
        sc.mesh.material.needsUpdate = true;
      }
      if (typeof sc.mesh.setColorAt === 'function') {
        for (let i = 0; i < sc.mesh.count; i++) {
          initPetalCol.setHex(winterPetalPalette[(i + fp.seed) % winterPetalPalette.length]);
          sc.mesh.setColorAt(i, initPetalCol);
        }
        if (sc.mesh.instanceColor) sc.mesh.instanceColor.needsUpdate = true;
      }
    }
    sc.position.set(fp.x, 0, fp.z);
    group.add(sc);
    scatters.push(sc);
  }

  // ==========================================================================
  // 6. 3 处呼应第二卷希尔维亚 12 岁入学阿斯拉学院的原著感 [E] 微交互
  // ==========================================================================
  const sortingLore = [
    '【新生魔导分院告示】十二岁新生希尔维亚·维斯特利亚已编入水系基础班（安娜·贝尔导师），并特批冰系静室旁听资格。',
    '【阿斯拉入学迎新】报到后请先领齐基础魔导教材与校徽；暮色与清晨时，雪庭四座银蓝魔晶灯柱会自动点亮指引学路。',
    '【星穹纹章铭文】“愿星穹与寒霜见证初踏学院的十二岁旅途——真理不问门第，只回应沉静而澄澈的魔力。”',
  ];

  const primerLore = [
    '拾起石凳上被遗忘的《水系咏唱入门》，扉页工整写着：“阿斯拉十二岁新生教材 · 安娜·贝尔导师审定——先倾听魔力如溪流，再凝形。”',
    '书页间夹着一条冰蓝丝带书签，旁注着细小清秀的笔迹：“缩减咏唱前务必稳住水核律动，不然在教室里容易弄湿袖口……”',
    '你替这位粗心的新生把《水系咏唱入门》与皮带捆好的教材理齐放回雪瓷石凳——十二岁初入学院的雪庭午后，连纸页都带着清冽霜香。',
  ];

  const valiseLore = [
    '手提皮箱提柄系着维斯特利亚家惯用的浅蓝丝带，轻启胡桃木匣，深蓝绒垫上静躺着崭新的银蓝冰晶校徽——十二岁离家赴学，往后在阿斯拉的时光，总算能按自己的步调慢慢过了。',
    '箱角铜扣仍沾着马车北上的细霜，羊皮行李牌背面写着临行前的家书叮嘱：“早晚天寒莫忘添衣；课业之余，也记得在雪庭松下歇口气。”',
    '合上铜扣时，一缕淡青微光从匣缝间缓缓敛去。抬头望见门楼狮鹫与远处的钟塔，十二岁新生的悠闲学院生活，便从这一步安稳启程。',
  ];

  let sortingIdx = 0;
  let primerIdx = 0;
  let valiseIdx = 0;

  const interactables = [
    {
      id: 'asra_freshman_sorting_notice',
      label: '新生魔导分院告示',
      prompt: '按 [E] 查看 · 新生魔导分院告示',
      x: 11.75,
      z: -1.65,
      radius: 1.85,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('paper');
        welcomePavilion.triggerInspect();
        pulse({ color: 0x7dd3fc, intensity: 3.4, x: 11.75, y: 2.2, z: -3.2 });
        msg(sortingLore[sortingIdx % sortingLore.length], 4600);
        sortingIdx++;
      },
    },
    {
      id: 'forgotten_water_chant_primer',
      label: '被遗忘的《水系咏唱入门》',
      prompt: '按 [E] 拾起石凳上被遗忘的《水系咏唱入门》',
      x: -3.85,
      z: 2.38,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('crystal');
        waterPrimer.triggerInspect();
        pulse({ color: 0x93c5fd, intensity: 3.2, x: -4.1, y: 1.2, z: 3.5 });
        msg(primerLore[primerIdx % primerLore.length], 4600);
        primerIdx++;
      },
    },
    {
      id: 'sylvia_freshman_valise_crest',
      label: '系蓝丝带的新生手提皮箱与入学徽章匣',
      prompt: '按 [E] 轻启皮箱上的入学徽章匣 · 细看阿斯拉校徽',
      x: 3.85,
      z: 2.38,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('chime');
        freshmanValise.triggerInspect();
        pulse({ color: 0xbae6fd, intensity: 3.1, x: 3.04, y: 0.9, z: 3.48 });
        msg(valiseLore[valiseIdx % valiseLore.length], 4600);
        valiseIdx++;
      },
    },
  ];

  // 为 3 处 [E] 微交互配置统一风格地面光环符印
  const interactMarkers = interactables.map((item) => {
    const mk = H.createFloorMarker(tracker, {
      color: 0x7dd3fc,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
    group.add(mk.group);
    return mk;
  });

  // ==========================================================================
  // 每帧动画联动 update(dt, elapsed, env) 与零泄漏可逆回收 dispose() —— 零每帧 GC
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;

    for (let i = 0; i < crystalLanterns.length; i++) {
      crystalLanterns[i].update(safeElapsed, env);
    }
    welcomePavilion.update(safeDt, safeElapsed, env);
    if (pavilionStardust) {
      pavilionStardust.update(safeDt, safeElapsed, env);
    }
    manaAffinityStand.update(safeElapsed, env);
    waterPrimer.update(safeDt, safeElapsed, env);
    strappedBooks.update(safeElapsed);
    freshmanValise.update(safeDt, safeElapsed, env);
    sculptedTorchFlames.update(safeElapsed, env);
    for (let i = 0; i < flowerbeds.length; i++) {
      flowerbeds[i].update(safeElapsed, env);
    }
    for (let i = 0; i < hollyUrns.length; i++) {
      hollyUrns[i].update(safeElapsed, env);
    }
    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(safeElapsed, env);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(safeElapsed);
    }
  }

  function dispose() {
    sculptedTorchFlames.restore();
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
