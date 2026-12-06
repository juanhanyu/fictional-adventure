/**
 * js/world3d/layers/dream_duel_arena/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 秘境 · 梦境虚拟决斗场 — 英雄级细致物品景与原著微交互层（Props Layer）
 *
 * 设计铁律（严格零 import、零额外 PointLight、纯 LF、全量 tracker 释放、DOM 无环境兜底）：
 *   1. R5 英雄级物品景：
 *      ① 悬浮法杖陈列柱群（x=-5.85, z=-3.65 主柱 + 左右辅柱）：
 *         32 段雕花雪瓷立柱 + 柱顶香槟金凹槽托杯与双层聚能金环 + 3 支原著多部件法杖模型
 *         （「极北圣晶杖」「晦轮杖」「冰晶演武杖」），控曝晶核与呼吸悬浮；
 *      ② 圣殿哥特星穹谱录鎏金星镜碑（x=+5.95, z=-3.75）：
 *         32 段雕花卷足雪瓷基座 + 实心 depthWrite 哥特尖拱镜体 + 1024×1536 高清四象限星象战绩图腾；
 *      ③ 星瓷观战茶案与魔导战术手札（x=+6.95, z=+4.15）：
 *         雕花雪瓷白+香槟金三脚洛可可茶几 + 细化银茶具 + 簇绒皇家蓝丝绒圆软垫雕花圆凳；
 *      ④ 4 盏对称雪瓷白+香槟金冰晶浮光灯柱（零黑铁复古街灯、零新增 PointLight，错开记忆碑 >= 4.9m）。
 *   2. R6 次级微细节（全底配双层接触 AO 阴影，远离魔杖展台 >= 3.85m）：
 *      4 尊 32 段雕花雪瓷高脚宝瓶 + 纯 3D 冰晶霜雪百合花簇、4 套差异化纹章/下摆/垂褶皇家立旗、
 *      外缘微光星霜晶屑（中央星雪镜面 100% 澄澈，所有 FloorMarker 出生点默认 100% 隐藏）。
 *   3. R7/R8 联动与 3 处原著感 [E] 微交互（严格位于 walkBounds 内，距全部既有出口与交互 >= 3.1m）：
 *      - dream_staff_gallery (-5.85, -1.85)
 *      - dream_duel_chronicle_mirror (+5.95, -1.95)
 *      - dream_tactical_tea_table (+6.45, +1.65)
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
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

function safeMarblePbr(worldTex) {
  if (!worldTex || typeof worldTex.pbrMaps !== 'function') return null;
  if (typeof document === 'undefined' || !document.createElement) return null;
  try {
    return worldTex.pbrMaps('marble');
  } catch (_) {
    return null;
  }
}

/**
 * 程序化古典彩绘星镜贴图（1024×1536 超清竖向哥特尖拱构图）：
 *   高对比度西幻古典纹章学与天体星象战绩图腾——顶部八芒霜星徽印、中央圆形四象限宿敌纹章星盘
 *   （绯金火凤剑 / 翠青疾风翼 / 圣银双羽星轮 / 极寒六棱冰枪）、外圈 72 刻度星历环与底部古典月相纪元铭文。
 */
function createDuelChronicleTexture(THREE, tracker, H) {
  const logicalW = 512;
  const logicalH = 768;
  const scale = 2;
  const canvas = makeSafeCanvas(logicalW * scale, logicalH * scale);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.save();
  ctx.scale(scale, scale);
  const w = logicalW;
  const h = logicalH;
  const cx = w * 0.5;

  // 1. 深邃蓝宝石星海镜面底色（由拱顶星辉渐变至深海靛蓝）
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#102454');
  bg.addColorStop(0.32, '#132d6e');
  bg.addColorStop(0.68, '#0d1e4c');
  bg.addColorStop(1.0, '#091434');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 柔和星云釉彩与镜面月华微光
  const upperMist = ctx.createRadialGradient(cx, 175, 16, cx, 175, 220);
  upperMist.addColorStop(0.0, 'rgba(125, 211, 252, 0.30)');
  upperMist.addColorStop(0.5, 'rgba(22, 88, 235, 0.16)');
  upperMist.addColorStop(1.0, 'rgba(9, 20, 52, 0)');
  ctx.fillStyle = upperMist;
  ctx.fillRect(0, 0, w, h);

  const roseMist = ctx.createRadialGradient(cx, 412, 24, cx, 412, 225);
  roseMist.addColorStop(0.0, 'rgba(229, 193, 107, 0.22)');
  roseMist.addColorStop(0.55, 'rgba(56, 189, 248, 0.14)');
  roseMist.addColorStop(1.0, 'rgba(9, 20, 52, 0)');
  ctx.fillStyle = roseMist;
  ctx.fillRect(0, 0, w, h);

  // 细腻星辰光点与纤细星座连丝
  let s = 2713;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 86; i++) {
    const sx = 28 + rnd() * (w - 56);
    const sy = 36 + rnd() * (h - 72);
    const sr = rnd() > 0.86 ? 2.2 : 1.0 + rnd() * 0.8;
    ctx.fillStyle = i % 5 === 0 ? 'rgba(244, 215, 142, 0.78)' : 'rgba(232, 244, 255, 0.70)';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. 沿哥特尖拱剪影绘制双层鎏金与冰银卷草描边
  function strokeLancetOutline(inset, strokeStyle, lineWidth) {
    const lx = inset;
    const rx = w - inset;
    const by = h - inset;
    const sy = h * 0.36;
    const topY = inset + 12;
    ctx.save();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(lx, by);
    ctx.lineTo(lx, sy);
    ctx.quadraticCurveTo(lx + 10, topY + (sy - topY) * 0.34, cx, topY);
    ctx.quadraticCurveTo(rx - 10, topY + (sy - topY) * 0.34, rx, sy);
    ctx.lineTo(rx, by);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
  strokeLancetOutline(18, 'rgba(244, 215, 142, 0.90)', 4.0);
  strokeLancetOutline(30, 'rgba(125, 211, 252, 0.56)', 1.8);

  // 3. 尖拱上部：维斯特利亚八芒霜星圣徽与鎏金月桂星环
  const crestY = 178;
  ctx.save();
  ctx.translate(cx, crestY);
  // 外双层星盘金环 + 24 放射细芒
  ctx.strokeStyle = 'rgba(244, 215, 142, 0.84)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = i % 3 === 0 ? 50 : 57;
    const r1 = i % 3 === 0 ? 74 : 66;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(244, 215, 142, 0.85)' : 'rgba(186, 230, 253, 0.45)';
    ctx.lineWidth = i % 3 === 0 ? 1.8 : 1.0;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.stroke();
  }

  // 精致八芒雪星雕刻
  const starGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 48);
  starGrad.addColorStop(0.0, '#f4fbff');
  starGrad.addColorStop(0.55, '#bae6fd');
  starGrad.addColorStop(1.0, '#e5c16b');
  ctx.fillStyle = starGrad;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? (i % 4 === 0 ? 48 : 34) : 13;
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(244, 215, 142, 0.92)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 上方古典纤细新月冠弧
  ctx.strokeStyle = 'rgba(244, 215, 142, 0.85)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, -82, 20, Math.PI * 0.18, Math.PI * 0.82);
  ctx.stroke();
  ctx.restore();

  // 4. 中央核心：古典四象限纹章玫瑰星盘（零方框！纯圆形星盘与雕刻十字象限）
  const roseY = 420;
  const roseR = 166;
  ctx.save();
  ctx.translate(cx, roseY);

  // 深蓝琉璃底圆 + 多层同心天体仪金环
  const dialFill = ctx.createRadialGradient(0, 0, 14, 0, 0, roseR);
  dialFill.addColorStop(0.0, 'rgba(24, 56, 128, 0.72)');
  dialFill.addColorStop(0.65, 'rgba(13, 30, 74, 0.82)');
  dialFill.addColorStop(1.0, 'rgba(8, 18, 46, 0.92)');
  ctx.fillStyle = dialFill;
  ctx.beginPath();
  ctx.arc(0, 0, roseR, 0, Math.PI * 2);
  ctx.fill();

  [roseR, roseR - 12, roseR - 22, 46].forEach((rr, idx) => {
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(244, 215, 142, 0.88)' : 'rgba(125, 211, 252, 0.56)';
    ctx.lineWidth = idx === 0 ? 3.2 : idx === 3 ? 2.2 : 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, rr, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 36 等分古典星盘刻度
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const isMaj = i % 9 === 0;
    const r0 = isMaj ? roseR - 22 : roseR - 12;
    ctx.strokeStyle = isMaj ? 'rgba(244, 215, 142, 0.95)' : 'rgba(186, 230, 253, 0.50)';
    ctx.lineWidth = isMaj ? 2.6 : 1.1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * roseR, Math.sin(a) * roseR);
    ctx.stroke();
  }

  // 古典鎏金十字星轴（温柔分割四象限纹章）
  ctx.strokeStyle = 'rgba(244, 215, 142, 0.78)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-roseR + 18, 0); ctx.lineTo(roseR - 18, 0);
  ctx.moveTo(0, -roseR + 18); ctx.lineTo(0, roseR - 18);
  ctx.stroke();

  // 对角细星芒辅助线
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)';
  ctx.lineWidth = 1.2;
  const diag = (roseR - 26) * 0.707;
  ctx.beginPath();
  ctx.moveTo(-diag, -diag); ctx.lineTo(diag, diag);
  ctx.moveTo(diag, -diag); ctx.lineTo(-diag, diag);
  ctx.stroke();

  // --- 第一象限（左上 · 贝阿特丽丝：绯金火凤与皇家双剑纹章） ---
  ctx.save();
  ctx.translate(-70, -68);
  const q1Glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  q1Glow.addColorStop(0, 'rgba(251, 146, 60, 0.34)');
  q1Glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = q1Glow;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  // 交叉细剑与绯金凰羽弧
  ctx.strokeStyle = '#fcd34d';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-26, 26); ctx.lineTo(26, -26);
  ctx.moveTo(-19, 10); ctx.lineTo(-10, 19);
  ctx.moveTo(26, 26); ctx.lineTo(-26, -26);
  ctx.moveTo(19, 10); ctx.lineTo(10, 19);
  ctx.stroke();
  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(0, -2, 22, Math.PI * 0.9, Math.PI * 2.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-16, -8); ctx.quadraticCurveTo(0, -34, 16, -8);
  ctx.stroke();
  ctx.restore();

  // --- 第二象限（右上 · 爱丽丝：翠青疾风螺旋与羽翼纹章） ---
  ctx.save();
  ctx.translate(70, -68);
  const q2Glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  q2Glow.addColorStop(0, 'rgba(52, 211, 153, 0.32)');
  q2Glow.addColorStop(1, 'rgba(52, 211, 153, 0)');
  ctx.fillStyle = q2Glow;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6ee7b7';
  ctx.lineWidth = 2.4;
  for (let wIdx = 0; wIdx < 3; wIdx++) {
    ctx.beginPath();
    ctx.moveTo(-24 + wIdx * 5, 18 - wIdx * 7);
    ctx.quadraticCurveTo(-2, -26 + wIdx * 6, 28 - wIdx * 3, -16 + wIdx * 10);
    ctx.stroke();
  }
  ctx.strokeStyle = '#a7f3d0';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(2, 4, 14, 0, Math.PI * 1.55);
  ctx.stroke();
  ctx.restore();

  // --- 第三象限（左下 · 诺艾儿：圣银双翼光羽与星辰圣环） ---
  ctx.save();
  ctx.translate(-70, 68);
  const q3Glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  q3Glow.addColorStop(0, 'rgba(224, 242, 254, 0.32)');
  q3Glow.addColorStop(1, 'rgba(224, 242, 254, 0)');
  ctx.fillStyle = q3Glow;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, -14, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 2.2;
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sgn * 4, 4);
    ctx.quadraticCurveTo(sgn * 28, -14, sgn * 30, 14);
    ctx.moveTo(sgn * 4, 10);
    ctx.quadraticCurveTo(sgn * 22, 0, sgn * 22, 22);
    ctx.stroke();
  }
  ctx.restore();

  // --- 第四象限（右下 · 艾诺：极寒六棱霜星与双寒枪纹章） ---
  ctx.save();
  ctx.translate(70, 68);
  const q4Glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  q4Glow.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
  q4Glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = q4Glow;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 2.3;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
    ctx.stroke();
  }
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let k = 0; k <= 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const rx = Math.cos(a) * 16;
    const ry = Math.sin(a) * 16;
    if (k === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.stroke();
  ctx.restore();

  // 中心剑与雪晶交汇小纹章
  ctx.fillStyle = '#0e2252';
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f4d78e';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = '#eef8ff';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 22 : 8;
    const a = (i / 8) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 5. 下部古典月相盈亏星轨弧与古典罗马序数（I · II · III · IV）
  const footY = 666;
  ctx.save();
  ctx.strokeStyle = 'rgba(244, 215, 142, 0.72)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, footY + 56, 150, Math.PI * 1.22, Math.PI * 1.78);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.48)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, footY + 56, 134, Math.PI * 1.24, Math.PI * 1.76);
  ctx.stroke();

  // 五相月轮雕饰
  const phases = [-110, -56, 0, 56, 110];
  phases.forEach((dx, idx) => {
    const py = footY - 12 + Math.abs(dx) * 0.14;
    const rad = idx === 2 ? 12 : 8.5;
    ctx.strokeStyle = 'rgba(244, 215, 142, 0.88)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx + dx, py, rad, 0, Math.PI * 2);
    ctx.stroke();
    if (idx === 2) {
      ctx.fillStyle = 'rgba(244, 215, 142, 0.85)';
      ctx.fill();
    } else if (idx === 1 || idx === 3) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
      ctx.beginPath();
      ctx.arc(cx + dx, py, rad * 0.72, idx === 1 ? Math.PI * 0.5 : -Math.PI * 0.5, idx === 1 ? Math.PI * 1.5 : Math.PI * 0.5);
      ctx.fill();
    }
  });

  // 下部《原神》枫丹风鎏金异世界花体星历题铭（零拉丁字母与罗马数字）
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, cx, 712, 340, {
      size: 18,
      color: 'rgba(244, 215, 142, 0.94)',
      accentColor: '#7dd3fc',
      align: 'center',
      seed: 5301,
      density: 0.78,
      withFlourish: true,
      glowColor: 'rgba(125, 211, 252, 0.42)',
    });
  } else {
    ctx.strokeStyle = 'rgba(244, 215, 142, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 138, 712);
    ctx.lineTo(cx + 138, 712);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();

  return createCanvasTex(THREE, tracker, canvas);
}

/** 微型战术羊皮纸批注贴图（整齐叠放观战茶案桌面，零地面散纸） */
function createParchmentNoteTexture(THREE, tracker) {
  const w = 256;
  const h = 320;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#f8f2e4';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(212, 175, 92, 0.75)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // 皇家蓝手绘星霜法阵草图与细密手写线
  ctx.strokeStyle = 'rgba(22, 88, 235, 0.62)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(128, 108, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.moveTo(128, 108);
    ctx.lineTo(128 + Math.cos(a) * 42, 108 + Math.sin(a) * 42);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(30, 58, 138, 0.45)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 6; row++) {
    const y = 182 + row * 19;
    ctx.beginPath();
    ctx.moveTo(32, y);
    ctx.lineTo(row === 5 ? 168 : 222, y);
    ctx.stroke();
  }

  return createCanvasTex(THREE, tracker, canvas);
}

/**
 * 构建三支轮廓鲜明的原著多部件法杖模型（加粗雕花主杆与标志性杖首，清晰可辨）：
 *   'polar'   — 极北圣晶杖（雪银雕杖 + 粗实双弯金银弧爪 + 极北六棱圣晶核 + 晶翼）
 *   'umbral'  — 晦轮杖（深邃蓝金转轴 + 醒目香槟金晦轮大环 + 皇家蓝弦月 + 8 道金针 + 暮金星核）
 *   'sparring'— 冰晶演武杖（皇家蓝雪瓷演武杖 + 四瓣鎏金护萼 + 硕长八面寒晶枪首）
 */
function buildCanonicalStaffModel(THREE, tracker, mats, kind) {
  const root = new THREE.Group();

  // 加粗车削雕花法杖主杆（LatheGeometry 16 段光滑流线 + 握柄浮雕）
  const shaftProfile = [
    new THREE.Vector2(0.005, -0.88),
    new THREE.Vector2(0.044, -0.78),
    new THREE.Vector2(0.028, -0.64),
    new THREE.Vector2(0.032, -0.10),
    new THREE.Vector2(0.040, 0.06),
    new THREE.Vector2(0.030, 0.20),
    new THREE.Vector2(0.034, 0.56),
    new THREE.Vector2(0.058, 0.68),
    new THREE.Vector2(0.038, 0.76),
  ];
  const shaftGeo = tracker.geo(new THREE.LatheGeometry(shaftProfile, 16));
  const shaftMat = kind === 'umbral' ? mats.midnightMetal : kind === 'sparring' ? mats.royalBlueLacquer : mats.silverPorcelain;
  const shaft = new THREE.Mesh(shaftGeo, shaftMat);
  root.add(shaft);

  // 握柄香槟金装饰箍环与底端冰晶配重锤
  [-0.64, -0.06, 0.18, 0.66].forEach((ry, idx) => {
    const ring = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(idx === 3 ? 0.060 : 0.038, 0.011, 8, 20)),
      mats.gold
    );
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    root.add(ring);
  });
  const pommel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.052, 0)), mats.iceCoreSoft);
  pommel.scale.set(0.84, 1.48, 0.84);
  pommel.position.y = -0.94;
  root.add(pommel);

  let coreMat = null;
  let accentRing = null;

  if (kind === 'polar') {
    // 极北圣晶杖：左右双弯粗实香槟金弧月抱爪 + 双侧切面冰翼 + 硕大六棱极北圣晶
    for (const side of [-1, 1]) {
      const prongCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.72, 0),
        new THREE.Vector3(side * 0.19, 0.84, 0),
        new THREE.Vector3(side * 0.26, 1.12, 0),
        new THREE.Vector3(side * 0.11, 1.36, 0),
      ]);
      const prong = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(prongCurve, 18, 0.024, 10, false)), mats.gold);
      root.add(prong);

      const iceBlade = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.048, 0.34, 6)), mats.icePrism);
      iceBlade.position.set(side * 0.25, 1.04, 0);
      iceBlade.rotation.z = -side * 0.28;
      root.add(iceBlade);
    }

    coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x9cdfff,
      emissive: new THREE.Color(0x289ce8),
      emissiveIntensity: 0.64,
      roughness: 0.08,
      metalness: 0.10,
      clearcoat: 1.0,
      flatShading: true,
      transparent: true,
      opacity: 0.92,
    }));
    const core = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.004, -0.24),
      new THREE.Vector2(0.132, -0.03),
      new THREE.Vector2(0.108, 0.14),
      new THREE.Vector2(0.004, 0.30),
    ], 6)), coreMat);
    core.position.y = 1.08;
    root.add(core);

    accentRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.014, 8, 32)), mats.gold);
    accentRing.position.y = 1.08;
    accentRing.rotation.set(0.45, 0.2, 0.32);
    root.add(accentRing);
  } else if (kind === 'umbral') {
    // 晦轮杖：厚实醒目香槟金日蚀晦轮 + 深皇家蓝弦月内环 + 8 道放射金针 + 暮金星核
    const outerWheel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.028, 12, 36)), mats.gold);
    outerWheel.position.y = 1.06;
    const innerCrescent = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.185, 0.022, 10, 28, Math.PI * 1.48)),
      mats.royalBlueLacquer
    );
    innerCrescent.position.y = 1.06;
    innerCrescent.rotation.z = 0.45;
    root.add(outerWheel, innerCrescent);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spoke = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.015, 0.18, 4)), mats.gold);
      spoke.position.set(Math.cos(a) * 0.33, 1.06 + Math.sin(a) * 0.33, 0);
      spoke.rotation.z = a - Math.PI * 0.5;
      root.add(spoke);
    }

    coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4dca0,
      emissive: new THREE.Color(0xc89a42),
      emissiveIntensity: 0.64,
      roughness: 0.14,
      metalness: 0.28,
      clearcoat: 1.0,
      flatShading: true,
    }));
    const core = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.102, 0)), coreMat);
    core.position.y = 1.06;
    root.add(core);

    accentRing = outerWheel;
  } else {
    // 冰晶演武杖：四瓣鎏金雕花护萼 + 硕长八面寒晶演武矛尖
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const petal = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.052, 0.26, 4)), mats.gold);
      petal.position.set(Math.cos(a) * 0.095, 0.84, Math.sin(a) * 0.095);
      petal.rotation.z = -Math.cos(a) * 0.44;
      petal.rotation.x = Math.sin(a) * 0.44;
      root.add(petal);
    }

    coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x98d8ff,
      emissive: new THREE.Color(0x2e7ee8),
      emissiveIntensity: 0.62,
      roughness: 0.09,
      metalness: 0.12,
      clearcoat: 1.0,
      flatShading: true,
      transparent: true,
      opacity: 0.90,
    }));
    const spear = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.112, 0)), coreMat);
    spear.scale.set(0.84, 2.55, 0.84);
    spear.position.y = 1.08;
    root.add(spear);

    accentRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.17, 0.014, 8, 24)), mats.gold);
    accentRing.rotation.x = Math.PI * 0.5;
    accentRing.position.y = 0.88;
    root.add(accentRing);
  }

  return { group: root, coreMat, accentRing };
}

/**
 * R5 ①：悬浮法杖陈列柱群（3 座修长八棱凹槽雪瓷立柱 + 香槟金雕花柱箍 + 3 支原著悬浮法杖）
 *        已去除杂乱的双线框悬环，令极北圣晶杖/晦轮杖/演武杖剪影清晰挺拔
 */
function buildFloatingStaffPedestalTrio(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();
  const glowTex = worldTex?.glowDisc?.() || null;

  // 修长优雅的 32 段雪瓷大理石古典柱台轮廓 + 柱顶香槟金凹槽托杯与双层聚能金环（消除魔杖底部悬空）
  const colProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.35, 0.0),
    new THREE.Vector2(0.34, 0.09),
    new THREE.Vector2(0.28, 0.17),
    new THREE.Vector2(0.22, 0.25),
    new THREE.Vector2(0.165, 0.34),
    new THREE.Vector2(0.150, 1.12),
    new THREE.Vector2(0.20, 1.22),
    new THREE.Vector2(0.27, 1.32),
    new THREE.Vector2(0.24, 1.37),
    new THREE.Vector2(0.005, 1.38),
  ];
  const colGeo = tracker.geo(new THREE.LatheGeometry(colProfile, 32));
  const fluteRibGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.74, 10));
  const blueCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.174, 0.174, 0.12, 32));
  const baseGoldGeo = tracker.geo(new THREE.TorusGeometry(0.275, 0.016, 10, 32));
  const neckGoldGeo = tracker.geo(new THREE.TorusGeometry(0.255, 0.017, 10, 32));

  // 柱顶香槟金凹槽托杯（LatheGeometry 32 段）+ 悬浮聚能双金环
  const socketCupProfile = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.11, 0.05),
    new THREE.Vector2(0.13, 0.12),
    new THREE.Vector2(0.165, 0.20),
    new THREE.Vector2(0.135, 0.21),
    new THREE.Vector2(0.085, 0.11),
    new THREE.Vector2(0.004, 0.08),
  ];
  const socketCupGeo = tracker.geo(new THREE.LatheGeometry(socketCupProfile, 32));
  const socketPetalGeo = tracker.geo(new THREE.ConeGeometry(0.036, 0.18, 5));
  const cradleRingGeo = tracker.geo(new THREE.TorusGeometry(0.22, 0.014, 10, 36));
  const innerFocusRingGeo = tracker.geo(new THREE.TorusGeometry(0.135, 0.011, 8, 32));
  const focusDiscMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const focusDiscGeo = tracker.geo(new THREE.CircleGeometry(0.125, 28));

  const specs = [
    { kind: 'polar',    x: -6.05, z: -3.62, hScale: 1.08, ry: 0.12, haloCol: 0x7dd3fc },
    { kind: 'umbral',   x: -7.50, z: -4.08, hScale: 0.94, ry: 0.34, haloCol: 0xe5c16b },
    { kind: 'sparring', x: -4.72, z: -4.15, hScale: 0.94, ry: -0.14, haloCol: 0x93c5fd },
  ];

  const entries = specs.map((sp, idx) => {
    const pg = new THREE.Group();
    pg.position.set(sp.x, 0, sp.z);
    pg.rotation.y = sp.ry;

    // 必配双层接地接触阴影
    pg.add(H.createContactShadowDecal(tracker, {
      w: 1.24,
      d: 1.24,
      opacity: 0.46,
      y: 0.009,
      color: 0x0b1630,
      shape: 'oval',
    }));

    const col = new THREE.Mesh(colGeo, mats.porcelainMarble);
    col.scale.set(1, sp.hScale, 1);
    col.castShadow = true;
    col.receiveShadow = true;
    pg.add(col);

    // 8 道纤细竖向柱肋（立体凹槽阴影）
    for (let f = 0; f < 8; f++) {
      const a = (f / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(fluteRibGeo, mats.porcelainMarble);
      rib.position.set(Math.cos(a) * 0.156, 0.73 * sp.hScale, Math.sin(a) * 0.156);
      rib.scale.set(1, sp.hScale, 1);
      pg.add(rib);
    }

    const blueBelt = new THREE.Mesh(blueCollarGeo, mats.royalBlue);
    blueBelt.position.y = 0.74 * sp.hScale;
    const goldBase = new THREE.Mesh(baseGoldGeo, mats.gold);
    goldBase.rotation.x = Math.PI * 0.5;
    goldBase.position.y = 0.17 * sp.hScale;
    const goldNeck = new THREE.Mesh(neckGoldGeo, mats.gold);
    goldNeck.rotation.x = Math.PI * 0.5;
    goldNeck.position.y = 1.32 * sp.hScale;
    pg.add(blueBelt, goldBase, goldNeck);

    // 柱顶香槟金凹槽托座（4 瓣雕花托爪 + 凹形金杯 + 双层悬浮聚能金环，彻底承接魔杖底端消除悬空感）
    const topY = 1.38 * sp.hScale;
    const socketCup = new THREE.Mesh(socketCupGeo, mats.gold);
    socketCup.position.y = topY;
    pg.add(socketCup);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const petal = new THREE.Mesh(socketPetalGeo, mats.gold);
      petal.position.set(Math.cos(a) * 0.135, topY + 0.14, Math.sin(a) * 0.135);
      petal.rotation.z = -Math.cos(a) * 0.42;
      petal.rotation.x = Math.sin(a) * 0.42;
      pg.add(petal);
    }

    const cradleRing = new THREE.Mesh(cradleRingGeo, mats.gold);
    cradleRing.rotation.x = Math.PI * 0.5;
    cradleRing.position.y = topY + 0.22;
    const innerFocusRing = new THREE.Mesh(innerFocusRingGeo, mats.gold);
    innerFocusRing.rotation.x = Math.PI * 0.5;
    innerFocusRing.position.y = topY + 0.14;
    const focusDisc = new THREE.Mesh(focusDiscGeo, focusDiscMat);
    focusDisc.rotation.x = -Math.PI * 0.5;
    focusDisc.position.y = topY + 0.145;
    pg.add(cradleRing, innerFocusRing, focusDisc);

    // 悬浮法杖容器（底部晶锤 pommel(-0.94) 精准安坐于凹槽金杯 + 聚能金环正上方 ~0.04m，彻底告别悬空）
    const hoverBaseY = topY + 1.04;
    const hoverRig = new THREE.Group();
    hoverRig.position.y = hoverBaseY;

    const staff = buildCanonicalStaffModel(THREE, tracker, mats, sp.kind);
    staff.group.rotation.z = 0.06 * (idx === 1 ? 1 : idx === 2 ? -1 : 0.35);
    hoverRig.add(staff.group);

    let haloMat = null;
    let haloSp = null;
    if (glowTex) {
      haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: sp.haloCol,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      haloSp = new THREE.Sprite(haloMat);
      haloSp.position.y = 0.65;
      haloSp.scale.set(1.30, 1.65, 1);
      hoverRig.add(haloSp);
    }

    pg.add(hoverRig);
    root.add(pg);

    return {
      spec: sp,
      hoverRig,
      hoverBaseY,
      staff,
      cradleRing,
      innerFocusRing,
      haloMat,
      haloSp,
      phase: idx * 1.85,
      focusBoost: 0,
    };
  });

  let activeFocus = -1;

  return {
    group: root,
    focusStaff(idx) {
      activeFocus = idx % entries.length;
      entries[activeFocus].focusBoost = 1.0;
    },
    update(dt, elapsed, env) {
      const nightF = (env && env.nightFactor !== undefined) ? env.nightFactor : 1;
      const flash = (env && env.lightningFlash) || 0;

      for (let i = 0; i < entries.length; i++) {
        const e = entries[i];
        if (e.focusBoost > 0) e.focusBoost = Math.max(0, e.focusBoost - dt * 0.42);
        const boost = e.focusBoost;
        const spinGain = 1.0 + boost * 2.2;

        e.hoverRig.position.y = e.hoverBaseY + Math.sin(elapsed * 1.65 + e.phase) * 0.035 + boost * 0.14;
        e.staff.group.rotation.y = elapsed * 0.56 * spinGain + e.phase;
        if (e.staff.accentRing) {
          e.staff.accentRing.rotation.z = -elapsed * 0.85 * spinGain + e.phase;
        }
        e.cradleRing.rotation.z = elapsed * 0.52 * spinGain + e.phase;
        if (e.innerFocusRing) {
          e.innerFocusRing.rotation.z = -elapsed * 0.78 * spinGain + e.phase;
        }

        if (e.staff.coreMat) {
          e.staff.coreMat.emissiveIntensity = Math.min(0.84, 0.58 + nightF * 0.10 + boost * 0.14 + flash * 0.08);
        }
        if (e.haloMat && e.haloSp) {
          const breath = 0.88 + 0.12 * Math.sin(elapsed * 2.2 + e.phase);
          e.haloMat.opacity = Math.min(0.46, (0.18 + nightF * 0.08 + boost * 0.18) * breath);
          const hs = 1.24 + boost * 0.42;
          e.haloSp.scale.set(hs, hs * 1.28, 1);
        }
      }
    },
  };
}

/**
 * R5 ②：圣殿哥特星穹谱录鎏金星镜碑（竖构图哥特尖拱雕塑石框 + 鎏金窗棂花饰 + 古典四象限星盘星镜）
 *        彻底替代旧矩形电视框 UI 看板，纯古典哥特高魔雕像质感
 */
function buildDuelChronicleMirrorStand(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();
  root.name = 'duel_chronicle_mirror_stand';

  // 双层强化接地接触 AO 阴影（外层柔和宽影 + 内层深邃核心影）
  root.add(H.createContactShadowDecal(tracker, {
    w: 2.38,
    d: 1.66,
    opacity: 0.38,
    y: 0.008,
    color: 0x08132b,
    shape: 'oval',
  }));
  root.add(H.createContactShadowDecal(tracker, {
    w: 1.56,
    d: 1.04,
    opacity: 0.56,
    y: 0.010,
    color: 0x050c20,
    shape: 'oval',
  }));

  // 1. 阶梯切角哥特雪瓷方台基 + 皇家蓝凹嵌浮雕板 + 锐利香槟金线脚 + 4 支贴角雕花鎏金卷涡支脚（告别圆钝鼓胖压扁圆柱！）
  function makeChamferPlinthGeo(w, d, h, bevel = 0.025) {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const c = Math.min(w, d) * 0.16;
    const sh = new THREE.Shape();
    sh.moveTo(-hw + c, -hd);
    sh.lineTo(hw - c, -hd);
    sh.lineTo(hw, -hd + c);
    sh.lineTo(hw, hd - c);
    sh.lineTo(hw - c, hd);
    sh.lineTo(-hw + c, hd);
    sh.lineTo(-hw, hd - c);
    sh.lineTo(-hw, -hd + c);
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: h,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    }));
    g.rotateX(-Math.PI * 0.5);
    return g;
  }

  const plinthA = new THREE.Mesh(makeChamferPlinthGeo(1.88, 1.08, 0.13, 0.020), mats.porcelainMarble);
  plinthA.position.y = 0.02;
  plinthA.castShadow = true;
  plinthA.receiveShadow = true;

  const plinthFootGold = new THREE.Mesh(makeChamferPlinthGeo(1.92, 1.12, 0.024, 0.008), mats.gold);
  plinthFootGold.position.y = 0.008;

  const plinthBlue = new THREE.Mesh(makeChamferPlinthGeo(1.64, 0.90, 0.08, 0.012), mats.royalBlue);
  plinthBlue.position.y = 0.17;

  const plinthB = new THREE.Mesh(makeChamferPlinthGeo(1.52, 0.78, 0.52, 0.018), mats.porcelainMarble);
  plinthB.position.y = 0.27;
  plinthB.castShadow = true;
  plinthB.receiveShadow = true;

  // 台座正面与背面镶嵌皇家蓝深槽镜板 + 香槟金纤细镶框
  for (const sz of [-1, 1]) {
    const panelBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.34, 0.04)), mats.royalBlue);
    panelBlue.position.set(0, 0.54, sz * 0.402);
    const panelGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.40, 0.022)), mats.gold);
    panelGold.position.set(0, 0.54, sz * 0.396);
    root.add(panelGold, panelBlue);
  }

  const plinthTopCap = new THREE.Mesh(makeChamferPlinthGeo(1.68, 0.92, 0.075, 0.016), mats.porcelainMarble);
  plinthTopCap.position.y = 0.805;

  const plinthGold = new THREE.Mesh(makeChamferPlinthGeo(1.72, 0.96, 0.022, 0.008), mats.gold);
  plinthGold.position.y = 0.892;

  // 四角雕花香槟金卷涡支脚（精准贴合切角方台边角接地，勾勒典雅贵族台座轮廓）
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const footCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.68, 0.74, sz * 0.34),
        new THREE.Vector3(sx * 0.84, 0.46, sz * 0.44),
        new THREE.Vector3(sx * 0.94, 0.14, sz * 0.50),
        new THREE.Vector3(sx * 0.93, 0.035, sz * 0.49),
      ]);
      const footScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(footCurve, 18, 0.022, 10, false)), mats.gold);
      const footBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 12, 10)), mats.gold);
      footBall.position.set(sx * 0.93, 0.036, sz * 0.49);
      root.add(footScroll, footBall);
    }
  }

  root.add(plinthA, plinthBlue, plinthB, plinthTopCap, plinthGold, plinthFootGold);

  // 2. 竖向哥特尖拱雕塑框体（3D 倒角 ExtrudeGeometry 雪瓷拱壁 + 内圈鎏金线脚）
  const baseArchY = 0.90;
  const innerHW = 0.56;
  const outerHW = 0.72;
  const springH = 1.38;
  const innerApex = 2.12;
  const outerApex = 2.34;

  const frameShape = new THREE.Shape();
  frameShape.moveTo(-outerHW, 0);
  frameShape.lineTo(-outerHW, springH);
  frameShape.quadraticCurveTo(-outerHW, springH + (outerApex - springH) * 0.62, 0, outerApex);
  frameShape.quadraticCurveTo(outerHW, springH + (outerApex - springH) * 0.62, outerHW, springH);
  frameShape.lineTo(outerHW, 0);
  frameShape.lineTo(innerHW, 0);
  frameShape.lineTo(innerHW, springH);
  frameShape.quadraticCurveTo(innerHW, springH + (innerApex - springH) * 0.62, 0, innerApex);
  frameShape.quadraticCurveTo(-innerHW, springH + (innerApex - springH) * 0.62, -innerHW, springH);
  frameShape.lineTo(-innerHW, 0);
  frameShape.closePath();

  const frameGeo = tracker.geo(new THREE.ExtrudeGeometry(frameShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.028,
    bevelSegments: 3,
    curveSegments: 24,
  }));
  frameGeo.translate(0, 0, -0.11);
  const frameMesh = new THREE.Mesh(frameGeo, mats.porcelainMarble);
  frameMesh.position.y = baseArchY;
  frameMesh.castShadow = true;
  frameMesh.receiveShadow = true;
  root.add(frameMesh);

  // 拱壁两侧纤细哥特附柱与香槟金小尖塔
  const sideColGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.062, springH + 0.16, 12));
  const sidePinGeo = tracker.geo(new THREE.ConeGeometry(0.055, 0.36, 8));
  [-outerHW - 0.04, outerHW + 0.04].forEach((sx) => {
    const col = new THREE.Mesh(sideColGeo, mats.porcelainMarble);
    col.position.set(sx, baseArchY + (springH + 0.16) * 0.5, 0.02);
    const cap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.016, 8, 16)), mats.gold);
    cap.rotation.x = Math.PI * 0.5;
    cap.position.set(sx, baseArchY + springH + 0.16, 0.02);
    const pin = new THREE.Mesh(sidePinGeo, mats.gold);
    pin.position.set(sx, baseArchY + springH + 0.36, 0.02);
    root.add(col, cap, pin);
  });

  // 内层鎏金哥特尖拱曲线描边 + 拱顶三叶草玫瑰花格窗棂（TubeGeometry 曲线雕塑）
  for (const sgn of [-1, 1]) {
    const archCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(sgn * innerHW, baseArchY + 0.04, 0.095),
      new THREE.Vector3(sgn * innerHW, baseArchY + springH + (innerApex - springH) * 0.60, 0.095),
      new THREE.Vector3(0, baseArchY + innerApex, 0.095)
    );
    const goldRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(archCurve, 22, 0.024, 8, false)), mats.gold);
    root.add(goldRib);

    // 拱顶内侧双弧鎏金哥特窗花翼
    const cuspCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(sgn * innerHW * 0.92, baseArchY + springH + 0.04, 0.092),
      new THREE.Vector3(sgn * innerHW * 0.42, baseArchY + springH + 0.36, 0.092),
      new THREE.Vector3(0, baseArchY + springH + 0.22, 0.092)
    );
    const cuspMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cuspCurve, 14, 0.015, 6, false)), mats.gold);
    root.add(cuspMesh);
  }

  // 拱顶锁石 + 雕塑鎏金八芒星冠顶饰
  const apexRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.018, 8, 24)), mats.gold);
  apexRing.position.set(0, baseArchY + outerApex + 0.16, 0.02);
  const apexStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.088, 0)), mats.icePrism);
  apexStar.scale.set(0.80, 1.55, 0.80);
  apexStar.position.set(0, baseArchY + outerApex + 0.16, 0.02);
  root.add(apexRing, apexStar);

  // 3. 竖向尖拱星镜镜面（实心 depthWrite: true 背板与高清战绩图腾镜面，100% 深度遮挡杜绝后方粒子穿透）
  const mirrorShape = new THREE.Shape();
  mirrorShape.moveTo(-innerHW, 0);
  mirrorShape.lineTo(-innerHW, springH);
  mirrorShape.quadraticCurveTo(-innerHW, springH + (innerApex - springH) * 0.62, 0, innerApex);
  mirrorShape.quadraticCurveTo(innerHW, springH + (innerApex - springH) * 0.62, innerHW, springH);
  mirrorShape.lineTo(innerHW, 0);
  mirrorShape.closePath();

  const backGeo = tracker.geo(new THREE.ExtrudeGeometry(mirrorShape, {
    depth: 0.16,
    bevelEnabled: false,
    curveSegments: 24,
  }));
  backGeo.translate(0, 0, -0.14);
  const backMesh = new THREE.Mesh(backGeo, mats.midnightMetal);
  backMesh.position.y = baseArchY;
  backMesh.castShadow = true;
  backMesh.receiveShadow = true;
  root.add(backMesh);

  const faceGeo = tracker.geo(new THREE.ShapeGeometry(mirrorShape, 28));
  const fPos = faceGeo.attributes.position;
  const fUv = faceGeo.attributes.uv;
  for (let i = 0; i < fPos.count; i++) {
    fUv.setXY(i, (fPos.getX(i) + innerHW) / (innerHW * 2), fPos.getY(i) / innerApex);
  }
  fUv.needsUpdate = true;

  const chronicleTex = createDuelChronicleTexture(THREE, tracker, H);
  let faceMat = null;
  if (chronicleTex) {
    faceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: chronicleTex,
      emissiveMap: chronicleTex,
      emissive: new THREE.Color(0xc2e2ff),
      emissiveIntensity: 0.38,
      roughness: 0.20,
      metalness: 0.16,
      transparent: false,
      depthWrite: true,
      depthTest: true,
    }));
  } else {
    faceMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x132c6b,
      emissive: new THREE.Color(0x1d4ed8),
      emissiveIntensity: 0.34,
      roughness: 0.22,
      metalness: 0.22,
      transparent: false,
      depthWrite: true,
      depthTest: true,
    }));
  }
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.name = 'duel_chronicle_mirror_face';
  faceMesh.position.set(0, baseArchY, 0.045);
  root.add(faceMesh);

  // 4. 前侧半月雕花星瓷托台与悬浮冰晶录笔
  const ledge = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.56, 0.44, 0.08, 20, 1, false, -Math.PI * 0.5, Math.PI)),
    mats.porcelainMarble
  );
  ledge.position.set(0, 0.90, 0.08);
  const ledgeGold = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.55, 0.018, 8, 24, Math.PI)),
    mats.gold
  );
  ledgeGold.rotation.x = Math.PI * 0.5;
  ledgeGold.position.set(0, 0.94, 0.08);
  const stylus = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.062, 0)), mats.icePrism);
  stylus.scale.set(0.62, 2.05, 0.62);
  stylus.position.set(0.32, 1.16, 0.28);
  root.add(ledge, ledgeGold, stylus);

  const glowTex = worldTex?.glowDisc?.() || null;
  let auraMat = null;
  if (glowTex) {
    auraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const aura = new THREE.Sprite(auraMat);
    aura.position.set(0, 2.08, 0.22);
    aura.scale.set(1.65, 2.15, 1);
    root.add(aura);
  }

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      if (inspectPulse > 0) inspectPulse = Math.max(0, inspectPulse - dt * 0.72);
      const nightBoost = ((env && env.nightFactor !== undefined) ? env.nightFactor : 1) * 0.20;
      if (faceMat) {
        faceMat.emissiveIntensity = 0.20 + nightBoost + inspectPulse * 0.48;
      }
      apexStar.rotation.y = elapsed * 0.85;
      stylus.position.y = 1.16 + Math.sin(elapsed * 2.4) * 0.042 + inspectPulse * 0.12;
      stylus.rotation.y = elapsed * (1.1 + inspectPulse * 4.2);
      if (auraMat) {
        auraMat.opacity = Math.min(0.58, 0.12 + nightBoost * 0.22 + inspectPulse * 0.36);
      }
    },
  };
}

/**
 * R5 ③：星瓷观战茶案、伴生鼓凳、下午茶具（H.createTeaServiceSet）与魔导战术手札（H.createDetailedBookstack）
 *        战术批注羊皮纸整齐收拢于茶案桌面，零地面散纸
 */
function buildViewingTeaTableSet(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();
  root.name = 'noble_tea_table_and_stool';

  // 桌底双层接触 AO 阴影
  root.add(H.createContactShadowDecal(tracker, {
    w: 2.22,
    d: 1.62,
    opacity: 0.38,
    y: 0.008,
    color: 0x09142c,
    shape: 'oval',
  }));
  root.add(H.createContactShadowDecal(tracker, {
    w: 1.24,
    d: 1.02,
    opacity: 0.54,
    y: 0.010,
    color: 0x050c1e,
    shape: 'oval',
  }));

  // 32 段雕花雪瓷柱脚 + 洛可可香槟金三脚贵族卷足 + 金球垫脚 + 三向雕花金环撑
  const legProfile = [
    new THREE.Vector2(0.005, 0.02),
    new THREE.Vector2(0.22, 0.04),
    new THREE.Vector2(0.18, 0.12),
    new THREE.Vector2(0.10, 0.20),
    new THREE.Vector2(0.145, 0.34),
    new THREE.Vector2(0.095, 0.48),
    new THREE.Vector2(0.140, 0.58),
    new THREE.Vector2(0.22, 0.68),
    new THREE.Vector2(0.005, 0.70),
  ];
  const stem = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(legProfile, 32)), mats.porcelainMarble);
  stem.castShadow = true;
  const stemGoldWaist = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.146, 0.015, 10, 32)), mats.gold);
  stemGoldWaist.rotation.x = Math.PI * 0.5;
  stemGoldWaist.position.y = 0.34;
  const stemBlueRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.102, 0.014, 10, 32)), mats.royalBlue);
  stemBlueRing.rotation.x = Math.PI * 0.5;
  stemBlueRing.position.y = 0.48;
  const tripodRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.29, 0.014, 8, 32)), mats.gold);
  tripodRing.rotation.x = Math.PI * 0.5;
  tripodRing.position.y = 0.20;
  root.add(stem, stemGoldWaist, stemBlueRing, tripodRing);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const c = Math.cos(a);
    const s = Math.sin(a);
    // 洛可可 S 形雕花香槟金三脚主腿
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(c * 0.12, 0.56, s * 0.12),
      new THREE.Vector3(c * 0.24, 0.38, s * 0.24),
      new THREE.Vector3(c * 0.31, 0.20, s * 0.31),
      new THREE.Vector3(c * 0.46, 0.08, s * 0.46),
      new THREE.Vector3(c * 0.49, 0.03, s * 0.49),
    ]);
    const strut = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legCurve, 18, 0.024, 10, false)), mats.gold);
    const footOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.034, 14, 10)), mats.gold);
    footOrb.position.set(c * 0.49, 0.034, s * 0.49);
    // 桌面下优雅雕花金托涡臂
    const underCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(c * 0.14, 0.58, s * 0.14),
      new THREE.Vector3(c * 0.36, 0.65, s * 0.36),
      new THREE.Vector3(c * 0.58, 0.68, s * 0.44),
    ]);
    const underBrace = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(underCurve, 12, 0.015, 8, false)), mats.gold);
    root.add(strut, footOrb, underBrace);
  }

  // 48 段光滑椭圆雪瓷桌面 + 皇家蓝釉裙边 + 双层香槟金雕花包边
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.78, 0.74, 0.068, 48)), mats.porcelainMarble);
  tableTop.scale.set(1.18, 1.0, 0.82);
  tableTop.position.y = 0.726;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;

  const rimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.78, 0.020, 12, 48)), mats.gold);
  rimGold.rotation.x = Math.PI * 0.5;
  rimGold.scale.set(1.18, 0.82, 1.0);
  rimGold.position.y = 0.752;

  const rimGoldLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.72, 0.014, 10, 48)), mats.gold);
  rimGoldLow.rotation.x = Math.PI * 0.5;
  rimGoldLow.scale.set(1.18, 0.82, 1.0);
  rimGoldLow.position.y = 0.662;

  const apronBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.72, 0.70, 0.050, 40)), mats.royalBlue);
  apronBlue.scale.set(1.18, 1.0, 0.82);
  apronBlue.position.y = 0.685;
  root.add(tableTop, rimGold, rimGoldLow, apronBlue);

  const surfaceY = 0.760;

  // 桌左：贵族雪瓷下午茶具（后撤至 (-0.26, surfaceY, -0.06)）+ 细化雕花银茶具配件（前移至 (-0.22, surfaceY+0.008, 0.39) 彻底分离边沿零互切！）
  const teaSet = H.createTeaServiceSet(tracker, {
    scale: 0.90,
    cups: 2,
    includeStand: true,
    laceDoily: true,
    withSteam: true,
  });
  teaSet.position.set(-0.26, surfaceY, -0.06);
  teaSet.rotation.y = 0.18;
  root.add(teaSet);

  const silverTray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.17, 0.15, 0.012, 28)), mats.silverPorcelain);
  silverTray.scale.set(1.35, 1.0, 0.85);
  silverTray.position.set(-0.22, surfaceY + 0.008, 0.39);
  const silverTrayRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.168, 0.006, 8, 28)), mats.gold);
  silverTrayRim.rotation.x = Math.PI * 0.5;
  silverTrayRim.scale.set(1.35, 0.85, 1.0);
  silverTrayRim.position.set(-0.22, surfaceY + 0.015, 0.39);
  const sugarBowl = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.054, 0.038),
    new THREE.Vector2(0.044, 0.072),
    new THREE.Vector2(0.026, 0.094),
    new THREE.Vector2(0.003, 0.104),
  ], 20)), mats.silverPorcelain);
  sugarBowl.position.set(-0.28, surfaceY + 0.014, 0.39);
  const sugarFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.011, 10, 8)), mats.gold);
  sugarFinial.position.set(-0.28, surfaceY + 0.125, 0.39);
  const creamer = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, 0.0),
    new THREE.Vector2(0.028, 0.0),
    new THREE.Vector2(0.040, 0.036),
    new THREE.Vector2(0.030, 0.076),
    new THREE.Vector2(0.034, 0.088),
  ], 18)), mats.silverPorcelain);
  creamer.position.set(-0.14, surfaceY + 0.014, 0.38);
  const spoonStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 8)), mats.gold);
  spoonStem.rotation.z = Math.PI * 0.5;
  spoonStem.rotation.y = 0.25;
  spoonStem.position.set(-0.20, surfaceY + 0.018, 0.46);
  root.add(silverTray, silverTrayRim, sugarBowl, sugarFinial, creamer, spoonStem);

  // 桌右：精装魔导战术手札与摊开批注（H.createDetailedBookstack）
  const tacticsStack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.68,
    seed: 73,
    withShadow: true,
  });
  tacticsStack.position.set(0.30, surfaceY, -0.05);
  tacticsStack.rotation.y = -0.42;
  root.add(tacticsStack);

  // 整齐叠放于茶案桌面的战术羊皮纸批注散页（压在寒晶镇纸之下，绝不散落镜面地板）
  const noteTex = createParchmentNoteTexture(THREE, tracker);
  const noteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbf6ea,
    ...(noteTex ? { map: noteTex } : {}),
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const noteGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.30));
  noteGeo.rotateX(-Math.PI * 0.5);
  const tableNotes = [
    { x: 0.48, y: surfaceY + 0.004, z: 0.14, ry: 0.24 },
    { x: 0.50, y: surfaceY + 0.008, z: 0.13, ry: -0.14 },
    { x: 0.52, y: surfaceY + 0.012, z: 0.12, ry: 0.08 },
  ];
  for (let i = 0; i < tableNotes.length; i++) {
    const tn = tableNotes[i];
    const sheet = new THREE.Mesh(noteGeo, noteMat);
    sheet.position.set(tn.x, tn.y, tn.z);
    sheet.rotation.y = tn.ry;
    root.add(sheet);
  }

  // 寒晶镇纸与微光符印（交互响应主体，压在桌面羊皮手札上，控曝 <= 0.72）
  const weightMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xa6e0ff,
    emissive: new THREE.Color(0x289ce8),
    emissiveIntensity: 0.56,
    roughness: 0.09,
    clearcoat: 1.0,
    flatShading: true,
    transparent: true,
    opacity: 0.92,
  }));
  const paperweight = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.054, 0)), weightMat);
  paperweight.scale.set(0.95, 1.35, 0.95);
  paperweight.position.set(0.51, surfaceY + 0.088, 0.12);
  root.add(paperweight);

  const glowTex = worldTex?.glowDisc?.() || null;
  let noteGlintMat = null;
  let noteGlint = null;
  if (glowTex) {
    noteGlintMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    noteGlint = new THREE.Sprite(noteGlintMat);
    noteGlint.position.set(0.50, surfaceY + 0.19, 0.12);
    noteGlint.scale.set(0.46, 0.46, 1);
    root.add(noteGlint);
  }

  // 旁侧 32 段精致软垫雕花圆凳（雪瓷雕花凳身 + 8 道香槟金浮雕肋 + 饱满簇绒皇家蓝丝绒圆垫 + 金滚边流苏 + 双层接触影）
  const stool = new THREE.Group();
  stool.position.set(1.04, 0, 0.32);
  stool.add(H.createContactShadowDecal(tracker, {
    w: 0.92,
    d: 0.92,
    opacity: 0.36,
    y: 0.008,
    color: 0x09142c,
    shape: 'oval',
  }));
  stool.add(H.createContactShadowDecal(tracker, {
    w: 0.58,
    d: 0.58,
    opacity: 0.54,
    y: 0.010,
    color: 0x050c1e,
    shape: 'oval',
  }));
  const stoolProfile = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.042),
    new THREE.Vector2(0.18, 0.105),
    new THREE.Vector2(0.245, 0.205),
    new THREE.Vector2(0.235, 0.295),
    new THREE.Vector2(0.21, 0.355),
    new THREE.Vector2(0.23, 0.372),
    new THREE.Vector2(0.004, 0.372),
  ];
  const stoolBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stoolProfile, 32)), mats.porcelainMarble);
  stoolBody.castShadow = true;
  stoolBody.receiveShadow = true;
  const stoolBaseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.232, 0.013, 8, 32)), mats.gold);
  stoolBaseGold.rotation.x = Math.PI * 0.5;
  stoolBaseGold.position.y = 0.028;
  const stoolGoldTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.232, 0.014, 10, 32)), mats.gold);
  stoolGoldTop.rotation.x = Math.PI * 0.5;
  stoolGoldTop.position.y = 0.368;
  const stoolGoldTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.246, 0.010, 8, 32)), mats.gold);
  stoolGoldTrim.rotation.x = Math.PI * 0.5;
  stoolGoldTrim.position.y = 0.412;

  // 蓬松弧面饱满皇家蓝丝绒圆软垫 + 中央香槟金簇绒扣（座顶严格校准至 0.460m，与 0.76m 茶案及 1.65m 主角比例严丝合缝）
  const cushionProfile = [
    new THREE.Vector2(0.004, 0.370),
    new THREE.Vector2(0.242, 0.374),
    new THREE.Vector2(0.254, 0.405),
    new THREE.Vector2(0.238, 0.436),
    new THREE.Vector2(0.165, 0.456),
    new THREE.Vector2(0.052, 0.460),
    new THREE.Vector2(0.004, 0.448),
  ];
  const cushion = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(cushionProfile, 32)), mats.royalBlue);
  cushion.castShadow = true;
  const tuftButton = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 12, 10)), mats.gold);
  tuftButton.scale.set(1.0, 0.55, 1.0);
  tuftButton.position.y = 0.454;

  // 凳身 8 道香槟金竖向雕花浮肋
  const stoolRibGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.25, 10));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(stoolRibGeo, mats.gold);
    rib.position.set(Math.cos(a) * 0.238, 0.20, Math.sin(a) * 0.238);
    stool.add(rib);
  }
  stool.add(stoolBody, stoolBaseGold, stoolGoldTop, stoolGoldTrim, cushion, tuftButton);
  root.add(stool);

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 2.4;
    },
    update(dt, elapsed, env) {
      teaSet.update(elapsed);
      tacticsStack.update(elapsed);

      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const lift = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 2.4) * Math.PI) : 0;
      const nightBoost = ((env && env.nightFactor !== undefined) ? env.nightFactor : 1) * 0.12;

      paperweight.position.y = surfaceY + 0.088 + lift * 0.14 + Math.sin(elapsed * 2.2) * 0.012;
      paperweight.rotation.y = elapsed * (0.95 + lift * 3.8);
      weightMat.emissiveIntensity = Math.min(0.84, 0.52 + nightBoost + lift * 0.20);

      if (noteGlintMat && noteGlint) {
        noteGlintMat.opacity = Math.min(0.56, 0.16 + nightBoost * 0.24 + lift * 0.28);
        const sc = 0.46 + lift * 0.38 + 0.04 * Math.sin(elapsed * 3.0);
        noteGlint.scale.set(sc, sc, 1);
      }
    },
  };
}

/**
 * R5 ④：雪瓷白 + 香槟金冰晶浮光灯柱（彻底替代跨场景违和黑铁复古街灯，严禁新增 PointLight）
 *        32 段雕花雪瓷灯柱 + 皇家蓝釉带 + 闭合焊接香槟金灯笼弧爪 + 深蓝冰青切面浮光棱晶灯芯
 */
function buildPrismCrystalLantern(THREE, tracker, H, worldTex, mats, { height = 3.15, idx = 0 } = {}) {
  const root = new THREE.Group();
  root.name = `starfrost_crystal_lamp_${idx}`;

  // 双层扎实接地接触 AO 阴影
  root.add(H.createContactShadowDecal(tracker, {
    w: 1.56,
    d: 1.56,
    opacity: 0.36,
    y: 0.008,
    color: 0x09142c,
    shape: 'oval',
  }));
  root.add(H.createContactShadowDecal(tracker, {
    w: 0.96,
    d: 0.96,
    opacity: 0.52,
    y: 0.010,
    color: 0x050c1e,
    shape: 'oval',
  }));

  // 32 段雕花雪瓷灯柱基座与收腰修长雪瓷柱身
  const h = Math.max(2.4, height);
  const shaftProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.44, 0.0),
    new THREE.Vector2(0.42, 0.09),
    new THREE.Vector2(0.35, 0.18),
    new THREE.Vector2(0.28, 0.28),
    new THREE.Vector2(0.16, 0.44),
    new THREE.Vector2(0.115, 0.72),
    new THREE.Vector2(0.145, 0.80),
    new THREE.Vector2(0.102, 0.92),
    new THREE.Vector2(0.088, h * 0.62),
    new THREE.Vector2(0.118, h * 0.66),
    new THREE.Vector2(0.082, h * 0.70),
    new THREE.Vector2(0.076, h - 0.26),
    new THREE.Vector2(0.155, h - 0.12),
    new THREE.Vector2(0.235, h - 0.02),
    new THREE.Vector2(0.20, h + 0.04),
    new THREE.Vector2(0.005, h + 0.04),
  ];
  const column = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(shaftProfile, 32)), mats.porcelainMarble);
  column.castShadow = true;
  column.receiveShadow = true;

  const plinthBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.39, 0.08, 32)), mats.royalBlue);
  plinthBlue.position.y = 0.16;
  const waistBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.122, 0.122, 0.08, 32)), mats.royalBlue);
  waistBlue.position.y = h * 0.66;
  root.add(column, plinthBlue, waistBlue);

  // 多道香槟金车削柱箍与 4 道雪瓷柱身鎏金纵肋
  [
    [0.28, 0.285, 0.020],
    [0.80, 0.148, 0.016],
    [h * 0.66, 0.126, 0.015],
    [h + 0.02, 0.238, 0.020],
  ].forEach(([ry, r, tube]) => {
    const gRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r, tube, 10, 32)), mats.gold);
    gRing.rotation.x = Math.PI * 0.5;
    gRing.position.y = ry;
    root.add(gRing);
  });

  const fluteGoldGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.010, h - 1.25, 8));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const rib = new THREE.Mesh(fluteGoldGeo, mats.gold);
    rib.position.set(Math.cos(a) * 0.095, 0.92 + (h - 1.25) * 0.5, Math.sin(a) * 0.095);
    root.add(rib);
  }

  // 顶部闭合焊接香槟金浮光灯笼笼架（下托环 -> 4 根弧爪 -> 顶冠金环 + 顶尖，100% 闭环零断管）
  const topCrownY = h + 0.72;
  const topCrownRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.016, 10, 32)), mats.gold);
  topCrownRing.rotation.x = Math.PI * 0.5;
  topCrownRing.position.y = topCrownY;
  const topFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.24, 8)), mats.gold);
  topFinial.position.y = topCrownY + 0.14;
  root.add(topCrownRing, topFinial);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cageCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.22, h + 0.02, sa * 0.22),
      new THREE.Vector3(ca * 0.29, h + 0.26, sa * 0.29),
      new THREE.Vector3(ca * 0.27, h + 0.54, sa * 0.27),
      new THREE.Vector3(ca * 0.18, topCrownY, sa * 0.18),
    ]);
    const strut = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cageCurve, 16, 0.014, 8, false)), mats.gold);
    root.add(strut);
  }

  // 浮光灯笼内部：深蓝 -> 冰晶青切面浮光棱晶灯芯（emissiveIntensity <= 0.72 防过曝烧白）+ 旋转金环
  const anchorY = h + 0.38;
  const rig = new THREE.Group();
  rig.position.y = anchorY;

  const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x92d8ff,
    emissive: new THREE.Color(0x289ae8),
    emissiveIntensity: 0.60,
    roughness: 0.09,
    metalness: 0.10,
    clearcoat: 1.0,
    flatShading: true,
    transparent: true,
    opacity: 0.90,
  }));
  const crystal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, -0.22),
    new THREE.Vector2(0.115, -0.04),
    new THREE.Vector2(0.105, 0.08),
    new THREE.Vector2(0.004, 0.24),
  ], 6)), crystalMat);
  const orbit = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.012, 8, 28)), mats.gold);
  orbit.rotation.x = Math.PI * 0.38;
  rig.add(crystal, orbit);

  const glowTex = worldTex?.glowDisc?.() || null;
  let haloMat = null;
  let halo = null;
  if (glowTex) {
    haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    halo = new THREE.Sprite(haloMat);
    halo.scale.set(1.38, 1.38, 1);
    rig.add(halo);
  }
  root.add(rig);

  return {
    group: root,
    update(elapsed, env) {
      const nightF = (env && env.nightFactor !== undefined) ? env.nightFactor : 1;
      const duskF = (env && env.duskFactor) || 0;
      const flash = (env && env.lightningFlash) || 0;
      const breath = 0.90 + 0.10 * Math.sin(elapsed * 2.1 + idx * 1.4);

      rig.position.y = anchorY + Math.sin(elapsed * 2.1 + idx * 1.1) * 0.032;
      crystal.rotation.y = elapsed * 0.90 + idx;
      orbit.rotation.z = -elapsed * 0.78 + idx;
      orbit.rotation.y = elapsed * 0.52;
      crystalMat.emissiveIntensity = Math.min(0.72, (0.52 + nightF * 0.12 + duskF * 0.06) * breath + flash * 0.08);
      if (haloMat && halo) {
        haloMat.opacity = Math.min(0.42, (0.20 + nightF * 0.12 + duskF * 0.06) * breath);
        const hs = 1.30 + nightF * 0.18 + 0.06 * breath;
        halo.scale.set(hs, hs, 1);
      }
    },
  };
}

/**
 * R6：雕花高足雪瓷霜雪百合宝瓶（32 段古典高足花瓶 + 皇家蓝釉带 + 双弯鎏金卷耳 + 纯 3D 冰晶霜雪百合花簇）
 *     彻底移除低模灰泥球花盆（不再使用 H.createLayeredFoliageCluster）
 */
function buildFrostBloomPlanter(THREE, tracker, H, mats, { seed = 1 } = {}) {
  const root = new THREE.Group();
  root.name = `frost_lily_urn_${seed}`;

  root.add(H.createContactShadowDecal(tracker, {
    w: 1.34,
    d: 1.34,
    opacity: 0.36,
    y: 0.008,
    color: 0x09142c,
    shape: 'oval',
  }));
  root.add(H.createContactShadowDecal(tracker, {
    w: 0.84,
    d: 0.84,
    opacity: 0.50,
    y: 0.010,
    color: 0x050c1e,
    shape: 'oval',
  }));

  // 32 段古典高足雕花雪瓷宝瓶轮廓（高 0.82m）
  const urnProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.34, 0.0),
    new THREE.Vector2(0.32, 0.065),
    new THREE.Vector2(0.22, 0.14),
    new THREE.Vector2(0.135, 0.24),
    new THREE.Vector2(0.16, 0.33),
    new THREE.Vector2(0.29, 0.45),
    new THREE.Vector2(0.39, 0.57),
    new THREE.Vector2(0.36, 0.68),
    new THREE.Vector2(0.44, 0.77),
    new THREE.Vector2(0.40, 0.82),
    new THREE.Vector2(0.33, 0.77),
    new THREE.Vector2(0.005, 0.68),
  ];
  const urn = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(urnProfile, 32)), mats.porcelainMarble);
  urn.castShadow = true;
  urn.receiveShadow = true;

  const footGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.31, 0.017, 10, 32)), mats.gold);
  footGold.rotation.x = Math.PI * 0.5;
  footGold.position.y = 0.065;

  const waistBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.395, 0.375, 0.09, 32)), mats.royalBlue);
  waistBlue.position.y = 0.58;

  const rimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.422, 0.020, 10, 36)), mats.gold);
  rimGold.rotation.x = Math.PI * 0.5;
  rimGold.position.y = 0.79;

  // 瓶口纯净冰晶碎雪衬底（替代灰泥土球）
  const frostBed = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.32, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.48)), mats.iceCoreSoft);
  frostBed.scale.set(1.0, 0.32, 1.0);
  frostBed.position.y = 0.70;

  root.add(urn, footGold, waistBlue, rimGold, frostBed);

  // 左右对称古典鎏金卷草花瓶耳
  for (const sgn of [-1, 1]) {
    const earCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.35, 0.48, 0),
      new THREE.Vector3(sgn * 0.50, 0.55, 0),
      new THREE.Vector3(sgn * 0.49, 0.70, 0),
      new THREE.Vector3(sgn * 0.38, 0.74, 0),
    ]);
    const ear = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(earCurve, 16, 0.017, 10, false)), mats.gold);
    root.add(ear);
  }

  // 优雅银冰弯曲细长百合叶（8 枚舒展弯弧叶，通透冰青银蓝质感，告别圆球灰泥团）
  const leafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8cc8f2,
    emissive: new THREE.Color(0x1e5ea8),
    emissiveIntensity: 0.24,
    roughness: 0.28,
    metalness: 0.14,
    side: THREE.DoubleSide,
  }));
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.055, 0.16, 0.028, 0.34);
  leafShape.quadraticCurveTo(0, 0.46, 0, 0.49);
  leafShape.quadraticCurveTo(0, 0.46, -0.028, 0.34);
  leafShape.quadraticCurveTo(-0.055, 0.16, 0, 0);
  const leafGeo = tracker.geo(new THREE.ShapeGeometry(leafShape, 8));
  // 为叶片赋予自然下垂弧度
  const lPos = leafGeo.attributes.position;
  for (let i = 0; i < lPos.count; i++) {
    const ly = lPos.getY(i);
    const t = ly / 0.49;
    lPos.setZ(i, Math.sin(t * Math.PI * 0.85) * 0.06 + t * t * 0.14);
  }
  lPos.needsUpdate = true;
  leafGeo.computeVertexNormals();

  const leavesGroup = new THREE.Group();
  leavesGroup.position.y = 0.74;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + seed * 0.42;
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(Math.cos(a) * 0.12, 0.0, Math.sin(a) * 0.12);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = -a + Math.PI * 0.5;
    leaf.rotation.x = 0.52 + (i % 3) * 0.18;
    const lsc = 0.84 + (i % 3) * 0.16;
    leaf.scale.set(lsc, lsc, lsc);
    leavesGroup.add(leaf);
  }
  root.add(leavesGroup);

  // 6 朵立体雕琢冰晶霜雪百合花簇（纤细弯弧花茎 + 6 瓣弯曲百合冰瓷花冠 + 香槟金花蕊）
  const lilyPetalShape = new THREE.Shape();
  lilyPetalShape.moveTo(0, 0);
  lilyPetalShape.quadraticCurveTo(0.056, 0.08, 0.036, 0.18);
  lilyPetalShape.quadraticCurveTo(0, 0.25, 0, 0.27);
  lilyPetalShape.quadraticCurveTo(0, 0.25, -0.036, 0.18);
  lilyPetalShape.quadraticCurveTo(-0.056, 0.08, 0, 0);
  const lilyPetalGeo = tracker.geo(new THREE.ShapeGeometry(lilyPetalShape, 8));
  const lpPos = lilyPetalGeo.attributes.position;
  for (let i = 0; i < lpPos.count; i++) {
    const py = lpPos.getY(i);
    const t = py / 0.27;
    lpPos.setZ(i, t * t * 0.10);
  }
  lpPos.needsUpdate = true;
  lilyPetalGeo.computeVertexNormals();

  const stamenStemGeo = tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.10, 6));
  const antherGeo = tracker.geo(new THREE.OctahedronGeometry(0.015, 0));
  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9cd4f5,
    roughness: 0.34,
    metalness: 0.16,
  }));

  const lilySpecs = [
    { x: 0.0,   y: 1.24, z: 0.0,   tiltX: 0.06,  tiltZ: 0.04,  sc: 1.12 },
    { x: 0.22,  y: 1.12, z: 0.12,  tiltX: 0.28,  tiltZ: -0.34, sc: 0.94 },
    { x: -0.22, y: 1.10, z: 0.14,  tiltX: 0.30,  tiltZ: 0.36,  sc: 0.92 },
    { x: 0.16,  y: 1.08, z: -0.20, tiltX: -0.32, tiltZ: -0.28, sc: 0.90 },
    { x: -0.18, y: 1.11, z: -0.18, tiltX: -0.28, tiltZ: 0.30,  sc: 0.92 },
    { x: 0.02,  y: 1.02, z: 0.25,  tiltX: 0.42,  tiltZ: 0.02,  sc: 0.84 },
  ];
  const blooms = [];
  for (let b = 0; b < lilySpecs.length; b++) {
    const ls = lilySpecs[b];
    // 弯曲花茎连接瓶口与花蒂
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ls.x * 0.25, 0.72, ls.z * 0.25),
      new THREE.Vector3(ls.x * 0.65, 0.72 + (ls.y - 0.72) * 0.55, ls.z * 0.65),
      new THREE.Vector3(ls.x, ls.y, ls.z),
    ]);
    const stemMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 10, 0.011, 6, false)), stemMat);
    root.add(stemMesh);

    const bg = new THREE.Group();
    bg.position.set(ls.x, ls.y, ls.z);
    bg.rotation.set(ls.tiltX, seed * 0.7 + b * 1.1, ls.tiltZ);
    bg.scale.setScalar(ls.sc);

    // 六瓣交错立体冰瓷霜雪百合花冠
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      const pWrap = new THREE.Group();
      pWrap.rotation.y = a;
      const pet = new THREE.Mesh(lilyPetalGeo, p % 2 === 0 ? mats.frostPetalWhite : mats.frostPetalCyan);
      pet.rotation.x = p % 2 === 0 ? 0.62 : 0.82;
      pWrap.add(pet);
      bg.add(pWrap);
    }
    // 3 根纤细香槟金花蕊与冰晶露珠
    for (let s = 0; s < 3; s++) {
      const sa = (s / 3) * Math.PI * 2;
      const st = new THREE.Mesh(stamenStemGeo, mats.gold);
      st.position.set(Math.cos(sa) * 0.018, 0.055, Math.sin(sa) * 0.018);
      st.rotation.set(Math.sin(sa) * 0.22, 0, -Math.cos(sa) * 0.22);
      const an = new THREE.Mesh(antherGeo, mats.gold);
      an.position.set(Math.cos(sa) * 0.032, 0.105, Math.sin(sa) * 0.032);
      bg.add(st, an);
    }
    root.add(bg);
    blooms.push({ group: bg, baseRx: ls.tiltX, baseRz: ls.tiltZ, phase: seed + b * 1.15 });
  }

  return {
    group: root,
    update(elapsed) {
      leavesGroup.rotation.y = Math.sin(elapsed * 0.75 + seed) * 0.035;
      for (let i = 0; i < blooms.length; i++) {
        const bl = blooms[i];
        bl.group.rotation.x = bl.baseRx + Math.sin(elapsed * 1.25 + bl.phase) * 0.04;
        bl.group.rotation.z = bl.baseRz + Math.cos(elapsed * 1.05 + bl.phase) * 0.04;
      }
    },
  };
}

/**
 * R6：阿斯拉与维斯特利亚差异化纹章立旗（32 段雪瓷旗座 + 香槟金立杆 + 差异化纹章/下摆/垂褶 + 双层强化接地影）
 */
function buildStandingRoyalBanner(THREE, tracker, H, mats, {
  phase = 0,
  textureKey = 'banner_asra_ice',
  width = 0.76,
  height = 1.48,
  hemStyle = 'pointed',
  pleats = 3,
  foldDepth = 0.054,
  swayMult = 1.0,
} = {}) {
  const root = new THREE.Group();

  // 双层强化接地 AO 阴影，彻底消除旗座悬浮感
  root.add(H.createContactShadowDecal(tracker, {
    w: 1.24,
    d: 1.24,
    opacity: 0.36,
    y: 0.008,
    color: 0x09142c,
    shape: 'oval',
  }));
  root.add(H.createContactShadowDecal(tracker, {
    w: 0.70,
    d: 0.70,
    opacity: 0.56,
    y: 0.010,
    color: 0x050c1e,
    shape: 'oval',
  }));

  const footProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.26, 0.07),
    new THREE.Vector2(0.20, 0.14),
    new THREE.Vector2(0.11, 0.24),
    new THREE.Vector2(0.045, 0.31),
  ];
  const foot = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(footProfile, 32)), mats.porcelainMarble);
  foot.castShadow = true;
  foot.receiveShadow = true;
  const footBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.215, 0.235, 0.055, 32)), mats.royalBlue);
  footBlue.position.y = 0.095;
  const footGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.205, 0.015, 10, 32)), mats.gold);
  footGold.rotation.x = Math.PI * 0.5;
  footGold.position.y = 0.145;
  // 香槟金与雪银立杆（融入雪瓷金蓝圣殿审美）
  const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.032, 2.58, 16)), mats.silverPorcelain);
  pole.position.y = 1.44;
  const poleGoldMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.010, 8, 16)), mats.gold);
  poleGoldMid.rotation.x = Math.PI * 0.5;
  poleGoldMid.position.y = 1.25;
  const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.078, 0)), mats.gold);
  finial.scale.set(0.85, 1.55, 0.85);
  finial.position.y = 2.82;
  root.add(foot, footBlue, footGold, pole, poleGoldMid, finial);

  const banner = typeof H.createHeraldicBannerMesh === 'function'
    ? H.createHeraldicBannerMesh(tracker, {
        textureKey,
        width,
        height,
        hemStyle: 'straight',
        pleats,
        foldDepth,
        withRod: true,
        withFringe: false,
        withBrackets: true,
        goldColor: 0xe5c16b,
        anchor: 'top',
      })
    : H.createDrapedFabricBanner(tracker, {
        style: 'banner',
        width,
        height,
        primaryColor: '#1658eb',
        accentColor: '#e5c16b',
        emblem: 'crystal',
        pleats,
        foldDepth,
        swallowtail: false,
        fringe: true,
        withRod: true,
        anchor: 'top',
      });
  if (banner.clothMat && banner.artTex) {
    banner.clothMat.emissiveMap = banner.artTex;
    banner.clothMat.emissive = new THREE.Color(0xdbeafe);
    banner.clothMat.emissiveIntensity = 0.14;
  }
  banner.position.set(0, 2.60, 0.06);
  root.add(banner);

  return {
    group: root,
    update(elapsed, env) {
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.28;
      banner.sway(elapsed * swayMult + phase, (0.45 + wind * 1.35) * swayMult);
    },
  };
}

/* ============================================================================
 * 物品景增强主入口 enhanceProps(THREE, ctx, built)
 * ============================================================================ */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dream_duel_arena_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  const marblePbr = safeMarblePbr(worldTex);

  // 严格统一色彩语言：雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青 (#7dd3fc) · 均衡香槟金 (#f4d78e)
  const mats = {
    porcelainMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f8ff,
      ...(marblePbr ? {
        bumpMap: marblePbr.bumpMap,
        bumpScale: 0.012,
        normalMap: marblePbr.normalMap,
        roughnessMap: marblePbr.roughnessMap,
      } : {}),
      roughness: 0.34,
      metalness: 0.05,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.05,
    })),
    silverPorcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      roughness: 0.26,
      metalness: 0.44,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.08,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.34,
      metalness: 0.20,
      emissive: new THREE.Color(0x1658eb),
      emissiveIntensity: 0.16,
    })),
    royalBlueLacquer: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1a56e0,
      roughness: 0.26,
      metalness: 0.38,
      emissive: new THREE.Color(0x1658eb),
      emissiveIntensity: 0.14,
    })),
    midnightMetal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1f3666,
      roughness: 0.34,
      metalness: 0.56,
      emissive: new THREE.Color(0x0f1f44),
      emissiveIntensity: 0.14,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4d78e,
      roughness: 0.28,
      metalness: 0.62,
      emissive: new THREE.Color(0x8f6b24),
      emissiveIntensity: 0.28,
    })),
    icePrism: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbfe9ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.56,
      roughness: 0.08,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.84,
    })),
    iceCoreSoft: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.52,
      roughness: 0.14,
    })),
    frostPetalWhite: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf5fbff,
      emissive: new THREE.Color(0xbae6fd),
      emissiveIntensity: 0.40,
      roughness: 0.24,
      metalness: 0.04,
    })),
    frostPetalCyan: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4f1ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.46,
      roughness: 0.18,
      metalness: 0.06,
    })),
  };

  // ==========================================================================
  // 1. R5 ① 悬浮法杖陈列柱群（极北圣晶杖 / 晦轮杖 / 冰晶演武杖）
  // ==========================================================================
  const staffTrio = buildFloatingStaffPedestalTrio(THREE, tracker, H, worldTex, mats);
  group.add(staffTrio.group);

  // ==========================================================================
  // 2. R5 ② 圣殿哥特星穹谱录鎏金星镜碑（东后翼对称落位 x=+5.95, z=-3.75）
  // ==========================================================================
  const mirrorStand = buildDuelChronicleMirrorStand(THREE, tracker, H, worldTex, mats);
  mirrorStand.group.position.set(5.95, 0, -3.75);
  mirrorStand.group.rotation.y = -0.26;
  group.add(mirrorStand.group);

  // ==========================================================================
  // 3. R5 ③ 星瓷观战茶案与魔导战术手札（东前观战外缘 x=+6.95, z=+4.15，完整撤出 walkBounds maxZ=+2.9）
  // ==========================================================================
  const teaTable = buildViewingTeaTableSet(THREE, tracker, H, worldTex, mats);
  teaTable.group.position.set(6.95, 0, 4.15);
  teaTable.group.rotation.y = -0.34;
  group.add(teaTable.group);

  // ==========================================================================
  // 4. R5 ④ 4 盏雪瓷白+香槟金冰晶浮光灯柱（零新增 PointLight，全面错开记忆碑 >= 4.9m）
  // ==========================================================================
  const lanternSpecs = [
    { x: -12.4, z: -5.20, height: 3.10 },
    { x: 12.4,  z: -5.20, height: 3.10 },
    { x: -12.8, z: 3.90,  height: 2.90 },
    { x: 12.8,  z: 3.90,  height: 2.90 },
  ];
  const prismLanterns = lanternSpecs.map((spec, idx) => {
    const lp = buildPrismCrystalLantern(THREE, tracker, H, worldTex, mats, {
      height: spec.height,
      idx,
    });
    lp.group.position.set(spec.x, 0, spec.z);
    group.add(lp.group);
    return lp;
  });

  // ==========================================================================
  // 5. R6 次级微细节：4 尊高足雪瓷霜雪百合宝瓶（远离魔杖展台 >= 3.85m 零穿模）+ 4 套差异化纹章立旗
  // ==========================================================================
  const planterCoords = [
    [-9.60, -7.40],
    [9.60,  -7.40],
    [-11.80, 3.50],
    [11.80,  3.50],
  ];
  const planters = planterCoords.map(([px, pz], idx) => {
    const pl = buildFrostBloomPlanter(THREE, tracker, H, mats, { seed: idx + 1 });
    pl.group.position.set(px, 0, pz);
    group.add(pl.group);
    return pl;
  });

  // 4 套完全差异化 GPT 二次元纹章立旗（严格 1:2 比例零拉伸 + 完整流苏下摆 + 差异化垂褶/折深/相位）
  const bannerSpecs = [
    { x: -9.35, z: -5.55, ry: 0.36,  phase: 0.0,  key: 'banner_asra_ice',         w: 0.74, h: 1.48, hemStyle: 'straight', pleats: 3, foldDepth: 0.052, swayMult: 0.92 },
    { x: -4.25, z: -6.95, ry: 0.14,  phase: 1.75, key: 'banner_vesteria_hallway', w: 0.76, h: 1.52, hemStyle: 'straight', pleats: 4, foldDepth: 0.062, swayMult: 1.08 },
    { x: 4.25,  z: -6.95, ry: -0.14, phase: 3.35, key: 'banner_asra_grand',       w: 0.76, h: 1.52, hemStyle: 'straight', pleats: 3, foldDepth: 0.048, swayMult: 0.96 },
    { x: 9.35,  z: -5.55, ry: -0.36, phase: 4.90, key: 'banner_asra_combat',      w: 0.74, h: 1.48, hemStyle: 'straight', pleats: 5, foldDepth: 0.058, swayMult: 1.12 },
  ];
  const royalBanners = bannerSpecs.map((bs) => {
    const b = buildStandingRoyalBanner(THREE, tracker, H, mats, {
      phase: bs.phase,
      textureKey: bs.key,
      width: bs.w,
      height: bs.h,
      hemStyle: bs.hemStyle,
      pleats: bs.pleats,
      foldDepth: bs.foldDepth,
      swayMult: bs.swayMult,
    });
    b.group.position.set(bs.x, 0, bs.z);
    b.group.rotation.y = bs.ry;
    group.add(b.group);
    return b;
  });

  // 单批次 InstancedMesh：最外圈边沿 36 枚纤细星霜微晶星屑（中央星雪镜面 100% 澄澈无杂物）
  const FLECK_COUNT = isSoftware ? 18 : 36;
  const fleckGeo = tracker.geo(new THREE.OctahedronGeometry(0.042, 0));
  const fleckMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef6ff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.62,
    roughness: 0.14,
    metalness: 0.24,
  }));
  const fleckInst = new THREE.InstancedMesh(fleckGeo, fleckMat, FLECK_COUNT);
  const tmpDummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const fleckPalette = [0xeef6ff, 0x7dd3fc, 0xbae6fd, 0xf4d78e];
  let fSeed = 6151;
  const fRnd = () => {
    fSeed = (fSeed * 16807) % 2147483647;
    return (fSeed - 1) / 2147483646;
  };
  for (let i = 0; i < FLECK_COUNT; i++) {
    const a = (i / FLECK_COUNT) * Math.PI * 2 + fRnd() * 0.2;
    const rad = 13.8 + fRnd() * 2.4;
    const sc = 0.55 + fRnd() * 0.75;
    tmpDummy.position.set(Math.cos(a) * rad, 0.020 + fRnd() * 0.025, Math.sin(a) * rad);
    tmpDummy.rotation.set(fRnd() * 0.5, fRnd() * Math.PI * 2, fRnd() * 0.5);
    tmpDummy.scale.set(sc * 1.0, sc * 0.36, sc * 0.85);
    tmpDummy.updateMatrix();
    fleckInst.setMatrixAt(i, tmpDummy.matrix);
    tmpCol.setHex(fleckPalette[i % fleckPalette.length]);
    fleckInst.setColorAt(i, tmpCol);
  }
  fleckInst.instanceMatrix.needsUpdate = true;
  if (fleckInst.instanceColor) fleckInst.instanceColor.needsUpdate = true;
  group.add(fleckInst);

  // ==========================================================================
  // 6. R7 局部螺旋晶尘流光（法杖陈列柱群 + 星镜碑上空）
  // ==========================================================================
  const staffMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 24 : 48,
    width: 4.0,
    height: 3.2,
    depth: 2.0,
    colors: [0xeef6ff, 0x7dd3fc, 0xf4d78e, 0xbae6fd],
    size: 16,
    opacity: 0.56,
    speed: 0.26,
    seed: 811,
  });
  staffMotes.position.set(-5.85, 2.35, -3.75);
  group.add(staffMotes);

  const mirrorMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 16 : 32,
    width: 2.2,
    height: 2.2,
    depth: 0.8,
    colors: [0xeef6ff, 0x7dd3fc, 0xf4d78e],
    size: 14,
    opacity: 0.42,
    speed: 0.22,
    seed: 827,
  });
  // 严格置于战史镜实心背板后方，配合镜面 depthWrite 杜绝粒子穿透星镜正面
  mirrorMotes.position.set(6.05, 2.45, -4.65);
  group.add(mirrorMotes);

  // ==========================================================================
  // 7. R8 3 处原著感 [E] 微交互（严格在 walkBounds 内，距所有既有出口/交互 >= 3.14m）
  // ==========================================================================
  const staffLore = [
    '极北圣晶杖静静悬在雪瓷立柱之上，杖首冰棱清澈得像冬晨初雪。在梦里握起它时，魔力流转比平日轻快许多，仿佛连增幅后的余韵也柔和了半分。',
    '左侧的晦轮杖泛着沉静的暮金微光。纵使杖名带着日蚀的旧典，落到希尔维亚手中却只余澄澈安稳的魔力回路——不必惊涛骇浪，够护住身边人便好。',
    '右侧的冰晶演武杖还留着阿斯拉结界场上的细微霜痕。从最初笨拙凝出第一颗水球，到能在梦境里从容接下众人的剑与风，原来已经走了这么远。',
  ];

  const chronicleLore = [
    '鎏金哥特星镜上浮着四象限纹章星纹：贝阿特丽丝的火凤剑锋总爱抢先半拍，爱丽丝的疾风步会在第三息绕向身侧——梦里的切磋，倒把她们的小习惯记得一清二楚。',
    '星盘下弧刻着几枚月相与短注：诺艾儿的星辉护壁最怕沉不住气，艾诺学姐的六棱寒枪讲究澄明借力。比起硬碰硬，留一分余地反而看得更真切。',
    '星霜谱录星镜深处尚留半泓空明，像是在等下一次心血来潮的夜半演武。毕竟切磋归切磋，打完这一场，醒来还是得好好睡个懒觉。',
  ];

  const teaTableLore = [
    '雪瓷茶壶里的伯爵红茶还冒着细细热气，三层茶点架摆得一丝不苟。就算身在梦境决斗场，希尔维亚也绝不肯亏待中场歇脚的下午茶。',
    '整齐压在寒晶镇纸下的战术手札画着魔战循环的拍点记号：“一阶盈溢顺手就好，非到紧要关头，不必次次拉满星霜极限——省些魔力，才算悠闲。”',
    '书页一角沾着半片不知何时飘落的霜花，页脚用极小的字写着备忘：“明日醒后记得去花坊看看北极铃兰，再去食堂买布丁。”',
  ];

  let staffIdx = 0;
  let chronicleIdx = 0;
  let teaIdx = 0;

  const interactables = [
    {
      id: 'dream_staff_gallery',
      label: '悬浮法杖陈列柱·极北圣晶杖',
      prompt: '按 [E] 细看悬浮法杖（极北圣晶杖 / 晦轮杖 / 冰晶演武杖）',
      x: -5.85,
      z: -1.85,
      radius: 1.95,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        const idx = staffIdx % staffLore.length;
        const pulseCol = idx === 1 ? 0xf4d78e : idx === 2 ? 0x93c5fd : 0x7dd3fc;
        staffTrio.focusStaff(idx);
        sfx('crystal');
        pulse({ color: pulseCol, intensity: 3.4, x: -5.85, y: 2.4, z: -3.65 });
        msg(staffLore[idx], 4800);
        staffIdx++;
      },
    },
    {
      id: 'dream_duel_chronicle_mirror',
      label: '梦境决斗星霜谱录',
      prompt: '按 [E] 翻阅梦境决斗星霜谱录',
      x: 5.95,
      z: -1.95,
      radius: 1.95,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        mirrorStand.triggerInspect();
        sfx('chime');
        pulse({ color: 0x7dd3fc, intensity: 3.2, x: 5.95, y: 2.1, z: -3.75 });
        msg(chronicleLore[chronicleIdx % chronicleLore.length], 4800);
        chronicleIdx++;
      },
    },
    {
      id: 'dream_tactical_tea_table',
      label: '观战茶案上的战术批注',
      prompt: '按 [E] 翻看观战茶案上的战术手札与红茶',
      x: 6.85,
      z: 2.40,
      radius: 2.0,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        teaTable.triggerInspect();
        sfx('paper');
        pulse({ color: 0xf4d78e, intensity: 2.8, x: 6.95, y: 1.25, z: 4.15 });
        msg(teaTableLore[teaIdx % teaTableLore.length], 4800);
        teaIdx++;
      },
    },
  ];

  // 为 3 处新增微交互配置地面星霜引导符印（默认 100% 隐藏，确保 visibleFloorMarkersAtSpawn === 0）
  const hideMarker = (mk) => {
    if (!mk) return;
    if (mk.group) mk.group.visible = false;
    if (mk.ring) {
      mk.ring.visible = false;
      if (mk.ring.material?.uniforms?.uOpacity) {
        mk.ring.material.uniforms.uOpacity.value = 0.0;
      }
    }
    if (mk.gem) mk.gem.visible = false;
  };
  const markerColors = [0x7dd3fc, 0xf4d78e, 0x93c5fd];
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: markerColors[idx % markerColors.length],
      radius: 0.62,
      isPortal: false,
      opacity: 0.0,
    });
    mk.group.position.set(item.x, 0, item.z);
    hideMarker(mk);
    group.add(mk.group);
    return mk;
  });

  // ==========================================================================
  // 8. 每帧联动更新 update(dt, elapsed, env) 与完整释放 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeEl = elapsed || 0;
    const nightF = (env && env.nightFactor !== undefined) ? env.nightFactor : 1;
    const flash = (env && env.lightningFlash) || 0;

    staffTrio.update(safeDt, safeEl, env);
    mirrorStand.update(safeDt, safeEl, env);
    teaTable.update(safeDt, safeEl, env);

    for (let i = 0; i < prismLanterns.length; i++) {
      prismLanterns[i].update(safeEl, env);
    }
    for (let i = 0; i < planters.length; i++) {
      planters[i].update(safeEl, env);
    }
    for (let i = 0; i < royalBanners.length; i++) {
      royalBanners[i].update(safeEl, env);
    }

    fleckMat.emissiveIntensity = Math.min(0.72, 0.46 + nightF * 0.14 + 0.06 * Math.sin(safeEl * 2.4) + flash * 0.08);
    staffMotes.update(safeDt, safeEl, env);
    mirrorMotes.update(safeDt, safeEl, env);

    for (let i = 0; i < interactMarkers.length; i++) {
      hideMarker(interactMarkers[i]);
    }
  }

  function dispose() {
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    interactables,
    update,
    dispose,
  };
}
