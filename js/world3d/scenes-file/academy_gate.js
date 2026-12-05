(function(global){
'use strict';
/**
 * academy_gate.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉魔法大学核心场景 #1：圣阿斯拉 · 学院正门雪庭广场
 *
 * 区域统一美术语言：极致雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 香槟金 (#e5c16b)
 * 五阶段只增不减打磨工艺：
 *   【阶段 1：精制】宏观三层景深构图、湿润青石/雪瓷中轴大道、宏伟哥特锻铁纹章大门、
 *                  双塔雪瓷狮鹫雕像、西雪庭三层冰晶喷泉、6 座魔导火炬柱、5 出口地标与远景学院天际线
 *   【阶段 2：再精细化】4 张高精程序化 CanvasTexture（圣阿斯拉校徽、新生录取红榜、雪瓷星芒罗盘、
 *                  皇家蓝金挂旗）、雪松/冰蓝霜枫/红枫树阵、欧式铸铁灯、雪覆长椅、公告亭与围栏雕饰
 *   【阶段 3：高质量化】电影级冷暖分层 PBR 光影、3 道体积丁达尔光柱、动态 GLSL 喷泉涟漪水池、
 *                  远景大钟塔实时转针与暖窗渐亮、漫天霜尘微粒与昼夜/风雨/雷电全维度联动
 *   【阶段 4：创意化】5 个深度契合原著的微交互（含 2 项惊艳 3D 视觉核心亮点：
 *                  「圣阿斯拉校徽魔力报到碑」波次点亮 6 座皇家蓝火炬与校徽旋转光环；
 *                  「雪庭喷泉四季霜花切换」凛冬六角雪花结晶态 <-> 初春 3D 彩虹弧光晶雾态）
 *   【阶段 5：检查】零泄漏 tracker 回收、贴图克隆隔离、出口与交互零重叠验证
 *   【终章精修增补】外移前景双头路灯 ±2.85m 彻底让出喷泉与报到碑视野、门楼两侧显眼石基增补一对雪瓷展翅狮鹫卫士、
 *                   相机后撤约 8.8% 并微调仰角让主拱门顶校徽金冠与双塔狮鹫完整入镜不切顶
 */

const SCENE_META = {
  id: 'academy_gate',
  walkBounds: { minX: -20, maxX: 20, minZ: -2.8, maxZ: 3.4 },
  camera: { height: 5.2, dist: 17.2, fov: 40, lookY: 4.15, minX: -14, maxX: 14 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['圣阿斯拉校徽魔力报到碑', '雪庭喷泉四季霜花切换'],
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

/** 定制贴图 ①：圣阿斯拉魔法大学皇家金蓝纹章（七星冠冕 + 冰晶法杖 + 书卷 + 桂冠） */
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

  // 底部鎏金丝带与「SAINT ASRA」字样
  ctx.fillStyle = '#153a9e';
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 4;
  ctx.fillRect(cx - 122, cy + 158, 244, 38);
  ctx.strokeRect(cx - 122, cy + 158, 244, 38);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SAINT ASRA', cx, cy + 178);

  return finalizeCanvasTex(THREE, tracker, canvas, { repeat: false });
}

/** 定制贴图 ②：正门新生录取红榜与课程告示板（含原著角色条目与诺艾儿布丁便签） */
function createNoticeBoardTexture(THREE, tracker) {
  const w = 512;
  const h = 512;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');

  // 深胡桃木底板与内衬深蓝呢绒
  ctx.fillStyle = '#332016';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#18294a';
  ctx.fillRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 5;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // 顶部绯红鎏金横额：圣阿斯拉魔法大学 · 新生录取红榜
  const headGrad = ctx.createLinearGradient(0, 34, 0, 108);
  headGrad.addColorStop(0, '#991b1b');
  headGrad.addColorStop(1, '#6b1212');
  ctx.fillStyle = headGrad;
  ctx.fillRect(38, 36, w - 76, 72);
  ctx.strokeStyle = '#f3d078';
  ctx.lineWidth = 3;
  ctx.strokeRect(38, 36, w - 76, 72);

  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 26px "Microsoft YaHei", "PingFang SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText('圣阿斯拉魔法大学 · 新生录取红榜', w * 0.5, 68);
  ctx.fillStyle = '#fcd34d';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('— SAINT ASRA ROYAL ADMISSION HONORS —', w * 0.5, 95);

  // 左侧大张羊皮纸：分院特招名单
  ctx.fillStyle = '#f7efe0';
  ctx.fillRect(42, 126, 256, 336);
  ctx.strokeStyle = '#c9a66b';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(42, 126, 256, 336);

  ctx.fillStyle = '#7f1d1d';
  ctx.font = 'bold 19px "Microsoft YaHei", serif';
  ctx.textAlign = 'left';
  ctx.fillText('✦ 冰 / 水 / 火 / 风 分院榜', 56, 158);

  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(54, 168);
  ctx.lineTo(286, 168);
  ctx.stroke();

  // 鎏金高亮：希尔维亚·维斯特利亚
  ctx.fillStyle = 'rgba(22, 88, 235, 0.14)';
  ctx.fillRect(52, 178, 236, 46);
  ctx.strokeStyle = '#2563eb';
  ctx.strokeRect(52, 178, 236, 46);
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 18px "Microsoft YaHei", serif';
  ctx.fillText('★ 希尔维亚·维斯特利亚', 60, 200);
  ctx.fillStyle = '#2563eb';
  ctx.font = '13px "Microsoft YaHei", sans-serif';
  ctx.fillText('水系 / 冰系特招 · 东区宿舍312', 62, 217);

  // 其他原著新生与分院通知
  const entries = [
    ['◆ 夏洛特·洛兰', '炽焰分院首席 · 实战免修', '#991b1b'],
    ['◆ 诺艾儿', '风系二班 · 宿舍312同寝', '#0f766e'],
    ['◆ 艾诺导师通告', '冰系静室仅设八座，限额旁听', '#1d4ed8'],
    ['◆ 安娜·贝尔导师', '水系晨课请自备魔导怀表', '#334155'],
  ];
  entries.forEach(([title, sub, col], idx) => {
    const ey = 250 + idx * 52;
    ctx.fillStyle = col;
    ctx.font = 'bold 16px "Microsoft YaHei", serif';
    ctx.fillText(title, 58, ey);
    ctx.fillStyle = '#475569';
    ctx.font = '13px "Microsoft YaHei", sans-serif';
    ctx.fillText(sub, 62, ey + 19);
  });

  // 右上蓝色羊皮纸：学院课程时刻表
  ctx.fillStyle = '#eef6ff';
  ctx.fillRect(312, 126, 158, 194);
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(312, 126, 158, 194);
  ctx.fillStyle = '#1658eb';
  ctx.font = 'bold 17px "Microsoft YaHei", serif';
  ctx.fillText('春季魔导课表', 326, 154);
  ctx.fillStyle = '#1e293b';
  ctx.font = '13px "Microsoft YaHei", sans-serif';
  ['08:30 水系基础论', '10:15 冰系精微术', '13:30 礼堂新生礼', '15:00 结界演武课', '17:00 图书馆自习'].forEach((line, i) => {
    ctx.fillText(line, 322, 184 + i * 26);
  });

  // 右下歪斜贴着的暖黄便利贴（诺艾儿留下的布丁密报！）
  ctx.save();
  ctx.translate(392, 396);
  ctx.rotate(-0.08);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(-74, -56, 148, 112);
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 2;
  ctx.strokeRect(-74, -56, 148, 112);
  // 红色小图钉
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(0, -44, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#713f12';
  ctx.font = 'bold 15px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✦ 食堂秘密情报', 0, -18);
  ctx.font = '13px "Microsoft YaHei", sans-serif';
  ctx.fillText('焦糖布丁14:00出炉', 0, 6);
  ctx.fillText('晚到三分钟就没啦！', 0, 26);
  ctx.fillStyle = '#b45309';
  ctx.fillText('—— 诺艾儿 留', 14, 46);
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

/* ============================================================================
 * 精细雕塑与核心景观子构建器
 * ============================================================================ */

/** 构建左右精细雕刻雪白大理石狮鹫雕像（含可抖落的蓬松顶雪层与香槟金发光眼瞳） */
function buildGriffinStatue(THREE, tracker, mats, side = 1) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // 阶梯状雕花底座
  const plinthA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.24, 1.48)), mats.porcelain);
  plinthA.position.y = 0.12;
  const plinthB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.18, 1.24)), mats.goldTrim);
  plinthB.position.y = 0.3;
  root.add(plinthA, plinthB);

  // 蹲踞雄健狮身与后躯
  const haunch = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.46, 12, 10)), mats.porcelain);
  haunch.scale.set(0.95, 0.92, 1.28);
  haunch.position.set(0, 0.78, -0.26);
  const chest = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.44, 12, 10)), mats.porcelain);
  chest.scale.set(0.94, 1.18, 0.96);
  chest.position.set(0, 1.22, 0.12);
  const neck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.34, 0.58, 10)), mats.porcelain);
  neck.position.set(0, 1.72, 0.24);
  neck.rotation.x = 0.24;
  body.add(haunch, chest, neck);

  // 狮鹫鹰首、羽冠与锐喙
  const head = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.27, 12, 10)), mats.porcelain);
  head.scale.set(0.92, 0.96, 1.18);
  head.position.set(0, 2.04, 0.34);
  const beak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.34, 6)), mats.goldTrim);
  beak.position.set(0, 1.98, 0.64);
  beak.rotation.x = Math.PI * 0.56;
  body.add(head, beak);

  // 冠羽（3 枚后掠雕羽）
  for (let i = 0; i < 3; i++) {
    const crest = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.065, 0.34 - i * 0.05, 5)), mats.porcelain);
    crest.position.set((i - 1) * 0.08, 2.24 - i * 0.03, 0.16);
    crest.rotation.set(-0.78, 0, (i - 1) * 0.18);
    body.add(crest);
  }

  // 香槟金眼瞳（抖雪后闪耀灵动微光）
  const eyeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: new THREE.Color(0xf5c451),
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.6,
  }));
  [-0.14, 0.14].forEach((ex) => {
    const eye = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.045, 8, 8)), eyeMat);
    eye.position.set(ex, 2.08, 0.52);
    body.add(eye);
  });

  // 蹲踞前肢与后爪 + 前爪按护的圣阿斯拉皇家蓝金盾牌
  [-0.24, 0.24].forEach((lx) => {
    const legF = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.13, 0.84, 8)), mats.porcelain);
    legF.position.set(lx, 0.78, 0.36);
    const paw = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 8, 8)), mats.porcelain);
    paw.scale.set(1.0, 0.62, 1.35);
    paw.position.set(lx, 0.44, 0.44);
    body.add(legF, paw);
  });

  const shieldBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.68, 0.1)), mats.royalBlue);
  shieldBody.position.set(0, 0.78, 0.56);
  const shieldRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.6, 0.74, 0.07)), mats.goldTrim);
  shieldRim.position.set(0, 0.78, 0.54);
  const shieldStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.14, 0)), mats.goldTrim);
  shieldStar.scale.set(1, 1.2, 0.4);
  shieldStar.position.set(0, 0.8, 0.63);
  body.add(shieldRim, shieldBody, shieldStar);

  // 优雅卷曲狮尾
  const tail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.055, 8, 16, Math.PI * 1.15)), mats.porcelain);
  tail.position.set(0, 0.74, -0.66);
  tail.rotation.y = Math.PI * 0.5;
  body.add(tail);

  // 双侧高展分层雕琢羽翼（支持抖雪交互微振展翅）
  const wings = [];
  [-1, 1].forEach((wSide) => {
    const wingGroup = new THREE.Group();
    wingGroup.position.set(wSide * 0.34, 1.36, -0.05);
    for (let f = 0; f < 5; f++) {
      const featherLen = 1.25 - f * 0.14;
      const feather = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.11, featherLen, 0.24 - f * 0.02)),
        mats.porcelain
      );
      feather.position.set(wSide * (0.28 + f * 0.12), 0.38 - f * 0.08, -0.22 - f * 0.15);
      feather.rotation.set(-0.42 - f * 0.09, wSide * (0.25 + f * 0.06), -wSide * (0.48 + f * 0.08));
      wingGroup.add(feather);
    }
    body.add(wingGroup);
    wings.push({ group: wingGroup, side: wSide });
  });

  // 蓬松顶雪层（挂于头顶、背脊与双翼上缘，可触发抖落动画与缓慢复雪）
  const snowCaps = new THREE.Group();
  const snowSpecs = [
    [0, 2.26, 0.34, 0.24, 0.12, 0.26],
    [0, 1.54, -0.18, 0.36, 0.15, 0.46],
    [-0.66, 1.98, -0.32, 0.26, 0.11, 0.34],
    [0.66, 1.98, -0.32, 0.26, 0.11, 0.34],
    [-0.88, 1.72, -0.52, 0.22, 0.1, 0.28],
    [0.88, 1.72, -0.52, 0.22, 0.1, 0.28],
  ];
  snowSpecs.forEach(([sx, sy, sz, rx, ry, rz]) => {
    const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(1, 10, 8)), mats.snowDrift);
    cap.scale.set(rx, ry, rz);
    cap.position.set(sx, sy, sz);
    snowCaps.add(cap);
  });
  body.add(snowCaps);

  // 微微朝向中轴外侧展示雄姿
  root.rotation.y = side * -0.18;

  return { root, body, wings, snowCaps, eyeMat };
}

/** 构建自定义圆形 GLSL 雪庭喷泉水面（支持昼夜反射、雨滴涟漪与四季模式变色） */
function createCircularFountainWater(THREE, tracker, radius = 1.62) {
  const geo = tracker.geo(new THREE.CircleGeometry(radius, 40));
  geo.rotateX(-Math.PI * 0.5);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(0x1447a6) },
      uShallow: { value: new THREE.Color(0x60c8ff) },
      uSparkle: { value: new THREE.Color(0xeef6ff) },
      uModeSpring: { value: 0.0 },
      uRain: { value: 0.0 },
      uPulse: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec2 vLocal;
      void main() {
        vUv = uv;
        vLocal = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uSparkle;
      uniform float uModeSpring;
      uniform float uRain;
      uniform float uPulse;
      varying vec2 vUv;
      varying vec2 vLocal;
      void main() {
        float dist = length(vUv - 0.5) * 2.0;
        float wave1 = sin(dist * 26.0 - uTime * 3.8) * 0.5 + 0.5;
        float wave2 = cos(vLocal.x * 9.0 + uTime * 2.4) * sin(vLocal.y * 9.0 - uTime * 2.0);
        vec3 baseCol = mix(uShallow, uDeep, smoothstep(0.08, 0.96, dist));
        // 初春彩虹模式叠加柔美虹彩水光
        vec3 rainbowTint = vec3(
          0.55 + 0.45 * sin(dist * 10.0 - uTime * 2.2),
          0.65 + 0.35 * sin(dist * 10.0 - uTime * 2.2 + 2.09),
          0.75 + 0.25 * sin(dist * 10.0 - uTime * 2.2 + 4.18)
        );
        baseCol = mix(baseCol, mix(baseCol, rainbowTint, 0.38), uModeSpring);
        float ringGlow = smoothstep(0.76, 1.0, wave1) * (1.0 - dist * 0.45);
        vec3 col = baseCol + uSparkle * (ringGlow * 0.26 + max(0.0, wave2) * 0.16 + uPulse * 0.42);
        // 边缘霜花白沫
        float foam = smoothstep(0.84, 0.99, dist) * (0.45 + 0.35 * sin(atan(vLocal.y, vLocal.x) * 8.0 + uTime));
        col += vec3(0.92, 0.97, 1.0) * foam * 0.48;
        // 雨滴波纹
        if (uRain > 0.05) {
          float rainRing = smoothstep(0.08, 0.0, abs(fract(dist * 5.0 - uTime * 1.4) - 0.5));
          col += vec3(0.8, 0.92, 1.0) * rainRing * uRain * 0.28;
        }
        gl_FragColor = vec4(col, 0.9);
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, mat };
}

/** 构建 6 座对称冰晶魔导火炬立柱之一（支持报到碑依次波次点燃皇家蓝光焰与升腾火星） */
function buildArcaneTorchPillar(THREE, tracker, worldTex, mats, idx) {
  const g = new THREE.Group();

  // 八角雪瓷柱础与柱身
  const base = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.52, 0.45, 8)), mats.porcelain);
  base.position.y = 0.225;
  const ringLo = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.4, 0.14, 8)), mats.goldTrim);
  ringLo.position.y = 0.5;
  const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.31, 3.3, 8)), mats.porcelain);
  shaft.position.y = 2.2;
  shaft.castShadow = true;
  const ringHi = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.28, 0.18, 8)), mats.goldTrim);
  ringHi.position.y = 3.9;
  const bowl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.52, 0.28, 0.38, 8)), mats.iron);
  bowl.position.y = 4.18;
  const bowlRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.5, 0.045, 8, 16)), mats.goldTrim);
  bowlRim.rotation.x = Math.PI * 0.5;
  bowlRim.position.y = 4.35;
  g.add(base, ringLo, shaft, ringHi, bowl, bowlRim);

  // 冰晶火盆核心簇（待机微蓝，点亮后炽盛皇家蓝光）
  const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x1658eb),
    emissiveIntensity: 0.45,
    roughness: 0.12,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  }));
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + 0.4;
    const shard = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.52, 6)), crystalMat);
    shard.position.set(Math.cos(a) * 0.16, 4.48, Math.sin(a) * 0.16);
    shard.rotation.set(Math.sin(a) * 0.25, a, -Math.cos(a) * 0.25);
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

/* ============================================================================
 * 主场景构建函数 buildScene(THREE, ctx)
 * ============================================================================ */
function buildScene(THREE, ctx) {
  const { texLib, worldTex, H, meta, notify, playSfx, triggerAtmospherePulse } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  // ==========================================================================
  // 共享 PBR 材质库（极致雪瓷冰白 #eef6ff · 皇家蓝 #1658eb · 香槟金 #e5c16b）
  // ==========================================================================
  const cobbleRaw = worldTex.wetCobble();
  const cobbleMap = cloneTexRepeat(tracker, cobbleRaw.map, 16, 9);
  const cobbleRough = cloneTexRepeat(tracker, cobbleRaw.roughnessMap, 16, 9);

  const marbleRaw = texLib && texLib.marble ? texLib.marble : null;
  const marbleMap = marbleRaw ? cloneTexRepeat(tracker, marbleRaw.map, 2, 2) : cloneTexRepeat(tracker, worldTex.stoneWall('porcelain'), 2, 2);
  const marbleNorm = marbleRaw ? cloneTexRepeat(tracker, marbleRaw.normalMap, 2, 2) : null;
  const marbleRough = marbleRaw ? cloneTexRepeat(tracker, marbleRaw.roughnessMap, 2, 2) : null;

  const snowRaw = texLib && texLib.snowGround ? texLib.snowGround : null;
  const snowMap = snowRaw ? cloneTexRepeat(tracker, snowRaw.map, 10, 6) : null;
  const snowNorm = snowRaw ? cloneTexRepeat(tracker, snowRaw.normalMap, 10, 6) : null;

  const slateBlueTex = cloneTexRepeat(tracker, worldTex.slateRoof('#1e3d78'), 4, 3);
  const ashlarStoneTex = cloneTexRepeat(tracker, worldTex.stoneWall('porcelain'), 5, 3);
  const warmWinTex = worldTex.windowPanes(true);
  const coolWinTex = worldTex.windowPanes(false);

  // 定制 4 张高精程序化 CanvasTexture
  const crestTex = createAcademyCrestTexture(THREE, tracker);
  const noticeBoardTex = createNoticeBoardTexture(THREE, tracker);
  const compassDecalTex = createCompassDecalTexture(THREE, tracker);
  const bannerTex = createAcademyBannerTexture(THREE, tracker);

  const mats = {
    groundCobble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe6f4,
      ...(cobbleMap ? { map: cobbleMap } : {}),
      ...(cobbleRough ? { roughnessMap: cobbleRough } : {}),
      roughness: 0.56,
      metalness: 0.08,
    })),
    porcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      ...(marbleMap ? { map: marbleMap } : {}),
      ...(marbleNorm ? { normalMap: marbleNorm } : {}),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.36,
      metalness: 0.06,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.03,
    })),
    porcelainWarm: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2ecf8,
      map: ashlarStoneTex,
      roughness: 0.52,
      metalness: 0.05,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.38,
      metalness: 0.16,
    })),
    royalRoof: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2652a8,
      map: slateBlueTex,
      roughness: 0.48,
      metalness: 0.14,
    })),
    goldTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.84,
      emissive: new THREE.Color(0x9a7020),
      emissiveIntensity: 0.08,
    })),
    iron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1b2333,
      roughness: 0.38,
      metalness: 0.86,
    })),
    darkWood: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2f1d,
      map: cloneTexRepeat(tracker, worldTex.woodPlanks('dark').map, 2, 2),
      roughness: 0.72,
    })),
    snowDrift: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      ...(snowMap ? { map: snowMap } : {}),
      ...(snowNorm ? { normalMap: snowNorm } : {}),
      roughness: 0.72,
      metalness: 0.02,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.06,
    })),
    iceCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x93dcff,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.52,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    })),
    warmWindow: tracker.mat(new THREE.MeshStandardMaterial({
      map: warmWinTex,
      emissiveMap: warmWinTex,
      emissive: new THREE.Color(0xffcf70),
      emissiveIntensity: 0.45,
      roughness: 0.2,
    })),
    coolWindow: tracker.mat(new THREE.MeshStandardMaterial({
      map: coolWinTex,
      emissiveMap: coolWinTex,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.55,
      roughness: 0.18,
    })),
  };

  // ==========================================================================
  // 【阶段 1：精制】宏观三层景深骨架、广场地面、大门、双狮鹫、喷泉与 5 出口地标
  // ==========================================================================

  // 1.1 广场主地面与四周雪地延展
  const mainGround = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(66, 48)), mats.groundCobble);
  mainGround.rotation.x = -Math.PI * 0.5;
  mainGround.position.set(0, 0, -10);
  mainGround.receiveShadow = true;
  group.add(mainGround);

  // 远景与外缘厚实雪原底盘
  const snowFieldL = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(24, 42)), mats.snowDrift);
  snowFieldL.rotation.x = -Math.PI * 0.5;
  snowFieldL.position.set(-28, 0.015, -14);
  snowFieldL.receiveShadow = true;
  const snowFieldR = snowFieldL.clone();
  snowFieldR.position.x = 28;
  const snowFieldBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(92, 34)), mats.snowDrift);
  snowFieldBack.rotation.x = -Math.PI * 0.5;
  snowFieldBack.position.set(0, 0.01, -33);
  group.add(snowFieldL, snowFieldR, snowFieldBack);

  // 中轴皇家雪瓷仪典大道（贯通前景 -> 中轴礼堂出口 -> 宏伟大门 -> 校园内庭）
  const axialRoad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.2, 0.04, 24)), mats.porcelain);
  axialRoad.position.set(0, 0.015, -6.5);
  axialRoad.receiveShadow = true;
  group.add(axialRoad);

  // 皇家蓝金大道滚边石条
  [-2.48, 2.48].forEach((rx) => {
    const blueStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.05, 24)), mats.royalBlue);
    blueStrip.position.set(rx, 0.02, -6.5);
    const goldStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.055, 24)), mats.goldTrim);
    goldStrip.position.set(rx + (rx < 0 ? 0.19 : -0.19), 0.022, -6.5);
    group.add(blueStrip, goldStrip);
  });

  // 广场中央皇家迎宾红蓝长毯踏阶（延伸至 auditorium 出口 z = -2.4 与大门阶梯）
  const royalRunnerTex = cloneTexRepeat(tracker, worldTex.royalCarpet('#153b9c', '#e5c16b'), 1, 4);
  const runnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: royalRunnerTex,
    roughness: 0.78,
  }));
  const axialRunner = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.7, 9.2)), runnerMat);
  axialRunner.rotation.x = -Math.PI * 0.5;
  axialRunner.position.set(0, 0.042, -5.8);
  axialRunner.receiveShadow = true;
  group.add(axialRunner);

  // 广场中央雪瓷星芒罗盘纹章贴地（CanvasTexture ③）
  if (compassDecalTex) {
    const compassMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: compassDecalTex,
      transparent: true,
      roughness: 0.35,
      metalness: 0.12,
      depthWrite: false,
    }));
    const centerCompass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.6, 5.6)), compassMat);
    centerCompass.rotation.x = -Math.PI * 0.5;
    centerCompass.position.set(0, 0.045, 0.65);
    group.add(centerCompass);

    // 喷泉环道星芒地砖
    const fountainCompass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.2, 5.2)), compassMat);
    fountainCompass.rotation.x = -Math.PI * 0.5;
    fountainCompass.position.set(-4.8, 0.025, -3.9);
    group.add(fountainCompass);
  }

  // 1.2 中景核心地标 —— 圣阿斯拉哥特锻铁纹章大门 (z = -7.6)
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0, -7.6);
  group.add(gateGroup);

  // 门前宽阔三层雪瓷仪典台阶
  for (let st = 0; st < 3; st++) {
    const step = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(8.6 - st * 0.4, 0.16, 2.2 - st * 0.45)),
      mats.porcelain
    );
    step.position.set(0, 0.08 + st * 0.14, 1.35 - st * 0.42);
    step.receiveShadow = true;
    gateGroup.add(step);
  }

  // 4 座多层阶梯式雪白大理石塔墩（内主双塔 x = ±3.65, 外副双塔 x = ±8.6）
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
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(p.w + 0.46, 0.65, p.w + 0.46)), mats.porcelainWarm);
    plinth.position.y = 0.325;
    plinth.castShadow = true;
    plinth.receiveShadow = true;

    // 柱身主体
    const shaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(p.w, p.h, p.w)), mats.porcelain);
    shaft.position.y = p.h * 0.5;
    shaft.castShadow = true;
    shaft.receiveShadow = true;

    // 四角哥特壁柱凸棱（避免单调方块）
    const ribGeo = tracker.geo(new THREE.BoxGeometry(0.22, p.h - 0.5, 0.22));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([rx, rz]) => {
      const rib = new THREE.Mesh(ribGeo, mats.porcelainWarm);
      rib.position.set(rx * (p.w * 0.48), p.h * 0.5, rz * (p.w * 0.48));
      pg.add(rib);
    });

    // 皇家蓝镶嵌腰带与香槟金雕花线脚
    const waistBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(p.w + 0.14, 0.42, p.w + 0.14)), mats.royalBlue);
    waistBlue.position.y = p.h * 0.56;
    const waistGoldA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(p.w + 0.22, 0.09, p.w + 0.22)), mats.goldTrim);
    waistGoldA.position.y = p.h * 0.56 + 0.24;
    const waistGoldB = waistGoldA.clone();
    waistGoldB.position.y = p.h * 0.56 - 0.24;

    // 柱头多层挑檐
    const capA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(p.w + 0.34, 0.26, p.w + 0.34)), mats.porcelain);
    capA.position.y = p.h + 0.08;
    const capGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(p.w + 0.44, 0.12, p.w + 0.44)), mats.goldTrim);
    capGold.position.y = p.h + 0.26;
    const capTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(p.w + 0.26, 0.18, p.w + 0.26)), mats.porcelain);
    capTop.position.y = p.h + 0.38;

    // 塔柱正面凹龛发光冷蓝哥特窗饰
    const niche = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(p.w * 0.46, p.h * 0.32)), mats.coolWindow);
    niche.position.set(0, p.h * 0.34, p.w * 0.51);

    pg.add(plinth, shaft, waistBlue, waistGoldA, waistGoldB, capA, capGold, capTop, niche);

    // 外副塔顶配冰晶尖塔与金针
    if (!p.isMain) {
      const spireRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.84, 2.2, 4)), mats.royalRoof);
      spireRoof.rotation.y = Math.PI * 0.25;
      spireRoof.position.y = p.h + 1.55;
      const finialCrystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), mats.iceCrystal);
      finialCrystal.scale.set(0.8, 1.8, 0.8);
      finialCrystal.position.y = p.h + 2.95;
      pg.add(spireRoof, finialCrystal);
    }

    gateGroup.add(pg);
  });

  // 左右一对精细雕刻雪白大理石狮鹫雕像（立于内主双塔顶端 y = 7.26）
  const griffins = [];
  [-1, 1].forEach((side) => {
    const griffin = buildGriffinStatue(THREE, tracker, mats, side);
    griffin.root.position.set(side * 3.65, 7.26, 0);
    gateGroup.add(griffin.root);
    griffins.push(griffin);
  });

  // 门楼两侧显眼石基增补一对「迎宾白色雪瓷展翅御鹫/狮鹫雕像」（z = 1.95 即世界 z = -5.65，低位黄金视野醒目呼应副标题！）
  [-1, 1].forEach((side) => {
    const pedGroup = new THREE.Group();
    pedGroup.position.set(side * 3.65, 0, 1.95);

    const pedFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.92, 0.32, 2.02)), mats.porcelainWarm);
    pedFoot.position.y = 0.16;
    pedFoot.receiveShadow = true;
    const pedBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.96, 1.66)), mats.porcelain);
    pedBody.position.y = 0.80;
    pedBody.castShadow = true;
    pedBody.receiveShadow = true;
    const pedBlueBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.64, 0.22, 1.74)), mats.royalBlue);
    pedBlueBand.position.y = 0.84;
    const pedGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.74, 0.12, 1.84)), mats.goldTrim);
    pedGoldTrim.position.y = 1.34;
    pedGroup.add(pedFoot, pedBody, pedBlueBand, pedGoldTrim);

    const guardGriffin = buildGriffinStatue(THREE, tracker, mats, side);
    guardGriffin.root.position.set(0, 1.40, 0);
    guardGriffin.root.scale.setScalar(1.12);
    guardGriffin.root.rotation.y = side * -0.26;
    pedGroup.add(guardGriffin.root);

    gateGroup.add(pedGroup);
    griffins.push(guardGriffin);
  });

  // 宏伟尖拱锻铁门楣与鎏金校徽拱冠
  const archSpan = 3.55;
  const outerArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(archSpan, 0.16, 10, 32, Math.PI)), mats.iron);
  outerArch.position.set(0, 6.45, 0);
  const innerArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(archSpan - 0.56, 0.1, 8, 32, Math.PI)), mats.goldTrim);
  innerArch.position.set(0, 6.45, 0);
  const topBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.2, 0.26, 0.34)), mats.iron);
  topBeam.position.set(0, 6.5, 0);
  const beamGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.1, 0.1, 0.38)), mats.goldTrim);
  beamGold.position.set(0, 6.66, 0);
  gateGroup.add(outerArch, innerArch, topBeam, beamGold);

  // 拱圈之间辐射状锻铁雕花辐条
  const spokeGeo = tracker.geo(new THREE.CylinderGeometry(0.035, 0.035, 0.56, 6));
  for (let i = 1; i < 12; i++) {
    const a = (i / 12) * Math.PI;
    const spoke = new THREE.Mesh(spokeGeo, mats.goldTrim);
    spoke.position.set(Math.cos(a) * (archSpan - 0.28), 6.45 + Math.sin(a) * (archSpan - 0.28), 0);
    spoke.rotation.z = a - Math.PI * 0.5;
    gateGroup.add(spoke);
  }

  // 拱顶中央鎏金「SAINT ASRA」圣阿斯拉校徽圆盘（CanvasTexture ①）
  const crestPivot = new THREE.Group();
  crestPivot.position.set(0, 9.85, 0.14);
  const crestFrame = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.18, 0.12, 12, 32)), mats.goldTrim);
  const crestBack = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.16, 1.16, 0.16, 28)), mats.royalBlue);
  crestBack.rotation.x = Math.PI * 0.5;
  const crestFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(crestTex ? { map: crestTex, emissiveMap: crestTex } : {}),
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.32,
    transparent: true,
    roughness: 0.26,
    metalness: 0.3,
  }));
  const crestFront = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.12, 32)), crestFaceMat);
  crestFront.position.z = 0.095;
  const crestSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24, 1.35, 6)), mats.iceCrystal);
  crestSpire.position.y = 1.85;
  const crestCrownGold = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.28, 0)), mats.goldTrim);
  crestCrownGold.position.y = 2.55;
  crestPivot.add(crestFrame, crestBack, crestFront, crestSpire, crestCrownGold);

  // 报到碑激活时在圣阿斯拉校徽周围绽放的双层旋转魔法光环！
  const crestMagicRingA = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.62, 0.055, 8, 40)),
    tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }))
  );
  const crestMagicRingB = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(2.05, 0.035, 8, 6)),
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
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const crestHalo = new THREE.Sprite(crestHaloMat);
  crestHalo.scale.set(4.6, 4.6, 1);
  crestPivot.add(crestMagicRingA, crestMagicRingB, crestHalo);
  gateGroup.add(crestPivot);

  // 半敞开的左右哥特锻铁大门扇（微微向内迎客 28°）
  const barGeo = tracker.geo(new THREE.CylinderGeometry(0.035, 0.035, 4.9, 6));
  const spearGeo = tracker.geo(new THREE.ConeGeometry(0.075, 0.34, 5));
  [-1, 1].forEach((side) => {
    const leaf = new THREE.Group();
    leaf.position.set(side * 2.82, 0.36, 0);
    leaf.rotation.y = side * -0.52;
    const frameH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.35, 0.12, 0.1)), mats.iron);
    frameH.position.set(-side * 1.18, 0.25, 0);
    const frameMid = frameH.clone();
    frameMid.position.y = 2.45;
    const frameTop = frameH.clone();
    frameTop.position.y = 4.95;
    leaf.add(frameH, frameMid, frameTop);

    for (let b = 0; b < 8; b++) {
      const bx = -side * (0.2 + b * 0.29);
      const bar = new THREE.Mesh(barGeo, mats.iron);
      bar.position.set(bx, 2.6, 0);
      const tip = new THREE.Mesh(spearGeo, mats.goldTrim);
      tip.position.set(bx, 5.18, 0);
      leaf.add(bar, tip);
    }
    const scrollRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.38, 0.04, 8, 18)), mats.goldTrim);
    scrollRing.position.set(-side * 1.18, 3.6, 0);
    leaf.add(scrollRing);
    gateGroup.add(leaf);
  });

  // 两侧副跨雪瓷矮墙与哥特锻铁护栏（一直延伸至 ±20m 形成宏伟学院院墙）
  const fenceBarGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 2.65, 6));
  [
    { x0: -8.0, x1: -4.4 },
    { x0: 4.4, x1: 8.0 },
    { x0: -18.2, x1: -9.2 },
    { x0: 9.2, x1: 18.2 },
  ].forEach(({ x0, x1 }) => {
    const span = x1 - x0;
    const midX = (x0 + x1) * 0.5;
    const wall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(span, 1.15, 0.58)), mats.porcelainWarm);
    wall.position.set(midX, 0.575, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(span + 0.14, 0.14, 0.72)), mats.porcelain);
    coping.position.set(midX, 1.22, 0);
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(span, 0.08, 0.08)), mats.iron);
    railTop.position.set(midX, 3.85, 0);
    const railLo = railTop.clone();
    railLo.position.y = 1.48;
    gateGroup.add(wall, coping, railTop, railLo);

    const cnt = Math.max(4, Math.floor(span / 0.42));
    for (let i = 0; i <= cnt; i++) {
      const fx = x0 + (i / cnt) * span;
      const bar = new THREE.Mesh(fenceBarGeo, mats.iron);
      bar.position.set(fx, 2.66, 0);
      const spear = new THREE.Mesh(spearGeo, mats.goldTrim);
      spear.position.set(fx, 4.08, 0);
      gateGroup.add(bar, spear);
    }
  });

  // 1.3 西雪庭主景 —— 三层雪瓷冰晶喷泉 (x = -4.8, z = -3.9) + 四季霜花奇观载体
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(-4.8, 0, -3.9);
  group.add(fountainGroup);

  // 八角雪瓷外池壁与鎏金饰边
  const poolBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.94, 2.08, 0.58, 8)), mats.porcelain);
  poolBase.position.y = 0.29;
  poolBase.castShadow = true;
  poolBase.receiveShadow = true;
  const poolRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.78, 0.17, 10, 8)), mats.porcelain);
  poolRim.rotation.x = Math.PI * 0.5;
  poolRim.rotation.z = Math.PI / 8;
  poolRim.position.y = 0.6;
  const poolGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.92, 0.045, 8, 8)), mats.goldTrim);
  poolGold.rotation.x = Math.PI * 0.5;
  poolGold.rotation.z = Math.PI / 8;
  poolGold.position.y = 0.58;
  const poolInterior = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.66, 1.66, 0.42, 16)), mats.royalBlue);
  poolInterior.position.y = 0.25;
  fountainGroup.add(poolBase, poolRim, poolGold, poolInterior);

  // 动态 GLSL 圆形喷泉水面
  const fountainWater = createCircularFountainWater(THREE, tracker, 1.64);
  fountainWater.mesh.position.y = 0.52;
  fountainGroup.add(fountainWater.mesh);

  // 三层叠水莲瓣雕花立柱与水盘
  const fPillar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.38, 2.25, 10)), mats.porcelain);
  fPillar.position.y = 1.32;
  const tier1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.98, 0.46, 0.28, 12)), mats.porcelain);
  tier1.position.y = 1.48;
  const tier1Gold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.96, 0.035, 8, 24)), mats.goldTrim);
  tier1Gold.rotation.x = Math.PI * 0.5;
  tier1Gold.position.y = 1.6;
  const tier2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.58, 0.26, 0.22, 12)), mats.porcelain);
  tier2.position.y = 2.34;
  const lotusCrystal = H.createCrystalCluster(tracker, { scale: 0.48, color: 0xbae6fd, emissive: 0x0284c7 });
  lotusCrystal.group.position.y = 2.44;
  fountainGroup.add(fPillar, tier1, tier1Gold, tier2, lotusCrystal.group);

  // 喷泉 3 层抛物线上升水流光弧（6 股对称喷泉水柱）
  const waterArcMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbbe8ff,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const waterArcs = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(Math.cos(a) * 0.16, 2.75, Math.sin(a) * 0.16),
      new THREE.Vector3(Math.cos(a) * 0.92, 3.28, Math.sin(a) * 0.92),
      new THREE.Vector3(Math.cos(a) * 1.24, 0.56, Math.sin(a) * 1.24)
    );
    const arcGeo = tracker.geo(new THREE.TubeGeometry(curve, 16, 0.032, 6, false));
    const arcMesh = new THREE.Mesh(arcGeo, waterArcMat);
    fountainGroup.add(arcMesh);
    waterArcs.push(arcMesh);
  }

  // 模式 A（凛冬漫雪结晶态）：悬于喷泉上空的旋转 3D 六角雪花结晶光环
  const frostSnowflakeRing = new THREE.Group();
  frostSnowflakeRing.position.y = 3.15;
  const snowflakeMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xdcf4ff,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hexRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.22, 0.032, 8, 6)), snowflakeMat);
  hexRing.rotation.x = Math.PI * 0.5;
  frostSnowflakeRing.add(hexRing);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.03, 1.15)), snowflakeMat);
    arm.position.set(Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62);
    arm.rotation.y = -a + Math.PI * 0.5;
    const tipGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), snowflakeMat);
    tipGem.position.set(Math.cos(a) * 1.26, 0, Math.sin(a) * 1.26);
    frostSnowflakeRing.add(arm, tipGem);
  }
  fountainGroup.add(frostSnowflakeRing);

  // 模式 B（初春冰晶彩虹喷雾态）：悬于喷泉上空的半透明 3D 彩虹弧光（5 道虹彩拱管）
  const rainbowArcGroup = new THREE.Group();
  rainbowArcGroup.position.set(0, 1.35, 0);
  const rainbowColors = [0xff6b8b, 0xffb347, 0xfef08a, 0x6ee7b7, 0x60a5fa];
  const rainbowMats = [];
  rainbowColors.forEach((hex, ri) => {
    const rm = tracker.mat(new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const tube = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(2.38 - ri * 0.11, 0.048, 8, 36, Math.PI)),
      rm
    );
    rainbowArcGroup.add(tube);
    rainbowMats.push(rm);
  });
  rainbowArcGroup.rotation.y = 0.22;
  fountainGroup.add(rainbowArcGroup);

  // 喷泉互动水雾与霜花/七彩晶雾粒子（48 粒 InstancedMesh 高效灵动渲染）
  const mistCount = 48;
  const mistGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  const mistMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const fountainParticles = new THREE.InstancedMesh(mistGeo, mistMat, mistCount);
  const fPartData = [];
  const fDummy = new THREE.Object3D();
  const fColTmp = new THREE.Color();
  const winterPalette = [0xeef6ff, 0xbae6fd, 0x7dd3fc, 0xffffff];
  const springPalette = [0xfda4af, 0xfde68a, 0x6ee7b7, 0x93c5fd, 0xd8b4fe];
  for (let i = 0; i < mistCount; i++) {
    fPartData.push({
      angle: (i / mistCount) * Math.PI * 2,
      rad: 0.25 + (i % 7) * 0.24,
      speed: 0.75 + (i % 5) * 0.22,
      phase: i * 0.43,
      heightMax: 2.8 + (i % 4) * 0.55,
    });
    fColTmp.setHex(winterPalette[i % winterPalette.length]);
    fountainParticles.setColorAt(i, fColTmp);
  }
  fountainParticles.instanceColor.needsUpdate = true;
  fountainGroup.add(fountainParticles);

  // 1.4 6 座对称冰晶魔导火炬立柱（左右对称，由报到碑按波次点亮）
  const torchPositions = [
    { x: -5.4, z: -6.15, tier: 0 },
    { x: 5.4, z: -6.15, tier: 0 },
    { x: -10.2, z: -6.15, tier: 1 },
    { x: 10.2, z: -6.15, tier: 1 },
    { x: -14.8, z: -6.15, tier: 2 },
    { x: 14.8, z: -6.15, tier: 2 },
  ];
  const torches = torchPositions.map((tp, idx) => {
    const t = buildArcaneTorchPillar(THREE, tracker, worldTex, mats, idx);
    t.group.position.set(tp.x, 0, tp.z);
    t.tier = tp.tier;
    group.add(t.group);
    return t;
  });

  // 1.5 亮点① 载体 —— 圣阿斯拉校徽魔力报到碑 (x = 4.8, z = -3.45，与喷泉形成对称黄金双景)
  const obeliskGroup = new THREE.Group();
  obeliskGroup.position.set(4.8, 0, -3.45);
  obeliskGroup.rotation.y = -0.18;
  group.add(obeliskGroup);

  const obStep1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.18, 1.32, 0.24, 8)), mats.porcelain);
  obStep1.position.y = 0.12;
  const obStep2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.86, 0.98, 0.22, 8)), mats.porcelainWarm);
  obStep2.position.y = 0.34;
  const obGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.92, 0.045, 8, 8)), mats.goldTrim);
  obGoldRing.rotation.x = Math.PI * 0.5;
  obGoldRing.position.y = 0.45;
  const obShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.62, 2.85, 8)), mats.porcelain);
  obShaft.position.y = 1.85;
  obShaft.castShadow = true;
  const obBlueBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.51, 0.54, 0.34, 8)), mats.royalBlue);
  obBlueBand.position.y = 2.65;
  const obCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.46, 0.65, 8)), mats.goldTrim);
  obCap.position.y = 3.56;
  obeliskGroup.add(obStep1, obStep2, obGoldRing, obShaft, obBlueBand, obCap);

  // 碑面发光校徽感应水晶板
  const obCrestMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(crestTex ? { map: crestTex, emissiveMap: crestTex } : {}),
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.65,
    transparent: true,
    roughness: 0.18,
  }));
  const obCrestDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.42, 24)), obCrestMat);
  obCrestDisc.position.set(0, 1.72, 0.54);
  const obCrestRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.44, 0.045, 8, 24)), mats.goldTrim);
  obCrestRim.position.set(0, 1.72, 0.52);
  obeliskGroup.add(obCrestDisc, obCrestRim);

  // 碑顶悬浮旋转魔导八面晶核 + 感应波纹环
  const obCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x1658eb),
    emissiveIntensity: 0.9,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const obCrystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.34, 0)), obCrystalMat);
  obCrystal.scale.set(0.85, 1.45, 0.85);
  obCrystal.position.y = 4.35;
  const obOrbitRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.028, 8, 28)), mats.goldTrim);
  obOrbitRing.position.y = 4.35;
  const obWaveMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const obWaveRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.85, 1.15, 32)), obWaveMat);
  obWaveRing.rotation.x = -Math.PI * 0.5;
  obWaveRing.position.y = 0.08;
  obeliskGroup.add(obCrystal, obOrbitRing, obWaveRing);

  // 报到碑晶核 -> 大门校徽的魔力传导流光弧线（按手感应瞬间绽放传导！）
  const conduitCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(4.8, 4.35, -3.45),
    new THREE.Vector3(2.8, 8.6, -5.2),
    new THREE.Vector3(0.0, 9.85, -7.46)
  );
  const conduitMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x60c5ff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const conduitBeam = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(conduitCurve, 28, 0.075, 8, false)),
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

  // 左出口 ① 王都大道牌坊标牌 (near -19.8, -1.8)
  const marketArch = new THREE.Group();
  marketArch.position.set(-19.8, 0, -1.8);
  const mPostA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 3.6, 0.32)), mats.darkWood);
  mPostA.position.set(0, 1.8, -0.75);
  const mPostB = mPostA.clone();
  mPostB.position.z = 0.75;
  const mLint = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.34, 2.2)), mats.darkWood);
  mLint.position.set(0, 3.55, 0);
  const mRoof = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 0.26, 2.5)), mats.royalRoof);
  mRoof.position.set(0, 3.85, 0);
  const mSignGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.5, 1.35)), mats.goldTrim);
  mSignGold.position.set(0.18, 3.05, 0);
  marketArch.add(mPostA, mPostB, mLint, mRoof, mSignGold);
  group.add(marketArch);

  // 左出口 ② 旧城区石灯路口 (near -19.7, 0.4)
  const bellLantern = H.createStoneLantern(tracker, { height: 2.05, color: 0x93c5fd, withLight: false });
  bellLantern.group.position.set(-19.7, 0, 0.4);
  group.add(bellLantern.group);

  // 左出口 ③ 星辰祭挂灯街口 (near -19.6, 2.65)
  const festPost = new THREE.Group();
  festPost.position.set(-19.6, 0, 2.65);
  const fPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.11, 3.4, 8)), mats.iron);
  fPole.position.y = 1.7;
  const fArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 0.07, 0.07)), mats.goldTrim);
  fArm.position.set(0.45, 3.25, 0);
  const fGlowMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfde68a }));
  [0.25, 0.65, 0.98].forEach((ox, li) => {
    const lantern = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 10, 8)), fGlowMat);
    lantern.position.set(ox, 2.95 - li * 0.08, 0);
    festPost.add(lantern);
  });
  festPost.add(fPole, fArm);
  group.add(festPost);

  // 右出口 ⑤ 哥特雪白拱门连廊入口 (x = 19.6, z = 0.2，正面朝向广场内侧 -X)
  const cloisterPortalArch = new THREE.Group();
  cloisterPortalArch.position.set(19.6, 0, 0.2);
  cloisterPortalArch.rotation.y = -Math.PI * 0.5;
  [-1.75, 1.75].forEach((cx) => {
    const col = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 4.8, 0.82)), mats.porcelain);
    col.position.set(cx, 2.4, 0);
    col.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.24, 1.02)), mats.goldTrim);
    cap.position.set(cx, 4.9, 0);
    cloisterPortalArch.add(col, cap);
  });
  const cArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.75, 0.26, 10, 24, Math.PI)), mats.porcelain);
  cArch.position.set(0, 4.8, 0);
  const cArchRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(2.55, 2.1, 4)), mats.royalRoof);
  cArchRoof.rotation.y = Math.PI * 0.25;
  cArchRoof.position.set(0, 7.15, 0);
  const cBackVoid = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(3.1, 5.2)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0x162952 }))
  );
  cBackVoid.position.set(0, 2.6, -0.35);
  cloisterPortalArch.add(cArch, cArchRoof, cBackVoid);
  group.add(cloisterPortalArch);

  // 1.7 远景建筑群 (z = -17 ~ -38) —— 圣阿斯拉学院哥特蓝瓦天际线
  const skylineGroup = new THREE.Group();
  group.add(skylineGroup);

  // 中央远景：皇家星穹大礼堂 (x = 0, z = -25)
  const audHall = new THREE.Group();
  audHall.position.set(0, 0, -25);
  const audBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(19.5, 10.5, 10)), mats.porcelainWarm);
  audBody.position.y = 5.25;
  const audPediment = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(7.2, 3.8, 4)), mats.royalRoof);
  audPediment.rotation.y = Math.PI * 0.25;
  audPediment.scale.set(1.35, 1, 0.72);
  audPediment.position.set(0, 12.1, 1.5);
  const audDomeDrum = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(4.2, 4.6, 3.2, 16)), mats.porcelain);
  audDomeDrum.position.set(0, 11.8, -1.0);
  const audDome = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(4.35, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)), mats.royalRoof);
  audDome.position.set(0, 13.1, -1.0);
  const audSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.45, 4.4, 8)), mats.goldTrim);
  audSpire.position.set(0, 19.3, -1.0);
  audHall.add(audBody, audPediment, audDomeDrum, audDome, audSpire);

  // 大礼堂立面 5 扇哥特发光高窗 + 2 座侧翼细尖塔
  for (let w = -2; w <= 2; w++) {
    const win = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.85, 5.2)), w === 0 ? mats.coolWindow : mats.warmWindow);
    win.position.set(w * 3.2, 5.6, 5.06);
    audHall.add(win);
  }
  [-9.8, 9.8].forEach((tx) => {
    const turret = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.35, 1.55, 12.6, 8)), mats.porcelain);
    turret.position.set(tx, 6.3, 2.2);
    const tRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.65, 5.2, 8)), mats.royalRoof);
    tRoof.position.set(tx, 15.1, 2.2);
    audHall.add(turret, tRoof);
  });
  skylineGroup.add(audHall);

  // 左侧远景：圣阿斯拉标志性学院主钟塔 (x = -16.5, z = -26，含发光大钟面与实时转动指针！)
  const clockTower = new THREE.Group();
  clockTower.position.set(-16.5, 0, -26);
  const ctBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 18.5, 5.6)), mats.porcelainWarm);
  ctBase.position.y = 9.25;
  const ctBelfry = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.9, 4.6, 4.9)), mats.porcelain);
  ctBelfry.position.y = 20.6;
  const ctGoldBelt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.9, 0.45, 5.9)), mats.goldTrim);
  ctGoldBelt.position.y = 18.4;
  const ctRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(3.8, 9.2, 4)), mats.royalRoof);
  ctRoof.rotation.y = Math.PI * 0.25;
  ctRoof.position.y = 27.3;
  const ctFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.55, 0)), mats.goldTrim);
  ctFinial.position.y = 32.1;

  // 大钟盘（worldTex.clockFace()）
  const dialTex = worldTex.clockFace();
  const dialMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: dialTex,
    emissiveMap: dialTex,
    emissive: new THREE.Color(0xfff0c4),
    emissiveIntensity: 0.65,
    roughness: 0.25,
  }));
  const dialDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.15, 28)), dialMat);
  dialDisc.position.set(0, 15.4, 2.86);
  const dialRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.2, 0.16, 10, 28)), mats.goldTrim);
  dialRim.position.set(0, 15.4, 2.84);

  // 实时转动 3D 时针与分针
  const hourHandPivot = new THREE.Group();
  hourHandPivot.position.set(0, 15.4, 2.94);
  const hourHand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 1.18, 0.06)), mats.iron);
  hourHand.position.y = 0.52;
  hourHandPivot.add(hourHand);

  const minHandPivot = new THREE.Group();
  minHandPivot.position.set(0, 15.4, 2.98);
  const minHand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, 1.68, 0.06)), mats.iron);
  minHand.position.y = 0.76;
  minHandPivot.add(minHand);

  clockTower.add(ctBase, ctBelfry, ctGoldBelt, ctRoof, ctFinial, dialDisc, dialRim, hourHandPivot, minHandPivot);
  skylineGroup.add(clockTower);

  // 右侧远景：教学回廊长翼与尖顶群 (x = 17.5, z = -22)
  const eastWing = new THREE.Group();
  eastWing.position.set(17.5, 0, -22);
  const ewWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(16, 8.2, 6.2)), mats.porcelainWarm);
  ewWall.position.y = 4.1;
  const ewRoof = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.1, 4.8, 16.6, 3)), mats.royalRoof);
  ewRoof.rotation.z = Math.PI * 0.5;
  ewRoof.position.y = 10.2;
  eastWing.add(ewWall, ewRoof);
  for (let i = -3; i <= 3; i++) {
    const ewWin = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.3, 3.2)), mats.warmWindow);
    ewWin.position.set(i * 2.1, 4.6, 3.16);
    eastWing.add(ewWin);
  }
  const ewSpireBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.4, 1.6, 12.4, 8)), mats.porcelain);
  ewSpireBase.position.set(6.8, 6.2, -0.5);
  const ewSpireCone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.8, 5.8, 8)), mats.royalRoof);
  ewSpireCone.position.set(6.8, 15.2, -0.5);
  eastWing.add(ewSpireBase, ewSpireCone);
  skylineGroup.add(eastWing);

  // 远景雪岭山峰剪影 (z = -38 ~ -46)
  const mountainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xaec6e8,
    roughness: 0.92,
    flatShading: true,
  }));
  const peakSpecs = [
    [-34, 8.5, -42, 16, 17],
    [-19, 10.5, -45, 19, 21],
    [-3, 9.0, -47, 17, 18],
    [14, 11.2, -45, 20, 22],
    [32, 9.4, -42, 17, 19],
  ];
  peakSpecs.forEach(([px, py, pz, pr, ph]) => {
    const peak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(pr, ph, 6)), mountainMat);
    peak.position.set(px, py - 1.5, pz);
    const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(pr * 0.42, ph * 0.36, 6)), mats.snowDrift);
    cap.position.set(px, py + ph * 0.32 - 1.5, pz);
    skylineGroup.add(peak, cap);
  });

  // ==========================================================================
  // 【阶段 2：再精细化】公告亭红榜、飘动挂旗、雪松红枫树阵、铸铁灯、雪堆与长椅
  // ==========================================================================

  // 2.1 正门新生录取红榜与课程告示亭 (x = -10.4, z = -3.35)
  const noticeKiosk = new THREE.Group();
  noticeKiosk.position.set(-10.4, 0, -3.35);
  noticeKiosk.rotation.y = 0.18;
  group.add(noticeKiosk);

  [-1.22, 1.22].forEach((kx) => {
    const kPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 3.05, 0.18)), mats.darkWood);
    kPost.position.set(kx, 1.52, 0);
    kPost.castShadow = true;
    const kBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.32, 0.36)), mats.porcelain);
    kBase.position.set(kx, 0.16, 0);
    noticeKiosk.add(kPost, kBase);
  });
  const kBoardBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 1.88, 0.16)), mats.darkWood);
  kBoardBack.position.set(0, 1.72, 0);
  const kBoardMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(noticeBoardTex ? { map: noticeBoardTex } : {}),
    roughness: 0.62,
  }));
  const kBoardFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.22, 1.74)), kBoardMat);
  kBoardFace.position.set(0, 1.72, 0.09);
  const kRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(2.05, 0.85, 4)), mats.royalRoof);
  kRoof.rotation.y = Math.PI * 0.25;
  kRoof.scale.set(1.22, 1, 0.68);
  kRoof.position.set(0, 3.35, 0);
  const kRoofSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.75, 0.1, 1.05)), mats.snowDrift);
  kRoofSnow.position.set(0, 3.02, 0.22);
  kRoofSnow.rotation.x = 0.25;

  // 告示亭顶暖光灯笼（翻阅红榜时欢快亮跳）
  const kioskLampMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff7dc,
    emissive: new THREE.Color(0xffbe55),
    emissiveIntensity: 1.65,
    roughness: 0.16,
  }));
  const kioskLamp = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.16, 10, 8)), kioskLampMat);
  kioskLamp.position.set(0, 2.78, 0.42);
  const kioskHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffcf70,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const kioskHalo = new THREE.Sprite(kioskHaloMat);
  kioskHalo.position.set(0, 2.78, 0.42);
  kioskHalo.scale.set(1.6, 1.6, 1);
  noticeKiosk.add(kBoardBack, kBoardFace, kRoof, kRoofSnow, kioskLamp, kioskHalo);

  // 2.2 皇家蓝金学院仪典飘旗（CanvasTexture ④，以顶部金杆为真实铰链随风摆动）
  const animatedBanners = [];
  if (bannerTex) {
    const bannerMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: bannerTex,
      transparent: true,
      side: THREE.DoubleSide,
      roughness: 0.65,
    }));
    const bannerGeo = tracker.geo(new THREE.PlaneGeometry(0.96, 2.35, 4, 10));
    const bannerPlacements = [
      { x: -3.65, y: 4.55, z: -6.72, ry: 0 },
      { x: 3.65, y: 4.55, z: -6.72, ry: 0 },
      { x: -8.6, y: 3.55, z: -6.88, ry: 0 },
      { x: 8.6, y: 3.55, z: -6.88, ry: 0 },
      { x: 18.85, y: 3.6, z: -1.45, ry: -Math.PI * 0.5 },
      { x: 18.85, y: 3.6, z: 1.85, ry: -Math.PI * 0.5 },
    ];
    bannerPlacements.forEach((bp, bi) => {
      const pivot = new THREE.Group();
      pivot.position.set(bp.x, bp.y + 1.18, bp.z);
      pivot.rotation.y = bp.ry;
      const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.035, 1.18, 8)), mats.goldTrim);
      rod.rotation.z = Math.PI * 0.5;
      const hinge = new THREE.Group();
      const mesh = new THREE.Mesh(bannerGeo, bannerMat);
      mesh.position.set(0, -1.18, 0);
      hinge.add(mesh);
      pivot.add(rod, hinge);
      group.add(pivot);
      animatedBanners.push({ hinge, phase: bi * 1.15 });
    });
  }

  // 2.3 苍翠雪松、冰蓝霜枫、绯红枫树阵（三层错落）
  const trees = [];
  const treeSpecs = [
    { style: 'snowPine', x: -16.8, z: -7.2, scale: 1.18, seed: 11 },
    { style: 'mapleBlue', x: -13.2, z: -5.4, scale: 0.92, seed: 23 },
    { style: 'snowPine', x: -19.2, z: -4.8, scale: 1.02, seed: 31 },
    { style: 'mapleRed', x: -12.6, z: -11.4, scale: 1.1, seed: 47 },
    { style: 'snowPine', x: -6.6, z: -12.6, scale: 1.24, seed: 53 },
    { style: 'snowPine', x: 6.8, z: -12.8, scale: 1.26, seed: 61 },
    { style: 'mapleRed', x: 12.8, z: -11.2, scale: 1.08, seed: 73 },
    { style: 'mapleBlue', x: 13.4, z: -5.4, scale: 0.94, seed: 83 },
    { style: 'snowPine', x: 16.9, z: -7.4, scale: 1.16, seed: 97 },
    { style: 'snowPine', x: 16.4, z: 3.1, scale: 0.86, seed: 109 },
    { style: 'mapleBlue', x: -15.4, z: 3.85, scale: 0.78, seed: 127 },
    { style: 'snowPine', x: 21.2, z: -4.6, scale: 1.12, seed: 139 },
  ];
  treeSpecs.forEach((ts) => {
    const tr = H.createStylizedTree(tracker, { style: ts.style, scale: ts.scale, seed: ts.seed });
    tr.group.position.set(ts.x, 0, ts.z);
    group.add(tr.group);
    trees.push(tr);
  });

  // 2.4 欧洲铸铁双头路灯（前景两根各向外移 2.85m 至 ±6.05，彻底让出左侧冰晶喷泉与右侧报到碑正面视野！）
  const lamps = [];
  const lampSpecs = [
    { x: -6.05, z: 2.85, dh: true },
    { x: 6.05, z: 2.85, dh: true },
    { x: -13.6, z: -2.2, dh: true },
    { x: 13.6, z: -2.2, dh: true },
    { x: -15.2, z: 2.6, dh: false },
    { x: 15.8, z: -3.2, dh: false },
  ];
  lampSpecs.forEach((ls) => {
    const lp = H.createWroughtIronLamp(tracker, {
      height: ls.dh ? 4.35 : 3.85,
      doubleHead: ls.dh,
      color: 0xffcf7d,
      withLight: false,
    });
    lp.group.position.set(ls.x, 0, ls.z);
    group.add(lp.group);
    lamps.push(lp);
  });

  // 2.5 雪覆雕花长椅、狮鹫观测石栏与圆润积雪堆
  const benchPositions = [
    { x: 13.4, z: 2.25, ry: Math.PI - 0.18 },
    { x: -13.4, z: 2.25, ry: Math.PI + 0.18 },
  ];
  benchPositions.forEach((bp) => {
    const b = H.createWoodenBench(tracker, { scale: 1.05 });
    b.position.set(bp.x, 0, bp.z);
    b.rotation.y = bp.ry;
    // 椅背轻覆积雪条
    const bSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.08, 0.14)), mats.snowDrift);
    bSnow.position.set(0, 1.06, -0.32);
    b.add(bSnow);
    group.add(b);
  });

  // 右侧狮鹫观景铭牌石墩 (x = 9.6, z = -3.35，对应微交互④)
  const griffinPlaque = new THREE.Group();
  griffinPlaque.position.set(9.6, 0, -3.35);
  const gpBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.56, 0.92, 8)), mats.porcelain);
  gpBase.position.y = 0.46;
  const gpTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.12, 0.62)), mats.goldTrim);
  gpTop.position.set(0, 0.96, 0.05);
  gpTop.rotation.x = 0.34;
  const gpTablet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.08, 0.52)), mats.royalBlue);
  gpTablet.position.set(0, 1.0, 0.06);
  gpTablet.rotation.x = 0.34;
  griffinPlaque.add(gpBase, gpTop, gpTablet);
  group.add(griffinPlaque);

  // 前景两侧低矮雪瓷花柱与自然蓬松雪堆（压角构图，完全不遮挡视线）
  const snowMoundGeo = tracker.geo(new THREE.SphereGeometry(1, 14, 10));
  const moundSpecs = [
    [-16.4, -3.8, 2.2, 0.48, 1.5],
    [-11.8, -5.8, 2.4, 0.56, 1.7],
    [-7.6, -5.8, 1.9, 0.42, 1.4],
    [7.8, -5.8, 2.1, 0.46, 1.5],
    [12.4, -5.6, 2.3, 0.52, 1.6],
    [16.8, -4.4, 2.0, 0.45, 1.4],
    [-11.4, 4.15, 2.5, 0.42, 1.3],
    [11.4, 4.15, 2.5, 0.42, 1.3],
  ];
  moundSpecs.forEach(([mx, mz, sx, sy, sz]) => {
    const mound = new THREE.Mesh(snowMoundGeo, mats.snowDrift);
    mound.scale.set(sx, sy, sz);
    mound.position.set(mx, sy * 0.28, mz);
    mound.receiveShadow = true;
    group.add(mound);
  });

  // 前景雪瓷栏杆矮柱（x = ±6.8, ±12.8, z = 4.25）
  [-12.8, -6.8, 6.8, 12.8].forEach((px) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 1.12, 0.46)), mats.porcelain);
    post.position.set(px, 0.56, 4.25);
    const orb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.24, 12, 10)), mats.porcelain);
    orb.position.set(px, 1.32, 4.25);
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.035, 8, 16)), mats.goldTrim);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(px, 1.14, 4.25);
    group.add(post, orb, ring);
  });

  // ==========================================================================
  // 【阶段 3：高质量化】分层 PBR 点光（严格 5 盏）、体积丁达尔光柱、霜尘粒子系统
  // ==========================================================================

  // 3.1 严格控制 5 盏高质分层点光（冷雪蓝与暖灯金的电影级对比）
  const gateCrestLight = new THREE.PointLight(0x60a5fa, 1.8, 22, 1.5);
  gateCrestLight.position.set(0, 8.8, -6.2);
  const fountainLight = new THREE.PointLight(0x7dd3fc, 1.9, 14, 1.6);
  fountainLight.position.set(-4.8, 2.6, -3.5);
  const obeliskLight = new THREE.PointLight(0x38bdf8, 1.6, 13, 1.6);
  obeliskLight.position.set(4.8, 3.8, -3.1);
  const noticeLampLight = new THREE.PointLight(0xffc978, 2.2, 14, 1.6);
  noticeLampLight.position.set(-10.2, 3.0, -2.5);
  const cloisterLampLight = new THREE.PointLight(0xffcf82, 2.1, 16, 1.6);
  cloisterLampLight.position.set(17.2, 4.2, 0.4);
  group.add(gateCrestLight, fountainLight, obeliskLight, noticeLampLight, cloisterLampLight);

  // 3.2 3 道斜射体积丁达尔光柱（晨曦暖金 -> 黄昏琥珀 -> 星夜月蓝）
  const shafts = [
    { x: -6.2, y: 7.4, z: -5.8, rz: -0.28, rx: 0.24, topR: 0.9, botR: 3.1, h: 16.5 },
    { x: 0.6, y: 8.2, z: -6.2, rz: -0.24, rx: 0.26, topR: 1.15, botR: 3.6, h: 17.5 },
    { x: 7.4, y: 7.2, z: -5.6, rz: -0.26, rx: 0.24, topR: 0.85, botR: 2.9, h: 16.0 },
  ].map((s) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: s.topR,
      botR: s.botR,
      height: s.h,
      color: 0xfff0d0,
      opacity: 0.22,
    });
    sh.mesh.position.set(s.x, s.y, s.z);
    sh.mesh.rotation.set(s.rx, 0, s.rz);
    group.add(sh.mesh);
    return sh;
  });

  // 3.3 柔光霜尘/微雪空气粒子（110 枚，独立于全局天气系统营造空间景深）
  const snowAirCount = 110;
  const snowAirGeo = tracker.geo(new THREE.PlaneGeometry(0.18, 0.18));
  const snowAirMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.leafSprite('snow'),
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.72,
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
      scale: 0.55 + Math.random() * 0.9,
    });
  }
  group.add(snowAirMesh);

  // 3.4 狮鹫石像抖落积雪爆发粒子池（84 粒 3D 蓬松雪尘，由微交互④激发！）
  const griffinSnowCount = 84;
  const gSnowGeo = tracker.geo(new THREE.IcosahedronGeometry(0.11, 0));
  const gSnowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf4faff,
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

  // ==========================================================================
  // 【阶段 4：创意化】5 个微交互 + 2 项惊艳 3D 动态奇观状态机与地板符印
  // ==========================================================================

  // 动态交互状态机
  const fx = {
    // 亮点①：校徽魔力报到碑状态
    ceremonyActive: false,
    ceremonyTimer: 0,
    crestRingAlpha: 0,
    obWaveProg: 1.5,

    // 亮点②：雪庭喷泉四季霜花切换状态（0 = 凛冬结晶态, 1 = 初春彩虹态）
    fountainModeSpring: false,
    fountainBlend: 0,
    fountainPulse: 0,

    // 微交互③：新生录取红榜翻阅计数与灯笼跳动
    noticeIdx: 0,
    kioskLampJump: 0,

    // 微交互④：狮鹫抖雪动画与积雪恢复进度
    griffinShakeTimer: 0,
    griffinSnowCover: 1.0,
    griffinEyeGlow: 0.45,
    griffinParticlesActive: false,

    // 微交互⑤：长椅小憩语录计数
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

  function applyFountainPalette(isSpring) {
    const pal = isSpring ? springPalette : winterPalette;
    for (let i = 0; i < mistCount; i++) {
      fColTmp.setHex(pal[i % pal.length]);
      fountainParticles.setColorAt(i, fColTmp);
    }
    fountainParticles.instanceColor.needsUpdate = true;
  }

  const noticeLore = [
    '【新生录取红榜】希尔维亚·维斯特利亚 —— 水/冰双系特招录用，请持校徽至右侧魔力报到碑感应入籍！',
    '【炽焰分院捷报】夏洛特·洛兰以近乎满分的火焰掌控力位列榜首，附注：“实战课可免修基础吟唱。”',
    '【冰系教室公告】艾诺导师亲笔：“冰系静室仅有八个座位，怕冷或魔力回路不稳者慎选。”',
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
      label: '圣阿斯拉校徽魔力报到碑',
      prompt: '按 [E] 按手感应 · 圣阿斯拉校徽魔力报到碑',
      x: 4.8,
      z: -1.6,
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
          pulse({ color: 0x1658eb, intensity: 7.0, x: 0, y: 5, z: -5 });
          msg('✦ 魔力感应成功！圣阿斯拉校徽焕发冰蓝光环，大门六座魔导火炬正依次燃起皇家欢迎礼焰！', 4400);
        } else {
          fx.ceremonyTimer = 0;
          torches.forEach((t) => { t.targetLit = 0.14; });
          sfx('crystal');
          pulse({ color: 0x7dd3fc, intensity: 3.4, x: 4.8, y: 3.8, z: -3.2 });
          msg('报到碑的冰蓝魔力缓缓收敛，雪庭六座火炬归于静谧守望态。', 3200);
        }
      },
    },
    {
      id: 'frost_fountain_cycle',
      label: '雪庭喷泉四季霜花切换',
      prompt: '按 [E] 轻触雪瓷栏杆 · 切换喷泉四季霜花奇观',
      x: -4.8,
      z: -1.55,
      radius: 2.05,
      onInteract(api) {
        const sfx = api.playSfx || playSfx;
        const pulse = api.triggerAtmospherePulse || triggerAtmospherePulse;
        const msg = api.notify || notify;
        fx.fountainModeSpring = !fx.fountainModeSpring;
        fx.fountainPulse = 1.0;
        applyFountainPalette(fx.fountainModeSpring);
        if (fx.fountainModeSpring) {
          sfx('crystal');
          pulse({ color: 0xfde68a, intensity: 5.2, x: -4.8, y: 3.2, z: -3.8 });
          msg('✦ 初春冰晶彩虹喷雾态！水雾在光晕中折射出悬空 3D 彩虹弧光与七彩晶雾！', 4200);
        } else {
          sfx('water');
          pulse({ color: 0x7dd3fc, intensity: 4.8, x: -4.8, y: 3.0, z: -3.8 });
          msg('❄ 凛冬漫雪结晶态！喷泉凝起旋转六角冰晶雪花光环，寒雾化作漫天晶雪！', 4000);
        }
      },
    },
    {
      id: 'admission_notice_board',
      label: '正门新生录取红榜与课程告示',
      prompt: '按 [E] 翻阅 · 新生录取红榜与课程告示',
      x: -10.4,
      z: -1.6,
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
        fx.griffinEyeGlow = 3.2;
        spawnGriffinSnowBurst();
        pulse({ color: 0xe5c16b, intensity: 4.5, x: 0, y: 8.5, z: -7.2 });
        msg('双塔雪瓷狮鹫微微振翅，厚积雪化作漫天雪尘缓缓飘落，香槟金眼瞳闪耀一瞬微光！', 4200);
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
        pulse({ color: 0xffe0a8, intensity: 2.8, x: 13.4, y: 2.2, z: 1.2 });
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

  // 2 位原著学院角色彩蛋 NPC（位置宽裕，绝不与出口或交互点重叠）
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

  function update(dt, elapsed, env = {}) {
    const sunF = env.sunFactor ?? 1;
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor ?? 0;
    const rain = env.rainIntensity ?? 0;
    const fog = env.fogDensity ?? 0;
    const wind = env.windStrength ?? 0.22;
    const flash = env.lightningFlash ?? 0;
    const px = env.playerX ?? 0;
    const pz = env.playerZ ?? 0;

    // 1. 地面雨雪湿润反光与雷电冰晶高光
    mats.groundCobble.roughness = THREE.MathUtils.lerp(0.56, 0.16, rain);
    mats.iceCrystal.emissiveIntensity = 0.45 + nightF * 0.48 + flash * 2.6;
    mats.porcelain.emissiveIntensity = 0.03 + flash * 0.55;

    // 2. 远景学院主钟塔指针转动与建筑暖窗昼夜渐亮
    minHandPivot.rotation.z = -elapsed * 0.18;
    hourHandPivot.rotation.z = -elapsed * 0.015 - 0.6;
    const winWarmLvl = 0.25 + duskF * 0.95 + nightF * 1.45 + fog * 0.35;
    mats.warmWindow.emissiveIntensity = winWarmLvl;
    mats.coolWindow.emissiveIntensity = 0.38 + nightF * 0.85 + flash * 1.4;
    dialMat.emissiveIntensity = 0.35 + duskF * 0.55 + nightF * 0.95;

    // 3. 体积丁达尔光柱昼夜色温切换
    const shaftColor = duskF > 0.42 ? 0xffb870 : nightF > 0.48 ? 0x8cc8ff : 0xfff0d0;
    const shaftOp = 0.13 + sunF * 0.12 + duskF * 0.13 + nightF * 0.07 + fog * 0.06 + flash * 0.22;
    for (const sh of shafts) {
      sh.setState(shaftColor, shaftOp, elapsed);
    }

    // 4. 树阵、铸铁灯、石灯与地面符印更新
    for (const tr of trees) tr.update(elapsed, env);
    for (const lp of lamps) lp.update(elapsed, env);
    bellLantern.update(elapsed, env);
    for (const mk of portalMarkers) mk.update(elapsed);
    for (const mk of interactMarkers) mk.update(elapsed);

    // 5. 学院仪典挂旗以顶部金杆为铰链随风波动
    const swayAmp = 0.05 + wind * 0.24;
    for (const bn of animatedBanners) {
      bn.hinge.rotation.x = Math.sin(elapsed * (2.3 + wind * 3.0) + bn.phase) * swayAmp;
    }

    // 6. 【亮点①】魔力报到碑波次点火 + 校徽旋转魔法光环 + 玩家靠近感应呼吸
    const distObelisk = Math.hypot(px - 4.8, pz + 3.45);
    const nearObBoost = distObelisk < 4.8 ? (1 - distObelisk / 4.8) * 0.75 : 0;
    obCrystal.position.y = 4.35 + Math.sin(elapsed * 2.6) * 0.12;
    obCrystal.rotation.y += dt * (fx.ceremonyActive ? 3.2 : 0.9 + nearObBoost * 1.4);
    obOrbitRing.rotation.x = Math.PI * 0.35 + Math.sin(elapsed * 1.4) * 0.2;
    obOrbitRing.rotation.y -= dt * (fx.ceremonyActive ? 2.4 : 0.7);
    obCrystalMat.emissiveIntensity = 0.75 + nearObBoost * 1.1 + (fx.ceremonyActive ? 1.5 : 0) + flash * 1.4;
    obCrestMat.emissiveIntensity = 0.45 + nearObBoost * 0.9 + (fx.ceremonyActive ? 1.1 : 0);

    if (fx.obWaveProg < 1.2) {
      fx.obWaveProg += dt * 1.15;
      const wScale = 0.8 + fx.obWaveProg * 5.2;
      obWaveRing.scale.setScalar(wScale);
      obWaveMat.opacity = Math.max(0, (1 - fx.obWaveProg / 1.2) * 0.85);
      conduitMat.opacity = fx.ceremonyActive
        ? Math.sin(Math.min(1, fx.obWaveProg / 1.1) * Math.PI) * 0.88
        : 0;
    } else {
      obWaveMat.opacity = 0;
      conduitMat.opacity = fx.ceremonyActive ? 0.12 + 0.06 * Math.sin(elapsed * 4.5) : 0;
    }

    if (fx.ceremonyActive) {
      fx.ceremonyTimer += dt;
      // 按 tier (0 -> 1 -> 2) 每隔 0.22s 波次点亮 6 座冰晶火炬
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
    crestMagicRingA.material.opacity = fx.crestRingAlpha * (0.72 + 0.18 * Math.sin(elapsed * 5.2));
    crestMagicRingB.material.opacity = fx.crestRingAlpha * (0.64 + 0.2 * Math.cos(elapsed * 4.4));
    crestFaceMat.emissiveIntensity = 0.28 + fx.crestRingAlpha * 1.25 + nightF * 0.35 + flash * 1.2;
    crestHaloMat.opacity = 0.18 + fx.crestRingAlpha * 0.62 + nightF * 0.22;
    gateCrestLight.intensity = 1.5 + fx.crestRingAlpha * 3.6 + nightF * 1.1;
    obeliskLight.intensity = 1.3 + nearObBoost * 1.4 + (fx.ceremonyActive ? 2.1 : 0) + nightF * 0.7;

    // 7. 【亮点②】雪庭喷泉四季霜花切换与粒子联动
    const springTarget = fx.fountainModeSpring ? 1.0 : 0.0;
    fx.fountainBlend += (springTarget - fx.fountainBlend) * (1 - Math.exp(-dt * 3.4));
    fx.fountainPulse = Math.max(0, fx.fountainPulse - dt * 1.6);

    fountainWater.mat.uniforms.uTime.value = elapsed;
    fountainWater.mat.uniforms.uModeSpring.value = fx.fountainBlend;
    fountainWater.mat.uniforms.uRain.value = rain;
    fountainWater.mat.uniforms.uPulse.value = fx.fountainPulse;

    // 凛冬模式旋转六角雪花光环 vs 初春模式 3D 彩虹弧光平滑过渡
    frostSnowflakeRing.rotation.y = elapsed * 0.65;
    frostSnowflakeRing.position.y = 3.12 + Math.sin(elapsed * 2.0) * 0.08;
    snowflakeMat.opacity = (1 - fx.fountainBlend) * (0.72 + 0.18 * Math.sin(elapsed * 3.2));
    frostSnowflakeRing.visible = snowflakeMat.opacity > 0.02;

    rainbowArcGroup.visible = fx.fountainBlend > 0.02;
    rainbowMats.forEach((rm, ri) => {
      rm.opacity = fx.fountainBlend * (0.42 + 0.1 * Math.sin(elapsed * 2.6 + ri * 0.7));
    });
    waterArcMat.color.setHex(fx.fountainBlend > 0.5 ? 0xdff8ff : 0xbae6fd);
    waterArcMat.opacity = 0.52 + 0.12 * Math.sin(elapsed * 4.5);

    // 喷泉点光色温随模式柔和切换
    tmpColor.setHex(0x7dd3fc).lerp(springLightCol, fx.fountainBlend * 0.65);
    fountainLight.color.copy(tmpColor);
    fountainLight.intensity = 1.65 + fx.fountainPulse * 2.2 + nightF * 0.9;

    // 喷泉霜花/七彩晶雾粒子环绕上升
    const windDrift = wind * 0.42;
    for (let i = 0; i < mistCount; i++) {
      const d = fPartData[i];
      const cyc = (elapsed * d.speed * 0.42 + d.phase) % 1.0;
      const a = d.angle + elapsed * (fx.fountainModeSpring ? 0.85 : 0.48);
      const rad = d.rad + cyc * (fx.fountainModeSpring ? 1.05 : 0.72);
      fDummy.position.set(
        Math.cos(a) * rad + cyc * windDrift,
        0.72 + Math.sin(cyc * Math.PI) * d.heightMax,
        Math.sin(a) * rad
      );
      fDummy.rotation.set(elapsed * 2 + d.phase, elapsed * 1.7, d.phase);
      const sc = Math.sin(cyc * Math.PI) * (fx.fountainModeSpring ? 1.15 : 0.92);
      fDummy.scale.setScalar(Math.max(0.05, sc));
      fDummy.updateMatrix();
      fountainParticles.setMatrixAt(i, fDummy.matrix);
    }
    fountainParticles.instanceMatrix.needsUpdate = true;

    // 8. 【微交互③】公告亭顶灯暖光跳动
    fx.kioskLampJump = Math.max(0, fx.kioskLampJump - dt * 1.9);
    const jumpScale = 1 + Math.sin(fx.kioskLampJump * Math.PI * 3) * 0.25 * fx.kioskLampJump;
    kioskLamp.scale.setScalar(jumpScale);
    const warmBase = 0.55 + duskF * 0.75 + nightF * 1.15 + fog * 0.35;
    kioskLampMat.emissiveIntensity = warmBase * 1.6 + fx.kioskLampJump * 2.2;
    kioskHaloMat.opacity = Math.min(0.95, warmBase * 0.48 + fx.kioskLampJump * 0.35);
    noticeLampLight.intensity = warmBase * 2.2 + fx.kioskLampJump * 2.4;
    cloisterLampLight.intensity = warmBase * 2.1;

    // 9. 【微交互④】狮鹫石像抖雪震颤、眼瞳微光与缓慢复雪 + 84 粒 3D 雪尘坠落
    if (fx.griffinShakeTimer > 0) {
      fx.griffinShakeTimer = Math.max(0, fx.griffinShakeTimer - dt);
    }
    fx.griffinSnowCover = Math.min(1.0, fx.griffinSnowCover + dt * 0.065);
    fx.griffinEyeGlow += (0.45 + nightF * 0.65 - fx.griffinEyeGlow) * (1 - Math.exp(-dt * 1.8));

    griffins.forEach((gr, gi) => {
      const sh = fx.griffinShakeTimer > 0 ? Math.sin(elapsed * 38 + gi) * 0.055 * fx.griffinShakeTimer : 0;
      gr.body.rotation.z = sh;
      gr.wings.forEach((w) => {
        const flap = fx.griffinShakeTimer > 0 ? Math.sin(fx.griffinShakeTimer * Math.PI * 4) * 0.24 : 0;
        w.group.rotation.z = -w.side * flap;
      });
      gr.snowCaps.scale.set(
        0.55 + fx.griffinSnowCover * 0.45,
        Math.max(0.05, fx.griffinSnowCover),
        0.55 + fx.griffinSnowCover * 0.45
      );
      gr.snowCaps.visible = fx.griffinSnowCover > 0.09;
      gr.eyeMat.emissiveIntensity = fx.griffinEyeGlow + flash * 1.8;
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
      gSnowMat.opacity = Math.min(0.92, maxRatio * 1.15);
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
})(window);
