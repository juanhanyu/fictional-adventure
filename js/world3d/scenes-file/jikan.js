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
  const { worldTex, texLib, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();
  root.name = 'scene_jikan';

  // ---------------------------------------------------------------------------
  // 内部辅助函数：确定性随机、共享纹理安全克隆（绝不污染/销毁 worldTex/texLib）与 PBR 贴图工具
  // ---------------------------------------------------------------------------
  let rngState = 20250815;
  const rand = () => {
    rngState = (rngState * 16807) % 2147483647;
    return (rngState - 1) / 2147483646;
  };

  function cloneTexRepeat(srcTex, rx, ry) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  function makeCanvasTex(w, h, drawFn, { repeat = false, rx = 1, ry = 1, srgb = true } = {}) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d');
    if (g) drawFn(g, w, h);
    const tex = new THREE.CanvasTexture(cv);
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx, ry);
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    if (srgb && 'SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    else if (!srgb && 'NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 安全读取 worldTex / texLib 的 PBR 法线与粗糙度通道（全链路可选链，零污染共享源贴图）
  const pbrWalnut = worldTex?.pbrMaps?.('walnut') || {
    normalMap: worldTex?.normals?.walnut || null,
    roughnessMap: worldTex?.roughness?.walnut || null,
    bumpMap: worldTex?.bumps?.walnut || null,
  };
  const pbrAshlar = worldTex?.pbrMaps?.('ashlar') || {
    normalMap: worldTex?.normals?.ashlar || null,
    roughnessMap: worldTex?.roughness?.ashlar || null,
    bumpMap: worldTex?.bumps?.ashlar || null,
  };
  const pbrCobble = worldTex?.pbrMaps?.('cobble') || {
    normalMap: worldTex?.normals?.cobble || null,
    roughnessMap: worldTex?.roughness?.cobble || null,
    bumpMap: worldTex?.bumps?.cobble || null,
  };
  const pbrPlaster = worldTex?.pbrMaps?.('plaster') || {
    normalMap: worldTex?.normals?.plaster || null,
    roughnessMap: worldTex?.roughness?.plaster || null,
    bumpMap: worldTex?.bumps?.plaster || null,
  };
  const pbrIron = worldTex?.pbrMaps?.('iron') || {
    normalMap: worldTex?.normals?.iron || null,
    roughnessMap: worldTex?.roughness?.iron || null,
    bumpMap: worldTex?.bumps?.iron || null,
  };
  const libStone = texLib?.courtyardStone || null;
  const libSnow = texLib?.snowGround || null;
  const libBark = texLib?.darkBark || null;

  function pbrMatChannels(pbrSrc, rx, ry, nx = 0.85, ny = 0.85, fallbackNormal = null, fallbackRough = null) {
    const out = {};
    const nSrc = pbrSrc?.normalMap || fallbackNormal || null;
    const rSrc = pbrSrc?.roughnessMap || fallbackRough || null;
    const bSrc = pbrSrc?.bumpMap || null;
    const nMap = cloneTexRepeat(nSrc, rx, ry);
    const rMap = cloneTexRepeat(rSrc, rx, ry);
    if (nMap) {
      out.normalMap = nMap;
      out.normalScale = new THREE.Vector2(nx, ny);
    } else if (bSrc) {
      const bMap = cloneTexRepeat(bSrc, rx, ry);
      if (bMap) {
        out.bumpMap = bMap;
        out.bumpScale = 0.025;
      }
    }
    if (rMap) out.roughnessMap = rMap;
    return out;
  }

  // 动态构件更新集合（供 PASS 5 update 零 GC 驱动）
  const porchLanterns = [];
  const signboardSwings = [];
  const chimneySmokePuffs = [];
  const recessedWinGlowMats = [];

  // ===========================================================================
  // PASS 1 · 精制（Architecture & Spatial Composition）
  // 阿尔卑斯童话木石温泉旅馆 × 澄岚霁馆半开放剑道空间 + 全木石 PBR 法线精雕
  // ===========================================================================

  // 1.1 共享基础 PBR 材质（全线挂载木纹/石砌/抹灰/石板瓦/锻铁 PBR 法线与粗糙度通道）
  const paleFloorTex = cloneTexRepeat(worldTex?.woodPlanks?.('pale')?.map, 7, 2.4);
  const warmVerandaTex = cloneTexRepeat(worldTex?.woodPlanks?.('warm')?.map, 8, 1.2);
  const darkBeamTex = cloneTexRepeat(worldTex?.woodPlanks?.('dark')?.map, 4, 1);
  const cobbleMapTex = cloneTexRepeat(worldTex?.wetCobble?.()?.map, 10, 3);
  const cobbleRoughTex = cloneTexRepeat(worldTex?.wetCobble?.()?.roughnessMap, 10, 3);
  const warmStoneTex = cloneTexRepeat(worldTex?.stoneWall?.('warm'), 6, 1.6);
  const darkStoneTex = cloneTexRepeat(worldTex?.stoneWall?.('dark'), 3.2, 4.8);
  const timberPlasterTex = cloneTexRepeat(worldTex?.halfTimberWall?.('#ebe2d2', '#3d2a1e'), 4, 1.5);

  // 高精叠鳞阿尔卑斯青石板瓦（自带鱼鳞叠瓦漫反射 + Sobel 切线空间法线）
  const slateShingleCanvas = (typeof document !== 'undefined' && document.createElement)
    ? (() => {
        const cv = document.createElement('canvas');
        cv.width = 512;
        cv.height = 512;
        const g = cv.getContext('2d');
        if (g) {
          g.fillStyle = '#1d2635';
          g.fillRect(0, 0, 512, 512);
          const rows = 10;
          const cols = 8;
          const rh = 512 / rows;
          const cw = 512 / cols;
          for (let r = 0; r < rows; r++) {
            const off = (r % 2) * (cw * 0.5);
            for (let c = -1; c <= cols; c++) {
              const x = c * cw + off;
              const y = r * rh;
              const v = 42 + Math.floor(rand() * 24);
              const bl = 62 + Math.floor(rand() * 28);
              g.fillStyle = `rgb(${v},${v + 10},${bl})`;
              g.beginPath();
              g.moveTo(x + 2, y);
              g.lineTo(x + cw - 2, y);
              g.lineTo(x + cw - 2, y + rh * 0.72);
              g.quadraticCurveTo(x + cw * 0.5, y + rh + 4, x + 2, y + rh * 0.72);
              g.closePath();
              g.fill();
              // 瓦片下缘叠影与冰霜亮边
              g.strokeStyle = 'rgba(10,14,22,0.72)';
              g.lineWidth = 2.5;
              g.stroke();
              g.strokeStyle = `rgba(186,214,242,${0.14 + rand() * 0.14})`;
              g.lineWidth = 1.4;
              g.beginPath();
              g.moveTo(x + 6, y + rh * 0.68);
              g.quadraticCurveTo(x + cw * 0.5, y + rh - 1, x + cw - 6, y + rh * 0.68);
              g.stroke();
            }
          }
        }
        return cv;
      })()
    : null;

  const customSlateDiffTex = slateShingleCanvas
    ? (() => {
        const t = new THREE.CanvasTexture(slateShingleCanvas);
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(11, 2.8);
        if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        t.needsUpdate = true;
        return tracker.tex(t);
      })()
    : cloneTexRepeat(worldTex?.slateRoof?.('#222a38'), 12, 3);

  const customSlateNormRaw = slateShingleCanvas && typeof worldTex?.createNormalFromCanvas === 'function'
    ? worldTex.createNormalFromCanvas(slateShingleCanvas, 2.8, { repeat: true, rx: 11, ry: 2.8 })
    : null;
  const customSlateNormTex = customSlateNormRaw
    ? cloneTexRepeat(customSlateNormRaw, 11, 2.8)
    : cloneTexRepeat(pbrAshlar?.normalMap, 11, 2.8);

  const paleWoodFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: paleFloorTex,
    color: 0xf4e4cb,
    roughness: 0.38,
    metalness: 0.05,
    ...pbrMatChannels(pbrWalnut, 7, 2.4, 0.55, 0.55),
  }));
  const warmWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: warmVerandaTex,
    color: 0xd6a676,
    roughness: 0.5,
    metalness: 0.04,
    ...pbrMatChannels(pbrWalnut, 8, 1.2, 0.72, 0.72),
  }));
  const carvedOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTexRepeat(worldTex?.woodPlanks?.('warm')?.map, 3, 2),
    color: 0x9c6b42,
    roughness: 0.56,
    metalness: 0.05,
    ...pbrMatChannels(pbrWalnut, 3, 2, 0.88, 0.88),
  }));
  const darkCedarMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: darkBeamTex,
    color: 0x4b3324,
    roughness: 0.7,
    metalness: 0.05,
    ...pbrMatChannels(pbrWalnut, 4, 1.2, 0.86, 0.86),
  }));
  const agedBeamMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTexRepeat(worldTex?.woodPlanks?.('dark')?.map, 5, 1),
    color: 0x382418,
    roughness: 0.76,
    metalness: 0.04,
    ...pbrMatChannels(pbrWalnut, 5, 1, 0.92, 0.92),
  }));
  const plasterWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: timberPlasterTex,
    color: 0xe3d8c4,
    roughness: 0.86,
    ...pbrMatChannels(pbrPlaster, 4, 1.5, 0.68, 0.68),
  }));
  const plainPlasterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeae0cc,
    roughness: 0.88,
    ...pbrMatChannels(pbrPlaster, 6, 2, 0.62, 0.62),
  }));
  const roofSlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: customSlateDiffTex,
    color: 0x5c708e,
    roughness: 0.66,
    metalness: 0.14,
    ...(customSlateNormTex ? { normalMap: customSlateNormTex, normalScale: new THREE.Vector2(1.05, 1.05) } : {}),
    ...(pbrAshlar?.roughnessMap ? { roughnessMap: cloneTexRepeat(pbrAshlar.roughnessMap, 11, 2.8) } : {}),
  }));
  const stonePlinthMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: warmStoneTex,
    color: 0xc8bfb0,
    roughness: 0.82,
    metalness: 0.04,
    ...pbrMatChannels(pbrAshlar, 6, 1.6, 1.02, 1.02, libStone?.normalMap, libStone?.roughnessMap),
  }));
  const chimneyStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: darkStoneTex || warmStoneTex,
    color: 0x9aa4b2,
    roughness: 0.85,
    metalness: 0.05,
    ...pbrMatChannels(pbrAshlar, 2.6, 5.2, 1.15, 1.15, libStone?.normalMap, libStone?.roughnessMap),
  }));
  const chimneyQuoinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTexRepeat(worldTex?.stoneWall?.('warm'), 2, 2),
    color: 0xc2b9aa,
    roughness: 0.8,
    metalness: 0.04,
    ...pbrMatChannels(pbrAshlar, 2, 2, 1.0, 1.0, libStone?.normalMap, libStone?.roughnessMap),
  }));
  const courtyardCobbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cobbleMapTex,
    roughnessMap: cobbleRoughTex || cloneTexRepeat(pbrCobble?.roughnessMap, 10, 3),
    color: 0xb6c0cc,
    roughness: 0.68,
    metalness: 0.08,
    ...(pbrCobble?.normalMap ? { normalMap: cloneTexRepeat(pbrCobble.normalMap, 10, 3), normalScale: new THREE.Vector2(1.0, 1.0) } : {}),
  }));
  const snowGroundMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf2fc,
    roughness: 0.72,
    metalness: 0.04,
    ...(libSnow?.normalMap ? { normalMap: cloneTexRepeat(libSnow.normalMap, 8, 3), normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
    ...(libSnow?.roughnessMap ? { roughnessMap: cloneTexRepeat(libSnow.roughnessMap, 8, 3) } : {}),
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x252a34,
    roughness: 0.42,
    metalness: 0.84,
    ...pbrMatChannels(pbrIron, 2, 2, 0.62, 0.62),
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4a955,
    roughness: 0.32,
    metalness: 0.86,
    ...pbrMatChannels(pbrIron, 2, 2, 0.35, 0.35),
  }));
  const copperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb87344,
    roughness: 0.38,
    metalness: 0.78,
    ...pbrMatChannels(pbrIron, 2, 2, 0.42, 0.42),
  }));
  const louverWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTexRepeat(worldTex?.woodPlanks?.('warm')?.map, 2, 2),
    color: 0x5c7566,
    roughness: 0.68,
    metalness: 0.04,
    ...pbrMatChannels(pbrWalnut, 2, 2, 0.8, 0.8),
  }));
  const spruceFoliageMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a5442,
    roughness: 0.84,
    metalness: 0.02,
  }));
  const hollyBerryMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: new THREE.Color(0x7f1d1d),
    emissiveIntensity: 0.25,
    roughness: 0.36,
  }));

  // 1.2 演武松木地板、外延暖木廊道与前后石砌庭院台基（留足安全余量，绝不露底穿帮）
  const dojoFloor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(34.6, 8.2)), paleWoodFloorMat);
  dojoFloor.rotation.x = -Math.PI * 0.5;
  dojoFloor.position.set(0, 0, -1.6);
  dojoFloor.receiveShadow = true;
  root.add(dojoFloor);

  // 前廊暖色木板（与演武地板拼接过渡，外沿加设雕花木缘线条）
  const frontVeranda = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 0.16, 1.95)), warmWoodMat);
  frontVeranda.position.set(0, -0.072, 2.75);
  frontVeranda.receiveShadow = true;
  root.add(frontVeranda);

  const frontFasciaTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.6, 0.12, 0.14)), carvedOakMat);
  frontFasciaTrim.position.set(0, -0.06, 3.74);
  root.add(frontFasciaTrim);

  // 后廊临雪缘侧横梁与木台边
  const rearVerandaEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.0, 0.28, 0.44)), darkCedarMat);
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

  // 1.3 阿尔卑斯木石精工屋架：雕花托架阳台木栏杆 + 三角形山墙 + 深出檐弧切木椽头 + 叠鳞石板瓦坡屋顶
  const roofGroup = new THREE.Group();
  root.add(roofGroup);

  // 共享精细雕花木托架几何体（S 形卷草阶梯阿尔卑斯木托架，带倒角）
  const corbelShape = new THREE.Shape();
  corbelShape.moveTo(0, 0);
  corbelShape.lineTo(0, -0.78);
  corbelShape.quadraticCurveTo(0.14, -0.74, 0.22, -0.58);
  corbelShape.quadraticCurveTo(0.32, -0.34, 0.56, -0.24);
  corbelShape.quadraticCurveTo(0.76, -0.16, 0.86, 0);
  corbelShape.closePath();
  const carvedCorbelGeo = tracker.geo(new THREE.ExtrudeGeometry(corbelShape, {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
  }));
  carvedCorbelGeo.translate(0, 0, -0.065);

  // 弧切斜撑雕花雀替（梁柱交接处木作工艺）
  const braceShape = new THREE.Shape();
  braceShape.moveTo(0, 0);
  braceShape.lineTo(0.95, 0);
  braceShape.lineTo(0.95, -0.16);
  braceShape.quadraticCurveTo(0.45, -0.22, 0.16, -0.95);
  braceShape.lineTo(0, -0.95);
  braceShape.closePath();
  const kneeBraceGeo = tracker.geo(new THREE.ExtrudeGeometry(braceShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  kneeBraceGeo.translate(0, 0, -0.07);

  // 雕花车床木栏杆柱头（松果/橡实轮廓 LatheGeometry）
  const finialPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.095, 0.06),
    new THREE.Vector2(0.065, 0.10),
    new THREE.Vector2(0.092, 0.18),
    new THREE.Vector2(0.072, 0.26),
    new THREE.Vector2(0.032, 0.32),
    new THREE.Vector2(0.0, 0.36),
  ];
  const finialGeo = tracker.geo(new THREE.LatheGeometry(finialPts, 10));

  // 阿尔卑斯镂空雕花阳台扁木栏板（中段菱花切口轮廓）
  const balusterShape = new THREE.Shape();
  balusterShape.moveTo(-0.055, 0);
  balusterShape.lineTo(0.055, 0);
  balusterShape.lineTo(0.062, 0.18);
  balusterShape.lineTo(0.034, 0.34);
  balusterShape.lineTo(0.064, 0.48);
  balusterShape.lineTo(0.052, 0.72);
  balusterShape.lineTo(-0.052, 0.72);
  balusterShape.lineTo(-0.064, 0.48);
  balusterShape.lineTo(-0.034, 0.34);
  balusterShape.lineTo(-0.062, 0.18);
  balusterShape.closePath();
  const alpineBalusterGeo = tracker.geo(new THREE.ExtrudeGeometry(balusterShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 1,
  }));
  alpineBalusterGeo.translate(0, 0, -0.016);

  // 弧切深出檐木椽头几何体（ExtrudeGeometry 呈现地道欧陆木屋挑檐椽尾）
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.lineTo(1.25, 0);
  tailShape.lineTo(1.25, 0.07);
  tailShape.quadraticCurveTo(1.06, 0.04, 0.92, 0.13);
  tailShape.lineTo(0.76, 0.15);
  tailShape.lineTo(0, 0.16);
  tailShape.closePath();
  const carvedRafterTailGeo = tracker.geo(new THREE.ExtrudeGeometry(tailShape, {
    depth: 0.095,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  }));
  carvedRafterTailGeo.translate(0, -0.08, -0.0475);

  const pillarXs = [-16.3, -12.6, -9.2, -3.55, 3.55, 8.5, 12.6, 16.3];
  const pillarGeo = tracker.geo(new THREE.BoxGeometry(0.38, 5.7, 0.38));
  const pillarCapGeo = tracker.geo(new THREE.BoxGeometry(0.48, 0.16, 0.48));
  const pillarCollarGeo = tracker.geo(new THREE.BoxGeometry(0.43, 0.09, 0.43));
  const pillarBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.28, 0.35, 0.28, 8));
  const pillarPlinthBlockGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.14, 0.56));

  pillarXs.forEach((px, pIdx) => {
    // 后廊柱列（八角柱础 + 柱身 + 铁箍 + 雕花柱头 + 两侧弧形木雀替）
    const pRear = new THREE.Mesh(pillarGeo, darkCedarMat);
    pRear.position.set(px, 2.85, -5.35);
    pRear.castShadow = true;
    const baseRear = new THREE.Mesh(pillarBaseGeo, stonePlinthMat);
    baseRear.position.set(px, 0.18, -5.35);
    const plinthRear = new THREE.Mesh(pillarPlinthBlockGeo, stonePlinthMat);
    plinthRear.position.set(px, 0.05, -5.35);
    const capRear = new THREE.Mesh(pillarCapGeo, carvedOakMat);
    capRear.position.set(px, 5.38, -5.35);
    const strapRear = new THREE.Mesh(pillarCollarGeo, ironMat);
    strapRear.position.set(px, 5.2, -5.35);
    roofGroup.add(pRear, baseRear, plinthRear, capRear, strapRear);

    // 柱顶左右雕花斜撑雀替
    if (pIdx > 0) {
      const brL = new THREE.Mesh(kneeBraceGeo, carvedOakMat);
      brL.position.set(px - 0.18, 5.32, -5.35);
      brL.rotation.y = Math.PI;
      roofGroup.add(brL);
    }
    if (pIdx < pillarXs.length - 1) {
      const brR = new THREE.Mesh(kneeBraceGeo, carvedOakMat);
      brR.position.set(px + 0.18, 5.32, -5.35);
      roofGroup.add(brR);
    }

    // 外露向厅内探出的雕花阳台托架（支承二层木作阳台枋）
    const hallCorbel = new THREE.Mesh(carvedCorbelGeo, carvedOakMat);
    hallCorbel.position.set(px, 4.46, -5.16);
    hallCorbel.rotation.y = -Math.PI * 0.5;
    roofGroup.add(hallCorbel);

    // 外露向后院探出的深出檐雕花木托架
    const rearEaveCorbel = new THREE.Mesh(carvedCorbelGeo, carvedOakMat);
    rearEaveCorbel.position.set(px, 5.38, -5.54);
    rearEaveCorbel.rotation.y = Math.PI * 0.5;
    roofGroup.add(rearEaveCorbel);

    // 前廊檐柱（避开中景视野，保留两侧与中偏角支撑，配完整木石工艺）
    if (Math.abs(px) >= 8.4) {
      const pFront = new THREE.Mesh(pillarGeo, darkCedarMat);
      pFront.position.set(px, 2.85, 3.55);
      pFront.castShadow = true;
      const baseFront = new THREE.Mesh(pillarBaseGeo, stonePlinthMat);
      baseFront.position.set(px, 0.1, 3.55);
      const plinthFront = new THREE.Mesh(pillarPlinthBlockGeo, stonePlinthMat);
      plinthFront.position.set(px, -0.04, 3.55);
      const capFront = new THREE.Mesh(pillarCapGeo, carvedOakMat);
      capFront.position.set(px, 5.48, 3.55);
      const strapFront = new THREE.Mesh(pillarCollarGeo, ironMat);
      strapFront.position.set(px, 5.3, 3.55);
      const frontEaveCorbel = new THREE.Mesh(carvedCorbelGeo, carvedOakMat);
      frontEaveCorbel.position.set(px, 5.46, 3.74);
      frontEaveCorbel.rotation.y = -Math.PI * 0.5;
      const frontBraceIn = new THREE.Mesh(kneeBraceGeo, carvedOakMat);
      frontBraceIn.position.set(px + (px < 0 ? 0.18 : -0.18), 5.45, 3.55);
      if (px > 0) frontBraceIn.rotation.y = Math.PI;
      roofGroup.add(pFront, baseFront, plinthFront, capFront, strapFront, frontEaveCorbel, frontBraceIn);
    }

    // 纵向过梁与人字屋架斜梁（配锻铁连接箍）
    const tieBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.36, 10.8)), agedBeamMat);
    tieBeam.position.set(px, 5.55, -0.7);
    const kingPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 2.58, 0.26)), agedBeamMat);
    kingPost.position.set(px, 6.85, -0.7);
    const collarTie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.22, 4.4)), darkCedarMat);
    collarTie.position.set(px, 6.95, -0.7);
    const jointIron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.42, 0.42)), ironMat);
    jointIron.position.set(px, 5.55, -0.7);
    roofGroup.add(tieBeam, kingPost, collarTie, jointIron);

    [-1, 1].forEach((dir) => {
      const rafter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.26, 7.2)), agedBeamMat);
      rafter.position.set(px, 6.82, -0.7 + dir * 2.95);
      rafter.rotation.x = dir * 0.44;
      roofGroup.add(rafter);
      // 人字架斜撑木臂
      const strut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 1.55, 0.16)), carvedOakMat);
      strut.position.set(px, 6.32, -0.7 + dir * 1.12);
      strut.rotation.x = -dir * 0.68;
      roofGroup.add(strut);
    });
  });

  // 贯通横向大梁、檐枋、二层阳台承重枋与屋脊大檩
  const purlinSpecs = [
    [0, 5.45, -5.35, 36.2, 0.38, 0.4],
    [0, 5.65, 3.65, 36.6, 0.4, 0.42],
    [0, 8.12, -0.7, 36.8, 0.44, 0.44],
    [0, 6.82, -3.15, 36.4, 0.28, 0.3],
    [0, 6.82, 1.85, 36.4, 0.28, 0.3],
  ];
  purlinSpecs.forEach(([x, y, z, w, h, d]) => {
    const beam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, d)), agedBeamMat);
    beam.position.set(x, y, z);
    roofGroup.add(beam);
  });

  // 细密檐椽排布 + 外露深出檐弧切木椽头（InstancedMesh 打造地道阿尔卑斯挑檐韵律）
  const rafterCount = 48;
  const rafterSmallGeo = tracker.geo(new THREE.BoxGeometry(0.095, 0.13, 7.6));
  const rafterInst = new THREE.InstancedMesh(rafterSmallGeo, darkCedarMat, rafterCount * 2);
  const rafterTailInst = new THREE.InstancedMesh(carvedRafterTailGeo, carvedOakMat, rafterCount * 2);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < rafterCount; i++) {
    const rx = -17.8 + (i / (rafterCount - 1)) * 35.6;
    // 后坡细椽
    dummy.position.set(rx, 6.84, -3.72);
    dummy.rotation.set(-0.44, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rafterInst.setMatrixAt(i * 2, dummy.matrix);

    // 前坡细椽
    dummy.position.set(rx, 6.84, 2.32);
    dummy.rotation.set(0.44, 0, 0);
    dummy.updateMatrix();
    rafterInst.setMatrixAt(i * 2 + 1, dummy.matrix);

    // 后檐外露雕花弧切椽头（深出檐至 z ≈ -7.1）
    dummy.position.set(rx, 5.18, -6.12);
    dummy.rotation.set(0, Math.PI * 0.5, -0.44);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rafterTailInst.setMatrixAt(i * 2, dummy.matrix);

    // 前檐外露雕花弧切椽头（深出檐至 z ≈ +5.2）
    dummy.position.set(rx, 5.26, 4.45);
    dummy.rotation.set(0, -Math.PI * 0.5, -0.44);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rafterTailInst.setMatrixAt(i * 2 + 1, dummy.matrix);
  }
  rafterInst.instanceMatrix.needsUpdate = true;
  rafterTailInst.instanceMatrix.needsUpdate = true;
  roofGroup.add(rafterInst, rafterTailInst);

  // 双坡叠鳞石板瓦屋顶（加深挑檐出挑）+ 脊瓦 + 铜制挡雪栏 + 檐口积雪条 + 相机上方防漏封顶
  const backRoofSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(39.4, 0.24, 7.9)), roofSlateMat);
  backRoofSlope.position.set(0, 6.95, -3.85);
  backRoofSlope.rotation.x = -0.44;
  const frontRoofSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(39.4, 0.24, 8.4)), roofSlateMat);
  frontRoofSlope.position.set(0, 6.88, 2.62);
  frontRoofSlope.rotation.x = 0.44;
  // 屋脊半圆压脊石板瓦与檐口雪条
  const ridgeCapBeam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 39.6, 10)), roofSlateMat);
  ridgeCapBeam.rotation.z = Math.PI * 0.5;
  ridgeCapBeam.position.set(0, 8.42, -0.68);
  const ridgeSnowLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(39.0, 0.14, 0.44)), snowGroundMat);
  ridgeSnowLine.position.set(0, 8.62, -0.68);
  // 铜制屋檐挡雪栏（阿尔卑斯温泉旅馆标志性细节）
  const snowGuardBack = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 37.8, 8)), copperMat);
  snowGuardBack.rotation.z = Math.PI * 0.5;
  snowGuardBack.position.set(0, 5.66, -6.58);
  const eaveSnowBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(38.6, 0.18, 0.72)), snowGroundMat);
  eaveSnowBack.position.set(0, 5.46, -6.92);
  eaveSnowBack.rotation.x = -0.32;
  // 屋檐雕花水波封檐板（Bargeboard Fascia）
  const backFascia = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(39.2, 0.22, 0.1)), carvedOakMat);
  backFascia.position.set(0, 5.18, -7.28);
  const frontOverhangSeal = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(54, 10)), agedBeamMat);
  frontOverhangSeal.rotation.x = Math.PI * 0.5;
  frontOverhangSeal.position.set(0, 6.35, 9.2);
  roofGroup.add(backRoofSlope, frontRoofSlope, ridgeCapBeam, ridgeSnowLine, snowGuardBack, eaveSnowBack, backFascia, frontOverhangSeal);

  // ---------------------------------------------------------------------------
  // 1.3b 外露雕花托架木阳台栏杆（二层观雪木廊 + 缘侧矮木扶栏，全面精雕木作）
  // ---------------------------------------------------------------------------
  const balconyGroup = new THREE.Group();
  root.add(balconyGroup);

  function buildAlpineBalconyBay({ x0, x1, y, z, depth = 0.78, withPlanter = true }) {
    const bg = new THREE.Group();
    const len = Math.max(0.8, x1 - x0);
    const cx = (x0 + x1) * 0.5;

    // 外挑阳台承重底板与雕花裙边
    const deck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + 0.16, 0.13, depth)), warmWoodMat);
    deck.position.set(cx, y, z + depth * 0.35);
    const apron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + 0.22, 0.18, 0.08)), carvedOakMat);
    apron.position.set(cx, y - 0.12, z + depth * 0.74);
    bg.add(deck, apron);

    // 底部外露雕花托架列（每 ~1.6m 一只 S 形木托架）
    const corbelCount = Math.max(2, Math.round(len / 1.75) + 1);
    for (let i = 0; i < corbelCount; i++) {
      const bx = x0 + (i / (corbelCount - 1)) * len;
      const cb = new THREE.Mesh(carvedCorbelGeo, carvedOakMat);
      cb.position.set(bx, y - 0.04, z + 0.02);
      cb.rotation.y = -Math.PI * 0.5;
      cb.scale.set(0.88, 0.85, 1.0);
      bg.add(cb);
    }

    // 上下水平雕花栏杆扶手与底枋
    const railZ = z + depth * 0.72;
    const botRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + 0.06, 0.085, 0.1)), darkCedarMat);
    botRail.position.set(cx, y + 0.14, railZ);
    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + 0.18, 0.1, 0.15)), carvedOakMat);
    topRail.position.set(cx, y + 0.88, railZ);
    bg.add(botRail, topRail);

    // 镂空菱花雕花木栏板（InstancedMesh 高密精工）
    const pickCount = Math.max(4, Math.floor(len / 0.23));
    const pickInst = new THREE.InstancedMesh(alpineBalusterGeo, warmWoodMat, pickCount);
    for (let i = 0; i < pickCount; i++) {
      const px = x0 + 0.18 + ((len - 0.36) * i) / Math.max(1, pickCount - 1);
      dummy.position.set(px, y + 0.14, railZ);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      pickInst.setMatrixAt(i, dummy.matrix);
    }
    pickInst.instanceMatrix.needsUpdate = true;
    bg.add(pickInst);

    // 两端及中段雕花望柱与车床橡实柱头
    const postPositions = len > 5.0 ? [x0 + 0.06, cx, x1 - 0.06] : [x0 + 0.06, x1 - 0.06];
    postPositions.forEach((px) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 0.96, 0.15)), darkCedarMat);
      post.position.set(px, y + 0.48, railZ);
      const finial = new THREE.Mesh(finialGeo, carvedOakMat);
      finial.position.set(px, y + 0.94, railZ);
      bg.add(post, finial);
    });

    // 阿尔卑斯雪杉与冬青红果吊篮花槽
    if (withPlanter) {
      const boxW = Math.min(1.85, len * 0.44);
      const pBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(boxW, 0.24, 0.24)), darkCedarMat);
      pBox.position.set(cx, y + 0.72, railZ + 0.15);
      const pRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(boxW + 0.06, 0.05, 0.28)), carvedOakMat);
      pRim.position.set(cx, y + 0.84, railZ + 0.15);
      bg.add(pBox, pRim);

      const sprigCount = Math.max(5, Math.floor(boxW * 4));
      for (let s = 0; s < sprigCount; s++) {
        const sx = cx - boxW * 0.42 + (s / Math.max(1, sprigCount - 1)) * boxW * 0.84;
        const puff = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.13, 0)), spruceFoliageMat);
        puff.position.set(sx, y + 0.92 + (s % 2) * 0.04, railZ + 0.16);
        puff.scale.set(1.15, 0.75, 0.95);
        bg.add(puff);
        if (s % 2 === 0) {
          const berry = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 6, 6)), hollyBerryMat);
          berry.position.set(sx + 0.04, y + 0.96, railZ + 0.24);
          bg.add(berry);
        }
      }
      const snowStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(boxW * 0.88, 0.06, 0.16)), snowGroundMat);
      snowStrip.position.set(cx, y + 1.0, railZ + 0.14);
      bg.add(snowStrip);
    }

    balconyGroup.add(bg);
    return bg;
  }

  // 二层左右翼外露雕花托架木阳台（高悬于 y = 4.46，环绕神龛左右并彻底让出中央金匾视野！）
  buildAlpineBalconyBay({ x0: -15.85, x1: -9.45, y: 4.46, z: -5.22, depth: 0.76, withPlanter: true });
  buildAlpineBalconyBay({ x0: -8.95, x1: -3.82, y: 4.46, z: -5.22, depth: 0.76, withPlanter: true });
  buildAlpineBalconyBay({ x0: 3.82, x1: 8.28, y: 4.46, z: -5.22, depth: 0.76, withPlanter: true });
  buildAlpineBalconyBay({ x0: 8.78, x1: 15.85, y: 4.46, z: -5.22, depth: 0.76, withPlanter: true });

  // 后廊临雪缘侧低矮雕花木扶栏（仅高 0.78m，把红梅雪院框成画卷且零遮挡中景视线）
  [[-12.35, -9.45], [-8.95, -3.85], [3.85, 8.25]].forEach(([x0, x1]) => {
    const len = x1 - x0;
    const cx = (x0 + x1) * 0.5;
    const topBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.08, 0.13)), carvedOakMat);
    topBar.position.set(cx, 0.78, -5.42);
    const lowBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.06, 0.09)), darkCedarMat);
    lowBar.position.set(cx, 0.22, -5.42);
    const cnt = Math.max(4, Math.floor(len / 0.28));
    const inst = new THREE.InstancedMesh(alpineBalusterGeo, warmWoodMat, cnt);
    for (let i = 0; i < cnt; i++) {
      const px = x0 + 0.16 + ((len - 0.32) * i) / Math.max(1, cnt - 1);
      dummy.position.set(px, 0.2, -5.42);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.92, 0.78, 0.95);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    balconyGroup.add(topBar, lowBar, inst);
  });

  // ---------------------------------------------------------------------------
  // 1.3c 阿尔卑斯三角形木构山墙群（主厅双翼老虎窗山墙 + 两侧巨型木架三角形山墙）
  // ---------------------------------------------------------------------------
  function buildAlpineTriangularGable({ x, y, z, width, height, depth = 1.65, rotY = 0, withAtticWindow = true }) {
    const gg = new THREE.Group();
    gg.position.set(x, y, z);
    gg.rotation.y = rotY;

    const hw = width * 0.5;
    // 三角形抹灰山墙主体（ExtrudeGeometry）
    const triShape = new THREE.Shape();
    triShape.moveTo(-hw, 0);
    triShape.lineTo(hw, 0);
    triShape.lineTo(0, height);
    triShape.closePath();
    const triGeo = tracker.geo(new THREE.ExtrudeGeometry(triShape, { depth: 0.26, bevelEnabled: false }));
    triGeo.translate(0, 0, -0.13);
    const triMesh = new THREE.Mesh(triGeo, plasterWallMat);
    gg.add(triMesh);

    // 底部水平承重木梁 + 中央竖直中柱 + 两侧斜撑半木构架
    const baseBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.45, 0.22, 0.36)), agedBeamMat);
    baseBeam.position.set(0, 0.06, 0.04);
    const king = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, height - 0.1, 0.32)), darkCedarMat);
    king.position.set(0, height * 0.5, 0.04);
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.52, 0.15, 0.32)), darkCedarMat);
    collar.position.set(0, height * 0.46, 0.04);
    gg.add(baseBeam, king, collar);

    // 双坡石板瓦屋面 + 深出檐雕花封檐板 + 斜挑木椽头 + 屋檐积雪
    const slopeLen = Math.hypot(hw + 0.58, height + 0.22);
    const slopeAng = Math.atan2(height, hw);
    [-1, 1].forEach((side) => {
      const slope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(slopeLen, 0.16, depth)), roofSlateMat);
      slope.position.set(side * (hw * 0.5 + 0.18), height * 0.5 + 0.1, 0.15);
      slope.rotation.z = -side * slopeAng;
      const barge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(slopeLen + 0.12, 0.22, 0.1)), carvedOakMat);
      barge.position.set(side * (hw * 0.5 + 0.18), height * 0.5 + 0.02, depth * 0.5 + 0.16);
      barge.rotation.z = -side * slopeAng;
      const snowSl = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(slopeLen * 0.94, 0.11, depth * 0.88)), snowGroundMat);
      snowSl.position.set(side * (hw * 0.5 + 0.16), height * 0.5 + 0.22, 0.15);
      snowSl.rotation.z = -side * slopeAng;
      // 山墙斜木构撑杆
      const diag = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, height * 0.62, 0.3)), darkCedarMat);
      diag.position.set(side * hw * 0.32, height * 0.26, 0.04);
      diag.rotation.z = side * 0.62;
      // 深出檐外露木椽尾（每坡 3 根）
      for (let r = 0; r < 3; r++) {
        const f = 0.22 + r * 0.28;
        const purlTail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 0.16, depth + 0.55)), carvedOakMat);
        purlTail.position.set(side * hw * f, height * (1 - f) - 0.04, 0.24);
        gg.add(purlTail);
      }
      gg.add(slope, barge, snowSl, diag);
    });

    // 山墙尖顶车床木尖塔饰（Alpine Gable Finial）
    const apexFinial = new THREE.Mesh(finialGeo, carvedOakMat);
    apexFinial.position.set(0, height + 0.16, depth * 0.5 + 0.14);
    apexFinial.scale.set(1.25, 1.55, 1.25);
    const apexDrop = new THREE.Mesh(finialGeo, carvedOakMat);
    apexDrop.position.set(0, height - 0.06, depth * 0.5 + 0.14);
    apexDrop.rotation.z = Math.PI;
    apexDrop.scale.set(0.9, 1.1, 0.9);
    gg.add(apexFinial, apexDrop);

    // 山墙中央凹进菱花暖光阁楼窗
    if (withAtticWindow) {
      const awW = Math.min(1.05, width * 0.24);
      const awH = Math.min(0.92, height * 0.42);
      const awY = height * 0.32;
      const frame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(awW + 0.18, awH + 0.18, 0.24)), darkCedarMat);
      frame.position.set(0, awY, 0.12);
      const glowMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xfff3cf,
        emissive: new THREE.Color(0xffb858),
        emissiveIntensity: 0.92,
        roughness: 0.35,
      }));
      recessedWinGlowMats.push(glowMat);
      const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(awW - 0.04, awH - 0.04)), glowMat);
      pane.position.set(0, awY, 0.20);
      const mV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, awH, 0.06)), darkCedarMat);
      mV.position.set(0, awY, 0.22);
      const mH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(awW, 0.05, 0.06)), darkCedarMat);
      mH.position.set(0, awY, 0.22);
      const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(awW + 0.3, 0.09, 0.26)), carvedOakMat);
      sill.position.set(0, awY - awH * 0.5 - 0.06, 0.18);
      gg.add(frame, pane, mV, mH, sill);
    }

    roofGroup.add(gg);
    return gg;
  }

  // 主厅中央上方宏伟三角形木构山墙（x=0, y=5.52, z=-5.26，加冕于霁馆神龛之上！）
  buildAlpineTriangularGable({ x: 0, y: 5.52, z: -5.26, width: 7.4, height: 2.35, depth: 1.55, rotY: 0, withAtticWindow: true });
  // 左右两翼对称三角形老虎窗山墙（阿尔卑斯温泉旅馆标志性三山墙天际线）
  buildAlpineTriangularGable({ x: -10.9, y: 5.5, z: -5.28, width: 4.5, height: 1.72, depth: 1.35, rotY: 0, withAtticWindow: true });
  buildAlpineTriangularGable({ x: 10.6, y: 5.5, z: -5.28, width: 4.5, height: 1.72, depth: 1.35, rotY: 0, withAtticWindow: true });
  // 左右侧墙高耸完整三角形半木山墙（填满侧墙至屋脊三角空间）
  buildAlpineTriangularGable({ x: -16.45, y: 5.45, z: -0.7, width: 9.8, height: 2.85, depth: 0.72, rotY: Math.PI * 0.5, withAtticWindow: true });
  buildAlpineTriangularGable({ x: 16.45, y: 5.45, z: -0.7, width: 9.8, height: 2.85, depth: 0.72, rotY: -Math.PI * 0.5, withAtticWindow: true });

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

  // ---------------------------------------------------------------------------
  // 真 3D 凹进百叶花窗构建器（深凹窗框 + 菱格铅条暖光玻璃 + 真 3D 斜板百叶木窗扇 + 窗下木雕花槽）
  // ---------------------------------------------------------------------------
  const leadedWindowTex = makeCanvasTex(256, 256, (g, w, h) => {
    const grad = g.createRadialGradient(w * 0.5, h * 0.48, 12, w * 0.5, h * 0.5, w * 0.68);
    grad.addColorStop(0, '#fff7dc');
    grad.addColorStop(0.52, '#f9cc7c');
    grad.addColorStop(1, '#c87e34');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    // 铅条菱形花窗网格
    g.strokeStyle = 'rgba(42,28,20,0.68)';
    g.lineWidth = 3;
    const step = 32;
    for (let k = -h; k < w + h; k += step) {
      g.beginPath();
      g.moveTo(k, 0);
      g.lineTo(k + h, h);
      g.stroke();
      g.beginPath();
      g.moveTo(k, h);
      g.lineTo(k + h, 0);
      g.stroke();
    }
    // 四角雪晶淡蓝点缀
    g.fillStyle = 'rgba(186,230,253,0.34)';
    [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]].forEach(([cx, cy]) => {
      g.beginPath();
      g.arc(cx, cy, 14, 0, Math.PI * 2);
      g.fill();
    });
  });

  const recessedGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: leadedWindowTex || shojiTex,
    emissiveMap: leadedWindowTex || shojiTex,
    emissive: new THREE.Color(0xffb858),
    emissiveIntensity: 0.88,
    roughness: 0.28,
    metalness: 0.1,
  }));
  recessedWinGlowMats.push(recessedGlassMat);

  function buildRecessedLouverWindow({
    x,
    y,
    z,
    rotY = 0,
    width = 1.72,
    height = 2.05,
    depth = 0.28,
    openAngle = 0.36,
    withFlowerBox = true,
  }) {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;

    const hw = width * 0.5;
    const hh = height * 0.5;
    const frameT = 0.11;

    // 1. 真实物理凹进四壁窗套（深凹 0.28m，自带立面阴影层次）
    const jambGeo = tracker.geo(new THREE.BoxGeometry(frameT, height + frameT * 2, depth));
    [-1, 1].forEach((s) => {
      const jb = new THREE.Mesh(jambGeo, darkCedarMat);
      jb.position.set(s * (hw + frameT * 0.5), 0, depth * 0.35);
      wg.add(jb);
    });
    const headTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.44, 0.16, depth + 0.18)), carvedOakMat);
    headTrim.position.set(0, hh + 0.1, depth * 0.48);
    const headCapSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.42, 0.06, depth * 0.85)), snowGroundMat);
    headCapSnow.position.set(0, hh + 0.2, depth * 0.48);
    const sillBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.38, 0.12, depth + 0.22)), stonePlinthMat);
    sillBoard.position.set(0, -hh - 0.08, depth * 0.46);
    wg.add(headTrim, headCapSnow, sillBoard);

    // 窗楣下双侧迷你木托架
    [-1, 1].forEach((s) => {
      const miniCb = new THREE.Mesh(carvedCorbelGeo, carvedOakMat);
      miniCb.position.set(s * (hw + 0.04), hh + 0.02, depth * 0.44);
      miniCb.rotation.y = -Math.PI * 0.5;
      miniCb.scale.set(0.32, 0.32, 0.65);
      wg.add(miniCb);
    });

    // 2. 深陷凹槽内的发光铅条菱花玻璃 + 真 3D 十字窗棂
    const glassPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width, height)), recessedGlassMat);
    glassPane.position.set(0, 0, -0.02);
    wg.add(glassPane);

    const mullV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, height, 0.07)), darkCedarMat);
    mullV.position.set(0, 0, 0.025);
    const mullH1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, 0.055, 0.07)), darkCedarMat);
    mullH1.position.set(0, height * 0.16, 0.025);
    const mullH2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, 0.045, 0.06)), darkCedarMat);
    mullH2.position.set(0, -height * 0.18, 0.025);
    // 顶部木雕花拱饰片
    const archTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(hw * 0.46, 0.028, 6, 14, Math.PI)), carvedOakMat);
    archTrim.position.set(0, hh - hw * 0.42, 0.04);
    wg.add(mullV, mullH1, mullH2, archTrim);

    // 3. 左右双扇真 3D 铰接百叶木窗扇（斜开迎光，每扇含独立倾斜百叶叶片 + 锻铁合页 + 阿尔卑斯心形/菱花浮雕）
    const shutterW = hw * 0.96;
    const shutterH = height - 0.04;
    const slatCount = Math.max(5, Math.floor(shutterH / 0.18));
    [-1, 1].forEach((side) => {
      const hingePivot = new THREE.Group();
      hingePivot.position.set(side * (hw + 0.04), 0, depth * 0.72);
      // 向两侧自然微敞，露出深凹发光花窗
      hingePivot.rotation.y = side * (Math.PI - openAngle);

      const leafOffsetX = -side * (shutterW * 0.5);
      // 外框竖梃与横档
      const stileGeo = tracker.geo(new THREE.BoxGeometry(0.068, shutterH, 0.052));
      [-1, 1].forEach((st) => {
        const stile = new THREE.Mesh(stileGeo, louverWoodMat);
        stile.position.set(leafOffsetX + st * (shutterW * 0.5 - 0.034), 0, 0);
        hingePivot.add(stile);
      });
      const railGeo = tracker.geo(new THREE.BoxGeometry(shutterW, 0.085, 0.052));
      [shutterH * 0.5 - 0.042, 0.04, -shutterH * 0.5 + 0.042].forEach((ry) => {
        const rl = new THREE.Mesh(railGeo, louverWoodMat);
        rl.position.set(leafOffsetX, ry, 0);
        hingePivot.add(rl);
      });

      // 真 3D 倾斜百叶木叶片
      const slatGeo = tracker.geo(new THREE.BoxGeometry(shutterW - 0.12, 0.022, 0.062));
      for (let k = 0; k < slatCount; k++) {
        const sy = -shutterH * 0.42 + (k / Math.max(1, slatCount - 1)) * (shutterH * 0.84);
        if (Math.abs(sy - 0.04) < 0.07) continue;
        const slat = new THREE.Mesh(slatGeo, carvedOakMat);
        slat.position.set(leafOffsetX, sy, 0);
        slat.rotation.x = 0.46;
        hingePivot.add(slat);
      }

      // 锻铁长条合页（2 道）
      [shutterH * 0.34, -shutterH * 0.34].forEach((hy) => {
        const hingeStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(shutterW * 0.62, 0.045, 0.064)), ironMat);
        hingeStrap.position.set(-side * (shutterW * 0.31), hy, 0);
        hingePivot.add(hingeStrap);
      });

      wg.add(hingePivot);
    });

    // 4. 窗下阿尔卑斯木雕花槽（雪松枝 + 冬青红果 + 细雪）
    if (withFlowerBox) {
      const fbW = width + 0.12;
      const fb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fbW, 0.24, 0.28)), darkCedarMat);
      fb.position.set(0, -hh - 0.25, depth * 0.72);
      const fbTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fbW + 0.06, 0.05, 0.32)), carvedOakMat);
      fbTrim.position.set(0, -hh - 0.13, depth * 0.72);
      wg.add(fb, fbTrim);

      const cnt = Math.max(4, Math.floor(fbW * 3.2));
      for (let i = 0; i < cnt; i++) {
        const fx = -fbW * 0.4 + (i / Math.max(1, cnt - 1)) * fbW * 0.8;
        const foliage = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.12, 0)), spruceFoliageMat);
        foliage.position.set(fx, -hh - 0.05 + (i % 2) * 0.03, depth * 0.76);
        foliage.scale.set(1.1, 0.72, 0.9);
        wg.add(foliage);
        if (i % 2 === 1) {
          const b = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 6, 6)), hollyBerryMat);
          b.position.set(fx + 0.03, -hh - 0.02, depth * 0.85);
          wg.add(b);
        }
      }
    }

    root.add(wg);
    return wg;
  }

  // 构造带暖黄灯笼门廊、石板瓦小山墙顶与题字木牌的精致出口门廊
  const porchLanternGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff6d6,
    emissive: new THREE.Color(0xffb545),
    emissiveIntensity: 1.55,
    roughness: 0.3,
  }));
  recessedWinGlowMats.push(porchLanternGlassMat);

  function buildCourtyardDoorway({ x, z, rotY, title, sub, accentHex, style = 'gate' }) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    // 门框石柱础 + 双木柱 + 弧形木雀替 + 雕花过梁
    [-1.02, 1.02].forEach((px) => {
      const pBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.24, 0.34)), stonePlinthMat);
      pBase.position.set(px, 0.12, 0);
      const p = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 3.12, 0.26)), darkCedarMat);
      p.position.set(px, 1.66, 0);
      const br = new THREE.Mesh(kneeBraceGeo, carvedOakMat);
      br.position.set(px + (px < 0 ? 0.1 : -0.1), 3.08, 0.04);
      br.scale.set(0.52, 0.52, 0.8);
      if (px > 0) br.rotation.y = Math.PI;
      g.add(pBase, p, br);
    });
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.75, 0.26, 0.38)), agedBeamMat);
    lintel.position.set(0, 3.2, 0);
    g.add(lintel);

    // 门廊小双坡石板瓦雨棚（带外露椽头与顶脊积雪）
    [-1, 1].forEach((side) => {
      const slope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.68, 0.13, 1.28)), roofSlateMat);
      slope.position.set(side * 0.72, 3.68, 0.22);
      slope.rotation.z = -side * 0.38;
      const snowSl = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.08, 1.12)), snowGroundMat);
      snowSl.position.set(side * 0.72, 3.78, 0.22);
      snowSl.rotation.z = -side * 0.38;
      g.add(slope, snowSl);
    });
    for (let r = -2; r <= 2; r++) {
      const tail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.1, 1.38)), carvedOakMat);
      tail.position.set(r * 0.56, 3.38, 0.22);
      g.add(tail);
    }

    // 门后透出柔和引路光幕
    const glowMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
    }));
    const backdrop = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.78, 2.95)), glowMat);
    backdrop.position.set(0, 1.48, -0.18);
    g.add(backdrop);

    // 半掩双扇镶板木门（配锻铁门环与合页）
    const leafMat = style === 'wicket' ? warmWoodMat : darkCedarMat;
    [-1, 1].forEach((s) => {
      const leafGrp = new THREE.Group();
      leafGrp.position.set(s * 0.9, 1.44, 0.02);
      leafGrp.rotation.y = s * 0.58;
      const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 2.86, 0.085)), leafMat);
      leaf.position.set(-s * 0.38, 0, 0);
      const ironBandT = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.055, 0.1)), ironMat);
      ironBandT.position.set(-s * 0.34, 0.85, 0);
      const ironBandB = ironBandT.clone();
      ironBandB.position.y = -0.85;
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.06, 0.014, 6, 12)), brassMat);
      ring.position.set(-s * 0.62, 0.02, 0.06);
      leafGrp.add(leaf, ironBandT, ironBandB, ring);
      g.add(leafGrp);
    });

    // 门槛与台阶
    if (style === 'steps') {
      for (let i = 0; i < 3; i++) {
        const st = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.96, 0.12, 0.38)), warmWoodMat);
        st.position.set(0, 0.06 + i * 0.06, -0.12 + i * 0.28);
        g.add(st);
      }
    } else {
      const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.24, 0.15, 0.58)), stonePlinthMat);
      sill.position.set(0, 0.075, 0.14);
      g.add(sill);
    }

    // 门廊两侧锻铁卷花灯架 + 3D 六角暖黄宫灯（风动轻摆！）
    [-1, 1].forEach((side, lIdx) => {
      const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.05, 0.48)), ironMat);
      arm.position.set(side * 1.12, 2.86, 0.28);
      const scroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.016, 6, 12, Math.PI * 1.3)), ironMat);
      scroll.position.set(side * 1.12, 2.74, 0.24);
      scroll.rotation.y = Math.PI * 0.5;
      g.add(arm, scroll);

      const lPivot = new THREE.Group();
      lPivot.position.set(side * 1.12, 2.82, 0.48);
      const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 6)), ironMat);
      chain.position.y = -0.1;
      const roofCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.2, 0.16, 6)), ironMat);
      roofCap.position.y = -0.24;
      const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.11, 0.34, 6)), porchLanternGlassMat);
      body.position.y = -0.46;
      const botCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.12, 0.07, 0.07, 6)), ironMat);
      botCap.position.y = -0.66;
      const haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: worldTex?.glowDisc?.() || null,
        color: 0xffc668,
        transparent: true,
        opacity: 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.position.y = -0.46;
      halo.scale.set(1.65, 1.65, 1);
      lPivot.add(chain, roofCap, body, botCap, halo);
      g.add(lPivot);
      porchLanterns.push({ pivot: lPivot, haloMat, phase: x * 0.31 + z * 0.47 + lIdx * 1.9 });
    });

    // 题字木牌（加设雕刻木外框）
    const signTex = buildDoorSignTex(title, sub);
    const signMat = tracker.mat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.62 }));
    const sign = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 0.58, 0.07)), signMat);
    sign.position.set(0, 3.12, 0.25);
    g.add(sign);

    root.add(g);
    return g;
  }

  // 左右侧墙封堵（留门洞且外部再包覆外墙防穿帮，侧窗全面升级为真 3D 凹进百叶花窗！）
  [-16.55, 16.55].forEach((wx) => {
    const signX = wx < 0 ? 1 : -1;
    // 上半泥灰木构墙体
    const upperWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 3.2, 10.6)), plasterWallMat);
    upperWall.position.set(wx, 4.9, -0.6);
    root.add(upperWall);

    // 两侧夹道中柱段墙体 + 石砌护墙裙脚
    const midWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.3, 3.3, 1.2)), plasterWallMat);
    midWall.position.set(wx, 1.65, -0.25);
    const dadoWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.92, 2.85)), stonePlinthMat);
    dadoWall.position.set(wx, 0.46, -3.95);
    const backPierWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 4.2, 2.85)), plasterWallMat);
    backPierWall.position.set(wx, 2.6, -3.95);
    root.add(midWall, dadoWall, backPierWall);

    // 侧壁后段真 3D 凹进百叶花窗（替代平面 sideShoji！）
    buildRecessedLouverWindow({
      x: wx + signX * 0.14,
      y: 2.38,
      z: -3.95,
      rotY: signX * Math.PI * 0.5,
      width: 1.85,
      height: 2.05,
      depth: 0.26,
      openAngle: 0.34,
      withFlowerBox: true,
    });

    // 门外再封一层深蓝夜雪背景壁（确保斜视门洞永不漏黑）
    const outerBoxWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.5, 11.5, 22)), plainPlasterMat);
    outerBoxWall.position.set(wx - signX * 5.8, 5.2, -3.5);
    root.add(outerBoxWall);
  });

  // 4 个出口精准呼应暖黄灯笼建筑门廊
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
    const barkMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2d1f1d,
      roughness: 0.92,
      ...pbrMatChannels(pbrWalnut, 1, 2, 0.75, 0.75, libBark?.normalMap, libBark?.roughnessMap),
    }));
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

  // 后廊木框格栅、旅馆两翼石砌护墙 + 真 3D 凹进百叶花窗（留出中景雪梅庭院如流动水墨画卷）
  const backTransom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.6, 0.68, 0.22)), darkCedarMat);
  backTransom.position.set(0, 5.05, -5.32);
  root.add(backTransom);

  // 左右翼实体半木石砌外墙 + 真 3D 凹进百叶花窗（替代单薄平面 shoji 门板）
  [-14.4, -10.9, 14.4].forEach((sx) => {
    const stoneBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.35, 1.05, 0.34)), stonePlinthMat);
    stoneBase.position.set(sx, 0.52, -5.34);
    const plasterBay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.35, 3.65, 0.28)), plasterWallMat);
    plasterBay.position.set(sx, 2.86, -5.36);
    root.add(stoneBase, plasterBay);
    buildRecessedLouverWindow({
      x: sx,
      y: 2.52,
      z: -5.22,
      rotY: 0,
      width: 1.72,
      height: 1.98,
      depth: 0.26,
      openAngle: 0.36,
      withFlowerBox: true,
    });
  });

  // ---------------------------------------------------------------------------
  // 1.5b 高耸石砌冒烟壁炉烟囱（左翼主壁炉石烟囱 + 右翼汤屋石烟囱，带凸出转角石、积雪阶檐、陶烟筒与袅袅暖烟）
  // ---------------------------------------------------------------------------
  const smokePuffTex = makeCanvasTex(128, 128, (g, w, h) => {
    const rg = g.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, w * 0.48);
    rg.addColorStop(0.0, 'rgba(248, 244, 236, 0.82)');
    rg.addColorStop(0.45, 'rgba(220, 228, 240, 0.46)');
    rg.addColorStop(1.0, 'rgba(200, 215, 235, 0.0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, w, h);
  });

  function buildAlpineStoneChimney({ x, z, baseW = 2.05, shaftW = 1.24, topY = 9.9, smokeCount = 14, seedOff = 0, withFirebox = false }) {
    const cg = new THREE.Group();
    cg.position.set(x, -0.28, z);

    const lowerH = 3.85;
    const midH = 1.95;
    const upperH = Math.max(2.2, topY - lowerH - midH);

    // 1. 宽厚石砌壁炉基座与收阶斜肩
    const lowerBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(baseW, lowerH, baseW * 0.86)), chimneyStoneMat);
    lowerBase.position.y = lowerH * 0.5;
    lowerBase.castShadow = true;
    lowerBase.receiveShadow = true;
    const shoulderSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(baseW + 0.18, 0.22, baseW * 0.86 + 0.18)), stonePlinthMat);
    shoulderSlab.position.y = lowerH + 0.06;
    const shoulderSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(baseW + 0.14, 0.1, baseW * 0.86 + 0.14)), snowGroundMat);
    shoulderSnow.position.y = lowerH + 0.2;
    cg.add(lowerBase, shoulderSlab, shoulderSnow);

    // 可选：面向廊院的拱券石砌炉膛壁龛与暗红余烬铁炉箅（彰显旅馆大壁炉实体厚度）
    if (withFirebox) {
      const fz = baseW * 0.43 + 0.04;
      const mantel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(baseW * 0.86, 0.18, 0.26)), carvedOakMat);
      mantel.position.set(0, 1.92, fz + 0.04);
      const archRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.095, 7, 16, Math.PI)), chimneyQuoinMat);
      archRing.position.set(0, 1.18, fz);
      const fireboxBack = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(0.86, 1.05)),
        tracker.mat(new THREE.MeshStandardMaterial({
          color: 0x3b150c,
          emissive: new THREE.Color(0xff5a1f),
          emissiveIntensity: 0.92,
          roughness: 0.85,
        }))
      );
      fireboxBack.position.set(0, 0.94, fz - 0.02);
      const hearthSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(baseW * 0.88, 0.16, 0.34)), stonePlinthMat);
      hearthSill.position.set(0, 0.34, fz + 0.06);
      // 锻铁炉栅竖条
      for (let gIdx = -2; gIdx <= 2; gIdx++) {
        const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.86, 6)), ironMat);
        bar.position.set(gIdx * 0.16, 0.86, fz + 0.05);
        cg.add(bar);
      }
      cg.add(mantel, archRing, fireboxBack, hearthSill);
    }

    // 2. 中段收分石砌烟道 + 上段高耸石砌烟囱筒
    const midW = (baseW + shaftW) * 0.5;
    const midShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(midW, midH, midW * 0.86)), chimneyStoneMat);
    midShaft.position.y = lowerH + midH * 0.5;
    const midLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(midW + 0.16, 0.18, midW * 0.86 + 0.16)), stonePlinthMat);
    midLedge.position.y = lowerH + midH;
    const midSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(midW + 0.12, 0.09, midW * 0.86 + 0.12)), snowGroundMat);
    midSnow.position.y = lowerH + midH + 0.12;

    const upperShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(shaftW, upperH, shaftW * 0.88)), chimneyStoneMat);
    upperShaft.position.y = lowerH + midH + upperH * 0.5;
    cg.add(midShaft, midLedge, midSnow, upperShaft);

    // 3. 3D 错缝凸出转角石（Corner Quoins，彻底告别扁平石柱！）
    const quoinGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.34, 0.28));
    const qTotalY = lowerH + midH + upperH - 0.5;
    for (let qy = 0.35; qy < qTotalY; qy += 0.58) {
      const curW = qy < lowerH ? baseW : qy < lowerH + midH ? midW : shaftW;
      const curD = curW * 0.86;
      const longSide = Math.floor(qy / 0.58) % 2 === 0;
      [-1, 1].forEach((sx) => {
        [-1, 1].forEach((sz) => {
          const q = new THREE.Mesh(quoinGeo, chimneyQuoinMat);
          q.position.set(sx * (curW * 0.5 - 0.04), qy, sz * (curD * 0.5 - 0.02));
          q.scale.set(longSide ? 1.15 : 0.78, 1.0, longSide ? 0.78 : 1.15);
          cg.add(q);
        });
      });
    }

    // 4. 锻铁加固箍带 + 叠涩烟囱冠檐 + 双联陶土烟筒与防雨铁帽
    [lowerH + midH + 0.9, topY - 0.95].forEach((by) => {
      const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(shaftW + 0.08, 0.1, shaftW * 0.88 + 0.08)), ironMat);
      band.position.y = by;
      cg.add(band);
    });
    const crownBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(shaftW + 0.34, 0.22, shaftW * 0.88 + 0.34)), stonePlinthMat);
    crownBase.position.y = topY + 0.06;
    const crownCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(shaftW + 0.48, 0.16, shaftW * 0.88 + 0.48)), stonePlinthMat);
    crownCap.position.y = topY + 0.24;
    const crownSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(shaftW + 0.42, 0.09, shaftW * 0.88 + 0.42)), snowGroundMat);
    crownSnow.position.y = topY + 0.35;
    cg.add(crownBase, crownCap, crownSnow);

    // 陶土双烟筒 + 锻铁防雪雨罩
    const potMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8e4c36, roughness: 0.78 }));
    [-0.26, 0.26].forEach((px) => {
      const pot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.15, 0.2, 0.58, 10)), potMat);
      pot.position.set(px, topY + 0.62, 0);
      const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.032, 6, 12)), potMat);
      potRim.rotation.x = Math.PI * 0.5;
      potRim.position.set(px, topY + 0.9, 0);
      cg.add(pot, potRim);
    });
    // 铁柱支承弧形烟囱雨罩
    [[-0.42, -0.26], [0.42, -0.26], [-0.42, 0.26], [0.42, 0.26]].forEach(([px, pz]) => {
      const strut = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.78, 6)), ironMat);
      strut.position.set(px, topY + 0.72, pz);
      cg.add(strut);
    });
    const sparkHood = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.08, 0.76)), ironMat);
    sparkHood.position.set(0, topY + 1.14, 0);
    const hoodSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.1, 0.06, 0.66)), snowGroundMat);
    hoodSnow.position.set(0, topY + 1.2, 0);
    cg.add(sparkHood, hoodSnow);

    // 5. 袅袅上升暖白炊烟粒子（在 update 中随冬风与地炉旺火柔滑飘散）
    for (let i = 0; i < smokeCount; i++) {
      const smMat = tracker.mat(new THREE.SpriteMaterial({
        map: smokePuffTex || worldTex?.glowDisc?.() || null,
        color: 0xeff4fb,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(smMat);
      const phase = i / smokeCount;
      sp.position.set(x, topY + 0.68, z);
      root.add(sp);
      chimneySmokePuffs.push({
        sp,
        mat: smMat,
        ox: x,
        oy: topY + 0.68,
        oz: z,
        phase,
        speed: 0.14 + (i % 4) * 0.028,
        seed: seedOff + i * 1.37,
      });
    }

    root.add(cg);
    return cg;
  }

  // 主壁炉高耸石砌烟囱（位于后檐左翼 x=-4.85, z=-6.25，带石拱炉膛，完整贯穿坡屋顶直指暮空！）
  buildAlpineStoneChimney({ x: -4.85, z: -6.25, baseW: 2.05, shaftW: 1.26, topY: 9.85, smokeCount: 15, seedOff: 1.2, withFirebox: true });
  // 汤屋热泉副石砌烟囱（位于右翼浴房后侧 x=12.95, z=-6.22）
  buildAlpineStoneChimney({ x: 12.95, z: -6.22, baseW: 1.65, shaftW: 1.04, topY: 9.25, smokeCount: 10, seedOff: 5.7, withFirebox: false });

  // ---------------------------------------------------------------------------
  // 1.5c 精致木雕招牌支架（前廊西柱外挑主招牌 + 厅内西中柱辅助茶宿木牌）
  // ---------------------------------------------------------------------------
  const innSignTex = makeCanvasTex(384, 224, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#3a2416');
    bg.addColorStop(0.5, '#2b1a10');
    bg.addColorStop(1, '#3d2618');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    // 木纹肌理
    for (let i = 0; i < 48; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(255,220,160,0.05)' : 'rgba(12,6,2,0.22)';
      g.fillRect(0, (i / 48) * h, w, 2);
    }
    // 鎏金云纹双框
    g.strokeStyle = '#d9b05c';
    g.lineWidth = 7;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.strokeStyle = '#8f6b2c';
    g.lineWidth = 2.5;
    g.strokeRect(20, 20, w - 40, h - 40);
    // 红梅徽章
    g.fillStyle = '#e11d48';
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2 - Math.PI * 0.5;
      g.beginPath();
      g.arc(64 + Math.cos(a) * 14, h * 0.45 + Math.sin(a) * 14, 9, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#fde68a';
    g.beginPath();
    g.arc(64, h * 0.45, 6, 0, Math.PI * 2);
    g.fill();
    // 书法题字「霁馆」与副标「暖汤 · 剑宿」
    g.fillStyle = '#fef3c7';
    g.font = 'bold 74px "STKaiti", "KaiTi", Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('霁 馆', w * 0.58, h * 0.42);
    g.fillStyle = '#e2c48a';
    g.font = 'bold 28px "STKaiti", "KaiTi", Georgia, serif';
    g.fillText('暖 汤 · 剑 宿', w * 0.58, h * 0.77);
  });

  function buildCarvedSignboardBracket({ x, y, z, dirX = 1, rotY = 0, scale = 1.0 }) {
    const sg = new THREE.Group();
    sg.position.set(x, y, z);
    sg.rotation.y = rotY;
    sg.scale.setScalar(scale);

    // 紧贴立柱的雕花木背板 + 锻铁抱箍
    const wallPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 1.18, 0.28)), darkCedarMat);
    wallPlate.position.set(0, -0.1, 0);
    const clampT = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.08, 0.32)), ironMat);
    clampT.position.set(0, 0.36, 0);
    const clampB = clampT.clone();
    clampB.position.y = -0.52;
    sg.add(wallPlate, clampT, clampB);

    // 外挑精雕横木悬臂 + 雕花尾尖 + 底部 S 形锻铁卷草斜撑
    const armLen = 1.62;
    const mainArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(armLen, 0.13, 0.14)), carvedOakMat);
    mainArm.position.set(dirX * armLen * 0.5, 0.34, 0);
    const tipFinial = new THREE.Mesh(finialGeo, carvedOakMat);
    tipFinial.position.set(dirX * armLen, 0.34, 0);
    tipFinial.rotation.z = -dirX * Math.PI * 0.5;
    tipFinial.scale.set(0.68, 0.78, 0.68);
    // 雕花木托撑 + 锻铁 C/S 卷花
    const woodBracket = new THREE.Mesh(carvedCorbelGeo, carvedOakMat);
    woodBracket.position.set(dirX * 0.06, 0.28, 0);
    if (dirX < 0) woodBracket.rotation.y = Math.PI;
    woodBracket.scale.set(0.95, 0.92, 0.9);
    const ironScrollA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.19, 0.02, 6, 16, Math.PI * 1.45)), ironMat);
    ironScrollA.position.set(dirX * 0.44, 0.08, 0);
    ironScrollA.rotation.z = dirX > 0 ? 0.55 : -0.55;
    const ironScrollB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.018, 6, 14, Math.PI * 1.4)), ironMat);
    ironScrollB.position.set(dirX * 0.96, 0.18, 0);
    ironScrollB.rotation.z = dirX > 0 ? 2.4 : -2.4;
    sg.add(mainArm, tipFinial, woodBracket, ironScrollA, ironScrollB);

    // 悬臂上方迷你石板瓦雨帽（防雪保护木雕招牌）
    [-1, 1].forEach((zs) => {
      const capSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(armLen * 0.96, 0.065, 0.42)), roofSlateMat);
      capSlope.position.set(dirX * (armLen * 0.52), 0.54, zs * 0.16);
      capSlope.rotation.x = zs * 0.42;
      const capSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(armLen * 0.88, 0.045, 0.34)), snowGroundMat);
      capSnow.position.set(dirX * (armLen * 0.52), 0.59, zs * 0.16);
      capSnow.rotation.x = zs * 0.42;
      sg.add(capSlope, capSnow);
    });

    // 双铁链吊挂可随风轻摆的双面雕刻木招牌
    const swingPivot = new THREE.Group();
    swingPivot.position.set(dirX * (armLen * 0.56), 0.28, 0);
    sg.add(swingPivot);

    [-0.42, 0.42].forEach((cx) => {
      const ch = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 6)), ironMat);
      ch.position.set(cx, -0.12, 0);
      const eye = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.012, 6, 10)), ironMat);
      eye.position.set(cx, -0.24, 0);
      swingPivot.add(ch, eye);
    });

    const boardFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.74, 0.085)), carvedOakMat);
    boardFrame.position.y = -0.62;
    const signFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: innSignTex,
      roughness: 0.46,
      metalness: 0.18,
    }));
    const faceFront = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.14, 0.64)), signFaceMat);
    faceFront.position.set(0, -0.62, 0.048);
    const faceBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.14, 0.64)), signFaceMat);
    faceBack.position.set(0, -0.62, -0.048);
    faceBack.rotation.y = Math.PI;
    // 招牌下缘铜铃穗饰
    [-0.46, 0, 0.46].forEach((bx) => {
      const bead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 8, 8)), brassMat);
      bead.position.set(bx, -1.03, 0);
      swingPivot.add(bead);
    });
    swingPivot.add(boardFrame, faceFront, faceBack);
    signboardSwings.push({ pivot: swingPivot, phase: x * 0.42 + z * 0.31 });

    root.add(sg);
    return sg;
  }

  // 主招牌：悬于前廊西侧入口檐柱（x=-9.2, z=3.55）向庭院内侧优雅探出
  buildCarvedSignboardBracket({ x: -9.0, y: 3.45, z: 3.55, dirX: 1, rotY: 0.14, scale: 1.05 });
  // 厅内精雕木牌支架：悬于后廊左中柱（x=-3.55, z=-5.08）向左翼探出，彻底避让中央金匾并稳居主镜头视野！
  buildCarvedSignboardBracket({ x: -3.72, y: 3.52, z: -5.06, dirX: -1, rotY: 0, scale: 0.92 });

  // ---------------------------------------------------------------------------
  // 1.5d 门前柴棚（阿尔卑斯单坡石板瓦劈柴棚 + 满仓堆叠圆木柴垛 + 劈柴墩与锻钢板斧）
  //      选址前院西侧石台 x=-7.85, z=4.22（严避 walkBounds、中央台阶、水洼、石灯与前景柱）
  // ---------------------------------------------------------------------------
  const woodshedGroup = new THREE.Group();
  woodshedGroup.position.set(-7.85, -0.18, 4.22);
  woodshedGroup.rotation.y = 0.16;
  root.add(woodshedGroup);

  const wsW = 2.35;
  const wsD = 1.18;
  const wsHFront = 1.88;
  const wsHBack = 1.52;

  // 4 根倒角杉木立柱 + 石垫脚 + 底部木枕梁（防潮架空柴垛）
  [
    [-wsW * 0.5, wsD * 0.5, wsHFront],
    [wsW * 0.5, wsD * 0.5, wsHFront],
    [-wsW * 0.5, -wsD * 0.5, wsHBack],
    [wsW * 0.5, -wsD * 0.5, wsHBack],
  ].forEach(([px, pz, ph]) => {
    const pad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.1, 0.24)), stonePlinthMat);
    pad.position.set(px, 0.05, pz);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, ph, 0.13)), darkCedarMat);
    post.position.set(px, ph * 0.5 + 0.06, pz);
    post.castShadow = true;
    woodshedGroup.add(pad, post);
  });

  // 柴棚两侧通风木板条围栏与斜撑木臂
  [-wsW * 0.5, wsW * 0.5].forEach((sx) => {
    for (let r = 0; r < 5; r++) {
      const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.12, wsD - 0.1)), warmWoodMat);
      slat.position.set(sx, 0.26 + r * 0.27, 0);
      woodshedGroup.add(slat);
    }
    const sideTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.12, wsD + 0.45)), agedBeamMat);
    sideTop.position.set(sx, (wsHFront + wsHBack) * 0.5 + 0.08, 0);
    sideTop.rotation.x = Math.atan2(wsHFront - wsHBack, wsD);
    woodshedGroup.add(sideTop);
  });
  // 背板透气横条 + 底部防潮双枕木
  for (let r = 0; r < 4; r++) {
    const bSlat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wsW - 0.1, 0.14, 0.045)), warmWoodMat);
    bSlat.position.set(0, 0.28 + r * 0.32, -wsD * 0.5);
    woodshedGroup.add(bSlat);
  }
  [-0.32, 0.32].forEach((rz) => {
    const sleeper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wsW - 0.14, 0.1, 0.12)), agedBeamMat);
    sleeper.position.set(0, 0.11, rz);
    woodshedGroup.add(sleeper);
  });

  // 柴棚单坡石板瓦顶 + 外露椽头 + 蓬松积雪顶盖 + 檐口晶莹小冰凌
  const shedRoofAng = Math.atan2(wsHFront - wsHBack, wsD);
  const shedRoof = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wsW + 0.54, 0.11, wsD + 0.66)), roofSlateMat);
  shedRoof.position.set(0, (wsHFront + wsHBack) * 0.5 + 0.18, 0.04);
  shedRoof.rotation.x = shedRoofAng;
  const shedSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wsW + 0.42, 0.09, wsD + 0.48)), snowGroundMat);
  shedSnow.position.set(0, (wsHFront + wsHBack) * 0.5 + 0.27, 0.04);
  shedSnow.rotation.x = shedRoofAng;
  woodshedGroup.add(shedRoof, shedSnow);

  for (let r = 0; r < 7; r++) {
    const rx = -wsW * 0.5 + (r / 6) * wsW;
    const rft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 0.085, wsD + 0.62)), carvedOakMat);
    rft.position.set(rx, (wsHFront + wsHBack) * 0.5 + 0.1, 0.04);
    rft.rotation.x = shedRoofAng;
    woodshedGroup.add(rft);
  }
  // 檐口晶莹冰柱（6 枚）
  const icicleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8f0ff,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.18,
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.84,
  }));
  for (let ic = 0; ic < 6; ic++) {
    const icH = 0.14 + (ic % 3) * 0.07;
    const ice = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.022, icH, 5)), icicleMat);
    ice.position.set(-wsW * 0.44 + (ic / 5) * wsW * 0.88, wsHFront + 0.12 - icH * 0.5, wsD * 0.5 + 0.3);
    ice.rotation.x = Math.PI;
    woodshedGroup.add(ice);
  }

  // 满仓堆叠劈柴圆木（InstancedMesh 64 根：深棕树皮侧壁 + 浅暖年轮端面）
  const logBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c3c26,
    roughness: 0.88,
    ...pbrMatChannels(pbrWalnut, 1, 1, 0.8, 0.8, libBark?.normalMap, libBark?.roughnessMap),
  }));
  const logEndMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe4c694,
    roughness: 0.72,
    ...pbrMatChannels(pbrWalnut, 1, 1, 0.4, 0.4),
  }));
  const logCylGeo = tracker.geo(new THREE.CylinderGeometry(0.082, 0.088, 0.86, 7));
  logCylGeo.rotateX(Math.PI * 0.5);
  const logCount = 64;
  const logInst = new THREE.InstancedMesh(logCylGeo, [logBarkMat, logEndMat, logEndMat], logCount);
  let logIdx = 0;
  for (let row = 0; row < 6 && logIdx < logCount; row++) {
    const cols = row % 2 === 0 ? 11 : 10;
    for (let col = 0; col < cols && logIdx < logCount; col++) {
      const lx = -wsW * 0.43 + (col + (row % 2) * 0.5) * (wsW * 0.86 / 10.6);
      const ly = 0.24 + row * 0.155;
      const lz = (rand() - 0.5) * 0.09;
      dummy.position.set(lx, ly, lz);
      dummy.rotation.set(0, (rand() - 0.5) * 0.06, rand() * Math.PI * 2);
      const s = 0.86 + rand() * 0.24;
      dummy.scale.set(s, s, 0.94 + rand() * 0.12);
      dummy.updateMatrix();
      logInst.setMatrixAt(logIdx++, dummy.matrix);
    }
  }
  logInst.instanceMatrix.needsUpdate = true;
  woodshedGroup.add(logInst);

  // 柴棚旁老橡木劈柴墩 + 斜嵌其上的锻钢板斧（极富温泉旅馆烟火生活气！）
  const stump = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.54, 10)), [logBarkMat, logEndMat, logEndMat]);
  stump.position.set(wsW * 0.5 + 0.46, 0.27, 0.18);
  const axeGroup = new THREE.Group();
  axeGroup.position.set(wsW * 0.5 + 0.44, 0.56, 0.18);
  axeGroup.rotation.set(0.12, 0.35, -0.46);
  const axeHead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.14, 0.045)), ironMat);
  axeHead.position.set(0, 0.02, 0);
  const axeHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, 0.68, 7)), warmWoodMat);
  axeHandle.position.set(0.26, 0.24, 0);
  axeHandle.rotation.z = -0.82;
  axeGroup.add(axeHead, axeHandle);
  woodshedGroup.add(stump, axeGroup);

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

  // 2.5 挂在柱上的暖黄和纸灯笼（锻铁卷花灯臂 + 3D 木格栅笼架 + 红穗与暖光晕）
  const washiLanterns = [];
  const washiPaperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: new THREE.Color(0xffb347),
    emissiveIntensity: 1.55,
    roughness: 0.44,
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
    // 柱侧锻铁灯托臂
    const wallDirZ = lz < 0 ? -0.35 : 0.35;
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.045, 0.42)), ironMat);
    arm.position.set(lx, ly + 0.36, lz + wallDirZ * 0.5);
    const armScroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.015, 6, 12, Math.PI * 1.25)), ironMat);
    armScroll.position.set(lx, ly + 0.25, lz + wallDirZ * 0.62);
    armScroll.rotation.y = Math.PI * 0.5;
    root.add(arm, armScroll);

    const lg = new THREE.Group();
    lg.position.set(lx, ly, lz);
    const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.18, 0.48, 10)), washiPaperMat);
    const capT = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.21, 0.08, 10)), agedBeamMat);
    capT.position.y = 0.27;
    const capB = capT.clone();
    capB.position.y = -0.27;
    const brassRingT = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.188, 0.014, 6, 14)), brassMat);
    brassRingT.rotation.x = Math.PI * 0.5;
    brassRingT.position.y = 0.16;
    const brassRingB = brassRingT.clone();
    brassRingB.position.y = -0.16;
    // 4 根 3D 细木灯笼纵骨
    for (let r = 0; r < 4; r++) {
      const ra = (r / 4) * Math.PI * 2;
      const rib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 0.48, 0.022)), darkCedarMat);
      rib.position.set(Math.cos(ra) * 0.186, 0, Math.sin(ra) * 0.186);
      lg.add(rib);
    }
    const tassel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.032, 0.24, 6)), tasselMat);
    tassel.position.y = -0.42;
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
    lg.add(body, capT, capB, brassRingT, brassRingB, tassel, halo);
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
    const winEmissive = 0.42 + duskF * 0.58 + nightF * 0.78;
    for (let i = 0; i < recessedWinGlowMats.length; i++) {
      recessedWinGlowMats[i].emissiveIntensity = winEmissive;
    }

    // 后院月蓝斜光与体积光柱
    gardenMoonLight.color.setHex(sunF > 0.55 ? 0xdbeafe : duskF > 0.45 ? 0xa5b4fc : 0x7dd3fc);
    gardenMoonLight.intensity = 2.4 + nightF * 1.6 + duskF * 0.8 + flash * 3.5;
    const shaftHex = sunF > 0.55 ? 0xdceeff : duskF > 0.45 ? 0xb4c8ff : 0x7dd3fc;
    const shaftOp = 0.12 + sunF * 0.08 + duskF * 0.1 + nightF * 0.13 + flash * 0.22;
    moonShafts.forEach((sh) => sh.setState(shaftHex, shaftOp, elapsed));

    // 3. 烛火、灯笼轻摆、门廊宫灯、木雕招牌、石砌烟囱袅袅炊烟、石灯笼、傲雪红梅与雪松微颤
    shrineCandles.forEach((fl, i) => {
      fl.scale.y = 0.88 + 0.22 * Math.sin(elapsed * 11.4 + i * 2.1);
    });
    tableFlame.scale.y = 0.9 + 0.2 * Math.sin(elapsed * 13.0);

    washiLanterns.forEach((w) => {
      w.group.rotation.z = Math.sin(elapsed * (1.35 + wind * 1.4) + w.phase) * (0.028 + wind * 0.045);
      w.haloMat.opacity = Math.min(0.88, (0.36 + duskF * 0.35 + nightF * 0.44) * (0.94 + 0.06 * Math.sin(elapsed * 5.2 + w.phase)));
    });
    for (let i = 0; i < porchLanterns.length; i++) {
      const pl = porchLanterns[i];
      pl.pivot.rotation.z = Math.sin(elapsed * (1.55 + wind * 1.6) + pl.phase) * (0.035 + wind * 0.055);
      pl.pivot.rotation.x = Math.cos(elapsed * 1.2 + pl.phase) * (0.018 + wind * 0.03);
      pl.haloMat.opacity = Math.min(0.86, (0.32 + duskF * 0.38 + nightF * 0.46) * (0.92 + 0.08 * Math.sin(elapsed * 5.8 + pl.phase)));
    }
    for (let i = 0; i < signboardSwings.length; i++) {
      const sb = signboardSwings[i];
      sb.pivot.rotation.x = Math.sin(elapsed * (1.25 + wind * 1.35) + sb.phase) * (0.025 + wind * 0.055);
    }
    const safeDt = Math.min(Math.max(dt || 0.016, 0.0001), 0.06);
    for (let i = 0; i < chimneySmokePuffs.length; i++) {
      const sm = chimneySmokePuffs[i];
      sm.phase = (sm.phase + safeDt * sm.speed * (0.85 + fxState.hearthBoost * 0.25)) % 1;
      const t = sm.phase;
      const riseY = t * 4.6;
      const driftX = Math.sin(elapsed * 0.85 + sm.seed + t * 3.8) * (0.35 + t * 0.9) - wind * t * 3.2;
      const driftZ = Math.cos(elapsed * 0.72 + sm.seed + t * 2.6) * (0.22 + t * 0.55);
      sm.sp.position.set(sm.ox + driftX, sm.oy + riseY, sm.oz + driftZ);
      const sc = 0.65 + t * 2.45;
      sm.sp.scale.set(sc * 1.15, sc * 0.92, 1);
      sm.mat.opacity = Math.sin(t * Math.PI) * (0.34 + duskF * 0.1 + nightF * 0.06) * Math.min(1.4, fxState.hearthBoost);
    }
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
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["jikan"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/jikan/far.js
 * 澄岚镇 · 霁馆剑道庭院（jikan）远景层精修（R1 / R7 / R9 / R10）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 *   1. 无损可逆隐藏 jikan.js 粗糙 4 面棱锥远山占位与单调平面天幕（dispose() 100% 复原），
 *      于庭院围墙外侧安全深度（z = -20.8，曲线端点 z = -14.74 < 围墙 -14.1）挂载微弧全景画幅
 *      assets/world3d/backdrops/jikan_far.webp（fallbackType: 'manor'），地平线精准衔接围墙压顶瓦与后廊飞檐。
 *   2. 围墙外侧修竹轻摇剪影群（InstancedMesh 竹竿竹节 + 多层摇曳竹叶团），左右构图框景并在中央与侧隙
 *      留出舒展视窗，让雪庭远檐与澄岚寒山全景清雅露头。
 *   3. 远檐清雪薄雾弧带（自定义 GLSL 水平大气雾带，随昼夜在雪瓷冷蓝/暮紫淡金/寒夜靛蓝间丝滑流转）。
 *   4. 高空微雪星尘微粒与窗外柔光星辉（零每帧 GC，随风轻摆、随昼夜/闪电联动明暗）。
 */

function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const sceneMeta = (ctx && (ctx.sceneMeta || ctx.meta)) || {};
  const camMeta = sceneMeta.camera || { minX: -11.0, maxX: 11.0 };
  const isSoftware = !!(ctx && ctx.isSoftware);

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'jikan_layer_far';

  // 100% 可逆复原队列（dispose 时恢复 jikan.js 原有构件可见性）
  const restorers = [];
  function hideReversibly(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => {
      obj.visible = prevVisible;
    });
  }

  // 确定性伪随机生成器（避免 Math.random 带来帧间或次间差异）
  let rngState = 8032026;
  function rand() {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  }

  // ---------------------------------------------------------------------------
  // 1. 探测并可逆隐藏 jikan.js 粗糙低模远山棱锥（ConeGeometry 4 面）与原平直天幕
  //    严禁改动围墙、雪地、松梅主干、建筑或任何交互/出口构件
  // ---------------------------------------------------------------------------
  let replacedCones = 0;
  let replacedSkyPlanes = 0;

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // (a) 4 座低模 4 棱锥远山剪影（z ≈ -15.8 ~ -16.2，radialSegments === 4）
      if (
        gType === 'ConeGeometry' &&
        params.radialSegments === 4 &&
        tmpWorld.z < -14.8 &&
        tmpWorld.y > 2.5 &&
        obj.material &&
        obj.material.isMeshBasicMaterial
      ) {
        hideReversibly(obj);
        replacedCones++;
        return;
      }

      // (b) 位于 z = -17.4 的平直 GLSL 幕墙（88 x 28），让位于后方更宏阔的微弧全景画幅
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 88) < 1.0 &&
        Math.abs((params.height || 0) - 28) < 1.0 &&
        tmpWorld.z < -16.5 &&
        obj.material &&
        obj.material.isShaderMaterial
      ) {
        hideReversibly(obj);
        replacedSkyPlanes++;
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 2. 远景全景微弧画幅：assets/world3d/backdrops/jikan_far.webp
  //    几何安全校核：width=76, curveRadius=118 => thetaMax = 38/118 = 0.322 rad
  //    弧端前凸 deltaZ = (1 - cos(0.322)) * 118 = 6.06m；
  //    中心置于 z = -21.2 => 弧端最前处 z = -15.14 < 庭院围墙背侧(-14.31)，
  //    严格零穿墙、零漏边，且地平线精准落于围墙压顶瓦(y=2.54)与廊檐下沿(y=4.61)之间舒展露头。
  // ---------------------------------------------------------------------------
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/jikan_far.webp',
    fallbackType: 'manor',
    width: 76,
    height: 23,
    curveRadius: 118,
    fog: false,
    opacity: 1.0,
    tint: 0xeef5ff,
    edgeFade: false,
    emissiveIntensity: 0.56,
    parallax: 0.09,
    segsX: 40,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 8.6, -21.2);
  group.add(backdrop.group);

  // 顶部与外侧无缝冷调天穹补片（防止 far 广角抬仰或极限边缘透出黑底）
  const skyCanopyMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x1c2c52,
    side: THREE.DoubleSide,
  }));
  const upperSkyBand = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(92, 16)),
    skyCanopyMat
  );
  upperSkyBand.rotation.x = Math.PI * 0.5;
  upperSkyBand.position.set(0, 19.8, -14.5);
  group.add(upperSkyBand);

  // ---------------------------------------------------------------------------
  // 3. 远檐飞脊剪影（庭院墙外两侧淡墨青瓦邻舍飞檐，呼应澄岚镇古雅雪巷层次，中央全留空）
  // ---------------------------------------------------------------------------
  const distEaveMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a3b58,
    emissive: new THREE.Color(0x1b2b48),
    emissiveIntensity: 0.24,
    roughness: 0.86,
    metalness: 0.08,
  }));
  const distSnowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdceafb,
    emissive: new THREE.Color(0x8bb6e8),
    emissiveIntensity: 0.14,
    roughness: 0.72,
    metalness: 0.02,
  }));
  const distWindowGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffd28a,
    transparent: true,
    opacity: 0.62,
  }));

  function addDistantRoofSilhouette(x, y, z, w, h, ry) {
    const rg = new THREE.Group();
    rg.position.set(x, y, z);
    rg.rotation.y = ry;

    // 淡影墙体 + 微翘双坡青瓦屋檐 + 檐脊积雪
    const wall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w * 0.82, h * 0.58, 1.4)), distEaveMat);
    wall.position.y = h * 0.29;
    rg.add(wall);

    const roofShape = new THREE.Shape();
    const hw = w * 0.56;
    const rh = h * 0.44;
    roofShape.moveTo(-hw, 0);
    roofShape.quadraticCurveTo(-hw * 0.45, rh * 0.35, 0, rh);
    roofShape.quadraticCurveTo(hw * 0.45, rh * 0.35, hw, 0);
    roofShape.lineTo(hw * 0.88, -0.14);
    roofShape.lineTo(-hw * 0.88, -0.14);
    roofShape.closePath();

    const roofGeo = tracker.geo(new THREE.ExtrudeGeometry(roofShape, {
      depth: 1.8,
      bevelEnabled: false,
      curveSegments: 10,
    }));
    roofGeo.translate(0, 0, -0.9);
    const roofMesh = new THREE.Mesh(roofGeo, distEaveMat);
    roofMesh.position.y = h * 0.56;
    rg.add(roofMesh);

    const snowTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w * 0.94, 0.14, 0.52)), distSnowCapMat);
    snowTrim.position.set(0, h * 0.58, 0.72);
    rg.add(snowTrim);

    // 远屋两扇微暖纸窗（呼应雪夜澄岚镇万家灯火冷暖对比）
    for (let i = -1; i <= 1; i += 2) {
      const win = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.46, 0.62)), distWindowGlowMat);
      win.position.set(i * w * 0.2, h * 0.36, 0.72);
      rg.add(win);
    }

    group.add(rg);
  }

  // 严格置于左右外侧（|x| >= 11.5，z = -16.8..-17.6），中央与中侧远景全幅露头
  addDistantRoofSilhouette(-14.8, 0.8, -16.9, 6.2, 4.1, 0.14);
  addDistantRoofSilhouette(15.2, 0.9, -17.1, 6.6, 4.3, -0.16);
  addDistantRoofSilhouette(-22.2, 0.5, -16.2, 5.8, 3.9, 0.22);
  addDistantRoofSilhouette(22.4, 0.6, -16.3, 6.0, 4.0, -0.22);

  // ---------------------------------------------------------------------------
  // 4. 院外修竹轻摇剪影层（置于围墙外 z = -14.65 ~ -16.4，分簇布景留足远景缝隙）
  //    每株竹包含修长微弯竹竿、竹节环与多层半透竹叶簇，随风优雅摇曳且零每帧 GC
  // ---------------------------------------------------------------------------
  const bambooCaneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x264840,
    emissive: new THREE.Color(0x163138),
    emissiveIntensity: 0.20,
    roughness: 0.62,
    metalness: 0.04,
  }));

  function createBambooLeafTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const g = cv.getContext('2d');
    if (!g) return null;

    g.clearRect(0, 0, 256, 256);
    // 手绘水墨青竹叶簇（带微霜雪白高光）
    const fronds = [
      { cx: 128, cy: 138, ang: -1.12, len: 96, w: 15, col: '#1f4942' },
      { cx: 128, cy: 132, ang: -0.68, len: 108, w: 16, col: '#2a5d52' },
      { cx: 128, cy: 128, ang: -0.22, len: 112, w: 17, col: '#2f6a5c' },
      { cx: 128, cy: 130, ang: 0.28, len: 106, w: 16, col: '#275a4f' },
      { cx: 128, cy: 136, ang: 0.78, len: 94, w: 15, col: '#1c423c' },
      { cx: 128, cy: 144, ang: 1.24, len: 82, w: 14, col: '#193935' },
      { cx: 112, cy: 108, ang: -0.92, len: 80, w: 13, col: '#3b7a6b' },
      { cx: 144, cy: 108, ang: 0.92, len: 80, w: 13, col: '#367164' },
      { cx: 128, cy: 96, ang: -0.38, len: 86, w: 13, col: '#4a8a7b' },
      { cx: 128, cy: 96, ang: 0.42, len: 84, w: 13, col: '#458276' },
    ];
    for (let i = 0; i < fronds.length; i++) {
      const f = fronds[i];
      g.save();
      g.translate(f.cx, f.cy);
      g.rotate(f.ang);
      g.fillStyle = f.col;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(-f.w, -f.len * 0.45, 0, -f.len);
      g.quadraticCurveTo(f.w, -f.len * 0.45, 0, 0);
      g.closePath();
      g.fill();

      // 叶脊冷雪微霜高光
      g.strokeStyle = 'rgba(218, 240, 255, 0.42)';
      g.lineWidth = 2.0;
      g.beginPath();
      g.moveTo(0, -6);
      g.lineTo(0, -f.len * 0.82);
      g.stroke();
      g.restore();
    }

    const tex = new THREE.CanvasTexture(cv);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const bambooLeafTex = createBambooLeafTex();
  const bambooLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bambooLeafTex,
    color: 0xd4ece8,
    emissive: new THREE.Color(0x1f3d47),
    emissiveIntensity: 0.22,
    transparent: true,
    alphaTest: 0.26,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.02,
  }));

  // 一体化车削竹竿（含 4 道自然凸起竹节，单 draw call 兼具竹节轮廓与极致性能）
  const caneProfile = [new THREE.Vector2(0.074, 0.0)];
  for (let k = 1; k <= 4; k++) {
    const t = k / 5;
    const r = 0.074 - t * 0.022;
    caneProfile.push(new THREE.Vector2(r, t - 0.015));
    caneProfile.push(new THREE.Vector2(r * 1.24, t));
    caneProfile.push(new THREE.Vector2(r * 0.98, t + 0.015));
  }
  caneProfile.push(new THREE.Vector2(0.044, 1.0));
  const caneSculptGeo = tracker.geo(new THREE.LatheGeometry(caneProfile, 7));
  const leafCardGeo = tracker.geo(new THREE.PlaneGeometry(1.68, 1.56));

  // 竹丛布局：左右疏密错落，并刻意在 x ∈ [-4.2, +4.2] 中央与 [-8.0, -5.6] / [+5.6, +8.2] 留出通透远景视窗
  const bambooGroveSpecs = [
    { cx: -12.2, cz: -14.85, count: 4, hMin: 5.8, hMax: 8.6 },
    { cx: -9.1, cz: -15.15, count: 4, hMin: 5.2, hMax: 7.8 },
    { cx: -4.9, cz: -15.35, count: 2, hMin: 4.9, hMax: 6.8 },
    { cx: 4.8, cz: -15.35, count: 2, hMin: 5.0, hMax: 7.0 },
    { cx: 9.2, cz: -15.10, count: 4, hMin: 5.4, hMax: 8.1 },
    { cx: 12.6, cz: -14.85, count: 4, hMin: 5.8, hMax: 8.8 },
    { cx: -16.8, cz: -15.20, count: 3, hMin: 6.0, hMax: 8.4 },
    { cx: 17.0, cz: -15.20, count: 3, hMin: 6.0, hMax: 8.5 },
  ];

  const bambooStalks = [];
  for (let gIdx = 0; gIdx < bambooGroveSpecs.length; gIdx++) {
    const spec = bambooGroveSpecs[gIdx];
    const nStalks = isSoftware ? Math.max(2, Math.round(spec.count * 0.75)) : spec.count;
    for (let s = 0; s < nStalks; s++) {
      const stalk = new THREE.Group();
      const ox = (rand() - 0.5) * 2.2;
      const oz = (rand() - 0.5) * 1.15;
      const h = spec.hMin + rand() * (spec.hMax - spec.hMin);
      const leanZ = (rand() - 0.5) * 0.10;
      const leanX = (rand() - 0.5) * 0.06;

      stalk.position.set(spec.cx + ox, -0.25, spec.cz + oz);
      stalk.rotation.set(leanX, rand() * Math.PI * 2, leanZ);

      // 车削一体带节竹竿（y: 0..h）
      const cane = new THREE.Mesh(caneSculptGeo, bambooCaneMat);
      const radSc = 0.85 + rand() * 0.38;
      cane.scale.set(radSc, h, radSc);
      stalk.add(cane);

      // 梢头 2 层交叉手绘竹叶簇（高处疏朗透气，绝不挡围墙上方远景主轴）
      for (let lc = 0; lc < 2; lc++) {
        const card = new THREE.Mesh(leafCardGeo, bambooLeafMat);
        const ly = h * (0.68 + lc * 0.20);
        const sideDir = lc === 0 ? 1 : -1;
        card.position.set(sideDir * (0.28 + rand() * 0.22), ly, (rand() - 0.5) * 0.22);
        card.rotation.set((rand() - 0.5) * 0.22, lc * 1.35 + rand() * 0.5, sideDir * 0.20);
        const sc = 0.88 + rand() * 0.42;
        card.scale.set(sc, sc, 1);
        stalk.add(card);
      }

      group.add(stalk);
      bambooStalks.push({
        group: stalk,
        baseRz: leanZ,
        baseRx: leanX,
        phase: rand() * Math.PI * 2,
        speed: 1.05 + rand() * 0.65,
        amp: 0.022 + (h / 9.0) * 0.026,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 5. 远檐清雪薄雾弧带（GLSL 柔和空气透视薄雾层，位于 z = -15.6，柔化围墙与全景衔接）
  // ---------------------------------------------------------------------------
  const mistArcGeo = tracker.geo(new THREE.PlaneGeometry(66, 9.2, 32, 4));
  const mPos = mistArcGeo.attributes.position;
  for (let i = 0; i < mPos.count; i++) {
    const vx = mPos.getX(i);
    const theta = vx / 118;
    mPos.setX(i, Math.sin(theta) * 118);
    mPos.setZ(i, (1 - Math.cos(theta)) * 118);
  }
  mPos.needsUpdate = true;
  mistArcGeo.computeVertexNormals();

  const snowMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0xcce4ff) },
      uWarmHorizon: { value: new THREE.Color(0xf3cba8) },
      uWarmMix: { value: 0.35 },
      uOpacity: { value: 0.22 },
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
      uniform vec3 uMistColor;
      uniform vec3 uWarmHorizon;
      uniform float uWarmMix;
      uniform float uOpacity;
      uniform float uFlash;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        float n1 = noise(vec2(vUv.x * 6.5 + uTime * 0.045, vUv.y * 2.6));
        float n2 = noise(vec2(vUv.x * 13.0 - uTime * 0.03, vUv.y * 5.0 + 1.7));
        float veil = n1 * 0.68 + n2 * 0.32;
        float vMask = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.28, vUv.y);
        float hMask = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        vec3 col = mix(uMistColor, uWarmHorizon, uWarmMix * smoothstep(0.65, 0.15, vUv.y));
        col += vec3(0.75, 0.88, 1.0) * uFlash * 0.45;
        float alpha = vMask * hMask * (0.48 + 0.52 * veil) * uOpacity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const snowMistArc = new THREE.Mesh(mistArcGeo, snowMistMat);
  snowMistArc.position.set(0, 5.2, -16.9);
  group.add(snowMistArc);

  // ---------------------------------------------------------------------------
  // 6. 高空微雪星尘微粒与远庭清辉光尘（零每帧 GC）
  // ---------------------------------------------------------------------------
  const densityScale = isSoftware ? 0.65 : 1.0;

  // 6a. 院外高空柔和飘落微雪粒子（z = -14.6 ~ -18.8，与院内近雪构成双层立体雪深）
  const farSnowCount = Math.round(145 * densityScale);
  const snowPositions = new Float32Array(farSnowCount * 3);
  const snowVel = new Float32Array(farSnowCount * 3);
  const snowPhase = new Float32Array(farSnowCount);

  for (let i = 0; i < farSnowCount; i++) {
    const i3 = i * 3;
    snowPositions[i3] = (rand() - 0.5) * 44;
    snowPositions[i3 + 1] = 1.6 + rand() * 11.4;
    snowPositions[i3 + 2] = -14.6 - rand() * 4.2;
    snowVel[i3] = -0.18 - rand() * 0.24;
    snowVel[i3 + 1] = -0.34 - rand() * 0.44;
    snowVel[i3 + 2] = (rand() - 0.5) * 0.06;
    snowPhase[i] = rand() * Math.PI * 2;
  }

  const farSnowGeo = tracker.geo(new THREE.BufferGeometry());
  farSnowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const farSnowMat = tracker.mat(new THREE.PointsMaterial({
    map: glowTex,
    color: 0xeaf5ff,
    size: 0.32,
    transparent: true,
    opacity: 0.64,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const farSnowPoints = new THREE.Points(farSnowGeo, farSnowMat);
  group.add(farSnowPoints);

  // 6b. 院外梅梢与远竹缝隙的柔美雪瓷星尘微粒（H.createSunbeamDustMotes）
  const farStarMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(92 * densityScale),
    width: 38,
    height: 8.8,
    depth: 3.4,
    colors: [0xe0f2fe, 0x93c5fd, 0xfff3d1, 0xc7d2fe],
    size: 22,
    opacity: 0.58,
    speed: 0.20,
    seed: 809,
  });
  farStarMotes.group.position.set(0, 5.8, -14.8);
  group.add(farStarMotes.group);

  // ---------------------------------------------------------------------------
  // 7. 零 GC 预分配颜色 scratch 与实时帧更新 update(dt, elapsed, env)
  // ---------------------------------------------------------------------------
  const colSkyDawn = new THREE.Color(0x5282c2);
  const colSkyDusk = new THREE.Color(0x222c56);
  const colSkyNight = new THREE.Color(0x0b1530);

  const colMistDawn = new THREE.Color(0xd2e8ff);
  const colMistDusk = new THREE.Color(0xa6b2df);
  const colMistNight = new THREE.Color(0x3a609e);

  const colWarmDawn = new THREE.Color(0xfff0d6);
  const colWarmDusk = new THREE.Color(0xf6b992);
  const colWarmNight = new THREE.Color(0x6b93cf);

  const colSnowIce = new THREE.Color(0xeaf5ff);
  const colSnowDusk = new THREE.Color(0xffe7d4);
  const colSnowNight = new THREE.Color(0xbce0ff);

  const colBackdropEmDawn = new THREE.Color(0xf0f7ff);
  const colBackdropEmDusk = new THREE.Color(0xdccae8);
  const colBackdropEmNight = new THREE.Color(0x7ca2dc);

  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.26;
    const fogD = e.fogDensity || 0;
    const flash = e.lightningFlash || 0;

    // 7a. 全景微弧画幅随镜头 X 平滑视差 + 昼夜雪瓷/暮韵/夜蓝色彩响应
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -11.0, camMeta.maxX ?? 11.0);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      tmpCol.copy(colBackdropEmDawn);
      if (dusk > 0.01) tmpCol.lerp(colBackdropEmDusk, dusk * 0.65);
      if (night > 0.01) tmpCol.lerp(colBackdropEmNight, night * 0.78);
      backdrop.material.emissive.copy(tmpCol);
      backdrop.material.emissiveIntensity =
        0.48 + sun * 0.24 + dusk * 0.16 + night * 0.14 + flash * 0.45;
    }

    // 7b. 顶部天穹补片与远檐暖窗联动昼夜
    tmpCol.copy(colSkyDawn);
    if (dusk > 0.01) tmpCol.lerp(colSkyDusk, dusk);
    if (night > 0.01) tmpCol.lerp(colSkyNight, night);
    skyCanopyMat.color.copy(tmpCol);

    const winPulse = 0.92 + 0.08 * Math.sin(elapsed * 3.1);
    distWindowGlowMat.opacity = Math.min(0.92, (0.28 + dusk * 0.46 + night * 0.56) * winPulse);

    // 7c. 院外修竹随风优雅轻摆
    const windScale = 0.65 + wind * 1.65;
    for (let i = 0; i < bambooStalks.length; i++) {
      const b = bambooStalks[i];
      b.group.rotation.z = b.baseRz + Math.sin(elapsed * b.speed + b.phase) * b.amp * windScale;
      b.group.rotation.x = b.baseRx + Math.cos(elapsed * (b.speed * 0.78) + b.phase) * b.amp * 0.45 * windScale;
    }

    // 7d. 远檐清雪薄雾弧带动态流转
    tmpCol.copy(colMistDawn);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.85);
    snowMistMat.uniforms.uMistColor.value.copy(tmpCol);

    tmpCol.copy(colWarmDawn);
    if (dusk > 0.01) tmpCol.lerp(colWarmDusk, dusk * 0.85);
    if (night > 0.01) tmpCol.lerp(colWarmNight, night * 0.85);
    snowMistMat.uniforms.uWarmHorizon.value.copy(tmpCol);
    snowMistMat.uniforms.uWarmMix.value = 0.22 + dusk * 0.58 + sun * 0.15;
    snowMistMat.uniforms.uOpacity.value = Math.min(0.46, 0.16 + fogD * 0.24 + dusk * 0.06 + night * 0.06);
    snowMistMat.uniforms.uTime.value = elapsed;
    snowMistMat.uniforms.uFlash.value = flash;

    // 7e. 高空微雪微粒与远景星尘更新（零 GC）
    tmpCol.copy(colSnowIce);
    if (dusk > 0.01) tmpCol.lerp(colSnowDusk, dusk * 0.42);
    if (night > 0.01) tmpCol.lerp(colSnowNight, night * 0.45);
    farSnowMat.color.copy(tmpCol);
    farSnowMat.opacity = Math.min(0.86, 0.48 + night * 0.20 + dusk * 0.14 + fogD * 0.12);

    const posAttr = farSnowGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.65 + wind * 1.45;
    for (let i = 0; i < farSnowCount; i++) {
      const i3 = i * 3;
      const ph = snowPhase[i];
      let x = arr[i3] + (snowVel[i3] * gust + Math.sin(elapsed * 0.85 + ph) * 0.22) * safeDt;
      let y = arr[i3 + 1] + snowVel[i3 + 1] * safeDt;
      let z = arr[i3 + 2] + (snowVel[i3 + 2] + Math.cos(elapsed * 0.6 + ph) * 0.05) * safeDt;

      if (y < 1.4) y = 13.0;
      if (x < -22.5) x = 22.5;
      else if (x > 22.5) x = -22.5;
      if (z < -18.9) z = -14.6;
      else if (z > -14.55) z = -18.8;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    farStarMotes.update(safeDt, elapsed, e);
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    bambooStalks.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
    stats: {
      replacedCones,
      replacedSkyPlanes,
      bambooStalkCount: bambooStalks.length,
    },
  };
}

return { "enhanceFar": enhanceFar };
  })(),
  near: (function(){
'use strict';
/**
 * js/world3d/layers/jikan/near.js
 * 澄岚镇 · 霁馆剑道庭院（jikan）前景框景与中景木构精修层（R2 / R3 / R4 / R7 / R9 / R10）
 *
 * 严格零 import、零新增 PointLight、不遮挡中央练剑视野及 hero/near/props/far 四机位：
 *   1. R2 电影级前景框景（严格 z > walkBounds.maxZ + 0.6）：
 *      - 左右深胡桃木回廊立柱、雪瓷八角石础、斗拱挑檐角与飞檐雪脊（x = ±5.55 & ±14.2）
 *      - 上角横斜探入的寒梅暗香虬曲花枝（TubeGeometry + H.createLayeredFoliageCluster cherry/rose/frostBloom）
 *   2. R3 中景剑馆木构立面解积木化：
 *      - 堂前神龛与 4 处门廊斜角木石拱框（H.createExtrudedGothicArch + walnut/ashlar PBR 凹凸与粗糙度）
 *      - 前后廊柱雕花斗托、石础鎏金箍与后檐细密木格栅栏间（InstancedMesh）
 *      - 素雅靛蓝/月白霁馆门帘与剑道垂幔（H.createDrapedFabricBanner，随院风轻荡）
 *   3. R4 缘侧木阶、雪庭薄水倒影镜面与全场景接触光影扎根：
 *      - 前廊宽木阶与雪瓷石踏步、3 处融雪清冽水洼倒影镜面（H.createWetPuddleMirror）
 *      - 全部既有柱础、神龛、剑架、乌木剑枕、护具架、地炉、茶桌、水缸、浴桶、鞋台与石灯笼接触阴影
 *   4. R7 穿廊斜射清雪暖金体积光尘（H.createSunbeamDustMotes，零每帧 GC）
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'jikan_layer_near';

  const walkBounds = (meta && meta.walkBounds) || { minX: -16, maxX: 16, minZ: -2.4, maxZ: 2.8 };
  const fgMinZ = walkBounds.maxZ + 0.6; // 3.40

  // 共享 PBR 凹凸与粗糙度贴图（严禁传入 tracker.tex）
  const bumpWalnut = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const roughWalnut = (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;

  function cloneTexRepeat(srcTex, rx, ry) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  const darkPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTexRepeat(worldTex.woodPlanks('dark').map, 1.5, 2.5)
    : null;
  const warmPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTexRepeat(worldTex.woodPlanks('warm').map, 3.0, 1.0)
    : null;

  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3f291c,
    map: darkPlankMap,
    bumpMap: bumpWalnut,
    bumpScale: 0.020,
    roughnessMap: roughWalnut,
    roughness: 0.68,
    metalness: 0.05,
  }));

  const honeyCedarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb68452,
    map: warmPlankMap,
    bumpMap: bumpWalnut,
    bumpScale: 0.014,
    roughnessMap: roughWalnut,
    roughness: 0.56,
    metalness: 0.04,
  }));

  const porcelainStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3ecf7,
    bumpMap: bumpAshlar,
    bumpScale: 0.022,
    roughnessMap: roughAshlar,
    roughness: 0.62,
    metalness: 0.05,
  }));

  const slateTileMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263348,
    bumpMap: bumpAshlar,
    bumpScale: 0.016,
    roughness: 0.72,
    metalness: 0.14,
  }));

  const snowCapMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xedf5ff,
    roughness: 0.52,
    metalness: 0.02,
    clearcoat: 0.28,
    clearcoatRoughness: 0.45,
  }));

  const antiqueBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4ac58,
    roughness: 0.30,
    metalness: 0.86,
  }));

  const plumBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c1d1a,
    bumpMap: bumpWalnut,
    bumpScale: 0.024,
    roughness: 0.88,
    metalness: 0.03,
  }));

  const eaveGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5dc,
    emissive: new THREE.Color(0xffbe62),
    emissiveIntensity: 1.25,
    roughness: 0.24,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];

  /* ==========================================================================
   * 【一】R2 电影级 HD-2D 前景框景（严格位于 z >= fgMinZ + 1.6，中央视锥 100% 留空）
   * ========================================================================== */

  // 1. 深胡桃木回廊角柱 + 雪瓷八角石础 + 斗拱挑檐飞檐角
  function addForegroundCloisterCorner({ x, z, sideSign, rotY, withLanternAccent = true }) {
    const fg = new THREE.Group();
    fg.position.set(x, -0.18, z); // 锚定 frontStoneApron (y = -0.18) 零悬浮
    fg.rotation.y = rotY;

    // 雪瓷八角柱础（下探入石面，杜绝悬空）
    const plinthLow = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.42, 0.48, 0.28, 8)),
      porcelainStoneMat
    );
    plinthLow.position.y = 0.10;
    plinthLow.receiveShadow = true;

    const plinthTop = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.32, 0.40, 0.18, 8)),
      porcelainStoneMat
    );
    plinthTop.position.y = 0.32;

    const brassCollar = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.24, 0.022, 8, 16)),
      antiqueBrassMat
    );
    brassCollar.rotation.x = Math.PI * 0.5;
    brassCollar.position.y = 0.44;

    // 精雕倒角胡桃木主立柱（8 棱倒角柱身，告别生硬方柱）
    const shaft = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.21, 0.23, 5.15, 8)),
      walnutMat
    );
    shaft.position.y = 2.98;
    shaft.rotation.y = Math.PI / 8;
    shaft.castShadow = true;

    // 下段庭院低矮回廊扶手短檐（向外侧延伸，绝不侵入中央通道）
    const railDir = -sideSign;
    const railBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.45, 0.10, 0.14)), walnutMat);
    railBeam.position.set(railDir * 0.78, 0.88, 0);
    const railLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.45, 0.08, 0.10)), honeyCedarMat);
    railLow.position.set(railDir * 0.78, 0.42, 0);
    const railSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.055, 0.12)), snowCapMat);
    railSnow.position.set(railDir * 0.78, 0.95, 0);
    fg.add(plinthLow, plinthTop, brassCollar, shaft, railBeam, railLow, railSnow);

    // 顶部三层叠涩斗拱（Dougong）+ 向内侧微探的古建飞檐角（y >= 4.75，高悬画面上角吃景深）
    const inward = sideSign; // +1 向右（左柱向内），-1 向左（右柱向内）
    const douSpecs = [
      [0, 4.78, 0, 0.56, 0.14, 0.56],
      [inward * 0.18, 4.96, 0, 0.86, 0.13, 0.48],
      [inward * 0.36, 5.14, 0, 1.18, 0.13, 0.44],
    ];
    for (let i = 0; i < douSpecs.length; i++) {
      const [dx, dy, dz, dw, dh, dd] = douSpecs[i];
      const blk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dw, dh, dd)), walnutMat);
      blk.position.set(dx, dy, dz);
      fg.add(blk);
    }

    // 飞檐挑角与檐顶薄雪
    const eaveSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.68, 0.14, 1.12)), slateTileMat);
    eaveSlope.position.set(inward * 0.38, 5.38, 0.04);
    eaveSlope.rotation.z = inward * 0.16;
    eaveSlope.rotation.x = 0.22;

    const eaveSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.60, 0.07, 0.96)), snowCapMat);
    eaveSnow.position.set(inward * 0.38, 5.48, 0.04);
    eaveSnow.rotation.z = inward * 0.16;
    eaveSnow.rotation.x = 0.22;

    const eaveRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.74, 0.07, 0.10)), antiqueBrassMat);
    eaveRidge.position.set(inward * 0.38, 5.52, -0.34);
    eaveRidge.rotation.z = inward * 0.16;
    fg.add(eaveSlope, eaveSnow, eaveRidge);

    // 檐角悬垂暖琥珀小宫灯挂饰（零 PointLight，纯自发光供移轴前景散景光斑）
    if (withLanternAccent) {
      const lx = inward * 0.96;
      const cord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.01, 0.01, 0.42, 6)), antiqueBrassMat);
      cord.position.set(lx, 5.02, 0.18);
      const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.13, 0.06, 6)), walnutMat);
      cap.position.set(lx, 4.78, 0.18);
      const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.10, 0.26, 6)), eaveGlowMat);
      body.position.set(lx, 4.62, 0.18);
      const bot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.10, 0.07, 0.05, 6)), walnutMat);
      bot.position.set(lx, 4.46, 0.18);
      fg.add(cord, cap, body, bot);
    }

    // 柱础脚底接触阴影（贴合 frontStoneApron y = 0.012 局部高度）
    const sh = H.createContactShadowDecal(tracker, { w: 1.55, d: 1.55, opacity: 0.44, y: 0.012 });
    fg.add(sh);

    group.add(fg);
  }

  // 主画面左右对称前景廊角（严格位于 z = 5.65, x = ±5.55，避开 hero/near/props/far 中心视锥）
  addForegroundCloisterCorner({ x: -5.55, z: fgMinZ + 2.25, sideSign: 1, rotY: 0.34, withLanternAccent: true });
  addForegroundCloisterCorner({ x: 5.55, z: fgMinZ + 2.25, sideSign: -1, rotY: -0.34, withLanternAccent: true });

  // 东西两端漫游收边廊角（向两侧走近门廊时延续电影级景深画框）
  addForegroundCloisterCorner({ x: -14.2, z: fgMinZ + 1.75, sideSign: 1, rotY: 0.28, withLanternAccent: false });
  addForegroundCloisterCorner({ x: 14.2, z: fgMinZ + 1.75, sideSign: -1, rotY: -0.28, withLanternAccent: false });

  // 2. 横斜探入画面极上角的寒梅暗香花枝（TubeGeometry 虬曲梅枝 + H.createLayeredFoliageCluster）
  function addPlumBoughCorner({ rootX, rootY, rootZ, dirSign, reach = 2.35, seedBase = 100 }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.35, 0.20),
      new THREE.Vector3(dirSign * reach * 0.35, 0.06, 0.04),
      new THREE.Vector3(dirSign * reach * 0.72, -0.26, -0.14),
      new THREE.Vector3(dirSign * reach, -0.42, -0.26),
    ]);
    const mainTwig = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainCurve, 14, 0.068, 7, false)),
      plumBarkMat
    );
    pivot.add(mainTwig);

    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.32, 0.04, 0.03),
      new THREE.Vector3(dirSign * reach * 0.60, -0.44, -0.26),
      new THREE.Vector3(dirSign * reach * 0.82, -0.66, -0.38),
    ]);
    const subTwig = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(subCurve, 10, 0.038, 6, false)),
      plumBarkMat
    );
    pivot.add(subTwig);

    // 绯红寒梅主花簇（cherry 柔粉 + rose 绯红交织）
    const bloomMain = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'cherry',
      width: 2.15,
      height: 1.35,
      depth: 1.15,
      layers: 8,
      swayAmp: 0.055,
      seed: seedBase + 1,
      withShadow: false,
    });
    bloomMain.position.set(dirSign * reach * 0.80, -0.24, -0.18);
    pivot.add(bloomMain);
    foliageAnimators.push(bloomMain);

    const bloomAccent = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'rose',
      width: 1.65,
      height: 1.05,
      depth: 0.95,
      layers: 6,
      swayAmp: 0.060,
      seed: seedBase + 2,
      withShadow: false,
    });
    bloomAccent.position.set(dirSign * reach * 0.50, -0.48, -0.30);
    pivot.add(bloomAccent);
    foliageAnimators.push(bloomAccent);

    // 枝梢霜花细垂枝（极轻巧，营造雪霁微风意境）
    const frostTip = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'frostBloom',
      width: 1.05,
      height: 1.25,
      depth: 0.35,
      layers: 4,
      swayAmp: 0.068,
      seed: seedBase + 3,
      withShadow: false,
    });
    frostTip.position.set(dirSign * reach * 0.90, -0.32, -0.24);
    pivot.add(frostTip);
    foliageAnimators.push(frostTip);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.61, dirSign });
  }

  // 主画面左上与右上寒梅斜枝（梢头止于 |x| ≈ 4.10, y ≈ 5.15，绝不压迫中央与 props 视锥）
  addPlumBoughCorner({ rootX: -6.50, rootY: 5.88, rootZ: fgMinZ + 2.95, dirSign: 1, reach: 2.40, seedBase: 111 });
  addPlumBoughCorner({ rootX: 6.50, rootY: 5.88, rootZ: fgMinZ + 2.95, dirSign: -1, reach: 2.40, seedBase: 222 });
  // 东西两侧漫游角寒梅枝
  addPlumBoughCorner({ rootX: -15.4, rootY: 5.62, rootZ: fgMinZ + 2.25, dirSign: 1, reach: 2.15, seedBase: 333 });
  addPlumBoughCorner({ rootX: 15.4, rootY: 5.62, rootZ: fgMinZ + 2.25, dirSign: -1, reach: 2.15, seedBase: 444 });

  /* ==========================================================================
   * 【二】R3 中景剑馆木构立面、檐阶解积木化与垂幔门帘
   * ========================================================================== */

  // 1. 神龛主框 + 4 处出口木门廊斜角雕花拱框（H.createExtrudedGothicArch 融入温润木石色）
  const facadeArches = [
    // (a) 堂前「霁馆」神龛大木石拱券（内净宽 6.55m，高 5.65m，完整包框「静水映霜」立轴与「霁馆」金匾，零遮挡）
    {
      x: 0, y: 0.02, z: -4.64, ry: 0,
      opts: {
        width: 6.55,
        height: 5.65,
        frameWidth: 0.24,
        depth: 0.24,
        springRatio: 0.78,
        color: 0x573b27,
        accentColor: 0xd8b15e,
        tracery: false,
        pillarBases: true,
        withShadow: true,
      },
    },
    // (b) 4 处东西出口木门廊斜角拱框（外包门框与题字木牌，立体化玄关门洞）
    {
      x: -16.12, y: 0.02, z: 0.9, ry: Math.PI * 0.5,
      opts: {
        width: 2.18,
        height: 3.68,
        frameWidth: 0.16,
        depth: 0.20,
        springRatio: 0.76,
        color: 0x523725,
        accentColor: 0xd8b15e,
        tracery: false,
        pillarBases: true,
        withShadow: false,
      },
    },
    {
      x: -16.12, y: 0.02, z: -1.6, ry: Math.PI * 0.5,
      opts: {
        width: 2.18,
        height: 3.68,
        frameWidth: 0.16,
        depth: 0.20,
        springRatio: 0.76,
        color: 0x523725,
        accentColor: 0xd8b15e,
        tracery: false,
        pillarBases: true,
        withShadow: false,
      },
    },
    {
      x: 16.12, y: 0.02, z: -1.4, ry: -Math.PI * 0.5,
      opts: {
        width: 2.18,
        height: 3.68,
        frameWidth: 0.16,
        depth: 0.20,
        springRatio: 0.76,
        color: 0x523725,
        accentColor: 0xd8b15e,
        tracery: false,
        pillarBases: true,
        withShadow: false,
      },
    },
    {
      x: 16.12, y: 0.02, z: 1.5, ry: -Math.PI * 0.5,
      opts: {
        width: 2.18,
        height: 3.68,
        frameWidth: 0.16,
        depth: 0.20,
        springRatio: 0.76,
        color: 0x523725,
        accentColor: 0xd8b15e,
        tracery: false,
        pillarBases: true,
        withShadow: false,
      },
    },
  ];

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const archObj = H.createExtrudedGothicArch(tracker, fa.opts);
    archObj.position.set(fa.x, fa.y, fa.z);
    if (fa.ry) archObj.rotation.y = fa.ry;
    group.add(archObj);
  }

  // 2. 前后廊柱雕花斗托、石础鎏金箍与后檐细密木格栅栏间（InstancedMesh 高效合批）
  const pillarXs = [-16.3, -12.6, -9.2, -3.55, 3.55, 8.5, 12.6, 16.3];
  const corbelTransforms = [];
  const ringTransforms = [];

  for (let i = 0; i < pillarXs.length; i++) {
    const px = pillarXs[i];
    // 后廊柱斗托与柱础鎏金箍
    corbelTransforms.push({ x: px, y: 5.20, z: -5.35, sx: 0.92, sy: 0.20, sz: 0.52 });
    corbelTransforms.push({ x: px, y: 4.98, z: -5.35, sx: 0.62, sy: 0.16, sz: 0.48 });
    ringTransforms.push({ x: px, y: 0.28, z: -5.35 });

    // 前廊柱（仅 |px| >= 8.4）
    if (Math.abs(px) >= 8.4) {
      corbelTransforms.push({ x: px, y: 5.38, z: 3.55, sx: 0.92, sy: 0.20, sz: 0.52 });
      corbelTransforms.push({ x: px, y: 5.16, z: 3.55, sx: 0.62, sy: 0.16, sz: 0.48 });
      ringTransforms.push({ x: px, y: 0.20, z: 3.55 });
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

  buildInstanced(new THREE.BoxGeometry(1, 1, 1), walnutMat, corbelTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(new THREE.TorusGeometry(0.245, 0.018, 7, 16), antiqueBrassMat, ringTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.x = Math.PI * 0.5;
  });

  // 后檐贯通栏间细密竖向木格栅（x ∈ [-15.8, +15.8], y = 4.98, z = -5.20，增添传统剑馆韵律）
  const mullionList = [];
  for (let mx = -15.6; mx <= 15.6; mx += 0.52) {
    // 避开中央神龛「霁馆」匾额区域 |x| < 3.45
    if (Math.abs(mx) < 3.50) continue;
    mullionList.push({ x: mx, y: 4.98, z: -5.20 });
  }
  buildInstanced(new THREE.BoxGeometry(0.042, 0.68, 0.06), honeyCedarMat, mullionList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });

  // 3. 素雅靛蓝/月白霁馆门帘与剑道书法垂幔（H.createDrapedFabricBanner，随院风轻荡）
  const bannerSpecs = [
    // 神龛双侧深靛蓝剑道垂幔（呼应冷蓝雪瓷与暖金剑馆基调）
    { x: -3.55, y: 4.62, z: -4.92, ry: 0.08, style: 'banner', w: 0.60, h: 2.18, p: '#1e3a6d', a: '#e5d4a6', emblem: 'crystal', sw: true },
    { x: 3.55, y: 4.62, z: -4.92, ry: -0.08, style: 'banner', w: 0.60, h: 2.18, p: '#1e3a6d', a: '#e5d4a6', emblem: 'crystal', sw: true },
    // 西侧演武廊檐高挂短款月白靛边霁馆门帘（底部 y = 3.85，绝不挡梅树视野）
    { x: -9.20, y: 4.92, z: -5.06, ry: 0, style: 'banner', w: 1.32, h: 1.04, p: '#e8eff8', a: '#1e40af', emblem: 'crest', sw: false },
    // 东侧浴房门楣上方素雅靛蓝门帘（挂于 y = 4.54，轻盈点缀浴房竹帘檐口）
    { x: 10.60, y: 4.54, z: -3.38, ry: 0, style: 'banner', w: 1.56, h: 0.72, p: '#1e3a6d', a: '#e8dec6', emblem: 'none', sw: false },
    // 前廊左右外柱素雅月白/靛蓝迎风垂幔（外缘点景，中央全畅通）
    { x: -8.92, y: 4.78, z: 3.24, ry: 0.14, style: 'banner', w: 0.64, h: 2.05, p: '#e6eff8', a: '#244780', emblem: 'fleur', sw: true },
    { x: 8.22, y: 4.78, z: 3.24, ry: -0.14, style: 'banner', w: 0.64, h: 2.05, p: '#e6eff8', a: '#244780', emblem: 'fleur', sw: true },
  ];

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const banner = H.createDrapedFabricBanner(tracker, {
      style: bs.style,
      width: bs.w,
      height: bs.h,
      primaryColor: bs.p,
      accentColor: bs.a,
      emblem: bs.emblem,
      swallowtail: bs.sw,
      fringe: bs.sw,
      withRod: true,
      anchor: 'top',
    });
    banner.position.set(bs.x, bs.y, bs.z);
    if (bs.ry) banner.rotation.y = bs.ry;
    group.add(banner);
    bannerAnimators.push({ banner, phase: i * 1.05 });
  }

  /* ==========================================================================
   * 【三】R4 缘侧木阶、3 处清冽融雪薄水倒影洼与全场景接触光影扎根
   * ========================================================================== */

  // 1. 缘侧中庭宽木阶（衔接 frontVeranda z=3.72 至 frontStoneApron y=-0.18，立体踏步去方块）
  const stairGroup = new THREE.Group();
  stairGroup.position.set(0, -0.18, 4.18);
  const tread1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.65, 0.11, 0.44)), honeyCedarMat);
  tread1.position.set(0, 0.14, -0.12);
  tread1.receiveShadow = true;
  const tread2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.95, 0.10, 0.48)), porcelainStoneMat);
  tread2.position.set(0, 0.05, 0.24);
  tread2.receiveShadow = true;
  [-2.38, 2.38].forEach((sx) => {
    const cheek = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.22, 0.96)), porcelainStoneMat);
    cheek.position.set(sx, 0.11, 0.06);
    stairGroup.add(cheek);
  });
  stairGroup.add(
    tread1,
    tread2,
    H.createContactShadowDecal(tracker, { w: 5.4, d: 1.25, opacity: 0.42, y: 0.012, shape: 'rect' })
  );
  group.add(stairGroup);

  // 2. 3 处清冽融雪薄水倒影洼（H.createWetPuddleMirror，严避 4 出口/NPC/练剑核心木地板）
  const puddleSpecs = [
    // 前院西侧融雪石洼（映射暖木廊檐与雪空）
    { x: -3.20, baseY: -0.18, z: 4.82, rx: 1.52, rz: 0.84, col: 0x89bce8, op: 0.74, seed: 19 },
    // 前院东侧融雪石洼（映射缘侧茶盘与蓝雪天空）
    { x: 3.48, baseY: -0.18, z: 4.92, rx: 1.46, rz: 0.80, col: 0x91c2ed, op: 0.72, seed: 31 },
    // 后院雪梅蹲踞水钵周边薄水镜（映射红梅与冷蓝月空）
    { x: -2.40, baseY: -0.22, z: -7.25, rx: 1.62, rz: 0.90, col: 0x7aaee4, op: 0.78, seed: 47 },
  ];

  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.col,
      opacity: ps.op,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: true, // 檐雪融水滴落形成轻柔微涟漪
      y: 0.018,
    });
    puddle.position.set(ps.x, ps.baseY, ps.z);
    group.add(puddle);
    puddleEntries.push({
      puddle,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      baseOp: ps.op,
      lastStepRipple: -10,
    });
  }

  // 3. 全场景既有木柱、神龛、剑架、地炉、茶桌、水缸、浴桶与石灯笼接触阴影扎根（零悬浮！）
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      w,
      d,
      opacity,
      y,
      shape,
      color: 0x101726,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  const floorY = 0.010;
  // 前后廊柱底座阴影
  for (let i = 0; i < pillarXs.length; i++) {
    const px = pillarXs[i];
    addShadow(px, floorY, -5.35, 1.05, 1.05, 0.42, 'oval');
    if (Math.abs(px) >= 8.4) {
      addShadow(px, 0.014, 3.55, 1.08, 1.08, 0.42, 'oval');
    }
  }
  // 神龛台基、地炉、老霁茶桌、劈柴筐、坐垫
  addShadow(0, floorY, -4.52, 7.1, 1.85, 0.42, 'rect');
  addShadow(1.20, floorY, -2.95, 2.25, 2.25, 0.48, 'rect');
  addShadow(2.72, floorY, -2.83, 1.56, 1.15, 0.42, 'rect');
  addShadow(-1.65, floorY, -3.45, 1.12, 1.12, 0.40, 'oval');
  // 左侧演武区：竹剑架、乌木剑枕、护具架、草靶、前廊木屐台
  addShadow(-6.20, floorY, -3.65, 2.85, 1.12, 0.44, 'rect');
  addShadow(-8.60, floorY, -3.45, 2.15, 1.08, 0.44, 'rect');
  addShadow(-11.30, floorY, -3.75, 1.32, 0.96, 0.42, 'rect');
  addShadow(-12.45, floorY, -3.50, 0.78, 0.78, 0.38, 'oval');
  addShadow(-12.40, 0.014, 2.45, 1.78, 0.88, 0.40, 'rect');
  // 右侧水缸与浴房隔间
  addShadow(7.90, floorY, -3.55, 1.24, 1.24, 0.44, 'oval');
  addShadow(10.60, floorY, -4.35, 4.45, 2.25, 0.42, 'rect');
  // 既有 4 座庭院石灯笼阴影
  addShadow(-5.0, -0.205, -7.80, 1.35, 1.35, 0.40, 'oval');
  addShadow(7.2, -0.205, -9.20, 1.40, 1.40, 0.40, 'oval');
  addShadow(-11.2, -0.165, 4.15, 1.32, 1.32, 0.40, 'oval');
  addShadow(11.2, -0.165, 4.15, 1.32, 1.32, 0.40, 'oval');

  /* ==========================================================================
   * 【四】R7 穿廊斜射清雪微光尘（H.createSunbeamDustMotes，零每帧 GC）
   * ========================================================================== */
  const dustSpecs = [
    {
      x: -5.8, y: 2.55, z: -1.75, rz: 0.22,
      opts: { count: 54, width: 5.2, height: 4.4, depth: 3.8, colors: [0xbae6fd, 0xe0f2fe, 0xffe8b0], size: 20, opacity: 0.62, speed: 0.26, seed: 701 },
    },
    {
      x: 0.8, y: 2.45, z: -1.35, rz: 0.14,
      opts: { count: 64, width: 5.8, height: 4.6, depth: 4.0, colors: [0xffe7a8, 0xfff5db, 0xbae6fd, 0x93c5fd], size: 21, opacity: 0.64, speed: 0.28, seed: 702 },
    },
    {
      x: 6.4, y: 2.55, z: -1.55, rz: 0.18,
      opts: { count: 48, width: 4.8, height: 4.2, depth: 3.6, colors: [0xbae6fd, 0xa7f3d0, 0xffe9b0], size: 19, opacity: 0.58, speed: 0.25, seed: 703 },
    },
  ];

  for (let i = 0; i < dustSpecs.length; i++) {
    const ds = dustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, ds.opts);
    dm.position.set(ds.x, ds.y, ds.z);
    dm.rotation.z = ds.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 【五】动态帧循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.28;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const flash = safeEnv.lightningFlash || 0;

    // 1. 前景檐角暖灯呼吸
    eaveGlowMat.emissiveIntensity =
      0.72 + dusk * 0.78 + night * 1.15 + flash * 0.65 + Math.sin(elapsed * 2.8) * 0.10;

    // 2. 前景寒梅花枝轻颤
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.012 + wind * 0.028;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.2 + wind * 1.3) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.85 + bs.seed) * boughAmp * 0.45;
    }

    // 3. 霁馆门帘与剑道垂幔随风拂动
    const bannerStrength = 0.42 + wind * 1.35;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 4. 3 处融雪薄水倒影洼更新与踏水微涟漪
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.90, pe.baseOp * (0.78 + rain * 0.28));
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.45) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.88) {
          pe.puddle.triggerRipple(lx * 0.6, lz * 0.6);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 5. 穿廊清雪体积光尘更新
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }
  }

  function dispose() {
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}

return { "enhanceNear": enhanceNear };
  })(),
  props: (function(){
'use strict';
/**
 * js/world3d/layers/jikan/props.js
 * 澄岚镇 · 霁馆剑道庭院（jikan）细致物品景、可逆精修与故事微交互层（R4 / R5 / R6 / R7 / R8 / R9 / R10）
 *
 * 严格零 import、零新增 PointLight、不与既有 4 出口/5 交互/NPC 冲突：
 *   1. 可逆替换粗糙占位（dispose 100% 复原）：
 *      - 替换 jikan.js 硬圆锥地炉火苗与神龛/茶桌烛焰为多层柔边 GLSL 暖焰、车削泪滴焰心与火星粒子
 *      - 替换后院 4 株雪梅树低模二十面体花团为通透手绘 H.createLayeredFoliageCluster 寒梅花冠，让远景露头
 *   2. R5 英雄级核心细致物品景：
 *      - 3 盏精雕庭院暖灯柱（H.createCarvedLanternPost，withLight: false，暖琥珀光晕与地面反光碟片）
 *      - 定制物①：三层精雕胡桃木剑道练木架（白蜡木刀/红橡木刀/竹刀 + 车削剑格柄头 + 系带靛蓝剑袋）
 *      - 定制物②：缘侧木阶雪瓷茶盘小景（矮漆几 + H.createTeaServiceSet + H.createDetailedBookstack + 坐垫）
 *      - 定制物③：霁馆花梨立轴画框屏架（H.createOrnateFramePainting + 梅雪短轴）与前檐草叶风铃和纸短册
 *   3. R6 次级微细节：苔石蹲踞水钵、落雪庭石组、霜花/矮梅灌丛、积雪/落瓣/砾石/青苔地面散落
 *   4. R8 2 处原著澄岚霁馆克制轻小说风 [E] 微交互（带 FloorMarker、3D 演出、音效与柔光脉冲）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 檐下草叶风铃和纸短册 CanvasTexture（由 tracker.tex 托管释放） */
function createTanzakuStripTex(THREE, tracker) {
  const c = makeSafeCanvas(128, 320);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  const bg = g.createLinearGradient(0, 0, 0, 320);
  bg.addColorStop(0, '#f4f9ff');
  bg.addColorStop(0.55, '#e8f3fb');
  bg.addColorStop(1, '#d9ebe4');
  g.fillStyle = bg;
  g.fillRect(0, 0, 128, 320);

  // 靛蓝雪纹边框与右上寒梅剪影
  g.strokeStyle = '#3b6ea5';
  g.lineWidth = 4;
  g.strokeRect(8, 8, 112, 304);
  g.strokeStyle = 'rgba(212, 172, 88, 0.72)';
  g.lineWidth = 1.6;
  g.strokeRect(14, 14, 100, 292);

  g.fillStyle = 'rgba(225, 29, 72, 0.25)';
  g.beginPath();
  g.arc(92, 54, 14, 0, Math.PI * 2);
  g.arc(102, 72, 9, 0, Math.PI * 2);
  g.fill();

  g.fillStyle = '#1b365d';
  g.font = 'bold 28px "STKaiti", "KaiTi", Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  ['雪', '霁', '风', '清', '澄', '岚', '安'].forEach((ch, idx) => {
    g.fillText(ch, 64, 48 + idx * 36);
  });

  // 朱红小印
  g.fillStyle = '#b91c1c';
  g.fillRect(52, 282, 24, 18);
  g.fillStyle = '#fef3c7';
  g.font = 'bold 12px serif';
  g.fillText('霁', 64, 292);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 廊间梅雪清咏立轴小笺 CanvasTexture */
function createPlumPoemScrollTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 512);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  g.fillStyle = '#d6ccb8';
  g.fillRect(0, 0, 256, 512);
  g.strokeStyle = '#7e6a4b';
  g.lineWidth = 5;
  g.strokeRect(12, 18, 232, 476);

  const paper = g.createLinearGradient(0, 30, 0, 482);
  paper.addColorStop(0, '#f7f3e8');
  paper.addColorStop(1, '#e7decb');
  g.fillStyle = paper;
  g.fillRect(22, 30, 212, 452);

  // 淡青远雪坡与斜枝红梅
  g.fillStyle = 'rgba(100, 138, 178, 0.22)';
  g.beginPath();
  g.moveTo(22, 360);
  g.quadraticCurveTo(128, 305, 234, 345);
  g.lineTo(234, 482);
  g.lineTo(22, 482);
  g.closePath();
  g.fill();

  g.strokeStyle = '#33221d';
  g.lineWidth = 3.5;
  g.beginPath();
  g.moveTo(234, 140);
  g.quadraticCurveTo(165, 175, 118, 224);
  g.moveTo(168, 172);
  g.quadraticCurveTo(152, 130, 128, 112);
  g.stroke();

  [[122, 222], [150, 192], [178, 168], [134, 118], [160, 138]].forEach(([mx, my]) => {
    g.fillStyle = '#be123c';
    g.beginPath();
    g.arc(mx, my, 6.5, 0, Math.PI * 2);
    g.fill();
  });

  g.fillStyle = '#1e293b';
  g.font = 'bold 34px "STKaiti", "KaiTi", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  ['寒', '梅', '映', '雪', '剑', '心', '澄'].forEach((ch, idx) => {
    g.fillText(ch, 78, 92 + idx * 46);
  });

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'jikan_layer_props';

  // 可逆复原队列与安全延迟事件队列（dispose 时 100% 复原、零泄漏）
  const restorers = [];
  const scheduledEvents = [];
  function hideReversibly(obj) {
    if (!obj) return;
    const prev = obj.visible;
    obj.visible = false;
    restorers.push(() => {
      obj.visible = prev;
    });
  }
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  function cloneTexRepeat(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // PBR 凹凸/粗糙度贴图引用（绝不传入 tracker.tex）
  const bumpWalnut = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const roughWalnut = (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpTapestry = (worldTex && worldTex.bumps && worldTex.bumps.tapestry) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const darkPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTexRepeat(worldTex.woodPlanks('dark').map, 1.4, 1.4)
    : null;
  const warmPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTexRepeat(worldTex.woodPlanks('warm').map, 1.4, 1.4)
    : null;

  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3f281b,
    map: darkPlankMap,
    bumpMap: bumpWalnut,
    bumpScale: 0.016,
    roughnessMap: roughWalnut,
    roughness: 0.62,
    metalness: 0.05,
  }));

  const darkLacquerMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x221614,
    roughness: 0.24,
    metalness: 0.14,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
  }));

  const ashWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6d5b2,
    map: warmPlankMap,
    bumpMap: bumpWalnut,
    bumpScale: 0.010,
    roughness: 0.42,
    metalness: 0.04,
  }));

  const redOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8e5632,
    bumpMap: bumpWalnut,
    bumpScale: 0.012,
    roughness: 0.50,
    metalness: 0.05,
  }));

  const bambooMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9bf7a,
    roughness: 0.46,
    metalness: 0.05,
  }));

  const wrapIvoryMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4eee0,
    bumpMap: bumpTapestry,
    bumpScale: 0.012,
    roughness: 0.84,
  }));

  const indigoClothMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1f3a68,
    bumpMap: bumpTapestry,
    bumpScale: 0.016,
    roughness: 0.84,
    metalness: 0.04,
  }));

  const crimsonCordMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9f1239,
    roughness: 0.70,
  }));

  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf2f7fd,
    roughness: 0.24,
    metalness: 0.04,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb35e,
    roughness: 0.28,
    metalness: 0.88,
  }));

  const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x768496,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar,
    roughness: 0.82,
    metalness: 0.06,
  }));

  const snowDustMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef6ff,
    roughness: 0.50,
    clearcoat: 0.26,
    clearcoatRoughness: 0.44,
  }));

  const mossMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3c6945,
    roughness: 0.92,
  }));

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];

  /* ==========================================================================
   * 【一】总控 1080p 审图即时纠偏：可逆替换硬圆锥火焰 & 粗糙二十面体梅花团
   * ========================================================================== */
  let replacedFlameCones = 0;
  let replacedPlumPuffs = 0;
  let trackedHearthLight = null;

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const wp = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj) return;
      if (obj.isPointLight) {
        obj.getWorldPosition(wp);
        if (Math.hypot(wp.x - 1.2, wp.z - (-2.25)) < 1.2) {
          trackedHearthLight = obj;
        }
        return;
      }
      if (!obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(wp);

      // (a) 替换地炉硬圆锥火苗 (1.2, 0.35, -2.95) & 神龛/茶桌硬圆锥烛焰
      if (gType === 'ConeGeometry' && obj.material && obj.material.isMeshBasicMaterial) {
        const nearHearth = Math.hypot(wp.x - 1.2, wp.z - (-2.95)) < 0.7 && wp.y > 0.15 && wp.y < 0.85;
        const nearShrineCandle = Math.abs(Math.abs(wp.x) - 0.36) < 0.12 && Math.abs(wp.z - (-4.55)) < 0.15 && wp.y > 0.9 && wp.y < 1.45;
        const nearTableCandle = Math.hypot(wp.x - 2.36, wp.z - (-2.99)) < 0.25 && wp.y > 0.45 && wp.y < 0.9;
        if (nearHearth || nearShrineCandle || nearTableCandle) {
          hideReversibly(obj);
          replacedFlameCones++;
          return;
        }
      }

      // (b) 替换后院 4 株雪梅树的粗糙二十面体花团与积雪球 (z < -7.4, y > 1.5, detail === 1)
      if (gType === 'IcosahedronGeometry' && params.detail === 1 && wp.z < -7.4 && wp.y > 1.5) {
        hideReversibly(obj);
        replacedPlumPuffs++;
      }
    });
  }

  // 1a. 多层柔和体积地炉暖焰（GLSL 羽化火舌 + 车削泪滴焰心 + 暖晕光环 + 18 枚上升火星）
  const hearthFlameGroup = new THREE.Group();
  hearthFlameGroup.position.set(1.2, 0.22, -2.95);
  group.add(hearthFlameGroup);

  const flameShaderMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uBoost;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = sin(uTime * 7.5 + p.y * 8.0 + position.x * 5.0) * 0.045 * uv.y * uBoost;
        p.x += sway;
        p.z += cos(uTime * 6.2 + p.y * 7.0) * 0.032 * uv.y * uBoost;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uBoost;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - vec2(0.5, 0.12);
        float rx = c.x * (2.25 + vUv.y * 1.45);
        float ry = (vUv.y - 0.26) * 1.38;
        float r = length(vec2(rx, ry));
        float wave = 0.08 * sin(vUv.y * 11.0 - uTime * 9.5 + vUv.x * 6.0);
        float shape = smoothstep(0.68 + wave, 0.05, r) * smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.62, vUv.y);
        vec3 outerCol = vec3(1.0, 0.34, 0.08);
        vec3 midCol = vec3(1.0, 0.72, 0.24);
        vec3 coreCol = vec3(1.0, 0.96, 0.78);
        vec3 col = mix(outerCol, midCol, smoothstep(0.08, 0.45, shape));
        col = mix(col, coreCol, smoothstep(0.45, 0.82, shape));
        float alpha = clamp(shape * 0.88 * uBoost, 0.0, 0.95);
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const flameBladeGeo = tracker.geo(new THREE.PlaneGeometry(0.48, 0.62, 6, 8));
  flameBladeGeo.translate(0, 0.28, 0);
  const flameTongues = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(flameBladeGeo, flameShaderMat);
    m.rotation.y = (i / 4) * Math.PI + 0.2;
    const sc = i === 0 ? 1.05 : 0.78 + (i % 2) * 0.14;
    m.scale.set(sc, sc, sc);
    m.position.set((i - 1.5) * 0.055, 0, ((i % 2) - 0.5) * 0.05);
    hearthFlameGroup.add(m);
    flameTongues.push(m);
  }

  // 车削泪滴内焰核 + 柔和地炉光晕精灵
  const teardropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.068, 0.05),
    new THREE.Vector2(0.075, 0.13),
    new THREE.Vector2(0.044, 0.23),
    new THREE.Vector2(0.014, 0.31),
    new THREE.Vector2(0.002, 0.34),
  ], 10));
  const teardropCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffe8a6,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthCore = new THREE.Mesh(teardropGeo, teardropCoreMat);
  hearthCore.position.y = 0.02;
  hearthFlameGroup.add(hearthCore);

  const hearthHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffa64d,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthHalo = new THREE.Sprite(hearthHaloMat);
  hearthHalo.position.set(0, 0.30, 0);
  hearthHalo.scale.set(1.65, 1.45, 1);
  hearthFlameGroup.add(hearthHalo);

  // 18 枚上升火星微粒（零 GC BufferGeometry）
  const emberCount = 18;
  const emberPos = new Float32Array(emberCount * 3);
  const emberPhase = new Float32Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    emberPhase[i] = i / emberCount;
    emberPos[i * 3] = 0;
    emberPos[i * 3 + 1] = 0.2;
    emberPos[i * 3 + 2] = 0;
  }
  const emberGeo = tracker.geo(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = tracker.mat(new THREE.PointsMaterial({
    map: glowDiscTex,
    color: 0xffb347,
    size: 0.12,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  hearthFlameGroup.add(new THREE.Points(emberGeo, emberMat));

  // 1b. 神龛双烛与茶桌小烛柔和泪滴暖焰替身
  const smallCandleFlames = [];
  const candleDropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.018, 0.02),
    new THREE.Vector2(0.016, 0.055),
    new THREE.Vector2(0.005, 0.095),
    new THREE.Vector2(0.001, 0.11),
  ], 8));
  const candleCoreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));

  [
    { x: -0.36, y: 1.095, z: -4.55, sc: 1.0 },
    { x: 0.36, y: 1.095, z: -4.55, sc: 1.0 },
    { x: 2.36, y: 0.60, z: -2.99, sc: 0.82 },
  ].forEach((cf, idx) => {
    const cg = new THREE.Group();
    cg.position.set(cf.x, cf.y, cf.z);
    const drop = new THREE.Mesh(candleDropGeo, candleCoreMat);
    drop.scale.setScalar(cf.sc);
    const cHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffcb6e,
      transparent: true,
      opacity: 0.50,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const cHalo = new THREE.Sprite(cHaloMat);
    cHalo.position.y = 0.06 * cf.sc;
    cHalo.scale.set(0.46 * cf.sc, 0.46 * cf.sc, 1);
    cg.add(drop, cHalo);
    group.add(cg);
    smallCandleFlames.push({ drop, haloMat: cHaloMat, baseSc: cf.sc, phase: idx * 2.15 });
  });

  // 1c. 后院 4 株傲雪红梅原位换装通透手绘寒梅花冠（留出远景露头空隙，彻底消除低模二十面体球）
  const plumCrownSpecs = [
    { x: -6.8, y: 3.72, z: -8.8, sc: 1.24, seed: 81 },
    { x: -1.4, y: 3.36, z: -11.4, sc: 1.08, seed: 82 },
    { x: 6.1, y: 3.82, z: -8.5, sc: 1.26, seed: 83 },
    { x: 11.6, y: 3.48, z: -11.0, sc: 1.14, seed: 84 },
  ];
  for (let i = 0; i < plumCrownSpecs.length; i++) {
    const pc = plumCrownSpecs[i];
    const mainCanopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'cherry',
      width: 3.25 * pc.sc,
      height: 2.05 * pc.sc,
      depth: 2.15 * pc.sc,
      layers: 9,
      swayAmp: 0.048,
      seed: pc.seed,
      withShadow: false,
    });
    mainCanopy.position.set(pc.x, pc.y, pc.z);

    const crimsonAccent = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'rose',
      width: 2.35 * pc.sc,
      height: 1.55 * pc.sc,
      depth: 1.65 * pc.sc,
      layers: 7,
      swayAmp: 0.052,
      seed: pc.seed + 11,
      withShadow: false,
    });
    crimsonAccent.position.set(pc.x + (i % 2 === 0 ? 0.35 : -0.35), pc.y + 0.38, pc.z + 0.18);

    const frostBlossom = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'frostBloom',
      width: 1.95 * pc.sc,
      height: 0.95 * pc.sc,
      depth: 1.35 * pc.sc,
      layers: 5,
      swayAmp: 0.045,
      seed: pc.seed + 23,
      withShadow: false,
    });
    frostBlossom.position.set(pc.x, pc.y + 0.78 * pc.sc, pc.z);

    group.add(mainCanopy, crimsonAccent, frostBlossom);
    foliageItems.push(mainCanopy, crimsonAccent, frostBlossom);
  }

  /* ==========================================================================
   * 【二】R5 庭院暖灯体系（3 盏精雕庭院灯柱，withLight: false 零新增 PointLight）
   * ========================================================================== */
  const lanternSpecs = [
    { x: -8.80, y: -0.22, z: -6.85, style: 'curved', height: 2.55, ry: 0.42 },
    { x: 2.85, y: -0.22, z: -7.65, style: 'curved', height: 2.65, ry: -2.55 },
    { x: -5.15, y: -0.18, z: 4.35, style: 'standing', height: 2.38, ry: 0.0 },
  ];
  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.32, 22));
  poolGeo.rotateX(-Math.PI * 0.5);

  lanternSpecs.forEach((spec, idx) => {
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xffc668,
      ironColor: 0x24201f,
      goldTrim: true,
      withLight: false, // 铁律：严禁新增 PointLight
      withShadow: true,
      scale: 0.94,
    });
    post.position.set(spec.x, spec.y, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffc870,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.52 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.52 : 0;
    pool.position.set(spec.x + ox, spec.y + 0.022, spec.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: idx * 1.65 });
  });

  /* ==========================================================================
   * 【三】R5 定制招牌物 ①：三层精雕胡桃木剑道练木架 @ (-3.05, 0.008, 2.48)
   * 呼应原著「左手边练习木架，挂着木刀和竹剑」「第三排，从左边数第四个」
   * ========================================================================== */
  const rackGroup = new THREE.Group();
  rackGroup.name = 'jikan_walnut_bokken_rack';
  rackGroup.position.set(-3.05, 0.008, 2.48);
  rackGroup.rotation.y = 0.22;
  group.add(rackGroup);

  rackGroup.add(H.createContactShadowDecal(tracker, { w: 1.88, d: 0.96, opacity: 0.44, shape: 'rect' }));

  // 雕花云纹胡桃木侧立板（ExtrudeGeometry 优雅弧形架体）
  const trestleShape = new THREE.Shape();
  trestleShape.moveTo(-0.26, 0.0);
  trestleShape.lineTo(0.26, 0.0);
  trestleShape.quadraticCurveTo(0.22, 0.16, 0.13, 0.26);
  trestleShape.lineTo(0.09, 1.02);
  trestleShape.quadraticCurveTo(0.0, 1.12, -0.09, 1.02);
  trestleShape.lineTo(-0.13, 0.26);
  trestleShape.quadraticCurveTo(-0.22, 0.16, -0.26, 0.0);
  trestleShape.closePath();

  const trestleGeo = tracker.geo(new THREE.ExtrudeGeometry(trestleShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 12,
  }));
  trestleGeo.translate(0, 0, -0.03);
  trestleGeo.rotateY(Math.PI * 0.5);

  [-0.58, 0.58].forEach((tx) => {
    const leg = new THREE.Mesh(trestleGeo, walnutMat);
    leg.position.set(tx, 0.03, 0);
    leg.castShadow = true;
    const pad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.035, 0.56)), porcelainMat);
    pad.position.set(tx, 0.018, 0);
    const clasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.04, 0.14)), brassMat);
    clasp.position.set(tx, 0.98, 0);
    rackGroup.add(leg, pad, clasp);
  });

  // 三层横向托梁与底板
  [0.24, 0.58, 0.90].forEach((ry, idx) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.32, 0.055, 0.09)), idx === 0 ? walnutMat : redOakMat);
    bar.position.set(0, ry, 0);
    rackGroup.add(bar);
    // 剑托凹槽铜护托
    [-0.44, 0.44].forEach((nx) => {
      const notch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.01, 6, 12, Math.PI)), brassMat);
      notch.rotation.z = Math.PI;
      notch.position.set(nx, ry + 0.05, 0.02);
      rackGroup.add(notch);
    });
  });

  // 精雕白蜡木刀 / 红橡练习剑构建函数（弧形剑身 + LatheGeometry 车削剑格与柄头 + 缠绳）
  const tsubaGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.018, 0.0),
    new THREE.Vector2(0.052, 0.005),
    new THREE.Vector2(0.058, 0.014),
    new THREE.Vector2(0.048, 0.022),
    new THREE.Vector2(0.018, 0.024),
  ], 14));
  const pommelGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.022, 0.0),
    new THREE.Vector2(0.027, 0.018),
    new THREE.Vector2(0.016, 0.038),
    new THREE.Vector2(0.002, 0.044),
  ], 12));

  function createDetailedBokken(bladeMat, wrapMat, length = 1.22) {
    const bg = new THREE.Group();
    // 微弧白蜡木刀身
    const bladeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-length * 0.14, 0, 0),
      new THREE.Vector3(length * 0.18, 0.016, 0),
      new THREE.Vector3(length * 0.48, 0.042, 0),
      new THREE.Vector3(length * 0.64, 0.058, 0),
    ]);
    const blade = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bladeCurve, 14, 0.019, 8, false)), bladeMat);
    blade.scale.set(1, 1.35, 0.58);
    blade.castShadow = true;

    // 剑格（Tsuba）
    const guard = new THREE.Mesh(tsubaGeo, darkLacquerMat);
    guard.rotation.z = Math.PI * 0.5;
    guard.position.set(-length * 0.14, 0, 0);

    // 剑柄与缠绳细节（Tsuka-ito）
    const grip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.30, 8)), wrapMat);
    grip.rotation.z = Math.PI * 0.5;
    grip.position.set(-length * 0.14 - 0.16, 0, 0);

    for (let k = 0; k < 5; k++) {
      const cord = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.021, 0.0045, 5, 10)), indigoClothMat);
      cord.rotation.y = Math.PI * 0.5;
      cord.position.set(-length * 0.14 - 0.05 - k * 0.052, 0, 0);
      bg.add(cord);
    }

    const cap = new THREE.Mesh(pommelGeo, brassMat);
    cap.rotation.z = Math.PI * 0.5;
    cap.position.set(-length * 0.14 - 0.31, 0, 0);

    bg.add(blade, guard, grip, cap);
    return bg;
  }

  // 下层：红橡木刀；中层：修长竹刀；上层（第3排）：眷寒渔常握的白蜡练剑（交互会跃起演示微弧剑势）
  const lowSword = createDetailedBokken(redOakMat, wrapIvoryMat, 1.24);
  lowSword.position.set(-0.08, 0.31, 0.02);
  const midSword = createDetailedBokken(bambooMat, wrapIvoryMat, 1.28);
  midSword.position.set(-0.06, 0.65, 0.02);
  const heroBokken = createDetailedBokken(ashWoodMat, wrapIvoryMat, 1.22);
  heroBokken.position.set(-0.08, 0.97, 0.02);
  rackGroup.add(lowSword, midSword, heroBokken);

  // 白蜡练剑交互寒银剑芒光带
  const bokkenGlintMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bokkenGlint = new THREE.Sprite(bokkenGlintMat);
  bokkenGlint.position.set(0.32, 0.06, 0.05);
  bokkenGlint.scale.set(0.95, 0.38, 1);
  heroBokken.add(bokkenGlint);

  // 倚靠在架侧的系带靛蓝布剑袋（LatheGeometry 束口布囊 + 红绳结 + 露出的竹刀柄）
  const bagGroup = new THREE.Group();
  bagGroup.position.set(0.76, 0.0, 0.06);
  bagGroup.rotation.z = 0.20;
  const bagGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.068, 0.04),
    new THREE.Vector2(0.078, 0.42),
    new THREE.Vector2(0.062, 0.86),
    new THREE.Vector2(0.042, 0.94),
    new THREE.Vector2(0.054, 1.02),
  ], 12));
  const bagMesh = new THREE.Mesh(bagGeo, indigoClothMat);
  bagMesh.castShadow = true;
  const tieCord = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.046, 0.011, 6, 14)), crimsonCordMat);
  tieCord.rotation.x = Math.PI * 0.5;
  tieCord.position.y = 0.92;
  const bagHilt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.019, 0.24, 8)), wrapIvoryMat);
  bagHilt.position.y = 1.08;
  bagGroup.add(bagMesh, tieCord, bagHilt);
  rackGroup.add(bagGroup);

  /* ==========================================================================
   * 【四】R5 定制招牌物 ②：木阶雪瓷茶盘小景 @ (2.65, 0.008, 2.42)
   * 缘侧矮漆几 + H.createTeaServiceSet + H.createDetailedBookstack + 坐垫
   * ========================================================================== */
  const verandaTeaGroup = new THREE.Group();
  verandaTeaGroup.name = 'jikan_veranda_tea_set';
  verandaTeaGroup.position.set(2.65, 0.008, 2.42);
  verandaTeaGroup.rotation.y = -0.18;
  group.add(verandaTeaGroup);

  verandaTeaGroup.add(H.createContactShadowDecal(tracker, { w: 1.44, d: 0.96, opacity: 0.44, shape: 'rect' }));

  // 雕花乌漆矮几（桌面高 y = 0.36m，绝不挡任何后景）
  const chabudaiTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.055, 0.68)), darkLacquerMat);
  chabudaiTop.position.y = 0.34;
  chabudaiTop.castShadow = true;
  chabudaiTop.receiveShadow = true;
  const chabudaiTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.012, 0.70)), brassMat);
  chabudaiTrim.position.y = 0.338;
  verandaTeaGroup.add(chabudaiTop, chabudaiTrim);

  [[-0.46, -0.25], [0.46, -0.25], [-0.46, 0.25], [0.46, 0.25]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.022, 0.32, 8)), darkLacquerMat);
    leg.position.set(lx, 0.16, lz);
    const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.028, 0.035, 8)), brassMat);
    foot.position.set(lx, 0.018, lz);
    verandaTeaGroup.add(leg, foot);
  });

  // 冰白描金雪瓷茶具与点心架（含热气袅袅动画）
  const verandaTeaService = H.createTeaServiceSet(tracker, {
    scale: 0.84,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  verandaTeaService.position.set(-0.04, 0.37, 0.0);
  verandaTeaService.rotation.y = 0.22;
  verandaTeaGroup.add(verandaTeaService);

  // 缘侧素雅靛边坐垫（置于矮几左侧）
  const seatGroup = new THREE.Group();
  seatGroup.position.set(1.82, 0.008, 2.34);
  const seatPad = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.38, 0.08, 16)), indigoClothMat);
  seatPad.position.y = 0.04;
  const seatBorder = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.37, 0.022, 6, 18)), wrapIvoryMat);
  seatBorder.rotation.x = Math.PI * 0.5;
  seatBorder.position.y = 0.04;
  seatGroup.add(seatPad, seatBorder, H.createContactShadowDecal(tracker, { w: 0.92, d: 0.92, opacity: 0.36 }));
  group.add(seatGroup);

  // 剑术心得笔记与澄岚旅记手札（置于矮几右侧木阶上）
  const swordNotesStack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.72,
    seed: 27,
    withShadow: true,
  });
  swordNotesStack.position.set(3.42, 0.008, 2.48);
  swordNotesStack.rotation.y = -0.32;
  group.add(swordNotesStack);

  /* ==========================================================================
   * 【五】R5 定制招牌物 ③：霁馆梅雪画框屏架 + 檐下草叶风铃与和纸短册
   * ========================================================================== */

  // 1. 廊间花梨镂空画框屏架 @ (4.75, 0, -4.78)（置于神龛右侧空位，通透不挡雪梅）
  const easelGroup = new THREE.Group();
  easelGroup.name = 'jikan_gallery_screen';
  easelGroup.position.set(4.75, 0, -4.78);
  easelGroup.rotation.y = -0.16;
  group.add(easelGroup);

  easelGroup.add(H.createContactShadowDecal(tracker, { w: 1.98, d: 0.86, opacity: 0.42, shape: 'rect' }));

  [-0.86, 0.86].forEach((px) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 2.18, 0.09)), walnutMat);
    post.position.set(px, 1.09, 0);
    post.castShadow = true;
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.10, 0.54)), walnutMat);
    foot.position.set(px, 0.05, 0);
    const ferrule = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.06, 0.11)), brassMat);
    ferrule.position.set(px, 2.18, 0);
    easelGroup.add(post, foot, ferrule);
  });
  [0.52, 2.08].forEach((by) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.86, 0.075, 0.08)), walnutMat);
    bar.position.set(0, by, 0);
    easelGroup.add(bar);
  });

  // 左主画：H.createOrnateFramePainting（北境雪峰油画 + 顶灯条，withPointLight: false）
  const jikanPainting = H.createOrnateFramePainting(tracker, {
    width: 1.12,
    height: 0.90,
    frameWidth: 0.082,
    subject: 'alpine',
    seed: 19,
    frameColor: 0xd8b15e,
    withLightBar: true,
    withPointLight: false,
    scale: 1.0,
  });
  jikanPainting.position.set(-0.24, 1.32, 0.04);
  easelGroup.add(jikanPainting);

  // 右副轴：自绘梅雪清咏立轴小笺
  const poemScrollTex = createPlumPoemScrollTex(THREE, tracker);
  const poemScrollMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.42, 0.86)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: poemScrollTex, roughness: 0.76, side: THREE.DoubleSide }))
  );
  poemScrollMesh.position.set(0.56, 1.32, 0.045);
  const scrollRodGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.48, 8));
  scrollRodGeo.rotateZ(Math.PI * 0.5);
  const rodTop = new THREE.Mesh(scrollRodGeo, darkLacquerMat);
  rodTop.position.set(0.56, 1.75, 0.045);
  const rodBot = new THREE.Mesh(scrollRodGeo, darkLacquerMat);
  rodBot.position.set(0.56, 0.89, 0.045);
  easelGroup.add(poemScrollMesh, rodTop, rodBot);

  // 2. 前廊檐下草叶风铃与和纸短册 @ (4.35, 3.88, 2.92)（紧邻缘侧茶盘，交互联动清响！）
  const verandaChimeRoot = new THREE.Group();
  verandaChimeRoot.position.set(4.35, 3.88, 2.92);
  group.add(verandaChimeRoot);

  const hangerPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 1.78, 8)), walnutMat);
  hangerPost.position.set(0, 0.89, 0);
  const hangerArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.055, 0.055)), walnutMat);
  hangerArm.position.set(-0.14, 0.02, 0);
  verandaChimeRoot.add(hangerPost, hangerArm);

  const verandaChimePivot = new THREE.Group();
  verandaChimePivot.position.set(-0.32, 0.0, 0);
  verandaChimeRoot.add(verandaChimePivot);

  const chimeCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.44, 6)), wrapIvoryMat);
  chimeCord.position.y = -0.22;
  const copperBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.16),
    new THREE.Vector2(0.036, 0.15),
    new THREE.Vector2(0.068, 0.10),
    new THREE.Vector2(0.095, 0.02),
    new THREE.Vector2(0.112, 0.0),
    new THREE.Vector2(0.104, 0.0),
    new THREE.Vector2(0.088, 0.025),
  ], 16));
  const copperBell = new THREE.Mesh(copperBellGeo, brassMat);
  copperBell.position.y = -0.58;
  verandaChimePivot.add(chimeCord, copperBell);

  // 5 片青翠琉璃弧形草叶吊坠
  const jadeLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6ee7b7,
    emissive: new THREE.Color(0x10b981),
    emissiveIntensity: 0.36,
    roughness: 0.14,
    metalness: 0.16,
    transparent: true,
    opacity: 0.88,
  }));
  const grassCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.03, -0.10, 0),
    new THREE.Vector3(0.015, -0.22, 0),
    new THREE.Vector3(-0.01, -0.30, 0),
  ]);
  const grassBladeGeo = tracker.geo(new THREE.TubeGeometry(grassCurve, 8, 0.015, 5, false));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const blade = new THREE.Mesh(grassBladeGeo, jadeLeafMat);
    blade.position.set(Math.cos(a) * 0.085, -0.58, Math.sin(a) * 0.085);
    blade.rotation.y = a;
    blade.scale.set(1.0, 1.0, 0.45);
    verandaChimePivot.add(blade);
  }

  // 垂挂和纸短册（「雪霁风清 澄岚安」）
  const tanzakuTex = createTanzakuStripTex(THREE, tracker);
  const tanzakuMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.16, 0.46)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: tanzakuTex, roughness: 0.72, side: THREE.DoubleSide }))
  );
  tanzakuMesh.position.y = -1.04;
  verandaChimePivot.add(tanzakuMesh);

  // 风铃清响同心声波光环（交互时扩散）
  const chimeWaveRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x6ee7b7,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const chimeWaveRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.14, 0.22, 24)), chimeWaveRingMat);
  chimeWaveRing.position.set(4.03, 3.22, 2.92);
  chimeWaveRing.visible = false;
  group.add(chimeWaveRing);

  /* ==========================================================================
   * 【六】R6 次级微细节与庭院禅韵（蹲踞石水钵、落雪庭石、霜花矮梅灌丛、地面散落）
   * ========================================================================== */

  // 1. 后院苔石蹲踞水钵（Tsukubai + 竹笕流水管，呼应 near.js 后院水镜）
  const tsukubai = new THREE.Group();
  tsukubai.position.set(-3.45, -0.22, -7.15);
  const basinGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.36, 0.16),
    new THREE.Vector2(0.34, 0.42),
    new THREE.Vector2(0.29, 0.46),
    new THREE.Vector2(0.22, 0.44),
    new THREE.Vector2(0.21, 0.34),
    new THREE.Vector2(0.002, 0.34),
  ], 14));
  const basinMesh = new THREE.Mesh(basinGeo, stoneMat);
  const basinWater = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.22, 14)),
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x7db5e8, roughness: 0.06, clearcoat: 1.0 }))
  );
  basinWater.rotation.x = -Math.PI * 0.5;
  basinWater.position.y = 0.40;
  const spoutPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.72, 8)), bambooMat);
  spoutPost.position.set(-0.34, 0.36, -0.10);
  const spoutPipe = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.42, 8)), bambooMat);
  spoutPipe.rotation.z = -1.25;
  spoutPipe.position.set(-0.18, 0.62, -0.05);
  const mossCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 8, 6)), mossMat);
  mossCap.scale.set(1.2, 0.42, 1.0);
  mossCap.position.set(0.24, 0.06, 0.20);
  tsukubai.add(
    basinMesh,
    basinWater,
    spoutPost,
    spoutPipe,
    mossCap,
    H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.42, y: 0.012 })
  );
  group.add(tsukubai);

  // 2. 落雪庭石组与苔石矮梅/霜花灌丛（H.createLayeredFoliageCluster bush/flowerbed）
  const rockGeo = tracker.geo(new THREE.DodecahedronGeometry(0.42, 1));
  const rockSnowGeo = tracker.geo(new THREE.SphereGeometry(0.36, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.48));
  const zenRockSpots = [
    { x: -7.55, y: -0.22, z: -7.15, sc: 1.05, style: 'frostBloom', seed: 41 },
    { x: -1.15, y: -0.22, z: -7.65, sc: 0.92, style: 'rose', seed: 42 },
    { x: 4.35, y: -0.22, z: -7.45, sc: 1.08, style: 'frostBloom', seed: 43 },
    { x: 9.65, y: -0.22, z: -7.35, sc: 0.96, style: 'rose', seed: 44 },
    { x: -4.25, y: -0.18, z: 4.48, sc: 0.82, style: 'frostBloom', seed: 45 },
    { x: 4.38, y: -0.18, z: 4.48, sc: 0.85, style: 'rose', seed: 46 },
  ];

  for (let i = 0; i < zenRockSpots.length; i++) {
    const rs = zenRockSpots[i];
    const rg = new THREE.Group();
    rg.position.set(rs.x, rs.y, rs.z);

    const boulderA = new THREE.Mesh(rockGeo, stoneMat);
    boulderA.scale.set(1.25 * rs.sc, 0.72 * rs.sc, 0.98 * rs.sc);
    boulderA.position.set(0, 0.24 * rs.sc, 0);
    boulderA.rotation.y = i * 1.1;

    const boulderB = new THREE.Mesh(rockGeo, stoneMat);
    boulderB.scale.set(0.76 * rs.sc, 0.50 * rs.sc, 0.68 * rs.sc);
    boulderB.position.set(0.46 * rs.sc, 0.16 * rs.sc, 0.22 * rs.sc);

    const snowCap = new THREE.Mesh(rockSnowGeo, snowDustMat);
    snowCap.scale.set(1.22 * rs.sc, 0.46 * rs.sc, 0.95 * rs.sc);
    snowCap.position.set(0, 0.42 * rs.sc, 0);

    const shrub = H.createLayeredFoliageCluster(tracker, {
      variant: i % 2 === 0 ? 'bush' : 'flowerbed',
      style: rs.style,
      width: 1.18 * rs.sc,
      height: 0.78 * rs.sc,
      depth: 0.96 * rs.sc,
      layers: 6,
      swayAmp: 0.042,
      seed: rs.seed,
      withShadow: false,
    });
    shrub.position.set(-0.34 * rs.sc, 0.02, -0.18 * rs.sc);
    foliageItems.push(shrub);

    rg.add(
      boulderA,
      boulderB,
      snowCap,
      shrub,
      H.createContactShadowDecal(tracker, { w: 1.65 * rs.sc, d: 1.35 * rs.sc, opacity: 0.38, y: 0.012 })
    );
    group.add(rg);
  }

  // 3. 庭院石径与廊沿自然散落物（H.createGroundScatterCluster：snow/petals/stones/moss）
  const scatterSpecs = [
    // 檐下积雪堆
    { x: -8.6, y: -0.18, z: 4.30, opts: { type: 'snow', count: 16, width: 6.2, depth: 0.95, scale: 0.86, seed: 101 } },
    { x: 8.6, y: -0.18, z: 4.30, opts: { type: 'snow', count: 16, width: 6.2, depth: 0.95, scale: 0.86, seed: 102 } },
    { x: 0.0, y: -0.22, z: -6.28, opts: { type: 'snow', count: 22, width: 16.0, depth: 0.90, scale: 0.82, seed: 103 } },
    // 寒梅落瓣（前廊茶盘/木架周边与后廊边缘）
    { x: 2.45, y: 0.012, z: 2.95, opts: { type: 'petals', count: 18, radius: 1.55, scale: 0.95, seed: 201 } },
    { x: -2.95, y: 0.012, z: 2.95, opts: { type: 'petals', count: 18, radius: 1.55, scale: 0.95, seed: 202 } },
    { x: -4.8, y: 0.010, z: -4.65, opts: { type: 'petals', count: 20, width: 4.8, depth: 1.25, scale: 0.92, seed: 203 } },
    { x: 5.2, y: 0.010, z: -4.55, opts: { type: 'petals', count: 20, width: 4.8, depth: 1.25, scale: 0.92, seed: 204 } },
    // 庭院砾石边
    { x: 0.0, y: -0.18, z: 4.62, opts: { type: 'stones', count: 28, width: 14.5, depth: 0.85, scale: 0.78, color: 0x7c8a9e, seed: 301 } },
    { x: -5.5, y: -0.22, z: -6.55, opts: { type: 'stones', count: 22, width: 8.5, depth: 0.75, scale: 0.76, color: 0x758399, seed: 302 } },
    { x: 5.5, y: -0.22, z: -6.55, opts: { type: 'stones', count: 22, width: 8.5, depth: 0.75, scale: 0.76, color: 0x758399, seed: 303 } },
    // 湿润青苔斑（蹲踞水钵与灯柱石阶边）
    { x: -3.35, y: -0.22, z: -7.15, opts: { type: 'moss', count: 14, radius: 1.25, scale: 0.88, seed: 401 } },
    { x: -5.05, y: -0.18, z: 4.40, opts: { type: 'moss', count: 12, radius: 1.10, scale: 0.82, seed: 402 } },
    { x: 4.45, y: -0.18, z: 4.45, opts: { type: 'moss', count: 12, radius: 1.10, scale: 0.82, seed: 403 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, sc.y, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  /* ==========================================================================
   * 【七】R8 原著澄岚霁馆克制轻小说风 [E] 微交互（2 处，间距均 >= 2.97m，落在 walkBounds 内）
   *   1. jikan_ashwood_bokken_rack @ (-3.05, 1.50) r=1.75
   *   2. jikan_veranda_tea_chime   @ ( 2.55, 1.55) r=1.75
   * ========================================================================== */
  const fxState = {
    bokkenTime: -1,
    bokkenIdx: 0,
    teaTime: -1,
    teaIdx: 0,
    chimeBoost: 0,
  };

  const bokkenLines = [
    '第三排从左数第四把，正是霁岚指给我的位置。指腹抚过白蜡木剑柄上微旧的麻绳，老霁那句「虎口不用握那么紧，剑是活的」又顺着凉意浮上心头。',
    '试着平举挥出一记轻劈，比魔杖沉几分，却意外衬手。第一次摸剑时笨得让老霁只「嗯」了一声，如今风声倒算干净了些。',
    '木架旁倚着靛蓝布剑袋，红绳系得整整齐齐。霁馆空了这么多排架子，老霁却还是每天把每一把木刀都擦得没有一点浮灰。',
    '剑格处沾着一星院里飘进来的寒梅碎瓣。在这里练完剑不用赶着去交功课，也不必向谁交代去向——这样的清闲，大概就是我一直在找的日子。',
  ];

  const verandaTeaLines = [
    '在缘侧坐下，端起冰白描金的雪瓷茶杯抿了一口。温度刚好。比起老霁那口号称「三代锅气传承」的铁锅，泡茶和清晨的米粥倒是温和得多。',
    '檐下的草叶风铃被雪风拨动，青翠琉璃撞出细碎清音。院角那棵修剪得一丝不苟的梅树安静落着雪——难怪昨夜老霁会提着灯笼在树下站了那么久。',
    '漆几旁的摊开手札上还夹着铜书签，页角潦草记着今天在公会领的铜级铭牌编号，以及霁岚教的握剑步距。……风再吹下去，纸页就要卷边了。',
    '热茶白气在微凉的暮雪里慢慢散开，远处竹影与飞檐都柔成淡青色。不赶时间。先把这一盏茶喝完，再决定明天去不去北林吧。',
  ];

  function addMarker(x, z, color) {
    const fm = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    fm.group.position.set(x, 0.01, z);
    group.add(fm.group);
    interactMarkers.push(fm);
  }
  addMarker(-3.05, 1.50, 0x93c5fd);
  addMarker(2.55, 1.55, 0xfde68a);

  const interactables = [
    {
      id: 'jikan_ashwood_bokken_rack',
      label: '试挥胡桃木剑架上的白蜡练剑',
      prompt: '按 [E] 试挥白蜡练剑 · 轻抚胡桃木架上的剑柄缠绳',
      x: -3.05,
      z: 1.50,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.bokkenTime = 0;
        playSfx('wood');
        scheduleEvent(0.28, () => playSfx('wind'));
        triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.2, x: -3.05, y: 1.35, z: 2.35 });

        const msg = bokkenLines[fxState.bokkenIdx % bokkenLines.length];
        fxState.bokkenIdx++;
        notify(msg, 4600);
      },
    },
    {
      id: 'jikan_veranda_tea_chime',
      label: '缘侧雪瓷品茶与听草叶风铃',
      prompt: '按 [E] 坐上缘侧木阶品茶 · 听檐下草叶风铃轻响',
      x: 2.55,
      z: 1.55,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.teaTime = 0;
        fxState.chimeBoost = 1.0;
        playSfx('chime');
        scheduleEvent(0.32, () => playSfx('water'));
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.0, x: 2.65, y: 1.15, z: 2.35 });

        const msg = verandaTeaLines[fxState.teaIdx % verandaTeaLines.length];
        fxState.teaIdx++;
        notify(msg, 4600);
      },
    },
  ];

  /* ==========================================================================
   * 【八】零每帧 GC 动态帧循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  let teaSteamClock = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.28;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;

    // 1. 安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 多层柔和地炉暖焰 + 火星 + 烛焰呼吸（自动同步 jikan.js 地炉拨旺状态）
    const hearthBoost = trackedHearthLight
      ? THREE.MathUtils.clamp(trackedHearthLight.intensity / 3.8, 0.85, 2.15)
      : 1.0;
    flameShaderMat.uniforms.uTime.value = elapsed;
    flameShaderMat.uniforms.uBoost.value = hearthBoost;

    const coreFlicker = 0.90 + 0.14 * Math.sin(elapsed * 10.4) + 0.06 * Math.cos(elapsed * 17.8);
    hearthCore.scale.set(
      0.94 + 0.10 * Math.sin(elapsed * 8.2),
      coreFlicker * (0.88 + (hearthBoost - 1.0) * 0.45),
      0.94 + 0.10 * Math.cos(elapsed * 7.6)
    );
    hearthHaloMat.opacity = Math.min(0.82, (0.42 + dusk * 0.12 + night * 0.16) * coreFlicker * Math.min(1.45, hearthBoost));

    const ePosAttr = emberGeo.attributes.position;
    const eArr = ePosAttr.array;
    for (let i = 0; i < emberCount; i++) {
      const cyc = (elapsed * (0.36 * hearthBoost) + emberPhase[i]) % 1.0;
      const ang = emberPhase[i] * Math.PI * 6 + elapsed * 1.4;
      const rad = 0.08 + cyc * 0.24;
      eArr[i * 3] = Math.cos(ang) * rad;
      eArr[i * 3 + 1] = 0.18 + cyc * 1.25;
      eArr[i * 3 + 2] = Math.sin(ang) * rad;
    }
    ePosAttr.needsUpdate = true;

    for (let i = 0; i < smallCandleFlames.length; i++) {
      const cf = smallCandleFlames[i];
      const f = 0.90 + 0.16 * Math.sin(elapsed * 11.2 + cf.phase);
      cf.drop.scale.set(cf.baseSc * 0.95, cf.baseSc * f, cf.baseSc * 0.95);
      cf.haloMat.opacity = Math.min(0.75, (0.36 + dusk * 0.16 + night * 0.22) * f);
    }

    // 3. 3 盏庭院精雕暖灯柱（withLight: false）与地面暖光碟片
    const nightWarm = 0.34 + dusk * 0.66 + night * 0.98;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      cl.post.update(elapsed, safeEnv);
      const breath = 0.90 + 0.10 * Math.sin(elapsed * 4.4 + cl.phase);
      cl.poolMat.opacity = Math.min(0.56, (0.12 + nightWarm * 0.18) * breath);
    }

    // 4. 白蜡练剑交互试挥演出
    if (fxState.bokkenTime >= 0) {
      fxState.bokkenTime += safeDt;
      const t = fxState.bokkenTime;
      if (t < 2.2) {
        const arc = Math.sin((t / 2.2) * Math.PI);
        heroBokken.position.set(-0.08 + arc * 0.16, 0.97 + arc * 0.36, 0.02 + arc * 0.26);
        heroBokken.rotation.set(arc * 0.28, arc * 0.55, arc * 0.62);
        bokkenGlintMat.opacity = arc * (0.72 + 0.24 * Math.sin(elapsed * 16.0));
      } else {
        heroBokken.position.set(-0.08, 0.97, 0.02);
        heroBokken.rotation.set(0, 0, 0);
        bokkenGlintMat.opacity = 0;
        fxState.bokkenTime = -1;
      }
    }

    // 5. 缘侧雪瓷茶具热气、手札铜书签、画框灯条与檐下草叶风铃摇曳
    let teaBoost = 0;
    if (fxState.teaTime >= 0) {
      fxState.teaTime += safeDt;
      if (fxState.teaTime < 3.6) {
        teaBoost = Math.sin((fxState.teaTime / 3.6) * Math.PI);
        chimeWaveRing.visible = true;
        const p = (fxState.teaTime % 1.2) / 1.2;
        chimeWaveRing.scale.setScalar(1.0 + p * 4.5);
        chimeWaveRingMat.opacity = Math.sin(p * Math.PI) * 0.62 * teaBoost;
      } else {
        chimeWaveRing.visible = false;
        chimeWaveRingMat.opacity = 0;
        fxState.teaTime = -1;
      }
    }

    teaSteamClock += safeDt * (1.0 + teaBoost * 1.15);
    verandaTeaService.update(teaSteamClock);
    swordNotesStack.update(elapsed);
    jikanPainting.update(elapsed, safeEnv);

    fxState.chimeBoost = Math.max(0, fxState.chimeBoost - safeDt * 0.42);
    const chimeAmp = 0.045 + wind * 0.14 + fxState.chimeBoost * 0.32;
    verandaChimePivot.rotation.z = Math.sin(elapsed * (2.4 + fxState.chimeBoost * 3.2)) * chimeAmp;
    verandaChimePivot.rotation.x = Math.cos(elapsed * 1.9) * chimeAmp * 0.45;
    jadeLeafMat.emissiveIntensity = 0.32 + fxState.chimeBoost * 0.85;

    // 6. 寒梅花冠、霜花矮梅灌丛、地面散落微细节与交互地标更新
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, safeEnv);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    carvedLanterns.length = 0;
    smallCandleFlames.length = 0;
    flameTongues.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    interactables,
    update,
    dispose,
    stats: {
      replacedFlameCones,
      replacedPlumPuffs,
      carvedLanternCount: carvedLanterns.length,
    },
  };
}

return { "enhanceProps": enhanceProps };
  })()
};
})(window);
