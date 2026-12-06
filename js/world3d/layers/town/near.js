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
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 角色双靴专用深冷蓝黑贴地接触影 CanvasTexture（严格 SRGBColorSpace，烘焙深冷蓝黑核心防发灰悬浮） */
function createBootContactShadowTex(THREE, tracker, {
  coreRgba = 'rgba(8, 10, 24, 0.88)',
  midRgba = 'rgba(8, 10, 24, 0.62)',
  edgeRgba = 'rgba(10, 14, 30, 0.22)',
} = {}) {
  const sz = 128;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, sz, sz);
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 58);
  g.addColorStop(0.0, coreRgba);
  g.addColorStop(0.42, midRgba);
  g.addColorStop(0.74, edgeRgba);
  g.addColorStop(1.0, 'rgba(8, 10, 24, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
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
    roughness: 0.88,
    metalness: 0.03,
    envMapIntensity: 0.30,
  }));
  if (typeof H.applyWetShoreShader === 'function') {
    H.applyWetShoreShader(quayPlinthMat, {
      waterY: -0.52,
      above: 0.44,
      below: 0.28,
      darken: 0.50,
      wetRoughness: 0.16,
      mossColor: 0x22403a,
      mossStrength: 0.22,
      noiseAmp: 0.065,
      noiseFreq: 0.72,
      cacheTag: 'town_near_quay',
    });
  }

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

  // 动画集合与可逆掩隐清单（彻底摒弃无球法线/无消隐平片 PlaneGeometry 叶卡！）
  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];
  const maskedPlanterBlobs = [];
  const softRacemeEntries = [];

  /** 构建柔和立体拱弯紫藤花穗（统一经由 H.createLayeredFoliageCluster 球法线+掠角消隐渲染，零平面纸片！） */
  function createSoftWisteriaRacemeCluster({ width = 0.78, length = 0.56, count = 3, seed = 1 } = {}) {
    const rg = new THREE.Group();
    if (typeof H.createLayeredFoliageCluster !== 'function') return rg;
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'wisteria',
      width,
      height: length,
      depth: 0.16,
      layers: Math.max(3, Math.min(5, count)),
      swayAmp: 0.042,
      seed,
      withShadow: false,
    });
    rg.add(vine);
    foliageAnimators.push(vine);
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

  // 3. 左右最上角自然弯曲渐细探枝 + 3D 球法线体积叶簇（彻底拆除原无消隐 PlaneGeometry 平片探枝，全面升级为 H.createLayeredFoliageCluster 并收敛尺寸！）
  function addOverhangingBoughCorner({
    rootX,
    rootY,
    rootZ,
    dirSign,
    canopyStyleA,
    canopyStyleB,
    withSoftWisteria = false,
    seedBase,
    reach = 2.35,
    spanA = 1.72,
    spanB = 1.34,
  }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    // 优雅 S 形由粗渐细弯曲主枝与分杈小枝
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.48, 0.22),
      new THREE.Vector3(dirSign * reach * 0.34, 0.08, 0.06),
      new THREE.Vector3(dirSign * reach * 0.68, 0.20, -0.12),
      new THREE.Vector3(dirSign * reach, -0.14, -0.26),
    ]);
    const mainBranch = new THREE.Mesh(
      createTaperedBranchGeo(THREE, tracker, mainCurve, 0.064, 0.014, 16, 7),
      darkBarkMat
    );
    pivot.add(mainBranch);

    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.30, 0.09, 0.05),
      new THREE.Vector3(dirSign * reach * 0.58, -0.28, -0.22),
      new THREE.Vector3(dirSign * reach * 0.84, -0.44, -0.36),
    ]);
    const subBranch = new THREE.Mesh(
      createTaperedBranchGeo(THREE, tracker, subCurve, 0.038, 0.010, 12, 6),
      darkBarkMat
    );
    pivot.add(subBranch);

    // 统一使用双层 3D 体积核心 + 球法线 + 掠角消隐凸面叶壳（H.createLayeredFoliageCluster）
    function addVolumetricCanopyCluster(style, cx, cy, cz, span, seed) {
      if (typeof H.createLayeredFoliageCluster !== 'function') return;
      const volCluster = H.createLayeredFoliageCluster(tracker, {
        variant: 'canopy',
        style,
        width: span,
        height: span * 0.64,
        depth: span * 0.58,
        layers: 7,
        swayAmp: 0.045,
        seed,
        withShadow: false,
      });
      volCluster.position.set(cx, cy, cz);
      pivot.add(volCluster);
      foliageAnimators.push(volCluster);
    }

    addVolumetricCanopyCluster(canopyStyleA, dirSign * reach * 0.78, -0.05, -0.18, spanA, seedBase + 1);
    addVolumetricCanopyCluster(canopyStyleB, dirSign * reach * 0.48, -0.18, -0.26, spanB, seedBase + 2);

    // 仅在远东蓝枫侧克制点缀 3D 拱弯淡紫紫藤花穗
    if (withSoftWisteria) {
      const raceme = createSoftWisteriaRacemeCluster({
        width: 0.86,
        length: 0.72,
        count: 3,
        seed: seedBase + 5,
      });
      raceme.position.set(dirSign * reach * 0.70, -0.16, -0.24);
      pivot.add(raceme);
    }

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.73, dirSign });
  }

  // 主画面极左上/极右上前缘高处轻盈红枫/金桦垂枝前景框景（适配 FOV 35.5° 近景镜头，于左右顶角占画幅 ~6%–10%，绝不露断根、绝不挡主角与教堂主体！）
  const birchBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6e9ef,
    bumpMap: bumpWood,
    bumpScale: 0.018,
    roughness: 0.78,
    metalness: 0.02,
  }));

  addOverhangingBoughCorner({
    rootX: -5.55,
    rootY: 4.92,
    rootZ: fgEdgeZ + 2.70, // z = 6.20（树根位于画幅外 sx≈-528，零断根；叶簇轻盈探入左上顶角）
    dirSign: 1,
    canopyStyleA: 'mapleRed',
    canopyStyleB: 'birchGold',
    withSoftWisteria: false,
    seedBase: 101,
    reach: 3.00,
    spanA: 1.48,
    spanB: 1.24,
  });
  const rightBirchBoughAnchor = boughSwayers.length;
  addOverhangingBoughCorner({
    rootX: 5.55,
    rootY: 4.95,
    rootZ: fgEdgeZ + 2.70, // z = 6.20（树根位于画幅外 sx≈+2449，零断根；金桦/红枫叶簇轻盈探入右上顶角）
    dirSign: -1,
    canopyStyleA: 'birchGold',
    canopyStyleB: 'mapleRed',
    withSoftWisteria: false,
    seedBase: 201,
    reach: 3.00,
    spanA: 1.46,
    spanB: 1.22,
  });
  if (boughSwayers[rightBirchBoughAnchor] && boughSwayers[rightBirchBoughAnchor].pivot) {
    boughSwayers[rightBirchBoughAnchor].pivot.traverse((ch) => {
      if (ch && ch.isMesh && ch.material === darkBarkMat) {
        ch.material = birchBarkMat;
      }
    });
  }

  // 街区远西与远东漫游角落探枝（抬升越过远端前景石拱翼顶部，彻底零穿石！）
  addOverhangingBoughCorner({
    rootX: -25.8,
    rootY: 7.08,
    rootZ: fgEdgeZ + 2.85,
    dirSign: 1,
    canopyStyleA: 'mapleRed',
    canopyStyleB: 'birchGreen',
    withSoftWisteria: false,
    seedBase: 301,
    reach: 2.20,
    spanA: 1.62,
    spanB: 1.26,
  });
  addOverhangingBoughCorner({
    rootX: 25.8,
    rootY: 7.08,
    rootZ: fgEdgeZ + 2.85,
    dirSign: -1,
    canopyStyleA: 'iceViolet',
    canopyStyleB: 'birchGreen',
    withSoftWisteria: true,
    seedBase: 401,
    reach: 2.20,
    spanA: 1.62,
    spanB: 1.32,
  });

  /* ==========================================================================
   * 【二】中景滨水建筑与湿石路面精修（6 处雨天专属有机镜面水洼 + 哥特拱窗 + 纹章旗 + 阴影 + 斜射体积光束 + 微尘）
   * ========================================================================== */

  // 1. 滨水石堤与主广场 6 处有机镜面水洼（仅在雨天 rain > 0.03 显露，呈现 干石哑光 -> 暗色湿边 -> 镜面水洼 + 透视椭圆雨滴涟漪；晴天严格隐藏！）
  const puddleConfigs = [
    { x: -4.15,  z: -1.35, rx: 1.16, rz: 0.62, col: 0x10203a, baseOp: 0.56, seed: 11 },
    { x:  3.95,  z:  0.58, rx: 1.12, rz: 0.60, col: 0x10203a, baseOp: 0.56, seed: 23 },
    { x: -1.95,  z:  0.15, rx: 1.18, rz: 0.58, col: 0x0f1f38, baseOp: 0.58, seed: 29 },
    { x:  1.95,  z:  1.28, rx: 1.14, rz: 0.56, col: 0x0f1f38, baseOp: 0.56, seed: 31 },
    { x: -13.15, z:  1.18, rx: 1.20, rz: 0.64, col: 0x10203a, baseOp: 0.54, seed: 37 },
    { x:  10.55, z: -0.92, rx: 1.16, rz: 0.62, col: 0x10203a, baseOp: 0.54, seed: 51 },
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
      y: 0.024, // 略高于路面与 wetOverlay，零 Z-fighting
    });
    puddle.position.set(pc.x, 0, pc.z);
    puddle.visible = false;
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

  // 2. 西段商铺与民居斜角哥特石拱门窗框（已彻底删去礼拜堂门洞/彩窗、钟表塔、白石拱桥与东段钟楼的双层重复叠拱，100% 根除 Z-fighting！）
  const facadeArches = [
    // (d) 西段《月堇甜点魔导铺》正门尖拱石框 + 二层中窗拱框（springY 精准避开矩形门过梁与窗顶檐，零重叠零穿模）
    {
      x: -12.25, y: 0.08, z: -4.52, ry: 0,
      opts: { width: 1.34, height: 2.94, frameWidth: 0.16, depth: 0.24, springRatio: 0.78, tracery: false, pillarBases: true, color: 0xe8dfd0, accentColor: 0xe6c36c },
    },
    {
      x: -14.60, y: 4.00, z: -4.34, ry: 0,
      opts: { width: 1.24, height: 1.84, frameWidth: 0.14, depth: 0.20, springRatio: 0.72, tracery: false, pillarBases: false, color: 0xe8dfd0, accentColor: 0xe6c36c },
    },
    // (e) 西段书屋花艺阁底层双拱窗框（避让一层窗顶檐与二层腰梁）
    {
      x: -22.75, y: 1.00, z: -5.54, ry: 0,
      opts: { width: 1.12, height: 1.72, frameWidth: 0.14, depth: 0.20, springRatio: 0.74, tracery: false, pillarBases: false, color: 0xe5ddd0, accentColor: 0xe6c36c },
    },
    {
      x: -20.05, y: 1.00, z: -5.54, ry: 0,
      opts: { width: 1.12, height: 1.72, frameWidth: 0.14, depth: 0.20, springRatio: 0.74, tracery: false, pillarBases: false, color: 0xe5ddd0, accentColor: 0xe6c36c },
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

  // 东段白石拱桥与西段深木拱桥水下桥墩台（同步微调桥位，零穿树岛零穿喷泉亭！）
  const bridgeAbutments = [
    { x:  6.35, z: -4.22, ry: -0.14, mat: quayPlinthMat },
    { x: 12.15, z: -5.04, ry: -0.14, mat: quayPlinthMat },
    { x: -12.02, z: -4.28, ry: 0.15, mat: quayPlinthMat },
    { x: -6.10, z: -5.18, ry: 0.15, mat: quayPlinthMat },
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

  // 1. 4 座白色八角花盆同步新坐标（town.js 已全面升级为 3D H.createFloweringShrub，彻底移除盆壁浮贴绿苔/垂藤贴纸，保留干净雪瓷石盆壁！）
  const planterCoords = [
    { x: -20.20, z: -1.96 },
    { x: -9.45,  z: -1.82 },
    { x:  9.35,  z: -1.74 },
    { x: 19.55,  z: -1.78 },
  ];

  if (built && built.group && Array.isArray(built.group.children)) {
    const ch = built.group.children;
    for (let i = 0; i < ch.length; i++) {
      const obj = ch[i];
      if (!obj || !obj.isMesh || !obj.geometry || !obj.position) continue;
      const gType = obj.geometry.type;
      if (gType !== 'IcosahedronGeometry' && gType !== 'SphereGeometry' && gType !== 'DodecahedronGeometry') continue;
      if (Math.abs(obj.position.z - (-1.94)) > 0.25) continue;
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

  // 桥头 4 处石垛精雕雪瓷底座（双阶倒角底座顶面精确 y = 0.27，稳托 4 座桥头石灯；后角细尖顶外移至 ±0.47 留足 >= 0.10m 清晰净空！）
  const pierCapSpecs = [
    { x: -11.80, z: -2.76 },
    { x: -5.40,  z: -2.76 },
    { x: 6.40,   z: -2.76 },
    { x: 12.40,  z: -2.76 },
  ];
  const stonePierBaseGeo = tracker.geo(new THREE.BoxGeometry(1.16, 0.14, 0.82));
  const stonePierPedGeo = tracker.geo(new THREE.BoxGeometry(1.08, 0.12, 0.74));
  const stonePierGoldGeo = tracker.geo(new THREE.BoxGeometry(1.11, 0.024, 0.77));
  const stonePierCrownGeo = tracker.geo(new THREE.ConeGeometry(0.075, 0.18, 4));
  const stonePierGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.036, 0));
  for (let i = 0; i < pierCapSpecs.length; i++) {
    const sp = pierCapSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(sp.x, 0.08, sp.z);
    const pedBase = new THREE.Mesh(stonePierBaseGeo, quayPlinthMat);
    pedBase.position.y = 0.00;
    pedBase.receiveShadow = true;
    const ped = new THREE.Mesh(stonePierPedGeo, porcelainMat);
    ped.position.y = 0.13;
    ped.receiveShadow = true;
    const pedGold = new THREE.Mesh(stonePierGoldGeo, goldMat);
    pedGold.position.y = 0.078;
    const crownL = new THREE.Mesh(stonePierCrownGeo, porcelainMat);
    crownL.rotation.y = Math.PI * 0.25;
    crownL.position.set(-0.46, 0.27, -0.27);
    const crownR = crownL.clone();
    crownR.position.x = 0.46;
    const gemL = new THREE.Mesh(stonePierGemGeo, goldMat);
    gemL.position.set(-0.46, 0.38, -0.27);
    const gemR = gemL.clone();
    gemR.position.x = 0.46;
    pg.add(pedBase, ped, pedGold, crownL, crownR, gemL, gemR);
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
  // 仅加固北岸两座桥口过渡石阶（同步新东西桥位，零穿树岛与喷泉亭！）
  buildBridgeEndSteps({ x: 12.35, z: -4.96, ry: -0.14, width: 2.55, mat: porcelainMat, cheekMat: quayPlinthMat, dirSign: 1 });
  buildBridgeEndSteps({ x: -5.98, z: -5.14, ry: 0.15,  width: 2.75, mat: darkBarkMat,  cheekMat: quayPlinthMat, dirSign: 1 });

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
    roughness: 0.22,
    metalness: 0.04,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const waterlineSpecs = [
    { x: 0,     y: -0.34, z: 3.57,  w: 54.0, h: 0.48, ry: 0 },
    { x: 0,     y: -0.34, z: -3.17, w: 54.0, h: 0.48, ry: Math.PI },
    { x: -18.8, y: -0.34, z: -5.66, w: 16.5, h: 0.48, ry: 0 },
    { x: -0.1,  y: -0.34, z: -5.66, w: 17.0, h: 0.48, ry: 0 },
    { x: 11.3,  y: -0.34, z: -9.14, w: 5.2,  h: 0.48, ry: 0 },
    { x: 19.9,  y: -0.34, z: -6.02, w: 13.4, h: 0.48, ry: 0 },
  ];
  for (let i = 0; i < waterlineSpecs.length; i++) {
    const ws = waterlineSpecs[i];
    const strip = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(ws.w, ws.h)), waterlineMat);
    strip.position.set(ws.x, ws.y, ws.z);
    if (ws.ry) strip.rotation.y = ws.ry;
    group.add(strip);
  }

  // （已彻底移除原 y = -0.478 固定高度 14 张运河水晕贴花及 16 道横杠贴图，运河倒影完全由清透 GLSL 水面着色器实时渲染，零水下穿模！）

  // 3. 悬垂王都城门/礼拜堂/商铺/钟楼纹章旗帜（全员接入 banner_royal_capital 并按宿主立面 Z/X 精准对齐 + 补齐实墙锚支架，零浮空、零埋墙、零切 cap1/桥墩！）
  const bannerConfigs = [
    // [0–1] 礼拜堂外侧扶壁 t2 正面（z_front = -6.065；z=-5.96 紧贴实锚，底沿 y=4.93 严高于 cap1 4.67）
    { x: -6.80, y: 7.65, z: -5.96, ry: 0, w: 0.92, h: 2.72, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: true, bracketD: 0.20, artKey: 'banner_royal_capital', useHeraldicMesh: true },
    { x:  6.80, y: 7.65, z: -5.96, ry: 0, w: 0.92, h: 2.72, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: true, bracketD: 0.20, artKey: 'banner_royal_capital', useHeraldicMesh: true },
    // [2–3] 礼拜堂内侧扶壁 t2 正面（z_front = -6.291；z=-6.19 紧贴实锚，底沿 y=5.07 严高于 cap1 4.67，零浮空零切 cap1！）
    { x: -3.20, y: 7.45, z: -6.19, ry: 0, w: 0.62, h: 2.38, p: '#1e40af', a: '#f0cf7b', emblem: 'crest', fringe: true, bracketD: 0.20, artKey: 'banner_royal_capital', useHeraldicMesh: true },
    { x:  3.20, y: 7.45, z: -6.19, ry: 0, w: 0.62, h: 2.38, p: '#1e40af', a: '#f0cf7b', emblem: 'crest', fringe: true, bracketD: 0.20, artKey: 'banner_royal_capital', useHeraldicMesh: true },
    // [4–5] 北境官道城门外侧副拱外墩南立面（x=±4.50, z_front=-3.19；z=-2.95 严避拱券 -3.03，双铁臂深锚入墙体 -3.25，彻底消除穿切桥墩！）
    { x: -4.50, y: 3.88, z: -2.95, ry: 0, w: 0.48, h: 1.36, p: '#1658eb', a: '#e8c776', emblem: 'fleur', fringe: true, bracketD: 0.30, artKey: 'banner_royal_capital', useHeraldicMesh: true },
    { x:  4.50, y: 3.88, z: -2.95, ry: 0, w: 0.48, h: 1.36, p: '#1658eb', a: '#e8c776', emblem: 'fleur', fringe: true, bracketD: 0.30, artKey: 'banner_royal_capital', useHeraldicMesh: true },
    // [6–8] 西段商铺与钟表小塔楼二层实墙（微提避开窗台垂藤，双铁臂实锚墙面，零穿藤！）
    { x: -17.85, y: 6.02, z: -4.28, ry: 0, w: 0.46, h: 1.64, p: '#3730a3', a: '#f3d17c', emblem: 'fleur', fringe: true, bracketD: 0.20 },
    { x: -18.78, y: 5.84, z: -5.32, ry: 0, w: 0.50, h: 1.56, p: '#b7802e', a: '#fef3c7', emblem: 'crest', fringe: false, bracketD: 0.20 },
    { x:  -8.64, y: 6.30, z: -6.62, ry: 0, w: 0.56, h: 2.02, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: false, bracketD: 0.20 },
    // [9–10] 东段钟楼双侧转角扶壁正面（同步钟楼移位 x=12.25, z=-15.85, scale=0.68 精准贴墙实锚！）
    { x: 10.86, y: 6.12, z: -14.22, ry: 0, w: 0.44, h: 1.64, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: false, bracketD: 0.20, artKey: 'banner_royal_capital', useHeraldicMesh: true },
    { x: 13.64, y: 6.12, z: -14.22, ry: 0, w: 0.44, h: 1.64, p: '#1658eb', a: '#e8c776', emblem: 'crystal', fringe: false, bracketD: 0.20, artKey: 'banner_royal_capital', useHeraldicMesh: true },
  ];

  for (let i = 0; i < bannerConfigs.length; i++) {
    const bc = bannerConfigs[i];
    let b;
    if (bc.useHeraldicMesh && typeof H.createHeraldicBannerMesh === 'function') {
      b = H.createHeraldicBannerMesh(tracker, {
        textureKey: bc.artKey,
        width: bc.w,
        height: bc.h,
        hemStyle: 'swallowtail',
        pleats: 2,
        foldDepth: 0.032,
        withRod: true,
        withFringe: bc.fringe !== false,
        withBrackets: false,
        anchor: 'top',
      });
    } else {
      b = H.createDrapedFabricBanner(tracker, {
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
    }
    // 统一补齐双锻铁墙锚支架（自横杆 y=+0.032 向 -Z 延伸 bracketD 扎实锚入宿主石墙，零悬空零脱墙！）
    const bLen = bc.bracketD || 0.20;
    const armGeo = tracker.geo(new THREE.BoxGeometry(0.036, 0.040, bLen));
    const plateGeo = tracker.geo(new THREE.BoxGeometry(0.082, 0.11, 0.024));
    for (const side of [-1, 1]) {
      const bx = side * (bc.w * 0.42);
      const arm = new THREE.Mesh(armGeo, ironMat);
      arm.position.set(bx, 0.032, -bLen * 0.5);
      const plate = new THREE.Mesh(plateGeo, ironMat);
      plate.position.set(bx, 0.032, -bLen + 0.012);
      b.add(arm, plate);
    }
    b.position.set(bc.x, bc.y, bc.z);
    if (bc.ry) b.rotation.y = bc.ry;
    group.add(b);
    bannerAnimators.push({ banner: b, phase: i * 0.85 });
  }

  // 东段石桥东西两端独立锻铁旗杆 + 厚重三阶雕花落地石础与卷草铁撑（R9：西旗杆移至开阔独立石墩位 (10.50, -2.16)，与雪瓷花盆 7.45、东桥头宫灯 12.40、白石拱桥及所有路灯均保持清晰净空零穿模！）
  const poleGeo = tracker.geo(new THREE.CylinderGeometry(0.034, 0.048, 3.65, 8));
  const polePlinthBotGeo = tracker.geo(new THREE.BoxGeometry(0.54, 0.18, 0.54));
  const polePlinthMidGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.26, 0.28, 8));
  const polePlinthCapGeo = tracker.geo(new THREE.CylinderGeometry(0.25, 0.22, 0.08, 8));
  const poleSocketGeo = tracker.geo(new THREE.CylinderGeometry(0.075, 0.12, 0.22, 8));
  const poleTipGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  const poleScrollGeo = tracker.geo(new THREE.TorusGeometry(0.095, 0.014, 6, 12, Math.PI * 0.85));
  [
    { x: 10.50, z: -2.16, p: '#c28b34', a: '#fff3c4', emblem: 'fleur', name: 'town_east_bridge_flagpole_west' },
    { x: 18.30, z: -2.62, p: '#1658eb', a: '#e8c776', emblem: 'crystal', name: 'town_east_bridge_flagpole_east' },
  ].forEach((bp, idx) => {
    const pg = new THREE.Group();
    pg.name = bp.name;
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
    pGoldRing.rotation.set(Math.PI * 0.5, 0, Math.PI / 8);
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
  addShadow(10.15, northBankY, -9.45, 4.8, 1.45, 0.40, 'rect'); // 东岸滨水半木联排屋墙脚（同步 x=10.15）
  addShadow(16.15, northBankY, -7.75, 5.6, 2.7, 0.32, 'oval'); // 绿顶喷泉凉亭北岸台地侧阴影
  addShadow(12.25, northBankY, -14.15, 4.2, 1.55, 0.44, 'rect'); // 钟楼塔基墙脚（同步 x=12.25, z=-15.85）

  // 主街道石堤接触阴影（路面 y = 0.0，贴花设在 0.011）
  const deckY = 0.011;
  // 北境石拱门廊双墩
  addShadow(-1.92, deckY, -3.02, 1.58, 1.52, 0.44, 'rect');
  addShadow(1.92, deckY, -3.02, 1.58, 1.52, 0.44, 'rect');
  // 5 处桥头欧洲哥特石柱宫灯（与 town.js 精准坐标 100% 同步）
  [[-11.80, -2.76], [-5.40, -2.76], [6.40, -2.76], [12.40, -2.76], [22.65, -2.05]].forEach(([lx, lz]) => {
    addShadow(lx, deckY, lz, 1.12, 1.12, 0.40, 'oval');
  });
  // 4 座错落欧式铁艺扶手公园长椅（与 town.js 同步）
  [[-2.75, 2.12], [19.75, 2.04], [-18.65, 2.02], [15.65, 2.04]].forEach(([bx, bz]) => {
    addShadow(bx, deckY, bz, 2.30, 1.12, 0.40, 'rect');
  });
  // 4 座石雕花坛 + 2 座主镜头滨水白桦树池接触阴影（与 town.js 同步）
  [[-9.45, -1.82], [9.35, -1.74], [19.55, -1.78], [-20.20, -1.96]].forEach(([fx, fz]) => addShadow(fx, deckY, fz, 1.48, 1.48, 0.40, 'oval'));
  [[-6.85, -2.35], [7.45, -2.30]].forEach(([bx, bz]) => addShadow(bx, deckY, bz, 1.62, 1.56, 0.44, 'oval'));
  // 9 盏铸铁双头路灯底座（与 town.js lampSpecs 100% 同步）
  [
    [-22.20, -2.52], [-16.65, 2.72], [-13.65, -2.28], [-4.60, 2.72],
    [5.75, 2.70], [13.65, 2.72], [16.40, -2.56], [17.65, 2.72], [21.05, -2.60],
  ].forEach(([lx, lz]) => addShadow(lx, deckY, lz, 1.04, 1.04, 0.36, 'oval'));
  // 西侧露天茶歇圆桌与橡木桶群（同步 cafeGroup 新位置 -15.95, -1.92）
  addShadow(-15.95, deckY, -1.92, 2.35, 1.55, 0.38, 'oval');
  addShadow(-18.15, deckY, -1.98, 1.65, 1.16, 0.36, 'oval');

  // 东段桥头 2 根独立锻铁旗杆落地石础阴影（与新东旗杆 18.30, -2.62 同步）
  addShadow(10.50, deckY, -2.16, 0.96, 0.96, 0.44, 'rect');
  addShadow(18.30, deckY, -2.62, 0.96, 0.96, 0.44, 'rect');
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
  // 北岸实体台地与涉水树岛乔木脚部接触阴影（与 town.js 精校树位 100% 同步）
  [
    [-5.15, -5.25], [5.05, -5.30], [9.65, -7.65],
    [-27.25, -7.15], [-26.50, -14.40], [-20.80, -14.60], [-15.40, -14.35], [-10.25, -15.10],
    [-5.20, -15.55], [5.35, -15.65], [16.20, -17.60], [25.35, -6.70], [26.50, -12.60],
  ].forEach(([tx, tz]) => {
    addShadow(tx, northBankY, tz, 1.45, 1.35, 0.36, 'oval');
  });

  /* ==========================================================================
   * 【二C】角色双靴专属椭圆深色接触阴影（主角希尔维亚 + 红金裙少女等全部城镇 NPC）& 渐变拖尾雨丝
   * 严格绘制于罗盘地砖 (renderOrder=0) 与湿石反光 (renderOrder=1) 之上、靴底之下：
   *   y = groundY + 0.016, depthWrite: false, renderOrder = 8, #121522, opacity: 0.56 双靴核 + 柔和外圈
   * ========================================================================== */

  const GROUND_Y = 0.0;
  const BOOT_SHADOW_Y = GROUND_Y + 0.016;
  const BOOT_SHADOW_HEX = 0x121522;
  const bootCoreOvalTex = createSoftShadowOvalTex(THREE, tracker, 1.0, 0.62);
  const aoTexInner = createSoftShadowOvalTex(THREE, tracker, 0.90, 0.44);
  const aoTexOuter = createSoftShadowOvalTex(THREE, tracker, 0.68, 0.26);
  const wetReflTex = createPlayerWetReflTex(THREE, tracker);

  // 1. 主角（希尔维亚）双靴正下方独立左右椭圆深色接触影（#121522, opacity=0.56, y=0.016, renderOrder=8）+ 柔和外圈
  const playerGroundGroup = new THREE.Group();
  playerGroundGroup.name = 'town_player_grounding';
  playerGroundGroup.position.set(0, 0, 0.8);

  const playerBootAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: bootCoreOvalTex,
    color: BOOT_SHADOW_HEX,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -8,
  }));
  const playerInnerAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: aoTexInner,
    color: BOOT_SHADOW_HEX,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -6,
  }));
  const playerOuterAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: aoTexOuter,
    color: BOOT_SHADOW_HEX,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  }));
  const playerWetReflMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: wetReflTex,
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const pPlaneGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
  pPlaneGeo.rotateX(-Math.PI * 0.5);

  const playerBootLeft = new THREE.Mesh(pPlaneGeo, playerBootAoMat);
  playerBootLeft.name = 'sylvia_boot_shadow_left';
  playerBootLeft.scale.set(0.40, 1, 0.24);
  playerBootLeft.position.set(-0.16, BOOT_SHADOW_Y, 0.01);
  playerBootLeft.renderOrder = 8;

  const playerBootRight = new THREE.Mesh(pPlaneGeo, playerBootAoMat);
  playerBootRight.name = 'sylvia_boot_shadow_right';
  playerBootRight.scale.set(0.40, 1, 0.24);
  playerBootRight.position.set(0.16, BOOT_SHADOW_Y, -0.01);
  playerBootRight.renderOrder = 8;

  const playerInnerAo = new THREE.Mesh(pPlaneGeo, playerInnerAoMat);
  playerInnerAo.name = 'sylvia_shadow_soft_inner';
  playerInnerAo.scale.set(0.96, 1, 0.46);
  playerInnerAo.position.set(0, BOOT_SHADOW_Y - 0.0004, 0);
  playerInnerAo.renderOrder = 7;

  const playerOuterAo = new THREE.Mesh(pPlaneGeo, playerOuterAoMat);
  playerOuterAo.name = 'sylvia_shadow_soft_outer';
  playerOuterAo.scale.set(1.66, 1, 0.84);
  playerOuterAo.position.set(-0.20, BOOT_SHADOW_Y - 0.0008, -0.09);
  playerOuterAo.renderOrder = 6;

  const playerWetRefl = new THREE.Mesh(pPlaneGeo, playerWetReflMat);
  playerWetRefl.scale.set(0.86, 1, 1.28);
  playerWetRefl.position.set(0, 0.015, 0.52);
  playerWetRefl.renderOrder = 3;

  playerGroundGroup.add(playerWetRefl, playerOuterAo, playerInnerAo, playerBootLeft, playerBootRight);
  group.add(playerGroundGroup);

  // 1B. 全部城镇 NPC（红金裙少女贝阿特丽丝 @ x=-11.2, z=0.8 等）双靴专属椭圆深色接触阴影 + 柔和外圈（R9 微增 ~18% 浓度与希尔维亚齐平）
  const npcBootShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: bootCoreOvalTex,
    color: BOOT_SHADOW_HEX,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -8,
  }));
  const npcMidAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: aoTexInner,
    color: BOOT_SHADOW_HEX,
    transparent: true,
    opacity: 0.40,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -6,
  }));
  const npcCastShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: aoTexOuter,
    color: BOOT_SHADOW_HEX,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  }));

  const npcList = (built && Array.isArray(built.npcs) && built.npcs.length > 0)
    ? built.npcs
    : [{ spriteId: 'beatrice', x: -10.30, z: 0.8 }];
  const npcGroundEntries = [];
  for (let ni = 0; ni < npcList.length; ni++) {
    const nd = npcList[ni];
    if (!nd || typeof nd.x !== 'number' || typeof nd.z !== 'number') continue;
    const ng = new THREE.Group();
    const sid = nd.spriteId || ('npc_' + ni);
    ng.name = sid === 'beatrice' ? 'town_npc_beatrice_grounding' : ('town_npc_' + sid + '_grounding');
    ng.position.set(nd.x, 0, nd.z);

    const bootL = new THREE.Mesh(pPlaneGeo, npcBootShadowMat);
    bootL.name = sid + '_boot_shadow_left';
    bootL.scale.set(0.42, 1, 0.25);
    bootL.position.set(-0.17, BOOT_SHADOW_Y, 0.02);
    bootL.renderOrder = 8;

    const bootR = new THREE.Mesh(pPlaneGeo, npcBootShadowMat);
    bootR.name = sid + '_boot_shadow_right';
    bootR.scale.set(0.42, 1, 0.25);
    bootR.position.set(0.18, BOOT_SHADOW_Y, -0.01);
    bootR.renderOrder = 8;

    const midAo = new THREE.Mesh(pPlaneGeo, npcMidAoMat);
    midAo.name = sid + '_shadow_soft_inner';
    midAo.scale.set(0.94, 1, 0.44);
    midAo.position.set(0, BOOT_SHADOW_Y - 0.0004, 0);
    midAo.renderOrder = 7;

    const castSh = new THREE.Mesh(pPlaneGeo, npcCastShadowMat);
    castSh.name = sid + '_shadow_soft_outer';
    castSh.scale.set(1.64, 1, 0.82);
    castSh.position.set(-0.22, BOOT_SHADOW_Y - 0.0008, -0.11);
    castSh.renderOrder = 6;

    ng.add(castSh, midAo, bootL, bootR);
    group.add(ng);
    npcGroundEntries.push({ group: ng, castSh });
  }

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
  rainRibbonInst.renderOrder = 9;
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

  // 6. 左上方晚霞方向斜射 3 缕暖杏金黄昏丁达尔体积光束（rz > 0 自左上向右下斜穿 x∈[-6,+5], y∈[1.5,6.5]，opacity 0.13–0.18 高斯羽化零硬边）
  const duskGodRays = [];
  if (typeof H.createVolumetricShaft === 'function') {
    const raySpecs = [
      { x: -3.6, y: 4.10, z: -1.8, rz: 0.44, rx: 0.10, topR: 0.92, botR: 2.55, height: 9.6, color: 0xffc982, baseOp: 0.165, phase: 0.0 },
      { x: -0.7, y: 4.30, z: -2.4, rz: 0.42, rx: 0.10, topR: 1.05, botR: 2.85, height: 10.0, color: 0xffd292, baseOp: 0.175, phase: 1.8 },
      { x:  2.2, y: 4.45, z: -3.0, rz: 0.40, rx: 0.10, topR: 0.95, botR: 2.65, height: 9.8, color: 0xffdba0, baseOp: 0.148, phase: 3.5 },
    ];
    for (let i = 0; i < raySpecs.length; i++) {
      const rs = raySpecs[i];
      const sh = H.createVolumetricShaft(tracker, {
        topR: rs.topR,
        botR: rs.botR,
        height: rs.height,
        color: rs.color,
        opacity: rs.baseOp,
        fixedColor: true,
        readabilityBoost: 1.12,
        streakIntensity: 0.92,
      });
      const mesh = (sh && sh.mesh) ? sh.mesh : (sh && sh.isObject3D ? sh : null);
      if (mesh) {
        mesh.position.set(rs.x, rs.y, rs.z);
        mesh.rotation.set(rs.rx, 0, rs.rz);
        group.add(mesh);
        duskGodRays.push({ shaft: sh, mesh, color: rs.color, baseOp: rs.baseOp, phase: rs.phase });
      }
    }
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
    const wetGain = 0.08 + rain * 0.12 + dusk * 0.04 + night * 0.04;
    playerBootAoMat.opacity = THREE.MathUtils.clamp(0.56 - night * 0.02, 0.54, 0.56);
    playerInnerAoMat.opacity = THREE.MathUtils.clamp(0.34 - night * 0.04, 0.26, 0.36);
    playerOuterAoMat.opacity = THREE.MathUtils.clamp(0.24 * (1 - rain * 0.18 - night * 0.24), 0.14, 0.26);
    playerWetReflMat.opacity = THREE.MathUtils.clamp(wetGain * (0.94 + 0.06 * Math.sin(elapsed * 2.8)), 0.06, 0.20);
    playerOuterAo.position.set(-0.20 * (1 - night * 0.65), BOOT_SHADOW_Y - 0.0008, -0.09 * (1 - night * 0.5));
    const strideShift = playerMoved ? Math.sin(elapsed * 10.5) * 0.032 : 0;
    playerBootLeft.position.set(-0.16, BOOT_SHADOW_Y, 0.01 + strideShift);
    playerBootRight.position.set(0.16, BOOT_SHADOW_Y, -0.01 - strideShift);
    npcBootShadowMat.opacity = THREE.MathUtils.clamp(0.66 - night * 0.02, 0.64, 0.66);
    npcMidAoMat.opacity = THREE.MathUtils.clamp(0.40 - night * 0.04, 0.32, 0.42);
    npcCastShadowMat.opacity = THREE.MathUtils.clamp(0.28 * (1 - rain * 0.16 - night * 0.24), 0.18, 0.30);
    for (let ni = 0; ni < npcGroundEntries.length; ni++) {
      npcGroundEntries[ni].castSh.position.set(-0.22 * (1 - night * 0.60), BOOT_SHADOW_Y - 0.0008, -0.11 * (1 - night * 0.45));
    }

    const hasRainPuddles = rain > 0.03;
    const puddleFade = THREE.MathUtils.clamp((rain - 0.03) / 0.25, 0, 1);
    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.visible = hasRainPuddles;
      if (!hasRainPuddles) continue;
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        const rainBoost = (0.76 + rain * 0.36 + dusk * 0.10 + lightning * 0.14) * puddleFade;
        pe.puddle.material.opacity = Math.min(0.66, pe.baseOp * rainBoost);
        pe.puddle.material.color.setHex(pe.col);
        pe.puddle.material.roughness = THREE.MathUtils.lerp(0.05, 0.018, rain);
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

    // 4B. 运河水线潮湿光泽更新（严格落于 0.12–0.22 潮润区间，已移除穿模水晕贴花，零 GC、零 PointLight）
    waterlineMat.roughness = THREE.MathUtils.lerp(0.22, 0.12, rain);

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

    // 7. 左上方晚霞斜射丁达尔体积光束更新（黄昏/昼间稳驻 opacity 0.13–0.18 柔和呼吸，高斯羽化零硬边）
    const dayDuskFactor = 1.0 - night * 0.70;
    const raySunWeight = THREE.MathUtils.clamp((0.86 + dusk * 0.24) * dayDuskFactor, 0.0, 1.12);
    const minRayOp = 0.13 * dayDuskFactor;
    for (let i = 0; i < duskGodRays.length; i++) {
      const gr = duskGodRays[i];
      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.55 + gr.phase);
      const op = THREE.MathUtils.clamp(gr.baseOp * raySunWeight * breathe, 0.0, 0.18);
      gr.mesh.visible = op > 0.015;
      if (gr.mesh.visible && gr.shaft && typeof gr.shaft.setState === 'function') {
        gr.shaft.setState(gr.color, Math.max(minRayOp, op), elapsed);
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
    duskGodRays.length = 0;
    softRacemeEntries.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
