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
      grazingFade: true,
      edgeMin: 0.14,
      edgeMax: 0.34,
      doubleSideSphericalNormal: true,
      sssColor: 0xdff7b8,
      sssStrength: 0.34,
      cacheTag: 'planter_leaf',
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

  // 三爪巴洛克铸铁卷草脚撑
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const footCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.08, 0.16, Math.sin(a) * 0.08),
      new THREE.Vector3(Math.cos(a) * 0.26, 0.10, Math.sin(a) * 0.26),
      new THREE.Vector3(Math.cos(a) * 0.38, 0.025, Math.sin(a) * 0.38),
    ]);
    teaTable.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(footCurve, 10, 0.024, 6, false)), whiteIronMat));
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

  const skirtGeo = tracker.geo(new THREE.CylinderGeometry(0.615, 0.655, 0.22, 32, 4, true));
  const skPos = skirtGeo.attributes.position;
  for (let i = 0; i < skPos.count; i++) {
    const sx = skPos.getX(i);
    const sy = skPos.getY(i);
    const sz = skPos.getZ(i);
    const ang = Math.atan2(sz, sx);
    const drop = Math.max(0, (0.11 - sy) / 0.22);
    const wave = 1.0 + Math.sin(ang * 12.0) * 0.032 * drop;
    skPos.setX(i, sx * wave);
    skPos.setZ(i, sz * wave);
  }
  skPos.needsUpdate = true;
  skirtGeo.computeVertexNormals();
  const clothSkirt = new THREE.Mesh(skirtGeo, laceClothMat);
  clothSkirt.position.y = 0.682;

  teaTable.add(
    pedestalMesh,
    tabletop,
    tableGoldRim,
    clothTop,
    clothSkirt,
    makeSoftShadow(1.68, 1.68, 0.38, 0.006, 'oval')
  );
  teaAreaGroup.add(teaTable);

  // 2. 三姐妹雪瓷下午茶具组（H.createTeaServiceSet：3 只茶杯 + 三层点心架 + 热气）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 1.02,
    includeStand: true,
    cups: 3,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf8fbff,
    goldColor: 0xe6c472,
    accentBlue: 0x1658eb,
  });
  teaService.position.set(2.15, PATH_Y + 0.794, 1.92);
  teaService.rotation.y = 0.28;
  teaAreaGroup.add(teaService);

  // 3. 三把巴洛克白漆铸铁花园茶椅（配皇家蓝天鹅绒软垫与接触阴影，错落围在西/东/南三侧）
  function buildBaroqueGardenChair(x, z, ry) {
    const cg = new THREE.Group();
    cg.position.set(x, PATH_Y, z);
    cg.rotation.y = ry;

    const legGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.019, 0.44, 8));
    [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, whiteIronMat);
      leg.position.set(lx, 0.22, lz);
      cg.add(leg);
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
  teaAreaGroup.add(buildBaroqueGardenChair(2.04, 1.18, 0.12));   // 北侧椅（贝阿特丽丝位，让出西侧黄金前景通透步道供希尔维亚立足）
  teaAreaGroup.add(buildBaroqueGardenChair(2.88, 1.84, -1.28));  // 东侧椅（希尔维亚位）
  teaAreaGroup.add(buildBaroqueGardenChair(2.04, 2.54, Math.PI + 0.12)); // 南侧椅（爱丽丝位，净离南路缘 >= 0.28m）

  // 4. 配套欧式巴洛克四弯腿雕花雪瓷边几（彻底告别“白方块+圆锥”！）+ 植物图鉴与手写茶会笔记
  const sideTable = new THREE.Group();
  sideTable.position.set(3.48, PATH_Y, 2.38);
  {
    // 圆角倒角优雅雪瓷桌面（ExtrudeGeometry，柔和弧角无生硬方块感）
    const topSh = new THREE.Shape();
    const tw = 0.40, td = 0.28, cr = 0.095;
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
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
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
      tracker.geo(new THREE.CylinderGeometry(0.32, 0.30, 0.048, 24)),
      whiteStoneMat
    );
    stApron.scale.set(1.16, 1, 0.80);
    stApron.position.y = 0.51;

    const stGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.325, 0.010, 8, 32)), goldMat);
    stGoldRing.rotation.x = Math.PI * 0.5;
    stGoldRing.scale.set(1.22, 0.84, 1);
    stGoldRing.position.y = 0.545;

    const lowerShelf = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.024, 24)),
      porcelainMat
    );
    lowerShelf.scale.set(1.20, 1, 0.82);
    lowerShelf.position.y = 0.18;
    const lowerGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.245, 0.008, 6, 28)), goldMat);
    lowerGoldRim.rotation.x = Math.PI * 0.5;
    lowerGoldRim.scale.set(1.20, 0.82, 1);
    lowerGoldRim.position.y = 0.19;

    // 4 条巴洛克 S 形雕花弯腿（Cabriole Legs）+ 鎏金铜脚套与卷涡托架
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const legCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.30, 0.52, sz * 0.20),
        new THREE.Vector3(sx * 0.34, 0.39, sz * 0.23),
        new THREE.Vector3(sx * 0.28, 0.22, sz * 0.19),
        new THREE.Vector3(sx * 0.32, 0.08, sz * 0.22),
        new THREE.Vector3(sx * 0.34, 0.016, sz * 0.235),
      ]);
      const leg = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legCurve, 14, 0.020, 8, false)), whiteIronMat);
      leg.castShadow = true;
      const foot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.026, 8, 6)), goldMat);
      foot.position.set(sx * 0.34, 0.020, sz * 0.235);
      const kneeBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 8, 6)), goldMat);
      kneeBoss.position.set(sx * 0.33, 0.45, sz * 0.22);
      sideTable.add(leg, foot, kneeBoss);
    });

    sideTable.add(
      stTop,
      stApron,
      stGoldRing,
      lowerShelf,
      lowerGoldRim,
      makeSoftShadow(1.06, 0.82, 0.36, 0.006, 'oval')
    );
  }
  teaAreaGroup.add(sideTable);

  const floraBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.78,
    seed: 29,
    withShadow: true,
  });
  floraBooks.position.set(3.40, PATH_Y + 0.586, 2.38);
  floraBooks.rotation.y = -0.32;
  teaAreaGroup.add(floraBooks);

  /* ==========================================================================
   * 【二】英雄道具景 2 · 花园写生画架组（x = -1.55, z = 2.22，装裱高清 GPT 水彩画！）
   * ========================================================================== */
  const easelAreaGroup = new THREE.Group();
  easelAreaGroup.name = 'garden_easel_area';
  group.add(easelAreaGroup);

  const easelGroup = new THREE.Group();
  easelGroup.position.set(-1.55, PATH_Y, 2.22);
  easelGroup.rotation.y = 0.28;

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
  backLeg.position.set(0, 0.82, -0.34);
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

  // 精致欧式车床弯腿雕花画凳（彻底重做告别“厚木饼+火柴棍”与凳底悬空青环！）
  const paintStool = new THREE.Group();
  paintStool.position.set(-0.78, PATH_Y, 2.32);
  paintStool.rotation.y = -0.22;
  {
    // 车床曲线倒角实木坐座框 + 象牙白丝绒软垫与香槟金细滚边
    const seatFrameProfile = [
      new THREE.Vector2(0.002, 0.408),
      new THREE.Vector2(0.245, 0.408),
      new THREE.Vector2(0.272, 0.422),
      new THREE.Vector2(0.282, 0.446),
      new THREE.Vector2(0.268, 0.464),
      new THREE.Vector2(0.238, 0.464),
      new THREE.Vector2(0.002, 0.464),
    ];
    const stoolFrame = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(seatFrameProfile, 28)), walnutMat);
    stoolFrame.castShadow = true;
    stoolFrame.receiveShadow = true;

    const stoolCushion = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.236, 0.246, 0.034, 24)),
      creamVelvetMat
    );
    stoolCushion.position.y = 0.474;
    stoolCushion.receiveShadow = true;

    const stoolGoldPiping = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.242, 0.0085, 8, 28)), goldMat);
    stoolGoldPiping.rotation.x = Math.PI * 0.5;
    stoolGoldPiping.position.y = 0.468;

    // 4 条车床车旋葫芦形欧式微弯雕花木腿 + 下部优雅交叉撑环与镀金铆饰
    const legLatheProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.022, 0.0),
      new THREE.Vector2(0.017, 0.04),
      new THREE.Vector2(0.026, 0.11),
      new THREE.Vector2(0.018, 0.17),
      new THREE.Vector2(0.029, 0.25),
      new THREE.Vector2(0.022, 0.34),
      new THREE.Vector2(0.030, 0.41),
      new THREE.Vector2(0.024, 0.43),
    ];
    const turnedLegGeo = tracker.geo(new THREE.LatheGeometry(legLatheProfile, 12));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const leg = new THREE.Mesh(turnedLegGeo, walnutMat);
      leg.position.set(Math.cos(a) * 0.175, 0.0, Math.sin(a) * 0.175);
      leg.rotation.z = Math.cos(a) * 0.08;
      leg.rotation.x = -Math.sin(a) * 0.08;
      leg.castShadow = true;
      // 腿顶淡金铜箍与底部护脚铜套
      const cuff = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.027, 0.005, 6, 12)), goldMat);
      cuff.rotation.x = Math.PI * 0.5;
      cuff.position.set(Math.cos(a) * 0.152, 0.39, Math.sin(a) * 0.152);
      const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.032, 10)), goldMat);
      foot.position.set(Math.cos(a) * 0.176, 0.016, Math.sin(a) * 0.176);
      paintStool.add(leg, cuff, foot);
    }

    // 下部车旋木质撑环与十字雕花撑木
    const stretcherRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.162, 0.012, 8, 24)), honeyWoodMat);
    stretcherRing.rotation.x = Math.PI * 0.5;
    stretcherRing.position.y = 0.15;
    const crossA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.32, 8)), honeyWoodMat);
    crossA.rotation.z = Math.PI * 0.5;
    crossA.rotation.y = Math.PI * 0.25;
    crossA.position.y = 0.15;
    const crossB = crossA.clone();
    crossB.rotation.y = -Math.PI * 0.25;
    const centerFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 10, 8)), goldMat);
    centerFinial.position.y = 0.156;

    paintStool.add(stoolFrame, stoolCushion, stoolGoldPiping, stretcherRing, crossA, crossB, centerFinial);
  }

  // 椭圆手绘木调色盘
  const paletteTex = createWatercolorPaletteTex(THREE, tracker);
  const paletteMesh = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.155, 0.155, 0.012, 22)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: paletteTex, color: 0xffffff, roughness: 0.56 }))
  );
  paletteMesh.scale.set(1.20, 1, 0.86);
  paletteMesh.position.set(-0.055, 0.498, 0.04);
  paletteMesh.rotation.y = 0.45;
  paintStool.add(paletteMesh);

  // 3 只玻璃颜料瓶（普鲁士蓝、茜红、淡金）
  const glassBottleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef8ff, roughness: 0.10, metalness: 0.05, clearcoat: 1.0, transparent: true, opacity: 0.54,
  }));
  const pigmentSpecs = [
    { x: 0.115, z: -0.075, col: 0x1e40af },
    { x: 0.162, z: -0.008, col: 0xbe123c },
    { x: 0.105, z: 0.068,  col: 0xdcb45c },
  ];
  const bottleGeo = tracker.geo(new THREE.CylinderGeometry(0.023, 0.025, 0.070, 10));
  const corkGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.011, 0.022, 8));
  const inkGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.019, 0.040, 10));
  pigmentSpecs.forEach((ps) => {
    const outer = new THREE.Mesh(bottleGeo, glassBottleMat);
    outer.position.set(ps.x, 0.526, ps.z);
    const ink = new THREE.Mesh(inkGeo, tracker.mat(new THREE.MeshStandardMaterial({ color: ps.col, roughness: 0.35 })));
    ink.position.set(ps.x, 0.514, ps.z);
    const cork = new THREE.Mesh(corkGeo, honeyWoodMat);
    cork.position.set(ps.x, 0.568, ps.z);
    paintStool.add(ink, outer, cork);
  });

  // 雪瓷洗笔水杯 + 2 支斜插水彩细笔
  const rinseCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.046, 0.036, 0.092, 16)), porcelainMat);
  rinseCup.position.set(-0.105, 0.536, -0.105);
  const rinseWater = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.040, 14)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.14 }))
  );
  rinseWater.rotation.x = -Math.PI * 0.5;
  rinseWater.position.set(-0.105, 0.574, -0.105);
  [-0.012, 0.014].forEach((bx, bi) => {
    const brush = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.006, 0.24, 6)), walnutMat);
    brush.position.set(-0.105 + bx, 0.598, -0.105 + (bi === 0 ? 0.01 : -0.01));
    brush.rotation.z = bi === 0 ? 0.28 : -0.22;
    paintStool.add(brush);
  });

  paintStool.add(
    rinseCup,
    rinseWater,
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

    // 圆润盆口厚度与内收瓷壁
    const urnProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.185, 0.0),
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

    // 2. 体积化 3D 多瓣有机叶核 + 切向包覆弧面叶冠（调用 3A Zero-片片引擎，零透空、零十字纸片！）
    const shrubCrown = new THREE.Group();
    shrubCrown.position.y = 0.52;

    const coreBush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'ivy',
      width: 0.58,
      height: 0.36,
      depth: 0.58,
      layers: 7,
      seed: seed + 11,
      color: 0xf4fff2,
      swayAmp: 0.020,
      withShadow: false,
    });
    coreBush.position.y = -0.01;
    shrubCrown.add(coreBush);

    // 22 片宽润弧曲卵形环盆垂裙叶片（带手绘叶脉贴图 + 球面法线 + 掠角淡隐，优雅托举花球并遮严盆口！）
    const leafCount = 22;
    const leafInst = new THREE.InstancedMesh(planterLeafGeo, planterLeafMat, leafCount);
    const lDum = new THREE.Object3D();
    const lCol = new THREE.Color();
    const leafTints = [0xe8f9df, 0xd8f0d0, 0xf2fce8, 0xcbe8c8, 0xe0f5d8];
    const golden = 2.399963229728653;
    for (let i = 0; i < leafCount; i++) {
      const isUpper = i >= 12;
      const a = (i / (isUpper ? 10 : 12)) * Math.PI * 2 + (isUpper ? 0.35 : 0) + (pRng() - 0.5) * 0.28;
      const rad = isUpper ? (0.16 + pRng() * 0.07) : (0.19 + pRng() * 0.06);
      const ly = isUpper ? (0.16 + pRng() * 0.08) : (0.04 + pRng() * 0.05);
      lDum.position.set(Math.cos(a) * rad, ly, Math.sin(a) * rad);
      lDum.rotation.set(isUpper ? (0.85 + pRng() * 0.30) : (1.18 + pRng() * 0.24), Math.atan2(Math.cos(a), Math.sin(a)), (pRng() - 0.5) * 0.25);
      lDum.scale.setScalar((isUpper ? 0.96 : 1.12) + pRng() * 0.24);
      lDum.updateMatrix();
      leafInst.setMatrixAt(i, lDum.matrix);
      lCol.setHex(leafTints[i % leafTints.length]);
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
      urn,
      soilMound,
      mossCap,
      blueBand,
      goldRim,
      shrubCrown,
      makeSoftShadow(0.82, 0.82, 0.36, 0.006, 'oval')
    );
    if (scale !== 1.0) ug.scale.setScalar(scale);
    foliageItems.push({
      update(elapsed, env) {
        const w = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.28;
        if (typeof coreBush.update === 'function') coreBush.update(elapsed, env);
        shrubCrown.rotation.z = Math.sin(elapsed * 1.55 + seed) * (0.012 + w * 0.020);
        shrubCrown.rotation.x = Math.cos(elapsed * 1.25 + seed) * (0.008 + w * 0.014);
      },
    });
    return ug;
  }

  // A. R4 P0-2：东侧凉亭南前沿开阔石板坪园艺器物组（彻底移出喷泉范围，全距喷泉心 >= 8.2m、凉亭 >= 4.3m、零撞长椅茶案）
  const eastWateringCan = buildCopperWateringCan(7.56, PATH_Y, 0.34, -0.48);
  eastWateringCan.name = 'garden_east_watering_can';
  const eastRosePlanter = buildPorcelainRosePlanter(7.52, PATH_Y, -0.16, { style: 'frostBloom', scale: 0.96, seed: 61 });
  eastRosePlanter.name = 'garden_east_rose_planter';
  group.add(eastWateringCan, eastRosePlanter);

  // R5 P1-1：真镂空板条欧式园艺木箱（4 角柱 + 四周 2 层带缝木纹板条 + 下沉内底板 + 铜角铁与弧形提柄，箱内凹槽实装 LatheGeometry 素陶盆与修枝剪）
  const gardenCrate = new THREE.Group();
  gardenCrate.name = 'garden_east_crate';
  gardenCrate.position.set(6.90, PATH_Y, 0.24);
  gardenCrate.rotation.y = 0.32;
  {
    const rawWoodPlank = safeGetTex(() => worldTex && typeof worldTex.woodPlanks === 'function' && worldTex.woodPlanks('warm'));
    const crateWoodMap = rawWoodPlank && rawWoodPlank.isTexture ? rawWoodPlank : (rawWoodPlank && rawWoodPlank.map) || null;
    const crateWoodNorm = (rawWoodPlank && (rawWoodPlank.userData && rawWoodPlank.userData.normalMap || rawWoodPlank.normalMap)) || null;
    const crateWoodRough = (rawWoodPlank && (rawWoodPlank.userData && rawWoodPlank.userData.roughnessMap || rawWoodPlank.roughnessMap)) || woodRough || null;

    const crateSlatMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: crateWoodMap ? 0xd8b184 : 0xa6784c,
      map: crateWoodMap,
      normalMap: crateWoodNorm,
      normalScale: crateWoodNorm ? new THREE.Vector2(0.42, 0.42) : undefined,
      bumpMap: crateWoodNorm ? null : woodBump,
      bumpScale: 0.014,
      roughnessMap: crateWoodRough,
      roughness: 0.72,
      metalness: 0.04,
    }));
    const crateFrameMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: crateWoodMap ? 0xb4885c : 0x7e5635,
      map: crateWoodMap,
      normalMap: crateWoodNorm,
      normalScale: crateWoodNorm ? new THREE.Vector2(0.38, 0.38) : undefined,
      bumpMap: crateWoodNorm ? null : woodBump,
      bumpScale: 0.014,
      roughnessMap: crateWoodRough,
      roughness: 0.74,
      metalness: 0.04,
    }));
    const crateSoilMat = planterSoilMat;
    rainWetMats.push(crateSlatMat, crateFrameMat);

    // 1. 4 根垂直实木角柱（底部稳落于 PATH_Y，顶部微露于上板条之上）
    const postGeo = tracker.geo(new THREE.BoxGeometry(0.042, 0.258, 0.042));
    [[-0.254, -0.164], [0.254, -0.164], [-0.254, 0.164], [0.254, 0.164]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, crateFrameMat);
      post.position.set(px, 0.129, pz);
      post.castShadow = true;
      post.receiveShadow = true;
      gardenCrate.add(post);
    });

    // 2. 底部 2 根防潮横枕 + 3 块带细缝下沉内底板（底面抬离地面 0.020m，内凹台面 y=0.038）
    const runnerGeo = tracker.geo(new THREE.BoxGeometry(0.036, 0.020, 0.352));
    [-0.22, 0.22].forEach((rx) => {
      const runner = new THREE.Mesh(runnerGeo, crateFrameMat);
      runner.position.set(rx, 0.010, 0);
      runner.receiveShadow = true;
      gardenCrate.add(runner);
    });
    const floorPlankGeo = tracker.geo(new THREE.BoxGeometry(0.512, 0.018, 0.096));
    [-0.108, 0, 0.108].forEach((fz) => {
      const fp = new THREE.Mesh(floorPlankGeo, crateFrameMat);
      fp.position.set(0, 0.029, fz);
      fp.receiveShadow = true;
      gardenCrate.add(fp);
    });

    // 3. 四周 2 层带清晰透光缝横向木板条（下层 y∈[0.028,0.116]，镂空缝 4.2cm，上层 y∈[0.158,0.246]）
    const longSlatGeo = tracker.geo(new THREE.BoxGeometry(0.568, 0.088, 0.016));
    const shortSlatGeo = tracker.geo(new THREE.BoxGeometry(0.016, 0.088, 0.368));
    [0.072, 0.202].forEach((sy) => {
      [-0.184, 0.184].forEach((sz) => {
        const slat = new THREE.Mesh(longSlatGeo, crateSlatMat);
        slat.position.set(0, sy, sz);
        slat.castShadow = true;
        slat.receiveShadow = true;
        gardenCrate.add(slat);
      });
      [-0.274, 0.274].forEach((sx) => {
        const slat = new THREE.Mesh(shortSlatGeo, crateSlatMat);
        slat.position.set(sx, sy, 0);
        slat.castShadow = true;
        slat.receiveShadow = true;
        gardenCrate.add(slat);
      });
    });

    // 4. 锻铜 L 型包角铁片 + 铜铆钉（四角上下两层包覆，立现欧式手作质感）
    const cornerStrapXGeo = tracker.geo(new THREE.BoxGeometry(0.062, 0.026, 0.008));
    const cornerStrapZGeo = tracker.geo(new THREE.BoxGeometry(0.008, 0.026, 0.062));
    const rivetGeo = tracker.geo(new THREE.SphereGeometry(0.006, 6, 5));
    [0.072, 0.202].forEach((by) => {
      [-1, 1].forEach((sx) => {
        [-1, 1].forEach((sz) => {
          const strapX = new THREE.Mesh(cornerStrapXGeo, copperMat);
          strapX.position.set(sx * 0.257, by, sz * 0.193);
          const strapZ = new THREE.Mesh(cornerStrapZGeo, copperMat);
          strapZ.position.set(sx * 0.283, by, sz * 0.166);
          const rivX = new THREE.Mesh(rivetGeo, goldMat);
          rivX.position.set(sx * 0.242, by, sz * 0.197);
          const rivZ = new THREE.Mesh(rivetGeo, goldMat);
          rivZ.position.set(sx * 0.287, by, sz * 0.152);
          gardenCrate.add(strapX, strapZ, rivX, rivZ);
        });
      });
    });

    // 5. 两侧上缘优雅弧形锻铜提柄 + 安装铜环扣
    const handleCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.015, 0.016, 10));
    [-1, 1].forEach((side) => {
      const hx = side * 0.274;
      const handleCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(hx, 0.244, -0.082),
        new THREE.Vector3(hx + side * 0.016, 0.292, -0.056),
        new THREE.Vector3(hx + side * 0.022, 0.308, 0),
        new THREE.Vector3(hx + side * 0.016, 0.292, 0.056),
        new THREE.Vector3(hx, 0.244, 0.082),
      ]);
      const handleMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(handleCurve, 14, 0.009, 8, false)),
        copperMat
      );
      handleMesh.castShadow = true;
      gardenCrate.add(handleMesh);
      [-0.082, 0.082].forEach((hz) => {
        const col = new THREE.Mesh(handleCollarGeo, goldMat);
        col.position.set(hx, 0.248, hz);
        gardenCrate.add(col);
      });
    });

    // 6. 箱内凹槽实装 2 只 LatheGeometry 卷口空心素陶盆 + 麻绳卷 + 锻铁黄铜修枝剪（全数稳落于 y=0.038 内底板上！）
    const terraPotProfile = [
      new THREE.Vector2(0.002, 0.000),
      new THREE.Vector2(0.060, 0.000),
      new THREE.Vector2(0.082, 0.134),
      new THREE.Vector2(0.092, 0.138),
      new THREE.Vector2(0.094, 0.168),
      new THREE.Vector2(0.080, 0.170),
      new THREE.Vector2(0.072, 0.132),
      new THREE.Vector2(0.052, 0.030),
      new THREE.Vector2(0.002, 0.030),
    ];
    const terraPotGeo = tracker.geo(new THREE.LatheGeometry(terraPotProfile, 18));

    // 直立素陶盆（含培养土盘与小嫩芽）
    const pot1Group = new THREE.Group();
    pot1Group.position.set(-0.142, 0.038, -0.014);
    const pot1Mesh = new THREE.Mesh(terraPotGeo, terracottaMat);
    pot1Mesh.castShadow = true;
    pot1Mesh.receiveShadow = true;
    const pot1Soil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.066, 0.020, 14)), crateSoilMat);
    pot1Soil.position.y = 0.138;
    const sproutLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4f9452, roughness: 0.65, side: THREE.DoubleSide }));
    const sproutStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.005, 0.055, 6)), sproutLeafMat);
    sproutStem.position.y = 0.168;
    [-0.55, 0.62].forEach((ry, idx) => {
      const lf = new THREE.Mesh(planterLeafGeo, sproutLeafMat);
      lf.position.set(0, 0.185, 0);
      lf.rotation.set(0.68, ry + idx * Math.PI, 0.15);
      lf.scale.setScalar(0.38);
      pot1Group.add(lf);
    });
    pot1Group.add(pot1Mesh, pot1Soil, sproutStem);
    gardenCrate.add(pot1Group);

    // 斜倚素陶小盆（自然半卧于箱内底板）
    const pot2Mesh = new THREE.Mesh(terraPotGeo, terracottaMat);
    pot2Mesh.scale.setScalar(0.84);
    pot2Mesh.position.set(0.018, 0.104, -0.032);
    pot2Mesh.rotation.set(0.28, 0.48, 1.16);
    pot2Mesh.castShadow = true;
    gardenCrate.add(pot2Mesh);

    // 园艺麻绳小卷（稳落箱内前角）
    const twineSpool = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.068, 14)), creamVelvetMat);
    twineSpool.position.set(-0.012, 0.072, 0.088);
    twineSpool.rotation.z = 0.18;
    gardenCrate.add(twineSpool);

    // 欧式锻铁铜柄修枝剪（交叉弧刃 + 黄铜轴钉 + 弯弧握柄，实装放于箱内右侧凹槽）
    const shears = new THREE.Group();
    shears.position.set(0.148, 0.052, 0.018);
    shears.rotation.set(0.14, -0.58, 0.22);
    const shearPivot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.018, 10)), goldMat);
    shears.add(shearPivot);
    [-1, 1].forEach((side) => {
      const blade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.096, 0.008, 0.018)), forgedIronMat);
      blade.position.set(0.044, side * 0.004, side * 0.011);
      blade.rotation.y = -side * 0.24;
      const gripCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, side * 0.004, side * 0.005),
        new THREE.Vector3(-0.052, side * 0.004, side * 0.024),
        new THREE.Vector3(-0.112, side * 0.004, side * 0.032),
      ]);
      const grip = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(gripCurve, 10, 0.0085, 6, false)), copperMat);
      shears.add(blade, grip);
    });
    gardenCrate.add(shears);
  }
  gardenCrate.add(makeSoftShadow(0.80, 0.60, 0.34, 0.006, 'oval'));
  group.add(gardenCrate);

  // 茶案与画架旁各添一只饱满绣球/月季雪瓷花盆（P0-1：左侧盆外移至 x=-2.84 与水彩画架净距 >= 0.38m！）
  group.add(buildPorcelainRosePlanter(4.52, PATH_Y, 2.36, { style: 'rose', scale: 0.92, seed: 73 }));
  group.add(buildPorcelainRosePlanter(-2.84, PATH_Y, 2.36, { style: 'frostBloom', scale: 0.92, seed: 83 }));

  // B. 东侧霜玫瑰白石花钵园艺角（x = 12.35, z = 2.28，供微交互 3 聚焦呼应）
  const eastRoseCorner = new THREE.Group();
  eastRoseCorner.name = 'garden_east_frost_rose_corner';
  group.add(eastRoseCorner);

  const frostUrnPedestal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.42, 0.76)), whiteStoneMat);
  frostUrnPedestal.position.set(12.35, PATH_Y + 0.21, 2.28);
  frostUrnPedestal.castShadow = true;
  frostUrnPedestal.receiveShadow = true;
  const frostUrnCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.07, 0.84)), porcelainMat);
  frostUrnCap.position.set(12.35, PATH_Y + 0.45, 2.28);
  const frostUrnShadow = makeSoftShadow(1.24, 1.24, 0.36, PATH_Y + 0.006, 'oval');
  frostUrnShadow.position.set(12.35, PATH_Y + 0.006, 2.28);
  eastRoseCorner.add(frostUrnPedestal, frostUrnCap, frostUrnShadow);

  const heroFrostUrn = buildPorcelainRosePlanter(12.35, PATH_Y + 0.48, 2.28, {
    style: 'frostBloom',
    scale: 1.24,
    seed: 97,
  });
  eastRoseCorner.add(heroFrostUrn);
  eastRoseCorner.add(buildCopperWateringCan(11.68, PATH_Y, 2.34, 0.65));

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

  // D. 4 盏车床雕花深青铁艺花灯（外移错开中景黄金视线 + 完整雪瓷八角石基座 + 柔和暖黄渐变灯罩）
  const glowDiscTex = safeGetTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());
  const lanternSpecs = [
    { x: 5.25,  z: 2.42,  style: 'curved',   height: 2.68, ry: Math.PI * 0.20, tag: 'tea' },
    { x: -3.72, z: 2.42,  style: 'curved',   height: 2.68, ry: -0.16,          tag: 'easel' },
    { x: 11.65, z: -1.35, style: 'standing', height: 3.05, ry: 0.0,            tag: 'plaza' },
    { x: 13.45, z: 2.36,  style: 'curved',   height: 2.72, ry: Math.PI * 0.82, tag: 'rose' },
  ];

  const lanternPlinthBotGeo = tracker.geo(new THREE.CylinderGeometry(0.36, 0.42, 0.14, 8));
  const lanternPlinthTopGeo = tracker.geo(new THREE.CylinderGeometry(0.28, 0.34, 0.10, 8));
  const lanternPlinthGoldGeo = tracker.geo(new THREE.TorusGeometry(0.29, 0.012, 8, 16));
  lanternPlinthGoldGeo.rotateX(Math.PI * 0.5);

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.24, 24));
  poolGeo.rotateX(-Math.PI * 0.5);

  lanternSpecs.forEach((spec, idx) => {
    const holder = new THREE.Group();
    holder.name = `garden_lantern_${spec.tag}`;
    holder.position.set(spec.x, PATH_Y, spec.z);

    // 完整贴地双层雪瓷八角石基座（稳落于地坪，杜绝灯柱悬空或骑在路沿上！）
    const pBot = new THREE.Mesh(lanternPlinthBotGeo, whiteStoneMat);
    pBot.position.y = 0.07;
    pBot.receiveShadow = true;
    const pTop = new THREE.Mesh(lanternPlinthTopGeo, porcelainMat);
    pTop.position.y = 0.19;
    pTop.receiveShadow = true;
    const pGold = new THREE.Mesh(lanternPlinthGoldGeo, goldMat);
    pGold.position.y = 0.24;
    holder.add(pBot, pTop, pGold, makeSoftShadow(1.18, 1.18, 0.36, 0.006, 'oval'));

    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xffd27d,
      glassColor: 0xffeec2,
      ironColor: 0x24344c,
      goldTrim: true,
      withLight: false,
      withShadow: false,
      scale: 1.0,
    });
    post.position.y = 0.23;
    post.rotation.y = spec.ry;
    holder.add(post);
    group.add(holder);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffd58a,
      transparent: true,
      opacity: 0.10,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.58 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.58 : 0;
    pool.position.set(spec.x + ox, PATH_Y + 0.008, spec.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: idx * 1.55, tag: spec.tag });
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
    // 画架旁被晨风吹落的 4 张水彩速写稿纸（普鲁士蓝封纹）
    { x: -1.04, z: 1.88,  opts: { type: 'papers', count: 4, radius: 0.72, scale: 0.86, color: 0x1658eb, y: PATH_Y + 0.012, seed: 401 } },
  ];

  scatterSpecs.forEach((sc) => {
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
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
    '茶壶嘴轻轻吐出一缕白汽，混着庭院里湿润的玫瑰与松针气息。趁父亲和姐姐们还没忙完公文，先在这里慢悠悠喝完这一壶吧。',
  ];

  const easelLines = [
    '水彩纸上的雪瓷喷泉已经染出晨光，右下角的玫瑰拱廊却只落了几笔淡铅笔线。调色盘边缘的普鲁士蓝还带着微潮，画笔安静地浸在泛蓝的洗笔水里。',
    '翻开落在画架脚边的一张速写草纸，背面多了一幅歪歪扭扭的小人简笔画——银色长发配着一柄比人还高的木剑，落款处画了朵笨拙的小风铃草，一看就是爱丽丝的手笔。',
    '抬头比对了一眼前方的喷泉与远方覆雪的蓝顶尖塔。晨雾散得比预想中快，若是再不落笔，这抹刚好落在水柱上的淡金色就该溜走了。',
  ];

  const frostRoseLines = [
    '高脚雪瓷花钵里的霜玫瑰开得正静，最外圈雪白花瓣上还凝着细碎晨露，内蕊却透出一点沉静的酒红。旁边的锻铜长嘴浇花壶柄仍留着微凉的水珠。',
    '指尖轻拂过一片带着薄霜的花叶，冷意顺着纹路化开，在晨光里折出极淡的冰蓝微光。威斯特利亚的冬天向来漫长，唯独这几株被魔力温养过的玫瑰四季不谢。',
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

    // 4. 4 盏车床雕花花灯柔和暖黄玻璃灯罩与地面暖晕呼吸（白天克制温润，黄昏/夜晚亮起）
    const warmLv = 0.12 + dusk * 0.68 + night * 1.05;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'tea' ? teaBoost
        : cl.tag === 'easel' ? easelBoost
          : cl.tag === 'rose' ? roseBoost : 0;
      cl.post.setForcedOn(tagBoost > 0.12);
      cl.post.update(elapsed, safeEnv);
      if (cl.post.glassMat) {
        const capEmit = tagBoost > 0.12 ? 1.15 : (0.48 + dusk * 0.45 + night * 0.72);
        cl.post.glassMat.emissiveIntensity = Math.min(cl.post.glassMat.emissiveIntensity, capEmit);
      }

      const breath = 0.92 + 0.08 * Math.sin(elapsed * 4.0 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.44,
        (0.04 + warmLv * 0.15 + rain * 0.08 + tagBoost * 0.18) * breath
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
