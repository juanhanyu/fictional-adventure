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
 *      - 东/西拱桥桥头台阶 + 亲水石阶码头修边 + 运河水线湿痕苔带（零 PointLight）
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

/** 柔和分层水彩紫藤花穗贴图（羽化淡紫到象牙白渐变，彻底取代生硬紫红扁纸条） */
function createSoftWisteriaTex(THREE, tracker) {
  const w = 160;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  let s = 44219;
  const rng = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

  // 纤细柔和枝梗
  ctx.strokeStyle = 'rgba(72, 92, 74, 0.55)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 4);
  ctx.quadraticCurveTo(w * 0.54, h * 0.48, w * 0.48, h * 0.90);
  ctx.stroke();

  // 锥形下垂的分层柔和紫藤小花朵（顶部略深薰衣草紫 -> 中部柔粉紫 -> 穗尖象牙雪白）
  const stops = [
    [118, 102, 186],
    [152, 138, 214],
    [192, 180, 238],
    [228, 220, 250],
    [246, 242, 255],
  ];
  for (let i = 0; i < 68; i++) {
    const t = Math.pow(i / 67, 0.92);
    const spread = (1.0 - t * 0.78) * 38;
    const bx = w * 0.5 + (rng() - 0.5) * 2.0 * spread;
    const by = 16 + t * (h - 32) + (rng() - 0.5) * 10;
    const br = (11 + rng() * 9) * (1.05 - t * 0.46);
    const ci = Math.min(stops.length - 1, Math.floor(t * (stops.length - 0.2) + rng() * 0.6));
    const col = stops[ci];
    const g = ctx.createRadialGradient(bx, by - br * 0.15, br * 0.12, bx, by, br);
    g.addColorStop(0.0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, 0.92)`);
    g.addColorStop(0.62, `rgba(${col[0]}, ${col[1]}, ${col[2]}, 0.68)`);
    g.addColorStop(1.0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, 0.0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // 顶部点缀几片细小翠绿嫩叶衔接枝头
  for (let l = 0; l < 6; l++) {
    const lx = w * 0.5 + (l - 2.5) * 14;
    const ly = 14 + (l % 2) * 12;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate((l - 2.5) * 0.28);
    ctx.fillStyle = 'rgba(64, 114, 78, 0.78)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 柔和主角脚底双层接触阴影与湿面微倒影 CanvasTexture */
function createSoftShadowOvalTex(THREE, tracker, innerAlpha = 0.92, midAlpha = 0.42) {
  const sz = 128;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, sz, sz);
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0.0, `rgba(255, 255, 255, ${innerAlpha})`);
  g.addColorStop(0.42, `rgba(255, 255, 255, ${midAlpha})`);
  g.addColorStop(0.76, `rgba(255, 255, 255, ${(midAlpha * 0.25).toFixed(3)})`);
  g.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

function createPlayerWetReflTex(THREE, tracker) {
  const w = 128;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  // 柔和竖向拉长雪瓷银蓝人物湿面微倒影剪影（带细腻雨波横纹）
  const g = ctx.createLinearGradient(0, 12, 0, h - 10);
  g.addColorStop(0.0, 'rgba(218, 236, 255, 0.0)');
  g.addColorStop(0.16, 'rgba(202, 228, 255, 0.62)');
  g.addColorStop(0.48, 'rgba(130, 178, 240, 0.36)');
  g.addColorStop(0.82, 'rgba(92, 138, 212, 0.12)');
  g.addColorStop(1.0, 'rgba(92, 138, 212, 0.0)');
  ctx.save();
  ctx.translate(64, 128);
  ctx.scale(0.56, 1.0);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, 56, 114, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 极淡横向水波切分高光
  for (let i = 0; i < 12; i++) {
    const y = 38 + i * 16;
    const t = i / 11;
    const rw = (1.0 - t * 0.55) * 44;
    ctx.fillStyle = `rgba(235, 246, 255, ${(0.28 * (1 - t * 0.7)).toFixed(3)})`;
    ctx.fillRect(64 - rw * 0.5, y, rw, 2.4);
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 构造自然由粗渐细的弯曲枝干几何体（告别僵直等粗深棕管子） */
function createTaperedBranchGeo(THREE, tracker, curve, rStart, rEnd, segs = 16, radialSegs = 7) {
  const frames = curve.computeFrenetFrames(segs, false);
  const pos = [];
  const uvs = [];
  const idx = [];
  const pt = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    curve.getPointAt(t, pt);
    const r = rStart * Math.pow(1 - t, 0.85) + rEnd * t;
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= radialSegs; j++) {
      const a = (j / radialSegs) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      v.copy(pt).addScaledVector(N, ca * r).addScaledVector(B, sa * r);
      pos.push(v.x, v.y, v.z);
      uvs.push(j / radialSegs, t * 2.5);
    }
  }
  const stride = radialSegs + 1;
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      idx.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return tracker.geo(geo);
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
  // 仅水下石砌墩台与平砌石堤护墙（quayPlinthMat）保留 ashlar 砌石质感；拱框、帽饰、托架与白瓷线脚统一用无砖缝 plaster/marble 微颗粒
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const plasterNormal = (worldTex && worldTex.normals && worldTex.normals.plaster) || null;
  const plasterBump = (worldTex && worldTex.bumps && worldTex.bumps.plaster) || null;
  const plasterRough = (worldTex && worldTex.roughness && worldTex.roughness.plaster) || null;
  const marbleNormal = (worldTex && worldTex.normals && worldTex.normals.marble) || null;
  const marbleBump = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const marbleRough = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;

  function makeStoneSurface(kind = 'plaster', ns = 0.34, bumpScale = 0.018) {
    const isMarble = kind === 'marble';
    const nMap = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
    const bMap = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
    const rMap = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
    const out = {};
    if (nMap) {
      out.normalMap = nMap;
      out.normalScale = new THREE.Vector2(ns, ns);
    } else if (bMap) {
      out.bumpMap = bMap;
      out.bumpScale = bumpScale;
    }
    if (rMap) out.roughnessMap = rMap;
    return out;
  }

  function refineArch(arch, { kind = 'plaster', glassTheme = null } = {}) {
    if (!arch) return arch;
    if (arch.stoneMat) {
      const sm = arch.stoneMat;
      const isMarble = kind === 'marble';
      const nMap = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
      const bMap = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
      const rMap = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
      if (nMap) {
        sm.normalMap = nMap;
        sm.normalScale = new THREE.Vector2(isMarble ? 0.26 : 0.32, isMarble ? 0.26 : 0.32);
        sm.bumpMap = null;
        sm.bumpScale = 0;
      } else {
        sm.normalMap = null;
        sm.bumpMap = bMap || null;
        sm.bumpScale = 0.016;
      }
      sm.roughnessMap = rMap || null;
      sm.roughness = isMarble ? 0.64 : 0.74;
      sm.needsUpdate = true;
    }
    if (glassTheme && arch.glassMat && worldTex && typeof worldTex.stainedGlass === 'function') {
      const gTex = worldTex.stainedGlass(glassTheme);
      if (gTex) {
        const gm = arch.glassMat;
        const ud = gTex.userData || {};
        gm.map = gTex;
        gm.emissiveMap = ud.emissiveMap || gTex;
        if (ud.normalMap) {
          gm.normalMap = ud.normalMap;
          gm.normalScale = new THREE.Vector2(0.55, 0.55);
        }
        if (ud.roughnessMap) gm.roughnessMap = ud.roughnessMap;
        gm.needsUpdate = true;
      }
    }
    return arch;
  }

  const carvedMarbleRaw = worldTex && typeof worldTex.carvedMarble === 'function' ? worldTex.carvedMarble() : null;
  const carvedMarbleTex = carvedMarbleRaw && carvedMarbleRaw.isTexture ? carvedMarbleRaw : (carvedMarbleRaw && carvedMarbleRaw.map) || null;
  const darkStoneTex = worldTex && typeof worldTex.stoneWall === 'function' ? worldTex.stoneWall('dark') : null;

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8eff8,
    map: carvedMarbleTex,
    ...makeStoneSurface('marble', 0.30, 0.016),
    roughness: 0.64,
    metalness: 0.06,
  }));

  const quayPlinthMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8f9db3,
    map: darkStoneTex,
    bumpMap: bumpAshlar,
    bumpScale: 0.028,
    roughnessMap: roughAshlar,
    roughness: 0.80,
    metalness: 0.08,
  }));

  // 柔和锻铁深蓝灰（摆脱死黑监狱铁栏压迫感）
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a3548,
    bumpMap: bumpIron,
    bumpScale: 0.014,
    roughnessMap: roughIron,
    roughness: 0.38,
    metalness: 0.82,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    roughness: 0.28,
    metalness: 0.88,
  }));

  const darkBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x453124,
    bumpMap: bumpWood,
    bumpScale: 0.022,
    roughness: 0.86,
    metalness: 0.03,
  }));

  // 柔和立体分层紫藤材质 & 高清 GPT 枫叶簇贴图
  const softWisteriaTex = createSoftWisteriaTex(THREE, tracker);
  const softWisteriaMat = softWisteriaTex ? tracker.mat(new THREE.MeshStandardMaterial({
    map: softWisteriaTex,
    color: 0xf6f2ff,
    emissive: new THREE.Color(0x6d5ba8),
    emissiveIntensity: 0.10,
    transparent: true,
    opacity: 0.92,
    alphaTest: 0.14,
    roughness: 0.78,
    metalness: 0.02,
    depthWrite: false,
    side: THREE.DoubleSide,
  })) : null;
  const softWisteriaGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
  softWisteriaGeo.translate(0, -0.5, 0);

  const gptMapleRedTex = worldTex && typeof worldTex.serratedLeafCluster === 'function'
    ? worldTex.serratedLeafCluster('mapleRed')
    : null;
  const gptMapleBlueTex = worldTex && typeof worldTex.serratedLeafCluster === 'function'
    ? worldTex.serratedLeafCluster('mapleBlue')
    : null;
  const cornerMapleCardGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));

  // 动画集合与可逆掩隐清单
  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];
  const maskedPlanterBlobs = [];
  const softRacemeEntries = [];

  /** 构建柔和立体多面交叉紫藤花穗（克制点缀、柔和羽化、绝非扁纸条！） */
  function createSoftWisteriaRacemeCluster({ width = 0.78, length = 0.62, count = 4, seed = 1 } = {}) {
    const rg = new THREE.Group();
    if (!softWisteriaMat) return rg;
    let st = (seed * 9137 + 17) >>> 0;
    const r = () => { st = (st * 1664525 + 1013904223) >>> 0; return st / 4294967296; };
    for (let i = 0; i < count; i++) {
      const frac = count > 1 ? (i / (count - 1) - 0.5) : 0;
      const px = frac * width + (r() - 0.5) * 0.08;
      const pz = (r() - 0.5) * 0.12;
      const rLen = length * (0.76 + r() * 0.36);
      const rWid = rLen * (0.46 + r() * 0.12);
      const item = new THREE.Group();
      item.position.set(px, (r() - 0.5) * 0.04, pz);
      // 3 片 60° 交叉立面营造柔和饱满立体花穗体积
      for (let k = 0; k < 3; k++) {
        const card = new THREE.Mesh(softWisteriaGeo, softWisteriaMat);
        card.scale.set(rWid, rLen, 1);
        card.rotation.y = (k / 3) * Math.PI + r() * 0.35;
        card.rotation.x = (r() - 0.5) * 0.10;
        item.add(card);
      }
      rg.add(item);
      softRacemeEntries.push({ node: item, phase: r() * Math.PI * 2, speed: 1.5 + r() * 0.9 });
    }
    return rg;
  }

  /* ==========================================================================
   * 【一】电影级前景框景（z: 3.50 ~ 7.30，供 HD-2D 移轴虚化吃景深，严禁挡中央视野）
   * ========================================================================== */

  // 1. 仅保留街区极远东西端收边拱框（x = ±24.4，绝不夹死主视野！彻底删除原 ±6.05 双重挡路断拱与悬空黑棱锥壁灯！）
  function addForegroundArchWing(x, z, rotY, opts = {}) {
    const {
      width = 2.3,
      height = 6.1,
      frameWidth = 0.36,
      depth = 0.46,
    } = opts;

    const wing = new THREE.Group();
    wing.position.set(x, -0.15, z);
    wing.rotation.y = rotY;

    const arch = refineArch(H.createExtrudedGothicArch(tracker, {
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
    }), { kind: 'plaster' });
    wing.add(arch);

    const spanW = width + frameWidth * 2 + 0.50;
    const pierBody = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 0.96, depth + 0.48)),
      quayPlinthMat
    );
    pierBody.position.set(0, -0.46, 0);
    pierBody.receiveShadow = true;

    const pierCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.14, 0.14, depth + 0.60)),
      porcelainMat
    );
    pierCap.position.set(0, 0.04, 0);
    pierCap.receiveShadow = true;
    wing.add(pierBody, pierCap);

    group.add(wing);
    return wing;
  }

  // 仅在街区极远东西两端保留景深收边翼（主广场 ±6.05 挡路断拱已彻底清除，完整展现左侧月堇铺与右侧白石拱桥！）
  addForegroundArchWing(-24.4, fgEdgeZ + 2.05, 0.54, { width: 2.3, height: 6.1, frameWidth: 0.36, depth: 0.46 });
  addForegroundArchWing(24.4, fgEdgeZ + 2.05, -0.54, { width: 2.3, height: 6.1, frameWidth: 0.36, depth: 0.46 });

  // 2. 轻盈低矮南岸欧式水岸护栏（总高 0.56m 舒展通透，两端延伸至距八角石墩中心 0.08m 实心铆入石墩内部 ~2cm + 铸铁法兰壁座，彻底消除悬空断接缝！）
  const railBays = [
    [-21.92, -18.08],
    [-17.92, -14.08],
    [-13.92, -9.68],
    [-9.52, -5.28],
    [-5.12, -1.68],
    [1.88, 5.32],
    [5.48, 10.52],
    [10.68, 14.72],
    [14.88, 19.12],
    [19.28, 22.72],
  ];

  const barTransforms = [];
  const picketTransforms = [];
  const finialTransforms = [];
  const scrollTransforms = [];
  const rosetteTransforms = [];
  const flangeTransforms = [];
  const flangeTrimTransforms = [];

  const railZ = fgEdgeZ - 0.08; // 3.42，与修长八角白石墩中心线 100% 精准对齐
  for (let b = 0; b < railBays.length; b++) {
    const [x0, x1] = railBays[b];
    const len = x1 - x0;
    const mid = (x0 + x1) * 0.5;

    // 纤细顶栏与底栏两道水平线脚（两端各实心插入石墩内 ~2cm，零断缝）
    barTransforms.push({ x: mid, y: 0.54, z: railZ, sx: len, sy: 0.032, sz: 0.044 });
    barTransforms.push({ x: mid, y: 0.14, z: railZ, sx: len, sy: 0.030, sz: 0.042 });

    // 上下横杆端头铸铁法兰壁座（紧贴八角石墩侧面，形成扎实铆接锚固节点）
    flangeTransforms.push({ x: x0 + 0.022, y: 0.54, z: railZ, sx: 1.0, sy: 1.0, sz: 1.0 });
    flangeTransforms.push({ x: x1 - 0.022, y: 0.54, z: railZ, sx: 1.0, sy: 1.0, sz: 1.0 });
    flangeTransforms.push({ x: x0 + 0.046, y: 0.14, z: railZ, sx: 1.05, sy: 1.05, sz: 1.05 });
    flangeTransforms.push({ x: x1 - 0.046, y: 0.14, z: railZ, sx: 1.05, sy: 1.05, sz: 1.05 });
    flangeTrimTransforms.push({ x: x0 + 0.038, y: 0.54, z: railZ });
    flangeTrimTransforms.push({ x: x1 - 0.038, y: 0.54, z: railZ });
    flangeTrimTransforms.push({ x: x0 + 0.062, y: 0.14, z: railZ });
    flangeTrimTransforms.push({ x: x1 - 0.062, y: 0.14, z: railZ });

    const pickets = Math.max(4, Math.round(len / 0.62));
    const step = (len - 0.44) / Math.max(1, pickets - 1);
    for (let i = 0; i < pickets; i++) {
      const px = x0 + 0.22 + i * step;
      picketTransforms.push({ x: px, y: 0.34, z: railZ });
      finialTransforms.push({ x: px, y: 0.595, z: railZ });

      // 疏朗典雅的卷草圆环与小鎏金菱花
      if (i < pickets - 1) {
        const cx = px + step * 0.5;
        scrollTransforms.push({ x: cx, y: 0.35, z: railZ, sc: 0.92 });
        if (i % 2 === 0) {
          rosetteTransforms.push({ x: cx, y: 0.35, z: railZ + 0.01 });
        }
      }
    }
  }

  // 中央垂弧铁链两端亦配铸铁法兰壁座，牢固铆接于 -1.6 / +1.8 八角石墩
  flangeTransforms.push({ x: -1.50, y: 0.48, z: railZ, sx: 0.92, sy: 0.92, sz: 0.92 });
  flangeTransforms.push({ x: 1.70, y: 0.48, z: railZ, sx: 0.92, sy: 0.92, sz: 0.92 });
  flangeTrimTransforms.push({ x: -1.485, y: 0.48, z: railZ });
  flangeTrimTransforms.push({ x: 1.685, y: 0.48, z: railZ });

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
  buildInstanced(new THREE.CylinderGeometry(0.036, 0.044, 0.032, 8), ironMat, flangeTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.z = Math.PI * 0.5;
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(new THREE.TorusGeometry(0.026, 0.007, 6, 12), goldMat, flangeTrimTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.y = Math.PI * 0.5;
  });
  buildInstanced(new THREE.CylinderGeometry(0.010, 0.011, 0.42, 6), ironMat, picketTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(new THREE.ConeGeometry(0.022, 0.075, 5), goldMat, finialTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(new THREE.TorusGeometry(0.095, 0.011, 6, 14), ironMat, scrollTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.setScalar(it.sc);
  });
  buildInstanced(new THREE.OctahedronGeometry(0.032, 0), goldMat, rosetteTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });

  // 中央广场正前方（x: -1.6 ~ +1.8）优雅垂弧装饰铁链 + 鎏金中央纹章牌（通透迎景，彻底零监狱压迫感！）
  const swagPts = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    const x = -1.52 + u * 3.24;
    const sag = Math.sin(u * Math.PI) * 0.18;
    swagPts.push(new THREE.Vector3(x, 0.48 - sag, railZ));
  }
  const swagChain = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(swagPts), 22, 0.014, 6, false)),
    ironMat
  );
  const swagMedallion = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.058, 0)), goldMat);
  swagMedallion.scale.set(1.1, 1.35, 0.45);
  swagMedallion.position.set(0.10, 0.28, railZ);
  group.add(swagChain, swagMedallion);

  // 3. 左右最上角自然弯曲渐细探枝 + 高清 GPT 枫叶冠团 + 克制柔和立体紫藤花穗（彻底移除僵硬扁纸条紫藤与遮柱粉红蔷薇藤！）
  function addOverhangingBoughCorner({
    rootX,
    rootY,
    rootZ,
    dirSign,
    canopyStyleA,
    canopyStyleB,
    withSoftWisteria = false,
    seedBase,
    reach = 3.25,
  }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    // 优雅 S 形由粗渐细弯曲主枝与分杈小枝
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.55, 0.25),
      new THREE.Vector3(dirSign * reach * 0.34, 0.08, 0.08),
      new THREE.Vector3(dirSign * reach * 0.68, 0.22, -0.14),
      new THREE.Vector3(dirSign * reach, -0.18, -0.32),
    ]);
    const mainBranch = new THREE.Mesh(
      createTaperedBranchGeo(THREE, tracker, mainCurve, 0.072, 0.016, 16, 7),
      darkBarkMat
    );
    pivot.add(mainBranch);

    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.30, 0.10, 0.06),
      new THREE.Vector3(dirSign * reach * 0.58, -0.34, -0.26),
      new THREE.Vector3(dirSign * reach * 0.84, -0.52, -0.44),
    ]);
    const subBranch = new THREE.Mesh(
      createTaperedBranchGeo(THREE, tracker, subCurve, 0.042, 0.011, 12, 6),
      darkBarkMat
    );
    pivot.add(subBranch);

    // 优先采用高清 GPT 锯齿枫叶贴图构建多角度立体叶团（绝不生硬糊团）
    function addGptCanopyCluster(style, cx, cy, cz, span, seed) {
      const tex = style === 'mapleBlue' ? gptMapleBlueTex : gptMapleRedTex;
      if (!tex) {
        const fallback = H.createLayeredFoliageCluster(tracker, {
          variant: 'canopy',
          style,
          width: span,
          height: span * 0.68,
          depth: span * 0.60,
          layers: 7,
          swayAmp: 0.055,
          seed,
          withShadow: false,
        });
        fallback.position.set(cx, cy, cz);
        pivot.add(fallback);
        foliageAnimators.push(fallback);
        return;
      }
      let st = (seed * 6151 + 97) >>> 0;
      const r = () => { st = (st * 1664525 + 1013904223) >>> 0; return st / 4294967296; };
      const cGroup = new THREE.Group();
      cGroup.position.set(cx, cy, cz);
      const baseTint = style === 'mapleBlue' ? 0xdcf0ff : 0xffe2d2;
      const mat = tracker.mat(new THREE.MeshStandardMaterial({
        map: tex,
        color: baseTint,
        alphaTest: 0.36,
        roughness: 0.72,
        metalness: 0.02,
        side: THREE.DoubleSide,
      }));
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + r() * 0.4;
        const rad = (i === 0 ? 0.06 : 0.24 + r() * 0.24) * span;
        const card = new THREE.Mesh(cornerMapleCardGeo, mat);
        card.position.set(Math.cos(ang) * rad, (r() - 0.5) * span * 0.32, Math.sin(ang) * rad * 0.65);
        const sCard = span * (0.52 + r() * 0.28);
        card.scale.set(sCard, sCard * 0.92, 1);
        card.rotation.set((r() - 0.5) * 0.42, ang * 0.7 + r() * 0.8, (r() - 0.5) * 0.35);
        cGroup.add(card);
      }
      pivot.add(cGroup);
    }

    addGptCanopyCluster(canopyStyleA, dirSign * reach * 0.78, -0.06, -0.22, 2.35, seedBase + 1);
    addGptCanopyCluster(canopyStyleB, dirSign * reach * 0.44, -0.36, -0.36, 1.85, seedBase + 2);

    // 仅在蓝枫侧克制点缀柔和立体分层淡紫紫藤花穗（绝不与红枫叶糊成一团！）
    if (withSoftWisteria) {
      const raceme = createSoftWisteriaRacemeCluster({
        width: 1.05,
        length: 0.88,
        count: 4,
        seed: seedBase + 5,
      });
      raceme.position.set(dirSign * reach * 0.72, -0.18, -0.30);
      pivot.add(raceme);
    }

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.73, dirSign });
  }

  // 主画面极左上/极右上角柔和点缀探枝（已外扩至 ±11.2, y = 7.95，绝不压迫玫瑰窗与两侧建筑！）
  addOverhangingBoughCorner({
    rootX: -11.2,
    rootY: 7.95,
    rootZ: fgEdgeZ + 3.85,
    dirSign: 1,
    canopyStyleA: 'mapleRed',
    canopyStyleB: 'mapleBlue',
    withSoftWisteria: false,
    seedBase: 101,
    reach: 3.35,
  });
  addOverhangingBoughCorner({
    rootX: 12.6,
    rootY: 8.45,
    rootZ: fgEdgeZ + 3.85,
    dirSign: -1,
    canopyStyleA: 'mapleBlue',
    canopyStyleB: 'mapleBlue',
    withSoftWisteria: false,
    seedBase: 201,
    reach: 2.15,
  });

  // 街区远西与远东漫游角落探枝
  addOverhangingBoughCorner({
    rootX: -25.8,
    rootY: 6.45,
    rootZ: fgEdgeZ + 2.45,
    dirSign: 1,
    canopyStyleA: 'mapleRed',
    canopyStyleB: 'mapleBlue',
    withSoftWisteria: false,
    seedBase: 301,
    reach: 2.9,
  });
  addOverhangingBoughCorner({
    rootX: 25.8,
    rootY: 6.45,
    rootZ: fgEdgeZ + 2.45,
    dirSign: -1,
    canopyStyleA: 'mapleBlue',
    canopyStyleB: 'mapleBlue',
    withSoftWisteria: true,
    seedBase: 401,
    reach: 2.9,
  });

  /* ==========================================================================
   * 【二】中景滨水建筑与湿石路面精修（4 处高反光有机积水 + 哥特拱窗 + 纹章旗 + 阴影 + 微尘）
   * ========================================================================== */

  // 1. 滨水石堤与主街 4 处深镜面通透湿石积水（深色通透底色 + 低不透明度，清晰透出精致鹅卵石砖缝）
  const puddleConfigs = [
    { x: -4.15,  z: -1.35, rx: 1.08, rz: 0.58, col: 0x16243d, baseOp: 0.24, seed: 11 },
    { x: 3.95,   z: 0.58,  rx: 1.02, rz: 0.56, col: 0x16243d, baseOp: 0.24, seed: 23 },
    { x: -13.15, z: 1.18,  rx: 1.18, rz: 0.64, col: 0x16243d, baseOp: 0.24, seed: 37 },
    { x: 10.55,  z: -0.92, rx: 1.14, rz: 0.62, col: 0x16243d, baseOp: 0.24, seed: 51 },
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
      col: pc.col,
      baseOp: pc.baseOp,
      lastStepRipple: -10,
    });
  }

  // 2. 北岸礼拜堂 / 商铺 / 石桥 / 钟楼 斜角哥特拱窗框（已移除北门南立面重复外拱，杜绝与北门拱心石/匾额叠撞！）
  const facadeArches = [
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
    // (e) 西段钟表小塔楼二层花窗格哥特拱框（清晰对接 worldTex.stainedGlass('starry')）+ 书屋花艺阁底层双拱窗框
    {
      x: -10.1, y: 4.38, z: -6.68, ry: 0,
      opts: { width: 1.08, height: 1.74, frameWidth: 0.15, depth: 0.22, springRatio: 0.58, tracery: true, stainedGlass: true, glassTheme: 'starry', pillarBases: false, color: 0xdbe5f2, accentColor: 0xe8c776 },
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
    // (g) 东段钟楼中层细长彩窗花饰哥特尖拱框（同步钟楼 R5 新落位 x=18.6, z=-10.8，清晰对接 worldTex.stainedGlass('cobalt')）
    {
      x: 18.6, y: 3.28, z: -8.64, ry: 0,
      opts: { width: 1.24, height: 3.02, frameWidth: 0.20, depth: 0.32, springRatio: 0.66, tracery: true, stainedGlass: true, glassTheme: 'cobalt', pillarBases: true, color: 0xe6eef8, accentColor: 0xe8c776 },
    },
  ];

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const archObj = refineArch(H.createExtrudedGothicArch(tracker, fa.opts), {
      kind: 'plaster',
      glassTheme: fa.opts.stainedGlass ? (fa.opts.glassTheme || 'cobalt') : null,
    });
    archObj.position.set(fa.x, fa.y, fa.z);
    if (fa.ry) archObj.rotation.y = fa.ry;
    group.add(archObj);
    if (typeof archObj.update === 'function') gothicArchAnimators.push(archObj);
  }

  // 东段白石拱桥与西段深木拱桥水下桥墩台（严格退守水渠内部 z <= -3.85 且压顶低于路面 y = -0.18，彻底消灭右侧花坛底突出的灰白方块！）
  const bridgeAbutments = [
    { x: 6.28, z: -4.10, ry: -0.20, mat: quayPlinthMat },
    { x: 13.02, z: -5.12, ry: -0.20, mat: quayPlinthMat },
    { x: -11.88, z: -4.18, ry: 0.22, mat: quayPlinthMat },
    { x: -5.24, z: -5.32, ry: 0.22, mat: quayPlinthMat },
  ];
  const abutGeo = tracker.geo(new THREE.BoxGeometry(0.92, 0.78, 2.24));
  const abutCapGeo = tracker.geo(new THREE.BoxGeometry(1.04, 0.12, 2.36));
  for (let i = 0; i < bridgeAbutments.length; i++) {
    const ba = bridgeAbutments[i];
    const ag = new THREE.Group();
    ag.position.set(ba.x, -0.64, ba.z);
    ag.rotation.y = ba.ry;
    const body = new THREE.Mesh(abutGeo, ba.mat);
    const cap = new THREE.Mesh(abutCapGeo, porcelainMat);
    cap.position.y = 0.42;
    ag.add(body, cap);
    group.add(ag);
  }

  /* ==========================================================================
   * 【二B】R6–R10 建筑解积木精雕：
   *   1. 4 座白色八角花盆低模绿球可逆掩隐 + 手绘多层花丛与垂藤精装替换
   *   2. 礼拜堂/商铺屋檐哥特垂饰托架、桥头石垛精雕帽饰、窗台花槽垂藤
   *   3. 东/西拱桥桥头石阶、运河亲水石阶码头修边与水线湿痕苔带
   * ========================================================================== */

  // 1. 可逆隐藏 scenes/town.js 中 4 座白色八角花盆上方突兀的绿色低模球与顶花球（8 个 IcosahedronGeometry，与 town.js 精校花池坐标同步）
  const planterCoords = [
    { x: -19.2, z: -2.35, bush: 'rose', flower: 'wisteria', vine: 'ivy', seed: 711 },
    { x: -6.75, z: -2.35, bush: 'frostBloom', flower: 'rose', vine: 'wisteria', seed: 721 },
    { x: 7.65,  z: -2.35, bush: 'wisteria', flower: 'frostBloom', vine: 'ivy', seed: 731 },
    { x: 19.25, z: -2.35, bush: 'rose', flower: 'frostBloom', vine: 'wisteria', seed: 741 },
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

  // 在 4 座八角石花池边沿点缀常春藤与克制的柔和立体紫藤花穗（去掉重复土壤/金环防止 Z-fighting，彻底告别扁纸条紫藤！）
  for (let i = 0; i < planterCoords.length; i++) {
    const pc = planterCoords[i];
    const pg = new THREE.Group();
    pg.position.set(pc.x, 0.46, pc.z);

    const frontVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 0.88,
      height: 0.36,
      depth: 0.14,
      layers: 3,
      swayAmp: 0.045,
      seed: pc.seed + 5,
      withShadow: false,
    });
    frontVine.position.set(0, 0.03, 0.56);
    pg.add(frontVine);
    foliageAnimators.push(frontVine);

    if (pc.vine === 'wisteria') {
      const racemes = createSoftWisteriaRacemeCluster({ width: 0.62, length: 0.36, count: 3, seed: pc.seed + 11 });
      racemes.position.set(0, 0.04, 0.58);
      pg.add(racemes);
    }

    group.add(pg);
  }

  // 2. 礼拜堂屋檐哥特垂饰托架（剔除中央玫瑰窗区垂饰保留完整呼吸边，金珠上提至 y=10.77 与白石锥尖实体衔接零悬空）
  const corbelXs = [-6.0, -5.2, -4.4, 4.4, 5.2, 6.0];
  const corbelBlockTransforms = [];
  const corbelDropTransforms = [];
  const corbelBeadTransforms = [];
  for (let i = 0; i < corbelXs.length; i++) {
    const cx = corbelXs[i];
    corbelBlockTransforms.push({ x: cx, y: 11.24, z: -6.62, sx: 0.26, sy: 0.34, sz: 0.42 });
    corbelDropTransforms.push({ x: cx, y: 10.94, z: -6.58, sc: 1.0 });
    corbelBeadTransforms.push({ x: cx, y: 10.77, z: -6.58, sc: 1.0 });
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
    { x: 12.40, z: -2.96 },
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

  // 北岸商铺二层窗台花槽垂藤（翠绿常春藤 + 克制柔和立体紫藤花穗，告别扁纸条）
  const windowVineSpecs = [
    { x: -16.65, y: 4.02, z: -4.16, w: 0.96, h: 0.52, wisteria: true,  seed: 761 },
    { x: -14.60, y: 4.02, z: -4.16, w: 1.04, h: 0.64, wisteria: false, seed: 762 },
    { x: -12.55, y: 4.02, z: -4.16, w: 0.96, h: 0.52, wisteria: true,  seed: 763 },
    { x: -22.75, y: 3.98, z: -5.36, w: 0.90, h: 0.56, wisteria: false, seed: 764 },
    { x: -20.05, y: 3.98, z: -5.36, w: 0.90, h: 0.56, wisteria: false, seed: 765 },
    { x: -10.10, y: 4.40, z: -6.58, w: 0.88, h: 0.58, wisteria: false, seed: 766 },
  ];
  for (let i = 0; i < windowVineSpecs.length; i++) {
    const wv = windowVineSpecs[i];
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: wv.w,
      height: wv.h,
      depth: 0.16,
      layers: 3,
      swayAmp: 0.048,
      seed: wv.seed,
      withShadow: false,
    });
    vine.position.set(wv.x, wv.y, wv.z);
    group.add(vine);
    foliageAnimators.push(vine);
    if (wv.wisteria) {
      const wr = createSoftWisteriaRacemeCluster({ width: wv.w * 0.78, length: 0.44, count: 3, seed: wv.seed + 19 });
      wr.position.set(wv.x, wv.y + 0.02, wv.z + 0.04);
      group.add(wr);
    }
  }

  // 3. 东/西拱桥北岸桥头收边踏步（严格贴合北岸桥口 z <= -4.85，绝不向南岸花坛路面突出纯灰白方块！）
  function buildBridgeEndSteps({ x, z, ry, width, mat, cheekMat, dirSign }) {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    sg.rotation.y = ry;
    for (let s = 0; s < 2; s++) {
      const stepW = width * 0.86 + s * 0.10;
      const stepH = 0.085;
      const stepD = 0.30;
      const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(stepD, stepH, stepW)), mat);
      step.position.set(dirSign * (0.18 + s * 0.26), 0.11 - s * 0.055, 0);
      step.receiveShadow = true;
      sg.add(step);
    }
    [-width * 0.44, width * 0.44].forEach((cz) => {
      const cheek = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.22, 0.18)), cheekMat);
      cheek.position.set(dirSign * 0.32, 0.10, cz);
      sg.add(cheek);
    });
    group.add(sg);
  }
  // 仅加固北岸两座桥口过渡石阶（南岸衔接由平齐石堤与桥垛护缘承接，彻底杜绝花坛边突兀灰白块！）
  buildBridgeEndSteps({ x: 13.06, z: -4.96, ry: -0.20, width: 2.80, mat: porcelainMat, cheekMat: quayPlinthMat, dirSign: 1 });
  buildBridgeEndSteps({ x: -5.18,  z: -5.16, ry: 0.22, width: 2.85, mat: darkBarkMat, cheekMat: quayPlinthMat, dirSign: 1 });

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
    { x: 17.6,  y: -0.34, z: -6.06, w: 17.8, h: 0.48, ry: 0 },
  ];
  for (let i = 0; i < waterlineSpecs.length; i++) {
    const ws = waterlineSpecs[i];
    const strip = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(ws.w, ws.h)), waterlineMat);
    strip.position.set(ws.x, ws.y, ws.z);
    if (ws.ry) strip.rotation.y = ws.ry;
    group.add(strip);
  }

  // （已彻底移除原 y = -0.478 固定高度 14 张运河水晕贴花及 16 道横杠贴图，运河倒影完全由清透 GLSL 水面着色器实时渲染，零水下穿模！）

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
    // 东段钟楼双侧皇家蓝纹章垂旗（同步钟楼 R5 新落位 x=18.6, z=-10.8）
    { x: 16.42, y: 9.10, z: -8.58, ry: 0, w: 0.80, h: 2.85, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: false },
    { x: 20.78, y: 9.10, z: -8.58, ry: 0, w: 0.80, h: 2.85, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: false },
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

  // 东段石桥东西两端独立锻铁旗杆 + 厚重三阶雕花落地石础与卷草铁撑（扎实坐落于北护岸石压顶 z = -2.86，避让外移路灯 #7 x=16.5）
  const poleGeo = tracker.geo(new THREE.CylinderGeometry(0.034, 0.048, 3.65, 8));
  const polePlinthBotGeo = tracker.geo(new THREE.BoxGeometry(0.54, 0.18, 0.54));
  const polePlinthMidGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.26, 0.28, 8));
  const polePlinthCapGeo = tracker.geo(new THREE.CylinderGeometry(0.25, 0.22, 0.08, 8));
  const poleSocketGeo = tracker.geo(new THREE.CylinderGeometry(0.075, 0.12, 0.22, 8));
  const poleTipGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  const poleScrollGeo = tracker.geo(new THREE.TorusGeometry(0.095, 0.014, 6, 12, Math.PI * 0.85));
  [
    { x: 5.55, z: -2.86, p: '#c28b34', a: '#fff3c4', emblem: 'fleur' },
    { x: 17.95, z: -2.86, p: '#1658eb', a: '#e8c776', emblem: 'crystal' },
  ].forEach((bp, idx) => {
    const pg = new THREE.Group();
    pg.position.set(bp.x, 0, bp.z);

    // 三阶雕花落地石础（方石底脚 + 八角雪瓷柱础 + 倒角压顶 + 锻铁抱箍与四向卷草支脚）
    const pBot = new THREE.Mesh(polePlinthBotGeo, quayPlinthMat);
    pBot.position.y = 0.09;
    pBot.receiveShadow = true;
    const pMid = new THREE.Mesh(polePlinthMidGeo, porcelainMat);
    pMid.position.y = 0.31;
    pMid.rotation.y = Math.PI / 8;
    pMid.castShadow = true;
    const pCap = new THREE.Mesh(polePlinthCapGeo, porcelainMat);
    pCap.position.y = 0.48;
    pCap.rotation.y = Math.PI / 8;
    const pGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.225, 0.015, 6, 8)), goldMat);
    pGoldRing.rotation.x = Math.PI * 0.5;
    pGoldRing.rotation.y = Math.PI / 8;
    pGoldRing.position.y = 0.46;
    const pSocket = new THREE.Mesh(poleSocketGeo, ironMat);
    pSocket.position.y = 0.62;
    for (let s = 0; s < 4; s++) {
      const sc = new THREE.Mesh(poleScrollGeo, ironMat);
      const sa = (s / 4) * Math.PI * 2 + Math.PI * 0.25;
      sc.position.set(Math.cos(sa) * 0.11, 0.62, Math.sin(sa) * 0.11);
      sc.rotation.y = -sa;
      pg.add(sc);
    }

    const pole = new THREE.Mesh(poleGeo, ironMat);
    pole.position.y = 2.38;
    pole.castShadow = true;
    const tip = new THREE.Mesh(poleTipGeo, goldMat);
    tip.position.y = 4.26;
    pg.add(pBot, pMid, pCap, pGoldRing, pSocket, pole, tip);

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
    b.position.set(0, 3.92, 0.12);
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
  addShadow(11.35, northBankY, -9.45, 5.4, 1.55, 0.40, 'rect'); // 东岸新滨水半木联排屋墙脚
  addShadow(14.2, northBankY, -7.55, 6.0, 2.9, 0.32, 'oval'); // 绿顶喷泉凉亭北岸台地侧阴影（严锁 z<=-6.1 零悬浮水面）
  addShadow(18.6, northBankY, -8.32, 5.9, 2.05, 0.44, 'rect'); // 钟楼塔基墙脚（同步 R5 x=18.6, z=-10.8）

  // 主街道石堤接触阴影（路面 y = 0.0，贴花设在 0.011）
  const deckY = 0.011;
  // 北境石拱门廊双墩
  addShadow(-1.92, deckY, -3.02, 1.58, 1.52, 0.44, 'rect');
  addShadow(1.92, deckY, -3.02, 1.58, 1.52, 0.44, 'rect');
  // 5 处桥头欧洲哥特石柱宫灯（同步 R6 东桥头宫灯 x=12.40）
  [[-11.8, -2.55], [-5.4, -2.55], [6.4, -2.55], [12.40, -2.55], [22.4, -2.1]].forEach(([lx, lz]) => {
    addShadow(lx, deckY, lz, 1.12, 1.12, 0.40, 'oval');
  });
  // 4 座错落欧式铁艺扶手公园长椅（与 town.js R6 新落位精准同步）
  [[-3.25, 2.30], [19.4, 2.15], [-17.6, 2.12], [14.9, 2.15]].forEach(([bx, bz]) => {
    addShadow(bx, deckY, bz, 2.30, 1.12, 0.40, 'rect');
  });
  // 4 座石雕花坛（与 town.js 精校花池位同步）
  [-6.75, 7.65, 19.25, -19.2].forEach((fx) => addShadow(fx, deckY, -2.35, 1.65, 1.65, 0.40, 'oval'));
  // 9 盏铸铁双头路灯底座（与 town.js R6 精校灯位同步：#5 避让茶座微调至 +5.0）
  [
    [-21.2, -2.65], [-16.2, 2.85], [-18.0, -2.65], [-4.6, 2.85],
    [5.0, -2.65], [13.6, 2.85], [16.5, -2.65], [17.5, 2.85], [21.8, -2.65],
  ].forEach(([lx, lz]) => addShadow(lx, deckY, lz, 1.04, 1.04, 0.36, 'oval'));
  // 西侧露天茶歇圆桌与橡木桶群
  addShadow(-16.8, deckY, -2.15, 2.45, 1.65, 0.38, 'oval');
  addShadow(-18.1, deckY, -2.06, 1.65, 1.16, 0.36, 'oval');

  // 东段桥头 2 根独立锻铁旗杆落地石础阴影
  addShadow(5.55, deckY, -2.86, 0.96, 0.96, 0.44, 'rect');
  addShadow(17.95, deckY, -2.86, 0.96, 0.96, 0.44, 'rect');
  // 南岸 12 根修长欧式八角石墩脚部（无缝衔接西段护栏）
  [-22, -18, -14, -9.6, -5.2, -1.6, 1.8, 5.4, 10.6, 14.8, 19.2, 22.8].forEach((bx) => {
    addShadow(bx, deckY, 3.42, 0.62, 0.60, 0.36, 'oval');
  });
  // 北岸商铺门阶角、书屋墙阶角、礼拜堂石阶端角
  addShadow(-12.25, northBankY, -4.46, 1.65, 0.92, 0.40, 'rect');
  addShadow(-22.75, northBankY, -5.52, 1.38, 0.78, 0.36, 'rect');
  addShadow(-20.05, northBankY, -5.52, 1.38, 0.78, 0.36, 'rect');
  addShadow(-2.95,  northBankY, -6.22, 1.45, 1.85, 0.40, 'rect');
  addShadow(2.95,   northBankY, -6.22, 1.45, 1.85, 0.40, 'rect');
  // 北岸实体台地上的红蓝枫树脚部接触阴影（与 town.js R6 精校树位完全同步）
  [
    [-23.0, -6.20], [-18.8, -6.10], [-11.6, -6.30], [-7.85, -6.55], [-6.60, -11.00],
    [8.95, -8.20], [7.40, -11.40], [13.55, -9.85], [18.20, -6.55], [23.20, -6.20],
  ].forEach(([tx, tz]) => {
    addShadow(tx, northBankY, tz, 1.45, 1.35, 0.36, 'oval');
  });

  /* ==========================================================================
   * 【二C】主角脚底强化双层柔和接触阴影 + 湿面微倒影 & 半透明渐变拖尾雨丝 / 精致小飘叶
   * ========================================================================== */

  // 1. 主角脚底双层柔和接触阴影 + 湿面微倒影（始终贴紧地面罗盘/水洼之上 y = 0.019~0.021，随 playerX/Z 实时跟随）
  const playerGroundGroup = new THREE.Group();
  playerGroundGroup.name = 'town_player_grounding';
  playerGroundGroup.position.set(0, 0, 0.8);
  const aoTexInner = createSoftShadowOvalTex(THREE, tracker, 0.95, 0.48);
  const aoTexOuter = createSoftShadowOvalTex(THREE, tracker, 0.72, 0.30);
  const wetReflTex = createPlayerWetReflTex(THREE, tracker);

  const playerInnerAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: aoTexInner,
    color: 0x160f28,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
  }));
  const playerOuterAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: aoTexOuter,
    color: 0x221a3b,
    transparent: true,
    opacity: 0.30,
    depthWrite: false,
  }));
  const playerWetReflMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: wetReflTex,
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const pPlaneGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
  pPlaneGeo.rotateX(-Math.PI * 0.5);
  const playerInnerAo = new THREE.Mesh(pPlaneGeo, playerInnerAoMat);
  playerInnerAo.scale.set(0.96, 1, 0.46);
  playerInnerAo.position.set(0, 0.020, 0);
  playerInnerAo.renderOrder = 2;

  const playerOuterAo = new THREE.Mesh(pPlaneGeo, playerOuterAoMat);
  playerOuterAo.scale.set(1.72, 1, 0.88);
  playerOuterAo.position.set(-0.22, 0.019, -0.10);
  playerOuterAo.renderOrder = 1;

  const playerWetRefl = new THREE.Mesh(pPlaneGeo, playerWetReflMat);
  playerWetRefl.scale.set(0.92, 1, 1.38);
  playerWetRefl.position.set(0, 0.021, 0.54);
  playerWetRefl.renderOrder = 2;

  playerGroundGroup.add(playerOuterAo, playerInnerAo, playerWetRefl);
  group.add(playerGroundGroup);

  // 2. 自定义 GLSL 半透明渐变拖尾雨丝（取代生硬死白 LineSegments 直线雨丝，dispose 100% 还原大气层原状）
  const isSoftRenderer = !!(ctx && ctx.isSoftware);
  const ribbonRainCount = isSoftRenderer ? 110 : 280;
  const rainRibbonGeo = tracker.geo(new THREE.PlaneGeometry(0.022, 1.0));
  const rainRibbonMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(0xcce6ff) },
      uOpacity: { value: 0.32 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING
          vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        #else
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
        #endif
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        // 横向柔边羽化 + 纵向由上至下柔和拖尾渐变（顶部淡散 0 -> 中段薄雾 -> 底部晶亮雨滴头 -> 尖端柔收）
        float edgeX = 1.0 - smoothstep(0.18, 0.50, abs(vUv.x - 0.5));
        float tailGrad = pow(1.0 - vUv.y, 1.65) * smoothstep(0.0, 0.14, vUv.y);
        float dropHead = exp(-pow((vUv.y - 0.10) * 11.0, 2.0)) * 0.55;
        float a = clamp((tailGrad * 0.72 + dropHead) * edgeX * uOpacity, 0.0, 0.65);
        if (a < 0.004) discard;
        vec3 col = mix(uColor, vec3(0.95, 0.98, 1.0), dropHead * 0.65);
        gl_FragColor = vec4(col, a);
      }
    `,
  }));
  const rainRibbonInst = new THREE.InstancedMesh(rainRibbonGeo, rainRibbonMat, ribbonRainCount);
  rainRibbonInst.frustumCulled = false;
  rainRibbonInst.renderOrder = 8;
  const rainRibbonData = [];
  let rSeed = 77319;
  const rRng = () => { rSeed = (rSeed * 1664525 + 1013904223) >>> 0; return rSeed / 4294967296; };
  for (let i = 0; i < ribbonRainCount; i++) {
    const tier = i / ribbonRainCount;
    const zMin = tier < 0.25 ? 4.5 : (tier < 0.72 ? -4.2 : -13.5);
    const zSpan = tier < 0.25 ? 5.8 : (tier < 0.72 ? 8.6 : 9.5);
    rainRibbonData.push({
      x: (rRng() - 0.42) * 44,
      y: rRng() * 16.5,
      z: zMin + rRng() * zSpan,
      zMin,
      zSpan,
      speed: (tier < 0.25 ? 16.5 : 13.5) + rRng() * 6.5,
      len: (tier < 0.25 ? 1.15 : 0.90) + rRng() * 0.48,
      widthSc: (tier < 0.25 ? 0.85 : 1.0) * (0.75 + rRng() * 0.45),
    });
  }
  const initRainDummy = new THREE.Object3D();
  for (let i = 0; i < ribbonRainCount; i++) {
    const rd = rainRibbonData[i];
    initRainDummy.position.set(rd.x, rd.y, rd.z);
    initRainDummy.rotation.set(0, 0, -0.32);
    initRainDummy.scale.set(rd.widthSc, rd.len, 1);
    initRainDummy.updateMatrix();
    rainRibbonInst.setMatrixAt(i, initRainDummy.matrix);
  }
  rainRibbonInst.instanceMatrix.needsUpdate = true;
  group.add(rainRibbonInst);

  // 可逆挂载大气层粒子精修钩子（隐藏生硬白色 LineSegments、缩小空中飘落红叶告别卡通红海星，dispose 100% 复原）
  const weatherHook = {
    bound: false,
    rainLines: null,
    prevRainVisible: true,
    leafInst: null,
    leafScaleApplied: 1.0,
    prevLeafOpacity: 0.9,
    nearFlyby: null,
    nearScaleApplied: 1.0,
  };
  function bindWeatherRefinement() {
    if (weatherHook.bound) return;
    const rootScene = built && built.group && built.group.parent;
    if (!rootScene || !Array.isArray(rootScene.children)) return;
    const wp = rootScene.children.find((ch) => ch && ch.name === 'weatherParticles');
    if (!wp || !Array.isArray(wp.children)) return;
    weatherHook.bound = true;
    for (let i = 0; i < wp.children.length; i++) {
      const ch = wp.children[i];
      if (!ch) continue;
      if (ch.isLineSegments && !weatherHook.rainLines) {
        weatherHook.rainLines = ch;
        weatherHook.prevRainVisible = ch.visible;
      } else if (ch.name === 'nearFlybyLeaves' && ch.isInstancedMesh) {
        weatherHook.nearFlyby = ch;
        if (ch.geometry && typeof ch.geometry.scale === 'function') {
          ch.geometry.scale(0.42, 0.42, 1);
          weatherHook.nearScaleApplied = 0.42;
        }
      } else if (ch.isInstancedMesh && !weatherHook.leafInst) {
        weatherHook.leafInst = ch;
        if (ch.geometry && typeof ch.geometry.scale === 'function') {
          ch.geometry.scale(0.54, 0.54, 1);
          weatherHook.leafScaleApplied = 0.54;
        }
        if (ch.material && typeof ch.material.opacity === 'number') {
          weatherHook.prevLeafOpacity = ch.material.opacity;
          ch.material.opacity = Math.min(ch.material.opacity, 0.76);
        }
      }
    }
  }
  bindWeatherRefinement();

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
  const rainDummy = new THREE.Object3D();
  const cRainDay = new THREE.Color(0xcce6ff);
  const cRainDusk = new THREE.Color(0xdcc8e2);
  const cRainNight = new THREE.Color(0x9bc4f8);
  const cRainTmp = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 柔和立体紫藤花穗与探枝随风轻摆
    const racemeAmp = 0.032 + wind * 0.055;
    for (let i = 0; i < softRacemeEntries.length; i++) {
      const sr = softRacemeEntries[i];
      sr.node.rotation.z = Math.sin(elapsed * sr.speed + sr.phase) * racemeAmp;
      sr.node.rotation.x = Math.cos(elapsed * sr.speed * 0.72 + sr.phase) * racemeAmp * 0.5;
    }

    // 2. 前景手绘叶簇与花藤微风摆动（调用 helper 原生 sway / update）
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.012 + wind * 0.026;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.15 + wind * 1.35) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.85 + bs.seed) * boughAmp * 0.42;
    }

    // 3. 悬垂皇家蓝/暖金纹章旗帜随风拂动
    const bannerStrength = 0.45 + wind * 1.5;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 4. 4 处有机积水镜面 & 主角脚底双层接触阴影/湿面微倒影实时跟随
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : 0;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 0.8;
    const playerMoved = prevPlayerX !== null && prevPlayerZ !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    playerGroundGroup.position.set(px, 0, pz);
    const wetGain = 0.14 + rain * 0.24 + dusk * 0.05 + night * 0.06;
    playerInnerAoMat.opacity = THREE.MathUtils.clamp(0.56 - night * 0.08, 0.42, 0.62);
    playerOuterAoMat.opacity = THREE.MathUtils.clamp(0.32 * (1 - rain * 0.22 - night * 0.30), 0.14, 0.36);
    playerWetReflMat.opacity = THREE.MathUtils.clamp(wetGain * (0.94 + 0.06 * Math.sin(elapsed * 2.8)), 0.10, 0.42);
    playerOuterAo.position.set(-0.22 * (1 - night * 0.65), 0.019, -0.10 * (1 - night * 0.5));

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        const rainBoost = 0.62 + rain * 0.46 + dusk * 0.08 + lightning * 0.14;
        pe.puddle.material.opacity = Math.min(0.34, pe.baseOp * rainBoost);
        pe.puddle.material.color.setHex(pe.col);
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

    // 4B. 运河水线潮湿光泽更新（已移除穿模水晕贴花，零 GC、零 PointLight）
    waterlineMat.roughness = THREE.MathUtils.lerp(0.28, 0.10, rain);

    // 4C. 半透明渐变拖尾雨丝更新 + 柔和控制大气层飘叶（替换死白直线雨丝、告别卡通红海星）
    bindWeatherRefinement();
    if (weatherHook.rainLines) {
      weatherHook.rainLines.visible = false;
    }
    if (weatherHook.nearFlyby && weatherHook.nearFlyby.material && weatherHook.nearFlyby.material.uniforms && weatherHook.nearFlyby.material.uniforms.uOpacity) {
      weatherHook.nearFlyby.material.uniforms.uOpacity.value *= 0.42;
    }
    rainRibbonInst.visible = rain > 0.02;
    if (rainRibbonInst.visible) {
      cRainTmp.copy(cRainDay);
      if (dusk > 0.01) cRainTmp.lerp(cRainDusk, Math.min(1, dusk) * 0.62);
      if (night > 0.01) cRainTmp.lerp(cRainNight, Math.min(1, night) * 0.68);
      rainRibbonMat.uniforms.uColor.value.copy(cRainTmp);
      rainRibbonMat.uniforms.uOpacity.value = THREE.MathUtils.clamp(rain * 0.36 + lightning * 0.12, 0.06, 0.44);

      const camCenterX = typeof safeEnv.cameraX === 'number' ? safeEnv.cameraX : px;
      const slantRad = (14 + Math.min(1, wind) * 10) * (Math.PI / 180);
      const tanS = Math.tan(slantRad);
      const lenScale = 0.82 + rain * 0.45;
      for (let i = 0; i < ribbonRainCount; i++) {
        const rd = rainRibbonData[i];
        const dy = rd.speed * safeDt;
        rd.y -= dy;
        rd.x -= dy * tanS;
        if (rd.y < -0.4 || rd.x < camCenterX - 24 || rd.x > camCenterX + 26) {
          rd.x = camCenterX + ((i * 0.6180339 + elapsed * 0.13) % 1 - 0.45) * 44;
          rd.y = 14.8 + (i % 7) * 0.65;
          rd.z = rd.zMin + ((i * 0.381966) % 1) * rd.zSpan;
        }
        rainDummy.position.set(rd.x, rd.y, rd.z);
        rainDummy.rotation.set(0, 0, -slantRad);
        rainDummy.scale.set(rd.widthSc, rd.len * lenScale, 1);
        rainDummy.updateMatrix();
        rainRibbonInst.setMatrixAt(i, rainDummy.matrix);
      }
      rainRibbonInst.instanceMatrix.needsUpdate = true;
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

    // 6. 哥特石拱彩窗控曝联动（dusk 严格控制于 0.48~0.68 绝不过曝死白）
    for (let i = 0; i < gothicArchAnimators.length; i++) {
      const arch = gothicArchAnimators[i];
      arch.update(elapsed, safeEnv);
      if (arch.glassMat) {
        arch.glassMat.emissiveIntensity = THREE.MathUtils.clamp(
          0.48 + (safeEnv.sunFactor || 0) * 0.06 + dusk * 0.08 + night * 0.12 + lightning * 0.12,
          0.48,
          0.70 + lightning * 0.14
        );
      }
    }
  }

  function dispose() {
    // 100% 复原大气层共享雨丝与落叶几何状态，确保切换其他场景零副作用
    if (weatherHook.bound) {
      try {
        if (weatherHook.rainLines) weatherHook.rainLines.visible = weatherHook.prevRainVisible;
        if (weatherHook.leafInst && weatherHook.leafScaleApplied !== 1.0) {
          const inv = 1 / weatherHook.leafScaleApplied;
          weatherHook.leafInst.geometry.scale(inv, inv, 1);
          if (weatherHook.leafInst.material) weatherHook.leafInst.material.opacity = weatherHook.prevLeafOpacity;
          weatherHook.leafScaleApplied = 1.0;
        }
        if (weatherHook.nearFlyby && weatherHook.nearScaleApplied !== 1.0) {
          const invN = 1 / weatherHook.nearScaleApplied;
          weatherHook.nearFlyby.geometry.scale(invN, invN, 1);
          weatherHook.nearScaleApplied = 1.0;
        }
      } catch (_) {}
      weatherHook.bound = false;
    }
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
    softRacemeEntries.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
