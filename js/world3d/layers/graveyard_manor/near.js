/**
 * js/world3d/layers/graveyard_manor/near.js
 * 白昼里的夜 · 西林引水渠与公爵墓园（graveyard_manor）— 前景框景与中景建筑精修层
 *
 * 严格遵循零 import、零新增 PointLight、不遮挡中央步行通道与 hero/near/props/far 四机位铁律：
 *   - 纠偏替换：可逆隐藏原场景粗糙低模荆棘多面体球块与枯柳硬纸条，原位升级为暗青常春藤与雾柳垂帘（dispose 100% 复原）
 *   - R2 前景框景（z > walkBounds.maxZ）：4 座对称风化哥特残拱石柱 + 扭曲枯藤与暗青常春藤 + InstancedMesh 铸铁矛尖矮围栏
 *   - R3 中景解积木化：引水渠涵洞有机垂藤 + 精准锚定于基底石墩的悼念织带挂幡（零重叠石拱、零穿古墓）
 *   - R4 地坪与扎根：4 处清冷月映积水镜滩（联动踏水涟漪）+ 苔石墓道修边 + 全场石柱/墓碑/石灯/门墩接触阴影贴花
 *   - R7 体积光尘与低空缓行苍蓝幽雾带（update 零每帧 GC）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 生成贴地低空缓行苍蓝幽雾带的柔边羽化贴图 */
function createGroundMistVeilTex(THREE, tracker) {
  const c = makeSafeCanvas(512, 256);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;
  g.clearRect(0, 0, 512, 256);

  const puffs = [
    [130, 128, 125, 62, 0.34],
    [256, 118, 165, 72, 0.42],
    [382, 134, 120, 58, 0.32],
    [205, 148, 115, 52, 0.28],
    [315, 112, 110, 48, 0.26],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [cx, cy, rx, ry, al] = puffs[i];
    g.save();
    g.translate(cx, cy);
    g.scale(1, ry / rx);
    const grad = g.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    grad.addColorStop(0.0, `rgba(186, 218, 252, ${al})`);
    grad.addColorStop(0.55, `rgba(116, 158, 212, ${(al * 0.55).toFixed(3)})`);
    grad.addColorStop(1.0, 'rgba(116, 158, 212, 0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, rx, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'graveyard_manor_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || (meta && meta.walkBounds) || {
    minX: -20, maxX: 20, minZ: -2.4, maxZ: 3.0,
  };
  const fgEdgeZ = walkBounds.maxZ + 0.55; // 3.55（步行区外缘）

  // 共享 PBR 凹凸与粗糙度贴图（严禁放入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;

  const mossStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6f7f94,
    bumpMap: bumpAshlar,
    bumpScale: 0.036,
    roughnessMap: roughAshlar,
    roughness: roughAshlar ? 0.96 : 0.86,
    metalness: 0.02,
    envMapIntensity: 0.24,
  }));

  const paleTombStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2cedd,
    bumpMap: bumpAshlar,
    bumpScale: 0.022,
    roughnessMap: roughAshlar,
    roughness: 0.70,
    metalness: 0.04,
    envMapIntensity: 0.38,
  }));

  const wetMossCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x455b5a,
    bumpMap: bumpAshlar,
    bumpScale: 0.030,
    roughness: 0.86,
    metalness: 0.03,
    envMapIntensity: 0.30,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x141a24,
    bumpMap: bumpIron,
    bumpScale: 0.018,
    roughnessMap: roughIron,
    roughness: 0.38,
    metalness: 0.86,
  }));

  const coldSilverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9eb0c7,
    roughness: 0.36,
    metalness: 0.74,
  }));

  // 柔和冷月风化银灰古木（告别死黑剪影）
  const deadVineMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4e5d70,
    emissive: new THREE.Color(0x162436),
    emissiveIntensity: 0.16,
    bumpMap: bumpWood,
    bumpScale: 0.026,
    roughness: 0.86,
    metalness: 0.03,
    envMapIntensity: 0.36,
  }));

  // 为前景垂柳/垂藤叶簇柔和提亮冷银月光边缘并优化 alphaTest 抗锯齿，彻底告别死黑锯齿剪影
  function applyMoonlitFoliageEdge(cluster, { emissiveHex = 0x2a4562, emissiveInt = 0.24, alphaTest = 0.36 } = {}) {
    if (!cluster || typeof cluster.traverse !== 'function') return;
    cluster.traverse((ch) => {
      if (ch && ch.isMesh && ch.material && ch.material.isMeshStandardMaterial) {
        ch.material.emissive = new THREE.Color(emissiveHex);
        ch.material.emissiveIntensity = emissiveInt;
        ch.material.alphaTest = alphaTest;
        ch.material.envMapIntensity = 0.44;
        ch.material.needsUpdate = true;
      }
    });
  }

  const sconceGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4c278,
    emissive: new THREE.Color(0xd9842c),
    emissiveIntensity: 0.85,
    roughness: 0.24,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const mistVeils = [];
  const maskedItems = [];

  /* ==========================================================================
   * 【零】可逆替换原场景粗糙低模占位物（dispose 100% 复原，绝不碰交互/出口/NPC）
   *   1) 5 簇荆棘丛内的多面体球块 (DodecahedronGeometry) → 暗青墨绿密叶灌丛
   *   2) 3 棵雾中枯柳的硬直矩形纸条 (PlaneGeometry) → 柔美多层雾柳垂帘
   * ========================================================================== */
  if (built && built.group && Array.isArray(built.group.children)) {
    const brambleCenters = [
      [-13.6, -1.45, 1.25], [-15.4, -2.25, 1.12], [-12.4, -2.65, 0.95],
      [-16.8, -1.10, 0.92], [-14.8, 2.85, 0.85],
    ];
    const willowCenters = [
      [6.4, -8.6, 1.18], [16.25, -10.35, 1.22], [2.15, -6.15, 0.96],
    ];

    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const grp = children[i];
      if (!grp || !grp.isGroup || !Array.isArray(grp.children)) continue;

      // 匹配 5 簇荆棘丛：仅在基底仍存在低模 Dodecahedron 球块时才可逆隐藏并替换（杜绝原地双重叠模）
      for (let b = 0; b < brambleCenters.length; b++) {
        const [bx, bz, bs] = brambleCenters[b];
        if (Math.abs(grp.position.x - bx) < 0.25 && Math.abs(grp.position.z - bz) < 0.25) {
          let hiddenCount = 0;
          for (let k = 0; k < grp.children.length; k++) {
            const ch = grp.children[k];
            if (ch && ch.isMesh && ch.geometry && ch.geometry.type === 'DodecahedronGeometry') {
              maskedItems.push({ obj: ch, prevVisible: ch.visible });
              ch.visible = false;
              hiddenCount++;
            }
          }
          if (hiddenCount > 0) {
            const bush = H.createLayeredFoliageCluster(tracker, {
              variant: 'bush',
              style: 'ivy',
              width: 1.85 * bs,
              height: 1.02 * bs,
              depth: 1.55 * bs,
              layers: 7,
              color: 0x4b686a,
              swayAmp: 0.032,
              seed: 710 + b * 17,
              withShadow: true,
            });
            bush.position.set(bx, 0, bz);
            group.add(bush);
            foliageAnimators.push(bush);
          }
          break;
        }
      }

      // 匹配 3 棵雾中枯柳：仅在基底仍存在硬直矩形 PlaneGeometry 垂片时才可逆隐藏并替换（杜绝原地双重叠模）
      for (let w = 0; w < willowCenters.length; w++) {
        const [wx, wz, ws] = willowCenters[w];
        if (Math.abs(grp.position.x - wx) < 0.3 && Math.abs(grp.position.z - wz) < 0.3) {
          let hiddenWillowPlanes = 0;
          for (let k = 0; k < grp.children.length; k++) {
            const ch = grp.children[k];
            if (ch && ch.isMesh && ch.geometry && ch.geometry.type === 'PlaneGeometry') {
              maskedItems.push({ obj: ch, prevVisible: ch.visible });
              ch.visible = false;
              hiddenWillowPlanes++;
            }
          }
          if (hiddenWillowPlanes > 0) {
            for (let cIdx = 0; cIdx < 3; cIdx++) {
              const ang = (cIdx / 3) * Math.PI * 2 + w * 0.9;
              const drape = H.createLayeredFoliageCluster(tracker, {
                variant: 'vine',
                style: 'ivy',
                width: 1.85 * ws,
                height: 3.15 * ws,
                depth: 0.85 * ws,
                layers: 6,
                color: 0x6f8d9c,
                swayAmp: 0.062,
                seed: 810 + w * 29 + cIdx,
                withShadow: false,
              });
              drape.position.set(wx + Math.cos(ang) * 1.05 * ws, 4.15 * ws, wz + Math.sin(ang) * 0.95 * ws);
              drape.rotation.y = ang;
              group.add(drape);
              foliageAnimators.push(drape);
            }
          }
          break;
        }
      }
    }
  }

  /* ==========================================================================
   * 【一】R2 电影级前景框景（z > walkBounds.maxZ = 3.0，绝对留空中央通道与四机位视线）
   *   - 4 座对称风化哥特墓园残拱石柱（左中 -6.15 水下古渠墩台 + 右中 +6.15 + 东西两端 ±19.75）
   *   - 缠绕石柱的扭曲枯藤与暗青常春藤叶簇 + 极左右上方探枝垂藤（严禁亮粉）
   *   - InstancedMesh 合批铸铁矛尖墓园矮围栏分段
   * ========================================================================== */

  // 前景残拱柱与石墩通用倒角条石辅助（零 import、严格托管于 tracker）
  function makeChamferedStone(w, h, d, bevel = 0.028) {
    const bv = Math.min(bevel, w * 0.2, h * 0.24, d * 0.24);
    const hw = Math.max(0.015, w * 0.5 - bv);
    const hh = Math.max(0.015, h * 0.5 - bv);
    const innerD = Math.max(0.015, d - bv * 2);
    const sh = new THREE.Shape();
    sh.moveTo(-hw, -hh);
    sh.lineTo(hw, -hh);
    sh.lineTo(hw, hh);
    sh.lineTo(-hw, hh);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: innerD,
      bevelEnabled: true,
      bevelThickness: bv,
      bevelSize: bv,
      bevelSegments: 2,
      curveSegments: 2,
    });
    g.translate(0, 0, -innerD * 0.5);
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  // 三瓣锻铁鸢尾花矛尖（ExtrudeGeometry 倒角浮雕，彻底取代素四棱圆锥！）
  const fleurSpearGeo = (() => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0.145);
    sh.quadraticCurveTo(0.024, 0.085, 0.016, 0.036);
    sh.quadraticCurveTo(0.056, 0.068, 0.066, 0.014);
    sh.quadraticCurveTo(0.044, -0.012, 0.022, -0.004);
    sh.lineTo(0.024, -0.032);
    sh.lineTo(-0.024, -0.032);
    sh.lineTo(-0.022, -0.004);
    sh.quadraticCurveTo(-0.044, -0.012, -0.066, 0.014);
    sh.quadraticCurveTo(-0.056, 0.068, -0.016, 0.036);
    sh.quadraticCurveTo(-0.024, 0.085, 0, 0.145);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.005,
      bevelSegments: 1,
      curveSegments: 8,
    });
    g.translate(0, 0, -0.009);
    g.computeVertexNormals();
    return tracker.geo(g);
  })();

  // 锻铁 S 型优雅卷草饰件（用于前景矮围栏花饰带合批）
  const ironScrollGeo = (() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.125, -0.062, 0),
      new THREE.Vector3(-0.155, -0.012, 0),
      new THREE.Vector3(-0.092, 0.068, 0),
      new THREE.Vector3(0.0, 0.0, 0),
      new THREE.Vector3(0.092, -0.068, 0),
      new THREE.Vector3(0.155, 0.012, 0),
      new THREE.Vector3(0.125, 0.062, 0),
    ]);
    return tracker.geo(new THREE.TubeGeometry(curve, 16, 0.0115, 6, false));
  })();

  // 车削古典铁艺火焰/花苞端柱帽
  const urnFinialCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.056, 0.025),
    new THREE.Vector2(0.034, 0.048),
    new THREE.Vector2(0.052, 0.098),
    new THREE.Vector2(0.040, 0.142),
    new THREE.Vector2(0.014, 0.185),
    new THREE.Vector2(0.002, 0.210),
  ], 10));

  function addForegroundRuinPillarWing(x, z, rotY, opts = {}) {
    const {
      width = 1.86,
      height = 5.45,
      frameWidth = 0.30,
      depth = 0.42,
      inCanal = false,
      hasSconce = true,
      seed = 101,
    } = opts;

    const wing = new THREE.Group();
    wing.position.set(x, -0.10, z);
    wing.rotation.y = rotY;

    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.56,
      color: 0x7b8b9e,
      accentColor: 0x5c6e85,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    // 为残拱石身叠加风化条石凹凸肌理，告别光滑素色面
    if (bumpAshlar && arch && typeof arch.traverse === 'function') {
      arch.traverse((ch) => {
        if (ch && ch.isMesh && ch.material && ch.material.isMeshStandardMaterial && ch.material.metalness < 0.3) {
          ch.material.bumpMap = bumpAshlar;
          ch.material.bumpScale = 0.024;
          if (roughAshlar) ch.material.roughnessMap = roughAshlar;
          ch.material.roughness = 0.80;
          ch.material.needsUpdate = true;
        }
      });
    }
    wing.add(arch);

    // 实心倒角石砌基墩：若位于引水渠槽内则下探至 y = -1.25 直达渠底，彻底杜绝悬浮
    const spanW = width + frameWidth * 2 + 0.42;
    const pierH = inCanal ? 1.48 : 0.68;
    const pierBody = new THREE.Mesh(
      makeChamferedStone(spanW, pierH, depth + 0.44, 0.032),
      mossStoneMat
    );
    pierBody.position.set(0, -pierH * 0.5 + 0.08, 0);
    pierBody.receiveShadow = true;

    const pierCap = new THREE.Mesh(
      makeChamferedStone(spanW + 0.14, 0.14, depth + 0.54, 0.025),
      wetMossCapMat
    );
    pierCap.position.set(0, 0.12, 0);
    wing.add(pierBody, pierCap);

    // 残拱两侧起拱点（y = height * 0.56）增设哥特雕花柱头挑檐线脚 + 柱身正面凹框饰板（彻底告别无柱头素直残拱！）
    const springY = height * 0.56;
    const capBlockGeo = makeChamferedStone(frameWidth + 0.14, 0.14, depth + 0.14, 0.022);
    const neckBlockGeo = makeChamferedStone(frameWidth + 0.08, 0.09, depth + 0.08, 0.016);
    const jambPanelGeo = makeChamferedStone(frameWidth * 0.52, springY * 0.62, 0.04, 0.008);
    [-1, 1].forEach((side) => {
      const jx = side * (width * 0.5 + frameWidth * 0.5);
      const jNeck = new THREE.Mesh(neckBlockGeo, wetMossCapMat);
      jNeck.position.set(jx, springY - 0.06, 0);
      const jCap = new THREE.Mesh(capBlockGeo, mossStoneMat);
      jCap.position.set(jx, springY + 0.04, 0);
      const jPan = new THREE.Mesh(jambPanelGeo, wetMossCapMat);
      jPan.position.set(jx, springY * 0.48, depth * 0.5 + 0.015);
      wing.add(jNeck, jCap, jPan);
    });

    // 拱角底部精雕锻铁鸢尾矛尖栏栅（双道上横梁 + 圆环花饰 + 三瓣鸢尾矛尖）
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.052, 0.062)), ironMat);
    railTop.position.set(0, 0.86, 0);
    const railMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.038, 0.052)), ironMat);
    railMid.position.set(0, 0.68, 0);
    const railBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.042, 0.055)), ironMat);
    railBot.position.set(0, 0.22, 0);
    wing.add(railTop, railMid, railBot);

    const pGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.017, 0.66, 6));
    const grillRingGeo = tracker.geo(new THREE.TorusGeometry(0.066, 0.011, 5, 12));
    for (let i = 0; i < 6; i++) {
      const fx = -width * 0.40 + (i / 5) * width * 0.80;
      const pk = new THREE.Mesh(pGeo, ironMat);
      pk.position.set(fx, 0.55, 0);
      const sp = new THREE.Mesh(fleurSpearGeo, coldSilverMat);
      sp.position.set(fx, 0.90, 0);
      sp.scale.setScalar(0.86);
      wing.add(pk, sp);
      if (i < 5) {
        const gr = new THREE.Mesh(grillRingGeo, ironMat);
        gr.position.set(fx + (width * 0.80) / 10, 0.77, 0);
        wing.add(gr);
      }
    }

    // 缠绕柱身的扭曲黑枯藤（紧贴石柱正面 z = depth*0.5 + 0.055 并沿哥特拱肋轨迹收拢，零离柱浮空与穿石）
    const innerSign = x < 0 ? 1 : -1;
    const jambX = innerSign * (width * 0.5 + frameWidth * 0.5);
    const safeVineZ = depth * 0.5 + 0.055;
    const vineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(jambX + innerSign * 0.08, 0.24, safeVineZ),
      new THREE.Vector3(jambX - innerSign * 0.08, 1.52, safeVineZ + 0.015),
      new THREE.Vector3(jambX + innerSign * 0.07, 2.85, safeVineZ + 0.008),
      new THREE.Vector3(innerSign * (width * 0.5 + frameWidth * 0.08), 4.10, safeVineZ + 0.012),
      new THREE.Vector3(innerSign * (width * 0.29), height - 0.56, safeVineZ),
    ]);
    const vineStem = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(vineCurve, 18, 0.036, 6, false)),
      deadVineMat
    );
    wing.add(vineStem);

    const pillarIvy = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.18,
      height: 2.25,
      depth: 0.36,
      layers: 6,
      color: 0x7498a2,
      swayAmp: 0.052,
      seed,
      withShadow: false,
    });
    applyMoonlitFoliageEdge(pillarIvy, { emissiveHex: 0x26415c, emissiveInt: 0.22, alphaTest: 0.36 });
    pillarIvy.position.set(jambX * 0.76, height * 0.78, depth * 0.5 + 0.08);
    wing.add(pillarIvy);
    foliageAnimators.push(pillarIvy);

    // 内侧柱身优雅弯臂暗铁壁灯（零 PointLight，背板与卷草斜撑深锚石柱表面，六棱护笼灯室 + 钟形顶盖，柔琥珀芯光防过曝）
    if (hasSconce) {
      const mountX = jambX - innerSign * 0.06;
      const wallZ = depth * 0.5;
      const sconceBackPlate = new THREE.Mesh(makeChamferedStone(0.14, 0.32, 0.06, 0.012), ironMat);
      sconceBackPlate.position.set(mountX, 2.42, wallZ + 0.025);
      const sCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(mountX, 2.48, wallZ + 0.02),
        new THREE.Vector3(jambX - innerSign * 0.22, 2.66, wallZ + 0.055),
        new THREE.Vector3(jambX - innerSign * 0.34, 2.70, wallZ + 0.065),
        new THREE.Vector3(jambX - innerSign * 0.34, 2.61, wallZ + 0.065),
      ]);
      const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sCurve, 12, 0.016, 6, false)), ironMat);
      const braceCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(mountX, 2.30, wallZ + 0.025),
        new THREE.Vector3(jambX - innerSign * 0.16, 2.38, wallZ + 0.045),
        new THREE.Vector3(jambX - innerSign * 0.24, 2.58, wallZ + 0.058),
      ]);
      const brace = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(braceCurve, 10, 0.011, 5, false)), ironMat);
      const lx = jambX - innerSign * 0.34;
      const lz = wallZ + 0.065;
      const cap = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.125, 0.0),
        new THREE.Vector2(0.095, 0.045),
        new THREE.Vector2(0.042, 0.10),
        new THREE.Vector2(0.002, 0.135),
      ], 6)), ironMat);
      cap.position.set(lx, 2.55, lz);
      const flameCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.074, 0.054, 0.175, 6)), sconceGlowMat);
      flameCore.position.set(lx, 2.46, lz);
      const ribGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.185, 5));
      for (let r = 0; r < 6; r++) {
        const ra = (r / 6) * Math.PI * 2;
        const rib = new THREE.Mesh(ribGeo, ironMat);
        rib.position.set(lx + Math.cos(ra) * 0.068, 2.46, lz + Math.sin(ra) * 0.068);
        wing.add(rib);
      }
      const baseCup = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.066, 0.068, 6)), ironMat);
      baseCup.rotation.x = Math.PI;
      baseCup.position.set(lx, 2.34, lz);
      wing.add(sconceBackPlate, arm, brace, cap, flameCore, baseCup);
    }

    group.add(wing);
    return wing;
  }

  // 主画面左右对称残拱柱（轻度收窄外推，构图利落且全 4 机位零遮挡、零藤穿石）
  addForegroundRuinPillarWing(-6.35, fgEdgeZ + 1.85, 0.50, { width: 1.84, height: 5.45, inCanal: true, seed: 111 });
  addForegroundRuinPillarWing(5.85, fgEdgeZ + 1.85, -0.50, { width: 1.84, height: 5.45, inCanal: false, seed: 121 });

  // 东西两端对称收边残拱柱（左柱适度外移至 -20.55 干净框边，绝不切进开场主视野）
  addForegroundRuinPillarWing(-20.55, fgEdgeZ + 1.65, 0.46, { width: 1.84, height: 5.35, hasSconce: false, seed: 131 });
  addForegroundRuinPillarWing(20.35, fgEdgeZ + 1.65, -0.46, { width: 1.84, height: 5.35, hasSconce: false, seed: 141 });

  // 极左右上方斜探入角的风化枯枝 + 暗青冷杉/常春藤垂藤（纯冷冽暗青与霜白，绝无亮粉）
  function addOverhangingDeadBough({ rootX, rootY, rootZ, dirSign, seedBase, reach = 3.25 }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.38, 0.20),
      new THREE.Vector3(dirSign * reach * 0.38, 0.08, 0.04),
      new THREE.Vector3(dirSign * reach * 0.72, -0.24, -0.16),
      new THREE.Vector3(dirSign * reach, -0.46, -0.32),
    ]);
    const mainB = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 12, 0.085, 6, false)), deadVineMat);
    pivot.add(mainB);

    const canopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.65,
      height: 1.65,
      depth: 1.48,
      layers: 7,
      color: 0x86aac0,
      swayAmp: 0.048,
      seed: seedBase + 1,
      withShadow: false,
    });
    applyMoonlitFoliageEdge(canopy, { emissiveHex: 0x2d4a69, emissiveInt: 0.24, alphaTest: 0.36 });
    canopy.position.set(dirSign * reach * 0.74, -0.22, -0.18);
    pivot.add(canopy);
    foliageAnimators.push(canopy);

    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.55,
      height: 2.45,
      depth: 0.44,
      layers: 6,
      color: 0x7aa0ac,
      swayAmp: 0.068,
      seed: seedBase + 2,
      withShadow: false,
    });
    applyMoonlitFoliageEdge(vine, { emissiveHex: 0x315070, emissiveInt: 0.26, alphaTest: 0.36 });
    vine.position.set(dirSign * reach * 0.86, -0.24, -0.30);
    pivot.add(vine);
    foliageAnimators.push(vine);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  // 枯枝根部精准锚固于 4 座前景残拱柱顶肩部外侧（彻底告别半空凭空生藤悬垂！）
  addOverhangingDeadBough({ rootX: -7.15, rootY: 5.18, rootZ: fgEdgeZ + 1.92, dirSign: 1, seedBase: 201, reach: 2.85 });
  addOverhangingDeadBough({ rootX: 6.65, rootY: 5.18, rootZ: fgEdgeZ + 1.92, dirSign: -1, seedBase: 211, reach: 2.80 });
  addOverhangingDeadBough({ rootX: -21.35, rootY: 5.05, rootZ: fgEdgeZ + 1.72, dirSign: 1, seedBase: 221, reach: 2.65 });
  addOverhangingDeadBough({ rootX: 21.15, rootY: 5.05, rootZ: fgEdgeZ + 1.72, dirSign: -1, seedBase: 231, reach: 2.65 });

  // 前景铸铁鸢尾矛尖卷草墓园矮围栏分段（对照 1.65m 主角校准至优雅齐腰 1.06m 高度 + 倒角石基压顶 + 双道上横梁夹嵌 S 卷草 + 三瓣鸢尾矛尖 + 车削古典铁艺花苞端柱帽！）
  const lowFenceBays = [
    [-18.6, -15.3],
    [-14.5, -11.9],
    [-4.25, -1.65],
    [-1.15, 1.35],
  ];
  const barList = [];
  const picketList = [];
  const spearList = [];
  const scrollList = [];
  const endPostList = [];
  const railZ = fgEdgeZ + 0.02;

  for (let b = 0; b < lowFenceBays.length; b++) {
    const [x0, x1] = lowFenceBays[b];
    const len = x1 - x0;
    const mid = (x0 + x1) * 0.5;

    // 阶梯倒角青石基座 + 压顶线脚（稳固承托铁艺栏栅，绝不裸插泥地）
    const stonePlinth = new THREE.Mesh(makeChamferedStone(len + 0.28, 0.16, 0.28, 0.024), mossStoneMat);
    stonePlinth.position.set(mid, 0.08, railZ);
    stonePlinth.receiveShadow = true;
    const stoneCap = new THREE.Mesh(makeChamferedStone(len + 0.22, 0.075, 0.24, 0.018), wetMossCapMat);
    stoneCap.position.set(mid, 0.19, railZ);
    stoneCap.receiveShadow = true;
    group.add(stonePlinth, stoneCap);

    // 三道锻铁横梁（顶栏 y=0.92、花饰下栏 y=0.72、底栏 y=0.28）
    barList.push({ x: mid, y: 0.92, z: railZ, sx: len, sy: 0.048, sz: 0.058 });
    barList.push({ x: mid, y: 0.72, z: railZ, sx: len, sy: 0.040, sz: 0.050 });
    barList.push({ x: mid, y: 0.28, z: railZ, sx: len, sy: 0.042, sz: 0.054 });
    endPostList.push({ x: x0, z: railZ });
    endPostList.push({ x: x1, z: railZ });

    const count = Math.max(7, Math.round(len / 0.26));
    const step = (len - 0.22) / Math.max(1, count - 1);
    for (let i = 0; i < count; i++) {
      const px = x0 + 0.11 + i * step;
      picketList.push({ x: px, y: 0.58, z: railZ });
      spearList.push({ x: px, y: 0.95, z: railZ });
      if (i < count - 1 && i % 2 === 0) {
        scrollList.push({ x: px + step * 0.5, y: 0.82, z: railZ });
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

  buildInstanced(new THREE.BoxGeometry(1, 1, 1), ironMat, barList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(new THREE.CylinderGeometry(0.015, 0.017, 0.72, 6), ironMat, picketList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  // 注意 fleurSpearGeo 与 ironScrollGeo 已托管于 tracker.geo，直接构建 InstancedMesh 不重复注册
  if (spearList.length) {
    const spInst = new THREE.InstancedMesh(fleurSpearGeo, coldSilverMat, spearList.length);
    for (let i = 0; i < spearList.length; i++) {
      tmpObj.position.set(spearList[i].x, spearList[i].y, spearList[i].z);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.scale.setScalar(0.92);
      tmpObj.updateMatrix();
      spInst.setMatrixAt(i, tmpObj.matrix);
    }
    spInst.instanceMatrix.needsUpdate = true;
    group.add(spInst);
  }
  if (scrollList.length) {
    const scInst = new THREE.InstancedMesh(ironScrollGeo, ironMat, scrollList.length);
    for (let i = 0; i < scrollList.length; i++) {
      tmpObj.position.set(scrollList[i].x, scrollList[i].y, scrollList[i].z);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.scale.set(0.88, 1.05, 1.0);
      tmpObj.updateMatrix();
      scInst.setMatrixAt(i, tmpObj.matrix);
    }
    scInst.instanceMatrix.needsUpdate = true;
    group.add(scInst);
  }

  // 倒角铸铁端柱 + 线脚柱头 + 车削古典铁艺火焰花苞端帽（总高 ~1.20m，精致收束每段矮围栏）
  const endPostBaseGeo = makeChamferedStone(0.14, 0.14, 0.14, 0.018);
  const endPostBodyGeo = makeChamferedStone(0.102, 0.86, 0.102, 0.016);
  const endPostCollarGeo = makeChamferedStone(0.145, 0.075, 0.145, 0.016);
  for (let i = 0; i < endPostList.length; i++) {
    const ep = endPostList[i];
    const base = new THREE.Mesh(endPostBaseGeo, ironMat);
    base.position.set(ep.x, 0.24, ep.z);
    const post = new THREE.Mesh(endPostBodyGeo, ironMat);
    post.position.set(ep.x, 0.65, ep.z);
    const collar = new THREE.Mesh(endPostCollarGeo, ironMat);
    collar.position.set(ep.x, 1.02, ep.z);
    const cap = new THREE.Mesh(urnFinialCapGeo, coldSilverMat);
    cap.position.set(ep.x, 1.055, ep.z);
    group.add(base, post, collar, cap);
  }

  /* ==========================================================================
   * 【二】R3 中景建筑与引水渠结构精修（已移除冲突涵洞二券/平顶板与拱桥重拱，仅保留有机垂藤与门拱精修）
   * ========================================================================== */

  // 1. 西林引水渠上游单拱涵洞檐下垂落暗青湿藤（贴合 graveyard_manor.js 统一石拱涵洞 y≈3.08 压顶）
  const culvertIvyGroup = new THREE.Group();
  culvertIvyGroup.position.set(-8.0, 0, -11.55);
  [
    { x: -2.95, y: 3.04, h: 1.95, w: 1.25 },
    { x: 0.35, y: 3.12, h: 1.15, w: 1.10 },
    { x: 2.85, y: 3.04, h: 2.10, w: 1.32 },
  ].forEach((vc, idx) => {
    const cv = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: vc.w,
      height: vc.h,
      depth: 0.34,
      layers: 5,
      color: 0x3e5e5c,
      swayAmp: 0.044,
      seed: 310 + idx * 13,
      withShadow: false,
    });
    cv.position.set(vc.x, vc.y, 0.06);
    culvertIvyGroup.add(cv);
    foliageAnimators.push(cv);
  });
  group.add(culvertIvyGroup);

  // 2. R6 苍白与深蓝悼念织带挂幡（已彻底移除与基底 sideGate/roadGate 重叠的冲突双拱及穿古墓护翼，
  //    所有挂幡严格锚定于基底真实石墩立面，零重拱、零穿墓、零悬空）
  const mourningBanners = [
    // 东侧雾锁石拱牌门 roadGate 双石墩西立面（深午夜蓝 + 银白冰晶纹章，面向墓园内部）
    { x: 18.72, y: 3.38, z: -1.55, ry: -Math.PI * 0.5, w: 0.54, h: 1.88, p: '#18294d', a: '#cbd5e1', emblem: 'crystal' },
    { x: 18.72, y: 3.38, z: 2.35, ry: -Math.PI * 0.5, w: 0.54, h: 1.88, p: '#18294d', a: '#cbd5e1', emblem: 'crystal' },
    // 墓园后围栏豁口双石柱（苍白悼念织带 + 暗银蓝边）
    { x: 6.20, y: 2.52, z: -3.00, ry: 0.0, w: 0.44, h: 1.48, p: '#d5e0ee', a: '#475569', emblem: 'fleur' },
    { x: 13.40, y: 2.52, z: -3.00, ry: 0.0, w: 0.44, h: 1.48, p: '#d5e0ee', a: '#475569', emblem: 'fleur' },
    // 雪林小边门 sideGate 双石墩正面深蓝悼带
    { x: -1.98, y: 2.94, z: -2.62, ry: 0.0, w: 0.44, h: 1.56, p: '#1d325e', a: '#bfdbfe', emblem: 'crystal' },
    { x: 0.78, y: 2.94, z: -2.62, ry: 0.0, w: 0.44, h: 1.56, p: '#1d325e', a: '#bfdbfe', emblem: 'crystal' },
  ];
  for (let i = 0; i < mourningBanners.length; i++) {
    const bc = mourningBanners[i];
    const bn = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bc.w,
      height: bc.h,
      primaryColor: bc.p,
      accentColor: bc.a,
      emblem: bc.emblem,
      swallowtail: true,
      fringe: bc.w >= 0.50,
      withRod: true,
      anchor: 'top',
    });
    bn.position.set(bc.x, bc.y, bc.z);
    if (bc.ry) bn.rotation.y = bc.ry;
    group.add(bn);
    bannerAnimators.push({ banner: bn, phase: i * 1.05 });
  }

  /* ==========================================================================
   * 【三】R4 月映积水镜滩、苔石墓道修边与全场接触阴影扎根
   * ========================================================================== */

  // 1. 4 处清冷温润湿露水滩（粗糙度 >= 0.44、压低镜面清漆与环境反射，彻底消灭 props 左下石板死白过曝反光点与黑机油感）
  const puddleConfigs = [
    { x: -15.10, z: 1.62, rx: 1.24, rz: 0.58, col: 0x5c7ea8, lampCol: 0x4c6e98, baseOp: 0.24, seed: 41 },
    { x: -2.35, z: 1.65, rx: 1.38, rz: 0.68, col: 0x6488b4, lampCol: 0x5478a4, baseOp: 0.26, seed: 53 },
    { x: 6.35, z: 0.92, rx: 1.44, rz: 0.70, col: 0x688db8, lampCol: 0x587ca8, baseOp: 0.26, seed: 67 },
    { x: 15.65, z: 1.18, rx: 1.32, rz: 0.64, col: 0x5e82ae, lampCol: 0x5074a0, baseOp: 0.24, seed: 79 },
  ];
  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      lampColor: pc.lampCol,
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.024,
    });
    // 强制提高粗糙度下限并压低 clearcoat / envMapIntensity，杜绝点光源在湿石板上烧出死白镜面点与黑机油斑块
    if (puddle.material) {
      puddle.material.roughness = 0.44;
      puddle.material.metalness = 0.04;
      puddle.material.clearcoat = 0.14;
      puddle.material.clearcoatRoughness = 0.48;
      puddle.material.reflectivity = 0.22;
      puddle.material.envMapIntensity = 0.24;
      puddle.material.opacity = 0;
      puddle.material.needsUpdate = true;
    }
    puddle.position.set(pc.x, 0, pc.z);
    puddle.visible = false;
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

  // 2. 苔石墓道修边条石（InstancedMesh 合批，严格避开白色祭坛石台、界碑石座、门墩与桥柱，彻底清零蓝灰条石斜穿祭坛！）
  const curbBlocks = [];
  const addCurbRun = (x0, x1, z, skipRanges = []) => {
    const count = Math.max(2, Math.floor((x1 - x0) / 1.15));
    const step = (x1 - x0) / count;
    for (let i = 0; i < count; i++) {
      const cx = x0 + (i + 0.5) * step;
      const halfSpan = step * 0.48;
      let blocked = false;
      for (let s = 0; s < skipRanges.length; s++) {
        if (cx + halfSpan > skipRanges[s][0] && cx - halfSpan < skipRanges[s][1]) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      curbBlocks.push({
        x: cx,
        z: z + (((i * 19) % 5) - 2) * 0.008,
        sx: step * 0.90,
        sy: 0.085 + (i % 3) * 0.012,
        sz: 0.22 + (i % 2) * 0.02,
        ry: (((i * 7) % 5) - 2) * 0.010,
      });
    }
  };
  // 北缘条石：严格绕开利维莫尔镇旧界碑 [-19.8,-18.3]、西桥墩 [-12.2,-11.0]、西门北柱 [0.95,2.25]、献花石龛白色祭坛石台 [12.80,14.80]
  addCurbRun(-18.2, -12.15, -1.78);
  addCurbRun(-19.2, -12.15, 2.58);
  addCurbRun(-3.85, -2.15, -1.78);
  addCurbRun(2.30, 18.6, -1.78, [[12.80, 14.80]]);
  // 南缘条石：严格绕开西门南柱 [0.95,2.25] 与桥东柱 [-4.95,-3.85]
  addCurbRun(-3.85, 18.6, 2.58, [[0.95, 2.25]]);

  const curbStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8091a8,
    bumpMap: bumpAshlar,
    bumpScale: 0.038,
    roughnessMap: roughAshlar,
    roughness: roughAshlar ? 0.96 : 0.86,
    metalness: 0.02,
    envMapIntensity: 0.22,
  }));
  const curbInst = buildInstanced(new THREE.BoxGeometry(1, 1, 1), curbStoneMat, curbBlocks, (o, it) => {
    o.position.set(it.x, it.sy * 0.5, it.z);
    o.rotation.y = it.ry;
    o.scale.set(it.sx, it.sy, it.sz);
  });
  if (curbInst) {
    const curbCol = new THREE.Color();
    for (let i = 0; i < curbBlocks.length; i++) {
      const h1 = Math.abs(Math.sin(i * 12.9898 + 4.1414) * 43758.5453) % 1;
      const h2 = Math.abs(Math.sin(i * 78.233 + 1.618) * 19341.271) % 1;
      // 单块路缘条石 ±10% 确定性明暗微差 + 微妙冷青/风化灰暖温抖动
      const shade = 0.87 * (0.90 + h1 * 0.20);
      const temp = (h2 - 0.5) * 0.055;
      curbCol.setRGB(
        Math.min(1.0, shade * (0.96 + temp)),
        Math.min(1.0, shade * 0.98),
        Math.min(1.0, shade * (1.02 - temp))
      );
      curbInst.setColorAt(i, curbCol);
    }
    if (curbInst.instanceColor) curbInst.instanceColor.needsUpdate = true;
  }

  // 3. 全场关键石柱/墓碑/石灯/门墩/枯柳/苔石接触阴影贴花（彻底去悬浮）
  function addShadow(x, z, w, d, opacity = 0.44, shape = 'oval', y = 0.011) {
    const sh = H.createContactShadowDecal(tracker, { width: w, depth: d, opacity, y, shape, color: 0x0b1220 });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // 主碑三级石阶底
  addShadow(9.8, -4.2, 6.2, 4.1, 0.52, 'rect', 0.014);
  // 16 座古墓碑与石棺底（同步重排净空后的精确坐标）
  [
    [-16.15, -5.75, 1.4, 1.0], [-13.1, -4.8, 1.45, 0.9], [-17.6, -8.2, 1.45, 0.9], [-3.4, -4.4, 1.4, 1.0],
    [3.20, -4.85, 1.5, 0.9], [5.35, -6.75, 1.4, 1.0], [5.60, -4.95, 2.6, 1.5], [11.75, -10.85, 1.4, 1.4],
    [12.45, -6.95, 1.4, 1.0], [13.05, -10.65, 1.5, 0.9], [20.15, -4.45, 1.4, 1.4], [11.1, -8.1, 2.6, 1.5],
    [8.3, -8.4, 1.5, 0.9], [20.15, -8.65, 1.4, 1.0], [9.7, -9.85, 1.45, 0.9], [13.8, -2.45, 1.8, 1.65],
  ].forEach(([tx, tz, tw, td]) => addShadow(tx, tz, tw, td, 0.44, 'rect'));

  // 8 座墓园围栏石柱 + 3 处出口门墩 + 4 座桥头石墩（精准对齐新桥 4 角柱世界坐标）
  [
    [1.6, -3.35], [6.2, -3.35], [13.4, -3.35], [18.6, -3.35],
    [1.6, -1.35], [1.6, 2.35], [7.6, 3.85], [11.8, 3.85],
    [-19.1, -1.35], [-1.95, -2.95], [0.75, -2.95], [19.25, -1.55], [19.25, 2.35],
    [-11.62, -1.26], [-11.62, 1.66], [-4.38, -1.26], [-4.38, 1.66],
  ].forEach(([px, pz]) => addShadow(px, pz, 1.18, 1.18, 0.44, 'rect'));

  // 4 盏哥特墓园石灯柱（已移除碰撞的 -3.9,-1.8）+ 3 棵枯柳 + 6 块前景苔石底（同步避开前景铁围栏）
  [[2.4, -2.6], [7.4, -3.1], [12.2, -3.1], [16.2, -2.5]].forEach(([lx, lz]) => {
    addShadow(lx, lz, 0.96, 0.96, 0.40, 'rect');
  });
  [[6.4, -8.6], [16.25, -10.35], [2.15, -6.15]].forEach(([wx, wz]) => addShadow(wx, wz, 2.2, 2.2, 0.42, 'oval'));
  [[-16.2, 4.38], [-12.1, 4.48], [-3.8, 4.42], [0.8, 4.42], [8.8, 4.38], [16.6, 4.25]].forEach(([rx, rz]) => {
    addShadow(rx, rz, 1.35, 1.05, 0.36, 'oval');
  });
  // 西岸旧矮石墙与东侧锻铁石基围栏条状接地 AO
  addShadow(-17.1, -6.5, 3.3, 0.92, 0.42, 'rect');
  addShadow(-13.15, -6.5, 2.6, 0.90, 0.40, 'rect');
  addShadow(3.9, -3.35, 4.4, 0.84, 0.38, 'rect');
  addShadow(16.0, -3.35, 5.2, 0.84, 0.38, 'rect');

  /* ==========================================================================
   * 【四】R7 苍蓝幽雾微尘、银月光斑与低空缓行墓园地面幽雾带
   * ========================================================================== */

  const dustConfigs = [
    // 西林引水渠桥洞与案发泥径苍蓝微尘
    {
      x: -10.5, y: 2.55, z: -1.15, rz: -0.18,
      opts: { count: 72, width: 8.6, height: 4.8, depth: 4.4, colors: [0xbae6fd, 0xdbeafe, 0x93c5fd, 0xc7d2fe], size: 20, opacity: 0.66, speed: 0.24, seed: 901 },
    },
    // 中央雪林小边门与罗文东岸冷月微尘
    {
      x: -1.2, y: 2.75, z: -1.85, rz: -0.14,
      opts: { count: 56, width: 6.4, height: 4.6, depth: 3.8, colors: [0x93c5fd, 0xe0f2fe, 0xbae6fd, 0xdbeafe], size: 19, opacity: 0.62, speed: 0.22, seed: 902 },
    },
    // 公爵主碑与哀悼天使上方银蓝光尘
    {
      x: 9.8, y: 3.65, z: -3.25, rz: -0.12,
      opts: { count: 78, width: 7.8, height: 5.8, depth: 4.2, colors: [0xe0f2fe, 0xbae6fd, 0xc4b5fd, 0x93c5fd], size: 22, opacity: 0.72, speed: 0.26, seed: 903 },
    },
    // 墓园东段献花碑与古墓林冷雾尘
    {
      x: 15.2, y: 2.65, z: -2.25, rz: 0.14,
      opts: { count: 48, width: 5.8, height: 4.4, depth: 3.6, colors: [0xdbeafe, 0xbae6fd, 0xfef3c7, 0x93c5fd], size: 18, opacity: 0.60, speed: 0.22, seed: 904 },
    },
  ];

  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  // 低空缓行墓园地面苍蓝幽雾带（3 层柔边水平漂移雾纱，贴地 y = 0.16..0.34）
  const veilTex = createGroundMistVeilTex(THREE, tracker);
  if (veilTex) {
    const veilGeo = tracker.geo(new THREE.PlaneGeometry(14.5, 5.2));
    veilGeo.rotateX(-Math.PI * 0.5);
    [
      { x: -12.5, y: 0.16, z: -1.35, speed: 0.22, amp: 2.2, baseOp: 0.26 },
      { x: 1.8, y: 0.22, z: -2.15, speed: 0.18, amp: 2.6, baseOp: 0.28 },
      { x: 11.4, y: 0.28, z: -3.05, speed: 0.16, amp: 2.4, baseOp: 0.30 },
    ].forEach((vc, idx) => {
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: veilTex,
        color: 0x8bb6e8,
        transparent: true,
        opacity: vc.baseOp,
        depthWrite: false,
      }));
      const mesh = new THREE.Mesh(veilGeo, mat);
      mesh.position.set(vc.x, vc.y, vc.z);
      group.add(mesh);
      mistVeils.push({ mesh, mat, baseX: vc.x, speed: vc.speed, amp: vc.amp, baseOp: vc.baseOp, phase: idx * 2.1 });
    });
  }

  /* ==========================================================================
   * 【五】动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */

  let prevPlayerX = null;
  let prevPlayerZ = null;
  const puddleEnvScratch = { nightFactor: 0, duskFactor: 0, sunFactor: 0, rainIntensity: 0 };

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.28;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const fog = safeEnv.fogDensity || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 前景壁灯暖琥珀微光呼吸（克制不裁剪纯白）
    sconceGlowMat.emissiveIntensity = Math.min(1.08, 0.48 + dusk * 0.38 + night * 0.48 + lightning * 0.35
      + Math.sin(elapsed * 3.1) * 0.08);

    // 2. 暗青常春藤、冷杉枯枝与雾柳垂帘随夜风轻摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.012 + wind * 0.028;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.05 + wind * 1.2) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.78 + bs.seed) * boughAmp * 0.42;
    }

    // 3. 苍白与深蓝悼念织带挂幡微风摇曳
    const bannerStr = 0.42 + wind * 1.35;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStr);
    }

    // 4. 4 处清冷月映积水镜滩：柔化夜间暖黄反光条纹，联动雨势与主角踏水涟漪
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    const weatherStr = String(safeEnv.weather || '').toLowerCase();
    const isWet = weatherStr !== 'clear' && rain >= 0.05;
    const wetBlend = isWet ? Math.min(1, (rain - 0.04) / 0.42) : 0;

    puddleEnvScratch.nightFactor = night * 0.10;
    puddleEnvScratch.duskFactor = dusk * 0.12;
    puddleEnvScratch.sunFactor = safeEnv.sunFactor || 0;
    puddleEnvScratch.rainIntensity = isWet ? rain : 0;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.visible = isWet;
      if (!isWet) {
        if (pe.puddle.material) pe.puddle.material.opacity = 0;
        continue;
      }
      pe.puddle.update(elapsed, puddleEnvScratch);
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.36, pe.baseOp * (0.76 + rain * 0.32 + night * 0.06) * wetBlend);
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

    // 5. 苍蓝幽雾微尘粒子与低空缓行地面幽雾带
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
    for (let i = 0; i < mistVeils.length; i++) {
      const mv = mistVeils[i];
      mv.mesh.position.x = mv.baseX + Math.sin(elapsed * mv.speed * (0.65 + wind) + mv.phase) * mv.amp;
      mv.mat.opacity = Math.min(0.52, mv.baseOp * (0.72 + fog * 0.72 + night * 0.24));
    }
  }

  function dispose() {
    for (let i = 0; i < maskedItems.length; i++) {
      try {
        maskedItems[i].obj.visible = maskedItems[i].prevVisible;
      } catch (_) {}
    }
    maskedItems.length = 0;
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    mistVeils.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
