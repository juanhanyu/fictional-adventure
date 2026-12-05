(function(global){
'use strict';
/**
 * scenes/parlor.js
 * 场景 #4：公爵府 · 阳光起居室 (Vesteria Ducal Manor · Sunlit Parlor)
 *
 * 暖阳奶油金 × 雪瓷白石 × 绯红雾蓝天鹅绒的维斯特利亚三姐妹午后茶歇沙龙。
 * 严格遵循 5 阶段只增不减打磨协议：精制 · 再精细化 · 高质量化 · 创意化 · 检查。
 */

const SCENE_META = {
  id: 'parlor',
  walkBounds: { minX: -14.5, maxX: 14.5, minZ: -2.4, maxZ: 2.6 },
  camera: { height: 4.6, dist: 14.0, fov: 36, lookY: 2.0, minX: -9.0, maxX: 9.0 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '三姐妹红茶品茗台·真实倾倒热气粒子与暖金光晕',
    '贵族鎏金竖琴演奏角·琴弦闪耀与螺旋金色音符光尘',
  ],
};

function buildScene(THREE, ctx) {
  const { texLib, worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const pendingTimers = new Set();

  // 定时音效调度（在 dispose 时自动清理，杜绝跨场景残留）
  function scheduleLater(fn, ms) {
    const id = setTimeout(() => {
      pendingTimers.delete(id);
      fn();
    }, ms);
    pendingTimers.add(id);
    return id;
  }

  // 安全克隆共享贴图并独立设置 repeat（严禁污染全局缓存）
  function cloneTex(baseTex, rx = 1, ry = 1) {
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 生成高解析度自定义 CanvasTexture 并交由 tracker 托管
  function makeCanvasTex(w, h, drawFn, { repeat = false, srgb = true } = {}) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const c = cv.getContext('2d');
    drawFn(c, w, h);
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    if (srgb && 'SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return { tex: tracker.tex(tex), canvas: cv, ctx2d: c };
  }

  // 统一材质调色盘：暖阳奶油金 · 雪瓷白石 · 绯红酒红 · 雾蓝天鹅绒 · 鎏金黄铜
  const M = {
    porcelain: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xeef2f8, roughness: 0.42, metalness: 0.06 })),
    porcelainTrim: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8f4ec, roughness: 0.36, metalness: 0.08 })),
    creamWood: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.56, metalness: 0.04 })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c3a25, roughness: 0.52, metalness: 0.06 })),
    mahogany: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b241b, roughness: 0.44, metalness: 0.08 })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe8c776, roughness: 0.24, metalness: 0.88 })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd4a94f, roughness: 0.28, metalness: 0.84 })),
    silver: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe5ecf5, roughness: 0.16, metalness: 0.92 })),
    velvetRed: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x872335, roughness: 0.84, metalness: 0.04 })),
    velvetBlue: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5a7fb0, roughness: 0.82, metalness: 0.05 })),
    velvetCream: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf5ebd8, roughness: 0.80, metalness: 0.03 })),
    iceRibbon: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.28,
      roughness: 0.34,
      metalness: 0.18,
    })),
    lace: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffaf0,
      roughness: 0.88,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
    })),
    sheerCurtain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8eb,
      emissive: 0xfde6c4,
      emissiveIntensity: 0.16,
      roughness: 0.9,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    })),
    china: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfdfeff,
      roughness: 0.12,
      metalness: 0.04,
      clearcoat: 0.9,
    })),
    crystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      emissive: 0xfff3d1,
      emissiveIntensity: 0.35,
      roughness: 0.06,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    })),
  };

  // ===========================================================================
  // 阶段一：精制 (Craft) — 完整封闭欧式起居室建筑、花园透视箱与五座独立雕花门
  // ===========================================================================
  const ROOM_W = 30.8; // X: -15.4 ~ +15.4
  const ROOM_D = 10.8; // Z: -5.2 ~ +5.6
  const ROOM_H = 7.6;
  const BACK_Z = -5.2;

  // 1. 温暖人字拼花橡木地板 + 窗前雪瓷大理石镶边
  const oakTex = cloneTex(worldTex.woodPlanks('warm').map, 7.5, 3.2);
  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: oakTex,
    color: 0xf5e5cc,
    roughness: 0.46,
    metalness: 0.05,
  }));
  const floorMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(ROOM_W, ROOM_D)), floorMat);
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.set(0, 0, 0.2);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // 落地花窗前雪瓷大理石迎宾石阶镶板
  const marbleMap = cloneTex(texLib.marble.map, 3, 1);
  const marbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: marbleMap,
    color: 0xf8fafc,
    roughness: 0.24,
    metalness: 0.08,
  }));
  const terraceInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.2, 0.03, 1.35)), marbleMat);
  terraceInlay.position.set(0, 0.015, BACK_Z + 0.68);
  terraceInlay.receiveShadow = true;
  group.add(terraceInlay);

  // 2. 中央华贵奶油金边绯红花毯（带立体双层金线流苏）
  const carpetTex = cloneTex(worldTex.royalCarpet('#8c2d3b', '#f2d388'), 2, 1);
  const carpetMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: carpetTex,
    roughness: 0.86,
    metalness: 0.04,
  }));
  const carpet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(13.8, 0.035, 5.7)), carpetMat);
  carpet.position.set(0.2, 0.018, -0.35);
  carpet.receiveShadow = true;
  group.add(carpet);

  // 地毯左右鎏金流苏排饰
  const fringeGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.018, 0.05));
  [-6.78, 7.18].forEach((fx) => {
    for (let fz = -3.05; fz <= 2.35; fz += 0.24) {
      const tassel = new THREE.Mesh(fringeGeo, M.gold);
      tassel.position.set(fx, 0.014, fz);
      group.add(tassel);
    }
  });

  // 3. 暖奶油锦缎壁纸墙面（后墙左右段 + 窗上楣墙 + 东西侧墙）
  const damaskBackTex = cloneTex(worldTex.damaskWallpaper('#f5efe4', '#dfd1b6'), 4.5, 2.2);
  const damaskSideTex = cloneTex(worldTex.damaskWallpaper('#f5efe4', '#dfd1b6'), 3.4, 2.2);
  const backWallMat = tracker.mat(new THREE.MeshStandardMaterial({ map: damaskBackTex, roughness: 0.72 }));
  const sideWallMat = tracker.mat(new THREE.MeshStandardMaterial({ map: damaskSideTex, roughness: 0.72 }));

  // 后墙左段 (X: -15.4 ~ -3.25) 与右段 (X: +3.25 ~ +15.4)，中段留出 6.5m 巨幅法式落地花窗开口
  const backSegW = 12.15;
  const backL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(backSegW, ROOM_H, 0.34)), backWallMat);
  backL.position.set(-9.325, ROOM_H * 0.5, BACK_Z - 0.17);
  backL.receiveShadow = true;
  const backR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(backSegW, ROOM_H, 0.34)), backWallMat);
  backR.position.set(9.325, ROOM_H * 0.5, BACK_Z - 0.17);
  backR.receiveShadow = true;
  // 落地花窗上方过梁墙体 (Y: 6.45 ~ 7.6)
  const backTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.6, 1.15, 0.34)), backWallMat);
  backTop.position.set(0, 7.025, BACK_Z - 0.17);
  group.add(backL, backR, backTop);

  // 西墙与东墙
  const westWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, ROOM_H, ROOM_D)), sideWallMat);
  westWall.position.set(-ROOM_W * 0.5 - 0.17, ROOM_H * 0.5, 0.2);
  westWall.receiveShadow = true;
  const eastWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, ROOM_H, ROOM_D)), sideWallMat);
  eastWall.position.set(ROOM_W * 0.5 + 0.17, ROOM_H * 0.5, 0.2);
  eastWall.receiveShadow = true;
  group.add(westWall, eastWall);

  // 4. 精雕雪瓷白石护墙板、踢脚线、护墙压条与暖金顶角线
  function addWainscotSpan(x, z, len, rotY = 0) {
    const wg = new THREE.Group();
    const panel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 1.48, 0.1)), M.porcelain);
    panel.position.y = 0.74;
    const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.22, 0.16)), M.porcelainTrim);
    base.position.y = 0.11;
    const chairRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.11, 0.17)), M.porcelainTrim);
    chairRail.position.y = 1.52;
    const goldStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.045, 0.18)), M.gold);
    goldStrip.position.y = 1.44;
    wg.add(panel, base, chairRail, goldStrip);

    // 护墙板立体回字雕框
    const count = Math.max(1, Math.floor(len / 1.85));
    const step = len / count;
    const frameGeo = tracker.geo(new THREE.BoxGeometry(step * 0.74, 0.86, 0.05));
    for (let i = 0; i < count; i++) {
      const fx = -len * 0.5 + (i + 0.5) * step;
      const box = new THREE.Mesh(frameGeo, M.porcelainTrim);
      box.position.set(fx, 0.84, 0.06);
      wg.add(box);
    }
    wg.position.set(x, 0, z);
    wg.rotation.y = rotY;
    group.add(wg);
  }
  addWainscotSpan(-9.325, BACK_Z + 0.05, backSegW, 0);
  addWainscotSpan(9.325, BACK_Z + 0.05, backSegW, 0);
  addWainscotSpan(-ROOM_W * 0.5 + 0.05, 0.2, ROOM_D, Math.PI * 0.5);
  addWainscotSpan(ROOM_W * 0.5 - 0.05, 0.2, ROOM_D, -Math.PI * 0.5);

  // 顶部雕花顶角线 + 金边装饰带
  const corniceBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.42, 0.45)), M.porcelainTrim);
  corniceBack.position.set(0, ROOM_H - 0.21, BACK_Z + 0.22);
  const corniceGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.08, 0.48)), M.gold);
  corniceGold.position.set(0, ROOM_H - 0.44, BACK_Z + 0.23);
  const corniceWest = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.45, 0.42, ROOM_D)), M.porcelainTrim);
  corniceWest.position.set(-ROOM_W * 0.5 + 0.22, ROOM_H - 0.21, 0.2);
  const corniceEast = corniceWest.clone();
  corniceEast.position.x = ROOM_W * 0.5 - 0.22;
  group.add(corniceBack, corniceGold, corniceWest, corniceEast);

  // 5. 暖金雕花藻井天花板与拱肋壁柱
  const ceilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.65 }));
  const ceiling = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(ROOM_W + 0.6, ROOM_D + 0.8)), ceilMat);
  ceiling.rotation.x = Math.PI * 0.5;
  ceiling.position.set(0, ROOM_H, 0.2);
  group.add(ceiling);

  // 天花横梁拱肋 + 墙面雪瓷凹槽壁柱
  const pilasterXs = [-14.8, -11.3, -7.45, -3.45, 3.45, 7.2, 11.4, 14.8];
  const pilShaftGeo = tracker.geo(new THREE.BoxGeometry(0.48, ROOM_H - 0.6, 0.28));
  const pilCapGeo = tracker.geo(new THREE.BoxGeometry(0.66, 0.26, 0.42));
  const beamGeo = tracker.geo(new THREE.BoxGeometry(0.38, 0.28, ROOM_D));
  pilasterXs.forEach((px) => {
    const shaft = new THREE.Mesh(pilShaftGeo, M.porcelain);
    shaft.position.set(px, (ROOM_H - 0.4) * 0.5, BACK_Z + 0.14);
    const cap = new THREE.Mesh(pilCapGeo, M.gold);
    cap.position.set(px, ROOM_H - 0.55, BACK_Z + 0.18);
    const base = new THREE.Mesh(pilCapGeo, M.porcelainTrim);
    base.position.set(px, 0.14, BACK_Z + 0.18);
    const beam = new THREE.Mesh(beamGeo, M.creamWood);
    beam.position.set(px, ROOM_H - 0.14, 0.2);
    group.add(shaft, cap, base, beam);
  });

  // 天花中央圆雕金盘（吊灯挂载底座）
  const ceilMedallion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.55, 1.35, 0.12, 28)), M.porcelainTrim);
  ceilMedallion.position.set(0, ROOM_H - 0.06, -0.45);
  const ceilGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.18, 0.055, 10, 32)), M.gold);
  ceilGoldRing.rotation.x = Math.PI * 0.5;
  ceilGoldRing.position.set(0, ROOM_H - 0.13, -0.45);
  group.add(ceilMedallion, ceilGoldRing);

  // 6. 窗外远景透视盒（公爵府雪瓷玫瑰花园微缩立体远景，随昼夜天气动态变幻）
  const gardenBox = new THREE.Group();
  gardenBox.position.set(0, 0, BACK_Z - 0.4);
  group.add(gardenBox);

  // 自定义 GLSL 窗外花园天空幕布（清晨暖蓝 / 黄昏绯金 / 深夜星月 / 暴风雨闪电）
  const gardenSkyMat = tracker.mat(new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSun: { value: 1.0 },
      uDusk: { value: 0.0 },
      uNight: { value: 0.0 },
      uFog: { value: 0.0 },
      uFlash: { value: 0.0 },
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
      uniform float uSun;
      uniform float uDusk;
      uniform float uNight;
      uniform float uFog;
      uniform float uFlash;
      varying vec2 vUv;
      void main() {
        vec3 dawnBot = vec3(0.99, 0.94, 0.84);
        vec3 dawnTop = vec3(0.45, 0.74, 0.96);
        vec3 duskBot = vec3(1.0, 0.68, 0.44);
        vec3 duskTop = vec3(0.32, 0.24, 0.48);
        vec3 nightBot = vec3(0.14, 0.22, 0.40);
        vec3 nightTop = vec3(0.05, 0.08, 0.20);

        vec3 bot = mix(dawnBot, duskBot, uDusk);
        bot = mix(bot, nightBot, uNight);
        vec3 top = mix(dawnTop, duskTop, uDusk);
        top = mix(top, nightTop, uNight);

        vec3 col = mix(bot, top, smoothstep(0.08, 0.92, vUv.y));
        // 太阳或明月柔光盘
        vec2 orbPos = mix(vec2(0.58, 0.68), vec2(0.44, 0.72), uNight);
        float d = length((vUv - orbPos) * vec2(1.4, 1.0));
        vec3 orbCol = mix(vec3(1.0, 0.96, 0.82), vec3(0.84, 0.92, 1.0), uNight);
        col += orbCol * exp(-d * d * 18.0) * (0.45 + 0.35 * uSun + 0.35 * uNight);
        // 夜晚细碎星光
        if (uNight > 0.2) {
          vec2 g = floor(vUv * vec2(44.0, 26.0));
          float h = fract(sin(dot(g, vec2(127.1, 311.7))) * 43758.5453);
          float tw = 0.55 + 0.45 * sin(uTime * 2.6 + h * 25.0);
          float star = step(0.968, h) * smoothstep(0.38, 0.85, vUv.y) * tw;
          col += vec3(0.9, 0.95, 1.0) * star * uNight * 0.9;
        }
        // 大雾柔白与闪电骤亮
        col = mix(col, vec3(0.76, 0.82, 0.88), uFog * 0.58);
        col += vec3(0.85, 0.92, 1.0) * uFlash * 0.85;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const gardenSky = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(18, 10.5)), gardenSkyMat);
  gardenSky.position.set(0, 4.6, -8.8);
  gardenBox.add(gardenSky);

  // 室外石板露台与翠绿花园草地
  const lawnMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b7a44, roughness: 0.9 }));
  const lawn = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(18, 9.5)), lawnMat);
  lawn.rotation.x = -Math.PI * 0.5;
  lawn.position.set(0, -0.05, -4.6);
  gardenBox.add(lawn);

  // 室外白石露台矮栏杆
  const balRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.5, 0.14, 0.24)), M.porcelain);
  balRail.position.set(0, 0.92, -1.65);
  gardenBox.add(balRail);
  const balPostGeo = tracker.geo(new THREE.CylinderGeometry(0.06, 0.08, 0.9, 8));
  for (let bx = -4.8; bx <= 4.8; bx += 0.6) {
    if (Math.abs(bx) < 0.8) continue; // 中央通向花园的小径留口
    const p = new THREE.Mesh(balPostGeo, M.porcelain);
    p.position.set(bx, 0.45, -1.65);
    gardenBox.add(p);
  }

  // 室外绯红月季花廊拱门剪影 + 摇曳花树
  const pergolaMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdbe3ee, roughness: 0.6 }));
  const hedgeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x265c33, roughness: 0.88 }));
  const roseBloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0x881337,
    emissiveIntensity: 0.22,
    roughness: 0.65,
  }));
  const blushBloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfda4af,
    emissive: 0xbe123c,
    emissiveIntensity: 0.14,
    roughness: 0.65,
  }));

  const pergolaLeafGeo = tracker.geo(new THREE.DodecahedronGeometry(0.24, 0));
  const pergolaRoseGeo = tracker.geo(new THREE.SphereGeometry(0.11, 7, 7));
  [-4.2, -2.5].forEach((az) => {
    const arch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.15, 0.11, 8, 22, Math.PI)), pergolaMat);
    arch.position.set(0, 2.3, az);
    const colL = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.11, 2.35, 8)), pergolaMat);
    colL.position.set(-2.15, 1.18, az);
    const colR = colL.clone();
    colR.position.x = 2.15;
    gardenBox.add(arch, colL, colR);
    // 缠绕花廊的玫瑰花簇
    for (let r = 0; r < 11; r++) {
      const ang = (r / 10) * Math.PI;
      const rx = Math.cos(ang) * 2.18;
      const ry = 2.3 + Math.sin(ang) * 2.18;
      const leaf = new THREE.Mesh(pergolaLeafGeo, hedgeMat);
      leaf.position.set(rx, ry, az + 0.06);
      const rose = new THREE.Mesh(pergolaRoseGeo, r % 2 === 0 ? roseBloomMat : blushBloomMat);
      rose.position.set(rx + 0.08, ry + 0.04, az + 0.18);
      gardenBox.add(leaf, rose);
    }
  });

  // 窗外左右景观树（实时响应风力摇曳）
  const gardenTrees = [];
  const treeL = H.createStylizedTree(tracker, { style: 'cherry', scale: 0.92, seed: 3 });
  treeL.group.position.set(-4.3, -0.05, -5.2);
  const treeR = H.createStylizedTree(tracker, { style: 'oak', scale: 0.98, seed: 7 });
  treeR.group.position.set(4.5, -0.05, -5.5);
  gardenBox.add(treeL.group, treeR.group);
  gardenTrees.push(treeL, treeR);

  // 7. 门牌制作工具 + 五座独立雕花出口门扉/落地花窗（零重叠精确对应 5 个出口）
  function createDoorPlaque(cnText, enText, bgHex = '#2a1d18', borderHex = '#e8c776') {
    const { tex } = makeCanvasTex(320, 96, (c, w, h) => {
      c.fillStyle = bgHex;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = borderHex;
      c.lineWidth = 5;
      c.strokeRect(5, 5, w - 10, h - 10);
      c.lineWidth = 2;
      c.strokeRect(12, 12, w - 24, h - 24);
      c.fillStyle = '#fff8e7';
      c.font = 'bold 28px Georgia, "Microsoft YaHei", serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(cnText, w * 0.5, h * 0.40);
      c.fillStyle = borderHex;
      c.font = '600 15px Georgia, serif';
      c.fillText(enText, w * 0.5, h * 0.74);
    });
    const mat = tracker.mat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.35 }));
    return new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.42, 0.06)), mat);
  }

  // (A) 出口 1：hallway — 西侧前廊红金雕花主门 (X = -15.32, Z = 1.2)
  function buildSideDoor({ z, side = -1, width = 1.95, height = 3.85, panelColor, trimMat, plaqueCn, plaqueEn, isArch = false, auraColor = 0xffe4b5 }) {
    const dg = new THREE.Group();
    const frameMat = M.porcelainTrim;
    const leafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: panelColor, roughness: 0.45, metalness: 0.12 }));

    // 门框左右立柱 + 门楣
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.18, height, 0.24));
    const jL = new THREE.Mesh(jambGeo, frameMat); jL.position.set(-width * 0.5 - 0.08, height * 0.5, 0.06);
    const jR = new THREE.Mesh(jambGeo, frameMat); jR.position.set(width * 0.5 + 0.08, height * 0.5, 0.06);
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.54, 0.28, 0.32)), frameMat);
    lintel.position.set(0, height + 0.14, 0.1);
    const goldMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.62, 0.08, 0.35)), trimMat);
    goldMold.position.set(0, height + 0.3, 0.11);
    dg.add(jL, jR, lintel, goldMold);

    // 双扇门板 + 立体嵌板 + 黄铜拉手
    [-1, 1].forEach((dir) => {
      const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.48, height - 0.06, 0.1)), leafMat);
      leaf.position.set(dir * width * 0.245, (height - 0.06) * 0.5, 0.02);
      const insetTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.34, height * 0.36, 0.04)), trimMat);
      insetTop.position.set(dir * width * 0.245, height * 0.68, 0.075);
      const insetBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.34, height * 0.32, 0.04)), trimMat);
      insetBot.position.set(dir * width * 0.245, height * 0.26, 0.075);
      const handle = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.06, 10, 10)), M.gold);
      handle.position.set(dir * 0.11, 1.48, 0.12);
      dg.add(leaf, insetTop, insetBot, handle);
    });

    // 上方拱形/扇形暖光门楣窗
    const fanMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8e7,
      emissive: auraColor,
      emissiveIntensity: 0.72,
      roughness: 0.2,
    }));
    const fan = new THREE.Mesh(
      tracker.geo(isArch ? new THREE.CircleGeometry(width * 0.46, 20, 0, Math.PI) : new THREE.PlaneGeometry(width * 0.86, 0.55)),
      fanMat
    );
    fan.position.set(0, isArch ? height + 0.34 : height + 0.64, 0.06);
    dg.add(fan);

    if (isArch) {
      const archRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(width * 0.48, 0.09, 10, 24, Math.PI)), trimMat);
      archRim.position.set(0, height + 0.34, 0.1);
      dg.add(archRim);
    }

    const plaque = createDoorPlaque(plaqueCn, plaqueEn);
    plaque.position.set(0, height + (isArch ? 1.38 : 1.18), 0.14);
    dg.add(plaque);

    dg.position.set(side * (ROOM_W * 0.5 - 0.05), 0, z);
    dg.rotation.y = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    group.add(dg);
    return { group: dg, fanMat };
  }

  const doorHallway = buildSideDoor({
    z: 1.2, side: -1, width: 1.98, height: 3.9,
    panelColor: 0x7b2230, trimMat: M.gold,
    plaqueCn: '公爵府长廊', plaqueEn: 'HALLWAY',
    isArch: false, auraColor: 0xffd591,
  });

  // (B) 出口 2：nursery — 西侧后廊奶油白暖廊门 (X = -15.32, Z = -1.4)
  const doorNursery = buildSideDoor({
    z: -1.4, side: -1, width: 1.76, height: 3.55,
    panelColor: 0xf4ead8, trimMat: M.brass,
    plaqueCn: '暖廊育婴室', plaqueEn: 'NURSERY',
    isArch: true, auraColor: 0xfde68a,
  });

  // (C) 出口 5：dining — 东侧香槟金宴会双开门 (X = +15.32, Z = 0.2)
  const doorDining = buildSideDoor({
    z: 0.2, side: 1, width: 2.2, height: 4.1,
    panelColor: 0x6b472b, trimMat: M.gold,
    plaqueCn: '宴会餐厅', plaqueEn: 'DINING HALL',
    isArch: true, auraColor: 0xfbbf24,
  });

  // (D) 出口 3：ownroom — 后墙西侧冰蓝缎带卧房拱门 (X = -9.2, Z = -5.06)
  const ownArchGroup = new THREE.Group();
  ownArchGroup.position.set(-9.2, 0, BACK_Z + 0.06);
  const ownW = 2.05, ownH = 3.65;
  const ownDoorMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6effa, roughness: 0.38, metalness: 0.08 }));
  const ownPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ownW, ownH, 0.14)), ownDoorMat);
  ownPanel.position.y = ownH * 0.5;
  const ownArchTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(ownW * 0.52, 0.12, 10, 24, Math.PI)), M.porcelainTrim);
  ownArchTop.position.set(0, ownH, 0.1);
  const ownRibbonArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(ownW * 0.44, 0.055, 8, 24, Math.PI)), M.iceRibbon);
  ownRibbonArch.position.set(0, ownH, 0.15);
  // 拱心霜花徽章与两侧冰蓝垂缎
  const frostKeystone = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), M.iceRibbon);
  frostKeystone.position.set(0, ownH + ownW * 0.52, 0.18);
  [-1, 1].forEach((s) => {
    const col = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.2, ownH, 0.22)), M.porcelainTrim);
    col.position.set(s * (ownW * 0.52 + 0.08), ownH * 0.5, 0.08);
    const rib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, ownH * 0.92, 0.06)), M.iceRibbon);
    rib.position.set(s * (ownW * 0.42), ownH * 0.48, 0.14);
    const inset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 1.15, 0.04)), M.iceRibbon);
    inset.position.set(s * 0.46, 2.35, 0.09);
    ownArchGroup.add(col, rib, inset);
  });
  const ownHandle = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.065, 10, 10)), M.silver);
  ownHandle.position.set(0.74, 1.48, 0.14);
  const ownPlaque = createDoorPlaque('希尔维亚的房间', 'SYLVIA · OWN ROOM', '#172844', '#7dd3fc');
  ownPlaque.position.set(0, ownH + 1.48, 0.18);
  ownArchGroup.add(ownPanel, ownArchTop, ownRibbonArch, frostKeystone, ownHandle, ownPlaque);
  group.add(ownArchGroup);

  // 通往希尔维亚房间的冰蓝花纹小迎宾毯
  const iceRunnerMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.82 }));
  const iceRunner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.55, 0.025, 2.6)), iceRunnerMat);
  iceRunner.position.set(-9.2, 0.015, -3.55);
  group.add(iceRunner);

  // (E) 出口 4：garden — 正中巨幅法式三扇落地花窗门 (X = 0.0, Z = -5.08)
  const frenchWindowGroup = new THREE.Group();
  frenchWindowGroup.position.set(0, 0, BACK_Z + 0.05);
  group.add(frenchWindowGroup);

  const fwW = 6.3, fwH = 5.1;
  // 两侧高大雪瓷门柱与圆拱冠楣
  [-fwW * 0.5 - 0.18, fwW * 0.5 + 0.18].forEach((px) => {
    const col = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, fwH + 0.4, 0.42)), M.porcelainTrim);
    col.position.set(px, (fwH + 0.4) * 0.5, 0.06);
    frenchWindowGroup.add(col);
  });
  const fwTransomBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fwW + 0.72, 0.24, 0.42)), M.porcelainTrim);
  fwTransomBar.position.set(0, fwH + 0.12, 0.06);
  const fwArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(fwW * 0.42, 0.14, 10, 32, Math.PI)), M.porcelainTrim);
  fwArch.scale.set(1.18, 0.46, 1.0);
  fwArch.position.set(0, fwH + 0.18, 0.08);
  frenchWindowGroup.add(fwTransomBar, fwArch);

  // 半透明柔光玻璃板（保留通透可见窗外玫瑰花园，同时折射暖阳/月光光泽）
  const frenchGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfffdf6,
    emissive: 0xffe4b5,
    emissiveIntensity: 0.22,
    roughness: 0.08,
    metalness: 0.06,
    transparent: true,
    opacity: 0.24,
  }));
  const glassPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(fwW - 0.15, fwH)), frenchGlassMat);
  glassPane.position.set(0, fwH * 0.5, 0.02);
  frenchWindowGroup.add(glassPane);

  // 法式三扇落地门金色雕花铁艺窗格（竖棂、横棂与菱形玫瑰花饰）
  const mullionXs = [-fwW * 0.5, -fwW / 6, fwW / 6, fwW * 0.5];
  mullionXs.forEach((mx) => {
    const vbar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, fwH, 0.14)), M.gold);
    vbar.position.set(mx, fwH * 0.5, 0.06);
    frenchWindowGroup.add(vbar);
  });
  [0.24, 1.38, 2.58, 3.78, fwH - 0.08].forEach((my) => {
    const hbar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fwW, 0.075, 0.12)), M.gold);
    hbar.position.set(0, my, 0.06);
    frenchWindowGroup.add(hbar);
  });
  // 每扇花窗的精细细竖格与顶部铁艺卷草纹
  [-fwW / 3, 0, fwW / 3].forEach((cx) => {
    const thinV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, fwH, 0.08)), M.brass);
    thinV.position.set(cx, fwH * 0.5, 0.06);
    const rosette = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.028, 8, 16)), M.gold);
    rosette.position.set(cx, 4.44, 0.08);
    frenchWindowGroup.add(thinV, rosette);
  });
  // 中门一对鎏金法式执手
  [-0.14, 0.14].forEach((hx) => {
    const h = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.34, 8)), M.gold);
    h.position.set(hx, 1.48, 0.15);
    frenchWindowGroup.add(h);
  });
  // 扇形拱顶放射金格
  for (let i = 1; i <= 5; i++) {
    const a = (i / 6) * Math.PI;
    const spoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 1.18, 0.08)), M.gold);
    spoke.position.set(Math.cos(a) * 1.15, fwH + 0.18 + Math.sin(a) * 0.52, 0.07);
    spoke.rotation.z = a - Math.PI * 0.5;
    frenchWindowGroup.add(spoke);
  }
  const gardenPlaque = createDoorPlaque('雪瓷玫瑰花园', 'ROSE GARDEN', '#1c3b2c', '#6ee7b7');
  gardenPlaque.position.set(0, fwH + 1.42, 0.22);
  frenchWindowGroup.add(gardenPlaque);

  // ===========================================================================
  // 阶段二：再精细化 (Refine) — 蕾丝窗帘、壁炉茶歇区、点心塔、竖琴挂毯与留声机
  // ===========================================================================

  // 1. 落地花窗两侧奶油蕾丝薄纱与绯红天鹅绒垂褶窗帘（随风轻拂）
  const curtainRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.055, fwW + 1.85, 12)), M.gold);
  curtainRod.rotation.z = Math.PI * 0.5;
  curtainRod.position.set(0, fwH + 0.45, 0.34);
  frenchWindowGroup.add(curtainRod);
  [-fwW * 0.5 - 0.96, fwW * 0.5 + 0.96].forEach((fx) => {
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.13, 12, 12)), M.gold);
    finial.position.set(fx, fwH + 0.45, 0.34);
    frenchWindowGroup.add(finial);
  });

  const swayCurtains = [];
  [-1, 1].forEach((side) => {
    const cg = new THREE.Group();
    cg.position.set(side * (fwW * 0.5 + 0.15), fwH + 0.4, 0.32);
    // 多层褶皱绯红天鹅绒外帘 + 内层奶油蕾丝薄纱
    for (let f = 0; f < 4; f++) {
      const drape = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.16, 0.24, fwH + 0.32, 10, 1, false)),
        f < 2 ? M.velvetRed : M.sheerCurtain
      );
      drape.scale.set(1.0, 1.0, 0.55);
      drape.position.set(side * (0.28 - f * 0.2), -(fwH + 0.32) * 0.5, f < 2 ? 0.06 : -0.05);
      cg.add(drape);
    }
    // 鎏金窗帘束带与垂穗
    const tie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.035, 8, 16)), M.gold);
    tie.rotation.x = Math.PI * 0.48;
    tie.position.set(side * 0.12, -fwH * 0.62, 0.06);
    const tassel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.065, 0.26, 8)), M.gold);
    tassel.position.set(-side * 0.14, -fwH * 0.66, 0.12);
    cg.add(tie, tassel);
    frenchWindowGroup.add(cg);
    swayCurtains.push({ obj: cg, side });
  });

  // 2. 华丽水晶枝形吊灯（在 H.createChandelier 基础上叠加水晶坠饰与金链花环）
  const chandelier = H.createChandelier(tracker, { radius: 1.72, candles: 10, withLight: true });
  chandelier.group.position.set(0, 5.18, -0.45);
  const dropGeo = tracker.geo(new THREE.OctahedronGeometry(0.09, 0));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const drop = new THREE.Mesh(dropGeo, M.crystal);
    drop.scale.set(0.7, 1.65, 0.7);
    drop.position.set(Math.cos(a) * 1.68, -0.26 - (i % 2) * 0.14, Math.sin(a) * 1.68);
    chandelier.group.add(drop);
  }
  const centerPrism = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), M.crystal);
  centerPrism.scale.set(0.85, 1.75, 0.85);
  centerPrism.position.y = -0.68;
  chandelier.group.add(centerPrism);
  group.add(chandelier.group);

  // 3. 左侧核心壁炉区 (X = -5.4, Z = -4.7)
  const fireplace = H.createFireplace(tracker, { width: 3.05, height: 2.52, color: 0xeef2f8 });
  fireplace.group.position.set(-5.4, 0, -4.7);
  group.add(fireplace.group);

  // 壁炉精雕雪瓷扩展装饰：大理石炉台、金饰浮雕、防火星铁艺屏风、火钳架与毛绒暖垫
  const hearthSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.85, 0.12, 1.42)), marbleMat);
  hearthSlab.position.set(-5.4, 0.06, -4.22);
  hearthSlab.receiveShadow = true;
  const mantelGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.52, 0.07, 1.02)), M.gold);
  mantelGoldTrim.position.set(-5.4, 2.38, -4.68);
  const mantelFrieze = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.04, 8, 16)), M.gold);
  mantelFrieze.position.set(-5.4, 2.15, -4.24);
  group.add(hearthSlab, mantelGoldTrim, mantelFrieze);

  // 壁炉防火星黄铜纱屏
  const screenFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.92, 0.92, 0.05)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2a1e,
    roughness: 0.4,
    metalness: 0.78,
    transparent: true,
    opacity: 0.42,
  })));
  screenFrame.position.set(-5.4, 0.56, -4.08);
  group.add(screenFrame);

  // 壁炉前毛绒暖垫与黄铜火钳架 + 桦木柴火篮
  const hearthRug = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.15, 1.22, 0.04, 24)), M.velvetCream);
  hearthRug.scale.set(1.45, 1.0, 0.75);
  hearthRug.position.set(-5.4, 0.025, -2.95);
  hearthRug.receiveShadow = true;
  group.add(hearthRug);

  const toolStand = new THREE.Group();
  toolStand.position.set(-3.75, 0, -4.15);
  const tsBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.22, 0.08, 12)), M.brass);
  tsBase.position.y = 0.04;
  const tsPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.032, 0.98, 8)), M.brass);
  tsPole.position.y = 0.52;
  const tsRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.1, 0.02, 8, 14)), M.gold);
  tsRing.position.y = 0.98;
  toolStand.add(tsBase, tsPole, tsRing);
  const toolGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.78, 6));
  [-0.08, 0.0, 0.08].forEach((tx, idx) => {
    const tool = new THREE.Mesh(toolGeo, M.brass);
    tool.position.set(tx, 0.48, idx === 1 ? 0.06 : -0.04);
    toolStand.add(tool);
  });
  group.add(toolStand);

  // 壁炉西侧黄铜雕花桦木柴火篮（与东侧火钳架左右呼应）
  const logBasket = new THREE.Group();
  logBasket.position.set(-7.05, 0, -4.16);
  const basketRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.22, 0.36, 12, 1, true)), M.brass);
  basketRim.position.y = 0.18;
  const birchMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.84 }));
  const birchGeo = tracker.geo(new THREE.CylinderGeometry(0.045, 0.05, 0.44, 7));
  for (let l = 0; l < 5; l++) {
    const lg = new THREE.Mesh(birchGeo, birchMat);
    lg.rotation.z = Math.PI * 0.48 + (l - 2) * 0.09;
    lg.position.set((l - 2) * 0.04, 0.22 + (l % 2) * 0.07, (l % 3 - 1) * 0.06);
    logBasket.add(lg);
  }
  logBasket.add(basketRim);
  group.add(logBasket);

  // 壁炉台面（Y = 2.65）陈设：鎏金运转座钟、双支黄铜烛台、双瓷玫瑰花瓶
  const mantelY = 2.65;
  const clockGroup = new THREE.Group();
  clockGroup.position.set(-5.4, mantelY, -4.55);
  const clockBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.76, 0.32)), M.gold);
  clockBody.position.y = 0.38;
  const clockCrown = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.24, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)), M.gold);
  clockCrown.position.y = 0.74;
  const dialMat = tracker.mat(new THREE.MeshStandardMaterial({ map: worldTex.clockFace(), roughness: 0.25 }));
  const dial = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.23, 24)), dialMat);
  dial.position.set(0, 0.44, 0.168);
  const clockHandH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.02, 0.13, 0.01)), M.mahogany);
  clockHandH.position.set(0, 0.44, 0.178);
  const clockHandM = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014, 0.18, 0.01)), M.mahogany);
  clockHandM.position.set(0, 0.44, 0.184);
  clockGroup.add(clockBody, clockCrown, dial, clockHandH, clockHandM);
  group.add(clockGroup);

  // 壁炉双支黄铜烛台 + 双雪瓷花瓶
  const mantelFlames = [];
  const candleFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe28a }));
  const candleHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffcf70,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  [-6.48, -4.32].forEach((cx) => {
    const cg = new THREE.Group();
    cg.position.set(cx, mantelY, -4.56);
    const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.12, 0.42, 10)), M.brass);
    stem.position.y = 0.21;
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.035, 0.035)), M.gold);
    arm.position.y = 0.38;
    cg.add(stem, arm);
    [-0.16, 0, 0.16].forEach((ox) => {
      const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.028, 0.2, 8)), M.velvetCream);
      wax.position.set(ox, ox === 0 ? 0.56 : 0.49, 0);
      const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.028, 0.1, 6)), candleFlameMat);
      fl.position.set(ox, ox === 0 ? 0.71 : 0.64, 0);
      const halo = new THREE.Sprite(candleHaloMat);
      halo.position.set(ox, ox === 0 ? 0.71 : 0.64, 0);
      halo.scale.set(0.45, 0.45, 1);
      cg.add(wax, fl, halo);
      mantelFlames.push(fl);
    });
    group.add(cg);
  });

  // 瓷花瓶 + 绯红粉白玫瑰花束
  [-6.0, -4.8].forEach((vx, idx) => {
    const vase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.09, 0), new THREE.Vector2(0.14, 0.14),
      new THREE.Vector2(0.07, 0.28), new THREE.Vector2(0.11, 0.36),
    ], 14)), M.china);
    vase.position.set(vx, mantelY, -4.62);
    group.add(vase);
    for (let r = 0; r < 4; r++) {
      const rose = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.06, 8, 8)), (r + idx) % 2 === 0 ? roseBloomMat : blushBloomMat);
      rose.position.set(vx + Math.cos(r * 1.6) * 0.07, mantelY + 0.4 + (r % 2) * 0.05, -4.62 + Math.sin(r * 1.6) * 0.06);
      group.add(rose);
    }
  });

  // 壁炉上方：维斯特利亚家族三姐妹暖光油画 (worldTex.portraitCanvas(7)) + 巴洛克金框 + 画框暖灯
  const paintingGroup = new THREE.Group();
  paintingGroup.position.set(-5.4, 4.58, BACK_Z + 0.14);
  const outerFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 2.02, 0.14)), M.gold);
  const innerMatting = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.12, 1.76, 0.16)), M.velvetCream);
  const canvasMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.portraitCanvas(7),
    roughness: 0.42,
    metalness: 0.06,
  }));
  const artPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.94, 1.58)), canvasMat);
  artPlane.position.z = 0.088;
  const picLampBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.85, 8)), M.brass);
  picLampBar.rotation.z = Math.PI * 0.5;
  picLampBar.position.set(0, 1.12, 0.26);
  paintingGroup.add(outerFrame, innerMatting, artPlane, picLampBar);
  group.add(paintingGroup);

  // 4. 中央茶歇会客区（半围合弧形酒红与雾蓝天鹅绒沙发 + 蕾丝圆茶几 + 三层点心塔 + 倾倒红茶具 + 爱丽丝涂鸦日记）
  function buildVelvetSofa({ width = 3.1, fabricMat = M.velvetRed, isArmchair = false }) {
    const sg = new THREE.Group();
    const depth = isArmchair ? 1.02 : 1.08;
    // 雕花鎏金弯腿
    const legGeo = tracker.geo(new THREE.CylinderGeometry(0.045, 0.03, 0.34, 8));
    [-width * 0.44, width * 0.44].forEach((lx) => {
      [-depth * 0.38, depth * 0.38].forEach((lz) => {
        const leg = new THREE.Mesh(legGeo, M.gold);
        leg.position.set(lx, 0.17, lz);
        sg.add(leg);
      });
    });
    // 木金底座围边
    const apron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, 0.14, depth)), M.gold);
    apron.position.y = 0.36;
    // 丰厚天鹅绒座垫
    const seat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.16, 0.28, depth - 0.12)), fabricMat);
    seat.position.set(0, 0.56, 0.04);
    seat.castShadow = true;
    seat.receiveShadow = true;
    // 弧顶软包靠背 + 金色雕花拱脊
    const back = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.1, 0.92, 0.26)), fabricMat);
    back.position.set(0, 1.04, -depth * 0.38);
    back.castShadow = true;
    const crownArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(width * 0.34, 0.055, 8, 20, Math.PI)), M.gold);
    crownArch.scale.set(1.3, 0.38, 1.0);
    crownArch.position.set(0, 1.44, -depth * 0.36);
    sg.add(apron, seat, back, crownArch);

    // 两侧卷曲扶手
    [-1, 1].forEach((s) => {
      const arm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.16, depth - 0.1, 10)), fabricMat);
      arm.rotation.x = Math.PI * 0.5;
      arm.position.set(s * (width * 0.46), 0.78, 0.02);
      const trim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.13, 0.02, 8, 14)), M.gold);
      trim.position.set(s * (width * 0.46), 0.78, depth * 0.46);
      sg.add(arm, trim);
    });
    // 靠背奶油蕾丝披巾
    const shawl = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.42, 0.38, 0.3)), M.lace);
    shawl.position.set(0, 1.38, -depth * 0.36);
    sg.add(shawl);

    // 滚边抱枕
    const pillowCols = isArmchair ? [M.velvetCream] : [M.velvetBlue, M.velvetCream, M.velvetBlue];
    pillowCols.forEach((pMat, idx) => {
      const px = isArmchair ? 0.1 : (idx - 1) * (width * 0.28);
      const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.42, 0.16)), pMat);
      pil.position.set(px, 0.88, -depth * 0.16);
      pil.rotation.set(-0.22, (idx - 1) * 0.16, (idx - 1) * 0.08);
      sg.add(pil);
    });
    return sg;
  }

  // 主酒红贵族长沙发 + 西侧雾蓝高背扶手椅 + 东侧奶油丝绒单人椅
  const mainSofa = buildVelvetSofa({ width: 3.15, fabricMat: M.velvetRed, isArmchair: false });
  mainSofa.position.set(2.6, 0, -2.62);
  group.add(mainSofa);

  const blueChair = buildVelvetSofa({ width: 1.38, fabricMat: M.velvetBlue, isArmchair: true });
  blueChair.position.set(-2.68, 0, -2.78);
  blueChair.rotation.y = 0.54;
  group.add(blueChair);

  const creamChair = buildVelvetSofa({ width: 1.36, fabricMat: M.velvetCream, isArmchair: true });
  creamChair.position.set(5.25, 0, -2.65);
  creamChair.rotation.y = -0.52;
  group.add(creamChair);

  // 雾蓝椅旁小巧丝绒脚凳
  const footstool = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.32, 0.34, 16)), M.velvetBlue);
  footstool.position.set(-1.95, 0.2, -1.95);
  const fsTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.35, 0.025, 8, 18)), M.gold);
  fsTrim.rotation.x = Math.PI * 0.5;
  fsTrim.position.set(-1.95, 0.36, -1.95);
  group.add(footstool, fsTrim);

  // 白色蕾丝椭圆茶几 (中心 X = 2.6, Z = -0.35, 宽约 2.75m, 深约 1.8m, 台面高 Y = 0.78)
  const teaTableGroup = new THREE.Group();
  teaTableGroup.position.set(2.6, 0, -0.35);
  group.add(teaTableGroup);

  const TABLE_Y = 0.78;
  // 雕花胡桃木与鎏金桌足
  const ttPedestal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.34, 0.7, 14)), M.walnut);
  ttPedestal.position.y = 0.35;
  const ttFootRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.45, 0.05, 8, 20)), M.gold);
  ttFootRing.rotation.x = Math.PI * 0.5;
  ttFootRing.position.y = 0.08;
  const ttTopWood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.0, 1.0, 0.08, 32)), M.walnut);
  ttTopWood.scale.set(1.38, 1.0, 0.9);
  ttTopWood.position.y = TABLE_Y - 0.04;
  // 蕾丝刺绣白桌布与波浪花边垂裙
  const { tex: laceTex } = makeCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#fffdf8';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#e7d7b8';
    c.lineWidth = 3;
    c.beginPath(); c.arc(w * 0.5, h * 0.5, 108, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#f0c975';
    c.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      c.beginPath();
      c.arc(w * 0.5 + Math.cos(a) * 114, h * 0.5 + Math.sin(a) * 114, 12, 0, Math.PI * 2);
      c.stroke();
    }
  });
  const laceClothMat = tracker.mat(new THREE.MeshStandardMaterial({ map: laceTex, roughness: 0.72 }));
  const ttCloth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.015, 1.015, 0.025, 32)), laceClothMat);
  ttCloth.scale.set(1.38, 1.0, 0.9);
  ttCloth.position.y = TABLE_Y + 0.005;
  const ttSkirt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.01, 1.09, 0.34, 32, 1, true)), M.lace);
  ttSkirt.scale.set(1.38, 1.0, 0.9);
  ttSkirt.position.y = TABLE_Y - 0.16;
  teaTableGroup.add(ttPedestal, ttFootRing, ttTopWood, ttCloth, ttSkirt);

  // (4a) 银质三层英式点心塔（司康、草莓塔、马卡龙层层叠放）
  const standGroup = new THREE.Group();
  standGroup.position.set(0.08, TABLE_Y + 0.018, -0.18);
  const standPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.032, 0.68, 10)), M.silver);
  standPole.position.y = 0.34;
  const standRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.06, 0.014, 8, 16)), M.silver);
  standRing.position.y = 0.72;
  standGroup.add(standPole, standRing);

  const sconeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.75 }));
  const berryMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.32 }));
  const creamMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.5 }));
  const macCols = [0xf9a8d4, 0x86efac, 0xfde047, 0xc4b5fd, 0xfdba74];

  const sconeGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.062, 0.05, 10));
  const jamGeo = tracker.geo(new THREE.SphereGeometry(0.026, 7, 7));
  const crustGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.038, 0.035, 10));
  const tartTopGeo = tracker.geo(new THREE.SphereGeometry(0.032, 8, 8));
  const macGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.038, 0.03, 12));

  [
    { y: 0.08, r: 0.27, type: 'scone' },
    { y: 0.31, r: 0.21, type: 'tart' },
    { y: 0.52, r: 0.15, type: 'macaron' },
  ].forEach((tier) => {
    const plate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tier.r, tier.r * 0.85, 0.024, 20)), M.silver);
    plate.position.y = tier.y;
    standGroup.add(plate);
    const items = tier.type === 'macaron' ? 5 : 6;
    for (let k = 0; k < items; k++) {
      const a = (k / items) * Math.PI * 2 + tier.y;
      const rad = tier.r * 0.62;
      const ix = Math.cos(a) * rad, iz = Math.sin(a) * rad;
      if (tier.type === 'scone') {
        const sc = new THREE.Mesh(sconeGeo, sconeMat);
        sc.position.set(ix, tier.y + 0.036, iz);
        const jam = new THREE.Mesh(jamGeo, berryMat);
        jam.position.set(ix, tier.y + 0.065, iz);
        standGroup.add(sc, jam);
      } else if (tier.type === 'tart') {
        const crust = new THREE.Mesh(crustGeo, sconeMat);
        crust.position.set(ix, tier.y + 0.028, iz);
        const top = new THREE.Mesh(tartTopGeo, k % 2 === 0 ? berryMat : creamMat);
        top.position.set(ix, tier.y + 0.052, iz);
        standGroup.add(crust, top);
      } else {
        const mcMat = tracker.mat(new THREE.MeshStandardMaterial({ color: macCols[k % macCols.length], roughness: 0.45 }));
        const mac = new THREE.Mesh(macGeo, mcMat);
        mac.position.set(ix, tier.y + 0.028, iz);
        standGroup.add(mac);
      }
    }
  });
  teaTableGroup.add(standGroup);

  // (4b) 鎏金白瓷红茶壶（支持倾倒微动 + 琥珀茶流）与三只骨瓷茶杯（含实时波纹茶汤 Shader）
  const teaSetGroup = new THREE.Group();
  teaSetGroup.position.set(-0.68, TABLE_Y + 0.018, 0.14);
  teaTableGroup.add(teaSetGroup);

  const teapotPivot = new THREE.Group();
  teapotPivot.position.set(0, 0, 0);
  const potBody = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.16, 18, 14)), M.china);
  potBody.scale.set(1.06, 0.88, 1.06);
  potBody.position.y = 0.14;
  const potBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.012, 8, 22)), M.gold);
  potBand.rotation.x = Math.PI * 0.5;
  potBand.position.y = 0.16;
  const potLid = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.095, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), M.china);
  potLid.position.y = 0.255;
  const potKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.028, 8, 8)), M.gold);
  potKnob.position.y = 0.35;
  const potSpout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.036, 0.18, 8)), M.china);
  potSpout.position.set(0.19, 0.19, 0);
  potSpout.rotation.z = -0.82;
  const potHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.018, 8, 16, Math.PI * 1.35)), M.gold);
  potHandle.position.set(-0.16, 0.17, 0);
  potHandle.rotation.z = Math.PI * 0.55;
  teapotPivot.add(potBody, potBand, potLid, potKnob, potSpout, potHandle);
  teaSetGroup.add(teapotPivot);

  // 倾倒时的半透明琥珀茶水弧线
  const teaStreamMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const teaStream = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.022, 0.36, 8)), teaStreamMat);
  teaStream.position.set(0.32, 0.23, 0.08);
  teaStream.rotation.z = 0.22;
  teaSetGroup.add(teaStream);

  // 茶杯琥珀茶汤波纹自定义 Shader
  const teaLiquidMat = tracker.mat(new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uRipple: { value: 0.0 },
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
      uniform float uRipple;
      varying vec2 vUv;
      void main() {
        float r = length(vUv - 0.5) * 2.0;
        vec3 teaCol = mix(vec3(0.84, 0.42, 0.08), vec3(0.45, 0.16, 0.04), r * 0.85);
        float ring = sin(r * 26.0 - uTime * 7.5) * 0.5 + 0.5;
        float glow = ring * uRipple * (1.0 - r);
        teaCol += vec3(1.0, 0.86, 0.45) * (0.14 + glow * 0.65);
        gl_FragColor = vec4(teaCol, 1.0);
      }
    `,
  }));

  // 三只骨瓷茶杯（对应三姐妹：碧翠丝、希尔维亚、爱丽丝）
  const cupCoords = [
    [0.36, 0.12],
    [0.08, 0.36],
    [-0.24, 0.34],
  ];
  cupCoords.forEach(([cx, cz]) => {
    const saucer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.115, 0.08, 0.018, 16)), M.china);
    saucer.position.set(cx, 0.01, cz);
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.112, 0.008, 6, 18)), M.gold);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.set(cx, 0.018, cz);
    const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.048, 0.095, 14)), M.china);
    cup.position.set(cx, 0.062, cz);
    const teaDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.06, 16)), teaLiquidMat);
    teaDisc.rotation.x = -Math.PI * 0.5;
    teaDisc.position.set(cx, 0.105, cz);
    teaSetGroup.add(saucer, rim, cup, teaDisc);
  });

  // 茶台专属暖金柔光晕与动态点光源
  const teaGlowHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd98a,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const teaGlowHalo = new THREE.Sprite(teaGlowHaloMat);
  teaGlowHalo.position.set(-0.52, TABLE_Y + 0.48, 0.24);
  teaGlowHalo.scale.set(1.85, 1.45, 1);
  teaTableGroup.add(teaGlowHalo);

  const teaLight = new THREE.PointLight(0xffcf70, 1.35, 8.5, 1.8);
  teaLight.position.set(2.15, TABLE_Y + 0.72, -0.15);
  group.add(teaLight);

  // (4c) 茶几东侧摊开的妹妹爱丽丝涂鸦日记本（4 页真实动态重绘 Canvas + 翻页动画 + 蜡笔）
  const bookGroup = new THREE.Group();
  bookGroup.position.set(0.88, TABLE_Y + 0.025, 0.28);
  bookGroup.rotation.y = -0.34;
  teaTableGroup.add(bookGroup);

  const bookCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.028, 0.38)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    roughness: 0.65,
  })));
  bookGroup.add(bookCover);

  // 动态涂鸦画布（每次互动真实切换画页内容）
  const sketchCanvas = document.createElement('canvas');
  sketchCanvas.width = 512;
  sketchCanvas.height = 320;
  const sketchCtx = sketchCanvas.getContext('2d');
  const sketchTex = tracker.tex(new THREE.CanvasTexture(sketchCanvas));
  if ('SRGBColorSpace' in THREE) sketchTex.colorSpace = THREE.SRGBColorSpace;

  function drawAlicePage(pageIdx) {
    const c = sketchCtx;
    const w = 512, h = 320;
    c.fillStyle = '#fffdf4';
    c.fillRect(0, 0, w, h);
    // 书页中缝阴影与红蓝作业横线
    const crease = c.createLinearGradient(w * 0.46, 0, w * 0.54, 0);
    crease.addColorStop(0, 'rgba(120,85,50,0)');
    crease.addColorStop(0.5, 'rgba(120,85,50,0.28)');
    crease.addColorStop(1, 'rgba(120,85,50,0)');
    c.fillStyle = crease;
    c.fillRect(w * 0.46, 0, w * 0.08, h);
    c.strokeStyle = 'rgba(147,197,253,0.35)';
    c.lineWidth = 2;
    for (let y = 52; y < h - 24; y += 28) {
      c.beginPath(); c.moveTo(20, y); c.lineTo(w - 20, y); c.stroke();
    }
    c.fillStyle = '#db2777';
    c.font = 'bold 24px "Microsoft YaHei", sans-serif';
    c.textAlign = 'center';
    if (pageIdx === 0) {
      c.fillText('★ 三姐妹喝红茶 ★', 128, 42);
      c.fillText('草莓司康 NO.1!', 384, 42);
      // 三个歪歪扭扭的小人头像
      [68, 128, 188].forEach((x, i) => {
        c.fillStyle = i === 1 ? '#bae6fd' : i === 0 ? '#fde047' : '#fda4af';
        c.beginPath(); c.arc(x, 140, 26, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#334155'; c.lineWidth = 3; c.stroke();
        c.fillStyle = '#1e293b';
        c.fillRect(x - 10, 134, 5, 5); c.fillRect(x + 6, 134, 5, 5);
      });
      // 右页超大红茶杯
      c.fillStyle = '#f59e0b';
      c.beginPath(); c.arc(384, 185, 56, 0, Math.PI); c.fill();
      c.strokeStyle = '#92400e'; c.lineWidth = 5; c.stroke();
    } else if (pageIdx === 1) {
      c.fillText('雪人希尔维亚！', 128, 42);
      c.fillText('冰冰凉凉姐姐', 384, 42);
      c.fillStyle = '#e0f2fe';
      c.beginPath(); c.arc(128, 215, 52, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(128, 132, 36, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#38bdf8'; c.lineWidth = 4; c.stroke();
      c.fillStyle = '#2563eb';
      c.fillRect(102, 92, 52, 12);
      // 右页大雪花
      c.strokeStyle = '#60a5fa'; c.lineWidth = 6;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        c.beginPath(); c.moveTo(384, 175); c.lineTo(384 + Math.cos(a) * 68, 175 + Math.sin(a) * 68); c.stroke();
      }
    } else if (pageIdx === 2) {
      c.fillText('秘密：偷吃计划', 128, 42);
      c.fillText('糟糕！被抓包啦！', 384, 42);
      // 堆成山的司康
      for (let i = 0; i < 5; i++) {
        c.fillStyle = '#d97706';
        c.beginPath(); c.ellipse(80 + i * 26, 220 - (i % 3) * 32, 24, 14, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#e11d48';
        c.beginPath(); c.arc(80 + i * 26, 206 - (i % 3) * 32, 8, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = '#ef4444';
      c.font = 'bold 74px Georgia, serif';
      c.fillText('?!', 384, 200);
    } else {
      c.fillText('玫瑰花园大冒险', 128, 42);
      c.fillText('金闪闪大竖琴♪', 384, 42);
      // 涂鸦太阳与玫瑰
      c.fillStyle = '#facc15';
      c.beginPath(); c.arc(76, 108, 28, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#e11d48';
      c.beginPath(); c.arc(146, 195, 34, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#16a34a'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(146, 229); c.lineTo(146, 286); c.stroke();
      c.strokeStyle = '#eab308'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(336, 260); c.lineTo(336, 98); c.quadraticCurveTo(430, 128, 426, 260); c.closePath(); c.stroke();
    }
    sketchTex.needsUpdate = true;
  }
  drawAlicePage(0);

  const bookPageMat = tracker.mat(new THREE.MeshStandardMaterial({ map: sketchTex, roughness: 0.78 }));
  const bookPages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.51, 0.022, 0.34)), bookPageMat);
  bookPages.position.y = 0.022;
  bookGroup.add(bookPages);

  // 翻页动画用独立活动书页
  const flipPivot = new THREE.Group();
  flipPivot.position.set(0, 0.036, 0);
  const flipLeaf = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.24, 0.33)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfffef5,
    roughness: 0.72,
    side: THREE.DoubleSide,
  })));
  flipLeaf.rotation.x = -Math.PI * 0.5;
  flipLeaf.position.x = 0.12;
  flipPivot.add(flipLeaf);
  flipPivot.visible = false;
  bookGroup.add(flipPivot);

  // 蝴蝶结书签 + 五支彩色蜡笔散落在日记旁
  const ribbonMark = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.01, 0.44)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfb7185 })));
  ribbonMark.position.set(0.02, 0.036, 0.04);
  bookGroup.add(ribbonMark);

  [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e, 0xc084fc].forEach((cc, i) => {
    const crayon = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: cc, roughness: 0.6 }))
    );
    crayon.rotation.z = Math.PI * 0.5;
    crayon.rotation.y = 0.35 + i * 0.42;
    crayon.position.set(0.32 + (i % 2) * 0.08, 0.018, -0.14 + i * 0.068);
    bookGroup.add(crayon);
  });

  // 5. 右侧艺术演奏角 (X = 8.8, Z = -3.2) — 贵族鎏金踏板竖琴 + 家族玫瑰纹章挂毯 + 古董书柜 + 留声机
  // (5a) 贵族书架 (X = 6.3, Z = -4.78)
  const parlorShelf = H.createBookshelf(tracker, { width: 2.15, height: 4.15, depth: 0.62 });
  parlorShelf.position.set(6.3, 0, -4.78);
  group.add(parlorShelf);
  // 书架顶部黄铜地球仪与装饰瓷罐
  const miniGlobe = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.22, 14, 12)), M.velvetBlue);
  miniGlobe.position.set(5.92, 4.5, -4.72);
  const miniGlobeRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.27, 0.022, 8, 20)), M.gold);
  miniGlobeRing.position.copy(miniGlobe.position);
  miniGlobeRing.rotation.z = 0.4;
  group.add(miniGlobe, miniGlobeRing);

  // (5b) 维斯特利亚家族玫瑰纹章挂毯（自定义 512×640 CanvasTexture，tracker.tex 托管）
  const { tex: tapestryTex } = makeCanvasTex(512, 640, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1e325c');
    bg.addColorStop(0.55, '#2b1c36');
    bg.addColorStop(1, '#5d192a');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 锦织金边与菱格底纹
    c.strokeStyle = 'rgba(232,199,118,0.22)';
    c.lineWidth = 2;
    for (let y = 40; y < h - 40; y += 44) {
      for (let x = 40; x < w - 40; x += 44) {
        c.beginPath();
        c.moveTo(x, y - 16); c.lineTo(x + 16, y); c.lineTo(x, y + 16); c.lineTo(x - 16, y);
        c.closePath(); c.stroke();
      }
    }
    c.strokeStyle = '#e8c776';
    c.lineWidth = 14;
    c.strokeRect(18, 18, w - 36, h - 36);
    c.lineWidth = 4;
    c.strokeRect(36, 36, w - 72, h - 72);

    // 中心徽章盾牌
    const cx = w * 0.5, cy = h * 0.48;
    c.fillStyle = '#0f2042';
    c.beginPath();
    c.moveTo(cx - 118, cy - 115);
    c.lineTo(cx + 118, cy - 115);
    c.lineTo(cx + 118, cy + 16);
    c.quadraticCurveTo(cx + 108, cy + 115, cx, cy + 156);
    c.quadraticCurveTo(cx - 108, cy + 115, cx - 118, cy + 16);
    c.closePath();
    c.fill();
    c.strokeStyle = '#f2d388';
    c.lineWidth = 10;
    c.stroke();

    // 盾面冰晶星辉与绯红白双生玫瑰
    c.strokeStyle = '#7dd3fc';
    c.lineWidth = 6;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      c.beginPath();
      c.moveTo(cx, cy - 14);
      c.lineTo(cx + Math.cos(a) * 86, cy - 14 + Math.sin(a) * 86);
      c.stroke();
    }
    // 绯红玫瑰主徽
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      c.fillStyle = p % 2 === 0 ? '#e11d48' : '#fda4af';
      c.beginPath();
      c.arc(cx + Math.cos(a) * 28, cy - 14 + Math.sin(a) * 28, 24, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = '#fff1f2';
    c.beginPath(); c.arc(cx, cy - 14, 18, 0, Math.PI * 2); c.fill();

    // 顶冠金星与底端家族铭文缎带
    c.fillStyle = '#f5d07a';
    c.beginPath();
    c.moveTo(cx - 58, cy - 142); c.lineTo(cx - 38, cy - 188); c.lineTo(cx - 14, cy - 156);
    c.lineTo(cx, cy - 202); c.lineTo(cx + 14, cy - 156); c.lineTo(cx + 38, cy - 188);
    c.lineTo(cx + 58, cy - 142); c.closePath(); c.fill();

    c.fillStyle = '#e8c776';
    c.fillRect(cx - 140, h - 108, 280, 42);
    c.fillStyle = '#241510';
    c.font = 'bold 24px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('HOUSE OF VESTERIA', cx, h - 87);
  });

  const tapestryGroup = new THREE.Group();
  tapestryGroup.position.set(9.1, 4.45, BACK_Z + 0.14);
  const tapMat = tracker.mat(new THREE.MeshStandardMaterial({ map: tapestryTex, roughness: 0.86 }));
  const tapCloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.45, 3.05)), tapMat);
  const tapRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.045, 2.9, 10)), M.gold);
  tapRod.rotation.z = Math.PI * 0.5;
  tapRod.position.set(0, 1.56, 0.04);
  const tapFringe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.45, 0.14, 0.03)), M.gold);
  tapFringe.position.set(0, -1.58, 0.02);
  tapestryGroup.add(tapCloth, tapRod, tapFringe);
  group.add(tapestryGroup);

  // (5c) 贵族鎏金踏板竖琴 (X = 8.8, Z = -3.2) — 雕花金柱、弧形琴颈、16 根发光动态琴弦、琴凳与乐谱架
  const harpGroup = new THREE.Group();
  harpGroup.position.set(8.8, 0, -3.2);
  harpGroup.rotation.y = -0.38;
  group.add(harpGroup);

  // 竖琴雕花底座与 7 枚黄铜踏板
  const harpBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.54, 0.22, 10)), M.gold);
  harpBase.position.set(0, 0.11, 0);
  harpGroup.add(harpBase);
  for (let p = 0; p < 7; p++) {
    const a = -0.9 + (p / 6) * 1.8;
    const ped = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.03, 0.16)), M.brass);
    ped.position.set(Math.sin(a) * 0.48, 0.05, Math.cos(a) * 0.48);
    ped.rotation.y = a;
    harpGroup.add(ped);
  }
  // 竖琴前方鎏金凹槽立柱 + 顶冠天使卷草花饰
  const harpPillar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.078, 0.095, 2.65, 14)), M.gold);
  harpPillar.position.set(0.46, 1.48, 0);
  harpPillar.castShadow = true;
  const harpCrown = new THREE.Mesh(tracker.geo(new THREE.TorusKnotGeometry(0.14, 0.038, 32, 8, 2, 3)), M.gold);
  harpCrown.position.set(0.46, 2.88, 0);
  harpGroup.add(harpPillar, harpCrown);

  // 竖琴倾斜共鸣音箱（奶油云杉木 + 金色花边）
  const soundboard = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.24, 2.25, 12)), M.creamWood);
  soundboard.position.set(-0.22, 1.18, 0);
  soundboard.rotation.z = -0.34;
  const sbTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 2.15, 0.18)), M.gold);
  sbTrim.position.set(-0.14, 1.18, 0);
  sbTrim.rotation.z = -0.34;
  harpGroup.add(soundboard, sbTrim);

  // S 形优美弧线鎏金琴颈（TubeGeometry 精准连结立柱顶与共鸣箱顶）
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.46, 2.74, 0),
    new THREE.Vector3(0.18, 2.52, 0),
    new THREE.Vector3(-0.16, 2.38, 0),
    new THREE.Vector3(-0.56, 2.12, 0),
  ]);
  const harpNeck = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(neckCurve, 24, 0.065, 10, false)), M.gold);
  harpGroup.add(harpNeck);

  // 16 根独立可控的泛微光琴弦（逐根波光闪耀 + 真实横向振幅震动！）
  const harpStrings = [];
  for (let i = 0; i < 16; i++) {
    const t = (i + 0.5) / 16;
    const topPt = neckCurve.getPoint(t * 0.92);
    const botX = 0.32 - t * 0.72;
    const botY = 0.34 + t * 1.48;
    const len = Math.max(0.45, topPt.y - botY);
    const strMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: i % 5 === 0 ? 0xfda4af : 0xfff7d6,
      emissive: 0xfcd34d,
      emissiveIntensity: 0.26,
      roughness: 0.2,
      metalness: 0.75,
    }));
    const strMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, len, 6)), strMat);
    const baseX = (topPt.x + botX) * 0.5;
    strMesh.position.set(baseX, botY + len * 0.5, 0);
    harpGroup.add(strMesh);
    harpStrings.push({ mesh: strMesh, mat: strMat, baseX, energy: 0 });
  }

  // 竖琴高背红绒琴凳与镂空金乐谱架
  const harpStool = new THREE.Group();
  harpStool.position.set(7.72, 0, -2.85);
  const hsSeat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.3, 0.14, 16)), M.velvetRed);
  hsSeat.position.y = 0.62;
  const hsStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.18, 0.58, 10)), M.gold);
  hsStem.position.y = 0.29;
  harpStool.add(hsSeat, hsStem);
  group.add(harpStool);

  const musicStand = new THREE.Group();
  musicStand.position.set(9.82, 0, -2.65);
  musicStand.rotation.y = -0.62;
  const msPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.04, 1.25, 8)), M.brass);
  msPole.position.y = 0.62;
  const msBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.06, 10)), M.brass);
  msBase.position.y = 0.03;
  const { tex: scoreTex } = makeCanvasTex(256, 192, (c, w, h) => {
    c.fillStyle = '#fffdf0'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#334155'; c.lineWidth = 1.5;
    for (let st = 0; st < 3; st++) {
      for (let l = 0; l < 5; l++) {
        const y = 26 + st * 54 + l * 7;
        c.beginPath(); c.moveTo(18, y); c.lineTo(w - 18, y); c.stroke();
      }
      for (let n = 0; n < 7; n++) {
        c.fillStyle = '#1e293b';
        c.beginPath();
        c.ellipse(36 + n * 29, 36 + st * 54 + ((n * 7 + st * 3) % 18) - 8, 5, 3.5, -0.3, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
  const msDesk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.44, 0.04)), M.gold);
  msDesk.position.set(0, 1.32, 0);
  msDesk.rotation.x = -0.38;
  const msSheet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.54, 0.38)), tracker.mat(new THREE.MeshStandardMaterial({ map: scoreTex, roughness: 0.7 })));
  msSheet.position.set(0, 1.33, 0.028);
  msSheet.rotation.x = -0.38;
  musicStand.add(msPole, msBase, msDesk, msSheet);
  group.add(musicStand);

  const harpLight = new THREE.PointLight(0xffe194, 1.5, 9.5, 1.7);
  harpLight.position.set(8.8, 3.55, -2.35);
  group.add(harpLight);

  // (5d) 角落复古黄铜大喇叭留声机 (X = 11.4, Z = -3.8)
  const gramGroup = new THREE.Group();
  gramGroup.position.set(11.4, 0, -3.8);
  gramGroup.rotation.y = -0.58;
  group.add(gramGroup);

  const gramCab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 1.02, 0.86)), M.mahogany);
  gramCab.position.y = 0.51;
  gramCab.castShadow = true;
  const gramCabTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.94, 0.08, 0.94)), M.gold);
  gramCabTop.position.y = 1.04;
  const gramBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.24, 0.64)), M.walnut);
  gramBox.position.y = 1.2;
  gramGroup.add(gramCab, gramCabTop, gramBox);

  // 黑胶唱片纹理（带细腻声纹环与绯红金心标签）
  const { tex: vinylTex } = makeCanvasTex(256, 256, (c, w, h) => {
    const cx = w * 0.5, cy = h * 0.5;
    c.fillStyle = '#111318';
    c.beginPath(); c.arc(cx, cy, 124, 0, Math.PI * 2); c.fill();
    for (let r = 46; r < 118; r += 6) {
      c.strokeStyle = r % 12 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)';
      c.lineWidth = 1.5;
      c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke();
    }
    c.fillStyle = '#9f1239';
    c.beginPath(); c.arc(cx, cy, 38, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#f2d388'; c.lineWidth = 4; c.stroke();
    c.fillStyle = '#111827';
    c.beginPath(); c.arc(cx, cy, 6, 0, Math.PI * 2); c.fill();
  });
  const vinylDisc = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.018, 28)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: vinylTex, roughness: 0.24, metalness: 0.38 }))
  );
  vinylDisc.position.y = 1.34;
  gramGroup.add(vinylDisc);

  // 黄铜手摇曲柄与唱臂
  const crankPivot = new THREE.Group();
  crankPivot.position.set(0.34, 1.18, 0);
  const crankArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.03, 0.03)), M.brass);
  crankArm.position.x = 0.06;
  const crankKnob = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.09, 8)), M.mahogany);
  crankKnob.rotation.z = Math.PI * 0.5;
  crankKnob.position.set(0.14, 0.06, 0);
  crankPivot.add(crankArm, crankKnob);
  gramGroup.add(crankPivot);

  const toneArm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.018, 0.34, 8)), M.brass);
  toneArm.rotation.z = Math.PI * 0.44;
  toneArm.position.set(-0.1, 1.44, -0.14);
  gramGroup.add(toneArm);

  // 真实旋转曲面 (LatheGeometry) 复古黄铜大喇叭花口
  const hornPivot = new THREE.Group();
  hornPivot.position.set(-0.22, 1.54, -0.2);
  const hornPts = [
    new THREE.Vector2(0.035, 0.0),
    new THREE.Vector2(0.055, 0.22),
    new THREE.Vector2(0.11, 0.45),
    new THREE.Vector2(0.24, 0.68),
    new THREE.Vector2(0.42, 0.84),
  ];
  const hornMesh = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(hornPts, 20)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe8bd5d, roughness: 0.22, metalness: 0.9, side: THREE.DoubleSide }))
  );
  hornMesh.rotation.set(0.95, 0, -0.45);
  hornPivot.add(hornMesh);
  gramGroup.add(hornPivot);

  // 留声机吐出的 4 枚立体暖金音波扩散环
  const soundRings = [];
  for (let i = 0; i < 4; i++) {
    const rMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const rMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.18, 0.24, 24)), rMat);
    rMesh.position.set(11.05, 1.98, -3.22);
    rMesh.rotation.y = -0.58;
    group.add(rMesh);
    soundRings.push({ mesh: rMesh, mat: rMat, phase: i * 0.25 });
  }

  // 6. 墙面四盏鎏金郁金香玻璃壁灯 + 室内辅助暖光补光
  const sconceGlows = [];
  const sconceCoords = [
    [-11.3, 4.1, BACK_Z + 0.22, 0],
    [-3.45, 4.1, BACK_Z + 0.22, 0],
    [3.45, 4.1, BACK_Z + 0.22, 0],
    [11.4, 4.1, BACK_Z + 0.22, 0],
  ];
  sconceCoords.forEach(([sx, sy, sz]) => {
    const sc = new THREE.Group();
    sc.position.set(sx, sy, sz);
    const backplate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.1, 0.34, 10)), M.gold);
    const bulbMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffcf78,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    }));
    const shade = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.24, 10, 1, true)), bulbMat);
    shade.position.set(0, 0.18, 0.18);
    shade.rotation.x = Math.PI;
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd584,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.18, 0.2);
    halo.scale.set(1.25, 1.25, 1);
    sc.add(backplate, shade, halo);
    group.add(sc);
    sconceGlows.push({ bulbMat, haloMat });
  });

  // 东西角落高脚雪瓷盆景绿植（增添生机与构图收边）
  [[-13.8, -4.1], [13.9, -4.1]].forEach(([px, pz]) => {
    const pot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.22, 0.56, 12)), M.porcelain);
    pot.position.set(px, 0.28, pz);
    const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.03, 8, 16)), M.gold);
    potRim.rotation.x = Math.PI * 0.5;
    potRim.position.set(px, 0.56, pz);
    group.add(pot, potRim);
    for (let b = 0; b < 7; b++) {
      const a = (b / 7) * Math.PI * 2;
      const leaf = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.18, 0.95, 5)), hedgeMat);
      leaf.position.set(px + Math.cos(a) * 0.24, 0.92 + (b % 2) * 0.14, pz + Math.sin(a) * 0.24);
      leaf.rotation.set(Math.sin(a) * 0.48, a, -Math.cos(a) * 0.48);
      group.add(leaf);
    }
  });

  // 暖阳室内主漫反射补光（随昼夜平滑调节色温）
  const parlorFillLight = new THREE.PointLight(0xffe7b8, 1.45, 22, 1.5);
  parlorFillLight.position.set(0.5, 4.6, 1.6);
  group.add(parlorFillLight);

  // ===========================================================================
  // 阶段三：高质量化 (Polish) — 三道丁达尔斜阳体积光 + 四套动态 3D 粒子系统
  // ===========================================================================

  // 1. 三道横扫茶几与地毯的斜阳丁达尔体积光束
  const sunShafts = [];
  [-1.95, 0.0, 1.95].forEach((sx, idx) => {
    const shaft = H.createVolumetricShaft(tracker, {
      topR: 0.72,
      botR: 1.92,
      height: 11.4,
      color: 0xffe8ba,
      opacity: 0.24,
    });
    shaft.mesh.position.set(sx + 0.65, 2.75, -1.65);
    shaft.mesh.rotation.set(0.62, 0, -0.22 + idx * 0.03);
    group.add(shaft.mesh);
    sunShafts.push(shaft);
  });

  // 2. 粒子系统 ①：斜阳暖金悬浮微尘 (140 粒)
  const dustCount = 140;
  const dustPos = new Float32Array(dustCount * 3);
  const dustMeta = [];
  for (let i = 0; i < dustCount; i++) {
    const bx = (Math.random() - 0.5) * 16.5;
    const by = 0.55 + Math.random() * 5.2;
    const bz = -4.2 + Math.random() * 6.2;
    dustPos[i * 3] = bx;
    dustPos[i * 3 + 1] = by;
    dustPos[i * 3 + 2] = bz;
    dustMeta.push({ bx, by, bz, sp: 0.35 + Math.random() * 0.65, ph: Math.random() * Math.PI * 2 });
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff0c8,
    size: 0.16,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  // 3. 粒子系统 ②：三姐妹红茶袅袅热气卷流 (26 缕半透明热气精灵) + 甜香暖金微粒 (22 粒)
  const { tex: steamTex } = makeCanvasTex(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(64, 64, 4, 64, 64, 58);
    g.addColorStop(0, 'rgba(255,252,244,0.85)');
    g.addColorStop(0.45, 'rgba(255,244,225,0.36)');
    g.addColorStop(1, 'rgba(255,240,210,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const steamSprites = [];
  const steamOrigins = [
    [1.92, TABLE_Y + 0.34, -0.21], // 茶壶嘴
    [2.28, TABLE_Y + 0.14, -0.09], // 茶杯 1
    [2.00, TABLE_Y + 0.14, 0.15],  // 茶杯 2
    [1.68, TABLE_Y + 0.14, 0.13],  // 茶杯 3
  ];
  for (let i = 0; i < 26; i++) {
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: steamTex,
      color: 0xfff8eb,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    const orig = steamOrigins[i % steamOrigins.length];
    group.add(sp);
    steamSprites.push({
      sp, mat: spMat,
      ox: orig[0], oy: orig[1], oz: orig[2],
      life: Math.random(),
      speed: 0.24 + Math.random() * 0.18,
      drift: (Math.random() - 0.5) * 0.24,
      ph: Math.random() * Math.PI * 2,
    });
  }

  // 甜香暖金微粒 (22 粒，倾倒红茶时绽放升腾于茶几与点心塔上方)
  const teaAromaSparks = [];
  for (let i = 0; i < 22; i++) {
    const am = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: i % 3 === 0 ? 0xfda4af : 0xfde68a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(am);
    group.add(sp);
    teaAromaSparks.push({
      sp, mat: am,
      ang: (i / 22) * Math.PI * 2,
      rad: 0.22 + Math.random() * 0.78,
      life: Math.random(),
      speed: 0.26 + Math.random() * 0.22,
    });
  }

  // 4. 粒子系统 ③：壁炉上升金红火星粒子 (56 颗对象池，拨旺炉火时瞬间爆发)
  const emberCount = 56;
  const emberPool = [];
  for (let i = 0; i < emberCount; i++) {
    const emMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.leafSprite('ember'),
      color: 0xffb347,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(emMat);
    group.add(sp);
    emberPool.push({
      sp, mat: emMat,
      x: -5.4, y: 0.5, z: -4.5,
      vx: 0, vy: 0, vz: 0,
      life: Math.random(),
      maxLife: 1.2 + Math.random() * 1.4,
      burst: false,
    });
  }
  function respawnEmber(e, isBurst = false) {
    e.x = -5.4 + (Math.random() - 0.5) * 1.05;
    e.y = 0.42 + Math.random() * 0.42;
    e.z = -4.58 + (Math.random() - 0.5) * 0.36;
    e.vx = (Math.random() - 0.5) * (isBurst ? 2.4 : 0.42);
    e.vy = (isBurst ? 2.0 : 0.72) + Math.random() * (isBurst ? 2.4 : 0.78);
    e.vz = isBurst ? (0.45 + Math.random() * 1.85) : (Math.random() * 0.28);
    e.life = 0;
    e.maxLife = isBurst ? (1.1 + Math.random() * 1.3) : (1.4 + Math.random() * 1.5);
    e.burst = isBurst;
  }
  emberPool.forEach((e, idx) => respawnEmber(e, false));

  // 5. 粒子系统 ④：竖琴 3D 发光音符 (♪ ♫) 与金色星尘旋涡 + 涂鸦粉蓝星芒
  const { tex: noteTex } = makeCanvasTex(128, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const rg = c.createRadialGradient(64, 64, 4, 64, 64, 56);
    rg.addColorStop(0, 'rgba(255,248,200,0.92)');
    rg.addColorStop(0.5, 'rgba(250,204,21,0.38)');
    rg.addColorStop(1, 'rgba(250,204,21,0)');
    c.fillStyle = rg;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fffef0';
    c.font = 'bold 72px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('♫', 64, 66);
  });

  const harpNotes = [];
  for (let i = 0; i < 18; i++) {
    const nm = tracker.mat(new THREE.SpriteMaterial({
      map: i % 3 === 0 ? worldTex.glowDisc() : noteTex,
      color: i % 2 === 0 ? 0xfef08a : 0xbae6fd,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(nm);
    sp.position.set(8.8, 1.5, -3.2);
    group.add(sp);
    harpNotes.push({
      sp, mat: nm,
      active: false,
      age: 0,
      maxAge: 2.6 + Math.random() * 1.2,
      angle: (i / 18) * Math.PI * 2,
      rad: 0.48 + Math.random() * 0.85,
      speedY: 0.85 + Math.random() * 0.6,
      spin: 1.5 + Math.random() * 1.1,
    });
  }

  // 涂鸦本翻页时的童趣粉蓝星芒（14 颗）
  const doodleSparks = [];
  for (let i = 0; i < 14; i++) {
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: i % 2 === 0 ? 0xf9a8d4 : 0x7dd3fc,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    group.add(sp);
    doodleSparks.push({ sp, mat: sm, active: false, age: 0, vx: 0, vy: 0, vz: 0 });
  }

  // ===========================================================================
  // 阶段四：创意化 (Innovate) — 5 个权威出口 + 5 个深度 3D 微交互 + NPC 爱丽丝
  // ===========================================================================

  // 1. 权威出口精确零重叠布局（H.buildPortalsFromMeta）
  const portalPack = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    {
      hallway: { x: -13.4, z: 1.2, spawnX: -11.4, spawnZ: 1.2, radius: 1.7, color: 0x93c5fd },
      nursery: { x: -13.4, z: -1.4, spawnX: -11.4, spawnZ: -1.2, radius: 1.7, color: 0xfde68a },
      ownroom: { x: -9.2, z: -2.1, spawnX: -9.2, spawnZ: -0.6, radius: 1.7, color: 0x7dd3fc },
      garden: { x: 0.0, z: -2.2, spawnX: 0.0, spawnZ: -0.4, radius: 1.85, color: 0x6ee7b7 },
      dining: { x: 13.4, z: 0.2, spawnX: 11.4, spawnZ: 0.4, radius: 1.8, color: 0xf59e0b },
    },
    SCENE_META.walkBounds
  );
  portalPack.spawns.default = [0.0, 0.85];

  // 2. 交互状态机
  let teaPourTimer = 0;
  let teaBlendIdx = 0;
  let teaSteamBoost = 0;
  let harpWaveTimer = 0;
  let harpPieceIdx = 0;
  let hearthBoost = 0;
  let alicePageIdx = 0;
  let pageFlipTimer = 0;
  let gramState = 0; // 0: 静止, 1: 午后圆舞曲, 2: 玫瑰小夜曲
  let gramWindTimer = 0;

  const teaBlends = [
    '倾注【伯爵佛手柑红茶】——琥珀茶汤泛起细密涟漪，柑橘清香与刚出炉的草莓司康暖香交融满室。',
    '倾注【雪瓷玫瑰蜜桃茶】——暖金热气袅袅升腾，碧翠丝姐姐笑说这正是午后最惬意的甜香。',
    '倾注【肉桂苹果暖茶】——绵密热雾漫过骨瓷茶杯，爱丽丝已经悄悄把盘子往自己那边挪了两寸！',
  ];
  const harpPieces = [
    '指尖轻扫鎏金竖琴，奏响《雪瓷圆舞曲》——十六根琴弦次第泛起金白流光，金色音符在阳光里盘旋飞舞！',
    '拨响柔和琶音《清晨玫瑰小夜曲》——清澈如冰泉的乐声荡开，窗外花廊似乎也随之轻轻摇曳。',
    '轻弹《三姐妹午后摇篮曲》——温暖星尘绕梁不散，整个起居室笼罩在如梦似幻的鎏金乐章之中。',
  ];
  const aliceDiaryLogs = [
    '翻开爱丽丝涂鸦本 第 1 页《三姐妹喝红茶》：歪歪扭扭画着三个头顶蝴蝶结的小人，旁边用大红蜡笔标着“司康第一名！”',
    '翻开爱丽丝涂鸦本 第 2 页《雪人希尔维亚》：画着一只戴着冰蓝缎带的圆滚滚冷面雪人，批注写着“姐姐认真看书时就像这样！”。',
    '翻开爱丽丝涂鸦本 第 3 页《偷吃大作战》：一座比人还高的草莓司康山，角落里画着被碧翠丝抓包后冒汗的小爱丽丝“?! ”。',
    '翻开爱丽丝涂鸦本 第 4 页《玫瑰花园与大竖琴》：太阳公公笑得占了半页纸，写着“长大以后要每天和两位姐姐一起喝下午茶！”。',
  ];

  const interMarkers = [];
  function addInterMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false });
    m.group.position.set(x, 0, z);
    group.add(m.group);
    interMarkers.push(m);
  }

  // 五大深度微交互定义
  const interactables = [
    {
      id: 'afternoon_tea',
      label: '三姐妹红茶品茗台',
      prompt: '按 [E] 倾注伯爵红茶 · 品味三姐妹午后茶歇',
      x: 1.8,
      z: 0.9,
      radius: 1.85,
      onInteract(api) {
        teaPourTimer = 2.85;
        teaSteamBoost = 1.0;
        const msg = teaBlends[teaBlendIdx % teaBlends.length];
        teaBlendIdx++;
        api.playSfx('water');
        scheduleLater(() => api.playSfx('chime'), 340);
        api.triggerAtmospherePulse({ color: 0xfcd34d, intensity: 4.8, x: 2.15, y: 2.2, z: -0.2 });
        api.notify(msg, 4200);
      },
    },
    {
      id: 'royal_harp',
      label: '贵族竖琴演奏角',
      prompt: '按 [E] 拨动鎏金竖琴 · 奏响午后金色琶音',
      x: 8.6,
      z: -1.3,
      radius: 1.9,
      onInteract(api) {
        harpWaveTimer = 3.2;
        harpStrings.forEach((s, i) => {
          scheduleLater(() => { s.energy = 1.0; }, i * 42);
        });
        harpNotes.forEach((n, i) => {
          n.active = true;
          n.age = -(i * 0.09);
          n.angle = (i / harpNotes.length) * Math.PI * 2;
        });
        // 空灵阶梯琶音音效
        api.playSfx('chime');
        scheduleLater(() => api.playSfx('magic'), 170);
        scheduleLater(() => api.playSfx('crystal'), 380);
        api.triggerAtmospherePulse({ color: 0xfde68a, intensity: 5.4, x: 8.8, y: 3.1, z: -2.6 });
        api.notify(harpPieces[harpPieceIdx % harpPieces.length], 4400);
        harpPieceIdx++;
      },
    },
    {
      id: 'hearth_stoke',
      label: '拨旺雪瓷壁炉薪火',
      prompt: '按 [E] 拨旺雪瓷壁炉薪火',
      x: -5.4,
      z: -1.6,
      radius: 1.9,
      onInteract(api) {
        fireplace.stoke(2.1);
        hearthBoost = 1.0;
        for (let i = 0; i < 42; i++) {
          respawnEmber(emberPool[i], true);
        }
        api.playSfx('fire');
        api.triggerAtmospherePulse({ color: 0xff8c38, intensity: 5.6, x: -5.4, y: 1.8, z: -3.2 });
        api.notify('拨旺了雪瓷壁炉的桦木薪火！橘红火舌骤然窜起，数十颗金红火星飞舞升腾，融融暖意漫过整张地毯。', 4000);
      },
    },
    {
      id: 'alice_sketchbook',
      label: '查阅妹妹爱丽丝的涂鸦日记',
      prompt: '按 [E] 翻阅爱丽丝留在茶几上的涂鸦日记',
      x: 3.9,
      z: 1.4,
      radius: 1.65,
      onInteract(api) {
        alicePageIdx = (alicePageIdx + 1) % 4;
        pageFlipTimer = 0.68;
        drawAlicePage(alicePageIdx);
        doodleSparks.forEach((s) => {
          s.active = true;
          s.age = 0;
          s.sp.position.set(3.48 + (Math.random() - 0.5) * 0.4, TABLE_Y + 0.14, -0.05 + (Math.random() - 0.5) * 0.25);
          s.vx = (Math.random() - 0.5) * 0.9;
          s.vy = 0.75 + Math.random() * 0.75;
          s.vz = (Math.random() - 0.5) * 0.8;
        });
        api.playSfx('paper');
        api.triggerAtmospherePulse({ color: 0xf9a8d4, intensity: 3.8, x: 3.5, y: 1.8, z: 0.2 });
        api.notify(aliceDiaryLogs[alicePageIdx], 4400);
      },
    },
    {
      id: 'gramophone',
      label: '摇响角落黄铜留声机',
      prompt: '按 [E] 摇响复古黄铜留声机 · 切换午后圆舞曲',
      x: 11.2,
      z: -1.6,
      radius: 1.85,
      onInteract(api) {
        gramState = (gramState + 1) % 3;
        gramWindTimer = 1.1;
        if (gramState === 1) {
          api.playSfx('bell');
          scheduleLater(() => api.playSfx('chime'), 220);
          api.triggerAtmospherePulse({ color: 0xf59e0b, intensity: 4.5, x: 11.2, y: 2.3, z: -3.2 });
          api.notify('黄铜大喇叭震颤着流淌出轻快的《公爵府午后圆舞曲》，黑胶唱片缓缓旋转，暖金音波在空气里荡漾！', 4200);
        } else if (gramState === 2) {
          api.playSfx('chime');
          scheduleLater(() => api.playSfx('bell'), 200);
          api.triggerAtmospherePulse({ color: 0xfbbf24, intensity: 4.8, x: 11.2, y: 2.3, z: -3.2 });
          api.notify('切换唱片为《雪瓷玫瑰小夜曲》——优雅的大提琴与钢琴旋律为起居室镀上一层慵懒琥珀光泽。', 4200);
        } else {
          api.playSfx('wood');
          api.notify('轻轻抬起黄铜唱针，留声机缓缓停转，起居室重归壁炉劈啪与茶香流转的静谧午后。', 3600);
        }
      },
    },
  ];

  // 为全部 5 个微交互配置地面微光标记
  addInterMarker(1.8, 0.9, 0xfcd34d);
  addInterMarker(8.6, -1.3, 0xfde68a);
  addInterMarker(-5.4, -1.6, 0xfb923c);
  addInterMarker(3.9, 1.4, 0xf9a8d4);
  addInterMarker(11.2, -1.6, 0xf59e0b);

  // 3. NPC 彩蛋：小妹爱丽丝
  const npcs = [
    {
      spriteId: 'alice',
      name: '爱丽丝（小妹）',
      x: 5.4,
      z: -0.2,
      facing: -1,
      height: 2.15,
      greeting: '姐姐快坐下！厨房刚烤好的草莓司康还热着呢——绝对不要偷看我画在茶几上的涂鸦本哦！',
    },
  ];

  // ===========================================================================
  // 每帧实时更新：昼夜天气联动、粒子物理、家具机关与全套互动动画
  // ===========================================================================
  const tmpColor = new THREE.Color();

  function update(dt, elapsed, env) {
    const cDt = Math.min(dt, 0.08);
    const sunF = env.sunFactor || 0;
    const duskF = env.duskFactor || 0;
    const nightF = env.nightFactor || 0;
    const flash = env.lightningFlash || 0;
    const fogD = env.fogDensity || 0;
    const wind = env.windStrength || 0.22;

    // 1. 出口标记与交互标记呼吸旋转
    for (const m of portalPack.markers) m.update(elapsed);
    for (const m of interMarkers) m.update(elapsed);

    // 2. 窗外远景天空 Shader、花园树木、蕾丝窗帘随风摇曳
    gardenSkyMat.uniforms.uTime.value = elapsed;
    gardenSkyMat.uniforms.uSun.value = sunF;
    gardenSkyMat.uniforms.uDusk.value = duskF;
    gardenSkyMat.uniforms.uNight.value = nightF;
    gardenSkyMat.uniforms.uFog.value = fogD;
    gardenSkyMat.uniforms.uFlash.value = flash;
    for (const t of gardenTrees) t.update(elapsed, env);
    for (const c of swayCurtains) {
      c.obj.rotation.z = Math.sin(elapsed * (1.2 + wind * 1.4) + c.side) * (0.014 + wind * 0.028);
    }

    // 3. 落地窗玻璃与三道丁达尔体积光色温实时随昼夜/闪电切换
    const shaftCol = duskF > 0.42 ? 0xffb370 : nightF > 0.45 ? 0x9ec5ff : 0xffeec6;
    const shaftBaseOp = (0.14 + sunF * 0.14 + duskF * 0.16 + nightF * 0.1 + flash * 0.34) * (1 - fogD * 0.35);
    sunShafts.forEach((sh, i) => {
      sh.setState(shaftCol, shaftBaseOp * (i === 1 ? 1.08 : 0.92), elapsed + i * 0.7);
    });
    frenchGlassMat.emissive.setHex(flash > 0.15 ? 0xdbeafe : shaftCol);
    frenchGlassMat.emissiveIntensity = 0.16 + sunF * 0.22 + duskF * 0.26 + nightF * 0.14 + flash * 1.25;

    // 4. 室内灯光、吊灯、壁灯、门楣暖光随昼夜与留声机华尔兹韵律联动
    const nightWarmBoost = 1.0 + duskF * 0.32 + nightF * 0.58;
    const waltzPulse = gramState > 0 ? 1.0 + 0.08 * Math.sin(elapsed * (gramState === 1 ? 3.8 : 2.5)) : 1.0;
    chandelier.setBoost(nightWarmBoost * waltzPulse);
    chandelier.update(elapsed);

    sconceGlows.forEach((sc, idx) => {
      const fl = 0.93 + 0.07 * Math.sin(elapsed * 7.8 + idx * 1.7);
      sc.bulbMat.emissiveIntensity = (0.85 + duskF * 0.8 + nightF * 1.25) * fl;
      sc.haloMat.opacity = Math.min(0.88, (0.28 + duskF * 0.26 + nightF * 0.42) * fl);
    });

    doorHallway.fanMat.emissiveIntensity = 0.52 + nightF * 0.55;
    doorNursery.fanMat.emissiveIntensity = 0.58 + duskF * 0.3 + nightF * 0.5;
    doorDining.fanMat.emissiveIntensity = 0.62 + duskF * 0.4 + nightF * 0.55;

    tmpColor.setHex(duskF > 0.4 ? 0xffcfa0 : nightF > 0.45 ? 0xffd79e : 0xfff0d4);
    parlorFillLight.color.copy(tmpColor);
    parlorFillLight.intensity = 1.35 + sunF * 0.35 + duskF * 0.25 + hearthBoost * 1.15 + flash * 1.4;

    // 5. 壁炉跳动火舌、座钟指针运转、烛台火苗与火星粒子物理
    fireplace.update(elapsed);
    hearthBoost = Math.max(0, hearthBoost - cDt * 0.52);
    clockHandM.rotation.z = -elapsed * 0.22;
    clockHandH.rotation.z = -elapsed * 0.02 - 0.9;
    mantelFlames.forEach((fl, i) => {
      fl.scale.set(
        0.92 + 0.14 * Math.sin(elapsed * 11.2 + i * 2.1),
        0.86 + 0.28 * Math.sin(elapsed * 13.8 + i * 1.5),
        0.92 + 0.14 * Math.cos(elapsed * 10.4 + i)
      );
    });

    for (let i = 0; i < emberPool.length; i++) {
      const e = emberPool[i];
      e.life += cDt;
      if (e.life >= e.maxLife) {
        respawnEmber(e, hearthBoost > 0.35 && i < 28);
      }
      const p = e.life / e.maxLife;
      e.x += (e.vx + Math.sin(elapsed * 5.2 + i) * 0.24) * cDt;
      e.y += e.vy * cDt;
      e.z += e.vz * cDt;
      e.vy *= 1 - cDt * 0.45;
      e.sp.position.set(e.x, e.y, e.z);
      const sc = (e.burst ? 0.26 : 0.14) * (1 - p * 0.65);
      e.sp.scale.set(sc, sc, 1);
      e.mat.opacity = Math.sin(p * Math.PI) * (e.burst ? 0.95 : 0.62);
    }

    // 6. 阳光浮尘粒子轻柔漂浮
    const dArr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      const dm = dustMeta[i];
      dArr[i * 3] = dm.bx + Math.sin(elapsed * 0.42 * dm.sp + dm.ph) * 0.55;
      dArr[i * 3 + 1] = dm.by + Math.cos(elapsed * 0.35 * dm.sp + dm.ph) * 0.35;
      dArr[i * 3 + 2] = dm.bz + Math.sin(elapsed * 0.28 * dm.sp - dm.ph) * 0.42;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustMat.color.setHex(nightF > 0.45 ? 0xbae6fd : duskF > 0.42 ? 0xffcca0 : 0xfff2cc);
    dustMat.opacity = 0.36 + sunF * 0.32 + duskF * 0.28 + nightF * 0.16;

    // 7. 创意亮点 ①：三姐妹红茶品茗台 — 茶壶优雅倾倒微动、茶汤波纹与持续热气卷流
    if (teaPourTimer > 0) {
      teaPourTimer = Math.max(0, teaPourTimer - cDt);
      const prog = 1 - teaPourTimer / 2.85;
      const lift = Math.sin(Math.min(1, prog) * Math.PI);
      teapotPivot.position.set(lift * 0.12, lift * 0.28, lift * 0.04);
      teapotPivot.rotation.z = -lift * 0.56;
      const pouring = prog > 0.22 && prog < 0.78 ? Math.sin(((prog - 0.22) / 0.56) * Math.PI) : 0;
      teaStreamMat.opacity = pouring * 0.85;
      teaStream.scale.set(0.85 + 0.25 * Math.sin(elapsed * 22), 0.9 + pouring * 0.2, 1);
    } else {
      teapotPivot.position.set(0, 0, 0);
      teapotPivot.rotation.z = 0;
      teaStreamMat.opacity = 0;
    }
    teaSteamBoost = Math.max(0, teaSteamBoost - cDt * 0.16);
    teaLiquidMat.uniforms.uTime.value = elapsed;
    teaLiquidMat.uniforms.uRipple.value = 0.15 + teaSteamBoost * 0.95;
    teaGlowHaloMat.opacity = (0.18 + teaSteamBoost * 0.48) * (0.9 + 0.1 * Math.sin(elapsed * 4.2));
    teaLight.intensity = 1.25 + nightF * 0.65 + teaSteamBoost * 1.95;

    for (let i = 0; i < steamSprites.length; i++) {
      const st = steamSprites[i];
      st.life += cDt * st.speed * (1.0 + teaSteamBoost * 0.95);
      if (st.life > 1) st.life -= 1;
      const p = st.life;
      const rise = (0.85 + teaSteamBoost * 0.72) * p;
      st.sp.position.set(
        st.ox + Math.sin(elapsed * 1.8 + st.ph + p * 4.0) * (0.08 + p * 0.18) + st.drift * p,
        st.oy + rise,
        st.oz + Math.cos(elapsed * 1.4 + st.ph) * 0.06
      );
      const sz = (0.22 + p * 0.48) * (0.85 + teaSteamBoost * 0.55);
      st.sp.scale.set(sz, sz * 1.15, 1);
      st.mat.opacity = Math.sin(p * Math.PI) * (0.18 + teaSteamBoost * 0.38);
    }
    for (let i = 0; i < teaAromaSparks.length; i++) {
      const a = teaAromaSparks[i];
      a.life += cDt * a.speed * (0.7 + teaSteamBoost * 1.15);
      if (a.life > 1) a.life -= 1;
      const p = a.life;
      const th = a.ang + elapsed * 0.65;
      a.sp.position.set(
        2.15 + Math.cos(th) * a.rad * (0.75 + p * 0.55),
        TABLE_Y + 0.18 + p * (0.78 + teaSteamBoost * 0.85),
        -0.18 + Math.sin(th) * a.rad * 0.65
      );
      const sc = (0.09 + 0.08 * Math.sin(elapsed * 6.0 + i)) * (0.75 + teaSteamBoost * 0.9);
      a.sp.scale.set(sc, sc, 1);
      a.mat.opacity = Math.sin(p * Math.PI) * (0.12 + teaSteamBoost * 0.78);
    }

    // 8. 创意亮点 ②：贵族竖琴琴弦波光震动 + 螺旋 3D 发光音符与星尘旋涡
    if (harpWaveTimer > 0) harpWaveTimer = Math.max(0, harpWaveTimer - cDt);
    harpStrings.forEach((s, i) => {
      s.energy = Math.max(0, s.energy - cDt * 0.62);
      const vib = Math.sin(elapsed * (38 + i * 2.2)) * 0.022 * s.energy;
      s.mesh.position.x = s.baseX + vib;
      s.mat.emissiveIntensity = 0.24 + s.energy * 2.4 + 0.08 * Math.sin(elapsed * 2.4 + i * 0.5);
    });
    harpLight.intensity = 1.35 + nightF * 0.7 + (harpWaveTimer > 0 ? 2.1 * Math.min(1, harpWaveTimer) : 0);

    for (let i = 0; i < harpNotes.length; i++) {
      const n = harpNotes[i];
      if (!n.active) continue;
      n.age += cDt;
      if (n.age < 0) {
        n.mat.opacity = 0;
        continue;
      }
      if (n.age >= n.maxAge) {
        n.active = false;
        n.mat.opacity = 0;
        continue;
      }
      const p = n.age / n.maxAge;
      const ang = n.angle + n.age * n.spin;
      const r = n.rad * (0.65 + p * 0.85);
      n.sp.position.set(8.8 + Math.cos(ang) * r, 0.95 + n.age * n.speedY, -3.2 + Math.sin(ang) * r);
      const sc = (0.34 + 0.24 * Math.sin(p * Math.PI)) * (i % 3 === 0 ? 0.85 : 1.15);
      n.sp.scale.set(sc, sc, 1);
      n.mat.opacity = Math.sin(p * Math.PI) * 0.94;
    }

    // 9. 爱丽丝涂鸦本翻页与粉蓝星芒动效
    if (pageFlipTimer > 0) {
      pageFlipTimer = Math.max(0, pageFlipTimer - cDt);
      flipPivot.visible = true;
      const fp = 1 - pageFlipTimer / 0.68;
      flipPivot.rotation.z = fp * Math.PI;
    } else {
      flipPivot.visible = false;
    }
    for (let i = 0; i < doodleSparks.length; i++) {
      const ds = doodleSparks[i];
      if (!ds.active) continue;
      ds.age += cDt;
      if (ds.age > 1.25) {
        ds.active = false;
        ds.mat.opacity = 0;
        continue;
      }
      const p = ds.age / 1.25;
      ds.sp.position.x += ds.vx * cDt;
      ds.sp.position.y += ds.vy * cDt;
      ds.sp.position.z += ds.vz * cDt;
      ds.vy -= cDt * 0.65;
      const sc = 0.22 * (1 - p * 0.5);
      ds.sp.scale.set(sc, sc, 1);
      ds.mat.opacity = Math.sin(p * Math.PI) * 0.9;
    }

    // 10. 复古黄铜留声机黑胶旋转、喇叭律动与温暖音波扩散光环
    if (gramWindTimer > 0) {
      gramWindTimer = Math.max(0, gramWindTimer - cDt);
      crankPivot.rotation.x += cDt * 11.5;
    }
    if (gramState > 0) {
      const rpm = gramState === 1 ? 3.4 : 2.3;
      vinylDisc.rotation.y -= cDt * rpm;
      hornPivot.scale.setScalar(1.0 + 0.032 * Math.sin(elapsed * (gramState === 1 ? 14 : 9)));
      soundRings.forEach((sr) => {
        sr.phase = (sr.phase + cDt * (gramState === 1 ? 0.58 : 0.42)) % 1;
        const p = sr.phase;
        sr.mesh.position.set(11.05 - p * 0.95, 1.98 + p * 0.62, -3.22 + p * 0.72);
        sr.mesh.scale.setScalar(0.55 + p * 2.1);
        sr.mat.color.setHex(gramState === 1 ? 0xfde68a : 0xfdba74);
        sr.mat.opacity = Math.sin(p * Math.PI) * 0.62;
      });
    } else {
      hornPivot.scale.setScalar(1.0);
      soundRings.forEach((sr) => { sr.mat.opacity = 0; });
    }
  }

  function dispose() {
    for (const id of pendingTimers) clearTimeout(id);
    pendingTimers.clear();
    tracker.dispose();
  }

  return {
    group,
    portals: portalPack.portals,
    spawns: portalPack.spawns,
    interactables,
    npcs,
    update,
    dispose,
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["parlor"] = { SCENE_META: SCENE_META, buildScene: buildScene };
})(window);
