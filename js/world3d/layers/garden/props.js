/**
 * js/world3d/layers/garden/props.js
 * 公爵府 · 雪瓷玫瑰花园（garden）— 英雄级细致物品景与原著轻小说微交互层
 *
 * 严格遵循零 import、零新增 PointLight、零每帧 GC、无 DOM 安全退化铁律：
 *   1. 英雄道具景 A · 三姐妹午后红茶案（x=2.15, z=2.28）：
 *      - 定制 LatheGeometry 巴洛克铸铁花腿雪瓷圆桌 + 手绘雪瓷六瓣霜花蕾丝桌布贴图
 *      - H.createTeaServiceSet（3 只雪瓷茶杯、三层点心架、单调递增时钟袅袅热气）
 *      - 3 把巴洛克白漆锻铁软垫花园茶椅 + 配套雪瓷边几 & H.createDetailedBookstack（植物图鉴与手写茶会笔记）
 *   2. 英雄道具景 B · 花园写生画架组（x=-1.55, z=2.36）：
 *      - 定制胡桃木三脚写生画架 + H.createOrnateFramePainting 雕金外框 + 手绘《雪瓷玫瑰园未完成水彩》CanvasTexture
 *      - 写生矮木凳 + 手绘 8 色木调色盘 + 3 只玻璃颜料瓶、细头水彩画笔与雪瓷洗笔水杯
 *   3. 英雄道具景 C · 喷泉侧边园艺器物、水面漂浮花瓣、东侧霜玫瑰花钵与 4 盏车床花灯：
 *      - 定制 LatheGeometry 锻铜长嘴莲蓬浇花壶 + 釉面雪瓷蓝金花盆 + 园艺工具箱（修枝剪、麻绳、素陶盆）
 *      - 喷泉池面 28 片缓缓绕流旋转的雪白/绯红漂浮玫瑰花瓣（InstancedMesh）
 *      - 4 盏 H.createCarvedLanternPost({ withLight: false }) + 地面暖琥珀反光晕贴花
 *   4. 次级微细节（H.createLayeredFoliageCluster 霜白/酒红花丛 + H.createGroundScatterCluster 落瓣、晨霜雪粒、碎石、速写稿纸）
 *   5. 3 处克制典雅西幻轻小说质感 [E] 微交互（与 garden.js 4 交互、6 出口、NPC 爱丽丝零重叠）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** 1. 定制手绘雪瓷绣花蕾丝桌布 CanvasTexture（含维斯特利亚六瓣霜花暗纹与淡金细绣边） */
function createLaceTableclothTex(THREE, tracker) {
  const sz = 512;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const cx = sz * 0.5;
  const cy = sz * 0.5;

  // 象牙雪瓷蕾丝亚麻底色
  const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, sz * 0.52);
  bg.addColorStop(0.0, '#fbfdff');
  bg.addColorStop(0.68, '#f0f5fc');
  bg.addColorStop(1.0, '#dfe9f6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sz, sz);

  // 细腻经纬织纹
  ctx.strokeStyle = 'rgba(148, 178, 214, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i < sz; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0); ctx.lineTo(i, sz);
    ctx.moveTo(0, i); ctx.lineTo(sz, i);
    ctx.stroke();
  }

  // 同心淡金与冰蓝刺绣花环
  ctx.strokeStyle = 'rgba(216, 178, 92, 0.72)';
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(cx, cy, 216, 0, Math.PI * 2); ctx.stroke();

  ctx.strokeStyle = 'rgba(37, 99, 235, 0.34)';
  ctx.lineWidth = 2.0;
  ctx.beginPath(); ctx.arc(cx, cy, 198, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 128, 0, Math.PI * 2); ctx.stroke();

  // 24 瓣欧式扇贝蕾丝边饰
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const bx = cx + Math.cos(a) * 230;
    const by = cy + Math.sin(a) * 230;
    ctx.beginPath();
    ctx.arc(bx, by, 14, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 中央六瓣冰晶雪莲刺绣暗纹
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(22, 88, 235, 0.28)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(18, -58, 0, -104);
    ctx.quadraticCurveTo(-18, -58, 0, -18);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 2. 定制手绘《雪瓷玫瑰园喷泉写生画》CanvasTexture（温柔清透水彩/油画风，用于花园写生画架） */
function createGardenWatercolorTex(THREE, tracker) {
  const w = 768;
  const h = 576;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const rng = makeSeededRng(7331);

  // 辅助：柔和多层水彩晕染笔触（用于树冠、花丛、云雾）
  const paintWashDab = (x, y, rx, ry, rot, color, alpha) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // 辅助：单朵多层水彩/油画玫瑰（深花心 + 卷瓣 + 亮边高光）
  const paintRose = (x, y, r, palette) => {
    const [deep, mid, light, rim] = palette;
    paintWashDab(x + 1.5, y + 2.2, r * 1.12, r * 0.95, rng() * 3.14, 'rgba(34, 48, 38, 0.24)', 1);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + rng() * 0.4;
      paintWashDab(
        x + Math.cos(a) * r * 0.42,
        y + Math.sin(a) * r * 0.36,
        r * 0.72,
        r * 0.56,
        a,
        mid,
        0.78
      );
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.5 + rng() * 0.35;
      paintWashDab(
        x + Math.cos(a) * r * 0.28,
        y + Math.sin(a) * r * 0.24,
        r * 0.52,
        r * 0.38,
        a + 0.4,
        light,
        0.84
      );
    }
    paintWashDab(x - r * 0.08, y - r * 0.06, r * 0.34, r * 0.28, rng() * 3.14, deep, 0.88);
    ctx.save();
    ctx.strokeStyle = rim;
    ctx.lineWidth = Math.max(1.2, r * 0.14);
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.arc(x - r * 0.12, y - r * 0.12, r * 0.44, Math.PI * 1.05, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + r * 0.06, y + r * 0.04, r * 0.24, Math.PI * 0.9, Math.PI * 1.75);
    ctx.stroke();
    ctx.restore();
  };

  // 1. 温润冷压水彩纸底色
  ctx.fillStyle = '#f8f2e6';
  ctx.fillRect(0, 0, w, h);

  // 2. 淡蓝金黄昏晴空（清透天顶湛蓝 → 冰青过渡 → 暖杏香槟金霞）
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.58);
  sky.addColorStop(0.0, '#5d9ce4');
  sky.addColorStop(0.28, '#8ec3f2');
  sky.addColorStop(0.56, '#c7e5fa');
  sky.addColorStop(0.78, '#f6dfb9');
  sky.addColorStop(1.0, '#f7c78e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.58);

  // 左上方暖金黄昏日光辉晕
  const sunGlow = ctx.createRadialGradient(240, 178, 12, 240, 178, 220);
  sunGlow.addColorStop(0.0, 'rgba(255, 250, 224, 0.95)');
  sunGlow.addColorStop(0.24, 'rgba(255, 232, 176, 0.72)');
  sunGlow.addColorStop(0.56, 'rgba(253, 206, 146, 0.32)');
  sunGlow.addColorStop(1.0, 'rgba(253, 206, 146, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, h * 0.62);

  // 蓬松水彩卷云（上缘暖金奶白，下缘淡紫天蓝）
  const cloudBanks = [
    [140, 118, 92, 24], [218, 102, 74, 22], [358, 96, 110, 26],
    [458, 114, 88, 22], [584, 128, 96, 25], [292, 162, 78, 18], [496, 168, 86, 19],
  ];
  cloudBanks.forEach(([cx, cy, rx, ry]) => {
    paintWashDab(cx, cy + ry * 0.32, rx * 1.02, ry * 0.84, -0.04, '#b8cae8', 0.34);
    paintWashDab(cx - rx * 0.18, cy, rx * 0.78, ry * 0.82, 0.03, '#fff6e8', 0.62);
    paintWashDab(cx + rx * 0.22, cy + 2, rx * 0.68, ry * 0.74, -0.05, '#ffe8c6', 0.48);
    paintWashDab(cx - rx * 0.04, cy - ry * 0.22, rx * 0.56, ry * 0.58, 0.02, '#ffffff', 0.54);
  });

  // 3. 远景淡雾群山与柔和雪瓷廊亭轮廓（柔和连绵曲线，零尖锐几何硬角）
  const farHill = ctx.createLinearGradient(0, 228, 0, 326);
  farHill.addColorStop(0.0, 'rgba(138, 172, 218, 0.50)');
  farHill.addColorStop(1.0, 'rgba(218, 206, 208, 0.26)');
  ctx.fillStyle = farHill;
  ctx.beginPath();
  ctx.moveTo(0, 294);
  ctx.bezierCurveTo(118, 232, 212, 258, 322, 274);
  ctx.bezierCurveTo(438, 292, 548, 224, 676, 252);
  ctx.bezierCurveTo(720, 262, 750, 272, w, 268);
  ctx.lineTo(w, 336);
  ctx.lineTo(0, 336);
  ctx.closePath();
  ctx.fill();

  // 远景薄雾绿篱带与拱形白瓷园亭微影
  const hedgeMist = ctx.createLinearGradient(0, 280, 0, 342);
  hedgeMist.addColorStop(0.0, 'rgba(104, 146, 132, 0.55)');
  hedgeMist.addColorStop(1.0, 'rgba(72, 118, 96, 0.76)');
  ctx.fillStyle = hedgeMist;
  ctx.beginPath();
  ctx.moveTo(0, 314);
  ctx.bezierCurveTo(150, 286, 264, 298, 384, 304);
  ctx.bezierCurveTo(504, 308, 632, 284, w, 308);
  ctx.lineTo(w, 356);
  ctx.lineTo(0, 356);
  ctx.closePath();
  ctx.fill();

  // 远景右侧柔和圆顶白瓷园亭剪影（淡金受光与柔和拱门）
  ctx.save();
  ctx.globalAlpha = 0.56;
  ctx.fillStyle = '#eef4fb';
  ctx.beginPath();
  ctx.arc(544, 272, 24, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#dfeaf7';
  ctx.fillRect(520, 272, 48, 28);
  ctx.fillStyle = 'rgba(116, 146, 186, 0.45)';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(529 + i * 15, 286, 4.5, Math.PI, 0);
    ctx.lineTo(533.5 + i * 15, 300);
    ctx.lineTo(524.5 + i * 15, 300);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 4. 中景玫瑰园绿茵草坪与雪瓷阳光庭院地坪
  const meadow = ctx.createLinearGradient(0, 326, 0, h);
  meadow.addColorStop(0.0, '#6aa179');
  meadow.addColorStop(0.42, '#518c67');
  meadow.addColorStop(0.82, '#3a6e52');
  meadow.addColorStop(1.0, '#2c5440');
  ctx.fillStyle = meadow;
  ctx.fillRect(0, 326, w, h - 326);

  // 草坪暖金黄昏光斑与湿润水彩笔触
  for (let i = 0; i < 28; i++) {
    const gx = rng() * w;
    const gy = 336 + rng() * 220;
    const isSun = rng() > 0.46;
    paintWashDab(
      gx,
      gy,
      26 + rng() * 58,
      7 + rng() * 14,
      (rng() - 0.5) * 0.16,
      isSun ? '#e6d899' : '#335d49',
      isSun ? 0.22 : 0.24
    );
  }

  // 喷泉环绕象牙石庭院广场（透视椭圆 + 暖光青影）
  const plazaGrad = ctx.createRadialGradient(360, 424, 34, 384, 434, 246);
  plazaGrad.addColorStop(0.0, '#f7f1e3');
  plazaGrad.addColorStop(0.58, '#e3e4df');
  plazaGrad.addColorStop(1.0, 'rgba(176, 198, 214, 0.18)');
  ctx.fillStyle = plazaGrad;
  ctx.beginPath();
  ctx.ellipse(384, 444, 252, 82, 0, 0, Math.PI * 2);
  ctx.fill();

  // 庭院前景散步石径光带
  ctx.save();
  ctx.fillStyle = 'rgba(246, 238, 224, 0.56)';
  ctx.beginPath();
  ctx.moveTo(318, 494);
  ctx.quadraticCurveTo(384, 488, 452, 494);
  ctx.lineTo(504, h);
  ctx.lineTo(266, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 5. 左右中后景粉蓝樱枫树冠剪影（左侧樱粉柔枝，右侧霜蓝樱枫，中段交融暖金天光）
  // 细腻树干与枝桠
  const drawBranch = (pts, width, color) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.stroke();
    ctx.restore();
  };
  drawBranch([[76, 368], [84, 294], [108, 226], [146, 178]], 13, 'rgba(84, 60, 56, 0.82)');
  drawBranch([[92, 266], [52, 212], [28, 174]], 7, 'rgba(92, 66, 62, 0.72)');
  drawBranch([[106, 234], [164, 206], [202, 188]], 5.5, 'rgba(96, 70, 68, 0.65)');
  drawBranch([[694, 366], [682, 292], [654, 220], [608, 168]], 13, 'rgba(66, 68, 86, 0.80)');
  drawBranch([[674, 268], [724, 216], [748, 174]], 7, 'rgba(72, 76, 98, 0.72)');
  drawBranch([[656, 228], [594, 198], [556, 184]], 5.5, 'rgba(78, 84, 108, 0.65)');

  // 左侧樱粉暖光树冠（多层水彩点染）
  const pinkCanopyPalette = ['#c97b9d', '#e49ab8', '#f5bfd3', '#fde1ea', '#ffe9cf', '#9e6a90'];
  for (let i = 0; i < 82; i++) {
    const t = rng();
    const cx = -18 + t * 268 + (rng() - 0.5) * 44;
    const cy = 24 + Math.pow(t, 0.85) * 145 + (rng() - 0.5) * 96;
    if (cy > 268) continue;
    const rx = 18 + rng() * 34;
    const ry = 13 + rng() * 24;
    const col = pinkCanopyPalette[Math.floor(rng() * pinkCanopyPalette.length)];
    paintWashDab(cx, cy, rx, ry, rng() * Math.PI, col, 0.38 + rng() * 0.34);
  }
  // 右侧霜蓝冰枫与淡紫樱树冠
  const blueCanopyPalette = ['#4e7fc2', '#6ea4df', '#98c7f3', '#cbe5fc', '#e2c4df', '#fce5d4'];
  for (let i = 0; i < 86; i++) {
    const t = rng();
    const cx = w + 18 - t * 282 + (rng() - 0.5) * 44;
    const cy = 22 + Math.pow(t, 0.85) * 150 + (rng() - 0.5) * 98;
    if (cy > 272) continue;
    const rx = 18 + rng() * 34;
    const ry = 13 + rng() * 24;
    const col = blueCanopyPalette[Math.floor(rng() * blueCanopyPalette.length)];
    paintWashDab(cx, cy, rx, ry, rng() * Math.PI, col, 0.38 + rng() * 0.34);
  }
  // 树冠逆光金边与散落飘瓣
  for (let i = 0; i < 36; i++) {
    const onLeft = i < 18;
    const px = onLeft ? 95 + rng() * 185 : 488 + rng() * 185;
    const py = 108 + rng() * 186;
    paintWashDab(
      px,
      py,
      3.5 + rng() * 4.5,
      1.8 + rng() * 2.4,
      rng() * Math.PI,
      onLeft ? '#ffe4ee' : '#dff1ff',
      0.72
    );
  }

  // 6. 画面视觉中心 · 雪瓷多层喷泉与飞溅水弧（x = 384）
  const fx = 384;

  // 喷泉底层落影
  paintWashDab(fx + 14, 434, 174, 48, 0, 'rgba(64, 92, 128, 0.28)', 1);

  // 外圈雪瓷雕花池壁基座（带左右光影立体过渡）
  const basinWallGrad = ctx.createLinearGradient(fx - 166, 396, fx + 166, 444);
  basinWallGrad.addColorStop(0.0, '#fbfdff');
  basinWallGrad.addColorStop(0.35, '#e8f0fa');
  basinWallGrad.addColorStop(0.72, '#bdd0e6');
  basinWallGrad.addColorStop(1.0, '#96aecb');
  ctx.fillStyle = basinWallGrad;
  ctx.beginPath();
  ctx.ellipse(fx, 422, 162, 42, 0, 0, Math.PI);
  ctx.lineTo(fx - 162, 398);
  ctx.ellipse(fx, 398, 162, 42, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();

  // 外缘雪瓷池唇与淡金细线饰边
  ctx.fillStyle = '#f8fbff';
  ctx.beginPath();
  ctx.ellipse(fx, 398, 164, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(218, 188, 114, 0.65)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(fx, 412, 160, 40, 0, 0.14, Math.PI - 0.14);
  ctx.stroke();

  // 喷泉碧蓝水池（清透蓝青渐变 + 暖金倒影 + 涟漪）
  const waterGrad = ctx.createRadialGradient(fx - 26, 390, 14, fx, 398, 152);
  waterGrad.addColorStop(0.0, '#d8f4ff');
  waterGrad.addColorStop(0.34, '#88ccf4');
  waterGrad.addColorStop(0.74, '#4c9ad8');
  waterGrad.addColorStop(1.0, '#3675b5');
  ctx.fillStyle = waterGrad;
  ctx.beginPath();
  ctx.ellipse(fx, 398, 148, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // 池面暖金夕阳反光与同心涟漪
  paintWashDab(fx - 46, 398, 48, 10, -0.05, '#ffe7b8', 0.42);
  paintWashDab(fx + 52, 404, 42, 8, 0.04, '#d9f2ff', 0.36);
  ctx.save();
  ctx.strokeStyle = 'rgba(240, 250, 255, 0.52)';
  ctx.lineWidth = 1.6;
  for (let r = 0; r < 3; r++) {
    ctx.beginPath();
    ctx.ellipse(fx, 398, 52 + r * 36, 11 + r * 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // 中央雪瓷凹槽立柱（左暖白受光、右冷蓝背光）
  const pillarGrad = ctx.createLinearGradient(fx - 22, 0, fx + 22, 0);
  pillarGrad.addColorStop(0.0, '#ffffff');
  pillarGrad.addColorStop(0.42, '#eaf2fc');
  pillarGrad.addColorStop(0.78, '#b6cbe4');
  pillarGrad.addColorStop(1.0, '#8ba6c7');
  ctx.fillStyle = pillarGrad;
  ctx.beginPath();
  ctx.moveTo(fx - 24, 398);
  ctx.quadraticCurveTo(fx - 15, 342, fx - 12, 212);
  ctx.lineTo(fx + 12, 212);
  ctx.quadraticCurveTo(fx + 15, 342, fx + 24, 398);
  ctx.closePath();
  ctx.fill();

  // 三层雕花雪瓷水盘（每层含阴影底托、亮瓷盘沿与金线箍环）
  const tiers = [
    { y: 334, rx: 92, ry: 20, bowlH: 18 },
    { y: 274, rx: 62, ry: 14, bowlH: 14 },
    { y: 224, rx: 35, ry: 9, bowlH: 10 },
  ];
  tiers.forEach(({ y, rx, ry, bowlH }) => {
    const bowlGrad = ctx.createLinearGradient(fx - rx, y, fx + rx, y + bowlH);
    bowlGrad.addColorStop(0.0, '#f4f9ff');
    bowlGrad.addColorStop(0.45, '#d6e4f4');
    bowlGrad.addColorStop(1.0, '#8da8c9');
    ctx.fillStyle = bowlGrad;
    ctx.beginPath();
    ctx.ellipse(fx, y, rx, ry, 0, 0, Math.PI);
    ctx.quadraticCurveTo(fx, y + ry + bowlH, fx - rx, y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(fx, y, rx + 2, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(128, 204, 248, 0.78)';
    ctx.beginPath();
    ctx.ellipse(fx, y, rx * 0.88, ry * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(220, 190, 118, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(fx, y + 3, rx * 0.96, ry * 0.88, 0, 0.12, Math.PI - 0.12);
    ctx.stroke();

    // 溢流垂帘水幕丝缕
    ctx.save();
    ctx.strokeStyle = 'rgba(224, 246, 255, 0.62)';
    ctx.lineWidth = 1.8;
    for (let s = -4; s <= 4; s++) {
      const sx = fx + (s / 4.4) * rx * 0.86;
      ctx.beginPath();
      ctx.moveTo(sx, y + ry * 0.65);
      ctx.quadraticCurveTo(sx + s * 1.4, y + bowlH + 20, sx + s * 2.5, y + bowlH + 40);
      ctx.stroke();
    }
    ctx.restore();
  });

  // 喷泉顶冠冰晶宝瓶饰顶
  ctx.fillStyle = '#fffdf8';
  ctx.beginPath();
  ctx.ellipse(fx, 212, 11, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e4c370';
  ctx.beginPath();
  ctx.ellipse(fx, 222, 13, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // 优雅对称的飞溅水弧（顶冠喷泉主水柱 + 三层交错抛物线水弧 + 冰白高光）
  const drawWaterArc = (x0, y0, cx1, cy1, x1, y1, width) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(148, 218, 255, 0.48)';
    ctx.lineWidth = width + 3.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx1, cy1, x1, y1);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(246, 252, 255, 0.88)';
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx1, cy1, x1, y1);
    ctx.stroke();
    ctx.restore();
  };

  // 顶冠高耸水柱与轻盈外扬双弧
  drawWaterArc(fx, 202, fx - 6, 152, fx - 38, 224, 2.4);
  drawWaterArc(fx, 202, fx + 6, 152, fx + 38, 224, 2.4);
  drawWaterArc(fx, 202, fx - 14, 138, fx - 64, 272, 2.0);
  drawWaterArc(fx, 202, fx + 14, 138, fx + 64, 272, 2.0);

  // 中层与下层宽阔飞溅水弧落入主水池
  [-1, 1].forEach((dir) => {
    drawWaterArc(fx + dir * 24, 226, fx + dir * 64, 206, fx + dir * 82, 332, 2.1);
    drawWaterArc(fx + dir * 48, 274, fx + dir * 98, 252, fx + dir * 114, 396, 2.3);
    drawWaterArc(fx + dir * 76, 334, fx + dir * 124, 314, fx + dir * 134, 402, 2.0);
  });

  // 喷泉雾光、落水白浪与晶莹飞珠（含金色逆光亮点）
  paintWashDab(fx, 184, 32, 26, 0, '#ffffff', 0.42);
  [-134, -114, -78, 78, 114, 134].forEach((ox) => {
    paintWashDab(fx + ox, 400 + (Math.abs(ox) > 120 ? 3 : -2), 14, 5, 0, '#f2fbff', 0.72);
  });
  for (let i = 0; i < 58; i++) {
    const a = rng() * Math.PI * 2;
    const dist = rng();
    const dx = fx + Math.cos(a) * (18 + dist * 126);
    const dy = 160 + rng() * 244;
    if (Math.abs(dx - fx) > 48 + (dy - 160) * 0.48) continue;
    paintWashDab(
      dx,
      dy,
      1.6 + rng() * 2.2,
      1.6 + rng() * 2.2,
      0,
      rng() > 0.25 ? '#ffffff' : '#fff0c8',
      0.72 + rng() * 0.24
    );
  }

  // 7. 前景浓郁红玫瑰与雪白/霜蓝花丛（左右环抱，留出中路通透构图）
  const leafPalette = ['#1f4835', '#2e6347', '#44825c', '#6ba36e', '#26523d'];
  const bushAnchors = [
    // 左前景玫瑰灌木丛
    [48, 468, 128, 78], [138, 502, 132, 74], [222, 542, 108, 58], [26, 548, 118, 66],
    // 右前景玫瑰灌木丛
    [718, 468, 128, 78], [628, 504, 134, 72], [546, 544, 108, 56], [738, 550, 118, 66],
  ];
  bushAnchors.forEach(([bx, by, brx, bry]) => {
    for (let i = 0; i < 16; i++) {
      const lx = bx + (rng() - 0.5) * brx * 1.5;
      const ly = by + (rng() - 0.5) * bry * 1.4;
      paintWashDab(
        lx,
        ly,
        14 + rng() * 24,
        10 + rng() * 18,
        rng() * Math.PI,
        leafPalette[Math.floor(rng() * leafPalette.length)],
        0.58 + rng() * 0.30
      );
    }
  });

  // 手绘层次红玫瑰、柔粉玫瑰与雪瓷白玫瑰
  const crimsonRose = ['#7c0f2f', '#be123c', '#e43760', '#ffc2d1'];
  const blushRose = ['#a83459', '#db6688', '#f5a5bc', '#fff0f5'];
  const snowRose = ['#9cb4cf', '#dbe8f7', '#f7fbff', '#ffffff'];
  const frostRose = ['#4d7ec4', '#7db3ef', '#b8dcff', '#f0f8ff'];

  const rosePlacements = [
    // 左侧饱满红玫瑰花丛
    [54, 444, 16, crimsonRose], [98, 430, 14, blushRose], [136, 462, 17, crimsonRose],
    [78, 488, 18, crimsonRose], [122, 512, 15, snowRose], [176, 492, 16, crimsonRose],
    [214, 524, 14, blushRose], [42, 528, 17, crimsonRose], [94, 548, 16, crimsonRose],
    [156, 546, 15, crimsonRose], [198, 554, 13, snowRose], [250, 550, 12, frostRose],
    // 右侧红玫瑰与雪白霜蓝玫瑰呼应
    [714, 442, 16, crimsonRose], [666, 432, 14, snowRose], [630, 462, 17, crimsonRose],
    [688, 488, 18, crimsonRose], [642, 514, 15, blushRose], [588, 494, 16, crimsonRose],
    [552, 526, 14, crimsonRose], [728, 530, 17, crimsonRose], [674, 548, 16, crimsonRose],
    [612, 548, 15, snowRose], [568, 554, 13, blushRose], [520, 552, 12, frostRose],
  ];
  rosePlacements.forEach(([rx, ry, rr, pal]) => {
    paintRose(rx, ry, rr, pal);
  });

  // 8. 细腻水彩纸纹、轻笔触厚涂高光与画框柔和内阴影
  ctx.save();
  for (let i = 0; i < 160; i++) {
    const tx = rng() * w;
    const ty = rng() * h;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255, 250, 240, 0.08)' : 'rgba(92, 78, 66, 0.045)';
    ctx.fillRect(tx, ty, 8 + rng() * 28, 1.4 + rng() * 1.8);
  }
  ctx.restore();

  // 雕金画框凹槽投射的柔和内阴影（上左略深，右下柔和环境光遮蔽）
  const shadowTop = ctx.createLinearGradient(0, 0, 0, 42);
  shadowTop.addColorStop(0.0, 'rgba(38, 28, 22, 0.36)');
  shadowTop.addColorStop(0.45, 'rgba(54, 42, 34, 0.12)');
  shadowTop.addColorStop(1.0, 'rgba(54, 42, 34, 0)');
  ctx.fillStyle = shadowTop;
  ctx.fillRect(0, 0, w, 42);

  const shadowLeft = ctx.createLinearGradient(0, 0, 38, 0);
  shadowLeft.addColorStop(0.0, 'rgba(38, 28, 22, 0.30)');
  shadowLeft.addColorStop(0.5, 'rgba(54, 42, 34, 0.09)');
  shadowLeft.addColorStop(1.0, 'rgba(54, 42, 34, 0)');
  ctx.fillStyle = shadowLeft;
  ctx.fillRect(0, 0, 38, h);

  const shadowBottom = ctx.createLinearGradient(0, h, 0, h - 32);
  shadowBottom.addColorStop(0.0, 'rgba(32, 26, 22, 0.26)');
  shadowBottom.addColorStop(1.0, 'rgba(32, 26, 22, 0)');
  ctx.fillStyle = shadowBottom;
  ctx.fillRect(0, h - 32, w, 32);

  const shadowRight = ctx.createLinearGradient(w, 0, w - 30, 0);
  shadowRight.addColorStop(0.0, 'rgba(32, 26, 22, 0.22)');
  shadowRight.addColorStop(1.0, 'rgba(32, 26, 22, 0)');
  ctx.fillStyle = shadowRight;
  ctx.fillRect(w - 30, 0, 30, h);

  // 极细象牙纸内框高光边
  ctx.strokeStyle = 'rgba(255, 250, 238, 0.38)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 3. 手绘椭圆胡桃木调色盘 CanvasTexture（8 色颜料与调色晕染） */
function createWatercolorPaletteTex(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, sz, sz);
  grad.addColorStop(0, '#9a6b43');
  grad.addColorStop(0.5, '#7e5331');
  grad.addColorStop(1, '#613c20');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, sz, sz);

  // 柔和木纹
  ctx.strokeStyle = 'rgba(42, 22, 10, 0.20)';
  ctx.lineWidth = 2;
  for (let y = 10; y < sz; y += 12) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(sz * 0.5, y + Math.sin(y * 0.1) * 8, sz, y);
    ctx.stroke();
  }

  // 8 块环状水彩颜料色块
  const paints = ['#1e40af', '#60a5fa', '#f8fafc', '#be123c', '#fda4af', '#e8c776', '#2e6f40', '#8b5e3c'];
  for (let i = 0; i < paints.length; i++) {
    const a = -0.35 + (i / (paints.length - 1)) * Math.PI * 1.45;
    const px = 128 + Math.cos(a) * 82;
    const py = 128 + Math.sin(a) * 76;
    ctx.fillStyle = paints[i];
    ctx.beginPath();
    ctx.ellipse(px, py, 16, 12, a, 0, Math.PI * 2);
    ctx.fill();
  }

  // 中央冰蓝淡彩调色晕痕
  const mix = ctx.createRadialGradient(132, 134, 4, 132, 134, 42);
  mix.addColorStop(0, 'rgba(186, 230, 253, 0.62)');
  mix.addColorStop(0.65, 'rgba(147, 197, 253, 0.25)');
  mix.addColorStop(1, 'rgba(147, 197, 253, 0)');
  ctx.fillStyle = mix;
  ctx.beginPath(); ctx.arc(132, 134, 42, 0, Math.PI * 2); ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 4. 手绘水彩速写草稿纸 CanvasTexture（雪瓷喷泉淡铅笔草图 + 水彩试色晕斑 + 爱丽丝风铃草涂鸦） */
function createSketchSheetTex(THREE, tracker, variant = 0) {
  const w = 256;
  const h = 340;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 象牙冷压水彩纸底色与极淡纸纹
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0.0, '#fbf8ef');
  bg.addColorStop(0.6, '#f6f0e2');
  bg.addColorStop(1.0, '#ede5d4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 极细边框压痕
  ctx.strokeStyle = 'rgba(130, 118, 102, 0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  if (variant === 0) {
    // 淡铅笔喷泉构图速写 + 天蓝水彩试色晕染
    const wash = ctx.createRadialGradient(132, 138, 10, 132, 138, 92);
    wash.addColorStop(0.0, 'rgba(125, 200, 248, 0.34)');
    wash.addColorStop(0.6, 'rgba(176, 218, 250, 0.16)');
    wash.addColorStop(1.0, 'rgba(176, 218, 250, 0)');
    ctx.fillStyle = wash;
    ctx.fillRect(24, 34, w - 48, 210);

    ctx.strokeStyle = 'rgba(66, 84, 114, 0.56)';
    ctx.lineWidth = 1.8;
    // 喷泉轮廓线稿
    ctx.beginPath();
    ctx.ellipse(128, 218, 72, 18, 0, 0, Math.PI * 2);
    ctx.moveTo(116, 214); ctx.lineTo(122, 116);
    ctx.moveTo(140, 214); ctx.lineTo(134, 116);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(128, 174, 44, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(128, 136, 26, 7, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 水弧铅笔虚线
    ctx.strokeStyle = 'rgba(52, 110, 198, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(128, 114); ctx.quadraticCurveTo(86, 90, 74, 172);
    ctx.moveTo(128, 114); ctx.quadraticCurveTo(170, 90, 182, 172);
    ctx.stroke();

    // 右下角 3 枚水彩试色块（普鲁士蓝、蔷薇粉、香槟金）
    const swatches = ['rgba(30,64,175,0.48)', 'rgba(219,88,128,0.44)', 'rgba(220,180,92,0.48)'];
    swatches.forEach((sc, i) => {
      ctx.fillStyle = sc;
      ctx.beginPath();
      ctx.ellipse(64 + i * 54, 286, 18, 9, -0.12, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    // 爱丽丝涂鸦：玫瑰拱门草线 + 小风铃草 + 细字笔记线条
    const wash = ctx.createRadialGradient(118, 152, 8, 118, 152, 82);
    wash.addColorStop(0.0, 'rgba(248, 178, 200, 0.28)');
    wash.addColorStop(0.65, 'rgba(166, 204, 250, 0.18)');
    wash.addColorStop(1.0, 'rgba(166, 204, 250, 0)');
    ctx.fillStyle = wash;
    ctx.fillRect(24, 44, w - 48, 220);

    ctx.strokeStyle = 'rgba(72, 82, 108, 0.52)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(128, 154, 62, Math.PI, 0);
    ctx.moveTo(66, 154); ctx.lineTo(66, 236);
    ctx.moveTo(190, 154); ctx.lineTo(190, 236);
    ctx.stroke();

    // 淡蓝风铃草小简笔画
    ctx.strokeStyle = 'rgba(42, 104, 212, 0.58)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(128, 246);
    ctx.quadraticCurveTo(132, 198, 156, 168);
    ctx.stroke();
    [182, 198, 214].forEach((by, bi) => {
      ctx.fillStyle = 'rgba(116, 168, 246, 0.50)';
      ctx.beginPath();
      ctx.arc(150 - bi * 8, by, 7, 0, Math.PI * 2);
      ctx.fill();
    });

    // 底部手写细线
    ctx.strokeStyle = 'rgba(84, 72, 62, 0.34)';
    ctx.lineWidth = 1.2;
    for (let ln = 0; ln < 3; ln++) {
      ctx.beginPath();
      ctx.moveTo(46, 272 + ln * 16);
      ctx.lineTo(198 - ln * 24, 272 + ln * 16);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 公爵府雪瓷玫瑰花园核心道具与微交互增强入口
 */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {}, interactables: [] };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'garden_props_layer';
  const rng = makeSeededRng(20260711);

  // 主石板步道顶面 y = 0.04（BoxGeometry(47.2, 0.12, 4.9) @ y=-0.02）
  const PATH_Y = 0.04;
  // 喷泉星芒圆台顶面 y = 0.055（CylinderGeometry(..., 0.09) @ y=0.01）
  const PLAZA_Y = 0.055;

  // 安全延迟事件队列（由 update 驱动，dispose 清空）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 PBR 凹凸/粗糙度贴图（严禁将 worldTex 共享贴图塞进 tracker.tex；安全兜底兼容无 DOM 冷启动）
  function safeGetTex(fn) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    try { return fn() || null; } catch (_) { return null; }
  }
  const woodBump = safeGetTex(() => worldTex && worldTex.bumps && worldTex.bumps.wood);
  const woodRough = safeGetTex(() => worldTex && worldTex.roughness && worldTex.roughness.wood);
  const ironBump = safeGetTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const ironRough = safeGetTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const ashlarBump = safeGetTex(() => worldTex && worldTex.bumps && worldTex.bumps.ashlar);
  const rawCarvedMarble = safeGetTex(() => ctx && ctx.worldTex && ctx.worldTex.carvedMarble && ctx.worldTex.carvedMarble());
  const carvedMarbleTex = rawCarvedMarble && rawCarvedMarble.isTexture ? rawCarvedMarble : (rawCarvedMarble && rawCarvedMarble.map) || null;
  const carvedMarbleNorm = (rawCarvedMarble && (rawCarvedMarble.userData && rawCarvedMarble.userData.normalMap || rawCarvedMarble.normalMap))
    || safeGetTex(() => worldTex && worldTex.normals && worldTex.normals.marble)
    || null;
  const carvedMarbleRough = (rawCarvedMarble && (rawCarvedMarble.userData && rawCarvedMarble.userData.roughnessMap || rawCarvedMarble.roughnessMap))
    || safeGetTex(() => worldTex && worldTex.roughness && worldTex.roughness.marble)
    || null;

  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f8fe,
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 0.80,
    clearcoatRoughness: 0.14,
  }));

  const whiteStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: carvedMarbleTex ? 0xf2f6fc : 0xeaf1fa,
    map: carvedMarbleTex,
    normalMap: carvedMarbleNorm,
    normalScale: carvedMarbleNorm ? new THREE.Vector2(0.28, 0.28) : undefined,
    roughnessMap: carvedMarbleRough,
    bumpMap: carvedMarbleNorm ? null : ashlarBump,
    bumpScale: 0.016,
    roughness: carvedMarbleTex ? 0.44 : 0.56,
    metalness: 0.06,
  }));

  const whiteIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef4fb,
    bumpMap: ironBump,
    bumpScale: 0.010,
    roughness: 0.36,
    metalness: 0.42,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x24344c,
    bumpMap: ironBump,
    bumpScale: 0.014,
    roughnessMap: ironRough,
    roughness: 0.38,
    metalness: 0.78,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0d998,
    roughness: 0.28,
    metalness: 0.68,
  }));

  const copperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc9844b,
    roughness: 0.28,
    metalness: 0.84,
  }));

  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c3c28,
    bumpMap: woodBump,
    bumpScale: 0.014,
    roughnessMap: woodRough,
    roughness: 0.68,
    metalness: 0.04,
  }));

  const honeyWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9b6f47,
    bumpMap: woodBump,
    bumpScale: 0.012,
    roughnessMap: woodRough,
    roughness: 0.64,
    metalness: 0.04,
  }));

  const terracottaMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb4694a,
    roughness: 0.82,
    metalness: 0.04,
  }));

  const royalBlueVelvetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    roughness: 0.72,
    metalness: 0.06,
  }));

  const creamVelvetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbf6ea,
    roughness: 0.78,
    metalness: 0.03,
  }));

  // 共享冷灰蓝柔和羽化接触阴影工厂（彻底去悬浮）
  const SHADOW_COL = 0x243859;
  function makeSoftShadow(w, d, opacity = 0.36, y = 0.006, shape = 'oval') {
    return H.createContactShadowDecal(tracker, { w, d, opacity, y, color: SHADOW_COL, shape });
  }

  // 程序化湿润黑腐殖土贴图（含有机碎粒、微凹凸与粗糙度变化，彻底告别平涂黑棕盘）
  const planterHumusTex = (() => {
    const sz = 256;
    const c = makeSafeCanvas(sz, sz);
    const bc = makeSafeCanvas(sz, sz);
    const rc = makeSafeCanvas(sz, sz);
    if (!c || !bc || !rc) return { map: null, bumpMap: null, roughnessMap: null };
    const ctx = c.getContext('2d');
    const bctx = bc.getContext('2d');
    const rctx = rc.getContext('2d');
    const sRng = makeSeededRng(41827);

    ctx.fillStyle = '#2d2118';
    ctx.fillRect(0, 0, sz, sz);
    bctx.fillStyle = '#787878';
    bctx.fillRect(0, 0, sz, sz);
    rctx.fillStyle = '#e0e0e0';
    rctx.fillRect(0, 0, sz, sz);

    const dirtPalette = ['#231811', '#35261b', '#412f21', '#281d15', '#3d2c1e', '#26341f'];
    for (let i = 0; i < 1400; i++) {
      const px = sRng() * sz;
      const py = sRng() * sz;
      const rx = 1.4 + sRng() * 5.2;
      const ry = 1.1 + sRng() * 3.8;
      const ang = sRng() * Math.PI * 2;
      const col = dirtPalette[Math.floor(sRng() * dirtPalette.length)];
      const bumpV = Math.round(70 + sRng() * 165);
      const roughV = Math.round(188 + sRng() * 64);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const x = px + ox * sz;
          const y = py + oy * sz;
          if (x < -10 || x > sz + 10 || y < -10 || y > sz + 10) continue;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(ang);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          if (i % 2 === 0) {
            bctx.fillStyle = `rgb(${bumpV},${bumpV},${bumpV})`;
            bctx.beginPath();
            bctx.arc(x, y, rx * 0.72, 0, Math.PI * 2);
            bctx.fill();
            rctx.fillStyle = `rgb(${roughV},${roughV},${roughV})`;
            rctx.beginPath();
            rctx.arc(x, y, rx * 0.85, 0, Math.PI * 2);
            rctx.fill();
          }
        }
      }
    }
    const map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(2, 2);
    if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
    map.needsUpdate = true;

    const bumpMap = new THREE.CanvasTexture(bc);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(2, 2);
    if ('NoColorSpace' in THREE) bumpMap.colorSpace = THREE.NoColorSpace;
    bumpMap.needsUpdate = true;

    const roughnessMap = new THREE.CanvasTexture(rc);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(2, 2);
    if ('NoColorSpace' in THREE) roughnessMap.colorSpace = THREE.NoColorSpace;
    roughnessMap.needsUpdate = true;

    return {
      map: tracker.tex(map),
      bumpMap: tracker.tex(bumpMap),
      roughnessMap: tracker.tex(roughnessMap),
    };
  })();

  const planterSoilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: planterHumusTex.map ? 0xffffff : 0x32241a,
    map: planterHumusTex.map,
    bumpMap: planterHumusTex.bumpMap,
    bumpScale: 0.024,
    roughnessMap: planterHumusTex.roughnessMap,
    roughness: 0.94,
    metalness: 0.01,
  }));

  // 共享湿润苔藓垫几何与材质（100% 柔软覆盖盆土顶面，杜绝露出死黑裸土）
  const planterMossGeo = (() => {
    const geo = new THREE.IcosahedronGeometry(0.244, 2);
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const cLow = new THREE.Color(0x284e2b);
    const cMid = new THREE.Color(0x46793b);
    const cTop = new THREE.Color(0x76a84e);
    const tmpC = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const n = Math.sin(x * 26 + z * 19) * 0.016 + Math.cos(x * 17 - z * 24) * 0.012;
      const ny = y < 0 ? y * 0.08 : (y * 0.28 + Math.max(0, n));
      pos.setXYZ(i, x * (1.0 + n * 1.4), ny, z * (1.0 + n * 1.4));
      const t = Math.max(0, Math.min(1, (ny + 0.01) / 0.085));
      if (t < 0.5) tmpC.copy(cLow).lerp(cMid, t * 2.0);
      else tmpC.copy(cMid).lerp(cTop, (t - 0.5) * 2.0);
      cols[i * 3] = tmpC.r;
      cols[i * 3 + 1] = tmpC.g;
      cols[i * 3 + 2] = tmpC.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    if (typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(geo, { x: 0, y: -0.04, z: 0 }, {
        upBias: 0.14,
        writeVertexAO: false,
      });
    } else {
      geo.computeVertexNormals();
    }
    return tracker.geo(geo);
  })();
  const planterMossMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    bumpMap: planterHumusTex.bumpMap,
    bumpScale: 0.016,
    roughness: 0.90,
    metalness: 0.01,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(planterMossMat, {
      grazingFade: false,
      doubleSideSphericalNormal: false,
      sssColor: 0xcff29c,
      sssStrength: 0.24,
      cacheTag: 'planter_moss',
    });
  }

  // 手绘叶脉渐变贴图（赋予绣球与月季宽大舒展外缘叶片真实植物叶脉与明暗过渡）
  const planterLeafVeinTex = (() => {
    const sz = 128;
    const c = makeSafeCanvas(sz, sz);
    if (!c) return null;
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, sz, 0, 0);
    bg.addColorStop(0.0, '#2a5a32');
    bg.addColorStop(0.45, '#468448');
    bg.addColorStop(0.85, '#68ab5a');
    bg.addColorStop(1.0, '#88c66e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, sz, sz);
    // 叶缘微深阴影，增强叶片层次立体感
    const edge = ctx.createRadialGradient(sz * 0.5, sz * 0.52, sz * 0.14, sz * 0.5, sz * 0.5, sz * 0.62);
    edge.addColorStop(0.0, 'rgba(220,250,190,0.16)');
    edge.addColorStop(0.75, 'rgba(40,92,46,0.0)');
    edge.addColorStop(1.0, 'rgba(20,54,28,0.34)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, sz, sz);
    // 细腻叶中脉与羽状侧脉
    ctx.strokeStyle = 'rgba(206, 242, 166, 0.48)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(sz * 0.5, sz * 0.96);
    ctx.lineTo(sz * 0.5, sz * 0.08);
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(196, 236, 158, 0.34)';
    for (let k = 1; k <= 5; k++) {
      const y0 = sz * (0.88 - k * 0.14);
      const span = sz * (0.36 - Math.abs(k - 2.6) * 0.06);
      ctx.beginPath();
      ctx.moveTo(sz * 0.5, y0);
      ctx.quadraticCurveTo(sz * 0.5 + span * 0.55, y0 - sz * 0.05, sz * 0.5 + span, y0 - sz * 0.13);
      ctx.moveTo(sz * 0.5, y0);
      ctx.quadraticCurveTo(sz * 0.5 - span * 0.55, y0 - sz * 0.05, sz * 0.5 - span, y0 - sz * 0.13);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  })();

  // 宽润微穹顶卵形植物叶片几何（圆润弧肩 + 柔和勺弯 + 球面法线 + 掠角淡隐，彻底告别尖刺小三角！）
  const planterLeafGeo = (() => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.bezierCurveTo(0.052, 0.022, 0.072, 0.082, 0.056, 0.136);
    sh.bezierCurveTo(0.042, 0.172, 0.018, 0.194, 0, 0.205);
    sh.bezierCurveTo(-0.018, 0.194, -0.042, 0.172, -0.056, 0.136);
    sh.bezierCurveTo(-0.072, 0.082, -0.052, 0.022, 0, 0);
    const geo = new THREE.ShapeGeometry(sh, 5);
    const pos = geo.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const t = Math.max(0, Math.min(1, y / 0.205));
      const u = Math.max(0, Math.min(1, 0.5 + x / 0.144));
      uvs[i * 2] = u;
      uvs[i * 2 + 1] = t;
      pos.setZ(i, -(x * x) * 3.8 + Math.sin(t * Math.PI) * 0.032 - t * t * 0.038);
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    if (typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(geo, { x: 0, y: 0.06, z: -0.10 }, {
        upBias: 0.12,
        innerAO: 0.80,
        outerAO: 1.06,
      });
    } else {
      geo.computeVertexNormals();
    }
    return tracker.geo(geo);
  })();
  const planterLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: planterLeafVeinTex,
    vertexColors: true,
    alphaTest: 0.28,
    roughness: 0.68,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(planterLeafMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xdff7b8,
      sssStrength: 0.34,
      cacheTag: 'planter_leaf_v2',
    });
  }

  // 共享圆润卵形弧曲花瓣原型生成器（彻底消灭一切 PlaneGeometry 方块碎纸片！）
  function buildRoundedCuppedPetalProto(pw, ph, cupDepth, curlBack = 0.0) {
    const sh = new THREE.Shape();
    const hw = pw * 0.5;
    sh.moveTo(0, 0);
    sh.bezierCurveTo(hw * 0.65, ph * 0.08, hw * 1.12, ph * 0.42, hw * 0.94, ph * 0.74);
    sh.bezierCurveTo(hw * 0.72, ph * 1.00, hw * 0.26, ph * 1.04, 0, ph * 0.98);
    sh.bezierCurveTo(-hw * 0.26, ph * 1.04, -hw * 0.72, ph * 1.00, -hw * 0.94, ph * 0.74);
    sh.bezierCurveTo(-hw * 1.12, ph * 0.42, -hw * 0.65, ph * 0.08, 0, 0);
    const geo = new THREE.ShapeGeometry(sh, 4);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const nx = x / Math.max(1e-4, hw);
      const v = Math.max(0, Math.min(1, y / Math.max(1e-4, ph)));
      const cup = (1.0 - nx * nx) * cupDepth * Math.sin(v * Math.PI)
        + Math.sin(v * Math.PI * 0.85) * cupDepth * 0.55
        - v * v * curlBack;
      pos.setZ(i, cup);
    }
    return geo;
  }

  // P0-1 立体圆润 3D 绣球花球几何（半球柔光花托核心 + 18 朵圆润 4 瓣碗状小花 + 珍珠花蕊，0 方块碎纸！）
  const hydrangeaDomeGeo = (() => {
    const positions = [];
    const colors = [];
    const indices = [];
    const tmpV = new THREE.Vector3();
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const qSpin = new THREE.Quaternion();
    const e = new THREE.Euler();
    const pV = new THREE.Vector3();
    const scV = new THREE.Vector3();
    const upVec = new THREE.Vector3(0, 1, 0);
    const outN = new THREE.Vector3();
    const cInner = new THREE.Color(0xbfd4f2);
    const cThroat = new THREE.Color(0xd6e2f8);
    const cRim = new THREE.Color(0xffffff);
    const cPearl = new THREE.Color(0xfffbe6);
    const tmpC = new THREE.Color();

    const pushMesh = (srcGeo, matrix, colorFn) => {
      const vOff = positions.length / 3;
      const sp = srcGeo.attributes.position;
      for (let i = 0; i < sp.count; i++) {
        const lx = sp.getX(i), ly = sp.getY(i), lz = sp.getZ(i);
        tmpV.set(lx, ly, lz);
        if (matrix) tmpV.applyMatrix4(matrix);
        positions.push(tmpV.x, tmpV.y, tmpV.z);
        colorFn(lx, ly, lz, tmpC);
        colors.push(tmpC.r, tmpC.g, tmpC.b);
      }
      if (srcGeo.index) {
        const idx = srcGeo.index.array;
        for (let i = 0; i < idx.length; i++) indices.push(idx[i] + vOff);
      } else {
        for (let i = 0; i < sp.count; i++) indices.push(i + vOff);
      }
    };

    // 1. 内部柔光圆润绣球托核（杜绝花瓣间露黑洞）
    const coreSphere = new THREE.SphereGeometry(0.068, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.72);
    coreSphere.scale(1.06, 0.86, 1.06);
    pushMesh(coreSphere, null, (_x, y) => {
      const t = Math.max(0, Math.min(1, (y + 0.04) / 0.11));
      tmpC.copy(cInner).lerp(cThroat, t);
    });
    coreSphere.dispose();

    // 2. 4 瓣圆润碗状绣球小花原型（每瓣为贝塞尔圆头弧形勺瓣 + 中心珍珠花心）
    const singlePetal = buildRoundedCuppedPetalProto(0.032, 0.036, 0.009, 0.002);
    const budDot = new THREE.IcosahedronGeometry(0.0068, 0);
    const fPos = [], fCol = [], fIdx = [];
    {
      const pushLocal = (src, mat, colFn) => {
        const vOff = fPos.length / 3;
        const sp = src.attributes.position;
        for (let i = 0; i < sp.count; i++) {
          const lx = sp.getX(i), ly = sp.getY(i), lz = sp.getZ(i);
          tmpV.set(lx, ly, lz);
          if (mat) tmpV.applyMatrix4(mat);
          fPos.push(tmpV.x, tmpV.y, tmpV.z);
          colFn(lx, ly, lz, tmpC);
          fCol.push(tmpC.r, tmpC.g, tmpC.b);
        }
        if (src.index) {
          const idx = src.index.array;
          for (let i = 0; i < idx.length; i++) fIdx.push(idx[i] + vOff);
        } else {
          for (let i = 0; i < sp.count; i++) fIdx.push(i + vOff);
        }
      };
      for (let p = 0; p < 4; p++) {
        const pa = (p / 4) * Math.PI * 2 + 0.38;
        e.set(1.16, pa, 0, 'YXZ');
        q.setFromEuler(e);
        pV.set(Math.sin(pa) * 0.004, 0.002, Math.cos(pa) * 0.004);
        scV.setScalar(1.0);
        m4.compose(pV, q, scV);
        pushLocal(singlePetal, m4, (_x, y) => {
          const t = Math.max(0, Math.min(1, y / 0.036));
          tmpC.copy(cThroat).lerp(cRim, Math.pow(t, 0.72));
        });
      }
      m4.makeTranslation(0, 0.007, 0);
      pushLocal(budDot, m4, () => tmpC.copy(cPearl));
    }
    singlePetal.dispose();
    budDot.dispose();

    const floretProto = new THREE.BufferGeometry();
    floretProto.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
    floretProto.setAttribute('color', new THREE.Float32BufferAttribute(fCol, 3));
    floretProto.setIndex(fIdx);
    const flSrcCol = floretProto.attributes.color;

    // 3. 18 朵绣球小花按黄金螺旋半球紧簇包覆整个球冠
    const floretN = 18;
    const goldenAng = 2.399963229728653;
    const fRng = makeSeededRng(7319);
    for (let i = 0; i < floretN; i++) {
      const frac = (i + 0.5) / floretN;
      const uy = 1.0 - frac * 1.18; // -0.18..1.0 上半球与侧裙饱满覆盖
      const sinP = Math.sqrt(Math.max(0, 1.0 - uy * uy));
      const th = i * goldenAng + (fRng() - 0.5) * 0.25;
      const ux = sinP * Math.cos(th);
      const uz = sinP * Math.sin(th);
      const rSurf = 0.072 + fRng() * 0.014;
      const fx = ux * rSurf * 1.08;
      const fy = uy * rSurf * 0.88;
      const fz = uz * rSurf * 1.08;

      outN.set(ux, uy + 0.22, uz).normalize();
      q.setFromUnitVectors(upVec, outN);
      qSpin.setFromAxisAngle(upVec, fRng() * Math.PI * 2);
      q.multiply(qSpin);
      pV.set(fx, fy, fz);
      scV.setScalar(0.92 + fRng() * 0.28);
      m4.compose(pV, q, scV);

      const sunShade = 0.86 + Math.max(0, Math.min(1, (uy + 0.3) * 0.72)) * 0.20;
      const vOff = positions.length / 3;
      const sp = floretProto.attributes.position;
      for (let vi = 0; vi < sp.count; vi++) {
        tmpV.set(sp.getX(vi), sp.getY(vi), sp.getZ(vi)).applyMatrix4(m4);
        positions.push(tmpV.x, tmpV.y, tmpV.z);
        colors.push(
          Math.min(1.12, flSrcCol.getX(vi) * sunShade),
          Math.min(1.12, flSrcCol.getY(vi) * sunShade),
          Math.min(1.12, flSrcCol.getZ(vi) * sunShade)
        );
      }
      const idx = floretProto.index.array;
      for (let ii = 0; ii < idx.length; ii++) indices.push(idx[ii] + vOff);
    }
    floretProto.dispose();

    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    if (typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(geo, { x: 0, y: -0.02, z: 0 }, {
        upBias: 0.05,
        writeVertexAO: false,
      });
    } else {
      geo.computeVertexNormals();
    }
    return geo;
  })();

  const hydrangeaFloretMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    emissive: new THREE.Color(0x2e4568),
    emissiveIntensity: 0.06,
    roughness: 0.48,
    metalness: 0.01,
    side: THREE.DoubleSide,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(hydrangeaFloretMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xe6f4ff,
      sssStrength: 0.34,
      cacheTag: 'hydrangea_dome',
    });
  }

  // 圆润多环碗状立体月季花几何（3 环 15 片贝塞尔圆头微卷花瓣 + 柔和内心渐变，0 纸片折纸角！）
  const planterRoseGeo = (() => {
    const positions = [];
    const colors = [];
    const indices = [];
    const tmpV = new THREE.Vector3();
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const pV = new THREE.Vector3();
    const scV = new THREE.Vector3(1, 1, 1);

    const ringDefs = [
      { n: 4, r: 0.014, pw: 0.044, ph: 0.056, tilt: 0.38, y: 0.014, off: 0.0, cup: 0.016, shade: 0.78 },
      { n: 5, r: 0.030, pw: 0.062, ph: 0.072, tilt: 0.80, y: 0.005, off: 0.34, cup: 0.020, shade: 0.94 },
      { n: 6, r: 0.046, pw: 0.076, ph: 0.082, tilt: 1.18, y: -0.004, off: 0.66, cup: 0.022, shade: 1.05 },
    ];
    ringDefs.forEach((rg) => {
      const proto = buildRoundedCuppedPetalProto(rg.pw, rg.ph, rg.cup, rg.cup * 0.25);
      const bPos = proto.attributes.position;
      const bIdx = proto.index ? proto.index.array : null;
      for (let k = 0; k < rg.n; k++) {
        const a = (k / rg.n) * Math.PI * 2 + rg.off;
        const vOff = positions.length / 3;
        e.set(rg.tilt, a, 0, 'YXZ');
        q.setFromEuler(e);
        pV.set(Math.sin(a) * rg.r, rg.y, Math.cos(a) * rg.r);
        m4.compose(pV, q, scV);
        for (let vi = 0; vi < bPos.count; vi++) {
          const ly = bPos.getY(vi);
          const tipT = Math.max(0, Math.min(1, ly / rg.ph));
          tmpV.set(bPos.getX(vi), ly, bPos.getZ(vi)).applyMatrix4(m4);
          positions.push(tmpV.x, tmpV.y, tmpV.z);
          const lum = rg.shade * (0.86 + tipT * 0.20);
          colors.push(Math.min(1.12, lum), Math.min(1.12, lum * 0.98), Math.min(1.12, lum * 0.99));
        }
        if (bIdx) {
          for (let ii = 0; ii < bIdx.length; ii++) indices.push(bIdx[ii] + vOff);
        } else {
          for (let ii = 0; ii < bPos.count; ii++) indices.push(ii + vOff);
        }
      }
      proto.dispose();
    });

    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    if (typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(geo, { x: 0, y: 0.0, z: 0 }, {
        upBias: 0.05,
        writeVertexAO: false,
      });
    } else {
      geo.computeVertexNormals();
    }
    return geo;
  })();
  const planterRoseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    emissive: new THREE.Color(0x3a1220),
    emissiveIntensity: 0.06,
    roughness: 0.46,
    metalness: 0.01,
    side: THREE.DoubleSide,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(planterRoseMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xffe4ec,
      sssStrength: 0.34,
      cacheTag: 'planter_rose',
    });
  }

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const rainWetMats = [walnutMat, honeyWoodMat, whiteStoneMat];
  const baseRoughness = [0.68, 0.64, 0.56];

  /* ==========================================================================
   * 【一】英雄道具景 1 · 三姐妹午后红茶案（x = 2.15, z = 2.28，主步道南缘偏东，hero 与 props 机位同框黄金展位）
   * ========================================================================== */
  const teaAreaGroup = new THREE.Group();
  teaAreaGroup.name = 'garden_sisters_tea_area';
  group.add(teaAreaGroup);

  const laceTex = createLaceTableclothTex(THREE, tracker);
  const laceClothMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: laceTex,
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));

  // 1. 定制 LatheGeometry 巴洛克铸铁花腿雪瓷圆桌
  const teaTable = new THREE.Group();
  teaTable.position.set(2.15, PATH_Y, 1.92);

  const pedestalProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.30, 0.0),
    new THREE.Vector2(0.25, 0.06),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.068, 0.24),
    new THREE.Vector2(0.105, 0.40),
    new THREE.Vector2(0.058, 0.56),
    new THREE.Vector2(0.088, 0.67),
    new THREE.Vector2(0.16, 0.74),
    new THREE.Vector2(0.002, 0.75),
  ];
  const pedestalMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedestalProfile, 16)), whiteIronMat);
  pedestalMesh.castShadow = true;

  // 三爪巴洛克铸铁卷草脚撑 + 车削香槟金贴地脚垫与单足精准接地 AO（严丝合缝贴合石板 PATH_Y，零浮空！）
  const teaFootPadGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.000),
    new THREE.Vector2(0.044, 0.000),
    new THREE.Vector2(0.040, 0.016),
    new THREE.Vector2(0.026, 0.030),
  ], 12));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const fx = Math.cos(a) * 0.38;
    const fz = Math.sin(a) * 0.38;
    const footCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.08, 0.16, Math.sin(a) * 0.08),
      new THREE.Vector3(Math.cos(a) * 0.26, 0.10, Math.sin(a) * 0.26),
      new THREE.Vector3(fx, 0.022, fz),
    ]);
    const footPad = new THREE.Mesh(teaFootPadGeo, goldMat);
    footPad.position.set(fx, 0.0, fz);
    const footAO = makeSoftShadow(0.24, 0.24, 0.48, 0.0025, 'oval');
    footAO.position.set(fx, 0.0025, fz);
    teaTable.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(footCurve, 10, 0.024, 6, false)), whiteIronMat),
      footPad,
      footAO
    );
  }

  // 雪瓷大理石圆桌面 + 香槟金雕边
  const tabletop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.62, 0.59, 0.052, 28)), porcelainMat);
  tabletop.position.y = 0.76;
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;

  const tableGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.618, 0.014, 8, 32)), goldMat);
  tableGoldRim.rotation.x = Math.PI * 0.5;
  tableGoldRim.position.y = 0.768;

  // 覆盖桌面的雪白蕾丝圆桌布 + 波浪垂坠褶边裙
  const clothTop = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.61, 28)), laceClothMat);
  clothTop.rotation.x = -Math.PI * 0.5;
  clothTop.position.y = 0.790;

  const skirtGeo = tracker.geo(new THREE.CylinderGeometry(0.615, 0.648, 0.145, 32, 4, true));
  const skPos = skirtGeo.attributes.position;
  for (let i = 0; i < skPos.count; i++) {
    const sx = skPos.getX(i);
    const sy = skPos.getY(i);
    const sz = skPos.getZ(i);
    const ang = Math.atan2(sz, sx);
    const drop = Math.max(0, (0.0725 - sy) / 0.145);
    const wave = 1.0 + Math.sin(ang * 12.0) * 0.028 * drop;
    skPos.setX(i, sx * wave);
    skPos.setZ(i, sz * wave);
  }
  skPos.needsUpdate = true;
  skirtGeo.computeVertexNormals();
  const clothSkirt = new THREE.Mesh(skirtGeo, laceClothMat);
  clothSkirt.position.y = 0.720;

  teaTable.add(
    pedestalMesh,
    tabletop,
    tableGoldRim,
    clothTop,
    clothSkirt,
    makeSoftShadow(0.78, 0.78, 0.46, 0.0038, 'oval'),
    makeSoftShadow(1.74, 1.74, 0.34, 0.0058, 'oval')
  );
  teaAreaGroup.add(teaTable);

  // 2. R8 P0-1：三姐妹雪瓷下午茶具组（精修重排彻底清零茶杯与茶壶穿模，3 只杯距茶壶心均 >= 0.35m，三层架马卡龙升级真实双壳+奶油夹心+盘面微影！）
  const teaService = (() => {
    const g = new THREE.Group();
    g.name = 'garden_sisters_tea_service';

    const teaPorcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf8fbff,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
    }));
    const teaGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c472,
      roughness: 0.24,
      metalness: 0.88,
    }));
    const teaBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.32,
      metalness: 0.20,
    }));
    const teaLiquidMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x9a4814,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    }));

    // (a) 描金雪瓷茶壶（位于西偏北象限 (-0.17, 0, -0.04)，rotY=-0.35 使壶嘴优雅朝东南、提手朝西北）
    const potGroup = new THREE.Group();
    potGroup.name = 'tea_teapot';
    potGroup.position.set(-0.17, 0, -0.04);
    potGroup.rotation.y = -0.35;

    const potProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.068, 0.0),
      new THREE.Vector2(0.062, 0.015),
      new THREE.Vector2(0.115, 0.055),
      new THREE.Vector2(0.125, 0.105),
      new THREE.Vector2(0.102, 0.155),
      new THREE.Vector2(0.068, 0.185),
      new THREE.Vector2(0.076, 0.198),
      new THREE.Vector2(0.065, 0.205),
    ];
    potGroup.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(potProfile, 28)), teaPorcelainMat));

    const lidProfile = [
      new THREE.Vector2(0.066, 0.198),
      new THREE.Vector2(0.058, 0.222),
      new THREE.Vector2(0.028, 0.238),
      new THREE.Vector2(0.002, 0.242),
    ];
    potGroup.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(lidProfile, 24)), teaPorcelainMat));
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.016, 12, 10)), teaGoldMat);
    finial.position.y = 0.256;
    const potBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.124, 0.0045, 8, 32)), teaGoldMat);
    potBand.rotation.x = Math.PI * 0.5;
    potBand.position.y = 0.102;
    const potBlueBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.074, 0.004, 8, 28)), teaBlueMat);
    potBlueBand.rotation.x = Math.PI * 0.5;
    potBlueBand.position.y = 0.194;
    potGroup.add(finial, potBand, potBlueBand);

    const spoutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.095, 0.065, 0),
      new THREE.Vector3(0.155, 0.088, 0),
      new THREE.Vector3(0.175, 0.158, 0),
      new THREE.Vector3(0.208, 0.196, 0),
    ]);
    potGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spoutCurve, 18, 0.013, 10, false)), teaPorcelainMat));
    const spoutTip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.014, 0.003, 8, 16)), teaGoldMat);
    spoutTip.position.set(0.208, 0.196, 0);
    spoutTip.rotation.y = Math.PI * 0.4;
    potGroup.add(spoutTip);

    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.072, 0.176, 0),
      new THREE.Vector3(-0.158, 0.188, 0),
      new THREE.Vector3(-0.182, 0.122, 0),
      new THREE.Vector3(-0.146, 0.064, 0),
      new THREE.Vector3(-0.098, 0.056, 0),
    ]);
    potGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(handleCurve, 18, 0.010, 8, false)), teaPorcelainMat));
    potGroup.add(makeSoftShadow(0.29, 0.29, 0.34, 0.002, 'oval'));
    g.add(potGroup);

    // (b) 三层描金点心架（位于东北象限 (0.22, 0, -0.15)，距茶壶心 0.405m，双壳圆顶马卡龙+奶油夹心+盘面微影）
    const standGroup = new THREE.Group();
    standGroup.name = 'tea_pastry_stand';
    standGroup.position.set(0.22, 0, -0.15);

    const stemProfile = [
      new THREE.Vector2(0.002, 0),
      new THREE.Vector2(0.066, 0),
      new THREE.Vector2(0.046, 0.024),
      new THREE.Vector2(0.012, 0.052),
      new THREE.Vector2(0.010, 0.44),
      new THREE.Vector2(0.018, 0.46),
      new THREE.Vector2(0.002, 0.47),
    ];
    standGroup.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stemProfile, 18)), teaGoldMat));
    const topLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.006, 8, 22)), teaGoldMat);
    topLoop.position.y = 0.50;
    standGroup.add(topLoop);

    // 真实法式双壳圆顶马卡龙共享 LatheGeometry（下壳 + 奶油夹心层 + 上壳弧顶与酥脆裙边 pied）
    const macBotShellGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.000),
      new THREE.Vector2(0.021, 0.000),
      new THREE.Vector2(0.0255, 0.0032),
      new THREE.Vector2(0.0248, 0.0076),
      new THREE.Vector2(0.0264, 0.0096), // 下壳酥边 pied
      new THREE.Vector2(0.0225, 0.0102),
      new THREE.Vector2(0.002, 0.0102),
    ], 18));
    const macTopShellGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0144),
      new THREE.Vector2(0.0225, 0.0144),
      new THREE.Vector2(0.0264, 0.0154), // 上壳酥边 pied
      new THREE.Vector2(0.0252, 0.0184),
      new THREE.Vector2(0.0222, 0.0224),
      new THREE.Vector2(0.0145, 0.0252),
      new THREE.Vector2(0.002, 0.0262),
    ], 18));
    const macCreamCoreGeo = tracker.geo(new THREE.CylinderGeometry(0.0228, 0.0228, 0.0056, 16));
    const macCreamPipeGeo = tracker.geo(new THREE.TorusGeometry(0.0226, 0.0038, 8, 18));
    macCreamPipeGeo.rotateX(Math.PI * 0.5);

    const macaronSpecs = [
      { shell: 0xf7b2c6, cream: 0xfff8ee }, // 覆盆子樱粉 + 香草奶油
      { shell: 0xa6d2fa, cream: 0xf6fbff }, // 冰晶海盐蓝 + 鲜奶霜
      { shell: 0xfee59e, cream: 0xfffaf0 }, // 柠檬蜂蜜金 + 淡奶酪
      { shell: 0xd8c4f8, cream: 0xfbf7ff }, // 薰衣草淡紫 + 奶油
      { shell: 0xb7dfa8, cream: 0xfdf9ef }, // 开心果嫩绿 + 白巧奶油
      { shell: 0xfbc7a4, cream: 0xfff5ea }, // 白桃蜜杏 + 鲜奶油
    ];
    const creamMats = macaronSpecs.map((ms) => tracker.mat(new THREE.MeshStandardMaterial({
      color: ms.cream,
      roughness: 0.42,
      metalness: 0.02,
    })));
    const shellMats = macaronSpecs.map((ms) => tracker.mat(new THREE.MeshPhysicalMaterial({
      color: ms.shell,
      roughness: 0.34,
      metalness: 0.02,
      clearcoat: 0.32,
      clearcoatRoughness: 0.38,
    })));

    const tiers = [
      { y: 0.06, r: 0.172, treats: 6 },
      { y: 0.22, r: 0.136, treats: 5 },
      { y: 0.37, r: 0.102, treats: 3 },
    ];
    tiers.forEach((tier, ti) => {
      const plateProfile = [
        new THREE.Vector2(0.012, 0),
        new THREE.Vector2(tier.r * 0.78, 0.004),
        new THREE.Vector2(tier.r, 0.022),
        new THREE.Vector2(tier.r * 0.96, 0.024),
        new THREE.Vector2(tier.r * 0.75, 0.008),
        new THREE.Vector2(0.012, 0.008),
      ];
      const plate = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(plateProfile, 32)), teaPorcelainMat);
      plate.position.y = tier.y;
      const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(tier.r * 0.985, 0.0032, 8, 32)), teaGoldMat);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.y = tier.y + 0.023;
      standGroup.add(plate, rim);

      for (let m = 0; m < tier.treats; m++) {
        const a = (m / tier.treats) * Math.PI * 2 + ti * 0.55;
        const pr = tier.r * 0.54;
        const mx = Math.cos(a) * pr;
        const mz = Math.sin(a) * pr;
        const specIdx = (m + ti * 2) % macaronSpecs.length;

        const macGrp = new THREE.Group();
        macGrp.position.set(mx, tier.y + 0.0082, mz);
        macGrp.rotation.y = a + 0.4;
        const botShell = new THREE.Mesh(macBotShellGeo, shellMats[specIdx]);
        const topShell = new THREE.Mesh(macTopShellGeo, shellMats[specIdx]);
        const creamCore = new THREE.Mesh(macCreamCoreGeo, creamMats[specIdx]);
        creamCore.position.y = 0.0124;
        const creamPipe = new THREE.Mesh(macCreamPipeGeo, creamMats[specIdx]);
        creamPipe.position.y = 0.0124;
        // 每枚马卡龙正下方紧贴瓷盘面的柔和 Contact Shadow 微影
        const plateShadow = makeSoftShadow(0.072, 0.072, 0.24, 0.0012, 'oval');
        macGrp.add(plateShadow, botShell, creamCore, creamPipe, topShell);
        standGroup.add(macGrp);
      }
    });
    standGroup.add(makeSoftShadow(0.36, 0.36, 0.36, 0.002, 'oval'));
    g.add(standGroup);

    // (c) 3 只雪瓷描金茶杯 + 杯碟 + 鎏金茶匙（全部移至桌沿空闲象限，距茶壶心分别为 0.352m / 0.396m / 0.551m >= 0.30m，零穿模！）
    const saucerGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0),
      new THREE.Vector2(0.044, 0),
      new THREE.Vector2(0.078, 0.016),
      new THREE.Vector2(0.075, 0.019),
      new THREE.Vector2(0.042, 0.005),
      new THREE.Vector2(0.002, 0.005),
    ], 24));
    const cupGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.006),
      new THREE.Vector2(0.026, 0.006),
      new THREE.Vector2(0.038, 0.028),
      new THREE.Vector2(0.048, 0.062),
      new THREE.Vector2(0.045, 0.064),
      new THREE.Vector2(0.035, 0.028),
      new THREE.Vector2(0.023, 0.011),
      new THREE.Vector2(0.002, 0.011),
    ], 24));
    const cupHandleGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.044, 0.056, 0),
      new THREE.Vector3(0.068, 0.052, 0),
      new THREE.Vector3(0.064, 0.024, 0),
      new THREE.Vector3(0.036, 0.020, 0),
    ]), 12, 0.0045, 8, false));
    const cupRimGeo = tracker.geo(new THREE.TorusGeometry(0.0465, 0.0022, 8, 24));
    const saucerRimGeo = tracker.geo(new THREE.TorusGeometry(0.076, 0.0018, 6, 24));
    const teaDiscGeo = tracker.geo(new THREE.CircleGeometry(0.040, 20));
    teaDiscGeo.rotateX(-Math.PI * 0.5);
    const spoonGeo = tracker.geo(new THREE.BoxGeometry(0.088, 0.004, 0.009));

    const cupSpecs = [
      { name: 'tea_cup_north', x: -0.08, z: -0.38, rotY: 0.25 },
      { name: 'tea_cup_south', x: -0.06, z: 0.34,  rotY: -0.55 },
      { name: 'tea_cup_east',  x: 0.31,  z: 0.23,  rotY: 1.05 },
    ];
    for (let i = 0; i < cupSpecs.length; i++) {
      const cs = cupSpecs[i];
      const cg = new THREE.Group();
      cg.name = cs.name;
      cg.position.set(cs.x, 0, cs.z);
      cg.rotation.y = cs.rotY;
      const saucer = new THREE.Mesh(saucerGeo, teaPorcelainMat);
      const saucerRim = new THREE.Mesh(saucerRimGeo, teaGoldMat);
      saucerRim.rotation.x = Math.PI * 0.5;
      saucerRim.position.y = 0.0175;
      const cup = new THREE.Mesh(cupGeo, teaPorcelainMat);
      const handle = new THREE.Mesh(cupHandleGeo, teaPorcelainMat);
      const rim = new THREE.Mesh(cupRimGeo, teaGoldMat);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.y = 0.063;
      const tea = new THREE.Mesh(teaDiscGeo, teaLiquidMat);
      tea.position.y = 0.048;
      const spoon = new THREE.Mesh(spoonGeo, teaGoldMat);
      spoon.position.set(-0.01, 0.014, 0.054);
      spoon.rotation.y = 0.25;
      cg.add(saucer, saucerRim, cup, handle, rim, tea, spoon, makeSoftShadow(0.19, 0.19, 0.28, 0.002, 'oval'));
      g.add(cg);
    }

    // (d) 茶壶嘴袅袅升腾的柔和白汽（单调递增时钟驱动）
    const steamWisps = [];
    const steamTex = safeGetTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());
    const spoutWorldX = -0.17 + Math.cos(-0.35) * 0.208;
    const spoutWorldZ = -0.04 - Math.sin(-0.35) * 0.208;
    for (let i = 0; i < 3; i++) {
      const sm = tracker.mat(new THREE.SpriteMaterial({
        map: steamTex,
        color: 0xf4f9ff,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(sm);
      sp.position.set(spoutWorldX, 0.22 + i * 0.07, spoutWorldZ);
      sp.scale.set(0.10, 0.15, 1);
      g.add(sp);
      steamWisps.push({ sprite: sp, mat: sm, phase: i * 2.1 });
    }

    g.scale.setScalar(1.02);
    g.update = (elapsed = 0) => {
      for (let i = 0; i < steamWisps.length; i++) {
        const sw = steamWisps[i];
        const cycle = ((elapsed * 0.32 + sw.phase) % 1.0);
        sw.sprite.position.y = 0.20 + cycle * 0.28;
        sw.sprite.position.x = spoutWorldX + Math.sin(elapsed * 1.8 + sw.phase) * 0.022;
        sw.sprite.position.z = spoutWorldZ + Math.cos(elapsed * 1.4 + sw.phase) * 0.016;
        sw.sprite.scale.set(0.065 + cycle * 0.095, 0.095 + cycle * 0.135, 1);
        sw.mat.opacity = Math.sin(cycle * Math.PI) * 0.24;
      }
    };
    return g;
  })();
  teaService.position.set(2.15, PATH_Y + 0.792, 1.92);
  teaService.rotation.y = 0.28;
  teaAreaGroup.add(teaService);

  // 3. 三把巴洛克白漆铸铁花园茶椅（配皇家蓝天鹅绒软垫与接触阴影，错落围在西/东/南三侧）
  function buildBaroqueGardenChair(x, z, ry) {
    const cg = new THREE.Group();
    cg.position.set(x, PATH_Y, z);
    cg.rotation.y = ry;

    const legGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.019, 0.44, 8));
    const chairFootGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.025, 0.022, 8));
    [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, whiteIronMat);
      leg.position.set(lx, 0.22, lz);
      const foot = new THREE.Mesh(chairFootGeo, goldMat);
      foot.position.set(lx, 0.011, lz);
      const lAO = makeSoftShadow(0.14, 0.14, 0.46, 0.0025, 'oval');
      lAO.position.set(lx, 0.0025, lz);
      cg.add(leg, foot, lAO);
    });
    const seatRing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.23, 0.038, 18)), whiteIronMat);
    seatRing.position.y = 0.45;
    seatRing.castShadow = true;
    const cushion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.215, 0.225, 0.042, 18)), royalBlueVelvetMat);
    cushion.position.y = 0.486;
    const cushionPiping = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.215, 0.008, 6, 18)), goldMat);
    cushionPiping.rotation.x = Math.PI * 0.5;
    cushionPiping.position.y = 0.502;

    const backOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.016, 8, 20)), whiteIronMat);
    backOuter.position.set(0, 0.76, -0.21);
    const backScroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.011, 6, 16)), goldMat);
    backScroll.position.set(0, 0.76, -0.21);
    [-0.17, 0.17].forEach((sx) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.36, 6)), whiteIronMat);
      post.position.set(sx, 0.62, -0.21);
      cg.add(post);
    });

    cg.add(
      seatRing,
      cushion,
      cushionPiping,
      backOuter,
      backScroll,
      makeSoftShadow(0.76, 0.76, 0.34, 0.006, 'oval')
    );
    return cg;
  }
  teaAreaGroup.add(buildBaroqueGardenChair(2.04, 1.06, 0.12));   // 北侧椅（贝阿特丽丝位，与蕾丝桌裙留足净空！）
  teaAreaGroup.add(buildBaroqueGardenChair(2.84, 1.70, -1.36));  // 东侧椅（R9 P1：按实机复核移至 (2.84, 1.70, ry=-1.36)，彻底清零边几穿模！）
  teaAreaGroup.add(buildBaroqueGardenChair(2.04, 2.74, Math.PI + 0.12)); // 南侧椅（爱丽丝位，净离桌裙与南路缘！）

  // 4. 配套欧式巴洛克四弯腿雕花雪瓷边几（R9 P1：缩至 tw=0.32, td=0.24 并移至 (3.48, 2.48)，与东椅/东玫瑰花钵净距 >= 0.25m！）
  const sideTable = new THREE.Group();
  sideTable.position.set(3.48, PATH_Y, 2.48);
  {
    // 圆角倒角优雅雪瓷桌面（ExtrudeGeometry，柔和弧角无生硬方块感）
    const topSh = new THREE.Shape();
    const tw = 0.32, td = 0.24, cr = 0.082;
    topSh.moveTo(-tw + cr, -td);
    topSh.lineTo(tw - cr, -td);
    topSh.quadraticCurveTo(tw, -td, tw, -td + cr);
    topSh.lineTo(tw, td - cr);
    topSh.quadraticCurveTo(tw, td, tw - cr, td);
    topSh.lineTo(-tw + cr, td);
    topSh.quadraticCurveTo(-tw, td, -tw, td - cr);
    topSh.lineTo(-tw, -td + cr);
    topSh.quadraticCurveTo(-tw, -td, -tw + cr, -td);
    const topGeo = tracker.geo(new THREE.ExtrudeGeometry(topSh, {
      depth: 0.034,
      bevelEnabled: true,
      bevelThickness: 0.011,
      bevelSize: 0.011,
      bevelSegments: 3,
      curveSegments: 10,
    }));
    topGeo.rotateX(Math.PI * 0.5);
    const stTop = new THREE.Mesh(topGeo, porcelainMat);
    stTop.position.y = 0.57;
    stTop.castShadow = true;
    stTop.receiveShadow = true;

    // 桌沿香槟淡金线脚裙边与下层置物托盘
    const stApron = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.26, 0.24, 0.048, 24)),
      whiteStoneMat
    );
    stApron.scale.set(1.14, 1, 0.84);
    stApron.position.y = 0.51;

    const stGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.264, 0.009, 8, 32)), goldMat);
    stGoldRing.rotation.x = Math.PI * 0.5;
    stGoldRing.scale.set(1.20, 0.88, 1);
    stGoldRing.position.y = 0.545;

    const lowerShelf = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.195, 0.195, 0.024, 24)),
      porcelainMat
    );
    lowerShelf.scale.set(1.18, 1, 0.86);
    lowerShelf.position.y = 0.18;
    const lowerGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.200, 0.0075, 6, 28)), goldMat);
    lowerGoldRim.rotation.x = Math.PI * 0.5;
    lowerGoldRim.scale.set(1.18, 0.86, 1);
    lowerGoldRim.position.y = 0.19;

    // 4 条巴洛克 S 形雕花弯腿（Cabriole Legs）+ 贴地平底鎏金脚套与单足接触 AO
    const sideFootGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.026, 0.024, 10));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const legCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.24, 0.52, sz * 0.17),
        new THREE.Vector3(sx * 0.27, 0.39, sz * 0.195),
        new THREE.Vector3(sx * 0.225, 0.22, sz * 0.16),
        new THREE.Vector3(sx * 0.255, 0.08, sz * 0.185),
        new THREE.Vector3(sx * 0.27, 0.014, sz * 0.20),
      ]);
      const leg = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legCurve, 14, 0.018, 8, false)), whiteIronMat);
      leg.castShadow = true;
      const foot = new THREE.Mesh(sideFootGeo, goldMat);
      foot.position.set(sx * 0.27, 0.012, sz * 0.20);
      const fAO = makeSoftShadow(0.15, 0.15, 0.44, 0.0025, 'oval');
      fAO.position.set(sx * 0.27, 0.0025, sz * 0.20);
      const kneeBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.021, 8, 6)), goldMat);
      kneeBoss.position.set(sx * 0.265, 0.45, sz * 0.185);
      sideTable.add(leg, foot, fAO, kneeBoss);
    });

    sideTable.add(
      stTop,
      stApron,
      stGoldRing,
      lowerShelf,
      lowerGoldRim,
      makeSoftShadow(0.86, 0.68, 0.36, 0.006, 'oval')
    );
  }
  teaAreaGroup.add(sideTable);

  const floraBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.68,
    seed: 29,
    withShadow: true,
  });
  floraBooks.position.set(3.44, PATH_Y + 0.586, 2.48);
  floraBooks.rotation.y = -0.32;
  teaAreaGroup.add(floraBooks);

  /* ==========================================================================
   * 【二】英雄道具景 2 · 花园写生画架组（R9：微调画架至 -1.68, 2.24、画凳至 -0.66, 2.36 留足清晰净距！）
   * ========================================================================== */
  const easelAreaGroup = new THREE.Group();
  easelAreaGroup.name = 'garden_easel_area';
  group.add(easelAreaGroup);

  const easelGroup = new THREE.Group();
  easelGroup.position.set(-1.68, PATH_Y, 2.24);
  easelGroup.rotation.y = 0.26;

  // 定制胡桃木三脚画架（双前斜腿 + 后撑腿 + 托画横梁 + 鎏金雕花卡扣）
  const frontLegGeo = tracker.geo(new THREE.BoxGeometry(0.052, 1.78, 0.048));
  [-0.36, 0.36].forEach((lx) => {
    const leg = new THREE.Mesh(frontLegGeo, walnutMat);
    leg.position.set(lx * 0.72, 0.86, 0.08);
    leg.rotation.z = lx > 0 ? 0.14 : -0.14;
    leg.rotation.x = -0.13;
    leg.castShadow = true;
    easelGroup.add(leg);
  });
  const backLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 1.72, 0.048)), walnutMat);
  backLeg.position.set(0, 0.805, -0.34);
  backLeg.rotation.x = 0.32;
  backLeg.castShadow = true;

  const midMast = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 1.50, 0.044)), honeyWoodMat);
  midMast.position.set(0, 1.08, -0.02);
  midMast.rotation.x = -0.13;

  const shelfBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.055, 0.115)), honeyWoodMat);
  shelfBar.position.set(0, 0.88, 0.14);
  shelfBar.rotation.x = -0.13;
  const shelfTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.20, 0.018, 0.022)), goldMat);
  shelfTrim.position.set(0, 0.905, 0.195);
  const topClamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 0.065, 0.095)), goldMat);
  topClamp.position.set(0, 1.75, -0.04);

  easelGroup.add(
    backLeg,
    midMast,
    shelfBar,
    shelfTrim,
    topClamp,
    makeSoftShadow(1.48, 1.28, 0.38, 0.006, 'oval')
  );

  // 独立精雕巴洛克雕金画框 + 显式绑定 worldTex.artTexture('easel_garden_watercolor') 高清 1:1 UV 水彩画布
  const easelBoard = new THREE.Group();
  easelBoard.position.set(0, 1.32, 0.07);
  easelBoard.rotation.x = -0.13;
  {
    const frameW = 1.08, frameH = 0.82, border = 0.064;
    const hw = frameW * 0.5, hh = frameH * 0.5;
    const iw = hw - border, ih = hh - border;

    // 巴洛克斜角雕金外框（中空开口，绝对零遮挡画布正面！）
    const fShape = new THREE.Shape();
    fShape.moveTo(-hw, -hh);
    fShape.lineTo(hw, -hh);
    fShape.lineTo(hw, hh);
    fShape.lineTo(-hw, hh);
    fShape.closePath();
    const fHole = new THREE.Path();
    fHole.moveTo(-iw, -ih);
    fHole.lineTo(iw, -ih);
    fHole.lineTo(iw, ih);
    fHole.lineTo(-iw, ih);
    fHole.closePath();
    fShape.holes.push(fHole);

    const frameMesh = new THREE.Mesh(
      tracker.geo(new THREE.ExtrudeGeometry(fShape, {
        depth: 0.042,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.016,
        bevelSegments: 2,
      })),
      goldMat
    );
    frameMesh.castShadow = true;

    // 胡桃木画板背衬
    const backBoard = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(frameW - 0.02, frameH - 0.02, 0.022)),
      walnutMat
    );
    backBoard.position.z = -0.012;

    // 四角精雕镀金花结与顶冠饰
    const rosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.022, 10));
    rosetteGeo.rotateX(Math.PI * 0.5);
    [[-hw + 0.036, -hh + 0.036], [hw - 0.036, -hh + 0.036], [-hw + 0.036, hh - 0.036], [hw - 0.036, hh - 0.036]].forEach(([rx, ry]) => {
      const rMesh = new THREE.Mesh(rosetteGeo, goldMat);
      rMesh.position.set(rx, ry, 0.056);
      easelBoard.add(rMesh);
    });

    // 显式绑定高清 GPT 水彩画 worldTex.artTexture('easel_garden_watercolor')，带柔和自发光保鲜与完整 [0..1] UV
    const rawEaselArt = safeGetTex(() => worldTex && typeof worldTex.artTexture === 'function' && worldTex.artTexture('easel_garden_watercolor'));
    const easelArtTex = (rawEaselArt && rawEaselArt.isTexture)
      ? rawEaselArt
      : ((rawEaselArt && rawEaselArt.map) || createGardenWatercolorTex(THREE, tracker));
    if (easelArtTex) {
      easelArtTex.wrapS = THREE.ClampToEdgeWrapping;
      easelArtTex.wrapT = THREE.ClampToEdgeWrapping;
      easelArtTex.repeat.set(1, 1);
      easelArtTex.offset.set(0, 0);
      if ('SRGBColorSpace' in THREE) easelArtTex.colorSpace = THREE.SRGBColorSpace;
      easelArtTex.needsUpdate = true;
    }

    const artCanvasGeo = tracker.geo(new THREE.PlaneGeometry(iw * 2.02, ih * 2.02));
    const artCanvasMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: easelArtTex,
      emissiveMap: easelArtTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.18,
      roughness: 0.65,
      metalness: 0.02,
    }));
    const artCanvas = new THREE.Mesh(artCanvasGeo, artCanvasMat);
    artCanvas.position.set(0, 0, 0.034);

    easelBoard.add(backBoard, frameMesh, artCanvas);
  }
  easelGroup.add(easelBoard);
  easelAreaGroup.add(easelGroup);

  // 精致欧式车床弯腿雕花雪瓷鎏金画凳（R9：移至 -0.66, 2.36 彻底脱离画架斜腿，升级象牙雪瓷+香槟金审美，比例雅致克制！）
  const paintStool = new THREE.Group();
  paintStool.position.set(-0.66, PATH_Y, 2.36);
  paintStool.rotation.y = -0.22;
  {
    // 车床曲线倒角象牙雪瓷坐座框 + 象牙白丝绒软垫与香槟金细滚边
    const seatFrameProfile = [
      new THREE.Vector2(0.002, 0.408),
      new THREE.Vector2(0.215, 0.408),
      new THREE.Vector2(0.238, 0.422),
      new THREE.Vector2(0.246, 0.446),
      new THREE.Vector2(0.234, 0.464),
      new THREE.Vector2(0.210, 0.464),
      new THREE.Vector2(0.002, 0.464),
    ];
    const stoolFrame = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(seatFrameProfile, 28)), porcelainMat);
    stoolFrame.castShadow = true;
    stoolFrame.receiveShadow = true;

    const stoolCushion = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.208, 0.218, 0.034, 24)),
      creamVelvetMat
    );
    stoolCushion.position.y = 0.474;
    stoolCushion.receiveShadow = true;

    const stoolGoldPiping = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.214, 0.008, 8, 28)), goldMat);
    stoolGoldPiping.rotation.x = Math.PI * 0.5;
    stoolGoldPiping.position.y = 0.468;

    // 4 条车床车旋葫芦形欧式雪瓷雕花腿 + 香槟金铜箍/脚套与下部交叉撑环
    const legLatheProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.020, 0.0),
      new THREE.Vector2(0.016, 0.04),
      new THREE.Vector2(0.024, 0.11),
      new THREE.Vector2(0.017, 0.17),
      new THREE.Vector2(0.026, 0.25),
      new THREE.Vector2(0.020, 0.34),
      new THREE.Vector2(0.028, 0.41),
      new THREE.Vector2(0.022, 0.43),
    ];
    const turnedLegGeo = tracker.geo(new THREE.LatheGeometry(legLatheProfile, 12));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const leg = new THREE.Mesh(turnedLegGeo, whiteIronMat);
      leg.position.set(Math.cos(a) * 0.155, 0.0, Math.sin(a) * 0.155);
      leg.rotation.z = Math.cos(a) * 0.07;
      leg.rotation.x = -Math.sin(a) * 0.07;
      leg.castShadow = true;
      // 腿顶淡金铜箍与底部护脚铜套
      const cuff = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.025, 0.005, 6, 12)), goldMat);
      cuff.rotation.x = Math.PI * 0.5;
      cuff.position.set(Math.cos(a) * 0.136, 0.39, Math.sin(a) * 0.136);
      const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.022, 0.032, 10)), goldMat);
      foot.position.set(Math.cos(a) * 0.156, 0.016, Math.sin(a) * 0.156);
      const sAO = makeSoftShadow(0.14, 0.14, 0.44, 0.0025, 'oval');
      sAO.position.set(Math.cos(a) * 0.156, 0.0025, Math.sin(a) * 0.156);
      paintStool.add(leg, cuff, foot, sAO);
    }

    // 下部车旋撑环与十字鎏金雕花撑架
    const stretcherRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.144, 0.011, 8, 24)), goldMat);
    stretcherRing.rotation.x = Math.PI * 0.5;
    stretcherRing.position.y = 0.15;
    const crossA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.28, 8)), whiteIronMat);
    crossA.rotation.z = Math.PI * 0.5;
    crossA.rotation.y = Math.PI * 0.25;
    crossA.position.y = 0.15;
    const crossB = crossA.clone();
    crossB.rotation.y = -Math.PI * 0.25;
    const centerFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.020, 10, 8)), goldMat);
    centerFinial.position.y = 0.156;

    paintStool.add(stoolFrame, stoolCushion, stoolGoldPiping, stretcherRing, crossA, crossB, centerFinial);
  }

  // R8 P0-3：椭圆手绘木调色盘（收敛至真实手握尺寸并移至左前象限，与右侧 3 只颜料罐与左后洗笔杯留足清晰间隙！）
  const paletteTex = createWatercolorPaletteTex(THREE, tracker);
  const paletteMesh = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.125, 0.125, 0.011, 28)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: paletteTex, color: 0xffffff, roughness: 0.54 }))
  );
  paletteMesh.scale.set(1.18, 1, 0.84);
  paletteMesh.position.set(-0.078, 0.497, 0.062);
  paletteMesh.rotation.y = 0.42;
  const paletteShadow = makeSoftShadow(0.32, 0.24, 0.22, 0.4922, 'oval');
  paletteShadow.position.set(-0.078, 0.4922, 0.062);
  paletteShadow.rotation.y = 0.42;
  paintStool.add(paletteShadow, paletteMesh);

  // R8 P0-3：3 只 LatheGeometry 收颈圆肩玻璃颜料罐（移至圆凳右/右后空白处，距调色盘边缘留白 >= 4.8cm 彻底零穿插！）
  const glassBottleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef8ff,
    roughness: 0.10,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.56,
  }));
  const pigmentSpecs = [
    { x: 0.118, z: -0.095, col: 0x1e40af },
    { x: 0.158, z: -0.022, col: 0xbe123c },
    { x: 0.132, z: 0.058,  col: 0xdcb45c },
  ];
  const bottleLatheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.000),
    new THREE.Vector2(0.022, 0.000),
    new THREE.Vector2(0.024, 0.006),
    new THREE.Vector2(0.024, 0.044),
    new THREE.Vector2(0.019, 0.054),
    new THREE.Vector2(0.013, 0.062),
    new THREE.Vector2(0.015, 0.068),
    new THREE.Vector2(0.012, 0.070),
  ], 18));
  const corkGeo = tracker.geo(new THREE.CylinderGeometry(0.0125, 0.010, 0.020, 12));
  const inkGeo = tracker.geo(new THREE.CylinderGeometry(0.019, 0.0195, 0.038, 16));
  pigmentSpecs.forEach((ps) => {
    const outer = new THREE.Mesh(bottleLatheGeo, glassBottleMat);
    outer.position.set(ps.x, 0.491, ps.z);
    const ink = new THREE.Mesh(inkGeo, tracker.mat(new THREE.MeshStandardMaterial({ color: ps.col, roughness: 0.32 })));
    ink.position.set(ps.x, 0.513, ps.z);
    const cork = new THREE.Mesh(corkGeo, honeyWoodMat);
    cork.position.set(ps.x, 0.566, ps.z);
    const bSh = makeSoftShadow(0.064, 0.064, 0.24, 0.4922, 'oval');
    bSh.position.set(ps.x, 0.4922, ps.z);
    paintStool.add(bSh, ink, outer, cork);
  });

  // R8 P0-3：带真实 5.5mm 杯壁厚度、圈足与 3cm 可见深内腔的 LatheGeometry 雪瓷洗笔杯 + 2 支带金属笔箍水彩细笔
  const rinseCupGroup = new THREE.Group();
  rinseCupGroup.name = 'paint_rinse_cup';
  rinseCupGroup.position.set(-0.052, 0.491, -0.128);
  const rinseCupProfile = [
    new THREE.Vector2(0.002, 0.000),
    new THREE.Vector2(0.034, 0.000),
    new THREE.Vector2(0.036, 0.005),
    new THREE.Vector2(0.033, 0.011), // 圈足收腰
    new THREE.Vector2(0.043, 0.046),
    new THREE.Vector2(0.0475, 0.092),
    new THREE.Vector2(0.0465, 0.098), // 圆润杯口外唇
    new THREE.Vector2(0.0425, 0.099), // 5.5mm 真实杯壁厚度顶沿
    new THREE.Vector2(0.0405, 0.093), // 内壁入口
    new THREE.Vector2(0.0365, 0.048), // 深入陶瓷内腔
    new THREE.Vector2(0.029, 0.015),
    new THREE.Vector2(0.002, 0.013),
  ];
  const rinseCup = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(rinseCupProfile, 28)), porcelainMat);
  rinseCup.castShadow = true;
  rinseCup.receiveShadow = true;
  const rinseGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.0445, 0.0024, 8, 28)), goldMat);
  rinseGoldRim.rotation.x = Math.PI * 0.5;
  rinseGoldRim.position.y = 0.098;
  // 内腔偏下泛蓝清澈洗笔水面（y=0.066，上方露出 3.2cm 真实釉面内壁深度！）
  const rinseWater = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.0375, 24)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      roughness: 0.10,
      metalness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.84,
    }))
  );
  rinseWater.rotation.x = -Math.PI * 0.5;
  rinseWater.position.y = 0.066;

  // 2 支带黄铜笔箍与柔锥毛尖的水彩细笔（准确斜倚于杯底与内壁口沿之间，零穿杯壁）
  const ferruleGeo = tracker.geo(new THREE.CylinderGeometry(0.0046, 0.0048, 0.026, 10));
  const bristleGeo = tracker.geo(new THREE.ConeGeometry(0.0044, 0.018, 10));
  const bristleMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e3a6e, roughness: 0.55 }));
  [
    { x: -0.004, z: 0.006, rx: 0.08, rz: 0.20, handleCol: walnutMat },
    { x: 0.006,  z: -0.005, rx: -0.07, rz: -0.17, handleCol: honeyWoodMat },
  ].forEach((bs) => {
    const bGrp = new THREE.Group();
    bGrp.position.set(bs.x, 0.015, bs.z);
    bGrp.rotation.set(bs.rx, 0, bs.rz);
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0032, 0.0048, 0.195, 8)), bs.handleCol);
    shaft.position.y = 0.125;
    const ferrule = new THREE.Mesh(ferruleGeo, goldMat);
    ferrule.position.y = 0.028;
    const tip = new THREE.Mesh(bristleGeo, bristleMat);
    tip.rotation.x = Math.PI;
    tip.position.y = 0.008;
    bGrp.add(shaft, ferrule, tip);
    rinseCupGroup.add(bGrp);
  });
  rinseCupGroup.add(rinseCup, rinseGoldRim, rinseWater, makeSoftShadow(0.11, 0.11, 0.28, 0.0012, 'oval'));

  paintStool.add(
    rinseCupGroup,
    makeSoftShadow(0.84, 0.84, 0.36, 0.006, 'oval')
  );
  easelAreaGroup.add(paintStool);

  /* ==========================================================================
   * 【三】英雄道具景 3 · 定制锻铜长嘴浇花壶、雪瓷花盆、喷泉漂浮花瓣与 4 盏车床花灯
   * ========================================================================== */

  /** 定制 LatheGeometry 欧式锻铜长嘴莲蓬浇花壶 */
  function buildCopperWateringCan(x, y, z, ry) {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    cg.rotation.y = ry;

    const canProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.155, 0.0),
      new THREE.Vector2(0.172, 0.07),
      new THREE.Vector2(0.152, 0.22),
      new THREE.Vector2(0.128, 0.32),
      new THREE.Vector2(0.138, 0.34),
      new THREE.Vector2(0.115, 0.34),
    ];
    const body = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(canProfile, 18)), copperMat);
    body.castShadow = true;

    const goldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.008, 6, 20)), goldMat);
    goldRing.rotation.x = Math.PI * 0.5;
    goldRing.position.y = 0.26;

    // 修长 S 弯长颈壶嘴 + 莲蓬洒水头
    const spoutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.14, 0.07, 0),
      new THREE.Vector3(0.28, 0.14, 0),
      new THREE.Vector3(0.42, 0.28, 0),
      new THREE.Vector3(0.49, 0.35, 0),
    ]);
    const spout = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spoutCurve, 14, 0.017, 8, false)), copperMat);
    const roseHead = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.052, 0.065, 12)), goldMat);
    roseHead.position.set(0.515, 0.375, 0);
    roseHead.rotation.z = 2.38;

    // 上弧提手 + 后把手
    const topHandleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.09, 0.32, 0),
      new THREE.Vector3(0.0, 0.48, 0),
      new THREE.Vector3(-0.14, 0.36, 0),
      new THREE.Vector3(-0.22, 0.18, 0),
      new THREE.Vector3(-0.15, 0.08, 0),
    ]);
    const handle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(topHandleCurve, 18, 0.012, 8, false)), copperMat);

    cg.add(
      body,
      goldRing,
      spout,
      roseHead,
      handle,
      makeSoftShadow(0.64, 0.50, 0.34, 0.006, 'oval')
    );
    return cg;
  }

  /** 定制 LatheGeometry 釉面雪瓷蓝金雕花盆（P0-1：湿润腐殖土丘+绒绿苔藓盖 + 3A 体积化绿叶内核与弧曲裙叶 + 圆润 3D 绣球花球/月季！） */
  function buildPorcelainRosePlanter(x, y, z, { style = 'frostBloom', scale = 1.0, seed = 61 } = {}) {
    const ug = new THREE.Group();
    ug.position.set(x, y, z);
    const pRng = makeSeededRng(seed * 251 + 19);

    // 圆润盆口厚度与内收瓷壁 + 宽稳雪瓷圆形底盘托座（严丝合缝贴地 y=0.000 零浮空）
    const saucerBase = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.204, 0.222, 0.026, 22)),
      whiteStoneMat
    );
    saucerBase.position.y = 0.013;
    saucerBase.receiveShadow = true;

    const urnProfile = [
      new THREE.Vector2(0.002, 0.018),
      new THREE.Vector2(0.188, 0.018),
      new THREE.Vector2(0.145, 0.08),
      new THREE.Vector2(0.112, 0.18),
      new THREE.Vector2(0.245, 0.34),
      new THREE.Vector2(0.268, 0.48),
      new THREE.Vector2(0.305, 0.54),
      new THREE.Vector2(0.286, 0.56),
      new THREE.Vector2(0.258, 0.552),
      new THREE.Vector2(0.242, 0.492),
    ];
    const urn = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(urnProfile, 22)), porcelainMat);
    urn.castShadow = true;

    // 1. 立体微隆湿润腐殖土丘 + 100% 覆土绒绿苔藓垫（彻底消除死黑平土面）
    const soilMound = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.248, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      planterSoilMat
    );
    soilMound.scale.set(1.0, 0.28, 1.0);
    soilMound.position.y = 0.495;
    soilMound.receiveShadow = true;

    const mossCap = new THREE.Mesh(planterMossGeo, planterMossMat);
    mossCap.position.y = 0.522;
    mossCap.rotation.y = pRng() * Math.PI * 2;
    mossCap.receiveShadow = true;

    const blueBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.256, 0.014, 8, 24)), royalBlueVelvetMat);
    blueBand.rotation.x = Math.PI * 0.5;
    blueBand.position.y = 0.42;

    const goldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.296, 0.011, 8, 24)), goldMat);
    goldRim.rotation.x = Math.PI * 0.5;
    goldRim.position.y = 0.545;

    // 2. R8 P0-2：缩容深林绿哑光暗核心 + 72 片高密度三层 3D 实体弧弯卵叶包覆（彻底告别光秃塑料球与棱球内核！）
    const shrubCrown = new THREE.Group();
    shrubCrown.position.y = 0.52;

    const planterDarkCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x245634,
      roughness: 0.94,
      metalness: 0.0,
    }));
    const planterCoreGeo = tracker.geo(new THREE.SphereGeometry(0.115, 10, 8));
    [
      [0, 0.14, 0, 1.18, 0.96, 1.18],
      [-0.09, 0.10, 0.07, 0.88, 0.78, 0.88],
      [0.09, 0.11, -0.06, 0.88, 0.78, 0.88],
    ].forEach(([cx, cy, cz, sx, sy, sz]) => {
      const cMesh = new THREE.Mesh(planterCoreGeo, planterDarkCoreMat);
      cMesh.position.set(cx, cy, cz);
      cMesh.scale.set(sx, sy, sz);
      shrubCrown.add(cMesh);
    });

    // 72 片高密三层 3D 弧弯卵形叶片（内层深绿 -> 中层常青 -> 外层暖嫩绿垂裙，完全包裹盆口且打破圆球感！）
    const leafCount = 72;
    const leafInst = new THREE.InstancedMesh(planterLeafGeo, planterLeafMat, leafCount);
    const lDum = new THREE.Object3D();
    const lCol = new THREE.Color();
    const innerLeafTints = [0x92ba8d, 0x82ad82];
    const midLeafTints = [0xbfe2b4, 0xcde9be];
    const outerLeafTints = [0xe4f7d8, 0xf2fce8];
    const golden = 2.399963229728653;
    for (let i = 0; i < leafCount; i++) {
      let rad, ly, tiltX, yawY, sc, tintList;
      if (i < 24) {
        // 环盆底裙宽阔外展叶（严密遮盖盆口与泥土）
        const a = (i / 24) * Math.PI * 2 + (pRng() - 0.5) * 0.24;
        rad = 0.17 + pRng() * 0.075;
        ly = 0.03 + pRng() * 0.065;
        tiltX = 1.12 + pRng() * 0.28;
        yawY = Math.atan2(Math.cos(a), Math.sin(a));
        sc = 1.06 + pRng() * 0.24;
        tintList = midLeafTints;
        lDum.position.set(Math.cos(a) * rad, ly, Math.sin(a) * rad);
      } else if (i < 48) {
        // 中层饱满立体叶冠
        const k = i - 24;
        const a = k * golden + (pRng() - 0.5) * 0.32;
        rad = 0.11 + pRng() * 0.09;
        ly = 0.10 + (k / 24) * 0.16 + (pRng() - 0.5) * 0.03;
        tiltX = 0.72 + pRng() * 0.36;
        yawY = Math.atan2(Math.cos(a), Math.sin(a));
        sc = 0.96 + pRng() * 0.24;
        tintList = i % 3 === 0 ? innerLeafTints : midLeafTints;
        lDum.position.set(Math.cos(a) * rad, ly, Math.sin(a) * rad);
      } else {
        // 外层受光蓬松新叶与花间衬叶
        const k = i - 48;
        const a = k * golden + 0.8 + (pRng() - 0.5) * 0.35;
        rad = 0.07 + pRng() * 0.12;
        ly = 0.18 + (k / 24) * 0.14 + (pRng() - 0.5) * 0.03;
        tiltX = 0.45 + pRng() * 0.42;
        yawY = Math.atan2(Math.cos(a), Math.sin(a));
        sc = 0.84 + pRng() * 0.24;
        tintList = outerLeafTints;
        lDum.position.set(Math.cos(a) * rad, ly, Math.sin(a) * rad);
      }
      lDum.rotation.set(tiltX, yawY, (pRng() - 0.5) * 0.34);
      lDum.scale.setScalar(sc);
      lDum.updateMatrix();
      leafInst.setMatrixAt(i, lDum.matrix);
      lCol.setHex(tintList[i % tintList.length]);
      leafInst.setColorAt(i, lCol);
    }
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    shrubCrown.add(leafInst);

    // 3. 饱满立体花冠：绣球采用 9 团圆润 4 瓣碗状半球花球（冰粉蓝/淡薰衣草/象牙白）；月季采用 14 朵多层弧曲玫瑰
    const isHydrangea = style === 'frostBloom';
    if (isHydrangea) {
      const hydrangeaCols = [0xa2d0ff, 0xc2dfff, 0xc8baff, 0xf2f8ff, 0x92c4fc, 0xd8ccff, 0xe8f3ff, 0xadd6ff, 0xf7fbff];
      const domeSpots = [
        // 顶冠主球 + 5 团中层环抱花球 + 3 团外缘丰润肩球
        { x: 0.00, y: 0.37, z: 0.00, sc: 1.24, tilt: 0.08, yaw: 0.2 },
        { x: 0.16, y: 0.29, z: 0.09, sc: 1.08, tilt: 0.42, yaw: 1.0 },
        { x: -0.15, y: 0.30, z: 0.11, sc: 1.10, tilt: 0.44, yaw: -0.9 },
        { x: 0.02, y: 0.28, z: -0.17, sc: 1.06, tilt: 0.46, yaw: 3.0 },
        { x: -0.17, y: 0.26, z: -0.11, sc: 1.02, tilt: 0.52, yaw: -2.2 },
        { x: 0.17, y: 0.26, z: -0.10, sc: 1.04, tilt: 0.50, yaw: 2.1 },
        { x: 0.00, y: 0.22, z: 0.21, sc: 0.96, tilt: 0.64, yaw: 0.0 },
        { x: -0.22, y: 0.19, z: 0.02, sc: 0.94, tilt: 0.68, yaw: -1.5 },
        { x: 0.22, y: 0.19, z: 0.01, sc: 0.94, tilt: 0.66, yaw: 1.5 },
      ];
      const domeInst = new THREE.InstancedMesh(hydrangeaDomeGeo, hydrangeaFloretMat, domeSpots.length);
      for (let i = 0; i < domeSpots.length; i++) {
        const sp = domeSpots[i];
        const jx = (pRng() - 0.5) * 0.024;
        const jy = (pRng() - 0.5) * 0.018;
        const jz = (pRng() - 0.5) * 0.024;
        lDum.position.set(sp.x + jx, sp.y + jy, sp.z + jz);
        lDum.rotation.set(sp.tilt + (pRng() - 0.5) * 0.14, sp.yaw + pRng() * 0.8, (pRng() - 0.5) * 0.16);
        lDum.scale.setScalar(sp.sc * (0.95 + pRng() * 0.12));
        lDum.updateMatrix();
        domeInst.setMatrixAt(i, lDum.matrix);
        lCol.setHex(hydrangeaCols[(i + seed) % hydrangeaCols.length]);
        domeInst.setColorAt(i, lCol);
      }
      domeInst.instanceMatrix.needsUpdate = true;
      if (domeInst.instanceColor) domeInst.instanceColor.needsUpdate = true;
      shrubCrown.add(domeInst);
    } else {
      const rosePalette = [0xd9264e, 0xf27d95, 0xfff5f0, 0xe6486e, 0xffdde6, 0xfff8f4];
      const roseCount = 14;
      const roseInst = new THREE.InstancedMesh(planterRoseGeo, planterRoseMat, roseCount);
      for (let i = 0; i < roseCount; i++) {
        const frac = (i + 0.5) / roseCount;
        const phi = Math.acos(1 - 1.12 * frac);
        const theta = i * golden + 0.6 + pRng() * 0.35;
        const rad = 0.22 + pRng() * 0.075;
        const fx = Math.sin(phi) * Math.cos(theta) * rad;
        const fy = 0.21 + Math.cos(phi) * rad * 0.84;
        const fz = Math.sin(phi) * Math.sin(theta) * rad;
        lDum.position.set(fx, fy, fz);
        lDum.rotation.set(phi * 0.66, theta, (pRng() - 0.5) * 0.35);
        lDum.scale.setScalar(1.12 + pRng() * 0.34);
        lDum.updateMatrix();
        roseInst.setMatrixAt(i, lDum.matrix);
        lCol.setHex(rosePalette[i % rosePalette.length]);
        roseInst.setColorAt(i, lCol);
      }
      roseInst.instanceMatrix.needsUpdate = true;
      if (roseInst.instanceColor) roseInst.instanceColor.needsUpdate = true;
      shrubCrown.add(roseInst);
    }

    ug.add(
      saucerBase,
      urn,
      soilMound,
      mossCap,
      blueBand,
      goldRim,
      shrubCrown,
      makeSoftShadow(0.56, 0.56, 0.50, 0.0025, 'oval'),
      makeSoftShadow(0.90, 0.90, 0.34, 0.0055, 'oval')
    );
    if (scale !== 1.0) ug.scale.setScalar(scale);
    foliageItems.push({
      update(elapsed, env) {
        const w = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.28;
        shrubCrown.rotation.z = Math.sin(elapsed * 1.55 + seed) * (0.012 + w * 0.020);
        shrubCrown.rotation.x = Math.cos(elapsed * 1.25 + seed) * (0.008 + w * 0.014);
      },
    });
    return ug;
  }

  // A. R4+R9：东侧凉亭南前沿开阔石板坪园艺器物组（彻底移出喷泉范围，全面重铸为枫丹皇家雪瓷鎏金园艺花篮提箱！）
  const eastWateringCan = buildCopperWateringCan(7.62, PATH_Y, 0.38, -0.52);
  eastWateringCan.scale.setScalar(0.84);
  eastWateringCan.name = 'garden_east_watering_can';
  const eastRosePlanter = buildPorcelainRosePlanter(6.32, PATH_Y, -0.48, { style: 'frostBloom', scale: 0.90, seed: 61 });
  eastRosePlanter.name = 'garden_east_rose_planter';
  group.add(eastWateringCan, eastRosePlanter);

  // R9 3A 重铸：枫丹皇家「雪瓷象牙漆木 × 皇家蓝珐琅 × 香槟金镂空菱格雕花园艺提篮箱」（彻底取代旧版粗糙棕色木条箱！）
  const gardenCrate = new THREE.Group();
  gardenCrate.name = 'garden_east_crate';
  gardenCrate.position.set(6.88, PATH_Y, 0.24);
  gardenCrate.rotation.y = 0.30;
  {
    const caddyIvoryMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f7fc,
      roughness: 0.34,
      metalness: 0.08,
    }));
    const caddyEnamelMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e4bb8,
      roughness: 0.32,
      metalness: 0.24,
    }));
    const caddyCeladonMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xd9eef4,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    }));
    const crateSoilMat = planterSoilMat;
    rainWetMats.push(caddyIvoryMat, caddyEnamelMat);

    // 1. 4 只车削香槟金球足（Bun Feet）+ 倒角雪瓷底托框与下沉内底板（抬离地坪 0.032m，轻盈优雅零笨重！）
    const bunFootGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.000),
      new THREE.Vector2(0.022, 0.000),
      new THREE.Vector2(0.030, 0.012),
      new THREE.Vector2(0.028, 0.024),
      new THREE.Vector2(0.018, 0.034),
    ], 14));
    const cornerPostGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.020, 0.032),
      new THREE.Vector2(0.024, 0.045),
      new THREE.Vector2(0.021, 0.242),
      new THREE.Vector2(0.026, 0.258),
      new THREE.Vector2(0.020, 0.272),
    ], 14));
    const acornFinialGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.000),
      new THREE.Vector2(0.020, 0.004),
      new THREE.Vector2(0.022, 0.018),
      new THREE.Vector2(0.014, 0.034),
      new THREE.Vector2(0.002, 0.044),
    ], 12));
    [[-0.252, -0.168], [0.252, -0.168], [-0.252, 0.168], [0.252, 0.168]].forEach(([px, pz]) => {
      const foot = new THREE.Mesh(bunFootGeo, goldMat);
      foot.position.set(px, 0, pz);
      const post = new THREE.Mesh(cornerPostGeo, caddyIvoryMat);
      post.position.set(px, 0, pz);
      post.castShadow = true;
      const fin = new THREE.Mesh(acornFinialGeo, goldMat);
      fin.position.set(px, 0.270, pz);
      gardenCrate.add(foot, post, fin);
    });

    // 倒角底托与上沿线脚框（Extrude/分层线脚）+ 下沉雪瓷内底板 y=0.052
    const basePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.548, 0.026, 0.380)), caddyIvoryMat);
    basePlinth.position.y = 0.045;
    basePlinth.receiveShadow = true;
    const baseGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.556, 0.010, 0.388)), goldMat);
    baseGoldTrim.position.y = 0.034;
    const innerFloor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.490, 0.014, 0.320)), whiteStoneMat);
    innerFloor.position.y = 0.056;
    gardenCrate.add(basePlinth, baseGoldTrim, innerFloor);

    // 2. 四周皇家蓝珐琅凹框栏板 + 香槟金雕花边框与镂空菱格细丝（长边/短边精致通透！）
    const longTopRailGeo = tracker.geo(new THREE.BoxGeometry(0.516, 0.028, 0.026));
    const longPanelGeo = tracker.geo(new THREE.BoxGeometry(0.476, 0.154, 0.012));
    const longGoldLineGeo = tracker.geo(new THREE.BoxGeometry(0.494, 0.008, 0.030));
    const shortTopRailGeo = tracker.geo(new THREE.BoxGeometry(0.026, 0.028, 0.348));
    const shortPanelGeo = tracker.geo(new THREE.BoxGeometry(0.012, 0.154, 0.308));
    const shortGoldLineGeo = tracker.geo(new THREE.BoxGeometry(0.030, 0.008, 0.326));
    const latticeBarGeo = tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.18, 6));
    const latticeGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.014, 0));

    [-0.168, 0.168].forEach((sz) => {
      const topR = new THREE.Mesh(longTopRailGeo, caddyIvoryMat);
      topR.position.set(0, 0.248, sz);
      topR.castShadow = true;
      const topG = new THREE.Mesh(longGoldLineGeo, goldMat);
      topG.position.set(0, 0.264, sz);
      const botG = new THREE.Mesh(longGoldLineGeo, goldMat);
      botG.position.set(0, 0.068, sz);
      const pan = new THREE.Mesh(longPanelGeo, caddyEnamelMat);
      pan.position.set(0, 0.156, sz);
      gardenCrate.add(topR, topG, botG, pan);
      // 3 组香槟金交叉菱格与中心菱形星徽
      [-0.145, 0, 0.145].forEach((lx) => {
        const d1 = new THREE.Mesh(latticeBarGeo, goldMat);
        d1.position.set(lx, 0.156, sz + Math.sign(sz) * 0.009);
        d1.rotation.z = 0.62;
        const d2 = new THREE.Mesh(latticeBarGeo, goldMat);
        d2.position.set(lx, 0.156, sz + Math.sign(sz) * 0.009);
        d2.rotation.z = -0.62;
        const gem = new THREE.Mesh(latticeGemGeo, goldMat);
        gem.scale.set(1.0, 1.0, 0.45);
        gem.position.set(lx, 0.156, sz + Math.sign(sz) * 0.013);
        gardenCrate.add(d1, d2, gem);
      });
    });

    [-0.252, 0.252].forEach((sx) => {
      const topR = new THREE.Mesh(shortTopRailGeo, caddyIvoryMat);
      topR.position.set(sx, 0.248, 0);
      topR.castShadow = true;
      const topG = new THREE.Mesh(shortGoldLineGeo, goldMat);
      topG.position.set(sx, 0.264, 0);
      const botG = new THREE.Mesh(shortGoldLineGeo, goldMat);
      botG.position.set(sx, 0.068, 0);
      const pan = new THREE.Mesh(shortPanelGeo, caddyEnamelMat);
      pan.position.set(sx, 0.156, 0);
      gardenCrate.add(topR, topG, botG, pan);
      [-0.075, 0.075].forEach((lz) => {
        const d1 = new THREE.Mesh(latticeBarGeo, goldMat);
        d1.position.set(sx + Math.sign(sx) * 0.009, 0.156, lz);
        d1.rotation.x = 0.62;
        const d2 = new THREE.Mesh(latticeBarGeo, goldMat);
        d2.position.set(sx + Math.sign(sx) * 0.009, 0.156, lz);
        d2.rotation.x = -0.62;
        gardenCrate.add(d1, d2);
      });
    });

    // 3. 两侧上缘优雅弧形香槟金提柄 + 雪瓷车削握套
    const handleCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, 0.016, 10));
    const handleGripGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, 0.092, 12));
    handleGripGeo.rotateX(Math.PI * 0.5);
    [-1, 1].forEach((side) => {
      const hx = side * 0.252;
      const handleCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(hx, 0.260, -0.078),
        new THREE.Vector3(hx + side * 0.018, 0.312, -0.052),
        new THREE.Vector3(hx + side * 0.024, 0.330, 0),
        new THREE.Vector3(hx + side * 0.018, 0.312, 0.052),
        new THREE.Vector3(hx, 0.260, 0.078),
      ]);
      const handleMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(handleCurve, 16, 0.0085, 8, false)),
        goldMat
      );
      handleMesh.castShadow = true;
      const grip = new THREE.Mesh(handleGripGeo, caddyIvoryMat);
      grip.position.set(hx + side * 0.024, 0.330, 0);
      gardenCrate.add(handleMesh, grip);
      [-0.078, 0.078].forEach((hz) => {
        const col = new THREE.Mesh(handleCollarGeo, goldMat);
        col.position.set(hx, 0.264, hz);
        gardenCrate.add(col);
      });
    });

    // 4. 箱内凹槽实装 2 只釉面雪瓷/冰青描金育苗钵（含丰盈嫩叶与粉白小玫瑰蕾）+ 丝带麻绳卷 + 锻钢鎏金修枝剪（稳落于 y=0.063！）
    const finePotProfile = [
      new THREE.Vector2(0.002, 0.000),
      new THREE.Vector2(0.056, 0.000),
      new THREE.Vector2(0.078, 0.130),
      new THREE.Vector2(0.088, 0.136),
      new THREE.Vector2(0.090, 0.162),
      new THREE.Vector2(0.076, 0.164),
      new THREE.Vector2(0.068, 0.128),
      new THREE.Vector2(0.048, 0.028),
      new THREE.Vector2(0.002, 0.028),
    ];
    const finePotGeo = tracker.geo(new THREE.LatheGeometry(finePotProfile, 20));
    const potGoldRingGeo = tracker.geo(new THREE.TorusGeometry(0.088, 0.0045, 6, 20));
    potGoldRingGeo.rotateX(Math.PI * 0.5);
    const sproutLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x458e52, roughness: 0.56, side: THREE.DoubleSide }));
    const miniRoseBudMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7b2c4, roughness: 0.42 }));

    // 育苗钵 1（雪瓷描金 + 丰盈月季幼苗）
    const pot1Group = new THREE.Group();
    pot1Group.position.set(-0.138, 0.063, -0.010);
    const pot1Mesh = new THREE.Mesh(finePotGeo, porcelainMat);
    pot1Mesh.castShadow = true;
    const pot1Rim = new THREE.Mesh(potGoldRingGeo, goldMat);
    pot1Rim.position.y = 0.156;
    const pot1Soil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.062, 0.020, 14)), crateSoilMat);
    pot1Soil.position.y = 0.136;
    const sproutStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.005, 0.082, 6)), sproutLeafMat);
    sproutStem.position.y = 0.175;
    for (let li = 0; li < 5; li++) {
      const la = (li / 5) * Math.PI * 2 + 0.25;
      const lf = new THREE.Mesh(planterLeafGeo, sproutLeafMat);
      lf.position.set(Math.cos(la) * 0.018, 0.175 + (li % 2) * 0.022, Math.sin(la) * 0.018);
      lf.rotation.set(0.68, la, 0.15);
      lf.scale.setScalar(0.46);
      pot1Group.add(lf);
    }
    const miniBud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 10, 8)), miniRoseBudMat);
    miniBud.position.set(0, 0.228, 0);
    pot1Group.add(pot1Mesh, pot1Rim, pot1Soil, sproutStem, miniBud);
    gardenCrate.add(pot1Group);

    // 育苗钵 2（冰青釉瓷描金 + 盛放霜蓝小花簇）
    const pot2Group = new THREE.Group();
    pot2Group.position.set(0.022, 0.063, -0.020);
    pot2Group.scale.setScalar(0.92);
    const pot2Mesh = new THREE.Mesh(finePotGeo, caddyCeladonMat);
    pot2Mesh.castShadow = true;
    const pot2Rim = new THREE.Mesh(potGoldRingGeo, goldMat);
    pot2Rim.position.y = 0.156;
    const pot2Soil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.062, 0.020, 14)), crateSoilMat);
    pot2Soil.position.y = 0.136;
    for (let li = 0; li < 4; li++) {
      const la = (li / 4) * Math.PI * 2 + 0.6;
      const lf = new THREE.Mesh(planterLeafGeo, sproutLeafMat);
      lf.position.set(Math.cos(la) * 0.020, 0.172, Math.sin(la) * 0.020);
      lf.rotation.set(0.75, la, -0.12);
      lf.scale.setScalar(0.42);
      pot2Group.add(lf);
    }
    const frostBud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.026, 10, 8)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0xbfe2ff, roughness: 0.36 })));
    frostBud.position.set(0, 0.215, 0);
    pot2Group.add(pot2Mesh, pot2Rim, pot2Soil, frostBud);
    gardenCrate.add(pot2Group);

    // 冰蓝丝带与园艺线轴（稳落箱内前右角）
    const twineSpool = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.064, 14)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.42 })));
    twineSpool.position.set(0.148, 0.095, -0.068);
    const spoolCapT = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.038, 0.008, 14)), goldMat);
    spoolCapT.position.set(0.148, 0.128, -0.068);
    gardenCrate.add(twineSpool, spoolCapT);

    // 欧式锻钢香槟金柄修枝剪（实装放于箱内右侧前凹槽）
    const shears = new THREE.Group();
    shears.position.set(0.145, 0.078, 0.052);
    shears.rotation.set(0.10, -0.58, 0.12);
    const shearPivot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.016, 10)), goldMat);
    shears.add(shearPivot);
    [-1, 1].forEach((side) => {
      const blade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.092, 0.007, 0.016)), forgedIronMat);
      blade.position.set(0.042, side * 0.0035, side * 0.010);
      blade.rotation.y = -side * 0.24;
      const gripCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, side * 0.0035, side * 0.005),
        new THREE.Vector3(-0.048, side * 0.0035, side * 0.022),
        new THREE.Vector3(-0.105, side * 0.0035, side * 0.028),
      ]);
      const grip = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(gripCurve, 10, 0.008, 6, false)), goldMat);
      shears.add(blade, grip);
    });
    gardenCrate.add(shears);
  }
  gardenCrate.add(makeSoftShadow(0.76, 0.56, 0.32, 0.006, 'oval'));
  group.add(gardenCrate);

  // 茶案与画架旁各添一只饱满绣球/月季雪瓷花盆（R9 P1：东盆移至 4.35, 2.52 确保与边几 3D 净距 >=0.26m；西盆移至 -3.04, 2.46 净离画架弯脖灯！）
  group.add(buildPorcelainRosePlanter(4.35, PATH_Y, 2.52, { style: 'rose', scale: 0.80, seed: 73 }));
  group.add(buildPorcelainRosePlanter(-3.04, PATH_Y, 2.46, { style: 'frostBloom', scale: 0.84, seed: 83 }));

  // B. 东侧霜玫瑰白石花钵园艺角（x = 12.35, z = 2.28，R9：升级 3 级倒角凹框雕花石座 + 香槟金腰线，水壶外移至 11.30 零穿模！）
  const eastRoseCorner = new THREE.Group();
  eastRoseCorner.name = 'garden_east_frost_rose_corner';
  group.add(eastRoseCorner);

  const frostUrnBaseStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.10, 0.86)), porcelainMat);
  frostUrnBaseStep.position.set(12.35, PATH_Y + 0.05, 2.28);
  frostUrnBaseStep.receiveShadow = true;
  const frostUrnPedestal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.70, 0.32, 0.70)), whiteStoneMat);
  frostUrnPedestal.position.set(12.35, PATH_Y + 0.26, 2.28);
  frostUrnPedestal.castShadow = true;
  frostUrnPedestal.receiveShadow = true;
  const frostUrnPanelX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.22, 0.72)), porcelainMat);
  frostUrnPanelX.position.set(12.35, PATH_Y + 0.26, 2.28);
  const frostUrnPanelZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.22, 0.46)), porcelainMat);
  frostUrnPanelZ.position.set(12.35, PATH_Y + 0.26, 2.28);
  const frostUrnGoldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.022, 0.76)), goldMat);
  frostUrnGoldBand.position.set(12.35, PATH_Y + 0.425, 2.28);
  const frostUrnCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.06, 0.84)), porcelainMat);
  frostUrnCap.position.set(12.35, PATH_Y + 0.46, 2.28);
  const frostUrnShadow = makeSoftShadow(1.24, 1.24, 0.34, PATH_Y + 0.006, 'oval');
  frostUrnShadow.position.set(12.35, PATH_Y + 0.006, 2.28);
  eastRoseCorner.add(frostUrnBaseStep, frostUrnPedestal, frostUrnPanelX, frostUrnPanelZ, frostUrnGoldBand, frostUrnCap, frostUrnShadow);

  const heroFrostUrn = buildPorcelainRosePlanter(12.35, PATH_Y + 0.49, 2.28, {
    style: 'frostBloom',
    scale: 1.12,
    seed: 97,
  });
  eastRoseCorner.add(heroFrostUrn);
  const eastCornerWateringCan = buildCopperWateringCan(11.28, PATH_Y, 2.36, 0.55);
  eastCornerWateringCan.scale.setScalar(0.84);
  eastRoseCorner.add(eastCornerWateringCan);

  // C. 白石喷泉池面 28 片缓缓绕流旋转的漂浮雪白/绯红花瓣（InstancedMesh，零每帧 GC）
  const floatPetalCount = 28;
  const floatPetalGeo = tracker.geo(new THREE.PlaneGeometry(0.16, 0.14, 2, 2));
  floatPetalGeo.rotateX(-Math.PI * 0.5);
  const fpPos = floatPetalGeo.attributes.position;
  for (let i = 0; i < fpPos.count; i++) {
    const fx = fpPos.getX(i);
    fpPos.setY(i, fx * fx * 1.1);
  }
  fpPos.needsUpdate = true;
  floatPetalGeo.computeVertexNormals();

  const petalSpriteTex = safeGetTex(() => worldTex && typeof worldTex.leafSprite === 'function' && worldTex.leafSprite('petal'));
  const floatPetalMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: petalSpriteTex,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.25,
    roughness: 0.48,
    side: THREE.DoubleSide,
  }));
  const floatPetalInst = new THREE.InstancedMesh(floatPetalGeo, floatPetalMat, floatPetalCount);
  const floatPetalData = [];
  const fpColors = [0xf8fbff, 0xfff1f2, 0xe11d48, 0xdbeafe, 0xfda4af];
  const initCol = new THREE.Color();
  for (let i = 0; i < floatPetalCount; i++) {
    const rad = 1.48 + rng() * 1.32;
    const ang = (i / floatPetalCount) * Math.PI * 2 + rng() * 0.35;
    floatPetalData.push({
      rad,
      ang,
      speed: (0.14 + rng() * 0.14) * (i % 3 === 0 ? -0.75 : 1.0),
      bobPhase: rng() * Math.PI * 2,
      sc: 0.85 + rng() * 0.55,
      spin: rng() * Math.PI * 2,
    });
    initCol.setHex(fpColors[i % fpColors.length]);
    floatPetalInst.setColorAt(i, initCol);
  }
  if (floatPetalInst.instanceColor) floatPetalInst.instanceColor.needsUpdate = true;
  floatPetalInst.position.set(0, 0.678, -4.2);
  group.add(floatPetalInst);

  // D. 4 盏车床雕花深青铁艺花灯（W2 3A：新增暖金双层体积光晕 + 内外双环地面暖金光池 + 接地核心 AO，零穿模！）
  const glowDiscTex = safeGetTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());
  const warmAuraTex = (() => {
    const sz = 128;
    const c = makeSafeCanvas(sz, sz);
    if (!c) return glowDiscTex;
    const ctx = c.getContext('2d');
    if (!ctx) return glowDiscTex;
    const cx = sz * 0.5;
    const gr = ctx.createRadialGradient(cx, cx, 2, cx, cx, cx);
    gr.addColorStop(0.0, 'rgba(255, 224, 146, 0.94)');
    gr.addColorStop(0.24, 'rgba(255, 207, 112, 0.68)');
    gr.addColorStop(0.58, 'rgba(255, 174, 70, 0.26)');
    gr.addColorStop(1.0, 'rgba(255, 150, 48, 0.0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, sz, sz);
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  })();
  const lanternSpecs = [
    { x: 5.62,  z: 2.52,  style: 'curved',   height: 2.68, ry: Math.PI * 0.86, tag: 'tea' },
    { x: -4.32, z: 2.52,  style: 'curved',   height: 2.68, ry: -0.16,          tag: 'easel' },
    { x: 12.25, z: -1.05, style: 'standing', height: 3.05, ry: 0.0,            tag: 'plaza' },
    { x: 13.85, z: 2.38,  style: 'curved',   height: 2.72, ry: Math.PI * 0.82, tag: 'rose' },
  ];

  const lanternPlinthBotGeo = tracker.geo(new THREE.CylinderGeometry(0.36, 0.42, 0.14, 8));
  const lanternPlinthTopGeo = tracker.geo(new THREE.CylinderGeometry(0.28, 0.34, 0.10, 8));
  const lanternPlinthGoldGeo = tracker.geo(new THREE.TorusGeometry(0.29, 0.012, 8, 16));
  lanternPlinthGoldGeo.rotateX(Math.PI * 0.5);

  const carvedLanterns = [];
  const poolCoreGeo = tracker.geo(new THREE.CircleGeometry(0.98, 24));
  poolCoreGeo.rotateX(-Math.PI * 0.5);
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.88, 28));
  poolGeo.rotateX(-Math.PI * 0.5);

  lanternSpecs.forEach((spec, idx) => {
    const holder = new THREE.Group();
    holder.name = `garden_lantern_${spec.tag}`;
    holder.position.set(spec.x, PATH_Y, spec.z);

    // 完整贴地双层雪瓷八角石基座 + 双层接地接触 AO（稳落于石径 PATH_Y，杜绝灯柱悬空！）
    const pBot = new THREE.Mesh(lanternPlinthBotGeo, whiteStoneMat);
    pBot.position.y = 0.07;
    pBot.receiveShadow = true;
    const pTop = new THREE.Mesh(lanternPlinthTopGeo, porcelainMat);
    pTop.position.y = 0.19;
    pTop.receiveShadow = true;
    const pGold = new THREE.Mesh(lanternPlinthGoldGeo, goldMat);
    pGold.position.y = 0.24;
    holder.add(
      pBot,
      pTop,
      pGold,
      makeSoftShadow(0.94, 0.94, 0.48, 0.003, 'oval'),
      makeSoftShadow(1.36, 1.36, 0.30, 0.0055, 'oval')
    );

    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xffcf70,
      glassColor: 0xffd888,
      ironColor: 0x24344c,
      goldTrim: true,
      withLight: false,
      withShadow: false,
      scale: 1.0,
    });
    post.position.y = 0.23;
    post.rotation.y = spec.ry;
    holder.add(post);

    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.68 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.68 : 0;
    const headY = spec.style === 'curved' ? (0.23 + spec.height - 0.34) : (0.23 + spec.height + 0.38);

    // 柔和暖琥珀金(#FFCF70)外层体积光晕（晴天柔和清晰，雨天自动提升 1.5×）
    const auraMat = tracker.mat(new THREE.SpriteMaterial({
      map: warmAuraTex || null,
      color: 0xffcf70,
      transparent: true,
      opacity: 0.30,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const auraSprite = new THREE.Sprite(auraMat);
    auraSprite.position.set(ox, headY, oz);
    auraSprite.scale.set(2.05, 2.05, 1);
    auraSprite.renderOrder = 5;
    holder.add(auraSprite);
    group.add(holder);

    // 双环暖琥珀金地面光池（稳落 y=0.047 石径顶面，晴天可见不过曝、雨天自动提升 1.5×）
    const poolCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: warmAuraTex || glowDiscTex,
      color: 0xffcf70,
      transparent: true,
      opacity: 0.19,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const poolCore = new THREE.Mesh(poolCoreGeo, poolCoreMat);
    poolCore.position.set(spec.x + ox, 0.0474, spec.z + oz);
    poolCore.renderOrder = 3;

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: warmAuraTex || glowDiscTex,
      color: 0xffba48,
      transparent: true,
      opacity: 0.14,
      blending: THREE.NormalBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.set(spec.x + ox, 0.0468, spec.z + oz);
    pool.renderOrder = 2;
    group.add(pool, poolCore);

    carvedLanterns.push({ post, auraMat, poolCoreMat, poolMat, phase: idx * 1.55, tag: spec.tag });
  });

  /* ==========================================================================
   * 【四】R6 地面自然散落微细节（H.createGroundScatterCluster）
   * 散落白/红玫瑰花瓣、晨霜微雪粒、路缘碎石与画架旁风吹水彩速写页
   * ========================================================================== */
  const scatterSpecs = [
    // 白/绯红玫瑰落瓣：散落在茶案、画架、喷泉南缘与东侧霜玫瑰角
    { x: 2.25,  z: 1.82,  opts: { type: 'petals', count: 24, width: 3.0, depth: 1.5, scale: 1.0, y: PATH_Y + 0.010, seed: 101 } },
    { x: -1.48, z: 1.90,  opts: { type: 'petals', count: 20, radius: 1.65, scale: 0.96, y: PATH_Y + 0.010, seed: 107 } },
    { x: 0.15,  z: -0.75, opts: { type: 'petals', count: 22, width: 4.8, depth: 1.5, scale: 0.98, y: PLAZA_Y + 0.010, seed: 113 } },
    { x: 12.25, z: 1.88,  opts: { type: 'petals', count: 20, radius: 1.85, scale: 0.98, y: PATH_Y + 0.010, seed: 127 } },
    // 沿南北雪瓷路缘石缝隙的小碎鹅卵石
    { x: -11.5, z: 3.04,  opts: { type: 'pebbles', count: 24, width: 12.0, depth: 0.42, scale: 0.72, color: 0x8b9ab0, seed: 301 } },
    { x: 9.8,   z: 3.04,  opts: { type: 'pebbles', count: 24, width: 12.0, depth: 0.42, scale: 0.72, color: 0x8b9ab0, seed: 307 } },
  ];

  scatterSpecs.forEach((sc) => {
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  });

  // R8 P0-3：画架旁地面 2 张精雕水彩速写草稿纸（2–3mm 非对称自然卷边微弧 + 手绘铅笔草图纹 + 极淡冷灰蓝接地微影！）
  const sketchSheetSpecs = [
    { x: -1.16, z: 1.72, ry: 0.34, variant: 0, curlCornerX: 1, curlCornerZ: 1, curlH: 0.0028 },
    { x: -0.78, z: 1.84, ry: -0.48, variant: 1, curlCornerX: -1, curlCornerZ: 1, curlH: 0.0024 },
  ];
  sketchSheetSpecs.forEach((sp, si) => {
    const sheetGrp = new THREE.Group();
    sheetGrp.name = `garden_sketch_sheet_${si}`;
    sheetGrp.position.set(sp.x, PATH_Y, sp.z);
    sheetGrp.rotation.y = sp.ry;

    const w = 0.26;
    const h = 0.34;
    const sheetGeo = tracker.geo(new THREE.PlaneGeometry(w, h, 8, 8));
    sheetGeo.rotateX(-Math.PI * 0.5);
    const pAttr = sheetGeo.attributes.position;
    for (let i = 0; i < pAttr.count; i++) {
      const px = pAttr.getX(i);
      const pz = pAttr.getZ(i);
      const nx = px / (w * 0.5); // -1..1
      const nz = pz / (h * 0.5); // -1..1
      // 主角一角自然向上微卷 2.4–2.8mm，其余边角极柔和贴地起伏 ~0.6mm
      const cornerFactor = Math.max(0, (nx * sp.curlCornerX + 1) * 0.5) * Math.max(0, (nz * sp.curlCornerZ + 1) * 0.5);
      const oppFactor = Math.max(0, (-nx * sp.curlCornerX + 1) * 0.5) * Math.max(0, (-nz * sp.curlCornerZ + 1) * 0.5);
      const curlY = Math.pow(cornerFactor, 2.2) * sp.curlH + Math.pow(oppFactor, 2.6) * 0.0009 + Math.sin(nx * 2.1 + nz * 1.4) * 0.0003;
      pAttr.setY(i, 0.0026 + Math.max(0, curlY));
    }
    pAttr.needsUpdate = true;
    sheetGeo.computeVertexNormals();

    const sheetTex = createSketchSheetTex(THREE, tracker, sp.variant);
    const sheetMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: sheetTex,
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.01,
      side: THREE.DoubleSide,
    }));
    const sheetMesh = new THREE.Mesh(sheetGeo, sheetMat);
    sheetMesh.receiveShadow = true;

    // 紧贴纸面正下方的极淡接地微影（兼顾卷边处柔阴影）
    const sheetShadow = makeSoftShadow(w + 0.055, h + 0.055, 0.17, 0.0012, 'rect');
    sheetShadow.position.set(0.006 * sp.curlCornerX, 0.0012, 0.006 * sp.curlCornerZ);
    sheetGrp.add(sheetShadow, sheetMesh);
    group.add(sheetGrp);
  });

  /* ==========================================================================
   * 【五】R8 3 处原著西幻轻小说质感 [E] 微交互（与 garden.js 既有交互/出口/NPC 全零重叠）
   *   1. garden_sisters_tea_table @ (2.15, 1.48)  r=1.60
   *   2. garden_watercolor_easel  @ (-1.55, 1.56) r=1.55
   *   3. garden_frost_rose_urn    @ (12.35, 1.45) r=1.70
   * ========================================================================== */
  const fxState = {
    teaBurstTimer: 0,
    teaBurstTotal: 4.4,
    teaDialogIdx: 0,

    easelBurstTimer: 0,
    easelBurstTotal: 4.2,
    easelDialogIdx: 0,

    roseBurstTimer: 0,
    roseBurstTotal: 4.0,
    roseDialogIdx: 0,
  };

  const teaTableLines = [
    '三只描金雪瓷杯里还留着温热的红茶，靠西那只照例放了两块方糖，大概是贝阿特丽丝方才来过。三层架最下层的莓果挞少了一角，不用猜也知道是谁顺手拿走的。',
    '蕾丝桌布边角压着一册翻开的《维斯特利亚庭院植物图鉴》，铜书签停在「白霜玫瑰」那一页。旁边的空白处记着几行细字：晨霜未融前剪枝，花瓣能多留三日清香。',
    '茶壶嘴轻轻吐出一缕白汽，混着庭院里湿润的玫瑰与松针气息。趁父亲和姐姐还没忙完公文，先在这里慢悠悠喝完这一壶吧。',
  ];

  const easelLines = [
    '水彩纸上的雪瓷喷泉已经染出晨光，右下角的玫瑰拱廊却只落了几笔淡铅笔线。调色盘边缘的普鲁士蓝还带着微潮，画笔安静地浸在泛蓝的洗笔水里。',
    '翻开落在画架脚边的一张速写草纸，背面多了一幅歪歪扭扭的小人简笔画——银色长发配着一柄比人还高的木剑，落款处画了朵笨拙的小风铃草，一看就是爱丽丝的手笔。',
    '抬头比对了一眼前方的喷泉与远方覆雪的蓝顶尖塔。晨雾散得比预想中快，若是再不落笔，这抹刚好落在水柱上的淡金色就该溜走了。',
  ];

  const frostRoseLines = [
    '高脚雪瓷花钵里的霜玫瑰开得正静，最外圈雪白花瓣上还凝着细碎晨露，内蕊却透出一点沉静的酒红。旁边的锻铜长嘴浇花壶柄仍留着微凉的水珠。',
    '指尖轻拂过一片带着薄霜的花叶，冷意顺着纹路化开，在晨光里折出极淡的冰蓝微光。维斯特利亚的冬天向来漫长，唯独这几株被魔力温养过的玫瑰四季不谢。',
    '铜浇花壶嘴上挂着半片白花瓣，像是早起打理花园的老园丁特意留下的小装饰。往东再走几步便是练武场与府门，这里的清静刚好适合出门前喘一口气。',
  ];

  function addPropMarker(x, z, color) {
    // 严格贴合石板顶面（createFloorMarker 内 ring 位于 y=0.018，故组根置于 PATH_Y - 0.012 使圆环精确紧贴 PATH_Y + 0.006 绝不悬空！）
    const fm = H.createFloorMarker(tracker, { color, radius: 0.58, isPortal: false, opacity: 0.16 });
    fm.group.position.set(x, PATH_Y - 0.012, z);
    group.add(fm.group);
    interactMarkers.push(fm);
  }
  addPropMarker(2.15, 1.44, 0xf3dca0);
  addPropMarker(-1.68, 1.44, 0xf3dca0);
  addPropMarker(12.35, 1.45, 0xe8d9b0);

  const interactables = [
    {
      id: 'garden_sisters_tea_table',
      label: '三姐妹午后茶案',
      prompt: '按 [E] 驻足茶案 · 端详三姐妹的午后红茶与植物笔记',
      x: 2.15,
      z: 1.48,
      radius: 1.60,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.teaBurstTimer = fxState.teaBurstTotal;
        playSfx('chime');
        scheduleEvent(0.28, () => playSfx('paper'));
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.6, x: 2.15, y: 1.55, z: 2.28 });
        const msg = teaTableLines[fxState.teaDialogIdx % teaTableLines.length];
        fxState.teaDialogIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'garden_watercolor_easel',
      label: '花园水彩画架',
      prompt: '按 [E] 凑近画架 · 端详未完成的雪瓷玫瑰园水彩',
      x: -1.68,
      z: 1.44,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.easelBurstTimer = fxState.easelBurstTotal;
        playSfx('paper');
        scheduleEvent(0.24, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.4, x: -1.55, y: 1.65, z: 2.36 });
        const msg = easelLines[fxState.easelDialogIdx % easelLines.length];
        fxState.easelDialogIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'garden_frost_rose_urn',
      label: '白石花钵与霜玫瑰',
      prompt: '按 [E] 轻拂霜玫瑰 · 察看白石花钵与铜浇花壶',
      x: 12.35,
      z: 1.45,
      radius: 1.70,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.roseBurstTimer = fxState.roseBurstTotal;
        playSfx('crystal');
        scheduleEvent(0.26, () => playSfx('water'));
        triggerAtmospherePulse({ color: 0xbaf2ff, intensity: 3.5, x: 12.35, y: 1.45, z: 2.38 });
        const msg = frostRoseLines[fxState.roseDialogIdx % frostRoseLines.length];
        fxState.roseDialogIdx++;
        notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 【六】零每帧 GC 动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  const tmpDummy = new THREE.Object3D();
  const reusableFlutterEnv = { windStrength: 0.3 };
  let steamClock = 0;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const rain = safeEnv.rainIntensity || 0;
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.28;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;

    // 1. 驱动延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互氛围脉冲衰减
    let teaBoost = 0;
    if (fxState.teaBurstTimer > 0) {
      fxState.teaBurstTimer = Math.max(0, fxState.teaBurstTimer - safeDt);
      teaBoost = Math.sin((1 - fxState.teaBurstTimer / fxState.teaBurstTotal) * Math.PI);
    }
    let easelBoost = 0;
    if (fxState.easelBurstTimer > 0) {
      fxState.easelBurstTimer = Math.max(0, fxState.easelBurstTimer - safeDt);
      easelBoost = Math.sin((1 - fxState.easelBurstTimer / fxState.easelBurstTotal) * Math.PI);
    }
    let roseBoost = 0;
    if (fxState.roseBurstTimer > 0) {
      fxState.roseBurstTimer = Math.max(0, fxState.roseBurstTimer - safeDt);
      roseBoost = Math.sin((1 - fxState.roseBurstTimer / fxState.roseBurstTotal) * Math.PI);
    }

    // 3. 雨天露天木面/石面湿润高光微调
    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = THREE.MathUtils.lerp(baseRoughness[i], baseRoughness[i] * 0.48, rain);
    }

    // 4. 4 盏车床雕花花灯柔和暖琥珀金(#FFCF70)灯罩、外围暖晕与 y=0.047 地面暖金光池（晴天柔和可见、雨天自动提升 1.5×）
    const warmLv = 0.18 + dusk * 0.62 + night * 0.96;
    const rainBoost = 1.0 + Math.min(1.0, rain) * 0.50;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'tea' ? teaBoost
        : cl.tag === 'easel' ? easelBoost
          : cl.tag === 'rose' ? roseBoost : 0;
      cl.post.setForcedOn(tagBoost > 0.12);
      cl.post.update(elapsed, safeEnv);
      if (cl.post.glassMat) {
        if (cl.post.glassMat.emissive && typeof cl.post.glassMat.emissive.setHex === 'function') {
          cl.post.glassMat.emissive.setHex(0xffcf70);
        }
        const targetEmit = Math.min(1.55, (0.86 + dusk * 0.42 + night * 0.65 + tagBoost * 0.45) * rainBoost);
        cl.post.glassMat.emissiveIntensity = Math.max(cl.post.glassMat.emissiveIntensity, targetEmit);
      }

      const breath = 0.93 + 0.07 * Math.sin(elapsed * 4.0 + cl.phase);
      if (cl.auraMat) {
        cl.auraMat.opacity = Math.min(0.68, (0.28 + warmLv * 0.22 + tagBoost * 0.18) * rainBoost * breath);
      }
      if (cl.poolCoreMat) {
        cl.poolCoreMat.opacity = Math.min(0.50, (0.18 + warmLv * 0.18 + tagBoost * 0.16) * rainBoost * breath);
      }
      cl.poolMat.opacity = Math.min(
        0.30,
        (0.12 + dusk * 0.06 + night * 0.08 + tagBoost * 0.10) * rainBoost * breath
      );
    }

    // 5. 茶具袅袅热气（单调递增时钟防倒流）& 植物图鉴铜书签微动
    steamClock += safeDt * (1.0 + teaBoost * 0.95);
    teaService.update(steamClock);
    floraBooks.update(elapsed);

    // 6. 喷泉池面 28 片漂浮白/绯红玫瑰花瓣缓缓绕旋起伏
    for (let i = 0; i < floatPetalCount; i++) {
      const pd = floatPetalData[i];
      const a = pd.ang + elapsed * pd.speed;
      const px = Math.cos(a) * pd.rad;
      const pz = Math.sin(a) * pd.rad;
      const py = Math.sin(elapsed * 1.9 + pd.bobPhase) * 0.012;
      tmpDummy.position.set(px, py, pz);
      tmpDummy.rotation.set(
        Math.sin(elapsed * 1.4 + pd.bobPhase) * 0.08,
        pd.spin + elapsed * 0.35,
        Math.cos(elapsed * 1.3 + pd.bobPhase) * 0.08
      );
      tmpDummy.scale.setScalar(pd.sc);
      tmpDummy.updateMatrix();
      floatPetalInst.setMatrixAt(i, tmpDummy.matrix);
    }
    floatPetalInst.instanceMatrix.needsUpdate = true;

    // 7. 花盆叶簇与地面落瓣/速写稿纸随风轻颤（复用对象零 GC）
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    reusableFlutterEnv.windStrength = (teaBoost > 0.05 || easelBoost > 0.05 || roseBoost > 0.05)
      ? Math.max(wind, 0.56)
      : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, reusableFlutterEnv);
    }

    // 8. 地面微交互光环提示符
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    carvedLanterns.length = 0;
    if (group.parent) {
      group.parent.remove(group);
    }
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
