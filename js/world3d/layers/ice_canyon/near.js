/**
 * js/world3d/layers/ice_canyon/near.js
 * 赫兰防线 · 冰封峡谷（ice_canyon）— 前景锯齿冰棱框景、中景解积木化与镜面坚冰层
 *
 * 严格规范：
 *   - 零 import 语句；统一通过 enhanceNear(THREE, ctx, built) 注入依赖
 *   - 零新增 PointLight；严禁把共享 worldTex 贴图塞入 tracker.tex()
 *   - R2 前景电影级锯齿冰棱拱门与风雪框景（z > walkBounds.maxZ + 0.55，严守中央视野与 4 机位零遮挡）
 *   - 可逆掩隐原场景 6 处单调圆球前景雪堆（dispose() 100% 复原），替换为棱角覆雪寒岩与透明碎冰棱
 *   - R3 中景哨塔/左右关口/掩体斜角冰石尖拱（H.createExtrudedGothicArch）+ PBR 冰石压层 + 赫兰垂旗 + 覆雪寒松
 *   - R4 4 处镜面坚冰滩（H.createWetPuddleMirror + 定制裂纹薄冰 CanvasTexture 叠片，联动踏冰微光）+ 全量接触阴影
 *   - R7 峡谷天隙斜射极寒钻石冰尘光柱（H.createSunbeamDustMotes + VolumetricShaft）+ 横向流雪薄雾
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

/**
 * 构建刀削锯齿冰棱岩柱几何体（底部宽实扎地，侧面锐利多棱，绝非圆滑圆柱/方块）
 */
function createJaggedIcePillarGeo(THREE, tracker, radiusTop, radiusBot, height, seed) {
  const geo = tracker.geo(new THREE.CylinderGeometry(radiusTop, radiusBot, height, 7, 6));
  const pos = geo.attributes.position;
  const rng = makeSeededRng(seed);
  const tiltX = (rng() - 0.5) * 0.16;
  const tiltZ = (rng() - 0.5) * 0.12;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const yn = (y + height * 0.5) / height;
    const ang = Math.atan2(z, x);
    const facet = 1.0 + 0.24 * Math.sin(ang * 3.0 + seed) + 0.16 * Math.cos(ang * 5.0 - yn * 4.5);
    const taper = 1.0 - yn * 0.18 + Math.sin(yn * Math.PI * 3.0 + seed * 0.7) * 0.08;
    x = x * facet * taper + yn * height * tiltX;
    z = z * facet * taper * 0.82 + yn * height * tiltZ;
    if (yn > 0.90) {
      y += Math.sin(ang * 2.0 + seed) * height * 0.07;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 定制 CanvasTexture：镜面坚冰内部放射状冰裂纹 + 霜白微光折边（叠加于 WetPuddleMirror 上）
 */
function createCrackedIceDecalTex(THREE, tracker, seed = 307) {
  const sz = 512;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, sz, sz);
  const cx = sz * 0.5;
  const cy = sz * 0.5;

  // 1. 中心冰面内部折射淡冰蓝透亮底晕
  const baseGrad = ctx.createRadialGradient(cx, cy, sz * 0.05, cx, cy, sz * 0.46);
  baseGrad.addColorStop(0.0, 'rgba(218, 245, 255, 0.32)');
  baseGrad.addColorStop(0.55, 'rgba(130, 206, 252, 0.18)');
  baseGrad.addColorStop(0.84, 'rgba(186, 232, 255, 0.24)');
  baseGrad.addColorStop(1.0, 'rgba(186, 232, 255, 0.0)');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, sz * 0.46, 0, Math.PI * 2);
  ctx.fill();

  // 2. 放射状主冰裂纹 + 二级枝叉裂隙（明暗双线模拟冰层厚度折射）
  const hubCount = 2;
  for (let h = 0; h < hubCount; h++) {
    const hx = cx + (h === 0 ? -0.10 : 0.14) * sz + (rng() - 0.5) * 28;
    const hy = cy + (h === 0 ? 0.06 : -0.08) * sz + (rng() - 0.5) * 28;
    const rays = 6 + Math.floor(rng() * 4);
    for (let r = 0; r < rays; r++) {
      let ang = (r / rays) * Math.PI * 2 + (rng() - 0.5) * 0.45;
      let px = hx;
      let py = hy;
      const segs = 4 + Math.floor(rng() * 4);

      const pts = [[px, py]];
      for (let s = 0; s < segs; s++) {
        ang += (rng() - 0.5) * 0.62;
        const step = 22 + rng() * 34;
        px += Math.cos(ang) * step;
        py += Math.sin(ang) * step;
        pts.push([px, py]);
      }

      // 深冰裂缝底影
      ctx.strokeStyle = 'rgba(14, 52, 96, 0.52)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let k = 0; k < pts.length; k++) {
        if (k === 0) ctx.moveTo(pts[k][0] + 1.4, pts[k][1] + 1.4);
        else ctx.lineTo(pts[k][0] + 1.4, pts[k][1] + 1.4);
      }
      ctx.stroke();

      // 剔透霜白折光裂棱
      ctx.strokeStyle = 'rgba(240, 252, 255, 0.88)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let k = 0; k < pts.length; k++) {
        if (k === 0) ctx.moveTo(pts[k][0], pts[k][1]);
        else ctx.lineTo(pts[k][0], pts[k][1]);
      }
      ctx.stroke();

      // 细小副裂纹
      if (pts.length > 2 && rng() > 0.25) {
        const bp = pts[1 + Math.floor(rng() * (pts.length - 2))];
        const bAng = ang + (rng() > 0.5 ? 0.82 : -0.82);
        const bLen = 18 + rng() * 34;
        ctx.strokeStyle = 'rgba(224, 246, 255, 0.66)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(bp[0], bp[1]);
        ctx.lineTo(bp[0] + Math.cos(bAng) * bLen, bp[1] + Math.sin(bAng) * bLen);
        ctx.stroke();
      }
    }
  }

  // 3. 冰面薄霜边缘与微晶反光点
  for (let i = 0; i < 65; i++) {
    const a = rng() * Math.PI * 2;
    const rad = sz * (0.12 + rng() * 0.34);
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    const r = 1.2 + rng() * 2.8;
    ctx.fillStyle = rng() > 0.3 ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 244, 210, 0.58)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. 圆形有机柔边遮罩
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createRadialGradient(cx, cy, sz * 0.14, cx, cy, sz * 0.48);
  mask.addColorStop(0.0, 'rgba(255,255,255,1)');
  mask.addColorStop(0.68, 'rgba(255,255,255,0.92)');
  mask.addColorStop(0.92, 'rgba(255,255,255,0.35)');
  mask.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, sz, sz);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 冰封峡谷中前景精修层入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, meta, sceneMeta }
 * @param {object} built - buildScene() 返回对象
 */
export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ice_canyon_near_layer';

  const rng = makeSeededRng(20261209);
  const walkBounds = (meta && meta.walkBounds) || { minX: -18.5, maxX: 18.5, minZ: -2.5, maxZ: 2.6 };
  const fgStartZ = walkBounds.maxZ + 0.55; // 3.15（严守前景安全线）

  // PBR 贴图安全取用（绝不把共享 worldTex 贴图放进 tracker.tex！）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpCobble = (worldTex && worldTex.bumps && worldTex.bumps.cobble) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;

  // 明亮通透冰川石材与晶透寒冰材质
  const frostStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc8dff4,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar,
    roughness: 0.68,
    metalness: 0.06,
  }));

  const darkFrostRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7699bf,
    bumpMap: bumpCobble || bumpAshlar,
    bumpScale: 0.032,
    roughness: 0.72,
    metalness: 0.08,
    flatShading: true,
  }));

  const snowCapMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf2f9ff,
    roughness: 0.54,
    metalness: 0.02,
    clearcoat: 0.35,
    clearcoatRoughness: 0.38,
  }));

  const crystalIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xaee9ff,
    emissive: new THREE.Color(0x1b7ec2),
    emissiveIntensity: 0.34,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.84,
    flatShading: true,
  }));

  const clearIcicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdaf6ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.30,
    roughness: 0.06,
    metalness: 0.04,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x223044,
    bumpMap: bumpIron,
    bumpScale: 0.018,
    roughnessMap: roughIron,
    roughness: 0.38,
    metalness: 0.84,
  }));

  const champagneTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6cf92,
    roughness: 0.30,
    metalness: 0.84,
  }));

  // 动画器与状态池
  const maskedFgDrifts = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const treeAnimators = [];
  const dustAnimators = [];
  const nearShafts = [];
  const mistFlowMats = [];
  const icicleSwayers = [];

  /* ==========================================================================
   * 【零】可逆掩隐原场景 6 处单调圆球前景雪堆（fgDrifts: z ∈ [3.2, 4.3]）
   *       原位换装多棱覆雪寒岩块与碎冰棱角，吃足 HD-2D 移轴景深虚化，dispose() 100% 复原
   * ========================================================================== */
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (
        obj &&
        obj.isMesh &&
        obj.geometry &&
        obj.geometry.type === 'SphereGeometry' &&
        obj.position &&
        obj.position.z >= 3.2 &&
        obj.position.z <= 4.3 &&
        obj.position.y <= 0.3
      ) {
        maskedFgDrifts.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 【一】R2 电影级前景锯齿冰棱拱门与风雪框景（严格位于 z > 3.15）
   *       主视野中央 x ∈ [-5.2, +5.2] 100% 通透，严格避让 hero/near/props/far 四机位
   * ========================================================================== */

  function addForegroundIceArchWing(x, z, sideSign, seedBase, scale = 1.0) {
    // sideSign: -1 左翼（冰棱向右上方内探），+1 右翼（冰棱向左上方内探）
    const wing = new THREE.Group();
    wing.position.set(x, -0.35, z);
    wing.rotation.y = -sideSign * 0.44;
    if (scale !== 1.0) wing.scale.setScalar(scale);

    // 1. 底部厚重多棱覆雪寒岩柱基（深扎地下 y = -0.6，彻底杜绝悬浮）
    const baseRockGeo = createJaggedIcePillarGeo(THREE, tracker, 0.72, 1.25, 2.35, seedBase + 1);
    const baseRock = new THREE.Mesh(baseRockGeo, darkFrostRockMat);
    baseRock.position.set(0, 1.05, 0);
    wing.add(baseRock);

    // 2. 主冰棱刀削岩柱（微微向内上方斜弯构成天然冰拱腿）
    const mainPillarGeo = createJaggedIcePillarGeo(THREE, tracker, 0.46, 0.88, 6.2, seedBase + 2);
    const mainPillar = new THREE.Mesh(mainPillarGeo, crystalIceMat);
    mainPillar.position.set(-sideSign * 0.14, 4.15, -0.05);
    mainPillar.rotation.z = sideSign * 0.11;
    wing.add(mainPillar);

    // 伴生次冰棱尖刺
    const subPillarGeo = createJaggedIcePillarGeo(THREE, tracker, 0.20, 0.56, 3.9, seedBase + 3);
    const subPillar = new THREE.Mesh(subPillarGeo, clearIcicleMat);
    subPillar.position.set(sideSign * 0.56, 2.35, 0.18);
    subPillar.rotation.z = -sideSign * 0.14;
    wing.add(subPillar);

    // 3. 顶部斜探拱肩冰脊与锯齿倒挂透明冰锥群（仅框住画面最上角 y = 5.4..7.4）
    const browGroup = new THREE.Group();
    browGroup.position.set(-sideSign * 0.32, 6.62, -0.08);

    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sideSign * 0.45, 0.58, 0.10),
      new THREE.Vector3(-sideSign * 0.45, 0.32, 0.02),
      new THREE.Vector3(-sideSign * 1.45, 0.02, -0.08),
      new THREE.Vector3(-sideSign * 2.28, -0.24, -0.15),
    ]);
    const browRidge = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(browCurve, 12, 0.24, 6, false)),
      crystalIceMat
    );
    browGroup.add(browRidge);

    // 拱肩顶面覆雪帽
    const browSnow = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(browCurve, 10, 0.16, 6, false)),
      snowCapMat
    );
    browSnow.position.y = 0.16;
    browGroup.add(browSnow);

    // 6 根错落锯齿状透明倒挂冰锥（越往内侧越纤细通透，绝不侵占中央视线！）
    const icicleSpecs = [
      { t: 0.16, len: 1.55, r: 0.18, rz: sideSign * 0.08 },
      { t: 0.34, len: 1.28, r: 0.15, rz: sideSign * 0.10 },
      { t: 0.50, len: 1.42, r: 0.14, rz: sideSign * 0.06 },
      { t: 0.66, len: 0.98, r: 0.11, rz: sideSign * 0.08 },
      { t: 0.80, len: 1.12, r: 0.10, rz: sideSign * 0.05 },
      { t: 0.94, len: 0.72, r: 0.075, rz: sideSign * 0.04 },
    ];
    for (let i = 0; i < icicleSpecs.length; i++) {
      const sp = icicleSpecs[i];
      const pt = browCurve.getPoint(sp.t);
      const icGeo = tracker.geo(new THREE.ConeGeometry(sp.r, sp.len, 6));
      icGeo.rotateX(Math.PI); // 尖端朝下，底面朝上
      icGeo.translate(0, -sp.len * 0.5, 0); // 底面稳锚于枢轴 y = 0，尖端下垂至 -sp.len
      const icMesh = new THREE.Mesh(icGeo, clearIcicleMat);
      icMesh.position.set(pt.x, pt.y - 0.04, pt.z);
      icMesh.rotation.z = sp.rz;
      browGroup.add(icMesh);
      icicleSwayers.push({ mesh: icMesh, baseRz: sp.rz, phase: seedBase + i * 1.17 });
    }
    wing.add(browGroup);

    // 4. 柱脚底角碎雪丘与锋利碎冰刃（柔化画框底角景深虚化）
    const driftFoot = new THREE.Mesh(
      tracker.geo(new THREE.DodecahedronGeometry(0.88, 1)),
      snowCapMat
    );
    driftFoot.scale.set(1.45, 0.44, 0.96);
    driftFoot.position.set(-sideSign * 0.55, 0.24, 0.22);
    wing.add(driftFoot);

    group.add(wing);
    return wing;
  }

  // 主画面左右对称锯齿冰棱拱翼（精准守在 ±6.75, z = 5.15，camX=0 完整对称框景；侧移临近时自动避让由远翼接棒）
  const leftMidWing = addForegroundIceArchWing(-6.75, fgStartZ + 2.00, -1, 101, 1.0);
  const rightMidWing = addForegroundIceArchWing(6.75,  fgStartZ + 2.00,  1, 201, 1.0);

  // 东西两端漫游延续锯齿冰棱拱翼（护卫左右边关与出生点视野）
  addForegroundIceArchWing(-15.65, fgStartZ + 1.65, -1, 301, 0.96);
  addForegroundIceArchWing(15.65,  fgStartZ + 1.65,  1, 401, 0.96);

  // 前景下沿多面覆雪寒岩块与碎冰棱角带（严格 y <= 0.62m，吃足移轴前景景深虚化）
  const fgRockSites = [
    { x: -16.4, z: 3.65, sx: 1.65, sy: 0.48, sz: 0.92, shards: 3 },
    { x: -11.4, z: 3.85, sx: 1.48, sy: 0.44, sz: 0.85, shards: 3 },
    { x: -6.2,  z: 3.68, sx: 1.42, sy: 0.46, sz: 0.82, shards: 3 },
    { x: -3.8,  z: 3.72, sx: 0.96, sy: 0.30, sz: 0.68, shards: 2 },
    { x: 4.3,   z: 3.74, sx: 1.02, sy: 0.32, sz: 0.70, shards: 2 },
    { x: 6.5,   z: 3.78, sx: 1.50, sy: 0.46, sz: 0.86, shards: 3 },
    { x: 11.9,  z: 3.72, sx: 1.56, sy: 0.45, sz: 0.88, shards: 3 },
    { x: 16.7,  z: 3.55, sx: 1.68, sy: 0.50, sz: 0.92, shards: 3 },
  ];
  const fgRockGeo = tracker.geo(new THREE.DodecahedronGeometry(0.76, 0));
  const fgShardGeo = tracker.geo(new THREE.ConeGeometry(0.16, 0.66, 5));

  for (let i = 0; i < fgRockSites.length; i++) {
    const rs = fgRockSites[i];
    const rg = new THREE.Group();
    rg.position.set(rs.x, -0.06, rs.z);

    const rock = new THREE.Mesh(fgRockGeo, darkFrostRockMat);
    rock.scale.set(rs.sx, rs.sy, rs.sz);
    rock.rotation.y = rng() * Math.PI;
    rg.add(rock);

    const snowCap = new THREE.Mesh(fgRockGeo, snowCapMat);
    snowCap.scale.set(rs.sx * 0.90, rs.sy * 0.54, rs.sz * 0.84);
    snowCap.position.set(0, rs.sy * 0.36, -0.04);
    snowCap.rotation.y = rock.rotation.y + 0.35;
    rg.add(snowCap);

    for (let s = 0; s < rs.shards; s++) {
      const sh = new THREE.Mesh(fgShardGeo, clearIcicleMat);
      const ox = (s - (rs.shards - 1) * 0.5) * 0.55 + (rng() - 0.5) * 0.18;
      sh.position.set(ox, 0.24 + rng() * 0.14, (rng() - 0.5) * 0.25);
      sh.rotation.set((rng() - 0.5) * 0.36, rng() * Math.PI, (rng() - 0.5) * 0.48);
      sh.scale.set(0.75 + rng() * 0.55, 0.68 + rng() * 0.52, 0.75 + rng() * 0.55);
      rg.add(sh);
    }
    group.add(rg);
  }

  // 掠过前景的横向流雪薄雾（2 层自定义 GLSL Shader 薄雾带，低空明透飘掠）
  function addForegroundWindMistBand(zPos, yPos, width, height, speed, baseOpacity, phase) {
    const geo = tracker.geo(new THREE.PlaneGeometry(width, height, 1, 1));
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: speed },
        uOpacity: { value: baseOpacity },
        uPhase: { value: phase },
        uColor: { value: new THREE.Color(0xe6f6ff) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uSpeed;
        uniform float uOpacity;
        uniform float uPhase;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float flowX = vUv.x * 7.5 + uTime * uSpeed + uPhase;
          float w1 = 0.5 + 0.5 * sin(flowX + sin(vUv.y * 5.2 + uTime * 0.8) * 1.3);
          float w2 = 0.5 + 0.5 * cos(flowX * 1.85 - vUv.y * 7.0 + uTime * (uSpeed * 0.65));
          float wisp = pow(w1 * 0.62 + w2 * 0.38, 2.0);
          float vFade = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
          float hFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
          float alpha = wisp * vFade * hFade * uOpacity;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, yPos, zPos);
    mesh.renderOrder = 3;
    group.add(mesh);
    mistFlowMats.push({ mat, baseOpacity });
  }

  addForegroundWindMistBand(fgStartZ + 0.65, 0.72, 42, 1.55, 0.85, 0.20, 0.4);
  addForegroundWindMistBand(fgStartZ + 1.85, 1.05, 44, 1.85, 1.15, 0.15, 2.7);

  /* ==========================================================================
   * 【二】R3 中景冰崖、前线哨塔与峡谷石构解积木化（严禁挡死中央裂口！）
   * ========================================================================== */

  // 1. 冰雪侵蚀的斜角石冰拱门框（H.createExtrudedGothicArch）
  const facadeArches = [
    // (a) 左出口：北风堡防线木石哨卡加固冰石尖拱
    {
      x: -17.65, y: 0.0, z: -0.35, ry: Math.PI * 0.5,
      opts: {
        width: 3.12, height: 4.38, frameWidth: 0.34, depth: 0.44, springRatio: 0.64,
        color: 0xcbe2f7, accentColor: 0xe8d59a, tracery: false, pillarBases: true, withShadow: true,
      },
    },
    // (b) 右出口：安魂之地山口覆霜尖拱石闸门框
    {
      x: 17.95, y: 0.0, z: -0.10, ry: -Math.PI * 0.5,
      opts: {
        width: 3.45, height: 4.52, frameWidth: 0.36, depth: 0.48, springRatio: 0.62,
        color: 0xc1daf4, accentColor: 0xdbeafe, tracery: false, pillarBases: true, withShadow: true,
      },
    },
    // (c) 西岸瞭望哨塔底层石砌尖拱堡座（彻底化光杆木柱为立体边防哨塔）
    {
      x: -13.20, y: 0.0, z: -3.32, ry: 0,
      opts: {
        width: 1.92, height: 3.22, frameWidth: 0.28, depth: 0.38, springRatio: 0.62,
        color: 0xc5ddf4, accentColor: 0xe6cf92, tracery: false, pillarBases: true, withShadow: true,
      },
    },
    // (d) 东西两侧防风石垒掩体后侧雕石拱壁龛
    {
      x: -12.60, y: 0.0, z: -2.74, ry: 0.08,
      opts: {
        width: 2.02, height: 2.38, frameWidth: 0.24, depth: 0.32, springRatio: 0.60,
        color: 0xc8e0f5, accentColor: 0xe6cf92, tracery: false, pillarBases: true, withShadow: false,
      },
    },
    {
      x: 12.90, y: 0.0, z: -2.76, ry: -0.10,
      opts: {
        width: 1.96, height: 2.34, frameWidth: 0.24, depth: 0.32, springRatio: 0.60,
        color: 0xc8e0f5, accentColor: 0xdbeafe, tracery: false, pillarBases: true, withShadow: false,
      },
    },
  ];

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const archObj = H.createExtrudedGothicArch(tracker, fa.opts);
    archObj.position.set(fa.x, fa.y, fa.z);
    if (fa.ry) archObj.rotation.y = fa.ry;
    group.add(archObj);
  }

  // 2. PBR 凹凸/粗糙度冰石立面压层：风崖双风神石碑斜角雕石冠顶 + 东西石垒掩体雕石护角与垂冰檐
  const steleCoords = [-1.95, 2.35];
  const steleCapGeo = tracker.geo(new THREE.ConeGeometry(0.56, 0.72, 4));
  const stelePlinthGeo = tracker.geo(new THREE.BoxGeometry(0.98, 0.36, 0.76));
  const steleRingGeo = tracker.geo(new THREE.TorusGeometry(0.42, 0.032, 6, 16));
  for (let i = 0; i < steleCoords.length; i++) {
    const sx = steleCoords[i];
    const sg = new THREE.Group();
    sg.position.set(sx, 0, -2.85);
    const plinth = new THREE.Mesh(stelePlinthGeo, frostStoneMat);
    plinth.position.y = 0.18;
    const cap = new THREE.Mesh(steleCapGeo, frostStoneMat);
    cap.rotation.y = Math.PI * 0.25;
    cap.position.y = 3.55;
    const iceTop = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.32, 0.65, 5)), clearIcicleMat);
    iceTop.position.y = 4.10;
    const collar = new THREE.Mesh(steleRingGeo, champagneTrimMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 3.20;
    sg.add(plinth, cap, iceTop, collar);
    group.add(sg);
  }

  // 为中央铁桥 4 座北侧桥墩与 2 座南侧桥墩加装 PBR 斜角石墩护角与铁箍（消除纯方块感）
  const bridgePierOffsets = [
    [-2.95, -2.20, 1.55],
    [-1.35, -2.20, 1.48],
    [1.75,  -2.20, 1.48],
    [3.75,  -2.20, 1.55],
    [-2.95,  2.50, 0.88],
    [3.75,   2.50, 0.88],
  ];
  const pierCollarGeo = tracker.geo(new THREE.BoxGeometry(0.86, 0.14, 0.86));
  const ironStrapGeo = tracker.geo(new THREE.BoxGeometry(0.34, 0.08, 0.34));
  for (let i = 0; i < bridgePierOffsets.length; i++) {
    const [px, pz, ph] = bridgePierOffsets[i];
    const collar = new THREE.Mesh(pierCollarGeo, frostStoneMat);
    collar.position.set(px, 0.08, pz);
    const strap = new THREE.Mesh(ironStrapGeo, forgedIronMat);
    strap.position.set(px, ph * 0.62, pz);
    group.add(collar, strap);
  }

  // 东西石垒掩体 PBR 压层护壁 + 垂冰檐饰
  const wallDressSites = [
    { x: -12.6, z: -2.4, w: 3.1, ry: 0.08 },
    { x: 12.9,  z: -2.45, w: 2.8, ry: -0.10 },
  ];
  for (let i = 0; i < wallDressSites.length; i++) {
    const wd = wallDressSites[i];
    const wg = new THREE.Group();
    wg.position.set(wd.x, 0, wd.z);
    wg.rotation.y = wd.ry;

    const stoneFace = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wd.w + 0.18, 0.20, 0.68)),
      frostStoneMat
    );
    stoneFace.position.y = 0.10;
    const ironTrim = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wd.w + 0.10, 0.06, 0.62)),
      forgedIronMat
    );
    ironTrim.position.y = 0.98;
    wg.add(stoneFace, ironTrim);

    // 墙沿晶莹小冰挂
    for (let k = -2; k <= 2; k++) {
      const ic = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.045, 0.28 + (k % 2) * 0.08, 5)), clearIcicleMat);
      ic.rotation.x = Math.PI;
      ic.position.set(k * (wd.w * 0.19), 0.88, 0.32);
      wg.add(ic);
    }
    group.add(wg);
  }

  // 3. 被寒风吹展的赫兰前线军旗与冰晶纹章垂旗（H.createDrapedFabricBanner）
  const bannerSpecs = [
    // 西岸瞭望哨塔平台前端主垂旗
    { x: -13.20, y: 4.92, z: -3.02, ry: 0.0, w: 0.94, h: 2.38, p: '#1442a8', a: '#e8d494', emblem: 'crystal', fringe: true },
    // 左出口北风堡关口石拱侧垂旗
    { x: -17.36, y: 4.08, z: -2.10, ry: Math.PI * 0.45, w: 0.66, h: 1.98, p: '#163f94', a: '#e8d494', emblem: 'crest', fringe: true },
    // 风崖双石碑外翼冰晶纹章细垂旗（严守天阶外缘，绝不侵入中央裂口！）
    { x: -2.52,  y: 3.12, z: -2.62, ry: 0.18, w: 0.54, h: 1.84, p: '#1658eb', a: '#e0f2fe', emblem: 'crystal', fringe: true },
    { x: 2.92,   y: 3.12, z: -2.62, ry: -0.18, w: 0.54, h: 1.84, p: '#1658eb', a: '#e0f2fe', emblem: 'crystal', fringe: true },
    // 右出口安魂之地石闸外侧垂旗
    { x: 17.62,  y: 4.02, z: -2.08, ry: -Math.PI * 0.45, w: 0.68, h: 2.02, p: '#1e3a8a', a: '#bae6fd', emblem: 'crest', fringe: true },
  ];

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: bs.p,
      accentColor: bs.a,
      emblem: bs.emblem,
      swallowtail: true,
      fringe: bs.fringe,
      withRod: true,
      anchor: 'top',
    });
    banner.position.set(bs.x, bs.y, bs.z);
    if (bs.ry) banner.rotation.y = bs.ry;
    group.add(banner);
    bannerAnimators.push({ banner, phase: i * 1.15 });
  }

  // 4. 左右崖脚背风处多层次覆雪寒松（H.createStylizedTree snowPine，严避中央裂口 x ∈ [-6.5, +6.5]）
  const snowPineSpecs = [
    { x: -16.6, z: -5.6, scale: 1.04, seed: 11 },
    { x: -8.7,  z: -6.3, scale: 0.90, seed: 23 },
    { x: 9.2,   z: -6.1, scale: 0.94, seed: 37 },
    { x: 16.3,  z: -5.5, scale: 1.06, seed: 49 },
  ];
  for (let i = 0; i < snowPineSpecs.length; i++) {
    const sp = snowPineSpecs[i];
    const pine = H.createStylizedTree(tracker, {
      style: 'snowPine',
      scale: sp.scale,
      seed: sp.seed,
    });
    pine.group.position.set(sp.x, 0.08, sp.z);
    group.add(pine.group);
    treeAnimators.push(pine);
  }

  /* ==========================================================================
   * 【三】R4 镜面坚冰裂纹滩（4 处）与全量接触阴影扎根（彻底去悬浮）
   * ========================================================================== */

  // 1. 4 处高反光镜面坚冰滩（H.createWetPuddleMirror 冰蓝调 + 定制裂纹薄冰叠片）
  const iceMirrorSpecs = [
    { x: -5.35,  z: 0.98, rx: 1.88, rz: 1.02, col: 0x9ed8ff, baseOp: 0.78, seed: 17 },
    { x: -10.15, z: 1.02, rx: 1.78, rz: 0.96, col: 0xa6dfff, baseOp: 0.74, seed: 31 },
    { x: 5.25,   z: 0.92, rx: 1.86, rz: 1.00, col: 0x94d4ff, baseOp: 0.78, seed: 47 },
    { x: 10.55,  z: 0.68, rx: 1.72, rz: 0.94, col: 0xa2dcff, baseOp: 0.74, seed: 61 },
  ];

  for (let i = 0; i < iceMirrorSpecs.length; i++) {
    const ic = iceMirrorSpecs[i];
    const mirror = H.createWetPuddleMirror(tracker, {
      radiusX: ic.rx,
      radiusZ: ic.rz,
      color: ic.col,
      opacity: ic.baseOp,
      seed: ic.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.020,
    });
    mirror.position.set(ic.x, 0, ic.z);
    group.add(mirror);

    // 定制裂纹薄冰叠片（位于 mirror 上方 0.008m，零 Z-fighting）
    const crackTex = createCrackedIceDecalTex(THREE, tracker, 300 + ic.seed * 7);
    let crackMat = null;
    if (crackTex) {
      const crackGeo = tracker.geo(new THREE.PlaneGeometry(ic.rx * 2.02, ic.rz * 2.02));
      crackGeo.rotateX(-Math.PI * 0.5);
      crackMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: crackTex,
        color: 0xe6f7ff,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }));
      const crackMesh = new THREE.Mesh(crackGeo, crackMat);
      crackMesh.position.set(ic.x, 0.028, ic.z);
      crackMesh.rotation.y = (ic.seed % 5) * 0.42;
      crackMesh.renderOrder = 2;
      group.add(crackMesh);
    }

    puddleEntries.push({
      puddle: mirror,
      crackMat,
      x: ic.x,
      z: ic.z,
      rx: ic.rx,
      rz: ic.rz,
      baseOp: ic.baseOp,
      lastStepTime: -10,
      stepFlash: 0,
    });
  }

  // 2. 全量接触阴影扎根（覆盖既有哨塔/拒马/掩体/木箱/冰柱/烽火台/艾诺/晶桩/手帕/战角/出口及新增物件）
  function addGroundShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0c1b33,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  const deckY = 0.011;
  // 西岸瞭望哨塔 4 柱及整体塔基阴影
  addGroundShadow(-13.2, deckY, -4.4, 3.6, 3.4, 0.42, 'rect');
  [[-14.3, -5.5], [-12.1, -5.5], [-14.3, -3.3], [-12.1, -3.3]].forEach(([tx, tz]) => {
    addGroundShadow(tx, deckY, tz, 0.95, 0.95, 0.36, 'oval');
  });
  // 5 座冰棱木栅拒马阵
  [[-14.6, -2.9], [-10.4, -3.1], [3.4, -3.1], [9.8, -3.0], [13.8, -2.9]].forEach(([bx, bz]) => {
    addGroundShadow(bx, deckY, bz, 2.75, 1.35, 0.40, 'rect');
  });
  // 2 座防风石垒掩体
  addGroundShadow(-12.6, deckY, -2.4, 3.55, 1.18, 0.46, 'rect');
  addGroundShadow(12.9,  deckY, -2.45, 3.25, 1.15, 0.46, 'rect');
  // 既有补给军需木箱与立枪架
  [[-10.2, -2.1], [-9.3, -2.2], [9.6, -2.1], [10.4, -2.0]].forEach(([cx, cz]) => {
    addGroundShadow(cx, deckY, cz, 1.24, 1.12, 0.42, 'rect');
  });
  addGroundShadow(-10.22, deckY, -2.35, 1.15, 0.65, 0.34, 'oval');
  // 8 组天然蓝冰晶簇
  [
    [-15.2, -4.6, 2.6], [-8.6, -4.2, 2.3], [-4.9, -3.5, 2.0], [4.4, -3.7, 2.1],
    [12.6, -4.3, 2.7], [16.0, -3.2, 2.4], [-13.8, 2.65, 1.15], [14.2, 2.55, 1.22],
  ].forEach(([cx, cz, sz]) => addGroundShadow(cx, deckY, cz, sz, sz * 0.85, 0.38, 'oval'));
  // 4 根赫兰守军战旗铁杆
  [[-14.8, -3.2], [-5.0, -3.4], [5.3, -3.4], [14.4, -3.2]].forEach(([fx, fz]) => {
    addGroundShadow(fx, deckY, fz, 1.12, 1.12, 0.38, 'oval');
  });
  // 2 座铸铁烽火盆石座 + 左侧火油桶
  addGroundShadow(-6.8, deckY, -2.45, 2.85, 2.85, 0.46, 'oval');
  addGroundShadow(-8.15, deckY, -1.90, 1.02, 1.02, 0.38, 'oval');
  addGroundShadow(7.4,  deckY, -2.45, 2.85, 2.85, 0.46, 'oval');
  // 魔导晶桩、雪中手帕岩桩、古铜战角双柱
  addGroundShadow(4.8,   deckY, -1.35, 1.48, 1.48, 0.40, 'oval');
  addGroundShadow(-2.75, deckY, 1.48,  1.38, 1.18, 0.38, 'oval');
  addGroundShadow(11.4,  deckY, -2.05, 1.75, 0.92, 0.40, 'rect');
  // 左哨卡与暖光灯笼、风崖双石碑、右山口石墩
  addGroundShadow(-16.2, deckY, -2.1,  1.10, 1.10, 0.38, 'oval');
  addGroundShadow(-1.95, deckY, -2.85, 1.28, 1.06, 0.42, 'rect');
  addGroundShadow(2.35,  deckY, -2.85, 1.28, 1.06, 0.42, 'rect');
  addGroundShadow(18.1,  deckY, -2.05, 1.42, 1.42, 0.44, 'rect');
  addGroundShadow(18.1,  deckY, 1.85,  1.42, 1.42, 0.44, 'rect');
  // 艾诺哨位脚底柔和接地影（强化 2D 像素立绘扎根感）
  addGroundShadow(-11.6, deckY, -0.6, 1.22, 0.72, 0.32, 'oval');
  // 4 棵新增覆雪寒松树脚阴影
  for (let i = 0; i < snowPineSpecs.length; i++) {
    const sp = snowPineSpecs[i];
    addGroundShadow(sp.x, 0.26, sp.z, 3.0 * sp.scale, 2.6 * sp.scale, 0.34, 'oval');
  }

  /* ==========================================================================
   * 【四】R7 峡谷天隙斜射的极寒钻石冰尘光柱（H.createSunbeamDustMotes + 光束）
   * ========================================================================== */

  const dustSpecs = [
    // 中央峡谷裂口与悬链铁桥上空：剔透冰青 + 银白 + 香槟金钻石尘
    {
      x: 0.3, y: 3.9, z: -1.5, rz: -0.22,
      opts: {
        count: 96, width: 9.4, height: 6.2, depth: 5.2,
        colors: [0xe0f7ff, 0x7dd3fc, 0xfff4cf, 0xbae6fd],
        size: 22, opacity: 0.76, speed: 0.36, seed: 701,
      },
    },
    // 西岸营地与瞭望哨塔间斜射光尘
    {
      x: -7.6, y: 3.6, z: -1.8, rz: -0.20,
      opts: {
        count: 68, width: 8.2, height: 5.4, depth: 4.6,
        colors: [0xbae6fd, 0xffe8b6, 0xf0f9ff, 0x7dd3fc],
        size: 20, opacity: 0.72, speed: 0.32, seed: 702,
      },
    },
    // 东岸极光霜墙与纪念木箱上空冰晶微尘
    {
      x: 8.0, y: 3.7, z: -1.4, rz: -0.18,
      opts: {
        count: 72, width: 8.4, height: 5.6, depth: 4.8,
        colors: [0x9be6ff, 0xe0f7ff, 0xfff3cc, 0x7dd3fc],
        size: 21, opacity: 0.72, speed: 0.34, seed: 703,
      },
    },
  ];

  for (let i = 0; i < dustSpecs.length; i++) {
    const ds = dustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, ds.opts);
    dm.position.set(ds.x, ds.y, ds.z);
    if (ds.rz) dm.rotation.z = ds.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  // 2 束轻盈斜射的中景峡谷天隙光束（零 PointLight）
  [
    { x: -1.2, y: 6.8, z: -4.2, rz: -0.26, rx: 0.22, topR: 0.9, botR: 3.1, height: 15.5, baseOp: 0.14 },
    { x: 5.6,  y: 6.6, z: -4.4, rz: -0.24, rx: 0.20, topR: 0.8, botR: 2.7, height: 14.5, baseOp: 0.12 },
  ].forEach((s, idx) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: s.topR,
      botR: s.botR,
      height: s.height,
      color: 0xdff5ff,
      opacity: s.baseOp,
    });
    sh.mesh.position.set(s.x, s.y, s.z);
    sh.mesh.rotation.set(s.rx, 0, s.rz);
    group.add(sh.mesh);
    nearShafts.push({ shaft: sh, baseOp: s.baseOp, phase: idx * 1.9 });
  });

  /* ==========================================================================
   * 【五】实时动态主循环 update(dt, elapsed, env) — 热循环零 GC
   * ========================================================================== */

  let prevPlayerX = null;
  let prevPlayerZ = null;
  const cMistDay = new THREE.Color(0xeaf8ff);
  const cMistDusk = new THREE.Color(0xffe9d4);
  const cMistNight = new THREE.Color(0x8ec8f8);
  const tmpMistCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.85;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const sun = safeEnv.sunFactor || 0;
    const fog = safeEnv.fogDensity || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 前景锯齿冰棱拱门：晶体光感呼吸 + 相机侧移防遮挡自动避让（camX=0 双翼齐显，漫游至西/东翼时平滑让出镜头）
    const activeCamX = typeof safeEnv.cameraX === 'number'
      ? safeEnv.cameraX
      : (typeof safeEnv.playerX === 'number' ? safeEnv.playerX : 0);
    leftMidWing.visible = activeCamX > -3.4;
    rightMidWing.visible = activeCamX < 3.4;

    crystalIceMat.emissiveIntensity = 0.28 + sun * 0.18 + dusk * 0.14 + night * 0.16 + lightning * 0.52
      + Math.sin(elapsed * 1.9) * 0.05;
    clearIcicleMat.emissiveIntensity = 0.24 + sun * 0.16 + dusk * 0.12 + night * 0.18 + lightning * 0.48;

    // 前景倒挂冰锥极微幅风颤（细腻机械呼吸感）
    const icSway = 0.004 + wind * 0.008;
    for (let i = 0; i < icicleSwayers.length; i++) {
      const ic = icicleSwayers[i];
      ic.mesh.rotation.z = ic.baseRz + Math.sin(elapsed * 3.1 + ic.phase) * icSway;
    }

    // 2. 前景横向流雪薄雾随风掠过
    tmpMistCol.copy(cMistDay);
    if (dusk > 0.01) tmpMistCol.lerp(cMistDusk, dusk * 0.42);
    if (night > 0.01) tmpMistCol.lerp(cMistNight, night * 0.55);
    const mistBoost = 0.78 + wind * 0.45 + fog * 0.35 + lightning * 0.32;
    for (let i = 0; i < mistFlowMats.length; i++) {
      const mf = mistFlowMats[i];
      mf.mat.uniforms.uTime.value = elapsed;
      mf.mat.uniforms.uColor.value.copy(tmpMistCol);
      mf.mat.uniforms.uOpacity.value = Math.min(0.36, mf.baseOpacity * mistBoost);
    }

    // 3. 赫兰前线垂旗被极北寒风猎猎吹展
    const bannerStrength = 0.82 + wind * 1.65;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed * 1.35 + ba.phase, bannerStrength);
    }

    // 4. 覆雪寒松随极北寒风柔摆
    for (let i = 0; i < treeAnimators.length; i++) {
      treeAnimators[i].update(elapsed, safeEnv);
    }

    // 5. 4 处镜面坚冰滩 + 裂纹叠片（联动主角踏冰微光涟漪）
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.stepFlash > 0) {
        pe.stepFlash = Math.max(0, pe.stepFlash - safeDt * 1.35);
      }
      if (playerMoved && (elapsed - pe.lastStepTime) > 0.40) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.90) {
          pe.puddle.triggerRipple(lx * 0.62, lz * 0.62);
          pe.lastStepTime = elapsed;
          pe.stepFlash = 1.0;
        }
      }
      if (pe.crackMat) {
        const sheen = 0.62 + sun * 0.16 + dusk * 0.10 + pe.stepFlash * 0.30 + lightning * 0.25;
        pe.crackMat.opacity = Math.min(0.95, sheen);
      }
    }

    // 6. 极寒钻石冰尘光柱与天隙斜光束
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }
    const shaftCol = dusk > 0.42 ? 0xffe6be : night > 0.48 ? 0x8be4ff : 0xe4f7ff;
    const shaftMul = 0.72 + sun * 0.45 + dusk * 0.36 + night * 0.22 + lightning * 0.55;
    for (let i = 0; i < nearShafts.length; i++) {
      const ns = nearShafts[i];
      const pulse = 0.88 + 0.12 * Math.sin(elapsed * 1.1 + ns.phase);
      ns.shaft.setState(shaftCol, Math.min(0.28, ns.baseOp * shaftMul * pulse), elapsed);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedFgDrifts.length; i++) {
      try {
        maskedFgDrifts[i].obj.visible = maskedFgDrifts[i].prevVisible;
      } catch (_) {}
    }
    maskedFgDrifts.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    treeAnimators.length = 0;
    dustAnimators.length = 0;
    nearShafts.length = 0;
    mistFlowMats.length = 0;
    icicleSwayers.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
