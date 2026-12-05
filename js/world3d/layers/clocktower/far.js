/**
 * js/world3d/layers/clocktower/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 钟塔顶层观风台 — 远景精修层（Far Layer · R1 & R7）
 *
 * 规范铁律：
 *   - 严禁任何 import 语句，纯 LF 行尾；仅导出 enhanceFar(THREE, ctx, built)
 *   - 无 DOM 环境下 Canvas 纹理安全返回 null，确保 Node 运行态冒烟零报错
 *   - 全部资源经 H.createTracker() 闭环释放；dispose() 100% 复原基底隐藏节点
 *
 * 视觉构成：
 *   1. 可逆掩隐基底两翼渐变挡板（z=-26.5）与 16 座低模方块尖顶占位组（y<=-8, z<=-13.5），
 *      完全释放高清手绘七座雪峰、翻涌云海、圣阿斯拉蓝顶城堡海与璀璨银河全景；
 *   2. 挂载 assets/world3d/backdrops/clocktower_far.webp（146×56 大跨度同心弧幕，
 *      fallbackType: 'mountain'，精调水平相位让七座雪峰居中雄峙、云端学院城堡浮于右翼）；
 *   3. 三层同心弧面流动高空云海飘带 + 8 缕高空羽化流云，随昼夜与风力动态染色与飘移；
 *   4. 苍穹倾斜星河光带、140 颗闪烁高空星芒点阵、天际霞光光晕与双层流光微尘
 *      （H.createSunbeamDustMotes），在默认黄昏 dusk 与星夜 night 呈现戏剧化光色交响。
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
 * 构建与主远景弧幕同轴的圆柱弧面几何，避免多层云带与背景幕在横移时互相穿插。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 36, segsY = 2) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.48, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.22, Math.min(1.22, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 绘制无缝水平循环的高空翻涌云海飘带贴图（上下软羽化，支持 RepeatWrapping 平滑滚动）
 */
function createCloudSeaBandTex(THREE, tracker, seed = 613) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const clusters = 12;
  const puffs = [];
  for (let cl = 0; cl < clusters; cl++) {
    const cx0 = (cl / clusters) * w + (rng() - 0.5) * 54;
    const cy0 = h * (0.42 + rng() * 0.26);
    const lobes = 5 + Math.floor(rng() * 4);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: (((cx0 + (rng() - 0.5) * 124) % w) + w) % w,
        cy: cy0 + (rng() - 0.5) * 38,
        rx: 46 + rng() * 82,
        ry: 18 + rng() * 28,
        alpha: 0.16 + rng() * 0.22,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const shifts = [0, -w, w];
    for (let si = 0; si < shifts.length; si++) {
      const ox = p.cx + shifts[si];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 云顶亮白冷辉层
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.22);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gTop.addColorStop(0.0, `rgba(255, 250, 244, ${(p.alpha * 1.15).toFixed(3)})`);
      gTop.addColorStop(0.52, `rgba(226, 238, 255, ${(p.alpha * 0.62).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(226, 238, 255, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 云腹柔和光染层
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.26);
      ctx.scale(1, (p.ry * 0.72) / (p.rx * 0.94));
      const gBot = ctx.createRadialGradient(0, 0, p.rx * 0.1, 0, 0, p.rx * 0.94);
      gBot.addColorStop(0.0, `rgba(255, 224, 196, ${(p.alpha * 0.72).toFixed(3)})`);
      gBot.addColorStop(0.6, `rgba(196, 184, 236, ${(p.alpha * 0.34).toFixed(3)})`);
      gBot.addColorStop(1.0, 'rgba(180, 172, 220, 0)');
      ctx.fillStyle = gBot;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.94, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 上下柔边遮罩（保持水平完全无缝循环）
  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0.0, 'rgba(255,255,255,0)');
  vMask.addColorStop(0.22, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.76, 'rgba(255,255,255,1)');
  vMask.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = vMask;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2.2, 1);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制高空四边羽化流云飘带贴图（用于近中景与远景交界处的多层薄纱流云）
 */
function createWispCloudTex(THREE, tracker, seed = 727) {
  const w = 512;
  const h = 160;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);
  const blobs = [
    [0.20, 0.56, 0.18, 0.30, 0.42],
    [0.37, 0.48, 0.24, 0.38, 0.58],
    [0.54, 0.46, 0.26, 0.40, 0.62],
    [0.71, 0.52, 0.22, 0.34, 0.46],
    [0.83, 0.58, 0.14, 0.26, 0.30],
  ];
  for (let i = 0; i < blobs.length; i++) {
    const [bx, by, rx, ry, al] = blobs[i];
    ctx.save();
    ctx.translate((bx + (rng() - 0.5) * 0.04) * w, (by + (rng() - 0.5) * 0.05) * h);
    ctx.scale(rx * w, ry * h);
    const g = ctx.createRadialGradient(0, 0, 0.06, 0, 0, 1.0);
    g.addColorStop(0.0, `rgba(255, 250, 246, ${al.toFixed(3)})`);
    g.addColorStop(0.5, `rgba(224, 236, 255, ${(al * 0.46).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(216, 232, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制苍穹倾斜星河星云光带贴图（AdditiveBlending，随黄昏与星夜渐现璀璨星雾）
 */
function createMilkyWayRibbonTex(THREE, tracker, seed = 901) {
  const w = 1024;
  const h = 384;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 斜贯右上至中上的宽幅星云基底
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    const x = w * (0.14 + t * 0.78) + (rng() - 0.5) * 42;
    const y = h * (0.18 + t * 0.62) + (rng() - 0.5) * 34;
    const r = 68 + rng() * 96;
    const g = ctx.createRadialGradient(x, y, r * 0.08, x, y, r);
    const isWarmCore = i % 3 === 1;
    if (isWarmCore) {
      g.addColorStop(0.0, 'rgba(248, 224, 255, 0.34)');
      g.addColorStop(0.45, 'rgba(167, 139, 250, 0.18)');
      g.addColorStop(1.0, 'rgba(96, 165, 250, 0)');
    } else {
      g.addColorStop(0.0, 'rgba(186, 230, 253, 0.30)');
      g.addColorStop(0.48, 'rgba(96, 165, 250, 0.14)');
      g.addColorStop(1.0, 'rgba(59, 130, 246, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 细密银蓝与香槟金银河星尘
  for (let i = 0; i < 240; i++) {
    const t = rng();
    const spread = (rng() - 0.5) * 125;
    const sx = w * (0.10 + t * 0.82) + spread * 0.65;
    const sy = h * (0.14 + t * 0.68) - spread * 0.42;
    const sr = 0.7 + rng() * 1.9;
    const bright = 0.38 + rng() * 0.60;
    ctx.fillStyle = i % 5 === 0
      ? `rgba(254, 243, 199, ${bright.toFixed(2)})`
      : `rgba(224, 242, 254, ${bright.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 四边柔和羽化，杜绝硬矩形边缘
  ctx.globalCompositeOperation = 'destination-in';
  const gx = ctx.createLinearGradient(0, 0, w, 0);
  gx.addColorStop(0.0, 'rgba(255,255,255,0)');
  gx.addColorStop(0.14, 'rgba(255,255,255,1)');
  gx.addColorStop(0.86, 'rgba(255,255,255,1)');
  gx.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = gx;
  ctx.fillRect(0, 0, w, h);

  const gy = ctx.createLinearGradient(0, 0, 0, h);
  gy.addColorStop(0.0, 'rgba(255,255,255,0)');
  gy.addColorStop(0.16, 'rgba(255,255,255,1)');
  gy.addColorStop(0.84, 'rgba(255,255,255,1)');
  gy.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = gy;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 可逆调整 clocktower.js 基底中会遮挡/穿帮手绘全景弧幕的粗糙远景占位体：
 *   1. 两翼大渐变背景板 skyWing（PlaneGeometry, width>=20, z<=-20），避免左右两翼遮死雪峰与云海；
 *   2. skylineGroup 中 16 座低模方块/圆锥远景尖顶组（Group, y<=-8, z<=-13.5）；
 *   3. 远排高悬挡住雪峰轮廓的旧版远层云团 Sprite（Sprite, z<=-22）；
 *   4. 中央半透机械室背板 vaultBack（BoxGeometry, opacity≈0.62, 局部 z≈-3.2）轻度降不透明度至 0.36，
 *      让 hero 视角也能透过 14m 哥特大拱门清晰望见后方的云海与雪峰霞光；
 *   全部改动均记录原始状态并在 dispose() 时 100% 精确复原！
 */
function adaptBaseFarPlaceholders(built) {
  const hidden = [];
  const matRestores = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return { hidden, matRestores };
  }

  built.group.traverse((obj) => {
    if (!obj || !obj.position) return;

    // 1. 左右两翼渐变平面 skyWing（x = ±24.5, y = 4.2, z = -26.5, PlaneGeometry(34, 24)）
    if (
      obj.isMesh &&
      obj.geometry &&
      obj.geometry.type === 'PlaneGeometry' &&
      obj.position.z <= -20
    ) {
      const gw = obj.geometry.parameters && obj.geometry.parameters.width;
      if (gw >= 20) {
        hidden.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
        return;
      }
    }

    // 2. 远景 16 座低模尖顶建筑组（y ∈ [-12.8, -9.8], z ∈ [-44, -14.2]）
    if (
      obj.isGroup &&
      obj.position.y <= -8.0 &&
      obj.position.z <= -13.5
    ) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
      return;
    }

    // 3. 远层旧版 Sprite 云团（z <= -22），由本层高清同心弧面云海飘带接替，消除发灰糊遮雪峰
    if (obj.isSprite && obj.position.z <= -22.0) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
      return;
    }

    // 4. 中央机械室半透背板 vaultBack（BoxGeometry 14.4×12.6×0.35, opacity≈0.62），适度通透显露后方雪峰霞光
    if (
      obj.isMesh &&
      obj.geometry &&
      obj.geometry.type === 'BoxGeometry' &&
      obj.geometry.parameters &&
      obj.geometry.parameters.width >= 14 &&
      obj.geometry.parameters.height >= 12 &&
      obj.material &&
      obj.material.transparent &&
      typeof obj.material.opacity === 'number' &&
      obj.material.opacity > 0.45
    ) {
      matRestores.push({ mat: obj.material, prevOpacity: obj.material.opacity });
      obj.material.opacity = 0.34;
    }
  });

  return { hidden, matRestores };
}

/* ============================================================================
 * 远景精修层主入口：enhanceFar(THREE, ctx, built)
 * ============================================================================ */
export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'clocktower_far_layer';

  // 1. 可逆隐藏基底遮挡板、低模尖顶与远排旧云，并柔化拱洞背板透光度
  const { hidden: hiddenNodes, matRestores } = adaptBaseFarPlaceholders(built);

  // 2. 挂载手绘全景弧幕 assets/world3d/backdrops/clocktower_far.webp
  //    精准按 hero(pos y=5.15, z=16) 与 far(pos y=2.78, z=18.88, fov=52°) 射线投影校准：
  //    width=166, height=66, curveRadius=86, position=(-12.0, 18.0, -56.0) → 覆盖 y∈[-15.0, +51.0]
  //    - 云海与蓝顶学院城堡海落于 y∈[-8.4, +19.3]，透过拱洞与两翼清晰可见；
  //    - 七座晚霞雪峰落于 y∈[+19.3, +29.2]，在 hero 与 far 机位中绝不沉入栏杆或翼墙后方；
  //    - 璀璨倾斜星河贯通 y∈[+29.2, +49.7]，完整铺满高空苍穹无黑边截断！
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/clocktower_far.webp',
    fallbackType: 'mountain',
    width: 166,
    height: 66,
    curveRadius: 86,
    fog: false,
    edgeFade: true,
    opacity: 0.98,
    tint: 0xf6f2ff,
    emissiveIntensity: 0.50,
    parallax: 0.22,
    segsX: 48,
    segsY: 8,
  });
  backdrop.position.set(-12.0, 18.0, -56.0);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -12;
  }
  group.add(backdrop);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 3. 三层同心弧面高空流动云海飘带（精准衔接百米脚下云海与七座雪峰山麓）
  const cloudBandTexA = createCloudSeaBandTex(THREE, tracker, 613);
  const cloudBandTexB = createCloudSeaBandTex(THREE, tracker, 829);
  const cloudArcBands = [];

  if (cloudBandTexA && cloudBandTexB) {
    const arcSpecs = [
      { tex: cloudBandTexA, w: 132, h: 16.5, r: 76, y: -4.8, z: -47.0, baseOp: 0.34, speed: 0.011, ro: -9, tint: 0xffdfc8 },
      { tex: cloudBandTexB, w: 126, h: 14.5, r: 70, y: 4.6,  z: -43.0, baseOp: 0.26, speed: -0.0085, ro: -8, tint: 0xf4e4ff },
      { tex: cloudBandTexA, w: 118, h: 12.2, r: 64, y: 13.8, z: -39.0, baseOp: 0.18, speed: 0.0068, ro: -7, tint: 0xffe8d2 },
    ];
    for (let i = 0; i < arcSpecs.length; i++) {
      const sp = arcSpecs[i];
      const t = sp.tex.clone();
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.repeat.set(2.2 + i * 0.35, 1);
      if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      tracker.tex(t);

      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: t,
        color: sp.tint,
        transparent: true,
        opacity: sp.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const geo = createConcentricArcGeo(THREE, tracker, sp.w, sp.h, sp.r, 36, 2);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, sp.y, sp.z);
      mesh.renderOrder = sp.ro;
      group.add(mesh);
      cloudArcBands.push({ mesh, mat, tex: t, spec: sp });
    }
  }

  // 4. 8 缕羽化高空卷云飘带（左右双翼与雪峰山腰间轻柔飘荡，强化高空纵深层次）
  const wispTex = createWispCloudTex(THREE, tracker, 727);
  const wispRibbons = [];
  if (wispTex) {
    const wispSpecs = [
      { x: -34, y: 6.4,  z: -34.0, w: 28, h: 6.4, baseOp: 0.20, amp: 4.5, spd: 0.16, phase: 0.4 },
      { x: -20, y: 15.6, z: -38.5, w: 32, h: 7.0, baseOp: 0.17, amp: 5.2, spd: 0.13, phase: 1.5 },
      { x: -4,  y: 21.8, z: -43.0, w: 36, h: 7.4, baseOp: 0.14, amp: 4.8, spd: 0.11, phase: 2.3 },
      { x: 18,  y: 17.2, z: -39.5, w: 34, h: 7.0, baseOp: 0.18, amp: 5.4, spd: 0.14, phase: 3.2 },
      { x: 34,  y: 7.8,  z: -33.5, w: 29, h: 6.6, baseOp: 0.22, amp: 4.6, spd: 0.17, phase: 4.1 },
      { x: 24,  y: -1.4, z: -31.0, w: 30, h: 6.8, baseOp: 0.24, amp: 4.0, spd: 0.19, phase: 5.0 },
      { x: -26, y: -2.0, z: -31.5, w: 30, h: 7.0, baseOp: 0.23, amp: 4.2, spd: 0.18, phase: 5.8 },
      { x: 8,   y: 27.5, z: -45.5, w: 40, h: 7.6, baseOp: 0.13, amp: 5.5, spd: 0.10, phase: 6.4 },
    ];
    const unitPlane = tracker.geo(new THREE.PlaneGeometry(1, 1));
    for (let i = 0; i < wispSpecs.length; i++) {
      const ws = wispSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: wispTex,
        color: 0xffdfc8,
        transparent: true,
        opacity: ws.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(unitPlane, mat);
      mesh.scale.set(ws.w, ws.h, 1);
      mesh.position.set(ws.x, ws.y, ws.z);
      mesh.renderOrder = -6;
      group.add(mesh);
      wispRibbons.push({ mesh, mat, spec: ws });
    }
  }

  // 5. 苍穹银河星云光带 + 天际霞光光晕 + 140 颗高空闪烁群星点阵
  const milkyTex = createMilkyWayRibbonTex(THREE, tracker, 901);
  let milkyMesh = null;
  let milkyMat = null;
  if (milkyTex) {
    milkyMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: milkyTex,
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    const milkyGeo = createConcentricArcGeo(THREE, tracker, 108, 34, 80, 32, 2);
    milkyMesh = new THREE.Mesh(milkyGeo, milkyMat);
    milkyMesh.position.set(10.0, 36.5, -51.5);
    milkyMesh.rotation.z = -0.14;
    milkyMesh.renderOrder = -10;
    group.add(milkyMesh);
  }

  // 天际双光晕（雪峰地平线晚霞金辉 + 苍穹右上银河冷辉）
  const skyAuras = [];
  if (glowTex) {
    const auraConfigs = [
      { x: -2.0, y: 21.5, z: -48.5, sx: 62, sy: 26, baseOp: 0.21, isWarm: true },
      { x: 24.0, y: 36.0, z: -49.5, sx: 50, sy: 30, baseOp: 0.19, isWarm: false },
    ];
    for (let i = 0; i < auraConfigs.length; i++) {
      const ac = auraConfigs[i];
      const mat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: ac.isWarm ? 0xffcb8c : 0x93c5fd,
        transparent: true,
        opacity: ac.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }));
      const sp = new THREE.Sprite(mat);
      sp.position.set(ac.x, ac.y, ac.z);
      sp.scale.set(ac.sx, ac.sy, 1);
      sp.renderOrder = -9;
      group.add(sp);
      skyAuras.push({ sprite: sp, mat, cfg: ac });
    }
  }

  // 高空闪烁群星点阵（ShaderMaterial 柔和星芒，覆盖 y∈[18, 52] 随黄昏与星夜渐亮）
  const starCount = isSoftware ? 72 : 140;
  const starRng = makeSeededRng(4201);
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const starSize = new Float32Array(starCount);
  const starPhase = new Float32Array(starCount);
  const starPalette = [
    new THREE.Color(0xf0f9ff),
    new THREE.Color(0xbae6fd),
    new THREE.Color(0xfef3c7),
    new THREE.Color(0xddd6fe),
  ];
  for (let i = 0; i < starCount; i++) {
    const theta = (starRng() - 0.5) * 1.72;
    const rad = 52 + starRng() * 14;
    starPos[i * 3] = Math.sin(theta) * rad;
    starPos[i * 3 + 1] = 18.0 + starRng() * 34.0;
    starPos[i * 3 + 2] = -Math.cos(theta) * rad + 4.0;
    const c = starPalette[i % starPalette.length];
    starCol[i * 3] = c.r;
    starCol[i * 3 + 1] = c.g;
    starCol[i * 3 + 2] = c.b;
    starSize[i] = 11.0 + starRng() * 17.0;
    starPhase[i] = starRng() * Math.PI * 2;
  }
  const starGeo = tracker.geo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(starCol, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSize, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhase, 1));

  const starMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.48 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        vTwinkle = 0.42 + 0.58 * sin(uTime * 1.9 + aPhase * 3.7);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * (34.0 / max(12.0, -mv.z)), 1.8, 12.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 p = (gl_PointCoord - 0.5) * 2.0;
        float d = length(p);
        if (d > 1.0) discard;
        float core = smoothstep(0.55, 0.0, d);
        float crossRays = exp(-abs(p.x) * 6.5) * exp(-abs(p.y) * 1.8)
                        + exp(-abs(p.y) * 6.5) * exp(-abs(p.x) * 1.8);
        float a = clamp(core * 0.9 + crossRays * 0.35, 0.0, 1.0) * vTwinkle * uOpacity;
        gl_FragColor = vec4(vColor, a);
      }
    `,
  }));
  const starField = new THREE.Points(starGeo, starMat);
  starField.renderOrder = -8;
  group.add(starField);

  // 6. 高空星尘流光微尘带（H.createSunbeamDustMotes · 双纵深层，晚霞金 × 星河蓝）
  const farMotesMid = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 56 : 124,
    width: 60,
    height: 22,
    depth: 16,
    colors: [0xffe4a0, 0xffc77d, 0x93c5fd, 0xbae6fd, 0xf5f3ff],
    size: 25,
    opacity: 0.70,
    speed: 0.28,
    seed: 641,
  });
  farMotesMid.position.set(0, 14.2, -26.0);
  if (farMotesMid.points) farMotesMid.points.renderOrder = -3;
  group.add(farMotesMid);

  const farMotesHigh = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 40 : 88,
    width: 72,
    height: 20,
    depth: 14,
    colors: [0xbae6fd, 0x7dd3fc, 0xfef3c7, 0xddd6fe],
    size: 28,
    opacity: 0.64,
    speed: 0.22,
    seed: 883,
  });
  farMotesHigh.position.set(4.0, 29.5, -38.0);
  if (farMotesHigh.points) farMotesHigh.points.renderOrder = -3;
  group.add(farMotesHigh);

  // ============================================================================
  // 预分配色彩对象，保证逐帧 update() 绝对零 GC 分配
  // ============================================================================
  const colCloudDawn = new THREE.Color(0xf8efe2);
  const colCloudDay = new THREE.Color(0xeef6ff);
  const colCloudDusk = new THREE.Color(0xffbfa0);
  const colCloudNight = new THREE.Color(0x5b7ec2);
  const colCloudStorm = new THREE.Color(0x4b5c78);

  const colWarmDawn = new THREE.Color(0xffe9b8);
  const colWarmDusk = new THREE.Color(0xffb474);
  const colWarmNight = new THREE.Color(0x6c8fd8);

  const colCoolDawn = new THREE.Color(0xbae6fd);
  const colCoolDusk = new THREE.Color(0xc4b5fd);
  const colCoolNight = new THREE.Color(0x7dd3fc);

  const colMistFog = new THREE.Color(0xdbeafe);
  const tmpCloudCol = new THREE.Color();
  const tmpAuraCol = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.08);
    const t = Number.isFinite(elapsed) ? elapsed : 0;
    const e = env || {};
    const sunF = e.sunFactor ?? 0.35;
    const duskF = e.duskFactor ?? 0.65;
    const nightF = e.nightFactor ?? 0;
    const fog = e.fogDensity ?? 0;
    const rain = e.rainIntensity ?? 0;
    const wind = e.windStrength ?? 0.32;
    const flash = e.lightningFlash ?? 0;
    const tod = e.timeOfDay || 'dusk';

    const camX = typeof e.cameraX === 'number'
      ? e.cameraX
      : Math.max(-10, Math.min(10, e.playerX || 0));

    // 1. 全景雪峰星河弧幕视差与昼夜调色
    backdrop.update(t, e, camX);
    if (backdrop.material) {
      // 黄昏与星夜略微提亮星河雪峰层次，雨雾时柔和融入天幕
      const baseEm = 0.50;
      backdrop.material.emissiveIntensity =
        baseEm * (0.72 + sunF * 0.24 + duskF * 0.42 + nightF * 0.56) + flash * 0.45;
      if (fog > 0.02) {
        tmpCloudCol.copy(colMistFog);
        if (duskF > 0.01) tmpCloudCol.lerp(colCloudDusk, duskF * 0.55);
        if (nightF > 0.01) tmpCloudCol.lerp(colCloudNight, nightF * 0.70);
        backdrop.material.color.lerp(tmpCloudCol, Math.min(0.42, fog * 0.42));
      }
    }

    // 2. 计算当前高空云海色彩（清晨白金 / 白昼雪瓷 / 默认黄昏熔金晚霞 / 星夜月辉 / 雷暴）
    if (tod === 'dawn') {
      tmpCloudCol.copy(colCloudDawn);
    } else {
      tmpCloudCol.copy(colCloudDay);
    }
    if (duskF > 0.01) tmpCloudCol.lerp(colCloudDusk, Math.min(1, duskF * 0.92));
    if (nightF > 0.01) tmpCloudCol.lerp(colCloudNight, Math.min(1, nightF * 0.92));
    if (rain > 0.05) tmpCloudCol.lerp(colCloudStorm, Math.min(0.52, rain * 0.52));
    if (flash > 0.02) tmpCloudCol.lerp(colCoolNight, Math.min(0.7, flash * 0.7));

    const windBoost = 0.75 + wind * 1.95;

    // 3. 三层同心弧面云海飘带滚动与微伏
    for (let i = 0; i < cloudArcBands.length; i++) {
      const band = cloudArcBands[i];
      band.tex.offset.x = (band.tex.offset.x + band.spec.speed * windBoost * safeDt) % 1;
      band.mesh.position.y = band.spec.y + Math.sin(t * 0.28 + i * 1.7) * 0.42;
      band.mat.color.copy(tmpCloudCol);
      const op = band.spec.baseOp * (0.88 + fog * 0.75 + duskF * 0.16 + nightF * 0.12) + flash * 0.12;
      band.mat.opacity = Math.min(0.56, op);
    }

    // 4. 8 缕羽化卷云随风缓飘
    for (let i = 0; i < wispRibbons.length; i++) {
      const wr = wispRibbons[i];
      const sp = wr.spec;
      wr.mesh.position.x = sp.x + Math.sin(t * sp.spd * windBoost + sp.phase) * sp.amp + camX * 0.14;
      wr.mesh.position.y = sp.y + Math.cos(t * 0.24 + sp.phase) * 0.36;
      wr.mat.color.copy(tmpCloudCol);
      wr.mat.opacity = Math.min(0.42, sp.baseOp * (0.85 + fog * 0.9 + duskF * 0.18) + flash * 0.1);
    }

    // 5. 银河星云带与群星闪烁（清晨淡隐，默认黄昏绚烂半现，星夜银河璀璨！）
    const starVis = Math.min(1.0, Math.max(0.08, duskF * 0.62 + nightF * 1.05 - sunF * 0.45));
    const clearMask = Math.max(0.28, 1.0 - fog * 0.55 - rain * 0.35);

    if (milkyMesh && milkyMat) {
      milkyMesh.position.x = 10.0 + camX * 0.12;
      const breath = 0.90 + 0.10 * Math.sin(t * 0.52);
      milkyMat.opacity = Math.min(0.68, (0.08 + starVis * 0.54) * clearMask * breath + flash * 0.15);
      tmpAuraCol.copy(colCoolDusk).lerp(colCoolNight, nightF);
      milkyMat.color.copy(tmpAuraCol);
    }

    starMat.uniforms.uTime.value = t;
    starMat.uniforms.uOpacity.value = Math.min(0.95, starVis * 0.88 * clearMask);
    starField.position.x = camX * 0.08;

    // 6. 双天际霞光/银河光晕呼吸
    for (let i = 0; i < skyAuras.length; i++) {
      const sa = skyAuras[i];
      if (sa.cfg.isWarm) {
        tmpAuraCol.copy(colWarmDawn);
        if (duskF > 0.01) tmpAuraCol.lerp(colWarmDusk, duskF * 0.9);
        if (nightF > 0.01) tmpAuraCol.lerp(colWarmNight, nightF * 0.85);
      } else {
        tmpAuraCol.copy(colCoolDawn);
        if (duskF > 0.01) tmpAuraCol.lerp(colCoolDusk, duskF * 0.72);
        if (nightF > 0.01) tmpAuraCol.lerp(colCoolNight, nightF * 0.9);
      }
      sa.mat.color.copy(tmpAuraCol);
      const pulse = 0.88 + 0.12 * Math.sin(t * 0.75 + i * 2.1);
      const boost = sa.cfg.isWarm ? (0.75 + duskF * 0.65 + sunF * 0.25) : (0.65 + duskF * 0.35 + nightF * 0.78);
      sa.mat.opacity = Math.min(0.44, sa.cfg.baseOp * boost * pulse + flash * 0.22);
      sa.sprite.position.x = sa.cfg.x + camX * 0.16;
    }

    // 7. 高空星尘流光微尘更新
    farMotesMid.update(safeDt, t, e);
    farMotesHigh.update(safeDt, t, e);
  }

  function dispose() {
    for (let i = 0; i < hiddenNodes.length; i++) {
      const item = hiddenNodes[i];
      try {
        if (item.obj) item.obj.visible = item.prevVisible;
      } catch (_) {}
    }
    hiddenNodes.length = 0;
    for (let i = 0; i < matRestores.length; i++) {
      const item = matRestores[i];
      try {
        if (item.mat) item.mat.opacity = item.prevOpacity;
      } catch (_) {}
    }
    matRestores.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
