(function(global){
'use strict';
/**
 * chenglan_guild.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 区域 8 · 澄岚镇与北境旅途 · 澄岚镇冒险者公会大厅 (Ultra-Detailed HD-2D 3D Scene)
 *
 * 严格遵循 5 阶段只增不减打磨法：
 *   Pass 1 · 精制（Architecture & Spatial Composition）
 *   Pass 2 · 再精细化（Artisan Props & Storytelling Micro-Details）
 *   Pass 3 · 高质量化（Cinema Lighting, Volumetric Shaders & Live Atmosphere）
 *   Pass 4 · 创意化（Signature Innovations & Rich Micro-Interactions）
 *   Pass 5 · 检查（Audit, Syntax & Zero-Leak Verification）
 */

const SCENE_META = Object.freeze({
  id: 'chenglan_guild',
  name: '澄岚镇 · 冒险者公会大厅',
  subtitle: '木石梁柱大厅、委托悬赏板、魔兽徽饰与玛莎前台',
  region: 'journey',
  squad: 8,
  isInterior: true,
  defaultTime: 'dawn',
  defaultWeather: 'clear',
  leafType: 'ember',
  walkBounds: { minX: -16, maxX: 16, minZ: -2.4, maxZ: 2.8 },
  camera: { height: 4.8, dist: 14.0, fov: 37, lookY: 2.2, minX: -10.8, maxX: 10.8 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['悬赏委托公告板·接单翻牌飞卷特效', '玛莎黄铜魔晶鉴定秤·冰核晶光估值'],
});

function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();
  root.name = 'scene_chenglan_guild';

  // 安全克隆共享纹理以定制 repeat（严禁将 worldTex 原对象直接传给 tracker.tex）
  function cloneSharedTex(baseTex, rx = 1, ry = 1) {
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 自建专属程序化 CanvasTexture（全部登记至 tracker.tex，确保 dispose 零泄漏）
  function makeCanvasTex(w, h, drawFn, { repeat = false, rx = 1, ry = 1 } = {}) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const c = cv.getContext('2d');
    drawFn(c, w, h);
    const tex = new THREE.CanvasTexture(cv);
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx, ry);
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 共享基础材质库（全部经由 tracker.mat 追踪）
  const oakDarkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.76, metalness: 0.05 }));
  const oakMidMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.72, metalness: 0.05 }));
  const oakWarmMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7b5233, roughness: 0.68, metalness: 0.04 }));
  const stoneTrimMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9b9388, roughness: 0.86, metalness: 0.04 }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.42, metalness: 0.84 }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd6a84f, roughness: 0.28, metalness: 0.86 }));
  const copperMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb96a3a, roughness: 0.34, metalness: 0.82 }));
  const steelMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.9 }));
  const crimsonClothMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7c1d26, roughness: 0.85 }));
  const ivoryMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe7dfd1, roughness: 0.56 }));

  // ===========================================================================
  // PASS 1 · 精制（Architecture & Spatial Composition）
  // ===========================================================================
  const archGroup = new THREE.Group();
  root.add(archGroup);

  // 1.1 磨损深橡木长木板地面（宽裕包裹相机视野，绝不露底）
  const floorTex = cloneSharedTex(worldTex.woodPlanks('dark').map, 10, 6);
  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: floorTex,
    color: 0xcfbba6,
    roughness: 0.78,
    metalness: 0.05,
  }));
  const floor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(40, 26)), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, 4.5);
  floor.receiveShadow = true;
  archGroup.add(floor);

  // 中央粗织绯红迎宾长毯 + 两端金穗与压毯铜杆
  const carpetTex = cloneSharedTex(worldTex.royalCarpet('#6b1d24', '#d4a64a'), 7, 1);
  const carpetMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: carpetTex,
    roughness: 0.92,
    metalness: 0.02,
  }));
  const carpet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(28.4, 0.03, 3.0)), carpetMat);
  carpet.position.set(0, 0.015, 0.45);
  carpet.receiveShadow = true;
  archGroup.add(carpet);
  [-14.2, 14.2].forEach((cx) => {
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.035, 3.16, 10)), brassMat);
    rod.rotation.x = Math.PI * 0.5;
    rod.position.set(cx, 0.04, 0.45);
    archGroup.add(rod);
  });

  // 1.2 完整包裹墙体：下层粗砌暖灰石座墙 + 上层边陲半木白灰墙
  const stoneDadoTexBack = cloneSharedTex(worldTex.stoneWall('warm'), 10, 1.5);
  const stoneDadoMatBack = tracker.mat(new THREE.MeshStandardMaterial({ map: stoneDadoTexBack, color: 0xb7aca0, roughness: 0.88 }));
  const plasterTexBack = cloneSharedTex(worldTex.halfTimberWall('#e2d6be', '#3e291c'), 7, 2.1);
  const plasterMatBack = tracker.mat(new THREE.MeshStandardMaterial({ map: plasterTexBack, roughness: 0.82 }));

  const backLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 2.75, 0.45)), stoneDadoMatBack);
  backLower.position.set(0, 1.375, -6.15);
  backLower.receiveShadow = true;
  const backUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 8.2, 0.4)), plasterMatBack);
  backUpper.position.set(0, 6.85, -6.18);
  const dadoRailBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 0.22, 0.55)), oakDarkMat);
  dadoRailBack.position.set(0, 2.78, -6.0);
  archGroup.add(backLower, backUpper, dadoRailBack);

  // 左右封闭端墙 + 山墙三角封顶（防止宽屏或左右平移露空）
  const stoneDadoTexSide = cloneSharedTex(worldTex.stoneWall('warm'), 6, 1.5);
  const stoneDadoMatSide = tracker.mat(new THREE.MeshStandardMaterial({ map: stoneDadoTexSide, color: 0xb0a599, roughness: 0.88 }));
  const plasterTexSide = cloneSharedTex(worldTex.halfTimberWall('#dfd2b8', '#3c271a'), 5, 2.2);
  const plasterMatSide = tracker.mat(new THREE.MeshStandardMaterial({ map: plasterTexSide, roughness: 0.84 }));

  [-17.4, 17.4].forEach((sx) => {
    const sLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.45, 2.75, 24.5)), stoneDadoMatSide);
    sLow.position.set(sx, 1.375, 5.8);
    const sUp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 11.4, 24.5)), plasterMatSide);
    sUp.position.set(sx, 8.45, 5.8);
    const sRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.55, 0.22, 24.5)), oakDarkMat);
    sRail.position.set(sx, 2.78, 5.8);
    archGroup.add(sLow, sUp, sRail);
  });

  // 1.3 高挑原木人字桁架屋顶与天花板封壳（精确计算坡面法线与高度，严密遮盖高窗上方绝不穿帮）
  const roofPlankTex = cloneSharedTex(worldTex.woodPlanks('dark').map, 10, 4);
  const roofPlankMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: roofPlankTex,
    color: 0x7a5c44,
    roughness: 0.85,
    side: THREE.DoubleSide,
  }));
  const backSlope = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(37.6, 12.8)), roofPlankMat);
  backSlope.position.set(0, 12.15, -1.0);
  backSlope.rotation.x = 1.28;
  const frontSlope = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(37.6, 13.6)), roofPlankMat);
  frontSlope.position.set(0, 12.0, 10.6);
  frontSlope.rotation.x = Math.PI - 1.28;
  const ridgeBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(37.2, 0.48, 0.42)), oakDarkMat);
  ridgeBeam.position.set(0, 13.8, 4.5);
  archGroup.add(backSlope, frontSlope, ridgeBeam);

  // 7 榀巨型原木立柱与人字桁架梁
  const trussXs = [-15.4, -10.4, -5.0, 0.2, 5.4, 10.4, 15.4];
  trussXs.forEach((tx) => {
    // 后墙主立柱与柱础石墩
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.65, 0.72)), stoneTrimMat);
    plinth.position.set(tx, 0.325, -5.65);
    const col = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 10.4, 0.46)), oakDarkMat);
    col.position.set(tx, 5.5, -5.65);
    archGroup.add(plinth, col);

    // 悬挑横梁与斜撑人字桁架（紧贴屋面坡角）
    const tieBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.42, 16.4)), oakDarkMat);
    tieBeam.position.set(tx, 9.65, 2.2);
    const kneeL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 2.5, 0.28)), oakMidMat);
    kneeL.position.set(tx, 8.6, -4.7);
    kneeL.rotation.x = -0.68;
    const rafterB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.3, 0.34, 12.2)), oakDarkMat);
    rafterB.position.set(tx, 12.0, -1.0);
    rafterB.rotation.x = -0.291;
    const rafterF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.3, 0.34, 12.8)), oakDarkMat);
    rafterF.position.set(tx, 11.95, 10.2);
    rafterF.rotation.x = 0.291;
    const kingPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 4.2, 0.26)), oakMidMat);
    kingPost.position.set(tx, 11.75, 4.5);
    archGroup.add(tieBeam, kneeL, rafterB, rafterF, kingPost);
  });

  // 1.4 二层挑空木廊道与雕花木栏杆（分段严密绕开壁炉烟囱，增强空间层次）
  const mezzSegments = [
    { x: -12.6, w: 9.2 },
    { x: 6.1, w: 22.0 },
  ];
  mezzSegments.forEach(({ x, w }) => {
    const deck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.28, 1.85)), oakDarkMat);
    deck.position.set(x, 5.05, -5.05);
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.12, 0.14)), oakMidMat);
    railTop.position.set(x, 5.95, -4.18);
    const railBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.1, 0.12)), oakMidMat);
    railBot.position.set(x, 5.25, -4.18);
    archGroup.add(deck, railTop, railBot);

    const posts = Math.max(3, Math.floor(w / 1.1));
    for (let i = 0; i <= posts; i++) {
      const px = x - w * 0.5 + (i / posts) * w;
      const isMajor = i % 3 === 0;
      const spindle = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(isMajor ? 0.12 : 0.06, isMajor ? 0.92 : 0.72, isMajor ? 0.12 : 0.06)),
        isMajor ? oakDarkMat : oakWarmMat
      );
      spindle.position.set(px, isMajor ? 5.58 : 5.6, -4.18);
      archGroup.add(spindle);
      if (isMajor) {
        const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.2, 0.55, 1.35)), oakDarkMat);
        corbel.position.set(px, 4.72, -5.25);
        corbel.rotation.x = 0.24;
        archGroup.add(corbel);
      }
    }
  });

  // 1.5 后墙高处 3 扇高拱格子窗 + 丁达尔体积光柱（精准居中于立柱开间之间，零穿插）
  const winPaneTex = worldTex.windowPanes(true); // 共享纹理，绝不入 tracker.tex
  const highWindows = [];
  [-12.9, -2.4, 7.9].forEach((wx, idx) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 7.65, -5.92);

    const paneMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: winPaneTex,
      emissiveMap: winPaneTex,
      emissive: new THREE.Color(0xfff1cc),
      emissiveIntensity: 1.5,
      roughness: 0.18,
    }));
    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.35, 2.75)), paneMat);
    const frameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 2.95, 0.32)), oakDarkMat);
    frameL.position.set(-1.26, 0, 0.08);
    const frameR = frameL.clone();
    frameR.position.x = 1.26;
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.9, 0.24, 0.48)), stoneTrimMat);
    sill.position.set(0, -1.46, 0.14);
    const arch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.22, 0.14, 10, 20, Math.PI)), oakDarkMat);
    arch.position.set(0, 1.34, 0.08);
    const archGlass = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.16, 20, 0, Math.PI)), paneMat);
    archGlass.position.set(0, 1.34, -0.01);
    wg.add(pane, archGlass, frameL, frameR, sill, arch);

    const shaft = H.createVolumetricShaft(tracker, {
      topR: 1.05,
      botR: 2.65,
      height: 11.8,
      color: 0xffe8b8,
      opacity: 0.2,
    });
    shaft.mesh.position.set(idx === 0 ? 1.1 : idx === 2 ? -0.9 : 0.4, -3.5, 4.4);
    shaft.mesh.rotation.set(0.58, 0, idx === 2 ? 0.12 : -0.14);
    wg.add(shaft.mesh);

    archGroup.add(wg);
    highWindows.push({ paneMat, shaft });
  });

  // 1.6 三处真实 3D 出口木门建筑（与 3 个传送门精准呼应）
  function buildGuildDoor({ x, z, rotY, width, height, title, sub, lanternColor }) {
    const dg = new THREE.Group();
    dg.position.set(x, 0, z);
    dg.rotation.y = rotY;

    // 粗石拱门框 + 厚重橡木双扇门板
    const jambL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, height + 0.35, 0.52)), stoneTrimMat);
    jambL.position.set(-width * 0.5 - 0.16, (height + 0.35) * 0.5, 0);
    const jambR = jambL.clone();
    jambR.position.x = width * 0.5 + 0.16;
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.9, 0.42, 0.64)), oakDarkMat);
    lintel.position.set(0, height + 0.22, 0.04);

    const doorPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, height, 0.18)), oakMidMat);
    doorPanel.position.set(0, height * 0.5, -0.05);
    const midSeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, height, 0.22)), oakDarkMat);
    midSeam.position.set(0, height * 0.5, -0.03);
    dg.add(jambL, jambR, lintel, doorPanel, midSeam);

    // 包铁横带与黄铜门环
    [0.55, height * 0.5, height - 0.55].forEach((hy) => {
      const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.12, 0.12, 0.22)), ironMat);
      strap.position.set(0, hy, -0.02);
      dg.add(strap);
    });
    [-0.3, 0.3].forEach((kx) => {
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.024, 8, 16)), brassMat);
      ring.position.set(kx, height * 0.46, 0.12);
      dg.add(ring);
    });

    // 门楣木牌匾
    const signTex = makeCanvasTex(512, 128, (c, w, h) => {
      c.fillStyle = '#332014';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#d4a64a';
      c.lineWidth = 8;
      c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = '#fde68a';
      c.font = 'bold 42px Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(title, w * 0.5, h * 0.42);
      c.fillStyle = '#e2d6be';
      c.font = '24px sans-serif';
      c.fillText(sub, w * 0.5, h * 0.78);
    });
    const signMat = tracker.mat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 }));
    const signBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.3, 0.64, 0.1)), signMat);
    signBoard.position.set(0, height + 0.76, 0.14);
    dg.add(signBoard);

    // 门侧铁艺壁灯
    const glowMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: new THREE.Color(lanternColor),
      emissiveIntensity: 2.1,
      roughness: 0.2,
    }));
    const lBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.1, 0.34, 6)), glowMat);
    lBody.position.set(width * 0.5 + 0.38, height * 0.78, 0.35);
    const lCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.18, 0.16, 6)), ironMat);
    lCap.position.set(width * 0.5 + 0.38, height * 0.78 + 0.24, 0.35);
    const lArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, 0.08, 0.36)), ironMat);
    lArm.position.set(width * 0.5 + 0.38, height * 0.78 + 0.14, 0.18);
    dg.add(lBody, lCap, lArm);

    root.add(dg);
    return glowMat;
  }

  const doorGlowMats = [
    buildGuildDoor({ x: -17.12, z: 0.9, rotY: Math.PI * 0.5, width: 2.35, height: 3.3, title: '澄岚镇 · 冒险者公会', sub: '← 步出正门 · 澄岚水街', lanternColor: 0xffc66d }),
    buildGuildDoor({ x: -17.12, z: -2.05, rotY: Math.PI * 0.5, width: 1.55, height: 2.75, title: '南廊偏门', sub: '← 通往霁馆歇脚', lanternColor: 0x7dd3fc }),
    buildGuildDoor({ x: 17.12, z: 0.3, rotY: -Math.PI * 0.5, width: 2.1, height: 3.1, title: '北林出击门', sub: '整备出发 · 前往澄岚北林 →', lanternColor: 0x34d399 }),
  ];

  // 1.7 大厅核心景观① · 宏伟木框「悬赏委托公告板」（x: -2.2, z: -4.4）
  const bountyGroup = new THREE.Group();
  bountyGroup.position.set(-2.2, 0, -4.4);
  root.add(bountyGroup);

  // 立柱、底撑、木框与小檐顶
  [-1.95, 1.95].forEach((bx) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 3.65, 0.24)), oakDarkMat);
    post.position.set(bx, 1.825, 0);
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.22, 0.88)), oakDarkMat);
    foot.position.set(bx, 0.11, 0);
    bountyGroup.add(post, foot);
  });
  const boardBackingTex = makeCanvasTex(768, 512, (c, w, h) => {
    c.fillStyle = '#5a3a22';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 36) {
      c.fillStyle = y % 72 === 0 ? 'rgba(30,16,8,0.22)' : 'rgba(255,220,170,0.06)';
      c.fillRect(0, y, w, 34);
    }
    c.strokeStyle = '#331e10';
    c.lineWidth = 14;
    c.strokeRect(7, 7, w - 14, h - 14);
    // 顶部粉笔书写的公会悬赏标语
    c.fillStyle = '#f5e1b8';
    c.font = 'bold 34px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('✦ 澄 岚 镇 冒 险 者 委 托 悬 赏 榜 ✦', w * 0.5, 48);
    c.strokeStyle = 'rgba(245,225,184,0.45)';
    c.lineWidth = 2;
    c.beginPath(); c.moveTo(64, 68); c.lineTo(w - 64, 68); c.stroke();
  });
  const boardBack = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(3.8, 2.5, 0.14)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: boardBackingTex, roughness: 0.85 }))
  );
  boardBack.position.set(0, 2.25, 0);
  const boardHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.35, 0.24, 0.52)), oakDarkMat);
  boardHeader.position.set(0, 3.62, 0.08);
  const boardEave = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.5, 0.16, 0.72)), oakMidMat);
  boardEave.position.set(0, 3.8, 0.16);
  boardEave.rotation.x = 0.22;
  bountyGroup.add(boardBack, boardHeader, boardEave);

  // 顶部公会双斧纹章盾牌
  const crestGroup = new THREE.Group();
  crestGroup.position.set(0, 4.18, 0.26);
  const shield = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.26, 0.1, 6)), crimsonClothMat);
  shield.rotation.x = Math.PI * 0.5;
  const shieldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.38, 0.04, 8, 6)), brassMat);
  crestGroup.add(shield, shieldRim);
  [-0.58, 0.58].forEach((ang) => {
    const axe = new THREE.Group();
    axe.rotation.z = ang;
    const haft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 1.25, 8)), oakDarkMat);
    const blade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.22, 0.03)), steelMat);
    blade.position.set(ang > 0 ? 0.14 : -0.14, 0.44, 0);
    axe.add(haft, blade);
    crestGroup.add(axe);
  });
  bountyGroup.add(crestGroup);

  // 生成 3 类专属高精委托单纹理 + 通用杂项告示纹理
  function createPosterTex(type) {
    return makeCanvasTex(256, 320, (c, w, h) => {
      const cfg = {
        wolf: { bg: '#f5e6c8', band: '#991b1b', title: '紧急讨伐', sub: '北林霜狼群', reward: '赏金 18 银', seal: '#dc2626' },
        herb: { bg: '#eef2dc', band: '#166534', title: '药草采集', sub: '寒雾冰蓝草', reward: '赏金 12 银', seal: '#15803d' },
        caravan: { bg: '#f7ebd2', band: '#b45309', title: '商队护送', sub: '北境雪松驿', reward: '赏金 25 银', seal: '#d97706' },
        misc: { bg: '#ead9b8', band: '#574232', title: '镇民委托', sub: '修缮与巡逻', reward: '赏金 6 银', seal: '#92400e' },
      }[type];
      c.fillStyle = cfg.bg;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#785a3a';
      c.lineWidth = 6;
      c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = cfg.band;
      c.fillRect(16, 18, w - 32, 48);
      c.fillStyle = '#fffbeb';
      c.font = 'bold 28px Georgia, serif';
      c.textAlign = 'center';
      c.fillText(cfg.title, w * 0.5, 52);

      // 中央手绘徽图
      c.fillStyle = 'rgba(60,36,18,0.16)';
      c.fillRect(34, 82, w - 68, 96);
      c.strokeStyle = cfg.band;
      c.lineWidth = 4;
      c.beginPath();
      if (type === 'wolf') {
        c.moveTo(82, 162); c.lineTo(100, 100); c.lineTo(128, 122); c.lineTo(156, 100); c.lineTo(174, 162); c.closePath();
      } else if (type === 'herb') {
        c.moveTo(128, 170); c.lineTo(128, 96); c.moveTo(128, 148); c.quadraticCurveTo(86, 132, 92, 104);
        c.moveTo(128, 140); c.quadraticCurveTo(170, 126, 164, 98);
      } else {
        c.arc(128, 130, 32, 0, Math.PI * 2); c.moveTo(96, 130); c.lineTo(160, 130);
      }
      c.stroke();

      c.fillStyle = '#291a0e';
      c.font = 'bold 24px sans-serif';
      c.fillText(cfg.sub, w * 0.5, 214);
      c.fillStyle = cfg.band;
      c.font = 'bold 26px Georgia, serif';
      c.fillText(cfg.reward, w * 0.5, 256);

      // 火漆蜡印
      c.fillStyle = cfg.seal;
      c.beginPath(); c.arc(w - 48, h - 42, 20, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#fde68a'; c.lineWidth = 2; c.stroke();
    });
  }

  const posterTexMap = {
    wolf: createPosterTex('wolf'),
    herb: createPosterTex('herb'),
    caravan: createPosterTex('caravan'),
    misc: createPosterTex('misc'),
  };

  // 板面钉满 15 张立体羊皮卷委托单与通缉令（分属 3 类可联动翻牌高亮）
  const posterSpecs = [
    // 第 0 类：北林清野 · 霜狼讨伐
    { cat: 0, type: 'wolf', x: -1.32, y: 2.75, w: 0.62, h: 0.78, rot: -0.07 },
    { cat: 0, type: 'wolf', x: -0.58, y: 2.66, w: 0.56, h: 0.72, rot: 0.05 },
    { cat: 0, type: 'wolf', x: -1.04, y: 1.82, w: 0.58, h: 0.74, rot: 0.08 },
    // 第 1 类：寒雾药草采集
    { cat: 1, type: 'herb', x: 0.06, y: 2.78, w: 0.58, h: 0.74, rot: -0.04 },
    { cat: 1, type: 'herb', x: -0.26, y: 1.76, w: 0.6, h: 0.76, rot: -0.09 },
    { cat: 1, type: 'herb', x: 0.44, y: 1.88, w: 0.54, h: 0.68, rot: 0.06 },
    // 第 2 类：护送北境商队
    { cat: 2, type: 'caravan', x: 0.74, y: 2.74, w: 0.6, h: 0.76, rot: 0.04 },
    { cat: 2, type: 'caravan', x: 1.42, y: 2.66, w: 0.58, h: 0.74, rot: -0.08 },
    { cat: 2, type: 'caravan', x: 1.12, y: 1.78, w: 0.62, h: 0.78, rot: 0.05 },
    // 边缘散落普通镇民委托单（增加满墙丰厚层次）
    { cat: -1, type: 'misc', x: -1.58, y: 1.92, w: 0.44, h: 0.56, rot: -0.12 },
    { cat: -1, type: 'misc', x: -1.46, y: 1.24, w: 0.46, h: 0.54, rot: 0.09 },
    { cat: -1, type: 'misc', x: -0.68, y: 1.24, w: 0.48, h: 0.52, rot: -0.05 },
    { cat: -1, type: 'misc', x: 0.16, y: 1.22, w: 0.45, h: 0.54, rot: 0.07 },
    { cat: -1, type: 'misc', x: 0.88, y: 1.24, w: 0.48, h: 0.54, rot: -0.06 },
    { cat: -1, type: 'misc', x: 1.56, y: 1.32, w: 0.44, h: 0.56, rot: 0.11 },
  ];

  const bountyPosters = posterSpecs.map((sp, idx) => {
    const pMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: posterTexMap[sp.type],
      emissive: new THREE.Color(0xfbbf24),
      emissiveIntensity: 0.0,
      roughness: 0.78,
      side: THREE.DoubleSide,
    }));
    const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), pMat);
    const baseZ = 0.09 + (idx % 3) * 0.008;
    mesh.position.set(sp.x, sp.y, baseZ);
    mesh.rotation.z = sp.rot;
    bountyGroup.add(mesh);

    const pinCol = sp.cat === 0 ? 0xdc2626 : sp.cat === 1 ? 0x16a34a : 0xf59e0b;
    const pin = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.032, 8, 8)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: pinCol, roughness: 0.3, metalness: 0.5 }))
    );
    pin.position.set(sp.x, sp.y + sp.h * 0.41, baseZ + 0.02);
    bountyGroup.add(pin);

    return { mesh, mat: pMat, cat: sp.cat, baseZ, baseRotZ: sp.rot, flipTimer: 0 };
  });

  // 1.8 大厅核心景观② · 玛莎弧形橡木前台 & 黄铜魔晶鉴定秤（x: 4.8, z: -4.2）
  const counterGroup = new THREE.Group();
  counterGroup.position.set(4.8, 0, -4.2);
  root.add(counterGroup);

  // 弧形三段橡木主柜台 + 铜脚踏杆 + 侧翼木栏隔板
  const counterBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.2, 1.08, 1.1)), oakMidMat);
  counterBody.position.set(0, 0.54, 0);
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  const counterTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.48, 0.1, 1.36)), oakWarmMat);
  counterTop.position.set(0, 1.12, 0.04);
  const footRail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.035, 4.1, 10)), brassMat);
  footRail.rotation.z = Math.PI * 0.5;
  footRail.position.set(0, 0.22, 0.68);
  counterGroup.add(counterBody, counterTop, footRail);

  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 1.08, 1.0)), oakMidMat);
    wing.position.set(side * 2.28, 0.54, -0.35);
    wing.rotation.y = side * -0.45;
    const wingTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.08, 0.1, 1.2)), oakWarmMat);
    wingTop.position.set(side * 2.28, 1.12, -0.35);
    wingTop.rotation.y = side * -0.45;
    // 前台两侧木格栏隔板
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 1.55, 0.14)), oakDarkMat);
    post.position.set(side * 2.02, 1.88, 0.55);
    counterGroup.add(wing, wingTop, post);
  });
  const topHeaderBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.25, 0.14, 0.16)), oakDarkMat);
  topHeaderBar.position.set(0, 2.66, 0.55);
  counterGroup.add(topHeaderBar);

  // 玛莎前台招牌牌匾
  const marthaSignTex = makeCanvasTex(512, 112, (c, w, h) => {
    c.fillStyle = '#2d1c12';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#d6a84f';
    c.lineWidth = 6;
    c.strokeRect(6, 6, w - 12, h - 12);
    c.fillStyle = '#fef3c7';
    c.font = 'bold 34px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('玛莎接待前台 · 委托结算与魔晶鉴定', w * 0.5, 68);
  });
  const marthaSign = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(3.4, 0.52, 0.08)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: marthaSignTex, roughness: 0.55 }))
  );
  marthaSign.position.set(0, 2.86, 0.56);
  counterGroup.add(marthaSign);

  // 台面道具：摊开的登记簿、墨水瓶羽毛笔、委托印章盒
  const ledgerTex = makeCanvasTex(256, 192, (c, w, h) => {
    c.fillStyle = '#f8f0dc';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#4a2f1d';
    c.fillRect(w * 0.5 - 3, 0, 6, h);
    c.strokeStyle = '#9ca3af';
    c.lineWidth = 2;
    for (let y = 24; y < h - 16; y += 22) {
      c.beginPath(); c.moveTo(16, y); c.lineTo(w * 0.5 - 12, y); c.stroke();
      c.beginPath(); c.moveTo(w * 0.5 + 12, y); c.lineTo(w - 16, y); c.stroke();
    }
    c.fillStyle = '#7c1d26';
    c.fillRect(w - 58, h - 46, 28, 22);
  });
  const ledger = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.68, 0.05, 0.46)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: ledgerTex, roughness: 0.78 }))
  );
  ledger.position.set(-1.25, 1.2, 0.24);
  ledger.rotation.y = 0.14;
  const inkwell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.07, 0.11, 10)), ironMat);
  inkwell.position.set(-0.78, 1.23, 0.18);
  const quill = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.035, 0.34, 5)), ivoryMat);
  quill.position.set(-0.74, 1.38, 0.18);
  quill.rotation.z = -0.38;
  const stampBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.11, 0.28)), oakDarkMat);
  stampBox.position.set(1.38, 1.22, 0.22);
  const inkPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.04, 0.16)), crimsonClothMat);
  inkPad.position.set(1.38, 1.29, 0.22);
  counterGroup.add(ledger, inkwell, quill, stampBox, inkPad);

  // ★ 招牌核心道具：黄铜魔晶鉴定天平秤 + 北林冰魔核
  const scaleGroup = new THREE.Group();
  scaleGroup.position.set(0.18, 1.18, 0.18);
  counterGroup.add(scaleGroup);

  const scaleBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.26, 0.34, 0.12, 12)), brassMat);
  scaleBase.position.y = 0.06;
  const socketMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 1.1,
    roughness: 0.15,
  }));
  const crystalSocket = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.032, 8, 20)), socketMat);
  crystalSocket.rotation.x = Math.PI * 0.5;
  crystalSocket.position.y = 0.13;
  const scalePillar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.058, 0.78, 10)), brassMat);
  scalePillar.position.y = 0.48;
  const dialArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.022, 8, 24, Math.PI)), brassMat);
  dialArc.position.set(0, 0.66, 0.04);
  scaleGroup.add(scaleBase, crystalSocket, scalePillar, dialArc);

  // 刻度指针（交互时猛然飙升）
  const pointerPivot = new THREE.Group();
  pointerPivot.position.set(0, 0.66, 0.06);
  const pointerNeedle = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.018, 0.24, 6)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.8 }))
  );
  pointerNeedle.position.y = 0.12;
  pointerPivot.add(pointerNeedle);
  scaleGroup.add(pointerPivot);

  // 可真实倾斜摆动的天平横梁 + 双悬铜盘
  const scaleBeamPivot = new THREE.Group();
  scaleBeamPivot.position.set(0, 0.86, 0);
  const beamBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.045, 0.05)), brassMat);
  scaleBeamPivot.add(beamBar);

  function makeScalePan(px) {
    const pg = new THREE.Group();
    pg.position.set(px, 0, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.44, 5)), brassMat);
      chain.position.set(Math.cos(a) * 0.07, -0.22, Math.sin(a) * 0.07);
      chain.rotation.z = Math.cos(a) * 0.28;
      chain.rotation.x = -Math.sin(a) * 0.28;
      pg.add(chain);
    }
    const dish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.16, 0.05, 16)), brassMat);
    dish.position.y = -0.44;
    pg.add(dish);
    return pg;
  }
  const panLeft = makeScalePan(-0.46);
  const panRight = makeScalePan(0.46);
  // 左盘放置黄铜标准砝码
  [[-0.05, 0.06, 0.08], [0.06, 0.045, 0.06]].forEach(([wx, wy, wh]) => {
    const wt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.05, wh, 10)), copperMat);
    wt.position.set(wx, -0.41 + wy * 0.5, 0);
    panLeft.add(wt);
  });

  // 右盘安放：璀璨北林冰魔核（棱晶 + 内核 + 冰光环）
  const iceCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 1.35,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const iceCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), iceCoreMat);
  iceCore.scale.set(0.85, 1.45, 0.85);
  iceCore.position.y = -0.24;
  panRight.add(iceCore);

  scaleBeamPivot.add(panLeft, panRight);
  scaleGroup.add(scaleBeamPivot);

  // 1.9 大厅核心景观③ · 豪爽「大酒桶吧台」与请客铜钟（x: -10.0, z: -4.8）
  const barGroup = new THREE.Group();
  barGroup.position.set(-10.0, 0, -4.8);
  root.add(barGroup);

  const barCounter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.0, 1.06, 0.95)), oakDarkMat);
  barCounter.position.set(0, 0.53, 0.95);
  const barTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.24, 0.1, 1.18)), oakWarmMat);
  barTop.position.set(0, 1.1, 0.98);
  barGroup.add(barCounter, barTop);

  // 三只并排巨型橡木酒桶 + 铁箍 + 铜龙头 + 接酒木桶
  [-1.28, 0, 1.28].forEach((bx) => {
    const keg = new THREE.Group();
    keg.position.set(bx, 1.35, -0.35);
    const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.52, 0.52, 1.18, 16)), oakMidMat);
    body.rotation.x = Math.PI * 0.5;
    keg.add(body);
    [-0.4, 0, 0.4].forEach((hz) => {
      const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.525, 0.025, 8, 20)), ironMat);
      hoop.position.z = hz;
      keg.add(hoop);
    });
    const tap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 8)), copperMat);
    tap.rotation.x = Math.PI * 0.5;
    tap.position.set(0, -0.18, 0.66);
    const rack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.85, 0.92)), oakDarkMat);
    rack.position.set(0, -0.92, 0);
    keg.add(tap, rack);
    barGroup.add(keg);
  });

  // 吧台后木酒架与玻璃酒瓶
  const bottleShelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.8, 0.12, 0.36)), oakDarkMat);
  bottleShelf.position.set(0, 2.52, -0.88);
  barGroup.add(bottleShelf);
  const bottleCols = [0x15803d, 0xb45309, 0x991b1b, 0x0369a1, 0xd97706];
  for (let i = 0; i < 9; i++) {
    const bMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: bottleCols[i % bottleCols.length],
      roughness: 0.16,
      metalness: 0.15,
    }));
    const bt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.065, 0.32 + (i % 3) * 0.05, 8)), bMat);
    bt.position.set(-1.55 + i * 0.38, 2.75, -0.85);
    barGroup.add(bt);
  }

  // 吧台一排泡沫麦酒杯（敲钟时涌起欢腾金泡）
  const foamMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.72 }));
  const mugPositions = [-1.45, -0.92, -0.35, 0.25, 0.78];
  mugPositions.forEach((mx) => {
    const mug = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.065, 0.18, 10)), oakWarmMat);
    mug.position.set(mx, 1.24, 1.05);
    const foam = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.076, 10, 8)), foamMat);
    foam.scale.set(1, 0.58, 1);
    foam.position.set(mx, 1.34, 1.05);
    barGroup.add(mug, foam);
  });

  // 吧台右角高悬「请客铜钟」
  const bellBracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 1.15, 0.12)), oakDarkMat);
  bellBracket.position.set(1.62, 1.72, 1.05);
  const bellArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.55, 0.1, 0.1)), ironMat);
  bellArm.position.set(1.42, 2.26, 1.05);
  barGroup.add(bellBracket, bellArm);

  const bellPivot = new THREE.Group();
  bellPivot.position.set(1.22, 2.22, 1.05);
  const bellBody = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.34, 16, 1, true)), brassMat);
  bellBody.position.y = -0.18;
  const bellRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.025, 8, 18)), brassMat);
  bellRim.rotation.x = Math.PI * 0.5;
  bellRim.position.y = -0.34;
  const bellClapper = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.05, 8, 8)), copperMat);
  bellClapper.position.y = -0.36;
  const pullRope = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 6)), crimsonClothMat);
  pullRope.position.y = -0.58;
  bellPivot.add(bellBody, bellRim, bellClapper, pullRope);
  barGroup.add(bellPivot);

  // 1.10 大厅核心景观④ · 粗石大壁炉 + 巨型冰角鹿/魔兽角饰双斧徽章（x: -6.4, z: -5.4）
  const fireplace = H.createFireplace(tracker, { width: 3.1, height: 2.6, color: 0xb8afa3 });
  fireplace.group.position.set(-6.4, 0, -5.4);
  root.add(fireplace.group);

  // 粗石高烟囱胸墙直抵屋顶桁架
  const chimneyTex = cloneSharedTex(worldTex.stoneWall('warm'), 2.2, 4.5);
  const chimneyMat = tracker.mat(new THREE.MeshStandardMaterial({ map: chimneyTex, color: 0xa69d91, roughness: 0.9 }));
  const chimneyBreast = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.65, 8.8, 0.95)), chimneyMat);
  chimneyBreast.position.set(-6.4, 7.0, -5.58);
  const hearthPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.8, 0.14, 1.65)), stoneTrimMat);
  hearthPad.position.set(-6.4, 0.07, -4.95);
  const stewPot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.28, 12, 10)), ironMat);
  stewPot.scale.set(1, 0.78, 1);
  stewPot.position.set(-6.4, 0.92, -5.25);
  root.add(chimneyBreast, hearthPad, stewPot);

  // 壁炉正上方：巨型冰角鹿/魔兽角饰 + 交叉双斧徽章 + 冰蓝符文颈环
  const trophyGroup = new THREE.Group();
  trophyGroup.position.set(-6.4, 3.68, -5.02);
  root.add(trophyGroup);

  const plaque = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.68, 0.5, 0.12, 8)), oakDarkMat);
  plaque.rotation.x = Math.PI * 0.5;
  const stagHead = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.28, 0.68, 7)), oakMidMat);
  stagHead.rotation.x = Math.PI * 0.55;
  stagHead.position.set(0, -0.08, 0.34);
  const trophyRuneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.55,
    roughness: 0.2,
  }));
  const runeCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.26, 0.032, 8, 18)), trophyRuneMat);
  runeCollar.position.set(0, -0.02, 0.16);
  trophyGroup.add(plaque, stagHead, runeCollar);

  // 对称分叉巨型冰鹿角 + 背后交叉大双斧
  [-1, 1].forEach((side) => {
    const mainHorn = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.07, 1.38, 8)), ivoryMat);
    mainHorn.position.set(side * 0.62, 0.56, 0.32);
    mainHorn.rotation.z = side * -0.68;
    mainHorn.rotation.x = 0.22;
    const tine1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.04, 0.56, 6)), ivoryMat);
    tine1.position.set(side * 0.45, 0.68, 0.42);
    tine1.rotation.z = side * -0.15;
    const tine2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.036, 0.62, 6)), ivoryMat);
    tine2.position.set(side * 0.92, 0.92, 0.35);
    tine2.rotation.z = side * -0.25;
    const tine3 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.03, 0.48, 6)), ivoryMat);
    tine3.position.set(side * 1.12, 0.72, 0.28);
    tine3.rotation.z = side * -0.95;

    const battleAxe = new THREE.Group();
    battleAxe.rotation.z = side * 0.65;
    battleAxe.position.z = -0.02;
    const haft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.035, 2.15, 8)), oakDarkMat);
    const blade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.45, 0.36, 0.04)), steelMat);
    blade.position.set(side * 0.2, 0.78, 0);
    battleAxe.add(haft, blade);
    trophyGroup.add(mainHorn, tine1, tine2, tine3, battleAxe);
  });

  // 1.11 大厅核心景观⑤ · 巨幅手绘羊皮卷「澄岚北林作战地图墙」（x: 11.4, z: -4.8）
  const mapWallGroup = new THREE.Group();
  mapWallGroup.position.set(11.4, 2.38, -5.78);
  root.add(mapWallGroup);

  const northMapTex = makeCanvasTex(1024, 640, (c, w, h) => {
    // 复古羊皮纸底色与边缘烘焦渐变
    const bg = c.createRadialGradient(w * 0.5, h * 0.5, 60, w * 0.5, h * 0.5, w * 0.62);
    bg.addColorStop(0, '#f4e5c3');
    bg.addColorStop(0.75, '#e2c997');
    bg.addColorStop(1, '#b6905c');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 经纬航线网
    c.strokeStyle = 'rgba(92,60,32,0.18)';
    c.lineWidth = 1.5;
    for (let x = 64; x < w; x += 88) { c.beginPath(); c.moveTo(x, 24); c.lineTo(x, h - 24); c.stroke(); }
    for (let y = 64; y < h; y += 84) { c.beginPath(); c.moveTo(24, y); c.lineTo(w - 24, y); c.stroke(); }

    // 蜿蜒澄岚寒雾溪流
    c.strokeStyle = '#3b82f6';
    c.lineWidth = 14;
    c.beginPath();
    c.moveTo(88, h - 78);
    c.bezierCurveTo(260, h - 180, 380, 290, 560, 250);
    c.bezierCurveTo(720, 210, 820, 120, 940, 86);
    c.stroke();
    c.strokeStyle = '#93c5fd';
    c.lineWidth = 5;
    c.stroke();

    // 等高线山脊与北林针叶树符号
    c.strokeStyle = 'rgba(110,72,38,0.42)';
    c.lineWidth = 2.5;
    [[310, 210, 130, 85], [680, 230, 165, 110], [790, 440, 145, 90]].forEach(([cx, cy, rx, ry]) => {
      for (let k = 1; k <= 3; k++) {
        c.beginPath();
        c.ellipse(cx, cy, rx * (k / 3), ry * (k / 3), 0.25, 0, Math.PI * 2);
        c.stroke();
      }
    });
    // 山峰三角
    c.fillStyle = '#6b4c35';
    [[260, 165], [320, 145], [640, 160], [720, 135], [780, 175]].forEach(([mx, my]) => {
      c.beginPath(); c.moveTo(mx, my - 38); c.lineTo(mx + 34, my + 18); c.lineTo(mx - 34, my + 18); c.closePath(); c.fill();
      c.fillStyle = '#f8fafc';
      c.beginPath(); c.moveTo(mx, my - 38); c.lineTo(mx + 12, my - 16); c.lineTo(mx - 12, my - 16); c.closePath(); c.fill();
      c.fillStyle = '#6b4c35';
    });
    // 森林小松树印记
    c.fillStyle = '#2d5a3b';
    for (let i = 0; i < 42; i++) {
      const tx = 170 + ((i * 173) % 720);
      const ty = 130 + ((i * 131) % 360);
      c.beginPath(); c.moveTo(tx, ty - 14); c.lineTo(tx + 9, ty + 6); c.lineTo(tx - 9, ty + 6); c.closePath(); c.fill();
    }

    // 标题、地标中文标注与罗盘玫瑰
    c.strokeStyle = '#4a2c16';
    c.lineWidth = 10;
    c.strokeRect(18, 18, w - 36, h - 36);
    c.fillStyle = '#3b1f0f';
    c.font = 'bold 38px Georgia, serif';
    c.textAlign = 'left';
    c.fillText('澄岚镇 · 北林魔兽情势作战图', 46, 68);
    c.font = 'bold 26px sans-serif';
    c.fillText('◆ 澄岚镇', 88, h - 52);
    c.fillText('▲ 霜狼岭', 238, 224);
    c.fillText('▲ 冰熊寒巢', 658, 218);
    c.fillText('≈ 寒雾溪渡口', 462, 310);
    c.fillText('✦ 古松林隙', 748, 466);

    // 右下角罗盘玫瑰
    const rcx = w - 102, rcy = h - 98;
    c.strokeStyle = '#7c2d12';
    c.lineWidth = 3;
    c.beginPath(); c.arc(rcx, rcy, 44, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#991b1b';
    c.beginPath(); c.moveTo(rcx, rcy - 42); c.lineTo(rcx + 11, rcy); c.lineTo(rcx, rcy + 42); c.lineTo(rcx - 11, rcy); c.closePath(); c.fill();
    c.font = 'bold 20px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('N', rcx, rcy - 50);
  });

  const mapFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.05, 2.68, 0.16)), oakDarkMat);
  const mapFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(3.8, 2.4)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: northMapTex, roughness: 0.78 }))
  );
  mapFace.position.z = 0.09;
  mapWallGroup.add(mapFrame, mapFace);

  // 地图上 6 枚可逐个点亮脉冲的 3D 赤红魔兽出没图钉 + 警戒连线
  const mapPinSpecs = [
    { x: -1.05, y: 0.42, name: '霜狼岭北坡' },
    { x: -0.42, y: 0.68, name: '旧伐木哨所' },
    { x: 0.14, y: -0.05, name: '寒雾溪渡口' },
    { x: 0.72, y: 0.48, name: '冰熊寒巢外围' },
    { x: 1.24, y: 0.14, name: '雪松断崖' },
    { x: 0.96, y: -0.58, name: '古松林隙' },
  ];
  const mapPins = mapPinSpecs.map((p) => {
    const headMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: new THREE.Color(0xdc2626),
      emissiveIntensity: 0.25,
      roughness: 0.25,
    }));
    const pinHead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.075, 10, 10)), headMat);
    pinHead.position.set(p.x, p.y, 0.16);
    const needle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 6)), steelMat);
    needle.rotation.x = Math.PI * 0.5;
    needle.position.set(p.x, p.y, 0.11);
    const ringMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xf87171,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const ring = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.09, 0.16, 20)), ringMat);
    ring.position.set(p.x, p.y, 0.105);
    mapWallGroup.add(pinHead, needle, ring);
    return { head: pinHead, headMat, ring, ringMat, active: false, pulsePhase: 0, name: p.name };
  });

  // 警戒连线（连接相邻魔兽出没点）
  const mapLinks = [];
  for (let i = 0; i < mapPinSpecs.length - 1; i++) {
    const a = mapPinSpecs[i], b = mapPinSpecs[i + 1];
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const lMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xf87171,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const lineMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(len, 0.028)), lMat);
    lineMesh.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, 0.102);
    lineMesh.rotation.z = Math.atan2(dy, dx);
    mapWallGroup.add(lineMesh);
    mapLinks.push({ mat: lMat, active: false });
  }

  // 1.12 三套厚实粗木长桌与长条凳（含酒杯、蜡烛、匕首、小钱袋、摊开委托单）
  const tableCandleFlames = [];
  const tableCoords = [
    { x: -6.3, z: -3.25, rotY: 0.04, scale: 0.92 }, // 壁炉暖角中景桌
    { x: -3.6, z: 4.35, rotY: -0.05, scale: 1.0 },  // 前景左中长桌
    { x: 6.4, z: 4.35, rotY: 0.06, scale: 1.0 },    // 前景右中长桌
  ];
  tableCoords.forEach((tc, tidx) => {
    const tg = new THREE.Group();
    tg.position.set(tc.x, 0, tc.z);
    tg.rotation.y = tc.rotY;
    tg.scale.setScalar(tc.scale);

    // 粗木桌面 + 厚重支脚与横撑
    const top = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.85, 0.12, 1.08)), oakWarmMat);
    top.position.y = 0.78;
    top.castShadow = true;
    top.receiveShadow = true;
    tg.add(top);
    [-1.12, 1.12].forEach((lx) => {
      const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.74, 0.86)), oakDarkMat);
      leg.position.set(lx, 0.37, 0);
      tg.add(leg);
    });
    const stretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.35, 0.1, 0.14)), oakDarkMat);
    stretcher.position.y = 0.24;
    tg.add(stretcher);

    // 两侧长条木凳
    [-0.86, 0.86].forEach((bz) => {
      const seat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.55, 0.08, 0.36)), oakMidMat);
      seat.position.set(0, 0.44, bz);
      [-0.95, 0.95].forEach((bx) => {
        const bleg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.42, 0.32)), oakDarkMat);
        bleg.position.set(bx, 0.21, bz);
        tg.add(bleg);
      });
      tg.add(seat);
    });

    // 桌面叙事小物：酒杯、蜡烛、匕首、小钱袋与摊开的委托单
    [-0.88, 0.72].forEach((mx, mi) => {
      const mug = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.058, 0.16, 9)), oakMidMat);
      mug.position.set(mx, 0.92, mi === 0 ? 0.22 : -0.18);
      const fm = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.068, 8, 6)), foamMat);
      fm.scale.set(1, 0.5, 1);
      fm.position.set(mx, 1.01, mi === 0 ? 0.22 : -0.18);
      tg.add(mug, fm);
    });
    // 桌中蜡烛
    const candleWax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.052, 0.22, 8)), ivoryMat);
    candleWax.position.set(0.05, 0.95, -0.05);
    const candleFlame = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(0.036, 0.12, 6)),
      tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf7a }))
    );
    candleFlame.position.set(0.05, 1.12, -0.05);
    tableCandleFlames.push({ mesh: candleFlame, phase: tidx * 2.1 });
    // 摊开委托纸卷 + 小皮钱袋 + 铁匕首
    const sheet = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.46, 0.32)),
      tracker.mat(new THREE.MeshStandardMaterial({ map: posterTexMap.misc, roughness: 0.85 }))
    );
    sheet.rotation.x = -Math.PI * 0.5;
    sheet.rotation.z = 0.22 - tidx * 0.14;
    sheet.position.set(-0.28, 0.848, 0.14);
    const pouch = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.085, 8, 8)), oakDarkMat);
    pouch.scale.set(1, 0.82, 0.9);
    pouch.position.set(0.38, 0.91, 0.24);
    const daggerBlade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.015, 0.045)), steelMat);
    daggerBlade.position.set(0.95, 0.855, 0.12);
    daggerBlade.rotation.y = 0.45;
    const daggerHilt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.03, 0.09)), oakDarkMat);
    daggerHilt.position.set(1.12, 0.86, 0.04);
    daggerHilt.rotation.y = 0.45;

    tg.add(candleWax, candleFlame, sheet, pouch, daggerBlade, daggerHilt);
    root.add(tg);
  });

  // 天花板双巨型铁艺蜡烛吊灯
  const chandeliers = [
    H.createChandelier(tracker, { radius: 1.55, candles: 10, withLight: true }),
    H.createChandelier(tracker, { radius: 1.55, candles: 10, withLight: true }),
  ];
  chandeliers[0].group.position.set(-4.6, 6.25, -0.4);
  chandeliers[1].group.position.set(4.8, 6.25, -0.4);
  chandeliers.forEach((ch) => root.add(ch.group));

  // ===========================================================================
  // PASS 2 · 再精细化（Artisan Props & Storytelling Micro-Details）
  // ===========================================================================
  const propsGroup = new THREE.Group();
  root.add(propsGroup);

  // 2.1 玛莎前台后方分类羊皮档案架 + 「冒险者等级牌匾」（铜/银/金/白金）
  const archiveShelf = H.createBookshelf(tracker, { width: 2.8, height: 3.65, depth: 0.56 });
  archiveShelf.position.set(4.8, 0, -5.65);
  propsGroup.add(archiveShelf);

  const rankPlaqueTex = makeCanvasTex(512, 256, (c, w, h) => {
    c.fillStyle = '#2c1c12';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#d4a64a';
    c.lineWidth = 8;
    c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = '#fde68a';
    c.font = 'bold 30px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('冒 险 者 等 级 勋 牌', w * 0.5, 48);

    const tiers = [
      { label: '铜', col: '#b87333', edge: '#f6ad55' },
      { label: '银', col: '#94a3b8', edge: '#f1f5f9' },
      { label: '金', col: '#d97706', edge: '#fef08a' },
      { label: '白金', col: '#7dd3fc', edge: '#ffffff' },
    ];
    tiers.forEach((t, i) => {
      const cx = 76 + i * 120;
      const cy = 148;
      c.fillStyle = t.col;
      c.beginPath();
      c.moveTo(cx, cy - 48); c.lineTo(cx + 38, cy - 26); c.lineTo(cx + 32, cy + 32); c.lineTo(cx, cy + 52);
      c.lineTo(cx - 32, cy + 32); c.lineTo(cx - 38, cy - 26); c.closePath();
      c.fill();
      c.strokeStyle = t.edge;
      c.lineWidth = 4;
      c.stroke();
      c.fillStyle = '#1e130c';
      c.font = 'bold 26px sans-serif';
      c.fillText(t.label, cx, cy + 8);
    });
  });
  const rankPlaque = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(2.15, 1.05, 0.08)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: rankPlaqueTex, roughness: 0.45, metalness: 0.2 }))
  );
  rankPlaque.position.set(7.65, 2.55, -5.88);
  propsGroup.add(rankPlaque);

  // 2.2 柱间垂悬边陲公会纹章旗帜（微风轻拂）
  const bannerTex = makeCanvasTex(256, 512, (c, w, h) => {
    c.fillStyle = '#7f1d24';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1e293b';
    c.fillRect(22, 0, w - 44, h - 54);
    c.strokeStyle = '#d4a64a';
    c.lineWidth = 10;
    c.strokeRect(18, 14, w - 36, h - 68);
    // 顶部星辰与交叉双斧徽记
    c.fillStyle = '#fbbf24';
    c.beginPath(); c.arc(w * 0.5, 152, 46, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1e293b';
    c.beginPath(); c.arc(w * 0.5, 152, 30, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#fef3c7';
    c.lineWidth = 10;
    c.beginPath();
    c.moveTo(64, 240); c.lineTo(w - 64, 380);
    c.moveTo(w - 64, 240); c.lineTo(64, 380);
    c.stroke();
  });
  const bannerMat = tracker.mat(new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.86, side: THREE.DoubleSide }));
  const banners = [];
  [-15.4, -10.4, 0.2, 5.4, 10.4, 15.4].forEach((bx, i) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 8.55, -5.32);
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 8)), brassMat);
    bar.rotation.z = Math.PI * 0.5;
    const cloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.88, 1.85)), bannerMat);
    cloth.position.y = -0.94;
    bg.add(bar, cloth);
    propsGroup.add(bg);
    banners.push({ group: bg, phase: i * 1.3 });
  });

  // 2.3 旧披风衣帽架（正门旁）+ 冒险者整备武器架（北林后门旁）
  const coatRack = new THREE.Group();
  coatRack.position.set(-14.6, 0, -3.55);
  const rackPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.06, 2.05, 8)), oakDarkMat);
  rackPole.position.y = 1.02;
  const rackBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.34, 0.14, 8)), oakDarkMat);
  rackBase.position.y = 0.07;
  const cloakMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.92 }));
  const cloak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.32, 1.25, 10)), cloakMat);
  cloak.position.set(0.12, 1.25, 0.06);
  const rangerHat = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24, 0.22, 10)), oakMidMat);
  rangerHat.position.set(-0.08, 2.08, 0);
  coatRack.add(rackPole, rackBase, cloak, rangerHat);
  propsGroup.add(coatRack);

  // 北林整备武器架（长矛、圆盾、火把束）
  const armoryRack = new THREE.Group();
  armoryRack.position.set(14.85, 0, -3.55);
  armoryRack.rotation.y = -0.35;
  const rFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 1.95, 0.45)), oakDarkMat);
  rFrameL.position.set(-0.95, 0.975, 0);
  const rFrameR = rFrameL.clone(); rFrameR.position.x = 0.95;
  const rBar1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.0, 0.1, 0.14)), oakMidMat);
  rBar1.position.set(0, 1.45, 0);
  const rBar2 = rBar1.clone(); rBar2.position.y = 0.55;
  armoryRack.add(rFrameL, rFrameR, rBar1, rBar2);
  for (let i = 0; i < 4; i++) {
    const sx = -0.68 + i * 0.28;
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.02, 0.022, 2.35, 6)), oakWarmMat);
    shaft.position.set(sx, 1.18, 0.06);
    const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.28, 4)), steelMat);
    tip.position.set(sx, 2.46, 0.06);
    armoryRack.add(shaft, tip);
  }
  const roundShield = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 16)), oakMidMat);
  roundShield.rotation.x = Math.PI * 0.5 - 0.18;
  roundShield.position.set(0.54, 0.72, 0.22);
  const shieldBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 8)), steelMat);
  shieldBoss.position.set(0.54, 0.73, 0.26);
  armoryRack.add(roundShield, shieldBoss);
  propsGroup.add(armoryRack);

  // 补给木箱与麻袋堆（左右边角丰富叙事层次）
  const burlapMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb79b73, roughness: 0.94 }));
  const supplySpots = [
    { x: -13.2, z: -4.85, s: 1.0 },
    { x: 13.7, z: -4.95, s: 0.95 },
    { x: 14.3, z: 3.45, s: 0.85 },
    { x: -13.6, z: 3.65, s: 0.9 },
  ];
  supplySpots.forEach((sp, idx) => {
    const cg = new THREE.Group();
    cg.position.set(sp.x, 0, sp.z);
    cg.scale.setScalar(sp.s);
    const crate1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.76, 0.82)), oakMidMat);
    crate1.position.set(0, 0.38, 0);
    crate1.rotation.y = idx * 0.25;
    const sack1 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.36, 10, 8)), burlapMat);
    sack1.scale.set(1.15, 0.85, 0.95);
    sack1.position.set(0.68, 0.3, 0.16);
    const sack2 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.32, 10, 8)), burlapMat);
    sack2.scale.set(1.05, 0.8, 0.92);
    sack2.position.set(0.18, 0.98, -0.06);
    cg.add(crate1, sack1, sack2);
    propsGroup.add(cg);
  });

  // 2.4 InstancedMesh 高密度微细节（木梁铁铆钉 / 地面落灰木屑 / 壁炉旁柴火堆 / 桌椅铁角件）
  const dummy = new THREE.Object3D();

  // (a) 木梁铁铆钉 (112 枚)
  const rivetGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.05, 6));
  const rivetInst = new THREE.InstancedMesh(rivetGeo, ironMat, trussXs.length * 16);
  let rIdx = 0;
  trussXs.forEach((tx) => {
    for (let j = 0; j < 16; j++) {
      const y = 1.2 + (j % 8) * 1.1;
      const side = j < 8 ? -0.24 : 0.24;
      dummy.position.set(tx + side, y, -5.42);
      dummy.rotation.set(Math.PI * 0.5, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      rivetInst.setMatrixAt(rIdx++, dummy.matrix);
    }
  });
  rivetInst.instanceMatrix.needsUpdate = true;
  propsGroup.add(rivetInst);

  // (b) 壁炉旁整齐堆放柴火 (36 根)
  const logGeo = tracker.geo(new THREE.CylinderGeometry(0.065, 0.072, 0.68, 7));
  const logMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5b3b24, roughness: 0.9 }));
  const logInst = new THREE.InstancedMesh(logGeo, logMat, 36);
  let lIdx = 0;
  for (let row = 0; row < 4; row++) {
    const cols = 9 - row;
    for (let col = 0; col < cols && lIdx < 36; col++) {
      dummy.position.set(-8.65 + col * 0.145 + row * 0.07, 0.08 + row * 0.125, -5.18 + ((lIdx % 3) - 1) * 0.025);
      dummy.rotation.set(Math.PI * 0.5, 0, ((lIdx % 5) - 2) * 0.03);
      dummy.scale.setScalar(0.95 + (lIdx % 3) * 0.05);
      dummy.updateMatrix();
      logInst.setMatrixAt(lIdx++, dummy.matrix);
    }
  }
  logInst.count = lIdx;
  logInst.instanceMatrix.needsUpdate = true;
  propsGroup.add(logInst);

  // (c) 地面木屑与壁炉落灰微粒 (150 处)
  const fleckGeo = tracker.geo(new THREE.PlaneGeometry(0.09, 0.045));
  const fleckMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8a6d4f, roughness: 0.95, side: THREE.DoubleSide }));
  const fleckInst = new THREE.InstancedMesh(fleckGeo, fleckMat, 150);
  let seed = 9137;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 150; i++) {
    dummy.position.set(-14.5 + rnd() * 29.0, 0.012, -4.4 + rnd() * 9.8);
    dummy.rotation.set(-Math.PI * 0.5, 0, rnd() * Math.PI);
    dummy.scale.setScalar(0.6 + rnd() * 1.1);
    dummy.updateMatrix();
    fleckInst.setMatrixAt(i, dummy.matrix);
  }
  fleckInst.instanceMatrix.needsUpdate = true;
  propsGroup.add(fleckInst);

  // (d) 桌椅与补给箱铁角件 (28 处)
  const cornerGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.14));
  const cornerInst = new THREE.InstancedMesh(cornerGeo, ironMat, 36);
  let cIdx = 0;
  tableCoords.forEach((tc) => {
    [[-1.38, -0.5], [1.38, -0.5], [-1.38, 0.5], [1.38, 0.5]].forEach(([ox, oz]) => {
      dummy.position.set(tc.x + ox * tc.scale, 0.78 * tc.scale, tc.z + oz * tc.scale);
      dummy.rotation.set(0, tc.rotY, 0);
      dummy.scale.setScalar(tc.scale);
      dummy.updateMatrix();
      cornerInst.setMatrixAt(cIdx++, dummy.matrix);
    });
  });
  supplySpots.forEach((sp, idx) => {
    const ang = idx * 0.25;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    [[-0.41, -0.38], [0.41, -0.38], [-0.41, 0.38], [0.41, 0.38]].forEach(([ox, oz]) => {
      const rx = (ox * ca + oz * sa) * sp.s;
      const rz = (-ox * sa + oz * ca) * sp.s;
      dummy.position.set(sp.x + rx, 0.72 * sp.s, sp.z + rz);
      dummy.rotation.set(0, ang, 0);
      dummy.scale.setScalar(0.85 * sp.s);
      dummy.updateMatrix();
      cornerInst.setMatrixAt(cIdx++, dummy.matrix);
    });
  });
  cornerInst.count = cIdx;
  cornerInst.instanceMatrix.needsUpdate = true;
  propsGroup.add(cornerInst);

  // ===========================================================================
  // PASS 3 · 高质量化（Cinema Lighting, Volumetric Shaders & Live Atmosphere）
  // ===========================================================================
  // 3.1 暖冷对比补光系统
  const hearthBounceLight = new THREE.PointLight(0xff8e3c, 2.8, 13, 1.6);
  hearthBounceLight.position.set(-6.4, 2.2, -3.4);
  const bountyWarmLight = new THREE.PointLight(0xffd27d, 2.1, 10, 1.5);
  bountyWarmLight.position.set(-2.2, 3.6, -2.9);
  const crystalCoolLight = new THREE.PointLight(0x38bdf8, 2.4, 10.5, 1.6);
  crystalCoolLight.position.set(5.0, 2.3, -3.7);
  const mapAccentLight = new THREE.PointLight(0xffcb82, 1.8, 9.5, 1.6);
  mapAccentLight.position.set(11.4, 3.6, -3.8);
  root.add(hearthBounceLight, bountyWarmLight, crystalCoolLight, mapAccentLight);

  // 3.2 自定义 GLSL Shader ①：壁炉暖烟与升腾热流薄幕
  const smokeMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.45 },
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
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        float xWave = sin(vUv.y * 8.0 - uTime * 2.2) * 0.12;
        float cx = abs(vUv.x - 0.5 + xWave);
        float wisp = exp(-cx * cx * 22.0) * smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.35, vUv.y);
        float sparks = pow(max(0.0, sin(vUv.y * 28.0 - uTime * 4.8 + vUv.x * 16.0) * cos(vUv.x * 24.0 + uTime * 2.0)), 8.0);
        vec3 col = mix(vec3(1.0, 0.52, 0.18), vec3(1.0, 0.88, 0.52), sparks);
        float alpha = (wisp * 0.24 + sparks * wisp * 0.9) * uIntensity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const hearthSmoke = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.1, 2.2)), smokeMat);
  hearthSmoke.position.set(-6.4, 1.45, -4.95);
  root.add(hearthSmoke);

  // 3.3 自定义 GLSL Shader ②：玛莎黄铜魔晶鉴定秤·璀璨蓝紫棱晶估值光柱
  const appraisalBeamMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uPower: { value: 0.0 },
      uColorA: { value: new THREE.Color(0x38bdf8) },
      uColorB: { value: new THREE.Color(0xa855f7) },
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
      uniform float uPower;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        float spiral = 0.5 + 0.5 * sin(vUv.x * 25.1327 + vUv.y * 14.0 - uTime * 7.5);
        float vFade = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        vec3 col = mix(uColorA, uColorB, spiral * 0.65 + vUv.y * 0.35);
        float alpha = vFade * (0.38 + 0.62 * spiral) * uPower;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const appraisalBeam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.42, 4.4, 16, 1, true)), appraisalBeamMat);
  appraisalBeam.position.set(5.44, 3.65, -4.02);
  appraisalBeam.visible = false;
  root.add(appraisalBeam);

  // ===========================================================================
  // PASS 4 · 创意化（Signature Innovations & Rich Micro-Interactions）
  // ===========================================================================
  // 4.1 权威传送门绑定（100% 同步 world-map-registry.js 3 个出口）
  const portalOverrides = {
    chenglan_town: { x: -14.8, z: 0.9, spawnX: -12.6, spawnZ: 0.8, color: 0xf59e0b },
    jikan: { x: -14.4, z: -1.6, spawnX: -12.4, spawnZ: -0.9, color: 0x7dd3fc },
    northforest: { x: 14.8, z: 0.3, spawnX: 12.6, spawnZ: 0.3, color: 0x34d399 },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(tracker, root, meta, portalOverrides, SCENE_META.walkBounds);
  spawns.default = [0.4, 0.7];

  // 4.2 创意特效粒子池准备
  // [特效①] 悬赏公告板·24 张发光飞舞羊皮纸片
  const flyingPapers = [];
  const flyPaperGeo = tracker.geo(new THREE.PlaneGeometry(0.26, 0.34));
  for (let i = 0; i < 24; i++) {
    const fMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: i % 3 === 0 ? 0xfef08a : 0xfde68a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const m = new THREE.Mesh(flyPaperGeo, fMat);
    m.visible = false;
    root.add(m);
    flyingPapers.push({ mesh: m, mat: fMat, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, life: 0, maxLife: 2.2 });
  }

  // [特效②] 玛莎魔晶秤·28 颗旋转晶尘棱晶粒子
  const crystalMotes = [];
  const moteGeo = tracker.geo(new THREE.OctahedronGeometry(0.065, 0));
  for (let i = 0; i < 28; i++) {
    const mMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0x7dd3fc : 0xc084fc,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const m = new THREE.Mesh(moteGeo, mMat);
    m.visible = false;
    root.add(m);
    crystalMotes.push({ mesh: m, mat: mMat, angle: (i / 28) * Math.PI * 2, rad: 0.3 + (i % 5) * 0.18, yOff: (i % 7) * 0.22, life: 0 });
  }

  // [特效③] 吧台请客铜钟·3 道金色声波扩散光环 + 24 颗麦酒欢腾金泡
  const bellRings = [];
  for (let i = 0; i < 3; i++) {
    const rMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const ring = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.24, 0.34, 32)), rMat);
    ring.position.set(-8.78, 1.98, -3.75);
    ring.visible = false;
    root.add(ring);
    bellRings.push({ mesh: ring, mat: rMat, delay: i * 0.24, t: -1 });
  }
  const aleBubbles = [];
  const bubGeo = tracker.geo(new THREE.SphereGeometry(0.042, 8, 8));
  for (let i = 0; i < 24; i++) {
    const bMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const m = new THREE.Mesh(bubGeo, bMat);
    m.visible = false;
    root.add(m);
    aleBubbles.push({ mesh: m, mat: bMat, bx: -10.0 + mugPositions[i % mugPositions.length], bz: -3.75, vy: 0, life: 0 });
  }

  // 交互动态状态机
  let bountyCatIdx = -1;
  let appraisalStep = 0;
  let appraisalTimer = 0;
  let scaleTiltVel = 0;
  let scaleTiltAngle = 0;
  let bellSwingAmp = 0;
  let mapPinLitCount = 0;
  let trophyGlowBoost = 0;

  // 5 处地面微交互提示光印（全部登记入 markers 实时动画）
  const interMarkerDefs = [
    { x: -2.2, z: -1.8, color: 0xfbbf24 },
    { x: 4.8, z: -1.7, color: 0x38bdf8 },
    { x: -9.8, z: -1.8, color: 0xf59e0b },
    { x: 11.4, z: -1.8, color: 0xf87171 },
    { x: -6.4, z: -1.9, color: 0xff8c38 },
  ];
  interMarkerDefs.forEach((im) => {
    const mk = H.createFloorMarker(tracker, { color: im.color, radius: 0.72, isPortal: false });
    mk.group.position.set(im.x, 0, im.z);
    root.add(mk.group);
    markers.push(mk);
  });

  const BOUNTY_DIALOGS = [
    '【北林清野 · 霜狼讨伐】公告板金光一闪，三张赤红通缉令齐齐翻起！赏金 18 枚银币——“北林霜狼近来成群逼近溪口，擅长冰水魔法者优先录用！”',
    '【寒雾药草采集】翠绿火漆委托单旋舞飘起！赏金 12 枚银币——“澄岚药师铺急需晨露时分采摘的寒雾冰蓝草，保持冰晶霜纹完整额外加赏！”',
    '【护送北境商队】琥珀色长途悬赏卷跃出板面！赏金 25 枚银币——“明日拂晓启程前往雪松驿站，附赠澄岚吧台热麦酒与烤肉饼补给券！”',
  ];

  const APPRAISAL_DIALOGS = [
    '玛莎推了推黄铜眼镜，蓝紫晶光冲天而起：“哟，纯度高达九成的北林冰魔核！这成色可不多见——公会出价 42 枚银币，要现在结算吗，小姑娘？”',
    '天平指针猛地弹向满格！玛莎惊叹一声：“居然带着霜狼首领的寒潮共鸣纹？这颗冰核能直接作法杖核心，算你 68 枚银币外加一枚银级功勋章！”',
    '黄铜秤底座水晶槽齐鸣震颤，玛莎笑着拍板：“了不得，这是极北寒流里才凝得出的极品冰晶核——澄岚公会特批 1 枚金币收购，旅费够你悠闲过冬啦！”',
  ];

  // 5 组深度微交互清单（均位于 walkBounds 可达区间）
  const interactables = [
    {
      id: 'guild_bounty_board',
      label: '翻阅悬赏委托公告板',
      prompt: '按 [E] 翻阅悬赏公告板·接单翻牌',
      x: -2.2,
      z: -1.8,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        bountyCatIdx = (bountyCatIdx + 1) % 3;
        bountyPosters.forEach((p) => {
          if (p.cat === bountyCatIdx) p.flipTimer = 1.65;
        });
        // 爆发 24 张发光羊皮卷纸片漫空旋舞
        flyingPapers.forEach((fp, i) => {
          const ang = (i / flyingPapers.length) * Math.PI * 2 + Math.random() * 0.4;
          fp.mesh.position.set(-2.2 + (Math.random() - 0.5) * 2.8, 1.8 + Math.random() * 1.4, -4.15);
          fp.vx = Math.cos(ang) * (1.2 + Math.random() * 1.8);
          fp.vy = 1.6 + Math.random() * 2.2;
          fp.vz = 1.0 + Math.random() * 1.9;
          fp.rx = (Math.random() - 0.5) * 8;
          fp.ry = (Math.random() - 0.5) * 9;
          fp.life = 1.9 + Math.random() * 0.9;
          fp.maxLife = fp.life;
          fp.mesh.visible = true;
        });
        playSfx('paper');
        triggerAtmospherePulse({ color: 0xfbbf24, intensity: 6.2, x: -2.2, y: 3.4, z: -3.2 });
        notify(BOUNTY_DIALOGS[bountyCatIdx], 4400);
      },
    },
    {
      id: 'martha_appraisal_scale',
      label: '玛莎魔晶战利品鉴定台',
      prompt: '按 [E] 放入北林冰魔核·启动黄铜鉴定秤',
      x: 4.8,
      z: -1.7,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        const msg = APPRAISAL_DIALOGS[appraisalStep % APPRAISAL_DIALOGS.length];
        appraisalStep++;
        appraisalTimer = 3.4;
        scaleTiltVel = -4.2;
        appraisalBeam.visible = true;
        crystalMotes.forEach((cm, i) => {
          cm.life = 2.6 + (i % 5) * 0.2;
          cm.yOff = (i % 8) * 0.14;
          cm.mesh.visible = true;
        });
        playSfx('crystal');
        triggerAtmospherePulse({ color: 0x38bdf8, intensity: 7.2, x: 5.0, y: 2.8, z: -3.6 });
        notify(msg, 4600);
      },
    },
    {
      id: 'tavern_treat_bell',
      label: '敲响吧台请客铜钟',
      prompt: '按 [E] 敲响请客铜钟·请全场喝热麦酒',
      x: -9.8,
      z: -1.8,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        bellSwingAmp = 0.88;
        bellRings.forEach((r) => { r.t = -r.delay; r.mesh.visible = true; });
        aleBubbles.forEach((ab, i) => {
          ab.mesh.position.set(ab.bx + (Math.random() - 0.5) * 0.25, 1.38, ab.bz + (Math.random() - 0.5) * 0.2);
          ab.vy = 0.9 + Math.random() * 1.1;
          ab.life = 1.6 + (i % 5) * 0.22;
          ab.mesh.visible = true;
        });
        fireplace.stoke(1.9);
        playSfx('bell');
        triggerAtmospherePulse({ color: 0xf59e0b, intensity: 5.8, x: -9.2, y: 2.5, z: -3.6 });
        notify('“铛——铛——！”清脆铜钟响彻公会大厅，全场冒险者高举泡沫翻涌的热麦酒齐声欢呼，连壁炉里的松木火苗都欢快地窜高了一截！', 4300);
      },
    },
    {
      id: 'northforest_map_wall',
      label: '北林作战地图墙标记',
      prompt: '按 [E] 在北林地图墙标记魔兽出没点',
      x: 11.4,
      z: -1.8,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        if (mapPinLitCount < mapPins.length) {
          mapPins[mapPinLitCount].active = true;
          mapPins[mapPinLitCount].pulsePhase = 1.0;
          if (mapPinLitCount > 0) mapLinks[mapPinLitCount - 1].active = true;
          const pinName = mapPins[mapPinLitCount].name;
          mapPinLitCount++;
          notify(`在北林作战图上钉下赤红警戒标记【${pinName}】（已标定 ${mapPinLitCount}/${mapPins.length} 处）：斥候回报该带发现霜狼足迹与寒霜魔力残留。`, 4200);
        } else {
          mapPins.forEach((p) => { p.pulsePhase = 1.4; });
          notify('北林 6 处魔兽出没警戒线全部联通闪烁！从霜狼岭到冰熊寒巢的巡逻路线已完整绘出，随时可经右侧后门出击北林！', 4400);
        }
        playSfx('magic');
        triggerAtmospherePulse({ color: 0xf87171, intensity: 5.0, x: 11.4, y: 2.8, z: -4.4 });
      },
    },
    {
      id: 'guild_hearth_trophy',
      label: '添柴暖炉·瞻仰冰角魔兽饰',
      prompt: '按 [E] 添松木柴火·倾听冰角鹿传说',
      x: -6.4,
      z: -1.9,
      radius: 1.9,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fireplace.stoke(2.15);
        trophyGlowBoost = 2.6;
        playSfx('fire');
        triggerAtmospherePulse({ color: 0xff8c38, intensity: 5.4, x: -6.4, y: 2.4, z: -4.5 });
        notify('松木新柴投入粗石壁炉，噼啪火星扶摇而上，映亮上方巨型冰角鹿饰与双斧徽章——那是十年前澄岚老猎团抵御北林兽潮的荣耀见证。', 4200);
      },
    },
  ];

  // ===========================================================================
  // PASS 3/4 实时动画驱动循环 update(dt, elapsed, env)
  // ===========================================================================
  function update(dt, elapsed, env) {
    const d = Math.min(dt, 0.08);

    // 1. 高窗玻璃与丁达尔体积光柱随昼夜/风暴动态响应
    const winCol = env.duskFactor > 0.45 ? 0xffb36c : env.nightFactor > 0.5 ? 0x7dd3fc : 0xfff0cc;
    const shaftOp = 0.12 + env.sunFactor * 0.14 + env.duskFactor * 0.16 + env.nightFactor * 0.08 + env.lightningFlash * 0.25;
    highWindows.forEach(({ paneMat, shaft }) => {
      paneMat.emissive.setHex(winCol);
      paneMat.emissiveIntensity = 0.85 + env.sunFactor * 0.75 + env.duskFactor * 0.65 + env.lightningFlash * 1.9;
      shaft.setState(winCol, shaftOp, elapsed);
    });

    // 2. 壁炉、吊灯、门灯与桌烛摇曳
    fireplace.update(elapsed);
    smokeMat.uniforms.uTime.value = elapsed;
    smokeMat.uniforms.uIntensity.value = 0.42 + env.nightFactor * 0.25 + trophyGlowBoost * 0.18;
    hearthBounceLight.intensity = 2.4 + Math.sin(elapsed * 11.4) * 0.45 + env.nightFactor * 0.9 + trophyGlowBoost * 0.7;

    chandeliers.forEach((ch, idx) => {
      ch.setBoost(0.95 + env.nightFactor * 0.35 + env.duskFactor * 0.2);
      ch.update(elapsed + idx * 1.4);
      ch.group.rotation.z = Math.sin(elapsed * 0.85 + idx * 2.0) * (0.014 + (env.windStrength || 0.2) * 0.012);
    });
    doorGlowMats.forEach((gm, i) => {
      gm.emissiveIntensity = (1.6 + env.nightFactor * 0.9 + env.duskFactor * 0.5) * (0.94 + 0.06 * Math.sin(elapsed * 6.8 + i));
    });
    tableCandleFlames.forEach((cf) => {
      cf.mesh.scale.y = 0.85 + 0.26 * Math.sin(elapsed * 12.5 + cf.phase);
      cf.mesh.scale.x = 0.9 + 0.14 * Math.cos(elapsed * 9.8 + cf.phase);
    });

    // 3. 柱间公会旗帜微风轻拂
    const draft = 0.015 + (env.windStrength || 0.22) * 0.045;
    banners.forEach((b) => {
      b.group.rotation.x = Math.sin(elapsed * 1.8 + b.phase) * draft;
    });

    // 4. 魔兽角饰冰蓝符文环呼吸与添柴余辉
    trophyGlowBoost = Math.max(0, trophyGlowBoost - d * 1.1);
    trophyRuneMat.emissiveIntensity = 0.45 + 0.22 * Math.sin(elapsed * 2.4) + trophyGlowBoost * 0.9;

    // 5. 【创意亮点①】悬赏公告板委托单翻牌发光 + 飞卷纸片旋舞
    bountyPosters.forEach((p) => {
      const isSelected = p.cat === bountyCatIdx && bountyCatIdx >= 0;
      if (p.flipTimer > 0) {
        p.flipTimer = Math.max(0, p.flipTimer - d);
        const prog = 1.0 - p.flipTimer / 1.65;
        p.mesh.position.z = p.baseZ + Math.sin(prog * Math.PI) * 0.36;
        p.mesh.rotation.y = Math.sin(prog * Math.PI * 2) * 1.25;
      } else {
        p.mesh.position.z = p.baseZ + (isSelected ? 0.04 : 0);
        p.mesh.rotation.y = 0;
      }
      p.mat.emissiveIntensity = isSelected
        ? 0.35 + 0.25 * Math.sin(elapsed * 5.2) + (p.flipTimer > 0 ? 0.65 : 0)
        : 0.0;
    });
    flyingPapers.forEach((fp) => {
      if (fp.life <= 0) return;
      fp.life -= d;
      if (fp.life <= 0) { fp.mesh.visible = false; return; }
      fp.vy -= 1.65 * d;
      fp.mesh.position.x += fp.vx * d + Math.sin(elapsed * 5.5 + fp.rx) * 0.55 * d;
      fp.mesh.position.y += fp.vy * d;
      fp.mesh.position.z += fp.vz * d;
      fp.mesh.rotation.x += fp.rx * d;
      fp.mesh.rotation.y += fp.ry * d;
      fp.mat.opacity = Math.min(0.95, (fp.life / fp.maxLife) * 1.35);
    });

    // 6. 【创意亮点②】玛莎黄铜魔晶鉴定秤·天平摆动、指针飙升、冰核自转与晶光柱
    iceCore.rotation.y = elapsed * (appraisalTimer > 0 ? 5.6 : 1.3);
    iceCore.position.y = -0.24 + Math.sin(elapsed * 3.1) * 0.035 + (appraisalTimer > 0 ? 0.08 : 0);
    // 弹簧阻尼天平倾角模拟
    const targetTilt = appraisalTimer > 0 ? -0.22 + Math.sin(elapsed * 9.5) * 0.08 : Math.sin(elapsed * 1.1) * 0.025;
    scaleTiltVel += (targetTilt - scaleTiltAngle) * 18.0 * d;
    scaleTiltVel *= Math.exp(-3.4 * d);
    scaleTiltAngle += scaleTiltVel * d;
    scaleBeamPivot.rotation.z = scaleTiltAngle;
    panLeft.rotation.z = -scaleTiltAngle;
    panRight.rotation.z = -scaleTiltAngle;
    // 刻度指针飙升
    const targetNeedle = appraisalTimer > 0 ? -1.18 + Math.sin(elapsed * 16.0) * 0.14 : -0.18 + Math.sin(elapsed * 1.4) * 0.06;
    pointerPivot.rotation.z += (targetNeedle - pointerPivot.rotation.z) * Math.min(1, d * 9.5);

    if (appraisalTimer > 0) {
      appraisalTimer = Math.max(0, appraisalTimer - d);
      const beamAlpha = Math.min(1, appraisalTimer / 0.8) * 0.82;
      appraisalBeamMat.uniforms.uTime.value = elapsed;
      appraisalBeamMat.uniforms.uPower.value = beamAlpha;
      iceCoreMat.emissiveIntensity = 2.6 + Math.sin(elapsed * 14.0) * 0.4;
      socketMat.emissiveIntensity = 2.4;
      crystalCoolLight.intensity = 5.4 + Math.sin(elapsed * 12.0) * 0.8;
      if (appraisalTimer <= 0) appraisalBeam.visible = false;
    } else {
      iceCoreMat.emissiveIntensity = 1.2 + Math.sin(elapsed * 2.8) * 0.25;
      socketMat.emissiveIntensity = 0.95;
      crystalCoolLight.intensity = 2.1 + env.nightFactor * 0.7;
    }
    crystalMotes.forEach((cm) => {
      if (cm.life <= 0) return;
      cm.life -= d;
      if (cm.life <= 0) { cm.mesh.visible = false; return; }
      cm.angle += d * 2.8;
      cm.yOff += d * 1.35;
      cm.mesh.position.set(
        5.44 + Math.cos(cm.angle) * cm.rad,
        1.55 + cm.yOff,
        -4.02 + Math.sin(cm.angle) * cm.rad
      );
      cm.mesh.rotation.set(elapsed * 3.0, cm.angle, 0);
      cm.mat.opacity = Math.min(0.95, cm.life * 0.7);
    });

    // 7. 吧台请客铜钟摇摆 + 金色声波光环 + 麦酒欢腾泡
    if (bellSwingAmp > 0.004) {
      bellSwingAmp *= Math.exp(-1.6 * d);
      bellPivot.rotation.z = Math.sin(elapsed * 13.5) * bellSwingAmp;
    } else {
      bellPivot.rotation.z = Math.sin(elapsed * 1.4) * 0.015;
    }
    bellRings.forEach((r) => {
      if (!r.mesh.visible) return;
      r.t += d;
      if (r.t < 0) { r.mat.opacity = 0; return; }
      if (r.t > 1.35) { r.mesh.visible = false; return; }
      const p = r.t / 1.35;
      r.mesh.scale.setScalar(1.0 + p * 11.5);
      r.mat.opacity = (1.0 - p) * 0.72;
    });
    aleBubbles.forEach((ab) => {
      if (ab.life <= 0) return;
      ab.life -= d;
      if (ab.life <= 0) { ab.mesh.visible = false; return; }
      ab.mesh.position.y += ab.vy * d;
      ab.mesh.position.x += Math.sin(elapsed * 7.0 + ab.bx) * 0.18 * d;
      ab.mat.opacity = Math.min(0.88, ab.life * 0.9);
    });

    // 8. 北林作战地图墙赤红图钉与警戒连线脉冲
    mapPins.forEach((mp, idx) => {
      if (!mp.active) return;
      mp.pulsePhase = Math.max(0, mp.pulsePhase - d * 0.9);
      const beat = 0.5 + 0.5 * Math.sin(elapsed * 4.5 + idx * 0.9);
      mp.headMat.emissiveIntensity = 1.15 + beat * 0.75 + mp.pulsePhase * 1.5;
      mp.ringMat.opacity = 0.25 + beat * 0.45 + mp.pulsePhase * 0.3;
      mp.ring.scale.setScalar(1.0 + beat * 0.85 + mp.pulsePhase * 0.9);
    });
    mapLinks.forEach((ml, idx) => {
      if (!ml.active) return;
      ml.mat.opacity = 0.45 + 0.3 * Math.sin(elapsed * 4.2 + idx * 0.8);
    });

    // 9. 地面传送门与微交互光印律动
    markers.forEach((mk) => mk.update(elapsed));
  }

  // ===========================================================================
  // PASS 5 · 检查（Audit, Syntax & Zero-Leak Verification）
  // 完整释放本场景全部 Geometry / Material / 克隆与自建 CanvasTexture，绝不误删 worldTex 原纹理
  // ===========================================================================
  function dispose() {
    tracker.dispose();
  }

  return {
    group: root,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose,
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["chenglan_guild"] = { SCENE_META: SCENE_META, buildScene: buildScene };
})(window);
