/**
 * js/world3d/layers/balcony/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 公爵府 · 星夜观景露台（balcony）— 英雄级细致物品景与原著微交互层（Props Layer · R5 / R6 / R7 / R8）
 *
 * 契约：
 *   - 严格零外部模块引入，仅导出 enhanceProps(THREE, ctx, built)
 *   - 新增 PointLight 严格 <= 2（仅两盏立式冰蓝星灯柱在非软渲染模式下启用；isSoftware 下为 0）
 *   - 每件落地家具与花钵均配置 H.createContactShadowDecal 接触阴影，彻底去悬浮
 *   - 新增 2 处原著感 [E] 微交互严格避开 balcony.js 既有 4 处交互与 2 处出口半径（数学零重叠）
 *   - 全部资源经 H.createTracker() 托管并于 dispose() 彻底释放
 */

const STAR_CHART_LINES = [
  '拂去羊皮纸角上的夜露，用冰晶镇纸压稳卷轴：纸面以银蓝细墨绘着北境冬夜的星轨，一旁还留着父亲当年教我辨认天霜星座时画下的小批注。',
  '指尖轻拨矮案上的黄铜寻星仪，三重刻度环在月色下缓缓转开细碎金芒——对照望远镜里的星海，今夜的北风比往年还要柔和些。',
  '卷轴边缘夹着一页被姐妹们画满小星星的观星手记，页尾潦草地记着“看完流星就去喝热白花茶”——果然，比起复杂的宫廷星占，还是这样最让人安心。',
];

const TERRACE_TEA_LINES = [
  '在雪瓷圆案旁落座，夜风里带着微凉的冰月季香气。端起温润的蓝金雪瓷茶杯轻抿一口白花红茶，清甜的余韵正好化开深夜的微寒。',
  '三层点心架上摆着厨房新烤的冰蓝莓与香草马卡龙，配着尚冒柔雾的红茶，抬头便是满天银河——能这样安安静静地发呆，真是不虚此生呀。',
  '翻开桌角那本夹着铜书签的夜话手记，烛火在防风玻璃杯里微微跳动。远处利维莫尔镇灯火如星，露台这一隅却静得只剩茶香与风声。',
];

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 程序化精细黄道十二宫星图羊皮纸卷轴高清贴图（鎏金单一中央天球黄道盘 + 十二宫刻度 + 星座细纬线，彻底告别两个蓝煎蛋！） */
function createNorthernStarScrollTexture(THREE, tracker, H) {
  const w = 512;
  const h = 340;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const g = canvas.getContext('2d');
  if (!g) return null;

  // 温润古象牙羊皮纸基底 + 柔缓复古边晕
  const bg = g.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.62);
  bg.addColorStop(0.0, '#fbf4e2');
  bg.addColorStop(0.62, '#efe0be');
  bg.addColorStop(1.0, '#d8c094');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 皇家蓝与香槟金双层巴洛克卷轴装帧框
  g.strokeStyle = '#1b3d8c';
  g.lineWidth = 4.5;
  g.strokeRect(12, 12, w - 24, h - 24);
  g.strokeStyle = '#c89c42';
  g.lineWidth = 2.0;
  g.strokeRect(20, 20, w - 40, h - 40);
  g.strokeStyle = 'rgba(200, 156, 66, 0.55)';
  g.lineWidth = 1.0;
  g.strokeRect(26, 26, w - 52, h - 52);

  // 中央宏大精细黄道星盘（通透星蓝渐层 + 十二宫鎏金环 + 经纬星轨弧线）
  const cx = w * 0.5;
  const cy = h * 0.5;
  const outerR = 122;
  const midR = 98;
  const innerR = 72;

  const skyGrad = g.createRadialGradient(cx, cy, 8, cx, cy, outerR);
  skyGrad.addColorStop(0.0, '#224aa8');
  skyGrad.addColorStop(0.56, '#17357a');
  skyGrad.addColorStop(0.84, '#102458');
  skyGrad.addColorStop(1.0, '#1e3f8f');
  g.fillStyle = skyGrad;
  g.beginPath();
  g.arc(cx, cy, outerR, 0, Math.PI * 2);
  g.fill();

  // 黄道外圈羊皮纸刻度环
  g.strokeStyle = '#f3e5c6';
  g.lineWidth = 16;
  g.beginPath();
  g.arc(cx, cy, (outerR + midR) * 0.5, 0, Math.PI * 2);
  g.stroke();

  // 多重香槟金同心黄道刻度圈
  [outerR, midR, innerR, 44, 18].forEach((r, ri) => {
    g.strokeStyle = ri < 2 ? '#c9993c' : 'rgba(232, 198, 118, 0.72)';
    g.lineWidth = ri === 0 ? 2.6 : ri === 1 ? 2.0 : 1.1;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
  });

  // 12 宫放射主线与 72 细刻度
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const isZodiac = i % 6 === 0;
    g.strokeStyle = isZodiac ? '#b6862e' : 'rgba(182, 134, 46, 0.52)';
    g.lineWidth = isZodiac ? 1.8 : 0.85;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * (isZodiac ? 18 : midR), cy + Math.sin(a) * (isZodiac ? 18 : midR));
    g.lineTo(cx + Math.cos(a) * outerR, cy + Math.sin(a) * outerR);
    g.stroke();
  }

  // 斜交黄金黄道椭圆轨
  g.save();
  g.translate(cx, cy);
  g.rotate(-0.36);
  g.strokeStyle = 'rgba(246, 214, 130, 0.88)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.ellipse(0, 0, midR * 0.94, midR * 0.56, 0, 0, Math.PI * 2);
  g.stroke();
  g.restore();

  // 优雅纤细星座连线与银金星点
  const starChains = [
    [[cx - 54, cy - 32], [cx - 28, cy - 48], [cx + 4, cy - 36], [cx + 22, cy - 12], [cx - 10, cy + 4]],
    [[cx + 38, cy - 46], [cx + 62, cy - 22], [cx + 48, cy + 16], [cx + 16, cy + 42], [cx - 24, cy + 48]],
    [[cx - 64, cy + 14], [cx - 42, cy + 36], [cx - 18, cy + 24]],
  ];
  for (let c = 0; c < starChains.length; c++) {
    const pts = starChains[c];
    g.strokeStyle = 'rgba(196, 232, 255, 0.86)';
    g.lineWidth = 1.25;
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.stroke();
    for (let i = 0; i < pts.length; i++) {
      g.fillStyle = i % 2 === 0 ? '#fef3c7' : '#e0f2fe';
      g.beginPath();
      g.arc(pts[i][0], pts[i][1], i === 0 ? 3.2 : 2.3, 0, Math.PI * 2);
      g.fill();
    }
  }

  // 四角古典鎏金罗盘星饰与花体星占注释短行
  const cornerMarks = [[68, 72], [w - 68, 72], [68, h - 72], [w - 68, h - 72]];
  for (let i = 0; i < cornerMarks.length; i++) {
    const [mx, my] = cornerMarks[i];
    g.strokeStyle = '#c49538';
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(mx, my, 18, 0, Math.PI * 2);
    g.stroke();
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      g.beginPath();
      g.moveTo(mx - Math.cos(a) * 14, my - Math.sin(a) * 14);
      g.lineTo(mx + Math.cos(a) * 14, my + Math.sin(a) * 14);
      g.stroke();
    }
  }
  // 左右边栏提瓦特/枫丹风纯矢量星历花体注释
  if (typeof H?.drawFantasyScript === 'function') {
    for (let r = 0; r < 6; r++) {
      const ly = 122 + r * 17;
      H.drawFantasyScript(g, 38, ly, 68, {
        size: 8.5,
        color: 'rgba(64, 46, 26, 0.72)',
        accentColor: '#c49538',
        align: 'left',
        seed: 1401 + r * 23,
        density: r % 2 === 0 ? 0.86 : 0.68,
      });
      H.drawFantasyScript(g, w - 38, ly, 68, {
        size: 8.5,
        color: 'rgba(64, 46, 26, 0.72)',
        accentColor: '#c49538',
        align: 'right',
        seed: 1507 + r * 29,
        density: r % 2 === 0 ? 0.84 : 0.66,
      });
    }
  } else {
    g.strokeStyle = 'rgba(72, 54, 34, 0.45)';
    g.lineWidth = 1.2;
    for (let r = 0; r < 6; r++) {
      const ly = 122 + r * 16;
      g.beginPath();
      g.moveTo(40, ly);
      g.lineTo(104 - (r % 2) * 14, ly);
      g.moveTo(w - 104 + (r % 2) * 14, ly);
      g.lineTo(w - 40, ly);
      g.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 画架后备高清皇家蓝鎏金十二宫星图艺术画（若 artTexture 未就绪时同步提供高精明艳画质） */
function createGildedZodiacCanvasFallback(THREE, tracker) {
  const w = 384;
  const h = 460;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const g = canvas.getContext('2d');
  if (!g) return null;

  const bg = g.createRadialGradient(w * 0.5, h * 0.46, 20, w * 0.5, h * 0.46, h * 0.62);
  bg.addColorStop(0.0, '#2a5bd7');
  bg.addColorStop(0.45, '#193b94');
  bg.addColorStop(0.82, '#11265e');
  bg.addColorStop(1.0, '#0c1b44');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 鎏金外框与十二宫天文环
  g.strokeStyle = '#efd082';
  g.lineWidth = 4;
  g.strokeRect(14, 14, w - 28, h - 28);
  const cx = w * 0.5;
  const cy = h * 0.48;
  [148, 122, 88, 42].forEach((r, idx) => {
    g.strokeStyle = idx < 2 ? '#f3d586' : 'rgba(186, 230, 253, 0.72)';
    g.lineWidth = idx === 0 ? 3.2 : 1.6;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
  });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.strokeStyle = 'rgba(243, 213, 134, 0.78)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * 42, cy + Math.sin(a) * 42);
    g.lineTo(cx + Math.cos(a) * 148, cy + Math.sin(a) * 148);
    g.stroke();
  }
  // 璀璨银河繁星
  for (let i = 0; i < 72; i++) {
    const sx = 24 + ((i * 73) % (w - 48));
    const sy = 24 + ((i * 131) % (h - 48));
    g.fillStyle = i % 3 === 0 ? '#fef3c7' : '#e0f2fe';
    g.beginPath();
    g.arc(sx, sy, i % 7 === 0 ? 3.2 : 1.7, 0, Math.PI * 2);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 雪瓷青花釉面花钵贴图（纯白雪瓷 + 皇家蓝冰莲纹 + 银金边线） */
function createSnowPorcelainUrnTexture(THREE, tracker) {
  const sz = 256;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const g = canvas.getContext('2d');
  if (!g) return null;

  const bg = g.createLinearGradient(0, 0, 0, sz);
  bg.addColorStop(0.0, '#f8fbff');
  bg.addColorStop(0.5, '#edf4fc');
  bg.addColorStop(1.0, '#dbe8f7');
  g.fillStyle = bg;
  g.fillRect(0, 0, sz, sz);

  g.fillStyle = '#1658eb';
  g.fillRect(0, 14, sz, 9);
  g.fillRect(0, 224, sz, 9);
  g.fillStyle = '#e5c16b';
  g.fillRect(0, 24, sz, 3);
  g.fillRect(0, 219, sz, 3);

  g.strokeStyle = 'rgba(22, 88, 235, 0.65)';
  g.lineWidth = 2.0;
  for (let i = 0; i < 4; i++) {
    const cx = 32 + i * 64;
    const cy = 128;
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22);
      g.stroke();
    }
    g.fillStyle = '#bfdbfe';
    g.beginPath();
    g.arc(cx, cy, 6, 0, Math.PI * 2);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 暖琥珀渐变防风烛杯玻璃贴图（底暖琥珀 → 顶清透水晶沿，彻底告别死白方块） */
function createAmberVotiveTexture(THREE, tracker) {
  const w = 64;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const g = canvas.getContext('2d');
  if (!g) return null;

  const grad = g.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0.0, '#d98628');
  grad.addColorStop(0.32, '#efad4e');
  grad.addColorStop(0.68, '#f9d68e');
  grad.addColorStop(0.90, '#fdf0cd');
  grad.addColorStop(1.0, '#fff8e8');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // 纤细暖金杯口与竖棱折光细纹
  g.fillStyle = 'rgba(255, 250, 232, 0.26)';
  for (let i = 0; i < 8; i++) {
    g.fillRect(i * 8 + 2, 0, 2, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 落地八角宫灯暖琥珀渐变玻璃罩贴图（底深琥珀 -> 中段温润琥珀金 -> 顶柔和蜜金 + 8道竖棱折光压暗，彻底消除中段烧白） */
function createStandingLanternAmberTexture(THREE, tracker) {
  const w = 128;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const g = canvas.getContext('2d');
  if (!g) return null;

  const grad = g.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0.0, '#9c5214');
  grad.addColorStop(0.24, '#cb7b22');
  grad.addColorStop(0.54, '#e5a344');
  grad.addColorStop(0.80, '#efc06a');
  grad.addColorStop(1.0, '#d6973c');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // 八面琉璃拼接棱边轻压暗，强化玻璃折面与外部香槟金/深铁竖棂对比
  for (let i = 0; i < 8; i++) {
    const x = i * 16;
    g.fillStyle = 'rgba(72, 36, 10, 0.28)';
    g.fillRect(x, 0, 2, h);
    g.fillStyle = 'rgba(255, 236, 184, 0.14)';
    g.fillRect(x + 7, 0, 2, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 精致法式胡桃木实木木纹拼花贴图（赋予观星矮案下层搁板与边框自然木纹质感） */
function createWalnutGrainTexture(THREE, tracker) {
  const sz = 256;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const g = canvas.getContext('2d');
  if (!g) return null;

  const base = g.createLinearGradient(0, 0, sz, 0);
  base.addColorStop(0.0, '#8d6241');
  base.addColorStop(0.35, '#a87752');
  base.addColorStop(0.68, '#956846');
  base.addColorStop(1.0, '#7f5638');
  g.fillStyle = base;
  g.fillRect(0, 0, sz, sz);

  // 细密胡桃木年轮木丝与深浅导管纹理
  for (let i = 0; i < 64; i++) {
    const y = (i / 64) * sz;
    const wave = Math.sin(i * 0.45) * 4.5;
    g.strokeStyle = i % 3 === 0 ? 'rgba(64, 38, 22, 0.28)' : 'rgba(220, 178, 136, 0.16)';
    g.lineWidth = i % 5 === 0 ? 2.2 : 1.1;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(sz * 0.33, y + wave, sz * 0.66, y - wave, sz, y + wave * 0.4);
    g.stroke();
  }
  // 细雅拼花暗边线
  g.strokeStyle = 'rgba(232, 198, 122, 0.34)';
  g.lineWidth = 2.0;
  g.strokeRect(10, 10, sz - 20, sz - 20);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 陶瓷花钵植物学级带叶脉叶片与丝绒花瓣纹理（零外部依赖，无 canvas 环境自动退化） */
function createUrnBotanicalTextures(THREE, tracker) {
  let leafMap = null;
  let leafBump = null;
  let petalMap = null;
  const lCol = makeSafeCanvas(128, 128);
  const lBmp = makeSafeCanvas(128, 128);
  if (lCol && lBmp) {
    const lCtx = lCol.getContext('2d');
    const bCtx = lBmp.getContext('2d');
    if (lCtx && bCtx) {
      const lg = lCtx.createLinearGradient(0, 128, 0, 0);
      lg.addColorStop(0.0, '#6a827c');
      lg.addColorStop(0.45, '#9eb8b0');
      lg.addColorStop(0.84, '#c4dbd5');
      lg.addColorStop(1.0, '#e0f2ee');
      lCtx.fillStyle = lg;
      lCtx.fillRect(0, 0, 128, 128);
      bCtx.fillStyle = '#686868';
      bCtx.fillRect(0, 0, 128, 128);

      lCtx.strokeStyle = 'rgba(226, 244, 240, 0.44)';
      lCtx.lineWidth = 2.2;
      lCtx.beginPath(); lCtx.moveTo(64, 126); lCtx.lineTo(64, 8); lCtx.stroke();
      bCtx.strokeStyle = '#ececec';
      bCtx.lineWidth = 3.0;
      bCtx.beginPath(); bCtx.moveTo(64, 126); bCtx.lineTo(64, 10); bCtx.stroke();
      for (let i = 1; i <= 5; i++) {
        const t = i / 6;
        const y0 = 114 - t * 90;
        const span = 52 * Math.sin(t * Math.PI * 0.88 + 0.18);
        [-1, 1].forEach((s) => {
          lCtx.strokeStyle = 'rgba(218, 240, 236, 0.30)';
          lCtx.lineWidth = 1.25;
          lCtx.beginPath();
          lCtx.moveTo(64, y0);
          lCtx.quadraticCurveTo(64 + s * span * 0.55, y0 - span * 0.16, 64 + s * span, y0 - span * 0.58);
          lCtx.stroke();
          bCtx.strokeStyle = '#c8c8c8';
          bCtx.lineWidth = 1.7;
          bCtx.beginPath();
          bCtx.moveTo(64, y0);
          bCtx.quadraticCurveTo(64 + s * span * 0.55, y0 - span * 0.16, 64 + s * span, y0 - span * 0.58);
          bCtx.stroke();
        });
      }
      leafMap = tracker.tex(new THREE.CanvasTexture(lCol));
      if ('SRGBColorSpace' in THREE) leafMap.colorSpace = THREE.SRGBColorSpace;
      leafBump = tracker.tex(new THREE.CanvasTexture(lBmp));
    }
  }
  const pCol = makeSafeCanvas(128, 128);
  if (pCol) {
    const pCtx = pCol.getContext('2d');
    if (pCtx) {
      const pg = pCtx.createLinearGradient(0, 128, 0, 0);
      pg.addColorStop(0.0, '#9db4d2');
      pg.addColorStop(0.24, '#cad9ec');
      pg.addColorStop(0.62, '#edf4fc');
      pg.addColorStop(1.0, '#ffffff');
      pCtx.fillStyle = pg;
      pCtx.fillRect(0, 0, 128, 128);
      petalMap = tracker.tex(new THREE.CanvasTexture(pCol));
      if ('SRGBColorSpace' in THREE) petalMap.colorSpace = THREE.SRGBColorSpace;
    }
  }
  return { leafMap, leafBump, petalMap };
}

/** 轻量确定性颗粒石材粗糙度贴图（用于雪瓷大理石台座与桌面柔和颗粒粗糙度，零塑料反光） */
function createHonedStoneRoughnessMap(THREE, tracker, minR, maxR, seed, repeatX = 2, repeatY = 2) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  let s = (seed >>> 0) || 1;
  const rng = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const lo = Math.max(0, Math.min(255, Math.round(minR * 255)));
  const hi = Math.max(lo + 1, Math.min(255, Math.round(maxR * 255)));
  const mid = Math.round((lo + hi) * 0.5);
  ctx.fillStyle = `rgb(${mid},${mid},${mid})`;
  ctx.fillRect(0, 0, sz, sz);

  for (let i = 0; i < 32; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const pr = 14 + rng() * 34;
    const v = Math.round(lo + rng() * (hi - lo));
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const cx = px + ox * sz;
        const cy = py + oy * sz;
        if (cx + pr < 0 || cx - pr > sz || cy + pr < 0 || cy - pr > sz) continue;
        const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, pr);
        g.addColorStop(0, `rgba(${v},${v},${v},0.46)`);
        g.addColorStop(1, `rgba(${v},${v},${v},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  for (let i = 0; i < 2600; i++) {
    const gx = rng() * sz;
    const gy = rng() * sz;
    const gw = 1 + rng() * 2.2;
    const v = Math.round(lo + rng() * (hi - lo));
    ctx.fillStyle = `rgba(${v},${v},${v},0.42)`;
    ctx.fillRect(gx, gy, gw, gw);
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** 精密倒角啮合直齿圆柱齿轮几何体（ExtrudeGeometry 真倒角 + 中心轴孔 + 圆形减重孔） */
function createClockworkGearGeo(THREE, tracker, opts) {
  const {
    teeth = 16,
    pitchR = 0.045,
    thickness = 0.010,
    bevel = 0.0012,
    boreR = 0.007,
    holeCount = 0,
    holeR = 0.007,
    holeOrbitR = 0.026,
    flatXZ = true,
  } = opts || {};

  const p = (Math.PI * 2 * pitchR) / teeth;
  const bev = Math.min(bevel, p * 0.085, thickness * 0.28);
  const ha = Math.min(pitchR * 0.16, p * 0.29);
  const hf = Math.min(pitchR * 0.19, p * 0.35);
  const rOut = pitchR + ha;
  const rRoot = Math.max(boreR + 0.0035, pitchR - hf);
  const step = (Math.PI * 2) / teeth;

  const shape = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const a0 = a - step * 0.205;
    const a1 = a - step * 0.112;
    const a2 = a + step * 0.112;
    const a3 = a + step * 0.205;
    const a4 = a + step * 0.50;
    const x0 = Math.cos(a0) * rRoot;
    const y0 = Math.sin(a0) * rRoot;
    if (i === 0) shape.moveTo(x0, y0);
    else shape.lineTo(x0, y0);
    shape.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
    shape.lineTo(Math.cos(a2) * rOut, Math.sin(a2) * rOut);
    shape.lineTo(Math.cos(a3) * rRoot, Math.sin(a3) * rRoot);
    shape.lineTo(Math.cos(a4) * rRoot, Math.sin(a4) * rRoot);
  }
  shape.closePath();

  if (boreR > 0.0012 && boreR < rRoot - 0.002) {
    const bore = new THREE.Path();
    bore.absarc(0, 0, boreR, 0, Math.PI * 2, true);
    shape.holes.push(bore);
  }
  if (holeCount > 0 && holeR > 0.0018 && holeOrbitR + holeR < rRoot - 0.0028 && holeOrbitR - holeR > boreR + 0.0028) {
    for (let h = 0; h < holeCount; h++) {
      const haAng = (h / holeCount) * Math.PI * 2;
      const hole = new THREE.Path();
      hole.absarc(Math.cos(haAng) * holeOrbitR, Math.sin(haAng) * holeOrbitR, holeR, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
  }

  const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: bev,
    bevelSize: bev,
    bevelSegments: 2,
    curveSegments: 8,
  }));
  geo.translate(0, 0, -thickness * 0.5);
  if (flatXZ) geo.rotateX(-Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/** 精密倒角常平架刻度环（扁平倒角金属环 + 外周放射状主/副刻度凸耳 InstancedMesh） */
function buildClockworkGimbalRing(THREE, tracker, opts) {
  const {
    rInner,
    rOuter,
    depth,
    bevel = 0.0013,
    mat,
    lugMat,
    tickCount = 36,
    majorEvery = 6,
  } = opts;
  const rg = new THREE.Group();
  const ringShape = new THREE.Shape();
  ringShape.absarc(0, 0, rOuter, 0, Math.PI * 2, false);
  const ringHole = new THREE.Path();
  ringHole.absarc(0, 0, rInner, 0, Math.PI * 2, true);
  ringShape.holes.push(ringHole);

  const ringGeo = tracker.geo(new THREE.ExtrudeGeometry(ringShape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 40,
  }));
  ringGeo.translate(0, 0, -depth * 0.5);
  const ringMesh = new THREE.Mesh(ringGeo, mat);
  ringMesh.castShadow = true;
  ringMesh.receiveShadow = true;
  rg.add(ringMesh);

  const lugGeo = tracker.geo(new THREE.BoxGeometry(1, 1, 1));
  const lugInst = new THREE.InstancedMesh(lugGeo, lugMat || mat, tickCount);
  const dummy = new THREE.Object3D();
  const rBase = rOuter + bevel * 0.55;
  for (let i = 0; i < tickCount; i++) {
    const a = (i / tickCount) * Math.PI * 2;
    const isMajor = (i % majorEvery) === 0;
    const lugLen = isMajor ? 0.0110 : 0.0064;
    const lugThick = isMajor ? 0.0040 : 0.0025;
    const lugDepth = depth + bevel * (isMajor ? 1.45 : 0.75);
    const rMid = rBase + lugLen * 0.44;
    dummy.position.set(Math.cos(a) * rMid, Math.sin(a) * rMid, 0);
    dummy.rotation.set(0, 0, a);
    dummy.scale.set(lugLen, lugThick, lugDepth);
    dummy.updateMatrix();
    lugInst.setMatrixAt(i, dummy.matrix);
  }
  lugInst.instanceMatrix.needsUpdate = true;
  lugInst.castShadow = true;
  lugInst.receiveShadow = true;
  rg.add(lugInst);
  return rg;
}

/** 测地线金属线框球笼（基于一阶细分二十面体 120 根独立实体细杆 + 42 枚铆珠，零 NaN 安全四元数） */
function buildGeodesicSunCage(THREE, tracker, radius, strutRadius, rivetRadius, mat) {
  const cageGroup = new THREE.Group();
  const ico = new THREE.IcosahedronGeometry(radius, 1);
  const pos = ico.attributes.position;
  const idx = ico.index;
  const vCount = pos.count;
  const vertMap = new Map();
  const uniqueVerts = [];
  const remap = new Int32Array(vCount);
  const q = (v) => Math.round(v * 10000);
  for (let i = 0; i < vCount; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${q(x)}_${q(y)}_${q(z)}`;
    let ui = vertMap.get(key);
    if (ui === undefined) {
      ui = uniqueVerts.length;
      vertMap.set(key, ui);
      uniqueVerts.push(new THREE.Vector3(x, y, z));
    }
    remap[i] = ui;
  }
  const edgeSet = new Set();
  const edges = [];
  const pushEdge = (a, b) => {
    const ia = remap[a];
    const ib = remap[b];
    if (ia === ib) return;
    const lo = ia < ib ? ia : ib;
    const hi = ia < ib ? ib : ia;
    const ek = `${lo}_${hi}`;
    if (!edgeSet.has(ek)) {
      edgeSet.add(ek);
      edges.push([uniqueVerts[lo], uniqueVerts[hi]]);
    }
  };
  if (idx) {
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i);
      const b = idx.getX(i + 1);
      const c = idx.getX(i + 2);
      pushEdge(a, b);
      pushEdge(b, c);
      pushEdge(c, a);
    }
  } else {
    for (let i = 0; i < vCount; i += 3) {
      pushEdge(i, i + 1);
      pushEdge(i + 1, i + 2);
      pushEdge(i + 2, i);
    }
  }
  ico.dispose();

  if (edges.length > 0) {
    const strutGeo = tracker.geo(new THREE.CylinderGeometry(strutRadius, strutRadius, 1, 5));
    const strutInst = new THREE.InstancedMesh(strutGeo, mat, edges.length);
    const up = new THREE.Vector3(0, 1, 0);
    const xAxis = new THREE.Vector3(1, 0, 0);
    const dir = new THREE.Vector3();
    const mid = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3(1, 1, 1);
    const mtx = new THREE.Matrix4();
    for (let i = 0; i < edges.length; i++) {
      const va = edges[i][0];
      const vb = edges[i][1];
      dir.subVectors(vb, va);
      const len = dir.length();
      if (len < 1e-6) continue;
      mid.addVectors(va, vb).multiplyScalar(0.5);
      dir.multiplyScalar(1 / len);
      if (dir.y < -0.9999) {
        quat.setFromAxisAngle(xAxis, Math.PI);
      } else {
        quat.setFromUnitVectors(up, dir);
      }
      scl.set(1, len, 1);
      mtx.compose(mid, quat, scl);
      strutInst.setMatrixAt(i, mtx);
    }
    strutInst.instanceMatrix.needsUpdate = true;
    cageGroup.add(strutInst);
  }

  if (rivetRadius > 0 && uniqueVerts.length > 0) {
    const rivetGeo = tracker.geo(new THREE.SphereGeometry(rivetRadius, 5, 4));
    const rivetInst = new THREE.InstancedMesh(rivetGeo, mat, uniqueVerts.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < uniqueVerts.length; i++) {
      dummy.position.copy(uniqueVerts[i]);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rivetInst.setMatrixAt(i, dummy.matrix);
    }
    rivetInst.instanceMatrix.needsUpdate = true;
    cageGroup.add(rivetInst);
  }
  return cageGroup;
}

/* ============================================================================
 * 细致物品景与原著微交互主入口 enhanceProps(THREE, ctx, built)
 * ============================================================================ */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'balcony_props_layer';

  const updaters = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;
  const walnutNormal = worldTex && worldTex.normals ? worldTex.normals.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;
  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;

  const scrollTex = createNorthernStarScrollTexture(THREE, tracker, H);
  const amberVotiveTex = createAmberVotiveTexture(THREE, tracker);
  const standingLanternAmberTex = createStandingLanternAmberTexture(THREE, tracker);
  const walnutGrainTex = createWalnutGrainTexture(THREE, tracker);
  const urnBotanicalTex = createUrnBotanicalTextures(THREE, tracker);
  const honedStoneRough = createHonedStoneRoughnessMap(THREE, tracker, 0.44, 0.58, 88461, 2, 2);
  const mats = {
    snowMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0f6ff,
      bumpMap: marbleBump,
      bumpScale: 0.020,
      roughnessMap: honedStoneRough || marbleRough,
      roughness: honedStoneRough ? 1.0 : 0.52,
      metalness: 0.03,
    })),
    deskMarbleTop: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef4fb,
      bumpMap: marbleBump,
      bumpScale: 0.014,
      roughnessMap: honedStoneRough,
      roughness: honedStoneRough ? 1.0 : 0.52,
      metalness: 0.03,
      envMapIntensity: 0.42,
    })),
    deskIvoryTop: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0f4fb,
      emissive: new THREE.Color(0x263858),
      emissiveIntensity: 0.14,
      roughness: 0.50,
      metalness: 0.02,
      envMapIntensity: 0.42,
    })),
    lanternDarkIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2e3f5b,
      emissive: new THREE.Color(0x0f182a),
      emissiveIntensity: 0.14,
      bumpMap: ironBump,
      bumpScale: 0.018,
      roughness: 0.44,
      metalness: 0.56,
    })),
    lanternChampagneRib: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdcb866,
      emissive: new THREE.Color(0x5a4012),
      emissiveIntensity: 0.22,
      roughness: 0.30,
      metalness: 0.58,
    })),
    ivoryWood: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f8ff,
      emissive: new THREE.Color(0x263858),
      emissiveIntensity: 0.16,
      roughness: 0.30,
      metalness: 0.04,
      clearcoat: 0.55,
      clearcoatRoughness: 0.20,
    })),
    porcelainUrn: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: createSnowPorcelainUrnTexture(THREE, tracker),
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 0.96,
      clearcoatRoughness: 0.08,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd9ae88,
      map: walnutGrainTex,
      normalMap: walnutNormal,
      normalScale: walnutNormal ? new THREE.Vector2(0.45, 0.45) : undefined,
      bumpMap: walnutNormal ? null : walnutBump,
      bumpScale: 0.018,
      roughnessMap: walnutRough,
      emissive: new THREE.Color(0x52341d),
      emissiveIntensity: 0.26,
      roughness: 0.38,
      metalness: 0.06,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb6845c,
      map: walnutGrainTex,
      normalMap: walnutNormal,
      normalScale: walnutNormal ? new THREE.Vector2(0.42, 0.42) : undefined,
      roughnessMap: walnutRough,
      emissive: new THREE.Color(0x462c18),
      emissiveIntensity: 0.24,
      roughness: 0.40,
      metalness: 0.08,
    })),
    wroughtIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4a6288,
      emissive: new THREE.Color(0x1e3354),
      emissiveIntensity: 0.30,
      bumpMap: ironBump,
      bumpScale: 0.018,
      roughnessMap: ironRough,
      roughness: 0.40,
      metalness: 0.42,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c474,
      emissive: new THREE.Color(0x70511a),
      emissiveIntensity: 0.34,
      roughness: 0.28,
      metalness: 0.52,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0d58c,
      emissive: new THREE.Color(0x7c5b1e),
      emissiveIntensity: 0.34,
      roughness: 0.28,
      metalness: 0.54,
    })),
    orreryBluedSteel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x26344a,
      emissive: new THREE.Color(0x162238),
      emissiveIntensity: 0.18,
      bumpMap: ironBump,
      bumpScale: 0.005,
      roughnessMap: ironRough,
      roughness: 0.28,
      metalness: 0.84,
      envMapIntensity: 1.28,
    })),
    orreryAntiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc6a354,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.22,
      bumpMap: ironBump,
      bumpScale: 0.006,
      roughnessMap: ironRough,
      roughness: 0.30,
      metalness: 0.80,
      envMapIntensity: 1.30,
    })),
    orreryPolishedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2c276,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.24,
      roughness: 0.23,
      metalness: 0.84,
      envMapIntensity: 1.34,
    })),
    orrerySunGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffeba8,
      emissive: new THREE.Color(0xf4be52),
      emissiveIntensity: 0.58,
      roughness: 0.26,
      metalness: 0.18,
    })),
    orreryCageSteel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e293c,
      emissive: new THREE.Color(0x162238),
      emissiveIntensity: 0.15,
      roughness: 0.30,
      metalness: 0.85,
      envMapIntensity: 1.24,
    })),
    silkGoldTassel: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xebd08c,
      emissive: new THREE.Color(0x7c5a1e),
      emissiveIntensity: 0.34,
      roughness: 0.62,
      metalness: 0.16,
      sheen: 0.55,
      sheenColor: new THREE.Color(0xfef0c7),
    })),
    velvetBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2658bc,
      emissive: new THREE.Color(0x102860),
      emissiveIntensity: 0.22,
      roughness: 0.86,
      metalness: 0.04,
    })),
    iceCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xcbeeff,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.52,
      roughness: 0.06,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    })),
    scrollPaper: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: scrollTex,
      emissiveMap: scrollTex,
      emissive: new THREE.Color(0xcce2ff),
      emissiveIntensity: 0.24,
      roughness: 0.72,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })),
    dampSoil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2b241e,
      roughness: 0.96,
      metalness: 0.02,
    })),
    velvetMoss: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x355c4a,
      emissive: new THREE.Color(0x19382d),
      emissiveIntensity: 0.24,
      roughness: 0.88,
      metalness: 0.02,
    })),
    whiteRose: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf7faff,
      map: urnBotanicalTex.petalMap,
      emissive: new THREE.Color(0xcce0fa),
      emissiveIntensity: 0.30,
      roughness: 0.48,
      sheen: 0.42,
      sheenColor: new THREE.Color(0xeef6ff),
      side: THREE.DoubleSide,
    })),
    iceRose: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff0ff,
      map: urnBotanicalTex.petalMap,
      emissive: new THREE.Color(0x7cb6f5),
      emissiveIntensity: 0.32,
      roughness: 0.46,
      sheen: 0.44,
      sheenColor: new THREE.Color(0xbae6fd),
      side: THREE.DoubleSide,
    })),
    innerRoseCup: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xb8d4f6,
      map: urnBotanicalTex.petalMap,
      emissive: new THREE.Color(0x4b82cc),
      emissiveIntensity: 0.22,
      roughness: 0.54,
      side: THREE.DoubleSide,
    })),
    roseStamenGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffe9b5,
      emissive: new THREE.Color(0xf0bc54),
      emissiveIntensity: 0.85,
      roughness: 0.26,
    })),
    frostPlumbago: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb4dcff,
      emissive: new THREE.Color(0x5098f8),
      emissiveIntensity: 0.34,
      roughness: 0.38,
      side: THREE.DoubleSide,
    })),
    deepFrostLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b7a6a,
      map: urnBotanicalTex.leafMap,
      bumpMap: urnBotanicalTex.leafBump,
      bumpScale: 0.012,
      emissive: new THREE.Color(0x1f4f46),
      emissiveIntensity: 0.28,
      roughness: 0.44,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })),
    sageFrostLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5b9b8d,
      map: urnBotanicalTex.leafMap,
      bumpMap: urnBotanicalTex.leafBump,
      bumpScale: 0.011,
      emissive: new THREE.Color(0x2d5f5b),
      emissiveIntensity: 0.30,
      roughness: 0.46,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })),
    silverFrostLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8ac4bb,
      map: urnBotanicalTex.leafMap,
      bumpMap: urnBotanicalTex.leafBump,
      bumpScale: 0.011,
      emissive: new THREE.Color(0x41747a),
      emissiveIntensity: 0.34,
      roughness: 0.38,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })),
    votiveGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffe4aa,
      map: amberVotiveTex,
      emissiveMap: amberVotiveTex,
      emissive: new THREE.Color(0xd98a2b),
      emissiveIntensity: 0.42,
      roughness: 0.16,
      metalness: 0.04,
      transparent: true,
      opacity: 0.62,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })),
    flameMat: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffe49a,
    })),
  };

  // =========================================================================
  // R5-① 唯一贵族午夜茶歇区（合并去重 + 右移至 x = 3.95, z = 1.15，彻底离开发光金色星盘环 > 0.5m！）
  //      车削大理石圆桌 + 两把立体镂空雕花法式圆背软包椅（告别回形针铁丝椅！）+ 蓝金雪瓷茶具 + 烛杯
  // =========================================================================
  const heroTeaSuite = new THREE.Group();
  heroTeaSuite.name = 'balcony_hero_porcelain_tea_suite';
  heroTeaSuite.position.set(3.95, 0, 1.15);
  group.add(heroTeaSuite);

  // 车削雪瓷大理石圆桌台座（LatheGeometry 柱身 + 斜边圆桌面 + 香槟金嵌边）
  const teaPedestalGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.30, 0.0),
    new THREE.Vector2(0.28, 0.05),
    new THREE.Vector2(0.19, 0.11),
    new THREE.Vector2(0.105, 0.18),
    new THREE.Vector2(0.075, 0.42),
    new THREE.Vector2(0.120, 0.48),
    new THREE.Vector2(0.072, 0.55),
    new THREE.Vector2(0.095, 0.68),
    new THREE.Vector2(0.24, 0.74),
    new THREE.Vector2(0.58, 0.745),
    new THREE.Vector2(0.60, 0.768),
    new THREE.Vector2(0.58, 0.785),
    new THREE.Vector2(0.002, 0.785),
  ], 32));
  const teaTableMesh = new THREE.Mesh(teaPedestalGeo, mats.snowMarble);
  teaTableMesh.castShadow = true;
  teaTableMesh.receiveShadow = true;
  heroTeaSuite.add(teaTableMesh);

  const teaTableGoldRim = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.596, 0.015, 8, 40)),
    mats.gold
  );
  teaTableGoldRim.rotation.x = Math.PI * 0.5;
  teaTableGoldRim.position.y = 0.772;
  const teaFootRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.29, 0.013, 8, 28)),
    mats.gold
  );
  teaFootRing.rotation.x = Math.PI * 0.5;
  teaFootRing.position.y = 0.032;
  heroTeaSuite.add(teaTableGoldRim, teaFootRing);

  heroTeaSuite.add(H.createContactShadowDecal(tracker, {
    w: 1.32,
    d: 1.32,
    opacity: 0.44,
    y: 0.008,
  }));

  // 立体镂空雕花法式路易十六圆背软包椅（象牙白漆金木雕椭圆形框 + 饱满皇家蓝丝绒圆靠垫 + 弧形扶手 + 雕花锥腿，彻底废除双圆环回形针！）
  const frenchLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.017, 0.0),
    new THREE.Vector2(0.020, 0.06),
    new THREE.Vector2(0.015, 0.14),
    new THREE.Vector2(0.024, 0.34),
    new THREE.Vector2(0.028, 0.41),
    new THREE.Vector2(0.022, 0.45),
  ], 12));
  const frenchSeatDomeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.255, 0.0),
    new THREE.Vector2(0.262, 0.032),
    new THREE.Vector2(0.238, 0.064),
    new THREE.Vector2(0.165, 0.082),
    new THREE.Vector2(0.002, 0.088),
  ], 24));
  // 立体倒角椭圆形木雕靠背外框（ExtrudeGeometry 镂空框）
  const medallionOuter = new THREE.Shape();
  medallionOuter.absellipse(0, 0, 0.255, 0.315, 0, Math.PI * 2, false, 0);
  const medallionHole = new THREE.Path();
  medallionHole.absellipse(0, 0, 0.188, 0.246, 0, Math.PI * 2, true, 0);
  medallionOuter.holes.push(medallionHole);
  const medallionFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(medallionOuter, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.010,
    bevelSegments: 2,
    curveSegments: 28,
  }));
  medallionFrameGeo.translate(0, 0, -0.018);

  // 嵌于圆框内的饱满丝绒椭圆形靠背软垫
  const medallionPadGeo = tracker.geo(new THREE.SphereGeometry(0.192, 20, 14));
  // 两侧雕花扶手曲线
  const armCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.23, 0.72, -0.22),
    new THREE.Vector3(-0.27, 0.69, -0.04),
    new THREE.Vector3(-0.25, 0.66, 0.14),
    new THREE.Vector3(-0.22, 0.48, 0.17),
  ]);
  const armCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.23, 0.72, -0.22),
    new THREE.Vector3(0.27, 0.69, -0.04),
    new THREE.Vector3(0.25, 0.66, 0.14),
    new THREE.Vector3(0.22, 0.48, 0.17),
  ]);
  const armGeoL = tracker.geo(new THREE.TubeGeometry(armCurveL, 18, 0.018, 8, false));
  const armGeoR = tracker.geo(new THREE.TubeGeometry(armCurveR, 18, 0.018, 8, false));

  function buildBalconyTeaChair(ox, oz, rotY) {
    const ch = new THREE.Group();
    ch.position.set(ox, 0, oz);
    ch.rotation.y = rotY;

    // 雕花象牙白座框 + 香槟金饰边 + 饱满皇家蓝丝绒圆座垫
    const apron = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.278, 0.272, 0.056, 24)), mats.ivoryWood);
    apron.position.y = 0.455;
    apron.castShadow = true;
    const goldSeatRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.275, 0.010, 8, 28)), mats.gold);
    goldSeatRim.rotation.x = Math.PI * 0.5;
    goldSeatRim.position.y = 0.480;
    const cushion = new THREE.Mesh(frenchSeatDomeGeo, mats.velvetBlue);
    cushion.position.y = 0.478;

    // 立体法式椭圆形雕花靠背框 + 鎏金内嵌珠边 + 丝绒软包靠背 + 顶部雕金丝带冠饰
    const backGroup = new THREE.Group();
    backGroup.position.set(0, 0.85, -0.245);
    backGroup.rotation.x = -0.10;
    const frame = new THREE.Mesh(medallionFrameGeo, mats.ivoryWood);
    frame.castShadow = true;
    const goldBead = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.008, 8, 28)), mats.gold);
    goldBead.scale.set(0.95, 1.24, 1.0);
    goldBead.position.z = 0.022;
    const backPad = new THREE.Mesh(medallionPadGeo, mats.velvetBlue);
    backPad.scale.set(0.97, 1.27, 0.26);
    const crestBow = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), mats.gold);
    crestBow.scale.set(1.55, 0.68, 0.45);
    crestBow.position.set(0, 0.335, 0.01);
    backGroup.add(frame, goldBead, backPad, crestBow);

    // 连接座框与圆背的双立柱 + 优雅弧形扶手
    [-0.17, 0.17].forEach((sx) => {
      const stile = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.020, 0.22, 8)), mats.ivoryWood);
      stile.position.set(sx, 0.56, -0.235);
      stile.rotation.x = -0.10;
      ch.add(stile);
    });
    const armL = new THREE.Mesh(armGeoL, mats.ivoryWood);
    const armR = new THREE.Mesh(armGeoR, mats.ivoryWood);
    const armPadGeo = tracker.geo(new THREE.CapsuleGeometry(0.022, 0.125, 6, 12));
    armPadGeo.rotateX(Math.PI * 0.5);
    const armTrimGeo = tracker.geo(new THREE.TorusGeometry(0.023, 0.0045, 6, 14));
    [-0.265, 0.265].forEach((ax) => {
      const pad = new THREE.Mesh(armPadGeo, mats.velvetBlue);
      pad.scale.set(1.18, 0.72, 1.0);
      pad.position.set(ax, 0.695, -0.02);
      const trimF = new THREE.Mesh(armTrimGeo, mats.gold);
      trimF.position.set(ax, 0.692, 0.044);
      const trimB = new THREE.Mesh(armTrimGeo, mats.gold);
      trimB.position.set(ax, 0.692, -0.084);
      ch.add(pad, trimF, trimB);
    });

    ch.add(apron, goldSeatRim, cushion, backGroup, armL, armR);

    // 四条古典车削锥形雕花腿 + 香槟金铜脚套
    [[-0.185, -0.185], [0.185, -0.185], [-0.185, 0.185], [0.185, 0.185]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(frenchLegGeo, mats.ivoryWood);
      leg.position.set(lx, 0, lz);
      leg.castShadow = true;
      const sabot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.015, 0.055, 10)), mats.gold);
      sabot.position.set(lx, 0.028, lz);
      const rosette = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.016, 10)), mats.gold);
      rosette.rotation.x = Math.PI * 0.5;
      rosette.position.set(lx, 0.455, lz > 0 ? lz + 0.024 : lz - 0.024);
      ch.add(leg, sabot, rosette);
    });
    ch.add(H.createContactShadowDecal(tracker, { w: 0.84, d: 0.84, opacity: 0.40, y: 0.008 }));
    heroTeaSuite.add(ch);
  }
  buildBalconyTeaChair(-0.88, 0.08, 1.15);
  buildBalconyTeaChair(0.88, 0.08, -1.15);

  // 桌面雪瓷蓝金下午茶具组（R9 P0：微收茶具与手记尺度并拉开间距，彻底消除茶盘边缘与手记贴撞！）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.68,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xf0d58c,
    accentBlue: 0x1658eb,
  });
  teaService.traverse((obj) => {
    if (obj.isMesh && obj.material && obj.material.metalness > 0.7) {
      obj.material.color.setHex(0xf0d58c);
      obj.material.emissive = new THREE.Color(0x7c5b1e);
      obj.material.emissiveIntensity = 0.32;
      obj.material.metalness = 0.54;
      obj.material.roughness = 0.28;
    }
  });
  teaService.position.set(-0.13, 0.788, -0.05);
  heroTeaSuite.add(teaService);

  const teaDiary = H.createDetailedBookstack(tracker, {
    count: 2,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.50,
    seed: 19,
    withShadow: true,
  });
  // 覆写雪瓷白/皇家蓝烫金书封与柔和夜色自发光，令桌面手记在月光下优雅醒目
  const diaryCoverMats = [];
  const diaryHandledMats = new Set();
  teaDiary.traverse((obj) => {
    if (!obj.isMesh || !obj.material || obj.material.transparent) return;
    const m = obj.material;
    if (diaryHandledMats.has(m)) return;
    diaryHandledMats.add(m);
    if (m.metalness > 0.7) {
      m.color.setHex(0xf0d58c);
      m.emissive = new THREE.Color(0x8a6724);
      m.emissiveIntensity = 0.28;
      m.metalness = 0.56;
      m.roughness = 0.26;
    } else if (m.map) {
      m.color.setHex(0xfbf8f0);
      m.emissive = new THREE.Color(0xdce6f5);
      m.emissiveIntensity = 0.22;
    } else if (m.roughness >= 0.8) {
      m.color.setHex(0xf6f2e8);
      m.emissive = new THREE.Color(0xcfdcf0);
      m.emissiveIntensity = 0.20;
    } else if (m.color && m.color.getHex() === 0x991b2e) {
      m.color.setHex(0x2563eb);
      m.emissive = new THREE.Color(0x1658eb);
      m.emissiveIntensity = 0.22;
    } else {
      const idx = diaryCoverMats.length;
      diaryCoverMats.push(m);
      if (idx % 2 === 1) {
        m.color.setHex(0xf3f8ff);
        m.emissive = new THREE.Color(0x8eb4e0);
        m.roughness = 0.36;
      } else {
        m.color.setHex(0x1658eb);
        m.emissive = new THREE.Color(0x1e4fc2);
        m.roughness = 0.42;
      }
      m.emissiveIntensity = 0.22;
    }
  });
  teaDiary.position.set(0.34, 0.788, 0.20);
  teaDiary.rotation.y = -0.45;
  heroTeaSuite.add(teaDiary);

  // 桌面暖琥珀渐变玻璃防风烛杯与互动暖金茶光柔晕（告别死白方块）
  const votive = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.036, 0.095, 16)), mats.votiveGlass);
  votive.position.set(0.06, 0.835, -0.34);
  const votiveBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.041, 0.012, 16)), mats.gold);
  votiveBase.position.set(0.06, 0.793, -0.34);
  const votiveRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.0035, 6, 18)), mats.gold);
  votiveRim.rotation.x = Math.PI * 0.5;
  votiveRim.position.set(0.06, 0.882, -0.34);
  const votiveFlame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.014, 0.038, 8)), mats.flameMat);
  votiveFlame.position.set(0.06, 0.848, -0.34);
  heroTeaSuite.add(votiveBase, votive, votiveRim, votiveFlame);

  const teaPulseMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffdf9a,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const teaPulseHalo = new THREE.Sprite(teaPulseMat);
  teaPulseHalo.position.set(0.04, 1.02, -0.06);
  teaPulseHalo.scale.set(1.15, 1.05, 1);
  heroTeaSuite.add(teaPulseHalo);

  updaters.push((dt, elapsed) => {
    teaService.update(elapsed);
    teaDiary.update(elapsed);
    votiveFlame.scale.y = 0.88 + 0.18 * Math.sin(elapsed * 9.2);
  });

  // =========================================================================
  // R5-② 英雄级核心道具组：象牙雪瓷白漆木 + 香槟金雕花线脚 + 温润浅胡桃嵌板观星矮案（位于 -2.30, 0, 1.95，错开后方望远镜三脚架）
  // =========================================================================
  const starDeskGroup = new THREE.Group();
  starDeskGroup.name = 'balcony_hero_starchart_desk';
  starDeskGroup.position.set(-2.30, 0, 1.95);
  starDeskGroup.rotation.y = 0.16;
  group.add(starDeskGroup);

  // 双弧形倒角象牙雪瓷白漆木观星矮案 + 温润浅胡桃嵌板 + 雪瓷大理石面 + 香槟金雕花桌裙线脚
  const deskW = 1.44;
  const deskD = 0.68;
  const deskH = 0.78;
  function makeSalonTopGeo(wHalf, dVal, thick, bevel) {
    const sh = new THREE.Shape();
    const r = dVal * 0.5;
    const straight = Math.max(0.06, wHalf - r);
    sh.moveTo(-straight, -r);
    sh.lineTo(straight, -r);
    sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
    sh.lineTo(-straight, r);
    sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
    sh.closePath();
    const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: thick,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 20,
    }));
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  const deskTop = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5, deskD, 0.044, 0.015), mats.deskIvoryTop);
  deskTop.name = 'starchart_desk_ivory_top';
  deskTop.position.y = deskH - 0.014;
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  const deskWalnutBorder = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5 - 0.032, deskD - 0.032, 0.012, 0.004), mats.walnut);
  deskWalnutBorder.position.y = deskH - 0.005;
  const deskInlay = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5 - 0.068, deskD - 0.068, 0.010, 0.004), mats.deskMarbleTop);
  deskInlay.name = 'starchart_desk_marble_top';
  deskInlay.position.y = deskH - 0.001;
  const deskApron = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5 - 0.07, deskD - 0.08, 0.056, 0.006), mats.ivoryWood);
  deskApron.position.y = deskH - 0.058;
  const deskApronPanel = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5 - 0.064, deskD - 0.074, 0.022, 0.003), mats.walnut);
  deskApronPanel.position.y = deskH - 0.074;
  const deskGoldBead = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5 - 0.060, deskD - 0.070, 0.013, 0.003), mats.gold);
  deskGoldBead.position.y = deskH - 0.112;
  const deskShelf = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5 - 0.16, deskD - 0.16, 0.022, 0.005), mats.ivoryWood);
  deskShelf.position.y = 0.21;
  const deskShelfGoldTrim = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5 - 0.184, deskD - 0.184, 0.009, 0.002), mats.gold);
  deskShelfGoldTrim.position.y = 0.216;
  const deskShelfInlay = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5 - 0.20, deskD - 0.20, 0.009, 0.002), mats.walnut);
  deskShelfInlay.position.y = 0.219;
  starDeskGroup.add(deskTop, deskWalnutBorder, deskInlay, deskApron, deskApronPanel, deskGoldBead, deskShelf, deskShelfGoldTrim, deskShelfInlay);

  // 象牙雪瓷白漆巴洛克车削雕花宝瓶桌腿（与右侧茶椅雪瓷贵族语言完全统一 + 香槟金脚套与卷草托架）
  const deskLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.032, 0.035),
    new THREE.Vector2(0.022, 0.085),
    new THREE.Vector2(0.042, 0.165),
    new THREE.Vector2(0.026, 0.245),
    new THREE.Vector2(0.034, 0.36),
    new THREE.Vector2(0.050, 0.48),
    new THREE.Vector2(0.036, 0.57),
    new THREE.Vector2(0.046, 0.65),
    new THREE.Vector2(0.038, 0.72),
  ], 16));
  const ferruleGeo = tracker.geo(new THREE.TorusGeometry(0.042, 0.007, 8, 18));
  ferruleGeo.rotateX(Math.PI * 0.5);
  const legBracketCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.52, 0),
    new THREE.Vector3(0.075, 0.56, 0),
    new THREE.Vector3(0.115, 0.65, 0),
    new THREE.Vector3(0.14, 0.69, 0),
  ]);
  const legBracketGeo = tracker.geo(new THREE.TubeGeometry(legBracketCurve, 12, 0.009, 6, false));

  [[-0.44, -0.21], [0.44, -0.21], [-0.44, 0.21], [0.44, 0.21]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(deskLegGeo, mats.ivoryWood);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    // 紧贴 0.026-0.028m 桌腿踝部，零空气缝隙
    const f1 = new THREE.Mesh(ferruleGeo, mats.gold);
    f1.scale.setScalar(0.64);
    f1.position.set(lx, 0.055, lz);
    const f2 = new THREE.Mesh(ferruleGeo, mats.gold);
    f2.scale.setScalar(1.06);
    f2.position.set(lx, 0.48, lz);
    const f3 = new THREE.Mesh(ferruleGeo, mats.gold);
    f3.position.set(lx, 0.64, lz);
    const br = new THREE.Mesh(legBracketGeo, mats.gold);
    br.position.set(lx, 0, lz);
    br.rotation.y = lx < 0 ? 0 : Math.PI;
    const legSh = H.createContactShadowDecal(tracker, { w: 0.14, d: 0.14, opacity: 0.42, y: 0.009, shape: 'oval', color: 0x0b1020 });
    legSh.position.set(lx, 0.009, lz);
    starDeskGroup.add(leg, f1, f2, f3, br, legSh);
  });

  // （已移除下层实心板上孤立的金色八面体小陀螺饰件，保持胡桃木嵌板净洁）

  starDeskGroup.add(H.createContactShadowDecal(tracker, {
    w: deskW + 0.34,
    d: deskD + 0.34,
    opacity: 0.42,
    y: 0.008,
  }));

  // 展开的北境星图羊皮纸卷轴 + 两端浅胡桃卷轴木柄与亮黄铜端帽 + 冰晶镇纸
  const scrollGeo = tracker.geo(new THREE.PlaneGeometry(0.64, 0.42, 16, 4));
  scrollGeo.rotateX(-Math.PI * 0.5);
  const sPos = scrollGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const sx = sPos.getX(i);
    const edgeCurl = Math.pow(Math.abs(sx) / 0.32, 3.0) * 0.022;
    sPos.setY(i, 0.006 + edgeCurl);
  }
  sPos.needsUpdate = true;
  scrollGeo.computeVertexNormals();
  const scrollMesh = new THREE.Mesh(scrollGeo, mats.scrollPaper);
  scrollMesh.position.set(-0.08, deskH + 0.003, 0.02);
  scrollMesh.rotation.y = 0.08;
  starDeskGroup.add(scrollMesh);

  const rollerGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.46, 12));
  rollerGeo.rotateX(Math.PI * 0.5);
  const knobGeo = tracker.geo(new THREE.SphereGeometry(0.028, 10, 8));
  [-0.33, 0.33].forEach((rx) => {
    const roller = new THREE.Mesh(rollerGeo, mats.walnut);
    roller.position.set(-0.08 + rx, deskH + 0.026, 0.02);
    const k1 = new THREE.Mesh(knobGeo, mats.brass);
    k1.position.set(-0.08 + rx, deskH + 0.026, -0.22);
    const k2 = new THREE.Mesh(knobGeo, mats.brass);
    k2.position.set(-0.08 + rx, deskH + 0.026, 0.26);
    starDeskGroup.add(roller, k1, k2);
  });

  // 稳稳压在羊皮纸卷轴一角的黄铜包边半圆冰晶穹顶镇纸（y = deskH + 0.008 零悬空，彻底取代悬浮裸八面体！）
  const crystalWeight = new THREE.Group();
  crystalWeight.position.set(0.18, deskH + 0.008, 0.16);
  const paperweightBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.054, 0.009),
    new THREE.Vector2(0.050, 0.015),
    new THREE.Vector2(0.044, 0.017),
    new THREE.Vector2(0.043, 0.008),
    new THREE.Vector2(0.002, 0.008),
  ], 24));
  const paperweightRim = new THREE.Mesh(paperweightBaseGeo, mats.brass);
  const paperweightBead = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.051, 0.0038, 8, 24)), mats.gold);
  paperweightBead.rotation.x = Math.PI * 0.5;
  paperweightBead.position.y = 0.0135;
  const paperweightDome = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.047, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    mats.iceCrystal
  );
  paperweightDome.scale.set(1.0, 0.78, 1.0);
  paperweightDome.position.y = 0.010;
  const crystalStarInlay = new THREE.Group();
  crystalStarInlay.position.y = 0.013;
  const starBarA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, 0.004, 0.008)), mats.gold);
  const starBarB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.008, 0.004, 0.044)), mats.gold);
  crystalStarInlay.add(starBarA, starBarB);
  crystalWeight.add(paperweightRim, paperweightBead, paperweightDome, crystalStarInlay);
  starDeskGroup.add(crystalWeight);

  // 精密机械发条浑天寻星仪（阶梯蓝钢 #232D3F + 拉丝古黄铜 #C2A054 底座、真倒角啮合齿轮组、
  // 交替黄铜/蓝钢带径向刻度凸耳常平架环、中央主轴、测地线金属笼包覆暖金日核与极细行星轨道）
  const astrolabe = new THREE.Group();
  astrolabe.name = 'balcony_precision_orrery';
  astrolabe.position.set(0.46, deskH + 0.002, -0.06);
  astrolabe.rotation.y = -0.34;

  // 1) 接地阴影 + 阶梯深蓝钢/拉丝古黄铜双阶精密机座 + 8 枚六角铜螺栓
  astrolabe.add(H.createContactShadowDecal(tracker, { w: 0.30, d: 0.30, opacity: 0.38, y: 0.0035 }));
  const bluedPlinthGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.132, 0.0),
    new THREE.Vector2(0.132, 0.008),
    new THREE.Vector2(0.126, 0.015),
    new THREE.Vector2(0.122, 0.022),
    new THREE.Vector2(0.002, 0.022),
  ], 32));
  const bluedPlinthMesh = new THREE.Mesh(bluedPlinthGeo, mats.orreryBluedSteel);
  bluedPlinthMesh.castShadow = true;
  bluedPlinthMesh.receiveShadow = true;

  const brassDeckGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.021),
    new THREE.Vector2(0.119, 0.021),
    new THREE.Vector2(0.118, 0.030),
    new THREE.Vector2(0.113, 0.036),
    new THREE.Vector2(0.002, 0.036),
  ], 32));
  const brassDeckMesh = new THREE.Mesh(brassDeckGeo, mats.orreryAntiqueBrass);
  brassDeckMesh.castShadow = true;
  brassDeckMesh.receiveShadow = true;

  const deckInsetRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.104, 0.0028, 8, 36)),
    mats.orreryBluedSteel
  );
  deckInsetRing.rotation.x = Math.PI * 0.5;
  deckInsetRing.position.y = 0.0365;

  const hexBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.0044, 0.0044, 0.007, 6));
  const hexBoltInst = new THREE.InstancedMesh(hexBoltGeo, mats.orreryPolishedBrass, 8);
  const boltDummy = new THREE.Object3D();
  for (let bi = 0; bi < 8; bi++) {
    const ba = (bi / 8) * Math.PI * 2 + Math.PI / 8;
    boltDummy.position.set(Math.cos(ba) * 0.111, 0.038, -Math.sin(ba) * 0.111);
    boltDummy.rotation.set(0, ba, 0);
    boltDummy.scale.set(1, 1, 1);
    boltDummy.updateMatrix();
    hexBoltInst.setMatrixAt(bi, boltDummy.matrix);
  }
  hexBoltInst.instanceMatrix.needsUpdate = true;

  // 中央蓝钢轴承套筒 + 弧形蓝钢 U 型摇篮支臂（精确托接最外圈子午环下枢）
  const centerBushingGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.035),
    new THREE.Vector2(0.024, 0.035),
    new THREE.Vector2(0.022, 0.048),
    new THREE.Vector2(0.015, 0.068),
    new THREE.Vector2(0.017, 0.088),
    new THREE.Vector2(0.012, 0.104),
    new THREE.Vector2(0.004, 0.106),
  ], 18));
  const centerBushing = new THREE.Mesh(centerBushingGeo, mats.orreryBluedSteel);
  centerBushing.castShadow = true;
  centerBushing.receiveShadow = true;

  const yokeArchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.034, 0.092),
    new THREE.Vector3(0, 0.072, 0.084),
    new THREE.Vector3(0, 0.104, 0.046),
    new THREE.Vector3(0, 0.110, 0.0),
    new THREE.Vector3(0, 0.104, -0.046),
    new THREE.Vector3(0, 0.072, -0.084),
    new THREE.Vector3(0, 0.034, -0.092),
  ]);
  const yokeArchMesh = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(yokeArchCurve, 24, 0.0068, 10, false)),
    mats.orreryBluedSteel
  );
  yokeArchMesh.castShadow = true;
  yokeArchMesh.receiveShadow = true;
  const yokeCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.012, 0.010, 12));
  const yokeFootF = new THREE.Mesh(yokeCollarGeo, mats.orreryPolishedBrass);
  yokeFootF.position.set(0, 0.039, 0.092);
  const yokeFootB = new THREE.Mesh(yokeCollarGeo, mats.orreryPolishedBrass);
  yokeFootB.position.set(0, 0.039, -0.092);
  astrolabe.add(bluedPlinthMesh, brassDeckMesh, deckInsetRing, hexBoltInst, centerBushing, yokeArchMesh, yokeFootF, yokeFootB);

  // 2) 精密倒角啮合齿轮传动组（同模数 m = 0.0045，精确节圆中心距 + 反向啮合角速比，零齿穿插）
  const orreryGears = [];
  const orreryMod = 0.0045;
  const gearGap = 0.0014;
  const arborShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.0052, 0.0058, 0.034, 10));
  const arborCapGeo = tracker.geo(new THREE.CylinderGeometry(0.0074, 0.0074, 0.0045, 10));

  const mainGearZ = 24;
  const mainGearPitch = (orreryMod * mainGearZ) * 0.5;
  const mainGearMesh = new THREE.Mesh(
    createClockworkGearGeo(THREE, tracker, {
      teeth: mainGearZ,
      pitchR: mainGearPitch,
      thickness: 0.0105,
      bevel: 0.0012,
      boreR: 0.014,
      holeCount: 6,
      holeR: 0.0078,
      holeOrbitR: 0.032,
    }),
    mats.orreryAntiqueBrass
  );
  mainGearMesh.position.set(0, 0.045, 0);
  mainGearMesh.castShadow = true;
  mainGearMesh.receiveShadow = true;
  astrolabe.add(mainGearMesh);
  orreryGears.push({ mesh: mainGearMesh, ratio: 1.0, phase: 0 });

  const stage1Specs = [
    { teeth: 12, phi: -2.26, mat: mats.orreryAntiqueBrass, arborMat: mats.orreryBluedSteel, holes: 0 },
    { teeth: 14, phi: -0.60, mat: mats.orreryAntiqueBrass, arborMat: mats.orreryBluedSteel, holes: 4 },
    { teeth: 12, phi: 2.18, mat: mats.orreryBluedSteel, arborMat: mats.orreryPolishedBrass, holes: 0 },
  ];
  for (let gi = 0; gi < stage1Specs.length; gi++) {
    const gs = stage1Specs[gi];
    const pR = (orreryMod * gs.teeth) * 0.5;
    const dist = mainGearPitch + pR + gearGap;
    const gx = Math.cos(gs.phi) * dist;
    const gz = -Math.sin(gs.phi) * dist;
    const gMesh = new THREE.Mesh(
      createClockworkGearGeo(THREE, tracker, {
        teeth: gs.teeth,
        pitchR: pR,
        thickness: 0.010,
        bevel: 0.0011,
        boreR: 0.0056,
        holeCount: gs.holes,
        holeR: 0.0042,
        holeOrbitR: pR * 0.56,
      }),
      gs.mat
    );
    gMesh.position.set(gx, 0.045, gz);
    gMesh.castShadow = true;
    gMesh.receiveShadow = true;
    const shaft = new THREE.Mesh(arborShaftGeo, gs.arborMat);
    shaft.position.set(gx, 0.044, gz);
    const cap = new THREE.Mesh(arborCapGeo, mats.orreryPolishedBrass);
    cap.position.set(gx, 0.056, gz);
    astrolabe.add(gMesh, shaft, cap);
    const ratio = -(mainGearZ / gs.teeth);
    const phase = gs.phi + Math.PI - Math.PI / gs.teeth + (mainGearZ / gs.teeth) * gs.phi;
    gMesh.rotation.y = phase;
    orreryGears.push({ mesh: gMesh, ratio, phase });
  }

  // 二阶上层蓝钢同轴驱动轮 + 偏心黄铜擒纵副齿轮（y = 0.064）
  const upperMainZ = 16;
  const upperMainPitch = (orreryMod * upperMainZ) * 0.5;
  const upperMainMesh = new THREE.Mesh(
    createClockworkGearGeo(THREE, tracker, {
      teeth: upperMainZ,
      pitchR: upperMainPitch,
      thickness: 0.0085,
      bevel: 0.0010,
      boreR: 0.011,
      holeCount: 4,
      holeR: 0.0046,
      holeOrbitR: 0.021,
    }),
    mats.orreryBluedSteel
  );
  upperMainMesh.position.set(0, 0.064, 0);
  upperMainMesh.castShadow = true;
  upperMainMesh.receiveShadow = true;
  astrolabe.add(upperMainMesh);
  orreryGears.push({ mesh: upperMainMesh, ratio: 1.0, phase: 0.25 });

  const escZ = 10;
  const escPitch = (orreryMod * escZ) * 0.5;
  const escPhi = 0.94;
  const escDist = upperMainPitch + escPitch + gearGap;
  const escX = Math.cos(escPhi) * escDist;
  const escZPos = -Math.sin(escPhi) * escDist;
  const escMesh = new THREE.Mesh(
    createClockworkGearGeo(THREE, tracker, {
      teeth: escZ,
      pitchR: escPitch,
      thickness: 0.0085,
      bevel: 0.0010,
      boreR: 0.0046,
    }),
    mats.orreryPolishedBrass
  );
  escMesh.position.set(escX, 0.064, escZPos);
  escMesh.castShadow = true;
  escMesh.receiveShadow = true;
  const escPost = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.0048, 0.0062, 0.044, 10)),
    mats.orreryBluedSteel
  );
  escPost.position.set(escX, 0.056, escZPos);
  astrolabe.add(escMesh, escPost);
  const escRatio = -(upperMainZ / escZ);
  const escPhase = escPhi + Math.PI - Math.PI / escZ + (upperMainZ / escZ) * (escPhi - 0.25);
  escMesh.rotation.y = escPhase;
  orreryGears.push({ mesh: escMesh, ratio: escRatio, phase: escPhase });

  // 3) 四层交替古黄铜/深蓝钢带径向刻度凸耳精密常平架环 + 黄铜枢轴销钉 + 中央黄铜贯通主轴
  const orreryCenterY = 0.270;
  const gimbalPinGeo = tracker.geo(new THREE.CylinderGeometry(0.0034, 0.0034, 0.028, 8));

  // Ring 1（最外固定子午刻度环 · 拉丝古黄铜 #C2A054）
  const astroOuterRing = buildClockworkGimbalRing(THREE, tracker, {
    rInner: 0.155,
    rOuter: 0.168,
    depth: 0.015,
    bevel: 0.0014,
    mat: mats.orreryAntiqueBrass,
    lugMat: mats.orreryPolishedBrass,
    tickCount: 48,
    majorEvery: 6,
  });
  astroOuterRing.position.y = orreryCenterY;

  // 顶/底黄铜子午轴套与精车顶饰尖帽 + 中央垂直主轴
  const centralSpindle = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.0032, 0.0038, 0.435, 10)),
    mats.orreryPolishedBrass
  );
  centralSpindle.position.y = 0.255;
  centralSpindle.castShadow = true;
  const topCollar = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.0095, 0.012, 0.018, 12)),
    mats.orreryBluedSteel
  );
  topCollar.position.y = orreryCenterY + 0.168;
  const topFinial = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.0068, 0.024, 10)),
    mats.orreryPolishedBrass
  );
  topFinial.position.y = orreryCenterY + 0.189;
  const botClampCollar = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.012, 0.013, 0.016, 12)),
    mats.orreryPolishedBrass
  );
  botClampCollar.position.y = orreryCenterY - 0.162;

  // Ring 2（外常平架环 · 深蓝钢 #232D3F，绕 Y 轴进动）
  const astroPivot = new THREE.Group();
  astroPivot.position.y = orreryCenterY;
  const astroOuterGimbal = buildClockworkGimbalRing(THREE, tracker, {
    rInner: 0.128,
    rOuter: 0.139,
    depth: 0.013,
    bevel: 0.0013,
    mat: mats.orreryBluedSteel,
    lugMat: mats.orreryBluedSteel,
    tickCount: 40,
    majorEvery: 5,
  });
  astroOuterGimbal.rotation.y = Math.PI * 0.28;
  [-1, 1].forEach((sgn) => {
    const pin = new THREE.Mesh(gimbalPinGeo, mats.orreryPolishedBrass);
    pin.position.set(0, sgn * 0.146, 0);
    astroPivot.add(pin);
  });
  astroPivot.add(astroOuterGimbal);

  // Ring 3（中黄道刻度环 · 拉丝古黄铜 #C2A054，斜倾嵌套于 Ring 2 内）
  const astroEcliptic = new THREE.Group();
  astroEcliptic.rotation.set(0.36, 0.62, 0);
  const astroMidRing = buildClockworkGimbalRing(THREE, tracker, {
    rInner: 0.102,
    rOuter: 0.112,
    depth: 0.012,
    bevel: 0.0012,
    mat: mats.orreryAntiqueBrass,
    lugMat: mats.orreryPolishedBrass,
    tickCount: 36,
    majorEvery: 6,
  });
  [-1, 1].forEach((sgn) => {
    const pin = new THREE.Mesh(gimbalPinGeo, mats.orreryPolishedBrass);
    pin.rotation.z = Math.PI * 0.5;
    pin.position.set(sgn * 0.120, 0, 0);
    astroEcliptic.add(pin);
  });
  astroEcliptic.add(astroMidRing);
  astroPivot.add(astroEcliptic);

  // Ring 4（内赤道刻度环 · 深蓝钢 #232D3F，斜倾嵌套于 Ring 3 内）
  const astroInnerPivot = new THREE.Group();
  astroInnerPivot.rotation.set(-0.44, -0.45, 0.30);
  const astroInnerRing = buildClockworkGimbalRing(THREE, tracker, {
    rInner: 0.078,
    rOuter: 0.087,
    depth: 0.010,
    bevel: 0.0010,
    mat: mats.orreryBluedSteel,
    lugMat: mats.orreryPolishedBrass,
    tickCount: 32,
    majorEvery: 4,
  });
  [-1, 1].forEach((sgn) => {
    const pin = new THREE.Mesh(gimbalPinGeo, mats.orreryPolishedBrass);
    pin.scale.set(0.85, 0.78, 0.85);
    pin.position.set(0, sgn * 0.094, 0);
    astroInnerPivot.add(pin);
  });
  astroInnerPivot.add(astroInnerRing);
  astroEcliptic.add(astroInnerPivot);

  // 4) 中央暖金发光太阳球 + 精密深蓝钢测地线金属球笼 + 3 道发丝级行星轨道与微缩行星
  const orrerySunCore = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.0275, 20, 14)),
    mats.orrerySunGold
  );
  orrerySunCore.position.y = orreryCenterY;
  const orrerySunCage = buildGeodesicSunCage(THREE, tracker, 0.0328, 0.00105, 0.0016, mats.orreryCageSteel);
  orrerySunCage.position.y = orreryCenterY;

  const orreryPlanets = [];
  const orbitSpecs = [
    { r: 0.044, tube: 0.00095, rx: 0.24, rz: -0.18, pR: 0.0046, mat: mats.orreryBluedSteel, speed: 1.05, phase: 0.4, ringed: false, moon: false },
    { r: 0.056, tube: 0.00105, rx: -0.32, rz: 0.22, pR: 0.0066, mat: mats.orreryAntiqueBrass, speed: -0.68, phase: 2.2, ringed: true, moon: false },
    { r: 0.068, tube: 0.00110, rx: 0.40, rz: 0.30, pR: 0.0056, mat: mats.orreryPolishedBrass, speed: 0.46, phase: 4.1, ringed: false, moon: true },
  ];
  for (let oi = 0; oi < orbitSpecs.length; oi++) {
    const os = orbitSpecs[oi];
    const orbitGroup = new THREE.Group();
    orbitGroup.position.y = orreryCenterY;
    orbitGroup.rotation.set(os.rx, 0, os.rz);
    const rail = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(os.r, os.tube, 6, 40)),
      mats.orreryPolishedBrass
    );
    rail.rotation.x = Math.PI * 0.5;
    orbitGroup.add(rail);

    const carrier = new THREE.Group();
    carrier.rotation.y = os.phase;
    const pMesh = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(os.pR, 12, 10)), os.mat);
    pMesh.position.set(os.r, 0, 0);
    carrier.add(pMesh);
    if (os.ringed) {
      const pRing = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(os.pR * 1.75, 0.0011, 6, 20)),
        mats.orreryPolishedBrass
      );
      pRing.rotation.set(Math.PI * 0.38, 0.2, 0.28);
      pRing.position.set(os.r, 0, 0);
      carrier.add(pRing);
    }
    if (os.moon) {
      const mArm = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.0006, 0.0006, 0.012, 5)),
        mats.orreryPolishedBrass
      );
      mArm.rotation.z = Math.PI * 0.5;
      mArm.position.set(os.r + 0.006, 0.002, 0);
      const moonMesh = new THREE.Mesh(
        tracker.geo(new THREE.SphereGeometry(0.0024, 8, 6)),
        mats.orreryBluedSteel
      );
      moonMesh.position.set(os.r + 0.0115, 0.002, 0);
      carrier.add(mArm, moonMesh);
    }
    orbitGroup.add(carrier);
    astrolabe.add(orbitGroup);
    orreryPlanets.push({ carrier, speed: os.speed, phase: os.phase });
  }

  astrolabe.add(
    astroOuterRing, centralSpindle, topCollar, topFinial, botClampCollar,
    astroPivot, orrerySunCore, orrerySunCage
  );
  starDeskGroup.add(astrolabe);

  // 便携黄铜单筒观星小镜（移至卷轴前方净空位，与左木轴柄保持 >= 0.06m 净距）
  const spyglass = new THREE.Group();
  spyglass.position.set(-0.12, deskH + 0.030, 0.27);
  spyglass.rotation.y = 0.06;
  const spTube1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.024, 0.24, 14)), mats.brass);
  spTube1.rotation.z = Math.PI * 0.5;
  const spTube2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.018, 0.18, 12)), mats.gold);
  spTube2.rotation.z = Math.PI * 0.5;
  spTube2.position.x = 0.18;
  const spBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.027, 0.005, 6, 14)), mats.gold);
  spBand.rotation.y = Math.PI * 0.5;
  spBand.position.x = 0.08;
  spyglass.add(spTube1, spTube2, spBand);
  starDeskGroup.add(spyglass);

  // 案头观星手札书叠（H.createDetailedBookstack）
  const astroBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: false,
    leaning: 0,
    scale: 0.46,
    seed: 31,
    withShadow: true,
  });
  astroBooks.position.set(-0.48, deskH + 0.002, -0.14);
  astroBooks.rotation.y = 0.28;
  starDeskGroup.add(astroBooks);

  // 互动银蓝星芒柔光晕
  const scrollPulseMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const scrollPulseHalo = new THREE.Sprite(scrollPulseMat);
  scrollPulseHalo.position.set(0.04, deskH + 0.36, 0.02);
  scrollPulseHalo.scale.set(1.45, 1.15, 1);
  starDeskGroup.add(scrollPulseHalo);

  // =========================================================================
  // R5-③ 雪瓷石座 + 亮银青铁艺（#4a6288）+ 香槟金卷草雕花直立八角宫灯
  //      全部摆于前景柱/帷幔完全不遮挡且不挡城堡与画架的净空位（x = ±7.35, z = -2.18 与 x = ±11.4, z = -2.15）
  //      全三层合计新增 PointLight 严格 <= 2（仅两盏主翼灯柱在非软渲染下启用）
  // =========================================================================
  const lanternPosts = [];
  const lanternGlassGeo = tracker.geo(new THREE.CylinderGeometry(0.180, 0.128, 0.38, 8));
  const lanternRibGeo = tracker.geo(new THREE.CylinderGeometry(0.0145, 0.0135, 0.41, 8));
  const lanternOuterIronRibGeo = tracker.geo(new THREE.CylinderGeometry(0.0095, 0.009, 0.41, 6));
  const lanternWaistGoldGeo = tracker.geo(new THREE.TorusGeometry(0.168, 0.011, 8, 24));
  lanternWaistGoldGeo.rotateX(Math.PI * 0.5);
  const lanternWaistIronGeo = tracker.geo(new THREE.TorusGeometry(0.174, 0.0085, 8, 24));
  lanternWaistIronGeo.rotateX(Math.PI * 0.5);
  const lanternCandleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, -0.042),
    new THREE.Vector2(0.028, -0.032),
    new THREE.Vector2(0.040, -0.004),
    new THREE.Vector2(0.033, 0.032),
    new THREE.Vector2(0.017, 0.068),
    new THREE.Vector2(0.005, 0.095),
    new THREE.Vector2(0.001, 0.108),
  ], 10));
  const lanternCradleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.092, 0.02),
    new THREE.Vector2(0.172, 0.105),
    new THREE.Vector2(0.148, 0.138),
  ], 8));
  const lanternHoodGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.19, 0.08),
    new THREE.Vector2(0.115, 0.18),
    new THREE.Vector2(0.048, 0.25),
    new THREE.Vector2(0.018, 0.34),
    new THREE.Vector2(0.002, 0.39),
  ], 8));
  const lanternPorcelainPedestalGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.27, 0.0),
    new THREE.Vector2(0.26, 0.09),
    new THREE.Vector2(0.205, 0.18),
    new THREE.Vector2(0.22, 0.24),
    new THREE.Vector2(0.165, 0.44),
    new THREE.Vector2(0.195, 0.52),
    new THREE.Vector2(0.155, 0.56),
    new THREE.Vector2(0.002, 0.56),
  ], 16));

  function buildNobleLanternPost(lc) {
    const g = new THREE.Group();
    g.name = 'balcony_standing_lantern_' + (lc.x < 0 ? 'L' : 'R') + '_' + Math.abs(Math.round(lc.x));
    g.position.set(lc.x, 0, lc.z);
    g.rotation.y = lc.rotY;

    const h = lc.h;
    // 1. 雕刻雪瓷石座底座（明亮优雅，彻底告别煤球底座）
    const plinthMesh = new THREE.Mesh(lanternPorcelainPedestalGeo, mats.snowMarble);
    plinthMesh.castShadow = true;
    plinthMesh.receiveShadow = true;
    g.add(plinthMesh);

    // 2. 亮银青铁艺直立修长柱身（y = 0.52..h）
    const shaftProfile = [
      new THREE.Vector2(0.135, 0.52),
      new THREE.Vector2(0.105, 0.64),
      new THREE.Vector2(0.078, 0.78),
      new THREE.Vector2(0.062, h * 0.58),
      new THREE.Vector2(0.086, h * 0.61),
      new THREE.Vector2(0.056, h * 0.64),
      new THREE.Vector2(0.050, h - 0.28),
      new THREE.Vector2(0.105, h - 0.16),
      new THREE.Vector2(0.138, h - 0.08),
      new THREE.Vector2(0.086, h - 0.02),
      new THREE.Vector2(0.002, h),
    ];
    const postMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(shaftProfile, 16)), mats.wroughtIron);
    postMesh.castShadow = true;
    g.add(postMesh);

    // 香槟金柱座压环、腰环与柱头冠环
    [0.09, 0.54, h * 0.61, h - 0.11].forEach((ry, ri) => {
      const r = ri === 0 ? 0.265 : ri === 1 ? 0.195 : ri === 2 ? 0.090 : 0.140;
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r, 0.015, 8, 20)), mats.gold);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = ry;
      g.add(ring);
    });

    // 四向对称巴洛克香槟金卷草托耳（托起直立宫灯头，绝无“淋浴花洒”弯头）
    for (let k = 0; k < 4; k++) {
      const ear = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.055, h - 0.34, 0),
          new THREE.Vector3(0.195, h - 0.22, 0),
          new THREE.Vector3(0.155, h - 0.04, 0),
        ]), 12, 0.012, 6, false)),
        mats.gold
      );
      ear.rotation.y = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      g.add(ear);
    }

    // 八角香槟金宝盖与加粗香槟金/深铁双层雕花灯骨 + 控曝暖琥珀渐变琉璃直立宫灯头（emissiveIntensity 严格 <= 0.88）
    const head = new THREE.Group();
    head.position.set(0, h + 0.01, 0);
    const cradle = new THREE.Mesh(lanternCradleGeo, mats.lanternChampagneRib);
    const hood = new THREE.Mesh(lanternHoodGeo, mats.gold);
    hood.position.y = 0.50;
    const hoodCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.215, 0.017, 8, 20)), mats.lanternDarkIron);
    hoodCollar.rotation.x = Math.PI * 0.5;
    hoodCollar.position.y = 0.50;
    const lowerCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.144, 0.014, 8, 20)), mats.lanternDarkIron);
    lowerCollar.rotation.x = Math.PI * 0.5;
    lowerCollar.position.y = 0.125;
    const waistGoldBand = new THREE.Mesh(lanternWaistGoldGeo, mats.lanternChampagneRib);
    waistGoldBand.position.y = 0.31;
    const waistIronBand = new THREE.Mesh(lanternWaistIronGeo, mats.lanternDarkIron);
    waistIronBand.position.y = 0.31;
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.044, 0)), mats.gold);
    finial.scale.set(0.85, 1.55, 0.85);
    finial.position.y = 0.91;

    const shadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf0c982,
      map: standingLanternAmberTex,
      emissiveMap: standingLanternAmberTex,
      emissive: new THREE.Color(0xe49636),
      emissiveIntensity: 0.54,
      roughness: 0.38,
      metalness: 0.04,
      clearcoat: 0.38,
      clearcoatRoughness: 0.34,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
    }));
    shadeMat.userData = { isStandingLanternGlow: true };
    const glassPane = new THREE.Mesh(lanternGlassGeo, shadeMat);
    glassPane.position.y = 0.31;

    const candleMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffd882,
      emissive: new THREE.Color(0xed9d30),
      emissiveIntensity: 0.74,
      roughness: 0.24,
      metalness: 0.02,
    }));
    candleMat.userData = { isStandingLanternGlow: true };
    const innerCandle = new THREE.Mesh(lanternCandleGeo, candleMat);
    innerCandle.position.y = 0.27;

    head.add(cradle, hood, hoodCollar, lowerCollar, waistGoldBand, waistIronBand, finial, glassPane, innerCandle);
    // 加粗 8 根香槟金主竖棂 + 外覆深铁高对比轮廓细肋（严防发光玻璃吃掉竖棂）
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const rib = new THREE.Mesh(lanternRibGeo, mats.lanternChampagneRib);
      rib.position.set(ca * 0.164, 0.31, sa * 0.164);
      rib.rotation.z = -ca * 0.12;
      rib.rotation.x = sa * 0.12;
      const outerIronRib = new THREE.Mesh(lanternOuterIronRibGeo, mats.lanternDarkIron);
      outerIronRib.position.set(ca * 0.175, 0.31, sa * 0.175);
      outerIronRib.rotation.z = -ca * 0.12;
      outerIronRib.rotation.x = sa * 0.12;
      head.add(rib, outerIronRib);
    }

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xf2b454,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.31;
    halo.scale.set(1.12, 1.12, 1);
    head.add(halo);

    let light = null;
    if (lc.withLight) {
      light = new THREE.PointLight(0xffc978, 1.55, 12, 1.65);
      light.position.set(0, 0.28, 0.34);
      head.add(light);
    }

    g.add(head);
    g.add(H.createContactShadowDecal(tracker, { w: 1.02, d: 1.02, opacity: 0.40, y: 0.008 }));
    group.add(g);

    return {
      update(elapsed, env) {
        const night = env ? (env.nightFactor ?? 1) : 1;
        const dusk = env ? (env.duskFactor ?? 0) : 0;
        const breath = 0.94 + 0.06 * Math.sin(elapsed * 4.2 + lc.x);
        const lv = Math.min(1.05, 0.46 + night * 0.44 + dusk * 0.26);
        shadeMat.emissiveIntensity = Math.min(0.66, 0.54 * lv * breath);
        candleMat.emissiveIntensity = Math.min(0.86, 0.74 * lv * breath);
        haloMat.opacity = Math.min(0.22, 0.16 * lv * breath);
        if (light) light.intensity = 1.45 * lv * breath;
      },
    };
  }

  const lanternConfigs = [
    { x: -7.35,  z: -1.96, h: 2.24, style: 'standing', rotY: 0.0, withLight: !isSoftware },
    { x:  7.35,  z: -1.96, h: 2.24, style: 'standing', rotY: 0.0, withLight: !isSoftware },
    { x: -11.35, z: -1.96, h: 2.02, style: 'standing', rotY: 0.0, withLight: false },
    { x:  11.35, z: -1.96, h: 2.02, style: 'standing', rotY: 0.0, withLight: false },
  ];
  for (let i = 0; i < lanternConfigs.length; i++) {
    lanternPosts.push(buildNobleLanternPost(lanternConfigs[i]));
  }

  // 露台左右出口前侧雪瓷画廊壁面描金星夜挂画（画框背面严贴 ±15.50 实体石墙零悬空，居中于 z=3.05 无窗画廊开间零叠窗！）
  const starryPaintings = [];
  const wallPaintingSpecs = [
    { x: -15.465, y: 2.94, z: 3.05, ry: Math.PI * 0.5,  w: 1.02, h: 1.24, seed: 11 },
    { x:  15.465, y: 2.94, z: 3.05, ry: -Math.PI * 0.5, w: 1.02, h: 1.24, seed: 23 },
  ];
  for (let i = 0; i < wallPaintingSpecs.length; i++) {
    const wp = wallPaintingSpecs[i];
    const painting = H.createOrnateFramePainting(tracker, {
      width: wp.w,
      height: wp.h,
      frameWidth: 0.095,
      subject: 'starry',
      seed: wp.seed,
      frameColor: 0xf0d58c,
      withLightBar: false,
      withPointLight: false,
    });
    painting.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      if (obj.material.map) {
        obj.material.emissiveMap = obj.material.map;
        obj.material.emissive = new THREE.Color(0xcce2ff);
        obj.material.emissiveIntensity = 0.48;
      } else if (obj.material.metalness > 0.65) {
        obj.material.color.setHex(0xf0d58c);
        obj.material.emissive = new THREE.Color(0x7c5b1e);
        obj.material.emissiveIntensity = 0.34;
        obj.material.metalness = 0.54;
        obj.material.roughness = 0.28;
      }
    });
    painting.position.set(wp.x, wp.y, wp.z);
    painting.rotation.y = wp.ry;
    group.add(painting);
    starryPaintings.push(painting);
  }

  // 西翼象牙白雕花漆金贵族沙龙画架（加粗 0.086 立柱 + 同轴精对腿脚铜套 + 亮香槟金画框 + 清晰黄铜画灯，彻底离开 -5.4 蓝旗横杆！）
  const starEasel = new THREE.Group();
  starEasel.name = 'balcony_gilded_starchart_easel';
  starEasel.position.set(-6.15, 0, -1.35);
  starEasel.rotation.y = 0.42;
  starEasel.add(H.createContactShadowDecal(tracker, { w: 1.28, d: 1.12, opacity: 0.40, y: 0.008 }));

  // 厚实象牙白雕花双前立柱（0.086）+ 香槟金细嵌线 + 数学同轴精准对齐 legFoot 腿脚铜套与接地脚垫
  const easelTiltZ = 0.11;
  const easelLegLen = 2.08;
  const easelLegCenterY = 1.03;
  [-1, 1].forEach((side) => {
    const cx = side * 0.31;
    const rotZ = side * easelTiltZ;
    const legIvory = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.086, easelLegLen, 0.072)),
      mats.ivoryWood
    );
    legIvory.position.set(cx, easelLegCenterY, 0);
    legIvory.rotation.z = rotZ;
    legIvory.castShadow = true;

    const legGoldFlute = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.018, easelLegLen - 0.18, 0.076)),
      mats.gold
    );
    legGoldFlute.position.set(cx, easelLegCenterY, 0);
    legGoldFlute.rotation.z = rotZ;

    // 精确沿立柱轴线底端计算腿脚铜套坐标（零错位！）
    const footX = cx + side * ((easelLegLen * 0.5 - 0.055) * Math.sin(easelTiltZ));
    const footTipX = cx + side * ((easelLegLen * 0.5) * Math.sin(easelTiltZ));
    const legFoot = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.050, 0.044, 0.11, 14)),
      mats.gold
    );
    legFoot.position.set(footX, 0.055, 0);
    legFoot.rotation.z = rotZ;
    const footPad = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.052, 0.056, 0.018, 14)),
      mats.brass
    );
    footPad.position.set(footTipX, 0.009, 0);

    starEasel.add(legIvory, legGoldFlute, legFoot, footPad);
  });

  // 厚实象牙白后撑腿 + 同轴香槟金脚套
  const backTiltX = 0.28;
  const backLen = 1.98;
  const eBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.074, backLen, 0.068)), mats.ivoryWood);
  eBack.position.set(0, 0.96, -0.34);
  eBack.rotation.x = backTiltX;
  eBack.castShadow = true;
  const backFootZ = -0.34 - (backLen * 0.5 - 0.055) * Math.sin(backTiltX);
  const eBackFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.038, 0.11, 12)), mats.gold);
  eBackFoot.position.set(0, 0.055, backFootZ);
  eBackFoot.rotation.x = backTiltX;

  const eCrossLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.068, 0.052)), mats.ivoryWood);
  eCrossLow.position.set(0, 0.44, 0.0);
  const eCrossGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.016, 0.058)), mats.gold);
  eCrossGold.position.set(0, 0.44, 0.0);
  const eLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.074, 0.17)), mats.ivoryWood);
  eLedge.position.set(0, 0.84, 0.06);
  const eLedgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.022, 0.18)), mats.gold);
  eLedgeGold.position.set(0, 0.882, 0.06);
  const eTopCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.092, 0.082)), mats.ivoryWood);
  eTopCap.position.set(0, 2.06, -0.02);
  const eTopGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.024, 0.090)), mats.gold);
  eTopGold.position.set(0, 2.11, -0.02);
  const eCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.076, 0)), mats.gold);
  eCrest.scale.set(1.35, 0.92, 0.52);
  eCrest.position.set(0, 2.18, -0.01);
  starEasel.add(eBack, eBackFoot, eCrossLow, eCrossGold, eLedge, eLedgeGold, eTopCap, eTopGold, eCrest);

  // 明亮华贵的皇家蓝鎏金十二宫星图（亮香槟金浮雕画框 + emissiveMap 补亮）
  const easelArtGroup = new THREE.Group();
  easelArtGroup.position.set(0, 1.44, 0.055);
  easelArtGroup.rotation.x = -0.10;
  const eFw = 0.98;
  const eFh = 1.16;
  const eRim = 0.084;
  const frameOuter = new THREE.Shape();
  frameOuter.moveTo(-eFw * 0.5, -eFh * 0.5);
  frameOuter.lineTo(eFw * 0.5, -eFh * 0.5);
  frameOuter.lineTo(eFw * 0.5, eFh * 0.5);
  frameOuter.lineTo(-eFw * 0.5, eFh * 0.5);
  frameOuter.closePath();
  const frameHole = new THREE.Path();
  frameHole.moveTo(-eFw * 0.5 + eRim, -eFh * 0.5 + eRim);
  frameHole.lineTo(eFw * 0.5 - eRim, -eFh * 0.5 + eRim);
  frameHole.lineTo(eFw * 0.5 - eRim, eFh * 0.5 - eRim);
  frameHole.lineTo(-eFw * 0.5 + eRim, eFh * 0.5 - eRim);
  frameHole.closePath();
  frameOuter.holes.push(frameHole);
  const easelFrameMesh = new THREE.Mesh(
    tracker.geo(new THREE.ExtrudeGeometry(frameOuter, {
      depth: 0.058,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.024,
      bevelSegments: 2,
    })),
    mats.gold
  );
  easelFrameMesh.castShadow = true;
  const easelBackBoard = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(eFw - 0.04, eFh - 0.04, 0.026)),
    mats.walnut
  );
  easelBackBoard.position.z = 0.008;

  const starchartTex = (worldTex && typeof worldTex.artTexture === 'function'
    ? worldTex.artTexture('painting_gallery_starchart')
    : null) || createGildedZodiacCanvasFallback(THREE, tracker);
  const easelArtMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf6faff,
    map: starchartTex,
    emissiveMap: starchartTex,
    emissive: new THREE.Color(0xd2e6ff),
    emissiveIntensity: 0.62,
    roughness: 0.40,
    metalness: 0.04,
  }));
  const easelCanvasMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(eFw - eRim * 2 + 0.02, eFh - eRim * 2 + 0.02)),
    easelArtMat
  );
  easelCanvasMesh.position.z = 0.036;

  // 清晰精致黄铜鹅颈画廊小画灯（亮香槟黄铜底座/弯颈 + 复古钟形灯罩 + 柔暖洗画微光）
  const sconceMount = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.048, 0.030, 14)), mats.brass);
  sconceMount.rotation.x = Math.PI * 0.5;
  sconceMount.position.set(0, eFh * 0.5 - 0.015, 0.070);
  const sconceNeckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, eFh * 0.5 - 0.015, 0.075),
    new THREE.Vector3(0, eFh * 0.5 + 0.13, 0.14),
    new THREE.Vector3(0, eFh * 0.5 + 0.14, 0.26),
    new THREE.Vector3(0, eFh * 0.5 + 0.085, 0.28),
  ]);
  const sconceNeck = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sconceNeckCurve, 14, 0.012, 8, false)), mats.brass);
  const sconceBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.018, 0.082),
    new THREE.Vector2(0.036, 0.060),
    new THREE.Vector2(0.072, 0.016),
    new THREE.Vector2(0.088, 0.0),
  ], 16));
  const sconceBell = new THREE.Mesh(sconceBellGeo, mats.gold);
  sconceBell.position.set(0, eFh * 0.5 + 0.025, 0.275);
  sconceBell.rotation.x = -0.35;
  const sconceBulbMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe4a0 }));
  const sconceBulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 10, 8)), sconceBulbMat);
  sconceBulb.position.set(0, eFh * 0.5 + 0.028, 0.260);
  const sconceWashMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffdf9e,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sconceWash = new THREE.Sprite(sconceWashMat);
  sconceWash.position.set(0, 0.24, 0.09);
  sconceWash.scale.set(0.92, 0.72, 1);

  easelArtGroup.add(easelFrameMesh, easelBackBoard, easelCanvasMesh, sconceMount, sconceNeck, sconceBell, sconceBulb, sconceWash);
  starEasel.add(easelArtGroup);
  group.add(starEasel);
  starryPaintings.push({
    update(elapsed, env) {
      const night = env ? (env.nightFactor ?? 1) : 1;
      const pulse = 0.96 + 0.04 * Math.sin(elapsed * 3.1);
      easelArtMat.emissiveIntensity = (0.42 + night * 0.26) * pulse;
      sconceWashMat.opacity = (0.14 + night * 0.12) * pulse;
    },
  });

  // =========================================================================
  // R6. 次级微细节与星夜浪漫氛围
  //     雪瓷高脚花钵立体白玫瑰与舒展蓝雪花簇（彻底告别低模蓝花椰菜小球！）+ 栏杆垂旗 + 落瓣微霜晶
  // =========================================================================
  const urnPedestalGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.06),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.095, 0.34),
    new THREE.Vector2(0.16, 0.42),
    new THREE.Vector2(0.29, 0.56),
    new THREE.Vector2(0.32, 0.72),
    new THREE.Vector2(0.35, 0.76),
    new THREE.Vector2(0.28, 0.77),
    new THREE.Vector2(0.24, 0.64),
  ], 24));
  const urnGoldLipGeo = tracker.geo(new THREE.TorusGeometry(0.34, 0.014, 8, 28));
  urnGoldLipGeo.rotateX(Math.PI * 0.5);

  // 封顶雪瓷花钵内部深沃土盘 + 天鹅绒苔藓隆起（r = 0.29..0.305, y = 0.71..0.75，零空碗黑缝！）
  const urnSoilPlugGeo = tracker.geo(new THREE.CylinderGeometry(0.304, 0.252, 0.062, 24));
  const urnMossDomeGeo = tracker.geo(new THREE.SphereGeometry(0.292, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52));
  const urnMossTuftGeo = tracker.geo(new THREE.SphereGeometry(0.088, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55));

  // 三维杯状外卷月光玫瑰花瓣、五裂萼片、多层金花蕊、三裂带脉常春藤叶与五瓣蓝雪花（彻底清除 frostBloom 纸片云！）
  function buildUrnCurvedPetalGeo(maxHalfW, height, cupDepth, curlOut, segU = 5, segV = 5) {
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      const baseTap = Math.pow(Math.sin(Math.min(1, v * 1.06) * Math.PI * 0.86), 0.72);
      const topNotch = v > 0.82 ? 1.0 - Math.pow((v - 0.82) / 0.18, 2.0) * 0.42 : 1.0;
      const halfW = maxHalfW * (0.12 + 0.88 * baseTap) * topNotch;
      const curlT = Math.max(0, (v - 0.52) / 0.48);
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const us = u * 2 - 1;
        const px = us * halfW;
        const py = v * height;
        const cup = -cupDepth * (1.0 - us * us) * Math.sin(v * Math.PI);
        const curl = curlOut * Math.pow(curlT, 1.8) * (0.62 + 0.38 * us * us);
        positions.push(px, py, cup + curl);
        uvs.push(u, v);
      }
    }
    const row = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * row + iu;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  const urnOuterPetalGeo = buildUrnCurvedPetalGeo(0.044, 0.082, 0.017, 0.022, 5, 5);
  const urnInnerPetalGeo = buildUrnCurvedPetalGeo(0.031, 0.060, 0.020, 0.008, 4, 4);
  const urnCalyxGeo = (() => {
    const pos = [];
    const idx = [];
    let vBase = 0;
    const cs = 1.95;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const tx = -sa;
      const tz = ca;
      const pts = [
        [(ca * 0.003 + tx * 0.0042) * cs, -0.005 * cs, (sa * 0.003 + tz * 0.0042) * cs],
        [(ca * 0.003 - tx * 0.0042) * cs, -0.005 * cs, (sa * 0.003 - tz * 0.0042) * cs],
        [(ca * 0.014 + tx * 0.0035) * cs, -0.001 * cs, (sa * 0.014 + tz * 0.0035) * cs],
        [(ca * 0.014 - tx * 0.0035) * cs, -0.001 * cs, (sa * 0.014 - tz * 0.0035) * cs],
        [ca * 0.024 * cs, -0.007 * cs, sa * 0.024 * cs],
      ];
      for (let i = 0; i < pts.length; i++) pos.push(pts[i][0], pts[i][1], pts[i][2]);
      idx.push(vBase, vBase + 1, vBase + 3, vBase, vBase + 3, vBase + 2, vBase + 2, vBase + 3, vBase + 4);
      vBase += 5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  })();

  // 三裂带脉常春藤叶与微弧月季尖叶
  const urnIvyShape = new THREE.Shape();
  urnIvyShape.moveTo(0, 0.012);
  urnIvyShape.quadraticCurveTo(0.032, -0.008, 0.064, 0.020);
  urnIvyShape.quadraticCurveTo(0.092, 0.048, 0.084, 0.084);
  urnIvyShape.quadraticCurveTo(0.058, 0.080, 0.044, 0.098);
  urnIvyShape.quadraticCurveTo(0.040, 0.145, 0, 0.195);
  urnIvyShape.quadraticCurveTo(-0.040, 0.145, -0.044, 0.098);
  urnIvyShape.quadraticCurveTo(-0.058, 0.080, -0.084, 0.084);
  urnIvyShape.quadraticCurveTo(-0.092, 0.048, -0.064, 0.020);
  urnIvyShape.quadraticCurveTo(-0.032, -0.008, 0, 0.012);
  const urnIvyLeafGeo = tracker.geo(new THREE.ShapeGeometry(urnIvyShape, 4));
  {
    const lp = urnIvyLeafGeo.attributes.position;
    const luv = urnIvyLeafGeo.attributes.uv;
    for (let i = 0; i < lp.count; i++) {
      const lx = lp.getX(i);
      const ly = lp.getY(i);
      const vn = THREE.MathUtils.clamp((ly + 0.008) / 0.205, 0, 1);
      const un = THREE.MathUtils.clamp((lx + 0.092) / 0.184, 0, 1);
      if (luv) luv.setXY(i, un, vn);
      lp.setZ(i, Math.sin(vn * Math.PI) * 0.026 - vn * vn * 0.022 - Math.abs(lx) * 0.22);
    }
    lp.needsUpdate = true;
    if (luv) luv.needsUpdate = true;
    urnIvyLeafGeo.computeVertexNormals();
  }

  const urnLeafShape = new THREE.Shape();
  urnLeafShape.moveTo(0, 0);
  urnLeafShape.quadraticCurveTo(0.054, 0.065, 0.032, 0.148);
  urnLeafShape.quadraticCurveTo(0.009, 0.195, 0, 0.215);
  urnLeafShape.quadraticCurveTo(-0.009, 0.195, -0.032, 0.148);
  urnLeafShape.quadraticCurveTo(-0.054, 0.065, 0, 0);
  const urnLeafGeo = tracker.geo(new THREE.ShapeGeometry(urnLeafShape, 5));
  {
    const lp = urnLeafGeo.attributes.position;
    const luv = urnLeafGeo.attributes.uv;
    for (let i = 0; i < lp.count; i++) {
      const lx = lp.getX(i);
      const ly = lp.getY(i);
      const vn = THREE.MathUtils.clamp(ly / 0.215, 0, 1);
      const un = THREE.MathUtils.clamp((lx + 0.054) / 0.108, 0, 1);
      if (luv) luv.setXY(i, un, vn);
      lp.setZ(i, Math.sin(vn * Math.PI) * 0.022 - vn * vn * 0.018 - Math.abs(lx) * 0.24);
    }
    lp.needsUpdate = true;
    if (luv) luv.needsUpdate = true;
    urnLeafGeo.computeVertexNormals();
  }

  const plumbagoPetalShape = new THREE.Shape();
  plumbagoPetalShape.moveTo(0, 0);
  plumbagoPetalShape.quadraticCurveTo(0.022, 0.026, 0.015, 0.060);
  plumbagoPetalShape.quadraticCurveTo(0, 0.074, -0.015, 0.060);
  plumbagoPetalShape.quadraticCurveTo(-0.022, 0.026, 0, 0);
  const plumbagoPetalGeo = tracker.geo(new THREE.ShapeGeometry(plumbagoPetalShape, 4));
  const urnStamenGeo = tracker.geo(new THREE.OctahedronGeometry(0.020, 0));
  const urnStemGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.008, 0.16, 5));
  const urnLeafTierMats = [mats.deepFrostLeaf, mats.sageFrostLeaf, mats.silverFrostLeaf];

  function addLushRoseAndPlumbagoBouquet(parent, seed) {
    const bouquetG = new THREE.Group();
    bouquetG.position.set(0, 0, 0);
    parent.add(bouquetG);

    // 1. 三阶色差 18 枚带叶脉常春藤与月季叶片（底垂包口 + 中层丰盈 + 顶层托花，彻底衬托玫瑰与蓝雪花）
    for (let l = 0; l < 10; l++) {
      const a = (l / 10) * Math.PI * 2 + seed * 0.17;
      const lf = new THREE.Mesh(l % 2 === 0 ? urnIvyLeafGeo : urnLeafGeo, urnLeafTierMats[l % 3]);
      lf.position.set(Math.cos(a) * 0.23, 0.77 + (l % 2) * 0.025, Math.sin(a) * 0.23);
      lf.rotation.set(1.22 + (l % 3) * 0.14, -a + Math.PI * 0.5, (l % 2 === 0 ? 1 : -1) * 0.18);
      lf.scale.setScalar(0.95 + (l % 3) * 0.14);
      bouquetG.add(lf);
    }
    for (let l = 0; l < 8; l++) {
      const a = (l / 8) * Math.PI * 2 + 0.32 + seed * 0.29;
      const lf = new THREE.Mesh(l % 2 === 1 ? urnIvyLeafGeo : urnLeafGeo, urnLeafTierMats[(l + 1) % 3]);
      lf.position.set(Math.cos(a) * 0.14, 0.85 + (l % 2) * 0.04, Math.sin(a) * 0.14);
      lf.rotation.set(0.76 + (l % 3) * 0.12, -a + Math.PI * 0.5, (l % 2 === 0 ? -1 : 1) * 0.16);
      lf.scale.setScalar(0.80 + (l % 2) * 0.14);
      bouquetG.add(lf);
    }

    // 2. 7 朵立体三维杯状弯瓣月光玫瑰与含苞花蕾（中心主花 + 4 朵环绕盛开 + 2 枚含苞花蕾，带璀璨暖金花蕊）
    const roseLayouts = [
      { a: 0.0,  r: 0.02, y: 1.02, sc: 1.12, blue: false, bud: false },
      { a: 0.45, r: 0.16, y: 0.93, sc: 0.96, blue: true,  bud: false },
      { a: 1.92, r: 0.18, y: 0.91, sc: 0.92, blue: false, bud: false },
      { a: 3.48, r: 0.17, y: 0.94, sc: 0.98, blue: false, bud: false },
      { a: 4.95, r: 0.16, y: 0.90, sc: 0.90, blue: true,  bud: false },
      { a: 1.18, r: 0.22, y: 0.88, sc: 0.82, blue: false, bud: true  },
      { a: 4.22, r: 0.21, y: 0.87, sc: 0.78, blue: true,  bud: true  },
    ];
    for (let r = 0; r < roseLayouts.length; r++) {
      const rl = roseLayouts[r];
      const a = rl.a + seed * 0.31;
      const rx = Math.cos(a) * rl.r;
      const rz = Math.sin(a) * rl.r;
      const rose = new THREE.Group();
      rose.position.set(rx, rl.y, rz);
      rose.rotation.set(Math.sin(a) * (r === 0 ? 0.08 : 0.34), a, -Math.cos(a) * (r === 0 ? 0.08 : 0.34));
      rose.scale.setScalar(rl.sc);

      const calyx = new THREE.Mesh(urnCalyxGeo, mats.deepFrostLeaf);
      rose.add(calyx);
      const outerMat = rl.blue ? mats.iceRose : mats.whiteRose;
      const innerMat = rl.blue ? mats.innerRoseCup : mats.iceRose;

      if (rl.bud) {
        for (let p = 0; p < 3; p++) {
          const pa = (p / 3) * Math.PI * 2 + 0.35;
          const pet = new THREE.Mesh(urnInnerPetalGeo, p === 0 ? mats.innerRoseCup : outerMat);
          pet.rotation.y = pa;
          pet.rotation.x = 0.20 + p * 0.03;
          pet.scale.set(0.80, 0.98, 0.80);
          pet.position.set(Math.sin(pa) * 0.005, 0.006, Math.cos(pa) * 0.005);
          rose.add(pet);
        }
      } else {
        const outerCnt = r % 2 === 0 ? 6 : 5;
        for (let p = 0; p < outerCnt; p++) {
          const pa = (p / outerCnt) * Math.PI * 2;
          const pet = new THREE.Mesh(urnOuterPetalGeo, outerMat);
          pet.rotation.y = pa;
          pet.rotation.x = 1.00 + (p % 2) * 0.10;
          pet.position.set(Math.sin(pa) * 0.011, 0.004, Math.cos(pa) * 0.011);
          rose.add(pet);
        }
        for (let p = 0; p < 4; p++) {
          const pa = (p / 4) * Math.PI * 2 + 0.42;
          const pet = new THREE.Mesh(urnInnerPetalGeo, innerMat);
          pet.rotation.y = pa;
          pet.rotation.x = 0.34 + (p % 2) * 0.08;
          pet.position.set(Math.sin(pa) * 0.006, 0.011, Math.cos(pa) * 0.006);
          rose.add(pet);
        }
        const center = new THREE.Mesh(urnStamenGeo, mats.roseStamenGold);
        center.scale.set(1.05, 0.78, 1.05);
        center.position.y = 0.020;
        rose.add(center);
      }
      bouquetG.add(rose);
    }

    // 3. 8 簇凌空舒展的五瓣冰蓝雪花（Plumbago）花伞 + 纤细花茎，通透灵动完全取代 alpha-card 噪点云！
    for (let b = 0; b < 8; b++) {
      const a = (b / 8) * Math.PI * 2 + 0.42 + seed * 0.23;
      const rad = 0.20 + (b % 3) * 0.048;
      const spray = new THREE.Group();
      spray.position.set(Math.cos(a) * rad, 0.85 + (b % 3) * 0.058, Math.sin(a) * rad);
      spray.rotation.set(Math.sin(a) * 0.46, a, -Math.cos(a) * 0.46);

      const stem = new THREE.Mesh(urnStemGeo, mats.deepFrostLeaf);
      stem.position.y = -0.075;
      spray.add(stem);

      for (let f = 0; f < 4; f++) {
        const fa = (f / 4) * Math.PI * 2;
        const floret = new THREE.Group();
        floret.position.set(Math.cos(fa) * 0.042, (f % 2) * 0.026, Math.sin(fa) * 0.042);
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2;
          const pet = new THREE.Mesh(plumbagoPetalGeo, mats.frostPlumbago);
          pet.rotation.y = pa;
          pet.rotation.x = 1.18;
          floret.add(pet);
        }
        const dot = new THREE.Mesh(urnStamenGeo, mats.whiteRose);
        dot.scale.setScalar(0.42);
        dot.position.y = 0.012;
        floret.add(dot);
        spray.add(floret);
      }
      bouquetG.add(spray);
    }
    return bouquetG;
  }

  const floralClusters = [];
  // R9 P0：内后侧花钵移至 ±3.26, -2.06（净离中央拱座与望远镜 >=0.30m）；外后侧花钵移至 ±12.68, -2.06（彻底消除穿 ±11.35 立灯！）
  const urnPlacements = [
    { x: -3.26,  z: -2.06, sc: 0.84, seed: 101 },
    { x:  3.26,  z: -2.06, sc: 0.84, seed: 113 },
    { x: -8.65,  z:  2.38, sc: 0.88, seed: 127 },
    { x:  8.65,  z:  2.38, sc: 0.88, seed: 139 },
    { x: -12.68, z: -2.06, sc: 0.84, seed: 151 },
    { x:  12.68, z: -2.06, sc: 0.84, seed: 163 },
  ];
  for (let i = 0; i < urnPlacements.length; i++) {
    const up = urnPlacements[i];
    const ug = new THREE.Group();
    ug.position.set(up.x, 0, up.z);
    ug.scale.setScalar(up.sc);

    const bowl = new THREE.Mesh(urnPedestalGeo, mats.porcelainUrn);
    bowl.castShadow = true;
    const lip = new THREE.Mesh(urnGoldLipGeo, mats.gold);
    lip.position.y = 0.755;

    // 紧实封口的深湿润沃土层 + 隆起天鹅绒苔藓垫（y = 0.71..0.75, r = 0.29..0.304，彻底消除白瓷空腔与黑边缝！）
    const soilPlug = new THREE.Mesh(urnSoilPlugGeo, mats.dampSoil);
    soilPlug.position.y = 0.722;
    const mossDome = new THREE.Mesh(urnMossDomeGeo, mats.velvetMoss);
    mossDome.scale.set(1.0, 0.26, 1.0);
    mossDome.position.y = 0.735;
    ug.add(bowl, lip, soilPlug, mossDome);
    for (let m = 0; m < 4; m++) {
      const ma = (m / 4) * Math.PI * 2 + up.seed * 0.2;
      const tuft = new THREE.Mesh(urnMossTuftGeo, mats.velvetMoss);
      tuft.scale.set(1.15, 0.52, 0.95);
      tuft.position.set(Math.cos(ma) * 0.19, 0.742, Math.sin(ma) * 0.19);
      ug.add(tuft);
    }
    ug.add(H.createContactShadowDecal(tracker, { w: 0.86, d: 0.86, opacity: 0.42, y: 0.008 }));

    const bouquetG = addLushRoseAndPlumbagoBouquet(ug, up.seed);
    floralClusters.push({
      update(t, env) {
        const wind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.25;
        const amp = 0.014 + wind * 0.022;
        bouquetG.rotation.z = Math.sin(t * 1.45 + up.seed) * amp;
        bouquetG.rotation.x = Math.cos(t * 1.15 + up.seed * 0.7) * amp * 0.65;
      },
    });

    group.add(ug);
  }

  // 栏杆与外翼拱柱星辰纹银边垂旗（禁用牙签柱流苏 fringe: false，改配编织金边 + 柔滑簇状丝绸流苏！）
  const bannerTasselSkirtGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.021, 0.004),
    new THREE.Vector2(0.026, 0.022),
    new THREE.Vector2(0.022, 0.052),
    new THREE.Vector2(0.013, 0.072),
    new THREE.Vector2(0.008, 0.082),
    new THREE.Vector2(0.001, 0.086),
  ], 10));
  const bannerTasselKnotGeo = tracker.geo(new THREE.SphereGeometry(0.016, 8, 6));
  const bannerBraidBeadGeo = tracker.geo(new THREE.SphereGeometry(0.012, 8, 6));

  function buildBannerWovenHem(width, height, isSwallowtail) {
    const trimG = new THREE.Group();
    if (isSwallowtail) {
      const halfW = width * 0.5;
      const notchH = height * 0.13;
      const baseY = -height * 0.5;
      const diagLen = Math.hypot(halfW, notchH);
      const diagAng = Math.atan2(notchH, halfW);
      [-1, 1].forEach((side) => {
        const braid = new THREE.Mesh(
          tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, diagLen, 8)),
          mats.gold
        );
        braid.rotation.z = Math.PI * 0.5 - side * diagAng;
        braid.position.set(side * halfW * 0.5, baseY + notchH * 0.5, 0.014);
        trimG.add(braid);
      });
      // 左右尾尖 + 中央燕尾凹点 + 双斜边中段共 5 枚柔滑丝绸流苏
      const pts = [
        { x: -halfW + 0.02, y: baseY, sc: 1.02 },
        { x: -halfW * 0.5,  y: baseY + notchH * 0.5, sc: 0.80 },
        { x: 0,             y: baseY + notchH, sc: 0.92 },
        { x: halfW * 0.5,   y: baseY + notchH * 0.5, sc: 0.80 },
        { x: halfW - 0.02,  y: baseY, sc: 1.02 },
      ];
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        const knot = new THREE.Mesh(bannerTasselKnotGeo, mats.gold);
        knot.position.set(pt.x, pt.y - 0.016, 0.016);
        knot.scale.setScalar(pt.sc);
        const skirt = new THREE.Mesh(bannerTasselSkirtGeo, mats.silkGoldTassel);
        skirt.position.set(pt.x, pt.y - 0.016 - 0.084 * pt.sc, 0.016);
        skirt.scale.setScalar(pt.sc);
        trimG.add(knot, skirt);
      }
    } else {
      const baseY = -height * 0.5;
      const braidBar = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(width - 0.02, 0.022, 0.022)),
        mats.gold
      );
      braidBar.position.set(0, baseY + 0.006, 0.014);
      const cord = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, width - 0.01, 8)),
        mats.gold
      );
      cord.rotation.z = Math.PI * 0.5;
      cord.position.set(0, baseY - 0.008, 0.014);
      trimG.add(braidBar, cord);

      const beads = 11;
      for (let b = 0; b < beads; b++) {
        const u = b / (beads - 1);
        const bd = new THREE.Mesh(bannerBraidBeadGeo, mats.brass);
        bd.scale.set(1.15, 0.72, 0.85);
        bd.position.set((u - 0.5) * (width - 0.04), baseY, 0.018);
        trimG.add(bd);
      }
      const tassels = 7;
      for (let t = 0; t < tassels; t++) {
        const u = t / (tassels - 1);
        const tx = (u - 0.5) * (width - 0.08);
        const tz = 0.016 + Math.sin(u * Math.PI * 6) * 0.016;
        const knot = new THREE.Mesh(bannerTasselKnotGeo, mats.gold);
        knot.position.set(tx, baseY - 0.020, tz);
        const skirt = new THREE.Mesh(bannerTasselSkirtGeo, mats.silkGoldTassel);
        skirt.position.set(tx, baseY - 0.102, tz);
        trimG.add(knot, skirt);
      }
    }
    return trimG;
  }

  const banners = [];
  // 侧翼拱柱双垂旗（x=±10.25 贴紧外拱柱并加鎏金抱柱环与中置横托臂）+ 栏杆双纹章旗（横杆贴紧 z=-2.87 栏板压顶并补鎏金壁座法兰，全员零浮空！）
  const bannerSpecs = [
    { x: -10.25, y: 2.55, z: -2.62,  w: 0.64, h: 1.54, textureKey: 'banner_vesteria_hallway', phase: 0.4, mountType: 'column', colZ: -2.88, foldDepth: 0.036 },
    { x:  10.25, y: 2.55, z: -2.62,  w: 0.64, h: 1.54, textureKey: 'banner_vesteria_hallway', phase: 1.8, mountType: 'column', colZ: -2.88, foldDepth: 0.036 },
    { x:  -5.24, y: 0.555, z: -2.835, w: 0.72, h: 0.72, textureKey: 'crest_vesteria_master',   phase: 3.1, mountType: 'rail',   railFaceZ: -2.87, foldDepth: 0.030 },
    { x:   5.24, y: 0.555, z: -2.835, w: 0.72, h: 0.72, textureKey: 'crest_vesteria_master',   phase: 4.5, mountType: 'rail',   railFaceZ: -2.87, foldDepth: 0.030 },
  ];
  const colBannerCollarGeo = tracker.geo(new THREE.TorusGeometry(0.212, 0.018, 8, 22));
  colBannerCollarGeo.rotateX(Math.PI * 0.5);
  const bannerMountFlangeGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 10));
  bannerMountFlangeGeo.rotateX(Math.PI * 0.5);

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const isColMount = bs.mountType === 'column';
    const ban = typeof H.createHeraldicBannerMesh === 'function'
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: bs.textureKey,
          width: bs.w,
          height: bs.h,
          hemStyle: 'straight',
          pleats: 3,
          foldDepth: bs.foldDepth || 0.036,
          withRod: true,
          withFringe: false,
          withBrackets: !isColMount,
          goldColor: 0xe6c678,
          anchor: 'center',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: bs.w,
          height: bs.h,
          primaryColor: '#1d4eb8',
          accentColor: '#e6c678',
          emblem: 'crystal',
          pleats: 3,
          foldDepth: bs.foldDepth || 0.036,
          swallowtail: false,
          tieBack: false,
          fringe: false,
          withRod: true,
          anchor: 'center',
        });
    if (ban && ban.clothMat && ban.artTex) {
      ban.clothMat.emissiveMap = ban.artTex;
      ban.clothMat.emissive = new THREE.Color(0xffffff);
      ban.clothMat.emissiveIntensity = 0.16;
      ban.clothMat.needsUpdate = true;
    }
    ban.position.set(bs.x, bs.y, bs.z);
    group.add(ban);

    const rodY = bs.y + bs.h * 0.5 + 0.032;
    if (isColMount) {
      // 抱柱香槟金箍环（严裹柱身 z=-2.88）+ 中置鎏金承力臂直连旗杆中心，彻底消除外悬脱柱托架！
      const collar = new THREE.Mesh(colBannerCollarGeo, mats.gold);
      collar.position.set(bs.x, rodY, bs.colZ);
      const armLen = Math.max(0.08, bs.z - (bs.colZ + 0.19));
      const arm = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.015, 0.017, armLen, 8)),
        mats.gold
      );
      arm.rotation.x = Math.PI * 0.5;
      arm.position.set(bs.x, rodY, bs.z - armLen * 0.5);
      const hub = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.028, 10, 8)), mats.gold);
      hub.position.set(bs.x, rodY, bs.z);
      group.add(collar, arm, hub);
    } else if (typeof bs.railFaceZ === 'number') {
      [-bs.w * 0.44, bs.w * 0.44].forEach((ox) => {
        const flg = new THREE.Mesh(bannerMountFlangeGeo, mats.gold);
        flg.position.set(bs.x + ox, rodY, bs.railFaceZ + 0.008);
        group.add(flg);
      });
    }
    banners.push({ handle: ban, hem: null, phase: bs.phase });
  }

  // 微风吹落大理石砖缝的蓝白月季花瓣（H.createGroundScatterCluster，色彩纯化为冰白与浅霜蓝）
  const petalClusters = [];
  const coolPetalPalette = [0xf8fbff, 0xe0f2fe, 0xbfdbfe, 0xdbeafe, 0xf1f5f9];
  const coolTmp = new THREE.Color();
  const petalZones = [
    { x: 3.95,  z: 1.48,  w: 2.2, d: 1.2, count: 14, seed: 41 },
    { x: -2.30, z: 1.48,  w: 2.2, d: 1.2, count: 14, seed: 53 },
    { x: 0.0,   z: -2.32, w: 3.8, d: 0.9, count: 16, seed: 67 },
    { x: 7.4,   z: -2.18, w: 2.8, d: 1.0, count: 12, seed: 79 },
  ];
  for (let i = 0; i < petalZones.length; i++) {
    const pz = petalZones[i];
    const pc = H.createGroundScatterCluster(tracker, {
      type: 'petals',
      count: pz.count,
      width: pz.w,
      depth: pz.d,
      scale: 0.74,
      color: 0xf4f9ff,
      y: 0.014,
      seed: pz.seed,
    });
    // 覆写花瓣实例色为纯雪瓷冰白与霜蓝（彻底杜绝任何暖粉色）
    if (pc.mesh && typeof pc.mesh.setColorAt === 'function') {
      for (let k = 0; k < pz.count; k++) {
        coolTmp.setHex(coolPetalPalette[(k + i * 2) % coolPetalPalette.length]);
        pc.mesh.setColorAt(k, coolTmp);
      }
      if (pc.mesh.instanceColor) pc.mesh.instanceColor.needsUpdate = true;
    }
    pc.position.set(pz.x, 0, pz.z);
    group.add(pc);
    petalClusters.push(pc);
  }

  // 砖缝细碎微霜晶粒（单批次 InstancedMesh，24 粒微光冰晶点缀地坪边缘）
  {
    const frostGeo = tracker.geo(new THREE.OctahedronGeometry(0.028, 0));
    const frostInst = new THREE.InstancedMesh(frostGeo, mats.iceCrystal, 24);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 24; i++) {
      const fx = -11.5 + (i / 23) * 23.0 + Math.sin(i * 2.7) * 0.45;
      const fz = (i % 2 === 0 ? -2.42 : 2.38) + Math.cos(i * 3.1) * 0.25;
      dummy.position.set(fx, 0.016, fz);
      dummy.rotation.set(i * 0.4, i * 1.1, i * 0.3);
      dummy.scale.set(1.1, 0.48, 1.1);
      dummy.updateMatrix();
      frostInst.setMatrixAt(i, dummy.matrix);
    }
    frostInst.instanceMatrix.needsUpdate = true;
    group.add(frostInst);
  }

  // =========================================================================
  // R7. 纤细银月冷蓝光尘束（收敛粒径至 11、透明度 0.28，清透星尘绝不挡皇宫原画）
  // =========================================================================
  const dustSpecs = [
    { x: 0.0,  y: 2.6, z: -0.35, w: 5.2, h: 4.8, d: 4.2, count: isSoftware ? 24 : 48, seed: 211 },
    { x: -7.8, y: 2.3, z: -0.55, w: 4.2, h: 4.2, d: 3.6, count: isSoftware ? 18 : 34, seed: 307 },
    { x: 7.8,  y: 2.3, z: -0.55, w: 4.2, h: 4.2, d: 3.6, count: isSoftware ? 18 : 34, seed: 401 },
  ];
  const dustMotes = [];
  for (let i = 0; i < dustSpecs.length; i++) {
    const ds = dustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: ds.count,
      width: ds.w,
      height: ds.h,
      depth: ds.d,
      colors: [0xe0f2fe, 0xbae6fd, 0x93c5fd, 0xfef3c7],
      size: 11,
      opacity: 0.28,
      speed: 0.22,
      seed: ds.seed,
    });
    dm.position.set(ds.x, ds.y, ds.z);
    group.add(dm);
    dustMotes.push(dm);
  }

  // =========================================================================
  // R8. 新增 2 处原著感 [E] 微交互（与 balcony.js 既有 4 交互 & 双出口半径严格零重叠）
  //     ① star_chart_scroll (-1.45, 2.15, r=1.30)：展开观星案上的北境星图卷轴
  //     ② terrace_porcelain_tea (2.85, 1.85, r=1.35)：坐下享用露台白花红茶与马卡龙
  // =========================================================================
  const state = {
    chartIdx: 0,
    chartPulse: 0,
    teaIdx: 0,
    teaPulse: 0,
  };

  const interactDefs = [
    {
      id: 'star_chart_scroll',
      label: '北境星图卷轴与黄铜寻星仪',
      prompt: '按 [E] 展开观星案上的北境星图卷轴',
      x: -1.45,
      z: 2.15,
      radius: 1.30,
      markerColor: 0x93c5fd,
      onInteract(api) {
        const msg = STAR_CHART_LINES[state.chartIdx % STAR_CHART_LINES.length];
        state.chartIdx++;
        state.chartPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('crystal');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.5, x: -2.30, y: 1.35, z: 1.95 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
    {
      id: 'terrace_porcelain_tea',
      label: '露台雪瓷茶案 · 白花红茶与马卡龙',
      prompt: '按 [E] 坐下享用露台白花红茶与马卡龙',
      x: 2.85,
      z: 1.85,
      radius: 1.35,
      markerColor: 0xe6c678,
      onInteract(api) {
        const msg = TERRACE_TEA_LINES[state.teaIdx % TERRACE_TEA_LINES.length];
        state.teaIdx++;
        state.teaPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffdf9a, intensity: 4.2, x: 3.95, y: 1.25, z: 1.15 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
  ];

  // 地面交互标记：默认静态/巡检态 100% 隐藏（visible=false, uOpacity=0），仅极近交互 < 1.30m 或触发动画瞬间柔和微现
  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.54,
      isPortal: false,
      opacity: 0.24,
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
    mk.group.position.set(d.x, 0, d.z);
    mk.group.visible = false;
    group.add(mk.group);
    interactMarkers.push({ id: d.id, mk, ringMat, x: d.x, z: d.z });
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

  // =========================================================================
  // 零每帧 GC 动态呼吸更新 update(dt, elapsed, env)
  // =========================================================================
  const fallbackEnv = { sunFactor: 0, duskFactor: 0, nightFactor: 1, fogDensity: 0, windStrength: 0.25 };
  let astroSpin = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || fallbackEnv;
    const playerX = typeof e.playerX === 'number' ? e.playerX : 0;
    const playerZ = typeof e.playerZ === 'number' ? e.playerZ : 0.40;

    // 1. 冰蓝星灯柱与描金观星画灯呼吸
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.65, e);
    }
    for (let i = 0; i < starryPaintings.length; i++) {
      starryPaintings[i].update(elapsed + i * 0.5, e);
    }

    // 2. 花钵花丛、栏杆垂旗、花瓣微动与银月光尘
    for (let i = 0; i < floralClusters.length; i++) {
      floralClusters[i].update(elapsed + i * 0.6, e);
    }
    for (let i = 0; i < banners.length; i++) {
      const bItem = banners[i];
      const bt = elapsed + bItem.phase;
      bItem.handle.update(bt, e);
      if (bItem.hem) {
        const w = typeof e.windStrength === 'number' ? e.windStrength : 0.25;
        bItem.hem.position.z = Math.sin(bt * 1.9 - 3.1) * 0.040 * (0.5 + w * 1.45);
      }
    }
    for (let i = 0; i < petalClusters.length; i++) {
      petalClusters[i].update(elapsed, e);
    }
    for (let i = 0; i < dustMotes.length; i++) {
      dustMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    // 地面交互光环：默认静态/巡检态 100% 隐藏，仅玩家极近 < 1.30m 或触发交互动画瞬间柔和微现
    for (let i = 0; i < interactMarkers.length; i++) {
      const entry = interactMarkers[i];
      const dist = Math.hypot(playerX - entry.x, playerZ - entry.z);
      const pulseVal = entry.id === 'star_chart_scroll' ? state.chartPulse : state.teaPulse;
      const flashBoost = pulseVal > 0.001 ? Math.sin(pulseVal * Math.PI) * 0.65 : 0;
      const proxRaw = dist < 1.30 ? Math.max(0, Math.min(1, (1.30 - dist) / 0.85)) : 0;
      const proxFade = proxRaw * proxRaw * (3 - 2 * proxRaw) * 0.72;
      const fade = Math.max(proxFade, flashBoost);
      if (fade <= 0.004) {
        if (entry.mk.group.visible) entry.mk.group.visible = false;
        if (entry.mk.ring && entry.mk.ring.visible) entry.mk.ring.visible = false;
        if (entry.ringMat) entry.ringMat.uniforms.uOpacity.value = 0;
      } else {
        if (!entry.mk.group.visible) entry.mk.group.visible = true;
        if (entry.mk.ring && !entry.mk.ring.visible) entry.mk.ring.visible = true;
        entry.mk.update(elapsed + i * 0.85);
        if (entry.ringMat) {
          entry.ringMat.uniforms.uOpacity.value = Math.min(0.20, entry.ringMat.uniforms.uOpacity.value * fade);
        }
      }
    }

    // 3. 精密机械浑天仪同步啮合齿轮传动 + 三重常平架进动 + 测地线笼与微缩行星运转
    astroSpin += safeDt * (0.28 + state.chartPulse * 2.6);
    for (let gi = 0; gi < orreryGears.length; gi++) {
      const gg = orreryGears[gi];
      gg.mesh.rotation.y = gg.phase + astroSpin * gg.ratio;
    }
    astroPivot.rotation.y = astroSpin * 0.55;
    astroEcliptic.rotation.z = Math.sin(elapsed * 0.55) * 0.26;
    astroInnerPivot.rotation.x = -0.44 + Math.cos(elapsed * 0.72) * 0.30;
    orrerySunCage.rotation.y = -astroSpin * 0.42;
    orrerySunCage.rotation.x = Math.sin(elapsed * 0.35) * 0.14;
    for (let oi = 0; oi < orreryPlanets.length; oi++) {
      const op = orreryPlanets[oi];
      op.carrier.rotation.y = op.phase + astroSpin * op.speed;
    }
    crystalStarInlay.rotation.y = elapsed * 0.4;

    if (state.chartPulse > 0.001) {
      state.chartPulse = Math.max(0, state.chartPulse - safeDt * 0.58);
      const pulse = Math.sin(state.chartPulse * Math.PI);
      scrollPulseMat.opacity = pulse * 0.54;
      const sc = 1.25 + (1.0 - state.chartPulse) * 0.45;
      scrollPulseHalo.scale.set(sc, sc * 0.82, 1);
      mats.iceCrystal.emissiveIntensity = 0.55 + pulse * 1.15;
      mats.orrerySunGold.emissiveIntensity = 0.58 + pulse * 0.26;
    } else {
      if (scrollPulseMat.opacity > 0) scrollPulseMat.opacity = 0;
      mats.iceCrystal.emissiveIntensity = 0.42 + (e.nightFactor ?? 1) * 0.25 + Math.sin(elapsed * 1.8) * 0.06;
      mats.orrerySunGold.emissiveIntensity = 0.52 + (e.nightFactor ?? 1) * 0.06 + Math.sin(elapsed * 2.1) * 0.03;
    }

    // 4. 茶案暖琥珀烛杯微光脉动（严控 0.42 柔暖琥珀不发白过曝）
    if (state.teaPulse > 0.001) {
      state.teaPulse = Math.max(0, state.teaPulse - safeDt * 0.62);
      const pulse = Math.sin(state.teaPulse * Math.PI);
      teaPulseMat.opacity = 0.20 + pulse * 0.40;
      const sc = 1.15 + pulse * 0.42;
      teaPulseHalo.scale.set(sc, sc * 0.9, 1);
      mats.votiveGlass.emissiveIntensity = 0.42 + pulse * 0.36;
    } else {
      const nightGlow = 0.14 + (e.nightFactor ?? 1) * 0.10 + (e.duskFactor ?? 0) * 0.06;
      teaPulseMat.opacity = nightGlow * (0.9 + 0.1 * Math.sin(elapsed * 4.5));
      teaPulseHalo.scale.set(1.10, 1.00, 1);
      mats.votiveGlass.emissiveIntensity = 0.34 + (e.nightFactor ?? 1) * 0.08;
    }
  }

  function dispose() {
    updaters.length = 0;
    lanternPosts.length = 0;
    starryPaintings.length = 0;
    floralClusters.length = 0;
    banners.length = 0;
    petalClusters.length = 0;
    dustMotes.length = 0;
    interactMarkers.length = 0;
    orreryGears.length = 0;
    orreryPlanets.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
