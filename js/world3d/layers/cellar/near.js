/**
 * js/world3d/layers/cellar/near.js
 * R2 / R3 / R4 近景框景、中景拱窟建筑解积木化与水镜接地阴影层 — 公爵府 · 拱窟地下酒窖（cellar）
 *
 * 严格零外部模块引入约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 *  1. R2 前景电影级框景（严格 z = 4.18 > walkBounds.maxZ + 0.5）：
 *     三跨粗犷厚重哥特石砌酒窖拱廊（H.createExtrudedGothicArch）+ 精工锻铁箍带与细铆钉 + 悬链，
 *     中央净空 10.6m 确保四机位零遮挡，摒弃僵硬黑帘与悬浮拉环；
 *  2. R3 中景拱窟立面精雕：
 *     - 后壁五跨透视拱门增补斜角哥特石拱框（H.createExtrudedGothicArch）；
 *     - 与主场景一体化石墩无缝协作（零叠撞壁肋/箍带），保留穹顶锁石铁环、高空抗拉系杆、
 *       4 座巨桶石托座及公爵石碑低矮石桩铁链护栏；
 *     - 可逆隐藏原场景粗糙方块青苔，替换为自然暗绿湿苔簇（零荧光色）；
 *  3. R4 全量接触阴影：
 *     - 摒弃重复水镜贴片（由 scenes/cellar.js 统一渲染柔和暗湿石面光泽）；
 *     - 为全部石墩、橡木巨桶、滴酒盆、储酒架、碑文石柱、账簿台、木箱、暗砖墙及前景石柱全铺接触阴影。
 */

const ARCH_PIER_XS = [-14.2, -8.8, -3.4, 2.0, 7.4, 12.6];

const BACK_ARCH_BAYS = [
  { x: -11.50, w: 3.32, h: 5.50 },
  { x: -6.10, w: 3.32, h: 5.50 },
  { x: -0.68, w: 3.20, h: 5.36 },
  { x: 4.70, w: 3.40, h: 5.62 },
  { x: 10.00, w: 3.28, h: 5.52 },
];

export function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'cellar_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -15.5,
    maxX: 15.5,
    minZ: -2.2,
    maxZ: 2.6,
  };
  // 严守 z > walkBounds.maxZ + 0.5（3.10），且稳稳落于 cellar.js z<=6.4 的青石地坪之上
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 1.58, 4.18);

  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  // 严格仅取合法 PBR 纹理键：ashlar / cobble / iron / walnut
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const cobbleBump = worldTex && worldTex.bumps ? worldTex.bumps.cobble : null;
  const cobbleRough = worldTex && worldTex.roughness ? worldTex.roughness.cobble : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;
  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;

  // =========================================================================
  // 程序化做旧石材、主角双靴双层接触阴影贴图与 3D 悬链线锻铁链构造器（无 DOM 兜底安全）
  // =========================================================================
  function createWeatheredBollardStoneTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 256;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const g = c.getContext('2d');
    if (!g) return null;

    // 底部湿暗青灰 -> 中上段风化青灰石质（融入秘训石碑与青石砖，杜绝白石膏塑料感）
    const grad = g.createLinearGradient(0, sz, 0, 0);
    grad.addColorStop(0.0, '#2a3342');
    grad.addColorStop(0.28, '#3d495b');
    grad.addColorStop(0.70, '#4f5d72');
    grad.addColorStop(1.0, '#5a687e');
    g.fillStyle = grad;
    g.fillRect(0, 0, sz, sz);

    // 8 道环绕竖向古典凹槽柱饰线明暗
    const flutes = 8;
    const fw = sz / flutes;
    for (let i = 0; i < flutes; i++) {
      const fx = i * fw;
      const fg = g.createLinearGradient(fx, 0, fx + fw, 0);
      fg.addColorStop(0.0, 'rgba(18, 24, 34, 0.36)');
      fg.addColorStop(0.22, 'rgba(140, 158, 182, 0.14)');
      fg.addColorStop(0.55, 'rgba(30, 38, 52, 0.18)');
      fg.addColorStop(0.85, 'rgba(130, 148, 172, 0.10)');
      fg.addColorStop(1.0, 'rgba(16, 22, 32, 0.38)');
      g.fillStyle = fg;
      g.fillRect(fx, 44, fw, sz - 92);
    }

    // 细密风化凿点、矿物颗粒与微弱青苔浸润
    let seed = 42817;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 420; i++) {
      const px = rand() * sz;
      const py = rand() * sz;
      const r = 1.2 + rand() * 4.5;
      const dark = rand() > 0.38;
      g.fillStyle = dark
        ? `rgba(18, 24, 34, ${(0.08 + rand() * 0.14).toFixed(3)})`
        : `rgba(155, 168, 186, ${(0.05 + rand() * 0.08).toFixed(3)})`;
      g.fillRect(px, py, r, r * 0.8);
    }
    // 底部轻度潮湿苔痕
    for (let i = 0; i < 18; i++) {
      const mx = rand() * sz;
      const my = sz * (0.72 + rand() * 0.26);
      const mr = 8 + rand() * 18;
      const mg = g.createRadialGradient(mx, my, 1, mx, my, mr);
      mg.addColorStop(0.0, 'rgba(38, 62, 50, 0.32)');
      mg.addColorStop(1.0, 'rgba(38, 62, 50, 0.0)');
      g.fillStyle = mg;
      g.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function createOuterFootShadowTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 256;
    const h = 128;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;
    g.clearRect(0, 0, w, h);

    g.save();
    g.translate(w * 0.5, h * 0.5);
    g.scale(w * 0.46, h * 0.45);
    const rg = g.createRadialGradient(0, 0, 0.04, 0, 0, 1.0);
    rg.addColorStop(0.0, 'rgba(4, 10, 20, 0.92)');
    rg.addColorStop(0.36, 'rgba(5, 12, 24, 0.62)');
    rg.addColorStop(0.72, 'rgba(6, 14, 28, 0.20)');
    rg.addColorStop(1.0, 'rgba(6, 14, 28, 0.0)');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(0, 0, 1.0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function createTwinBootCoreShadowTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 256;
    const h = 128;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;
    g.clearRect(0, 0, w, h);

    const drawBootSpot = (cx, cy, rx, ry, rot, a0, a1) => {
      g.save();
      g.translate(cx, cy);
      if (rot) g.rotate(rot);
      g.scale(rx, ry);
      const rg = g.createRadialGradient(0, 0, 0.05, 0, 0, 1.0);
      rg.addColorStop(0.0, `rgba(3, 8, 16, ${a0})`);
      rg.addColorStop(0.52, `rgba(4, 10, 20, ${a1})`);
      rg.addColorStop(0.84, `rgba(5, 12, 24, ${(a1 * 0.24).toFixed(3)})`);
      rg.addColorStop(1.0, 'rgba(5, 12, 24, 0.0)');
      g.fillStyle = rg;
      g.beginPath();
      g.arc(0, 0, 1.0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    };

    // 双靴间裙摆下连贯暗影底座（消除双点割裂）
    drawBootSpot(127, 65, 92, 34, 0, 0.56, 0.24);
    // 左靴底紧实高浓度深青黑核心接触影（对应 width=1.38m -> x≈-0.285m -> u≈0.293 -> cx=75）
    drawBootSpot(75, 64, 42, 23, -0.06, 0.96, 0.58);
    // 右靴底紧实高浓度深青黑核心接触影（对应 x≈+0.265m -> u≈0.692 -> cx=177）
    drawBootSpot(177, 64, 42, 23, 0.06, 0.96, 0.58);
    // 足跟后缘补深（压住湿润青石砖蓝白反光缝）
    drawBootSpot(126, 61, 48, 20, 0, 0.64, 0.26);

    const tex = new THREE.CanvasTexture(c);
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 共享 3D 锻铁椭圆环扣几何体（局部 X 为链条切线主轴，配合交替绕 X 旋转 90° 呈现真实咬合铁链）
  const chainLinkUnitGeo = tracker.geo(new THREE.TorusGeometry(0.034, 0.0092, 8, 16));
  chainLinkUnitGeo.scale(1.38, 0.84, 1.0);

  /**
   * 构造物理重力悬链线（catenary curve）+ 交替旋转 90° 的 3D 锻铁环扣链节 InstancedMesh
   */
  function buildCatenaryIronChain(pStart, pEnd, {
    sag = 0.26,
    linkCount = 32,
    linkScale = 1.0,
    zBow = 0.02,
    mat,
  } = {}) {
    const a = 1.65;
    const coshA = Math.cosh(a);
    const evalCat = (u, target) => {
      const s = 2 * u - 1;
      const catFactor = 1.0 - (Math.cosh(a * s) - 1.0) / (coshA - 1.0);
      const x = pStart.x + (pEnd.x - pStart.x) * u;
      const y = pStart.y + (pEnd.y - pStart.y) * u - sag * catFactor;
      const z = pStart.z + (pEnd.z - pStart.z) * u + zBow * Math.sin(u * Math.PI);
      return target.set(x, y, z);
    };

    // 预采样 128 段弧长表，确保每个环扣沿悬链线严格等距咬合
    const samples = 128;
    const pts = [];
    const cumLen = new Float32Array(samples + 1);
    let totalLen = 0;
    for (let i = 0; i <= samples; i++) {
      const p = evalCat(i / samples, new THREE.Vector3());
      pts.push(p);
      if (i > 0) totalLen += p.distanceTo(pts[i - 1]);
      cumLen[i] = totalLen;
    }

    const sampleAtDist = (dist, out) => {
      const clamped = Math.max(0, Math.min(totalLen, dist));
      let lo = 0;
      let hi = samples;
      while (lo + 1 < hi) {
        const mid = (lo + hi) >> 1;
        if (cumLen[mid] <= clamped) lo = mid;
        else hi = mid;
      }
      const span = Math.max(1e-6, cumLen[hi] - cumLen[lo]);
      const t = (clamped - cumLen[lo]) / span;
      return out.lerpVectors(pts[lo], pts[hi], t);
    };

    const count = Math.max(4, linkCount);
    const inst = new THREE.InstancedMesh(chainLinkUnitGeo, mat, count);
    inst.castShadow = true;

    const pCur = new THREE.Vector3();
    const pPrev = new THREE.Vector3();
    const pNext = new THREE.Vector3();
    const tangent = new THREE.Vector3();
    const upRef = new THREE.Vector3(0, 1, 0);
    const normal = new THREE.Vector3();
    const binormal = new THREE.Vector3();
    const basisMat = new THREE.Matrix4();
    const twistQuat = new THREE.Quaternion();
    const baseQuat = new THREE.Quaternion();
    const scaleVec = new THREE.Vector3(linkScale, linkScale, linkScale);
    const localX = new THREE.Vector3(1, 0, 0);
    const instMat = new THREE.Matrix4();
    const stepD = totalLen / count;

    for (let i = 0; i < count; i++) {
      const dMid = (i + 0.5) * stepD;
      sampleAtDist(dMid, pCur);
      sampleAtDist(Math.max(0, dMid - stepD * 0.45), pPrev);
      sampleAtDist(Math.min(totalLen, dMid + stepD * 0.45), pNext);
      tangent.subVectors(pNext, pPrev);
      if (tangent.lengthSq() < 1e-8) tangent.set(1, 0, 0);
      else tangent.normalize();

      // 构建无翻折正交基：X = tangent, Y = normal, Z = binormal
      if (Math.abs(tangent.dot(upRef)) > 0.96) {
        binormal.crossVectors(tangent, new THREE.Vector3(0, 0, 1)).normalize();
      } else {
        binormal.crossVectors(tangent, upRef).normalize();
      }
      normal.crossVectors(binormal, tangent).normalize();
      basisMat.makeBasis(tangent, normal, binormal);
      baseQuat.setFromRotationMatrix(basisMat);

      // 奇偶链节严格交替绕切线轴旋转 90°（外加微小 0.14 rad 透视倾斜让两向环面都受光）
      const twistAngle = (i % 2 === 0 ? 0.14 : Math.PI * 0.5 + 0.14);
      twistQuat.setFromAxisAngle(localX, twistAngle);
      baseQuat.multiply(twistQuat);

      instMat.compose(pCur, baseQuat, scaleVec);
      inst.setMatrixAt(i, instMat);
    }
    inst.instanceMatrix.needsUpdate = true;
    return inst;
  }

  // =========================================================================
  // 共享冷峻地窖 PBR 材质库（全部托管于 tracker）
  // =========================================================================
  const bollardStoneTex = createWeatheredBollardStoneTex();
  const mats = {
    ashlarDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x647185,
      bumpMap: ashlarBump,
      bumpScale: 0.036,
      roughnessMap: ashlarRough,
      roughness: 0.80,
      metalness: 0.07,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7a889e,
      bumpMap: ashlarBump,
      bumpScale: 0.032,
      roughnessMap: ashlarRough,
      roughness: 0.72,
      metalness: 0.09,
    })),
    bollardWeatheredStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: bollardStoneTex ? 0x9aa6b8 : 0x4d596c,
      map: bollardStoneTex,
      bumpMap: ashlarBump,
      bumpScale: 0.044,
      roughnessMap: ashlarRough,
      roughness: 0.88,
      metalness: 0.05,
    })),
    bollardBaseStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3f4a5c,
      bumpMap: ashlarBump,
      bumpScale: 0.042,
      roughnessMap: ashlarRough,
      roughness: 0.90,
      metalness: 0.05,
    })),
    chainIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2c3442,
      bumpMap: ironBump,
      bumpScale: 0.022,
      roughnessMap: ironRough,
      roughness: 0.36,
      metalness: 0.88,
    })),
    ashlarSpandrel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x586478,
      bumpMap: cloneRepeatMap(ashlarBump, 14, 1.4),
      bumpScale: 0.036,
      roughnessMap: cloneRepeatMap(ashlarRough, 14, 1.4),
      roughness: 0.82,
      metalness: 0.07,
    })),
    cobbleCradle: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5b677a,
      bumpMap: cobbleBump,
      bumpScale: 0.034,
      roughnessMap: cobbleRough,
      roughness: 0.76,
      metalness: 0.08,
    })),
    forgedIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x222833,
      bumpMap: ironBump,
      bumpScale: 0.02,
      roughnessMap: ironRough,
      roughness: 0.42,
      metalness: 0.86,
    })),
    pewterAccent: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x353e4c,
      bumpMap: ironBump,
      bumpScale: 0.014,
      roughness: 0.44,
      metalness: 0.80,
    })),
    agedWalnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x583823,
      bumpMap: walnutBump,
      bumpScale: 0.024,
      roughnessMap: walnutRough,
      roughness: 0.74,
      metalness: 0.05,
    })),
  };

  function addContactShadow(x, z, w, d, opacity = 0.46, { shape = 'oval', y = 0.009, rotY = 0, color = 0x0b1220 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 0. P1-2 修复：可逆隐藏原场景粗糙低模青苔方块，替换为带明确立体厚度(0.044~0.062m)、
  //    边缘圆润斜倒角、光滑微凸顶面的深冷青灰湿润垫石（0x3e4b5d~0x4d5b6e, roughness 0.26~0.30）
  //    + 石块边缘高低错落的小型细碎立体苔簇，彻底告别扁平硬边暗绿剪纸贴片！
  // =========================================================================
  const hiddenMossCoords = [];
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry || !obj.material) return;
      if (obj.geometry.type !== 'BoxGeometry') return;
      const col = obj.material.color;
      if (!col) return;
      // 精准识别 cellar.js 中 mossMat (0x2c4738) 的方块苔藓占位块
      if (col.getHex() === 0x2c4738) {
        obj.getWorldPosition(tmpW);
        hiddenMossCoords.push({ x: tmpW.x, y: tmpW.y, z: tmpW.z });
        hideTemporarily(obj);
      }
    });
  }

  if (hiddenMossCoords.length > 0) {
    // 构造圆润斜倒角、光滑微凸顶面的真立体湿润青灰垫石几何体（底面严格 y = 0 贴地，顶高 totalH ∈ [0.048, 0.058]）
    function makeWetBeveledPadStoneGeo(verts2D, totalH, domeLift = 0.008) {
      const sh = new THREE.Shape();
      const n = verts2D.length;
      const mid = (a, b) => [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5];
      const start = mid(verts2D[n - 1], verts2D[0]);
      sh.moveTo(start[0], start[1]);
      for (let k = 0; k < n; k++) {
        const cur = verts2D[k];
        const nxt = verts2D[(k + 1) % n];
        const m = mid(cur, nxt);
        sh.quadraticCurveTo(cur[0], cur[1], m[0], m[1]);
      }
      sh.closePath();

      const bt = Math.min(0.013, totalH * 0.28);
      const bs = 0.017;
      const bodyH = Math.max(0.014, totalH - bt * 2.0);
      const geo = new THREE.ExtrudeGeometry(sh, {
        depth: bodyH,
        bevelEnabled: true,
        bevelThickness: bt,
        bevelSize: bs,
        bevelSegments: 3,
        curveSegments: 10,
      });
      // 将挤出范围从 [-bt, bodyH + bt] 平移到 [0, totalH]，再旋转至 Y 朝上
      geo.translate(0, 0, bt);
      geo.rotateX(-Math.PI * 0.5);

      // 计算水平半径并施加平滑柔和的微凸顶面枕形曲线（底面锁死 y = 0 贴地零悬浮）
      let maxR = 0.05;
      const pos = geo.attributes.position;
      for (let vi = 0; vi < pos.count; vi++) {
        const rr = Math.hypot(pos.getX(vi), pos.getZ(vi));
        if (rr > maxR) maxR = rr;
      }
      for (let vi = 0; vi < pos.count; vi++) {
        const vx = pos.getX(vi);
        const vy = pos.getY(vi);
        const vz = pos.getZ(vi);
        if (vy <= 0.0015) {
          pos.setY(vi, 0);
        } else if (vy > totalH * 0.55) {
          const topWeight = Math.min(1, Math.max(0, (vy - totalH * 0.55) / (totalH * 0.45)));
          const rNorm = Math.min(1, Math.hypot(vx, vz) / maxR);
          const pillow = Math.pow(Math.cos(rNorm * Math.PI * 0.5), 1.45) * domeLift * topWeight;
          pos.setY(vi, vy + pillow);
        }
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      return tracker.geo(geo);
    }

    // 构造石缝边缘高低错落的小型细碎立体苔簇绒球（高度与半径饱满立体，绝非扁平贴片）
    function makeFineMossTuftGeo(rx, ry, rz, seed) {
      const geo = new THREE.IcosahedronGeometry(1.0, 2);
      const pos = geo.attributes.position;
      const s = (seed * 9301 + 49297) >>> 0;
      const hash = (x, y, z) => {
        const qx = Math.round(x * 100);
        const qy = Math.round(y * 100);
        const qz = Math.round(z * 100);
        let h = (Math.imul(qx, 374761393) ^ Math.imul(qy, 668265263) ^ Math.imul(qz, 2147483647) ^ s) >>> 0;
        h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
        return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
      };
      for (let vi = 0; vi < pos.count; vi++) {
        const vx = pos.getX(vi);
        const vy = pos.getY(vi);
        const vz = pos.getZ(vi);
        const n = 0.84 + hash(vx, vy, vz) * 0.30;
        const nx = vx * rx * n;
        const nz = vz * rz * n;
        const ny = vy >= 0 ? vy * ry * n : vy * ry * 0.16;
        pos.setXYZ(vi, nx, ny, nz);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      return tracker.geo(geo);
    }

    // 3 款天然圆角斜倒角湿润青灰垫石变体（基础厚度 0.048~0.052m + 微凸枕面 0.008~0.009m -> 缩放后实测世界高严格落于 0.044~0.061m）
    const wetPadStoneGeos = [
      makeWetBeveledPadStoneGeo([
        [-0.17, -0.11], [0.02, -0.14], [0.18, -0.09],
        [0.19, 0.07], [0.05, 0.13], [-0.15, 0.10],
      ], 0.052, 0.009),
      makeWetBeveledPadStoneGeo([
        [-0.14, -0.12], [0.08, -0.13], [0.16, -0.02],
        [0.12, 0.11], [-0.07, 0.13], [-0.17, 0.03],
      ], 0.050, 0.008),
      makeWetBeveledPadStoneGeo([
        [-0.15, -0.09], [0.04, -0.11], [0.15, -0.05],
        [0.13, 0.08], [-0.03, 0.11], [-0.16, 0.05],
      ], 0.049, 0.008),
    ];

    const fineMossGeos = [
      makeFineMossTuftGeo(0.048, 0.052, 0.042, 733),
      makeFineMossTuftGeo(0.034, 0.044, 0.032, 919),
    ];

    // 深冷青灰湿润石材三色阶（与周边青灰石砖色相一致、绝不发暗绿！roughness 0.26~0.30 带潮湿石面柔和反光）
    const wetPadStoneMats = [
      tracker.mat(new THREE.MeshStandardMaterial({
        name: 'cellar_wet_pad_stone_mat_deep',
        color: 0x3e4b5d,
        bumpMap: cobbleBump,
        bumpScale: 0.014,
        roughness: 0.28,
        metalness: 0.06,
        envMapIntensity: 0.72,
      })),
      tracker.mat(new THREE.MeshStandardMaterial({
        name: 'cellar_wet_pad_stone_mat_mid',
        color: 0x465468,
        bumpMap: cobbleBump,
        bumpScale: 0.012,
        roughness: 0.26,
        metalness: 0.06,
        envMapIntensity: 0.76,
      })),
      tracker.mat(new THREE.MeshStandardMaterial({
        name: 'cellar_wet_pad_stone_mat_cool',
        color: 0x4d5b6e,
        bumpMap: cobbleBump,
        bumpScale: 0.014,
        roughness: 0.30,
        metalness: 0.05,
        envMapIntensity: 0.68,
      })),
    ];

    const mossDeepMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x365242,
      bumpMap: cobbleBump,
      bumpScale: 0.018,
      roughness: 0.89,
      metalness: 0.02,
      envMapIntensity: 0.34,
    }));
    const mossHighlightMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4a6c54,
      bumpMap: cobbleBump,
      bumpScale: 0.016,
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: 0.36,
    }));

    for (let i = 0; i < hiddenMossCoords.length; i++) {
      const mc = hiddenMossCoords[i];
      const isStele = Math.abs(mc.x - 3.8) < 1.3 && mc.z > -3.5;
      const clusterG = new THREE.Group();
      clusterG.name = `cellar_wet_stone_moss_cluster_${i}`;
      // 石碑底座垫石统一稳稳落于梯形基座前沿地砖 (z = -2.56, y = 0)，零台沿悬浮
      clusterG.position.set(mc.x, 0, isStele ? -2.56 : mc.z);

      let seed = (401 + i * 37) >>> 0;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      // 规整错落放置 2~4 块带明确立体厚度与圆润倒角的湿润青灰垫石（彼此留缝、绝不乱叠成扁片）
      const stoneSlots = isStele
        ? [
          { x: -0.16, z: 0.02, sx: 0.86, sy: 0.90, sz: 0.84, ry: 0.24 },
          { x: 0.16, z: -0.02, sx: 0.78, sy: 0.86, sz: 0.76, ry: -0.42 },
        ]
        : [
          { x: -0.44, z: 0.04, sx: 0.96, sy: 0.96, sz: 0.92, ry: 0.18 },
          { x: -0.08, z: -0.05, sx: 1.06, sy: 1.02, sz: 1.00, ry: -0.26 },
          { x: 0.28, z: 0.06, sx: 0.92, sy: 0.92, sz: 0.88, ry: 0.44 },
          { x: 0.56, z: -0.03, sx: 0.78, sy: 0.88, sz: 0.80, ry: -0.58 },
        ];

      for (let s = 0; s < stoneSlots.length; s++) {
        const slot = stoneSlots[s];
        const geoIdx = (i + s) % wetPadStoneGeos.length;
        const matIdx = (i + s * 2) % wetPadStoneMats.length;
        const st = new THREE.Mesh(wetPadStoneGeos[geoIdx], wetPadStoneMats[matIdx]);
        st.name = `cellar_wet_pad_stone_${i}_${s}`;
        const jx = (rand() - 0.5) * 0.05;
        const jz = (rand() - 0.5) * 0.04;
        const scX = slot.sx * (0.94 + rand() * 0.12);
        const scY = slot.sy * (0.94 + rand() * 0.14);
        const scZ = slot.sz * (0.94 + rand() * 0.12);
        const sx = slot.x + jx;
        const sz = slot.z + jz;
        st.position.set(sx, 0.0, sz);
        st.rotation.y = slot.ry + (rand() - 0.5) * 0.28;
        st.scale.set(scX, scY, scZ);
        st.castShadow = true;
        st.receiveShadow = true;
        clusterG.add(st);

        // 在每块湿润垫石的边缘/石缝夹角处，错落衔接 2~3 粒高低起伏的小型细碎立体苔簇（绝不盖死石面！）
        const edgeTufts = isStele ? 2 : (s % 2 === 0 ? 3 : 2);
        for (let m = 0; m < edgeTufts; m++) {
          const useFine = m === edgeTufts - 1;
          const ang = slot.ry + (m / edgeTufts) * Math.PI * 2 + (rand() - 0.5) * 0.75;
          const edgeR = (0.145 + rand() * 0.045) * Math.max(scX, scZ);
          const puff = new THREE.Mesh(
            useFine ? fineMossGeos[1] : fineMossGeos[0],
            useFine ? mossHighlightMat : mossDeepMat
          );
          puff.name = `cellar_stone_edge_moss_${i}_${s}_${m}`;
          const mSc = (useFine ? 0.68 : 0.82) + rand() * 0.36;
          puff.position.set(
            sx + Math.cos(ang) * edgeR,
            0.006 + (useFine ? 0.010 : 0.004),
            sz + Math.sin(ang) * edgeR * 0.82
          );
          puff.rotation.set((rand() - 0.5) * 0.16, rand() * Math.PI * 2, (rand() - 0.5) * 0.16);
          puff.scale.set(mSc * (0.88 + rand() * 0.24), mSc * (0.85 + rand() * 0.45), mSc * (0.88 + rand() * 0.24));
          puff.receiveShadow = true;
          clusterG.add(puff);
        }
      }

      // 极柔和低浓度贴地微 AO（opacity = 0.16，衬托立体垫石厚度，绝无死黑硬边）
      const softAo = H.createContactShadowDecal(tracker, {
        w: isStele ? 0.74 : 1.38,
        d: isStele ? 0.38 : 0.44,
        opacity: 0.16,
        shape: 'oval',
        y: 0.006,
        color: 0x0e1624,
      });
      clusterG.add(softAo);
      group.add(clusterG);
    }
  }

  // =========================================================================
  // 1. R2 前景电影级框景：三跨粗犷哥特石砌酒窖拱廊 + 锻铁铆钉 + 悬链 + 防潮旧布幔
  //    中央跨宽 10.6m（内缘 ±5.30m），严格留空 hero / near / props / far 四机位主视野！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'cellar_near_foreground_arcade';
  group.add(fgGroup);

  const frontBays = [
    { x: -11.76, width: 10.6 },
    { x: 0.0, width: 10.6 },
    { x: 11.76, width: 10.6 },
  ];

  for (let i = 0; i < frontBays.length; i++) {
    const fb = frontBays[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: fb.width,
      height: 7.45,
      frameWidth: 0.58,
      depth: 0.58,
      springRatio: 0.58,
      color: 0x5c677a,
      accentColor: 0x8e9fb6,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(fb.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 前景顶部连续石砌拱肩横梁与檐口，无缝衔接桶形石拱天花（高仰角亦无悬空）
  const fgSpandrel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.2, 1.15, 0.72)), mats.ashlarSpandrel);
  fgSpandrel.position.set(0, 8.0, frontArchZ);
  const fgCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 0.22, 0.86)), mats.ashlarTrim);
  fgCornice.position.set(0, 7.36, frontArchZ);
  const fgIronBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 0.09, 0.90)), mats.forgedIron);
  fgIronBand.position.set(0, 7.22, frontArchZ);
  fgGroup.add(fgSpandrel, fgCornice, fgIronBand);

  // 双联前景石柱接缝加固：切角石芯 + 克制纤细中世纪锻铁抱箍与小六角铆钉 + 轻盈悬链
  const coupledPierXs = [-5.88, 5.88];
  const seamCoreGeo = tracker.geo(new THREE.BoxGeometry(0.24, 4.42, 0.76));
  const strapGeo = tracker.geo(new THREE.BoxGeometry(1.34, 0.058, 0.82));
  const rivetGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.017, 0.016, 6));
  rivetGeo.rotateX(Math.PI * 0.5);
  const ringHookGeo = tracker.geo(new THREE.TorusGeometry(0.082, 0.016, 8, 16));
  const capBlockGeo = tracker.geo(new THREE.BoxGeometry(1.44, 0.28, 0.86));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const core = new THREE.Mesh(seamCoreGeo, mats.ashlarDark);
    core.position.set(px, 2.21, frontArchZ);
    const cap = new THREE.Mesh(capBlockGeo, mats.ashlarTrim);
    cap.position.set(px, 4.46, frontArchZ);
    fgGroup.add(core, cap);

    // 两道克制比例的锻铁抱箍与小六角锤锻铆钉
    [1.32, 3.68].forEach((sy) => {
      const strap = new THREE.Mesh(strapGeo, mats.forgedIron);
      strap.position.set(px, sy, frontArchZ);
      fgGroup.add(strap);
      [-0.46, -0.16, 0.16, 0.46].forEach((rx) => {
        const rvF = new THREE.Mesh(rivetGeo, mats.pewterAccent);
        rvF.position.set(px + rx, sy, frontArchZ + 0.415);
        const rvB = new THREE.Mesh(rivetGeo, mats.pewterAccent);
        rvB.position.set(px + rx, sy, frontArchZ - 0.415);
        fgGroup.add(rvF, rvB);
      });
    });

    // 柱身小铸铁挂环 + 贴实拱背实心石环的锻铁锚板与垂挂弧形铁链（零悬空、零离拱）
    const hook = new THREE.Mesh(ringHookGeo, mats.forgedIron);
    hook.position.set(px, 3.05, frontArchZ - 0.43);
    fgGroup.add(hook);

    const sideSign = px < 0 ? 1 : -1;
    const chainPStart = new THREE.Vector3(px + sideSign * 0.46, 5.05, frontArchZ - 0.31);
    const chainPEnd = new THREE.Vector3(px + sideSign * 1.88, 6.02, frontArchZ - 0.31);
    const anchorPlateGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.08));
    const anchorEyeGeo = tracker.geo(new THREE.TorusGeometry(0.046, 0.013, 6, 12));
    [chainPStart, chainPEnd].forEach((ap) => {
      const aPlate = new THREE.Mesh(anchorPlateGeo, mats.forgedIron);
      aPlate.position.set(ap.x, ap.y, frontArchZ - 0.28);
      const aEye = new THREE.Mesh(anchorEyeGeo, mats.forgedIron);
      aEye.rotation.y = Math.PI * 0.5;
      aEye.position.set(ap.x, ap.y, frontArchZ - 0.315);
      fgGroup.add(aPlate, aEye);
    });
    const fgChain = buildCatenaryIronChain(
      chainPStart,
      chainPEnd,
      { sag: 0.34, linkCount: 22, linkScale: 0.96, zBow: -0.02, mat: mats.chainIron }
    );
    fgGroup.add(fgChain);
  }


  // =========================================================================
  // 2. R3 中景地下拱窟建筑解积木化：五跨斜角石拱 + 粗石墩线脚/托石 + 桶座石台 + 石碑铁链护栏
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'cellar_near_midground_architecture';
  group.add(midGroup);

  // 2a. 后墙五跨透视拱口精雕斜角哥特石拱（彻底取代原平薄圆环与方块砖墙）
  for (let i = 0; i < BACK_ARCH_BAYS.length; i++) {
    const bb = BACK_ARCH_BAYS[i];
    const bayArch = H.createExtrudedGothicArch(tracker, {
      width: bb.w,
      height: bb.h,
      frameWidth: 0.28,
      depth: 0.32,
      springRatio: 0.64,
      color: 0x677489,
      accentColor: 0x9ab0ca,
      tracery: false,
      pillarBases: true,
      withShadow: false,
    });
    bayArch.position.set(bb.x, 0, -5.68);
    midGroup.add(bayArch);
  }

  // 2b. 穹顶中脊雕花锁石铁环与拱间高空抗拉系杆（主石墩由 scenes/cellar.js 一体化精雕，零重复叠撞件）
  const vaultBossRingGeo = tracker.geo(new THREE.TorusGeometry(0.38, 0.065, 8, 16));
  const tieRodGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 5.2, 6));
  tieRodGeo.rotateZ(Math.PI * 0.5);

  for (let i = 0; i < ARCH_PIER_XS.length; i++) {
    const ax = ARCH_PIER_XS[i];

    // 穹顶中脊雕花锁石铁环（z = -0.75, y = 8.02）
    const boss = new THREE.Mesh(vaultBossRingGeo, mats.forgedIron);
    boss.rotation.x = Math.PI * 0.5;
    boss.position.set(ax, 8.02, -0.75);
    midGroup.add(boss);

    // 拱间高处锻铁抗拉系杆（串联六道拱肋，强化古堡石窟力学质感）
    if (i < ARCH_PIER_XS.length - 1) {
      const midX = (ax + ARCH_PIER_XS[i + 1]) * 0.5;
      const rod = new THREE.Mesh(tieRodGeo, mats.forgedIron);
      rod.position.set(midX, 5.92, -4.65);
      midGroup.add(rod);
    }
  }

  // 2d. 4 座下排百年橡木巨桶石砌托座与铁艺锚固抱角（与 scenes/cellar.js 避柱新位严格 1:1 同步）
  const lowerBarrels = [
    { x: -10.7, z: -4.05, ry: 0.12, s: 1.0 },
    { x: -7.12, z: -3.72, ry: 0.04, s: 0.96 },
    { x: -4.8, z: -3.55, ry: 0.0, s: 1.08 },
    { x: -1.72, z: -3.96, ry: -0.06, s: 0.98 },
  ];
  const cradleSlabGeo = tracker.geo(new THREE.BoxGeometry(1.76, 0.12, 1.64));
  const cradleIronGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.18, 0.32));

  for (let i = 0; i < lowerBarrels.length; i++) {
    const lb = lowerBarrels[i];
    const cg = new THREE.Group();
    cg.position.set(lb.x, 0, lb.z);
    cg.rotation.y = lb.ry;
    cg.scale.setScalar(lb.s);

    const slab = new THREE.Mesh(cradleSlabGeo, mats.cobbleCradle);
    slab.position.y = 0.055;
    slab.receiveShadow = true;
    cg.add(slab);

    [[-0.78, -0.58], [0.78, -0.58], [-0.78, 0.58], [0.78, 0.58]].forEach(([ix, iz]) => {
      const bracket = new THREE.Mesh(cradleIronGeo, mats.forgedIron);
      bracket.position.set(ix, 0.12, iz);
      cg.add(bracket);
    });
    midGroup.add(cg);
  }

  // P0-1 修复：上层叠桶短跨高托梁帽（严格同步避柱新位）+ 桶底楔木斜托块与锻铁箍头，100% 避让石柱与下排巨桶零穿模
  const chockWedgeGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.16, 0.18));
  [
    { gx: -6.01, gz: -3.72, beamY: 2.17, spanW: 1.44, strapOffX: 0.68, wedgeOffX: 0.50 },
    { gx: -3.22, gz: -3.52, beamY: 2.13, spanW: 1.46, strapOffX: 0.69, wedgeOffX: 0.52 },
  ].forEach(({ gx, gz, beamY, spanW, strapOffX, wedgeOffX }) => {
    const capGeo = tracker.geo(new THREE.BoxGeometry(spanW, 0.06, 0.24));
    const capF = new THREE.Mesh(capGeo, mats.agedWalnut);
    capF.position.set(gx, beamY, gz + 0.52);
    const capB = new THREE.Mesh(capGeo, mats.agedWalnut);
    capB.position.set(gx, beamY, gz - 0.52);

    const strapGeo = tracker.geo(new THREE.BoxGeometry(0.12, 0.14, 1.24));
    const strapL = new THREE.Mesh(strapGeo, mats.forgedIron);
    strapL.position.set(gx - strapOffX, beamY + 0.02, gz);
    const strapR = new THREE.Mesh(strapGeo, mats.forgedIron);
    strapR.position.set(gx + strapOffX, beamY + 0.02, gz);

    midGroup.add(capF, capB, strapL, strapR);

    // 上排桶底前后四角楔木斜托座
    [-0.52, 0.52].forEach((dz) => {
      [-wedgeOffX, wedgeOffX].forEach((dx) => {
        const wedge = new THREE.Mesh(chockWedgeGeo, mats.agedWalnut);
        wedge.position.set(gx + dx, beamY + 0.08, gz + dz);
        wedge.rotation.z = dx < 0 ? -0.42 : 0.42;
        midGroup.add(wedge);
      });
    });

    addContactShadow(gx, gz, 0.98, 1.46, 0.42, { shape: 'rect', y: 0.009 });
  });

  // 2e. P1-1 修复：初代公爵石碑前深青灰做旧风化石材护柱（带柱饰线、八角石座、锻铁耳扣）
  //     + 真实物理重力下垂悬链线（catenary curve）& 交替旋转 90° 的 3D 锻铁 TorusGeometry 环扣链节
  const bollardPlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.165, 0.195, 0.13, 8));
  const bollardProfile = [
    new THREE.Vector2(0.002, 0.11),
    new THREE.Vector2(0.158, 0.11),
    new THREE.Vector2(0.152, 0.16),
    new THREE.Vector2(0.122, 0.20),
    new THREE.Vector2(0.132, 0.23),
    new THREE.Vector2(0.112, 0.26),
    new THREE.Vector2(0.104, 0.52),
    new THREE.Vector2(0.124, 0.55),
    new THREE.Vector2(0.108, 0.58),
    new THREE.Vector2(0.140, 0.63),
    new THREE.Vector2(0.136, 0.67),
    new THREE.Vector2(0.098, 0.72),
    new THREE.Vector2(0.056, 0.76),
    new THREE.Vector2(0.002, 0.78),
  ];
  const bollardGeo = tracker.geo(new THREE.LatheGeometry(bollardProfile, 16));
  const bollardFluteRibGeo = tracker.geo(new THREE.BoxGeometry(0.018, 0.25, 0.020));
  const bollardCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.116, 0.116, 0.042, 16));
  const bollardEyeletGeo = tracker.geo(new THREE.TorusGeometry(0.032, 0.009, 8, 14));
  const bollardMoldingRingGeo = tracker.geo(new THREE.TorusGeometry(0.128, 0.012, 6, 16));
  bollardMoldingRingGeo.rotateX(Math.PI * 0.5);

  [2.42, 5.18].forEach((bx) => {
    const bolG = new THREE.Group();
    bolG.name = bx < 3.8 ? 'cellar_stele_bollard_left' : 'cellar_stele_bollard_right';
    bolG.position.set(bx, 0, -2.36);

    // 深青灰八角切角石座 + 做旧风化石柱本体
    const plinth = new THREE.Mesh(bollardPlinthGeo, mats.bollardBaseStone);
    plinth.position.y = 0.065;
    plinth.rotation.y = Math.PI / 8;
    plinth.castShadow = true;
    plinth.receiveShadow = true;

    const bol = new THREE.Mesh(bollardGeo, mats.bollardWeatheredStone);
    bol.castShadow = true;
    bol.receiveShadow = true;

    // 环绕柱身 8 道立体浮雕石棱饰线 + 上下石环线脚
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(bollardFluteRibGeo, mats.bollardBaseStone);
      rib.position.set(Math.cos(a) * 0.108, 0.39, Math.sin(a) * 0.108);
      rib.rotation.y = -a;
      bolG.add(rib);
    }
    const lowerRing = new THREE.Mesh(bollardMoldingRingGeo, mats.bollardBaseStone);
    lowerRing.position.y = 0.22;
    const upperRing = new THREE.Mesh(bollardMoldingRingGeo, mats.bollardBaseStone);
    upperRing.position.y = 0.635;

    // 锻铁箍环 + 面向中轴的实心锻铁 U 形挂环耳扣
    const collar = new THREE.Mesh(bollardCollarGeo, mats.chainIron);
    collar.position.y = 0.565;
    const innerDir = bx < 3.8 ? 1 : -1;
    const eyelet = new THREE.Mesh(bollardEyeletGeo, mats.chainIron);
    eyelet.position.set(innerDir * 0.125, 0.565, 0);
    eyelet.rotation.y = Math.PI * 0.5;

    bolG.add(plinth, bol, lowerRing, upperRing, collar, eyelet);
    midGroup.add(bolG);
    // P1-2：护栏矮柱底部采用柔和径向渐隐低浓度 AO（杜绝硬黑椭圆饼）
    addContactShadow(bx, -2.36, 0.44, 0.44, 0.24, { shape: 'oval', y: 0.008, color: 0x111a2a });
  });

  // 物理重力悬链线（catenary curve，垂深 sag = 0.27m，最低点 y ≈ 0.295m）+ 36 节交替旋转 90° 锻铁环扣链
  const steleChain = buildCatenaryIronChain(
    new THREE.Vector3(2.555, 0.565, -2.36),
    new THREE.Vector3(5.045, 0.565, -2.36),
    { sag: 0.27, linkCount: 36, linkScale: 1.0, zBow: 0.025, mat: mats.chainIron }
  );
  steleChain.name = 'cellar_stele_catenary_chain';
  midGroup.add(steleChain);

  // =========================================================================
  // 3. R4 全景接地接触阴影贴片（H.createContactShadowDecal）：全量覆盖，零悬浮感
  //    （地坪潮湿光泽已统一交由 scenes/cellar.js 轻薄暗石湿痕渲染，零双层水镜）
  // =========================================================================

  // 3a. 全部 6 根后壁主石墩底部（柔化浓度避免与苔簇叠加发黑）
  for (let i = 0; i < ARCH_PIER_XS.length; i++) {
    addContactShadow(ARCH_PIER_XS[i], -5.32, 1.92, 1.88, 0.40, { shape: 'rect', y: 0.008, color: 0x0f1828 });
  }

  // 3b. 4 座下排百年橡木巨桶石托座 + 各座前端滴酒木盆（收紧柔化盆底影避免外露死黑圆饼）
  for (let i = 0; i < lowerBarrels.length; i++) {
    const lb = lowerBarrels[i];
    addContactShadow(lb.x, lb.z, 2.25 * lb.s, 2.15 * lb.s, 0.48, { shape: 'rect', y: 0.009, rotY: lb.ry });
    const tubX = lb.x + Math.sin(lb.ry) * 1.24 * lb.s;
    const tubZ = lb.z + Math.cos(lb.ry) * 1.24 * lb.s;
    addContactShadow(tubX, tubZ, 0.72 * lb.s, 0.72 * lb.s, 0.34, { shape: 'oval', y: 0.010 });
  }

  // 3c. 2 座立式苹果白兰地小木桶
  addContactShadow(-12.5, -3.15, 0.94, 0.94, 0.36);
  addContactShadow(8.6, -4.05, 0.94, 0.94, 0.36);

  // 3d. 4 座高大储酒格架底部（严密对齐无穿模新布局）
  [
    { x: -12.65, z: -5.18, w: 1.75 },
    { x: -6.30, z: -5.20, w: 1.75 },
    { x: 0.15, z: -5.22, w: 2.24 },
    { x: 9.75, z: -5.20, w: 2.24 },
  ].forEach((rk) => {
    addContactShadow(rk.x, rk.z, rk.w, 1.05, 0.50, { shape: 'rect', y: 0.009 });
  });

  // 4e. 既有品酒账簿台（对齐 props.js 精雕车削腿账簿台位置）+ 5 座储藏木箱
  addContactShadow(-8.98, -2.56, 1.62, 1.08, 0.50, { shape: 'rect', y: 0.009 });
  [
    [-11.8, -2.8, 1.15, 1.15, 0.2],
    [9.4, -3.55, 1.28, 1.18, -0.18],
    [10.25, -3.75, 1.05, 1.05, 0.28],
    [-13.4, 3.85, 0.96, 0.88, 0.35],
    [11.4, 4.05, 0.94, 0.86, -0.28],
  ].forEach(([cx, cz, cw, cd, ry]) => {
    addContactShadow(cx, cz, cw, cd, 0.46, { shape: 'rect', y: 0.009, rotY: ry });
  });

  // 4f. 初代公爵封印碑文石柱（单层矩形柔和贴地影，严密匹配重构后的梯形斜角石基座）
  addContactShadow(3.8, -3.2, 2.76, 1.56, 0.42, { shape: 'rect', y: 0.008, color: 0x0f1828 });

  // 4g. 第三排松动暗砖墙石柱基底 + 厨房石阶基部 + 长廊暗阶小门基部
  addContactShadow(13.8, -1.25, 5.4, 1.65, 0.50, { shape: 'rect', y: 0.009, rotY: -0.58 });
  addContactShadow(-14.8, -1.45, 2.95, 2.45, 0.46, { shape: 'rect', y: 0.009 });
  addContactShadow(-15.6, 1.45, 1.45, 2.15, 0.46, { shape: 'rect', y: 0.009 });

  // 4h. 前景双联石柱加强接触阴影 + 东西侧墙根柔和阴角带
  [-17.06, -5.88, 5.88, 17.06].forEach((px) => {
    addContactShadow(px, frontArchZ, 2.05, 1.38, 0.50, { shape: 'rect', y: 0.009 });
  });
  addContactShadow(-16.2, -0.4, 1.15, 11.4, 0.32, { shape: 'rect', y: 0.007 });
  addContactShadow(16.0, -0.4, 1.15, 11.4, 0.32, { shape: 'rect', y: 0.007 });

  // =========================================================================
  // 4i. P0-3 修复：主角西尔维娅双靴贴地双层接触阴影（紧贴地面 y + 0.004，彻底根除 2D 漂浮感）
  //     - 外层柔和扩散漫射影（y = 0.004, opacity = 0.30）
  //     - 内层紧贴左右靴底轮廓的高浓度深青黑核心接触影（y = 0.006, opacity = 0.72）
  //     压住湿润青石砖泛亮蓝高光，每帧零 GC 同步 env.playerX / env.playerZ
  // =========================================================================
  const playerBootShadowGroup = new THREE.Group();
  playerBootShadowGroup.name = 'cellar_player_dual_boot_shadow';
  const defaultSpawn = (built && built.spawns && built.spawns.default) || [0, 0.5];
  playerBootShadowGroup.position.set(defaultSpawn[0] || 0, 0, defaultSpawn[1] !== undefined ? defaultSpawn[1] : 0.5);

  const outerFootTex = createOuterFootShadowTex();
  const outerFootGeo = tracker.geo(new THREE.PlaneGeometry(1.64, 0.80));
  outerFootGeo.rotateX(-Math.PI * 0.5);
  const outerFootMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(outerFootTex ? { map: outerFootTex } : {}),
    color: outerFootTex ? 0xffffff : 0x050b16,
    transparent: true,
    opacity: 0.30,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const outerFootMesh = new THREE.Mesh(outerFootGeo, outerFootMat);
  outerFootMesh.name = 'cellar_player_shadow_outer';
  outerFootMesh.position.set(0, 0.004, -0.04);
  outerFootMesh.renderOrder = 4;

  const twinBootCoreTex = createTwinBootCoreShadowTex();
  const twinBootCoreGeo = tracker.geo(new THREE.PlaneGeometry(1.38, 0.56));
  twinBootCoreGeo.rotateX(-Math.PI * 0.5);
  const twinBootCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(twinBootCoreTex ? { map: twinBootCoreTex } : {}),
    color: twinBootCoreTex ? 0xffffff : 0x030810,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  }));
  const twinBootCoreMesh = new THREE.Mesh(twinBootCoreGeo, twinBootCoreMat);
  twinBootCoreMesh.name = 'cellar_player_shadow_core';
  twinBootCoreMesh.position.set(0, 0.006, -0.045);
  twinBootCoreMesh.renderOrder = 5;

  playerBootShadowGroup.add(outerFootMesh, twinBootCoreMesh);
  group.add(playerBootShadowGroup);

  // =========================================================================
  // 4. 零 GC 帧更新（实时同步主角双靴贴地双层接触阴影）
  // =========================================================================
  function update(dt, elapsed, env) {
    const e = env || {};
    if (typeof e.playerX === 'number' && typeof e.playerZ === 'number') {
      playerBootShadowGroup.position.x = e.playerX;
      playerBootShadowGroup.position.z = e.playerZ;
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
