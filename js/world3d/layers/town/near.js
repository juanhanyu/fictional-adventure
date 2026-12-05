/**
 * layers/town/near.js — 利维莫尔镇 · 电影级前景框景与中景建筑精修层
 *
 * 严格遵循零 import、只增不减、不遮挡步行中心线与 4 处出口、零新增 PointLight 铁律：
 *   1. 电影级 HD-2D 前景框景（z >= walkBounds.maxZ + 0.7）：
 *      - 左右对称斜角哥特石柱/拱角边饰（H.createExtrudedGothicArch 局部框架 + 运河石墩基础）
 *      - 滨水南岸铸铁卷草护栏分段（InstancedMesh 高效合批，含矛尖与鎏金花饰）
 *      - 左右上方自然斜探入镜的多层手绘枫叶枝桠与紫藤/常春藤花藤（H.createLayeredFoliageCluster + 风摆 sway）
 *   2. 中景滨水建筑与湿石路面精修：
 *      - 4 处高反光有机积水倒影滩（H.createWetPuddleMirror，联动雨势涟漪与主角踏水波纹）
 *      - 北岸商铺/礼拜堂/石拱门廊/石桥/钟楼斜角哥特拱窗框 + 檐下精雕哥特垂饰托架 + 窗台垂藤
 *      - 4 座白色八角花盆低模绿球可逆掩隐并换装手绘多层花丛与垂藤（dispose 完好恢复）
 *      - 东/西拱桥桥头台阶 + 亲水石阶码头修边 + 运河水线湿痕苔带 + 暖琥珀水岸倒影微晕（零 PointLight）
 *      - 悬垂皇家蓝/暖金商铺与礼拜堂纹章旗帜（H.createDrapedFabricBanner）
 *      - 建筑、扶壁、桥墩、桥头旗杆、南岸石墩护栏、木挑台、路灯与树脚全量接触阴影（H.createContactShadowDecal）
 *      - 斜射水岸与彩窗光柱的柔光微尘（H.createSunbeamDustMotes，精细响应雨天/黄昏层次）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 自绘运河水岸倒影波纹光晕贴图（垂直拉长碎波光晕，Node 无头环境返回 null 回退 glowDisc） */
function createWaterReflectionHaloTex(THREE, tracker) {
  const c = makeSafeCanvas(128, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 128, 256);

  // 主体柔光椭圆
  const g = ctx.createRadialGradient(64, 128, 6, 64, 128, 120);
  g.addColorStop(0.0, 'rgba(255, 250, 232, 0.92)');
  g.addColorStop(0.32, 'rgba(255, 224, 158, 0.56)');
  g.addColorStop(0.70, 'rgba(255, 198, 120, 0.16)');
  g.addColorStop(1.0, 'rgba(255, 198, 120, 0.0)');
  ctx.save();
  ctx.translate(64, 128);
  ctx.scale(0.52, 1.0);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 横向碎波高光纹（模拟水面灯影涟漪切分）
  for (let i = 0; i < 16; i++) {
    const y = 26 + i * 13;
    const dist = Math.abs(y - 128) / 110;
    const w = (1.0 - dist * 0.72) * 42;
    const a = Math.max(0, (1.0 - dist) * 0.42);
    ctx.fillStyle = `rgba(255, 245, 214, ${a.toFixed(3)})`;
    ctx.fillRect(64 - w * 0.5, y, w, 3.2);
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 自绘运河石堤水线潮湿暗痕与细苔条带贴图（无缝水平重复，Node 无头环境安全返回 null） */
function createWaterlineMossTex(THREE, tracker) {
  const c = makeSafeCanvas(512, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 512, 128);

  // 底部湿润深石水渍渐变（贴近水面最暗湿，向上羽化消失）
  const damp = ctx.createLinearGradient(0, 0, 0, 128);
  damp.addColorStop(0.0, 'rgba(18, 28, 44, 0.0)');
  damp.addColorStop(0.28, 'rgba(20, 34, 50, 0.24)');
  damp.addColorStop(0.68, 'rgba(16, 30, 42, 0.62)');
  damp.addColorStop(0.92, 'rgba(12, 26, 36, 0.78)');
  damp.addColorStop(1.0, 'rgba(12, 24, 34, 0.45)');
  ctx.fillStyle = damp;
  ctx.fillRect(0, 0, 512, 128);

  // 细碎有机水线青苔斑点（左右对称绘制保证无缝循环）
  let s = 92717;
  const rng = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 54; i++) {
    const x = rng() * 512;
    const y = 52 + rng() * 64;
    const rx = 12 + rng() * 34;
    const ry = 5 + rng() * 14;
    const alpha = 0.14 + rng() * 0.22;
    const mossCol = i % 3 === 0 ? '42, 74, 56' : '28, 56, 48';
    for (const ox of [0, -512, 512]) {
      const cx = x + ox;
      if (cx + rx < 0 || cx - rx > 512) continue;
      ctx.save();
      ctx.translate(cx, y);
      ctx.scale(1, ry / rx);
      const rg = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
      rg.addColorStop(0.0, `rgba(${mossCol}, ${alpha.toFixed(3)})`);
      rg.addColorStop(1.0, `rgba(${mossCol}, 0.0)`);
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 水面接触处极细白沫水痕
  ctx.fillStyle = 'rgba(210, 232, 250, 0.28)';
  ctx.fillRect(0, 114, 512, 4);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(9, 1);
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'town_near_layer';

  const walkBounds = (meta && meta.walkBounds) || { minX: -24, maxX: 24, minZ: -2.6, maxZ: 2.8 };
  const fgEdgeZ = walkBounds.maxZ + 0.7; // 3.50（紧贴南侧石砌护岸外缘）

  // 辅助材质（全部交由 tracker 管理，严禁把 worldTex 共享贴图塞进 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6eef8,
    bumpMap: bumpAshlar,
    bumpScale: 0.022,
    roughnessMap: roughAshlar,
    roughness: 0.66,
    metalness: 0.06,
  }));

  const quayPlinthMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8f9db3,
    bumpMap: bumpAshlar,
    bumpScale: 0.028,
    roughness: 0.80,
    metalness: 0.08,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1b2331,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.36,
    metalness: 0.86,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    roughness: 0.28,
    metalness: 0.88,
  }));

  const darkBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x36241a,
    bumpMap: bumpWood,
    bumpScale: 0.024,
    roughness: 0.86,
    metalness: 0.03,
  }));

  const sconceGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff7dc,
    emissive: new THREE.Color(0xffcf70),
    emissiveIntensity: 1.45,
    roughness: 0.14,
  }));

  // 动画集合与可逆掩隐清单
  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];
  const waterHaloEntries = [];
  const maskedPlanterBlobs = [];

  /* ==========================================================================
   * 【一】电影级前景框景（z: 3.50 ~ 7.30，供 HD-2D 移轴虚化吃景深，严禁挡中央视野）
   * ========================================================================== */

  // 1. 左右对称斜角哥特石柱/拱角边饰框架（主景双翼 + 东西两端街景收边翼）
  //    通过局部斜角拱框锚定运河水下石墩，仅在屏幕极左右边缘与上角勾勒景深画框
  function addForegroundArchWing(x, z, rotY, opts = {}) {
    const {
      width = 2.4,
      height = 6.3,
      frameWidth = 0.40,
      depth = 0.50,
      hasSconce = true,
    } = opts;

    const wing = new THREE.Group();
    wing.position.set(x, -0.15, z);
    wing.rotation.y = rotY;

    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.58,
      color: 0xdde6f3,
      accentColor: 0xe8c776,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    wing.add(arch);

    // 运河水下实心石砌墩台（下探至 y = -0.95 穿入水面 -0.52，杜绝任何悬空）
    const spanW = width + frameWidth * 2 + 0.55;
    const pierBody = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 0.96, depth + 0.52)),
      quayPlinthMat
    );
    pierBody.position.set(0, -0.46, 0);
    pierBody.receiveShadow = true;

    const pierCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.16, 0.16, depth + 0.66)),
      porcelainMat
    );
    pierCap.position.set(0, 0.04, 0);
    pierCap.receiveShadow = true;
    wing.add(pierBody, pierCap);

    // 拱角底部低矮铸铁卷草护栏边饰（高度 0.78m，点缀底角景深虚化）
    const railTop = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width + 0.06, 0.06, 0.08)),
      ironMat
    );
    railTop.position.set(0, 0.80, 0);
    const railBot = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width + 0.06, 0.05, 0.07)),
      ironMat
    );
    railBot.position.set(0, 0.22, 0);
    wing.add(railTop, railBot);

    const scrollGeo = tracker.geo(new THREE.TorusGeometry(0.18, 0.022, 6, 14));
    const picketGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.02, 0.60, 6));
    const count = 5;
    for (let i = 0; i < count; i++) {
      const fx = -width * 0.40 + (i / (count - 1)) * width * 0.80;
      const pk = new THREE.Mesh(picketGeo, ironMat);
      pk.position.set(fx, 0.50, 0);
      wing.add(pk);
      if (i < count - 1) {
        const sc = new THREE.Mesh(scrollGeo, ironMat);
        sc.position.set(fx + (width * 0.80) / ((count - 1) * 2), 0.52, 0);
        wing.add(sc);
      }
    }

    // 内侧柱身精致铸铁壁灯饰件（零 PointLight，纯自发光供 Bloom 柔和散景）
    if (hasSconce) {
      const innerSign = x < 0 ? 1 : -1;
      const jambX = innerSign * (width * 0.5 + frameWidth * 0.5);
      const arm = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.28, 0.05, 0.05)),
        ironMat
      );
      arm.position.set(jambX - innerSign * 0.26, 2.72, depth * 0.36);
      const cap = new THREE.Mesh(
        tracker.geo(new THREE.ConeGeometry(0.14, 0.16, 6)),
        ironMat
      );
      cap.position.set(jambX - innerSign * 0.38, 2.90, depth * 0.36);
      const crystal = new THREE.Mesh(
        tracker.geo(new THREE.OctahedronGeometry(0.11, 0)),
        sconceGlowMat
      );
      crystal.position.set(jambX - innerSign * 0.38, 2.74, depth * 0.36);
      wing.add(arm, cap, crystal);
    }

    group.add(wing);
    return wing;
  }

  // 主画面左右对称前景斜角拱框（严格守在主视野外侧边缘，near/props/far 相机均无遮挡）
  addForegroundArchWing(-6.05, fgEdgeZ + 2.25, 0.56, { width: 2.4, height: 6.3, frameWidth: 0.40, depth: 0.50 });
  addForegroundArchWing(6.05, fgEdgeZ + 2.25, -0.56, { width: 2.4, height: 6.3, frameWidth: 0.40, depth: 0.50 });

  // 街区东西远端对称前景斜角拱框（漫游至西商铺或东钟楼时延续电影级画框感）
  addForegroundArchWing(-23.8, fgEdgeZ + 1.95, 0.54, { width: 2.3, height: 6.1, frameWidth: 0.36, depth: 0.46, hasSconce: false });
  addForegroundArchWing(23.8, fgEdgeZ + 1.95, -0.54, { width: 2.3, height: 6.1, frameWidth: 0.36, depth: 0.46, hasSconce: false });

  // 2. 南岸滨水铸铁卷草护栏分段（z = fgEdgeZ = 3.50，精准填补石墩间隙并避开西侧观景木挑台）
  //    采用 InstancedMesh 合批渲染，零额外 draw call 负担，下沿自然吃进移轴前景虚化
  const railBays = [
    [-21.75, -18.25],
    [-17.75, -14.25],
    [-4.95, -1.85],
    [-1.35, 1.55],
    [2.05, 5.15],
    [5.65, 10.35],
    [10.85, 14.55],
    [15.05, 18.95],
    [19.45, 22.55],
  ];

  const barTransforms = [];
  const picketTransforms = [];
  const finialTransforms = [];
  const scrollTransforms = [];
  const rosetteTransforms = [];
  const newelTransforms = [];

  const railZ = fgEdgeZ + 0.02; // 3.52，紧靠南护岸压顶外侧，不侵入步行区
  for (let b = 0; b < railBays.length; b++) {
    const [x0, x1] = railBays[b];
    const len = x1 - x0;
    const mid = (x0 + x1) * 0.5;

    // 顶栏、中栏、底栏三道横向铸铁线脚
    barTransforms.push({ x: mid, y: 0.80, z: railZ, sx: len, sy: 0.055, sz: 0.075 });
    barTransforms.push({ x: mid, y: 0.62, z: railZ, sx: len, sy: 0.036, sz: 0.05 });
    barTransforms.push({ x: mid, y: 0.16, z: railZ, sx: len, sy: 0.048, sz: 0.068 });

    // 两端细长铸铁立柱衔接石墩
    newelTransforms.push({ x: x0 + 0.06, y: 0.46, z: railZ });
    newelTransforms.push({ x: x1 - 0.06, y: 0.46, z: railZ });

    const pickets = Math.max(5, Math.round(len / 0.38));
    const step = (len - 0.24) / Math.max(1, pickets - 1);
    for (let i = 0; i < pickets; i++) {
      const px = x0 + 0.12 + i * step;
      picketTransforms.push({ x: px, y: 0.49, z: railZ });
      finialTransforms.push({ x: px, y: 0.875, z: railZ });

      // 栏间卷草圆环与交错鎏金星花
      if (i < pickets - 1) {
        const cx = px + step * 0.5;
        scrollTransforms.push({ x: cx, y: 0.71, z: railZ, sc: 0.72 });
        if (i % 2 === 0) {
          scrollTransforms.push({ x: cx, y: 0.39, z: railZ, sc: 1.05 });
          rosetteTransforms.push({ x: cx, y: 0.39, z: railZ + 0.015 });
        }
      }
    }
  }

  const tmpObj = new THREE.Object3D();

  function buildInstanced(geo, mat, list, applyFn) {
    if (!list.length) return null;
    const inst = new THREE.InstancedMesh(tracker.geo(geo), mat, list.length);
    for (let i = 0; i < list.length; i++) {
      tmpObj.position.set(0, 0, 0);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.scale.set(1, 1, 1);
      applyFn(tmpObj, list[i]);
      tmpObj.updateMatrix();
      inst.setMatrixAt(i, tmpObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
    return inst;
  }

  buildInstanced(new THREE.BoxGeometry(1, 1, 1), ironMat, barTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(new THREE.CylinderGeometry(0.015, 0.017, 0.66, 6), ironMat, picketTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(new THREE.ConeGeometry(0.032, 0.11, 5), goldMat, finialTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(new THREE.TorusGeometry(0.115, 0.016, 6, 14), ironMat, scrollTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.setScalar(it.sc);
  });
  buildInstanced(new THREE.OctahedronGeometry(0.042, 0), goldMat, rosetteTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(new THREE.CylinderGeometry(0.036, 0.044, 0.86, 8), ironMat, newelTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });

  // 3. 左右上方斜探入镜的多层手绘叶簇枝桠与花藤（H.createLayeredFoliageCluster canopy + vine）
  function addOverhangingBoughCorner({
    rootX,
    rootY,
    rootZ,
    dirSign, // +1 表示从左侧向右探入；-1 表示从右侧向左探入
    canopyStyleA,
    canopyStyleB,
    vineStyleA,
    vineStyleB,
    seedBase,
    reach = 3.55,
  }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    // 写意弯曲深橡木斜枝（从画面外根部自然弯探入角）
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.45, 0.25),
      new THREE.Vector3(dirSign * reach * 0.36, 0.12, 0.05),
      new THREE.Vector3(dirSign * reach * 0.72, -0.22, -0.18),
      new THREE.Vector3(dirSign * reach, -0.44, -0.35),
    ]);
    const mainBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainCurve, 14, 0.095, 7, false)),
      darkBarkMat
    );
    pivot.add(mainBranch);

    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.32, 0.08, 0.04),
      new THREE.Vector3(dirSign * reach * 0.62, -0.58, -0.38),
      new THREE.Vector3(dirSign * reach * 0.86, -0.92, -0.52),
    ]);
    const subBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(subCurve, 10, 0.055, 6, false)),
      darkBarkMat
    );
    pivot.add(subBranch);

    // 主多层手绘枫叶冠簇（canopy）
    const canopyA = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: canopyStyleA,
      width: 2.95,
      height: 1.92,
      depth: 1.72,
      layers: 9,
      swayAmp: 0.06,
      seed: seedBase + 1,
      withShadow: false,
    });
    canopyA.position.set(dirSign * reach * 0.82, -0.26, -0.22);
    pivot.add(canopyA);
    foliageAnimators.push(canopyA);

    // 次层撞色红/蓝枫叶簇（呼应利维莫尔镇红蓝双色枫林标志色）
    const canopyB = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: canopyStyleB,
      width: 2.25,
      height: 1.52,
      depth: 1.45,
      layers: 7,
      swayAmp: 0.065,
      seed: seedBase + 2,
      withShadow: false,
    });
    canopyB.position.set(dirSign * reach * 0.48, -0.68, -0.44);
    pivot.add(canopyB);
    foliageAnimators.push(canopyB);

    // 垂落紫藤/蔷薇/常春藤花藤（vine，自枝头自然垂挂于画框角）
    const vineA = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vineStyleA,
      width: 1.58,
      height: 2.38,
      depth: 0.52,
      layers: 6,
      swayAmp: 0.075,
      seed: seedBase + 3,
      withShadow: false,
    });
    vineA.position.set(dirSign * reach * 0.90, -0.22, -0.34);
    pivot.add(vineA);
    foliageAnimators.push(vineA);

    const vineB = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vineStyleB,
      width: 1.28,
      height: 2.08,
      depth: 0.42,
      layers: 5,
      swayAmp: 0.068,
      seed: seedBase + 4,
      withShadow: false,
    });
    vineB.position.set(dirSign * reach * 0.56, -0.64, -0.50);
    pivot.add(vineB);
    foliageAnimators.push(vineB);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.73, dirSign });
  }

  // 主画面左上角（红枫 + 蓝枫 + 紫藤 + 常春藤）与右上角（蓝枫 + 红枫 + 紫藤 + 蔷薇藤）
  addOverhangingBoughCorner({
    rootX: -7.95,
    rootY: 6.45,
    rootZ: fgEdgeZ + 3.45,
    dirSign: 1,
    canopyStyleA: 'mapleRed',
    canopyStyleB: 'mapleBlue',
    vineStyleA: 'wisteria',
    vineStyleB: 'ivy',
    seedBase: 101,
    reach: 3.65,
  });
  addOverhangingBoughCorner({
    rootX: 7.95,
    rootY: 6.45,
    rootZ: fgEdgeZ + 3.45,
    dirSign: -1,
    canopyStyleA: 'mapleBlue',
    canopyStyleB: 'mapleRed',
    vineStyleA: 'wisteria',
    vineStyleB: 'rose',
    seedBase: 201,
    reach: 3.65,
  });

  // 街区远西与远东漫游角落探枝与垂藤（搭配远端前景哥特拱框）
  addOverhangingBoughCorner({
    rootX: -25.6,
    rootY: 6.15,
    rootZ: fgEdgeZ + 2.45,
    dirSign: 1,
    canopyStyleA: 'mapleRed',
    canopyStyleB: 'mapleBlue',
    vineStyleA: 'wisteria',
    vineStyleB: 'ivy',
    seedBase: 301,
    reach: 3.1,
  });
  addOverhangingBoughCorner({
    rootX: 25.6,
    rootY: 6.15,
    rootZ: fgEdgeZ + 2.45,
    dirSign: -1,
    canopyStyleA: 'mapleBlue',
    canopyStyleB: 'mapleRed',
    vineStyleA: 'ivy',
    vineStyleB: 'wisteria',
    seedBase: 401,
    reach: 3.1,
  });

  // 前景石墩底角低矮花灌丛（高度 < 1.05m，柔化拱柱脚缘吃前景底角景深）
  [
    { x: -5.35, z: fgEdgeZ + 1.65, style: 'frostBloom', seed: 501 },
    { x: 5.35, z: fgEdgeZ + 1.65, style: 'rose', seed: 502 },
  ].forEach((fb) => {
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: fb.style,
      width: 1.48,
      height: 0.98,
      depth: 1.15,
      layers: 6,
      swayAmp: 0.04,
      seed: fb.seed,
      withShadow: false,
    });
    bush.position.set(fb.x, -0.10, fb.z);
    group.add(bush);
    foliageAnimators.push(bush);
  });

  /* ==========================================================================
   * 【二】中景滨水建筑与湿石路面精修（4 处高反光有机积水 + 哥特拱窗 + 纹章旗 + 阴影 + 微尘）
   * ========================================================================== */

  // 1. 滨水石堤与主街 4 处高反光有机积水倒影滩（严避 4 处出口与中央八角星盘地徽）
  const puddleConfigs = [
    { x: -4.15, z: -1.35, rx: 1.72, rz: 0.92, col: 0x99c4f2, baseOp: 0.72, seed: 11 },
    { x: 3.95, z: 0.58, rx: 1.64, rz: 0.88, col: 0x96c2f0, baseOp: 0.70, seed: 23 },
    { x: -13.15, z: 1.18, rx: 1.82, rz: 0.95, col: 0xb7b2ee, baseOp: 0.68, seed: 37 },
    { x: 10.55, z: -0.92, rx: 1.78, rz: 0.94, col: 0x8fc4f0, baseOp: 0.72, seed: 51 },
  ];

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.024, // 略高于旧圆洼 0.018，零 Z-fighting
    });
    puddle.position.set(pc.x, 0, pc.z);
    group.add(puddle);
    puddleEntries.push({
      puddle,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      baseOp: pc.baseOp,
      lastStepRipple: -10,
    });
  }

  // 2. 北岸礼拜堂 / 石拱门廊 / 商铺 / 石桥 / 钟楼 斜角哥特拱窗框（H.createExtrudedGothicArch）
  const facadeArches = [
    // (a) 北境官道石拱门廊南立面（拱顶精准收于匾额 y = 4.45 下沿，绝不遮挡匾额文字）
    {
      x: 0, y: 0.02, z: -2.72, ry: 0,
      opts: { width: 2.92, height: 4.36, frameWidth: 0.28, depth: 0.24, springRatio: 0.64, tracery: false, pillarBases: true, withShadow: true, color: 0xebf2fb, accentColor: 0xe6c36c },
    },
    // (b) 哥特礼拜堂正门外重精雕尖拱门套（完整外包既有圆拱，形成多层纵深大教堂券门）
    {
      x: 0, y: 0.36, z: -6.48, ry: 0,
      opts: { width: 3.65, height: 5.55, frameWidth: 0.32, depth: 0.50, springRatio: 0.56, tracery: false, pillarBases: true, color: 0xecf2fa, accentColor: 0xe8c776 },
    },
    // (c) 哥特礼拜堂左右 4 扇彩窗外重斜角石拱窗套（完整外包既有窗框与拱冠，零重叠零穿模）
    {
      x: -5.0, y: 4.18, z: -6.52, ry: 0,
      opts: { width: 2.18, height: 5.88, frameWidth: 0.25, depth: 0.44, springRatio: 0.72, tracery: false, pillarBases: true, color: 0xe7eff9, accentColor: 0xe8c776 },
    },
    {
      x: 5.0, y: 4.18, z: -6.52, ry: 0,
      opts: { width: 2.18, height: 5.88, frameWidth: 0.25, depth: 0.44, springRatio: 0.72, tracery: false, pillarBases: true, color: 0xe7eff9, accentColor: 0xe8c776 },
    },
    {
      x: -5.0, y: 0.96, z: -6.54, ry: 0,
      opts: { width: 1.98, height: 3.32, frameWidth: 0.21, depth: 0.38, springRatio: 0.66, tracery: false, pillarBases: true, color: 0xe7eff9, accentColor: 0xe8c776 },
    },
    {
      x: 5.0, y: 0.96, z: -6.54, ry: 0,
      opts: { width: 1.98, height: 3.32, frameWidth: 0.21, depth: 0.38, springRatio: 0.66, tracery: false, pillarBases: true, color: 0xe7eff9, accentColor: 0xe8c776 },
    },
    // (d) 西段《月堇甜点魔导铺》正门尖拱石框 + 二层中窗拱框
    {
      x: -12.25, y: 0.08, z: -4.52, ry: 0,
      opts: { width: 1.24, height: 2.52, frameWidth: 0.17, depth: 0.26, springRatio: 0.64, tracery: false, pillarBases: true, color: 0xe8dfd0, accentColor: 0xe6c36c },
    },
    {
      x: -14.6, y: 4.10, z: -4.34, ry: 0,
      opts: { width: 1.18, height: 1.68, frameWidth: 0.14, depth: 0.20, springRatio: 0.58, tracery: false, pillarBases: false, color: 0xe8dfd0, accentColor: 0xe6c36c },
    },
    // (e) 西段钟表小塔楼二层花窗格哥特拱框 + 书屋花艺阁底层双拱窗框
    {
      x: -10.1, y: 4.38, z: -6.68, ry: 0,
      opts: { width: 1.08, height: 1.74, frameWidth: 0.15, depth: 0.22, springRatio: 0.58, tracery: true, pillarBases: false, color: 0xdbe5f2, accentColor: 0xe8c776 },
    },
    {
      x: -22.75, y: 0.98, z: -5.54, ry: 0,
      opts: { width: 1.04, height: 1.62, frameWidth: 0.14, depth: 0.20, springRatio: 0.60, tracery: false, pillarBases: false, color: 0xe5ddd0, accentColor: 0xe6c36c },
    },
    {
      x: -20.05, y: 0.98, z: -5.54, ry: 0,
      opts: { width: 1.04, height: 1.62, frameWidth: 0.14, depth: 0.20, springRatio: 0.60, tracery: false, pillarBases: false, color: 0xe5ddd0, accentColor: 0xe6c36c },
    },
    // (f) 东段白石拱桥桥腹尖拱石劵立面（紧贴桥底 y = -0.64 ~ +0.62，彻底消除桥下空薄感）
    {
      x: 9.33, y: -0.64, z: -3.02, ry: -0.20,
      opts: { width: 5.10, height: 1.26, frameWidth: 0.28, depth: 0.42, springRatio: 0.35, tracery: false, pillarBases: false, color: 0xe3ecf7, accentColor: 0xe8c776 },
    },
    // (g) 东段钟楼中层细长彩窗花饰哥特尖拱框
    {
      x: 19.8, y: 3.28, z: -6.44, ry: 0,
      opts: { width: 1.24, height: 3.02, frameWidth: 0.20, depth: 0.32, springRatio: 0.66, tracery: true, pillarBases: true, color: 0xe6eef8, accentColor: 0xe8c776 },
    },
  ];

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const archObj = H.createExtrudedGothicArch(tracker, fa.opts);
    archObj.position.set(fa.x, fa.y, fa.z);
    if (fa.ry) archObj.rotation.y = fa.ry;
    group.add(archObj);
    if (typeof archObj.update === 'function') gothicArchAnimators.push(archObj);
  }

  // 东段白石拱桥与西段深木拱桥水下桥墩台（夯实桥头落地感）
  const bridgeAbutments = [
    { x: 6.08, z: -3.52, ry: -0.20, mat: porcelainMat },
    { x: 13.08, z: -4.92, ry: -0.20, mat: porcelainMat },
    { x: -12.02, z: -3.68, ry: 0.22, mat: quayPlinthMat },
    { x: -5.18, z: -5.18, ry: 0.22, mat: quayPlinthMat },
  ];
  const abutGeo = tracker.geo(new THREE.BoxGeometry(1.12, 0.92, 3.28));
  const abutCapGeo = tracker.geo(new THREE.BoxGeometry(1.26, 0.14, 3.42));
  for (let i = 0; i < bridgeAbutments.length; i++) {
    const ba = bridgeAbutments[i];
    const ag = new THREE.Group();
    ag.position.set(ba.x, -0.52, ba.z);
    ag.rotation.y = ba.ry;
    const body = new THREE.Mesh(abutGeo, ba.mat);
    const cap = new THREE.Mesh(abutCapGeo, porcelainMat);
    cap.position.y = 0.48;
    ag.add(body, cap);
    group.add(ag);
  }

  /* ==========================================================================
   * 【二B】R6–R10 建筑解积木精雕：
   *   1. 4 座白色八角花盆低模绿球可逆掩隐 + 手绘多层花丛与垂藤精装替换
   *   2. 礼拜堂/商铺屋檐哥特垂饰托架、桥头石垛精雕帽饰、窗台花槽垂藤
   *   3. 东/西拱桥桥头石阶、运河亲水石阶码头修边与水线湿痕苔带
   *   4. 运河水岸暖琥珀/冰蓝倒影微晕（零 PointLight）
   * ========================================================================== */

  // 1. 可逆隐藏 scenes/town.js 中 4 座白色八角花盆上方突兀的绿色低模球与顶花球（8 个 IcosahedronGeometry）
  const planterCoords = [
    { x: -19.2, z: -2.35, bush: 'rose', flower: 'wisteria', vine: 'ivy', seed: 711 },
    { x: -6.2,  z: -2.35, bush: 'frostBloom', flower: 'rose', vine: 'wisteria', seed: 721 },
    { x: 6.0,   z: -2.35, bush: 'wisteria', flower: 'frostBloom', vine: 'ivy', seed: 731 },
    { x: 12.8,  z: -2.35, bush: 'rose', flower: 'frostBloom', vine: 'wisteria', seed: 741 },
  ];

  if (built && built.group && Array.isArray(built.group.children)) {
    const ch = built.group.children;
    for (let i = 0; i < ch.length; i++) {
      const obj = ch[i];
      if (!obj || !obj.isMesh || !obj.geometry || !obj.position) continue;
      const gType = obj.geometry.type;
      if (gType !== 'IcosahedronGeometry' && gType !== 'SphereGeometry' && gType !== 'DodecahedronGeometry') continue;
      if (Math.abs(obj.position.z - (-2.35)) > 0.25) continue;
      if (obj.position.y < 0.45 || obj.position.y > 1.15) continue;
      let hitPlanter = false;
      for (let p = 0; p < planterCoords.length; p++) {
        if (Math.abs(obj.position.x - planterCoords[p].x) < 0.25) {
          hitPlanter = true;
          break;
        }
      }
      if (hitPlanter) {
        maskedPlanterBlobs.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  // 在原位换装暗土圆盘 + 双层手绘花灌丛 + 绕盆垂藤，彻底消除塑料绿球感
  const planterSoilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c2017,
    roughness: 0.96,
    metalness: 0.02,
  }));
  const planterSoilGeo = tracker.geo(new THREE.CylinderGeometry(0.61, 0.56, 0.06, 8));
  const planterGoldRingGeo = tracker.geo(new THREE.TorusGeometry(0.64, 0.024, 6, 8));
  planterGoldRingGeo.rotateX(Math.PI * 0.5);
  planterGoldRingGeo.rotateY(Math.PI / 8);

  for (let i = 0; i < planterCoords.length; i++) {
    const pc = planterCoords[i];
    const pg = new THREE.Group();
    pg.position.set(pc.x, 0.45, pc.z);

    const soil = new THREE.Mesh(planterSoilGeo, planterSoilMat);
    const rim = new THREE.Mesh(planterGoldRingGeo, goldMat);
    rim.position.y = 0.015;
    pg.add(soil, rim);

    const baseBush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: pc.bush,
      width: 1.24,
      height: 0.64,
      depth: 1.18,
      layers: 6,
      swayAmp: 0.042,
      seed: pc.seed,
      withShadow: false,
    });
    baseBush.position.set(0, 0.02, 0);

    const topBloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: pc.flower,
      width: 1.06,
      height: 0.60,
      depth: 1.02,
      layers: 6,
      swayAmp: 0.048,
      seed: pc.seed + 3,
      withShadow: false,
    });
    topBloom.position.set(0, 0.16, 0.02);

    // 环绕花盆南侧与两侧披垂的细碎垂藤（柔化白色八角花盆石沿）
    const frontVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: pc.vine,
      width: 0.96,
      height: 0.42,
      depth: 0.16,
      layers: 4,
      swayAmp: 0.052,
      seed: pc.seed + 5,
      withShadow: false,
    });
    frontVine.position.set(0, 0.05, 0.54);

    const sideVineL = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: pc.vine,
      width: 0.66,
      height: 0.38,
      depth: 0.14,
      layers: 3,
      swayAmp: 0.048,
      seed: pc.seed + 7,
      withShadow: false,
    });
    sideVineL.position.set(-0.52, 0.04, 0.12);
    sideVineL.rotation.y = -Math.PI * 0.42;

    const sideVineR = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: pc.vine,
      width: 0.66,
      height: 0.38,
      depth: 0.14,
      layers: 3,
      swayAmp: 0.048,
      seed: pc.seed + 9,
      withShadow: false,
    });
    sideVineR.position.set(0.52, 0.04, 0.12);
    sideVineR.rotation.y = Math.PI * 0.42;

    pg.add(baseBush, topBloom, frontVine, sideVineL, sideVineR);
    group.add(pg);
    foliageAnimators.push(baseBush, topBloom, frontVine, sideVineL, sideVineR);
  }

  // 2. 礼拜堂屋檐哥特垂饰托架 + 扶壁腰线线脚 + 桥头石垛精雕帽饰（InstancedMesh 合批）
  const corbelXs = [-6.0, -5.2, -4.4, -2.3, -1.5, -0.7, 0.0, 0.7, 1.5, 2.3, 4.4, 5.2, 6.0];
  const corbelBlockTransforms = [];
  const corbelDropTransforms = [];
  const corbelBeadTransforms = [];
  for (let i = 0; i < corbelXs.length; i++) {
    const cx = corbelXs[i];
    corbelBlockTransforms.push({ x: cx, y: 11.24, z: -6.62, sx: 0.26, sy: 0.34, sz: 0.42 });
    corbelDropTransforms.push({ x: cx, y: 10.94, z: -6.58, sc: 1.0 });
    corbelBeadTransforms.push({ x: cx, y: 10.72, z: -6.58, sc: 1.0 });
  }
  // 礼拜堂 4 根扶壁中上部水平线脚冠饰
  [-6.8, -3.2, 3.2, 6.8].forEach((fx, fi) => {
    const w = (fi === 0 || fi === 3) ? 1.38 : 0.94;
    const d = (fi === 0 || fi === 3) ? 1.56 : 1.12;
    corbelBlockTransforms.push({ x: fx, y: 5.95, z: -6.75, sx: w, sy: 0.22, sz: d });
    corbelBlockTransforms.push({ x: fx, y: 9.85, z: -6.75, sx: w, sy: 0.22, sz: d });
  });
  // 北岸《月堇甜点铺》檐下雕花木托架（强化半木构檐角层次）
  const shopEaveCorbels = [];
  for (let i = 0; i < 7; i++) {
    shopEaveCorbels.push({ x: -17.6 + i * 1.0, y: 6.26, z: -4.26, sx: 0.16, sy: 0.42, sz: 0.36 });
  }
  buildInstanced(new THREE.BoxGeometry(1, 1, 1), porcelainMat, corbelBlockTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(new THREE.ConeGeometry(0.11, 0.34, 4), porcelainMat, corbelDropTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(Math.PI, Math.PI * 0.25, 0);
    o.scale.setScalar(it.sc);
  });
  buildInstanced(new THREE.OctahedronGeometry(0.068, 0), goldMat, corbelBeadTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.setScalar(it.sc);
  });
  buildInstanced(new THREE.BoxGeometry(1, 1, 1), darkBarkMat, shopEaveCorbels, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.x = 0.36;
    o.scale.set(it.sx, it.sy, it.sz);
  });

  // 桥头 4 处石垛精雕哥特帽饰（紧邻东白石桥与西木桥护岸垛角，不挡人行道）
  const pierCapSpecs = [
    { x: -11.8, z: -2.96 },
    { x: -5.4,  z: -2.96 },
    { x: 6.4,   z: -2.96 },
    { x: 12.6,  z: -2.96 },
  ];
  const stonePierPedGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.26, 0.62));
  const stonePierCrownGeo = tracker.geo(new THREE.ConeGeometry(0.32, 0.36, 4));
  const stonePierGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.08, 0));
  for (let i = 0; i < pierCapSpecs.length; i++) {
    const sp = pierCapSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(sp.x, 0.08, sp.z);
    const ped = new THREE.Mesh(stonePierPedGeo, porcelainMat);
    ped.position.y = 0.06;
    const crownL = new THREE.Mesh(stonePierCrownGeo, porcelainMat);
    crownL.rotation.y = Math.PI * 0.25;
    crownL.position.set(-0.34, 0.26, 0);
    const crownR = crownL.clone();
    crownR.position.x = 0.34;
    const gemL = new THREE.Mesh(stonePierGemGeo, goldMat);
    gemL.position.set(-0.34, 0.48, 0);
    const gemR = gemL.clone();
    gemR.position.x = 0.34;
    pg.add(ped, crownL, crownR, gemL, gemR);
    group.add(pg);
  }

  // 北岸商铺二层窗台花槽垂藤（月堇铺 3 窗 + 西书屋 2 窗 + 钟表小塔楼 1 窗）
  const windowVineSpecs = [
    { x: -16.65, y: 4.02, z: -4.16, w: 1.08, h: 0.72, style: 'wisteria', seed: 761 },
    { x: -14.60, y: 4.02, z: -4.16, w: 1.14, h: 0.84, style: 'ivy',      seed: 762 },
    { x: -12.55, y: 4.02, z: -4.16, w: 1.08, h: 0.72, style: 'wisteria', seed: 763 },
    { x: -22.75, y: 3.98, z: -5.36, w: 0.96, h: 0.68, style: 'rose',     seed: 764 },
    { x: -20.05, y: 3.98, z: -5.36, w: 0.96, h: 0.68, style: 'ivy',      seed: 765 },
    { x: -10.10, y: 4.40, z: -6.58, w: 0.92, h: 0.74, style: 'ivy',      seed: 766 },
  ];
  for (let i = 0; i < windowVineSpecs.length; i++) {
    const wv = windowVineSpecs[i];
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: wv.style,
      width: wv.w,
      height: wv.h,
      depth: 0.18,
      layers: 4,
      swayAmp: 0.056,
      seed: wv.seed,
      withShadow: false,
    });
    vine.position.set(wv.x, wv.y, wv.z);
    group.add(vine);
    foliageAnimators.push(vine);
  }

  // 3. 东/西拱桥桥头台阶 + 运河亲水石阶修边 + 全线水线湿痕苔带
  function buildBridgeEndSteps({ x, z, ry, width, mat, cheekMat, dirSign }) {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    sg.rotation.y = ry;
    for (let s = 0; s < 3; s++) {
      const stepW = width + 0.18 + s * 0.14;
      const stepH = 0.095;
      const stepD = 0.34;
      const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(stepW, stepH, stepD)), mat);
      step.position.set(dirSign * (0.20 + s * 0.28), 0.14 - s * 0.055, 0);
      step.rotation.y = Math.PI * 0.5;
      step.receiveShadow = true;
      sg.add(step);
    }
    // 两侧斜切护缘石墩
    [-width * 0.52, width * 0.52].forEach((cz) => {
      const cheek = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.28, 0.22)), cheekMat);
      cheek.position.set(dirSign * 0.42, 0.12, cz);
      sg.add(cheek);
    });
    group.add(sg);
  }
  // 东段白石拱桥南/北两桥头石阶
  buildBridgeEndSteps({ x: 6.12,  z: -3.28, ry: -0.20, width: 2.95, mat: porcelainMat, cheekMat: quayPlinthMat, dirSign: -1 });
  buildBridgeEndSteps({ x: 13.06, z: -4.96, ry: -0.20, width: 2.95, mat: porcelainMat, cheekMat: quayPlinthMat, dirSign: 1 });
  // 西段深木拱桥南/北两桥头踏步
  buildBridgeEndSteps({ x: -12.02, z: -3.38, ry: 0.22, width: 3.05, mat: darkBarkMat, cheekMat: quayPlinthMat, dirSign: -1 });
  buildBridgeEndSteps({ x: -5.18,  z: -5.16, ry: 0.22, width: 3.05, mat: darkBarkMat, cheekMat: quayPlinthMat, dirSign: 1 });

  // 运河亲水石阶小码头修边（西侧贡多拉停泊岸 x = -15.4 & 东侧凉亭对望岸 x = 16.4，探入水下）
  [-15.4, 16.4].forEach((sx) => {
    const landing = new THREE.Group();
    landing.position.set(sx, 0, -3.14);
    for (let k = 0; k < 4; k++) {
      const st = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(2.05 - k * 0.08, 0.16, 0.34)),
        k === 0 ? porcelainMat : quayPlinthMat
      );
      st.position.set(0, -0.06 - k * 0.15, -0.14 - k * 0.26);
      st.receiveShadow = true;
      landing.add(st);
    }
    [-1.08, 1.08].forEach((cx) => {
      const cheek = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.72, 1.24)), quayPlinthMat);
      cheek.position.set(cx, -0.32, -0.52);
      const bollard = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.065, 0.32, 8)), ironMat);
      bollard.position.set(cx, 0.14, -0.18);
      const bTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.06, 8, 8)), goldMat);
      bTip.position.set(cx, 0.32, -0.18);
      landing.add(cheek, bollard, bTip);
    });
    group.add(landing);
  });

  // 全线石堤与北岸台地水线湿痕苔带（紧密贴合岸墙水面交界处）
  const waterlineTex = createWaterlineMossTex(THREE, tracker);
  const waterlineMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: waterlineTex,
    color: waterlineTex ? 0xffffff : 0x1a2c3c,
    transparent: true,
    opacity: waterlineTex ? 0.88 : 0.42,
    roughness: 0.24,
    metalness: 0.10,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const waterlineSpecs = [
    { x: 0,     y: -0.34, z: 3.57,  w: 54.0, h: 0.48, ry: 0 },
    { x: 0,     y: -0.34, z: -3.17, w: 54.0, h: 0.48, ry: Math.PI },
    { x: -18.8, y: -0.34, z: -5.66, w: 16.5, h: 0.48, ry: 0 },
    { x: 0,     y: -0.34, z: -5.66, w: 17.2, h: 0.48, ry: 0 },
    { x: 17.6,  y: -0.34, z: -4.66, w: 17.8, h: 0.48, ry: 0 },
  ];
  for (let i = 0; i < waterlineSpecs.length; i++) {
    const ws = waterlineSpecs[i];
    const strip = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(ws.w, ws.h)), waterlineMat);
    strip.position.set(ws.x, ws.y, ws.z);
    if (ws.ry) strip.rotation.y = ws.ry;
    group.add(strip);
  }

  // 4. 运河暖琥珀与冰蓝水岸倒影微晕（纯自发光波纹贴花，零 PointLight！）
  const waterHaloTex = createWaterReflectionHaloTex(THREE, tracker)
    || (worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null);
  const waterHaloGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
  waterHaloGeo.rotateX(-Math.PI * 0.5);

  const waterHaloSpecs = [
    // 北岸水渠倒影微晕（对应商铺橱窗、木桥灯、礼拜堂彩窗、白石桥、喷泉凉亭与钟楼）
    { x: -19.2, z: -4.35, sx: 2.2, sz: 3.1, col: 0xffc970, baseOp: 0.24, warm: true,  phase: 0.4 },
    { x: -14.6, z: -4.20, sx: 3.2, sz: 3.6, col: 0xe6b8ff, baseOp: 0.26, warm: true,  phase: 1.1 },
    { x: -8.6,  z: -4.35, sx: 2.5, sz: 3.2, col: 0xffc86b, baseOp: 0.24, warm: true,  phase: 1.9 },
    { x: -4.8,  z: -4.35, sx: 2.4, sz: 3.4, col: 0x93c5fd, baseOp: 0.26, warm: false, phase: 2.6 },
    { x: 0.0,   z: -4.25, sx: 3.0, sz: 3.5, col: 0xffd27d, baseOp: 0.28, warm: true,  phase: 3.2 },
    { x: 4.8,   z: -4.35, sx: 2.4, sz: 3.4, col: 0x93c5fd, baseOp: 0.26, warm: false, phase: 4.0 },
    { x: 9.6,   z: -4.25, sx: 2.8, sz: 3.4, col: 0xffca72, baseOp: 0.24, warm: true,  phase: 4.7 },
    { x: 15.2,  z: -4.10, sx: 3.4, sz: 3.4, col: 0x7dd3fc, baseOp: 0.28, warm: false, phase: 5.3 },
    { x: 19.8,  z: -4.15, sx: 3.1, sz: 3.8, col: 0xffd67a, baseOp: 0.28, warm: true,  phase: 6.1 },
    // 南岸水渠路灯倒影微晕
    { x: -16.2, z: 4.45,  sx: 2.2, sz: 2.8, col: 0xffc86b, baseOp: 0.24, warm: true,  phase: 0.9 },
    { x: -4.6,  z: 4.45,  sx: 2.4, sz: 2.9, col: 0xffc86b, baseOp: 0.25, warm: true,  phase: 2.1 },
    { x: 7.2,   z: 4.45,  sx: 2.4, sz: 2.9, col: 0xffcf74, baseOp: 0.26, warm: true,  phase: 3.8 },
    { x: 12.45, z: 4.45,  sx: 2.0, sz: 2.6, col: 0xffc86b, baseOp: 0.22, warm: true,  phase: 5.0 },
    { x: 17.5,  z: 4.45,  sx: 2.2, sz: 2.8, col: 0xffc86b, baseOp: 0.22, warm: true,  phase: 5.9 },
  ];

  for (let i = 0; i < waterHaloSpecs.length; i++) {
    const wh = waterHaloSpecs[i];
    const hMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: waterHaloTex,
      color: wh.col,
      transparent: true,
      opacity: wh.baseOp,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const hMesh = new THREE.Mesh(waterHaloGeo, hMat);
    hMesh.position.set(wh.x, -0.478, wh.z);
    hMesh.scale.set(wh.sx, 1, wh.sz);
    group.add(hMesh);
    waterHaloEntries.push({
      mesh: hMesh,
      mat: hMat,
      baseX: wh.x,
      sx: wh.sx,
      sz: wh.sz,
      baseOp: wh.baseOp,
      warm: wh.warm,
      phase: wh.phase,
    });
  }

  // 3. 悬垂皇家蓝/暖金商铺与礼拜堂纹章旗帜（H.createDrapedFabricBanner，避开既有 ±3.8 旗）
  const bannerConfigs = [
    // 礼拜堂外侧扶壁（皇家蓝 + 冰晶八芒星纹章）
    { x: -6.8, y: 7.65, z: -5.92, ry: 0, w: 1.02, h: 3.10, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: true },
    { x: 6.8, y: 7.65, z: -5.92, ry: 0, w: 1.02, h: 3.10, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: true },
    // 礼拜堂内侧扶壁（深钴蓝 + 皇家盾徽）
    { x: -3.2, y: 6.75, z: -6.12, ry: 0, w: 0.88, h: 2.75, p: '#1e40af', a: '#f0cf7b', emblem: 'crest', fringe: true },
    { x: 3.2, y: 6.75, z: -6.12, ry: 0, w: 0.88, h: 2.75, p: '#1e40af', a: '#f0cf7b', emblem: 'crest', fringe: true },
    // 北境官道石拱门廊外侧（皇家蓝 + 鸢尾金纹）
    { x: -2.48, y: 3.96, z: -3.05, ry: -0.14, w: 0.62, h: 2.02, p: '#1658eb', a: '#e8c776', emblem: 'fleur', fringe: true },
    { x: 2.48, y: 3.96, z: -3.05, ry: 0.14, w: 0.62, h: 2.02, p: '#1658eb', a: '#e8c776', emblem: 'fleur', fringe: true },
    // 西段商铺暖金/靛蓝商铺纹章旗
    { x: -18.08, y: 6.00, z: -4.34, ry: 0, w: 0.78, h: 2.15, p: '#3730a3', a: '#f3d17c', emblem: 'fleur', fringe: true },
    { x: -18.72, y: 5.45, z: -5.38, ry: 0, w: 0.74, h: 1.98, p: '#b7802e', a: '#fef3c7', emblem: 'crest', fringe: false },
    { x: -8.36, y: 6.30, z: -6.68, ry: 0, w: 0.72, h: 2.20, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: false },
    // 东段钟楼双侧皇家蓝纹章垂旗
    { x: 17.62, y: 9.10, z: -6.38, ry: 0, w: 0.80, h: 2.85, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: false },
    { x: 21.98, y: 9.10, z: -6.38, ry: 0, w: 0.80, h: 2.85, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: false },
  ];

  for (let i = 0; i < bannerConfigs.length; i++) {
    const bc = bannerConfigs[i];
    const b = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bc.w,
      height: bc.h,
      primaryColor: bc.p,
      accentColor: bc.a,
      emblem: bc.emblem,
      swallowtail: true,
      fringe: bc.fringe,
      withRod: true,
      anchor: 'top',
    });
    b.position.set(bc.x, bc.y, bc.z);
    if (bc.ry) b.rotation.y = bc.ry;
    group.add(b);
    bannerAnimators.push({ banner: b, phase: i * 0.85 });
  }

  // 东段石桥东西两端独立锻铁旗杆 + 暖金/皇家蓝桥头迎风旗（坐落在北护岸外缘 z = -3.14，绝不挡路）
  const poleGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.052, 3.85, 8));
  const poleBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.18, 0.24, 8));
  const poleTipGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  [
    { x: 5.55, z: -3.12, p: '#c28b34', a: '#fff3c4', emblem: 'fleur' },
    { x: 13.35, z: -3.12, p: '#1658eb', a: '#e8c776', emblem: 'crystal' },
  ].forEach((bp, idx) => {
    const pg = new THREE.Group();
    pg.position.set(bp.x, 0, bp.z);
    const pole = new THREE.Mesh(poleGeo, ironMat);
    pole.position.y = 1.92;
    const base = new THREE.Mesh(poleBaseGeo, porcelainMat);
    base.position.y = 0.12;
    const tip = new THREE.Mesh(poleTipGeo, goldMat);
    tip.position.y = 3.92;
    pg.add(pole, base, tip);

    const b = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.66,
      height: 1.85,
      primaryColor: bp.p,
      accentColor: bp.a,
      emblem: bp.emblem,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    b.position.set(0, 3.58, 0.12);
    pg.add(b);
    group.add(pg);
    bannerAnimators.push({ banner: b, phase: 11.4 + idx * 1.3 });
  });

  // 4. 墙角、扶壁、桥墩、路灯、长椅、花坛与茶歇桌椅接触阴影贴花（H.createContactShadowDecal）
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0e1729,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // 北岸建筑台地墙角阴影（台地顶面 y = 0.08，贴花抬至 0.092）
  const northBankY = 0.092;
  [-6.8, -3.2, 3.2, 6.8].forEach((fx) => addShadow(fx, northBankY, -6.75, 2.25, 2.15, 0.44, 'rect'));
  addShadow(0, northBankY, -6.22, 6.4, 2.2, 0.38, 'rect'); // 礼拜堂石阶
  addShadow(-14.6, northBankY, -4.52, 7.5, 1.55, 0.40, 'rect'); // 月堇甜点铺墙脚
  addShadow(-21.4, northBankY, -5.56, 5.8, 1.45, 0.38, 'rect'); // 西侧书屋墙脚
  addShadow(-10.1, northBankY, -6.82, 4.0, 1.35, 0.38, 'rect'); // 钟表小塔楼墙脚
  addShadow(15.2, northBankY, -5.8, 7.6, 7.6, 0.34, 'oval'); // 绿顶喷泉凉亭八角基座
  addShadow(19.8, northBankY, -6.12, 5.9, 2.05, 0.44, 'rect'); // 钟楼塔基墙脚

  // 主街道石堤接触阴影（路面 y = 0.0，贴花设在 0.011）
  const deckY = 0.011;
  // 北境石拱门廊双墩
  addShadow(-1.92, deckY, -3.02, 1.58, 1.52, 0.44, 'rect');
  addShadow(1.92, deckY, -3.02, 1.58, 1.52, 0.44, 'rect');
  // 5 处桥头石灯笼与桥台端角
  [[-11.8, -2.55], [-5.4, -2.55], [6.4, -2.55], [12.6, -2.55], [22.4, -2.1]].forEach(([lx, lz]) => {
    addShadow(lx, deckY, lz, 1.32, 1.32, 0.40, 'oval');
  });
  // 4 座广场公园长椅
  [[-2.6, 1.95], [3.1, 1.95], [-17.6, 2.1], [14.2, 2.15]].forEach(([bx, bz]) => {
    addShadow(bx, deckY, bz, 2.45, 1.18, 0.38, 'rect');
  });
  // 4 座石雕花坛
  [-6.2, 6.0, 12.8, -19.2].forEach((fx) => addShadow(fx, deckY, -2.35, 1.65, 1.65, 0.40, 'oval'));
  // 9 盏铸铁双头路灯底座
  [
    [-21.2, -2.65], [-16.2, 2.85], [-10.5, -2.65], [-4.6, 2.85],
    [4.6, -2.65], [7.2, 2.65], [11.8, -2.65], [17.5, 2.85], [21.8, -2.65],
  ].forEach(([lx, lz]) => addShadow(lx, deckY, lz, 1.04, 1.04, 0.36, 'oval'));
  // 西侧露天茶歇圆桌与橡木桶
  addShadow(-16.8, deckY, -2.15, 2.45, 1.65, 0.38, 'oval');
  addShadow(-17.9, deckY, -2.18, 1.32, 1.12, 0.36, 'oval');
  addShadow(-11.9, deckY, -2.28, 0.96, 0.96, 0.36, 'oval');

  // R6–R10 补全所有遗漏构件的接触阴影（彻底去悬浮）
  // 东段桥头 2 根独立锻铁旗杆底座
  addShadow(5.55, deckY, -3.04, 0.78, 0.78, 0.38, 'oval');
  addShadow(13.35, deckY, -3.04, 0.78, 0.78, 0.38, 'oval');
  // 南岸 11 根白石护栏立墩脚部
  [-22, -18, -14, -5.2, -1.6, 1.8, 5.4, 10.6, 14.8, 19.2, 22.8].forEach((bx) => {
    addShadow(bx, deckY, 3.26, 0.72, 0.68, 0.36, 'oval');
  });
  // 西侧观景木挑台 5 根立柱脚部
  for (let i = -2; i <= 2; i++) {
    addShadow(-8.6 + i * 0.95, deckY, 3.18, 0.56, 0.54, 0.36, 'rect');
  }
  // 东/西拱桥南口桥头石阶与桥垛端角
  addShadow(-12.02, deckY, -2.92, 1.85, 0.92, 0.38, 'rect');
  addShadow(-5.40,  deckY, -2.92, 1.25, 0.84, 0.36, 'rect');
  addShadow(6.12,   deckY, -2.92, 1.90, 0.96, 0.38, 'rect');
  addShadow(12.60,  deckY, -2.92, 1.25, 0.84, 0.36, 'rect');
  // 北岸商铺门阶角、书屋墙阶角、礼拜堂石阶端角
  addShadow(-12.25, northBankY, -4.46, 1.65, 0.92, 0.40, 'rect');
  addShadow(-22.75, northBankY, -5.52, 1.38, 0.78, 0.36, 'rect');
  addShadow(-20.05, northBankY, -5.52, 1.38, 0.78, 0.36, 'rect');
  addShadow(-2.95,  northBankY, -6.22, 1.45, 1.85, 0.40, 'rect');
  addShadow(2.95,   northBankY, -6.22, 1.45, 1.85, 0.40, 'rect');
  // 北岸实体台地上的红蓝枫树脚部接触阴影（严格仅覆盖落在北岸石台上的树位）
  [
    [-23.0, -5.85], [-18.6, -5.85], [-11.4, -6.20], [-6.4, -10.80],
    [6.8, -5.80], [7.4, -11.20], [12.2, -7.80], [23.2, -6.20],
  ].forEach(([tx, tz]) => {
    addShadow(tx, northBankY, tz, 1.45, 1.35, 0.36, 'oval');
  });

  // 5. 斜射水岸与彩窗光柱的柔光微尘（H.createSunbeamDustMotes）
  const dustConfigs = [
    // 中央广场与运河水面斜射柔光微尘
    {
      x: 0, y: 3.55, z: -2.15, rz: -0.20,
      opts: { count: 92, width: 9.2, height: 6.0, depth: 5.0, colors: [0xffe9a8, 0xfff8e6, 0x7dd3fc, 0xbae6fd], size: 22, opacity: 0.72, speed: 0.32, seed: 601 },
    },
    // 礼拜堂左右哥特彩窗丁达尔斜光微尘
    {
      x: -4.8, y: 4.15, z: -4.65, rz: -0.26,
      opts: { count: 48, width: 3.4, height: 5.2, depth: 3.2, colors: [0x93c5fd, 0xffe9a8, 0xe0f2fe], size: 20, opacity: 0.68, speed: 0.28, seed: 602 },
    },
    {
      x: 4.8, y: 4.15, z: -4.65, rz: 0.26,
      opts: { count: 48, width: 3.4, height: 5.2, depth: 3.2, colors: [0x93c5fd, 0xffe9a8, 0xe0f2fe], size: 20, opacity: 0.68, speed: 0.28, seed: 603 },
    },
    // 西段甜点魔导铺与木桥水岸暖光微尘
    {
      x: -13.8, y: 2.95, z: -2.35, rz: -0.18,
      opts: { count: 64, width: 7.4, height: 4.8, depth: 4.2, colors: [0xffe4b5, 0xe9d5ff, 0xfde68a, 0xbae6fd], size: 20, opacity: 0.66, speed: 0.30, seed: 604 },
    },
    // 东段白石拱桥与绿顶喷泉凉亭水雾光尘
    {
      x: 13.2, y: 3.25, z: -3.15, rz: -0.16,
      opts: { count: 72, width: 8.0, height: 5.4, depth: 4.6, colors: [0x7dd3fc, 0xe0f2fe, 0xffe9a8, 0x93c5fd], size: 21, opacity: 0.70, speed: 0.34, seed: 605 },
    },
  ];

  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    group.add(dm);
    dustAnimators.push({
      motes: dm,
      baseOpacity: dc.opts.opacity,
      isWindowShaft: i === 1 || i === 2,
    });
  }

  /* ==========================================================================
   * 【三】动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */

  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 前景壁灯宝石随昼夜雷电柔和呼吸
    sconceGlowMat.emissiveIntensity = 0.75 + dusk * 0.85 + night * 1.45 + lightning * 0.9
      + Math.sin(elapsed * 2.4) * 0.12;

    // 2. 前景手绘叶簇与花藤微风摆动（调用 helper 原生 sway / update）
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.014 + wind * 0.032;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.15 + wind * 1.35) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.85 + bs.seed) * boughAmp * 0.45;
    }

    // 3. 悬垂皇家蓝/暖金纹章旗帜随风拂动
    const bannerStrength = 0.45 + wind * 1.5;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 4. 4 处有机积水镜面：联动雨势涟漪 + 湿润反光透明 + 主角踏水微涟漪
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        // 精细调优雨天/黄昏镜面层次感：晴日克制温润，雨天如镜清亮，黄昏带暮光倒影感
        const rainBoost = 0.62 + rain * 0.46 + dusk * 0.08 + lightning * 0.14;
        pe.puddle.material.opacity = Math.min(0.94, pe.baseOp * rainBoost);
        pe.puddle.material.roughness = THREE.MathUtils.lerp(0.06, 0.02, rain);
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.42) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.88) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 4B. 运河水岸暖琥珀/冰蓝倒影微晕与水线潮湿光泽更新（零 GC、零 PointLight）
    const nightWarm = 0.24 + dusk * 0.68 + night * 1.05;
    waterlineMat.roughness = THREE.MathUtils.lerp(0.28, 0.10, rain);
    for (let i = 0; i < waterHaloEntries.length; i++) {
      const wh = waterHaloEntries[i];
      const waveX = Math.sin(elapsed * (1.8 + wind * 1.4) + wh.phase) * (0.09 + wind * 0.08);
      const shimmer = 0.84 + 0.16 * Math.sin(elapsed * 3.4 + wh.phase * 1.7);
      const stretch = 1.0 + 0.08 * Math.cos(elapsed * 2.3 + wh.phase) + rain * 0.12;
      wh.mesh.position.x = wh.baseX + waveX;
      wh.mesh.scale.set(wh.sx * (1.0 + rain * 0.08), 1, wh.sz * stretch);
      const envGain = wh.warm ? (0.35 + nightWarm * 0.85) : (0.48 + dusk * 0.48 + night * 0.72 + lightning * 0.45);
      wh.mat.opacity = Math.min(0.62, wh.baseOp * envGain * shimmer);
    }

    // 5. 斜射柔光微尘粒子漂浮与雨天/黄昏精细层次联动
    const rainDamp = 1.0 - rain * 0.56;
    const duskLift = 1.0 + dusk * 0.28;
    for (let i = 0; i < dustAnimators.length; i++) {
      const da = dustAnimators[i];
      da.motes.update(dt, elapsed, safeEnv);
      if (da.motes.material && da.motes.material.uniforms && da.motes.material.uniforms.uOpacity) {
        const baseOp = da.motes.material.uniforms.uOpacity.value;
        const winKeep = da.isWindowShaft ? Math.max(0.58, rainDamp) : rainDamp;
        da.motes.material.uniforms.uOpacity.value = Math.min(
          0.95,
          baseOp * winKeep * duskLift + lightning * 0.14
        );
      }
    }

    // 6. 哥特石拱（若含彩窗则联动光强）
    for (let i = 0; i < gothicArchAnimators.length; i++) {
      gothicArchAnimators[i].update(elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedPlanterBlobs.length; i++) {
      try {
        maskedPlanterBlobs[i].obj.visible = maskedPlanterBlobs[i].prevVisible;
      } catch (_) {}
    }
    maskedPlanterBlobs.length = 0;
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    gothicArchAnimators.length = 0;
    waterHaloEntries.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
