/**
 * layers/hallway/near.js — 场景 #3「公爵府 · 祖先画廊长廊」近景框景与中景建筑精修层
 * 职责：
 *  1. 近景拱廊景深框景（z > walkBounds.maxZ + 0.5，留空中央视野）：
 *     五跨连续斜角哥特石拱廊 + 多阶古典倒角收分柱头（H.applyVerticalCavityAO）+ 素雅深皇家蓝单金滚边丝绒垂帘
 *     （丝绒 sheen + 顶点褶皱 AO）+ 上缘拱肩饰带与锻金束带，构建 HD-2D 移轴立体前景框架。
 *  2. 中景画廊立面与地坪精修：
 *     - 后墙 5 扇极简冰晶菱格高窗配对盲拱间增设哥特尖拱盲窗石肋；
 *     - 运用 worldTex.normals/bumps/roughness 的 plaster / marble 整石微颗粒 PBR（normalScale >= 0.45）精修齿饰檐口、护墙大理石浮雕板与壁柱线脚；
 *     - 东西端墙、后墙翼段、中景柱间与近景拱柱垂挂维斯特利亚公爵长廊极简丝绒挂毯（H.createHeraldicBannerMesh + banner_vesteria_hallway）；
 *     - 为 11 根壁柱、花园双柱、4 尊骑士铠甲底座、边桌、火盆、长凳、机关立柱及 48 米绯红长毯两侧
 *       补充精准接触阴影贴片（H.createContactShadowDecal）与 23 组低矮金铜压毯杆精雕配件。
 *  3. 严守只增不减、不阻挡主通道/11 出口/5 机关/NPC，所有资源归 H.createTracker() 托管。
 */

export function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'hallway_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -24,
    maxX: 24,
    minZ: -2.6,
    maxZ: 2.8,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 0.5），计入斜角倒角厚度后仍清晰避开 z=3.65 收边沿并落于 z<=5.4 地坪之上
  const frontArchZ = Math.max((walkBounds.maxZ || 2.8) + 1.52, 4.32);

  // 安全克隆共享 PBR 纹理以配置独立平铺倍率，绝不污染 worldTex 共享实例
  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const plasterNormal = worldTex && worldTex.normals ? worldTex.normals.plaster : null;
  const plasterBump = worldTex && worldTex.bumps ? worldTex.bumps.plaster : null;
  const plasterRough = worldTex && worldTex.roughness ? worldTex.roughness.plaster : null;
  const marbleNormal = worldTex && worldTex.normals ? worldTex.normals.marble : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const ironNormal = worldTex && worldTex.normals ? worldTex.normals.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;
  const tapestryNormal = worldTex && worldTex.normals ? worldTex.normals.tapestry : null;
  const tapestryRough = worldTex && worldTex.roughness ? worldTex.roughness.tapestry : null;

  // 纯净整石微颗粒通道构造器（石材微凹凸法线 normalScale >= 0.45，杜绝光秃白橡皮泥感）
  function makeStoneSurface(kind = 'plaster', rx = 1, ry = 1, ns = 0.50, bumpScale = 0.022) {
    const isMarble = kind === 'marble';
    const baseN = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
    const baseB = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
    const baseR = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
    const tiled = rx !== 1 || ry !== 1;
    const nMap = baseN ? (tiled ? cloneRepeatMap(baseN, rx, ry) : baseN) : null;
    const bMap = !nMap && baseB ? (tiled ? cloneRepeatMap(baseB, rx, ry) : baseB) : null;
    const rMap = baseR ? (tiled ? cloneRepeatMap(baseR, rx, ry) : baseR) : null;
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

  // 将 H.createExtrudedGothicArch 生成的拱框/窗套/柱头材质切换为清晰微凹凸整石 PBR（normalScale >= 0.45）
  function refineArchStone(arch, kind = 'plaster') {
    if (!arch || !arch.stoneMat) return arch;
    const sm = arch.stoneMat;
    const isMarble = kind === 'marble';
    const nMap = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
    const bMap = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
    const rMap = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
    if (nMap) {
      sm.normalMap = nMap;
      sm.normalScale = new THREE.Vector2(isMarble ? 0.46 : 0.50, isMarble ? 0.46 : 0.50);
      sm.bumpMap = null;
      sm.bumpScale = 0;
    } else {
      sm.normalMap = null;
      sm.bumpMap = bMap || null;
      sm.bumpScale = 0.022;
    }
    sm.roughnessMap = rMap || null;
    sm.roughness = isMarble ? 0.42 : 0.72;
    sm.metalness = isMarble ? 0.04 : 0.03;
    sm.needsUpdate = true;
    return arch;
  }

  // 统一柔和冷蓝接缝垂直腔体 AO 烘焙助手（石材最低明度严格 >= 0.72，绝不产生发黑污带！）
  function bakeStoneAO(geo, opts = {}) {
    if (!geo) return geo;
    if (typeof H.applyVerticalCavityAO === 'function') {
      const isCloth = !!opts.isCloth;
      const safeMaxDarken = isCloth
        ? Math.min(0.28, Number(opts.maxDarken) || 0.26)
        : Math.min(0.24, Number(opts.maxDarken) || 0.22);
      H.applyVerticalCavityAO(geo, {
        shadowColor: isCloth ? 0x1d3162 : 0x8ba3c4,
        bottomBand: 0.16,
        bottomStrength: 0.14,
        topBand: 0.12,
        topStrength: 0.10,
        downwardStrength: 0.16,
        ...opts,
        maxDarken: safeMaxDarken,
      });
      if (!isCloth && geo.attributes && geo.attributes.color) {
        const col = geo.attributes.color;
        for (let i = 0; i < col.count; i++) {
          col.setXYZ(
            i,
            Math.max(0.74, col.getX(i)),
            Math.max(0.75, col.getY(i)),
            Math.max(0.78, col.getZ(i))
          );
        }
        col.needsUpdate = true;
      }
    } else if (geo.attributes && geo.attributes.position && !geo.attributes.color) {
      const cnt = geo.attributes.position.count;
      const white = new Float32Array(cnt * 3);
      white.fill(1.0);
      geo.setAttribute('color', new THREE.BufferAttribute(white, 3));
    }
    return geo;
  }

  // 古典多段倒角收分线脚石板几何体（ExtrudeGeometry 3 段倒角 + 柔和腔体 AO）
  function createBeveledSlabGeo(w, h, d, bevel = 0.020, segs = 3, aoOpts = null) {
    const b = Math.min(bevel, w * 0.22, h * 0.36, d * 0.22);
    const iw = Math.max(0.01, w - b * 2);
    const id = Math.max(0.01, d - b * 2);
    const ih = Math.max(0.008, h - b * 2);
    const s = new THREE.Shape();
    s.moveTo(-iw * 0.5, -id * 0.5);
    s.lineTo(iw * 0.5, -id * 0.5);
    s.lineTo(iw * 0.5, id * 0.5);
    s.lineTo(-iw * 0.5, id * 0.5);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: ih,
      bevelEnabled: true,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: segs,
      curveSegments: 4,
    });
    g.rotateX(-Math.PI * 0.5);
    g.translate(0, -ih * 0.5, 0);
    g.computeVertexNormals();
    return tracker.geo(bakeStoneAO(g, aoOpts || {
      bottomBand: 0.24,
      bottomStrength: 0.14,
      topBand: 0.14,
      topStrength: 0.08,
      downwardStrength: 0.16,
      maxDarken: 0.22,
    }));
  }

  // =========================================================================
  // 共享 PBR 哑光颗粒石材（roughness 0.68–0.78 + 柔和 vertexColors AO）、哑缎大理石（0.38–0.44）与古董拉丝锻金材质库
  // =========================================================================
  const mats = {
    carvedStoneRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xecf2fa,
      ...makeStoneSurface('plaster', 1, 1, 0.48, 0.020),
      roughness: 0.72,
      metalness: 0.03,
      vertexColors: true,
    })),
    carvedStoneTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2eaf6,
      ...makeStoneSurface('plaster', 1, 1, 0.48, 0.020),
      roughness: 0.68,
      metalness: 0.03,
      vertexColors: true,
    })),
    carvedStoneGroove: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e3f2,
      ...makeStoneSurface('plaster', 1, 1, 0.48, 0.020),
      roughness: 0.78,
      metalness: 0.03,
      vertexColors: true,
    })),
    carvedStoneFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5edf8,
      ...makeStoneSurface('plaster', 14, 1, 0.46, 0.020),
      roughness: 0.74,
      metalness: 0.03,
      vertexColors: true,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf1f6fd,
      ...makeStoneSurface('marble', 1, 1, 0.46, 0.018),
      roughness: 0.38,
      metalness: 0.04,
      vertexColors: true,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdde7f5,
      ...makeStoneSurface('marble', 1, 1, 0.48, 0.020),
      roughness: 0.44,
      metalness: 0.04,
      vertexColors: true,
    })),
    gildedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc5a154,
      ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
      ...(ironRough ? { roughnessMap: ironRough } : {}),
      roughness: 0.28,
      metalness: 0.90,
      envMapIntensity: 1.35,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8a6938,
      ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.34, 0.34) } : {}),
      ...(ironRough ? { roughnessMap: ironRough } : {}),
      roughness: 0.34,
      metalness: 0.88,
      envMapIntensity: 1.25,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8bc7a,
      ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
      ...(ironRough ? { roughnessMap: ironRough } : {}),
      roughness: 0.28,
      metalness: 0.90,
      envMapIntensity: 1.35,
    })),
    crestCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x93d5fd,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.36,
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.92,
    })),
  };

  // 素雅深皇家蓝重磅丝绒门廊垂帘纹理（极细单道香槟金竖滚边 + 细密丝绒斜织，零粗黄横杠！）
  let fgVelvetCurtainTex = null;
  function getFgVelvetCurtainTex() {
    if (fgVelvetCurtainTex) return fgVelvetCurtainTex;
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 512;
    const h = 1024;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#0d1e50');
    bg.addColorStop(0.18, '#132d72');
    bg.addColorStop(0.55, '#163686');
    bg.addColorStop(0.88, '#112864');
    bg.addColorStop(1.0, '#0b1b46');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    const sideVig = g.createLinearGradient(0, 0, w, 0);
    sideVig.addColorStop(0.0, 'rgba(6,12,30,0.34)');
    sideVig.addColorStop(0.16, 'rgba(255,255,255,0.03)');
    sideVig.addColorStop(0.50, 'rgba(130,175,255,0.06)');
    sideVig.addColorStop(0.84, 'rgba(255,255,255,0.03)');
    sideVig.addColorStop(1.0, 'rgba(6,12,30,0.34)');
    g.fillStyle = sideVig;
    g.fillRect(0, 0, w, h);

    // 极细腻竖向重磅天鹅绒微织纹（彻底杜绝任何横条纹）
    g.fillStyle = 'rgba(180,210,255,0.032)';
    for (let x = 0; x < w; x += 6) {
      g.fillRect(x, 0, 2, h);
    }

    // 仅左右两侧边缘极纤细单道香槟金丝线滚边 + 底边极细收口金线
    g.fillStyle = 'rgba(220,192,126,0.88)';
    g.fillRect(14, 0, 4, h);
    g.fillRect(w - 18, 0, 4, h);
    g.fillStyle = 'rgba(220,192,126,0.72)';
    g.fillRect(14, h - 7, w - 28, 3);

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    fgVelvetCurtainTex = tracker.tex(tex);
    return fgVelvetCurtainTex;
  }

  function createRoyalVelvetCurtain({
    width = 0.54,
    height = 5.06,
    pleats = 5,
    foldDepth = 0.088,
    tieBack = true,
    withRod = true,
    pierSide = 0, // +1 表示石柱在局部 +X 侧，-1 表示在局部 -X 侧
  } = {}) {
    const cg = new THREE.Group();
    const segsX = 24;
    const segsY = 26;
    const clothGeo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
    const pos = clothGeo.attributes.position;
    const restPos = new Float32Array(pos.array.length);

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      const y = pos.getY(i);
      const u = (x / width) + 0.5;
      const downT = 0.5 - (y / height);
      const pleatWave = Math.sin(u * pleats * Math.PI * 2) * foldDepth * (0.26 + 0.74 * downT)
        + Math.sin(u * pleats * Math.PI * 4 + 0.55) * (foldDepth * 0.22 * downT);
      let z = pleatWave + Math.sin(downT * Math.PI) * 0.03;
      if (tieBack) {
        const waist = Math.exp(-Math.pow((downT - 0.62) / 0.16, 2));
        x *= (1.0 - waist * 0.36);
        z += waist * 0.055;
      }
      pos.setXYZ(i, x, y, z);
      restPos[i * 3] = x;
      restPos[i * 3 + 1] = y;
      restPos[i * 3 + 2] = z;
    }
    pos.needsUpdate = true;
    clothGeo.computeVertexNormals();
    bakeStoneAO(clothGeo, {
      isCloth: true,
      shadowColor: 0x1d3162,
      minY: -height * 0.5,
      maxY: height * 0.5,
      topBand: 0.14,
      topStrength: 0.22,
      bottomBand: 0.10,
      bottomStrength: 0.14,
      downwardStrength: 0.08,
      pleatDepth: Math.max(0.025, foldDepth),
      maxDarken: 0.28,
    });

    const cTex = getFgVelvetCurtainTex();
    const clothMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: cTex ? 0xffffff : 0x14337e,
      ...(cTex ? { map: cTex } : {}),
      ...(tapestryNormal ? { normalMap: tapestryNormal, normalScale: new THREE.Vector2(0.50, 0.50) } : {}),
      ...(tapestryRough ? { roughnessMap: tapestryRough } : {}),
      roughness: 0.88,
      metalness: 0.04,
      sheen: 0.75,
      sheenRoughness: 0.40,
      sheenColor: new THREE.Color(0x5b92f0),
      vertexColors: true,
      side: THREE.DoubleSide,
    }));
    const clothMesh = new THREE.Mesh(clothGeo, clothMat);
    clothMesh.castShadow = true;
    clothMesh.receiveShadow = true;
    cg.add(clothMesh);

    // 贴合自然褶皱波浪的底沿香槟金收口编绳（杜绝直棒穿刺与悬浮硬流苏）
    const hemPts = [];
    for (let hi = 0; hi <= 26; hi++) {
      const u = hi / 26;
      const hx = (u - 0.5) * width;
      const hz = Math.sin(u * pleats * Math.PI * 2) * foldDepth
        + Math.sin(u * pleats * Math.PI * 4 + 0.55) * (foldDepth * 0.22);
      hemPts.push(new THREE.Vector3(hx, -height * 0.5 + 0.008, hz));
    }
    const hemPiping = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hemPts), 30, 0.0065, 6, false)),
      mats.champagneGold
    );
    cg.add(hemPiping);

    if (withRod) {
      const rodLen = width + 0.24;
      const rodY = height * 0.5 + 0.026;
      const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, rodLen, 12)), mats.champagneGold);
      rod.rotation.z = Math.PI * 0.5;
      rod.position.set(0, rodY, 0);
      cg.add(rod);
      const finGeo = tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.002, 0),
        new THREE.Vector2(0.042, 0.026),
        new THREE.Vector2(0.026, 0.068),
        new THREE.Vector2(0.011, 0.12),
        new THREE.Vector2(0.002, 0.14),
      ], 10));
      for (const side of [-1, 1]) {
        const fin = new THREE.Mesh(finGeo, mats.champagneGold);
        fin.rotation.z = -side * Math.PI * 0.5;
        fin.position.set(side * (rodLen * 0.5), rodY, 0);
        cg.add(fin);
      }
      // 两端贴靠前景石柱背与柱头冠板的鎏金金属托架（+Z 方向深入柱背，远离柱正面壁灯！）
      if (pierSide !== 0) {
        const innerX = pierSide * (width * 0.36);
        const outerX = -pierSide * (width * 0.42);
        // 靠柱侧水平直插托臂 + 贴石法兰盘
        const innerArm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.015, 0.16, 8)), mats.gildedBrass);
        innerArm.rotation.x = Math.PI * 0.5;
        innerArm.position.set(innerX, rodY, 0.08);
        const innerFlange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.038, 0.018, 12)), mats.champagneGold);
        innerFlange.rotation.x = Math.PI * 0.5;
        innerFlange.position.set(innerX, rodY, 0.13);
        // 靠拱侧弧形上挑悬臂托架，自杆外端斜弯向柱头冠板锚固（零悬空、绝不戳空！）
        const outerCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(outerX, rodY, 0.0),
          new THREE.Vector3(outerX * 0.45, rodY + 0.08, 0.055),
          new THREE.Vector3(pierSide * 0.06, rodY + 0.135, 0.13),
        ]);
        const outerArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(outerCurve, 12, 0.012, 8, false)), mats.gildedBrass);
        const outerFlange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.036, 0.018, 12)), mats.champagneGold);
        outerFlange.rotation.x = Math.PI * 0.5;
        outerFlange.position.set(pierSide * 0.06, rodY + 0.135, 0.13);
        cg.add(innerArm, innerFlange, outerArm, outerFlange);
      } else {
        for (const side of [-1, 1]) {
          const bx = side * (width * 0.42);
          const arm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.015, 0.16, 8)), mats.gildedBrass);
          arm.rotation.x = Math.PI * 0.5;
          arm.position.set(bx, rodY, 0.08);
          const flange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.038, 0.018, 12)), mats.champagneGold);
          flange.rotation.x = Math.PI * 0.5;
          flange.position.set(bx, rodY, 0.13);
          cg.add(arm, flange);
        }
      }
    }

    cg.update = function updateVelvetCurtain(elapsed = 0, env = null) {
      const wind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.25;
      const amp = 0.028 * (0.45 + wind * 1.2);
      for (let i = 0; i < pos.count; i++) {
        const rx = restPos[i * 3];
        const ry = restPos[i * 3 + 1];
        const rz = restPos[i * 3 + 2];
        const downT = Math.max(0, Math.min(1, 0.5 - (ry / height)));
        const weight = downT * downT;
        const wave = Math.sin(elapsed * 1.65 + rx * 2.1 - downT * 2.8) * amp * weight;
        pos.setZ(i, rz + wave);
        pos.setX(i, rx + Math.cos(elapsed * 1.2 + downT * 2.1) * amp * 0.2 * weight);
      }
      pos.needsUpdate = true;
    };
    return cg;
  }

  // 收集全部垂坠布料、水镜映带与银叶垂蔓句柄用于零 GC 帧更新
  const swayingFabrics = [];
  const swayingArchVines = [];
  const floorMirrors = [];
  const floorSheenMats = [];
  function registerFabric(bannerHandle, phase, draftScale = 1.0) {
    if (bannerHandle && typeof bannerHandle.update === 'function') {
      swayingFabrics.push({ handle: bannerHandle, phase, draftScale });
    }
  }

  // 深炭蓝黑羽化接触阴影贴图（严格绑定 SRGBColorSpace，在暗绯红长毯与雪瓷地坪上均自然压暗、绝不泛淡蓝白雾！）
  function makeFeatheredSlateShadowTex(shape = 'oval') {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 256);
    if (shape === 'rect') {
      const gx = g.createLinearGradient(0, 0, 256, 0);
      gx.addColorStop(0.0, 'rgba(8,6,16,0.0)');
      gx.addColorStop(0.18, 'rgba(8,6,16,0.68)');
      gx.addColorStop(0.5, 'rgba(8,6,16,0.92)');
      gx.addColorStop(0.82, 'rgba(8,6,16,0.68)');
      gx.addColorStop(1.0, 'rgba(8,6,16,0.0)');
      g.fillStyle = gx;
      g.fillRect(0, 0, 256, 256);
      g.globalCompositeOperation = 'destination-in';
      const gy = g.createLinearGradient(0, 0, 0, 256);
      gy.addColorStop(0.0, 'rgba(0,0,0,0.0)');
      gy.addColorStop(0.22, 'rgba(0,0,0,0.78)');
      gy.addColorStop(0.5, 'rgba(0,0,0,1.0)');
      gy.addColorStop(0.78, 'rgba(0,0,0,0.78)');
      gy.addColorStop(1.0, 'rgba(0,0,0,0.0)');
      g.fillStyle = gy;
      g.fillRect(0, 0, 256, 256);
    } else if (shape === 'boots') {
      // 紧贴角色双靴脚底的双核收束接触影 + 极柔和外圈晕影（深炭黑压暗绯红长毯，零泛白发蓝雾晕！）
      const outer = g.createRadialGradient(128, 128, 16, 128, 128, 118);
      outer.addColorStop(0.0, 'rgba(8,6,16,0.52)');
      outer.addColorStop(0.45, 'rgba(8,6,16,0.28)');
      outer.addColorStop(0.78, 'rgba(8,6,16,0.06)');
      outer.addColorStop(1.0, 'rgba(8,6,16,0.0)');
      g.fillStyle = outer;
      g.fillRect(0, 0, 256, 256);
      [88, 168].forEach((bx) => {
        const bg = g.createRadialGradient(bx, 130, 4, bx, 130, 52);
        bg.addColorStop(0.0, 'rgba(8,6,16,0.92)');
        bg.addColorStop(0.46, 'rgba(8,6,16,0.68)');
        bg.addColorStop(0.80, 'rgba(8,6,16,0.16)');
        bg.addColorStop(1.0, 'rgba(8,6,16,0.0)');
        g.fillStyle = bg;
        g.fillRect(0, 0, 256, 256);
      });
    } else {
      const rg = g.createRadialGradient(128, 128, 6, 128, 128, 124);
      rg.addColorStop(0.0, 'rgba(8,6,16,0.92)');
      rg.addColorStop(0.32, 'rgba(8,6,16,0.64)');
      rg.addColorStop(0.62, 'rgba(8,6,16,0.24)');
      rg.addColorStop(0.84, 'rgba(8,6,16,0.05)');
      rg.addColorStop(1.0, 'rgba(8,6,16,0.0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, 256, 256);
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const shadowTexOval = makeFeatheredSlateShadowTex('oval');
  const shadowTexRect = makeFeatheredSlateShadowTex('rect');
  const shadowTexBoots = makeFeatheredSlateShadowTex('boots');
  const shadowGeoUnit = tracker.geo(new THREE.PlaneGeometry(1, 1));
  shadowGeoUnit.rotateX(-Math.PI * 0.5);

  function addContactShadow(x, z, w, d, opacity = 0.30, { shape = 'oval', y = 0.010, rotY = 0, renderOrder = 3, maxOpacity = 0.36 } = {}) {
    const clampedOp = Math.min(maxOpacity, opacity);
    const mapTex = shape === 'rect' ? shadowTexRect : (shape === 'boots' ? shadowTexBoots : shadowTexOval);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: mapTex,
      transparent: true,
      opacity: clampedOp,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const mesh = new THREE.Mesh(shadowGeoUnit, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, 1, d);
    if (rotY) mesh.rotation.y = rotY;
    mesh.renderOrder = renderOrder;
    group.add(mesh);
    return mesh;
  }

  // =========================================================================
  // 1. 高细分（56 段圆滑曲线 + 多级倒角线脚）收窄型近景哥特石拱廊
  //    中央主跨加宽至 12.6m（柱心 ±6.65m，单柱收窄至 0.62m），彻底消除左右大白柱占屏压迫感！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'hallway_near_foreground_arcade';
  group.add(fgGroup);

  function buildHighDetailFrontArch(bayWidth, height = 8.38, frameW = 0.30, depth = 0.44) {
    const ag = new THREE.Group();
    const innerHalfW = bayWidth * 0.5;
    const outerHalfW = innerHalfW + frameW;
    const springY = 5.35;
    const outerApexY = height;
    const innerApexY = height - frameW * 1.15;
    const outerRise = outerApexY - springY;
    const innerRise = innerApexY - springY;

    // 主拱框（56 段顺滑曲线 + 4 段细腻倒角线脚）
    const archShape = new THREE.Shape();
    archShape.moveTo(-outerHalfW, 0);
    archShape.lineTo(-outerHalfW, springY);
    archShape.quadraticCurveTo(-outerHalfW, springY + outerRise * 0.64, 0, outerApexY);
    archShape.quadraticCurveTo(outerHalfW, springY + outerRise * 0.64, outerHalfW, springY);
    archShape.lineTo(outerHalfW, 0);
    archShape.lineTo(innerHalfW, 0);
    archShape.lineTo(innerHalfW, springY);
    archShape.quadraticCurveTo(innerHalfW, springY + innerRise * 0.64, 0, innerApexY);
    archShape.quadraticCurveTo(-innerHalfW, springY + innerRise * 0.64, -innerHalfW, springY);
    archShape.lineTo(-innerHalfW, 0);
    archShape.closePath();

    const archGeo = tracker.geo(new THREE.ExtrudeGeometry(archShape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.038,
      bevelSegments: 4,
      curveSegments: 56,
    }));
    archGeo.translate(0, 0, -depth * 0.5);
    bakeStoneAO(archGeo, {
      shadowColor: 0x5c7399,
      bottomBand: 0.14,
      bottomStrength: 0.24,
      topBand: 0.14,
      topStrength: 0.22,
      downwardStrength: 0.28,
      maxDarken: 0.38,
    });
    const mainMesh = new THREE.Mesh(archGeo, mats.carvedStoneRelief);
    mainMesh.castShadow = true;
    mainMesh.receiveShadow = true;
    ag.add(mainMesh);

    // 内阶梯倒角石线脚与细金拱腹边线（56 段高细分 + 拱腹冷蓝接缝 AO）
    const stepW = frameW * 0.44;
    const stepShape = new THREE.Shape();
    stepShape.moveTo(-(innerHalfW + stepW), 0);
    stepShape.lineTo(-(innerHalfW + stepW), springY);
    stepShape.quadraticCurveTo(-(innerHalfW + stepW), springY + (innerRise + stepW) * 0.64, 0, innerApexY + stepW * 1.04);
    stepShape.quadraticCurveTo(innerHalfW + stepW, springY + (innerRise + stepW) * 0.64, innerHalfW + stepW, springY);
    stepShape.lineTo(innerHalfW + stepW, 0);
    stepShape.lineTo(innerHalfW - 0.008, 0);
    stepShape.lineTo(innerHalfW - 0.008, springY);
    stepShape.quadraticCurveTo(innerHalfW - 0.008, springY + innerRise * 0.64, 0, innerApexY);
    stepShape.quadraticCurveTo(-(innerHalfW - 0.008), springY + innerRise * 0.64, -(innerHalfW - 0.008), springY);
    stepShape.lineTo(-(innerHalfW - 0.008), 0);
    stepShape.closePath();

    const stepGeo = tracker.geo(new THREE.ExtrudeGeometry(stepShape, {
      depth: depth * 1.14,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.022,
      bevelSegments: 3,
      curveSegments: 56,
    }));
    stepGeo.translate(0, 0, -depth * 0.57);
    bakeStoneAO(stepGeo, {
      shadowColor: 0x566d94,
      bottomBand: 0.14,
      bottomStrength: 0.24,
      topBand: 0.14,
      topStrength: 0.22,
      downwardStrength: 0.30,
      maxDarken: 0.40,
    });
    ag.add(new THREE.Mesh(stepGeo, mats.carvedStoneTrim));
    return ag;
  }

  const frontArchSpecs = [
    { x: -22.3, width: 5.2 },
    { x: -13.28, width: 11.45 },
    { x: 0.0, width: 13.7 },
    { x: 13.28, width: 11.45 },
    { x: 22.3, width: 5.2 },
  ];
  frontArchSpecs.forEach((spec) => {
    const arch = buildHighDetailFrontArch(spec.width, 8.38, 0.30, 0.44);
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  });

  // 纤细精雕雪瓷前景柱束 + 6 阶古典倒角收分线脚柱头与 3 阶倒角柱础（彻底根除“白方砖+橘黄粗条”！）
  const coupledPierXs = [-19.4, -7.15, 7.15, 19.4];
  const seamShaftGeo = tracker.geo(bakeStoneAO(new THREE.BoxGeometry(0.18, 4.98, 0.56, 2, 8, 2), {
    bottomBand: 0.14, bottomStrength: 0.24, topBand: 0.14, topStrength: 0.24, downwardStrength: 0.12,
  }));
  const seamFluteRibGeo = tracker.geo(bakeStoneAO(new THREE.CylinderGeometry(0.036, 0.040, 4.86, 10, 4), {
    bottomBand: 0.14, bottomStrength: 0.24, topBand: 0.14, topStrength: 0.24,
  }));
  const seamMidAnnuletGeo = createBeveledSlabGeo(0.76, 0.082, 0.62, 0.018, 3);
  // 3 阶倒角古典柱础
  const seamBaseTier1Geo = createBeveledSlabGeo(0.86, 0.13, 0.70, 0.020, 3);
  const seamBaseTier2Geo = createBeveledSlabGeo(0.78, 0.095, 0.64, 0.018, 3);
  const seamBaseTier3Geo = createBeveledSlabGeo(0.71, 0.072, 0.59, 0.015, 3);
  // 32 段顺滑古典车削钟形柱头 + 优雅倒角冠板与极细拉丝香槟金压边（彻底淘汰方砖叠层与发黑沟槽！）
  const fgCapBellGeo = tracker.geo(bakeStoneAO(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.355, 0.0),
    new THREE.Vector2(0.382, 0.024),
    new THREE.Vector2(0.360, 0.052),
    new THREE.Vector2(0.372, 0.112),
    new THREE.Vector2(0.404, 0.182),
    new THREE.Vector2(0.438, 0.248),
    new THREE.Vector2(0.464, 0.296),
    new THREE.Vector2(0.456, 0.316),
    new THREE.Vector2(0.001, 0.316),
  ], 32), { bottomBand: 0.22, bottomStrength: 0.14, topBand: 0.16, topStrength: 0.10, downwardStrength: 0.16, maxDarken: 0.22 }));
  const fgCapNeckGoldGeo = tracker.geo(new THREE.TorusGeometry(0.396, 0.015, 8, 32));
  fgCapNeckGoldGeo.rotateX(Math.PI * 0.5);
  const capAbacusGeo = createBeveledSlabGeo(0.92, 0.098, 0.72, 0.024, 3, {
    bottomBand: 0.26,
    bottomStrength: 0.14,
    topBand: 0.12,
    topStrength: 0.08,
    downwardStrength: 0.16,
    maxDarken: 0.22,
  });
  const capGoldTrimGeo = tracker.geo(new THREE.BoxGeometry(0.93, 0.016, 0.73));

  coupledPierXs.forEach((px) => {
    const seamShaft = new THREE.Mesh(seamShaftGeo, mats.marbleRelief);
    seamShaft.position.set(px, 2.58, frontArchZ);
    const ribFL = new THREE.Mesh(seamFluteRibGeo, mats.carvedStoneRelief);
    ribFL.position.set(px - 0.075, 2.58, frontArchZ + 0.28);
    const ribFR = new THREE.Mesh(seamFluteRibGeo, mats.carvedStoneRelief);
    ribFR.position.set(px + 0.075, 2.58, frontArchZ + 0.28);
    const midAnnulet = new THREE.Mesh(seamMidAnnuletGeo, mats.carvedStoneTrim);
    midAnnulet.position.set(px, 2.48, frontArchZ);

    const base1 = new THREE.Mesh(seamBaseTier1Geo, mats.marblePlinth);
    base1.position.set(px, 0.065, frontArchZ);
    const base2 = new THREE.Mesh(seamBaseTier2Geo, mats.carvedStoneTrim);
    base2.position.set(px, 0.175, frontArchZ);
    const base3 = new THREE.Mesh(seamBaseTier3Geo, mats.marbleRelief);
    base3.position.set(px, 0.255, frontArchZ);

    const capBell = new THREE.Mesh(fgCapBellGeo, mats.carvedStoneRelief);
    capBell.position.set(px, 5.04, frontArchZ);
    capBell.scale.set(1.0, 1.0, 0.78);
    const capGoldNeck = new THREE.Mesh(fgCapNeckGoldGeo, mats.gildedBrass);
    capGoldNeck.position.set(px, 5.064, frontArchZ);
    capGoldNeck.scale.set(1.0, 1.0, 0.78);
    const capAbacus = new THREE.Mesh(capAbacusGeo, mats.marbleRelief);
    capAbacus.position.set(px, 5.40, frontArchZ);
    const capGoldTrim = new THREE.Mesh(capGoldTrimGeo, mats.champagneGold);
    capGoldTrim.position.set(px, 5.458, frontArchZ);

    fgGroup.add(
      seamShaft, ribFL, ribFR, midAnnulet,
      base1, base2, base3,
      capBell, capGoldNeck, capAbacus, capGoldTrim
    );
  });

  // 前景顶部连续哥特拱肩檐口横梁（稳固衔接 hallway.js 前拱肋石牛腿 y=8.24, z=3.92 与 y=9.6 穹顶，全接 AO 阴影）
  const fgFrieze = new THREE.Mesh(
    tracker.geo(bakeStoneAO(new THREE.BoxGeometry(51.8, 1.32, 0.68, 4, 4, 1), {
      bottomBand: 0.24, bottomStrength: 0.26, topBand: 0.20, topStrength: 0.22, downwardStrength: 0.28,
    })),
    mats.carvedStoneFrieze
  );
  fgFrieze.position.set(0, 8.94, frontArchZ - 0.08);
  const fgGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(51.9, 0.036, 0.73)), mats.champagneGold);
  fgGoldFillet.position.set(0, 8.26, frontArchZ - 0.08);
  const fgCrownCornice = new THREE.Mesh(
    createBeveledSlabGeo(52.0, 0.18, 0.80, 0.024, 3),
    mats.carvedStoneTrim
  );
  fgCrownCornice.position.set(0, 9.50, frontArchZ - 0.08);
  fgGroup.add(fgFrieze, fgGoldFillet, fgCrownCornice);

  // 前景素雅深皇家蓝重磅丝绒束腰垂帘（前移贴靠石柱背 z=3.99 并配两端金属托架，远离柱正面 z=4.61 壁灯，零浮空零穿模！）
  const fgCurtainConfigs = [
    { x: -19.76, w: 0.50, side: 1, phase: 0.4 },
    { x: -19.04, w: 0.50, side: -1, phase: 1.1 },
    { x: -7.51, w: 0.50, side: 1, phase: 1.9 },
    { x: -6.79, w: 0.50, side: -1, phase: 2.5 },
    { x: 6.79, w: 0.50, side: 1, phase: 3.2 },
    { x: 7.51, w: 0.50, side: -1, phase: 3.9 },
    { x: 19.04, w: 0.50, side: 1, phase: 4.6 },
    { x: 19.76, w: 0.50, side: -1, phase: 5.3 },
  ];

  const tieBandGeo = tracker.geo(new THREE.TorusGeometry(0.16, 0.013, 8, 20));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.028, 8, 8));
  const tieTasselGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.020, 0.015),
    new THREE.Vector2(0.017, 0.072),
    new THREE.Vector2(0.009, 0.102),
    new THREE.Vector2(0.013, 0.120),
    new THREE.Vector2(0.002, 0.130),
  ], 10));
  // 前移贴靠前景石柱背面（柱背 4.04，帘心 3.99 仅距 5cm），托架深锚入柱背与柱头冠板，彻底远离柱正面壁灯(z=4.61)！
  const fgCurtainZ = frontArchZ - 0.33;

  fgCurtainConfigs.forEach((cc) => {
    const curtain = createRoyalVelvetCurtain({
      width: cc.w,
      height: 5.18,
      pleats: 5,
      foldDepth: 0.068,
      tieBack: true,
      withRod: true,
      pierSide: cc.side,
    });
    curtain.position.set(cc.x, 2.65, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.55);

    // 帘底柔和贴地接触阴影
    addContactShadow(cc.x, fgCurtainZ + 0.04, 0.68, 0.34, 0.22, { shape: 'oval', y: 0.009, renderOrder: 3 });

    const tieRing = new THREE.Mesh(tieBandGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.12, 0.50, 1.0);
    tieRing.position.set(cc.x, 2.03, fgCurtainZ + 0.022);
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.gildedBrass);
    tieBoss.position.set(cc.x - cc.side * 0.18, 2.03, fgCurtainZ + 0.042);
    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tieTassel.position.set(cc.x - cc.side * 0.18, 1.88, fgCurtainZ + 0.042);
    fgGroup.add(tieRing, tieBoss, tieTassel);
  });

  // =========================================================================
  // 2. 中景后墙立面精修：无穿模盲拱石框（tracery: false 绝不戳穿挂旗！）+ PBR 整石浮雕线脚
  //    （高窗已由 hallway.js 升级为双联尖拱圣礼拜堂彩窗，此处不再重复叠窗框遮挡彩玻！）
  // =========================================================================
  const midFacadeGroup = new THREE.Group();
  midFacadeGroup.name = 'hallway_near_midground_facade';
  group.add(midFacadeGroup);

  const blindBaySpecs = [
    { x: -22.0, w: 3.05, h: 3.82 },
    { x: -13.5, w: 3.35, h: 3.82 },
    { x: -3.6, w: 3.55, h: 3.82 },
    { x: 6.4, w: 3.55, h: 3.82 },
    { x: 15.9, w: 3.05, h: 3.82 },
  ];

  blindBaySpecs.forEach((bb) => {
    const blindArch = refineArchStone(H.createExtrudedGothicArch(tracker, {
      width: bb.w,
      height: bb.h,
      frameWidth: 0.16,
      depth: 0.10,
      springRatio: 0.56,
      color: 0xd4e0ef,
      accentColor: 0xdcb86a,
      tracery: false, // 严格关闭盲窗内部石条，确保皇家蓝主挂旗干爽完整零穿模！
      pillarBases: false,
      withShadow: false,
    }), 'plaster');
    blindArch.position.set(bb.x, 4.74, -3.35);
    midFacadeGroup.add(blindArch);
  });

  // 2c. 中檐与顶檐下方哥特石雕齿饰（plaster 整石 PBR 微浮雕，明亮雪瓷同色系 carvedStoneRelief，InstancedMesh 高效渲染）
  {
    const dentilPortraitXs = [-15.9, -11.1, -6.1, -1.1, 8.9, 13.7];
    const dentilPilasterXs = [-24.2, -19.8, 3.9, 18.1, 22.8];
    const lowerDentilGeo = tracker.geo(bakeStoneAO(new THREE.BoxGeometry(0.085, 0.075, 0.10), { downwardStrength: 0.28 }));
    const upperDentilGeo = tracker.geo(bakeStoneAO(new THREE.BoxGeometry(0.16, 0.15, 0.18), { downwardStrength: 0.28 }));
    const lowerXs = [];
    for (let dx = -24.8; dx <= 24.8; dx += 0.64) {
      // 精准对齐拱门外拱券边界：避开露台拱顶[-4.26,-2.94]、花园大拱门[-0.02,2.82]与礼拜堂尖拱[5.88,6.92]
      if (dx > -4.26 && dx < -2.94) continue;
      if (dx > -0.02 && dx < 2.82) continue;
      if (dx > 5.88 && dx < 6.92) continue;
      // 严格跳过全部 6 处肖像壁龛 [px - 1.08, px + 1.08] 与全部 5 根主壁柱 [px - 0.44, px + 0.44]
      let blocked = false;
      for (let i = 0; i < dentilPortraitXs.length; i++) {
        if (dx >= dentilPortraitXs[i] - 1.08 && dx <= dentilPortraitXs[i] + 1.08) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      for (let i = 0; i < dentilPilasterXs.length; i++) {
        if (dx >= dentilPilasterXs[i] - 0.44 && dx <= dentilPilasterXs[i] + 0.44) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      lowerXs.push(dx);
    }
    const upperXs = [];
    for (let dx = -25.0; dx <= 25.0; dx += 0.62) {
      upperXs.push(dx);
    }

    const dummy = new THREE.Object3D();
    const lowerDentilInst = new THREE.InstancedMesh(lowerDentilGeo, mats.carvedStoneRelief, lowerXs.length);
    lowerDentilInst.name = 'hallway_near_lower_dentils';
    for (let i = 0; i < lowerXs.length; i++) {
      dummy.position.set(lowerXs[i], 4.43, -3.30);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      lowerDentilInst.setMatrixAt(i, dummy.matrix);
    }
    lowerDentilInst.instanceMatrix.needsUpdate = true;

    const upperDentilInst = new THREE.InstancedMesh(upperDentilGeo, mats.carvedStoneRelief, upperXs.length);
    upperDentilInst.name = 'hallway_near_upper_dentils';
    for (let i = 0; i < upperXs.length; i++) {
      dummy.position.set(upperXs[i], 8.92, -3.19);
      dummy.scale.set(1.05, 1.15, 1.15);
      dummy.updateMatrix();
      upperDentilInst.setMatrixAt(i, dummy.matrix);
    }
    upperDentilInst.instanceMatrix.needsUpdate = true;

    midFacadeGroup.add(lowerDentilInst, upperDentilInst);
  }

  // 2d. 护墙板大理石浮雕框线（worldTex.bumps.marble PBR 微浮雕）与壁柱斜角石肋精修
  const dadoPanelXs = [
    { x: -23.0, w: 1.24 },
    { x: -21.4, w: 1.38 },
    { x: -15.9, w: 1.46 },
    { x: -11.1, w: 1.46 },
    { x: -6.1, w: 1.46 },
    { x: -1.1, w: 1.46 },
    { x: 8.9, w: 1.46 },
    { x: 13.7, w: 1.46 },
    { x: 24.25, w: 1.48 },
  ];
  const dadoPinGeo = tracker.geo(new THREE.OctahedronGeometry(0.036, 0));

  dadoPanelXs.forEach((dp) => {
    const outerBead = new THREE.Mesh(
      createBeveledSlabGeo(dp.w, 1.02, 0.042, 0.010, 2),
      mats.marblePlinth
    );
    outerBead.position.set(dp.x, 0.97, -3.352);
    const innerSlab = new THREE.Mesh(
      createBeveledSlabGeo(dp.w - 0.16, 0.84, 0.052, 0.012, 2),
      mats.marbleRelief
    );
    innerSlab.position.set(dp.x, 0.97, -3.346);
    midFacadeGroup.add(outerBead, innerSlab);
  });

  // 5 根实心主壁柱增补多阶倒角大理石底座台沿与两侧细哥特石肋（彻底移除悬空豆腐块 corbelScroll 与穿插柱头的圆盘 bossDisc，令柱身顺滑衔接 Lathe 起拱柱头！）
  const fullPilasterXs = [-24.2, -19.8, 3.9, 18.1, 22.8];
  const marbleBaseCollarGeo = createBeveledSlabGeo(0.76, 0.14, 0.46, 0.018, 3);
  const fluteRibGeo = tracker.geo(bakeStoneAO(new THREE.CylinderGeometry(0.042, 0.048, 4.18, 8, 4), {
    bottomBand: 0.14, bottomStrength: 0.22, topBand: 0.14, topStrength: 0.20,
  }));

  fullPilasterXs.forEach((px) => {
    const collar = new THREE.Mesh(marbleBaseCollarGeo, mats.marblePlinth);
    collar.position.set(px, 0.07, -3.28);
    const ribL = new THREE.Mesh(fluteRibGeo, mats.carvedStoneRelief);
    ribL.position.set(px - 0.18, 2.52, -3.23);
    const ribR = new THREE.Mesh(fluteRibGeo, mats.carvedStoneRelief);
    ribR.position.set(px + 0.18, 2.52, -3.23);
    midFacadeGroup.add(collar, ribL, ribR);
  });

  // 6 处肖像/纹章双柱壁龛增补倒角大理石柱脚与顶部哥特浮雕檐饰（位于画框射灯之上 y=4.44）
  const portraitPierXs = [-15.9, -11.1, -6.1, -1.1, 8.9, 13.7];
  const twinFootGeo = createBeveledSlabGeo(0.26, 0.28, 0.32, 0.016, 3);
  const hoodBeamGeo = createBeveledSlabGeo(1.96, 0.10, 0.24, 0.016, 3);
  const hoodGoldGeo = tracker.geo(new THREE.BoxGeometry(1.98, 0.022, 0.25));

  portraitPierXs.forEach((px) => {
    [-0.92, 0.92].forEach((ox) => {
      const foot = new THREE.Mesh(twinFootGeo, mats.marblePlinth);
      foot.position.set(px + ox, 0.14, -3.31);
      midFacadeGroup.add(foot);
    });
    const hood = new THREE.Mesh(hoodBeamGeo, mats.carvedStoneRelief);
    hood.position.set(px, 4.44, -3.31);
    const hoodGold = new THREE.Mesh(hoodGoldGeo, mats.champagneGold);
    hoodGold.position.set(px, 4.38, -3.29);
    midFacadeGroup.add(hood, hoodGold);
  });

  // 2e. 二层高窗古典雪瓷鎏金花瓶栏杆廊台（Triforium Balustrades，精准落位于 5 扇高窗窗台下沿，严避壁柱、挂旗与中央花园拱顶！）
  {
    const triforiumGroup = new THREE.Group();
    triforiumGroup.name = 'hallway_near_triforium_balustrades';
    const balusterGeo = tracker.geo(bakeStoneAO(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.044, 0.0),
      new THREE.Vector2(0.042, 0.03),
      new THREE.Vector2(0.024, 0.065),
      new THREE.Vector2(0.046, 0.145),
      new THREE.Vector2(0.022, 0.235),
      new THREE.Vector2(0.036, 0.285),
      new THREE.Vector2(0.044, 0.31),
      new THREE.Vector2(0.002, 0.31),
    ], 12), { bottomBand: 0.25, bottomStrength: 0.18, topBand: 0.20, topStrength: 0.15, maxDarken: 0.22 }));

    const triforiumBays = [
      { x: -18.2, w: 2.38, baseY: 4.74, h: 0.34, count: 9 },
      { x: -8.6,  w: 2.46, baseY: 4.74, h: 0.34, count: 9 },
      { x: 1.4,   w: 2.72, baseY: 5.38, h: 0.44, count: 11 }, // 中央皇家高窗挑台（位于花园大拱顶 5.22 之上、高窗底 5.94 之下！）
      { x: 11.4,  w: 2.46, baseY: 4.74, h: 0.34, count: 9 },
      { x: 19.6,  w: 2.32, baseY: 4.74, h: 0.34, count: 9 },
    ];
    triforiumBays.forEach((bay) => {
      const bz = -3.26;
      const sillBase = new THREE.Mesh(createBeveledSlabGeo(bay.w + 0.18, 0.065, 0.24, 0.012, 2), mats.marblePlinth);
      sillBase.position.set(bay.x, bay.baseY + 0.032, bz);
      const railTop = new THREE.Mesh(createBeveledSlabGeo(bay.w + 0.22, 0.058, 0.26, 0.014, 2), mats.carvedStoneRelief);
      railTop.position.set(bay.x, bay.baseY + bay.h + 0.028, bz);
      const railGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bay.w + 0.24, 0.018, 0.27)), mats.champagneGold);
      railGold.position.set(bay.x, bay.baseY + bay.h + 0.062, bz);
      triforiumGroup.add(sillBase, railTop, railGold);
      // 两侧雕花端墩
      [-bay.w * 0.5, bay.w * 0.5].forEach((ox) => {
        const post = new THREE.Mesh(createBeveledSlabGeo(0.14, bay.h, 0.20, 0.012, 2), mats.marbleRelief);
        post.position.set(bay.x + ox, bay.baseY + bay.h * 0.5 + 0.02, bz);
        triforiumGroup.add(post);
      });
      // 中间车削花瓶石栏杆柱
      const span = bay.w - 0.30;
      const scaleY = Math.max(0.75, (bay.h - 0.04) / 0.31);
      for (let bi = 0; bi < bay.count; bi++) {
        const bx = bay.x - span * 0.5 + (bi / Math.max(1, bay.count - 1)) * span;
        const bal = new THREE.Mesh(balusterGeo, mats.marbleRelief);
        bal.scale.set(0.92, scaleY, 0.92);
        bal.position.set(bx, bay.baseY + 0.055, bz);
        triforiumGroup.add(bal);
      }
    });
    midFacadeGroup.add(triforiumGroup);
  }

  // =========================================================================
  // 3. 维斯特利亚公爵长廊极简深皇家蓝丝绒挂毯（全面改用 H.createHeraldicBannerMesh + GPT 精绘 banner_vesteria_hallway，零粗大横条纹！）
  // =========================================================================
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'hallway_near_wisteria_tapestries';
  group.add(tapestryGroup);

  const tapestrySpecs = [
    // 西端墙（育婴室两侧 + 拱顶中央家族纹章挂毯）
    { x: -25.34, y: 3.55, z: -2.25, rotY: Math.PI * 0.5, style: 'tapestry', w: 1.44, h: 3.00, pleats: 3, fold: 0.065, phase: 0.2 },
    { x: -25.34, y: 3.55, z: 2.45, rotY: Math.PI * 0.5, style: 'tapestry', w: 1.44, h: 3.00, pleats: 3, fold: 0.065, phase: 0.9 },
    { x: -25.34, y: 7.15, z: 0.2, rotY: Math.PI * 0.5, style: 'banner', w: 1.32, h: 2.60, pleats: 3, fold: 0.058, phase: 1.5 },

    // 东端墙（地下酒窖两侧避让壁挂火把 + 拱顶中央家族纹章挂毯）
    { x: 25.34, y: 3.55, z: -2.05, rotY: -Math.PI * 0.5, style: 'tapestry', w: 1.44, h: 3.00, pleats: 3, fold: 0.065, phase: 2.1 },
    { x: 25.34, y: 3.65, z: 3.02, rotY: -Math.PI * 0.5, style: 'banner', w: 1.02, h: 2.35, pleats: 3, fold: 0.055, phase: 2.7 },
    { x: 25.34, y: 7.15, z: 1.1, rotY: -Math.PI * 0.5, style: 'banner', w: 1.32, h: 2.60, pleats: 3, fold: 0.058, phase: 3.3 },

    // 后墙西翼空墙段挂毯（东翼 24.25 留给油画静物，零重叠！）
    { x: -23.0, y: 3.22, z: -3.28, rotY: 0, style: 'tapestry', w: 1.14, h: 2.42, pleats: 3, fold: 0.06, phase: 0.6 },

    // 近景实心拱墩柱身正立面上段纤细仪仗吊旗（y=4.38 位于壁灯顶 3.33 之上、柱头 5.04 之下，支架深插 z=4.60 实心石柱身零悬空！）
    { x: -19.4, y: 4.38, z: frontArchZ + 0.36, rotY: 0, style: 'banner', w: 0.44, h: 0.96, pleats: 2, fold: 0.025, phase: 0.8 },
    { x: -7.15, y: 4.38, z: frontArchZ + 0.36, rotY: 0, style: 'banner', w: 0.44, h: 0.96, pleats: 2, fold: 0.025, phase: 2.0 },
    { x: 7.15, y: 4.38, z: frontArchZ + 0.36, rotY: 0, style: 'banner', w: 0.44, h: 0.96, pleats: 2, fold: 0.025, phase: 3.4 },
    { x: 19.4, y: 4.38, z: frontArchZ + 0.36, rotY: 0, style: 'banner', w: 0.44, h: 0.96, pleats: 2, fold: 0.025, phase: 4.7 },
  ];

  tapestrySpecs.forEach((ts) => {
    const tap = typeof H.createHeraldicBannerMesh === 'function'
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: 'banner_vesteria_hallway',
          width: ts.w,
          height: ts.h,
          hemStyle: 'straight',
          pleats: ts.pleats,
          foldDepth: ts.fold,
          withRod: true,
          withFringe: false,
          withBrackets: true,
          goldColor: 0xd8b970,
          anchor: 'center',
        })
      : createRoyalVelvetCurtain({
          width: ts.w,
          height: ts.h,
          pleats: ts.pleats,
          foldDepth: ts.fold,
          tieBack: false,
          withRod: true,
        });
    tap.position.set(ts.x, ts.y, ts.z);
    if (ts.rotY) tap.rotation.y = ts.rotY;
    tapestryGroup.add(tap);
    registerFabric(tap, ts.phase, ts.style === 'tapestry' ? 0.45 : 0.65);
  });

  // =========================================================================
  // 4. 精准接触阴影贴片（H.createContactShadowDecal）：彻底消除室内漂浮感
  // =========================================================================

  // 4a. 全部 11 组后墙壁柱及图书室门槛底部柔和定向接触阴影（顺北窗光照微偏 +Z，y ∈ [0.008,0.013]）
  fullPilasterXs.forEach((px) => {
    addContactShadow(px, -3.02, 1.16, 0.96, 0.28, { shape: 'oval', y: 0.009 });
  });
  portraitPierXs.forEach((px) => {
    addContactShadow(px - 0.92, -3.12, 0.56, 0.68, 0.26, { shape: 'oval', y: 0.009 });
    addContactShadow(px + 0.92, -3.12, 0.56, 0.68, 0.26, { shape: 'oval', y: 0.009 });
  });
  // 公爵府图书室双级大理石门槛接地定向阴影
  addContactShadow(-8.6, -2.96, 2.92, 0.72, 0.24, { shape: 'rect', y: 0.008, renderOrder: 2 });

  // 4b. 中央花园大拱门科林斯双石柱、雕槽冰霜百合花钵（精确同步 ux=±2.35, z=0.75 -> 世界 x=-0.95/+3.75, z=-2.57）与石门阶定向接触阴影
  addContactShadow(-0.16, -3.08, 1.12, 1.12, 0.28, { shape: 'oval', y: 0.010, renderOrder: 3 });
  addContactShadow(2.96, -3.08, 1.12, 1.12, 0.28, { shape: 'oval', y: 0.010, renderOrder: 3 });
  addContactShadow(-0.95, -2.50, 1.00, 1.06, 0.26, { shape: 'oval', y: 0.009, renderOrder: 3 });
  addContactShadow(-0.95, -2.57, 0.70, 0.70, 0.42, { shape: 'rect', y: 0.012, renderOrder: 4, maxOpacity: 0.44 });
  addContactShadow(3.75, -2.50, 1.00, 1.06, 0.26, { shape: 'oval', y: 0.009, renderOrder: 3 });
  addContactShadow(3.75, -2.57, 0.70, 0.70, 0.42, { shape: 'rect', y: 0.012, renderOrder: 4, maxOpacity: 0.44 });
  addContactShadow(1.4, -2.88, 3.96, 1.04, 0.22, { shape: 'rect', y: 0.008, renderOrder: 2 });

  // 4c. 4 尊雕塑骑士底座双层柔和定向 Contact AO 阴影（与 hallway.js 精确同步：西前景骑士 (-5.20,2.24)，东翼 heroKnight (8.05,-2.15)！）
  const knightSpecs = [
    { x: -23.2, z: -2.35, rotY: 0.42 },
    { x: -5.20, z: 2.24, rotY: 0.44 },
    { x: 8.05, z: -2.15, rotY: -0.34 },
    { x: 18.1, z: -2.35, rotY: -0.42 },
  ];
  knightSpecs.forEach((kn) => {
    addContactShadow(kn.x + 0.03, kn.z + 0.10, 1.32, 1.38, 0.20, { shape: 'oval', y: 0.009, renderOrder: 3 });
    addContactShadow(kn.x, kn.z, 1.00, 1.00, 0.30, { shape: 'oval', y: 0.012, renderOrder: 4 });
  });

  // 4d. 5 张巴洛克雕花肖像玄关桌（含每张桌 4 只路易十六铜包脚精准贴地 Contact AO）、5 尊圣火盆、2 张路易十五长凳与 3 处机关立柱柔和定向接地阴影
  [-21.4, -11.1, -6.1, 8.9, 13.7].forEach((tx) => {
    addContactShadow(tx, -2.84, 1.60, 0.88, 0.28, { shape: 'oval', y: 0.010, renderOrder: 3 });
    [[-0.50, -0.165], [0.50, -0.165], [-0.50, 0.165], [0.50, 0.165]].forEach(([lx, lz]) => {
      addContactShadow(tx + lx, -2.88 + lz, 0.24, 0.24, 0.40, { shape: 'oval', y: 0.012, renderOrder: 4, maxOpacity: 0.42 });
    });
  });

  [
    { x: -1.1, z: 2.28, s: 1.0 },
    { x: -15.12, z: -2.16, s: 0.85 },
    { x: -7.22, z: -2.08, s: 0.85 },
    { x: 8.25, z: 2.28, s: 0.85 },
    { x: 14.74, z: -2.16, s: 0.85 },
  ].forEach((br) => {
    // 平滑正圆径向羽化接地影（零锯齿多边形假影）
    addContactShadow(br.x, br.z + 0.04, 1.24 * br.s, 1.24 * br.s, 0.22, { shape: 'oval', y: 0.009, renderOrder: 3 });
    addContactShadow(br.x, br.z, 0.88 * br.s, 0.88 * br.s, 0.34, { shape: 'oval', y: 0.012, renderOrder: 4 });
  });

  [-21.0, 14.2].forEach((bx) => {
    addContactShadow(bx, 2.46, 2.34, 0.96, 0.24, { shape: 'oval', y: 0.010, renderOrder: 3 });
  });

  addContactShadow(-10.15, 1.66, 1.00, 1.04, 0.26, { shape: 'oval', y: 0.010, renderOrder: 3 });
  addContactShadow(9.75, 1.72, 1.04, 1.08, 0.26, { shape: 'oval', y: 0.010, renderOrder: 3 });
  addContactShadow(-16.85, 1.80, 1.32, 1.38, 0.26, { shape: 'oval', y: 0.010, renderOrder: 3 });

  // 4e. 近景左右大柱底墩柔和定向双层 Contact AO（同步 ±7.15 / ±19.4）
  [-25.0, -19.4, -7.15, 7.15, 19.4, 25.0].forEach((px) => {
    addContactShadow(px, frontArchZ + 0.08, 1.44, 1.18, 0.24, { shape: 'oval', y: 0.009, renderOrder: 3 });
    addContactShadow(px, frontArchZ, 1.00, 0.86, 0.30, { shape: 'oval', y: 0.012, renderOrder: 4 });
  });

  // 4e-2. 希尔维亚（实时跟随 playerPos）与长姐贝蒂（-6.0, 0.7）紧致双靴深炭黑接触影（地毯层 opacity=0.55，精准压暗绯红长毯！）
  const sylviaContactAo = addContactShadow(0.0, 0.5, 0.68, 0.34, 0.55, { shape: 'boots', y: 0.034, renderOrder: 5, maxOpacity: 0.58 });
  addContactShadow(-6.0, 0.7, 0.72, 0.36, 0.55, { shape: 'boots', y: 0.034, renderOrder: 5, maxOpacity: 0.58 });

  // 绯红长毯（x∈[-24,24], z∈[-1.18,+1.28]）两侧连续分段接触阴影 + 两端流苏落地影
  for (let i = 0; i < 8; i++) {
    const segX = -21.0 + i * 6.0;
    addContactShadow(segX, -1.27, 6.35, 0.42, 0.24, { shape: 'rect', y: 0.008, renderOrder: 2 });
    addContactShadow(segX, 1.37, 6.35, 0.42, 0.24, { shape: 'rect', y: 0.008, renderOrder: 2 });
    // 前景石收边沿内侧与后墙踢脚线阴影带
    addContactShadow(segX, 3.42, 6.6, 0.34, 0.20, { shape: 'rect', y: 0.008, renderOrder: 2 });
    addContactShadow(segX, -3.22, 6.6, 0.36, 0.22, { shape: 'rect', y: 0.008, renderOrder: 2 });
  }
  addContactShadow(-24.22, 0.05, 0.68, 2.76, 0.24, { shape: 'rect', y: 0.008, renderOrder: 2 });
  addContactShadow(24.22, 0.05, 0.68, 2.76, 0.24, { shape: 'rect', y: 0.008, renderOrder: 2 });

  // =========================================================================
  // 4f. 已彻底清除希尔维亚身后白大理石地上违和的室内灰蓝水渍贴片（createWetPuddleMirror）！
  //     仅保留极淡的抛光大理石窗光斜映柔辉，保持雪瓷地面洁净通透
  // =========================================================================

  // 抛光雪瓷大理石窗光斜映高光带（长毯南侧对应双拱门透光落地处 z≈1.90，宽 0.44m，严格 z∈[1.68,2.12] 严避长毯与前方家具）
  {
    let sheenTex = null;
    if (typeof document !== 'undefined' && document.createElement) {
      const sc = document.createElement('canvas');
      sc.width = 256;
      sc.height = 128;
      const sg = sc.getContext('2d');
      sg.clearRect(0, 0, 256, 128);
      const rg = sg.createRadialGradient(128, 64, 10, 128, 64, 122);
      rg.addColorStop(0.0, 'rgba(235, 246, 255, 0.85)');
      rg.addColorStop(0.42, 'rgba(186, 224, 254, 0.42)');
      rg.addColorStop(0.78, 'rgba(255, 240, 200, 0.14)');
      rg.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      sg.fillStyle = rg;
      sg.fillRect(0, 0, 256, 128);
      // 模拟大理石接缝处微光反射断层
      sg.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      sg.lineWidth = 1.5;
      sg.beginPath();
      sg.moveTo(42, 64);
      sg.lineTo(214, 64);
      sg.stroke();
      sheenTex = new THREE.CanvasTexture(sc);
      if ('SRGBColorSpace' in THREE) sheenTex.colorSpace = THREE.SRGBColorSpace;
      sheenTex.needsUpdate = true;
      tracker.tex(sheenTex);
    }
    const sheenGeo = tracker.geo(new THREE.PlaneGeometry(1.0, 1.0));
    sheenGeo.rotateX(-Math.PI * 0.5);
    const sheenSpots = [
      { x: -3.55, z: 1.94, w: 2.38, d: 0.72, baseOp: 0.28 },
      { x: 1.40, z: 1.92, w: 2.95, d: 0.76, baseOp: 0.32 },
    ];
    for (let i = 0; i < sheenSpots.length; i++) {
      const ss = sheenSpots[i];
      const sm = tracker.mat(new THREE.MeshBasicMaterial({
        map: sheenTex,
        color: 0xdbeafe,
        transparent: true,
        opacity: ss.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }));
      const mesh = new THREE.Mesh(sheenGeo, sm);
      mesh.position.set(ss.x, 0.012, ss.z);
      mesh.scale.set(ss.w, 1, ss.d);
      mesh.renderOrder = 2;
      group.add(mesh);
      floorSheenMats.push({ mat: sm, baseOp: ss.baseOp, phase: i * 1.4 });
    }
  }

  // =========================================================================
  // 4g. R6 增补：东西端廊口典雅石雕护脚座（贴靠端墙角落 |x|=24.86 > walkBounds 24.0）与精细接触阴影
  // =========================================================================
  {
    const bollardGroup = new THREE.Group();
    bollardGroup.name = 'hallway_near_end_stone_bollards';
    group.add(bollardGroup);

    const bollardProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.21, 0.0),
      new THREE.Vector2(0.21, 0.08),
      new THREE.Vector2(0.165, 0.13),
      new THREE.Vector2(0.135, 0.20),
      new THREE.Vector2(0.125, 0.46),
      new THREE.Vector2(0.155, 0.54),
      new THREE.Vector2(0.185, 0.61),
      new THREE.Vector2(0.145, 0.66),
      new THREE.Vector2(0.095, 0.69),
      new THREE.Vector2(0.002, 0.70),
    ];
    const bollardLatheGeo = tracker.geo(bakeStoneAO(new THREE.LatheGeometry(bollardProfile, 16), {
      bottomBand: 0.28, bottomStrength: 0.26, topBand: 0.16, topStrength: 0.14, downwardStrength: 0.26,
    }));
    const bollardPlinthGeo = createBeveledSlabGeo(0.46, 0.10, 0.46, 0.015, 3);
    const bollardRingGeo = tracker.geo(new THREE.TorusGeometry(0.142, 0.014, 8, 18));
    bollardRingGeo.rotateX(Math.PI * 0.5);
    const bollardOrbGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 1));

    // 严格置于育婴室拱门(-25.42, z=0.2)与地下酒窖拱门(+25.44, z=1.1)门框外侧墙角，零阻塞
    const bollardCoords = [
      { x: -24.86, z: -1.58 },
      { x: -24.86, z: 1.98 },
      { x: 24.86, z: -0.78 },
      { x: 24.86, z: 2.74 },
    ];
    for (let i = 0; i < bollardCoords.length; i++) {
      const bc = bollardCoords[i];
      const bg = new THREE.Group();
      bg.position.set(bc.x, 0, bc.z);

      const plinth = new THREE.Mesh(bollardPlinthGeo, mats.marblePlinth);
      plinth.position.y = 0.05;
      const body = new THREE.Mesh(bollardLatheGeo, mats.marbleRelief);
      body.position.y = 0.08;
      body.castShadow = true;
      const midRing = new THREE.Mesh(bollardRingGeo, mats.champagneGold);
      midRing.position.y = 0.38;
      const topRing = new THREE.Mesh(bollardRingGeo, mats.gildedBrass);
      topRing.scale.setScalar(1.32);
      topRing.position.y = 0.68;
      const orb = new THREE.Mesh(bollardOrbGeo, mats.crestCrystal);
      orb.position.y = 0.84;

      bg.add(plinth, body, midRing, topRing, orb);
      bollardGroup.add(bg);

      // 双层精细接地阴影（方座软影 + 核心咬地影）
      addContactShadow(bc.x, bc.z, 0.72, 0.72, 0.44, { shape: 'rect', y: 0.009 });
      addContactShadow(bc.x, bc.z, 0.52, 0.52, 0.30, { shape: 'oval', y: 0.011 });
    }
  }

  // （已彻底删除伸出红毯外沿刺进骑士底座与主角脚下的粗金压毯棒与橡果卡扣，改由 hallway.js 贴地 <=5mm 嵌毯细金条承担！）

  // =========================================================================
  // 帧更新：零 GC 室内微风帷幕、纹章挂毯、拱门银叶垂蔓与地坪水镜律动
  // =========================================================================
  const draftEnv = { windStrength: 0.25 };
  const sheenColDawn = new THREE.Color(0xdbeafe);
  const sheenColDusk = new THREE.Color(0xffd7b0);
  const sheenColNight = new THREE.Color(0x7dd3fc);
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.25;
    const baseDraft = 0.16 + rawWind * 0.38;
    const n = swayingFabrics.length;

    // 软渲染环境下隔帧分批更新布料顶点，首帧全量同步确保静帧截图垂褶饱满
    if (n > 0) {
      const stride = isSoftware && frameTick > 0 ? 2 : 1;
      const start = stride > 1 ? (frameTick & 1) : 0;
      for (let i = start; i < n; i += stride) {
        const item = swayingFabrics[i];
        draftEnv.windStrength = baseDraft * item.draftScale;
        item.handle.update(elapsed + item.phase, draftEnv);
      }
    }

    // 拱门柱肩小型银叶霜花垂蔓微摆
    for (let i = 0; i < swayingArchVines.length; i++) {
      const av = swayingArchVines[i];
      av.handle.sway(elapsed + av.phase, 0.45 + rawWind * 0.85);
    }

    // 拱门内侧微水汽镜面 & 抛光大理石窗光映带昼夜同步
    for (let i = 0; i < floorMirrors.length; i++) {
      floorMirrors[i].update(elapsed, env || null);
    }
    if (floorSheenMats.length > 0) {
      const sun = env && env.sunFactor ? env.sunFactor : 0;
      const dusk = env && env.duskFactor ? env.duskFactor : 0;
      const night = env && env.nightFactor ? env.nightFactor : 0;
      for (let i = 0; i < floorSheenMats.length; i++) {
        const item = floorSheenMats[i];
        item.mat.color.copy(sheenColDawn);
        if (dusk > 0.01) item.mat.color.lerp(sheenColDusk, dusk * 0.72);
        if (night > 0.01) item.mat.color.lerp(sheenColNight, night * 0.78);
        const breathe = 0.9 + 0.1 * Math.sin(elapsed * 1.15 + item.phase);
        const lum = 0.72 + sun * 0.38 + dusk * 0.26 + night * 0.12;
        item.mat.opacity = Math.min(0.42, item.baseOp * lum * breathe);
      }
    }

    // 希尔维亚双靴接触影实时同步玩家坐标（地毯上抬至 y=0.034 & opacity=0.55，大理石地坪落至 y=0.012 & opacity=0.38）
    if (sylviaContactAo && env && typeof env.playerX === 'number' && typeof env.playerZ === 'number') {
      const onCarpet = Math.abs(env.playerX) <= 24.0 && env.playerZ >= -1.18 && env.playerZ <= 1.28;
      sylviaContactAo.position.set(env.playerX, onCarpet ? 0.034 : 0.012, env.playerZ);
      if (sylviaContactAo.material) {
        sylviaContactAo.material.opacity = onCarpet ? 0.55 : 0.38;
      }
    }

    frameTick++;
  }

  function dispose() {
    swayingFabrics.length = 0;
    swayingArchVines.length = 0;
    floorMirrors.length = 0;
    floorSheenMats.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
