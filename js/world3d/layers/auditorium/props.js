/**
 * js/world3d/layers/auditorium/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 皇家星穹大礼堂 (auditorium) — 英雄级器物与礼典交互层（Props Layer）
 *
 * 设计铁律（严格零 import，零新增 PointLight，纯 LF，统一雪瓷冰白 × 皇家深蓝 × 香槟星金，严禁亮粉色块）：
 *   1. 1080p 审图可逆精修与原位替换（dispose() 100% 复原）：
 *      - 可逆隐藏基底 4 座黄铜圣火烛台硬圆锥焰，原位替换为精雕 LatheGeometry 双层暖金×冰青泪滴柔光焰；
 *      - 可逆隐藏基底 2 座雪瓷花瓶低模圆球铃兰与细杆，原位替换为高精 H.createLayeredFoliageCluster（frostBloom 冰白雪蓝）+ 3D 垂钟北极铃兰；
 *      - 可逆隐藏基底 4 盏魔晶吊灯 40 枚硬圆锥烛火，原位替换为精雕 LatheGeometry 泪滴柔光烛焰。
 *   2. R5 英雄级核心细致物品景（零新增 PointLight，全件必配 H.createContactShadowDecal）：
 *      - 悬浮星烛阵：24 组错落悬停的鎏金四角星托长烛（LatheGeometry 雕花烛身 + 冰青/暖金双层泪滴焰 + 柔光 Halo，缓慢起伏呼吸）；
 *      - 仪典讲台与星穹典籍组：4 座银蓝魔导礼灯柱（H.createCarvedLanternPost · withLight: false）、
 *        金狮鹫《圣阿斯拉建校星典》讲台与厚重精装书堆（H.createDetailedBookstack）、2 座巴洛克画框校徽/先贤星图画架（H.createOrnateFramePainting）；
 *      - 观礼席花饰柱列：6 座雪瓷高脚花瓶柱（LatheGeometry）+ 纯白/冰蓝礼典花簇（H.createLayeredFoliageCluster frostBloom）与香槟金绸缎带。
 *   3. R6 次级微细节与礼典仪式感：
 *      - 6 面皇家蓝金纹章廊旗（H.createDrapedFabricBanner）、毯边与阶前雪白冰蓝星穹花瓣与蓝漆烫金典礼节目单（H.createGroundScatterCluster）、
 *        前排观礼席遗留的 8 册烫金典礼流程册与 4 束白蓝铃兰胸花。
 *   4. R7 局部星穹圣光微尘（H.createSunbeamDustMotes）与零 GC 动态呼吸。
 *   5. R8 3 处呼应原著第二卷圣阿斯拉皇家礼堂仪典的克制 [E] 微交互（与基底全部交互/出口间距 >= 2.9m）。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeCanvasTex(THREE, tracker, canvas) {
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
 * 程序化绘制：《圣阿斯拉建校星典》摊开双页烫金典籍贴图（512×384）
 */
function createFoundingCodexTexture(THREE, tracker) {
  const w = 512;
  const h = 384;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return null;

  // 象牙羊皮纸双页摊开基底 + 中缝阴影
  const pg = ctx.createLinearGradient(0, 0, w, 0);
  pg.addColorStop(0.0, '#e5d9bc');
  pg.addColorStop(0.45, '#faf3e2');
  pg.addColorStop(0.5, '#b89f72');
  pg.addColorStop(0.55, '#faf3e2');
  pg.addColorStop(1.0, '#e4d5b6');
  ctx.fillStyle = pg;
  ctx.fillRect(0, 0, w, h);

  // 皇家蓝金双线内框
  ctx.strokeStyle = '#c89b3c';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 18, 224, h - 36);
  ctx.strokeRect(272, 18, 224, h - 36);
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 26, 208, h - 52);
  ctx.strokeRect(280, 26, 208, h - 52);

  // 左页：星穹仪典校徽 + 七星弧图
  const lcx = 128;
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(lcx, 108, 46, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#d4aa4f';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(lcx, 108, 34, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 42 : 24;
    ctx.strokeStyle = i % 2 === 0 ? '#1d4ed8' : '#c89b3c';
    ctx.beginPath();
    ctx.moveTo(lcx, 108);
    ctx.lineTo(lcx + Math.cos(a) * len, 108 + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#0f2454';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('CODEX ASTRALIS', lcx, 184);
  ctx.font = 'bold 15px "Microsoft YaHei", serif';
  ctx.fillStyle = '#1641a6';
  ctx.fillText('圣阿斯拉建校星典', lcx, 212);

  ctx.fillStyle = '#334155';
  ctx.font = '12px "Microsoft YaHei", serif';
  const leftLines = [
    '「以星穹为穹，以寒霜为镜」',
    '「十二岁初入圣堂之学子」',
    '「当敬真理、守仪礼、拓苍穹」',
    '— 创校七贤评议会 颁定',
  ];
  leftLines.forEach((line, i) => {
    ctx.fillText(line, lcx, 248 + i * 26);
  });

  // 右页：入学宣誓铭文与皇家蓝金火漆章
  const rcx = 384;
  ctx.fillStyle = '#14327c';
  ctx.font = 'bold 15px "Microsoft YaHei", serif';
  ctx.fillText('✦ 新生入学宣誓礼仪 ✦', rcx, 58);

  const rightLines = [
    '一、齐燃星烛 · 敬告先贤',
    '二、仰观星仪 · 铭记七峰',
    '三、分院授徽 · 水冰风火',
    '四、同修共进 · 不负星光',
    '· 首席寄语：安静而坚定地走',
  ];
  ctx.textAlign = 'left';
  ctx.fillStyle = '#334155';
  ctx.font = '12px "Microsoft YaHei", sans-serif';
  rightLines.forEach((line, i) => {
    ctx.fillText(line, 294, 96 + i * 32);
  });

  // 皇家深蓝火漆金印
  ctx.fillStyle = '#1658eb';
  ctx.beginPath(); ctx.arc(rcx, 304, 28, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f5d07a';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(rcx, 304, 21, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.textAlign = 'center';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText('ASRA', rcx, 308);

  return finalizeCanvasTex(THREE, tracker, canvas);
}

/**
 * 程序化绘制：圣阿斯拉皇家校徽挂画 / 先贤星图框艺术贴图（512×384）
 */
function createAcademyArtPlateTexture(THREE, tracker, variant = 'crest') {
  const w = 512;
  const h = 384;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0a1942');
  bg.addColorStop(0.5, '#13317a');
  bg.addColorStop(1, '#091536');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 星海散点
  for (let i = 0; i < 64; i++) {
    const sx = 24 + ((i * 89) % (w - 48));
    const sy = 24 + ((i * 53) % (h - 48));
    ctx.fillStyle = i % 3 === 0 ? 'rgba(253, 230, 138, 0.82)' : 'rgba(186, 230, 253, 0.72)';
    ctx.beginPath();
    ctx.arc(sx, sy, i % 5 === 0 ? 2.2 : 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#e6c36b';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  const cx = w * 0.5;
  const cy = h * 0.46;

  if (variant === 'crest') {
    // 圣阿斯拉皇家星穹盾徽 + 八芒冰晶星 + 桂冠
    const halo = ctx.createRadialGradient(cx, cy, 8, cx, cy, 135);
    halo.addColorStop(0, 'rgba(125, 211, 252, 0.42)');
    halo.addColorStop(0.55, 'rgba(22, 88, 235, 0.18)');
    halo.addColorStop(1, 'rgba(10, 25, 66, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(24, 24, w - 48, h - 48);

    ctx.strokeStyle = '#e6c36b';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx, cy, 92, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 74, 0, Math.PI * 2); ctx.stroke();

    // 八芒冰晶星
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#eef6ff';
    ctx.strokeStyle = '#e6c36b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 === 0 ? 64 : 22;
      const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 20px "Microsoft YaHei", serif';
    ctx.textAlign = 'center';
    ctx.fillText('圣阿斯拉魔法大学 · 皇家星穹院徽', cx, h - 54);
  } else {
    // 先贤星图仪观测图：倾斜黄道双环 + 七峰星位连线
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.75)';
    ctx.lineWidth = 2.2;
    [48, 86, 122].forEach((r, idx) => {
      ctx.beginPath();
      ctx.setLineDash(idx === 1 ? [8, 6] : []);
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.32);
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(0, 0, 134, 46, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.rotate(0.64);
    ctx.strokeStyle = '#fde68a';
    ctx.beginPath(); ctx.ellipse(0, 0, 122, 42, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    // 七颗列强主星位
    const stars = [
      [cx - 108, cy + 16], [cx - 70, cy - 26], [cx - 34, cy - 48],
      [cx, cy - 72], [cx + 38, cy - 44], [cx + 74, cy - 20], [cx + 112, cy + 20],
    ];
    ctx.strokeStyle = 'rgba(254, 240, 199, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    stars.forEach(([sx, sy], i) => { if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy); });
    ctx.stroke();
    stars.forEach(([sx, sy], i) => {
      ctx.fillStyle = i === 3 ? '#fde68a' : '#e0f2fe';
      ctx.beginPath(); ctx.arc(sx, sy, i === 3 ? 6.5 : 4.2, 0, Math.PI * 2); ctx.fill();
    });

    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 20px "Microsoft YaHei", serif';
    ctx.textAlign = 'center';
    ctx.fillText('先贤穹顶星象图 · 苍穹观星志', cx, h - 54);
  }

  return finalizeCanvasTex(THREE, tracker, canvas);
}

/**
 * 1080p 纠偏专项：扫描基底 auditorium.js，可逆隐藏低模占位件并原位替换为高精度件
 *   1. 4 座圣火烛台硬圆锥焰 -> 原位换 LatheGeometry 暖金×冰青双层泪滴柔光焰
 *   2. 2 座基底雪瓷花瓶低模圆球铃兰 -> 原位换 H.createLayeredFoliageCluster (frostBloom 白蓝) + 3D 垂钟铃兰
 *   3. 4 盏魔晶吊灯 40 枚硬圆锥烛火 -> 原位换 LatheGeometry 精雕泪滴烛焰
 */
function upgradeBasePlaceholdersInPlace(THREE, tracker, H, worldTex, built, group) {
  const restorers = [];
  const replacedFlames = [];
  const replacedFoliage = [];

  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return { restorers, replacedFlames, replacedFoliage };
  }

  built.group.updateMatrixWorld(true);
  const tmpPos = new THREE.Vector3();

  // 共享精雕 LatheGeometry 双层泪滴火焰几何体
  const teardropOuterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.11, 0.09),
    new THREE.Vector2(0.125, 0.21),
    new THREE.Vector2(0.075, 0.38),
    new THREE.Vector2(0.025, 0.52),
    new THREE.Vector2(0.002, 0.58),
  ], 12));
  const teardropInnerGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.02),
    new THREE.Vector2(0.068, 0.10),
    new THREE.Vector2(0.056, 0.24),
    new THREE.Vector2(0.018, 0.36),
    new THREE.Vector2(0.002, 0.40),
  ], 10));
  const tinyFlameGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.03),
    new THREE.Vector2(0.028, 0.08),
    new THREE.Vector2(0.010, 0.135),
    new THREE.Vector2(0.002, 0.165),
  ], 8));

  const brazierOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffc86b,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const brazierInnerMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf4fbff,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const chandelierFlameMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfff0b8,
    transparent: true,
    opacity: 0.92,
  }));

  function hideReversibly(obj) {
    const prev = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prev; });
  }

  const chandelierTargets = [];
  let flameIdx = 0;

  built.group.traverse((obj) => {
    if (!obj || !obj.isMesh || !obj.geometry) return;
    const gType = obj.geometry.type;
    const p = obj.geometry.parameters || {};
    obj.getWorldPosition(tmpPos);

    // 1. 基底 4 座圣火烛台硬圆锥焰（r≈0.18 h≈0.56 或 r≈0.10 h≈0.38, y≈2.72..2.78）
    if (
      gType === 'ConeGeometry' &&
      tmpPos.y > 2.55 &&
      tmpPos.y < 3.0 &&
      tmpPos.z < -3.2 &&
      tmpPos.z > -4.8 &&
      Math.abs(tmpPos.x) > 2.2 &&
      Math.abs(tmpPos.x) < 4.7
    ) {
      hideReversibly(obj);
      // 仅对每座烛台外焰位置做一次精雕双层泪滴焰替换，避免重复叠加
      if ((p.radius || 0) > 0.14) {
        const fg = new THREE.Group();
        fg.position.set(tmpPos.x, 2.50, tmpPos.z);
        const fOut = new THREE.Mesh(teardropOuterGeo, brazierOuterMat);
        const fIn = new THREE.Mesh(teardropInnerGeo, brazierInnerMat);
        fg.add(fOut, fIn);
        group.add(fg);
        replacedFlames.push({ group: fg, fOut, fIn, phase: flameIdx * 1.45, kind: 'brazier' });
        flameIdx++;
      }
      return;
    }

    // 2. 基底 4 盏魔晶吊灯 40 枚硬圆锥烛火（r≈0.045, h≈0.14, y≈8.65..8.85）
    if (
      gType === 'ConeGeometry' &&
      (p.radius || 0) < 0.06 &&
      (p.height || 0) > 0.10 &&
      (p.height || 0) < 0.18 &&
      tmpPos.y > 8.4 &&
      tmpPos.y < 9.1
    ) {
      hideReversibly(obj);
      chandelierTargets.push({ obj, wx: tmpPos.x, wy: tmpPos.y, wz: tmpPos.z });
      return;
    }

    // 3. 基底 2 座高台雪瓷花瓶（x = ±3.85, z = -2.55）顶部的低模圆球花与直杆
    if (
      Math.abs(Math.abs(tmpPos.x) - 3.85) < 0.35 &&
      Math.abs(tmpPos.z - (-2.55)) < 0.35 &&
      tmpPos.y > 0.76 &&
      tmpPos.y < 1.35 &&
      (gType === 'SphereGeometry' || (gType === 'CylinderGeometry' && (p.radiusTop || 0) < 0.03))
    ) {
      hideReversibly(obj);
    }
  });

  // 遍历结束后将 40 枚精雕泪滴烛焰挂载回对应吊灯本地组，随吊灯轻摆严格同轴零漂移，并在 dispose() 精准摘除
  for (let i = 0; i < chandelierTargets.length; i++) {
    const t = chandelierTargets[i];
    const fl = new THREE.Mesh(tinyFlameGeo, chandelierFlameMat);
    if (t.obj.parent) {
      fl.position.set(t.obj.position.x, t.obj.position.y - 0.07, t.obj.position.z);
      t.obj.parent.add(fl);
      restorers.push(() => { if (fl.parent) fl.parent.remove(fl); });
    } else {
      fl.position.set(t.wx, t.wy - 0.07, t.wz);
      group.add(fl);
    }
    replacedFlames.push({ mesh: fl, phase: flameIdx * 0.72, kind: 'chandelier' });
    flameIdx++;
  }

  // 在基底 2 座花瓶顶部原位换上高精白蓝北极铃兰花簇（纯雪白×冰蓝×银叶，严禁亮粉！）
  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b6e68, roughness: 0.74 }));
  const lilyBellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4faff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.32,
    roughness: 0.18,
    clearcoat: 0.9,
    side: THREE.DoubleSide,
  }));
  const stamenMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfde68a }));
  const bellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.09),
    new THREE.Vector2(0.025, 0.075),
    new THREE.Vector2(0.044, 0.035),
    new THREE.Vector2(0.062, 0.008),
    new THREE.Vector2(0.068, 0.0),
  ], 10));
  const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.014, 6, 6));

  [-3.85, 3.85].forEach((vx, vIdx) => {
    const fg = new THREE.Group();
    fg.position.set(vx, 0.72, -2.55);

    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.76,
      height: 0.68,
      depth: 0.76,
      layers: 8,
      seed: 103 + vIdx * 41,
      color: 0xeef7ff,
      swayAmp: 0.035,
      withShadow: false,
    });
    fg.add(cluster);
    replacedFoliage.push(cluster);

    // 6 支垂钟 3D 白蓝北极铃兰弧形花枝
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + vIdx * 0.4;
      const rOut = 0.24;
      const stemH = 0.48 + (i % 2) * 0.12;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(Math.cos(a) * rOut * 0.45, stemH * 0.65, Math.sin(a) * rOut * 0.45),
        new THREE.Vector3(Math.cos(a) * rOut, stemH, Math.sin(a) * rOut),
        new THREE.Vector3(Math.cos(a) * (rOut + 0.06), stemH - 0.07, Math.sin(a) * (rOut + 0.06)),
      ]);
      const st = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 10, 0.009, 5, false)), stemMat);
      const bell = new THREE.Mesh(bellGeo, lilyBellMat);
      bell.position.set(Math.cos(a) * (rOut + 0.06), stemH - 0.15, Math.sin(a) * (rOut + 0.06));
      const sm = new THREE.Mesh(stamenGeo, stamenMat);
      sm.position.copy(bell.position);
      fg.add(st, bell, sm);
    }
    group.add(fg);
  });

  return { restorers, replacedFlames, replacedFoliage };
}

/**
 * R5 核心器物 ①：24 组悬浮星烛阵（LatheGeometry 雕花烛身 + 四角鎏金星托 + 双层柔光焰 + Halo，零 PointLight）
 */
function buildFloatingAstralCandles(THREE, tracker, worldTex, mats, group) {
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 共享 LatheGeometry 精雕长烛身与鎏金星托底碟
  const waxGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.062, 0.0),
    new THREE.Vector2(0.056, 0.16),
    new THREE.Vector2(0.052, 0.56),
    new THREE.Vector2(0.064, 0.62),
    new THREE.Vector2(0.048, 0.66),
    new THREE.Vector2(0.002, 0.65),
  ], 10));
  const dishGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.14),
    new THREE.Vector2(0.036, -0.06),
    new THREE.Vector2(0.115, -0.01),
    new THREE.Vector2(0.135, 0.02),
    new THREE.Vector2(0.075, 0.01),
  ], 10));
  const starRayGeo = tracker.geo(new THREE.ConeGeometry(0.048, 0.34, 4));
  const dropCrystalGeo = tracker.geo(new THREE.OctahedronGeometry(0.052, 0));

  const flameOuterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.052, 0.055),
    new THREE.Vector2(0.046, 0.145),
    new THREE.Vector2(0.016, 0.245),
    new THREE.Vector2(0.002, 0.285),
  ], 9));
  const flameInnerGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.01),
    new THREE.Vector2(0.028, 0.05),
    new THREE.Vector2(0.020, 0.13),
    new THREE.Vector2(0.002, 0.18),
  ], 8));

  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbf5e6,
    emissive: new THREE.Color(0xffe4ad),
    emissiveIntensity: 0.16,
    roughness: 0.52,
  }));
  const dropCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xcceeff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.72,
    roughness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.9,
  }));
  const flameWarmOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffd778,
    transparent: true,
    opacity: 0.86,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const flameIceOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93d5ff,
    transparent: true,
    opacity: 0.84,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const flameCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.96,
  }));

  // 24 组错落星烛阵列（完全错开 4 盏吊灯 x=±3.8, ±10.5 z=-1.6 与全息模型 x∈[-3.3,3.3] z=-2.2）
  const candleSpecs = [
    // 内侧礼典弧阵（左右各 6 支，hero / near / far 三机位优雅可见）
    { x: -5.6, y: 4.95, z: -4.2, s: 1.06, ice: false },
    { x: -6.8, y: 5.85, z: -2.6, s: 0.96, ice: true },
    { x: -5.4, y: 5.35, z:  0.8, s: 1.02, ice: false },
    { x: -7.6, y: 6.45, z: -5.6, s: 0.92, ice: false },
    { x: -8.8, y: 5.20, z:  1.2, s: 0.98, ice: true },
    { x: -6.2, y: 6.85, z: -7.2, s: 1.05, ice: false },
    { x:  5.6, y: 5.05, z: -4.2, s: 1.06, ice: false },
    { x:  6.8, y: 5.75, z: -2.6, s: 0.96, ice: true },
    { x:  5.4, y: 5.45, z:  0.8, s: 1.02, ice: false },
    { x:  7.6, y: 6.35, z: -5.6, s: 0.92, ice: false },
    { x:  8.8, y: 5.30, z:  1.2, s: 0.98, ice: true },
    { x:  6.2, y: 6.95, z: -7.2, s: 1.05, ice: false },
    // 外翼长廊与圣龛星烛弧（左右各 6 支，拉满 44m 大礼堂广度与仰视纵深）
    { x: -12.6, y: 5.45, z: -4.5, s: 1.00, ice: false },
    { x: -14.4, y: 6.30, z: -2.4, s: 0.94, ice: true },
    { x: -13.2, y: 5.15, z:  1.4, s: 1.02, ice: false },
    { x: -16.4, y: 6.65, z: -5.4, s: 0.96, ice: false },
    { x: -17.2, y: 5.55, z:  0.6, s: 0.92, ice: true },
    { x: -4.5,  y: 7.45, z: -8.2, s: 1.08, ice: true },
    { x:  12.6, y: 5.55, z: -4.5, s: 1.00, ice: false },
    { x:  14.4, y: 6.20, z: -2.4, s: 0.94, ice: true },
    { x:  13.2, y: 5.25, z:  1.4, s: 1.02, ice: false },
    { x:  16.4, y: 6.55, z: -5.4, s: 0.96, ice: false },
    { x:  17.2, y: 5.45, z:  0.6, s: 0.92, ice: true },
    { x:  4.5,  y: 7.45, z: -8.2, s: 1.08, ice: true },
  ];

  const candleRig = new THREE.Group();
  candleRig.name = 'auditorium_floating_astral_candles';
  group.add(candleRig);

  const candles = [];
  for (let i = 0; i < candleSpecs.length; i++) {
    const sp = candleSpecs[i];
    const cg = new THREE.Group();
    cg.position.set(sp.x, sp.y, sp.z);
    cg.scale.setScalar(sp.s);

    const dish = new THREE.Mesh(dishGeo, mats.gold);
    const wax = new THREE.Mesh(waxGeo, waxMat);
    const drop = new THREE.Mesh(dropCrystalGeo, dropCrystalMat);
    drop.scale.set(0.68, 1.72, 0.68);
    drop.position.y = -0.22;
    cg.add(dish, wax, drop);

    // 呼应 auditorium_far.webp 的四角鎏金星托星芒
    for (let r = 0; r < 4; r++) {
      const ray = new THREE.Mesh(starRayGeo, mats.gold);
      const a = (r / 4) * Math.PI * 2;
      ray.position.set(Math.cos(a) * 0.20, -0.02, Math.sin(a) * 0.20);
      ray.rotation.z = -Math.cos(a) * Math.PI * 0.5;
      ray.rotation.x = Math.sin(a) * Math.PI * 0.5;
      cg.add(ray);
    }

    const fOut = new THREE.Mesh(flameOuterGeo, sp.ice ? flameIceOuterMat : flameWarmOuterMat);
    fOut.position.y = 0.65;
    const fIn = new THREE.Mesh(flameInnerGeo, flameCoreMat);
    fIn.position.y = 0.66;
    cg.add(fOut, fIn);

    let haloMat = null;
    let halo = null;
    if (glowTex) {
      haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: sp.ice ? 0x93d5ff : 0xffe094,
        transparent: true,
        opacity: 0.46,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      halo = new THREE.Sprite(haloMat);
      halo.position.y = 0.78;
      halo.scale.set(1.38, 1.38, 1);
      cg.add(halo);
    }

    candleRig.add(cg);
    candles.push({
      group: cg,
      fOut,
      fIn,
      halo,
      haloMat,
      baseY: sp.y,
      phase: i * 0.87,
      speed: 0.95 + (i % 5) * 0.14,
      amp: 0.10 + (i % 3) * 0.035,
    });
  }

  let wavePulse = 0;

  return {
    triggerCeremonyWave() {
      wavePulse = 1.0;
    },
    update(dt, elapsed, env = {}) {
      if (wavePulse > 0) wavePulse = Math.max(0, wavePulse - dt * 0.48);
      const duskF = env.duskFactor ?? 0.35;
      const nightF = env.nightFactor ?? 0;
      const flash = env.lightningFlash ?? 0;
      const lum = 0.86 + duskF * 0.20 + nightF * 0.34 + wavePulse * 0.72 + flash * 0.4;

      for (let i = 0; i < candles.length; i++) {
        const c = candles[i];
        const waveLift = wavePulse > 0.01 ? Math.sin(elapsed * 4.5 - i * 0.35) * 0.16 * wavePulse : 0;
        c.group.position.y = c.baseY + Math.sin(elapsed * c.speed + c.phase) * c.amp + waveLift;
        c.group.rotation.y = elapsed * 0.24 + c.phase;

        const flk = 0.92 + 0.10 * Math.sin(elapsed * 9.2 + c.phase * 2.1);
        c.fOut.scale.set(0.95 + 0.06 * Math.cos(elapsed * 7.4 + c.phase), flk * (1.0 + wavePulse * 0.28), 0.95);
        c.fIn.scale.set(0.96, flk * 1.04, 0.96);

        if (c.haloMat && c.halo) {
          c.haloMat.opacity = Math.min(0.92, 0.38 * lum * flk);
          const sc = 1.24 + wavePulse * 0.56 + 0.12 * flk;
          c.halo.scale.set(sc, sc, 1);
        }
      }
    },
  };
}

/**
 * R5 核心器物 ②：银蓝魔导仪典礼灯柱（H.createCarvedLanternPost · withLight: false + 顶悬冰晶 + 接触阴影）
 */
function buildCeremonialLanternPost(THREE, tracker, H, worldTex, mats, {
  height = 3.15,
  style = 'standing',
  color = 0x7dd3fc,
  idx = 0,
} = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 1.48,
    d: 1.48,
    opacity: 0.44,
    y: 0.011,
    shape: 'oval',
  }));

  // 八角雪瓷石础 + 皇家深蓝腰带 + 鎏金环
  const plinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.44, 0.26, 8)), mats.porcelain);
  plinth.position.y = 0.13;
  plinth.receiveShadow = true;
  const band = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.38, 0.075, 8)), mats.royalBlue);
  band.position.y = 0.17;
  const goldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.33, 0.022, 8, 12)), mats.gold);
  goldRim.rotation.x = Math.PI * 0.5;
  goldRim.position.y = 0.26;
  root.add(plinth, band, goldRim);

  const post = H.createCarvedLanternPost(tracker, {
    height,
    style,
    color,
    ironColor: 0x264070,
    goldTrim: true,
    withLight: false,
    withShadow: false,
  });
  post.position.y = 0.26;
  root.add(post);

  // 顶部悬浮冰蓝星晶（standing 款高悬于灯顶，double 款悬于双臂正中）
  const crystalY = style === 'double' ? (0.26 + height + 0.34) : (0.26 + height + 1.08);
  const crystalRig = new THREE.Group();
  crystalRig.position.y = crystalY;

  const crysMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xcceeff,
    emissive: new THREE.Color(color),
    emissiveIntensity: 0.85,
    roughness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const gem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.13, 0)), crysMat);
  gem.scale.set(0.8, 1.5, 0.8);
  const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.014, 8, 22)), mats.gold);
  ring.rotation.x = Math.PI * 0.38;
  crystalRig.add(gem, ring);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let haloMat = null;
  if (glowTex) {
    haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(1.45, 1.45, 1);
    crystalRig.add(halo);
  }
  root.add(crystalRig);

  return {
    group: root,
    update(elapsed, env = {}) {
      post.update(elapsed, env);
      const duskF = env.duskFactor ?? 0.35;
      const nightF = env.nightFactor ?? 0;
      const boost = 0.72 + duskF * 0.35 + nightF * 0.55;
      const breath = 0.9 + 0.1 * Math.sin(elapsed * 2.4 + idx * 1.4);
      crystalRig.position.y = crystalY + Math.sin(elapsed * 2.1 + idx) * 0.055;
      gem.rotation.y = elapsed * 1.05 + idx;
      ring.rotation.z = -elapsed * 0.75;
      crysMat.emissiveIntensity = 0.78 * boost * breath;
      if (haloMat) haloMat.opacity = Math.min(0.86, 0.34 * boost * breath);
    },
  };
}

/**
 * R5 核心器物 ③：金狮鹫《圣阿斯拉建校星典》仪典书台与精装书堆（H.createDetailedBookstack + 接触阴影）
 */
function buildFoundingCodexPedestal(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 1.82,
    d: 1.48,
    opacity: 0.44,
    y: 0.011,
    shape: 'oval',
  }));

  // 车制雪瓷石台底座与立柱（LatheGeometry）
  const standGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.52, 0.0),
    new THREE.Vector2(0.50, 0.12),
    new THREE.Vector2(0.38, 0.22),
    new THREE.Vector2(0.22, 0.34),
    new THREE.Vector2(0.18, 0.94),
    new THREE.Vector2(0.28, 1.06),
    new THREE.Vector2(0.34, 1.14),
    new THREE.Vector2(0.002, 1.16),
  ], 12));
  const stand = new THREE.Mesh(standGeo, mats.porcelain);
  stand.castShadow = true;
  stand.receiveShadow = true;
  const standBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.025, 8, 20)), mats.gold);
  standBand.rotation.x = Math.PI * 0.5;
  standBand.position.y = 0.64;
  root.add(stand, standBand);

  // 金狮鹫双翼雕花书托架
  const deskGroup = new THREE.Group();
  deskGroup.position.set(0, 1.24, 0.02);
  deskGroup.rotation.x = 0.28;

  const deskPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.07, 0.72)), mats.walnut);
  const deskRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.10, 0.04, 0.06)), mats.gold);
  deskRim.position.set(0, 0.04, 0.34);
  deskGroup.add(deskPlate, deskRim);

  // 两侧金狮鹫展翅羽饰
  const wingGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.075, 0.045));
  [-1, 1].forEach((side) => {
    for (let f = 0; f < 3; f++) {
      const w = new THREE.Mesh(wingGeo, mats.gold);
      w.position.set(side * (0.44 + f * 0.05), -0.08 - f * 0.07, 0.18 - f * 0.06);
      w.rotation.z = side * (0.42 - f * 0.16);
      w.scale.x = 1.0 - f * 0.18;
      deskGroup.add(w);
    }
  });

  // 摊开的《圣阿斯拉建校星典》厚重精装大典
  const codexRig = new THREE.Group();
  codexRig.position.set(0, 0.06, 0);
  const codexTex = createFoundingCodexTexture(THREE, tracker);
  const coverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x123482,
    roughness: 0.48,
    metalness: 0.16,
  }));
  const spreadMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(codexTex ? { map: codexTex, emissiveMap: codexTex } : { color: 0xf7efe0 }),
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.14,
    roughness: 0.64,
    side: THREE.DoubleSide,
  }));

  const coverBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.04, 0.58)), coverMat);
  // 微拱双页书纸曲面
  const pageGeo = tracker.geo(new THREE.PlaneGeometry(0.80, 0.54, 20, 4));
  pageGeo.rotateX(-Math.PI * 0.5);
  const pp = pageGeo.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const x = pp.getX(i);
    const t = Math.abs(x) / 0.40;
    pp.setY(i, 0.025 + Math.sin(t * Math.PI) * 0.036 + t * 0.008);
  }
  pp.needsUpdate = true;
  pageGeo.computeVertexNormals();
  const pageMesh = new THREE.Mesh(pageGeo, spreadMat);

  // 垂出书页的皇家蓝与香槟金双丝带书签
  const ribCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.03, 0.02),
    new THREE.Vector3(0.03, 0.03, 0.30),
    new THREE.Vector3(0.05, -0.08, 0.38),
    new THREE.Vector3(0.07, -0.22, 0.42),
  ]);
  const ribbon = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 12, 0.008, 6, false)), mats.royalBlue);
  codexRig.add(coverBase, pageMesh, ribbon);
  deskGroup.add(codexRig);
  root.add(deskGroup);

  // 书台基座旁叠放的厚重精装典籍组（H.createDetailedBookstack）
  const bookstack = H.createDetailedBookstack(tracker, {
    count: 5,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 1.05,
    seed: 24,
    withShadow: true,
  });
  bookstack.position.set(0.66, 0, 0.24);
  bookstack.rotation.y = -0.42;
  root.add(bookstack);

  // 典籍上方柔光辉晕精灵
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let haloMat = null;
  let halo = null;
  if (glowTex) {
    haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 1.56, 0.08);
    halo.scale.set(1.45, 1.15, 1);
    root.add(halo);
  }

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 2.6;
    },
    update(dt, elapsed, env = {}) {
      bookstack.update(elapsed);
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const lift = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 2.6) * Math.PI) : 0;
      const nightBoost = (env.nightFactor || 0) * 0.24 + (env.duskFactor || 0) * 0.14;

      codexRig.position.y = 0.06 + lift * 0.14 + (lift > 0.01 ? Math.sin(elapsed * 5.0) * 0.014 : 0);
      spreadMat.emissiveIntensity = 0.14 + nightBoost + lift * 0.65;
      if (haloMat && halo) {
        haloMat.opacity = Math.min(0.82, 0.20 + nightBoost * 0.35 + lift * 0.52 + 0.06 * Math.sin(elapsed * 2.5));
        const sc = 1.35 + lift * 0.65;
        halo.scale.set(sc, sc * 0.82, 1);
      }
    },
  };
}

/**
 * R5 核心器物 ④：巴洛克金框校徽/先贤星图画架（H.createOrnateFramePainting + 雪瓷雕花画座 + 接触阴影）
 */
function buildCeremonialArtEasel(THREE, tracker, H, mats, { variant = 'crest', seed = 11 } = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 2.15,
    d: 1.05,
    opacity: 0.42,
    y: 0.011,
    shape: 'rect',
  }));

  // 雪瓷基座与双雕花胡桃木立架
  const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.92, 0.18, 0.72)), mats.porcelain);
  plinth.position.y = 0.09;
  const plinthBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.96, 0.04, 0.75)), mats.gold);
  plinthBand.position.y = 0.19;
  root.add(plinth, plinthBand);

  [-0.78, 0.78].forEach((px) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 2.38, 0.12)), mats.walnut);
    post.position.set(px, 1.36, -0.06);
    const fin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.095, 0)), mats.gold);
    fin.scale.set(0.8, 1.4, 0.8);
    fin.position.set(px, 2.66, -0.06);
    root.add(post, fin);
  });
  const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76, 0.10, 0.16)), mats.walnut);
  topRail.position.set(0, 2.48, -0.06);
  const botRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76, 0.09, 0.18)), mats.walnut);
  botRail.position.set(0, 0.92, -0.02);
  root.add(topRail, botRail);

  const frame = H.createOrnateFramePainting(tracker, {
    width: 1.66,
    height: 1.24,
    frameWidth: 0.10,
    subject: 'starry',
    seed,
    frameColor: 0xe6c36b,
    withLightBar: true,
    withPointLight: false,
  });
  frame.position.set(0, 1.70, 0.02);

  // 覆嵌专属圣阿斯拉校徽 / 先贤星图高精 CanvasTexture
  const artTex = createAcademyArtPlateTexture(THREE, tracker, variant);
  let artMat = null;
  if (artTex) {
    artMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: artTex,
      emissiveMap: artTex,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.16,
      roughness: 0.42,
      metalness: 0.06,
    }));
    const face = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.36, 0.94)), artMat);
    face.position.z = 0.038;
    frame.add(face);
  }
  root.add(frame);

  return {
    group: root,
    update(elapsed, env = {}) {
      frame.update(elapsed, env);
      if (artMat) {
        artMat.emissiveIntensity = 0.14 + (env.duskFactor || 0) * 0.14 + (env.nightFactor || 0) * 0.24;
      }
    },
  };
}

/**
 * R5 核心器物 ⑤：雪瓷高脚礼典花瓶柱（LatheGeometry + 白蓝礼典花簇 H.createLayeredFoliageCluster + 香槟金缎带，严禁亮粉！）
 */
function buildCeremonialFloralColumn(THREE, tracker, H, mats, { seed = 1, scale = 1.0 } = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 1.38 * scale,
    d: 1.38 * scale,
    opacity: 0.42,
    y: 0.011,
    shape: 'oval',
  }));

  // 车制雪瓷花柱底座与高脚经典杯形花瓶（LatheGeometry）
  const columnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.34, 0.10),
    new THREE.Vector2(0.24, 0.20),
    new THREE.Vector2(0.18, 0.30),
    new THREE.Vector2(0.16, 0.92),
    new THREE.Vector2(0.26, 1.02),
    new THREE.Vector2(0.28, 1.12),
    new THREE.Vector2(0.14, 1.18),
    new THREE.Vector2(0.11, 1.30),
    new THREE.Vector2(0.26, 1.48),
    new THREE.Vector2(0.34, 1.66),
    new THREE.Vector2(0.38, 1.72),
    new THREE.Vector2(0.32, 1.72),
    new THREE.Vector2(0.20, 1.50),
    new THREE.Vector2(0.002, 1.46),
  ], 16));
  const urn = new THREE.Mesh(columnGeo, mats.porcelain);
  urn.castShadow = true;
  urn.receiveShadow = true;
  root.add(urn);

  // 皇家深蓝瓷釉腰环与香槟金花瓶口沿
  const waistRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.175, 0.024, 8, 20)), mats.royalBlue);
  waistRing.rotation.x = Math.PI * 0.5;
  waistRing.position.y = 0.62;
  const mouthGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.365, 0.022, 8, 24)), mats.gold);
  mouthGold.rotation.x = Math.PI * 0.5;
  mouthGold.position.y = 1.72;
  root.add(waistRing, mouthGold);

  // 4 条垂坠香槟金缎带弧带（优雅包绕瓶颈与柱身）
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.14, 1.24, Math.sin(a) * 0.14),
      new THREE.Vector3(Math.cos(a) * 0.24, 1.04, Math.sin(a) * 0.24),
      new THREE.Vector3(Math.cos(a) * 0.21, 0.72, Math.sin(a) * 0.21),
      new THREE.Vector3(Math.cos(a) * 0.25, 0.44, Math.sin(a) * 0.25),
    ]);
    root.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 12, 0.012, 6, false)), mats.gold));
  }

  // 纯白×冰蓝礼典花簇（H.createLayeredFoliageCluster frostBloom，绝无亮粉！）
  const blossomCluster = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 1.04,
    height: 0.86,
    depth: 1.04,
    layers: 9,
    seed: seed * 37 + 13,
    color: 0xeef7ff,
    swayAmp: 0.042,
    withShadow: false,
  });
  blossomCluster.position.y = 1.66;
  root.add(blossomCluster);

  // 顶冠 7 支立体冰蓝×雪白礼典铃兰与淡金花蕊
  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b7068, roughness: 0.76 }));
  const petalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4fbff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.26,
    roughness: 0.2,
    clearcoat: 0.85,
    side: THREE.DoubleSide,
  }));
  const bloomGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.095),
    new THREE.Vector2(0.028, 0.08),
    new THREE.Vector2(0.048, 0.04),
    new THREE.Vector2(0.068, 0.008),
    new THREE.Vector2(0.072, 0.0),
  ], 9));

  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + seed * 0.3;
    const rad = i === 0 ? 0.04 : 0.30;
    const h = i === 0 ? 0.68 : (0.48 + (i % 2) * 0.14);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.66, 0),
      new THREE.Vector3(Math.cos(a) * rad * 0.5, 1.66 + h * 0.65, Math.sin(a) * rad * 0.5),
      new THREE.Vector3(Math.cos(a) * rad, 1.66 + h, Math.sin(a) * rad),
    ]);
    const st = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 8, 0.01, 5, false)), stemMat);
    const bl = new THREE.Mesh(bloomGeo, petalMat);
    bl.position.set(Math.cos(a) * rad, 1.66 + h - 0.05, Math.sin(a) * rad);
    bl.rotation.z = -Math.cos(a) * 0.32;
    bl.rotation.x = Math.sin(a) * 0.32;
    root.add(st, bl);
  }

  if (scale !== 1.0) root.scale.setScalar(scale);

  let shimmerTimer = 0;

  return {
    group: root,
    triggerShimmer() {
      shimmerTimer = 2.4;
    },
    update(dt, elapsed, env = {}) {
      blossomCluster.update(elapsed, env);
      if (shimmerTimer > 0) shimmerTimer = Math.max(0, shimmerTimer - dt);
      const boost = shimmerTimer > 0 ? Math.sin(Math.min(1, shimmerTimer / 2.4) * Math.PI) : 0;
      petalMat.emissiveIntensity = 0.24 + (env.nightFactor || 0) * 0.32 + boost * 1.15;
    },
  };
}

/* ============================================================================
 * 细致物品与礼典微交互层主入口 enhanceProps(THREE, ctx, built)
 * ============================================================================ */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'auditorium_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  const woodRaw = worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('dark') : null;
  const mats = {
    porcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      roughness: 0.32,
      metalness: 0.06,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.03,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.36,
      metalness: 0.18,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c36b,
      roughness: 0.24,
      metalness: 0.88,
      emissive: new THREE.Color(0x9a7020),
      emissiveIntensity: 0.08,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x452a1b,
      ...(woodRaw && woodRaw.map ? { map: woodRaw.map } : {}),
      roughness: 0.66,
      metalness: 0.06,
    })),
  };

  // ==========================================================================
  // 0. 1080p 审图可逆精修：原位替换低模圆球铃兰、硬圆锥火盆焰与硬圆锥吊灯烛火
  // ==========================================================================
  const { restorers, replacedFlames, replacedFoliage } = upgradeBasePlaceholdersInPlace(
    THREE, tracker, H, worldTex, built, group
  );

  // ==========================================================================
  // 1. R5 英雄器物 ①：24 组悬浮星烛阵（零新增 PointLight，缓慢起伏呼吸）
  // ==========================================================================
  const floatingCandles = buildFloatingAstralCandles(THREE, tracker, worldTex, mats, group);

  // ==========================================================================
  // 2. R5 英雄器物 ②：4 座银蓝魔导仪典礼灯柱（H.createCarvedLanternPost · withLight: false）
  // ==========================================================================
  const lanternSpecs = [
    { x: -4.85, z: -2.55, height: 3.15, style: 'standing', color: 0x7dd3fc },
    { x:  4.85, z: -2.55, height: 3.15, style: 'standing', color: 0x7dd3fc },
    { x: -14.6, z: -2.48, height: 3.25, style: 'double',   color: 0xfde68a },
    { x:  14.6, z: -2.48, height: 3.25, style: 'double',   color: 0xfde68a },
  ];
  const ceremonialLanterns = lanternSpecs.map((sp, idx) => {
    const lp = buildCeremonialLanternPost(THREE, tracker, H, worldTex, mats, {
      height: sp.height,
      style: sp.style,
      color: sp.color,
      idx,
    });
    lp.group.position.set(sp.x, 0, sp.z);
    group.add(lp.group);
    return lp;
  });

  // ==========================================================================
  // 3. R5 英雄器物 ③：金狮鹫《圣阿斯拉建校星典》仪典讲台与精装典籍书堆
  // ==========================================================================
  const foundingCodex = buildFoundingCodexPedestal(THREE, tracker, H, worldTex, mats);
  foundingCodex.group.position.set(-3.25, 0, -1.95);
  foundingCodex.group.rotation.y = 0.24;
  group.add(foundingCodex.group);

  // ==========================================================================
  // 4. R5 英雄器物 ④：2 座巴洛克金框校徽与先贤星图画架（H.createOrnateFramePainting）
  // ==========================================================================
  const westEasel = buildCeremonialArtEasel(THREE, tracker, H, mats, { variant: 'crest', seed: 17 });
  westEasel.group.position.set(-9.1, 0, -2.98);
  westEasel.group.rotation.y = 0.20;
  group.add(westEasel.group);

  const eastEasel = buildCeremonialArtEasel(THREE, tracker, H, mats, { variant: 'starmap', seed: 29 });
  eastEasel.group.position.set(9.1, 0, -2.98);
  eastEasel.group.rotation.y = -0.20;
  group.add(eastEasel.group);

  // ==========================================================================
  // 5. R5 英雄器物 ⑤：6 座观礼席雪瓷高脚花饰柱列（纯雪白×冰蓝×香槟金，零粉红！）
  // ==========================================================================
  const floralColSpecs = [
    { x: -5.25, z: 2.75, scale: 1.00, seed: 11 },
    { x:  5.25, z: 2.75, scale: 1.00, seed: 23 },
    { x: -10.8, z: 2.75, scale: 0.96, seed: 37 },
    { x:  10.8, z: 2.75, scale: 0.96, seed: 53 },
    { x: -16.2, z: 2.65, scale: 0.94, seed: 67 },
    { x:  16.2, z: 2.65, scale: 0.94, seed: 79 },
  ];
  const floralColumns = floralColSpecs.map((sp) => {
    const fc = buildCeremonialFloralColumn(THREE, tracker, H, mats, sp);
    fc.group.position.set(sp.x, 0, sp.z);
    group.add(fc.group);
    return fc;
  });

  // ==========================================================================
  // 6. R6 次级微细节与礼典仪式感：纹章挂旗、星穹花瓣、烫金节目单与观礼席流程册
  // ==========================================================================
  const galleryBanners = [];
  const bannerSpecs = [
    { x: -12.4, y: 4.32, z: -7.24, ry: 0, w: 0.88, h: 2.45, emblem: 'crystal', phase: 0.5 },
    { x:  12.4, y: 4.32, z: -7.24, ry: 0, w: 0.88, h: 2.45, emblem: 'crystal', phase: 1.4 },
    { x: -17.8, y: 4.32, z: -7.24, ry: 0, w: 0.84, h: 2.35, emblem: 'crest',   phase: 2.3 },
    { x:  17.8, y: 4.32, z: -7.24, ry: 0, w: 0.84, h: 2.35, emblem: 'crest',   phase: 3.1 },
    { x: -20.8, y: 5.55, z: -3.25, ry:  Math.PI * 0.5, w: 0.92, h: 2.65, emblem: 'crystal', phase: 3.9 },
    { x:  20.8, y: 5.55, z: -3.25, ry: -Math.PI * 0.5, w: 0.92, h: 2.65, emblem: 'crystal', phase: 4.7 },
  ];
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const ban = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: '#1658eb',
      accentColor: '#e6c36b',
      emblem: bs.emblem,
      pleats: 3,
      foldDepth: 0.068,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    ban.position.set(bs.x, bs.y, bs.z);
    ban.rotation.y = bs.ry;
    group.add(ban);
    galleryBanners.push({ handle: ban, phase: bs.phase });
  }

  // 毯边与高台阶前的白蓝星穹花瓣（冰蓝雪白定色，彻底规避粉红色！）与蓝漆烫金典礼节目单
  const scatters = [];
  const petalSpecs = [
    { x: -2.45, z: -1.85, count: 16, width: 1.85, depth: 1.15, scale: 0.92, seed: 301 },
    { x:  2.45, z: -1.85, count: 16, width: 1.85, depth: 1.15, scale: 0.92, seed: 313 },
    { x: -6.8,  z:  2.22, count: 14, width: 4.20, depth: 0.65, scale: 0.88, seed: 331 },
    { x:  6.8,  z:  2.22, count: 14, width: 4.20, depth: 0.65, scale: 0.88, seed: 347 },
    { x:  0.0,  z:  2.35, count: 12, width: 3.40, depth: 0.68, scale: 0.85, seed: 359 },
  ];
  for (let i = 0; i < petalSpecs.length; i++) {
    const ps = petalSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'petals',
      count: ps.count,
      width: ps.width,
      depth: ps.depth,
      scale: ps.scale,
      color: 0xdcf2ff, // 冰白雪蓝色偏，确保压过粉色基底保持冰蓝雪瓷圣堂色调
      seed: ps.seed,
      y: 0.020,
    });
    // 将实例色彩统一校准为纯白 / 冰蓝 / 淡香槟金礼典星瓣，杜绝任何亮粉色块
    if (sc.mesh && sc.mesh.instanceColor) {
      const pureCols = [
        new THREE.Color(0xf8fbff),
        new THREE.Color(0xdbeafe),
        new THREE.Color(0xbae6fd),
        new THREE.Color(0xfef3c7),
      ];
      for (let k = 0; k < ps.count; k++) {
        sc.mesh.setColorAt(k, pureCols[(k + i) % pureCols.length]);
      }
      sc.mesh.instanceColor.needsUpdate = true;
    }
    sc.position.set(ps.x, 0, ps.z);
    group.add(sc);
    scatters.push(sc);
  }

  const programPaperSpecs = [
    { x: -3.25, z: -1.15, count: 6, width: 1.65, depth: 0.95, scale: 0.94, color: 0x1658eb, seed: 401 },
    { x:  4.55, z:  2.15, count: 7, width: 1.85, depth: 0.95, scale: 0.96, color: 0x1658eb, seed: 419 },
    { x:  6.55, z: -1.65, count: 5, width: 1.45, depth: 0.90, scale: 0.92, color: 0x1d4ed8, seed: 433 },
  ];
  for (let i = 0; i < programPaperSpecs.length; i++) {
    const pp = programPaperSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'papers',
      count: pp.count,
      width: pp.width,
      depth: pp.depth,
      scale: pp.scale,
      color: pp.color,
      seed: pp.seed,
      y: 0.022,
    });
    sc.position.set(pp.x, 0, pp.z);
    group.add(sc);
    scatters.push(sc);
  }

  // 观礼席第一排坐垫上遗留的 8 册烫金典礼流程册与 4 束白蓝铃兰小胸花（y = 0.87, z = -4.15）
  const bookletMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfaf2e1, roughness: 0.78 }));
  const bookletGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.018, 0.30));
  const bookletTrimGeo = tracker.geo(new THREE.BoxGeometry(0.244, 0.020, 0.045));
  const corsageGeo = tracker.geo(new THREE.OctahedronGeometry(0.042, 0));
  const corsageMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef7ff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.28,
    roughness: 0.32,
  }));

  const seatBookletXs = [-13.4, -10.8, -8.2, -6.5, 6.5, 8.2, 10.8, 13.4];
  for (let i = 0; i < seatBookletXs.length; i++) {
    const bx = seatBookletXs[i];
    const bg = new THREE.Group();
    bg.position.set(bx, 0.87, -4.15);
    bg.rotation.y = (i % 2 === 0 ? 0.24 : -0.28);
    const bk = new THREE.Mesh(bookletGeo, bookletMat);
    const bTrim = new THREE.Mesh(bookletTrimGeo, mats.royalBlue);
    bTrim.position.z = -0.10;
    const bSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 8)), mats.gold);
    bSeal.position.set(0.05, 0.012, 0.06);
    bg.add(bk, bTrim, bSeal);

    if (i % 2 === 0) {
      const cors = new THREE.Mesh(corsageGeo, corsageMat);
      cors.position.set(-0.08, 0.032, 0.04);
      bg.add(cors);
    }
    group.add(bg);
  }

  // ==========================================================================
  // 7. R7 局部蓝金星穹光尘（环绕《建校星典》与悬浮星烛弧）
  // ==========================================================================
  const localMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 34 : 68,
    width: 14.5,
    height: 5.2,
    depth: 5.4,
    colors: [0xfde68a, 0xfff8dc, 0x93c5fd, 0xe0f2fe],
    size: 19,
    opacity: 0.58,
    speed: 0.22,
    seed: 809,
  });
  localMotes.position.set(0, 3.8, -1.6);
  group.add(localMotes);

  // ==========================================================================
  // 8. R8 原著第二卷克制西幻 [E] 微交互（3 处，距基底全部交互/出口 >= 2.9m）
  // ==========================================================================
  const codexLore = [
    '翻开《圣阿斯拉建校星典》扉页，烫金古体铭文映着星烛微光：「以星穹为穹，以寒霜为镜——凡踏入此殿者，皆以求真之心立誓。」',
    '书页旁留着几行清秀的新生报到墨迹，记载着十二岁入学那年开学典礼的钟声、水冰分院授徽礼，以及全礼堂一齐点亮的悬浮星烛。',
    '蓝金丝带书签正停在《七贤训诫》一章：「天赋只是推开殿门的微风，唯日复一日的沉心修炼，方能望见苍穹之上的星海。」',
  ];

  const flowerProgramLore = [
    '拾起花柱旁一张皇家蓝火漆封缄的烫金典礼节目单——上面依次列着：迎新星烛齐明、新生分院宣誓、以及魔法史特别讲座。',
    '雪瓷高脚花柱上插满清冽的纯白与冰蓝北极铃兰，垂坠着香槟金缎带；微风拂过时，仿佛飘来冬末礼堂初启时的静谧花香。',
    '前排观礼席上还留着新生遗落的烫金流程册，扉页角落画着一只小小的冰晶雪花——或许是某位水冰系一年级生在典礼上悄悄勾画的吧。',
  ];

  const domeGazeLore = [
    '仰望大礼堂高穹，巨型蓝金星象仪正随星轨缓缓进动，十二星宿菱晶与二十四支悬浮星烛交相辉映，宛如置身静谧星海。',
    '细碎的蓝金星尘沿高耸哥特彩窗倾泻而下——据说每逢开学盛典与毕业仪典，穹顶星象仪都会与《七座山》星图同频共鸣。',
    '在这里深吸一口清凉的圣堂空气，连悬浮在半空的星烛也应和着魔力律动轻柔起伏，将整座圣阿斯拉的静雅与宏大尽收眼底。',
  ];

  let codexIdx = 0;
  let flowerIdx = 0;
  let domeIdx = 0;

  const interactables = [
    {
      id: 'asra_founding_star_codex',
      label: '翻阅《圣阿斯拉建校星典》',
      prompt: '按 [E] 翻阅《圣阿斯拉建校星典》 · 诵读新生入学誓词',
      x: -3.25,
      z: -1.15,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('paper');
        foundingCodex.triggerInspect();
        pulse({ color: 0x93c5fd, intensity: 3.6, x: -3.25, y: 1.8, z: -1.95 });
        msg(codexLore[codexIdx % codexLore.length], 4800);
        codexIdx++;
      },
    },
    {
      id: 'ceremonial_flower_program',
      label: '查看仪典花柱与典礼节目单',
      prompt: '按 [E] 端详白蓝礼典花柱与烫金开学典礼节目单',
      x: 4.15,
      z: 2.05,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('chime');
        if (floralColumns[1]) floralColumns[1].triggerShimmer();
        if (floralColumns[0]) floralColumns[0].triggerShimmer();
        pulse({ color: 0xfde68a, intensity: 3.4, x: 5.25, y: 2.2, z: 2.75 });
        msg(flowerProgramLore[flowerIdx % flowerProgramLore.length], 4800);
        flowerIdx++;
      },
    },
    {
      id: 'astral_dome_observatory_gaze',
      label: '仰观穹顶蓝金星象仪',
      prompt: '按 [E] 驻足长廊 · 仰观穹顶蓝金星象仪与悬浮星烛阵',
      x: -10.8,
      z: 1.85,
      radius: 1.85,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('crystal');
        floatingCandles.triggerCeremonyWave();
        pulse({ color: 0x7dd3fc, intensity: 4.5, x: -10.8, y: 6.4, z: -1.6 });
        msg(domeGazeLore[domeIdx % domeGazeLore.length], 5000);
        domeIdx++;
      },
    },
  ];

  // 为 3 处新增微交互配置统一地面星光光环符印
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: idx === 1 ? 0xfde68a : 0x7dd3fc,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
    group.add(mk.group);
    return mk;
  });

  // ==========================================================================
  // 零 GC 每帧动态联动 update(dt, elapsed, env) 与 100% 可逆 dispose()
  // ==========================================================================
  const draftEnv = { windStrength: 0.2 };

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.08, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.22;

    // 1. 原位替换后的高精泪滴圣火/吊灯焰 & 铃兰花簇动画
    for (let i = 0; i < replacedFlames.length; i++) {
      const rf = replacedFlames[i];
      const f = 0.90 + 0.14 * Math.sin(safeElapsed * 10.6 + rf.phase);
      if (rf.kind === 'brazier') {
        rf.fOut.scale.set(0.94 + 0.08 * Math.cos(safeElapsed * 8.4 + rf.phase), f, 0.94);
        rf.fIn.scale.set(0.96, f * 1.06, 0.96);
      } else if (rf.mesh) {
        rf.mesh.scale.set(0.95, f, 0.95);
      }
    }
    for (let i = 0; i < replacedFoliage.length; i++) {
      replacedFoliage[i].update(safeElapsed, env);
    }

    // 2. 24 组悬浮星烛阵起伏呼吸与仪式波纹
    floatingCandles.update(safeDt, safeElapsed, env);

    // 3. 4 座银蓝魔导礼灯柱、建校星典讲台、双巴洛克画架与 6 座花饰柱列
    for (let i = 0; i < ceremonialLanterns.length; i++) {
      ceremonialLanterns[i].update(safeElapsed, env);
    }
    foundingCodex.update(safeDt, safeElapsed, env);
    westEasel.update(safeElapsed, env);
    eastEasel.update(safeElapsed, env);
    for (let i = 0; i < floralColumns.length; i++) {
      floralColumns[i].update(safeDt, safeElapsed, env);
    }

    // 4. 皇家蓝金纹章廊旗轻摆、地面花瓣/节目单散落与局部光尘
    draftEnv.windStrength = 0.16 + wind * 0.34;
    for (let i = 0; i < galleryBanners.length; i++) {
      galleryBanners[i].handle.update(safeElapsed + galleryBanners[i].phase, draftEnv);
    }
    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(safeElapsed, env);
    }
    localMotes.update(safeDt, safeElapsed, env);

    // 5. 新增 [E] 微交互地面光环符印呼吸旋转
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(safeElapsed);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    replacedFlames.length = 0;
    replacedFoliage.length = 0;
    tracker.dispose();
  }

  return {
    group,
    interactables,
    update,
    dispose,
  };
}
