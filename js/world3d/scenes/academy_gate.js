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

export const SCENE_META = {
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

/** 共享雪瓷狮鹫高精雕塑几何套件（4 尊雕像共用同一批精雕网格，零重复构建开销） */
function createGriffinGeoPack(THREE, tracker) {
  // 1. 阶梯雕花八角基座（LatheGeometry 8 边形精准倒角线脚）
  const plinthProfile = [
    new THREE.Vector2(0.84, 0.0),
    new THREE.Vector2(0.84, 0.11),
    new THREE.Vector2(0.76, 0.16),
    new THREE.Vector2(0.68, 0.19),
    new THREE.Vector2(0.68, 0.34),
    new THREE.Vector2(0.76, 0.38),
    new THREE.Vector2(0.78, 0.44),
    new THREE.Vector2(0.70, 0.48),
    new THREE.Vector2(0.002, 0.48),
  ];
  const plinthGeo = tracker.geo(new THREE.LatheGeometry(plinthProfile, 8));
  const plinthBlueBandGeo = tracker.geo(new THREE.CylinderGeometry(0.696, 0.696, 0.135, 8));
  const plinthGoldLoGeo = tracker.geo(new THREE.CylinderGeometry(0.755, 0.725, 0.036, 8));
  const plinthGoldHiGeo = tracker.geo(new THREE.CylinderGeometry(0.785, 0.755, 0.042, 8));
  const plinthEmblemGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));

  // 2. 蹲坐雄狮流畅肌肉躯干（LatheGeometry 宽胸收腰丰臀轮廓）
  const torsoProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.06),
    new THREE.Vector2(0.39, 0.20),
    new THREE.Vector2(0.35, 0.35),
    new THREE.Vector2(0.27, 0.49),
    new THREE.Vector2(0.34, 0.66),
    new THREE.Vector2(0.43, 0.84),
    new THREE.Vector2(0.38, 0.98),
    new THREE.Vector2(0.23, 1.08),
    new THREE.Vector2(0.002, 1.12),
  ];
  const torsoGeo = tracker.geo(new THREE.LatheGeometry(torsoProfile, 16));

  // 蹲踞强健后股大腿肌肉（ExtrudeGeometry 泪滴肌肉块 + 倒角）
  const thighShape = new THREE.Shape();
  thighShape.moveTo(-0.22, -0.22);
  thighShape.quadraticCurveTo(-0.34, 0.04, -0.18, 0.28);
  thighShape.quadraticCurveTo(0.06, 0.38, 0.24, 0.14);
  thighShape.quadraticCurveTo(0.30, -0.10, 0.10, -0.24);
  thighShape.quadraticCurveTo(-0.08, -0.30, -0.22, -0.22);
  thighShape.closePath();
  const thighGeo = tracker.geo(new THREE.ExtrudeGeometry(thighShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.085,
    bevelSize: 0.065,
    bevelSegments: 3,
    curveSegments: 14,
  }));
  thighGeo.translate(0, 0, -0.06);

  // 后肢弯踝（TubeGeometry）
  const hockCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.65, -0.32),
    new THREE.Vector3(0, 0.56, -0.48),
    new THREE.Vector3(0, 0.50, -0.26),
    new THREE.Vector3(0, 0.49, -0.06),
  ]);
  const hockGeo = tracker.geo(new THREE.TubeGeometry(hockCurve, 12, 0.078, 8, false));

  // 3. 雄健带爪前肢（肩臂肌肉 Lathe + 弯曲前胫 Tube + 3 趾鹰狮利爪）
  const shoulderProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.095, 0.04),
    new THREE.Vector2(0.115, 0.18),
    new THREE.Vector2(0.155, 0.36),
    new THREE.Vector2(0.145, 0.48),
    new THREE.Vector2(0.002, 0.52),
  ];
  const shoulderGeo = tracker.geo(new THREE.LatheGeometry(shoulderProfile, 12));

  const forelegCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.24, 0.18),
    new THREE.Vector3(0, 0.94, 0.27),
    new THREE.Vector3(0, 0.68, 0.34),
    new THREE.Vector3(0, 0.51, 0.41),
  ]);
  const forelegGeo = tracker.geo(new THREE.TubeGeometry(forelegCurve, 12, 0.092, 10, false));

  const pawPadGeo = tracker.geo(new THREE.SphereGeometry(0.125, 10, 8));
  const toeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.03, 0.0),
    new THREE.Vector3(0, 0.055, 0.11),
    new THREE.Vector3(0, 0.015, 0.21),
  ]);
  const toeGeo = tracker.geo(new THREE.TubeGeometry(toeCurve, 8, 0.034, 6, false));
  const clawGeo = tracker.geo(new THREE.ConeGeometry(0.024, 0.095, 6));

  // 4. 优雅 S 形弧颈（TubeGeometry + 颈根丰满羽毛披领）
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.44, 0.16),
    new THREE.Vector3(0, 1.66, 0.09),
    new THREE.Vector3(0, 1.88, 0.17),
    new THREE.Vector3(0, 2.04, 0.28),
  ]);
  const neckGeo = tracker.geo(new THREE.TubeGeometry(neckCurve, 16, 0.185, 12, false));

  const neckFlareProfile = [
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.28, 0.14),
    new THREE.Vector2(0.22, 0.30),
    new THREE.Vector2(0.19, 0.42),
  ];
  const neckFlareGeo = tracker.geo(new THREE.LatheGeometry(neckFlareProfile, 12));

  // 5. 雕琢鹰首颅骨（沿 +Z 流畅收束，非单调圆球）+ 威严眉骨 + 钩状双瓣金喙 + 掠后耳羽/冠羽
  const skullProfile = [
    new THREE.Vector2(0.002, -0.24),
    new THREE.Vector2(0.16, -0.20),
    new THREE.Vector2(0.225, -0.06),
    new THREE.Vector2(0.215, 0.08),
    new THREE.Vector2(0.165, 0.19),
    new THREE.Vector2(0.105, 0.27),
    new THREE.Vector2(0.002, 0.29),
  ];
  const skullGeo = tracker.geo(new THREE.LatheGeometry(skullProfile, 14));
  skullGeo.rotateX(Math.PI * 0.5);

  const browShape = new THREE.Shape();
  browShape.moveTo(-0.02, -0.02);
  browShape.lineTo(0.16, 0.025);
  browShape.lineTo(0.12, 0.075);
  browShape.lineTo(-0.04, 0.04);
  browShape.closePath();
  const browGeo = tracker.geo(new THREE.ExtrudeGeometry(browShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  }));
  browGeo.translate(0, 0, -0.0225);

  // 猛禽钩状上喙（侧视 ExtrudeGeometry 旋转至 YZ 平面）
  const upperBeakShape = new THREE.Shape();
  upperBeakShape.moveTo(0.0, 0.065);
  upperBeakShape.quadraticCurveTo(0.16, 0.085, 0.27, -0.015);
  upperBeakShape.quadraticCurveTo(0.31, -0.08, 0.255, -0.155);
  upperBeakShape.quadraticCurveTo(0.215, -0.08, 0.145, -0.045);
  upperBeakShape.lineTo(0.0, -0.04);
  upperBeakShape.closePath();
  const upperBeakGeo = tracker.geo(new THREE.ExtrudeGeometry(upperBeakShape, {
    depth: 0.095,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 12,
  }));
  upperBeakGeo.translate(0, 0, -0.0475);
  upperBeakGeo.rotateY(-Math.PI * 0.5);

  // 内收下喙
  const lowerBeakShape = new THREE.Shape();
  lowerBeakShape.moveTo(0.0, -0.035);
  lowerBeakShape.lineTo(0.17, -0.048);
  lowerBeakShape.quadraticCurveTo(0.14, -0.098, 0.0, -0.095);
  lowerBeakShape.closePath();
  const lowerBeakGeo = tracker.geo(new THREE.ExtrudeGeometry(lowerBeakShape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  lowerBeakGeo.translate(0, 0, -0.0375);
  lowerBeakGeo.rotateY(-Math.PI * 0.5);

  // 后掠雕琢耳羽与冠羽（ExtrudeGeometry 曲面尖羽）
  const earTuftShape = new THREE.Shape();
  earTuftShape.moveTo(-0.035, 0.0);
  earTuftShape.quadraticCurveTo(-0.055, 0.16, -0.01, 0.34);
  earTuftShape.quadraticCurveTo(0.045, 0.22, 0.04, 0.0);
  earTuftShape.closePath();
  const earTuftGeo = tracker.geo(new THREE.ExtrudeGeometry(earTuftShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 8,
  }));
  earTuftGeo.translate(0, 0, -0.014);

  // 6. 纹章哥特尖盾（ExtrudeGeometry 经典 Heater Shield + 六芒星浮雕）
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(-0.27, 0.34);
  shieldShape.lineTo(0.27, 0.34);
  shieldShape.lineTo(0.27, 0.05);
  shieldShape.quadraticCurveTo(0.25, -0.22, 0.0, -0.39);
  shieldShape.quadraticCurveTo(-0.25, -0.22, -0.27, 0.05);
  shieldShape.closePath();
  const shieldRimGeo = tracker.geo(new THREE.ExtrudeGeometry(shieldShape, {
    depth: 0.065,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.028,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  shieldRimGeo.translate(0, 0, -0.0325);
  const shieldFaceGeo = tracker.geo(new THREE.ExtrudeGeometry(shieldShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 14,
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

  // 7. 分层展翼雕塑羽毛套件（主羽/次羽弯弧剑形羽 + 覆羽雕花鳞片 + 弧形翼骨）
  const primaryFeatherShape = new THREE.Shape();
  primaryFeatherShape.moveTo(-0.044, 0.0);
  primaryFeatherShape.quadraticCurveTo(-0.098, 0.34, -0.070, 0.74);
  primaryFeatherShape.quadraticCurveTo(-0.042, 0.92, 0.034, 1.0);
  primaryFeatherShape.quadraticCurveTo(0.092, 0.74, 0.074, 0.34);
  primaryFeatherShape.quadraticCurveTo(0.055, 0.12, 0.036, 0.0);
  primaryFeatherShape.closePath();
  const primaryFeatherGeo = tracker.geo(new THREE.ExtrudeGeometry(primaryFeatherShape, {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.011,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  primaryFeatherGeo.translate(0, 0, -0.017);

  const covertShape = new THREE.Shape();
  covertShape.moveTo(-0.076, 0.0);
  covertShape.quadraticCurveTo(-0.118, 0.22, -0.082, 0.43);
  covertShape.quadraticCurveTo(0.0, 0.58, 0.082, 0.43);
  covertShape.quadraticCurveTo(0.118, 0.22, 0.076, 0.0);
  covertShape.closePath();
  const covertGeo = tracker.geo(new THREE.ExtrudeGeometry(covertShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.013,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  covertGeo.translate(0, 0, -0.016);

  // 左右翼主骨骼弓臂（各一条无负缩放镜像）
  const makeWingArmGeo = (wSide) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.0, 0.0),
      new THREE.Vector3(wSide * 0.26, 0.36, -0.08),
      new THREE.Vector3(wSide * 0.54, 0.76, -0.22),
      new THREE.Vector3(wSide * 0.88, 1.04, -0.42),
    ]);
    return {
      curve,
      armGeo: tracker.geo(new THREE.TubeGeometry(curve, 16, 0.082, 10, false)),
      goldFilletGeo: tracker.geo(new THREE.TubeGeometry(curve, 14, 0.026, 6, false)),
    };
  };
  const wingArmL = makeWingArmGeo(-1);
  const wingArmR = makeWingArmGeo(1);

  // 8. 弧卷狮尾（左右微偏 2 组曲线 + 火焰状雕花尾穗）
  const makeTailGeo = (tSide) => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.74, -0.48),
      new THREE.Vector3(tSide * 0.06, 0.56, -0.74),
      new THREE.Vector3(tSide * 0.19, 0.84, -0.84),
      new THREE.Vector3(tSide * 0.25, 1.16, -0.72),
      new THREE.Vector3(tSide * 0.18, 1.32, -0.60),
    ]);
    return tracker.geo(new THREE.TubeGeometry(c, 20, 0.048, 8, false));
  };
  const tailGeoL = makeTailGeo(-1);
  const tailGeoR = makeTailGeo(1);

  const tailTuftProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.065, 0.04),
    new THREE.Vector2(0.098, 0.11),
    new THREE.Vector2(0.072, 0.19),
    new THREE.Vector2(0.028, 0.26),
    new THREE.Vector2(0.002, 0.30),
  ];
  const tailTuftGeo = tracker.geo(new THREE.LatheGeometry(tailTuftProfile, 10));

  const eyeGeo = tracker.geo(new THREE.SphereGeometry(0.046, 10, 8));
  const snowCapGeo = tracker.geo(new THREE.SphereGeometry(1, 10, 8));

  return {
    plinthGeo, plinthBlueBandGeo, plinthGoldLoGeo, plinthGoldHiGeo, plinthEmblemGeo,
    torsoGeo, thighGeo, hockGeo,
    shoulderGeo, forelegGeo, pawPadGeo, toeGeo, clawGeo,
    neckGeo, neckFlareGeo,
    skullGeo, browGeo, upperBeakGeo, lowerBeakGeo, earTuftGeo,
    shieldRimGeo, shieldFaceGeo, shieldStarGeo,
    primaryFeatherGeo, covertGeo, wingArmL, wingArmR,
    tailGeoL, tailGeoR, tailTuftGeo,
    eyeGeo, snowCapGeo,
  };
}

/** 构建高贵雄健的纹章大理石狮鹫雕像（Lathe + Extrude + Tube 精雕 + 3 层叠羽展翼 + 可抖落顶雪） */
function buildGriffinStatue(THREE, tracker, mats, side = 1, sharedGeo = null) {
  const G = sharedGeo || createGriffinGeoPack(THREE, tracker);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // 1. 阶梯雕花八角基座 + 皇家蓝金腰带 + 正面校徽菱形浮雕
  const plinth = new THREE.Mesh(G.plinthGeo, mats.porcelain);
  plinth.rotation.y = Math.PI / 8;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  const plinthBlue = new THREE.Mesh(G.plinthBlueBandGeo, mats.royalBlue);
  plinthBlue.rotation.y = Math.PI / 8;
  plinthBlue.position.y = 0.265;
  const plinthGoldLo = new THREE.Mesh(G.plinthGoldLoGeo, mats.goldTrim);
  plinthGoldLo.rotation.y = Math.PI / 8;
  plinthGoldLo.position.y = 0.175;
  const plinthGoldHi = new THREE.Mesh(G.plinthGoldHiGeo, mats.goldTrim);
  plinthGoldHi.rotation.y = Math.PI / 8;
  plinthGoldHi.position.y = 0.375;
  const plinthEmblem = new THREE.Mesh(G.plinthEmblemGeo, mats.goldTrim);
  plinthEmblem.scale.set(1.0, 1.15, 0.36);
  plinthEmblem.position.set(0, 0.265, 0.66);
  root.add(plinth, plinthBlue, plinthGoldLo, plinthGoldHi, plinthEmblem);

  // 2. 肌肉弧线流畅的蹲坐狮躯 + 胸羽披甲 + 折叠强健后股与后爪
  const torso = new THREE.Mesh(G.torsoGeo, mats.porcelain);
  torso.position.set(0, 0.66, -0.34);
  torso.rotation.x = 0.56;
  torso.scale.set(0.92, 1.0, 1.06);
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  // 胸前两层扇形雕花鹰羽披领
  for (let row = 0; row < 2; row++) {
    const count = row === 0 ? 5 : 4;
    for (let k = 0; k < count; k++) {
      const frac = (k / (count - 1)) - 0.5;
      const bib = new THREE.Mesh(G.covertGeo, mats.porcelain);
      bib.scale.set(0.68, 0.62 - row * 0.08, 0.85);
      bib.position.set(
        Math.sin(frac * 1.65) * 0.31,
        1.42 - row * 0.16 - Math.abs(frac) * 0.06,
        0.34 - Math.abs(frac) * 0.14 + row * 0.03
      );
      bib.rotation.set(Math.PI + 0.32, frac * 1.35, 0);
      body.add(bib);
    }
  }

  [-1, 1].forEach((s) => {
    const thigh = new THREE.Mesh(G.thighGeo, mats.porcelain);
    thigh.position.set(s * 0.31, 0.74, -0.22);
    thigh.rotation.set(0.18, Math.PI * 0.5, s * 0.08);
    thigh.castShadow = true;
    const hock = new THREE.Mesh(G.hockGeo, mats.porcelain);
    hock.position.set(s * 0.31, 0, 0);
    const hindPad = new THREE.Mesh(G.pawPadGeo, mats.porcelain);
    hindPad.scale.set(0.95, 0.55, 1.25);
    hindPad.position.set(s * 0.31, 0.50, -0.08);
    body.add(thigh, hock, hindPad);
    for (let t = -1; t <= 1; t++) {
      const hToe = new THREE.Mesh(G.toeGeo, mats.porcelain);
      hToe.scale.setScalar(0.82);
      hToe.position.set(s * 0.31 + t * 0.055, 0.48, -0.03);
      hToe.rotation.y = t * 0.24;
      body.add(hToe);
    }
  });

  // 3. 雄健带爪前肢 + 前爪护持的哥特尖盾（皇家蓝金校徽）
  [-1, 1].forEach((s) => {
    const shoulder = new THREE.Mesh(G.shoulderGeo, mats.porcelain);
    shoulder.position.set(s * 0.26, 0.96, 0.24);
    shoulder.rotation.set(-0.24, 0, -s * 0.12);
    shoulder.castShadow = true;

    const leg = new THREE.Mesh(G.forelegGeo, mats.porcelain);
    leg.position.set(s * 0.245, 0, 0);
    leg.castShadow = true;

    const paw = new THREE.Mesh(G.pawPadGeo, mats.porcelain);
    paw.scale.set(1.0, 0.58, 1.22);
    paw.position.set(s * 0.245, 0.51, 0.42);
    body.add(shoulder, leg, paw);

    // 三枚张开雕塑利爪（雪瓷趾节 + 鎏金弯爪尖）
    for (let t = -1; t <= 1; t++) {
      const toe = new THREE.Mesh(G.toeGeo, mats.porcelain);
      toe.position.set(s * 0.245 + t * 0.058, 0.485, 0.45);
      toe.rotation.y = t * 0.34;
      const claw = new THREE.Mesh(G.clawGeo, mats.goldTrim);
      claw.position.set(s * 0.245 + t * 0.115, 0.50, 0.65 - Math.abs(t) * 0.025);
      claw.rotation.set(Math.PI * 0.64, t * 0.34, 0);
      body.add(toe, claw);
    }
  });

  // 哥特尖盾（ExtrudeGeometry Heater Shield）
  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(0, 0.87, 0.50);
  shieldGroup.rotation.x = -0.10;
  const shieldRim = new THREE.Mesh(G.shieldRimGeo, mats.goldTrim);
  shieldRim.scale.set(1.07, 1.07, 1.0);
  const shieldFace = new THREE.Mesh(G.shieldFaceGeo, mats.royalBlue);
  shieldFace.position.z = 0.024;
  const shieldStar = new THREE.Mesh(G.shieldStarGeo, mats.goldTrim);
  shieldStar.position.set(0, 0.03, 0.056);
  shieldGroup.add(shieldRim, shieldFace, shieldStar);
  body.add(shieldGroup);

  // 4. 优雅 S 形弧颈 + 颈羽鬃领 + 猛禽雕琢鹰首 + 钩喙 + 掠后耳羽/冠羽
  const neck = new THREE.Mesh(G.neckGeo, mats.porcelain);
  neck.castShadow = true;
  const neckFlare = new THREE.Mesh(G.neckFlareGeo, mats.porcelain);
  neckFlare.position.set(0, 1.38, 0.14);
  neckFlare.rotation.x = -0.12;
  body.add(neck, neckFlare);

  // 颈背鬃羽（5 枚层叠背鬃增强皇家侧面剪影）
  for (let m = 0; m < 5; m++) {
    const mane = new THREE.Mesh(G.earTuftGeo, mats.porcelain);
    mane.scale.set(0.85, 0.82 - m * 0.06, 1.15);
    mane.position.set(0, 1.98 - m * 0.13, 0.05 - m * 0.015);
    mane.rotation.set(-1.12, 0, 0);
    body.add(mane);
  }

  // 鹰首颅骨 + 威严眉骨 + 钩状双瓣金喙
  const head = new THREE.Mesh(G.skullGeo, mats.porcelain);
  head.scale.set(0.90, 0.94, 1.06);
  head.position.set(0, 2.09, 0.30);
  head.castShadow = true;
  const upperBeak = new THREE.Mesh(G.upperBeakGeo, mats.goldTrim);
  upperBeak.position.set(0, 2.08, 0.50);
  const lowerBeak = new THREE.Mesh(G.lowerBeakGeo, mats.goldTrim);
  lowerBeak.position.set(0, 2.06, 0.49);
  body.add(head, upperBeak, lowerBeak);

  // 威严眉骨与香槟金发光眼瞳（抖雪后闪耀灵动微光）
  const eyeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: new THREE.Color(0xf5c451),
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.6,
  }));
  [-1, 1].forEach((es) => {
    const brow = new THREE.Mesh(G.browGeo, mats.porcelain);
    brow.position.set(es * 0.135, 2.155, 0.35);
    brow.rotation.set(0.16, es * 0.45 + (es < 0 ? Math.PI : 0), -es * 0.18);
    const eye = new THREE.Mesh(G.eyeGeo, eyeMat);
    eye.position.set(es * 0.135, 2.105, 0.43);
    // 标志性狮鹫后掠长耳羽
    const ear = new THREE.Mesh(G.earTuftGeo, mats.porcelain);
    ear.scale.set(1.05, 1.22, 1.1);
    ear.position.set(es * 0.13, 2.21, 0.22);
    ear.rotation.set(-0.78, es * 0.28, -es * 0.42);
    body.add(brow, eye, ear);
  });

  // 顶冠 3 枚阶梯掠后羽冠
  for (let c = 0; c < 3; c++) {
    const crest = new THREE.Mesh(G.earTuftGeo, mats.porcelain);
    crest.scale.set(0.95 - c * 0.12, 1.05 - c * 0.14, 1.05);
    crest.position.set(0, 2.25 - c * 0.04, 0.29 - c * 0.11);
    crest.rotation.set(-0.92 - c * 0.12, 0, 0);
    body.add(crest);
  }

  // 5. 弧卷狮尾 + 雕花火焰尾穗
  const tailSide = side >= 0 ? 1 : -1;
  const tail = new THREE.Mesh(tailSide < 0 ? G.tailGeoL : G.tailGeoR, mats.porcelain);
  const tailTuft = new THREE.Mesh(G.tailTuftGeo, mats.porcelain);
  tailTuft.position.set(tailSide * 0.18, 1.30, -0.60);
  tailTuft.rotation.set(0.55, 0, tailSide * 0.42);
  body.add(tail, tailTuft);

  // 6. 分层展翼雕塑羽毛翼（主羽 + 次羽 + 覆羽 3 层叠雕，零矩形木板！兼容抖雪振翅动画）
  const wings = [];
  [-1, 1].forEach((wSide) => {
    const wingGroup = new THREE.Group();
    wingGroup.position.set(wSide * 0.28, 1.38, -0.02);

    const wingRest = new THREE.Group();
    wingGroup.add(wingRest);

    const armBundle = wSide < 0 ? G.wingArmL : G.wingArmR;
    const wingArm = new THREE.Mesh(armBundle.armGeo, mats.porcelain);
    wingArm.castShadow = true;
    const wingGoldFillet = new THREE.Mesh(armBundle.goldFilletGeo, mats.goldTrim);
    wingGoldFillet.position.set(wSide * 0.02, 0.055, 0.055);
    wingRest.add(wingArm, wingGoldFillet);

    // 第 1 层：主飞羽（7 枚弯弧剑形长羽，自翼腕昂扬扇展形成宏伟哥特翼冠剪影）
    for (let f = 0; f < 7; f++) {
      const t = 0.28 + (f / 6) * 0.72;
      const pt = armBundle.curve.getPoint(t);
      const pLen = 0.86 + Math.sin((f / 6) * Math.PI * 0.75) * 0.34;
      const pWid = 0.96 + (f === 6 ? 0.12 : 0);
      const feather = new THREE.Mesh(G.primaryFeatherGeo, mats.porcelain);
      feather.scale.set(pWid, pLen, 1.0);
      feather.position.set(pt.x, pt.y - 0.04, pt.z - 0.02);
      feather.rotation.set(
        -0.30 - (6 - f) * 0.08,
        wSide * (0.48 + f * 0.05),
        -wSide * (1.28 - f * 0.145)
      );
      feather.castShadow = true;
      wingRest.add(feather);
    }

    // 第 2 层：次飞羽（6 枚略短阔弯羽，叠加于主羽前下方形成真实阶梯叠影）
    for (let sIdx = 0; sIdx < 6; sIdx++) {
      const t = 0.14 + (sIdx / 5) * 0.68;
      const pt = armBundle.curve.getPoint(t);
      const sLen = 0.60 + (sIdx / 5) * 0.22;
      const sec = new THREE.Mesh(G.primaryFeatherGeo, mats.porcelain);
      sec.scale.set(1.12, sLen, 0.96);
      sec.position.set(pt.x + wSide * 0.015, pt.y - 0.08, pt.z + 0.045);
      sec.rotation.set(
        -0.36 - (5 - sIdx) * 0.07,
        wSide * (0.44 + sIdx * 0.04),
        -wSide * (1.56 - sIdx * 0.14)
      );
      wingRest.add(sec);
    }

    // 第 3 层：覆羽肩甲（双排交错 9 枚雕花鳞羽，包裹翼骨前沿）
    for (let cRow = 0; cRow < 2; cRow++) {
      const cCount = cRow === 0 ? 5 : 4;
      for (let c = 0; c < cCount; c++) {
        const t = 0.08 + (c / Math.max(1, cCount - 1)) * (0.64 - cRow * 0.10) + cRow * 0.05;
        const pt = armBundle.curve.getPoint(Math.min(0.92, t));
        const cov = new THREE.Mesh(G.covertGeo, mats.porcelain);
        cov.scale.set(1.05 - cRow * 0.14, 0.88 - cRow * 0.16, 1.0);
        cov.position.set(pt.x + wSide * 0.02, pt.y - 0.04 - cRow * 0.07, pt.z + 0.085 + cRow * 0.02);
        cov.rotation.set(
          -0.42 - cRow * 0.12,
          wSide * 0.42,
          -wSide * (1.78 - c * 0.16)
        );
        wingRest.add(cov);
      }
    }

    body.add(wingGroup);
    wings.push({ group: wingGroup, side: wSide });
  });

  // 7. 贴合新轮廓的蓬松顶雪层（挂于头冠、背脊与双翼弧脊，支持抖雪与缓慢复雪）
  const snowCaps = new THREE.Group();
  const snowSpecs = [
    [0, 2.31, 0.28, 0.20, 0.095, 0.23],
    [0, 1.48, -0.22, 0.30, 0.12, 0.40],
    [-0.78, 2.16, -0.26, 0.24, 0.10, 0.32],
    [0.78, 2.16, -0.26, 0.24, 0.10, 0.32],
    [-1.12, 2.42, -0.44, 0.22, 0.095, 0.28],
    [1.12, 2.42, -0.44, 0.22, 0.095, 0.28],
  ];
  snowSpecs.forEach(([sx, sy, sz, rx, ry, rz]) => {
    const cap = new THREE.Mesh(G.snowCapGeo, mats.snowDrift);
    cap.scale.set(rx, ry, rz);
    cap.position.set(sx, sy, sz);
    snowCaps.add(cap);
  });
  body.add(snowCaps);

  // 微微朝向中轴外侧展示雄姿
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

  // 内凹暗石侧壁框边（加深窗洞进深阴影感）
  const revealGeo = tracker.geo(new THREE.BoxGeometry(width + 0.04, springY, depth * 0.45));
  const revealBack = new THREE.Mesh(revealGeo, mats.stoneShadow || mats.porcelainWarm);
  revealBack.position.set(0, springY * 0.5, 0.01);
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

/** 构建法式高哥特弧形收束石板瓦尖塔顶（Bell-Cast Flared Slate Spire via LatheGeometry） */
function buildFlaredGothicSpire(THREE, tracker, mats, {
  radius = 1.8,
  height = 6.2,
  sides = 8,
  withFinial = true,
  finialHeight = 1.6,
} = {}) {
  const g = new THREE.Group();
  const profile = [
    new THREE.Vector2(radius * 1.12, 0.0),
    new THREE.Vector2(radius * 0.88, height * 0.12),
    new THREE.Vector2(radius * 0.64, height * 0.34),
    new THREE.Vector2(radius * 0.40, height * 0.60),
    new THREE.Vector2(radius * 0.18, height * 0.84),
    new THREE.Vector2(0.03, height),
  ];
  const spireGeo = tracker.geo(new THREE.LatheGeometry(profile, sides));
  const spire = new THREE.Mesh(spireGeo, mats.royalRoof);
  g.add(spire);

  // 塔顶鎏金束环
  const collar = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(radius * 0.20, 0.06, 8, Math.max(8, sides))),
    mats.goldTrim
  );
  collar.rotation.x = Math.PI * 0.5;
  collar.position.y = height * 0.82;
  g.add(collar);

  if (withFinial) {
    const mast = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.06, finialHeight, 6)), mats.iron);
    mast.position.y = height + finialHeight * 0.48;
    const orb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 0)), mats.goldTrim);
    orb.position.y = height + finialHeight * 0.35;
    const star = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), mats.goldTrim);
    star.scale.set(0.8, 1.55, 0.8);
    star.position.y = height + finialHeight;
    const crossBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.055, 0.055)), mats.goldTrim);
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

  // 3. 四角交错石材隅石（Quoins）
  const quoinGeoLongX = tracker.geo(new THREE.BoxGeometry(0.68, 0.52, 0.42));
  const quoinGeoLongZ = tracker.geo(new THREE.BoxGeometry(0.42, 0.52, 0.68));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    for (let row = 0; row < 12; row++) {
      const qGeo = row % 2 === 0 ? quoinGeoLongX : quoinGeoLongZ;
      const q = new THREE.Mesh(qGeo, stoneQuoin);
      const qx = sx * (W * 0.5 - (row % 2 === 0 ? 0.24 : 0.11));
      const qz = sz * (D * 0.5 - (row % 2 === 0 ? 0.11 : 0.24));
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

  const tSpire = buildFlaredGothicSpire(THREE, tracker, mats, {
    radius: 1.92,
    height: 6.1,
    sides: 8,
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

  // 正立面宏伟 3D 镶框钴蓝玫瑰花窗（越过大门主拱正中熠熠生辉！）
  const roseTex = typeof worldTex.roseWindow === 'function' ? worldTex.roseWindow('cobalt') : null;
  const roseMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(roseTex ? { map: roseTex, emissiveMap: roseTex } : { color: 0x60a5fa }),
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.95,
    roughness: 0.18,
    metalness: 0.12,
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
    tracker.geo(new THREE.SphereGeometry(4.32, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54)),
    mats.royalRoof
  );
  audDome.position.y = 3.55;
  domeGroup.add(audDome);

  // 穹顶 12 道鎏金肋骨弧线
  const ribArcGeo = tracker.geo(new THREE.TorusGeometry(4.36, 0.065, 6, 20, Math.PI * 0.52));
  for (let i = 0; i < 12; i++) {
    const rib = new THREE.Mesh(ribArcGeo, mats.goldTrim);
    rib.position.y = 3.55;
    rib.rotation.y = (i / 12) * Math.PI * 2;
    domeGroup.add(rib);
  }

  // 穹顶八角采光亭（Cupola Lantern）与冲天金尖
  const lanternBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.22, 1.38, 0.35, 8)), stoneQuoin);
  lanternBase.position.y = 7.72;
  const lanternCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.86, 0.86, 1.55, 8)), mats.coolWindow);
  lanternCore.position.y = 8.62;
  const lanternCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.32, 1.25, 8)), mats.royalRoof);
  lanternCap.position.y = 10.02;
  const lanternSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24, 2.5, 8)), mats.goldTrim);
  lanternSpire.position.y = 11.75;
  domeGroup.add(lanternBase, lanternCore, lanternCap, lanternSpire);
  const lColGeo = tracker.geo(new THREE.CylinderGeometry(0.08, 0.09, 1.55, 6));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const lc = new THREE.Mesh(lColGeo, stoneQuoin);
    lc.position.set(Math.cos(a) * 1.12, 8.62, Math.sin(a) * 1.12);
    domeGroup.add(lc);
  }
  audHall.add(domeGroup);

  // 两侧翼八角精雕尖塔（替换原单调光面八角柱）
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

    const tSpire = buildFlaredGothicSpire(THREE, tracker, mats, {
      radius: 1.72,
      height: 5.8,
      sides: 8,
      withFinial: true,
      finialHeight: 1.45,
    });
    tSpire.position.y = 13.15;
    tGroup.add(tSpire);
    audHall.add(tGroup);
  });

  return { group: audHall, roseMat };
}

/** 改建 3B：升级圣阿斯拉标志性学院主钟塔（四转角阶梯扶壁+小尖塔+多层檐口+真3D花窗+钟面金框山墙+透空钟楼+弧形高尖顶） */
function buildMainClockTower(THREE, tracker, worldTex, mats) {
  const clockTower = new THREE.Group();
  clockTower.position.set(-16.5, 0, -26);
  const stoneQuoin = mats.porcelainQuoin || mats.porcelain;

  // 1. 宽厚阶梯台基与塔身
  const ctPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.8, 1.85, 6.8)), mats.stoneShadow || mats.porcelainWarm);
  ctPlinth.position.y = 0.925;
  const ctWaterTable = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.0, 0.22, 7.0)), stoneQuoin);
  ctWaterTable.position.y = 1.95;
  const ctBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 16.7, 5.6)), mats.porcelainWarm);
  ctBase.position.y = 1.95 + 8.35;
  clockTower.add(ctPlinth, ctWaterTable, ctBase);

  // 2. 四转角三阶退台哥特扶壁柱 + 钟楼观景台四角大尖塔
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const corner = new THREE.Group();
    const t1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 6.6, 1.12)), stoneQuoin);
    t1.position.set(sx * 2.86, 3.3, sz * 2.86);
    const cap1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.20, 1.24)), mats.porcelain);
    cap1.position.set(sx * 2.86, 6.68, sz * 2.86);

    const t2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 5.8, 0.92)), stoneQuoin);
    t2.position.set(sx * 2.82, 9.6, sz * 2.82);
    const cap2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 0.18, 1.04)), mats.porcelain);
    cap2.position.set(sx * 2.82, 12.56, sz * 2.82);

    const t3 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 6.0, 0.76)), stoneQuoin);
    t3.position.set(sx * 2.78, 15.6, sz * 2.78);
    corner.add(t1, cap1, t2, cap2, t3);

    const cornerPin = buildGothicPinnacle(THREE, tracker, mats, { scale: 1.05, height: 2.95 });
    cornerPin.position.set(sx * 2.82, 18.85, sz * 2.82);
    corner.add(cornerPin);
    clockTower.add(corner);
  });

  // 3. 三层腰线与挑出托石檐口
  [6.6, 12.5, 18.55].forEach((by, bi) => {
    const extra = bi === 2 ? 0.95 : 0.45;
    const belt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6 + extra, bi === 2 ? 0.42 : 0.28, 5.6 + extra)), stoneQuoin);
    belt.position.y = by;
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6 + extra + 0.14, 0.12, 5.6 + extra + 0.14)), mats.goldTrim);
    goldBand.position.y = by + (bi === 2 ? 0.24 : 0.16);
    clockTower.add(belt, goldBand);
  });
  const ctCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.30, 0.48));
  for (let i = -3; i <= 3; i++) {
    const cb = new THREE.Mesh(ctCorbelGeo, stoneQuoin);
    cb.position.set(i * 0.76, 18.22, 2.94);
    clockTower.add(cb);
  }

  // 4. 塔身正立面两层深凹 3D 哥特尖拱花窗
  [-1.08, 1.08].forEach((wx) => {
    const lowLancet = buildGothicWindowBay(THREE, tracker, mats, {
      width: 0.96,
      height: 3.05,
      depth: 0.28,
      paired: false,
      glassMat: mats.warmWindow,
    });
    lowLancet.position.set(wx, 2.65, 2.8);
    clockTower.add(lowLancet);
  });
  const midLancet = buildGothicWindowBay(THREE, tracker, mats, {
    width: 2.25,
    height: 4.15,
    depth: 0.34,
    paired: true,
    glassMat: mats.warmWindow,
    hoodGold: true,
  });
  midLancet.position.set(0, 7.45, 2.8);
  clockTower.add(midLancet);

  // 5. 皇家发光大钟盘 + 鎏金哥特山墙钟罩 + 12 刻度金钉 + 精雕长矛时针分针（保持原旋转轴名）
  const dialTex = worldTex.clockFace();
  const dialMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: dialTex,
    emissiveMap: dialTex,
    emissive: new THREE.Color(0xfff0c4),
    emissiveIntensity: 0.65,
    roughness: 0.25,
  }));
  const dialStoneSurround = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.38, 0.22, 10, 32)), stoneQuoin);
  dialStoneSurround.position.set(0, 15.4, 2.84);
  const dialDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.15, 32)), dialMat);
  dialDisc.position.set(0, 15.4, 2.88);
  const dialRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.2, 0.14, 10, 32)), mats.goldTrim);
  dialRim.position.set(0, 15.4, 2.90);
  clockTower.add(dialStoneSurround, dialDisc, dialRim);

  // 钟盘外环 12 枚立体鎏金时刻钉 + 上方尖拱鎏金钟楣
  const bossGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    const boss = new THREE.Mesh(bossGeo, mats.goldTrim);
    boss.scale.setScalar(h % 3 === 0 ? 1.25 : 0.85);
    boss.position.set(Math.cos(a) * 2.2, 15.4 + Math.sin(a) * 2.2, 3.04);
    clockTower.add(boss);
  }
  const clockHoodShape = new THREE.Shape();
  clockHoodShape.moveTo(-2.45, 0);
  clockHoodShape.lineTo(0, 2.05);
  clockHoodShape.lineTo(2.45, 0);
  clockHoodShape.lineTo(2.15, 0);
  clockHoodShape.lineTo(0, 1.72);
  clockHoodShape.lineTo(-2.15, 0);
  clockHoodShape.closePath();
  const clockHoodGeo = tracker.geo(new THREE.ExtrudeGeometry(clockHoodShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  }));
  const clockHood = new THREE.Mesh(clockHoodGeo, mats.goldTrim);
  clockHood.position.set(0, 16.55, 2.74);
  clockTower.add(clockHood);

  // 精雕哥特长矛鎏金尖时针与分针
  const hourHandPivot = new THREE.Group();
  hourHandPivot.position.set(0, 15.4, 2.97);
  const hourShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 1.12, 0.055)), mats.iron);
  hourShaft.position.y = 0.44;
  const hourTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.38, 4)), mats.goldTrim);
  hourTip.position.y = 1.12;
  const hourCounter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.035, 6, 12)), mats.goldTrim);
  hourCounter.position.y = -0.22;
  hourHandPivot.add(hourShaft, hourTip, hourCounter);

  const minHandPivot = new THREE.Group();
  minHandPivot.position.set(0, 15.4, 3.03);
  const minShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 1.62, 0.05)), mats.iron);
  minShaft.position.y = 0.68;
  const minTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.10, 0.34, 4)), mats.goldTrim);
  minTip.position.y = 1.60;
  const minCounter = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.12, 0)), mats.goldTrim);
  minCounter.position.y = -0.26;
  const centerBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.18, 10, 8)), mats.goldTrim);
  centerBoss.scale.set(1, 1, 0.5);
  minHandPivot.add(minShaft, minTip, minCounter, centerBoss);
  clockTower.add(hourHandPivot, minHandPivot);

  // 6. 透空拱廊式高哥特钟楼层（y = 18.75..23.75，内置可见鎏金青铜学院大钟！）
  const belfryCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.4, 4.7, 3.4)), mats.stoneShadow || mats.porcelainWarm);
  belfryCore.position.y = 21.1;
  clockTower.add(belfryCore);

  // 钟室四角厚实石柱 + 四面深凹尖拱钟洞
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 4.9, 0.86)), mats.porcelain);
    pier.position.set(sx * 2.02, 21.2, sz * 2.02);
    clockTower.add(pier);
  });
  for (let sideIdx = 0; sideIdx < 4; sideIdx++) {
    const face = new THREE.Group();
    face.rotation.y = sideIdx * Math.PI * 0.5;
    const bWin = buildGothicWindowBay(THREE, tracker, mats, {
      width: 2.35,
      height: 3.95,
      depth: 0.38,
      paired: true,
      glassMat: sideIdx === 0 ? mats.warmWindow : mats.stoneShadow || mats.warmWindow,
      hoodGold: sideIdx === 0,
    });
    bWin.position.set(0, 19.1, 2.15);
    face.add(bWin);
    clockTower.add(face);
  }

  // 悬于正前钟室拱门前的学院青铜金钟（LatheGeometry 钟形轮廓）
  const bellProfile = [
    new THREE.Vector2(0.002, 0.92),
    new THREE.Vector2(0.28, 0.86),
    new THREE.Vector2(0.36, 0.54),
    new THREE.Vector2(0.46, 0.24),
    new THREE.Vector2(0.64, 0.06),
    new THREE.Vector2(0.68, 0.0),
    new THREE.Vector2(0.56, 0.0),
  ];
  const bell = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bellProfile, 14)), mats.goldTrim);
  bell.position.set(0, 20.6, 2.32);
  clockTower.add(bell);

  // 钟楼顶挑檐石雕女儿墙 + 四角尖顶塔饰
  const belfryCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.65, 0.42, 5.65)), stoneQuoin);
  belfryCornice.position.y = 23.75;
  const belfryGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.82, 0.14, 5.82)), mats.goldTrim);
  belfryGold.position.y = 24.0;
  clockTower.add(belfryCornice, belfryGold);

  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const topPin = buildGothicPinnacle(THREE, tracker, mats, { scale: 0.78, height: 2.4 });
    topPin.position.set(sx * 2.45, 24.05, sz * 2.45);
    clockTower.add(topPin);
  });

  // 7. 法式高耸弧形收束石板瓦钟塔尖顶 + 四面屋脊小老虎窗
  const ctSpire = buildFlaredGothicSpire(THREE, tracker, mats, {
    radius: 3.15,
    height: 9.2,
    sides: 4,
    withFinial: true,
    finialHeight: 2.1,
  });
  ctSpire.rotation.y = Math.PI * 0.25;
  ctSpire.position.y = 24.05;
  clockTower.add(ctSpire);

  for (let i = 0; i < 4; i++) {
    const luc = buildGothicDormer(THREE, tracker, mats, { scale: 0.72 });
    const a = i * Math.PI * 0.5;
    luc.position.set(Math.sin(a) * 1.95, 24.15, Math.cos(a) * 1.95);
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
export function buildScene(THREE, ctx) {
  const { texLib, worldTex, H, meta, notify, playSfx, triggerAtmospherePulse } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  // ==========================================================================
  // 共享 PBR 材质库（极致雪瓷冰白 #eef6ff · 皇家蓝 #1658eb · 香槟金 #e5c16b）
  // 全场景石墙、石柱、屋顶、锻铁与地面统一安全挂载 normalMap / roughnessMap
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

  const cobbleRaw = worldTex.wetCobble();
  const cobbleMap = cloneTexRepeat(tracker, cobbleRaw.map, 16, 9);
  const cobbleRough = cloneTexRepeat(tracker, cobbleRaw.roughnessMap, 16, 9);

  const marbleRaw = texLib && texLib.marble ? texLib.marble : null;
  const rawPorcelainStone = worldTex.stoneWall('porcelain');
  const marbleMap = marbleRaw ? cloneTexRepeat(tracker, marbleRaw.map, 2, 2) : cloneTexRepeat(tracker, rawPorcelainStone, 2, 2);
  const marbleNorm = marbleRaw ? cloneTexRepeat(tracker, marbleRaw.normalMap, 2, 2) : null;
  const marbleRough = marbleRaw ? cloneTexRepeat(tracker, marbleRaw.roughnessMap, 2, 2) : null;

  const snowRaw = texLib && texLib.snowGround ? texLib.snowGround : null;
  const snowMap = snowRaw ? cloneTexRepeat(tracker, snowRaw.map, 10, 6) : null;
  const snowNorm = snowRaw ? cloneTexRepeat(tracker, snowRaw.normalMap, 10, 6) : null;

  const rawSlateRoof = worldTex.slateRoof('#1e3d78');
  const slateBlueTex = cloneTexRepeat(tracker, rawSlateRoof, 4, 3);
  const ashlarStoneTex = cloneTexRepeat(tracker, rawPorcelainStone, 5, 3);
  const quoinStoneTex = cloneTexRepeat(tracker, rawPorcelainStone, 2, 2);
  const rawDarkWood = worldTex.woodPlanks('dark');
  const darkWoodMap = cloneTexRepeat(tracker, rawDarkWood.map, 2, 2);
  const warmWinTex = worldTex.windowPanes(true);
  const coolWinTex = worldTex.windowPanes(false);

  // 定制 4 张高精程序化 CanvasTexture
  const crestTex = createAcademyCrestTexture(THREE, tracker);
  const noticeBoardTex = createNoticeBoardTexture(THREE, tracker);
  const compassDecalTex = createCompassDecalTexture(THREE, tracker);
  const bannerTex = createAcademyBannerTexture(THREE, tracker);

  const mats = {
    groundCobble: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe6f4,
      ...(cobbleMap ? { map: cobbleMap } : {}),
      ...(cobbleRough ? { roughnessMap: cobbleRough } : {}),
      roughness: 0.56,
      metalness: 0.08,
    })), cobbleRaw.map, 'cobble', 16, 9, 0.85),
    porcelain: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      ...(marbleMap ? { map: marbleMap } : {}),
      ...(marbleNorm ? { normalMap: marbleNorm } : {}),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.36,
      metalness: 0.06,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.03,
    })), marbleRaw?.map || rawPorcelainStone, 'marble', 2, 2, 0.42),
    porcelainWarm: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2ecf8,
      map: ashlarStoneTex,
      roughness: 0.52,
      metalness: 0.05,
    })), rawPorcelainStone, 'ashlar', 5, 3, 0.78),
    porcelainQuoin: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf1f6fe,
      map: quoinStoneTex,
      roughness: 0.44,
      metalness: 0.06,
    })), rawPorcelainStone, 'ashlar', 2, 2, 0.56),
    stoneShadow: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9ab0cc,
      map: quoinStoneTex,
      roughness: 0.72,
      metalness: 0.05,
    })), rawPorcelainStone, 'ashlar', 3, 2, 0.72),
    royalBlue: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.38,
      metalness: 0.16,
    })), null, 'marble', 2, 2, 0.28),
    royalRoof: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2652a8,
      map: slateBlueTex,
      roughness: 0.48,
      metalness: 0.14,
    })), rawSlateRoof, 'ashlar', 4, 3, 0.68),
    goldTrim: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.84,
      emissive: new THREE.Color(0x9a7020),
      emissiveIntensity: 0.08,
    })), null, 'iron', 2, 2, 0.22),
    iron: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1b2333,
      roughness: 0.38,
      metalness: 0.86,
    })), null, 'iron', 2, 2, 0.52),
    darkWood: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2f1d,
      map: darkWoodMap,
      roughness: 0.72,
    })), rawDarkWood.map, 'walnut', 2, 2, 0.55),
    snowDrift: attachSafePbr(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      ...(snowMap ? { map: snowMap } : {}),
      ...(snowNorm ? { normalMap: snowNorm } : {}),
      roughness: 0.72,
      metalness: 0.02,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.06,
    })), snowRaw?.map || null, 'plaster', 8, 5, 0.32),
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

  // 左右一对精细雕刻雪白大理石狮鹫雕像（立于内主双塔顶端 y = 7.26，4 尊共享雕塑几何体）
  const griffinGeoPack = createGriffinGeoPack(THREE, tracker);
  const griffins = [];
  [-1, 1].forEach((side) => {
    const griffin = buildGriffinStatue(THREE, tracker, mats, side, griffinGeoPack);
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

    const guardGriffin = buildGriffinStatue(THREE, tracker, mats, side, griffinGeoPack);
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

  // 右出口 ⑤ 高哥特簇柱尖拱连廊入口与三跨渐暗深邃回廊 (x = 19.6, z = 0.2，正面朝向广场内侧 -X)
  const cloisterBuilt = buildCloisterPortalArch(THREE, tracker, worldTex, mats);
  const cloisterPortalArch = cloisterBuilt.group;
  const cloisterLanternMat = cloisterBuilt.lanternMat;
  const cloisterLanternHalos = cloisterBuilt.lanternHalos;
  group.add(cloisterPortalArch);

  // 1.7 远景建筑群 (z = -17 ~ -58) —— 圣阿斯拉学院高哥特蓝瓦天际线与阿尔卑斯雪岭
  const skylineGroup = new THREE.Group();
  group.add(skylineGroup);

  // 中央远景：皇家星穹大礼堂（立体扶壁+小尖塔+真3D花窗+圣礼拜堂玫瑰窗山墙+12柱肋拱金顶）
  const audBuilt = buildRoyalAuditorium(THREE, tracker, worldTex, mats);
  const audRoseMat = audBuilt.roseMat;
  skylineGroup.add(audBuilt.group);

  // 左侧远景：圣阿斯拉标志性学院主钟塔（四转角退台扶壁+透空金钟楼+实时转动精雕指针+弧形高尖顶）
  const { group: clockTower, hourHandPivot, minHandPivot, dialMat } = buildMainClockTower(THREE, tracker, worldTex, mats);
  skylineGroup.add(clockTower);

  // 右侧远景：法国高哥特学院东翼教学楼（隅石+腰线檐口+双联深凹尖拱花窗+曼萨德双坡瓦顶+双老虎窗+尖顶侧塔）
  const eastWing = buildEastWingBuilding(THREE, tracker, mats);
  skylineGroup.add(eastWing);

  // 远景多脊起伏阿尔卑斯雪岭山脉（双层大气透视棱线地形，彻底取代 6 边路障圆锥）
  const alpineRange = buildAlpineMountainRange(THREE, tracker);
  skylineGroup.add(alpineRange);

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

    // 2. 远景学院主钟塔指针转动、玫瑰花窗与建筑暖窗/回廊吊灯昼夜渐亮
    minHandPivot.rotation.z = -elapsed * 0.18;
    hourHandPivot.rotation.z = -elapsed * 0.015 - 0.6;
    const winWarmLvl = 0.25 + duskF * 0.95 + nightF * 1.45 + fog * 0.35;
    mats.warmWindow.emissiveIntensity = winWarmLvl;
    mats.coolWindow.emissiveIntensity = 0.38 + nightF * 0.85 + flash * 1.4;
    dialMat.emissiveIntensity = 0.35 + duskF * 0.55 + nightF * 0.95;
    if (audRoseMat) audRoseMat.emissiveIntensity = 0.62 + duskF * 0.48 + nightF * 0.95 + flash * 1.4;
    if (cloisterLanternMat) {
      const flick = 0.94 + 0.08 * Math.sin(elapsed * 5.2);
      cloisterLanternMat.emissiveIntensity = (1.1 + duskF * 0.8 + nightF * 1.1) * flick;
      cloisterLanternHalos.forEach((hm, hi) => {
        hm.opacity = Math.min(0.88, ((hi === 0 ? 0.42 : 0.32) + duskF * 0.2 + nightF * 0.28) * flick);
      });
    }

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
