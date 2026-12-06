/**
 * js/world3d/layers/secret/near.js
 * 公爵府 · 地下秘道与暗河（secret）— 前景框景与中景建筑/湿石地坪精修层
 *
 * 严格约束：
 *   - 零 import、零新增 PointLight、纯 LF、全部新建资源交由 H.createTracker() 托管
 *   - R2 前景湿滑滴水哥特石拱框景（z > walkBounds.maxZ），绝对留空中央步行通道及 hero/near/props/far 四机位视线
 *   - R3 中景暗河巨型哥特石洞主拱、4 扇观河透窗拱套、PBR bump/roughness 石壁扶壁柱精修、石桥修边；
 *        可逆隐藏原场景 6 座壁炬粗糙圆锥火焰与 84 簇低模十二面体苔藓占位物，替换为柔光魔晶冰焰与手绘湿苔叶簇
 *   - R4 4 处有机幽蓝倒影镜滩（H.createWetPuddleMirror，可逆替代平坦圆洼）+ 全场接触阴影贴花（去悬浮）
 *   - R6 褪色皇家蓝古纹章垂幔（H.createDrapedFabricBanner）+ R7 秘道体积冷光尘 + 滴水柱微涟漪
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const sceneMeta = (ctx && (ctx.sceneMeta || ctx.meta)) || {};
  const walkBounds = sceneMeta.walkBounds || { minX: -18, maxX: 18, minZ: -2.2, maxZ: 2.6 };
  const isSoftware = !!(ctx && ctx.isSoftware);

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'secret_layer_near';

  const restorers = [];
  function hideTemporarily(obj) {
    if (!obj) return;
    const prev = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prev; });
  }

  // 共用 PBR 纹理引用（严禁将未克隆共享 worldTex 贴图放进 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const bumpCobble = (worldTex && worldTex.bumps && worldTex.bumps.cobble) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscShared = (worldTex && typeof worldTex.glowDisc === 'function') ? worldTex.glowDisc() : null;

  // R3 P0-2b：程序化高分辨率 512x512 暗青灰哥特石材漫反射 + 凹凸 PBR 贴图（清晰石块砌缝、风化棱边、哑光石面，根除拱门与方柱塑料裸块）
  function createNearGothicStoneTextures(seed = 5209) {
    if (typeof document === 'undefined' || !document.createElement) {
      return { map: null, bumpMap: null };
    }
    const sz = 512;
    const cMap = document.createElement('canvas');
    cMap.width = sz; cMap.height = sz;
    const ctx2 = cMap.getContext('2d');
    const cBump = document.createElement('canvas');
    cBump.width = sz; cBump.height = sz;
    const bctx = cBump.getContext('2d');
    if (!ctx2 || !bctx) return { map: null, bumpMap: null };

    let s = (seed * 2654435761) >>> 0;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

    ctx2.fillStyle = '#1b2638';
    ctx2.fillRect(0, 0, sz, sz);
    bctx.fillStyle = '#242424';
    bctx.fillRect(0, 0, sz, sz);

    const rows = 8;
    const rowH = sz / rows;
    const mortar = 5;
    for (let r = 0; r < rows; r++) {
      const y0 = r * rowH;
      const cols = 4;
      const colW = sz / cols;
      const offset = r % 2 === 0 ? 0 : colW * 0.5;
      for (let c = -1; c <= cols; c++) {
        const x1 = c * colW + offset + mortar * 0.5;
        const y1 = y0 + mortar * 0.5;
        const w1 = colW - mortar;
        const h1 = rowH - mortar;
        const shade = 0.84 + rnd() * 0.30;
        const rr = Math.round(58 * shade + (rnd() - 0.5) * 8);
        const gg = Math.round(74 * shade + (rnd() - 0.5) * 9);
        const bb = Math.round(98 * shade + (rnd() - 0.5) * 11);
        const grad = ctx2.createLinearGradient(x1, y1, x1 + w1 * 0.25, y1 + h1);
        grad.addColorStop(0.0, `rgb(${Math.min(255, rr + 14)}, ${Math.min(255, gg + 16)}, ${Math.min(255, bb + 18)})`);
        grad.addColorStop(0.5, `rgb(${rr}, ${gg}, ${bb})`);
        grad.addColorStop(1.0, `rgb(${Math.max(0, rr - 14)}, ${Math.max(0, gg - 16)}, ${Math.max(0, bb - 18)})`);
        ctx2.fillStyle = grad;
        ctx2.fillRect(x1, y1, w1, h1);

        const bv = Math.round(166 + rnd() * 38);
        bctx.fillStyle = `rgb(${bv}, ${bv}, ${bv})`;
        bctx.fillRect(x1 + 2, y1 + 2, w1 - 4, h1 - 4);
        bctx.strokeStyle = 'rgb(112, 112, 112)';
        bctx.lineWidth = 3;
        bctx.strokeRect(x1 + 1.5, y1 + 1.5, w1 - 3, h1 - 3);

        ctx2.strokeStyle = 'rgba(184, 208, 234, 0.20)';
        ctx2.lineWidth = 1.6;
        ctx2.beginPath();
        ctx2.moveTo(x1 + 1, y1 + h1 - 1);
        ctx2.lineTo(x1 + 1, y1 + 1);
        ctx2.lineTo(x1 + w1 - 1, y1 + 1);
        ctx2.stroke();
        ctx2.strokeStyle = 'rgba(10, 16, 28, 0.46)';
        ctx2.lineWidth = 2.0;
        ctx2.beginPath();
        ctx2.moveTo(x1 + w1 - 1, y1 + 1);
        ctx2.lineTo(x1 + w1 - 1, y1 + h1 - 1);
        ctx2.lineTo(x1 + 1, y1 + h1 - 1);
        ctx2.stroke();
      }
    }
    for (let i = 0; i < 3600; i++) {
      const px = rnd() * sz;
      const py = rnd() * sz;
      const rw = 1.5 + rnd() * 6.0;
      const rh = 1.2 + rnd() * 4.0;
      const hi = rnd() > 0.50;
      ctx2.fillStyle = hi ? 'rgba(188, 210, 236, 0.07)' : 'rgba(12, 18, 30, 0.11)';
      ctx2.fillRect(px, py, rw, rh);
      bctx.fillStyle = hi ? 'rgba(218, 218, 218, 0.20)' : 'rgba(54, 54, 54, 0.24)';
      bctx.fillRect(px, py, rw, rh);
    }
    const map = new THREE.CanvasTexture(cMap);
    const bumpMap = new THREE.CanvasTexture(cBump);
    if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
    [map, bumpMap].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 4;
      t.needsUpdate = true;
      tracker.tex(t);
    });
    return { map, bumpMap };
  }

  function cloneTexRepeat(srcTex, rx, ry) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  const nearGothicStone = createNearGothicStoneTextures(5209);
  const darkStoneFallback = (worldTex && typeof worldTex.stoneWall === 'function') ? worldTex.stoneWall('dark') : null;
  const nearStoneBaseMap = nearGothicStone.map || darkStoneFallback;
  const nearStoneBaseBump = nearGothicStone.bumpMap || bumpAshlar;

  const archStoneMapA = cloneTexRepeat(nearStoneBaseMap, 0.65, 0.65);
  const archStoneBumpA = cloneTexRepeat(nearStoneBaseBump, 0.65, 0.65);
  const pierStoneMap = cloneTexRepeat(nearStoneBaseMap, 1.8, 1.4);
  const pierStoneBump = cloneTexRepeat(nearStoneBaseBump, 1.8, 1.4);
  const pilasterFluteMap = cloneTexRepeat(nearStoneBaseMap, 0.8, 3.2);
  const pilasterFluteBump = cloneTexRepeat(nearStoneBaseBump, 0.8, 3.2);

  // 协调配色体系：暗青灰哥特石材（高粗糙度 0.82~0.88，低金属度 <= 0.07）+ 冰蓝魔晶 + 褪色皇家蓝 + 香槟金
  const wetSlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x869bb6,
    ...(pilasterFluteMap ? { map: pilasterFluteMap } : {}),
    bumpMap: pilasterFluteBump || bumpAshlar,
    bumpScale: 0.036,
    emissive: new THREE.Color(0x0b182c),
    emissiveIntensity: 0.13,
    roughness: 0.84,
    metalness: 0.06,
  }));
  const darkMasonryMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7387a3,
    ...(pierStoneMap ? { map: pierStoneMap } : {}),
    bumpMap: pierStoneBump || bumpCobble,
    bumpScale: 0.038,
    emissive: new THREE.Color(0x091426),
    emissiveIntensity: 0.12,
    roughness: 0.88,
    metalness: 0.05,
  }));
  const trimSlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x94a8c3,
    ...(pierStoneMap ? { map: pierStoneMap } : {}),
    bumpMap: pierStoneBump || bumpAshlar,
    bumpScale: 0.032,
    emissive: new THREE.Color(0x0c1a30),
    emissiveIntensity: 0.12,
    roughness: 0.82,
    metalness: 0.06,
  }));

  // 将 H.createExtrudedGothicArch 生成的光滑大理石塑料拱门框升级为高细节暗青灰哥特石材（保留香槟金饰件）
  function applyGothicStonePbrToArch(archGroup, repeatX = 0.65, repeatY = 0.65) {
    const useCustomRep = Math.abs(repeatX - 0.65) > 0.05 || Math.abs(repeatY - 0.65) > 0.05;
    const mapTex = useCustomRep ? cloneTexRepeat(nearStoneBaseMap, repeatX, repeatY) : archStoneMapA;
    const bumpTex = useCustomRep ? cloneTexRepeat(nearStoneBaseBump, repeatX, repeatY) : archStoneBumpA;
    archGroup.traverse((ch) => {
      if (!ch.isMesh || !ch.material || !ch.material.color) return;
      const isMetalAccent = (ch.material.metalness || 0) > 0.45;
      if (isMetalAccent) {
        ch.material.roughness = Math.max(0.42, ch.material.roughness || 0.42);
        ch.material.metalness = Math.min(0.78, ch.material.metalness || 0.78);
        ch.material.needsUpdate = true;
        return;
      }
      ch.material.color.setHex(0x889cb8);
      if (mapTex) ch.material.map = mapTex;
      if (bumpTex) {
        ch.material.bumpMap = bumpTex;
        ch.material.bumpScale = 0.038;
      }
      ch.material.roughnessMap = null;
      ch.material.emissive = new THREE.Color(0x0b182d);
      ch.material.emissiveIntensity = 0.13;
      ch.material.roughness = 0.85;
      ch.material.metalness = 0.06;
      ch.material.needsUpdate = true;
    });
  }
  const bronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdfc178,
    roughness: 0.30,
    metalness: 0.84,
  }));
  const ironGrateMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x253042,
    bumpMap: bumpIron,
    bumpScale: 0.014,
    roughnessMap: roughIron,
    roughness: 0.48,
    metalness: 0.78,
  }));
  const frostBudMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7cd4fb,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.32,
    roughness: 0.18,
    metalness: 0.10,
    clearcoat: 0.88,
    clearcoatRoughness: 0.12,
  }));

  // R4 P0-3：高精度 3D 渐变半径贴面冰霜藤蔓体系（双段微弯弧面立体叶芽 + 柔和冷青冰霜渐变着色，零离体碎片、零硬边剪纸片！）
  const vineStemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26414f,
    emissive: new THREE.Color(0x0b2232),
    emissiveIntensity: 0.16,
    roughness: 0.78,
    metalness: 0.06,
  }));

  // 柔和冷青冰霜渐变叶芽贴图（深冰青叶柄 -> 寒霜浅青叶腹 -> 柔霜冰白叶缘，绝非硬边剪纸片）
  function createFrostBudLeafTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 128;
    const h = 128;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;
    const lg = g.createLinearGradient(0, 0, 0, h);
    lg.addColorStop(0.00, '#225263');
    lg.addColorStop(0.32, '#3d869e');
    lg.addColorStop(0.72, '#73c2db');
    lg.addColorStop(1.00, '#c0ecfc');
    g.fillStyle = lg;
    g.fillRect(0, 0, w, h);
    // 柔和叶脉与冰霜边缘微亮
    const rad = g.createRadialGradient(w * 0.5, h * 0.45, w * 0.06, w * 0.5, h * 0.5, w * 0.62);
    rad.addColorStop(0.0, 'rgba(190, 238, 255, 0.22)');
    rad.addColorStop(0.65, 'rgba(92, 178, 206, 0.06)');
    rad.addColorStop(1.0, 'rgba(20, 56, 72, 0.24)');
    g.fillStyle = rad;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(208, 242, 255, 0.34)';
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(w * 0.5, 4);
    g.lineTo(w * 0.5, h - 8);
    g.stroke();
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const frostBudLeafTex = createFrostBudLeafTex();

  const frostLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdff4ff,
    ...(frostBudLeafTex ? { map: frostBudLeafTex } : {}),
    emissive: new THREE.Color(0x164a66),
    emissiveIntensity: 0.24,
    roughness: 0.56,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));

  // 双段微弯弧面立体叶芽几何（15 顶点柔和椭圆弧瓣，叶柄原点 (0,0,0) 直接生根于主藤茎轴心，彻底告别硬边飞镖多边形！）
  function createCurvedFrostLeafBudGeo() {
    // 5 截面（叶柄根 0.00 -> 近基 0.22 -> 叶腹 0.52 -> 近尖 0.80 -> 柔润叶尖 1.00）× 3 列（左缘、中脉、右缘）
    const rows = [
      { y:  0.000, zMid:  0.000, zEdge:  0.000, hw: 0.0025 },
      { y: -0.017, zMid:  0.009, zEdge:  0.014, hw: 0.0145 },
      { y: -0.040, zMid:  0.014, zEdge:  0.021, hw: 0.0195 },
      { y: -0.062, zMid:  0.010, zEdge:  0.015, hw: 0.0125 },
      { y: -0.078, zMid:  0.001, zEdge:  0.002, hw: 0.0020 },
    ];
    const pos = [];
    const uv = [];
    const idx = [];
    for (let r = 0; r < rows.length; r++) {
      const rw = rows[r];
      const v = r / (rows.length - 1);
      pos.push(-rw.hw, rw.y, rw.zEdge); uv.push(0.0, v);
      pos.push(0.0,    rw.y, rw.zMid);  uv.push(0.5, v);
      pos.push(rw.hw,  rw.y, rw.zEdge); uv.push(1.0, v);
    }
    for (let r = 0; r < rows.length - 1; r++) {
      const a = r * 3;
      const b = (r + 1) * 3;
      // 左半弧面
      idx.push(a, b, a + 1, a + 1, b, b + 1);
      // 右半弧面
      idx.push(a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }
  const leaf3DGeo = createCurvedFrostLeafBudGeo();

  // 渐变半径 3D 连续藤茎几何（沿 CatmullRomCurve3 由根部粗壮平滑渐变至末梢纤细，真实植物有机质感）
  function createTaperedVineTubeGeo(curve, tubularSegs = 26, rStart = 0.016, rEnd = 0.005, radialSegs = 7) {
    const frames = curve.computeFrenetFrames(tubularSegs, false);
    const pos = [];
    const uv = [];
    const idx = [];
    const P = new THREE.Vector3();
    const N = new THREE.Vector3();
    const B = new THREE.Vector3();
    for (let i = 0; i <= tubularSegs; i++) {
      const u = i / tubularSegs;
      curve.getPointAt(u, P);
      N.copy(frames.normals[i]);
      B.copy(frames.binormals[i]);
      const rad = rStart + (rEnd - rStart) * Math.pow(u, 0.85);
      for (let j = 0; j <= radialSegs; j++) {
        const v = j / radialSegs;
        const theta = v * Math.PI * 2;
        const ct = Math.cos(theta);
        const st = Math.sin(theta);
        pos.push(
          P.x + rad * (ct * N.x + st * B.x),
          P.y + rad * (ct * N.y + st * B.y),
          P.z + rad * (ct * N.z + st * B.z)
        );
        uv.push(u * 4.0, v);
      }
    }
    const stride = radialSegs + 1;
    for (let i = 0; i < tubularSegs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        idx.push(a, b, d, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  // R4 P0-3：贴壁立体 3D 连续渐变冰藤（支持可选哥特尖拱双圆弧挂点采样 archProfile，用于驳岸低处实心石壁或拱腹贴挂，零离体叶、零穿石！）
  function build3DFrostVine({ width = 1.0, height = 0.96, strands = 3, seed = 11, archProfile = null } = {}) {
    let s = (seed * 2654435761) >>> 0;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

    // 若传入哥特尖拱参数 { innerHalfW, springY, innerApexY, refY }，按双二次贝塞尔内拱方程精确求取任意 x 处拱腹挂点高度
    const sampleGothicIntradosY = (lx) => {
      if (!archProfile) return 0;
      const ihw = Math.max(0.25, archProfile.innerHalfW || (width * 0.5));
      const spY = archProfile.springY || 0;
      const apY = archProfile.innerApexY || (spY + 1.0);
      const rise = apY - spY;
      const ax = Math.min(ihw, Math.abs(lx));
      // x(t) = (1 - t^2) * ihw  =>  t = sqrt(1 - ax / ihw)
      const t = Math.sqrt(Math.max(0, 1 - ax / ihw));
      const yIntrados = (1 - t) * (1 - t) * spY + 2 * (1 - t) * t * (spY + rise * 0.62) + t * t * apY;
      return yIntrados - (archProfile.refY || 0);
    };

    const vg = new THREE.Group();
    vg.name = 'secret_3d_frost_vine';
    const leafColA = new THREE.Color(0x4c95ab);
    const leafColB = new THREE.Color(0x7ccae0);
    const leafColC = new THREE.Color(0xbceaff);
    const tmpCol = new THREE.Color();
    const lDummy = new THREE.Object3D();

    for (let st = 0; st < strands; st++) {
      const u = strands > 1 ? (st / (strands - 1) - 0.5) : 0;
      const sx = u * width * 0.78 + (rnd() - 0.5) * 0.08;
      const topY = sampleGothicIntradosY(sx);
      const len = height * (0.65 + rnd() * 0.30);
      const pts = [];
      const segPts = 6;
      const ph = rnd() * Math.PI * 2;
      for (let p = 0; p <= segPts; p++) {
        const f = p / segPts;
        pts.push(new THREE.Vector3(
          sx + Math.sin(f * 3.8 + ph) * 0.055 * f,
          topY - f * len,
          0.012 + Math.sin(f * 2.5 + ph) * 0.005
        ));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const stemMesh = new THREE.Mesh(
        createTaperedVineTubeGeo(curve, 16, 0.014, 0.005, 6),
        vineStemMat
      );
      vg.add(stemMesh);

      const leafCnt = 12;
      const leafInst = new THREE.InstancedMesh(leaf3DGeo, frostLeafMat, leafCnt);
      for (let li = 0; li < leafCnt; li++) {
        const t = 0.10 + (li / (leafCnt - 1)) * 0.84;
        const cp = curve.getPointAt(t);
        const side = li % 2 === 0 ? 1 : -1;
        const sc = (0.72 + (1 - t * 0.45) * 0.42) * (0.88 + rnd() * 0.24);
        // 叶柄根部严格坐落于主藤中心点 cp（零离体空隙！）
        lDummy.position.copy(cp);
        lDummy.rotation.set(0.18 + rnd() * 0.24, side * (0.52 + rnd() * 0.35), side * (0.16 + rnd() * 0.20));
        lDummy.scale.set(sc, sc, sc);
        lDummy.updateMatrix();
        leafInst.setMatrixAt(li, lDummy.matrix);
        const pick = rnd();
        tmpCol.copy(pick < 0.42 ? leafColA : (pick < 0.82 ? leafColB : leafColC));
        leafInst.setColorAt(li, tmpCol);
      }
      leafInst.instanceMatrix.needsUpdate = true;
      if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
      vg.add(leafInst);

      const tip = curve.getPointAt(0.95);
      const bud = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.018, 0)), frostBudMat);
      bud.position.copy(tip);
      vg.add(bud);
    }

    return {
      group: vg,
      update() {},
    };
  }

  // R4 P0-3：严格贴面连续 3D 缠绕冰霜藤蔓构建器（渐变半径主藤 + 紧绕副藤 + 零离体微弯弧面立体叶芽 + 3D 小冰棱芽簇，偏移 <= 0.016m，零浮空零摆离！）
  function buildSurfaceClingingFrostVine(worldPts, {
    stemRadius = 0.015,
    leafCount = 22,
    leafScale = 0.92,
    outNormal = [0, 0, 1],
    seed = 901,
  } = {}) {
    let s = (seed * 2654435761) >>> 0;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

    const anchor = new THREE.Vector3(worldPts[0][0], worldPts[0][1], worldPts[0][2]);
    const localPts = worldPts.map(([px, py, pz]) => new THREE.Vector3(px - anchor.x, py - anchor.y, pz - anchor.z));
    const curve = new THREE.CatmullRomCurve3(localPts);
    const outDir = new THREE.Vector3(outNormal[0], outNormal[1], outNormal[2]).normalize();
    // 沿石面切向（水平侧向）向量，保证副藤与叶芽严格紧贴实体表面展开、绝不离体飘浮
    const upAxis = new THREE.Vector3(0, 1, 0);
    const sideDir = new THREE.Vector3().crossVectors(upAxis, outDir);
    if (sideDir.lengthSq() < 1e-4) sideDir.set(1, 0, 0);
    sideDir.normalize();

    const vg = new THREE.Group();
    vg.name = 'secret_surface_clinging_frost_vine';
    vg.position.copy(anchor);

    // 1. 渐变半径连续 3D 主藤茎（根粗 0.015m -> 梢细 0.005m，始终紧贴实体石面）
    const mainStemMesh = new THREE.Mesh(
      createTaperedVineTubeGeo(curve, 28, stemRadius, Math.max(0.0045, stemRadius * 0.34), 7),
      vineStemMat
    );
    vg.add(mainStemMesh);

    // 2. 1 条紧密螺旋缠绕主藤的连续副藤（最大侧偏仅 0.014m、法向偏 0.005m，彻底告别断枝浮空！）
    const coilPts = [];
    const coilSteps = 18;
    const coilPhase = rnd() * Math.PI * 2;
    for (let ci = 0; ci <= coilSteps; ci++) {
      const f = ci / coilSteps;
      const u = 0.04 + f * 0.88;
      const cp = curve.getPointAt(u);
      const wrapAng = f * Math.PI * 4.5 + coilPhase;
      const sideOff = Math.sin(wrapAng) * 0.014 * (1.0 - f * 0.35);
      const outOff = (0.5 + 0.5 * Math.cos(wrapAng)) * 0.006;
      coilPts.push(
        cp.clone()
          .addScaledVector(sideDir, sideOff)
          .addScaledVector(outDir, outOff)
      );
    }
    const coilCurve = new THREE.CatmullRomCurve3(coilPts);
    const coilStemMesh = new THREE.Mesh(
      createTaperedVineTubeGeo(coilCurve, 22, stemRadius * 0.56, 0.0035, 6),
      vineStemMat
    );
    vg.add(coilStemMesh);

    // 3. 沿主/副藤茎节点直接生根的柔和双段微弯弧面立体叶芽（叶柄根 (0,0,0) 100% 嵌入藤茎轴心，零离体碎片！）
    const leafColA = new THREE.Color(0x4c96ac);
    const leafColB = new THREE.Color(0x7ccbe2);
    const leafColC = new THREE.Color(0xbcebff);
    const tmpCol = new THREE.Color();
    const lDummy = new THREE.Object3D();
    const leafInst = new THREE.InstancedMesh(leaf3DGeo, frostLeafMat, leafCount);
    const baseYaw = Math.atan2(outDir.x, outDir.z);

    for (let li = 0; li < leafCount; li++) {
      const t = 0.07 + (li / Math.max(1, leafCount - 1)) * 0.88;
      const useCoil = li % 3 === 1;
      const cp = useCoil ? coilCurve.getPointAt(t) : curve.getPointAt(t);
      const side = (li % 2 === 0 ? 1 : -1);
      const sc = leafScale * (0.68 + (1.0 - t * 0.42) * 0.42) * (0.88 + rnd() * 0.24);
      // 严禁任何脱离藤茎的偏移量！叶柄根直接锚定于藤茎中心点 cp 内部
      lDummy.position.copy(cp);
      lDummy.rotation.set(
        0.16 + rnd() * 0.24,
        baseYaw + side * (0.42 + rnd() * 0.38),
        side * (0.18 + rnd() * 0.22)
      );
      lDummy.scale.set(sc, sc * 1.08, sc);
      lDummy.updateMatrix();
      leafInst.setMatrixAt(li, lDummy.matrix);
      const pick = rnd();
      tmpCol.copy(pick < 0.42 ? leafColA : (pick < 0.82 ? leafColB : leafColC));
      leafInst.setColorAt(li, tmpCol);
    }
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    vg.add(leafInst);

    // 4. 紧贴藤节生长的 3D 小冰棱芽簇（嵌入藤茎表皮，零飘浮晶粒）
    const budGeo = tracker.geo(new THREE.OctahedronGeometry(0.016, 0));
    [0.24, 0.52, 0.78, 0.96].forEach((tb, bi) => {
      const bp = curve.getPointAt(tb).addScaledVector(outDir, 0.008);
      const bud = new THREE.Mesh(budGeo, frostBudMat);
      bud.position.copy(bp);
      bud.scale.set(0.85, 1.35, 0.85);
      bud.rotation.set(0.25, baseYaw + (bi % 2 === 0 ? 0.35 : -0.35), (bi % 2 === 0 ? 0.2 : -0.2));
      vg.add(bud);
    });

    return {
      group: vg,
      // 严格禁止整株藤蔓摆动脱离石面！所有微光呼吸由 frostBudMat 统一驱动
      update() {},
    };
  }

  const foliageAnimators = [];
  const bannerAnimators = [];
  const dustAnimators = [];
  const crystalTorchUnits = [];

  /* ==========================================================================
   * 1. 扫描 built.group，可逆隐藏低模占位物：
   *    - 6 座魔导壁炬的 18 个硬圆锥火焰（替换为柔光魔晶焰芯 + GLSL 流焰，同步连锁引燃状态！）
   *    - 84 簇低模十二面体占位苔藓（替换为高精冷青湿苔叶簇）
   *    - 4 块平坦单色圆积水（替换为有机高反光 H.createWetPuddleMirror）
   *    - 2 块前景粗糙十二面体暗岩（替换为对称滴水哥特石拱框）
   * ========================================================================== */
  const torchGroupsFound = [];
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj) return;
      // 探测 6 座壁炬容器 Group（仅匹配加色火焰锥，避免误计入壁挂锻铁背板锥饰；支持 userData.isSecretTorch 标记）
      if (obj.isGroup && Array.isArray(obj.children) && obj.children.length >= 5) {
        let pLight = null;
        const cones = [];
        for (let i = 0; i < obj.children.length; i++) {
          const ch = obj.children[i];
          if (ch.isPointLight) pLight = ch;
          if (
            ch.isMesh &&
            ch.geometry &&
            ch.geometry.type === 'ConeGeometry' &&
            ch.material &&
            ch.material.blending === THREE.AdditiveBlending
          ) {
            const r = ch.geometry.parameters && ch.geometry.parameters.radius;
            if (r && r >= 0.07 && r <= 0.25) cones.push(ch);
          }
        }
        if (cones.length === 3 && ((obj.userData && obj.userData.isSecretTorch) || pLight)) {
          obj.getWorldPosition(tmpW);
          if (Math.abs(tmpW.z) > 2.0 && Math.abs(tmpW.x) > 2.5 && Math.abs(tmpW.x) < 15.0) {
            torchGroupsFound.push({ grp: obj, light: pLight, cones, wx: tmpW.x, wz: tmpW.z });
          }
        }
      }

      if (!obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // 低模 84 簇十二面体苔藓 InstancedMesh
      if (obj.isInstancedMesh && gType === 'DodecahedronGeometry' && Math.abs((p.radius || 0) - 0.11) < 0.02) {
        hideTemporarily(obj);
        return;
      }

      // 前景两侧粗糙十二面体暗岩 (x = ±15.8, z = 4.4)
      if (gType === 'DodecahedronGeometry' && Math.abs((p.radius || 0) - 1.15) < 0.1 && tmpW.z > 3.8) {
        hideTemporarily(obj);
        return;
      }

      // 4 块平坦简陋圆盘积水 (CircleGeometry r=1, y=0.015)
      if (gType === 'CircleGeometry' && Math.abs((p.radius || 0) - 1.0) < 0.05 && Math.abs(tmpW.y - 0.015) < 0.01) {
        hideTemporarily(obj);
      }
    });
  }

  /* ==========================================================================
   * 2. R2 轻盈前景哥特框景（严留中央通行与 hero/near/props/far 构图零压迫！）
   *    - 左侧主前景拱外移至 x = -12.85, z = 4.55（彻底解放 hero 机位中央与石碑/水晶灯视野！）
   *    - 废除纸片垂藤、生硬透明冰锥、花菜白雪团与陆地滴水白环，全面升级 3D 立体冷霜垂藤
   * ========================================================================== */
  const fgZ = Math.max((walkBounds.maxZ || 2.6) + 1.95, 4.55);

  function addForegroundStoneArchWing(x, z, rotY, opts = {}) {
    const {
      width = 2.45,
      height = 7.0,
      frameWidth = 0.34,
      depth = 0.44,
      seed = 11,
    } = opts;

    const wing = new THREE.Group();
    wing.position.set(x, -0.18, z);
    wing.rotation.y = rotY;

    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.58,
      color: 0x3b4f6e,
      accentColor: 0xdfc178,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    // R3 P0-2b：升级前景哥特拱门框为高细节暗青灰哥特石材 PBR（roughness 0.85, metalness 0.06，彻底告别塑料裸块）
    applyGothicStonePbrToArch(arch, 0.72, 0.72);
    wing.add(arch);

    // 深入地下/暗河的实心石墩基座（零悬空、严控尺度不过大）
    const spanW = width + frameWidth * 2 + 0.36;
    const pier = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 1.45, depth + 0.42)),
      darkMasonryMat
    );
    pier.position.set(0, -0.70, 0);
    const pierCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.12, 0.16, depth + 0.52)),
      trimSlateMat
    );
    pierCap.position.set(0, 0.05, 0);
    wing.add(pier, pierCap);

    // R4 P0-3：彻底移除拱洞内悬垂纸片藤蔓，保持前景哥特石拱清晰干练的建筑剪影

    group.add(wing);
  }

  // 主画面左右极外缘前景哥特框景（左侧外移至 -12.85 彻底避免前景黑柱压死 hero 构图！）
  addForegroundStoneArchWing(-12.85, fgZ, 0.36, { width: 2.45, height: 7.1, seed: 21 });
  addForegroundStoneArchWing(9.65,   fgZ, -0.36, { width: 2.45, height: 7.1, seed: 37 });
  // 东西远端收边石拱（取代旧低模暗岩）
  addForegroundStoneArchWing(-17.8, fgZ + 0.05, 0.40, { width: 2.25, height: 6.5, seed: 53 });
  addForegroundStoneArchWing(17.8,  fgZ + 0.05, -0.40, { width: 2.25, height: 6.5, seed: 69 });

  /* ==========================================================================
   * 3. R3 中景暗河大拱洞、4 扇观河透窗石框、扶壁柱精修与石桥防滑修边
   * ========================================================================== */

  // 3a. 暗河洞口巨型哥特石洞主拱（x = 0.3, z = -3.88，高细节暗青灰哥特石材 PBR）
  const riverMouthArch = H.createExtrudedGothicArch(tracker, {
    width: 10.4,
    height: 11.2,
    frameWidth: 0.56,
    depth: 0.86,
    springRatio: 0.62,
    color: 0x3b5070,
    accentColor: 0xdfc178,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: false,
  });
  applyGothicStonePbrToArch(riverMouthArch, 0.55, 0.55);
  riverMouthArch.position.set(0.3, -0.25, -3.88);
  group.add(riverMouthArch);

  // 主拱双脚深入驳岸水线的实心基墩（杜绝低机位拱脚悬空）
  const mouthFootingGeo = tracker.geo(new THREE.BoxGeometry(1.12, 1.85, 1.18));
  [-5.18, 5.78].forEach((fx) => {
    const mf = new THREE.Mesh(mouthFootingGeo, darkMasonryMat);
    mf.position.set(fx, -1.12, -3.88);
    group.add(mf);
  });
  // R4 P0-3：彻底移除大拱洞内凌空垂藤，杜绝拱洞内缘任何断枝浮空碎片

  // 3b. 后壁 4 扇观河透景哥特拱窗外框（高细节暗青灰哥特石材 PBR，精准贴合 far.js 开孔，消除塑料拱框）
  const windowArchSpecs = [
    { x: -15.75, y: 1.50, w: 2.38, h: 4.30 },
    { x: -6.75,  y: 1.30, w: 2.38, h: 4.62 },
    { x: 6.75,   y: 1.30, w: 2.38, h: 4.62 },
    { x: 15.75,  y: 1.50, w: 2.38, h: 4.30 },
  ];
  for (let i = 0; i < windowArchSpecs.length; i++) {
    const wa = windowArchSpecs[i];
    const wArch = H.createExtrudedGothicArch(tracker, {
      width: wa.w,
      height: wa.h,
      frameWidth: 0.24,
      depth: 0.34,
      springRatio: 0.66,
      color: 0x334563,
      accentColor: 0xc9a659,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    applyGothicStonePbrToArch(wArch, 0.85, 0.85);
    wArch.position.set(wa.x, wa.y, -3.14);
    group.add(wArch);
  }

  // 3c. 后壁 8 根扶壁柱 PBR 浮雕线脚、湿润柱础、中段雕刻石箍与古青铜束环（彻底打破素面方柱塑料感）
  const pilasterXs = [-18.0, -13.5, -9.0, -4.5, 4.5, 9.0, 13.5, 18.0];
  const flutingGeo = tracker.geo(new THREE.BoxGeometry(0.16, 5.15, 0.22));
  const collarBandGeo = tracker.geo(new THREE.BoxGeometry(1.06, 0.10, 1.08));
  const midStoneRingGeo = tracker.geo(new THREE.BoxGeometry(1.04, 0.16, 1.06));
  const baseWaterlineGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.24, 1.20));
  for (let i = 0; i < pilasterXs.length; i++) {
    const px = pilasterXs[i];
    for (const side of [-0.36, 0.36]) {
      const flute = new THREE.Mesh(flutingGeo, wetSlateMat);
      flute.position.set(px + side, 2.82, -2.70);
      group.add(flute);
    }
    const baseRim = new THREE.Mesh(baseWaterlineGeo, darkMasonryMat);
    baseRim.position.set(px, 0.12, -3.02);
    const midStoneBandA = new THREE.Mesh(midStoneRingGeo, trimSlateMat);
    midStoneBandA.position.set(px, 1.85, -3.02);
    const midStoneBandB = new THREE.Mesh(midStoneRingGeo, trimSlateMat);
    midStoneBandB.position.set(px, 3.68, -3.02);
    const bronzeBand = new THREE.Mesh(collarBandGeo, bronzeMat);
    bronzeBand.position.set(px, 5.26, -3.02);
    group.add(baseRim, midStoneBandA, midStoneBandB, bronzeBand);
  }

  // 3c-2. R4 P0-3：仅保留严格紧贴实体石面的 5 株连续 3D 缠绕冰霜藤蔓（石面法向偏移严格 <= 0.014m <= 0.018m！）
  // 已彻底清除：中央拱窗洞内悬空藤、左上蓝旗边缘藤、以及石碑与右方柱黑缝间的全部浮空断枝与硬边剪纸片！
  const surfaceVineSpecs = [
    // (1) 石碑哥特石框左外拱面（微内收至 x ∈ [-11.98, -11.56] 严格远离左侧 14 槽雪瓷石柱，绝不擦碰柱面！）
    {
      pts: [
        [-11.56, 4.24, -2.596],
        [-11.82, 4.02, -2.596],
        [-11.98, 3.66, -2.596],
        [-11.99, 3.12, -2.596],
        [-11.98, 2.48, -2.596],
        [-12.00, 1.92, -2.596],
      ],
      outNormal: [0, 0, 1],
      stemRadius: 0.014,
      leafCount: 22,
      leafScale: 0.86,
      seed: 911,
    },
    // (2) 石碑哥特石框右外拱面（微内收至 x ∈ [-10.60, -10.16] 严格对称贴紧实体石框，绝不擦碰右侧 14 槽雪瓷石柱！）
    {
      pts: [
        [-10.60, 4.22, -2.596],
        [-10.34, 4.00, -2.596],
        [-10.18, 3.64, -2.596],
        [-10.17, 3.10, -2.596],
        [-10.18, 2.46, -2.596],
        [-10.16, 2.02, -2.596],
      ],
      outNormal: [0, 0, 1],
      stemRadius: 0.014,
      leafCount: 20,
      leafScale: 0.84,
      seed: 917,
    },
    // (3) 主方柱 x=-9.0 实体前表面中央（方柱实体前表面 x ∈ [-9.26, -8.74], z=-2.64 -> 藤干 z=-2.626，偏移 +0.014m，下端收止于中石箍 y=3.78 上方，彻底远离左侧黑缝！）
    {
      pts: [
        [-9.14, 5.06, -2.626],
        [-9.06, 4.74, -2.626],
        [-9.12, 4.38, -2.626],
        [-9.04, 4.04, -2.626],
        [-9.08, 3.80, -2.626],
      ],
      outNormal: [0, 0, 1],
      stemRadius: 0.014,
      leafCount: 16,
      leafScale: 0.86,
      seed: 929,
    },
    // (4) 西岸河口主柱 x=-4.5 实体东侧面（柱体东侧实体面 x=-4.08 -> 藤干 x=-4.066，偏移 +0.014m，完全避让前景蓝旗！）
    {
      pts: [
        [-4.066, 4.98, -2.96],
        [-4.066, 4.38, -2.90],
        [-4.066, 3.74, -2.98],
        [-4.066, 3.08, -2.92],
        [-4.066, 2.38, -2.96],
      ],
      outNormal: [1, 0, 0],
      stemRadius: 0.015,
      leafCount: 20,
      leafScale: 0.90,
      seed: 937,
    },
    // (5) 东岸河口主柱 x=+4.5 实体西侧面（柱体西侧实体面 x=+4.08 -> 藤干 x=+4.066，对称贴面！）
    {
      pts: [
        [4.066, 4.98, -2.96],
        [4.066, 4.40, -2.90],
        [4.066, 3.78, -2.98],
        [4.066, 3.12, -2.92],
        [4.066, 2.44, -2.96],
      ],
      outNormal: [-1, 0, 0],
      stemRadius: 0.015,
      leafCount: 20,
      leafScale: 0.90,
      seed: 941,
    },
  ];
  for (let i = 0; i < surfaceVineSpecs.length; i++) {
    const sv = buildSurfaceClingingFrostVine(surfaceVineSpecs[i].pts, surfaceVineSpecs[i]);
    group.add(sv.group);
    foliageAnimators.push(sv);
  }

  // 3d. 石拱小桥南北两侧防滑条石压顶 + 东西石板通道防滑条石修边与排水格栅（InstancedMesh 合批）
  const trimStripGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.055, 0.22));
  const grateGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.032, 0.24));
  const tmpO = new THREE.Object3D();

  const trimCoords = [];
  for (let x = -17.2; x <= -5.0; x += 0.95) {
    trimCoords.push([x, -2.38], [x, 2.74]);
  }
  for (let x = 5.6; x <= 17.2; x += 0.95) {
    trimCoords.push([x, -2.38], [x, 2.74]);
  }
  const trimInst = new THREE.InstancedMesh(trimStripGeo, trimSlateMat, trimCoords.length);
  for (let i = 0; i < trimCoords.length; i++) {
    tmpO.position.set(trimCoords[i][0], 0.025, trimCoords[i][1]);
    tmpO.rotation.set(0, 0, 0);
    tmpO.scale.set(1, 1, 1);
    tmpO.updateMatrix();
    trimInst.setMatrixAt(i, tmpO.matrix);
  }
  trimInst.instanceMatrix.needsUpdate = true;
  group.add(trimInst);

  // 排水铁格栅严格收于步道内缘（z = -2.14 / +2.50，完整避开北路缘石 [-2.68,-2.42]、南路缘石 [+2.82,+3.08] 与防滑条石，且 y = 0.016 贴地）
  const grateXs = [-14.8, -11.2, -8.35, 7.8, 11.55, 14.8];
  const grateInst = new THREE.InstancedMesh(grateGeo, ironGrateMat, grateXs.length * 2);
  let gi = 0;
  for (let i = 0; i < grateXs.length; i++) {
    for (const gz of [-2.14, 2.50]) {
      tmpO.position.set(grateXs[i], 0.016, gz);
      tmpO.rotation.set(0, 0, 0);
      tmpO.scale.set(1, 1, 1);
      tmpO.updateMatrix();
      grateInst.setMatrixAt(gi++, tmpO.matrix);
    }
  }
  grateInst.instanceMatrix.needsUpdate = true;
  group.add(grateInst);

  /* ==========================================================================
   * 4. 可逆替换 6 座壁炬粗糙圆锥硬火焰 → 雕面魔晶冰焰芯 + 柔光 GLSL 冰焰光幕
   *    自动读取原壁炬 PointLight 强度，100% 同步「极光蓝廊」连锁引燃动画！
   * ========================================================================== */
  const flameCrystalGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
  const runeRingGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.012, 6, 20));
  const softFlamePlaneGeo = tracker.geo(new THREE.PlaneGeometry(0.76, 1.18));

  for (let i = 0; i < torchGroupsFound.length; i++) {
    const tf = torchGroupsFound[i];
    for (let c = 0; c < tf.cones.length; c++) {
      hideTemporarily(tf.cones[c]);
    }

    const isBridgeSide = Math.abs(tf.wx) < 4.0;
    const fz = isBridgeSide ? 0 : 0.22;
    const flameY = (tf.grp && tf.grp.userData && typeof tf.grp.userData.flameBaseY === 'number')
      ? tf.grp.userData.flameBaseY
      : 2.86;

    const unit = new THREE.Group();
    unit.position.set(tf.wx, flameY, tf.wz + fz);

    // 多面冰晶芯（中央自发光晶核，严控强度防过曝）
    const coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff7ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.05,
      roughness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.92,
    }));
    const coreCrystal = new THREE.Mesh(flameCrystalGeo, coreMat);
    coreCrystal.scale.set(0.85, 1.55, 0.85);
    coreCrystal.position.y = 0.14;

    // 旋转青铜微符文环
    const ring = new THREE.Mesh(runeRingGeo, bronzeMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = 0.08;

    // 自定义 GLSL 柔光羽化流体魔焰光幕（双十字正交面，彻底消灭硬锥边！）
    const veilMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uLevel: { value: 0.25 },
        uPhase: { value: i * 1.37 },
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
        uniform float uLevel;
        uniform float uPhase;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv;
          float sway = sin(p.y * 5.2 - uTime * 4.4 + uPhase) * 0.08 * p.y;
          float dx = abs(p.x - 0.5 + sway);
          float taper = mix(0.32, 0.04, pow(p.y, 0.85));
          float body = smoothstep(taper, 0.0, dx) * smoothstep(0.0, 0.18, p.y) * smoothstep(1.0, 0.22, p.y);
          float flicker = 0.84 + 0.16 * sin(uTime * 8.2 + p.y * 6.0 + uPhase);
          vec3 col = mix(vec3(0.08, 0.56, 0.96), vec3(0.75, 0.97, 1.0), smoothstep(0.08, 0.55, body));
          float alpha = body * flicker * clamp(0.28 + uLevel * 0.72, 0.22, 0.96);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col * (0.9 + uLevel * 0.45), alpha);
        }
      `,
    }));
    const veilA = new THREE.Mesh(softFlamePlaneGeo, veilMat);
    veilA.position.y = 0.36;
    const veilB = new THREE.Mesh(softFlamePlaneGeo, veilMat);
    veilB.position.y = 0.36;
    veilB.rotation.y = Math.PI * 0.5;

    unit.add(coreCrystal, ring, veilA, veilB);
    group.add(unit);

    crystalTorchUnits.push({
      grp: tf.grp,
      light: tf.light,
      coreCrystal,
      coreMat,
      ring,
      veilA,
      veilB,
      veilMat,
      phase: i * 1.37,
    });
  }

  /* ==========================================================================
   * 5. 替换低模十二面体苔藓 → 远离桥头灯座的驳岸深处冷青暗苔 + 3D 立体驳岸垂藤
   *    （彻底移除穿透右侧桥头灯 (-4.82,-1.78) 与东地灯底座的低模白雪团 frostBloom！）
   * ========================================================================== */
  const mossSpots = [
    { x: -4.42, y: -0.62, z: -3.55, w: 1.15, h: 0.56, style: 'ivy', seed: 305 },
    { x:  5.02, y: -0.62, z: -3.55, w: 1.15, h: 0.56, style: 'ivy', seed: 306 },
  ];
  for (let i = 0; i < mossSpots.length; i++) {
    const ms = mossSpots[i];
    const clump = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: ms.style,
      width: ms.w,
      height: ms.h,
      depth: 0.62,
      layers: 4,
      color: 0x356d78,
      swayAmp: 0.022,
      seed: ms.seed,
      withShadow: false,
    });
    clump.position.set(ms.x, ms.y, ms.z);
    group.add(clump);
    foliageAnimators.push(clump);
  }

  // 暗河驳岸两侧贴壁 3D 渐变冰藤（根部精准起于石岸帽底缝 y=-0.03 顺驳岸立面垂挂，零穿石岸帽、精准避离西岸木栈桥 z ∈ [-5.02,-2.82]）
  [
    { x: -4.29, y: -0.03, z: -2.20, seed: 321 },
    { x: -4.29, y: -0.03, z:  2.55, seed: 322 },
    { x:  4.89, y: -0.03, z: -2.45, seed: 323 },
    { x:  4.89, y: -0.03, z:  2.55, seed: 324 },
  ].forEach((vr) => {
    const v3d = build3DFrostVine({
      width: 0.95,
      height: 0.94,
      strands: 3,
      seed: vr.seed,
    });
    v3d.group.position.set(vr.x, vr.y, vr.z);
    v3d.group.rotation.y = vr.x < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    group.add(v3d.group);
    foliageAnimators.push(v3d);
  });

  /* ==========================================================================
   * 6. R4 精准贴实接触阴影（彻底移除 4 处陆地湿洼贴片及其 16 个硬边穿靴白圆环 + 消除前景石砖无来源黑椭圆暗斑）
   * ========================================================================== */
  function addShadow(x, z, w, d, opacity = 0.42, shape = 'rect', y = 0.008) {
    const sh = H.createContactShadowDecal(tracker, {
      w, d, opacity, y, shape, color: 0x060c18,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // 8 根后壁扶壁柱脚（紧贴柱基）
  for (let i = 0; i < pilasterXs.length; i++) {
    addShadow(pilasterXs[i], -2.96, 1.38, 1.24, 0.44, 'rect');
  }
  // 初代公爵密文碑底座 (-11.08, -2.86) & 应急逃生补给箱区（同步东移至 10.68, -2.24 避离 9.0 柱）
  addShadow(-11.08, -2.86, 2.98, 0.98, 0.46, 'rect');
  addShadow(10.58,  -2.24, 2.15, 1.40, 0.46, 'rect');
  // 桥头 4 座冷青石桥头柱脚阴影（收紧贴合桥墩脚，绝不外溢成黑斑）
  [[-4.22, -1.41], [-4.22, 1.81], [4.82, -1.41], [4.82, 1.81]].forEach(([bx, bz]) => {
    addShadow(bx, bz, 0.72, 0.72, 0.40, 'rect');
  });
  // 左右双出口石门框柱脚
  [[-18.3, -1.45], [-18.3, 1.85], [18.3, -1.65], [18.3, 2.05]].forEach(([ex, ez]) => {
    addShadow(ex, ez, 1.22, 1.22, 0.44, 'rect');
  });
  // 东侧逃生铁栅漏入的克制冷白风雪微光地映（零 PointLight）
  if (glowDiscShared) {
    const snowPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscShared,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const snowPool = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.8, 3.6)), snowPoolMat);
    snowPool.rotation.x = -Math.PI * 0.5;
    snowPool.position.set(15.6, 0.012, 0.2);
    group.add(snowPool);
  }

  /* ==========================================================================
   * 7. R6 褪色皇家蓝维斯特利亚雪花纹章垂幔（外侧 0/3 号居中挂于 ±13.5 壁柱前脸 z=-2.38，1/2 号前移至 z=-2.36，彻底清零穿柱与摆动穿墙！）
   * ========================================================================== */
  const bannerSpecs = [
    { x: -13.50, y: 5.36, z: -2.38, wallZ: -2.64, armHalfSpan: 0.24, w: 0.78, h: 1.56, emblem: 'snowflake' },
    { x: -4.50,  y: 4.92, z: -2.36, wallZ: -2.64, armHalfSpan: 0.26, w: 0.84, h: 2.52, emblem: 'snowflake' },
    { x: 4.50,   y: 4.92, z: -2.36, wallZ: -2.64, armHalfSpan: 0.26, w: 0.84, h: 2.52, emblem: 'snowflake' },
    { x: 13.50,  y: 5.36, z: -2.38, wallZ: -2.64, armHalfSpan: 0.24, w: 0.78, h: 1.56, emblem: 'snowflake' },
  ];
  const bannerPlateGeo = tracker.geo(new THREE.BoxGeometry(0.085, 0.24, 0.06));
  const bannerRingGeo = tracker.geo(new THREE.TorusGeometry(0.042, 0.010, 6, 12));
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: '#1f4592',
      accentColor: '#dfc178',
      emblem: bs.emblem,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    banner.position.set(bs.x, bs.y, bs.z);
    group.add(banner);
    bannerAnimators.push({ banner, phase: i * 1.4 });

    // 双支锻铁壁挂托架（背板铆入后墙/扶壁柱 4cm，水平挑臂与 45° 斜撑实心托抱挂旗横杆，彻底零浮空）
    const rodY = bs.y + 0.03;
    const armBackZ = bs.wallZ - 0.04;
    const armFrontZ = bs.z + 0.03;
    const armLen = Math.max(0.14, armFrontZ - armBackZ);
    const armGeo = tracker.geo(new THREE.BoxGeometry(0.042, 0.042, armLen));
    const braceDz = Math.max(0.08, (bs.z - 0.01) - (bs.wallZ + 0.01));
    const braceDy = 0.11;
    const braceLen = Math.hypot(braceDz, braceDy);
    const braceGeo = tracker.geo(new THREE.BoxGeometry(0.028, 0.028, braceLen));
    const bracePitch = -Math.atan2(braceDy, braceDz);

    for (const side of [-1, 1]) {
      const bx = bs.x + side * bs.armHalfSpan;
      const plate = new THREE.Mesh(bannerPlateGeo, ironGrateMat);
      plate.position.set(bx, rodY - 0.04, bs.wallZ - 0.01);
      const arm = new THREE.Mesh(armGeo, ironGrateMat);
      arm.position.set(bx, rodY, (armBackZ + armFrontZ) * 0.5);
      const brace = new THREE.Mesh(braceGeo, ironGrateMat);
      brace.position.set(bx, rodY - braceDy * 0.5, bs.wallZ + 0.01 + braceDz * 0.5);
      brace.rotation.x = bracePitch;
      const ring = new THREE.Mesh(bannerRingGeo, bronzeMat);
      ring.rotation.y = Math.PI * 0.5;
      ring.position.set(bx, rodY, bs.z);
      group.add(plate, arm, brace, ring);
    }
  }

  /* ==========================================================================
   * 8. R7 秘道中景细腻冰蓝微尘（缩小光尘尺寸至 9.5，保持画面洁净通透）
   * ========================================================================== */
  const densityScale = isSoftware ? 0.65 : 1.0;
  const nearDustSpecs = [
    { x: 0.3,   y: 2.4, z: -0.4, w: 8.6, h: 4.6, d: 4.2, colors: [0x7dd3fc, 0xbae6fd, 0x38bdf8], count: 34, seed: 701 },
    { x: -10.2, y: 2.3, z: -0.9, w: 6.4, h: 4.0, d: 3.4, colors: [0x7dd3fc, 0xfde68a, 0xbae6fd], count: 24, seed: 707 },
    { x: 14.8,  y: 2.6, z: 0.1,  w: 6.2, h: 4.2, d: 3.6, colors: [0xe0f2fe, 0xbae6fd, 0x93c5fd], count: 28, seed: 719 },
  ];
  for (let i = 0; i < nearDustSpecs.length; i++) {
    const ds = nearDustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(ds.count * densityScale),
      width: ds.w,
      height: ds.h,
      depth: ds.d,
      colors: ds.colors,
      size: 9.5,
      opacity: 0.36,
      speed: 0.22,
      seed: ds.seed,
    });
    dm.position.set(ds.x, ds.y, ds.z);
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 9. 动态更新循环 update(dt, elapsed, env) 与无损释放 dispose()
   * ========================================================================== */
  const EMPTY_ENV = Object.freeze({});

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const e = env || EMPTY_ENV;
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.26;

    // 1. 6 座壁炬柔光魔晶焰芯与 GLSL 冰焰光幕联动原场景连锁引燃状态（优先读取 userData.torchLevel）
    let auroraSum = 0;
    for (let i = 0; i < crystalTorchUnits.length; i++) {
      const cu = crystalTorchUnits[i];
      const rawLv = (cu.grp && cu.grp.userData && typeof cu.grp.userData.torchLevel === 'number')
        ? cu.grp.userData.torchLevel
        : (((cu.light && cu.light.intensity) || 0.45) / 3.4);
      const lightLv = THREE.MathUtils.clamp(rawLv, 0.12, 1.45);
      auroraSum += lightLv;
      const pulse = 0.92 + 0.08 * Math.sin(elapsed * 5.8 + cu.phase);
      cu.coreCrystal.rotation.y = elapsed * (0.9 + lightLv * 1.4) + cu.phase;
      cu.coreCrystal.position.y = 0.14 + Math.sin(elapsed * 2.8 + cu.phase) * 0.035;
      cu.coreMat.emissiveIntensity = Math.min(1.25, (0.58 + lightLv * 0.58) * pulse);
      cu.ring.rotation.z = elapsed * (0.55 + lightLv * 0.95) * (i % 2 === 0 ? 1 : -1);
      const flameScaleY = 0.52 + lightLv * 0.65;
      cu.veilA.scale.set(0.72 + lightLv * 0.34, flameScaleY, 1);
      cu.veilB.scale.set(0.72 + lightLv * 0.34, flameScaleY, 1);
      cu.veilMat.uniforms.uTime.value = elapsed;
      cu.veilMat.uniforms.uLevel.value = lightLv;
    }
    const avgAurora = crystalTorchUnits.length ? THREE.MathUtils.clamp((auroraSum / crystalTorchUnits.length - 0.3) * 1.1, 0, 1) : 0;

    // 2. 垂藤冰霜小蕾微光共振
    frostBudMat.emissiveIntensity = 0.26 + 0.10 * Math.sin(elapsed * 1.9) + avgAurora * 0.28;

    // 3. 立体 3D 冰霜垂藤与驳岸湿苔微摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, e);
    }

    // 4. 褪色皇家蓝古垂幔随地下气流微摆
    const draftStrength = 0.35 + wind * 0.95 + avgAurora * 0.22;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, draftStrength);
    }

    // 5. 秘道细腻微光尘
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, e);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    foliageAnimators.length = 0;
    bannerAnimators.length = 0;
    dustAnimators.length = 0;
    crystalTorchUnits.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
