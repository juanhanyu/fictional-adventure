/**
 * js/world3d/layers/ice_palace_mind/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 意识空间 · 冰晶宫殿 (ice_palace_mind) — 远景精修层（Far Layer）
 *
 * 设计铁律：
 *   1. 严格零 import 语句，所有 Three.js / Helper / 贴图能力由 (THREE, ctx, built) 注入
 *   2. 绝对保护原场景「七座山冰峰与镜像」「三层流动极光幕」「7 枚记忆晶棱」「12 根哥特冰柱廊」
 *      —— 零误藏任何基底网格，全景弧幕安置于远景深处与极光柔光叠加
 *   3. 统一雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青极光 (#93c5fd) · 淡金 (#e5c16b) 晶莹色域
 *   4. 零新增 THREE.PointLight、零每帧 GC、Canvas 操作具备无 DOM 兜底、全量 tracker.dispose()
 *
 * 1080p 视野校验（camera: height=5.0, dist=15.8, fov=38°, lookY=2.7）：
 *   - z = -60 处英雄视角可见顶界 y ≈ 19.6m；弧幕 height=32, y=11.2（纵跨 y ∈ [-4.8, +27.2]），
 *     画卷主峰/冰晶殿堂主体区（贴图 22%–78%）精准落于 y ∈ [2.2m, 20.1m]，于 1080p 英雄视角
 *     柱廊空隙及七座山外翼壮阔露头，上沿通透融入星空穹顶不裁切不糊死。
 *   - 穹顶主星环落位 (0.2, 13.4, -35.5)，前倾 0.22rad 使前弧优雅掠过 y ≈ 9.2..14.8m 上框，
 *     避让后排柱廊 (z=-12.8) 与 7 枚记忆晶棱 (y=5.3..7.1)，英雄与远景机位双可见。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 程序化高清「穹顶极光星轨符文环带」贴图（雪瓷冰白 × 冰青极光 × 淡金星刻，通透清冽） */
function createAuroraStarBandTexture(THREE, tracker) {
  const w = 1024;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  // 上下冰青与淡金双轨细边线
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.80)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 16); ctx.lineTo(w, 16);
  ctx.moveTo(0, h - 16); ctx.lineTo(w, h - 16);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(229, 193, 107, 0.62)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0, 25); ctx.lineTo(w, 25);
  ctx.moveTo(0, h - 25); ctx.lineTo(w, h - 25);
  ctx.stroke();

  // 84 等分极细星象刻度（7 的倍数，呼应七座山与七段记忆）
  for (let i = 0; i < 84; i++) {
    const x = (i / 84) * w;
    const isMajor = i % 12 === 0;
    const isMid = i % 4 === 0;
    const tickH = isMajor ? 18 : isMid ? 11 : 6;
    ctx.strokeStyle = isMajor
      ? 'rgba(229, 193, 107, 0.92)'
      : isMid
        ? 'rgba(147, 197, 253, 0.78)'
        : 'rgba(238, 246, 255, 0.48)';
    ctx.lineWidth = isMajor ? 2.2 : 1.1;
    ctx.beginPath();
    ctx.moveTo(x, 16); ctx.lineTo(x, 16 + tickH);
    ctx.moveTo(x, h - 16); ctx.lineTo(x, h - 16 - tickH);
    ctx.stroke();
  }

  // 7 组「七座山雪瓷星徽」与纤细星轨连弧
  const segCount = 7;
  const segW = w / segCount;
  const cy = h * 0.5;
  for (let i = 0; i < segCount; i++) {
    const cx = (i + 0.5) * segW;
    const isGold = i % 2 === 1;

    ctx.strokeStyle = isGold
      ? 'rgba(229, 193, 107, 0.92)'
      : 'rgba(147, 197, 253, 0.94)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 26);
    ctx.lineTo(cx + 16, cy);
    ctx.lineTo(cx, cy + 26);
    ctx.lineTo(cx - 16, cy);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(238, 246, 255, 0.96)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy); ctx.lineTo(cx + 26, cy);
    ctx.moveTo(cx, cy - 18); ctx.lineTo(cx, cy + 18);
    ctx.stroke();

    for (const off of [-42, 42]) {
      const gx = cx + off;
      ctx.fillStyle = isGold ? 'rgba(229, 193, 107, 0.84)' : 'rgba(147, 197, 253, 0.86)';
      ctx.beginPath();
      ctx.arc(gx, cy, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(238, 246, 255, 0.46)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(gx, cy, 8.2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 浅层地平线冰雾渐变带贴图（NormalBlending 柔雾，四边完全羽化为零，抹平 3D 深青冰湖与 2D 远景冰宫之间的硬切线） */
function createHorizonIceMistTexture(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  // 垂直柔和钟形冰雾带（底部贴冰面处柔和收敛，中下段最润泽，顶部平滑散入夜穹）
  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0.00, 'rgba(216, 238, 255, 0.00)');
  vGrad.addColorStop(0.28, 'rgba(196, 228, 252, 0.34)');
  vGrad.addColorStop(0.58, 'rgba(176, 218, 250, 0.88)');
  vGrad.addColorStop(0.82, 'rgba(156, 206, 246, 0.72)');
  vGrad.addColorStop(1.00, 'rgba(140, 194, 240, 0.00)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  // 叠加柔和水平冰雾云缕肌理
  for (let i = 0; i < 6; i++) {
    const bx = (0.14 + i * 0.145) * w;
    const by = (0.56 + (i % 2 === 0 ? -0.05 : 0.06)) * h;
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(w * 0.16, h * 0.28);
    const rg = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1.0);
    rg.addColorStop(0.0, 'rgba(232, 246, 255, 0.38)');
    rg.addColorStop(1.0, 'rgba(232, 246, 255, 0.0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 左右两侧羽化遮罩（destination-in 确保边缘 100% 透明无矩形边界）
  ctx.globalCompositeOperation = 'destination-in';
  const hMask = ctx.createLinearGradient(0, 0, w, 0);
  hMask.addColorStop(0.00, 'rgba(255,255,255,0)');
  hMask.addColorStop(0.14, 'rgba(255,255,255,1)');
  hMask.addColorStop(0.86, 'rgba(255,255,255,1)');
  hMask.addColorStop(1.00, 'rgba(255,255,255,0)');
  ctx.fillStyle = hMask;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建 3D 栏杆外沿「对称远景冰桥与透视冰柱列过渡」
 * 沿 z = -19.5 -> -36.5 逐层空气透视淡化，将 3D 哥特冰廊自然衔接至 2D 远景冰宫尖塔！
 */
function buildDistantIceBridgeColonnade(THREE, tracker) {
  const root = new THREE.Group();
  root.name = 'ice_palace_distant_bridge_transition';

  const depthTiers = [
    { z: -19.5, xs: [-12.6, -6.8, 7.2, 13.0], h: 8.4, r: 0.34, op: 0.60, col: 0xcbe8ff, em: 0x3b82f6, withSpanArch: true },
    { z: -28.0, xs: [-14.8, -8.4, 8.8, 15.2], h: 7.8, r: 0.28, op: 0.44, col: 0xd6eeff, em: 0x60a5fa, withSpanArch: true },
    { z: -36.5, xs: [-17.2, -10.2, 10.6, 17.6], h: 7.2, r: 0.23, op: 0.30, col: 0xdff3ff, em: 0x7dd3fc, withSpanArch: false },
  ];

  const tierMats = [];
  const goldHazeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8d49c,
    emissive: new THREE.Color(0x6b5628),
    emissiveIntensity: 0.16,
    metalness: 0.56,
    roughness: 0.30,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  }));

  for (let ti = 0; ti < depthTiers.length; ti++) {
    const tier = depthTiers[ti];
    const pMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: tier.col,
      emissive: new THREE.Color(tier.em),
      emissiveIntensity: 0.14,
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 0.9,
      transparent: true,
      opacity: tier.op,
      depthWrite: false,
    }));
    tierMats.push({ mat: pMat, baseOp: tier.op });

    const plinthGeo = tracker.geo(new THREE.CylinderGeometry(tier.r * 1.45, tier.r * 1.78, 0.55, 12));
    const shaftGeo = tracker.geo(new THREE.CylinderGeometry(tier.r * 0.78, tier.r, tier.h, 6));
    const capGeo = tracker.geo(new THREE.CylinderGeometry(tier.r * 1.48, tier.r * 0.92, 0.42, 12));
    const spireGeo = tracker.geo(new THREE.ConeGeometry(tier.r * 0.84, 1.85, 6));
    const ringGeo = tracker.geo(new THREE.TorusGeometry(tier.r * 1.18, 0.024, 6, 18));

    for (let xi = 0; xi < tier.xs.length; xi++) {
      const px = tier.xs[xi];
      const colG = new THREE.Group();
      colG.position.set(px, 0, tier.z);

      const plinth = new THREE.Mesh(plinthGeo, pMat);
      plinth.position.y = 0.275;
      const shaft = new THREE.Mesh(shaftGeo, pMat);
      shaft.position.y = 0.55 + tier.h * 0.5;
      const cap = new THREE.Mesh(capGeo, pMat);
      cap.position.y = 0.55 + tier.h + 0.21;
      const spire = new THREE.Mesh(spireGeo, pMat);
      spire.position.y = 0.55 + tier.h + 0.42 + 0.925;
      const neckRing = new THREE.Mesh(ringGeo, goldHazeMat);
      neckRing.rotation.x = Math.PI * 0.5;
      neckRing.position.y = 0.55 + tier.h;

      plinth.renderOrder = -4;
      shaft.renderOrder = -4;
      cap.renderOrder = -4;
      spire.renderOrder = -4;
      neckRing.renderOrder = -4;
      colG.add(plinth, shaft, cap, spire, neckRing);
      root.add(colG);
    }

    // 左右外翼连拱冰桥肋（衔接每对远景冰柱，中央主宫视线 100% 留空！）
    if (tier.withSpanArch) {
      const pairs = [
        [tier.xs[0], tier.xs[1]],
        [tier.xs[2], tier.xs[3]],
      ];
      const springY = 0.55 + tier.h * 0.72;
      for (let pi = 0; pi < pairs.length; pi++) {
        const [x0, x1] = pairs[pi];
        const mx = (x0 + x1) * 0.5;
        const apexY = springY + 1.55;
        const arcL = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(x0, springY, tier.z),
          new THREE.Vector3(THREE.MathUtils.lerp(x0, mx, 0.32), apexY - 0.15, tier.z),
          new THREE.Vector3(mx, apexY, tier.z)
        );
        const arcR = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(x1, springY, tier.z),
          new THREE.Vector3(THREE.MathUtils.lerp(x1, mx, 0.32), apexY - 0.15, tier.z),
          new THREE.Vector3(mx, apexY, tier.z)
        );
        const mL = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(arcL, 14, tier.r * 0.26, 6, false)), pMat);
        const mR = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(arcR, 14, tier.r * 0.26, 6, false)), pMat);
        mL.renderOrder = -4;
        mR.renderOrder = -4;
        root.add(mL, mR);
      }
    }
  }

  // 中央低矮弧形远景冰桥（z = -24.2，优雅横跨左右远景柱列之间，最高仅 y = 1.62m，零遮挡远景冰宫与极光！）
  const bridgeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8efff,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.16,
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  }));
  tierMats.push({ mat: bridgeMat, baseOp: 0.52 });

  const bridgeZ = -24.2;
  const deckCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-8.2, 0.55, bridgeZ),
    new THREE.Vector3(0.2, 1.68, bridgeZ),
    new THREE.Vector3(8.6, 0.55, bridgeZ)
  );
  const deckBeam = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(deckCurve, 32, 0.18, 8, false)), bridgeMat);
  deckBeam.scale.set(1, 0.55, 2.1);
  deckBeam.renderOrder = -4;
  const railCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-8.2, 1.05, bridgeZ + 0.26),
    new THREE.Vector3(0.2, 2.18, bridgeZ + 0.26),
    new THREE.Vector3(8.6, 1.05, bridgeZ + 0.26)
  );
  const railBeam = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(railCurve, 28, 0.042, 6, false)), goldHazeMat);
  railBeam.renderOrder = -4;
  root.add(deckBeam, railBeam);

  // 冰桥 3 孔弧形桥洞与 4 座纤雅桥墩
  const pierXs = [-7.8, -2.5, 2.9, 8.2];
  const pierGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.34, 1.42, 10));
  const pierCapGeo = tracker.geo(new THREE.OctahedronGeometry(0.18, 0));
  for (let i = 0; i < pierXs.length; i++) {
    const u = (pierXs[i] + 8.2) / 16.8;
    const pt = deckCurve.getPoint(Math.max(0, Math.min(1, u)));
    const pier = new THREE.Mesh(pierGeo, bridgeMat);
    pier.position.set(pierXs[i], pt.y * 0.5, bridgeZ);
    pier.scale.y = Math.max(0.45, pt.y / 1.42);
    pier.renderOrder = -4;
    const cap = new THREE.Mesh(pierCapGeo, goldHazeMat);
    cap.scale.set(0.75, 1.45, 0.75);
    cap.position.set(pierXs[i], pt.y + 0.52, bridgeZ + 0.24);
    cap.renderOrder = -4;
    root.add(pier, cap);
  }
  for (let i = 0; i < pierXs.length - 1; i++) {
    const xA = pierXs[i];
    const xB = pierXs[i + 1];
    const mx = (xA + xB) * 0.5;
    const uM = (mx + 8.2) / 16.8;
    const crownY = deckCurve.getPoint(Math.max(0, Math.min(1, uM))).y - 0.08;
    const archC = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(xA, 0.12, bridgeZ),
      new THREE.Vector3(mx, crownY + 0.34, bridgeZ),
      new THREE.Vector3(xB, 0.12, bridgeZ)
    );
    const archM = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(archC, 18, 0.085, 6, false)), bridgeMat);
    archM.renderOrder = -4;
    root.add(archM);
  }

  return { group: root, tierMats };
}

/** 柔和羽化「冰蓝极光飘雾带」贴图（雪瓷冰白 × 冰青极光，四边全透明无硬边） */
function createAuroraMistRibbonTexture(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const puffs = [
    [0.18, 0.56, 0.20, 0.34, 0.34, '186, 230, 253'],
    [0.38, 0.48, 0.28, 0.40, 0.46, '147, 197, 253'],
    [0.58, 0.50, 0.29, 0.42, 0.44, '238, 246, 255'],
    [0.78, 0.54, 0.22, 0.36, 0.36, '125, 211, 252'],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [bx, by, rx, ry, alpha, rgb] = puffs[i];
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const grad = ctx.createRadialGradient(0, 0, 0.04, 0, 0, 1.0);
    grad.addColorStop(0.0, `rgba(${rgb}, ${alpha})`);
    grad.addColorStop(0.52, `rgba(${rgb}, ${(alpha * 0.44).toFixed(3)})`);
    grad.addColorStop(1.0, `rgba(${rgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建穹顶巨型「极光冰晶星环」组件
 * 外环冰青极光轨 (#93c5fd) + 内环雪瓷淡金逆向轨 (#e5c16b) + 七峰刻度符文带 + 冰钻星点
 */
function buildAuroraIceStarRing(THREE, tracker, {
  outerRadius = 19.5,
  innerRadius = 15.2,
  innerOffsetY = 0.92,
  outerTube = 0.078,
  innerTube = 0.056,
  outerStarCount = 14,
  innerGemCount = 7,
  sparkCount = 44,
  withRuneBand = true,
  runeBandTex = null,
  glowTex = null,
  outerSpeed = 0.048,
  innerSpeed = -0.072,
  tiltX = 0.22,
} = {}) {
  const root = new THREE.Group();
  root.rotation.x = tiltX;

  const outerPivot = new THREE.Group();
  const innerPivot = new THREE.Group();
  innerPivot.position.y = innerOffsetY;
  root.add(outerPivot, innerPivot);

  const animatedMats = [];
  const regMat = (mat, baseOp, tone = 'cyan') => {
    animatedMats.push({ mat, baseOp, tone });
    return mat;
  };

  // --- 外层冰青极光星环组 ---
  const cyanMainMat = regMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.24, 'cyan');

  const iceFineMat = regMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.18, 'cyan');

  const outerMain = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius, outerTube, 10, 108)),
    cyanMainMat
  );
  outerMain.rotation.x = Math.PI * 0.5;
  outerMain.renderOrder = -2;

  const outerHaloOut = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius + 0.72, outerTube * 0.40, 8, 96)),
    iceFineMat
  );
  outerHaloOut.rotation.x = Math.PI * 0.5;
  outerHaloOut.renderOrder = -2;

  const outerHaloIn = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius - 0.64, outerTube * 0.36, 8, 92)),
    iceFineMat
  );
  outerHaloIn.rotation.x = Math.PI * 0.5;
  outerHaloIn.renderOrder = -2;

  outerPivot.add(outerMain, outerHaloOut, outerHaloIn);

  if (withRuneBand && runeBandTex) {
    const bandMat = regMat(tracker.mat(new THREE.MeshBasicMaterial({
      map: runeBandTex,
      color: 0xeef6ff,
      transparent: true,
      opacity: 0.20,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })), 0.20, 'cyan');
    const bandMesh = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(outerRadius - 1.45, outerRadius - 1.45, 0.96, 84, 1, true)),
      bandMat
    );
    bandMesh.position.y = innerOffsetY * 0.46;
    bandMesh.renderOrder = -2;
    outerPivot.add(bandMesh);
  }

  // 外环雪瓷冰晶菱星节点
  const starGeo = tracker.geo(new THREE.OctahedronGeometry(0.28, 0));
  const starWhiteMat = regMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.46, 'cyan');

  const starHaloMat = glowTex ? regMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.16, 'cyan') : null;

  const outerStars = [];
  for (let i = 0; i < outerStarCount; i++) {
    const angle = (i / outerStarCount) * Math.PI * 2;
    const isMajor = i % 2 === 0;
    const sx = Math.cos(angle) * outerRadius;
    const sz = Math.sin(angle) * outerRadius;

    const star = new THREE.Mesh(starGeo, isMajor ? starWhiteMat : cyanMainMat);
    const scaleBase = isMajor ? 1.22 : 0.78;
    star.scale.set(0.68 * scaleBase, 1.88 * scaleBase, 0.68 * scaleBase);
    star.position.set(sx, 0, sz);
    star.renderOrder = -2;
    outerPivot.add(star);
    outerStars.push({ mesh: star, phase: i * 0.83, scaleBase });

    if (starHaloMat) {
      const sp = new THREE.Sprite(starHaloMat);
      sp.position.set(sx, 0, sz);
      const spSize = isMajor ? 2.95 : 1.85;
      sp.scale.set(spSize, spSize, 1);
      sp.renderOrder = -2;
      outerPivot.add(sp);
    }
  }

  // --- 内层淡香槟金 + 皇家蓝辉逆向星环组 ---
  const goldMainMat = regMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf3dca0,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.26, 'gold');

  const royalFineMat = regMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.20,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.20, 'royal');

  const innerMain = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(innerRadius, innerTube, 10, 92)),
    goldMainMat
  );
  innerMain.rotation.x = Math.PI * 0.5;
  innerMain.renderOrder = -2;

  const innerSub = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(innerRadius - 0.58, innerTube * 0.44, 8, 80)),
    royalFineMat
  );
  innerSub.rotation.x = Math.PI * 0.5;
  innerSub.renderOrder = -2;
  innerPivot.add(innerMain, innerSub);

  // 7 段淡金星象弧段（对应七座山峰与七枚记忆晶棱）
  const arcGeo = tracker.geo(new THREE.TorusGeometry(innerRadius + 0.60, innerTube * 0.44, 8, 18, Math.PI * 0.17));
  for (let a = 0; a < 7; a++) {
    const arc = new THREE.Mesh(arcGeo, goldMainMat);
    arc.rotation.x = Math.PI * 0.5;
    arc.rotation.z = (a / 7) * Math.PI * 2;
    arc.renderOrder = -2;
    innerPivot.add(arc);
  }

  // 内环 7 枚淡金/冰青星钻节点
  const gemGeo = tracker.geo(new THREE.OctahedronGeometry(0.22, 0));
  const gemHaloMat = glowTex ? regMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xf3dca0,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.16, 'gold') : null;

  for (let i = 0; i < innerGemCount; i++) {
    const angle = (i / innerGemCount) * Math.PI * 2 + Math.PI / innerGemCount;
    const gx = Math.cos(angle) * innerRadius;
    const gz = Math.sin(angle) * innerRadius;
    const gem = new THREE.Mesh(gemGeo, i % 2 === 0 ? goldMainMat : royalFineMat);
    gem.scale.set(0.84, 1.58, 0.84);
    gem.position.set(gx, 0, gz);
    gem.renderOrder = -2;
    innerPivot.add(gem);

    if (gemHaloMat) {
      const sp = new THREE.Sprite(gemHaloMat);
      sp.position.set(gx, 0, gz);
      sp.scale.set(2.2, 2.2, 1);
      sp.renderOrder = -2;
      innerPivot.add(sp);
    }
  }

  // 双轨流转星芒微粒点阵
  const pPos = new Float32Array(sparkCount * 3);
  const pCol = new Float32Array(sparkCount * 3);
  const cPorcelain = new THREE.Color(0xeef6ff);
  const cIce = new THREE.Color(0x93c5fd);
  const cCyan = new THREE.Color(0x7dd3fc);
  const cGold = new THREE.Color(0xf3dca0);

  for (let i = 0; i < sparkCount; i++) {
    const onInner = i % 3 === 0;
    const rad = onInner
      ? innerRadius + ((i % 5) - 2) * 0.26
      : outerRadius + ((i % 7) - 3) * 0.24;
    const ang = (i / sparkCount) * Math.PI * 2 + (onInner ? 0.37 : 0);
    pPos[i * 3] = Math.cos(ang) * rad;
    pPos[i * 3 + 1] = (onInner ? innerOffsetY : 0) + Math.sin(i * 2.1) * 0.38;
    pPos[i * 3 + 2] = Math.sin(ang) * rad;
    const pick = onInner
      ? (i % 6 === 0 ? cGold : cPorcelain)
      : (i % 2 === 0 ? cIce : cCyan);
    pCol[i * 3] = pick.r;
    pCol[i * 3 + 1] = pick.g;
    pCol[i * 3 + 2] = pick.b;
  }

  const sparkGeo = tracker.geo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const sparkMat = regMat(tracker.mat(new THREE.PointsMaterial({
    size: 0.62,
    ...(glowTex ? { map: glowTex } : {}),
    vertexColors: true,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
    fog: false,
  })), 0.42, 'cyan');
  const sparkPts = new THREE.Points(sparkGeo, sparkMat);
  sparkPts.renderOrder = -2;
  outerPivot.add(sparkPts);

  function update(elapsed, env = {}) {
    const sunF = env.sunFactor ?? 0.25;
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor ?? 0.75;
    const fog = env.fogDensity ?? 0;
    const flash = env.lightningFlash ?? 0;

    outerPivot.rotation.y = elapsed * outerSpeed;
    innerPivot.rotation.y = elapsed * innerSpeed;
    root.rotation.z = Math.sin(elapsed * 0.19) * 0.020;
    root.rotation.x = tiltX + Math.cos(elapsed * 0.16) * 0.016;

    const diurnal = 0.68 + sunF * 0.06 + duskF * 0.12 + nightF * 0.22;
    const fogAtten = Math.max(0.48, 1.0 - fog * 0.34);
    const pulse = 0.90 + 0.10 * Math.sin(elapsed * 1.25);
    const lum = Math.min(1.08, diurnal * fogAtten * pulse + flash * 0.28);

    for (let i = 0; i < animatedMats.length; i++) {
      const entry = animatedMats[i];
      const toneBoost = entry.tone === 'gold'
        ? (1.0 + duskF * 0.16 + nightF * 0.06)
        : entry.tone === 'royal'
          ? (1.0 + nightF * 0.10)
          : 1.0;
      entry.mat.opacity = Math.min(0.54, entry.baseOp * lum * toneBoost);
    }

    for (let i = 0; i < outerStars.length; i++) {
      const s = outerStars[i];
      const tw = 0.88 + 0.16 * Math.sin(elapsed * 2.0 + s.phase);
      s.mesh.rotation.y = elapsed * 0.75 + s.phase;
      s.mesh.scale.set(0.68 * s.scaleBase * tw, 1.88 * s.scaleBase * tw, 0.68 * s.scaleBase * tw);
    }
  }

  return { group: root, update };
}

/* ============================================================================
 * 远景增强主入口 enhanceFar(THREE, ctx, built)
 * ============================================================================ */
export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ice_palace_mind_far_layer';

  // --------------------------------------------------------------------------
  // 1. 远景无垠蓝白极光冰晶宫殿全景弧幕（严格保护七座山、三层极光幕与 12 柱廊）
  //    width=116, height=32, curveRadius=72, pos=(0, 11.2, -60.0), renderOrder=-8
  //    在 1080p 英雄视角（z=-60 可见顶界 y≈19.6m）及柱廊空隙壮阔露头、层次通透不糊死
  // --------------------------------------------------------------------------
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/ice_palace_mind_far.webp',
    fallbackType: 'alpine',
    width: 116,
    height: 32,
    curveRadius: 72,
    fog: false,
    edgeFade: true,
    opacity: 0.92,
    tint: 0xdbeeff,
    emissiveIntensity: 0.34,
    parallax: 0.16,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdrop.position.set(0, 11.2, -60.0);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -8;
  }
  group.add(backdrop);

  // --------------------------------------------------------------------------
  // 2. 3D/2D 远景衔接：栏杆外沿浅层柔和冰雾渐变带 + 对称远景冰桥/柱列过渡（抹平深青海面硬切线）
  // --------------------------------------------------------------------------
  const horizonMistTex = createHorizonIceMistTexture(THREE, tracker);
  const horizonMistVeils = [];
  if (horizonMistTex) {
    const veilSpecs = [
      { x: 0.2, y: 1.40, z: -17.4, w: 78,  h: 4.4, baseOp: 0.22, col: 0xb4dcf8, phase: 0.2, order: -3 },
      { x: 0.2, y: 1.85, z: -26.5, w: 96,  h: 6.0, baseOp: 0.26, col: 0xc4e3fa, phase: 1.9, order: -5 },
      { x: 0.2, y: 2.35, z: -38.0, w: 112, h: 7.4, baseOp: 0.24, col: 0xd2ebfd, phase: 3.6, order: -6 },
    ];
    for (let i = 0; i < veilSpecs.length; i++) {
      const vs = veilSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: horizonMistTex,
        color: vs.col,
        transparent: true,
        opacity: vs.baseOp,
        blending: THREE.NormalBlending,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(vs.w, vs.h)), mat);
      mesh.position.set(vs.x, vs.y, vs.z);
      mesh.renderOrder = vs.order;
      group.add(mesh);
      horizonMistVeils.push({ mesh, mat, spec: vs });
    }
  }

  const distantTransition = buildDistantIceBridgeColonnade(THREE, tracker);
  group.add(distantTransition.group);

  // --------------------------------------------------------------------------
  // 2b. 柔和冰蓝极光飘雾带（克制低透明薄雾，不冲白全景画卷）
  // --------------------------------------------------------------------------
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const mistTex = createAuroraMistRibbonTexture(THREE, tracker);
  const mistRibbons = [];

  if (mistTex) {
    const ribbonSpecs = [
      { x: -28, y: 2.8, z: -40.5, w: 38, h: 6.4, baseOp: 0.045, phase: 0.4, tone: 'ice' },
      { x: 0,   y: 3.6, z: -45.5, w: 48, h: 7.4, baseOp: 0.050, phase: 1.8, tone: 'cyan' },
      { x: 28,  y: 3.0, z: -41.0, w: 38, h: 6.4, baseOp: 0.045, phase: 3.3, tone: 'royal' },
      { x: -16, y: 9.8, z: -51.5, w: 42, h: 7.6, baseOp: 0.032, phase: 4.7, tone: 'cyan' },
      { x: 18,  y: 10.4, z: -51.0, w: 40, h: 7.4, baseOp: 0.032, phase: 5.9, tone: 'ice' },
    ];
    for (let i = 0; i < ribbonSpecs.length; i++) {
      const sp = ribbonSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistTex,
        color: sp.tone === 'cyan' ? 0x93c5fd : sp.tone === 'royal' ? 0x60a5fa : 0xeef6ff,
        transparent: true,
        opacity: sp.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.renderOrder = -4;
      group.add(mesh);
      mistRibbons.push({ mesh, mat, spec: sp });
    }
  }

  // 远山天穹柔和极光光晕（克制柔光，严防青白过曝）
  const zenithAuras = [];
  if (glowTex) {
    const auraSpecs = [
      { x: 0.4,  y: 16.5, z: -52.5, sx: 46, sy: 22, col: 0x93c5fd, baseOp: 0.045, phase: 0.0 },
      { x: -20,  y: 13.5, z: -50.5, sx: 32, sy: 16, col: 0x7dd3fc, baseOp: 0.035, phase: 1.9 },
      { x: 21,   y: 13.8, z: -50.5, sx: 32, sy: 16, col: 0x60a5fa, baseOp: 0.035, phase: 3.7 },
    ];
    for (let i = 0; i < auraSpecs.length; i++) {
      const a = auraSpecs[i];
      const mat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: a.col,
        transparent: true,
        opacity: a.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }));
      const sp = new THREE.Sprite(mat);
      sp.position.set(a.x, a.y, a.z);
      sp.scale.set(a.sx, a.sy, 1);
      sp.renderOrder = -5;
      group.add(sp);
      zenithAuras.push({ sprite: sp, mat, spec: a });
    }
  }

  // --------------------------------------------------------------------------
  // 3. 穹顶巨型极光冰晶星环（主星环英雄/远景双可见 + 高冠星环呼应远山尖顶）
  // --------------------------------------------------------------------------
  const starBandTex = createAuroraStarBandTexture(THREE, tracker);

  const primaryStarRing = buildAuroraIceStarRing(THREE, tracker, {
    outerRadius: 19.5,
    innerRadius: 15.2,
    innerOffsetY: 0.92,
    outerTube: 0.076,
    innerTube: 0.056,
    outerStarCount: 14,
    innerGemCount: 7,
    sparkCount: isSoftware ? 24 : 44,
    withRuneBand: true,
    runeBandTex: starBandTex,
    glowTex,
    outerSpeed: 0.048,
    innerSpeed: -0.072,
    tiltX: 0.22,
  });
  primaryStarRing.group.position.set(0.2, 13.4, -35.5);
  group.add(primaryStarRing.group);

  const zenithCrownRing = buildAuroraIceStarRing(THREE, tracker, {
    outerRadius: 13.6,
    innerRadius: 9.8,
    innerOffsetY: 0.86,
    outerTube: 0.060,
    innerTube: 0.046,
    outerStarCount: 10,
    innerGemCount: 7,
    sparkCount: isSoftware ? 16 : 28,
    withRuneBand: false,
    glowTex,
    outerSpeed: -0.042,
    innerSpeed: 0.068,
    tiltX: 0.20,
  });
  zenithCrownRing.group.position.set(0.4, 21.8, -48.0);
  group.add(zenithCrownRing.group);

  // 贯通中央主峰与高冠星环的极细雪瓷冰光丝
  const crownBeamMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.045,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const crownBeam = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.06, 0.28, 15.5, 10, 1, true)),
    crownBeamMat
  );
  crownBeam.position.set(0.4, 20.4, -48.0);
  crownBeam.renderOrder = -3;
  group.add(crownBeam);

  // --------------------------------------------------------------------------
  // 4. 双纵深带 H.createSunbeamDustMotes 微颤冰尘与极光尘光
  // --------------------------------------------------------------------------
  const farIceMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 64 : 136,
    width: 54,
    height: 16,
    depth: 16,
    colors: [0xeef6ff, 0xbae6fd, 0x93c5fd, 0x7dd3fc, 0xf3dca0],
    size: 18,
    opacity: 0.36,
    speed: 0.22,
    seed: 709,
  });
  farIceMotes.position.set(0, 9.6, -24.0);
  if (farIceMotes.points) {
    farIceMotes.points.renderOrder = 1;
  }
  group.add(farIceMotes);

  const domeAuroraMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 46 : 96,
    width: 60,
    height: 16,
    depth: 14,
    colors: [0xeef6ff, 0x93c5fd, 0x7dd3fc, 0xf3dca0, 0x60a5fa],
    size: 20,
    opacity: 0.32,
    speed: 0.18,
    seed: 821,
  });
  domeAuroraMotes.position.set(0, 16.4, -42.0);
  if (domeAuroraMotes.points) {
    domeAuroraMotes.points.renderOrder = -1;
  }
  group.add(domeAuroraMotes);

  // --------------------------------------------------------------------------
  // 5. 零 GC 每帧联动 update(dt, elapsed, env) 与完整 dispose()
  // --------------------------------------------------------------------------
  const colIceDay = new THREE.Color(0xeef6ff);
  const colIceDusk = new THREE.Color(0xdbeafe);
  const colIceNight = new THREE.Color(0x93c5fd);
  const colCyanDay = new THREE.Color(0xbae6fd);
  const colCyanDusk = new THREE.Color(0xfde68a);
  const colCyanNight = new THREE.Color(0x7dd3fc);
  const colRoyalDay = new THREE.Color(0x93c5fd);
  const colRoyalDusk = new THREE.Color(0xbfdbfe);
  const colRoyalNight = new THREE.Color(0x3b82f6);
  const colFogTint = new THREE.Color(0x9ac5ea);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor !== undefined ? env.nightFactor : 0.72;
    const sunF = env.sunFactor ?? 0.25;
    const fog = env.fogDensity ?? 0;
    const wind = env.windStrength ?? 0.24;
    const flash = env.lightningFlash ?? 0;

    // 1. 全景环幕视差、昼夜色温与雾气柔融
    const camX = typeof env.cameraX === 'number'
      ? env.cameraX
      : Math.max(-14, Math.min(14, env.playerX || 0));
    backdrop.update(safeElapsed, env, camX);

    if (backdrop.material) {
      if (fog > 0.02) {
        backdrop.material.color.lerp(colFogTint, Math.min(0.32, fog * 0.32));
      }
      if (flash > 0.01) {
        backdrop.material.emissiveIntensity += flash * 0.20;
      }
      backdrop.material.opacity = Math.max(0.76, Math.min(0.94, 0.90 + sunF * 0.03 - fog * 0.10));
    }

    // 2. 栏杆外沿浅层柔和冰雾渐变带随微风缓移，持续无缝衔接 3D 冰海与 2D 远景冰宫
    const windBoost = 0.72 + wind * 1.25;
    for (let i = 0; i < horizonMistVeils.length; i++) {
      const v = horizonMistVeils[i];
      const vs = v.spec;
      v.mesh.position.x = vs.x + Math.sin(safeElapsed * 0.08 * windBoost + vs.phase) * 2.4 + camX * 0.12;
      v.mesh.position.y = vs.y + Math.cos(safeElapsed * 0.14 + vs.phase) * 0.16;
      v.mat.opacity = Math.min(0.34, vs.baseOp * (0.88 + fog * 0.35 + sunF * 0.12 + nightF * 0.08));
    }
    for (let i = 0; i < distantTransition.tierMats.length; i++) {
      const tm = distantTransition.tierMats[i];
      tm.mat.opacity = Math.max(0.18, tm.baseOp * (1.0 - fog * 0.24));
    }

    // 2b. 极光冰蓝飘雾带缓慢飘移与色温呼应（严格控噪防过曝）
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      if (sp.tone === 'cyan') {
        tmpCol.copy(colCyanDay);
        if (duskF > 0.01) tmpCol.lerp(colCyanDusk, duskF * 0.36);
        if (nightF > 0.01) tmpCol.lerp(colCyanNight, nightF * 0.48);
      } else if (sp.tone === 'royal') {
        tmpCol.copy(colRoyalDay);
        if (duskF > 0.01) tmpCol.lerp(colRoyalDusk, duskF * 0.38);
        if (nightF > 0.01) tmpCol.lerp(colRoyalNight, nightF * 0.50);
      } else {
        tmpCol.copy(colIceDay);
        if (duskF > 0.01) tmpCol.lerp(colIceDusk, duskF * 0.38);
        if (nightF > 0.01) tmpCol.lerp(colIceNight, nightF * 0.44);
      }
      r.mat.color.copy(tmpCol);
      r.mesh.position.x = sp.x + Math.sin(safeElapsed * 0.12 * windBoost + sp.phase) * 4.4 + camX * 0.14;
      r.mesh.position.y = sp.y + Math.cos(safeElapsed * 0.19 + sp.phase) * 0.38;
      const targetOp = sp.baseOp * (0.86 + fog * 0.90 + nightF * 0.18 + duskF * 0.12);
      r.mat.opacity = Math.min(0.10, targetOp + flash * 0.04);
    }

    // 3. 远山天穹极光光晕呼吸
    for (let i = 0; i < zenithAuras.length; i++) {
      const a = zenithAuras[i];
      const breath = 0.86 + 0.14 * Math.sin(safeElapsed * 0.85 + a.spec.phase);
      a.sprite.position.x = a.spec.x + camX * 0.16;
      a.mat.opacity = Math.min(0.09, (a.spec.baseOp + nightF * 0.02 + duskF * 0.015 + flash * 0.05) * breath);
    }

    // 4. 穹顶双极光冰晶星环呼吸与旋流进动
    primaryStarRing.group.position.y = 13.4 + Math.sin(safeElapsed * 0.46) * 0.24;
    zenithCrownRing.group.position.y = 21.8 + Math.cos(safeElapsed * 0.40) * 0.30;
    primaryStarRing.update(safeElapsed, env);
    zenithCrownRing.update(safeElapsed, env);

    crownBeamMat.opacity = Math.min(
      0.10,
      (0.035 + nightF * 0.025 + duskF * 0.015 + flash * 0.05) * (0.84 + 0.16 * Math.sin(safeElapsed * 1.6)) * Math.max(0.45, 1.0 - fog * 0.35)
    );

    // 5. 远景微颤冰尘与极光尘光
    farIceMotes.update(safeDt, safeElapsed, env);
    domeAuroraMotes.update(safeDt, safeElapsed, env);
  }

  function dispose() {
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
