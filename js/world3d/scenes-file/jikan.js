(function(global){
'use strict';
/**
 * jikan.js
 * 区域 8 · 澄岚镇与北境旅途 · 第 3 场景：澄岚镇 · 霁馆剑道庭院
 * 严格遵循 5 阶段只增不减打磨法（精制 → 再精细化 → 高质量化 → 创意化 → 检查）
 * 电影级 Ultra-Detailed HD-2D 3D 场景 ES 模块
 */

const SCENE_META = Object.freeze({
  id: 'jikan',
  name: '澄岚镇 · 霁馆剑道庭院',
  subtitle: '木构剑馆、围炉茶香、竹剑架、草叶风铃与暖雪廊檐',
  region: 'journey',
  squad: 8,
  isInterior: true,
  defaultTime: 'dusk',
  defaultWeather: 'clear',
  leafType: 'snow',
  walkBounds: { minX: -16, maxX: 16, minZ: -2.4, maxZ: 2.8 },
  camera: { height: 4.7, dist: 13.8, fov: 36, lookY: 2.0, minX: -11.0, maxX: 11.0 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['竹剑素振演练·剑风弧光与旋雪清音', '围炉煎茶与十五岁生日麦饼暖光'],
});

function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();
  root.name = 'scene_jikan';

  // ---------------------------------------------------------------------------
  // 内部辅助函数：确定性随机、共享纹理安全克隆（绝不污染/销毁 worldTex）与 Canvas 纹理构建
  // ---------------------------------------------------------------------------
  let rngState = 20250815;
  const rand = () => {
    rngState = (rngState * 16807) % 2147483647;
    return (rngState - 1) / 2147483646;
  };

  function cloneTexRepeat(srcTex, rx, ry) {
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  function makeCanvasTex(w, h, drawFn, { repeat = false, rx = 1, ry = 1 } = {}) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d');
    drawFn(g, w, h);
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

  // ===========================================================================
  // PASS 1 · 精制（Architecture & Spatial Composition）
  // 完整封闭的古雅半开放剑馆空间 + 暮雪映梅后院景观幕墙 + 五大核心建筑地标 + 4 门廊出口
  // ===========================================================================

  // 1.1 共享基础材质（统一暖木 / 沧桑暗木 / 泥灰 / 石材 / 积雪）
  const paleFloorTex = cloneTexRepeat(worldTex.woodPlanks('pale').map, 7, 2.4);
  const warmVerandaTex = cloneTexRepeat(worldTex.woodPlanks('warm').map, 8, 1.2);
  const darkBeamTex = cloneTexRepeat(worldTex.woodPlanks('dark').map, 4, 1);
  const cobbleMapTex = cloneTexRepeat(worldTex.wetCobble().map, 10, 3);
  const cobbleRoughTex = cloneTexRepeat(worldTex.wetCobble().roughnessMap, 10, 3);
  const warmStoneTex = cloneTexRepeat(worldTex.stoneWall('warm'), 6, 1.6);
  const darkRoofTex = cloneTexRepeat(worldTex.slateRoof('#222a38'), 12, 3);
  const timberPlasterTex = cloneTexRepeat(worldTex.halfTimberWall('#e8dfd0', '#3d2a1e'), 4, 1.5);

  const paleWoodFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: paleFloorTex,
    color: 0xf4e4cb,
    roughness: 0.36,
    metalness: 0.06,
  }));
  const warmWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: warmVerandaTex,
    color: 0xd6a676,
    roughness: 0.48,
    metalness: 0.04,
  }));
  const darkCedarMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: darkBeamTex,
    color: 0x4b3324,
    roughness: 0.72,
    metalness: 0.05,
  }));
  const agedBeamMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x352318,
    roughness: 0.78,
    metalness: 0.04,
  }));
  const plasterWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: timberPlasterTex,
    color: 0xdfd3be,
    roughness: 0.88,
  }));
  const plainPlasterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6dbc6,
    roughness: 0.9,
  }));
  const roofSlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: darkRoofTex,
    color: 0x2c3648,
    roughness: 0.74,
    metalness: 0.12,
  }));
  const stonePlinthMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: warmStoneTex,
    color: 0xc2b9aa,
    roughness: 0.82,
    metalness: 0.04,
  }));
  const courtyardCobbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cobbleMapTex,
    roughnessMap: cobbleRoughTex,
    color: 0xb6c0cc,
    roughness: 0.68,
    metalness: 0.08,
  }));
  const snowGroundMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6effa,
    roughness: 0.76,
    metalness: 0.04,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x232830,
    roughness: 0.42,
    metalness: 0.82,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcfa452,
    roughness: 0.34,
    metalness: 0.84,
  }));

  // 1.2 演武松木地板、外延暖木廊道与前后石砌庭院台基（留足安全余量，绝不露底穿帮）
  const dojoFloor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(34.6, 8.2)), paleWoodFloorMat);
  dojoFloor.rotation.x = -Math.PI * 0.5;
  dojoFloor.position.set(0, 0, -1.6);
  dojoFloor.receiveShadow = true;
  root.add(dojoFloor);

  // 前廊暖色木板（与演武地板拼接过渡）
  const frontVeranda = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 0.16, 1.95)), warmWoodMat);
  frontVeranda.position.set(0, -0.072, 2.75);
  frontVeranda.receiveShadow = true;
  root.add(frontVeranda);

  // 后廊临雪缘侧横梁与木台边
  const rearVerandaEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.0, 0.28, 0.42)), darkCedarMat);
  rearVerandaEdge.position.set(0, -0.11, -5.58);
  rearVerandaEdge.receiveShadow = true;
  root.add(rearVerandaEdge);

  // 前景石砌庭院宽台基（向相机下方自然延展，杜绝露黑底）
  const frontStoneApron = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(72, 14)), courtyardCobbleMat);
  frontStoneApron.rotation.x = -Math.PI * 0.5;
  frontStoneApron.position.set(0, -0.18, 9.2);
  frontStoneApron.receiveShadow = true;
  root.add(frontStoneApron);

  const frontStepCurb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(37.6, 0.22, 0.55)), stonePlinthMat);
  frontStepCurb.position.set(0, -0.09, 3.88);
  frontStepCurb.receiveShadow = true;
  root.add(frontStepCurb);

  // 左右外延石雪过渡地面（覆盖两侧门廊之外视野）
  [-25.5, 25.5].forEach((sx) => {
    const sideApron = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(19, 34)), snowGroundMat);
    sideApron.rotation.x = -Math.PI * 0.5;
    sideApron.position.set(sx, -0.22, -1.5);
    sideApron.receiveShadow = true;
    root.add(sideApron);
  });

  // 1.3 挑高木构人字梁柱、椽条与深色瓦檐顶棚（完整包裹上方空间）
  const roofGroup = new THREE.Group();
  root.add(roofGroup);

  const pillarXs = [-16.3, -12.6, -9.2, -3.55, 3.55, 8.5, 12.6, 16.3];
  const pillarGeo = tracker.geo(new THREE.BoxGeometry(0.36, 5.7, 0.36));
  const pillarBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.26, 0.32, 0.24, 8));
  pillarXs.forEach((px) => {
    // 后廊柱列
    const pRear = new THREE.Mesh(pillarGeo, darkCedarMat);
    pRear.position.set(px, 2.85, -5.35);
    pRear.castShadow = true;
    const baseRear = new THREE.Mesh(pillarBaseGeo, stonePlinthMat);
    baseRear.position.set(px, 0.12, -5.35);
    roofGroup.add(pRear, baseRear);

    // 前廊檐柱（避开中景视野，保留两侧与中偏角支撑）
    if (Math.abs(px) >= 8.4) {
      const pFront = new THREE.Mesh(pillarGeo, darkCedarMat);
      pFront.position.set(px, 2.85, 3.55);
      pFront.castShadow = true;
      const baseFront = new THREE.Mesh(pillarBaseGeo, stonePlinthMat);
      baseFront.position.set(px, 0.04, 3.55);
      roofGroup.add(pFront, baseFront);
    }

    // 纵向过梁与人字屋架斜梁
    const tieBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.3, 0.34, 10.6)), agedBeamMat);
    tieBeam.position.set(px, 5.55, -0.7);
    roofGroup.add(tieBeam);

    const kingPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 2.55, 0.24)), agedBeamMat);
    kingPost.position.set(px, 6.85, -0.7);
    roofGroup.add(kingPost);

    [-1, 1].forEach((dir) => {
      const rafter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.24, 6.4)), agedBeamMat);
      rafter.position.set(px, 6.85, -0.7 + dir * 2.75);
      rafter.rotation.x = dir * 0.44;
      roofGroup.add(rafter);
    });
  });

  // 贯通横向大梁、檐枋与前檐遮挡板
  const purlinSpecs = [
    [0, 5.45, -5.35, 35.6, 0.36, 0.38],
    [0, 5.65, 3.65, 36.2, 0.38, 0.4],
    [0, 8.12, -0.7, 36.0, 0.42, 0.42],
    [0, 6.82, -3.15, 35.8, 0.26, 0.28],
    [0, 6.82, 1.85, 35.8, 0.26, 0.28],
  ];
  purlinSpecs.forEach(([x, y, z, w, h, d]) => {
    const beam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, d)), agedBeamMat);
    beam.position.set(x, y, z);
    roofGroup.add(beam);
  });

  // 细密檐椽排布（InstancedMesh 打造古建屋檐韵律感）
  const rafterCount = 46;
  const rafterSmallGeo = tracker.geo(new THREE.BoxGeometry(0.09, 0.12, 6.8));
  const rafterInst = new THREE.InstancedMesh(rafterSmallGeo, darkCedarMat, rafterCount * 2);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < rafterCount; i++) {
    const rx = -17.4 + (i / (rafterCount - 1)) * 34.8;
    dummy.position.set(rx, 6.9, -3.55);
    dummy.rotation.set(-0.44, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rafterInst.setMatrixAt(i * 2, dummy.matrix);

    dummy.position.set(rx, 6.9, 2.15);
    dummy.rotation.set(0.44, 0, 0);
    dummy.updateMatrix();
    rafterInst.setMatrixAt(i * 2 + 1, dummy.matrix);
  }
  rafterInst.instanceMatrix.needsUpdate = true;
  roofGroup.add(rafterInst);

  // 双坡木板屋顶内衬 + 瓦檐挑出 + 相机上方防漏黑封顶
  const backRoofSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(38.4, 0.22, 6.9)), roofSlateMat);
  backRoofSlope.position.set(0, 7.05, -3.6);
  backRoofSlope.rotation.x = -0.44;
  const frontRoofSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(38.4, 0.22, 7.6)), roofSlateMat);
  frontRoofSlope.position.set(0, 6.95, 2.45);
  frontRoofSlope.rotation.x = 0.44;
  const frontOverhangSeal = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(54, 10)), agedBeamMat);
  frontOverhangSeal.rotation.x = Math.PI * 0.5;
  frontOverhangSeal.position.set(0, 6.35, 9.2);
  roofGroup.add(backRoofSlope, frontRoofSlope, frontOverhangSeal);

  // 1.4 左右包裹墙面、细密暖光障子格栅门与 4 个出口建筑门廊
  const shojiTex = makeCanvasTex(256, 256, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#fff3cf');
    grad.addColorStop(0.55, '#f6c878');
    grad.addColorStop(1, '#d99848');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    // 宣纸微纤维质感
    for (let i = 0; i < 420; i++) {
      g.fillStyle = 'rgba(255,250,235,0.14)';
      g.fillRect(rand() * w, rand() * h, 14, 1.4);
    }
    // 纵横木格栅
    g.fillStyle = '#3b2618';
    for (let x = 0; x <= w; x += 32) g.fillRect(x - 2, 0, 4, h);
    for (let y = 0; y <= h; y += 32) g.fillRect(0, y - 2, w, 4);
    g.lineWidth = 10;
    g.strokeStyle = '#2d1c12';
    g.strokeRect(5, 5, w - 10, h - 10);
  });

  const shojiWarmMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: shojiTex,
    emissiveMap: shojiTex,
    emissive: new THREE.Color(0xffb85c),
    emissiveIntensity: 0.72,
    roughness: 0.65,
  }));

  // 构造带题字门牌的木构门廊函数
  function buildDoorSignTex(line1, line2) {
    return makeCanvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#3c2718';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#c89e52';
      g.lineWidth = 5;
      g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#f6e4ba';
      g.font = 'bold 30px "STKaiti", "KaiTi", Georgia, serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(line1, w * 0.5, h * 0.38);
      g.fillStyle = '#d6be8e';
      g.font = '20px "STKaiti", "KaiTi", Georgia, serif';
      g.fillText(line2, w * 0.5, h * 0.74);
    });
  }

  function buildCourtyardDoorway({ x, z, rotY, title, sub, accentHex, style = 'gate' }) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    // 门框双柱 + 过梁 + 飞檐小顶
    [-0.98, 0.98].forEach((px) => {
      const p = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 3.15, 0.24)), darkCedarMat);
      p.position.set(px, 1.575, 0);
      g.add(p);
    });
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.55, 0.24, 0.34)), agedBeamMat);
    lintel.position.set(0, 3.15, 0);
    g.add(lintel);

    const eaveRoof = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.85, 0.14, 1.05)), roofSlateMat);
    eaveRoof.position.set(0, 3.42, 0.12);
    eaveRoof.rotation.x = 0.2;
    g.add(eaveRoof);

    // 门后透出柔和引路光幕
    const glowMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
    }));
    const backdrop = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.76, 2.95)), glowMat);
    backdrop.position.set(0, 1.48, -0.18);
    g.add(backdrop);

    // 半掩双扇木门或竹格梅门
    const leafMat = style === 'wicket' ? warmWoodMat : darkCedarMat;
    [-1, 1].forEach((s) => {
      const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 2.86, 0.08)), leafMat);
      leaf.position.set(s * 0.72, 1.44, 0.16);
      leaf.rotation.y = s * 0.58;
      g.add(leaf);
    });

    // 门槛与台阶
    if (style === 'steps') {
      for (let i = 0; i < 3; i++) {
        const st = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.9, 0.12, 0.38)), warmWoodMat);
        st.position.set(0, 0.06 + i * 0.06, -0.12 + i * 0.28);
        g.add(st);
      }
    } else {
      const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.15, 0.14, 0.56)), stonePlinthMat);
      sill.position.set(0, 0.07, 0.12);
      g.add(sill);
    }

    // 题字木牌
    const signTex = buildDoorSignTex(title, sub);
    const signMat = tracker.mat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.65 }));
    const sign = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.56, 0.06)), signMat);
    sign.position.set(0, 3.06, 0.22);
    g.add(sign);

    root.add(g);
    return g;
  }

  // 左右侧墙封堵（留门洞且外部再包覆外墙防穿帮）
  [-16.55, 16.55].forEach((wx) => {
    const signX = wx < 0 ? 1 : -1;
    // 上半泥灰木构墙体 + 高格窗
    const upperWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 3.2, 10.6)), plasterWallMat);
    upperWall.position.set(wx, 4.9, -0.6);
    root.add(upperWall);

    // 两侧夹道中柱段墙体
    const midWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.3, 3.3, 1.2)), plasterWallMat);
    midWall.position.set(wx, 1.65, -0.25);
    root.add(midWall);

    // 侧壁后段障子透光窗
    const sideShoji = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.2, 2.3)), shojiWarmMat);
    sideShoji.position.set(wx + signX * 0.18, 2.1, -3.95);
    sideShoji.rotation.y = signX * Math.PI * 0.5;
    root.add(sideShoji);

    // 门外再封一层深蓝夜雪背景壁（确保斜视门洞永不漏黑）
    const outerBoxWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.5, 11.5, 22)), plainPlasterMat);
    outerBoxWall.position.set(wx - signX * 5.8, 5.2, -3.5);
    root.add(outerBoxWall);
  });

  // 4 个出口精准呼应建筑门廊
  buildCourtyardDoorway({ x: -16.2, z: 0.9, rotY: Math.PI * 0.5, title: '澄岚水街', sub: '前院木廊门', accentHex: 0xf59e0b, style: 'gate' });
  buildCourtyardDoorway({ x: -16.2, z: -1.6, rotY: Math.PI * 0.5, title: '冒险者公会', sub: '侧廊石径门', accentHex: 0xfbbf24, style: 'gate' });
  buildCourtyardDoorway({ x: 16.2, z: -1.4, rotY: -Math.PI * 0.5, title: '澄岚北林', sub: '东侧后门木阶', accentHex: 0x34d399, style: 'steps' });
  buildCourtyardDoorway({ x: 16.2, z: 1.5, rotY: -Math.PI * 0.5, title: '萤尾羊山丘', sub: '后坡梅林小门', accentHex: 0xa7f3d0, style: 'wicket' });

  // 1.5 景深后方「暮雪映梅后院景观幕墙」（完全封闭的雪院盒子 + GLSL 动态暮空寒月背板）
  const gardenGroup = new THREE.Group();
  root.add(gardenGroup);

  // 轻微起伏的雪地庭院地面
  const snowFieldGeo = tracker.geo(new THREE.PlaneGeometry(78, 13.8, 36, 12));
  snowFieldGeo.rotateX(-Math.PI * 0.5);
  const sfPos = snowFieldGeo.attributes.position;
  for (let i = 0; i < sfPos.count; i++) {
    const sx = sfPos.getX(i);
    const sz = sfPos.getZ(i);
    const mound = Math.sin(sx * 0.24) * 0.16 + Math.cos(sz * 0.52 + sx * 0.1) * 0.14;
    sfPos.setY(i, mound);
  }
  snowFieldGeo.computeVertexNormals();
  const snowField = new THREE.Mesh(snowFieldGeo, snowGroundMat);
  snowField.position.set(0, -0.28, -12.3);
  snowField.receiveShadow = true;
  gardenGroup.add(snowField);

  // 庭院围墙（白泥墙 + 青灰压顶瓦 + 木柱）
  const gardenWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58, 2.55, 0.42)), plainPlasterMat);
  gardenWall.position.set(0, 0.95, -14.1);
  const wallCoping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58.6, 0.26, 0.72)), roofSlateMat);
  wallCoping.position.set(0, 2.32, -14.1);
  const wallSnowTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58.4, 0.12, 0.54)), snowGroundMat);
  wallSnowTrim.position.set(0, 2.48, -14.1);
  gardenGroup.add(gardenWall, wallCoping, wallSnowTrim);

  // 远景雪山剪影（在庭院围墙与暮空幕墙之间营造映画纵深）
  const ridgeMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x243456 }));
  const ridgeSpecs = [
    [-22, 4.2, -15.9, 18, 6.2],
    [-8, 5.1, -16.1, 22, 7.6],
    [7, 4.6, -15.8, 20, 6.8],
    [22, 5.4, -16.2, 22, 8.0],
  ];
  ridgeSpecs.forEach(([rx, ry, rz, rw, rh]) => {
    const cone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(rw * 0.55, rh, 4)), ridgeMat);
    cone.position.set(rx, ry, rz);
    cone.rotation.y = Math.PI * 0.25;
    cone.scale.set(1.5, 1, 0.25);
    gardenGroup.add(cone);
  });

  // 全包围暮雪天穹幕墙（自定义 GLSL Shader，响应昼夜与闪电，完全取代被关闭的 skyDome！）
  const skyWallMat = tracker.mat(new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTop: { value: new THREE.Color(0x162246) },
      uMid: { value: new THREE.Color(0x4b426c) },
      uHor: { value: new THREE.Color(0xd99b88) },
      uTime: { value: 0 },
      uNight: { value: 0.35 },
      uFlash: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHor;
      uniform float uTime;
      uniform float uNight;
      uniform float uFlash;
      varying vec2 vUv;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      void main() {
        float h = clamp(vUv.y, 0.0, 1.0);
        vec3 col = mix(uHor, uMid, smoothstep(0.05, 0.42, h));
        col = mix(col, uTop, smoothstep(0.38, 0.92, h));
        // 柔和飘动云霭
        float cloud = sin(vUv.x * 16.0 + uTime * 0.08) * cos(vUv.y * 9.0 - uTime * 0.04);
        col += vec3(0.08, 0.09, 0.14) * max(0.0, cloud) * smoothstep(0.18, 0.65, h);
        // 寒月与冷辉光晕
        vec2 moonPos = vec2(0.62, 0.62);
        vec2 d = (vUv - moonPos) * vec2(2.6, 1.0);
        float mr = length(d);
        float moonHalo = exp(-mr * mr * 36.0) * (0.28 + uNight * 0.55);
        float moonDisc = (1.0 - smoothstep(0.045, 0.055, mr)) * (0.35 + uNight * 0.65);
        col += vec3(0.86, 0.93, 1.0) * (moonHalo + moonDisc * 0.95);
        // 繁星闪烁
        vec2 grid = floor(vUv * vec2(120.0, 52.0));
        float st = hash(grid);
        if (st > 0.985 && h > 0.36) {
          float tw = 0.55 + 0.45 * sin(uTime * 2.4 + st * 90.0);
          col += vec3(0.85, 0.93, 1.0) * tw * (0.22 + uNight * 0.78);
        }
        col += vec3(0.65, 0.78, 0.96) * uFlash * 0.55;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const rearSkyBackdrop = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(88, 28)), skyWallMat);
  rearSkyBackdrop.position.set(0, 10.5, -17.4);
  const skyCap = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(88, 16)), tracker.mat(new THREE.MeshBasicMaterial({ color: 0x162246, side: THREE.DoubleSide })));
  skyCap.rotation.x = Math.PI * 0.5;
  skyCap.position.set(0, 19.5, -10.5);
  gardenGroup.add(rearSkyBackdrop, skyCap);

  // 傲雪红梅树构建函数（虬曲深枝 + 雪团 + 多层次绯红/浅粉红梅花簇）
  const plumCanopies = [];
  function createSnowPlumTree(x, z, scale = 1.0, seed = 1) {
    const g = new THREE.Group();
    g.position.set(x, -0.25, z);
    const barkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2d1f1d, roughness: 0.92 }));
    const trunk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11 * scale, 0.24 * scale, 2.7 * scale, 7)), barkMat);
    trunk.position.y = 1.3 * scale;
    trunk.rotation.z = (seed % 2 === 0 ? 1 : -1) * 0.14;
    g.add(trunk);

    const canopy = new THREE.Group();
    canopy.position.set(0, 2.35 * scale, 0);
    g.add(canopy);

    const branchAngles = [
      [-1.1, 0.6, 0.3, 0.65, 0.2],
      [1.2, 0.8, -0.2, -0.68, -0.15],
      [-0.5, 1.45, -0.45, 0.34, -0.3],
      [0.7, 1.35, 0.5, -0.42, 0.25],
      [0.0, 1.7, 0.0, 0.08, 0.1],
    ];
    const plumCols = [0x9f1239, 0xe11d48, 0xf43f5e, 0xfb7185, 0xfecdd3];
    branchAngles.forEach(([bx, by, bz, rz, rx], idx) => {
      const br = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04 * scale, 0.085 * scale, 1.85 * scale, 6)), barkMat);
      br.position.set(bx * 0.48 * scale, by * 0.45 * scale, bz * 0.48 * scale);
      br.rotation.set(rx, 0, rz);
      canopy.add(br);

      for (let k = 0; k < 3; k++) {
        const col = plumCols[(idx + k + seed) % plumCols.length];
        const bMat = tracker.mat(new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.14,
          roughness: 0.72,
          flatShading: true,
        }));
        const puff = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry((0.46 + (k % 2) * 0.16) * scale, 1)), bMat);
        puff.position.set((bx + (k - 1) * 0.36) * scale, (by + 0.38 + (k % 2) * 0.22) * scale, (bz + (k - 1) * 0.22) * scale);
        puff.scale.set(1.2, 0.72, 1.05);
        canopy.add(puff);
      }
      // 梅枝顶端的柔软积雪团
      const cap = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.32 * scale, 1)), snowGroundMat);
      cap.position.set(bx * scale, (by + 0.66) * scale, bz * scale);
      cap.scale.set(1.3, 0.45, 1.0);
      canopy.add(cap);
    });

    gardenGroup.add(g);
    plumCanopies.push({ canopy, seed });
    return g;
  }

  createSnowPlumTree(-6.8, -8.8, 1.28, 1);
  createSnowPlumTree(-1.4, -11.4, 1.15, 2);
  createSnowPlumTree(6.1, -8.5, 1.32, 3);
  createSnowPlumTree(11.6, -11.0, 1.2, 4);
  // 两侧廊外点缀雪松
  const snowPineL = H.createStylizedTree(tracker, { style: 'snowPine', scale: 1.05, seed: 11 });
  snowPineL.group.position.set(-13.8, -0.3, -11.6);
  const snowPineR = H.createStylizedTree(tracker, { style: 'snowPine', scale: 1.1, seed: 17 });
  snowPineR.group.position.set(14.8, -0.3, -12.0);
  gardenGroup.add(snowPineL.group, snowPineR.group);

  // 后廊木框格栅与半开拉门（把暮雪映梅后院框成一幅流动水墨画卷）
  const backTransom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.2, 0.78, 0.18)), darkCedarMat);
  backTransom.position.set(0, 5.0, -5.32);
  root.add(backTransom);
  // 左右尽头半掩透光障子拉门
  [-14.4, -11.1, 14.3].forEach((sx) => {
    const panel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2, 4.55, 0.1)), shojiWarmMat);
    panel.position.set(sx, 2.28, -5.28);
    root.add(panel);
  });

  // ---------------------------------------------------------------------------
  // 1.6 五大核心叙事主体建筑群
  // ---------------------------------------------------------------------------

  // ① 堂前正中（x: 0, z: -4.8）：「霁馆」金漆沧桑木匾 + 「静水映霜」水墨卷轴 + 木神龛
  const shrineGroup = new THREE.Group();
  shrineGroup.position.set(0, 0, -4.85);
  root.add(shrineGroup);

  const alcoveBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.9, 5.2, 0.24)), plasterWallMat);
  alcoveBack.position.set(0, 2.6, -0.28);
  const alcoveDais = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.7, 0.28, 1.25)), darkCedarMat);
  alcoveDais.position.set(0, 0.14, 0.34);
  const altarTable = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.6, 0.56, 0.68)), agedBeamMat);
  altarTable.position.set(0, 0.56, 0.24);
  shrineGroup.add(alcoveBack, alcoveDais, altarTable);

  // 「霁馆」高精金漆沧桑书法木匾
  const plaqueTex = makeCanvasTex(512, 224, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#2a1a12');
    bg.addColorStop(0.5, '#1e120c');
    bg.addColorStop(1, '#2d1c13');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    // 木纹沧桑裂痕
    for (let i = 0; i < 65; i++) {
      g.fillStyle = i % 3 === 0 ? 'rgba(218,176,96,0.06)' : 'rgba(10,5,2,0.28)';
      g.fillRect(0, rand() * h, w, 1 + rand() * 2.5);
    }
    // 外框鎏金云纹边框
    g.strokeStyle = '#cfa44c';
    g.lineWidth = 10;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.strokeStyle = '#8b682c';
    g.lineWidth = 3;
    g.strokeRect(22, 22, w - 44, h - 44);
    // 金漆大字「霁 馆」
    g.save();
    g.shadowColor = 'rgba(255,212,115,0.45)';
    g.shadowBlur = 12;
    const gold = g.createLinearGradient(0, 42, 0, 182);
    gold.addColorStop(0, '#fff3bf');
    gold.addColorStop(0.45, '#e8be63');
    gold.addColorStop(1, '#a97b2c');
    g.fillStyle = gold;
    g.font = 'bold 116px "STKaiti", "KaiTi", "SimSun", Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('霁   馆', w * 0.5, h * 0.52);
    g.restore();
    // 左侧题跋小字与朱红印章
    g.fillStyle = '#c9a66b';
    g.font = '18px "STKaiti", "KaiTi", serif';
    ['澄', '岚', '旧', '舍'].forEach((ch, idx) => g.fillText(ch, 54, 58 + idx * 28));
    g.fillStyle = '#b91c1c';
    g.fillRect(42, 166, 24, 24);
    g.fillStyle = '#fde68a';
    g.font = 'bold 14px serif';
    g.fillText('霁', 54, 179);
  });

  const plaqueBoard = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(3.3, 1.38, 0.14)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.45, metalness: 0.25 }))
  );
  plaqueBoard.position.set(0, 4.42, 0.02);
  plaqueBoard.rotation.x = 0.14;
  shrineGroup.add(plaqueBoard);

  // 「静水映霜」水墨剑道卷轴挂画
  const scrollTex = makeCanvasTex(384, 768, (g, w, h) => {
    // 绫罗装裱边
    g.fillStyle = '#cfc3a8';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8b7756';
    g.lineWidth = 6;
    g.strokeRect(18, 28, w - 36, h - 56);
    // 宣纸画芯
    const paper = g.createLinearGradient(0, 44, 0, h - 44);
    paper.addColorStop(0, '#f4efe2');
    paper.addColorStop(0.55, '#ece4d2');
    paper.addColorStop(1, '#dfd5be');
    g.fillStyle = paper;
    g.fillRect(32, 46, w - 64, h - 92);
    // 淡墨远山与霜溪
    g.fillStyle = 'rgba(42,56,74,0.22)';
    g.beginPath();
    g.moveTo(32, 440);
    g.quadraticCurveTo(130, 320, 210, 405);
    g.quadraticCurveTo(295, 290, w - 32, 390);
    g.lineTo(w - 32, 480);
    g.lineTo(32, 480);
    g.closePath();
    g.fill();
    // 静水墨波
    g.strokeStyle = 'rgba(54,74,98,0.34)';
    g.lineWidth = 2.5;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.moveTo(56 + i * 16, 520 + i * 24);
      g.quadraticCurveTo(192, 510 + i * 24, 320 - i * 14, 525 + i * 24);
      g.stroke();
    }
    // 墨梅一枝与红梅点点
    g.strokeStyle = '#241c1a';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(352, 220);
    g.quadraticCurveTo(270, 250, 210, 310);
    g.moveTo(276, 246);
    g.quadraticCurveTo(255, 200, 220, 175);
    g.stroke();
    [[212, 308], [244, 276], [280, 248], [225, 180], [260, 204]].forEach(([mx, my]) => {
      g.fillStyle = '#be123c';
      g.beginPath();
      g.arc(mx, my, 8, 0, Math.PI * 2);
      g.fill();
    });
    // 竖排墨书「静水映霜」
    g.fillStyle = '#1d1b1a';
    g.font = 'bold 64px "STKaiti", "KaiTi", "SimSun", serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    ['静', '水', '映', '霜'].forEach((ch, idx) => g.fillText(ch, 134, 155 + idx * 92));
    // 朱红闲章
    g.fillStyle = '#b91c1c';
    g.fillRect(118, 502, 32, 32);
    g.fillStyle = '#f8fafc';
    g.font = 'bold 16px serif';
    g.fillText('霜', 134, 519);
  });

  const scrollMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.52, 2.72)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: scrollTex, roughness: 0.78 }))
  );
  scrollMesh.position.set(0, 2.38, -0.14);
  const scrollRollerTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.035, 1.72, 10)), agedBeamMat);
  scrollRollerTop.rotation.z = Math.PI * 0.5;
  scrollRollerTop.position.set(0, 3.74, -0.12);
  const scrollRollerBot = scrollRollerTop.clone();
  scrollRollerBot.position.y = 1.02;
  shrineGroup.add(scrollMesh, scrollRollerTop, scrollRollerBot);

  // 神龛瓷瓶寒梅与铜烛台
  const vaseMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xa7c4bc, roughness: 0.25, metalness: 0.1 }));
  const vase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.13, 0.42, 12)), vaseMat);
  vase.position.set(-0.78, 1.05, 0.26);
  shrineGroup.add(vase);
  const twigMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b261d, roughness: 0.85 }));
  const twig = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.024, 0.75, 6)), twigMat);
  twig.position.set(-0.74, 1.48, 0.26);
  twig.rotation.z = -0.3;
  shrineGroup.add(twig);
  const bloomMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0x881337, emissiveIntensity: 0.22 }));
  [[-0.62, 1.62, 0.28], [-0.84, 1.54, 0.24], [-0.66, 1.78, 0.24]].forEach(([bx, by, bz]) => {
    const fl = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.055, 7, 7)), bloomMat);
    fl.position.set(bx, by, bz);
    shrineGroup.add(fl);
  });

  const shrineCandles = [];
  [-0.36, 0.36].forEach((cx) => {
    const stick = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.06, 0.26, 8)), brassMat);
    stick.position.set(cx, 0.97, 0.3);
    const fl = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(0.032, 0.11, 7)),
      tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf7a }))
    );
    fl.position.set(cx, 1.15, 0.3);
    shrineGroup.add(stick, fl);
    shrineCandles.push(fl);
  });

  // ② 左侧演武区（x: -6.2, z: -3.6）：竹剑架（6把绑绳竹剑） + 黑漆剑枕「乌木鞘铁剑」（x: -8.6, z: -3.45）
  const bambooMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd8be78, roughness: 0.52, metalness: 0.06 }));
  const gripWrapMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf4eee1, roughness: 0.85 }));
  const leatherGuardMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c3621, roughness: 0.72 }));

  function createShinaiMesh() {
    const sg = new THREE.Group();
    const blade = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.032, 1.48, 8)), bambooMat);
    blade.position.y = 0.96;
    const handle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.036, 0.44, 8)), gripWrapMat);
    handle.position.y = 0.08;
    const guard = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.095, 0.028, 12)), leatherGuardMat);
    guard.position.y = 0.31;
    // 竹剑中结与剑先皮套
    const midKnot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.031, 0.031, 0.06, 8)), gripWrapMat);
    midKnot.position.y = 1.15;
    const tipCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.028, 0.1, 8)), gripWrapMat);
    tipCap.position.y = 1.72;
    sg.add(blade, handle, guard, midKnot, tipCap);
    return sg;
  }

  const shinaiRack = new THREE.Group();
  shinaiRack.position.set(-6.2, 0, -3.65);
  root.add(shinaiRack);

  [-1.15, 1.15].forEach((rx) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 1.45, 0.14)), darkCedarMat);
    post.position.set(rx, 0.72, 0);
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.12, 0.68)), darkCedarMat);
    foot.position.set(rx, 0.06, 0);
    shinaiRack.add(post, foot);
  });
  [0.24, 1.24].forEach((ry) => {
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.45, 0.1, 0.14)), warmWoodMat);
    rail.position.set(0, ry, 0);
    shinaiRack.add(rail);
  });

  const rackShinais = [];
  for (let i = 0; i < 6; i++) {
    const sh = createShinaiMesh();
    sh.position.set(-0.88 + i * 0.35, 0.18, 0.06 + (i % 2) * 0.05);
    sh.rotation.set(0.12, 0, (i - 2.5) * 0.035);
    shinaiRack.add(sh);
    rackShinais.push(sh);
  }

  // 黑漆剑枕 + 老霁赠予的「乌木鞘铁剑」（可微出鞘三寸！）
  const ebonyStand = new THREE.Group();
  ebonyStand.position.set(-8.6, 0, -3.45);
  root.add(ebonyStand);

  const lacquerMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x16141a, roughness: 0.22, metalness: 0.35 }));
  const pedestal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 0.56, 0.68)), darkCedarMat);
  pedestal.position.y = 0.28;
  const standBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.08, 0.34)), lacquerMat);
  standBase.position.y = 0.6;
  [-0.42, 0.42].forEach((cx) => {
    const cradle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.46, 0.22)), lacquerMat);
    cradle.position.set(cx, 0.82, 0);
    ebonyStand.add(cradle);
  });
  ebonyStand.add(pedestal, standBase);

  // 剑鞘固定在剑枕上，剑身+护手+剑柄为可滑动子组
  const ebonyScabbard = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.18, 0.072, 0.055)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x141318, roughness: 0.28, metalness: 0.42 }))
  );
  ebonyScabbard.position.set(-0.18, 1.06, 0.02);
  const scabbardBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.082, 0.064)), brassMat);
  scabbardBand.position.set(0.36, 1.06, 0.02);
  ebonyStand.add(ebonyScabbard, scabbardBand);

  const ebonySwordSlide = new THREE.Group();
  ebonySwordSlide.position.set(0.4, 1.06, 0.02);
  ebonyStand.add(ebonySwordSlide);

  const steelBladeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.22,
    roughness: 0.14,
    metalness: 0.94,
  }));
  const ironBlade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.048, 0.018)), steelBladeMat);
  ironBlade.position.x = -0.44;
  const ironTsuba = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.085, 0.026, 12)), ironMat);
  ironTsuba.rotation.z = Math.PI * 0.5;
  ironTsuba.position.x = 0.02;
  const hempGrip = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.36, 0.056, 0.044)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6b5c49, roughness: 0.9 }))
  );
  hempGrip.position.x = 0.21;
  const pommel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.064, 0.05)), ironMat);
  pommel.position.x = 0.4;
  ebonySwordSlide.add(ironBlade, ironTsuba, hempGrip, pommel);

  // 剑锋寒芒光带（微出鞘时绽放凛冽冰蓝闪光）
  const bladeGlintMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bladeGlint = new THREE.Sprite(bladeGlintMat);
  bladeGlint.position.set(-0.18, 0.02, 0.06);
  bladeGlint.scale.set(1.2, 0.55, 1);
  ebonySwordSlide.add(bladeGlint);

  // ③ 中央暖炉区（x: 1.2, z: -2.9）：石砌方形地炉 + 炭火铁壶 + 十五岁生日麦饼 + 老霁茶桌
  const hearthGroup = new THREE.Group();
  hearthGroup.position.set(1.2, 0, -2.95);
  root.add(hearthGroup);

  // 石砌方形地炉外框与炭灰盆
  const rimThick = 0.22;
  const rimLen = 1.66;
  const rimSpecs = [
    [0, 0.18, -0.72, rimLen, 0.36, rimThick],
    [0, 0.18, 0.72, rimLen, 0.36, rimThick],
    [-0.72, 0.18, 0, rimThick, 0.36, rimLen - 0.32],
    [0.72, 0.18, 0, rimThick, 0.36, rimLen - 0.32],
  ];
  rimSpecs.forEach(([x, y, z, w, h, d]) => {
    const blk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, d)), stonePlinthMat);
    blk.position.set(x, y, z);
    blk.castShadow = true;
    hearthGroup.add(blk);
  });

  const ashPit = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.24, 0.12, 1.24)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x353230, roughness: 0.96 }))
  );
  ashPit.position.y = 0.08;
  hearthGroup.add(ashPit);

  // 通红炭块堆与跃动火焰舌
  const charcoalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a1410,
    emissive: new THREE.Color(0xff4d14),
    emissiveIntensity: 1.35,
    roughness: 0.85,
  }));
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const coal = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.11 + (i % 2) * 0.04, 0)), charcoalMat);
    coal.position.set(Math.cos(ang) * 0.24, 0.18 + (i % 3) * 0.03, Math.sin(ang) * 0.22);
    hearthGroup.add(coal);
  }

  const hearthFlames = [];
  [
    [0, 0.36, 0, 0.24, 0.56, 0xff5a1f],
    [-0.14, 0.32, 0.08, 0.17, 0.44, 0xff9a2e],
    [0.14, 0.32, -0.07, 0.16, 0.42, 0xffd25a],
    [0.02, 0.38, 0.04, 0.12, 0.36, 0xfff3b0],
  ].forEach(([fx, fy, fz, fr, fh, fc]) => {
    const fm = tracker.mat(new THREE.MeshBasicMaterial({ color: fc, transparent: true, opacity: 0.9 }));
    const cone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(fr, fh, 7)), fm);
    cone.position.set(fx, fy, fz);
    hearthGroup.add(cone);
    hearthFlames.push(cone);
  });

  // 铁三脚架与悬吊铸铁茶壶
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.02, 0.026, 1.32, 6)), ironMat);
    leg.position.set(Math.cos(a) * 0.34, 0.72, Math.sin(a) * 0.34);
    leg.rotation.set(-Math.sin(a) * 0.36, 0, Math.cos(a) * 0.36);
    hearthGroup.add(leg);
  }
  const hookChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 6)), ironMat);
  hookChain.position.set(0, 1.12, 0);
  hearthGroup.add(hookChain);

  const kettleGroup = new THREE.Group();
  kettleGroup.position.set(0, 0.82, 0);
  const kettleBody = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.22, 12, 10)), ironMat);
  kettleBody.scale.set(1.1, 0.82, 1.1);
  const kettleLid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.13, 0.04, 10)), ironMat);
  kettleLid.position.y = 0.17;
  const kettleKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 8, 8)), brassMat);
  kettleKnob.position.y = 0.21;
  const kettleSpout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.042, 0.22, 7)), ironMat);
  kettleSpout.position.set(0.22, 0.06, 0);
  kettleSpout.rotation.z = -0.78;
  const kettleHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.19, 0.016, 6, 16, Math.PI)), ironMat);
  kettleHandle.position.y = 0.11;
  kettleGroup.add(kettleBody, kettleLid, kettleKnob, kettleSpout, kettleHandle);
  hearthGroup.add(kettleGroup);

  // 铁烤网与两块金黄圆麦饼（十五岁生日饼！）
  const grillFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.025, 0.44)), ironMat);
  grillFrame.position.set(0.32, 0.39, 0.28);
  hearthGroup.add(grillFrame);

  const wheatCakeTex = makeCanvasTex(256, 256, (g, w, h) => {
    const rg = g.createRadialGradient(w * 0.5, h * 0.5, 14, w * 0.5, h * 0.5, w * 0.48);
    rg.addColorStop(0, '#f8d27d');
    rg.addColorStop(0.65, '#dfa042');
    rg.addColorStop(1, '#9c5c1c');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(w * 0.5, h * 0.5, w * 0.47, 0, Math.PI * 2);
    g.fill();
    // 烘焙焦斑与麦香纹路
    for (let i = 0; i < 28; i++) {
      const a = rand() * Math.PI * 2;
      const r = rand() * 88;
      g.fillStyle = i % 3 === 0 ? 'rgba(104,48,14,0.34)' : 'rgba(255,244,200,0.22)';
      g.beginPath();
      g.arc(w * 0.5 + Math.cos(a) * r, h * 0.5 + Math.sin(a) * r, 4 + rand() * 11, 0, Math.PI * 2);
      g.fill();
    }
  });
  const cakeMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: wheatCakeTex,
    emissive: new THREE.Color(0xff9c3b),
    emissiveIntensity: 0.16,
    roughness: 0.62,
  }));
  const birthdayCakes = [];
  [[0.18, 0.43, 0.24], [0.46, 0.43, 0.34]].forEach(([cx, cy, cz]) => {
    const cake = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.135, 0.145, 0.055, 14)), cakeMat);
    cake.position.set(cx, cy, cz);
    hearthGroup.add(cake);
    birthdayCakes.push(cake);
  });

  // 矮脚老霁茶桌（粗陶茶碗、茶罐与小烛台）
  const teaTable = new THREE.Group();
  teaTable.position.set(1.52, 0, 0.12);
  hearthGroup.add(teaTable);
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.08, 0.78)), warmWoodMat);
  tableTop.position.y = 0.42;
  teaTable.add(tableTop);
  [[-0.48, -0.3], [0.48, -0.3], [-0.48, 0.3], [0.48, 0.3]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.4, 0.08)), darkCedarMat);
    leg.position.set(lx, 0.2, lz);
    teaTable.add(leg);
  });
  const ceramicMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6f5b4b, roughness: 0.68 }));
  const teaLiquidMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb4621e, roughness: 0.15 }));
  [[-0.28, 0.14], [0.16, -0.06], [-0.04, -0.22]].forEach(([tx, tz]) => {
    const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.046, 0.09, 10)), ceramicMat);
    cup.position.set(tx, 0.505, tz);
    const tea = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.054, 10)), teaLiquidMat);
    tea.rotation.x = -Math.PI * 0.5;
    tea.position.set(tx, 0.542, tz);
    teaTable.add(cup, tea);
  });
  const teaCaddy = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.082, 0.18, 10)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b4d3e, roughness: 0.38 })));
  teaCaddy.position.set(0.36, 0.55, 0.14);
  const tableCandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.032, 0.14, 8)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 })));
  tableCandle.position.set(-0.36, 0.53, -0.16);
  const tableFlame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.024, 0.08, 6)), tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe07d })));
  tableFlame.position.set(-0.36, 0.64, -0.16);
  teaTable.add(teaCaddy, tableCandle, tableFlame);

  // ④ 廊檐正中偏右（x: 6.2, z: -2.4）：「草叶风铃」（青翠琉璃草叶 + 细铜铃 + 题诗纸签）
  const chimeAnchor = new THREE.Group();
  chimeAnchor.position.set(6.2, 4.18, -2.45);
  root.add(chimeAnchor);

  const chimeBracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 1.45, 0.14)), darkCedarMat);
  chimeBracket.position.set(0, 0.72, 0);
  const chimeArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.08, 0.08)), darkCedarMat);
  chimeArm.position.set(0, 0.02, 0);
  chimeAnchor.add(chimeBracket, chimeArm);

  const chimeSwingGroup = new THREE.Group();
  chimeSwingGroup.position.set(0, -0.02, 0);
  chimeAnchor.add(chimeSwingGroup);

  const cord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.52, 6)), gripWrapMat);
  cord.position.y = -0.26;
  const bellDome = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.24, 14, 1, true)), brassMat);
  bellDome.position.y = -0.58;
  const bellCrown = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 8, 8)), brassMat);
  bellCrown.position.y = -0.46;
  chimeSwingGroup.add(cord, bellDome, bellCrown);

  // 4 片晶莹青翠琉璃草叶吊坠
  const glassLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6ee7b7,
    emissive: new THREE.Color(0x10b981),
    emissiveIntensity: 0.42,
    roughness: 0.12,
    metalness: 0.18,
    transparent: true,
    opacity: 0.88,
  }));
  const chimeLeaves = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const leaf = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.062, 0.34, 4)), glassLeafMat);
    leaf.position.set(Math.cos(a) * 0.13, -0.82 - (i % 2) * 0.08, Math.sin(a) * 0.13);
    leaf.rotation.set(0.12, a, Math.PI + (i % 2 === 0 ? 0.15 : -0.15));
    leaf.scale.set(0.42, 1.0, 1.15);
    chimeSwingGroup.add(leaf);
    chimeLeaves.push(leaf);
  }

  // 题诗风铃纸签（Canvas 精致水墨短册）
  const slipTex = makeCanvasTex(128, 256, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#ecfdf5');
    bg.addColorStop(1, '#d1fae5');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#34d399';
    g.lineWidth = 4;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#065f46';
    g.font = 'bold 28px "STKaiti", "KaiTi", serif';
    g.textAlign = 'center';
    ['风', '过', '澄', '岚', '安', '澜'].forEach((ch, idx) => g.fillText(ch, w * 0.5, 42 + idx * 34));
  });
  const poemSlip = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.18, 0.58)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: slipTex, side: THREE.DoubleSide, roughness: 0.72 }))
  );
  poemSlip.position.set(0, -1.26, 0);
  chimeSwingGroup.add(poemSlip);

  // ⑤ 右后侧（x: 10.6, z: -4.2）：雾气氤氲的「浴房竹帘」隔间
  const bathGroup = new THREE.Group();
  bathGroup.position.set(10.6, 0, -4.35);
  root.add(bathGroup);

  const bathBackWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.1, 4.7, 0.22)), plasterWallMat);
  bathBackWall.position.set(0, 2.35, -0.95);
  const bathSideL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 4.7, 1.85)), darkCedarMat);
  bathSideL.position.set(-1.98, 2.35, 0);
  const bathSideR = bathSideL.clone();
  bathSideR.position.x = 1.98;
  const bathHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.16, 0.36, 0.24)), agedBeamMat);
  bathHeader.position.set(0, 4.45, 0.88);
  bathGroup.add(bathBackWall, bathSideL, bathSideR, bathHeader);

  // 温润桧木浴桶与蒸腾热泉水面
  const hinokiMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc99c6b, roughness: 0.45 }));
  const tubWall = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.86, 0.76, 0.84, 18, 1, true)), hinokiMat);
  tubWall.position.set(-0.22, 0.42, -0.05);
  const tubWater = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.82, 18)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x99d8d0, emissive: 0x458b84, emissiveIntensity: 0.32, roughness: 0.14 }))
  );
  tubWater.rotation.x = -Math.PI * 0.5;
  tubWater.position.set(-0.22, 0.72, -0.05);
  [0.24, 0.62].forEach((hy) => {
    const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.82, 0.022, 6, 22)), brassMat);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.set(-0.22, hy, -0.05);
    bathGroup.add(hoop);
  });
  // 毛巾木架与折好的暖白棉巾
  const towelRack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.06, 0.08)), darkCedarMat);
  towelRack.position.set(1.18, 1.24, -0.15);
  [0.74, 1.62].forEach((rx) => {
    const rp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 1.24, 0.08)), darkCedarMat);
    rp.position.set(rx, 0.62, -0.15);
    bathGroup.add(rp);
  });
  const towelMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7f3e8, roughness: 0.92 }));
  const towel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.52, 0.14)), towelMat);
  towel.position.set(1.18, 1.02, -0.15);
  bathGroup.add(tubWall, tubWater, towelRack, towel);

  // 青竹编织卷帘（自绘精细竹帘纹理 + 交互轻微掀起动画）
  const bambooCurtainTex = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#384b2a';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) {
      const shade = 110 + Math.floor(rand() * 34);
      g.fillStyle = `rgb(${shade}, ${shade + 22}, ${shade - 32})`;
      g.fillRect(0, y, w, 4.2);
      g.fillStyle = 'rgba(20,28,12,0.45)';
      g.fillRect(0, y + 4.2, w, 1.8);
    }
    // 竖向青绳编结线
    g.fillStyle = '#d6c39c';
    for (let x = 24; x < w; x += 48) g.fillRect(x, 0, 3, h);
  });
  const bathCurtainMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bambooCurtainTex,
    emissive: new THREE.Color(0xffb562),
    emissiveIntensity: 0.18,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
    roughness: 0.78,
  }));
  const bathCurtainPivot = new THREE.Group();
  bathCurtainPivot.position.set(0, 4.26, 0.88);
  const bathCurtainMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.75, 2.75)), bathCurtainMat);
  bathCurtainMesh.position.y = -1.38;
  const curtainRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.04, 3.88, 10)), bambooMat);
  curtainRod.rotation.z = Math.PI * 0.5;
  curtainRod.position.y = -2.74;
  bathCurtainPivot.add(bathCurtainMesh, curtainRod);
  bathGroup.add(bathCurtainPivot);

  // ===========================================================================
  // PASS 2 · 再精细化（Artisan Props & Storytelling Micro-Details）
  // 坐垫、木屐鞋台、旧护具架、劈柴筐、陶瓷水缸、和纸灯笼、InstancedMesh 积雪/梅瓣/钉头/青石
  // ===========================================================================

  // 2.1 草编坐垫（围炉四周）
  const cushionMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc29e61, roughness: 0.88 }));
  const cushionTrimMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b4e6b, roughness: 0.82 }));
  [[0.12, -2.55], [2.25, -2.42], [3.55, -2.92]].forEach(([cx, cz]) => {
    const cg = new THREE.Group();
    cg.position.set(cx, 0.045, cz);
    const pad = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.4, 0.09, 14)), cushionMat);
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.39, 0.025, 6, 16)), cushionTrimMat);
    rim.rotation.x = Math.PI * 0.5;
    cg.add(pad, rim);
    root.add(cg);
  });

  // 2.2 木屐鞋台（前左廊边）
  const shoeStep = new THREE.Group();
  shoeStep.position.set(-12.4, 0, 2.45);
  root.add(shoeStep);
  const stepPlank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.45, 0.12, 0.52)), darkCedarMat);
  stepPlank.position.y = 0.06;
  shoeStep.add(stepPlank);
  [[-0.35, 0x991b1b], [-0.14, 0x991b1b], [0.22, 0x1e3a8a], [0.43, 0x1e3a8a]].forEach(([gx, strapCol]) => {
    const sole = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.04, 0.28)), warmWoodMat);
    sole.position.set(gx, 0.16, 0);
    const tooth1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.04, 0.03)), warmWoodMat);
    tooth1.position.set(gx, 0.13, -0.07);
    const tooth2 = tooth1.clone();
    tooth2.position.z = 0.07;
    const strap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.055, 0.012, 6, 10, Math.PI)), tracker.mat(new THREE.MeshStandardMaterial({ color: strapCol, roughness: 0.7 })));
    strap.position.set(gx, 0.18, 0.02);
    shoeStep.add(sole, tooth1, tooth2, strap);
  });

  // 2.3 旧剑道护具架与草靶（左后演武角 x: -11.3, z: -3.75）
  const boguRack = new THREE.Group();
  boguRack.position.set(-11.3, 0, -3.75);
  root.add(boguRack);
  const boguPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 1.72, 0.12)), darkCedarMat);
  boguPost.position.y = 0.86;
  const boguCross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.09, 0.1)), darkCedarMat);
  boguCross.position.y = 1.48;
  const boguBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.1, 0.56)), darkCedarMat);
  boguBase.position.y = 0.05;
  const boguDo = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.28, 0.26, 0.58, 12, 1, false, -0.4, Math.PI + 0.8)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x261d24, roughness: 0.36, metalness: 0.28 }))
  );
  boguDo.position.set(0, 1.08, 0.04);
  const boguMen = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.21, 10, 10)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.62 }))
  );
  boguMen.position.set(0, 1.66, 0.02);
  // 绑草练剑靶桩
  const makiwaraPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.16, 1.45, 10)), darkCedarMat);
  makiwaraPost.position.set(-1.15, 0.72, 0.25);
  const strawWrap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.18, 0.62, 10)), cushionMat);
  strawWrap.position.set(-1.15, 1.12, 0.25);
  boguRack.add(boguPost, boguCross, boguBase, boguDo, boguMen, makiwaraPost, strawWrap);

  // 2.4 劈柴筐（地炉旁 x: -1.65, z: -3.45）与陶瓷水缸（浴房旁 x: 7.9, z: -3.5）
  const firewoodGroup = new THREE.Group();
  firewoodGroup.position.set(-1.65, 0, -3.45);
  root.add(firewoodGroup);
  const basket = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.42, 0.34, 0.46, 12, 1, true)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7c5836, roughness: 0.92, side: THREE.DoubleSide }))
  );
  basket.position.y = 0.23;
  firewoodGroup.add(basket);
  const splitLogMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xa67c52, roughness: 0.88 }));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const log = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.06, 0.56, 6)), splitLogMat);
    log.position.set(Math.cos(a) * 0.16, 0.34, Math.sin(a) * 0.16);
    log.rotation.set((rand() - 0.5) * 0.22, a, (rand() - 0.5) * 0.22);
    firewoodGroup.add(log);
  }

  const urnGroup = new THREE.Group();
  urnGroup.position.set(7.9, 0, -3.55);
  root.add(urnGroup);
  const urnMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2c26, roughness: 0.32, metalness: 0.18 }));
  const urnBody = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.46, 14, 12)), urnMat);
  urnBody.scale.set(1, 1.12, 1);
  urnBody.position.y = 0.45;
  const urnRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.045, 8, 16)), urnMat);
  urnRim.rotation.x = Math.PI * 0.5;
  urnRim.position.y = 0.88;
  const urnWater = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.3, 14)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e3a4c, roughness: 0.1, metalness: 0.35 }))
  );
  urnWater.rotation.x = -Math.PI * 0.5;
  urnWater.position.y = 0.82;
  const dipperStick = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.72, 6)), bambooMat);
  dipperStick.rotation.z = Math.PI * 0.5;
  dipperStick.position.set(0.08, 0.92, 0);
  urnGroup.add(urnBody, urnRim, urnWater, dipperStick);

  // 2.5 挂在柱上的暖黄和纸灯笼（带红穗与光晕）
  const washiLanterns = [];
  const washiPaperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: new THREE.Color(0xffb347),
    emissiveIntensity: 1.55,
    roughness: 0.48,
  }));
  const tasselMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.75 }));
  [
    [-12.6, 3.65, -4.95],
    [-3.55, 3.72, -4.95],
    [3.55, 3.72, -4.95],
    [8.5, 3.65, -4.95],
    [-12.6, 3.68, 3.15],
    [12.6, 3.68, 3.15],
  ].forEach(([lx, ly, lz], idx) => {
    const lg = new THREE.Group();
    lg.position.set(lx, ly, lz);
    const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.18, 0.48, 10)), washiPaperMat);
    const capT = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.19, 0.07, 10)), agedBeamMat);
    capT.position.y = 0.26;
    const capB = capT.clone();
    capB.position.y = -0.26;
    const tassel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.032, 0.24, 6)), tasselMat);
    tassel.position.y = -0.41;
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffc062,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(2.3, 2.3, 1);
    lg.add(body, capT, capB, tassel, halo);
    root.add(lg);
    washiLanterns.push({ group: lg, haloMat, phase: idx * 1.17 });
  });

  // 庭院石灯笼（后院雪梅与前景左右角点景）
  const stoneLanterns = [
    [-5.0, -0.22, -7.8, 1.55],
    [7.2, -0.22, -9.2, 1.65],
    [-11.2, -0.18, 4.15, 1.48],
    [11.2, -0.18, 4.15, 1.48],
  ].map(([x, y, z, h]) => {
    const sl = H.createStoneLantern(tracker, { height: h, color: 0xffcc70, withLight: false });
    sl.group.position.set(x, y, z);
    root.add(sl.group);
    return sl;
  });

  // 2.6 InstancedMesh 精细铺陈：庭院积雪团、散落红梅花瓣、木地板钉头、庭院踏脚青石
  // (a) 积雪团 (76 个，沿廊檐、石栏角、围墙与后院雪坡分布)
  const snowMoundGeo = tracker.geo(new THREE.IcosahedronGeometry(0.36, 1));
  const snowInst = new THREE.InstancedMesh(snowMoundGeo, snowGroundMat, 76);
  for (let i = 0; i < 76; i++) {
    let sx, sy, sz, scx, scy, scz;
    if (i < 28) {
      // 后廊檐口与缘侧外沿积雪
      sx = -16.2 + (i / 27) * 32.4;
      sy = -0.22;
      sz = -5.85 - rand() * 0.9;
      scx = 1.1 + rand() * 1.2;
      scy = 0.28 + rand() * 0.32;
      scz = 0.8 + rand() * 0.7;
    } else if (i < 54) {
      // 后院雪地起伏积雪团
      sx = (rand() - 0.5) * 34;
      sy = -0.24;
      sz = -6.8 - rand() * 6.8;
      scx = 1.3 + rand() * 1.9;
      scy = 0.35 + rand() * 0.45;
      scz = 1.1 + rand() * 1.5;
    } else {
      // 前廊石台两侧积雪角
      const side = i % 2 === 0 ? -1 : 1;
      sx = side * (9.5 + rand() * 10.5);
      sy = -0.16;
      sz = 4.0 + rand() * 2.4;
      scx = 0.9 + rand() * 1.1;
      scy = 0.25 + rand() * 0.25;
      scz = 0.7 + rand() * 0.9;
    }
    dummy.position.set(sx, sy, sz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(scx, scy, scz);
    dummy.updateMatrix();
    snowInst.setMatrixAt(i, dummy.matrix);
  }
  snowInst.instanceMatrix.needsUpdate = true;
  root.add(snowInst);

  // (b) 散落红梅花瓣 (130 片，点缀雪庭与檐廊边缘)
  const petalGeo = tracker.geo(new THREE.CircleGeometry(0.075, 5));
  petalGeo.rotateX(-Math.PI * 0.5);
  const petalInstMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, side: THREE.DoubleSide }));
  const petalInst = new THREE.InstancedMesh(petalGeo, petalInstMat, 130);
  const tmpCol = new THREE.Color();
  const petalHexes = [0xe11d48, 0xf43f5e, 0xfb7185, 0xfda4af, 0xfecdd3];
  for (let i = 0; i < 130; i++) {
    const onVeranda = i < 34;
    const px = onVeranda ? (rand() - 0.5) * 26 : (rand() - 0.5) * 28;
    const py = onVeranda ? 0.015 : -0.18 + rand() * 0.04;
    const pz = onVeranda ? -5.15 + rand() * 1.25 : -6.1 - rand() * 6.8;
    dummy.position.set(px, py, pz);
    dummy.rotation.set((rand() - 0.5) * 0.2, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(0.75 + rand() * 0.85);
    dummy.updateMatrix();
    petalInst.setMatrixAt(i, dummy.matrix);
    tmpCol.setHex(petalHexes[i % petalHexes.length]);
    petalInst.setColorAt(i, tmpCol);
  }
  petalInst.instanceMatrix.needsUpdate = true;
  if (petalInst.instanceColor) petalInst.instanceColor.needsUpdate = true;
  root.add(petalInst);

  // (c) 木地板暗铜钉头装饰 (112 枚，沿地板拼缝精细排布)
  const nailGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 6));
  const nailMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.45, metalness: 0.65 }));
  const nailInst = new THREE.InstancedMesh(nailGeo, nailMat, 112);
  let nailIdx = 0;
  for (let row = 0; row < 4; row++) {
    const nz = -4.6 + row * 2.15;
    for (let col = 0; col < 28; col++) {
      const nx = -14.8 + col * 1.1;
      dummy.position.set(nx, 0.006, nz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      nailInst.setMatrixAt(nailIdx++, dummy.matrix);
    }
  }
  nailInst.instanceMatrix.needsUpdate = true;
  root.add(nailInst);

  // (d) 庭院踏脚青石 (28 块，从廊前与后院蜿蜒延伸)
  const stepStoneGeo = tracker.geo(new THREE.CylinderGeometry(0.48, 0.54, 0.14, 7));
  const stepStoneMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7e8a9c, roughness: 0.78 }));
  const stepStoneInst = new THREE.InstancedMesh(stepStoneGeo, stepStoneMat, 28);
  for (let i = 0; i < 28; i++) {
    let x, y, z, s;
    if (i < 16) {
      const t = i / 15;
      x = -9.5 + t * 19.0;
      z = -6.7 - Math.sin(t * Math.PI * 2) * 1.45;
      y = -0.2;
      s = 0.85 + (i % 3) * 0.18;
    } else {
      const k = i - 16;
      x = -13.0 + k * 2.35;
      z = 4.65 + Math.cos(k * 0.7) * 0.35;
      y = -0.15;
      s = 0.95 + (k % 2) * 0.2;
    }
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.set(s * 1.18, 1, s * 0.82);
    dummy.updateMatrix();
    stepStoneInst.setMatrixAt(i, dummy.matrix);
  }
  stepStoneInst.instanceMatrix.needsUpdate = true;
  root.add(stepStoneInst);

  // ===========================================================================
  // PASS 3 · 高质量化（Cinema Lighting, Volumetric Shaders & Live Atmosphere）
  // 室内暖橙炭火与灯笼琥珀光 vs 后院雪梅月蓝斜光体积柱 + 蒸汽/茶烟/院雪粒子
  // ===========================================================================

  // 3.1 映画冷暖对比光源组
  const hearthLight = new THREE.PointLight(0xff8432, 4.4, 15.5, 1.45);
  hearthLight.position.set(1.2, 1.35, -2.25);
  root.add(hearthLight);

  const leftLanternLight = new THREE.PointLight(0xffbd64, 2.3, 14, 1.6);
  leftLanternLight.position.set(-8.8, 3.4, -1.2);
  root.add(leftLanternLight);

  const bathWarmLight = new THREE.PointLight(0xffb45c, 2.2, 12.5, 1.6);
  bathWarmLight.position.set(10.2, 2.5, -3.2);
  root.add(bathWarmLight);

  const shrineLight = new THREE.PointLight(0xffd794, 1.5, 9.5, 1.7);
  shrineLight.position.set(0, 3.65, -3.55);
  root.add(shrineLight);

  const gardenMoonLight = new THREE.PointLight(0x8ec5ff, 3.4, 26, 1.35);
  gardenMoonLight.position.set(-1.5, 6.2, -9.8);
  root.add(gardenMoonLight);

  // 3.2 后院雪梅斜照清冷月蓝体积光柱（与室内地炉暖光形成绝美冷暖呼应）
  const moonShafts = [
    { x: -6.3, y: 2.35, z: -3.2, rz: 0.24, rx: 0.56, topR: 0.85, botR: 2.55, h: 11.5 },
    { x: 5.5, y: 2.4, z: -3.1, rz: 0.18, rx: 0.54, topR: 0.9, botR: 2.65, h: 11.8 },
    { x: -0.6, y: 2.6, z: -5.4, rz: 0.12, rx: 0.5, topR: 1.05, botR: 2.9, h: 12.2 },
  ].map((cfg) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: cfg.topR,
      botR: cfg.botR,
      height: cfg.h,
      color: 0x9ecbff,
      opacity: 0.18,
    });
    sh.mesh.position.set(cfg.x, cfg.y, cfg.z);
    sh.mesh.rotation.set(cfg.rx, 0, cfg.rz);
    root.add(sh.mesh);
    return sh;
  });

  // 3.3 浴房温润水汽粒子与茶壶口细密茶烟
  const steamMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xf4f9ff,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  }));
  const bathSteamPuffs = [];
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Sprite(steamMat);
    const phase = i / 16;
    sp.position.set(10.35 + (rand() - 0.5) * 1.8, 0.9 + phase * 3.1, -4.1 + (rand() - 0.5) * 0.9);
    root.add(sp);
    bathSteamPuffs.push({ sp, phase, ox: sp.position.x, oz: sp.position.z, speed: 0.22 + rand() * 0.14 });
  }

  const teaSteamMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff5e4,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  }));
  const teaSteamPuffs = [];
  for (let i = 0; i < 10; i++) {
    const sp = new THREE.Sprite(teaSteamMat);
    const phase = i / 10;
    sp.position.set(1.42, 0.95 + phase * 1.45, -2.95);
    root.add(sp);
    teaSteamPuffs.push({ sp, phase, speed: 0.38 + rand() * 0.18 });
  }

  // 3.4 后院静谧飞雪（常驻冬雪氛围，与创意亮点①旋雪联动）
  const yardSnowCount = 72;
  const yardSnowGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.24));
  const yardSnowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.leafSprite('snow'),
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const yardSnowInst = new THREE.InstancedMesh(yardSnowGeo, yardSnowMat, yardSnowCount);
  const yardSnowData = [];
  for (let i = 0; i < yardSnowCount; i++) {
    yardSnowData.push({
      x: (rand() - 0.5) * 32,
      y: rand() * 7.5,
      z: -6.0 - rand() * 8.5,
      vy: 0.48 + rand() * 0.52,
      phase: rand() * Math.PI * 2,
      scale: 0.55 + rand() * 0.75,
    });
  }
  root.add(yardSnowInst);

  // ===========================================================================
  // PASS 4 · 创意化（Signature Innovations & Rich Micro-Interactions）
  // 2 项招牌创意演出 + 5 处高密度微交互（全部配 FloorMarker 与专属 3D 动态视觉演出）
  // ===========================================================================

  // 4.1 【创意亮点①】竹剑素振演练：腾空虚影竹剑 + 自定义 GLSL 青白剑风月牙弧光 + 54 片旋雪红梅龙卷
  const spiritShinai = createShinaiMesh();
  spiritShinai.visible = false;
  spiritShinai.position.set(-6.2, 1.55, -2.2);
  root.add(spiritShinai);

  // 3D 剑风月牙弧光（自定义 GLSL Additive Shader）
  const slashGeo = tracker.geo(new THREE.RingGeometry(1.15, 2.35, 36, 1, -Math.PI * 0.38, Math.PI * 0.92));
  const slashMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uProgress: { value: 0 },
      uOpacity: { value: 0 },
      uColorInner: { value: new THREE.Color(0xffffff) },
      uColorOuter: { value: new THREE.Color(0x7dd3fc) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vLocal;
      void main() {
        vUv = uv;
        vLocal = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform float uOpacity;
      uniform vec3 uColorInner;
      uniform vec3 uColorOuter;
      varying vec2 vUv;
      varying vec3 vLocal;
      void main() {
        float r = length(vLocal.xy);
        float radial = smoothstep(1.15, 1.95, r) * (1.0 - smoothstep(2.05, 2.35, r));
        float ang = atan(vLocal.y, vLocal.x);
        float normA = clamp((ang + 1.2) / 2.9, 0.0, 1.0);
        float edgeMask = smoothstep(0.0, 0.25, normA) * (1.0 - smoothstep(0.75, 1.0, normA));
        float streak = 0.72 + 0.28 * sin(r * 22.0 - uProgress * 18.0);
        vec3 col = mix(uColorOuter, uColorInner, smoothstep(1.45, 2.15, r));
        float alpha = radial * edgeMask * streak * uOpacity;
        gl_FragColor = vec4(col * 1.45, alpha);
      }
    `,
  }));
  const slashArcMesh = new THREE.Mesh(slashGeo, slashMat);
  slashArcMesh.position.set(-6.2, 1.78, -2.05);
  slashArcMesh.rotation.set(0.18, -0.22, -0.45);
  slashArcMesh.visible = false;
  root.add(slashArcMesh);

  // 剑风激起的 54 片螺旋飞雪与梅瓣粒子
  const swirlCount = 54;
  const swirlGeo = tracker.geo(new THREE.PlaneGeometry(0.28, 0.28));
  const swirlMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.leafSprite('snow'),
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const swirlInst = new THREE.InstancedMesh(swirlGeo, swirlMat, swirlCount);
  const swirlData = [];
  for (let i = 0; i < swirlCount; i++) {
    swirlData.push({
      angle: (i / swirlCount) * Math.PI * 2,
      radius: 0.65 + rand() * 3.8,
      height: 0.2 + rand() * 2.8,
      speed: 2.8 + rand() * 3.4,
      isPlum: i % 3 === 0,
      scale: 0.55 + rand() * 0.75,
    });
    tmpCol.setHex(i % 3 === 0 ? 0xfda4af : 0xe0f2fe);
    swirlInst.setColorAt(i, tmpCol);
  }
  if (swirlInst.instanceColor) swirlInst.instanceColor.needsUpdate = true;
  swirlInst.visible = false;
  root.add(swirlInst);

  // 4.2 【创意亮点②】围炉煎茶与十五岁生日麦饼暖光：琥珀暖光晕环 + 36 枚上升祝福金尘
  const hearthAuraMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffb35c,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthAuraRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.6, 1.45, 36)), hearthAuraMat);
  hearthAuraRing.rotation.x = -Math.PI * 0.5;
  hearthAuraRing.position.set(1.2, 0.06, -2.95);
  hearthAuraRing.visible = false;
  root.add(hearthAuraRing);

  const goldMoteCount = 36;
  const goldMoteGeo = tracker.geo(new THREE.PlaneGeometry(0.22, 0.22));
  const goldMoteMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd680,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const goldMoteInst = new THREE.InstancedMesh(goldMoteGeo, goldMoteMat, goldMoteCount);
  const goldMoteData = [];
  for (let i = 0; i < goldMoteCount; i++) {
    goldMoteData.push({
      angle: rand() * Math.PI * 2,
      rad: 0.35 + rand() * 3.4,
      y0: 0.25 + rand() * 0.9,
      vy: 0.85 + rand() * 1.15,
      scale: 0.5 + rand() * 0.95,
    });
  }
  goldMoteInst.visible = false;
  root.add(goldMoteInst);

  // 4.3 草叶风铃声波涟漪（4 道碧绿与浅金同心声波环）
  const chimeRipples = [0x6ee7b7, 0xfde68a, 0x34d399, 0xfef08a].map((hex, idx) => {
    const rm = tracker.mat(new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const mesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.22, 0.32, 32)), rm);
    mesh.position.set(6.2, 3.45, -2.35);
    mesh.visible = false;
    root.add(mesh);
    return { mesh, mat: rm, delay: idx * 0.22 };
  });

  // 4.4 乌木鞘铁剑寒芒霜星（28 枚冰蓝星点）
  const frostSparkCount = 28;
  const frostSparkGeo = tracker.geo(new THREE.PlaneGeometry(0.18, 0.18));
  const frostSparkMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.leafSprite('crystal'),
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const frostSparkInst = new THREE.InstancedMesh(frostSparkGeo, frostSparkMat, frostSparkCount);
  const frostSparkData = [];
  for (let i = 0; i < frostSparkCount; i++) {
    frostSparkData.push({
      ox: (rand() - 0.5) * 1.6,
      oy: (rand() - 0.3) * 0.95,
      oz: (rand() - 0.5) * 0.6,
      vx: (rand() - 0.5) * 0.45,
      vy: 0.25 + rand() * 0.55,
      phase: rand() * Math.PI * 2,
    });
  }
  frostSparkInst.visible = false;
  root.add(frostSparkInst);

  // 4.5 交互演出状态机变量
  const fxState = {
    suburiTime: -1,
    suburiCount: 0,
    hearthBoost: 1.0,
    hearthPulseTime: -1,
    hearthCount: 0,
    chimeTime: -1,
    chimeSwingAmp: 0,
    ebonyDrawTime: -1,
    bathCurtainTime: -1,
  };

  // 交互点地标光环（FloorMarker）
  const interMarkers = [
    { x: -6.2, z: -1.4, color: 0x7dd3fc },
    { x: 1.2, z: -1.1, color: 0xffb35c },
    { x: 6.2, z: -1.3, color: 0x6ee7b7 },
    { x: -8.6, z: -1.5, color: 0x93c5fd },
    { x: 10.6, z: -1.5, color: 0xfde68a },
  ].map((m) => {
    const fm = H.createFloorMarker(tracker, { color: m.color, radius: 0.68, isPortal: false });
    fm.group.position.set(m.x, 0, m.z);
    root.add(fm.group);
    return fm;
  });

  // 5 处高质感微交互定义
  const interactables = [
    {
      id: 'jikan_shinai_suburi',
      label: '竹剑素振演练',
      prompt: '按 [E] 提竹剑演练素振（剑风弧光与旋雪）',
      x: -6.2,
      z: -1.4,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.suburiTime = 0;
        fxState.suburiCount++;
        playSfx('wood');
        triggerAtmospherePulse({ color: 0xbae6fd, intensity: 6.2, x: -6.2, y: 2.8, z: -1.8 });
        const lines = [
          '竹剑破空劈落，青白剑风掠过松木地板，激起廊外落雪与红梅旋舞——「沉肩、定息、剑随心走。」老霁低沉的叮嘱仿佛仍在耳畔回响。',
          '又是一记利落的斜劈素振，清脆木击声在廊檐下久久不散。从今日起，这一双曾只握魔杖与茶杯的手，也有了护住前路的分量。',
        ];
        notify(lines[fxState.suburiCount % lines.length], 4600);
      },
    },
    {
      id: 'jikan_hearth_birthday',
      label: '围炉煎茶与十五岁生日麦饼',
      prompt: '按 [E] 拨旺围炉·烤十五岁生日麦饼煎茶',
      x: 1.2,
      z: -1.1,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.hearthBoost = 2.15;
        fxState.hearthPulseTime = 0;
        fxState.hearthCount++;
        playSfx('fire');
        triggerAtmospherePulse({ color: 0xffa85c, intensity: 6.8, x: 1.2, y: 2.4, z: -1.6 });
        const lines = [
          '拨旺石砌地炉的通红炭火，烤网上的两块圆麦饼渐渐泛出焦金香气，铁壶茶雾袅袅升起——十五岁的生日虽身在千里异乡，霁馆这一炉暖火却把满院寒雪都融成了温柔。',
          '金黄麦饼与热茶的焦香漫过廊檐，细碎金尘随着暖雾升向木梁。霁岚笑着添了把新炭，异世界的悠闲时光，原来真的藏在这样朴素的烟火气里。',
        ];
        notify(lines[fxState.hearthCount % lines.length], 4800);
      },
    },
    {
      id: 'jikan_grass_chime',
      label: '拨动廊檐草叶风铃',
      prompt: '按 [E] 轻拨廊檐草叶风铃',
      x: 6.2,
      z: -1.3,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.chimeTime = 0;
        fxState.chimeSwingAmp = 1.0;
        playSfx('chime');
        triggerAtmospherePulse({ color: 0x6ee7b7, intensity: 4.8, x: 6.2, y: 3.4, z: -2.1 });
        notify('指尖轻触青翠琉璃草叶，细铜风铃漾出清泠涟漪——恍惚又听见澄岚溪畔晚风轻拂、草叶小船随波漂远的温柔声响。', 4400);
      },
    },
    {
      id: 'jikan_ebony_sword',
      label: '轻触乌木剑鞘铁剑',
      prompt: '按 [E] 轻触乌木鞘铁剑（微出鞘三寸）',
      x: -8.6,
      z: -1.5,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.ebonyDrawTime = 0;
        playSfx('crystal');
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 5.4, x: -8.6, y: 2.2, z: -2.6 });
        notify('乌木铁剑微出鞘三寸，素铁锋刃掠过一道凛冽寒芒，细碎霜星随息而落。老霁赠剑未曾多言，只道北境风雪深重，愿它伴你平安走过每一程。', 4600);
      },
    },
    {
      id: 'jikan_bath_curtain',
      label: '轻拂浴房青竹卷帘',
      prompt: '按 [E] 轻拂浴房青竹帘·感受暖泉水汽',
      x: 10.6,
      z: -1.5,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.bathCurtainTime = 0;
        playSfx('water');
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.2, x: 10.6, y: 2.2, z: -3.2 });
        notify('青竹帘轻轻晃动，桧木浴桶里腾起温润白雾与淡淡柏木清香。练完剑若能泡上一池热汤，再远的风雪路途也不算辛苦了。', 4200);
      },
    },
  ];

  // 4.6 使用 H.buildPortalsFromMeta 构建 4 个精准双向同步出口
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    root,
    meta,
    {
      chenglan_town: { x: -14.8, z: 0.9, spawnX: -12.6, spawnZ: 0.8, color: 0xf59e0b },
      chenglan_guild: { x: -14.4, z: -1.6, spawnX: -12.4, spawnZ: -0.9, color: 0xfbbf24 },
      northforest: { x: 14.8, z: -1.4, spawnX: 12.6, spawnZ: -0.8, color: 0x34d399 },
      glow_sheep_hill: { x: 14.6, z: 1.5, spawnX: 12.6, spawnZ: 1.3, color: 0xa7f3d0 },
    },
    SCENE_META.walkBounds
  );

  // ===========================================================================
  // PASS 5 · 检查（Live Loop, Time/Weather Sync & Zero-Leak Disposal）
  // ===========================================================================
  const cTopDawn = new THREE.Color(0x4b85d9);
  const cMidDawn = new THREE.Color(0x9bc4f2);
  const cHorDawn = new THREE.Color(0xf6e6d6);
  const cTopDusk = new THREE.Color(0x1b234d);
  const cMidDusk = new THREE.Color(0x623f68);
  const cHorDusk = new THREE.Color(0xe69578);
  const cTopNight = new THREE.Color(0x091128);
  const cMidNight = new THREE.Color(0x162952);
  const cHorNight = new THREE.Color(0x2a4578);
  const tmpTop = new THREE.Color();
  const tmpMid = new THREE.Color();
  const tmpHor = new THREE.Color();

  function update(dt, elapsed, env) {
    const sunF = env.sunFactor || 0;
    const duskF = env.duskFactor || 0;
    const nightF = env.nightFactor || 0;
    const wind = env.windStrength || 0.25;
    const fogD = env.fogDensity || 0;
    const flash = env.lightningFlash || 0;

    // 1. 更新封闭雪院暮空幕墙昼夜色彩与星月
    const sumW = Math.max(0.001, sunF + duskF + nightF);
    tmpTop.setRGB(
      (cTopDawn.r * sunF + cTopDusk.r * duskF + cTopNight.r * nightF) / sumW,
      (cTopDawn.g * sunF + cTopDusk.g * duskF + cTopNight.g * nightF) / sumW,
      (cTopDawn.b * sunF + cTopDusk.b * duskF + cTopNight.b * nightF) / sumW
    );
    tmpMid.setRGB(
      (cMidDawn.r * sunF + cMidDusk.r * duskF + cMidNight.r * nightF) / sumW,
      (cMidDawn.g * sunF + cMidDusk.g * duskF + cMidNight.g * nightF) / sumW,
      (cMidDawn.b * sunF + cMidDusk.b * duskF + cMidNight.b * nightF) / sumW
    );
    tmpHor.setRGB(
      (cHorDawn.r * sunF + cHorDusk.r * duskF + cHorNight.r * nightF) / sumW,
      (cHorDawn.g * sunF + cHorDusk.g * duskF + cHorNight.g * nightF) / sumW,
      (cHorDawn.b * sunF + cHorDusk.b * duskF + cHorNight.b * nightF) / sumW
    );
    skyWallMat.uniforms.uTop.value.copy(tmpTop);
    skyWallMat.uniforms.uMid.value.copy(tmpMid);
    skyWallMat.uniforms.uHor.value.copy(tmpHor);
    skyWallMat.uniforms.uTime.value = elapsed;
    skyWallMat.uniforms.uNight.value = nightF + duskF * 0.45;
    skyWallMat.uniforms.uFlash.value = flash;

    // 2. 地炉火焰跃动、麦饼暖光与室内暖冷灯光响应昼夜
    fxState.hearthBoost += (1.0 - fxState.hearthBoost) * Math.min(1, dt * 1.4);
    const fireFlicker = 0.9 + 0.14 * Math.sin(elapsed * 12.6) + 0.06 * Math.cos(elapsed * 21.3);
    hearthFlames.forEach((f, idx) => {
      f.scale.set(
        0.92 + 0.16 * Math.sin(elapsed * 10.5 + idx * 1.9),
        (0.84 + 0.34 * Math.sin(elapsed * 15.2 + idx * 2.3)) * fxState.hearthBoost,
        0.92 + 0.14 * Math.cos(elapsed * 9.8 + idx)
      );
    });
    charcoalMat.emissiveIntensity = (1.1 + 0.35 * Math.sin(elapsed * 4.8)) * fxState.hearthBoost;
    cakeMat.emissiveIntensity = 0.12 + (fxState.hearthBoost - 1.0) * 0.55;
    kettleGroup.rotation.z = Math.sin(elapsed * 2.1) * 0.018 * fxState.hearthBoost;

    const cozyBoost = 0.72 + duskF * 0.38 + nightF * 0.52 + fogD * 0.25;
    hearthLight.intensity = 3.8 * fireFlicker * fxState.hearthBoost * (0.85 + nightF * 0.25);
    leftLanternLight.intensity = 2.0 * cozyBoost * (0.95 + 0.05 * Math.sin(elapsed * 6.4));
    bathWarmLight.intensity = 1.95 * cozyBoost;
    shrineLight.intensity = 1.25 * cozyBoost;
    shojiWarmMat.emissiveIntensity = 0.45 + duskF * 0.45 + nightF * 0.62;
    washiPaperMat.emissiveIntensity = 0.95 + duskF * 0.75 + nightF * 0.95;

    // 后院月蓝斜光与体积光柱
    gardenMoonLight.color.setHex(sunF > 0.55 ? 0xdbeafe : duskF > 0.45 ? 0xa5b4fc : 0x7dd3fc);
    gardenMoonLight.intensity = 2.4 + nightF * 1.6 + duskF * 0.8 + flash * 3.5;
    const shaftHex = sunF > 0.55 ? 0xdceeff : duskF > 0.45 ? 0xb4c8ff : 0x7dd3fc;
    const shaftOp = 0.12 + sunF * 0.08 + duskF * 0.1 + nightF * 0.13 + flash * 0.22;
    moonShafts.forEach((sh) => sh.setState(shaftHex, shaftOp, elapsed));

    // 3. 烛火、灯笼轻摆、石灯笼、傲雪红梅与雪松微颤
    shrineCandles.forEach((fl, i) => {
      fl.scale.y = 0.88 + 0.22 * Math.sin(elapsed * 11.4 + i * 2.1);
    });
    tableFlame.scale.y = 0.9 + 0.2 * Math.sin(elapsed * 13.0);

    washiLanterns.forEach((w) => {
      w.group.rotation.z = Math.sin(elapsed * (1.35 + wind * 1.4) + w.phase) * (0.028 + wind * 0.045);
      w.haloMat.opacity = Math.min(0.88, (0.36 + duskF * 0.35 + nightF * 0.44) * (0.94 + 0.06 * Math.sin(elapsed * 5.2 + w.phase)));
    });
    stoneLanterns.forEach((sl) => sl.update(elapsed, env));
    snowPineL.update(elapsed, env);
    snowPineR.update(elapsed, env);

    plumCanopies.forEach(({ canopy, seed }) => {
      const sway = 0.016 + wind * 0.042;
      canopy.rotation.z = Math.sin(elapsed * (1.45 + wind * 1.9) + seed * 1.7) * sway;
      canopy.rotation.x = Math.cos(elapsed * 1.1 + seed) * sway * 0.5;
    });

    // 4. 浴房温润蒸汽与茶壶口细密茶烟
    const bathBoost = fxState.bathCurtainTime >= 0 ? 1.0 + Math.sin(Math.min(1, fxState.bathCurtainTime / 2.2) * Math.PI) * 0.9 : 1.0;
    bathSteamPuffs.forEach((p) => {
      p.phase = (p.phase + dt * p.speed * bathBoost) % 1;
      const t = p.phase;
      p.sp.position.set(
        p.ox + Math.sin(elapsed * 1.1 + t * 5.0) * 0.28 + wind * t * 0.6,
        0.95 + t * 3.2,
        p.oz + Math.cos(elapsed * 0.9 + t * 4.0) * 0.18
      );
      const sc = (0.75 + t * 1.65) * (0.85 + (bathBoost - 1.0) * 0.4);
      p.sp.scale.set(sc, sc * 0.85, 1);
    });
    steamMat.opacity = (0.24 + nightF * 0.08 + fogD * 0.1) * Math.min(1.4, bathBoost);

    teaSteamPuffs.forEach((p) => {
      p.phase = (p.phase + dt * p.speed * fxState.hearthBoost) % 1;
      const t = p.phase;
      p.sp.position.set(
        1.42 + Math.sin(elapsed * 2.2 + t * 6.0) * 0.12 + wind * t * 0.22,
        0.94 + t * 1.55,
        -2.95 + Math.cos(elapsed * 1.8 + t * 4.5) * 0.08
      );
      const sc = 0.24 + t * 0.62;
      p.sp.scale.set(sc, sc, 1);
    });
    teaSteamMat.opacity = Math.min(0.58, 0.26 * fxState.hearthBoost);

    // 5. 后院飘雪动画
    for (let i = 0; i < yardSnowCount; i++) {
      const s = yardSnowData[i];
      s.y -= s.vy * (0.75 + wind * 0.6) * dt;
      s.x += (Math.sin(elapsed * 1.4 + s.phase) * 0.45 - wind * 0.95) * dt;
      if (s.y < -0.2 || s.x < -18 || s.x > 18) {
        s.x = (rand() - 0.5) * 32;
        s.y = 6.8 + rand() * 1.4;
        s.z = -6.0 - rand() * 8.5;
      }
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(elapsed + s.phase, elapsed * 1.5, 0);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      yardSnowInst.setMatrixAt(i, dummy.matrix);
    }
    yardSnowInst.instanceMatrix.needsUpdate = true;

    // 6. 草叶风铃随风摇曳 + 交互声波涟漪
    fxState.chimeSwingAmp = Math.max(0, fxState.chimeSwingAmp - dt * 0.42);
    const chimeSwing = (0.045 + wind * 0.14) + fxState.chimeSwingAmp * 0.36;
    chimeSwingGroup.rotation.z = Math.sin(elapsed * (2.6 + fxState.chimeSwingAmp * 3.8)) * chimeSwing;
    chimeSwingGroup.rotation.x = Math.cos(elapsed * 2.1) * chimeSwing * 0.48;
    glassLeafMat.emissiveIntensity = 0.35 + fxState.chimeSwingAmp * 0.95;

    if (fxState.chimeTime >= 0) {
      fxState.chimeTime += dt;
      let anyAlive = false;
      chimeRipples.forEach((rp) => {
        const localT = fxState.chimeTime - rp.delay;
        if (localT > 0 && localT < 1.85) {
          anyAlive = true;
          const p = localT / 1.85;
          rp.mesh.visible = true;
          rp.mesh.scale.setScalar(1.0 + p * 8.2);
          rp.mat.opacity = Math.sin(p * Math.PI) * 0.72;
        } else {
          rp.mesh.visible = false;
        }
      });
      if (!anyAlive && fxState.chimeTime > 2.6) fxState.chimeTime = -1;
    }

    // 7. 【创意亮点①】竹剑素振演练：虚影挥斩 + 剑风月牙弧光 + 满院旋雪梅瓣龙卷
    if (fxState.suburiTime >= 0) {
      fxState.suburiTime += dt;
      const t = fxState.suburiTime;
      if (t < 1.35) {
        spiritShinai.visible = true;
        const p = Math.min(1, t / 0.52);
        const ease = 1 - Math.pow(1 - p, 3);
        spiritShinai.position.set(-6.2 + ease * 0.45, 1.85 - Math.sin(ease * Math.PI * 0.85) * 0.35, -2.15 + ease * 0.35);
        spiritShinai.rotation.set(0.25 + ease * 1.1, 0.2, 1.35 - ease * 2.65);

        slashArcMesh.visible = true;
        slashMat.uniforms.uProgress.value = t;
        slashMat.uniforms.uOpacity.value = Math.sin(Math.min(1, t / 0.95) * Math.PI) * 0.96;
        slashArcMesh.scale.setScalar(0.82 + Math.min(1, t / 0.65) * 0.68);
        slashArcMesh.rotation.z = -0.35 - t * 0.55;
      } else {
        spiritShinai.visible = false;
        slashArcMesh.visible = false;
      }

      if (t < 3.6) {
        swirlInst.visible = true;
        const fade = t < 0.35 ? t / 0.35 : Math.max(0, 1 - (t - 1.8) / 1.8);
        swirlMat.opacity = fade * 0.94;
        for (let i = 0; i < swirlCount; i++) {
          const d = swirlData[i];
          const ang = d.angle + t * d.speed;
          const r = d.radius + t * 1.15;
          const y = d.height + Math.sin(t * 2.8 + d.angle) * 0.55 + t * 0.42;
          dummy.position.set(-5.8 + Math.cos(ang) * r, Math.max(0.15, y), -1.9 + Math.sin(ang) * r * 0.55);
          dummy.rotation.set(t * 4.5 + d.angle, t * 5.2, d.angle);
          dummy.scale.setScalar(d.scale * (0.65 + fade * 0.5));
          dummy.updateMatrix();
          swirlInst.setMatrixAt(i, dummy.matrix);
        }
        swirlInst.instanceMatrix.needsUpdate = true;
      } else {
        swirlInst.visible = false;
        fxState.suburiTime = -1;
      }
    }

    // 8. 【创意亮点②】围炉十五岁生日麦饼暖光与祝福金尘上升
    if (fxState.hearthPulseTime >= 0) {
      fxState.hearthPulseTime += dt;
      const t = fxState.hearthPulseTime;
      if (t < 3.4) {
        const p = t / 3.4;
        hearthAuraRing.visible = true;
        hearthAuraRing.scale.setScalar(1.0 + p * 4.2);
        hearthAuraMat.opacity = Math.sin(p * Math.PI) * 0.55;

        goldMoteInst.visible = true;
        goldMoteMat.opacity = Math.sin(p * Math.PI) * 0.88;
        for (let i = 0; i < goldMoteCount; i++) {
          const gm = goldMoteData[i];
          const a = gm.angle + t * 0.95;
          const rad = gm.rad * (0.6 + p * 0.65);
          dummy.position.set(1.2 + Math.cos(a) * rad, gm.y0 + t * gm.vy, -2.85 + Math.sin(a) * rad * 0.6);
          dummy.rotation.set(0, 0, t * 1.8);
          dummy.scale.setScalar(gm.scale * (0.7 + 0.3 * Math.sin(t * 5 + i)));
          dummy.updateMatrix();
          goldMoteInst.setMatrixAt(i, dummy.matrix);
        }
        goldMoteInst.instanceMatrix.needsUpdate = true;
      } else {
        hearthAuraRing.visible = false;
        goldMoteInst.visible = false;
        fxState.hearthPulseTime = -1;
      }
    }

    // 9. 乌木鞘铁剑微出鞘三寸与霜星寒芒
    if (fxState.ebonyDrawTime >= 0) {
      fxState.ebonyDrawTime += dt;
      const t = fxState.ebonyDrawTime;
      if (t < 2.8) {
        const drawCurve = t < 0.5 ? t / 0.5 : t < 1.85 ? 1.0 : Math.max(0, 1 - (t - 1.85) / 0.95);
        ebonySwordSlide.position.x = 0.4 + drawCurve * 0.38;
        steelBladeMat.emissiveIntensity = 0.22 + drawCurve * 1.45;
        bladeGlintMat.opacity = drawCurve * (0.78 + 0.22 * Math.sin(elapsed * 16));

        frostSparkInst.visible = true;
        frostSparkMat.opacity = Math.sin(Math.min(1, t / 2.8) * Math.PI) * 0.92;
        for (let i = 0; i < frostSparkCount; i++) {
          const fs = frostSparkData[i];
          dummy.position.set(
            -8.45 + fs.ox + fs.vx * t,
            1.1 + fs.oy + fs.vy * t,
            -3.35 + fs.oz
          );
          dummy.rotation.set(0, 0, elapsed * 3.0 + fs.phase);
          dummy.scale.setScalar(0.65 + 0.45 * Math.sin(elapsed * 8 + fs.phase));
          dummy.updateMatrix();
          frostSparkInst.setMatrixAt(i, dummy.matrix);
        }
        frostSparkInst.instanceMatrix.needsUpdate = true;
      } else {
        ebonySwordSlide.position.x = 0.4;
        steelBladeMat.emissiveIntensity = 0.22;
        bladeGlintMat.opacity = 0;
        frostSparkInst.visible = false;
        fxState.ebonyDrawTime = -1;
      }
    }

    // 10. 浴房青竹帘轻拂波动
    if (fxState.bathCurtainTime >= 0) {
      fxState.bathCurtainTime += dt;
      const t = fxState.bathCurtainTime;
      if (t < 2.6) {
        bathCurtainPivot.rotation.x = -Math.sin((t / 2.6) * Math.PI) * 0.28 + Math.sin(t * 7.5) * 0.05 * (1 - t / 2.6);
      } else {
        bathCurtainPivot.rotation.x = 0;
        fxState.bathCurtainTime = -1;
      }
    } else {
      bathCurtainPivot.rotation.x = Math.sin(elapsed * 1.2) * (0.014 + wind * 0.025);
    }

    // 11. 更新全部门户与微交互地标光环
    portalMarkers.forEach((m) => m.update(elapsed));
    interMarkers.forEach((m) => m.update(elapsed));
  }

  return {
    group: root,
    portals,
    spawns,
    interactables,
    npcs: [
      {
        spriteId: 'jilan',
        name: '霁岚',
        x: 4.6,
        z: -1.4,
        height: 2.4,
        facing: -1,
        greeting: '炉上的麦饼快烤好啦，小渔先把竹剑放下，趁热喝口茶暖暖手吧。',
      },
    ],
    update,
    dispose() {
      tracker.dispose();
    },
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["jikan"] = { SCENE_META: SCENE_META, buildScene: buildScene };
})(window);
