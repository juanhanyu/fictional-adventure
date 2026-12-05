/**
 * cafeteria.js
 * 《转生千金～到了异世界就要悠闲地生活》 · 圣阿斯拉魔法大学核心场景 #5
 * 圣阿斯拉 · 学院长厅食堂 · 布丁圣地与巴依异国香料锅
 *
 * 严格遵循五阶段只增不减打磨工艺：
 *   【阶段 1：精制】 -> 【阶段 2：再精细化】 -> 【阶段 3：高质量化】 -> 【阶段 4：创意化】 -> 【阶段 5：检查】
 */

export const SCENE_META = {
  id: 'cafeteria',
  isInterior: true,
  defaultTime: 'dusk',
  defaultWeather: 'clear',
  leafType: 'petal',
  walkBounds: { minX: -20, maxX: 20, minZ: -2.6, maxZ: 2.8 },
  camera: { height: 5.0, dist: 15.2, fov: 36, lookY: 2.3, minX: -14, maxX: 14 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['布丁圣地·黄金焦糖布丁塔', '第一锅巴依异国咖喱·香料热雾'],
};

export function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'scene_cafeteria';

  // 安全工具：克隆共享纹理并定制 repeat，严禁篡改 worldTex 全局缓存
  function cloneTexRepeat(orig, rx, ry) {
    if (!orig) return null;
    const t = orig.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    tracker.tex(t);
    return t;
  }

  // 安全工具：创建 CanvasTexture 并统一配置 sRGB 与 tracker 追踪
  function makeCanvasTexture(w, h, drawFn, { repeat = false } = {}) {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const c2d = canvas.getContext('2d');
    if (c2d && typeof drawFn === 'function') {
      drawFn(c2d, w, h);
    }
    const tex = new THREE.CanvasTexture(canvas);
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    if ('SRGBColorSpace' in THREE) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    tracker.tex(tex);
    return tex;
  }

  // 安全可选链挂接 PBR 法线/粗糙度/凹凸通道（绝不篡改 worldTex 缓存，零 NaN）
  function buildPbrChannels(kind, rx = 1, ry = 1, { normalScale = 0.65, bumpScale = 0.024 } = {}) {
    const out = {};
    const nSrc = worldTex?.normals?.[kind];
    const bSrc = worldTex?.bumps?.[kind];
    const rSrc = worldTex?.roughness?.[kind];
    if (nSrc) {
      const nt = cloneTexRepeat(nSrc, rx, ry);
      if (nt) {
        out.normalMap = nt;
        out.normalScale = new THREE.Vector2(normalScale, normalScale);
      }
    } else if (bSrc) {
      const bt = cloneTexRepeat(bSrc, rx, ry);
      if (bt) {
        out.bumpMap = bt;
        out.bumpScale = bumpScale;
      }
    }
    if (rSrc) {
      const rt = cloneTexRepeat(rSrc, rx, ry);
      if (rt) out.roughnessMap = rt;
    }
    return out;
  }

  // 共享复用几何体与基础材质池（全套安全可选链 PBR 通道，兼顾极致细节与高帧率）
  const warmWoodTex = cloneTexRepeat(worldTex?.woodPlanks?.('warm')?.map, 14, 6);
  const darkWoodTex = cloneTexRepeat(worldTex?.woodPlanks?.('dark')?.map, 4, 2);
  const warmStoneWalkTex = cloneTexRepeat(worldTex?.stoneWall?.('warm'), 16, 2.2);
  const backStoneWallTex = cloneTexRepeat(worldTex?.stoneWall?.('warm'), 10, 3.6);
  const porcelainWallTex = cloneTexRepeat(worldTex?.stoneWall?.('porcelain'), 6, 3.0);
  const royalCarpetTex = cloneTexRepeat(worldTex?.royalCarpet?.('#7f1d28', '#f0c975'), 1.5, 2.5);
  const hearthCarpetTex = cloneTexRepeat(worldTex?.royalCarpet?.('#8c232c', '#f5d07a'), 2.0, 1.4);

  const oakFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(warmWoodTex ? { map: warmWoodTex } : {}),
    ...buildPbrChannels('walnut', 14, 6, { normalScale: 0.58 }),
    color: 0xf4dec4,
    roughness: 0.58,
    metalness: 0.06,
  }));
  const stoneWalkMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(warmStoneWalkTex ? { map: warmStoneWalkTex } : {}),
    ...buildPbrChannels('ashlar', 16, 2.2, { normalScale: 0.62 }),
    color: 0xf5eadb,
    roughness: 0.62,
    metalness: 0.05,
  }));
  const wallStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(backStoneWallTex ? { map: backStoneWallTex } : {}),
    ...buildPbrChannels('ashlar', 10, 3.6, { normalScale: 0.72 }),
    color: 0xe9ddcc,
    roughness: 0.78,
    metalness: 0.04,
  }));
  const porcelainStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(porcelainWallTex ? { map: porcelainWallTex } : {}),
    ...buildPbrChannels('ashlar', 4, 3, { normalScale: 0.64 }),
    color: 0xf1f5fa,
    roughness: 0.52,
    metalness: 0.06,
  }));
  const darkOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(darkWoodTex ? { map: darkWoodTex } : {}),
    ...buildPbrChannels('walnut', 3, 2, { normalScale: 0.68 }),
    color: 0x6b472d,
    roughness: 0.64,
    metalness: 0.06,
  }));
  const honeyOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(warmWoodTex ? { map: cloneTexRepeat(worldTex?.woodPlanks?.('warm')?.map, 3, 2) } : {}),
    ...buildPbrChannels('walnut', 3, 2, { normalScale: 0.55 }),
    color: 0x9b6840,
    roughness: 0.52,
    metalness: 0.05,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('iron', 2, 2, { normalScale: 0.28 }),
    color: 0xd9ad55,
    roughness: 0.26,
    metalness: 0.86,
  }));
  const copperMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('iron', 2, 2, { normalScale: 0.34 }),
    color: 0xc86d3b,
    roughness: 0.3,
    metalness: 0.82,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('iron', 2, 2, { normalScale: 0.55 }),
    color: 0x262a34,
    roughness: 0.45,
    metalness: 0.78,
  }));
  const porcelainWhiteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfaf7f2,
    roughness: 0.2,
    metalness: 0.04,
  }));
  const silverMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('iron', 2, 2, { normalScale: 0.22 }),
    color: 0xe6edf6,
    roughness: 0.2,
    metalness: 0.9,
  }));
  const marbleCreamMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...buildPbrChannels('marble', 3, 2, { normalScale: 0.42 }),
    color: 0xf6f1e9,
    roughness: 0.26,
    metalness: 0.05,
  }));

  // =========================================================================
  // 【阶段 1：精制】空间比例、三层景深骨架、哥特大食堂架构、地面与 4 大出口地标
  // =========================================================================

  // 1.1 主地面：温暖橡木宽地板 + 浅米暖石拼砖中央过道 + 鎏金黄铜收边
  const mainFloor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(48, 16.5)), oakFloorMat);
  mainFloor.rotation.x = -Math.PI * 0.5;
  mainFloor.position.set(0, 0, 1.2);
  mainFloor.receiveShadow = true;
  group.add(mainFloor);

  const centralPromenade = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(42, 3.2)), stoneWalkMat);
  centralPromenade.rotation.x = -Math.PI * 0.5;
  centralPromenade.position.set(0, 0.008, 0.05);
  centralPromenade.receiveShadow = true;
  group.add(centralPromenade);

  // 过道两侧镶嵌胡桃木与黄铜细收边条
  const trimStripGeo = tracker.geo(new THREE.BoxGeometry(42, 0.022, 0.14));
  const brassTrimGeo = tracker.geo(new THREE.BoxGeometry(42, 0.026, 0.04));
  [-1.58, 1.68].forEach((tz) => {
    const woodTrim = new THREE.Mesh(trimStripGeo, darkOakMat);
    woodTrim.position.set(0, 0.01, tz);
    const goldLine = new THREE.Mesh(brassTrimGeo, brassMat);
    goldLine.position.set(0, 0.012, tz + (tz < 0 ? 0.09 : -0.09));
    group.add(woodTrim, goldLine);
  });

  // 图书馆北侧连廊红金织锦迎宾地毯 + 壁炉前暖绒长毯
  const libRunnerMat = tracker.mat(new THREE.MeshStandardMaterial({ map: royalCarpetTex, roughness: 0.86 }));
  const libRunner = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.6, 3.4)), libRunnerMat);
  libRunner.rotation.x = -Math.PI * 0.5;
  libRunner.position.set(-9.5, 0.014, -3.1);
  libRunner.receiveShadow = true;
  group.add(libRunner);

  const hearthRugMat = tracker.mat(new THREE.MeshStandardMaterial({ map: hearthCarpetTex, roughness: 0.88 }));
  const hearthRug = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.2, 2.2)), hearthRugMat);
  hearthRug.rotation.x = -Math.PI * 0.5;
  hearthRug.position.set(13.8, 0.015, -1.75);
  hearthRug.receiveShadow = true;
  group.add(hearthRug);

  // 1.2 哥特大食堂后壁、左右侧壁与挑高木石尖拱穹顶（霍格沃茨长厅骨架）
  const backWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(46, 13.0, 0.7)), wallStoneMat);
  backWall.position.set(0, 6.5, -5.8);
  backWall.receiveShadow = true;
  group.add(backWall);

  // 后壁深橡木护墙板 + 3D 立体镶框雕花线脚（Oxford Christ Church 大厅护墙工艺）
  const wainscot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(44.5, 2.68, 0.22)), darkOakMat);
  wainscot.position.set(0, 1.34, -5.36);
  const wainscotBaseboard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(44.6, 0.24, 0.30)), darkOakMat);
  wainscotBaseboard.position.set(0, 0.12, -5.32);
  const dadoRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(44.8, 0.16, 0.36)), honeyOakMat);
  dadoRail.position.set(0, 2.72, -5.29);
  const dadoGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(44.6, 0.045, 0.38)), brassMat);
  dadoGoldFillet.position.set(0, 2.81, -5.28);
  const corniceTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(45.2, 0.38, 0.56)), porcelainStoneMat);
  corniceTop.position.set(0, 9.62, -5.22);
  const corniceGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(45.0, 0.06, 0.48)), brassMat);
  corniceGoldLine.position.set(0, 9.40, -5.18);
  group.add(wainscot, wainscotBaseboard, dadoRail, dadoGoldFillet, corniceTop, corniceGoldLine);

  // 3D 立体护墙板镶框模块（外框竖梃 + 上下横枨 + 内凹哥特尖拱花框 + 四角黄铜铆钉，避开图书馆门 [-11.9,-7.1] 与壁炉 [12.0,15.6]）
  const wFrameW = 1.56;
  const wFrameH = 1.98;
  const wStileGeo = tracker.geo(new THREE.BoxGeometry(0.11, wFrameH, 0.09));
  const wRailGeo = tracker.geo(new THREE.BoxGeometry(wFrameW, 0.11, 0.09));
  const wInnerVGeo = tracker.geo(new THREE.BoxGeometry(0.055, wFrameH - 0.32, 0.07));
  const wInnerHGeo = tracker.geo(new THREE.BoxGeometry(wFrameW - 0.28, 0.055, 0.07));
  const wStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));
  const wArchCurveL = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-0.56, 0, 0),
    new THREE.Vector3(-0.56, 0.24, 0),
    new THREE.Vector3(-0.24, 0.40, 0),
    new THREE.Vector3(0, 0.44, 0)
  );
  const wArchCurveR = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0.56, 0, 0),
    new THREE.Vector3(0.56, 0.24, 0),
    new THREE.Vector3(0.24, 0.40, 0),
    new THREE.Vector3(0, 0.44, 0)
  );
  const wArchLGeo = tracker.geo(new THREE.TubeGeometry(wArchCurveL, 10, 0.024, 6, false));
  const wArchRGeo = tracker.geo(new THREE.TubeGeometry(wArchCurveR, 10, 0.024, 6, false));

  function buildWainscotBay(x, z, rotY = 0) {
    const wg = new THREE.Group();
    wg.position.set(x, 1.44, z);
    wg.rotation.y = rotY;
    const sL = new THREE.Mesh(wStileGeo, honeyOakMat);
    sL.position.x = -wFrameW * 0.5 + 0.055;
    const sR = new THREE.Mesh(wStileGeo, honeyOakMat);
    sR.position.x = wFrameW * 0.5 - 0.055;
    const rT = new THREE.Mesh(wRailGeo, honeyOakMat);
    rT.position.y = wFrameH * 0.5 - 0.055;
    const rB = new THREE.Mesh(wRailGeo, honeyOakMat);
    rB.position.y = -wFrameH * 0.5 + 0.055;
    const iL = new THREE.Mesh(wInnerVGeo, darkOakMat);
    iL.position.set(-wFrameW * 0.5 + 0.18, 0, 0.025);
    const iR = new THREE.Mesh(wInnerVGeo, darkOakMat);
    iR.position.set(wFrameW * 0.5 - 0.18, 0, 0.025);
    const iT = new THREE.Mesh(wInnerHGeo, darkOakMat);
    iT.position.set(0, wFrameH * 0.5 - 0.18, 0.025);
    const iB = new THREE.Mesh(wInnerHGeo, darkOakMat);
    iB.position.set(0, -wFrameH * 0.5 + 0.18, 0.025);
    const aL = new THREE.Mesh(wArchLGeo, honeyOakMat);
    aL.position.set(0, 0.30, 0.038);
    const aR = new THREE.Mesh(wArchRGeo, honeyOakMat);
    aR.position.set(0, 0.30, 0.038);
    const stud = new THREE.Mesh(wStudGeo, brassMat);
    stud.position.set(0, 0.74, 0.06);
    wg.add(sL, sR, rT, rB, iL, iR, iT, iB, aL, aR, stud);
    group.add(wg);
  }

  const backWainscotXs = [-20.1, -17.3, -15.4, -13.5, -5.6, -3.7, -1.8, 0.1, 2.0, 3.9, 5.8, 7.7, 9.6, 17.2, 19.8];
  backWainscotXs.forEach((wx) => buildWainscotBay(wx, -5.24, 0));

  // 左右两侧石墙 + 侧墙橡木护墙板与立体镶框
  const sideWallGeo = tracker.geo(new THREE.BoxGeometry(0.8, 13.0, 15.0));
  const westWall = new THREE.Mesh(sideWallGeo, wallStoneMat);
  westWall.position.set(-21.6, 6.5, 1.2);
  const eastWall = new THREE.Mesh(sideWallGeo, wallStoneMat);
  eastWall.position.set(21.6, 6.5, 1.2);
  group.add(westWall, eastWall);

  const sideWainscotGeo = tracker.geo(new THREE.BoxGeometry(0.18, 2.68, 14.4));
  const sideDadoGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.16, 14.6));
  [-1, 1].forEach((sSign) => {
    const sw = new THREE.Mesh(sideWainscotGeo, darkOakMat);
    sw.position.set(sSign * 21.14, 1.34, 1.2);
    const sd = new THREE.Mesh(sideDadoGeo, honeyOakMat);
    sd.position.set(sSign * 21.08, 2.72, 1.2);
    group.add(sw, sd);
    // 避开西侧双门(z=0.85, -1.6)与东侧大门(z=0.4)，在前后段布设侧墙立体镶框
    [-4.1, 3.6, 5.4].forEach((sz) => {
      buildWainscotBay(sSign * 21.03, sz, sSign > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
    });
  });

  // 挑高木石穹顶天棚（深色哥特双坡木屋顶 + 纵檩与拱肋托衬）
  const roofSlopeMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(darkWoodTex ? { map: darkWoodTex } : {}),
    ...buildPbrChannels('walnut', 12, 4, { normalScale: 0.62 }),
    color: 0x3b261a,
    roughness: 0.80,
  }));
  const roofBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(46, 10.6)), roofSlopeMat);
  roofBack.position.set(0, 11.48, -1.9);
  roofBack.rotation.x = Math.PI * 0.34;
  const roofFront = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(46, 10.6)), roofSlopeMat);
  roofFront.position.set(0, 11.48, 5.1);
  roofFront.rotation.x = Math.PI * 0.66;
  group.add(roofBack, roofFront);

  // =========================================================================
  // 宏伟哥特壁柱 + 牛津基督教堂学院 / 霍格沃茨级「橡木锤梁屋架 (Hammerbeam Timber Trusses)」
  // =========================================================================
  const pilasterX = [-19.0, -11.4, -3.8, 3.8, 11.4, 19.0];

  // 高窗侧墙哥特复合壁柱几何体（Lathe 八角柱础 + 主柱 + 左右附柱 + 中段石环 + 雕刻柱头 + 承重石牛腿）
  const pilBaseLatheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.62, 0.0),
    new THREE.Vector2(0.62, 0.18),
    new THREE.Vector2(0.54, 0.28),
    new THREE.Vector2(0.48, 0.42),
    new THREE.Vector2(0.51, 0.49),
    new THREE.Vector2(0.41, 0.60),
  ], 8));
  pilBaseLatheGeo.rotateY(Math.PI / 8);

  const pilCapLatheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.38, 0.0),
    new THREE.Vector2(0.45, 0.10),
    new THREE.Vector2(0.56, 0.28),
    new THREE.Vector2(0.64, 0.40),
    new THREE.Vector2(0.64, 0.50),
    new THREE.Vector2(0.52, 0.52),
  ], 8));
  pilCapLatheGeo.rotateY(Math.PI / 8);

  const pilasterShaftGeo = tracker.geo(new THREE.BoxGeometry(0.66, 8.95, 0.62));
  const pilColonnetteGeo = tracker.geo(new THREE.CylinderGeometry(0.105, 0.115, 8.85, 8));
  const pilAnnuletGeo = tracker.geo(new THREE.BoxGeometry(0.92, 0.14, 0.78));
  const corbelStoneGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.22, 0.18),
    new THREE.Vector2(0.34, 0.42),
    new THREE.Vector2(0.46, 0.62),
    new THREE.Vector2(0.48, 0.74),
  ], 8));

  // 锤梁屋架共享木构几何体（严格在 Z 轴跨越 -5.05 ~ +5.85，中心屋脊 z = 0.40）
  const zBackW = -5.05;
  const zFrontW = 5.85;
  const zRidge = 0.40;
  const wallPostGeo = tracker.geo(new THREE.BoxGeometry(0.32, 2.75, 0.34));
  const hammerBeamGeo = tracker.geo(new THREE.BoxGeometry(0.34, 0.42, 3.05));
  const hammerPostGeo = tracker.geo(new THREE.BoxGeometry(0.30, 1.88, 0.30));
  const collarBeamGeo = tracker.geo(new THREE.BoxGeometry(0.34, 0.40, 5.75));
  const kingPostGeo = tracker.geo(new THREE.BoxGeometry(0.28, 1.65, 0.28));
  const queenStrutGeo = tracker.geo(new THREE.BoxGeometry(0.20, 1.55, 0.20));
  const principalRafterGeo = tracker.geo(new THREE.BoxGeometry(0.34, 0.42, 6.45));
  const spandrelMullionGeo = tracker.geo(new THREE.BoxGeometry(0.11, 1.22, 0.11));
  const hammerFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.03, 0.0),
    new THREE.Vector2(0.14, 0.14),
    new THREE.Vector2(0.19, 0.30),
    new THREE.Vector2(0.16, 0.48),
    new THREE.Vector2(0.24, 0.56),
  ], 8));
  const strapBandGeo = tracker.geo(new THREE.BoxGeometry(0.39, 0.48, 0.22));

  // 下部弧形木托撑（墙柱 -> 悬挑锤梁底部，CubicBezierCurve3 TubeGeometry）
  const lowerBraceBGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 7.18, zBackW + 0.16),
    new THREE.Vector3(0, 8.28, zBackW + 0.42),
    new THREE.Vector3(0, 9.18, zBackW + 1.55),
    new THREE.Vector3(0, 9.38, -2.28)
  ), 16, 0.145, 7, false));
  const lowerBraceFGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 7.18, zFrontW - 0.16),
    new THREE.Vector3(0, 8.28, zFrontW - 0.42),
    new THREE.Vector3(0, 9.18, zFrontW - 1.55),
    new THREE.Vector3(0, 9.38, 3.08)
  ), 16, 0.145, 7, false));

  // 中央巨型尖拱弧形木托撑（双侧锤梁内端 -> 高位横拉梁中央垂莲结）
  const centralArchBGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 9.52, -2.28),
    new THREE.Vector3(0, 10.42, -2.02),
    new THREE.Vector3(0, 10.98, -0.78),
    new THREE.Vector3(0, 11.06, zRidge)
  ), 16, 0.155, 8, false));
  const centralArchFGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 9.52, 3.08),
    new THREE.Vector3(0, 10.42, 2.82),
    new THREE.Vector3(0, 10.98, 1.58),
    new THREE.Vector3(0, 11.06, zRidge)
  ), 16, 0.155, 8, false));

  // 纵向弧形风撑（沿 X 轴连接屋架与纵檩）
  const windBraceLGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 9.58, 0),
    new THREE.Vector3(-0.45, 10.32, 0),
    new THREE.Vector3(-1.35, 10.74, 0),
    new THREE.Vector3(-2.35, 10.82, 0)
  ), 12, 0.095, 6, false));
  const windBraceRGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 9.58, 0),
    new THREE.Vector3(0.45, 10.32, 0),
    new THREE.Vector3(1.35, 10.74, 0),
    new THREE.Vector3(2.35, 10.82, 0)
  ), 12, 0.095, 6, false));

  pilasterX.forEach((px, pIdx) => {
    // A. 后壁高窗间哥特复合石壁柱
    const pBase = new THREE.Mesh(pilBaseLatheGeo, porcelainStoneMat);
    pBase.position.set(px, 0.0, -5.18);
    const shaft = new THREE.Mesh(pilasterShaftGeo, porcelainStoneMat);
    shaft.position.set(px, 4.98, -5.22);
    const colL = new THREE.Mesh(pilColonnetteGeo, porcelainStoneMat);
    colL.position.set(px - 0.36, 4.98, -5.00);
    const colR = new THREE.Mesh(pilColonnetteGeo, porcelainStoneMat);
    colR.position.set(px + 0.36, 4.98, -5.00);
    const colMid = new THREE.Mesh(pilColonnetteGeo, porcelainStoneMat);
    colMid.position.set(px, 4.98, -4.88);
    const ann1 = new THREE.Mesh(pilAnnuletGeo, porcelainStoneMat);
    ann1.position.set(px, 2.74, -5.12);
    const ann2 = new THREE.Mesh(pilAnnuletGeo, porcelainStoneMat);
    ann2.position.set(px, 6.25, -5.12);
    const pCap = new THREE.Mesh(pilCapLatheGeo, porcelainStoneMat);
    pCap.position.set(px, 9.25, -5.14);
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.10, 0.84)), brassMat);
    goldBand.position.set(px, 9.22, -5.16);
    // 托起锤梁墙柱的雕刻石牛腿
    const corbel = new THREE.Mesh(corbelStoneGeo, porcelainStoneMat);
    corbel.position.set(px, 6.42, -4.88);
    group.add(pBase, shaft, colL, colR, colMid, ann1, ann2, pCap, goldBand, corbel);

    // B. 宏伟哥特橡木锤梁屋架（Hammerbeam Timber Truss）
    const truss = new THREE.Group();
    truss.position.x = px;

    // 贴墙木立柱（前后对称）
    const wpB = new THREE.Mesh(wallPostGeo, darkOakMat);
    wpB.position.set(0, 8.32, zBackW + 0.16);
    const wpF = new THREE.Mesh(wallPostGeo, darkOakMat);
    wpF.position.set(0, 8.32, zFrontW - 0.16);

    // 双侧悬挑锤梁（Hammerbeams）+ 鎏金包铁榫箍 + 端头垂花雕饰
    const hbB = new THREE.Mesh(hammerBeamGeo, darkOakMat);
    hbB.position.set(0, 9.52, -3.65);
    const hbF = new THREE.Mesh(hammerBeamGeo, darkOakMat);
    hbF.position.set(0, 9.52, 4.45);
    const strapB = new THREE.Mesh(strapBandGeo, brassMat);
    strapB.position.set(0, 9.52, -2.35);
    const strapF = new THREE.Mesh(strapBandGeo, brassMat);
    strapF.position.set(0, 9.52, 3.15);
    const finialB = new THREE.Mesh(hammerFinialGeo, brassMat);
    finialB.position.set(0, 8.88, -2.18);
    const finialF = new THREE.Mesh(hammerFinialGeo, brassMat);
    finialF.position.set(0, 8.88, 2.98);

    // 下部大弧形木托撑 + 三角拱肩透空垂直木棂（Spandrel Tracery）
    const lbB = new THREE.Mesh(lowerBraceBGeo, darkOakMat);
    const lbF = new THREE.Mesh(lowerBraceFGeo, darkOakMat);
    [-4.35, -3.80, -3.25].forEach((mz, mi) => {
      const spB = new THREE.Mesh(spandrelMullionGeo, honeyOakMat);
      spB.scale.y = 1.0 - mi * 0.26;
      spB.position.set(0, 8.85 + mi * 0.16, mz);
      const spF = spB.clone();
      spF.position.z = 0.80 - mz;
      truss.add(spB, spF);
    });

    // 锤梁立柱（Hammerposts）+ 高位横拉梁（Collar Beam）+ 中央镀金垂莲结
    const hpB = new THREE.Mesh(hammerPostGeo, darkOakMat);
    hpB.position.set(0, 10.42, -2.28);
    const hpF = new THREE.Mesh(hammerPostGeo, darkOakMat);
    hpF.position.set(0, 10.42, 3.08);
    const collar = new THREE.Mesh(collarBeamGeo, darkOakMat);
    collar.position.set(0, 11.12, zRidge);
    const centerPendant = new THREE.Mesh(hammerFinialGeo, brassMat);
    centerPendant.position.set(0, 10.46, zRidge);
    const centerStrap = new THREE.Mesh(strapBandGeo, brassMat);
    centerStrap.position.set(0, 11.12, zRidge);

    // 中央双弧尖拱大木托撑
    const caB = new THREE.Mesh(centralArchBGeo, honeyOakMat);
    const caF = new THREE.Mesh(centralArchFGeo, honeyOakMat);

    // 上部中柱（King Post）+ 左右八字斜撑（Queen Struts）+ 双坡主屋架斜梁（Principal Rafters）
    const king = new THREE.Mesh(kingPostGeo, darkOakMat);
    king.position.set(0, 11.88, zRidge);
    const qsB = new THREE.Mesh(queenStrutGeo, honeyOakMat);
    qsB.position.set(0, 11.72, zRidge - 0.72);
    qsB.rotation.x = -0.58;
    const qsF = new THREE.Mesh(queenStrutGeo, honeyOakMat);
    qsF.position.set(0, 11.72, zRidge + 0.72);
    qsF.rotation.x = 0.58;

    const rafB = new THREE.Mesh(principalRafterGeo, darkOakMat);
    rafB.position.set(0, 11.08, -2.25);
    rafB.rotation.x = -0.49;
    const rafF = new THREE.Mesh(principalRafterGeo, darkOakMat);
    rafF.position.set(0, 11.08, 3.05);
    rafF.rotation.x = 0.49;

    truss.add(
      wpB, wpF, hbB, hbF, strapB, strapF, finialB, finialF,
      lbB, lbF, hpB, hpF, collar, centerPendant, centerStrap,
      caB, caF, king, qsB, qsF, rafB, rafF
    );

    // 纵檩处弧形木风撑（与相邻屋架咬合连贯）
    [-2.28, 3.08].forEach((pz) => {
      if (pIdx > 0) {
        const wbL = new THREE.Mesh(windBraceLGeo, darkOakMat);
        wbL.position.z = pz;
        truss.add(wbL);
      }
      if (pIdx < pilasterX.length - 1) {
        const wbR = new THREE.Mesh(windBraceRGeo, darkOakMat);
        wbR.position.z = pz;
        truss.add(wbR);
      }
    });

    group.add(truss);
  });

  // 东西端墙附加哥特石壁柱（形成完整四面闭合大礼堂石木结构）
  [-21.06, 21.06].forEach((sx) => {
    [-3.6, 3.8].forEach((sz) => {
      const sBase = new THREE.Mesh(pilBaseLatheGeo, porcelainStoneMat);
      sBase.position.set(sx, 0, sz);
      sBase.scale.set(0.75, 0.9, 0.75);
      const sShaft = new THREE.Mesh(pilasterShaftGeo, porcelainStoneMat);
      sShaft.position.set(sx, 4.95, sz);
      sShaft.scale.set(0.65, 1.0, 0.72);
      const sCap = new THREE.Mesh(pilCapLatheGeo, porcelainStoneMat);
      sCap.position.set(sx, 9.22, sz);
      sCap.scale.set(0.75, 0.9, 0.75);
      group.add(sBase, sShaft, sCap);
    });
  });

  // 纵贯大厅的中央高脊木梁 + 两侧重型橡木纵檩（Purlins）
  const ridgeBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(45, 0.56, 0.56)), darkOakMat);
  ridgeBeam.position.set(0, 12.56, zRidge);
  const purlinGeo = tracker.geo(new THREE.BoxGeometry(45, 0.34, 0.34));
  const purlinB = new THREE.Mesh(purlinGeo, darkOakMat);
  purlinB.position.set(0, 10.92, -2.28);
  const purlinF = new THREE.Mesh(purlinGeo, darkOakMat);
  purlinF.position.set(0, 10.92, 3.08);
  group.add(ridgeBeam, purlinB, purlinF);

  // 1.3 后壁 5 扇高挑哥特彩窗（暖阳夕阳琥珀色 crimson 与皇家蓝金 cobalt 交错 + 5 道斜倾丁达尔光柱）
  const gothicWindows = [];
  const windowSpecs = [
    { x: -15.2, theme: 'cobalt', angleZ: 0.14 },
    { x: -7.6, theme: 'crimson', angleZ: 0.17 },
    { x: 0.0, theme: 'crimson', angleZ: 0.20 },
    { x: 7.6, theme: 'cobalt', angleZ: 0.16 },
    { x: 15.2, theme: 'crimson', angleZ: 0.12 },
  ];
  windowSpecs.forEach((ws) => {
    const win = H.createGothicWindow(tracker, {
      width: 2.5,
      height: 5.4,
      theme: ws.theme,
      shaft: true,
      shaftAngleX: 0.52,
      shaftAngleZ: ws.angleZ,
      frameColor: 0xe6dfd3,
    });
    win.group.position.set(ws.x, 6.2, -5.36);
    group.add(win.group);
    gothicWindows.push(win);
  });

  // 1.4 精确 4 大出口衔接（严格调用 H.buildPortalsFromMeta + 无重叠坐标 + 实体建筑拱门地标）
  const portalOverrides = {
    academy_cloister: { x: -18.5, z: 0.8, spawnX: -16.0, spawnZ: 0.8, color: 0x60a5fa, radius: 1.75 },
    dorm: { x: -18.5, z: -1.4, spawnX: -16.0, spawnZ: -1.1, color: 0x93c5fd, radius: 1.75 },
    library: { x: -9.5, z: -2.1, spawnX: -9.5, spawnZ: -0.2, color: 0xc4b5fd, radius: 1.85 },
    training_field: { x: 18.5, z: 0.4, spawnX: 16.0, spawnZ: 0.4, color: 0x38bdf8, radius: 2.0 },
  };
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );
  spawns.default = [0, 1.1];

  // 构建四座实景建筑拱门（让每个传送点都拥有震撼的建筑叙事实体！）
  function buildGothicPortalArch({ x, z, rotY = 0, width = 2.4, height = 4.2, glowColor = 0x60a5fa, isStairs = false, isOpenBlue = false }) {
    const ag = new THREE.Group();
    ag.position.set(x, 0, z);
    ag.rotation.y = rotY;

    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.42, height, 0.58));
    const jL = new THREE.Mesh(jambGeo, porcelainStoneMat);
    jL.position.set(-width * 0.5 - 0.18, height * 0.5, 0);
    const jR = new THREE.Mesh(jambGeo, porcelainStoneMat);
    jR.position.set(width * 0.5 + 0.18, height * 0.5, 0);
    const archCrown = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(width * 0.54, 0.22, 10, 22, Math.PI)),
      porcelainStoneMat
    );
    archCrown.position.set(0, height - 0.15, 0);
    const keystone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.48, 0.64)), brassMat);
    keystone.position.set(0, height + width * 0.52 - 0.15, 0.04);
    ag.add(jL, jR, archCrown, keystone);

    if (isStairs) {
      // 通往东区宿舍 312 号的向上石阶洞口
      const recessMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x262134, roughness: 0.9 }));
      const recess = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width, height + 0.4)), recessMat);
      recess.position.set(0, height * 0.5, -0.2);
      ag.add(recess);
      for (let s = 0; s < 5; s++) {
        const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.12, 0.24, 0.34)), porcelainStoneMat);
        step.position.set(0, 0.12 + s * 0.28, 0.16 - s * 0.12);
        ag.add(step);
      }
      const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 1.8, 0.08)), ironMat);
      rail.position.set(width * 0.42, 1.15, 0.18);
      rail.rotation.x = -0.4;
      ag.add(rail);
    } else if (isOpenBlue) {
      // 通往室外演武训练场的东门石阶 + 冰蓝雪庭天光透射
      const skyGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
        color: glowColor,
        transparent: true,
        opacity: 0.42,
      }));
      const skyPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width, height + 0.3)), skyGlowMat);
      skyPane.position.set(0, height * 0.52, -0.15);
      ag.add(skyPane);
      for (let s = 0; s < 3; s++) {
        const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.4 - s * 0.12, 0.14, 0.46)), stoneWalkMat);
        step.position.set(0, 0.07 + s * 0.11, 0.42 - s * 0.24);
        ag.add(step);
      }
    } else {
      // 双开雕花哥特橡木大门 + 黄铜门环
      const doorMat = tracker.mat(new THREE.MeshStandardMaterial({
        map: darkWoodTex,
        color: 0x5c3922,
        roughness: 0.62,
      }));
      const doorL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.48, height + 0.15, 0.18)), doorMat);
      doorL.position.set(-width * 0.25, height * 0.5, -0.05);
      const doorR = doorL.clone();
      doorR.position.x = width * 0.25;
      const ringGeo = tracker.geo(new THREE.TorusGeometry(0.11, 0.025, 8, 16));
      const rL = new THREE.Mesh(ringGeo, brassMat);
      rL.position.set(-0.22, 1.65, 0.07);
      const rR = new THREE.Mesh(ringGeo, brassMat);
      rR.position.set(0.22, 1.65, 0.07);
      ag.add(doorL, doorR, rL, rR);
    }

    // 拱门上方壁灯微光光晕
    const sconceHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: glowColor,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    sconceHalo.position.set(0, height + 0.45, 0.35);
    sconceHalo.scale.set(2.2, 2.2, 1);
    ag.add(sconceHalo);

    group.add(ag);
    return { group: ag, haloMat: sconceHalo.material };
  }

  // 西侧哥特大门（返回教学回廊）
  const cloisterPortalArch = buildGothicPortalArch({
    x: -21.1, z: 0.85, rotY: Math.PI * 0.5, width: 2.0, height: 3.9, glowColor: 0x60a5fa,
  });
  // 西侧石阶拱门（通往东区宿舍 312号）
  const dormPortalArch = buildGothicPortalArch({
    x: -21.1, z: -1.6, rotY: Math.PI * 0.5, width: 1.8, height: 3.5, glowColor: 0x93c5fd, isStairs: true,
  });
  // 北侧书香连廊拱门（通往学院图书馆，两侧配精雕书柜）
  const libraryPortalArch = buildGothicPortalArch({
    x: -9.5, z: -5.25, rotY: 0, width: 2.3, height: 3.7, glowColor: 0xc4b5fd,
  });
  // 图书馆拱门两侧优雅的书香边柜
  const libShelfL = H.createBookshelf(tracker, { width: 1.5, height: 3.6, depth: 0.52 });
  libShelfL.position.set(-11.55, 0, -4.95);
  const libShelfR = H.createBookshelf(tracker, { width: 1.5, height: 3.6, depth: 0.52 });
  libShelfR.position.set(-7.55, 0, -4.95);
  group.add(libShelfL, libShelfR);

  // 东门石阶拱门（前往演武训练场）
  const fieldPortalArch = buildGothicPortalArch({
    x: 21.1, z: 0.4, rotY: -Math.PI * 0.5, width: 2.4, height: 4.1, glowColor: 0x38bdf8, isOpenBlue: true,
  });
  const portalArchHalos = [cloisterPortalArch.haloMat, dormPortalArch.haloMat, libraryPortalArch.haloMat, fieldPortalArch.haloMat];

  // =========================================================================
  // 【阶段 2：再精细化】定制程序化 CanvasTexture、四分院挂旗、吊灯、长餐桌阵列、
  //                   「布丁圣地」甜品吧台、「巴依异国香料热锅台」与砖石大壁炉
  // =========================================================================

  // 2.1 定制程序化 CanvasTexture #1：「今日特供黑板菜单」粉笔手绘风
  const blackboardTex = makeCanvasTexture(512, 512, (c, w, h) => {
    // 深墨绿黑板底色与粉笔擦拭细腻笔触
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#142c24');
    bg.addColorStop(0.55, '#19352b');
    bg.addColorStop(1, '#10241d');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 粉笔灰雾纹理
    for (let i = 0; i < 420; i++) {
      const gx = ((i * 73) % w);
      const gy = ((i * 137) % h);
      c.fillStyle = 'rgba(240, 248, 242, 0.035)';
      c.fillRect(gx, gy, 18, 4);
    }

    // 手绘双层粉笔花边边框与四角小星芒
    c.strokeStyle = 'rgba(253, 230, 138, 0.85)';
    c.lineWidth = 4;
    c.strokeRect(18, 18, w - 36, h - 36);
    c.strokeStyle = 'rgba(248, 250, 252, 0.45)';
    c.lineWidth = 2;
    c.strokeRect(28, 28, w - 56, h - 56);

    // 标题横幅
    c.fillStyle = '#fef08a';
    c.font = 'bold 31px "Microsoft YaHei", "PingFang SC", Georgia, serif';
    c.textAlign = 'center';
    c.fillText('圣阿斯拉食堂 · 今日特供', w * 0.5, 82);

    // 粉笔波浪分隔线
    c.strokeStyle = '#fcd34d';
    c.lineWidth = 2.5;
    c.beginPath();
    for (let x = 58; x <= w - 58; x += 12) {
      const y = 104 + Math.sin(x * 0.14) * 4;
      if (x === 58) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();

    // 菜品条目（手绘彩色粉笔高光）
    c.textAlign = 'left';
    c.fillStyle = '#fde047';
    c.font = 'bold 24px "Microsoft YaHei", "PingFang SC", sans-serif';
    c.fillText('★ 皇家焦糖鸡蛋布丁（限量）', 48, 162);
    c.fillStyle = '#fef9c3';
    c.font = '18px "Microsoft YaHei", sans-serif';
    c.fillText('    现烤三层布丁塔 · 焦糖流心    3银币', 52, 192);

    c.fillStyle = '#fdba74';
    c.font = 'bold 24px "Microsoft YaHei", "PingFang SC", sans-serif';
    c.fillText('★ 阿俊特制·巴依异国黄金咖喱', 48, 246);
    c.fillStyle = '#ffedd5';
    c.font = '18px "Microsoft YaHei", sans-serif';
    c.fillText('    藏红花姜黄慢炖 · 配烤馕      4银币', 52, 276);

    c.fillStyle = '#e2f2e9';
    c.font = '22px "Microsoft YaHei", sans-serif';
    c.fillText('✦ 伯爵红茶与黄油司康            2银币', 50, 330);
    c.fillText('✦ 奶油栗子蘑菇酥皮浓汤          2银币', 50, 368);

    // 底部温馨提示框（冰蓝色粉笔彩蛋）
    c.strokeStyle = '#7dd3fc';
    c.lineWidth = 2;
    c.strokeRect(42, 404, w - 84, 72);
    c.fillStyle = '#bae6fd';
    c.font = 'bold 18px "Microsoft YaHei", sans-serif';
    c.textAlign = 'center';
    c.fillText('❄ 温馨提示：', w * 0.5, 430);
    c.fillStyle = '#f0f9ff';
    c.font = '17px "Microsoft YaHei", sans-serif';
    c.fillText('请勿在布丁塔前施放冰系保鲜咒！', w * 0.5, 458);
  });

  // 2.2 定制程序化 CanvasTexture #2：「布丁圣地 · PUDDING SANCTUARY」鎏金招牌灯箱
  const puddingSignTex = makeCanvasTexture(512, 144, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#3a1f10');
    bg.addColorStop(0.5, '#592e15');
    bg.addColorStop(1, '#3a1f10');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 内发光柔金晕染
    const glow = c.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, 240);
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.34)');
    glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, w, h);

    // 鎏金花纹双线框
    c.strokeStyle = '#f5d07a';
    c.lineWidth = 6;
    c.strokeRect(8, 8, w - 16, h - 16);
    c.strokeStyle = '#fef08a';
    c.lineWidth = 2;
    c.strokeRect(18, 18, w - 36, h - 36);

    // 两侧迷你布丁徽章剪影
    [54, w - 54].forEach((px) => {
      c.fillStyle = '#fde047';
      c.beginPath();
      c.moveTo(px - 18, 92);
      c.lineTo(px + 18, 92);
      c.lineTo(px + 12, 58);
      c.lineTo(px - 12, 58);
      c.closePath();
      c.fill();
      c.fillStyle = '#9a3412';
      c.beginPath();
      c.ellipse(px, 59, 13, 6, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ef4444';
      c.beginPath();
      c.arc(px, 50, 4.5, 0, Math.PI * 2);
      c.fill();
    });

    // 主标题与副标题
    c.fillStyle = '#fef3c7';
    c.font = 'bold 42px "Microsoft YaHei", "PingFang SC", Georgia, serif';
    c.textAlign = 'center';
    c.fillText('✦ 布丁圣地 ✦', w * 0.5, 68);
    c.fillStyle = '#fcd34d';
    c.font = 'bold 19px Georgia, serif';
    c.fillText('PUDDING SANCTUARY · ST. ASRA', w * 0.5, 108);
  });

  // 2.3 定制程序化 CanvasTexture #3：诺艾儿与希尔维亚的「水冰魔导作业草稿纸」
  const homeworkDraftTex = makeCanvasTexture(512, 384, (c, w, h) => {
    // 暖羊皮纸底色
    c.fillStyle = '#f8f0dc';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#d6c39c';
    c.lineWidth = 6;
    c.strokeRect(6, 6, w - 12, h - 12);

    // 横向草稿暗线
    c.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    c.lineWidth = 1.5;
    for (let y = 44; y < h - 20; y += 28) {
      c.beginPath(); c.moveTo(22, y); c.lineTo(w - 22, y); c.stroke();
    }

    // 左侧：冰蓝手绘水冰魔导法阵与凝结拓扑图
    const mcx = 138, mcy = 186;
    c.strokeStyle = '#1d4ed8';
    c.lineWidth = 2.6;
    c.beginPath(); c.arc(mcx, mcy, 88, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(mcx, mcy, 68, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#0284c7';
    c.lineWidth = 2;
    // 六芒星晶格
    for (let t = 0; t < 2; t++) {
      c.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 - Math.PI * 0.5 + t * Math.PI;
        const x = mcx + Math.cos(a) * 66;
        const y = mcy + Math.sin(a) * 66;
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.closePath();
      c.stroke();
    }
    // 法阵中心水滴霜符
    c.fillStyle = '#38bdf8';
    c.beginPath(); c.arc(mcx, mcy, 12, 0, Math.PI * 2); c.fill();

    // 右侧：水汽凝结魔导算式笔记
    c.fillStyle = '#1e3a8a';
    c.font = 'bold 21px "Microsoft YaHei", Georgia, serif';
    c.fillText('水冰魔导 · 凝结律草稿', 252, 54);
    c.fillStyle = '#334155';
    c.font = '18px Georgia, serif';
    c.fillText('Ψ(ice) = ∫ ρ·ΔT dV', 256, 98);
    c.fillText('η = 0.84 · cos(θ) + κ', 256, 134);
    c.fillStyle = '#0369a1';
    c.font = '17px "Microsoft YaHei", sans-serif';
    c.fillText('• 水汽微粒相变临界点', 256, 174);
    c.fillText('• 保持魔力呼吸平稳！', 256, 206);

    // 淡茶杯渍痕（靠窗一边喝茶一边写作业的生活感！）
    c.strokeStyle = 'rgba(180, 83, 9, 0.22)';
    c.lineWidth = 5;
    c.beginPath(); c.arc(432, 74, 34, 0, Math.PI * 2); c.stroke();

    // 右下角彩蛋：诺艾儿偷偷画的小焦糖布丁涂鸦！
    const dx = 392, dy = 316;
    c.fillStyle = '#facc15';
    c.beginPath();
    c.moveTo(dx - 30, dy + 24);
    c.lineTo(dx + 30, dy + 24);
    c.lineTo(dx + 20, dy - 14);
    c.lineTo(dx - 20, dy - 14);
    c.closePath();
    c.fill();
    c.strokeStyle = '#92400e';
    c.lineWidth = 2.2;
    c.stroke();
    c.fillStyle = '#b45309';
    c.beginPath(); c.ellipse(dx, dy - 13, 21, 9, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ef4444';
    c.beginPath(); c.arc(dx, dy - 26, 6, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#be123c';
    c.font = 'bold 16px "Microsoft YaHei", sans-serif';
    c.fillText('写完冲布丁! ♥', 258, 332);
  });

  // 2.4 定制程序化 CanvasTexture #4（衍生装饰）：四分院纹章挂旗 + 金星粒子贴图
  function createHouseBannerTex(primaryHex, accentHex, symbol) {
    return makeCanvasTexture(192, 440, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      // 燕尾哥特挂旗外形
      c.fillStyle = primaryHex;
      c.beginPath();
      c.moveTo(12, 8);
      c.lineTo(w - 12, 8);
      c.lineTo(w - 12, h - 76);
      c.lineTo(w * 0.5, h - 14);
      c.lineTo(12, h - 76);
      c.closePath();
      c.fill();

      // 金线织边
      c.strokeStyle = accentHex;
      c.lineWidth = 7;
      c.stroke();

      c.strokeStyle = 'rgba(255, 250, 220, 0.45)';
      c.lineWidth = 2.5;
      c.strokeRect(26, 24, w - 52, h - 128);

      // 中央徽章菱形与分院符印
      c.fillStyle = 'rgba(15, 23, 42, 0.34)';
      c.beginPath();
      c.moveTo(w * 0.5, 118);
      c.lineTo(w * 0.5 + 48, 192);
      c.lineTo(w * 0.5, 266);
      c.lineTo(w * 0.5 - 48, 192);
      c.closePath();
      c.fill();
      c.strokeStyle = accentHex;
      c.lineWidth = 4;
      c.stroke();

      c.fillStyle = '#fffbeb';
      c.font = 'bold 54px Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(symbol, w * 0.5, 194);
    });
  }

  // 四角星金星粉尘贴图（用于布丁塔庆典金星爆发！）
  const goldenStarTex = makeCanvasTexture(128, 128, (c, w, h) => {
    const cx = w * 0.5, cy = h * 0.5;
    c.clearRect(0, 0, w, h);
    const rg = c.createRadialGradient(cx, cy, 2, cx, cy, 58);
    rg.addColorStop(0, 'rgba(255, 254, 230, 1)');
    rg.addColorStop(0.35, 'rgba(253, 224, 71, 0.85)');
    rg.addColorStop(0.7, 'rgba(245, 158, 11, 0.25)');
    rg.addColorStop(1, 'rgba(245, 158, 11, 0)');
    c.fillStyle = rg;
    c.beginPath(); c.arc(cx, cy, 58, 0, Math.PI * 2); c.fill();

    // 璀璨四角星芒
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(cx, 12);
    c.quadraticCurveTo(cx + 8, cy - 8, w - 12, cy);
    c.quadraticCurveTo(cx + 8, cy + 8, cx, h - 12);
    c.quadraticCurveTo(cx - 8, cy + 8, 12, cy);
    c.quadraticCurveTo(cx - 8, cy - 8, cx, 12);
    c.closePath();
    c.fill();
  });

  // 2.5 三盏温暖黄铜烛火吊灯 + 四分院纹章挂旗
  const chandeliers = [];
  [-10.5, 0.0, 10.5].forEach((cx) => {
    const ch = H.createChandelier(tracker, { radius: 1.55, candles: 10, withLight: true });
    ch.group.position.set(cx, 7.15, -0.35);
    group.add(ch.group);
    chandeliers.push(ch);
  });

  const houseBanners = [];
  const bannerSpecs = [
    { x: -15.2, z: -2.9, primary: '#1d4ed8', accent: '#bae6fd', sym: '❄' }, // 冰蓝学院
    { x: -5.4, z: -2.9, primary: '#991b1b', accent: '#fcd34d', sym: '☀' },  // 赤焰学院
    { x: 5.4, z: -2.9, primary: '#065f46', accent: '#a7f3d0', sym: '❧' },   // 翡翠学院
    { x: 15.2, z: -2.9, primary: '#92400e', accent: '#fde68a', sym: '✦' },  // 香槟金学院
  ];
  const bannerGeo = tracker.geo(new THREE.PlaneGeometry(1.18, 2.7));
  const bannerRodGeo = tracker.geo(new THREE.CylinderGeometry(0.035, 0.035, 1.42, 8));
  bannerRodGeo.rotateZ(Math.PI * 0.5);

  bannerSpecs.forEach((bs, idx) => {
    const bg = new THREE.Group();
    bg.position.set(bs.x, 8.95, bs.z);
    const rod = new THREE.Mesh(bannerRodGeo, brassMat);
    bg.add(rod);

    const bTex = createHouseBannerTex(bs.primary, bs.accent, bs.sym);
    const bMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: bTex,
      transparent: true,
      alphaTest: 0.12,
      side: THREE.DoubleSide,
      roughness: 0.72,
    }));
    const cloth = new THREE.Mesh(bannerGeo, bMat);
    cloth.position.y = -1.42;
    bg.add(cloth);
    group.add(bg);
    houseBanners.push({ group: bg, cloth, phase: idx * 1.45 });
  });

  // 2.6 今日特供黑板菜单立牌（x = -6.2, z = -3.4）
  const blackboardGroup = new THREE.Group();
  blackboardGroup.position.set(-6.2, 0, -3.45);
  const bbFrameW = 1.92, bbFrameH = 1.98;
  const bbPostGeo = tracker.geo(new THREE.BoxGeometry(0.11, 2.55, 0.12));
  const bbPostL = new THREE.Mesh(bbPostGeo, darkOakMat);
  bbPostL.position.set(-bbFrameW * 0.5, 1.28, 0);
  const bbPostR = new THREE.Mesh(bbPostGeo, darkOakMat);
  bbPostR.position.set(bbFrameW * 0.5, 1.28, 0);
  const bbBackLegL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 2.3, 0.09)), darkOakMat);
  bbBackLegL.position.set(-bbFrameW * 0.48, 1.1, -0.42);
  bbBackLegL.rotation.x = 0.28;
  const bbBackLegR = bbBackLegL.clone();
  bbBackLegR.position.x = bbFrameW * 0.48;
  const bbBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bbFrameW, bbFrameH, 0.09)), darkOakMat);
  bbBoard.position.set(0, 1.56, 0);
  const bbFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: blackboardTex,
    emissive: new THREE.Color(0x1e382e),
    emissiveIntensity: 0.22,
    roughness: 0.85,
  }));
  const bbFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(bbFrameW - 0.16, bbFrameH - 0.16)), bbFaceMat);
  bbFace.position.set(0, 1.56, 0.052);
  const bbTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bbFrameW + 0.14, 0.08, 0.22)), honeyOakMat);
  bbTray.position.set(0, 0.56, 0.12);
  // 托盘上的彩色粉笔与黑板擦
  [0xfef08a, 0x7dd3fc, 0xfdba74].forEach((cc, i) => {
    const chalk = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.12, 6)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: cc, roughness: 0.9 }))
    );
    chalk.rotation.z = Math.PI * 0.5;
    chalk.position.set(-0.45 + i * 0.18, 0.615, 0.16);
    blackboardGroup.add(chalk);
  });
  // 顶部雕花黄铜小吊灯
  const bbLampArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.08, 0.42)), brassMat);
  bbLampArm.position.set(0, 2.66, 0.18);
  const bbLampShade = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24, 0.18, 12)), brassMat);
  bbLampShade.position.set(0, 2.58, 0.36);
  const bbBulbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: new THREE.Color(0xffd27d),
    emissiveIntensity: 2.0,
  }));
  const bbBulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.075, 10, 10)), bbBulbMat);
  bbBulb.position.set(0, 2.49, 0.36);
  const bbLampHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xfde68a,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bbLampHalo = new THREE.Sprite(bbLampHaloMat);
  bbLampHalo.position.set(0, 2.48, 0.38);
  bbLampHalo.scale.set(1.45, 1.45, 1);

  blackboardGroup.add(bbPostL, bbPostR, bbBackLegL, bbBackLegR, bbBoard, bbFace, bbTray, bbLampArm, bbLampShade, bbBulb, bbLampHalo);
  group.add(blackboardGroup);

  // =========================================================================
  // 2.7 美食地标 ①：「布丁圣地」琉璃甜品吧台 + 发光三层黄金焦糖布丁塔（x = -1.6, z = -3.2）
  // =========================================================================
  const puddingBarGroup = new THREE.Group();
  puddingBarGroup.position.set(-1.6, 0, -3.2);

  // 雪瓷大理石吧台基座与金色嵌线装饰面板
  const barBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.5, 0.16, 1.46)), darkOakMat);
  barBase.position.y = 0.08;
  const barBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.36, 0.88, 1.32)), marbleCreamMat);
  barBody.position.y = 0.56;
  barBody.castShadow = true;
  barBody.receiveShadow = true;
  const barCounterTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.62, 0.11, 1.54)), porcelainWhiteMat);
  barCounterTop.position.y = 1.04;
  barCounterTop.receiveShadow = true;
  puddingBarGroup.add(barBase, barBody, barCounterTop);

  // 吧台正面三格雕花金框
  const panelGoldGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.62, 0.04));
  [-1.38, 0, 1.38].forEach((px) => {
    const frame = new THREE.Mesh(panelGoldGeo, brassMat);
    frame.position.set(px, 0.56, 0.665);
    const inset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.5, 0.05)), porcelainWhiteMat);
    inset.position.set(px, 0.56, 0.67);
    puddingBarGroup.add(frame, inset);
  });

  // 弧形透明琉璃陈列罩 + 黄铜细柱
  const barPostGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.048, 1.95, 10));
  [[-2.12, -0.62], [2.12, -0.62], [-2.12, 0.62], [2.12, 0.62]].forEach(([cx, cz]) => {
    const col = new THREE.Mesh(barPostGeo, brassMat);
    col.position.set(cx, 2.05, cz);
    puddingBarGroup.add(col);
  });

  const glassCaseMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfffdf5,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  // 弧形玻璃罩顶与侧板
  const glassCanopy = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.68, 0.68, 4.18, 18, 1, true, 0, Math.PI)),
    glassCaseMat
  );
  glassCanopy.rotation.z = Math.PI * 0.5;
  glassCanopy.position.set(0, 1.34, 0.02);
  puddingBarGroup.add(glassCanopy);

  // 黄铜拱顶灯牌：「布丁圣地 · PUDDING SANCTUARY」
  const signBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.46, 0.92, 0.14)), darkOakMat);
  signBack.position.set(0, 3.12, 0.22);
  const signFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: puddingSignTex,
    emissiveMap: puddingSignTex,
    emissive: new THREE.Color(0xffe7a8),
    emissiveIntensity: 0.72,
    roughness: 0.28,
  }));
  const signFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.32, 0.82)), signFaceMat);
  signFace.position.set(0, 3.12, 0.298);
  const signArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.75, 0.055, 8, 28, Math.PI)), brassMat);
  signArch.position.set(0, 3.04, 0.22);
  signArch.scale.set(1.0, 0.42, 1.0);
  puddingBarGroup.add(signBack, signFace, signArch);

  // 核心雕塑：三层堆叠发光的「黄金焦糖鸡蛋布丁塔」
  const custardMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfde068,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 0.36,
    roughness: 0.22,
    metalness: 0.02,
  }));
  const caramelMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x9a3412,
    emissive: new THREE.Color(0xd97706),
    emissiveIntensity: 0.32,
    roughness: 0.08,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  }));
  const creamMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfffef8,
    emissive: new THREE.Color(0xfef3c7),
    emissiveIntensity: 0.12,
    roughness: 0.42,
  }));
  const cherryMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdc2626,
    emissive: new THREE.Color(0x991b1b),
    emissiveIntensity: 0.25,
    roughness: 0.1,
    clearcoat: 1.0,
  }));

  // 辅助构建一个诱人 Q 弹焦糖鸡蛋布丁（含底盘、嫩黄布丁体、琥珀焦糖顶冠+滴落焦糖珠、奶油花与樱桃）
  function buildCaramelPudding({ topR, botR, h, withCherry = true, creamCount = 8, isHero = false }) {
    const pg = new THREE.Group();
    const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(topR, botR, h, 20)), custardMat);
    body.position.y = h * 0.5;
    pg.add(body);

    // 顶部饱满的深琥珀焦糖层
    const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(topR * 0.96, topR * 1.03, h * 0.22, 20)), caramelMat);
    cap.position.y = h * 0.92;
    pg.add(cap);

    const glazeDome = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(topR * 0.96, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), caramelMat);
    glazeDome.scale.y = 0.25;
    glazeDome.position.y = h * 1.0;
    pg.add(glazeDome);

    // 沿边缘流动的焦糖滴落珠
    const dripGeo = tracker.geo(new THREE.SphereGeometry(topR * 0.13, 8, 8));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const drip = new THREE.Mesh(dripGeo, caramelMat);
      const dropLen = (i % 2 === 0 ? 0.16 : 0.08) * h;
      drip.position.set(Math.cos(a) * topR * 0.98, h * 0.86 - dropLen, Math.sin(a) * topR * 0.98);
      drip.scale.set(0.85, 1.65, 0.85);
      pg.add(drip);
    }

    // 顶部鲜奶油花环
    if (creamCount > 0) {
      const puffGeo = tracker.geo(new THREE.SphereGeometry(topR * 0.16, 8, 8));
      for (let i = 0; i < creamCount; i++) {
        const a = (i / creamCount) * Math.PI * 2;
        const puff = new THREE.Mesh(puffGeo, creamMat);
        puff.position.set(Math.cos(a) * topR * 0.52, h * 1.07, Math.sin(a) * topR * 0.52);
        pg.add(puff);
      }
      if (isHero) {
        const centerCream = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(topR * 0.28, h * 0.34, 10)), creamMat);
        centerCream.position.y = h * 1.18;
        pg.add(centerCream);
      }
    }

    // 鲜红樱桃与小果蒂
    if (withCherry) {
      const chR = Math.max(0.038, topR * 0.22);
      const cherry = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(chR, 12, 10)), cherryMat);
      cherry.position.y = h * (isHero ? 1.36 : 1.16);
      pg.add(cherry);
      if (isHero) {
        const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.01, 0.12, 6)), darkOakMat);
        stem.position.set(0.02, h * 1.5, 0);
        stem.rotation.z = -0.35;
        pg.add(stem);
      }
    }
    return pg;
  }

  // 三层银瓷甜品塔底座
  const towerRoot = new THREE.Group();
  towerRoot.position.set(0, 1.1, 0.04);
  puddingBarGroup.add(towerRoot);

  const standFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.42, 0.18, 18)), silverMat);
  standFoot.position.y = 0.09;
  const platter1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.76, 0.68, 0.06, 24)), porcelainWhiteMat);
  platter1.position.y = 0.2;
  const platter1Rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.75, 0.018, 8, 28)), brassMat);
  platter1Rim.rotation.x = Math.PI * 0.5;
  platter1Rim.position.y = 0.23;
  towerRoot.add(standFoot, platter1, platter1Rim);

  // 第一层底座大布丁环（底座厚实布丁）
  const puddingTier1 = buildCaramelPudding({ topR: 0.52, botR: 0.66, h: 0.34, withCherry: false, creamCount: 10 });
  puddingTier1.position.y = 0.23;
  towerRoot.add(puddingTier1);

  const platter2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.52, 0.48, 0.045, 22)), porcelainWhiteMat);
  platter2.position.y = 0.6;
  towerRoot.add(platter2);

  // 第二层中布丁
  const puddingTier2 = buildCaramelPudding({ topR: 0.36, botR: 0.46, h: 0.32, withCherry: false, creamCount: 8 });
  puddingTier2.position.y = 0.62;
  towerRoot.add(puddingTier2);

  const platter3 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.32, 0.04, 20)), silverMat);
  platter3.position.y = 0.96;
  towerRoot.add(platter3);

  // 第三层顶冠：特大号皇家焦糖布丁（执行核心 Q 弹弹性形变动画！）
  const heroCrownPudding = buildCaramelPudding({ topR: 0.25, botR: 0.34, h: 0.38, withCherry: true, creamCount: 8, isHero: true });
  heroCrownPudding.position.y = 0.98;
  towerRoot.add(heroCrownPudding);

  // 外围环绕 8 碟晶莹小焦糖布丁
  const miniSaucerGeo = tracker.geo(new THREE.CylinderGeometry(0.18, 0.13, 0.03, 14));
  const miniPuddings = [];
  for (let i = 0; i < 8; i++) {
    const angle = -Math.PI * 0.14 + (i / 7) * Math.PI * 1.28;
    const rx = Math.cos(angle) * 1.48;
    const rz = Math.sin(angle) * 0.42 + 0.14;
    const plate = new THREE.Mesh(miniSaucerGeo, porcelainWhiteMat);
    plate.position.set(rx, 1.11, rz);
    const mini = buildCaramelPudding({ topR: 0.085, botR: 0.115, h: 0.12, withCherry: true, creamCount: 0 });
    mini.position.set(rx, 1.125, rz);
    puddingBarGroup.add(plate, mini);
    miniPuddings.push(mini);
  }

  // 布丁塔金色流光底座柔光环
  const puddingGlowSpriteMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const puddingGlowSprite = new THREE.Sprite(puddingGlowSpriteMat);
  puddingGlowSprite.position.set(0, 2.05, 0.18);
  puddingGlowSprite.scale.set(2.8, 2.4, 1);
  puddingBarGroup.add(puddingGlowSprite);

  group.add(puddingBarGroup);

  // =========================================================================
  // 2.8 美食地标 ②：「巴依异国香料热锅台」+ 黄铜大炖锅（x = 6.2, z = -3.2）
  // =========================================================================
  const curryStationGroup = new THREE.Group();
  curryStationGroup.position.set(6.2, 0, -3.2);

  // 铜砌暖炉灶台骨架
  const terracottaMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTexRepeat(worldTex.stoneWall('warm'), 2.2, 1.1),
    color: 0xba6b48,
    roughness: 0.76,
  }));
  const stoveBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.1, 1.02, 1.38)), terracottaMat);
  stoveBody.position.y = 0.51;
  stoveBody.castShadow = true;
  stoveBody.receiveShadow = true;
  const stoveTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.32, 0.1, 1.54)), ironMat);
  stoveTop.position.y = 1.05;
  const copperTrimFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.24, 0.08, 0.08)), copperMat);
  copperTrimFront.position.set(0, 0.98, 0.72);
  curryStationGroup.add(stoveBody, stoveTop, copperTrimFront);

  // 灶台正面暗红炭火炉膛格栅
  const fireboxEmberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xff6b24,
    emissive: new THREE.Color(0xff4500),
    emissiveIntensity: 1.65,
    roughness: 0.4,
  }));
  const fireboxGlow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.15, 0.46)), fireboxEmberMat);
  fireboxGlow.position.set(0, 0.42, 0.705);
  curryStationGroup.add(fireboxGlow);
  for (let b = -3; b <= 3; b++) {
    const grateBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.5, 0.04)), ironMat);
    grateBar.position.set(b * 0.16, 0.42, 0.725);
    curryStationGroup.add(grateBar);
  }

  // 灶台上方悬吊铜制集烟罩与挂勺横杆
  const hoodCone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.55, 1.85, 1.25, 4)), copperMat);
  hoodCone.rotation.y = Math.PI * 0.25;
  hoodCone.position.set(0, 3.65, -0.05);
  const hoodFlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.46, 2.8, 12)), copperMat);
  hoodFlue.position.set(0, 5.4, -0.15);
  const hoodRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.75, 0.1, 1.85)), brassMat);
  hoodRim.position.set(0, 3.04, -0.05);
  curryStationGroup.add(hoodCone, hoodFlue, hoodRim);

  // 色彩斑斓的玻璃香料罐阵列（姜黄、藏红花、肉桂、豆蔻、红椒、八角、孜然）
  const spiceRack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.18, 0.56)), darkOakMat);
  spiceRack.position.set(-1.35, 1.18, -0.18);
  curryStationGroup.add(spiceRack);

  const spiceColors = [0xf59e0b, 0xdc2626, 0x92400e, 0x15803d, 0xef4444, 0x78350f, 0xd97706];
  const jarGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.42,
  }));
  const jarGeo = tracker.geo(new THREE.CylinderGeometry(0.072, 0.075, 0.24, 10));
  const powderGeo = tracker.geo(new THREE.CylinderGeometry(0.058, 0.06, 0.16, 10));
  const corkGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.048, 0.05, 8));
  spiceColors.forEach((sc, idx) => {
    const row = idx < 4 ? 0 : 1;
    const col = idx < 4 ? idx : idx - 4;
    const jx = -1.8 + col * 0.28 + row * 0.14;
    const jz = row === 0 ? -0.28 : 0.05;
    const jy = row === 0 ? 1.38 : 1.24;

    const powder = new THREE.Mesh(powderGeo, tracker.mat(new THREE.MeshStandardMaterial({
      color: sc,
      emissive: new THREE.Color(sc),
      emissiveIntensity: 0.15,
      roughness: 0.88,
    })));
    powder.position.set(jx, jy - 0.02, jz);
    const glass = new THREE.Mesh(jarGeo, jarGlassMat);
    glass.position.set(jx, jy, jz);
    const cork = new THREE.Mesh(corkGeo, honeyOakMat);
    cork.position.set(jx, jy + 0.14, jz);
    curryStationGroup.add(powder, glass, cork);
  });

  // 右侧大木勺、陶钵与热馕篮
  const ladleHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.78, 8)), honeyOakMat);
  ladleHandle.position.set(1.42, 1.32, 0.12);
  ladleHandle.rotation.set(0.2, 0.1, -0.58);
  const ladleScoop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55)), honeyOakMat);
  ladleScoop.position.set(1.18, 1.13, 0.05);
  const naanBasket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.24, 0.14, 14)), honeyOakMat);
  naanBasket.position.set(1.56, 1.16, -0.15);
  const naanMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6b672, roughness: 0.85 }));
  for (let n = 0; n < 3; n++) {
    const naan = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.2, 0.22, 0.035, 12)), naanMat);
    naan.position.set(1.52 + n * 0.04, 1.24 + n * 0.035, -0.15);
    naan.rotation.z = -0.15 + n * 0.12;
    curryStationGroup.add(naan);
  }
  curryStationGroup.add(ladleHandle, ladleScoop, naanBasket);

  // 核心器物：沉甸甸的黄铜大炖锅（带自定义沸腾咖喱液面 Shader + 3D 翻滚气泡 + 可掀开铜锅盖）
  const potCenterY = 1.48;
  const cauldronBelly = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.76, 0.64, 0.78, 24)), copperMat);
  cauldronBelly.position.set(0, potCenterY, 0.02);
  const cauldronRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.065, 10, 28)), brassMat);
  cauldronRim.rotation.x = Math.PI * 0.5;
  cauldronRim.position.set(0, potCenterY + 0.39, 0.02);
  const handleGeo = tracker.geo(new THREE.TorusGeometry(0.16, 0.032, 8, 16, Math.PI));
  const potHandleL = new THREE.Mesh(handleGeo, brassMat);
  potHandleL.position.set(-0.78, potCenterY + 0.16, 0.02);
  potHandleL.rotation.z = Math.PI * 0.5;
  const potHandleR = new THREE.Mesh(handleGeo, brassMat);
  potHandleR.position.set(0.78, potCenterY + 0.16, 0.02);
  potHandleR.rotation.z = -Math.PI * 0.5;
  curryStationGroup.add(cauldronBelly, cauldronRim, potHandleL, potHandleR);

  // 动态巴依异国咖喱金汤 Shader 液面
  const currySoupMat = tracker.mat(new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBoil: { value: 0.45 },
      uGlow: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uBoil;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float r = length((uv - 0.5) * 2.0);
        p.z += sin(r * 14.0 - uTime * (3.5 + uBoil * 5.0)) * 0.018 * (1.0 - r * 0.6) * (0.6 + uBoil);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uBoil;
      uniform float uGlow;
      varying vec2 vUv;
      void main() {
        vec2 c = (vUv - 0.5) * 2.0;
        float r = length(c);
        float a = atan(c.y, c.x);
        float swirl = sin(a * 3.0 + r * 9.0 - uTime * (1.6 + uBoil * 2.5)) * 0.5 + 0.5;
        float spice = sin(c.x * 18.0 + uTime * 2.4) * cos(c.y * 18.0 - uTime * 2.1) * 0.5 + 0.5;
        vec3 deepAmber = vec3(0.76, 0.28, 0.04);
        vec3 goldenCurry = vec3(0.98, 0.62, 0.10);
        vec3 saffronHot = vec3(1.0, 0.85, 0.34);
        vec3 col = mix(deepAmber, goldenCurry, swirl * 0.72 + 0.22);
        col = mix(col, saffronHot, smoothstep(0.68, 0.96, spice) * (0.45 + uBoil * 0.5));
        float rimShade = smoothstep(1.0, 0.72, r);
        col *= (0.72 + 0.45 * rimShade) * uGlow;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const currySurface = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.71, 28)), currySoupMat);
  currySurface.rotation.x = -Math.PI * 0.5;
  currySurface.position.set(0, potCenterY + 0.34, 0.02);
  curryStationGroup.add(currySurface);

  // 7 颗实体 3D 翻滚咖喱气泡球
  const curryBubbles = [];
  const bubbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffb347,
    emissive: new THREE.Color(0xf97316),
    emissiveIntensity: 0.75,
    roughness: 0.15,
  }));
  const bubbleGeo = tracker.geo(new THREE.SphereGeometry(0.055, 10, 8));
  for (let i = 0; i < 7; i++) {
    const bm = new THREE.Mesh(bubbleGeo, bubbleMat);
    const ang = (i / 7) * Math.PI * 2 + 0.4;
    const rad = 0.15 + (i % 3) * 0.17;
    bm.position.set(Math.cos(ang) * rad, potCenterY + 0.33, 0.02 + Math.sin(ang) * rad);
    curryStationGroup.add(bm);
    curryBubbles.push({ mesh: bm, phase: i * 0.92, baseX: bm.position.x, baseZ: bm.position.z });
  }

  // 可平滑掀开/盖上的沉重黄铜锅盖（含拱顶与铆接提环）
  const curryLidGroup = new THREE.Group();
  curryLidGroup.position.set(0, potCenterY + 0.41, 0.02);
  const lidDome = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.76, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.42)),
    copperMat
  );
  lidDome.scale.y = 0.44;
  const lidFlange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.79, 0.81, 0.055, 24)), brassMat);
  const lidKnob = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.15, 0.032, 8, 16, Math.PI)), brassMat);
  lidKnob.position.y = 0.32;
  curryLidGroup.add(lidDome, lidFlange, lidKnob);
  curryStationGroup.add(curryLidGroup);

  // 锅口热浪扩展光环（掀盖瞬间绽放！）
  const curryWaveRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfdba74,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const curryWaveRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.55, 0.82, 28)), curryWaveRingMat);
  curryWaveRing.rotation.x = -Math.PI * 0.5;
  curryWaveRing.position.set(0, potCenterY + 0.42, 0.02);
  curryStationGroup.add(curryWaveRing);

  group.add(curryStationGroup);

  // =========================================================================
  // 2.9 砖石大壁炉（x = 13.8, z = -3.4）与炉台精雕陈设
  // =========================================================================
  const fireplace = H.createFireplace(tracker, { width: 3.1, height: 2.6, color: 0xdccab4 });
  fireplace.group.position.set(13.8, 0, -3.55);
  group.add(fireplace.group);

  // 高耸锥形烟囱壁炉胸墙 + 圣阿斯拉纹章盾 + 壁炉台烛台与柴火篮
  const chimneyBreast = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.7, 7.2, 0.92)), porcelainStoneMat);
  chimneyBreast.position.set(13.8, 6.2, -3.85);
  const chimneyTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.0, 0.24, 1.05)), darkOakMat);
  chimneyTrim.position.set(13.8, 9.5, -3.82);
  // 壁炉盾徽装饰
  const crestShield = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.55, 0.12, 0.92, 6)), brassMat);
  crestShield.rotation.x = Math.PI * 0.5;
  crestShield.position.set(13.8, 3.72, -3.32);
  const crestGem = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.22, 0)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7, roughness: 0.15 }))
  );
  crestGem.position.set(13.8, 3.75, -3.18);
  group.add(chimneyBreast, chimneyTrim, crestShield, crestGem);

  // 壁炉台面双黄铜烛台 + 旁侧木柴篮
  [-1.1, 1.1].forEach((ox) => {
    const holder = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.12, 0.32, 8)), brassMat);
    holder.position.set(13.8 + ox, 2.88, -3.45);
    const candle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.038, 0.26, 8)), creamMat);
    candle.position.set(13.8 + ox, 3.16, -3.45);
    const fl = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(0.036, 0.11, 6)),
      tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe082 }))
    );
    fl.position.set(13.8 + ox, 3.34, -3.45);
    group.add(holder, candle, fl);
  });

  const logBasket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.34, 0.44, 12)), ironMat);
  logBasket.position.set(15.85, 0.22, -3.35);
  group.add(logBasket);
  for (let l = 0; l < 4; l++) {
    const firewood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.085, 0.58, 7)), darkOakMat);
    firewood.rotation.z = Math.PI * 0.42 + (l - 1.5) * 0.12;
    firewood.position.set(15.85 + (l - 1.5) * 0.07, 0.44 + (l % 2) * 0.07, -3.35);
    group.add(firewood);
  }

  // =========================================================================
  // 2.10 牛津基督教堂学院 / 霍格沃茨级橡木长餐桌与雕花长凳阵列
  //      （厚实车花橡木桌腿 + 垂坠刺绣皇家桌旗 + Lathe 精雕银杯/银水壶 + 三头哥特银烛台）
  // =========================================================================
  const tableRunnerTex = makeCanvasTexture(512, 128, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1b356b');
    bg.addColorStop(0.14, '#7d1f2d');
    bg.addColorStop(0.5, '#8f2636');
    bg.addColorStop(0.86, '#7d1f2d');
    bg.addColorStop(1, '#1b356b');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 双道鎏金绣边
    c.fillStyle = '#e7c570';
    c.fillRect(0, 12, w, 4);
    c.fillRect(0, h - 16, w, 4);
    c.fillStyle = 'rgba(255, 243, 200, 0.65)';
    c.fillRect(0, 20, w, 2);
    c.fillRect(0, h - 22, w, 2);

    // 菱格星花锦缎暗纹
    c.strokeStyle = 'rgba(245, 212, 128, 0.55)';
    c.lineWidth = 2;
    for (let x = 24; x < w; x += 48) {
      c.beginPath();
      c.moveTo(x, h * 0.5 - 22);
      c.lineTo(x + 20, h * 0.5);
      c.lineTo(x, h * 0.5 + 22);
      c.lineTo(x - 20, h * 0.5);
      c.closePath();
      c.stroke();
      c.fillStyle = '#f5d480';
      c.beginPath();
      c.arc(x, h * 0.5, 4, 0, Math.PI * 2);
      c.fill();
    }
  }, { repeat: true });

  const tableRunnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(tableRunnerTex ? { map: tableRunnerTex } : {}),
    ...buildPbrChannels('tapestry', 3, 1, { normalScale: 0.45 }),
    color: tableRunnerTex ? 0xffffff : 0x8f2636,
    roughness: 0.82,
    metalness: 0.08,
    side: THREE.DoubleSide,
  }));

  // 共享 Lathe 车花橡木粗壮桌腿 & 长凳雕花腿（零 NaN）
  const tableBalusterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.115, 0.07),
    new THREE.Vector2(0.088, 0.13),
    new THREE.Vector2(0.132, 0.25),
    new THREE.Vector2(0.145, 0.34),
    new THREE.Vector2(0.082, 0.44),
    new THREE.Vector2(0.102, 0.50),
    new THREE.Vector2(0.078, 0.57),
    new THREE.Vector2(0.112, 0.65),
    new THREE.Vector2(0.112, 0.70),
  ], 10));
  const benchBalusterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.068, 0.05),
    new THREE.Vector2(0.052, 0.11),
    new THREE.Vector2(0.082, 0.21),
    new THREE.Vector2(0.048, 0.31),
    new THREE.Vector2(0.066, 0.38),
  ], 8));
  const tableBraceCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 0.26, 0),
    new THREE.Vector3(0.08, 0.50, 0),
    new THREE.Vector3(0.22, 0.66, 0),
    new THREE.Vector3(0.42, 0.68, 0)
  );
  const tableKneeBraceGeo = tracker.geo(new THREE.TubeGeometry(tableBraceCurve, 10, 0.036, 6, false));

  // 共享精雕餐具与三头哥特银烛台 Lathe / Tube 几何体
  const plateGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.125, 0.0),
    new THREE.Vector2(0.145, 0.012),
    new THREE.Vector2(0.188, 0.028),
    new THREE.Vector2(0.182, 0.033),
    new THREE.Vector2(0.122, 0.015),
    new THREE.Vector2(0.004, 0.013),
  ], 18));
  const gobletGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.046, 0.0),
    new THREE.Vector2(0.038, 0.014),
    new THREE.Vector2(0.014, 0.032),
    new THREE.Vector2(0.024, 0.056),
    new THREE.Vector2(0.013, 0.074),
    new THREE.Vector2(0.046, 0.098),
    new THREE.Vector2(0.056, 0.142),
    new THREE.Vector2(0.060, 0.168),
    new THREE.Vector2(0.052, 0.168),
  ], 14));
  const gobletGoldRimGeo = tracker.geo(new THREE.TorusGeometry(0.056, 0.0045, 6, 14));
  const ewerBodyGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.078, 0.0),
    new THREE.Vector2(0.064, 0.035),
    new THREE.Vector2(0.122, 0.125),
    new THREE.Vector2(0.112, 0.215),
    new THREE.Vector2(0.056, 0.285),
    new THREE.Vector2(0.068, 0.345),
    new THREE.Vector2(0.084, 0.375),
  ], 16));
  const ewerHandleGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0.06, 0.33, 0),
    new THREE.Vector3(0.17, 0.34, 0),
    new THREE.Vector3(0.19, 0.19, 0),
    new THREE.Vector3(0.11, 0.13, 0)
  ), 12, 0.012, 6, false));
  const forkGeo = tracker.geo(new THREE.BoxGeometry(0.018, 0.012, 0.19));

  // 三头精雕银/黄铜哥特烛台共享几何体
  const candStemGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.105, 0.0),
    new THREE.Vector2(0.096, 0.028),
    new THREE.Vector2(0.048, 0.072),
    new THREE.Vector2(0.026, 0.135),
    new THREE.Vector2(0.045, 0.185),
    new THREE.Vector2(0.024, 0.245),
    new THREE.Vector2(0.052, 0.305),
    new THREE.Vector2(0.064, 0.322),
  ], 12));
  const candBranchLGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 0.22, 0),
    new THREE.Vector3(-0.08, 0.17, 0),
    new THREE.Vector3(-0.16, 0.21, 0),
    new THREE.Vector3(-0.17, 0.29, 0)
  ), 12, 0.012, 6, false));
  const candBranchRGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 0.22, 0),
    new THREE.Vector3(0.08, 0.17, 0),
    new THREE.Vector3(0.16, 0.21, 0),
    new THREE.Vector3(0.17, 0.29, 0)
  ), 12, 0.012, 6, false));
  const bobecheGeo = tracker.geo(new THREE.CylinderGeometry(0.046, 0.026, 0.022, 10));
  const taperWaxGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.024, 0.18, 8));
  const taperFlameGeo = tracker.geo(new THREE.ConeGeometry(0.025, 0.082, 6));
  const candFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf78 }));

  const breadMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc98a47, roughness: 0.85 }));

  function buildRefectoryTable({ x, z, length = 4.6, depth = 1.25, placeCount = 4, includeDraft = false }) {
    const tg = new THREE.Group();
    tg.position.set(x, 0, z);

    // 厚实橡木桌面（顶面严格位于 y = 0.875，保证诺艾儿作业道具与 props.js 完美贴合）+ 线脚镶边 + 雕花桌裙
    const top = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length, 0.11, depth)), honeyOakMat);
    top.position.y = 0.82;
    top.castShadow = true;
    top.receiveShadow = true;
    const topEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length + 0.06, 0.045, depth + 0.06)), darkOakMat);
    topEdge.position.y = 0.785;
    const apron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.36, 0.13, depth - 0.22)), darkOakMat);
    apron.position.y = 0.705;
    tg.add(top, topEdge, apron);

    // 两侧重型雕花车旋双柱橡木桌腿（Trestle Balusters + 阶梯底座 + 弧形木托撑 + 纵横拉枨）
    const legSpan = length * 0.39;
    const footZOff = (depth - 0.34) * 0.36;
    [-legSpan, legSpan].forEach((lx) => {
      const footBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.08, depth - 0.06)), darkOakMat);
      footBase.position.set(lx, 0.04, 0);
      const footStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.06, depth - 0.18)), honeyOakMat);
      footStep.position.set(lx, 0.10, 0);
      const topBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.09, depth - 0.20)), darkOakMat);
      topBlock.position.set(lx, 0.72, 0);
      tg.add(footBase, footStep, topBlock);

      // 每侧双粗壮车花橡木桌腿
      [-footZOff, footZOff].forEach((lz) => {
        const bal = new THREE.Mesh(tableBalusterGeo, darkOakMat);
        bal.position.set(lx, 0.08, lz);
        bal.castShadow = true;
        tg.add(bal);
      });

      // 内倾弧形雕花木托撑
      const brace = new THREE.Mesh(tableKneeBraceGeo, honeyOakMat);
      brace.position.set(lx, 0.0, 0);
      if (lx > 0) brace.rotation.y = Math.PI;
      tg.add(brace);
    });

    // 中央厚重贯穿横枨与黄铜榫箍
    const stretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length * 0.84, 0.11, 0.14)), darkOakMat);
    stretcher.position.y = 0.22;
    [-legSpan, legSpan].forEach((lx) => {
      const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.13, 0.17)), brassMat);
      collar.position.set(lx, 0.22, 0);
      tg.add(collar);
    });
    tg.add(stretcher);

    // 皇家织锦刺绣桌旗（桌面主带 + 左右两端优雅垂坠下摆与金边流苏）
    const runnerW = Math.max(0.32, depth * 0.30);
    const runnerTop = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(length + 0.02, runnerW)), tableRunnerMat);
    runnerTop.rotation.x = -Math.PI * 0.5;
    runnerTop.position.y = 0.879;
    tg.add(runnerTop);

    const dropH = 0.36;
    const runnerDropGeo = tracker.geo(new THREE.PlaneGeometry(runnerW, dropH));
    const fringeBarGeo = tracker.geo(new THREE.BoxGeometry(0.018, 0.024, runnerW + 0.01));
    [-1, 1].forEach((side) => {
      const drop = new THREE.Mesh(runnerDropGeo, tableRunnerMat);
      drop.rotation.y = side * Math.PI * 0.5;
      drop.position.set(side * (length * 0.5 + 0.018), 0.876 - dropH * 0.5, 0);
      const fringe = new THREE.Mesh(fringeBarGeo, brassMat);
      fringe.position.set(side * (length * 0.5 + 0.02), 0.876 - dropH, 0);
      tg.add(drop, fringe);
    });

    // 前后两条配套厚实雕花橡木长凳（车花腿 + 梯形脚座 + 下横枨）
    [-depth * 0.69, depth * 0.69].forEach((bz) => {
      const seat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.24, 0.085, 0.38)), honeyOakMat);
      seat.position.set(0, 0.46, bz);
      seat.castShadow = true;
      seat.receiveShadow = true;
      const seatApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.46, 0.065, 0.28)), darkOakMat);
      seatApron.position.set(0, 0.39, bz);
      const benchStr = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length * 0.74, 0.06, 0.07)), darkOakMat);
      benchStr.position.set(0, 0.16, bz);
      tg.add(seat, seatApron, benchStr);
      [-legSpan * 0.88, legSpan * 0.88].forEach((blx) => {
        const bFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 0.055, 0.36)), darkOakMat);
        bFoot.position.set(blx, 0.028, bz);
        [-0.09, 0.09].forEach((boz) => {
          const bLeg = new THREE.Mesh(benchBalusterGeo, darkOakMat);
          bLeg.position.set(blx, 0.05, bz + boz);
          tg.add(bLeg);
        });
        tg.add(bFoot);
      });
    });

    // 精美桌面摆盘：车旋白瓷餐盘、银餐具、Lathe 精雕高脚银杯（配鎏金杯口）
    const stepX = (length - 0.9) / Math.max(1, placeCount - 1);
    for (let i = 0; i < placeCount; i++) {
      const px = placeCount === 1 ? 0 : -((length - 0.9) * 0.5) + i * stepX;
      if (includeDraft && i === 0) continue; // 预留给诺艾儿的作业草稿纸！
      [-depth * 0.28, depth * 0.28].forEach((pz) => {
        const plate = new THREE.Mesh(plateGeo, porcelainWhiteMat);
        plate.position.set(px, 0.876, pz);
        const fork = new THREE.Mesh(forkGeo, silverMat);
        fork.position.set(px - 0.23, 0.884, pz);
        const knife = new THREE.Mesh(forkGeo, silverMat);
        knife.position.set(px + 0.23, 0.884, pz);
        const goblet = new THREE.Mesh(gobletGeo, silverMat);
        goblet.position.set(px + 0.18, 0.876, pz * 0.56);
        const gRim = new THREE.Mesh(gobletGoldRimGeo, brassMat);
        gRim.rotation.x = Math.PI * 0.5;
        gRim.position.set(px + 0.18, 0.876 + 0.168, pz * 0.56);
        tg.add(plate, fork, knife, goblet, gRim);
      });
    }

    // 精雕银水壶（Lathe 壶身 + 弯把）、面包篮与小焦糖布丁碟
    const ewerGroup = new THREE.Group();
    ewerGroup.position.set(length * 0.24, 0.876, 0);
    ewerGroup.add(new THREE.Mesh(ewerBodyGeo, silverMat), new THREE.Mesh(ewerHandleGeo, brassMat));
    const basket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.18, 0.11, 12)), honeyOakMat);
    basket.position.set(-length * 0.26, 0.93, 0.04);
    const loaf = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 10, 8)), breadMat);
    loaf.scale.set(1.25, 0.65, 0.9);
    loaf.position.set(-length * 0.26, 1.0, 0.04);
    const tblPudding = buildCaramelPudding({ topR: 0.075, botR: 0.10, h: 0.105, withCherry: true, creamCount: 0 });
    tblPudding.position.set(includeDraft ? 0.68 : 0.22, 0.88, 0.02);
    tg.add(ewerGroup, basket, loaf, tblPudding);

    // 精雕三头哥特银/黄铜烛台（中心主烛 + 双弧臂侧烛）
    const candXs = includeDraft ? [0.98] : (length >= 4.4 ? [-0.92, 0.92] : [-0.1]);
    candXs.forEach((cx) => {
      const cg = new THREE.Group();
      cg.position.set(cx, 0.876, -0.02);
      const stem = new THREE.Mesh(candStemGeo, silverMat);
      const brL = new THREE.Mesh(candBranchLGeo, brassMat);
      const brR = new THREE.Mesh(candBranchRGeo, brassMat);
      cg.add(stem, brL, brR);

      [[0, 0.32], [-0.17, 0.29], [0.17, 0.29]].forEach(([ox, oy]) => {
        const bob = new THREE.Mesh(bobecheGeo, brassMat);
        bob.position.set(ox, oy, 0);
        const wax = new THREE.Mesh(taperWaxGeo, creamMat);
        wax.position.set(ox, oy + 0.095, 0);
        const fl = new THREE.Mesh(taperFlameGeo, candFlameMat);
        fl.position.set(ox, oy + 0.22, 0);
        cg.add(bob, wax, fl);
      });
      tg.add(cg);
    });

    group.add(tg);
    return tg;
  }

  // 长餐桌组 1：西侧中后排学院长餐桌（x = -14.2, z = -3.25）
  buildRefectoryTable({ x: -14.2, z: -3.25, length: 4.4, depth: 1.22, placeCount: 4 });

  // 长餐桌组 2：诺艾儿的靠窗双人据点长桌（x = 9.8, z = -0.95，与诺艾儿 x=11.4, z=-0.6 及交互点 x=9.8, z=0.2 完美咬合！）
  const noelleTable = buildRefectoryTable({ x: 9.8, z: -0.95, length: 2.65, depth: 1.05, placeCount: 2, includeDraft: true });

  // 摊开在诺艾儿桌上的「水冰魔导作业草稿纸」+ 动态羽毛笔 + 魔导算式微光层 + 黄油司康碟
  const draftPaperMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: homeworkDraftTex,
    emissiveMap: homeworkDraftTex,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.06,
    roughness: 0.82,
  }));
  const draftPaper = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.84, 0.62)), draftPaperMat);
  draftPaper.rotation.set(-Math.PI * 0.5, 0, 0.08);
  draftPaper.position.set(-0.36, 0.884, 0.05);
  noelleTable.add(draftPaper);

  // 草稿纸上方互动魔导微光晕
  const draftHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const draftHalo = new THREE.Sprite(draftHaloMat);
  draftHalo.position.set(-0.36, 1.05, 0.05);
  draftHalo.scale.set(1.2, 0.9, 1);
  noelleTable.add(draftHalo);

  // 水晶墨水瓶与可自主欢快书写的雪白羽毛笔
  const inkwell = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.04, 0.058, 0.09, 10)),
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x1e3a8a, roughness: 0.15, clearcoat: 1.0 }))
  );
  inkwell.position.set(0.16, 0.92, -0.14);
  noelleTable.add(inkwell);

  const quillGroup = new THREE.Group();
  quillGroup.position.set(0.16, 0.97, -0.14);
  const quillShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.012, 0.42, 6)), porcelainWhiteMat);
  quillShaft.position.y = 0.21;
  const quillPlume = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.052, 0.26, 6)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x7dd3fc, emissiveIntensity: 0.22, roughness: 0.6 }))
  );
  quillPlume.scale.set(1.0, 1.0, 0.32);
  quillPlume.position.y = 0.32;
  quillGroup.add(quillShaft, quillPlume);
  quillGroup.rotation.z = -0.28;
  noelleTable.add(quillGroup);

  // 一盘刚出炉的黄油司康点心
  const sconePlate = new THREE.Mesh(plateGeo, porcelainWhiteMat);
  sconePlate.position.set(0.28, 0.876, 0.24);
  noelleTable.add(sconePlate);
  for (let sc = 0; sc < 3; sc++) {
    const scone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.062, 0.055, 8)), breadMat);
    scone.position.set(0.23 + sc * 0.055, 0.922, 0.21 + (sc % 2) * 0.06);
    noelleTable.add(scone);
  }

  // 长餐桌组 3：前景左右对称长宴餐桌（z = 4.35，位于 walkBounds 外缘，构建浓郁霍格沃茨前景视差景深！）
  buildRefectoryTable({ x: -8.8, z: 4.35, length: 5.2, depth: 1.24, placeCount: 4 });
  buildRefectoryTable({ x: 7.8, z: 4.35, length: 5.2, depth: 1.24, placeCount: 4 });

  // 前景两侧极富戏剧感的哥特拱门近景石柱框架（景深第一层）
  const fgPierGeo = tracker.geo(new THREE.BoxGeometry(0.92, 10.2, 0.92));
  [-17.2, 17.2].forEach((fx) => {
    const fgPier = new THREE.Mesh(fgPierGeo, porcelainStoneMat);
    fgPier.position.set(fx, 5.1, 6.2);
    group.add(fgPier);
  });

  // =========================================================================
  // 【阶段 3：高质量化】电影级暖光布局、昼夜联动与三套持续运行环境微粒系统
  // =========================================================================

  // 补充 2 盏核心美食地标暖光（总 PointLight 数 = 3 吊灯 + 1 壁炉 + 2 地标 = 6 盏，克制且辉煌！）
  const puddingSpotLight = new THREE.PointLight(0xfbbf24, 2.8, 12.5, 1.55);
  puddingSpotLight.position.set(-1.6, 2.75, -2.55);
  group.add(puddingSpotLight);

  const curryHearthLight = new THREE.PointLight(0xf97316, 2.6, 12.0, 1.55);
  curryHearthLight.position.set(6.2, 2.25, -2.55);
  group.add(curryHearthLight);

  // 3.1 环境微粒系统 A：布丁圣地周围微闪的「甜蜜金星粉尘」（28 颗循环飘浮闪烁）
  const ambientStarCount = 28;
  const ambientStars = [];
  for (let i = 0; i < ambientStarCount; i++) {
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: goldenStarTex || worldTex.glowDisc(),
      color: i % 3 === 0 ? 0xfffbeb : 0xfde047,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    const angle = (i / ambientStarCount) * Math.PI * 2;
    const rad = 0.55 + (i % 5) * 0.38;
    const baseY = 1.25 + (i % 6) * 0.34;
    sp.position.set(-1.6 + Math.cos(angle) * rad, baseY, -3.15 + Math.sin(angle) * rad * 0.45);
    const baseScale = 0.14 + (i % 4) * 0.045;
    sp.scale.set(baseScale, baseScale, 1);
    group.add(sp);
    ambientStars.push({ sp, mat: sm, angle, rad, baseY, baseScale, speed: 0.35 + (i % 5) * 0.12, phase: i * 0.77 });
  }

  // 3.2 环境微粒系统 B：巴依异国咖喱铜锅袅袅升腾的「暖橙热雾」（32 团柔和蒸汽）
  const currySteamCount = 32;
  const currySteams = [];
  for (let i = 0; i < currySteamCount; i++) {
    const colHex = i % 3 === 0 ? 0xfdba74 : i % 3 === 1 ? 0xfde68a : 0xfb923c;
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: colHex,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    group.add(sp);
    currySteams.push({
      sp,
      mat: sm,
      life: i / currySteamCount,
      speed: 0.22 + (i % 5) * 0.055,
      angOff: (i * 2.39996) % (Math.PI * 2),
      rad: 0.12 + (i % 4) * 0.14,
    });
  }

  // 3.3 环境微粒系统 C：大壁炉上方舞动的「暖红火星微粒」（26 颗火星）
  const emberCount = 26;
  const hearthEmbers = [];
  for (let i = 0; i < emberCount; i++) {
    const em = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.leafSprite('ember'),
      color: i % 2 === 0 ? 0xff8a3d : 0xffd166,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(em);
    group.add(sp);
    hearthEmbers.push({
      sp,
      mat: em,
      life: i / emberCount,
      speed: 0.38 + (i % 5) * 0.09,
      offsetX: ((i % 7) - 3) * 0.24,
      offsetZ: ((i % 3) - 1) * 0.16,
      phase: i * 1.13,
    });
  }

  // =========================================================================
  // 【阶段 4：创意化】2 大独创核心动态特效 + 5 项剧情微交互 + 诺艾儿 NPC 彩蛋
  // =========================================================================

  // 4.1 核心亮点 ① 状态与 55 颗「布丁庆典甜蜜金星爆发」粒子池
  let puddingBounceActive = false;
  let puddingBounceT = 0;
  let puddingFlash = 0;
  let puddingMsgIdx = 0;
  const puddingMessages = [
    '✦ 布丁圣地庆典！三层黄金焦糖布丁塔 Q 弹晃动，浓郁蛋奶香与微苦流心焦糖直击灵魂——「这才是转生异世界的终极幸福啊！」',
    '✦ 顶层特大号皇家焦糖布丁在暖灯下泛起蜂蜜流金光泽，舀起一勺入口即化，甜蜜金星在舌尖绽放！',
    '✦ 食堂大厨骄傲地擦了擦围裙：「今天这批焦糖布丁用了北境鲜牛乳，希尔维亚同学要再来一小碟吗？」',
  ];

  const burstStarCount = 55;
  const burstStars = [];
  for (let i = 0; i < burstStarCount; i++) {
    const colHex = i % 3 === 0 ? 0xfef08a : i % 3 === 1 ? 0xfbbf24 : 0xfffbeb;
    const mat = tracker.mat(new THREE.SpriteMaterial({
      map: goldenStarTex || worldTex.glowDisc(),
      color: colHex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(mat);
    sp.visible = false;
    group.add(sp);
    burstStars.push({
      sp,
      mat,
      active: false,
      age: 0,
      maxAge: 2.2,
      vx: 0,
      vy: 0,
      vz: 0,
      spin: 0,
      scale: 0.28,
    });
  }

  function spawnPuddingStarBurst() {
    for (let i = 0; i < burstStarCount; i++) {
      const p = burstStars[i];
      const theta = (i / burstStarCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const spd = 1.4 + Math.random() * 2.8;
      p.active = true;
      p.age = 0;
      p.maxAge = 1.75 + Math.random() * 1.15;
      p.vx = Math.cos(theta) * spd;
      p.vy = 2.4 + Math.random() * 2.9;
      p.vz = Math.sin(theta) * spd * 0.65 + 0.5;
      p.spin = (Math.random() - 0.5) * 7.0;
      p.scale = 0.22 + Math.random() * 0.24;
      p.sp.position.set(-1.6 + (Math.random() - 0.5) * 0.45, 2.35 + Math.random() * 0.25, -3.15 + (Math.random() - 0.5) * 0.35);
      p.sp.scale.set(p.scale, p.scale, 1);
      p.sp.visible = true;
      p.mat.opacity = 1.0;
    }
  }

  // 4.2 核心亮点 ② 状态与 70 粒「巴依异国咖喱香料光雾漩涡」粒子池
  let curryLidOpen = false;
  let curryLidProgress = 0; // 0 = 盖上, 1 = 完全掀开侧悬
  let curryWaveAge = 99;
  let curryMsgIdx = 0;
  const curryOpenMessages = [
    '✦ 掀开沉重的黄铜锅盖！浓郁炽热的姜黄、藏红花与肉桂香气喷薄而出，满厅瞬间弥漫《异国之味》的黄金暖雾！',
    '✦ 锅内巴依异国咖喱金汤剧烈咕嘟翻涌，辛香与椰奶醇厚交织——阿俊在后厨挥着大木勺大喊：「刚熬出第一锅，快趁热盛一碗！」',
    '✦ 暖橙色香料光雾化作金色漩涡冲向彩窗穹顶，连隔壁桌啃面包的学员都忍不住探头深吸了一口气！',
  ];

  const vortexCount = 70;
  const curryVortex = [];
  const vortexPalette = [0xf97316, 0xfb923c, 0xfacc15, 0xfdba74, 0xea580c];
  for (let i = 0; i < vortexCount; i++) {
    const mat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: vortexPalette[i % vortexPalette.length],
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(mat);
    sp.visible = false;
    group.add(sp);
    curryVortex.push({
      sp,
      mat,
      active: false,
      age: 0,
      maxAge: 2.6,
      angle: 0,
      angVel: 0,
      radStart: 0.2,
      radGrow: 0.6,
      vy: 1.5,
      baseScale: 0.6,
    });
  }

  function spawnCurrySpiceVortex() {
    curryWaveAge = 0;
    for (let i = 0; i < vortexCount; i++) {
      const v = curryVortex[i];
      v.active = true;
      v.age = -Math.random() * 0.48; // 交错喷涌，形成连绵螺旋雾柱
      v.maxAge = 2.0 + Math.random() * 1.35;
      v.angle = (i / vortexCount) * Math.PI * 6 + Math.random() * 0.5;
      v.angVel = 2.2 + Math.random() * 2.1;
      v.radStart = 0.12 + Math.random() * 0.45;
      v.radGrow = 0.75 + Math.random() * 1.15;
      v.vy = 1.45 + Math.random() * 1.45;
      v.baseScale = 0.55 + Math.random() * 0.75;
      v.sp.visible = false;
      v.mat.opacity = 0;
    }
  }

  // 4.3 其余三项微交互动画状态
  let blackboardFlash = 0;
  let blackboardMsgIdx = 0;
  const blackboardLines = [
    '黑板菜单：「今日限量 皇家焦糖鸡蛋布丁 下午四点半新鲜出炉，先到先得！」',
    '黑板菜单：「阿俊主厨新研·巴依异国黄金咖喱，搭配手拍黄油烤馕，暖胃驱寒绝配！」',
    '黑板角落粉笔字：「温馨提示：请勿在布丁塔前施放冰系保鲜咒——上次布丁被冻成砖头差点崩断银勺！」',
    '黑板菜单：「靠窗茶歇套餐：伯爵红茶一壶 + 刚出炉黄油司康三枚，附赠温暖夕阳一份。」',
  ];

  let quillWriteTimer = 0;
  let draftGlowBoost = 0;
  let homeworkMsgIdx = 0;
  const homeworkLines = [
    '羽毛笔在草稿纸上欢快轻点，水汽凝结公式泛起淡蓝微光——角落里诺艾儿偷偷画的小布丁正冲你眨眼！',
    '你一边啃着酥香黄油司康，一边帮诺艾儿补全三重冰晶折射算式；诺艾儿小声嘟囔：「写完最后两行我们就去抢第二轮布丁！」',
    '安娜·贝尔导师的随堂作业笔记被工整填满，纸角沾着淡淡的伯爵红茶香与焦糖气息，是学院里最悠闲惬意的午后。',
  ];

  let hearthEmberBoost = 0;

  // 4.4 为 5 项微交互统一构建发光地面标记（均按帧呼吸旋转）
  const interactMarkers = [];
  function addInteractMarker(x, z, color = 0xfde68a) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    interactMarkers.push(mk);
    return mk;
  }

  addInteractMarker(-1.6, -1.5, 0xfde68a); // 亮点① 布丁圣地
  addInteractMarker(6.2, -1.5, 0xfde68a);  // 亮点② 巴依异国咖喱
  addInteractMarker(-6.2, -1.7, 0xfde68a); // 微交互③ 今日特供黑板菜单
  addInteractMarker(9.8, 0.2, 0xfde68a);   // 微交互④ 诺艾儿靠窗作业桌
  addInteractMarker(13.8, -1.5, 0xfde68a); // 微交互⑤ 食堂大壁炉

  const interactables = [
    {
      id: 'pudding_sanctuary',
      label: '布丁圣地·黄金焦糖布丁塔',
      prompt: '按 [E] 触发「布丁圣地」特大号皇家焦糖布丁庆典',
      x: -1.6,
      z: -1.5,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        puddingBounceActive = true;
        puddingBounceT = 0;
        puddingFlash = 1.0;
        spawnPuddingStarBurst();
        playSfx('chime');
        playSfx('crystal');
        triggerAtmospherePulse({ color: 0xfbbf24, intensity: 6.8, x: -1.6, y: 2.8, z: -2.4 });
        notify(puddingMessages[puddingMsgIdx % puddingMessages.length], 4200);
        puddingMsgIdx++;
      },
    },
    {
      id: 'bayi_curry_cauldron',
      label: '第一锅巴依异国咖喱',
      prompt: '按 [E] 掀开 / 盖上「第一锅巴依异国咖喱」黄铜锅盖',
      x: 6.2,
      z: -1.5,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        curryLidOpen = !curryLidOpen;
        playSfx('fire');
        playSfx('water');
        triggerAtmospherePulse({ color: 0xf97316, intensity: 6.5, x: 6.2, y: 2.8, z: -2.4 });
        if (curryLidOpen) {
          spawnCurrySpiceVortex();
          notify(curryOpenMessages[curryMsgIdx % curryOpenMessages.length], 4400);
          curryMsgIdx++;
        } else {
          notify('你轻轻盖回温热的黄铜锅盖，留住小火慢炖的异国香料精髓，空气中仍久久萦绕着诱人的黄金咖喱香！', 3800);
        }
      },
    },
    {
      id: 'special_menu_blackboard',
      label: '查看今日特供黑板菜单',
      prompt: '按 [E] 细读今日特供黑板菜单',
      x: -6.2,
      z: -1.7,
      radius: 1.95,
      onInteract({ notify, playSfx }) {
        blackboardFlash = 1.0;
        playSfx('paper');
        notify(blackboardLines[blackboardMsgIdx % blackboardLines.length], 4200);
        blackboardMsgIdx++;
      },
    },
    {
      id: 'noelle_study_table',
      label: '靠窗长桌·与诺艾儿合写作业草稿',
      prompt: '按 [E] 与诺艾儿合写水冰魔导作业草稿',
      x: 9.8,
      z: 0.2,
      radius: 1.65,
      onInteract({ notify, playSfx }) {
        quillWriteTimer = 3.2;
        draftGlowBoost = 1.0;
        playSfx('paper');
        playSfx('chime');
        notify(homeworkLines[homeworkMsgIdx % homeworkLines.length], 4300);
        homeworkMsgIdx++;
      },
    },
    {
      id: 'cafeteria_fireplace',
      label: '在食堂大壁炉边烤火暖手',
      prompt: '按 [E] 在食堂大壁炉边添柴暖手',
      x: 13.8,
      z: -1.5,
      radius: 2.0,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fireplace.stoke(1.8);
        hearthEmberBoost = 1.0;
        playSfx('fire');
        triggerAtmospherePulse({ color: 0xff7b29, intensity: 4.8, x: 13.8, y: 2.2, z: -2.4 });
        notify('炉中橡木柴火噼啪爆响，橘红暖意裹住微凉的指尖，窗外寒意被彻底隔绝在这座飘满焦糖与咖喱香的大厅之外。', 4000);
      },
    },
  ];

  // 4.5 NPC 彩蛋：靠窗热情占座的诺艾儿
  const npcs = [
    {
      spriteId: 'noelle',
      name: '诺艾儿',
      x: 11.4,
      z: -0.6,
      facing: -1,
      height: 2.34,
      greeting: '希尔维亚！快坐快坐，我帮你占好靠窗位置啦——今天甜品台刚端出特大号焦糖布丁，还有阿俊那锅香到不行的异国咖喱！',
    },
  ];

  // =========================================================================
  // 【阶段 5：检查】逐帧物理/光影/昼夜天气联动 update() 与零泄漏 dispose()
  // =========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(dt || 0.016, 0.08);
    const sunFactor = env.sunFactor ?? 0.3;
    const duskFactor = env.duskFactor ?? 1.0;
    const nightFactor = env.nightFactor ?? 0.25;
    const rainIntensity = env.rainIntensity ?? 0;
    const fogDensity = env.fogDensity ?? 0;
    const windStrength = env.windStrength ?? 0.22;
    const lightningFlash = env.lightningFlash ?? 0;
    const playerX = env.playerX ?? 0;
    const playerZ = env.playerZ ?? 0;
    const safeEnv = {
      sunFactor,
      duskFactor,
      nightFactor,
      rainIntensity,
      fogDensity,
      windStrength,
      lightningFlash,
      playerX,
      playerZ,
    };

    // 1. 哥特彩窗与 5 道丁达尔光柱昼夜联动
    for (let i = 0; i < gothicWindows.length; i++) {
      gothicWindows[i].update(elapsed, safeEnv);
    }

    // 2. 吊灯烛火 & 壁炉火光随黄昏/夜晚倍增温馨暖度
    const warmBoost = 0.78 + duskFactor * 0.45 + nightFactor * 0.65 + fogDensity * 0.22 + lightningFlash * 0.15;
    for (let i = 0; i < chandeliers.length; i++) {
      chandeliers[i].setBoost(warmBoost);
      chandeliers[i].update(elapsed);
    }
    fireplace.update(elapsed);

    // 3. 四分院挂旗随室内暖流与风力轻摆
    const bannerSway = 0.032 + windStrength * 0.055;
    for (let i = 0; i < houseBanners.length; i++) {
      const b = houseBanners[i];
      const prox = Math.max(0, 1 - Math.abs(playerX - b.group.position.x) / 4.5);
      b.cloth.rotation.x = Math.sin(elapsed * (1.35 + windStrength * 1.4) + b.phase) * (bannerSway + prox * 0.04);
      b.cloth.rotation.z = Math.cos(elapsed * 0.95 + b.phase) * (bannerSway * 0.45);
    }

    // 4. 出口与微交互地面符印呼吸旋转
    for (let i = 0; i < portalMarkers.length; i++) {
      portalMarkers[i].update(elapsed + i * 0.45);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.62);
    }
    for (let i = 0; i < portalArchHalos.length; i++) {
      portalArchHalos[i].opacity = (0.34 + nightFactor * 0.25 + duskFactor * 0.14) * (0.9 + 0.1 * Math.sin(elapsed * 2.4 + i));
    }

    // 5. 亮点 ①：布丁塔 Q 弹体积守恒弹性阻尼震荡 + 流金高光 + 55 颗金星爆发物理
    if (puddingBounceActive) {
      puddingBounceT += safeDt;
      const decay = Math.exp(-3.1 * puddingBounceT);
      const osc = Math.cos(17.5 * puddingBounceT);
      const sy = Math.max(0.68, 1.0 + 0.34 * decay * osc);
      const sxz = 1.0 / Math.sqrt(sy);
      heroCrownPudding.scale.set(sxz, sy, sxz);
      heroCrownPudding.position.y = 0.98 + Math.max(0, Math.sin(17.5 * puddingBounceT)) * 0.11 * decay;

      // 中层与底层跟随轻柔 Q 弹微颤
      const syMid = Math.max(0.84, 1.0 + 0.14 * decay * Math.cos(16.0 * puddingBounceT - 0.5));
      const sxzMid = 1.0 / Math.sqrt(syMid);
      puddingTier2.scale.set(sxzMid, syMid, sxzMid);
      const syBot = Math.max(0.91, 1.0 + 0.07 * decay * Math.cos(14.5 * puddingBounceT - 1.0));
      const sxzBot = 1.0 / Math.sqrt(syBot);
      puddingTier1.scale.set(sxzBot, syBot, sxzBot);

      // 8 碟外围小布丁也齐刷刷欢快微颤
      for (let i = 0; i < miniPuddings.length; i++) {
        const ms = 1.0 + 0.16 * decay * Math.cos(19.0 * puddingBounceT - i * 0.4);
        miniPuddings[i].scale.set(1 / Math.sqrt(ms), ms, 1 / Math.sqrt(ms));
      }

      if (puddingBounceT > 2.4) {
        puddingBounceActive = false;
        heroCrownPudding.scale.set(1, 1, 1);
        heroCrownPudding.position.y = 0.98;
        puddingTier2.scale.set(1, 1, 1);
        puddingTier1.scale.set(1, 1, 1);
        for (let i = 0; i < miniPuddings.length; i++) miniPuddings[i].scale.set(1, 1, 1);
      }
    } else {
      // 待机时极柔和的布丁光泽呼吸
      const idleBreath = 1.0 + Math.sin(elapsed * 2.2) * 0.012;
      heroCrownPudding.scale.set(1 / Math.sqrt(idleBreath), idleBreath, 1 / Math.sqrt(idleBreath));
    }

    puddingFlash = Math.max(0, puddingFlash - safeDt * 0.65);
    const puddingProx = Math.max(0, 1 - Math.hypot(playerX - (-1.6), playerZ - (-1.5)) / 5.5);
    caramelMat.emissiveIntensity = 0.30 + puddingFlash * 1.15 + 0.08 * Math.sin(elapsed * 3.1);
    custardMat.emissiveIntensity = 0.34 + puddingFlash * 0.65 + duskFactor * 0.08;
    signFaceMat.emissiveIntensity = 0.62 + duskFactor * 0.25 + nightFactor * 0.35 + puddingFlash * 0.55;
    puddingGlowSpriteMat.opacity = 0.38 + duskFactor * 0.16 + nightFactor * 0.2 + puddingFlash * 0.42;
    puddingSpotLight.intensity = (2.35 + duskFactor * 0.7 + nightFactor * 0.95 + puddingProx * 0.45 + puddingFlash * 2.6) * (0.96 + 0.04 * Math.sin(elapsed * 5.2));

    // 55 颗爆发金星粒子物理更新
    for (let i = 0; i < burstStarCount; i++) {
      const p = burstStars[i];
      if (!p.active) continue;
      p.age += safeDt;
      if (p.age >= p.maxAge) {
        p.active = false;
        p.sp.visible = false;
        continue;
      }
      p.vy -= 2.45 * safeDt; // 优雅低重力飘落
      p.vx *= 1 - safeDt * 0.55;
      p.vz *= 1 - safeDt * 0.55;
      p.sp.position.x += p.vx * safeDt;
      p.sp.position.y += p.vy * safeDt;
      p.sp.position.z += p.vz * safeDt;
      if (p.sp.position.y < 0.25) {
        p.sp.position.y = 0.25;
        p.vy *= -0.35;
      }
      p.mat.rotation += p.spin * safeDt;
      const tNorm = p.age / p.maxAge;
      const twinkle = 0.72 + 0.28 * Math.sin(elapsed * 18 + i * 1.7);
      p.mat.opacity = Math.sin(tNorm * Math.PI) * twinkle;
      const sc = p.scale * (0.65 + 0.55 * (1 - tNorm));
      p.sp.scale.set(sc, sc, 1);
    }

    // 布丁圣地环境甜蜜金星粉尘
    for (let i = 0; i < ambientStarCount; i++) {
      const a = ambientStars[i];
      const ang = a.angle + elapsed * a.speed;
      a.sp.position.x = -1.6 + Math.cos(ang) * a.rad;
      a.sp.position.y = a.baseY + Math.sin(elapsed * 1.9 + a.phase) * 0.22;
      a.sp.position.z = -3.15 + Math.sin(ang) * a.rad * 0.42;
      const tw = 0.42 + 0.58 * Math.sin(elapsed * 4.4 + a.phase);
      a.mat.opacity = tw * (0.52 + duskFactor * 0.22 + nightFactor * 0.28 + puddingFlash * 0.35);
      const s = a.baseScale * (0.8 + tw * 0.45);
      a.sp.scale.set(s, s, 1);
    }

    // 6. 亮点 ②：巴依异国咖喱黄铜锅盖平滑启闭 + 沸腾金汤 + 气泡 + 70 粒香料光雾漩涡
    const targetOpen = curryLidOpen ? 1.0 : 0.0;
    curryLidProgress += (targetOpen - curryLidProgress) * (1 - Math.exp(-safeDt * 4.8));

    // 锅盖平滑抬升 -> 优雅侧悬；盖合时因锅内热气微微抖动
    const rattle = (1 - curryLidProgress) * Math.sin(elapsed * 22.0) * 0.008;
    const liftArc = Math.sin(curryLidProgress * Math.PI) * 0.42;
    curryLidGroup.position.set(
      curryLidProgress * 0.96,
      potCenterY + 0.41 + curryLidProgress * 0.62 + liftArc + Math.abs(rattle),
      0.02 - curryLidProgress * 0.28
    );
    curryLidGroup.rotation.set(
      curryLidProgress * 0.22,
      curryLidProgress * 0.35,
      -curryLidProgress * 0.68 + rattle * 2.2
    );

    // 咖喱汤沸腾 Shader 与 3D 翻滚气泡
    const boilLevel = 0.38 + curryLidProgress * 0.92;
    currySoupMat.uniforms.uTime.value = elapsed;
    currySoupMat.uniforms.uBoil.value = boilLevel;
    currySoupMat.uniforms.uGlow.value = 0.95 + curryLidProgress * 0.35 + duskFactor * 0.1;

    for (let i = 0; i < curryBubbles.length; i++) {
      const b = curryBubbles[i];
      const cyc = (elapsed * (1.1 + boilLevel * 1.45) + b.phase) % 1.0;
      const pop = Math.sin(cyc * Math.PI);
      b.mesh.position.set(b.baseX, potCenterY + 0.32 + cyc * 0.09, b.baseZ);
      const bs = (0.35 + pop * 0.95) * (0.75 + curryLidProgress * 0.55);
      b.mesh.scale.setScalar(bs);
      b.mesh.visible = pop > 0.08;
    }

    // 灶台炭火与咖喱区暖橙灯
    const curryProx = Math.max(0, 1 - Math.hypot(playerX - 6.2, playerZ - (-1.5)) / 5.5);
    fireboxEmberMat.emissiveIntensity = 1.35 + Math.sin(elapsed * 9.5) * 0.32 + curryLidProgress * 0.45;
    curryHearthLight.intensity = (2.15 + duskFactor * 0.65 + nightFactor * 0.9 + curryProx * 0.4 + curryLidProgress * 1.5) * (0.94 + 0.06 * Math.sin(elapsed * 8.1));

    // 锅口热浪扩展光环
    if (curryWaveAge < 1.35) {
      curryWaveAge += safeDt;
      const wn = curryWaveAge / 1.35;
      const ws = 1.0 + wn * 2.4;
      curryWaveRing.scale.set(ws, ws, 1);
      curryWaveRing.position.y = potCenterY + 0.42 + wn * 0.75;
      curryWaveRingMat.opacity = (1 - wn) * 0.75;
    } else {
      curryWaveRingMat.opacity = 0;
    }

    // 持续运行的咖喱铜锅暖橙热雾
    const steamIntensity = 0.32 + curryLidProgress * 0.68;
    for (let i = 0; i < currySteamCount; i++) {
      const st = currySteams[i];
      st.life = (st.life + safeDt * st.speed * (0.75 + curryLidProgress * 0.85)) % 1.0;
      const ang = st.angOff + elapsed * (0.9 + curryLidProgress * 1.1) + st.life * 2.4;
      const r = st.rad * (0.55 + st.life * (1.2 + curryLidProgress * 0.9));
      st.sp.position.set(
        6.2 + Math.cos(ang) * r,
        1.92 + st.life * (1.65 + curryLidProgress * 1.25),
        -3.18 + Math.sin(ang) * r * 0.65
      );
      const sc = (0.34 + st.life * (0.75 + curryLidProgress * 0.65));
      st.sp.scale.set(sc, sc, 1);
      st.mat.opacity = Math.sin(st.life * Math.PI) * 0.32 * steamIntensity;
    }

    // 70 粒开盖香料光雾漩涡
    for (let i = 0; i < vortexCount; i++) {
      const v = curryVortex[i];
      if (!v.active) continue;
      v.age += safeDt;
      if (v.age < 0) continue;
      if (v.age >= v.maxAge) {
        if (curryLidOpen && i % 2 === 0) {
          // 锅盖敞开期间保留半数漩涡轻盈续燃，保持浓郁飘香氛围
          v.age = 0;
        } else {
          v.active = false;
          v.sp.visible = false;
          continue;
        }
      }
      v.sp.visible = true;
      const tn = v.age / v.maxAge;
      const ang = v.angle + v.angVel * v.age;
      const rad = v.radStart + tn * v.radGrow;
      v.sp.position.set(
        6.2 + Math.cos(ang) * rad,
        1.95 + v.age * v.vy,
        -3.18 + Math.sin(ang) * rad * 0.72
      );
      const sc = v.baseScale * (0.45 + tn * 1.55);
      v.sp.scale.set(sc, sc, 1);
      v.mat.opacity = Math.sin(tn * Math.PI) * 0.52;
    }

    // 7. 壁炉暖红火星环境微粒
    hearthEmberBoost = Math.max(0, hearthEmberBoost - safeDt * 0.55);
    for (let i = 0; i < emberCount; i++) {
      const eb = hearthEmbers[i];
      eb.life = (eb.life + safeDt * eb.speed * (1.0 + hearthEmberBoost * 0.9)) % 1.0;
      const swayX = Math.sin(elapsed * 3.8 + eb.phase) * 0.22;
      eb.sp.position.set(
        13.8 + eb.offsetX + swayX,
        0.55 + eb.life * (2.3 + hearthEmberBoost * 1.2),
        -3.32 + eb.offsetZ + Math.cos(elapsed * 2.9 + eb.phase) * 0.1
      );
      const sc = (0.12 + (1 - eb.life) * 0.15) * (1 + hearthEmberBoost * 0.45);
      eb.sp.scale.set(sc, sc, 1);
      eb.mat.opacity = Math.sin(eb.life * Math.PI) * (0.72 + nightFactor * 0.2 + hearthEmberBoost * 0.25);
    }

    // 8. 黑板顶灯闪亮与诺艾儿桌面羽毛笔自动书写动画
    blackboardFlash = Math.max(0, blackboardFlash - safeDt * 1.15);
    const bbPulse = 1.0 + blackboardFlash * 1.45 * (0.85 + 0.15 * Math.sin(elapsed * 22));
    bbBulbMat.emissiveIntensity = (1.5 + duskFactor * 0.5 + nightFactor * 0.8) * bbPulse;
    bbLampHaloMat.opacity = Math.min(0.95, (0.42 + duskFactor * 0.18 + nightFactor * 0.25) * bbPulse);
    bbFaceMat.emissiveIntensity = 0.18 + blackboardFlash * 0.45;

    if (quillWriteTimer > 0) {
      quillWriteTimer = Math.max(0, quillWriteTimer - safeDt);
      const wt = elapsed * 10.5;
      quillGroup.position.set(
        -0.36 + Math.sin(wt * 0.35) * 0.24,
        0.92 + Math.abs(Math.sin(wt)) * 0.055,
        0.04 + Math.cos(wt * 0.5) * 0.14
      );
      quillGroup.rotation.set(Math.sin(wt) * 0.16, 0, -0.32 + Math.cos(wt * 1.2) * 0.18);
    } else {
      // 平滑归位至墨水瓶旁
      quillGroup.position.x += (0.16 - quillGroup.position.x) * (1 - Math.exp(-safeDt * 5.0));
      quillGroup.position.y += (0.97 - quillGroup.position.y) * (1 - Math.exp(-safeDt * 5.0));
      quillGroup.position.z += (-0.14 - quillGroup.position.z) * (1 - Math.exp(-safeDt * 5.0));
      quillGroup.rotation.set(0, 0, -0.28 + Math.sin(elapsed * 1.8) * 0.03);
    }

    draftGlowBoost = Math.max(0, draftGlowBoost - safeDt * 0.42);
    draftPaperMat.emissiveIntensity = 0.05 + draftGlowBoost * 0.65 + nightFactor * 0.08 + sunFactor * 0.02;
    draftHaloMat.opacity = 0.06 + draftGlowBoost * 0.52 * (0.85 + 0.15 * Math.sin(elapsed * 6.0));
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs,
    update,
    dispose,
  };
}
