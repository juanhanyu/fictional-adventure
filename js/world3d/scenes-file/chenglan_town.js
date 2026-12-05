(function(global){
'use strict';
/**
 * chenglan_town.js
 * 【区域 8 · 澄岚镇与北境旅途】澄岚镇 · 草叶船溪街
 * 卷三第二章《草叶船》全新补建 Ultra-Detailed HD-2D 3D 名场景
 *
 * 5 阶段只增不减打磨：
 *   Pass 1 · 精制：清溪水道、古朴木拱桥、北街半木石民居群、五大门户地标与远山天际线
 *   Pass 2 · 再精细化：鹅卵石河床、芦苇菖蒲、自绘招牌匾额与公告栏、桥头灯柱、晒架与酒桶
 *   Pass 3 · 高质量化：暮色暖冷对比光源、丁达尔斜光、溪面灯影 Shader、炊烟微粒与全天候动态
 *   Pass 4 · 创意化：放流发光草叶小船、樟木老井辘轳打水、热气肉饼烟火摊、古樟祈福牌与桥灯点亮
 *   Pass 5 · 检查：零共享纹理误销毁、完整 tracker 回收、无顶层 DOM 依赖、语法严格校验（含 1920×1080 视觉精修与 V3 细节升级：大樟木古树、全部溪边垂柳与霁馆竹叶全面替换为多层交叉 Alpha 镂空手绘碎叶卡片簇并补齐分叉枝干、前景溪水增补自定义 GLSL 柔和横向波光高光层、溪岸直绿棍升级为柔和多叶手绘岸草丛；抬高肉饼摊篷檐与挂牌彻底消除第一行字穿模、外移双前景柳树露出老井与清溪、常驻3只柔光草叶船、纸灯笼收敛Bloom呈暖杏透纸质感）
 */

const SCENE_META = Object.freeze({
  id: 'chenglan_town',
  name: '澄岚镇 · 草叶船溪街',
  subtitle: '清溪木桥、漂流草叶小船、肉饼烟火摊与樟木古檐',
  region: 'journey',
  squad: 8,
  isInterior: false,
  defaultTime: 'dusk',
  defaultWeather: 'clear',
  leafType: 'maple',
  walkBounds: { minX: -20, maxX: 20, minZ: -2.5, maxZ: 2.8 },
  camera: { height: 6.5, dist: 16.8, fov: 39, lookY: 1.5, minX: -14.5, maxX: 14.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['清溪木桥放流发光草叶小船', '樟木老井辘轳打水与热气肉饼烟火摊'],
});

function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();

  // 通用辅助：克隆共享纹理并注册至 tracker（严格遵守纹理所有权铁律）
  function cloneTex(baseTex, rx = 1, ry = 1) {
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 通用辅助：自建程序化 CanvasTexture 并注册至 tracker
  function makeCanvasTex(w, h, drawFn, { srgb = true } = {}) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    drawFn(cv.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if (srgb && 'SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 通用辅助：绘制中式/边陲木质匾额与店招
  function makePlaqueTex({
    title,
    sub = '',
    bg = '#3b2416',
    frame = '#d4a656',
    ink = '#fff7e0',
    badge = null,
    w = 512,
    h = 192,
  }) {
    return makeCanvasTex(w, h, (c, cw, ch) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, cw, ch);
      // 木纹细丝
      for (let y = 0; y < ch; y += 6) {
        c.fillStyle = y % 12 === 0 ? 'rgba(255,235,200,0.04)' : 'rgba(12,6,2,0.09)';
        c.fillRect(0, y, cw, 3);
      }
      c.strokeStyle = frame;
      c.lineWidth = 10;
      c.strokeRect(10, 10, cw - 20, ch - 20);
      c.lineWidth = 3;
      c.strokeRect(22, 22, cw - 44, ch - 44);
      // 角钉装饰
      c.fillStyle = frame;
      [[30, 30], [cw - 30, 30], [30, ch - 30], [cw - 30, ch - 30]].forEach(([px, py]) => {
        c.beginPath();
        c.arc(px, py, 5, 0, Math.PI * 2);
        c.fill();
      });
      if (badge === 'axes') {
        // 冒险者公会交叉双斧纹章
        const cx = 74;
        const cy = ch * 0.5;
        c.save();
        c.strokeStyle = '#f5d07a';
        c.fillStyle = '#cbd5e1';
        c.lineWidth = 6;
        [-0.65, 0.65].forEach((ang) => {
          c.save();
          c.translate(cx, cy);
          c.rotate(ang);
          c.beginPath();
          c.moveTo(0, -36);
          c.lineTo(0, 36);
          c.stroke();
          c.beginPath();
          c.arc(10, -18, 16, -Math.PI * 0.45, Math.PI * 0.45);
          c.lineTo(2, -18);
          c.closePath();
          c.fill();
          c.restore();
        });
        c.restore();
      } else if (badge === 'bamboo') {
        // 霁馆素雅竹枝纹
        c.strokeStyle = '#7dd3fc';
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(58, ch - 32);
        c.lineTo(66, 36);
        c.stroke();
        c.fillStyle = '#bae6fd';
        [[70, 74, 0.4], [52, 92, -0.5], [72, 114, 0.35]].forEach(([bx, by, rot]) => {
          c.save();
          c.translate(bx, by);
          c.rotate(rot);
          c.beginPath();
          c.ellipse(0, 0, 14, 4, 0, 0, Math.PI * 2);
          c.fill();
          c.restore();
        });
      }
      c.fillStyle = ink;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const tx = badge ? cw * 0.56 : cw * 0.5;
      c.font = `bold ${sub ? 48 : 62}px "STKaiti", "KaiTi", "SimSun", Georgia, serif`;
      c.fillText(title, tx, sub ? ch * 0.41 : ch * 0.52);
      if (sub) {
        c.fillStyle = '#fde68a';
        c.font = 'bold 26px "Microsoft YaHei", sans-serif';
        c.fillText(sub, tx, ch * 0.74);
      }
    });
  }

  // 确定性伪随机（保证每次进入场景布景精致一致）
  let rngSeed = 80421;
  const rnd = () => {
    rngSeed = (rngSeed * 16807) % 2147483647;
    return (rngSeed - 1) / 2147483646;
  };

  // 动态对象收集器
  const animWindows = [];
  const animCurtains = [];
  const animWillows = [];
  const animTrees = [];
  const animLamps = [];
  const animLanterns = [];
  const animShafts = [];
  const markers = [];

  // =========================================================================
  // PASS 1 · 精制（Architecture & Spatial Composition）
  // 地形、青石板溪街、澄岚清溪、古朴木拱桥、北排边陲民居群、五大门户地标、远山林海
  // =========================================================================

  // 1.1 宽阔草坡基底（防相机左右移动穿帮，覆盖 x: -48..48, z: -42..26）
  const baseGroundMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b5338,
    roughness: 0.94,
    metalness: 0.02,
  }));
  const baseGround = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(98, 70)), baseGroundMat);
  baseGround.rotation.x = -Math.PI * 0.5;
  baseGround.position.set(0, -0.05, -8);
  baseGround.receiveShadow = true;
  root.add(baseGround);

  // 1.2 青石板主街（平坦可行走区 z: -3.2..3.1，延伸至镇外两端）
  const cobbleSrc = worldTex.wetCobble();
  const streetMap = cloneTex(cobbleSrc.map, 16, 2.2);
  const streetRough = cloneTex(cobbleSrc.roughnessMap, 16, 2.2);
  const streetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb9c2cc,
    map: streetMap,
    roughnessMap: streetRough,
    roughness: 0.78,
    metalness: 0.05,
  }));
  const mainStreet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58, 0.12, 6.4)), streetMat);
  mainStreet.position.set(0, -0.05, -0.05);
  mainStreet.receiveShadow = true;
  root.add(mainStreet);

  // 石砌路缘与溪岸块石驳墙
  const warmStoneTex = cloneTex(worldTex.stoneWall('warm'), 14, 1);
  const stoneBankMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb8aa98,
    map: warmStoneTex,
    roughness: 0.86,
  }));
  const curbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa4b2,
    roughness: 0.82,
  }));

  // 街道北侧石路缘
  const northCurb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(56, 0.16, 0.34)), curbMat);
  northCurb.position.set(0, 0.04, -3.25);
  root.add(northCurb);

  // 溪北岸块石驳墙（左右两段，中间留出木桥头与放船石埠开口）
  const northBankL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.5, 1.15, 0.55)), stoneBankMat);
  northBankL.position.set(-20.0, -0.45, 3.12);
  northBankL.receiveShadow = true;
  const northBankR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.5, 1.15, 0.55)), stoneBankMat);
  northBankR.position.set(20.9, -0.45, 3.12);
  northBankR.receiveShadow = true;
  root.add(northBankL, northBankR);

  // 溪岸压顶石条
  const capL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.6, 0.14, 0.68)), curbMat);
  capL.position.set(-20.0, 0.12, 3.12);
  const capR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.6, 0.14, 0.68)), curbMat);
  capR.position.set(20.9, 0.12, 3.12);
  root.add(capL, capR);

  // 亲水洗衣石埠（放流草叶小船台阶，x: 1.5..3.7，三级青石踏步直抵水面）
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.2, 0.24, 0.55)), curbMat);
    step.position.set(2.55, -0.06 - s * 0.2, 3.15 + s * 0.42);
    step.receiveShadow = true;
    root.add(step);
  }
  const landingSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.3, 0.2, 0.72)), curbMat);
  landingSlab.position.set(2.55, -0.5, 4.38);
  root.add(landingSlab);

  // 溪南岸块石护坡与青草堤岸（前景层，丰富 HD-2D 纵深）
  const southBank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(78, 1.1, 0.6)), stoneBankMat);
  southBank.position.set(0, -0.46, 9.5);
  const southGrass = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(82, 0.4, 7.5)), baseGroundMat);
  southGrass.position.set(0, -0.1, 13.4);
  southGrass.receiveShadow = true;
  root.add(southBank, southGrass);

  // 1.3 贯穿澄岚镇的活水清溪（澄岚溪）
  const bedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x16323a,
    roughness: 0.96,
  }));
  const creekBed = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(80, 7.2)), bedMat);
  creekBed.rotation.x = -Math.PI * 0.5;
  creekBed.position.set(0, -0.96, 6.3);
  root.add(creekBed);

  const water = H.createWaterPlane(tracker, {
    width: 80,
    depth: 6.7,
    shallowColor: 0x2dd4bf,
    deepColor: 0x0f4c5c,
    moonPath: true,
  });
  water.mesh.position.set(0, -0.42, 6.3);
  root.add(water.mesh);

  // 1.4 横跨清溪的古朴木拱桥（位于 x: 0.0，南北向跨过清溪）
  const bridge = H.createArchedBridge(tracker, {
    length: 7.4,
    width: 2.9,
    archHeight: 1.05,
    style: 'timber',
  });
  bridge.rotation.y = Math.PI * 0.5;
  bridge.position.set(0.0, -0.06, 6.25);
  root.add(bridge);

  // 为木桥补齐连续弧形木扶手与桥头迎宾踏石
  const darkTimberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x432b1c,
    roughness: 0.78,
  }));
  [-1.34, 1.34].forEach((rx) => {
    for (let i = 0; i < 10; i++) {
      const t0 = i / 10;
      const t1 = (i + 1) / 10;
      const z0 = 6.25 + (t0 - 0.5) * 7.2;
      const z1 = 6.25 + (t1 - 0.5) * 7.2;
      const y0 = -0.06 + Math.sin(t0 * Math.PI) * 1.05 + 0.88;
      const y1 = -0.06 + Math.sin(t1 * Math.PI) * 1.05 + 0.88;
      const segLen = Math.hypot(z1 - z0, y1 - y0);
      const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.1, segLen + 0.04)), darkTimberMat);
      rail.position.set(rx, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
      rail.rotation.x = -Math.atan2(y1 - y0, z1 - z0);
      root.add(rail);
    }
  });
  const bridgeApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2, 0.14, 0.9)), curbMat);
  bridgeApron.position.set(0, 0.01, 2.72);
  root.add(bridgeApron);

  // 1.5 公共建筑材质（半木石民居通用）
  const halfTimberTex = cloneTex(worldTex.halfTimberWall('#e6dec8', '#3e291d'), 2, 1.2);
  const halfTimberMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: halfTimberTex,
    roughness: 0.84,
  }));
  const guildStoneTex = cloneTex(worldTex.stoneWall('warm'), 2.4, 1.4);
  const guildStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: guildStoneTex,
    color: 0xc8bba7,
    roughness: 0.85,
  }));
  const slateTex = cloneTex(worldTex.slateRoof('#2c3e50'), 3, 2);
  const roofMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: slateTex,
    roughness: 0.72,
    metalness: 0.08,
  }));
  const roofMatWarm = tracker.mat(new THREE.MeshStandardMaterial({
    map: slateTex,
    color: 0x4b5563,
    roughness: 0.74,
  }));
  const warmWoodTex = cloneTex(worldTex.woodPlanks('warm').map, 2, 1);
  const warmWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: warmWoodTex,
    roughness: 0.76,
  }));
  const darkWoodTex = cloneTex(worldTex.woodPlanks('dark').map, 2, 1);
  const darkWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: darkWoodTex,
    roughness: 0.78,
  }));
  const plasterCreamMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6decb,
    roughness: 0.88,
  }));

  // 辅助函数：挂装暖色木格窗并注册昼夜亮度动画
  function addWarmWindow(parent, x, y, z, w = 1.15, h = 1.35, rotY = 0) {
    const winTex = worldTex.windowPanes(true); // 共享纹理，绝不入 tracker.tex
    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      map: winTex,
      emissiveMap: winTex,
      emissive: new THREE.Color(0xffb85c),
      emissiveIntensity: 1.05,
      roughness: 0.25,
    }));
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    grp.rotation.y = rotY;
    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(w, h)), mat);
    const frame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.12)), darkTimberMat);
    frame.position.z = -0.07;
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.34, 0.12, 0.26)), darkTimberMat);
    sill.position.set(0, -h * 0.5 - 0.08, 0.06);
    grp.add(frame, pane, sill);
    parent.add(grp);
    animWindows.push({ mat, phase: x * 0.7 + y });
    return grp;
  }

  // 辅助函数：双坡屋顶
  function buildGableRoof(width, depth, height, mat = roofMat) {
    const rg = new THREE.Group();
    const slopeLen = Math.hypot(depth * 0.5 + 0.45, height);
    const angle = Math.atan2(height, depth * 0.5 + 0.45);
    const pGeo = tracker.geo(new THREE.BoxGeometry(width + 0.85, 0.18, slopeLen));
    const frontSlope = new THREE.Mesh(pGeo, mat);
    frontSlope.position.set(0, height * 0.5, (depth * 0.5 + 0.45) * 0.5);
    frontSlope.rotation.x = angle;
    frontSlope.castShadow = true;
    const backSlope = new THREE.Mesh(pGeo, mat);
    backSlope.position.set(0, height * 0.5, -(depth * 0.5 + 0.45) * 0.5);
    backSlope.rotation.x = -angle;
    const ridge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.95, 0.24, 0.26)), darkTimberMat);
    ridge.position.set(0, height + 0.04, 0);
    // 两侧山墙三角填充
    const triShape = new THREE.Shape();
    triShape.moveTo(-depth * 0.5, 0);
    triShape.lineTo(depth * 0.5, 0);
    triShape.lineTo(0, height);
    triShape.closePath();
    const triGeo = tracker.geo(new THREE.ShapeGeometry(triShape));
    [-width * 0.49, width * 0.49].forEach((gx) => {
      const gable = new THREE.Mesh(triGeo, plasterCreamMat);
      gable.position.set(gx, 0, 0);
      gable.rotation.y = gx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      rg.add(gable);
    });
    rg.add(frontSlope, backSlope, ridge);
    return rg;
  }

  // 1.6 澄岚镇口木石界牌坊（左出口 road: x: -18.8, z: 0.4 对应地标）
  const townGate = new THREE.Group();
  townGate.position.set(-19.4, 0, 0.25);
  townGate.rotation.y = Math.PI * 0.5; // 面向东西官道
  [-2.1, 2.1].forEach((px) => {
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.85, 0.76)), guildStoneMat);
    plinth.position.set(px, 0.42, 0);
    const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.2, 0.24, 5.1, 10)), darkTimberMat);
    col.position.set(px, 2.95, 0);
    col.castShadow = true;
    const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 1.1, 0.16)), darkTimberMat);
    brace.position.set(px > 0 ? px - 0.42 : px + 0.42, 4.1, 0);
    brace.rotation.z = px > 0 ? 0.58 : -0.58;
    townGate.add(plinth, col, brace);
  });
  const gateBeamMain = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 0.36, 0.38)), darkTimberMat);
  gateBeamMain.position.set(0, 4.75, 0);
  const gateBeamTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.1, 0.26, 0.34)), darkTimberMat);
  gateBeamTop.position.set(0, 5.45, 0);
  const gateRoof = buildGableRoof(6.2, 1.55, 1.05, roofMat);
  gateRoof.position.set(0, 5.55, 0);
  // 「澄岚镇」匾额（双面可见）
  const townPlaqueTex = makePlaqueTex({
    title: '澄 岚 镇',
    bg: '#341f14',
    frame: '#e2b661',
    ink: '#fff7e0',
  });
  const townPlaqueMat = tracker.mat(new THREE.MeshStandardMaterial({ map: townPlaqueTex, roughness: 0.55 }));
  const townPlaqueBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.4, 0.88, 0.14)), darkTimberMat);
  townPlaqueBox.position.set(0, 5.05, 0.02);
  const townPlaqueFaceA = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.34, 0.82)), townPlaqueMat);
  townPlaqueFaceA.position.set(0, 5.05, 0.1);
  const townPlaqueFaceB = townPlaqueFaceA.clone();
  townPlaqueFaceB.position.z = -0.06;
  townPlaqueFaceB.rotation.y = Math.PI;
  townGate.add(gateBeamMain, gateBeamTop, gateRoof, townPlaqueBox, townPlaqueFaceA, townPlaqueFaceB);
  root.add(townGate);

  // 1.7 镇西边陲仓库民居（x: -16.8, z: -7.6，夯实左侧建筑天际线）
  const westHouse = new THREE.Group();
  westHouse.position.set(-17.0, 0, -7.4);
  const whBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.4, 4.4, 4.6)), halfTimberMat);
  whBody.position.y = 2.2;
  const whRoof = buildGableRoof(5.6, 4.8, 2.2, roofMatWarm);
  whRoof.position.y = 4.4;
  addWarmWindow(westHouse, -1.2, 2.7, 2.33, 1.0, 1.15);
  addWarmWindow(westHouse, 1.2, 2.7, 2.33, 1.0, 1.15);
  westHouse.add(whBody, whRoof);
  root.add(westHouse);

  // 1.8 澄岚杂货铺（x: -10.8, z: -6.2，靛蓝米白风动布帘、药草筐与木货箱）
  const grocery = new THREE.Group();
  grocery.position.set(-10.8, 0, -6.2);
  const grBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.2, 1.6, 4.8)), guildStoneMat);
  grBase.position.y = 0.8;
  const grUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.4, 3.2, 5.0)), halfTimberMat);
  grUpper.position.y = 3.2;
  grUpper.castShadow = true;
  const grRoof = buildGableRoof(6.6, 5.2, 2.45, roofMat);
  grRoof.position.y = 4.8;
  // 门廊挑檐与支柱
  const porchRoof = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.4, 0.16, 1.8)), roofMatWarm);
  porchRoof.position.set(0, 2.75, 3.15);
  porchRoof.rotation.x = 0.24;
  [-2.8, -0.9, 0.9, 2.8].forEach((px) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.1, 2.65, 8)), darkTimberMat);
    post.position.set(px, 1.32, 3.85);
    grocery.add(post);
  });
  // 店门与二层暖窗
  const grDoor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.45, 2.35, 0.14)), darkWoodMat);
  grDoor.position.set(0, 1.18, 2.42);
  addWarmWindow(grocery, -1.8, 3.65, 2.53, 1.15, 1.25);
  addWarmWindow(grocery, 1.8, 3.65, 2.53, 1.15, 1.25);
  addWarmWindow(grocery, -1.85, 1.45, 2.43, 1.05, 1.05);
  // 杂货铺木招牌
  const grSignTex = makePlaqueTex({
    title: '澄 岚 杂 货',
    sub: '药草 · 粗盐 · 旅途补给',
    bg: '#1e3a5f',
    frame: '#e2c275',
    ink: '#f8fafc',
  });
  const grSign = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(2.4, 0.85)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: grSignTex, roughness: 0.55 }))
  );
  grSign.position.set(0, 3.05, 3.92);
  // 门廊 5 片靛蓝与米白交替风动布帘
  const indigoCloth = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x26466d, roughness: 0.9, side: THREE.DoubleSide }));
  const creamCloth = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf1ead8, roughness: 0.9, side: THREE.DoubleSide }));
  for (let i = 0; i < 5; i++) {
    const piv = new THREE.Group();
    piv.position.set(-2.1 + i * 1.05, 2.58, 3.82);
    const cloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.86, 0.92)), i % 2 === 0 ? indigoCloth : creamCloth);
    cloth.position.y = -0.46;
    piv.add(cloth);
    grocery.add(piv);
    animCurtains.push({ group: piv, phase: i * 1.15 });
  }
  // 杂货铺前木箱与药草竹篮
  const herbGreenMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3f7d42, roughness: 0.88 }));
  const basketMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb68b54, roughness: 0.9 }));
  [-2.1, 2.0].forEach((bx, bi) => {
    const crate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.85, 0.68, 0.72)), warmWoodMat);
    crate.position.set(bx, 0.34, 3.15);
    const bsk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.28, 0.42, 10)), basketMat);
    bsk.position.set(bx + (bi === 0 ? 0.75 : -0.78), 0.21, 3.25);
    const herbs = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.32, 0)), herbGreenMat);
    herbs.position.set(bsk.position.x, 0.46, bsk.position.z);
    herbs.scale.set(1.1, 0.65, 1.1);
    grocery.add(crate, bsk, herbs);
  });
  grocery.add(grBase, grUpper, grRoof, porchRoof, grDoor, grSign);
  root.add(grocery);

  // 1.9 樟木村老井（x: -7.0, z: -3.6，圆石井圈、人字木架、可真实旋转木辘轳与升降木水桶）
  const wellGroup = new THREE.Group();
  wellGroup.position.set(-7.0, 0, -3.6);
  const wellBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.48, 1.62, 0.16, 12)), curbMat);
  wellBase.position.y = 0.08;
  const wellWall = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.95, 1.04, 1.02, 14, 1, true)), guildStoneMat);
  wellWall.position.y = 0.65;
  const wellRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.95, 0.14, 10, 18)), curbMat);
  wellRim.rotation.x = Math.PI * 0.5;
  wellRim.position.y = 1.15;
  const wellInterior = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.84, 16)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0b2230, roughness: 0.18, metalness: 0.45 }))
  );
  wellInterior.rotation.x = -Math.PI * 0.5;
  wellInterior.position.y = 0.26;
  // 人字樟木井架与遮雨小瓦棚
  [-0.96, 0.96].forEach((wx) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.1, 2.35, 8)), darkTimberMat);
    post.position.set(wx, 1.95, 0);
    post.castShadow = true;
    wellGroup.add(post);
  });
  const wellRoof = buildGableRoof(2.5, 1.75, 0.85, roofMat);
  wellRoof.position.set(0, 3.02, 0);
  // 可真实旋转的木辘轳卷筒与曲柄摇把
  const wellWindlass = new THREE.Group();
  wellWindlass.position.set(0, 2.32, 0);
  const drum = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.14, 1.78, 12)), warmWoodMat);
  drum.rotation.z = Math.PI * 0.5;
  const crankArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.42, 0.08)), darkTimberMat);
  crankArm.position.set(1.06, 0.18, 0);
  const crankHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.045, 0.28, 8)), warmWoodMat);
  crankHandle.rotation.z = Math.PI * 0.5;
  crankHandle.position.set(1.22, 0.36, 0);
  wellWindlass.add(drum, crankArm, crankHandle);
  // 垂直麻绳与升降木水桶
  const ropeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc8a97e, roughness: 0.95 }));
  const wellRope = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 1.0, 6)), ropeMat);
  wellRope.scale.y = 1.18;
  wellRope.position.set(0, 1.73, 0);
  const wellBucket = new THREE.Group();
  wellBucket.position.set(0, 0.92, 0);
  const bucketBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.19, 0.36, 10)), warmWoodMat);
  const bucketHoop = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.22, 0.018, 6, 14)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x262c36, metalness: 0.8, roughness: 0.4 }))
  );
  bucketHoop.rotation.x = Math.PI * 0.5;
  bucketHoop.position.y = 0.06;
  const bucketWaterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.35,
  }));
  const bucketWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.21, 12)), bucketWaterMat);
  bucketWater.rotation.x = -Math.PI * 0.5;
  bucketWater.position.y = 0.15;
  const bucketHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.016, 6, 12, Math.PI)), darkTimberMat);
  bucketHandle.position.y = 0.16;
  wellBucket.add(bucketBody, bucketHoop, bucketWater, bucketHandle);
  wellGroup.add(wellBase, wellWall, wellRim, wellInterior, wellRoof, wellWindlass, wellRope, wellBucket);
  root.add(wellGroup);

  // 1.10 澄岚冒险者公会门面楼（中央出口 chenglan_guild: x: -2.6, z: -2.1 对应地标）
  const guild = new THREE.Group();
  guild.position.set(-2.6, 0, -6.8);
  const gFloor1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.6, 3.4, 5.8)), guildStoneMat);
  gFloor1.position.y = 1.7;
  gFloor1.castShadow = true;
  gFloor1.receiveShadow = true;
  const gFloor2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.0, 3.3, 6.2)), halfTimberMat);
  gFloor2.position.y = 5.0;
  gFloor2.castShadow = true;
  const gRoof = buildGableRoof(9.3, 6.5, 3.0, roofMat);
  gRoof.position.y = 6.65;
  // 原木斜撑（托起挑出的二楼）
  [-3.8, -1.6, 1.6, 3.8].forEach((bx) => {
    const strut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 1.25, 0.24)), darkTimberMat);
    strut.position.set(bx, 3.05, 3.02);
    strut.rotation.x = -0.52;
    guild.add(strut);
  });
  // 石阶与双开橡木包铁大门
  const gStep1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2, 0.22, 1.15)), curbMat);
  gStep1.position.set(0, 0.11, 3.35);
  const gStep2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.7, 0.22, 0.72)), curbMat);
  gStep2.position.set(0, 0.33, 3.12);
  const gDoorFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.45, 3.05, 0.32)), darkTimberMat);
  gDoorFrame.position.set(0, 1.75, 2.9);
  const gDoorPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 2.72, 0.16)), darkWoodMat);
  gDoorPanel.position.set(0, 1.65, 3.02);
  // 公会双斧木牌匾
  const guildPlaqueTex = makePlaqueTex({
    title: '澄岚冒险者公会',
    sub: 'CHENGLAN GUILD',
    bg: '#342014',
    frame: '#eab308',
    ink: '#fef3c7',
    badge: 'axes',
    w: 640,
    h: 200,
  });
  const guildPlaque = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(3.5, 1.08)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: guildPlaqueTex, roughness: 0.48 }))
  );
  guildPlaque.position.set(0, 3.85, 3.15);
  const guildPlaqueBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.64, 1.2, 0.14)), darkTimberMat);
  guildPlaqueBack.position.set(0, 3.85, 3.06);
  // 公会暖窗阵列
  [-2.8, 0, 2.8].forEach((wx) => addWarmWindow(guild, wx, 5.25, 3.13, 1.35, 1.45));
  [-2.8, 2.8].forEach((wx) => addWarmWindow(guild, wx, 1.85, 2.93, 1.25, 1.35));
  // 门外羊皮纸委托布告栏
  const boardTex = makeCanvasTex(256, 192, (c, cw, ch) => {
    c.fillStyle = '#4e331f';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#2d1a0d';
    c.lineWidth = 10;
    c.strokeRect(5, 5, cw - 10, ch - 10);
    const notes = [
      [22, 22, 62, 70, '#fef3c7'], [98, 20, 56, 64, '#fde68a'], [168, 26, 62, 72, '#fffbeb'],
      [28, 104, 68, 66, '#fff7ed'], [114, 98, 60, 70, '#fef3c7'], [184, 110, 48, 56, '#fed7aa'],
    ];
    notes.forEach(([nx, ny, nw, nh, col]) => {
      c.fillStyle = col;
      c.fillRect(nx, ny, nw, nh);
      c.fillStyle = '#b91c1c';
      c.beginPath();
      c.arc(nx + nw * 0.5, ny + 8, 4, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#6b4c35';
      for (let li = 0; li < 4; li++) c.fillRect(nx + 8, ny + 18 + li * 11, nw - 16, 3);
    });
  });
  const boardMesh = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.55, 1.15, 0.12)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.78 }))
  );
  boardMesh.position.set(2.85, 1.55, 3.65);
  [-0.65, 0.65].forEach((px) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, 2.0, 0.1)), darkTimberMat);
    leg.position.set(2.85 + px, 1.0, 3.65);
    guild.add(leg);
  });
  // 公会石烟囱
  const gChimney = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 2.6, 0.95)), guildStoneMat);
  gChimney.position.set(-2.9, 8.2, -1.2);
  guild.add(gFloor1, gFloor2, gRoof, gStep1, gStep2, gDoorFrame, gDoorPanel, guildPlaqueBack, guildPlaque, boardMesh, gChimney);
  root.add(guild);

  // 1.11 热气肉饼小摊（x: 4.2, z: -4.4，抬高帆布篷檐与悬链木招牌，两行招牌字 100% 完整无穿模！）
  const pieStall = new THREE.Group();
  pieStall.position.set(4.2, 0, -4.4);
  // 四根加高木柱 + 抬高帆布斜顶（前缘最低 y ≈ 2.98，与招牌留出清朗空隙）
  [[-1.85, -1.05], [1.85, -1.05], [-1.85, 1.05], [1.85, 1.05]].forEach(([px, pz]) => {
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.09, 3.18, 8)), darkTimberMat);
    pole.position.set(px, 1.59, pz);
    pieStall.add(pole);
  });
  const awningTex = makeCanvasTex(256, 256, (c, cw, ch) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 === 0 ? '#9a3412' : '#f5ebd6';
      c.fillRect((i * cw) / 8, 0, cw / 8 + 1, ch);
    }
  });
  const awning = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(4.35, 0.1, 2.75)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.88 }))
  );
  awning.position.set(0, 3.24, 0.08);
  awning.rotation.x = 0.15;
  // 木案台 + 石砖烤炉
  const counter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.6, 1.02, 1.15)), warmWoodMat);
  counter.position.set(0, 0.51, 0.45);
  const brickOven = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.45, 1.08, 1.2)), guildStoneMat);
  brickOven.position.set(-0.78, 0.54, 0.42);
  // 炉膛炭火发光口
  const hearthMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xff922b,
    emissive: new THREE.Color(0xff5a1f),
    emissiveIntensity: 2.2,
    roughness: 0.4,
  }));
  const hearthGlow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.66, 0.42)), hearthMat);
  hearthGlow.position.set(-0.78, 0.44, 1.04);
  // 乌黑平底铁煎锅
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.42, metalness: 0.78 }));
  const griddle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.68, 0.64, 0.08, 18)), ironMat);
  griddle.position.set(-0.76, 1.12, 0.42);
  // 码得整整齐齐的 10 枚金黄酥脆肉饼（支持交互微跃！）
  const pieMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd98a2b,
    emissive: 0x6b3207,
    emissiveIntensity: 0.18,
    roughness: 0.62,
  }));
  const pieDiscs = [];
  for (let i = 0; i < 10; i++) {
    const isOnPan = i < 6;
    const pie = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.145, 0.155, 0.075, 12)), pieMat);
    let px;
    let py;
    let pz;
    if (isOnPan) {
      const a = (i / 6) * Math.PI * 2;
      px = -0.76 + Math.cos(a) * 0.34;
      py = 1.19;
      pz = 0.42 + Math.sin(a) * 0.34;
    } else {
      const k = i - 6;
      px = 0.52 + (k % 2) * 0.34;
      py = 1.07 + Math.floor(k / 2) * 0.08;
      pz = 0.46;
    }
    pie.position.set(px, py, pz);
    pieStall.add(pie);
    pieDiscs.push({ mesh: pie, baseY: py, idx: i });
  }
  // 调料陶罐与油纸包
  const jarMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.65 }));
  [1.25, 1.55].forEach((jx, idx) => {
    const jar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.11, 0.24, 10)), jarMat);
    jar.position.set(jx, 1.14, 0.35 + idx * 0.24);
    pieStall.add(jar);
  });
  // 「热气肉饼 · 外酥里嫩 · 五铜一个」手写木招牌（稳挂于篷檐前外下方 y=2.48, z=1.48，带木框与双挂链，绝不被篷檐切字！）
  const pieSignTex = makePlaqueTex({
    title: '热 气 肉 饼',
    sub: '外酥里嫩 · 五铜一个',
    bg: '#4b1f12',
    frame: '#f59e0b',
    ink: '#fef08a',
  });
  const pieSignBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.44, 0.86, 0.08)), darkTimberMat);
  pieSignBack.position.set(0.1, 2.48, 1.43);
  const pieSign = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(2.34, 0.78)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: pieSignTex, roughness: 0.56 }))
  );
  pieSign.position.set(0.1, 2.48, 1.48);
  [-0.86, 1.06].forEach((cx) => {
    const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 5)), ironMat);
    chain.position.set(cx, 2.96, 1.42);
    pieStall.add(chain);
  });
  const pieLight = new THREE.PointLight(0xff8c38, 2.6, 12, 1.6);
  pieLight.position.set(-0.6, 1.65, 1.15);
  pieStall.add(awning, counter, brickOven, hearthGlow, griddle, pieSignBack, pieSign, pieLight);
  root.add(pieStall);

  // 肉饼摊后方小暖屋（补足街景层次）
  const backBakery = new THREE.Group();
  backBakery.position.set(4.5, 0, -9.2);
  const bbBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 4.2, 4.4)), halfTimberMat);
  bbBody.position.y = 2.1;
  const bbRoof = buildGableRoof(5.8, 4.6, 2.2, roofMatWarm);
  bbRoof.position.y = 4.2;
  addWarmWindow(backBakery, -1.2, 2.9, 2.23, 1.0, 1.15);
  addWarmWindow(backBakery, 1.2, 2.9, 2.23, 1.0, 1.15);
  backBakery.add(bbBody, bbRoof);
  root.add(backBakery);

  // V3 精修：共享 HD-2D 多层交叉 Alpha 镂空手绘碎叶卡片材质与构簇器（共享纹理不入 tracker.tex）
  const oakLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.foliageCluster('oak'),
    color: 0xe6f8e0,
    transparent: true,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.02,
  }));
  const birchLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.foliageCluster('birch'),
    color: 0xf4fde4,
    transparent: true,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    roughness: 0.8,
    metalness: 0.02,
  }));
  const foliageCardGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
  function addFoliageCardCluster(parent, ox, oy, oz, cw, ch, mat, seedVal = 0, layers = 3) {
    const angles = layers === 2 ? [0, Math.PI * 0.42] : [0, Math.PI * 0.35, -Math.PI * 0.34];
    for (let k = 0; k < angles.length; k++) {
      const card = new THREE.Mesh(foliageCardGeo, mat);
      const j = (k - 1) * 0.09;
      card.position.set(ox + j * 0.7, oy + (k === 1 ? 0.08 : -0.05), oz - j * 0.6);
      const sc = k === 0 ? 1.0 : k === 1 ? 0.92 : 0.85;
      card.scale.set(cw * sc, ch * sc, 1);
      card.rotation.set(
        ((seedVal + k) % 2 === 0 ? 1 : -1) * 0.07,
        seedVal * 0.63 + angles[k],
        ((seedVal + k) % 3 - 1) * 0.06
      );
      parent.add(card);
    }
  }

  // 1.12 镇东古樟树广场（x: 9.8, z: -4.6，参天大樟树、盘曲树根、古朴分叉枝干、手绘碎叶冠、绕树红绳与 14 枚祈福木牌）
  const camphorSquare = new THREE.Group();
  camphorSquare.position.set(9.8, 0, -4.6);
  const treeRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.15, 0.24, 10, 24)), curbMat);
  treeRing.rotation.x = Math.PI * 0.5;
  treeRing.position.y = 0.22;
  const soilDisc = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(2.05, 20)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2d22, roughness: 0.96 }))
  );
  soilDisc.rotation.x = -Math.PI * 0.5;
  soilDisc.position.y = 0.24;
  // 粗壮古樟主干、盘曲树根与伸展苍劲主枝
  const camphorBark = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x453022, roughness: 0.92 }));
  const cTrunk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.62, 0.98, 4.9, 12)), camphorBark);
  cTrunk.position.y = 2.45;
  cTrunk.castShadow = true;
  for (let r = 0; r < 6; r++) {
    const a = (r / 6) * Math.PI * 2 + 0.3;
    const rootArm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.28, 1.85, 7)), camphorBark);
    rootArm.position.set(Math.cos(a) * 0.95, 0.45, Math.sin(a) * 0.95);
    rootArm.rotation.z = -Math.cos(a) * 1.12;
    rootArm.rotation.x = Math.sin(a) * 1.12;
    camphorSquare.add(rootArm);
  }
  // 绕树祈福红绳与垂穗
  const redRopeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.72 }));
  const shimenawa = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.84, 0.065, 8, 22)), redRopeMat);
  shimenawa.rotation.x = Math.PI * 0.5;
  shimenawa.position.y = 1.65;

  // 超大茂密多层交叉 Alpha 镂空手绘古樟树冠（oak 苍翠深叶 + birch 暖阳嫩叶 + 分叉枝骨，随风轻摇！）
  const camphorCanopy = new THREE.Group();
  camphorCanopy.position.y = 4.7;
  const camphorBoughs = [
    { pts: [[0, -0.5, 0], [-1.35, 0.55, 0.35], [-2.85, 1.15, 0.72]], r: 0.24 },
    { pts: [[0, -0.4, 0], [1.45, 0.62, -0.22], [2.95, 1.28, -0.45]], r: 0.24 },
    { pts: [[0, -0.3, 0], [-0.45, 0.85, -1.25], [-1.2, 1.75, -2.1]], r: 0.2 },
    { pts: [[0, -0.3, 0], [0.55, 0.78, 1.18], [1.45, 1.48, 1.85]], r: 0.2 },
    { pts: [[0, 0.0, 0], [0.12, 1.45, 0.08], [-0.25, 2.55, -0.15]], r: 0.22 },
    { pts: [[-1.35, 0.55, 0.35], [-2.15, 1.65, -0.42]], r: 0.14 },
    { pts: [[1.45, 0.62, -0.22], [2.25, 1.75, 0.68]], r: 0.14 },
  ];
  camphorBoughs.forEach((b) => {
    const curve = new THREE.CatmullRomCurve3(b.pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const bMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 10, b.r, 7, false)), camphorBark);
    bMesh.castShadow = true;
    camphorCanopy.add(bMesh);
  });

  // [ox, oy, oz, cw, ch, style]
  const crownClusters = [
    // 深绿樟荫内层与主翼（oak）
    [0.0, 1.65, 0.15, 4.9, 3.8, 'oak'],
    [-2.45, 1.05, 0.65, 4.15, 3.3, 'oak'],
    [2.52, 1.12, -0.48, 4.25, 3.35, 'oak'],
    [-1.45, 2.25, -1.05, 3.9, 3.15, 'oak'],
    [1.55, 2.18, 0.88, 3.95, 3.18, 'oak'],
    [0.12, 0.92, 1.85, 3.7, 2.95, 'oak'],
    [-2.65, 1.52, -1.25, 3.65, 2.95, 'oak'],
    [2.6, 1.58, 1.32, 3.6, 2.9, 'oak'],
    [-0.15, 1.25, -1.9, 3.85, 3.05, 'oak'],
    [-3.25, 0.78, -0.18, 3.15, 2.55, 'oak'],
    [3.28, 0.85, 0.25, 3.2, 2.6, 'oak'],
    // 受光冠顶与外缘嫩梢（birch）
    [0.05, 3.05, 0.08, 4.05, 3.2, 'birch'],
    [-1.45, 2.78, 0.55, 3.45, 2.75, 'birch'],
    [1.52, 2.72, -0.42, 3.5, 2.78, 'birch'],
    [-2.75, 1.95, 0.35, 3.1, 2.48, 'birch'],
    [2.82, 2.02, 0.15, 3.15, 2.5, 'birch'],
    [0.0, 2.25, 1.55, 3.15, 2.52, 'birch'],
    [-0.85, 3.12, -0.82, 3.05, 2.45, 'birch'],
  ];
  crownClusters.forEach(([ox, oy, oz, cw, ch, st], idx) => {
    addFoliageCardCluster(camphorCanopy, ox, oy, oz, cw, ch, st === 'birch' ? birchLeafMat : oakLeafMat, idx + 31, 3);
  });
  // 挂在低枝与红绳旁的 14 枚木质祈福牌（交互时闪烁暖金文字光！）
  const wishPlaques = [];
  const wishBaseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe7c995,
    emissive: new THREE.Color(0xfbbf24),
    emissiveIntensity: 0.08,
    roughness: 0.62,
  }));
  for (let i = 0; i < 14; i++) {
    const a = -0.35 + (i / 13) * (Math.PI + 0.7);
    const rad = i < 8 ? 2.45 : 1.55;
    const py = i < 8 ? (3.55 + (i % 3) * 0.25) : (2.25 + (i % 2) * 0.22);
    const piv = new THREE.Group();
    piv.position.set(Math.cos(a) * rad, py, Math.sin(a) * rad * 0.75 + 0.55);
    const string = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.01, 0.01, 0.34, 4)), redRopeMat);
    string.position.y = -0.16;
    const tag = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.34, 0.035)), wishBaseMat);
    tag.position.y = -0.45;
    piv.add(string, tag);
    camphorSquare.add(piv);
    wishPlaques.push({ group: piv, phase: i * 0.82 });
  }
  const camphorWarmLight = new THREE.PointLight(0xffd78c, 1.4, 11, 1.8);
  camphorWarmLight.position.set(0, 2.8, 1.8);
  camphorSquare.add(treeRing, soilDisc, cTrunk, shimenawa, camphorCanopy, camphorWarmLight);
  root.add(camphorSquare);

  // 1.13 霁馆清幽木栅竹巷门楼（出口 jikan: x: 14.8, z: -2.0 对应地标）
  const jikanGate = new THREE.Group();
  jikanGate.position.set(14.8, 0, -4.6);
  [-1.35, 1.35].forEach((px) => {
    const pillar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 3.6, 0.24)), darkTimberMat);
    pillar.position.set(px, 1.8, 0);
    jikanGate.add(pillar);
  });
  const jRoof = buildGableRoof(3.8, 1.45, 0.9, roofMat);
  jRoof.position.set(0, 3.55, 0);
  // 院墙木栅栏延伸
  [-3.0, 2.8].forEach((wx) => {
    const fenceWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.6, 1.85, 0.26)), plasterCreamMat);
    fenceWall.position.set(wx, 0.92, -0.05);
    const fenceCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.75, 0.16, 0.42)), roofMat);
    fenceCap.position.set(wx, 1.9, -0.05);
    jikanGate.add(fenceWall, fenceCap);
  });
  // 「霁馆」靛蓝竹韵木匾
  const jikanPlaqueTex = makePlaqueTex({
    title: '霁  馆',
    bg: '#1c2f42',
    frame: '#93c5fd',
    ink: '#f0f9ff',
    badge: 'bamboo',
  });
  const jikanPlaque = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.75, 0.66)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: jikanPlaqueTex, roughness: 0.5 }))
  );
  jikanPlaque.position.set(0, 3.15, 0.18);
  // 院墙后探出的一丛翠竹（8 竿随风轻摇 + 轻盈手绘镂空竹叶簇）
  const bambooMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b7a4a, roughness: 0.65 }));
  const bambooCluster = new THREE.Group();
  bambooCluster.position.set(-2.2, 0, -1.2);
  for (let b = 0; b < 8; b++) {
    const stalk = new THREE.Group();
    const h = 4.6 + (b % 3) * 1.1;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.065, h, 7)), bambooMat);
    pole.position.y = h * 0.5;
    stalk.position.set((b - 3.5) * 0.58 + (b % 2) * 0.2, 0, -(b % 3) * 0.45);
    stalk.add(pole);
    for (let l = 0; l < 3; l++) {
      addFoliageCardCluster(
        stalk,
        (l - 1) * 0.26,
        h - 0.72 + l * 0.34,
        (l % 2 - 0.5) * 0.14,
        1.15,
        0.92,
        l === 2 ? birchLeafMat : oakLeafMat,
        b * 5 + l,
        2
      );
    }
    bambooCluster.add(stalk);
  }
  // 霁馆檐后白墙院屋剪影
  const jikanHall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 3.8, 3.8)), plasterCreamMat);
  jikanHall.position.set(0.4, 1.9, -3.5);
  const jikanHallRoof = buildGableRoof(5.9, 4.1, 1.9, roofMat);
  jikanHallRoof.position.set(0.4, 3.8, -3.5);
  addWarmWindow(jikanGate, 0.4, 2.3, -1.58, 1.25, 1.1);
  jikanGate.add(jRoof, jikanPlaque, bambooCluster, jikanHall, jikanHallRoof);
  root.add(jikanGate);

  // 1.14 镇东防兽木栅北闸口（出口 northforest: x: 18.9, z: -0.3 对应地标）
  const northGate = new THREE.Group();
  northGate.position.set(20.4, 0, -0.45);
  northGate.rotation.y = -Math.PI * 0.5;
  // 削尖防兽原木排栅
  for (let i = -5; i <= 5; i++) {
    if (Math.abs(i) < 2) continue;
    const stake = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.14, 2.9 + (i % 2) * 0.25, 7)), darkTimberMat);
    stake.position.set(i * 0.42, 1.45, 0);
    const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.12, 0.45, 7)), darkTimberMat);
    tip.position.set(i * 0.42, 3.12 + (i % 2) * 0.25, 0);
    northGate.add(stake, tip);
  }
  [-1.15, 1.15].forEach((px) => {
    const gPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.22, 4.4, 8)), darkTimberMat);
    gPost.position.set(px, 2.2, 0);
    northGate.add(gPost);
  });
  const ngCross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2, 0.28, 0.28)), darkTimberMat);
  ngCross.position.set(0, 4.15, 0);
  const ngSignTex = makePlaqueTex({
    title: '北 林 闸 口',
    sub: '防兽木栅 · 结伴通行',
    bg: '#2c1e15',
    frame: '#34d399',
    ink: '#ecfdf5',
  });
  const ngSign = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.85, 0.66)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: ngSignTex, roughness: 0.6 }))
  );
  ngSign.position.set(0, 3.65, 0.18);
  northGate.add(ngCross, ngSign);
  root.add(northGate);

  // 1.15 通往萤尾羊山丘的春夜花径石阶（出口 glow_sheep_hill: x: 18.2, z: 2.0 对应地标）
  const hillPath = new THREE.Group();
  hillPath.position.set(19.0, 0, 2.25);
  for (let s = 0; s < 3; s++) {
    const st = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.85, 0.14, 1.35)), curbMat);
    st.position.set(s * 0.65, s * 0.08, s * 0.22);
    hillPath.add(st);
  }
  const hillPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.07, 1.9, 6)), darkTimberMat);
  hillPost.position.set(0.3, 0.95, 0.85);
  const hillSignTex = makePlaqueTex({
    title: '萤尾羊山丘 ↗',
    bg: '#1c3b36',
    frame: '#a7f3d0',
    ink: '#ecfdf5',
    w: 384,
    h: 128,
  });
  const hillSign = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.32, 0.44)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: hillSignTex, roughness: 0.55 }))
  );
  hillSign.position.set(0.32, 1.62, 0.92);
  hillSign.rotation.y = -0.38;
  hillPath.add(hillPost, hillSign);
  root.add(hillPath);

  // 1.16 溪岸 6 株柔美轻盈细枝垂柳（专属透明细丝软枝 CanvasTexture，告别生硬粗绿条！）+ 边陲树木 + 青黛远山天际线
  const willowStrandTex = makeCanvasTex(128, 256, (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch);
    // 绘制 3 缕错落柔细柳丝与点点细长柳叶，底部渐隐轻盈通透
    const stems = [
      { x: cw * 0.28, sway: -6, col: 'rgba(104, 178, 102, 0.85)', len: ch * 0.86 },
      { x: cw * 0.52, sway: 4, col: 'rgba(132, 198, 118, 0.92)', len: ch * 0.96 },
      { x: cw * 0.74, sway: -4, col: 'rgba(92, 162, 94, 0.82)', len: ch * 0.8 },
    ];
    stems.forEach((st) => {
      c.strokeStyle = st.col;
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(st.x, 0);
      c.quadraticCurveTo(st.x + st.sway, st.len * 0.5, st.x + st.sway * 0.4, st.len);
      c.stroke();

      for (let y = 14; y < st.len - 6; y += 13) {
        const t = y / st.len;
        const bx = st.x + st.sway * Math.sin(t * Math.PI);
        const alpha = (1 - t * 0.55) * 0.88;
        c.fillStyle = y % 26 === 0
          ? `rgba(164, 214, 134, ${alpha.toFixed(2)})`
          : `rgba(98, 172, 102, ${alpha.toFixed(2)})`;
        [-1, 1].forEach((side) => {
          c.save();
          c.translate(bx + side * 4.5, y);
          c.rotate(side * 0.52);
          c.beginPath();
          c.ellipse(0, 0, 2.3, 7.2, 0, 0, Math.PI * 2);
          c.fill();
          c.restore();
        });
      }
    });
  });

  function createWeepingWillow(x, z, scale = 1.0, seed = 1) {
    const wg = new THREE.Group();
    wg.position.set(x, 0, z);
    const leanDir = seed % 2 === 0 ? 1 : -1;
    const trunk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13 * scale, 0.24 * scale, 3.35 * scale, 8)), camphorBark);
    trunk.position.y = 1.62 * scale;
    trunk.rotation.z = leanDir * 0.14;
    trunk.castShadow = true;
    wg.add(trunk);

    const canopy = new THREE.Group();
    canopy.position.set(-leanDir * 0.25 * scale, 3.18 * scale, 0);

    // 3 根柔和分叉柳枝骨架，支撑轻盈手绘碎叶冠
    [
      [-0.55, 0.28, 0.18, 0.52, 0.14],
      [0.58, 0.32, -0.14, -0.54, -0.12],
      [0.06, 0.44, 0.36, -0.12, 0.44],
    ].forEach(([bx, by, bz, rz, rx]) => {
      const bough = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045 * scale, 0.095 * scale, 1.35 * scale, 6)), camphorBark);
      bough.position.set(bx * scale, by * scale, bz * scale);
      bough.rotation.set(rx, 0, rz);
      canopy.add(bough);
    });

    // 7 组多层交叉 Alpha 镂空手绘碎叶卡片簇（birch 嫩柳青 + oak 深翠影，彻底告别蘑菇球树冠！）
    const willowClusters = [
      [0.0, 0.72, 0.06, 2.95, 2.25, 'birch'],
      [-1.08, 0.34, 0.32, 2.4, 1.85, 'birch'],
      [1.1, 0.38, -0.26, 2.45, 1.88, 'birch'],
      [-0.52, 1.12, -0.35, 2.25, 1.78, 'birch'],
      [0.62, 1.06, 0.38, 2.22, 1.75, 'birch'],
      [-0.18, 0.22, 0.72, 2.15, 1.65, 'oak'],
      [0.24, 0.28, -0.68, 2.18, 1.68, 'oak'],
    ];
    willowClusters.forEach(([cx, cy, cz, cw, ch, st], ci) => {
      addFoliageCardCluster(
        canopy,
        cx * scale,
        cy * scale,
        cz * scale,
        cw * scale,
        ch * scale,
        st === 'birch' ? birchLeafMat : oakLeafMat,
        seed * 11 + ci,
        2
      );
    });
    // 20 缕轻盈纤细透明垂柳软枝（柔和通透随风拂动，绝不挡景）
    const strandMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: willowStrandTex,
      color: 0xdff6d6,
      transparent: true,
      alphaTest: 0.14,
      roughness: 0.84,
      side: THREE.DoubleSide,
    }));
    const strands = [];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const rr = (0.68 + (i % 3) * 0.28) * scale;
      const len = (1.55 + (i % 4) * 0.28) * scale;
      const piv = new THREE.Group();
      piv.position.set(Math.cos(a) * rr, 0.14 * scale, Math.sin(a) * rr);
      const ribbon = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.32 * scale, len)), strandMat);
      ribbon.position.y = -len * 0.5;
      ribbon.rotation.y = a + (i % 2 === 0 ? 0.3 : -0.3);
      piv.add(ribbon);
      canopy.add(piv);
      strands.push({ group: piv, phase: seed * 1.7 + i * 0.58 });
    }
    wg.add(canopy);
    root.add(wg);
    animWillows.push({ canopy, strands, seed });
  }

  // 溪北岸与南岸侧翼垂柳（左右两棵前景树分别外移至 -7.4 与 +8.4，完整露出左侧樟木老井辘轳与右侧宽阔清溪！）
  createWeepingWillow(-14.2, 3.3, 1.02, 1);
  createWeepingWillow(-7.4, 3.35, 0.88, 2);
  createWeepingWillow(8.4, 3.35, 0.94, 3);
  createWeepingWillow(14.8, 3.3, 0.95, 4);
  createWeepingWillow(-12.8, 10.1, 1.08, 5);
  createWeepingWillow(12.2, 10.1, 1.05, 6);

  // 镇外林木点缀（利用 H.createStylizedTree）
  [
    [-23.5, -5.8, 'oak', 1.15, 11],
    [-22.2, 3.6, 'mapleRed', 0.95, 12],
    [22.8, -5.2, 'birch', 1.1, 13],
    [23.5, 4.0, 'oak', 1.05, 14],
    [16.8, -11.5, 'birch', 1.25, 15],
    [-14.5, -13.0, 'mapleRed', 1.2, 16],
  ].forEach(([tx, tz, style, scale, seed]) => {
    const tr = H.createStylizedTree(tracker, { style, scale, seed });
    tr.group.position.set(tx, 0, tz);
    root.add(tr.group);
    animTrees.push(tr);
  });

  // 远山青黛轮廓（三层连绵剪影，涵盖 x: -75..75，与天空无缝衔接）
  const mountainLayers = [
    { z: -26, col: 0x3b536b, hBase: 7.5, amp: 4.5, count: 14 },
    { z: -40, col: 0x2c425e, hBase: 12.5, amp: 7.2, count: 16 },
    { z: -56, col: 0x22334d, hBase: 18.0, amp: 9.8, count: 18 },
  ];
  mountainLayers.forEach((ml, li) => {
    const mMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: ml.col,
      roughness: 0.96,
      flatShading: true,
    }));
    for (let i = 0; i < ml.count; i++) {
      const mx = -72 + (i / (ml.count - 1)) * 144 + Math.sin(i * 2.1 + li) * 3.5;
      const mh = ml.hBase + Math.abs(Math.sin(i * 1.47 + li * 2.3)) * ml.amp;
      const mr = 9.5 + (i % 3) * 3.8;
      const peak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(mr, mh, 6)), mMat);
      peak.position.set(mx, mh * 0.42 - 1.5, ml.z - (i % 2) * 3.2);
      peak.rotation.y = i * 0.8 + li;
      root.add(peak);
    }
  });

  // =========================================================================
  // PASS 2 · 再精细化（Artisan Props & Storytelling Micro-Details）
  // 河床鹅卵石、溪岸芦苇菖蒲、桥头四盏纸灯笼柱、长木凳、晒架、酒桶与野花草甸
  // =========================================================================

  // 2.1 InstancedMesh 河床鹅卵石（180 颗）
  const pebbleGeo = tracker.geo(new THREE.DodecahedronGeometry(0.24, 1));
  const pebbleMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }));
  const pebbleInst = new THREE.InstancedMesh(pebbleGeo, pebbleMat, 180);
  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const pebblePalette = [0x6b7280, 0x8b7e6d, 0x526570, 0x9ca3af, 0x736357];
  for (let i = 0; i < 180; i++) {
    dummy.position.set(-30 + rnd() * 60, -0.9 + rnd() * 0.14, 3.5 + rnd() * 5.6);
    dummy.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    const sx = 0.7 + rnd() * 1.3;
    dummy.scale.set(sx, 0.35 + rnd() * 0.35, sx * (0.7 + rnd() * 0.5));
    dummy.updateMatrix();
    pebbleInst.setMatrixAt(i, dummy.matrix);
    tmpCol.setHex(pebblePalette[Math.floor(rnd() * pebblePalette.length)]);
    pebbleInst.setColorAt(i, tmpCol);
  }
  pebbleInst.instanceMatrix.needsUpdate = true;
  if (pebbleInst.instanceColor) pebbleInst.instanceColor.needsUpdate = true;
  root.add(pebbleInst);

  // 2.2 V3 精修：柔和多叶手绘溪岸草丛与菖蒲芦苇簇（交叉 Alpha 叶片卡彻底替换孤立直绿棍！）
  const bankGrassTex = makeCanvasTex(160, 160, (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch);
    let bs = 41927;
    const brnd = () => { bs = (bs * 16807) % 2147483647; return (bs - 1) / 2147483646; };
    const bladeCols = ['#1b4328', '#2c683b', '#448a4a', '#6eb05d', '#98c775'];
    // 18 枚自然舒展垂弯的宽窄溪岸莎草/菖蒲叶
    for (let i = 0; i < 18; i++) {
      const bx = 30 + (i / 17) * 100 + (brnd() - 0.5) * 10;
      const spread = (bx - cw * 0.5) * (0.72 + brnd() * 0.55);
      const tipX = Math.max(8, Math.min(cw - 8, bx + spread + (brnd() - 0.5) * 24));
      const tipY = 18 + brnd() * 58;
      const ctrlX = bx + spread * 0.48;
      const ctrlY = (ch + tipY) * 0.42;
      const g = c.createLinearGradient(bx, ch, tipX, tipY);
      g.addColorStop(0, '#163520');
      g.addColorStop(0.45, bladeCols[1 + (i % 3)]);
      g.addColorStop(1, bladeCols[Math.min(4, 2 + (i % 3))]);
      c.strokeStyle = g;
      c.lineWidth = 3.2 + brnd() * 3.0;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(bx, ch - 2);
      c.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
      c.stroke();
    }
    // 3 支柔和垂弯浅金芦花穗点缀，自然轻灵绝非硬棍
    for (let p = 0; p < 3; p++) {
      const px = 46 + p * 34 + (brnd() - 0.5) * 8;
      const tx = px + (p - 1) * 20;
      const ty = 14 + brnd() * 18;
      c.strokeStyle = 'rgba(138, 166, 98, 0.85)';
      c.lineWidth = 2.0;
      c.beginPath();
      c.moveTo(px, ch - 2);
      c.quadraticCurveTo((px + tx) * 0.5, ch * 0.52, tx, ty + 14);
      c.stroke();
      const plume = c.createRadialGradient(tx, ty + 8, 1, tx, ty + 8, 13);
      plume.addColorStop(0, 'rgba(232, 214, 162, 0.92)');
      plume.addColorStop(0.55, 'rgba(182, 152, 102, 0.65)');
      plume.addColorStop(1, 'rgba(182, 152, 102, 0)');
      c.fillStyle = plume;
      c.beginPath();
      c.ellipse(tx, ty + 8, 7, 14, (p - 1) * 0.35, 0, Math.PI * 2);
      c.fill();
    }
  });

  function makeCrossedBankTuftGeo(width, height) {
    const angles = [0, Math.PI / 3, (2 * Math.PI) / 3];
    const baseP = new THREE.PlaneGeometry(width, height);
    baseP.translate(0, height * 0.48, 0);
    const sp = baseP.attributes.position.array;
    const su = baseP.attributes.uv.array;
    const si = baseP.index.array;
    const vp = baseP.attributes.position.count;
    const mp = new Float32Array(sp.length * angles.length);
    const mu = new Float32Array(su.length * angles.length);
    const mi = new Uint16Array(si.length * angles.length);
    for (let a = 0; a < angles.length; a++) {
      const ca = Math.cos(angles[a]);
      const sa = Math.sin(angles[a]);
      for (let v = 0; v < vp; v++) {
        const x = sp[v * 3];
        const y = sp[v * 3 + 1];
        const z = sp[v * 3 + 2];
        mp[a * sp.length + v * 3] = x * ca + z * sa;
        mp[a * sp.length + v * 3 + 1] = y;
        mp[a * sp.length + v * 3 + 2] = -x * sa + z * ca;
        mu[a * su.length + v * 2] = su[v * 2];
        mu[a * su.length + v * 2 + 1] = su[v * 2 + 1];
      }
      for (let i = 0; i < si.length; i++) mi[a * si.length + i] = si[i] + a * vp;
    }
    baseP.dispose();
    const g = tracker.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(mp, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(mu, 2));
    g.setIndex(new THREE.BufferAttribute(mi, 1));
    g.computeVertexNormals();
    return g;
  }

  const reedGroup = new THREE.Group();
  const bankTuftGeo = makeCrossedBankTuftGeo(1.02, 0.84);
  const bankGrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bankGrassTex,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.26,
    side: THREE.DoubleSide,
    roughness: 0.84,
  }));
  const bankFlowerTex = worldTex.wildflowerTuft('#fef08a', '#3b7844');
  const bankFlowerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bankFlowerTex,
    color: 0xf4fce8,
    transparent: true,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.84,
  }));

  // 沿南北溪岸聚簇分布 112 丛柔和多叶岸草 + 32 丛伴生小黄花草簇（彻底杜绝右侧孤立直绿棍！）
  const bankClumpCenters = [
    [-21.5, 3.45], [-17.2, 3.48], [-12.4, 3.46], [-8.8, 3.44], [-4.6, 3.45],
    [5.4, 3.44], [7.8, 3.46], [10.6, 3.45], [13.5, 3.46], [17.4, 3.45], [21.2, 3.48],
    [-20.5, 9.05], [-15.4, 9.02], [-10.2, 9.06], [-5.2, 9.04], [4.8, 9.04],
    [8.6, 9.02], [12.4, 9.06], [16.8, 9.04], [21.0, 9.02],
  ];
  const bankGrassCount = 112;
  const reedInst = new THREE.InstancedMesh(bankTuftGeo, bankGrassMat, bankGrassCount);
  for (let i = 0; i < bankGrassCount; i++) {
    const cl = bankClumpCenters[i % bankClumpCenters.length];
    let rx = cl[0] + (rnd() - 0.5) * 2.1;
    const isNorth = cl[1] < 6.0;
    if (isNorth && rx > -2.5 && rx < 4.2) rx = rx < 0.8 ? -3.0 - rnd() * 1.4 : 4.8 + rnd() * 1.6;
    const rz = cl[1] + (rnd() - 0.5) * 0.42;
    dummy.position.set(rx, -0.46, rz);
    dummy.rotation.set((rnd() - 0.5) * 0.12, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.12);
    const sc = 0.72 + rnd() * 0.56;
    dummy.scale.set(sc, sc * (0.8 + rnd() * 0.36), sc);
    dummy.updateMatrix();
    reedInst.setMatrixAt(i, dummy.matrix);
    tmpCol.setHex(i % 3 === 0 ? 0xe4f7d8 : (i % 2 === 0 ? 0xd2efc8 : 0xf2f7db));
    reedInst.setColorAt(i, tmpCol);
  }
  reedInst.instanceMatrix.needsUpdate = true;
  if (reedInst.instanceColor) reedInst.instanceColor.needsUpdate = true;

  const bankFlowerCount = 32;
  const bankFlowerInst = new THREE.InstancedMesh(bankTuftGeo, bankFlowerMat, bankFlowerCount);
  for (let i = 0; i < bankFlowerCount; i++) {
    const cl = bankClumpCenters[(i * 3) % bankClumpCenters.length];
    let rx = cl[0] + (rnd() - 0.5) * 1.85;
    if (cl[1] < 6.0 && rx > -2.5 && rx < 4.2) rx = 5.1 + rnd() * 1.6;
    const rz = cl[1] + (rnd() - 0.5) * 0.36;
    dummy.position.set(rx, -0.44, rz);
    dummy.rotation.set(0, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.1);
    const sc = 0.62 + rnd() * 0.38;
    dummy.scale.set(sc, sc * 0.86, sc);
    dummy.updateMatrix();
    bankFlowerInst.setMatrixAt(i, dummy.matrix);
  }
  bankFlowerInst.instanceMatrix.needsUpdate = true;
  reedGroup.add(reedInst, bankFlowerInst);
  root.add(reedGroup);

  // 2.3 野花与青草甸（避开石板主街与溪流，装点墙角、堤岸与萤尾羊小径）
  const meadow = H.createWildflowerMeadow(tracker, {
    minX: -24,
    maxX: 24,
    minZ: -8.5,
    maxZ: 12.2,
    count: 460,
    grassColor: 0x457d40,
    flowerColors: [0xfef08a, 0xbae6fd, 0xfbcfe8, 0xa7f3d0, 0xffffff],
    excludePath: (x, z) => (z > -3.35 && z < 9.75) || (Math.abs(x + 2.6) < 4.8 && z < -3.0) || (Math.abs(x + 10.8) < 3.6 && z < -3.0),
  });
  root.add(meadow.group);

  // 2.4 溪畔木桥四角 4 盏传统木构暖杏黄和纸灯笼柱（自绘透纸竹骨纹理，收敛 Bloom 过曝，呈现温润透纸质感！）
  const paperLanternTex = makeCanvasTex(256, 256, (c, cw, ch) => {
    // 暖杏黄手揉宣纸透光底色渐变（中间暖烛芯、上下微暗收边）
    const g = c.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0.0, '#b56d2c');
    g.addColorStop(0.22, '#e8a855');
    g.addColorStop(0.5, '#f9d48b');
    g.addColorStop(0.78, '#e6a04c');
    g.addColorStop(1.0, '#a85f22');
    c.fillStyle = g;
    c.fillRect(0, 0, cw, ch);

    // 柔和烛火芯内透暖斑
    const core = c.createRadialGradient(cw * 0.5, ch * 0.5, 8, cw * 0.5, ch * 0.5, cw * 0.48);
    core.addColorStop(0, 'rgba(255, 240, 198, 0.65)');
    core.addColorStop(0.6, 'rgba(246, 184, 92, 0.18)');
    core.addColorStop(1, 'rgba(180, 96, 30, 0)');
    c.fillStyle = core;
    c.fillRect(0, 0, cw, ch);

    // 细腻手揉和纸纤维与竹骨灯肋格纹
    c.strokeStyle = 'rgba(72, 36, 14, 0.42)';
    c.lineWidth = 3;
    for (let y = 26; y < ch; y += 34) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(cw, y);
      c.stroke();
    }
    c.lineWidth = 5;
    for (let x = 0; x <= cw; x += 64) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, ch);
      c.stroke();
    }
    // 上下收口木箍
    c.fillStyle = '#472816';
    c.fillRect(0, 0, cw, 16);
    c.fillRect(0, ch - 16, cw, 16);
  });

  const bridgeLanternCoords = [
    { x: -1.6, z: 2.75, withLight: true },
    { x: 1.6, z: 2.75, withLight: true },
    { x: -1.6, z: 9.45, withLight: false },
    { x: 1.6, z: 9.45, withLight: false },
  ];
  const bridgeLanternState = {
    enhanced: false,
    waveStart: -10,
    globalBoost: 0,
  };
  const bridgeLanternList = [];

  bridgeLanternCoords.forEach((lc, idx) => {
    const lg = new THREE.Group();
    lg.position.set(lc.x, 0, lc.z);
    const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.4, 0.36, 0.4)), curbMat);
    base.position.y = 0.18;
    const pole = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 3.15, 0.14)), darkTimberMat);
    pole.position.y = 1.65;
    const armDir = lc.x < 0 ? 1 : -1;
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.1, 0.1)), darkTimberMat);
    arm.position.set(armDir * 0.28, 3.05, 0);
    const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.32, 0.22, 4)), roofMat);
    cap.rotation.y = Math.PI * 0.25;
    cap.position.set(armDir * 0.54, 2.94, 0);

    const paperMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: paperLanternTex,
      emissiveMap: paperLanternTex,
      color: 0xffdeb0,
      emissive: new THREE.Color(0xe68c2e),
      emissiveIntensity: 0.62,
      roughness: 0.62,
    }));
    const swayPivot = new THREE.Group();
    swayPivot.position.set(armDir * 0.54, 2.86, 0);
    const lanternBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.19, 0.17, 0.48, 8)), paperMat);
    lanternBody.position.y = -0.26;
    const tassel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.02, 0.045, 0.28, 6)), redRopeMat);
    tassel.position.y = -0.62;
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xf4a94e,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.26;
    halo.scale.set(1.25, 1.25, 1);
    swayPivot.add(lanternBody, tassel, halo);

    let ptLight = null;
    if (lc.withLight) {
      ptLight = new THREE.PointLight(0xffb85c, 1.55, 12.5, 1.7);
      ptLight.position.set(armDir * 0.54, 2.55, 0.2);
      lg.add(ptLight);
    }

    lg.add(base, pole, arm, cap, swayPivot);
    root.add(lg);
    bridgeLanternList.push({
      idx,
      paperMat,
      haloMat,
      halo,
      ptLight,
      swayPivot,
      boost: 0,
    });
  });

  // 2.5 沿街铁艺暖灯 + 萤尾羊小径石灯笼
  [[-15.2, -2.9], [-5.2, -3.1], [7.2, -3.1]].forEach(([lx, lz], i) => {
    const lamp = H.createWroughtIronLamp(tracker, {
      height: 3.85,
      doubleHead: i === 1,
      color: 0xffca74,
      withLight: true,
    });
    lamp.group.position.set(lx, 0, lz);
    root.add(lamp.group);
    animLamps.push(lamp);
  });
  [[17.2, 2.55], [19.4, 2.85]].forEach(([lx, lz]) => {
    const sl = H.createStoneLantern(tracker, { height: 1.5, color: 0xa7f3d0, withLight: true });
    sl.group.position.set(lx, 0, lz);
    root.add(sl.group);
    animLanterns.push(sl);
  });

  // 2.6 长木凳、晒药草/鱼干木架、叠放橡木酒桶与花箱
  const bench1 = H.createWoodenBench(tracker, { scale: 1.0 });
  bench1.position.set(9.8, 0, -2.6);
  const bench2 = H.createWoodenBench(tracker, { scale: 0.95 });
  bench2.position.set(-14.6, 0, 2.35);
  bench2.rotation.y = Math.PI;
  root.add(bench1, bench2);

  // 2.7 桥栏两侧彩穗挂饰（8 枚随风轻晃）+ 溪岸与井台青苔石贴片（InstancedMesh）
  const bridgeTassels = [];
  const tealClothMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.82 }));
  [-1.36, 1.36].forEach((tx, sideIdx) => {
    for (let k = 0; k < 4; k++) {
      const tFrac = 0.22 + k * 0.185;
      const tz = 6.25 + (tFrac - 0.5) * 7.2;
      const ty = -0.06 + Math.sin(tFrac * Math.PI) * 1.05 + 0.82;
      const piv = new THREE.Group();
      piv.position.set(tx, ty, tz);
      const ribbon = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.025, 0.055, 0.34, 6)),
        (k + sideIdx) % 2 === 0 ? redRopeMat : tealClothMat
      );
      ribbon.position.y = -0.18;
      piv.add(ribbon);
      root.add(piv);
      bridgeTassels.push({ group: piv, phase: k * 1.1 + sideIdx * 2.0 });
    }
  });

  const mossGeo = tracker.geo(new THREE.DodecahedronGeometry(0.28, 0));
  const mossMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }));
  const mossInst = new THREE.InstancedMesh(mossGeo, mossMat, 28);
  for (let i = 0; i < 28; i++) {
    if (i < 20) {
      let mx = -22 + rnd() * 44;
      if (mx > -1.8 && mx < 3.6) mx += 5.5;
      dummy.position.set(mx, -0.08 + rnd() * 0.22, 3.05 + (rnd() - 0.5) * 0.35);
    } else {
      const a = ((i - 20) / 8) * Math.PI * 2;
      dummy.position.set(-7.0 + Math.cos(a) * 1.28, 0.14, -3.6 + Math.sin(a) * 1.28);
    }
    dummy.rotation.set(rnd(), rnd() * 3, rnd());
    dummy.scale.set(0.9 + rnd() * 0.9, 0.22 + rnd() * 0.18, 0.7 + rnd() * 0.7);
    dummy.updateMatrix();
    mossInst.setMatrixAt(i, dummy.matrix);
    tmpCol.setHex(i % 2 === 0 ? 0x2f5e35 : 0x427a3e);
    mossInst.setColorAt(i, tmpCol);
  }
  mossInst.instanceMatrix.needsUpdate = true;
  if (mossInst.instanceColor) mossInst.instanceColor.needsUpdate = true;
  root.add(mossInst);

  // 2.8 镇口牌坊与公会门廊挂灯（同步暖光亮度）
  const wallSconceMats = [];
  [
    [-19.2, 3.6, -1.6], [-19.2, 3.6, 2.1],
    [-4.1, 2.55, -3.65], [-1.1, 2.55, -3.65],
    [13.7, 2.85, -4.35],
  ].forEach(([sx, sy, sz]) => {
    const sm = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff3d0,
      emissive: new THREE.Color(0xffb84d),
      emissiveIntensity: 1.2,
      roughness: 0.25,
    }));
    const lampBox = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.12, 0.34, 6)), sm);
    lampBox.position.set(sx, sy, sz);
    const halo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffc773,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    halo.position.set(sx, sy, sz);
    halo.scale.set(1.45, 1.45, 1);
    root.add(lampBox, halo);
    wallSconceMats.push({ mat: sm, haloMat: halo.material });
  });

  // 橡木酒桶叠放（公会西侧与杂货铺旁）
  const barrelMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.75 }));
  [[-6.1, 0.42, -5.6], [-5.4, 0.42, -5.6], [-5.75, 1.18, -5.6], [-14.2, 0.42, -3.9]].forEach(([bx, by, bz]) => {
    const br = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.34, 0.84, 12)), barrelMat);
    br.position.set(bx, by, bz);
    root.add(br);
  });

  // 溪边晾晒药草与咸鱼木架（x: -9.8, z: 2.55 旁）
  const rack = new THREE.Group();
  rack.position.set(-10.2, 0, 2.55);
  [-0.95, 0.95].forEach((rx) => {
    const rp = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.055, 1.75, 6)), darkTimberMat);
    rp.position.set(rx, 0.88, 0);
    rack.add(rp);
  });
  const rackBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.04, 2.15, 6)), darkTimberMat);
  rackBar.rotation.z = Math.PI * 0.5;
  rackBar.position.y = 1.65;
  rack.add(rackBar);
  for (let i = 0; i < 5; i++) {
    const bundle = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(0.11, 0.46, 6)),
      i % 2 === 0 ? herbGreenMat : tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.6 }))
    );
    bundle.position.set(-0.68 + i * 0.34, 1.32, 0);
    rack.add(bundle);
  }
  root.add(rack);

  // 街边盆栽木花箱（4 组，采用手绘交叉花草簇卡片）
  const flowerBoxHexes = ['#f43f5e', '#fbbf24', '#60a5fa', '#34d399'];
  [[-12.6, -2.9], [-0.4, -3.2], [6.2, -3.1], [12.8, -3.2]].forEach(([fx, fz], idx) => {
    const box = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 0.44, 0.48)), warmWoodMat);
    box.position.set(fx, 0.22, fz);
    const fMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: worldTex.wildflowerTuft(flowerBoxHexes[idx], '#38743c'),
      transparent: true,
      alphaTest: 0.28,
      side: THREE.DoubleSide,
      roughness: 0.82,
    }));
    [-0.28, 0.0, 0.28].forEach((ox, k) => {
      const tuft = new THREE.Mesh(bankTuftGeo, fMat);
      tuft.position.set(fx + ox, 0.36, fz);
      tuft.scale.set(0.46, 0.48 + (k === 1 ? 0.08 : 0), 0.46);
      tuft.rotation.y = idx * 0.9 + k * 0.7;
      root.add(tuft);
    });
    root.add(box);
  });

  // =========================================================================
  // PASS 3 · 高质量化（Cinema Lighting, Volumetric Shaders & Live Atmosphere）
  // 薄暮丁达尔斜光柱、溪面灯笼柔波倒影 Shader、烤炉炊烟香气微粒
  // =========================================================================

  // 3.1 3 道薄暮丁达尔斜光体积柱（穿林过桥）
  [
    { x: -1.2, y: 7.5, z: 2.2, rx: 0.25, rz: -0.34, topR: 0.9, botR: 3.1 },
    { x: 9.2, y: 7.8, z: -2.0, rx: 0.22, rz: -0.32, topR: 1.0, botR: 3.3 },
    { x: -11.5, y: 7.4, z: -1.5, rx: 0.2, rz: -0.36, topR: 0.8, botR: 2.7 },
  ].forEach((sc) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: sc.topR,
      botR: sc.botR,
      height: 15,
      color: 0xffc688,
      opacity: 0.18,
    });
    sh.mesh.position.set(sc.x, sc.y, sc.z);
    sh.mesh.rotation.set(sc.rx, 0, sc.rz);
    root.add(sh.mesh);
    animShafts.push(sh);
  });

  // 3.2 溪面灯笼倒影柔波自定义 GLSL Shader（随桥灯亮起映射金红水纹倒影）
  const reflGeo = tracker.geo(new THREE.PlaneGeometry(8.5, 6.2));
  reflGeo.rotateX(-Math.PI * 0.5);
  const reflMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 0.35 },
      uColor: { value: new THREE.Color(0xffb454) },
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
      uniform float uBoost;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float shimmer = 0.55 + 0.45 * sin(vUv.y * 46.0 - uTime * 3.8 + sin(vUv.x * 16.0 + uTime * 2.1));
        vec2 p1 = (vUv - vec2(0.32, 0.22)) * vec2(1.8, 1.2);
        vec2 p2 = (vUv - vec2(0.68, 0.22)) * vec2(1.8, 1.2);
        vec2 p3 = (vUv - vec2(0.32, 0.78)) * vec2(1.8, 1.2);
        vec2 p4 = (vUv - vec2(0.68, 0.78)) * vec2(1.8, 1.2);
        float g = exp(-dot(p1, p1) * 7.5) + exp(-dot(p2, p2) * 7.5) + exp(-dot(p3, p3) * 6.5) + exp(-dot(p4, p4) * 6.5);
        float alpha = clamp(g * shimmer * uBoost * 0.55, 0.0, 0.85);
        gl_FragColor = vec4(uColor * (1.0 + uBoost * 0.5), alpha);
      }
    `,
  }));
  const bridgeWaterReflection = new THREE.Mesh(reflGeo, reflMat);
  bridgeWaterReflection.position.set(0.0, -0.36, 6.25);
  root.add(bridgeWaterReflection);

  // 3.2b V3 精修：前景清溪柔和横向波光高光层（自定义 GLSL 横向流动细波纹，赋予水岸通透呼吸质感）
  const creekShimmerGeo = tracker.geo(new THREE.PlaneGeometry(54, 6.1));
  creekShimmerGeo.rotateX(-Math.PI * 0.5);
  const creekShimmerMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xffe1b8) },
      uCoolColor: { value: new THREE.Color(0xa5f3fc) },
      uOpacity: { value: 0.28 },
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
      uniform vec3 uColor;
      uniform vec3 uCoolColor;
      uniform float uOpacity;
      varying vec2 vUv;

      float hash2(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash2(i);
        float b = hash2(i + vec2(1.0, 0.0));
        float c = hash2(i + vec2(0.0, 1.0));
        float d = hash2(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        // 横向拉伸坐标，形成顺溪东流的柔长横向波光高光带
        vec2 p1 = vec2(vUv.x * 18.0 - uTime * 0.42, vUv.y * 34.0 + sin(vUv.x * 22.0 - uTime * 1.1) * 0.55);
        vec2 p2 = vec2(vUv.x * 32.0 - uTime * 0.72 + 4.3, vUv.y * 58.0 - cos(vUv.x * 30.0 + uTime * 0.85) * 0.45);
        float w1 = vnoise(p1);
        float w2 = vnoise(p2);
        // 细腻横向细条波光闪耀
        float streak1 = smoothstep(0.56, 0.86, w1) * (0.55 + 0.45 * sin(vUv.y * 78.0 + uTime * 2.2 + w2 * 4.0));
        float streak2 = smoothstep(0.64, 0.92, w2) * 0.7;
        // 靠岸柔和浅水亮边
        float bankRim = (smoothstep(0.22, 0.05, vUv.y) + smoothstep(0.78, 0.95, vUv.y)) * (0.35 + 0.65 * w1) * 0.28;

        // 四周柔羽化避免硬接缝
        float edgeX = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        float edgeY = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
        float intensity = (streak1 * 0.62 + streak2 * 0.48 + bankRim) * edgeX * edgeY;

        vec3 col = mix(uCoolColor, uColor, clamp(0.45 + 0.55 * w1, 0.0, 1.0));
        gl_FragColor = vec4(col, clamp(intensity * uOpacity, 0.0, 0.42));
      }
    `,
  }));
  const creekShimmerMesh = new THREE.Mesh(creekShimmerGeo, creekShimmerMat);
  creekShimmerMesh.position.set(0.0, -0.378, 6.3);
  root.add(creekShimmerMesh);

  // 3.3 肉饼摊持续炊烟与公会烟囱微烟（软羽化 Sprite 池）
  const smokeSprites = [];
  const smokeTex = worldTex.glowDisc(); // 共享纹理不入 tracker.tex
  for (let i = 0; i < 18; i++) {
    const isPie = i < 12;
    const smMat = tracker.mat(new THREE.SpriteMaterial({
      map: smokeTex,
      color: isPie ? 0xffe4b5 : 0xdbe4f0,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(smMat);
    const ox = isPie ? 3.45 : -5.5;
    const oy = isPie ? 1.45 : 9.4;
    const oz = isPie ? -3.95 : -8.0;
    sp.position.set(ox, oy, oz);
    root.add(sp);
    smokeSprites.push({
      sp,
      mat: smMat,
      isPie,
      ox,
      oy,
      oz,
      life: (i % 12) / 12,
      speed: isPie ? (0.34 + (i % 4) * 0.06) : (0.22 + (i % 3) * 0.05),
    });
  }

  // =========================================================================
  // PASS 4 · 创意化（Signature Innovations & 5 Micro-Interactions）
  // 创意① 放流发光草叶小船（最多 6 艘同时摇曳漂流 + 萤火微光 + 水波涟漪）
  // 创意②-A 樟木老井辘轳旋转打水 + 飞溅水珠粒子
  // 创意②-B 热气肉饼摊炭火旺燃 + 肉饼欢跃 + 金黄香气光尘爆发
  // 微交互④ 古樟树祈福木牌风拂生辉 + 樟叶飘落
  // 微交互⑤ 溪畔木桥四灯笼依次点亮 + 水面金红倒影
  // =========================================================================

  // 4.1 【创意亮点①】3D 折叠草叶小船池（上限 6 艘同时漂流，常驻 3 艘营造初见清溪浮舟氛围）
  const boatPool = [];
  const MAX_BOATS = 6;
  const leafBoatMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x0f7a53,
    emissiveIntensity: 0.32,
    roughness: 0.42,
    side: THREE.DoubleSide,
  }));
  const leafVeinMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x86efac,
    emissive: 0x34d399,
    emissiveIntensity: 0.52,
    roughness: 0.35,
  }));
  const boatGlowCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xa7f3d0,
    emissiveIntensity: 0.95,
    roughness: 0.3,
  }));

  // 为最新放流的草叶船配备柔和跟随水面的萤火点光源
  const activeBoatLight = new THREE.PointLight(0x6ee7b7, 1.8, 7.5, 1.8);
  activeBoatLight.position.set(2.0, 0.1, 5.2);
  root.add(activeBoatLight);

  function createLeafBoatMesh() {
    const bg = new THREE.Group();
    // 两侧微翘折叠草叶船舷
    const sideGeo = tracker.geo(new THREE.ConeGeometry(0.18, 0.84, 4));
    sideGeo.rotateZ(Math.PI * 0.5);
    const hull = new THREE.Mesh(sideGeo, leafBoatMat);
    hull.scale.set(1.0, 0.45, 1.35);
    hull.position.y = 0.05;
    // 船头与船尾微翘折角
    const bow = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.09, 0.32, 4)), leafBoatMat);
    bow.rotation.z = -Math.PI * 0.38;
    bow.position.set(0.42, 0.13, 0);
    const stern = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.08, 0.28, 4)), leafBoatMat);
    stern.rotation.z = Math.PI * 0.38;
    stern.position.set(-0.4, 0.12, 0);
    // 叶脉中脊
    const keel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.03, 0.04)), leafVeinMat);
    keel.position.y = 0.09;
    // 船心一点萤火微光（核心球 + Additive 柔和光晕）
    const fireflyCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.065, 8, 8)), boatGlowCoreMat);
    fireflyCore.position.set(0.04, 0.18, 0);
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0x86efac,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(spMat);
    halo.position.set(0.04, 0.2, 0);
    halo.scale.set(0.95, 0.95, 1);
    bg.add(hull, bow, stern, keel, fireflyCore, halo);
    bg.scale.setScalar(1.18);
    return { group: bg, spMat, halo };
  }

  let nextBoatIdx = 0;
  let totalBoatsLaunched = 0;
  for (let i = 0; i < MAX_BOATS; i++) {
    const b = createLeafBoatMesh();
    b.group.visible = false;
    root.add(b.group);
    boatPool.push({
      ...b,
      active: false,
      x: 0,
      z: 5.5,
      speed: 1.0,
      age: 0,
      phase: i * 1.4,
      launchPop: 0,
    });
  }

  function launchLeafBoat(startX = 2.4, startZ = 4.55, isPreload = false) {
    const slot = boatPool[nextBoatIdx];
    nextBoatIdx = (nextBoatIdx + 1) % MAX_BOATS;
    slot.active = true;
    slot.x = startX;
    slot.z = startZ;
    slot.speed = 0.56 + (nextBoatIdx % 3) * 0.12;
    slot.age = 0;
    slot.launchPop = isPreload ? 0 : 1.0;
    slot.group.visible = true;
    slot.group.position.set(slot.x, -0.36, slot.z);
    if (!isPreload) {
      const u = THREE.MathUtils.clamp((startX + 40) / 80, 0.05, 0.95);
      const v = THREE.MathUtils.clamp(1.0 - (startZ - 2.95) / 6.7, 0.05, 0.95);
      water.triggerRipple(u, v);
    }
    return slot;
  }

  // 常驻预放 3 艘柔和发光漂流草叶小船（精准分布于木桥左右清溪水面，进入场景第一眼即可欣赏清溪浮舟诗意！）
  launchLeafBoat(-3.8, 4.9, true);
  launchLeafBoat(2.5, 4.7, true);
  launchLeafBoat(6.0, 5.6, true);

  // 4.2 可复用爆发粒子池（水珠飞溅 / 肉饼金黄香气光尘 / 飘落樟叶）
  const burstParticles = [];
  const burstGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  for (let i = 0; i < 42; i++) {
    const bm = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }));
    const m = new THREE.Mesh(burstGeo, bm);
    m.visible = false;
    root.add(m);
    burstParticles.push({
      mesh: m,
      mat: bm,
      active: false,
      vx: 0,
      vy: 0,
      vz: 0,
      grav: -4.5,
      age: 0,
      maxAge: 1.5,
      spin: 2.0,
    });
  }
  let burstCursor = 0;
  function spawnBurst({ x, y, z, count = 14, color = 0x7dd3fc, speedY = 2.6, spread = 1.4, grav = -5.2, maxAge = 1.35, scale = 1.0 }) {
    for (let i = 0; i < count; i++) {
      const p = burstParticles[burstCursor];
      burstCursor = (burstCursor + 1) % burstParticles.length;
      p.active = true;
      p.age = 0;
      p.maxAge = maxAge * (0.75 + rnd() * 0.5);
      p.grav = grav;
      p.spin = (rnd() - 0.5) * 6.5;
      p.mat.color.setHex(color);
      p.mat.opacity = 0.95;
      p.mesh.visible = true;
      p.mesh.scale.setScalar(scale * (0.65 + rnd() * 0.7));
      p.mesh.position.set(x + (rnd() - 0.5) * 0.6, y + rnd() * 0.25, z + (rnd() - 0.5) * 0.6);
      p.vx = (rnd() - 0.5) * spread;
      p.vy = speedY * (0.65 + rnd() * 0.7);
      p.vz = (rnd() - 0.5) * spread;
    }
  }

  // 微交互运行态
  const wellState = { active: false, timer: 0, splashed: false };
  const pieState = { boost: 0, count: 0 };
  const camphorState = { boost: 0, idx: 0 };

  // 4.3 五个深度微交互清单（坐标精准匹配设计并配地面符印 H.createFloorMarker）
  const boatLines = [
    '你折好一片沾着溪露的青草叶，轻轻放入澄岚清溪。微光载着心愿穿桥而去，涟漪层层散开。',
    '又一艘草叶小船离岸起航——“到了异世界，也要像这片草叶一样，顺水悠闲地漂呀。”',
    '萤火微光映在碧青溪水上，草叶小船微微摇晃着向镇东远去，连晚风也温柔了几分。',
  ];
  const wishLines = [
    '风拂古樟，祈福木牌叮当轻响：“愿北林冬雪早融，镇上猎手与旅人皆平安归来。”',
    '一枚崭新的樟木牌在微风中泛起暖金光泽：“愿澄岚的肉饼摊日日飘香，今年秋谷满仓。”',
    '古樟老叶沙沙作响，一块字迹清秀的祈福牌上写着：“愿漂向远方的草叶船，都能抵达宁静港湾。”',
  ];

  const interactables = [
    {
      id: 'launch_leaf_boat',
      label: '放流草叶小船',
      prompt: '按 [E] 在清溪石埠放流一艘发光草叶小船',
      x: 1.2,
      z: 2.1,
      radius: 1.85,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        totalBoatsLaunched++;
        launchLeafBoat(2.35 + (totalBoatsLaunched % 3) * 0.25, 4.45 + (totalBoatsLaunched % 2) * 0.45, false);
        playSfx('water');
        triggerAtmospherePulse({ color: 0x6ee7b7, intensity: 4.8, x: 2.2, y: 1.2, z: 4.5 });
        spawnBurst({ x: 2.35, y: -0.25, z: 4.55, count: 12, color: 0x6ee7b7, speedY: 1.8, spread: 1.2, grav: -3.2, maxAge: 1.1, scale: 0.85 });
        notify(boatLines[(totalBoatsLaunched - 1) % boatLines.length], 4200);
      },
    },
    {
      id: 'draw_camphor_well',
      label: '摇动樟木老井辘轳打水',
      prompt: '按 [E] 摇动樟木老井辘轳打一桶清泉',
      x: -7.0,
      z: -1.7,
      radius: 2.1,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        wellState.active = true;
        wellState.timer = 0;
        wellState.splashed = false;
        playSfx('water');
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 3.8, x: -7.0, y: 2.0, z: -3.6 });
        notify('樟木辘轳吱呀转动，麻绳拉起满满一桶澄岚古井水——井水清冽甘甜，还带着淡淡樟木清香。', 4000);
      },
    },
    {
      id: 'meat_pie_stall',
      label: '光顾热气肉饼小摊',
      prompt: '按 [E] 花五铜买一块刚出锅的热气肉饼',
      x: 4.2,
      z: -1.9,
      radius: 2.1,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        pieState.boost = 1.0;
        pieState.count++;
        playSfx('fire');
        triggerAtmospherePulse({ color: 0xfbbf24, intensity: 5.2, x: 4.2, y: 2.2, z: -4.1 });
        spawnBurst({ x: 3.45, y: 1.35, z: -3.95, count: 16, color: 0xfbbf24, speedY: 2.3, spread: 1.5, grav: 0.4, maxAge: 1.65, scale: 0.9 });
        const msg = pieState.count % 2 === 1
          ? '铁锅滋滋作响，炭火一旺！摊主用油纸包好一块滚烫金黄的肉饼——咬开满口焦香肉汁，这才是澄岚的人间烟火！'
          : '热腾腾的肉饼香气混着暮风飘散整条溪街，摊主笑着多撒了一撮北境秘制香料：“慢点吃，小心烫嘴呀！”';
        notify(msg, 4200);
      },
    },
    {
      id: 'camphor_wish_plaques',
      label: '查看古樟树祈福木牌',
      prompt: '按 [E] 在古樟树下查看镇民祈福木牌',
      x: 9.8,
      z: -1.8,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        camphorState.boost = 1.0;
        camphorState.idx++;
        playSfx('wind');
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.4, x: 9.8, y: 3.8, z: -4.4 });
        spawnBurst({ x: 9.8, y: 5.2, z: -3.6, count: 14, color: 0x86efac, speedY: 0.5, spread: 2.8, grav: -1.1, maxAge: 2.4, scale: 1.1 });
        notify(wishLines[(camphorState.idx - 1) % wishLines.length], 4200);
      },
    },
    {
      id: 'light_bridge_lanterns',
      label: '点亮溪畔木桥暖色灯笼',
      prompt: '按 [E] 点亮溪畔木桥四盏暖色纸灯笼',
      x: -0.6,
      z: 2.0,
      radius: 1.85,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        bridgeLanternState.enhanced = !bridgeLanternState.enhanced;
        bridgeLanternState.waveStart = -1; // 在下一帧 update 锁定为当前 elapsed
        playSfx('chime');
        triggerAtmospherePulse({
          color: bridgeLanternState.enhanced ? 0xffcf7d : 0x7dd3fc,
          intensity: bridgeLanternState.enhanced ? 5.4 : 3.2,
          x: 0.0,
          y: 2.8,
          z: 5.8,
        });
        notify(
          bridgeLanternState.enhanced
            ? '四盏和纸灯笼沿着木拱桥依次燃亮暖杏光辉，澄岚溪面顿时铺开一片温柔摇曳的金红倒影。'
            : '你将桥头纸灯笼调回柔和微光，暮色溪流与漂流草叶船的萤火微光显得更加澄澈动人。',
          4000
        );
      },
    },
  ];

  const interMarkerColors = [0x6ee7b7, 0x7dd3fc, 0xfbbf24, 0xfde68a, 0xffcf7d];
  interactables.forEach((inter, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: interMarkerColors[idx % interMarkerColors.length],
      radius: 0.72,
      isPortal: false,
    });
    mk.group.position.set(inter.x, 0, inter.z);
    root.add(mk.group);
    markers.push(mk);
  });

  // 4.4 权威 5 出口传送门（与 world-map-registry.js 100% 双向同步）
  const portalPack = H.buildPortalsFromMeta(
    tracker,
    root,
    meta,
    {
      road: { x: -18.8, z: 0.4, spawnX: -16.6, spawnZ: 0.5, color: 0xf59e0b },
      chenglan_guild: { x: -2.6, z: -2.1, spawnX: -2.6, spawnZ: -0.5, color: 0xfbbf24 },
      jikan: { x: 14.8, z: -2.0, spawnX: 13.8, spawnZ: -0.6, color: 0x7dd3fc },
      northforest: { x: 18.9, z: -0.3, spawnX: 16.8, spawnZ: -0.2, color: 0x34d399, radius: 1.75 },
      glow_sheep_hill: { x: 18.2, z: 2.0, spawnX: 16.0, spawnZ: 1.7, color: 0xa7f3d0, radius: 1.75 },
    },
    SCENE_META.walkBounds
  );
  portalPack.spawns.default = [-0.2, 0.8];
  portalPack.markers.forEach((m) => markers.push(m));

  // =========================================================================
  // PASS 5 · 实时动态循环与零泄漏资源回收（Audit & Zero-Leak Verification）
  // =========================================================================
  function update(dt, elapsed, env) {
    const wind = env.windStrength || 0.25;
    const warmNeed = 0.25 + env.duskFactor * 0.75 + env.nightFactor * 1.1 + env.fogDensity * 0.4;

    // 1. 溪水、树木、草甸、路灯、石灯与地面符印
    water.update(elapsed, env);
    meadow.update(elapsed, env);
    for (const tr of animTrees) tr.update(elapsed, env);
    for (const lp of animLamps) lp.update(elapsed, env);
    for (const sl of animLanterns) sl.update(elapsed, env);
    for (const mk of markers) mk.update(elapsed);

    // 2. 民居与公会暖窗亮度 + 牌坊/门廊壁灯
    for (const w of animWindows) {
      w.mat.emissiveIntensity = (0.35 + warmNeed * 1.15) * (0.94 + 0.06 * Math.sin(elapsed * 2.4 + w.phase));
    }
    for (const sc of wallSconceMats) {
      sc.mat.emissiveIntensity = 0.55 + warmNeed * 1.65;
      sc.haloMat.opacity = Math.min(0.88, 0.24 + warmNeed * 0.44);
    }

    // 3. 杂货铺风动布帘 & 6 株垂柳柳条 & 霁馆翠竹 & 芦苇菖蒲 & 桥栏彩穗
    for (const c of animCurtains) {
      c.group.rotation.x = 0.08 + Math.sin(elapsed * (2.2 + wind * 2.5) + c.phase) * (0.09 + wind * 0.14);
    }
    for (const wl of animWillows) {
      wl.canopy.rotation.z = Math.sin(elapsed * 1.2 + wl.seed) * (0.025 + wind * 0.045);
      for (const st of wl.strands) {
        st.group.rotation.z = Math.sin(elapsed * (1.8 + wind * 2.8) + st.phase) * (0.1 + wind * 0.22);
        st.group.rotation.x = Math.cos(elapsed * 1.4 + st.phase) * (0.05 + wind * 0.1);
      }
    }
    bambooCluster.rotation.z = Math.sin(elapsed * (1.6 + wind * 2.0)) * (0.03 + wind * 0.06);
    reedGroup.rotation.z = Math.sin(elapsed * (2.1 + wind * 2.4)) * (0.02 + wind * 0.045);
    for (const bt of bridgeTassels) {
      bt.group.rotation.z = Math.sin(elapsed * (2.4 + wind * 2.6) + bt.phase) * (0.08 + wind * 0.16);
    }

    // 4. 薄暮丁达尔斜光柱响应昼夜
    const shaftCol = env.duskFactor > 0.45 ? 0xffb36b : env.nightFactor > 0.5 ? 0x7dd3fc : 0xfff1d0;
    const shaftOp = (0.1 + env.sunFactor * 0.12 + env.duskFactor * 0.16 + env.nightFactor * 0.06) * (1 - env.fogDensity * 0.45);
    for (const sh of animShafts) sh.setState(shaftCol, shaftOp, elapsed);

    // 5. 桥头 4 盏和纸灯笼（波次依次点亮 + 收敛 Bloom 过曝为暖杏透纸质感 + 溪面金红倒影 Shader）
    if (bridgeLanternState.waveStart === -1) bridgeLanternState.waveStart = elapsed;
    let avgBoost = 0;
    for (const bl of bridgeLanternList) {
      const wavePassed = (elapsed - bridgeLanternState.waveStart) >= bl.idx * 0.22;
      const target = (bridgeLanternState.enhanced && wavePassed) ? 1.0 : 0.0;
      bl.boost += (target - bl.boost) * (1 - Math.exp(-dt * 4.5));
      avgBoost += bl.boost * 0.25;
      const fl = 0.95 + 0.05 * Math.sin(elapsed * 6.8 + bl.idx * 1.9);
      const lv = warmNeed * 0.58 + bl.boost * 0.65;
      bl.paperMat.emissiveIntensity = (0.38 + lv * 0.58) * fl;
      bl.haloMat.opacity = Math.min(0.48, (0.14 + lv * 0.22) * fl);
      const hs = 1.15 + bl.boost * 0.42;
      bl.halo.scale.set(hs, hs, 1);
      if (bl.ptLight) bl.ptLight.intensity = (0.95 + lv * 1.35) * fl;
      bl.swayPivot.rotation.z = Math.sin(elapsed * (2.0 + wind * 2.0) + bl.idx) * (0.04 + wind * 0.09);
    }
    bridgeLanternState.globalBoost = avgBoost;
    reflMat.uniforms.uTime.value = elapsed;
    reflMat.uniforms.uBoost.value = 0.26 + warmNeed * 0.3 + avgBoost * 0.85;
    creekShimmerMat.uniforms.uTime.value = elapsed;
    creekShimmerMat.uniforms.uColor.value.setHex(
      env.duskFactor > 0.4 ? 0xffd7a3 : env.nightFactor > 0.5 ? 0xc7e6ff : 0xfff7e2
    );
    creekShimmerMat.uniforms.uOpacity.value = 0.22 + env.sunFactor * 0.1 + env.duskFactor * 0.12 + env.nightFactor * 0.08 + avgBoost * 0.12;

    // 6. 肉饼摊炊烟 + 炭火旺燃与肉饼欢跃
    if (pieState.boost > 0.005) pieState.boost = Math.max(0, pieState.boost - dt * 0.35);
    const ovenPulse = 0.92 + 0.08 * Math.sin(elapsed * 9.5) + pieState.boost * 1.15;
    hearthMat.emissiveIntensity = 1.8 * ovenPulse;
    pieLight.intensity = (2.2 + warmNeed * 0.9 + pieState.boost * 3.0) * (0.94 + 0.06 * Math.sin(elapsed * 11));
    for (const pd of pieDiscs) {
      const hop = pieState.boost > 0.02
        ? Math.abs(Math.sin(elapsed * 12.5 + pd.idx * 0.85)) * 0.14 * pieState.boost
        : 0;
      pd.mesh.position.y = pd.baseY + hop;
    }
    for (const sm of smokeSprites) {
      const speedMult = sm.isPie ? (1.0 + pieState.boost * 1.35) : 1.0;
      sm.life = (sm.life + dt * sm.speed * speedMult) % 1.0;
      const rise = sm.life * (sm.isPie ? 2.8 : 4.2);
      sm.sp.position.set(
        sm.ox + Math.sin(elapsed * 1.4 + sm.life * 6.0) * 0.25 + sm.life * (0.45 + wind * 1.5),
        sm.oy + rise,
        sm.oz + Math.cos(elapsed * 1.1 + sm.life * 5.0) * 0.18
      );
      const sc = (sm.isPie ? 0.55 : 0.95) + sm.life * (sm.isPie ? 1.55 : 2.6);
      sm.sp.scale.set(sc, sc, 1);
      const fade = Math.sin(sm.life * Math.PI);
      sm.mat.opacity = fade * (sm.isPie ? (0.22 + pieState.boost * 0.26) : 0.16);
    }

    // 7. 樟木老井辘轳旋转打水动画状态机
    if (wellState.active) {
      wellState.timer += dt;
      const t = wellState.timer;
      if (t < 1.5) {
        // 顺转拉起水桶
        const p = t / 1.5;
        const ease = 1 - Math.pow(1 - p, 2);
        wellWindlass.rotation.x = ease * Math.PI * 6.0;
        wellBucket.position.y = 0.52 + ease * 1.08;
      } else if (t < 2.35) {
        // 停在井口微晃并飞溅水珠
        if (!wellState.splashed) {
          wellState.splashed = true;
          spawnBurst({ x: -7.0, y: 1.72, z: -3.6, count: 14, color: 0xbae6fd, speedY: 2.6, spread: 1.35, grav: -6.2, maxAge: 1.05, scale: 0.72 });
        }
        wellBucket.position.y = 1.6 + Math.sin((t - 1.5) * 14) * 0.03;
        wellBucket.rotation.z = Math.sin((t - 1.5) * 12) * 0.08;
      } else if (t < 3.45) {
        // 缓缓放回井内
        const p = (t - 2.35) / 1.1;
        wellWindlass.rotation.x = (1 - p) * Math.PI * 6.0;
        wellBucket.position.y = 1.6 - p * 0.68;
        wellBucket.rotation.z *= 0.85;
      } else {
        wellState.active = false;
        wellBucket.position.y = 0.92;
        wellBucket.rotation.z = 0;
      }
      const ropeLen = Math.max(0.25, 2.32 - (wellBucket.position.y + 0.22));
      wellRope.scale.y = ropeLen;
      wellRope.position.y = 2.32 - ropeLen * 0.5;
    }

    // 8. 古樟树树冠与祈福木牌摇曳发光
    if (camphorState.boost > 0.005) camphorState.boost = Math.max(0, camphorState.boost - dt * 0.3);
    camphorCanopy.rotation.z = Math.sin(elapsed * 1.05) * (0.02 + wind * 0.04 + camphorState.boost * 0.045);
    wishBaseMat.emissiveIntensity = 0.08 + warmNeed * 0.14 + camphorState.boost * 1.45;
    camphorWarmLight.intensity = 1.1 + warmNeed * 0.9 + camphorState.boost * 2.6;
    for (const wp of wishPlaques) {
      const amp = 0.06 + wind * 0.14 + camphorState.boost * 0.34;
      wp.group.rotation.z = Math.sin(elapsed * (2.6 + camphorState.boost * 4.0) + wp.phase) * amp;
    }

    // 9. 发光草叶小船清溪漂流物理与波光跟随
    let latestBoat = null;
    for (const b of boatPool) {
      if (!b.active) continue;
      b.age += dt;
      b.x += b.speed * dt;
      if (b.x > 26) b.x = -26; // 顺流循环，生生不息
      const driftZ = Math.sin(elapsed * 0.65 + b.phase) * 0.32;
      const bobY = -0.37 + Math.sin(elapsed * 2.4 + b.phase) * 0.045;
      let popOffset = 0;
      if (b.launchPop > 0) {
        b.launchPop = Math.max(0, b.launchPop - dt * 2.2);
        popOffset = Math.sin(b.launchPop * Math.PI) * 0.28;
      }
      b.group.position.set(b.x, bobY + popOffset, b.z + driftZ);
      b.group.rotation.z = Math.sin(elapsed * 2.1 + b.phase) * 0.11;
      b.group.rotation.x = Math.cos(elapsed * 1.8 + b.phase) * 0.07;
      b.group.rotation.y = Math.cos(elapsed * 0.65 + b.phase) * 0.16;
      const glowPulse = 0.78 + 0.22 * Math.sin(elapsed * 3.8 + b.phase);
      b.spMat.opacity = Math.min(0.68, (0.38 + warmNeed * 0.24) * glowPulse);
      const hs = (0.78 + warmNeed * 0.22) * glowPulse;
      b.halo.scale.set(hs, hs, 1);
      if (!latestBoat || b.age < latestBoat.age) latestBoat = b;
    }
    if (latestBoat) {
      activeBoatLight.position.set(latestBoat.group.position.x, 0.12, latestBoat.group.position.z);
      activeBoatLight.intensity = 1.2 + warmNeed * 1.4;
    }

    // 10. 通用爆发粒子物理（水珠、香气光尘、樟叶）
    for (const p of burstParticles) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy += p.grav * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.spin * dt;
      p.mesh.rotation.y += p.spin * 0.8 * dt;
      p.mat.opacity = 1.0 - p.age / p.maxAge;
    }
  }

  return {
    group: root,
    portals: portalPack.portals,
    spawns: portalPack.spawns,
    interactables,
    update,
    dispose() {
      tracker.dispose();
    },
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["chenglan_town"] = { SCENE_META: SCENE_META, buildScene: buildScene };
})(window);
