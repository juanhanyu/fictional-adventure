/**
 * js/world3d/layers/hallway/far.js
 * Step B 远景层专精增强 — 公爵府 · 祖先画廊长廊（hallway）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. 后墙 5 扇哥特高窗与露台/中庭双法式拱门实景透窗开孔 + 深石窗框内壁（dispose 完整复原）
 * 2. 长廊后墙外侧（全弧严格 z < backWallZ - 1.2）微弧全景画幅 hallway_far.webp + 窗外露台雪瓷栏杆与冷雾远景层次
 * 3. 沿 5 扇哥特高窗及双拱门斜射入廊的多层冰蓝/暖金体积光尘（H.createSunbeamDustMotes）+ 窗外漂雪/星尘微光 + 深廊余光
 * 4. 实时响应昼夜（dawn/dusk/night）、闪电、风速、相机视差及 hallway.js「火夜记忆回响」双形态无缝切换
 */

const BACK_WALL_Z = -3.56;

// 与 hallway.js 中 5 扇极简贵族冰晶菱格铅条高窗完全对齐的精确规格
const GOTHIC_WINDOWS = [
  { x: -18.2, y: 6.7, w: 2.4, h: 3.2, theme: 'minimal', az: 0.18 },
  { x: -8.6, y: 6.7, w: 2.5, h: 3.2, theme: 'minimal', az: 0.12 },
  { x: 1.4, y: 7.40, w: 2.9, h: 2.92, theme: 'minimal', az: 0.0 },
  { x: 11.4, y: 6.7, w: 2.5, h: 3.2, theme: 'minimal', az: -0.14 },
  { x: 19.6, y: 6.7, w: 2.35, h: 3.2, theme: 'minimal', az: -0.2 },
];

// 与 hallway.js 中露台法式门(-3.6)与中庭花园大拱门(1.4)严格内缩防漏缝的拱门净口规格
const LOWER_ARCH_OPENINGS = [
  { id: 'balcony', cx: -3.6, halfW: 1.02, springY: 3.25, radius: 1.02, clipTopY: 4.32 },
  { id: 'garden', cx: 1.4, halfW: 1.3, springY: 3.55, radius: 1.3, clipTopY: 4.60 },
];

export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx;
  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -17.5, maxX: 17.5 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'hallway_layer_far';

  // 用于 dispose() 时 100% 无损恢复 hallway.js 原始可见性与材质属性
  const restorers = [];

  // ---------------------------------------------------------------------------
  // 1. 探测 hallway.js 既有后墙、高窗玻璃与双拱门景深面，执行无损实景透窗改造
  // ---------------------------------------------------------------------------
  const found = {
    backClerestory: null,
    backDamask: null,
    backWainscot: null,
    baseboard: null,
    chairRail: null,
    chairGold: null,
    midCornice: null,
    midGold: null,
    gothicPanes: [],
    vistaPlanes: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      if (obj.name === 'hallway_midCornice') {
        found.midCornice = obj;
        return;
      }
      if (obj.name === 'hallway_midGold') {
        found.midGold = obj;
        return;
      }
      if (obj.name === 'hallway_gothic_lancet_pane') {
        found.gothicPanes.push(obj);
        return;
      }

      if (gType === 'BoxGeometry' && (Math.abs((params.width || 0) - 53.4) < 0.15 || Math.abs((params.width || 0) - 51.1) < 0.15)) {
        const h = params.height || 0;
        if (Math.abs(h - 5.1) < 0.08 && Math.abs(tmpWorld.y - 7.15) < 0.1) {
          found.backClerestory = obj;
        } else if (Math.abs(h - 2.95) < 0.08 && Math.abs(tmpWorld.y - 3.125) < 0.1) {
          found.backDamask = obj;
        } else if (Math.abs(h - 1.65) < 0.08 && Math.abs(tmpWorld.y - 0.825) < 0.1) {
          found.backWainscot = obj;
        } else if (Math.abs(h - 0.32) < 0.04 && Math.abs(tmpWorld.y - 0.16) < 0.06) {
          found.baseboard = obj;
        } else if (Math.abs(h - 0.16) < 0.04 && Math.abs(tmpWorld.y - 1.68) < 0.06) {
          found.chairRail = obj;
        } else if (Math.abs(h - 0.045) < 0.02 && Math.abs(tmpWorld.y - 1.77) < 0.06) {
          found.chairGold = obj;
        } else if (Math.abs(h - 0.24) < 0.04 && Math.abs(tmpWorld.y - 4.58) < 0.06) {
          found.midCornice = obj;
        } else if (Math.abs(h - 0.06) < 0.025 && Math.abs(tmpWorld.y - 4.725) < 0.06) {
          found.midGold = obj;
        }
        return;
      }

      if (
        (gType === 'PlaneGeometry' || gType === 'ShapeGeometry') &&
        obj.material &&
        (obj.material.isMeshStandardMaterial || obj.material.isMeshPhysicalMaterial) &&
        obj.material.emissiveMap &&
        tmpWorld.y > 5.0 &&
        Math.abs(tmpWorld.z - (-3.32)) < 0.25
      ) {
        found.gothicPanes.push(obj);
        return;
      }

      if (
        gType === 'PlaneGeometry' &&
        obj.material &&
        obj.material.isShaderMaterial &&
        obj.material.uniforms &&
        obj.material.uniforms.uFireMix
      ) {
        found.vistaPlanes.push(obj);
      }
    });
  }

  // 共享深石窗框内壁与冷调建筑石材材质（哑光颗粒石面 roughness=0.74，彻底消除塑料反光）
  const farPlasterNorm = worldTex && worldTex.normals ? worldTex.normals.plaster : null;
  const farPlasterRough = worldTex && worldTex.roughness ? worldTex.roughness.plaster : null;
  const farMarbleNorm = worldTex && worldTex.normals ? worldTex.normals.marble : null;
  const farMarbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const farIronNorm = worldTex && worldTex.normals ? worldTex.normals.iron : null;
  const farIronRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;
  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe5f2,
    ...(farPlasterNorm ? { normalMap: farPlasterNorm, normalScale: new THREE.Vector2(0.46, 0.46) } : {}),
    ...(farPlasterRough ? { roughnessMap: farPlasterRough } : {}),
    roughness: 0.74,
    metalness: 0.03,
    side: THREE.DoubleSide,
  }));
  const revealTrimGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8bc7a,
    ...(farIronNorm ? { normalMap: farIronNorm, normalScale: new THREE.Vector2(0.30, 0.30) } : {}),
    ...(farIronRough ? { roughnessMap: farIronRough } : {}),
    roughness: 0.28,
    metalness: 0.90,
    envMapIntensity: 1.35,
  }));
  const archGlassSheenMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.12,
    roughness: 0.1,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  }));

  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // 1a. 高窗层后墙精准开孔（保留原石墙材质与 1:1 无缝 UV 平铺，5 扇高窗全开透窗）
  if (found.backClerestory) {
    hideTemporarily(found.backClerestory);

    const wallMinX = -26.7;
    const wallWidth = 53.4;
    const wallMinY = 4.6;
    const wallHeight = 5.1;

    const gar = LOWER_ARCH_OPENINGS[1];
    const garNotchAng = Math.asin((wallMinY - gar.springY) / gar.radius);
    const garNotchDx = gar.radius * Math.cos(garNotchAng);

    const clereShape = new THREE.Shape();
    clereShape.moveTo(wallMinX, wallMinY);
    // 沿中庭花园大拱门扇窗顶弧（y = 4.60..4.85）精准挖出半圆拱缺口，完整透出拱顶扇窗！
    clereShape.lineTo(gar.cx - garNotchDx, wallMinY);
    clereShape.absarc(gar.cx, gar.springY, gar.radius, Math.PI - garNotchAng, garNotchAng, true);
    clereShape.lineTo(wallMinX + wallWidth, wallMinY);
    clereShape.lineTo(wallMinX + wallWidth, wallMinY + wallHeight);
    clereShape.lineTo(wallMinX, wallMinY + wallHeight);
    clereShape.closePath();

    const revealDepth = 0.56;
    const revealCenterZ = -3.60;
    const revealThick = 0.09;

    for (let i = 0; i < GOTHIC_WINDOWS.length; i++) {
      const ws = GOTHIC_WINDOWS[i];
      // 内缩 0.035m 确保孔洞边缘完全藏于哥特石框后，零侧视漏缝
      const x0 = ws.x - ws.w * 0.5 + 0.035;
      const x1 = ws.x + ws.w * 0.5 - 0.035;
      const y0 = ws.y - ws.h * 0.5 + 0.035;
      const y1 = ws.y + ws.h * 0.5 - 0.03;

      const hole = new THREE.Path();
      hole.moveTo(x0, y0);
      hole.lineTo(x0, y1);
      hole.lineTo(x1, y1);
      hole.lineTo(x1, y0);
      hole.closePath();
      clereShape.holes.push(hole);

      // 四周厚重石砌深窗洞内衬（避免从侧角看出单面纸片感）
      const openW = x1 - x0;
      const openH = y1 - y0;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, openH + 0.08, revealDepth));
      const topGeo = tracker.geo(new THREE.BoxGeometry(openW + 0.16, revealThick, revealDepth));

      const leftRev = new THREE.Mesh(sideGeo, revealStoneMat);
      leftRev.position.set(x0 - revealThick * 0.45, (y0 + y1) * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealStoneMat);
      rightRev.position.set(x1 + revealThick * 0.45, (y0 + y1) * 0.5, revealCenterZ);
      const topRev = new THREE.Mesh(topGeo, revealStoneMat);
      topRev.position.set(ws.x, y1 + revealThick * 0.45, revealCenterZ);
      const botRev = new THREE.Mesh(topGeo, revealStoneMat);
      botRev.position.set(ws.x, y0 - revealThick * 0.45, revealCenterZ);

      // 窗洞深处哥特尖拱石格细棂（增加前后窗格双层视差层次）
      const outerBarV = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.055, openH, 0.07)),
        revealStoneMat
      );
      outerBarV.position.set(ws.x, (y0 + y1) * 0.5, BACK_WALL_Z - 0.22);
      const outerBarH = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW, 0.055, 0.07)),
        revealStoneMat
      );
      outerBarH.position.set(ws.x, y0 + openH * 0.56, BACK_WALL_Z - 0.22);
      const goldTransom = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW + 0.04, 0.028, 0.08)),
        revealTrimGoldMat
      );
      goldTransom.position.set(ws.x, y0 + openH * 0.56, BACK_WALL_Z - 0.19);

      group.add(leftRev, rightRev, topRev, botRev, outerBarV, outerBarH, goldTransom);
    }

    const clereGeo = tracker.geo(new THREE.ShapeGeometry(clereShape, 24));
    remapWallUv(clereGeo, wallMinX, wallWidth, wallMinY, wallHeight);
    // 复用原墙体材质（不交由 tracker.mat 托管，防止提前销毁 hallway.js 材质）
    const clereMesh = new THREE.Mesh(clereGeo, found.backClerestory.material);
    clereMesh.position.set(0, 0, -3.39);
    group.add(clereMesh);
  }

  // 1a-2. 中层画廊挑檐与鎏金压条（midCornice / midGold）紧贴后墙 z∈[-3.40,-3.164]（背面齐平 -3.40、正面退让礼拜堂十字架 -3.146）：
  //       精确求交并深插咬入三座拱门外弧实心石券（露台圆拱 / 花园大拱门 / 礼拜堂尖拱），彻底消除半空断头、边角漏缝与重叠闪烁！
  if (found.midCornice || found.midGold) {
    hideTemporarily(found.midCornice);
    hideTemporarily(found.midGold);
    // 两阶古典石檐剖面（下托线脚 + 上挑檐冠板）+ 顶部鎏金压条，背面严格齐平 z = -3.40
    const midBarDefs = [
      { name: 'midCorniceBed', src: found.midCornice, h: 0.10, d: 0.18, y: 4.51, z: -3.31 },
      { name: 'midCornice', src: found.midCornice, h: 0.14, d: 0.22, y: 4.63, z: -3.29 },
      { name: 'midGold', src: found.midGold, h: 0.048, d: 0.236, y: 4.724, z: -3.282 },
    ];
    // 3 座拱门外拱券精确几何基准（与 hallway.js 严格对齐；对穿入拱券高度的线脚按拱券实心区求交深插，不留丝毫半空断头或边缝）
    const corniceArchCutters = [
      // 露台圆拱(cx=-3.6, springY=3.25, mainArch 外弧 1.24)：下托线脚 yTop=4.56>4.49 连贯藏于拱冠后，仅若线脚落入拱肩才求交
      { type: 'round', cx: -3.6, springY: 3.25, outerR: 1.24, tuck: 0.08 },
      // 中庭花园大拱门(cx=+1.4, springY=3.48, mainArch 后截面外弧 1.60)：按 yTop 精确求交并深插 +0.11m 牢牢咬入实心石券中心（距玻璃内沿仍 >=8.6cm）
      { type: 'round', cx: 1.4, springY: 3.48, outerR: 1.60, tuck: 0.11 },
      // 礼拜堂双心尖拱(cx=+6.4, springY=2.95, ogiveOffsetX=0.34, mainCurve 外弧 1.62)：下托线脚精确咬入尖拱肩、上檐连贯承托十字背后
      { type: 'pointed', cx: 6.4, springY: 2.95, ogiveOffsetX: 0.34, outerR: 1.62, tuck: 0.08 },
    ];
    for (let b = 0; b < midBarDefs.length; b++) {
      const def = midBarDefs[b];
      if (!def.src) continue;
      const yTop = def.y + def.h * 0.5;
      const cuts = [];
      for (let ai = 0; ai < corniceArchCutters.length; ai++) {
        const ac = corniceArchCutters[ai];
        const dy = yTop - ac.springY;
        if (dy < ac.outerR) {
          let halfSpan = 0;
          if (ac.type === 'pointed') {
            const rawDx = Math.sqrt(Math.max(0, ac.outerR * ac.outerR - dy * dy)) - (ac.ogiveOffsetX || 0);
            halfSpan = Math.max(0, rawDx - ac.tuck);
          } else {
            halfSpan = Math.max(0, Math.sqrt(Math.max(0, ac.outerR * ac.outerR - dy * dy)) - ac.tuck);
          }
          if (halfSpan > 0.02) {
            cuts.push({ c0: ac.cx - halfSpan, c1: ac.cx + halfSpan });
          }
        }
      }
      cuts.sort((a, bCut) => a.c0 - bCut.c0);
      const barSpans = [];
      let curX = -25.55;
      for (let ci = 0; ci < cuts.length; ci++) {
        if (cuts[ci].c0 > curX + 0.02) {
          barSpans.push({ x0: curX, x1: cuts[ci].c0 });
        }
        curX = Math.max(curX, cuts[ci].c1);
      }
      if (25.55 > curX + 0.02) {
        barSpans.push({ x0: curX, x1: 25.55 });
      }
      for (let s = 0; s < barSpans.length; s++) {
        const sp = barSpans[s];
        const segW = sp.x1 - sp.x0;
        const m = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segW, def.h, def.d)), def.src.material);
        m.name = `hallway_far_${def.name}_span_${s}`;
        m.position.set((sp.x0 + sp.x1) * 0.5, def.y, def.z);
        group.add(m);
      }
    }
  }

  // 1b. 将 5 扇极简冰晶菱格铅条高窗调谐为清晰半透日光琉璃质感（中央高窗微增不透明度压稳铅条反差，绝不炸白！）
  const translucentGlassMats = [];
  const seenGlassMats = new Set();
  const tmpPaneWorld = new THREE.Vector3();
  for (let i = 0; i < found.gothicPanes.length; i++) {
    const pane = found.gothicPanes[i];
    const mat = pane.material;
    if (!mat || seenGlassMats.has(mat)) continue;
    seenGlassMats.add(mat);
    pane.getWorldPosition(tmpPaneWorld);
    const isCenterPane = Math.abs(tmpPaneWorld.x - 1.4) < 1.8;
    const baseOp = isCenterPane ? 0.84 : 0.70;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = baseOp;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    translucentGlassMats.push({ mat, baseOp });
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.needsUpdate = true;
    });
  }

  // 1c. 低层露台法式门(-3.6)与中庭花园大拱门(1.4)同步开拱透视外景，消除原护墙板腰线横穿玻璃门瑕疵
  const canOpenLowerArches = !!(found.backDamask && found.backWainscot);
  if (canOpenLowerArches) {
    hideTemporarily(found.backWainscot);
    hideTemporarily(found.backDamask);
    hideTemporarily(found.baseboard);
    hideTemporarily(found.chairRail);
    hideTemporarily(found.chairGold);

    for (let i = 0; i < found.vistaPlanes.length; i++) {
      hideTemporarily(found.vistaPlanes[i]);
    }

    // 下层护墙板分为 4 段实心箱体（避开露台 [-4.62,-2.58]、花园 [0.10,2.70] 与礼拜堂 [5.36,7.44] 实景进深开口）
    const lowerSpans = [
      { x0: -26.7, x1: -4.62 },
      { x0: -2.58, x1: 0.1 },
      { x0: 2.7, x1: 5.36 },
      { x0: 7.44, x1: 26.7 },
    ];
    // 踢脚线 / 护墙压条 / 金边条严格避开全部 9 扇后墙门（对齐 wainscotBays，零腰线横穿图书室及全部 6 扇双开木门！）
    const trimSpans = [
      { x0: -26.7, x1: -19.35 },
      { x0: -17.05, x1: -14.8 },
      { x0: -12.4, x1: -9.85 },
      { x0: -7.35, x1: -4.62 },
      { x0: -2.58, x1: 0.1 },
      { x0: 2.7, x1: 5.36 },
      { x0: 7.44, x1: 10.15 },
      { x0: 12.65, x1: 14.8 },
      { x0: 17.2, x1: 19.08 },
      { x0: 21.32, x1: 26.7 },
    ];
    const barDefs = [
      { src: found.backWainscot, spans: lowerSpans, h: 1.65, d: 0.36, y: 0.825, z: -3.55, recvShadow: true },
      { src: found.baseboard, spans: trimSpans, h: 0.32, d: 0.44, y: 0.16, z: -3.5, recvShadow: false },
      { src: found.chairRail, spans: trimSpans, h: 0.16, d: 0.46, y: 1.68, z: -3.48, recvShadow: false },
      { src: found.chairGold, spans: trimSpans, h: 0.045, d: 0.48, y: 1.77, z: -3.47, recvShadow: false },
    ];
    for (let b = 0; b < barDefs.length; b++) {
      const def = barDefs[b];
      if (!def.src) continue;
      for (let s = 0; s < def.spans.length; s++) {
        const sp = def.spans[s];
        const segW = sp.x1 - sp.x0;
        const m = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segW, def.h, def.d)), def.src.material);
        m.position.set((sp.x0 + sp.x1) * 0.5, def.y, def.z);
        if (def.recvShadow) m.receiveShadow = true;
        group.add(m);
      }
    }

    // 中层锦缎墙面（y: 1.65 -> 4.60）沿中庭大拱门顶沿（clipTopY=4.60）左右无退化分片，精确绕开露台、花园双拱门与礼拜堂内殿入口（x∈[5.36,7.44], y<=2.95）
    const bal = LOWER_ARCH_OPENINGS[0];
    const gar = LOWER_ARCH_OPENINGS[1];
    const garClipAng = Math.asin((gar.clipTopY - gar.springY) / gar.radius);
    const garTopDx = gar.radius * Math.cos(garClipAng);

    const damaskLeftShape = new THREE.Shape();
    damaskLeftShape.moveTo(-26.7, 1.65);
    damaskLeftShape.lineTo(bal.cx - bal.halfW, 1.65);
    damaskLeftShape.lineTo(bal.cx - bal.halfW, bal.springY);
    damaskLeftShape.absarc(bal.cx, bal.springY, bal.radius, Math.PI, 0, true);
    damaskLeftShape.lineTo(bal.cx + bal.halfW, 1.65);
    damaskLeftShape.lineTo(gar.cx - gar.halfW, 1.65);
    damaskLeftShape.lineTo(gar.cx - gar.halfW, gar.springY);
    damaskLeftShape.absarc(gar.cx, gar.springY, gar.radius, Math.PI, Math.PI - garClipAng, true);
    damaskLeftShape.lineTo(-26.7, 4.6);
    damaskLeftShape.closePath();

    const damaskRightShape = new THREE.Shape();
    damaskRightShape.moveTo(gar.cx + garTopDx, 4.6);
    damaskRightShape.absarc(gar.cx, gar.springY, gar.radius, garClipAng, 0, true);
    damaskRightShape.lineTo(gar.cx + gar.halfW, 1.65);
    // 家族小礼拜堂开口（x∈[5.36,7.44], y<=2.95，完整露出现实烛光纵深！）
    damaskRightShape.lineTo(5.36, 1.65);
    damaskRightShape.lineTo(5.36, 2.95);
    damaskRightShape.lineTo(7.44, 2.95);
    damaskRightShape.lineTo(7.44, 1.65);
    damaskRightShape.lineTo(26.7, 1.65);
    damaskRightShape.lineTo(26.7, 4.6);
    damaskRightShape.closePath();

    const damaskShapes = [damaskLeftShape, damaskRightShape];
    for (let di = 0; di < damaskShapes.length; di++) {
      const damaskGeo = tracker.geo(new THREE.ShapeGeometry(damaskShapes[di], 32));
      remapWallUv(damaskGeo, -26.7, 53.4, 1.65, 2.95);
      const damaskMesh = new THREE.Mesh(damaskGeo, found.backDamask.material);
      damaskMesh.position.set(0, 0, -3.41);
      damaskMesh.receiveShadow = true;
      group.add(damaskMesh);
    }

    // 为两座法式拱门补建 32 段顺滑深石拱券内衬（半敞开玻璃门自带真玻璃，不再叠加模糊平玻璃遮挡！）
    const archDepth = 0.48;
    const archZ = BACK_WALL_Z - 0.04;
    for (let i = 0; i < LOWER_ARCH_OPENINGS.length; i++) {
      const op = LOWER_ARCH_OPENINGS[i];
      const jambGeo = tracker.geo(new THREE.BoxGeometry(0.1, op.springY, archDepth));
      const jL = new THREE.Mesh(jambGeo, revealStoneMat);
      jL.position.set(op.cx - op.halfW - 0.04, op.springY * 0.5, archZ);
      const jR = new THREE.Mesh(jambGeo, revealStoneMat);
      jR.position.set(op.cx + op.halfW + 0.04, op.springY * 0.5, archZ);

      const soffitGeo = tracker.geo(
        new THREE.CylinderGeometry(op.radius, op.radius, archDepth, 32, 1, true, -Math.PI * 0.5, Math.PI)
      );
      soffitGeo.rotateX(-Math.PI * 0.5);
      const soffit = new THREE.Mesh(soffitGeo, revealStoneMat);
      soffit.position.set(op.cx, op.springY, archZ);
      group.add(jL, jR, soffit);
    }
  }

  // ---------------------------------------------------------------------------
  // 2. 窗外真实庭院远景全景画幅（替换原室内错配画 hallway_far.webp 为高精庄园玫瑰园与雪山晴空 garden_far.webp！）
  // ---------------------------------------------------------------------------
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/garden_far.webp',
    fallbackType: 'manor',
    width: 74,
    height: 18.8,
    curveRadius: 122,
    fog: true,
    opacity: 1.0,
    tint: 0xe6effb,
    edgeFade: false,
    emissiveIntensity: 0.24,
    parallax: 0.11,
    segsX: 44,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 5.45, -12.6);
  group.add(backdrop.group);

  // 2b. 清晰典雅的多层 3D 庭院景深（柔和雪瓷车削栏杆 + 层次修剪法式树篱 + 远景白石圆顶亭廊，彻底告别折纸小山包与马赛克花丛！）
  const exteriorGardenGroup = new THREE.Group();
  exteriorGardenGroup.name = 'hallway_exterior_terrace_far';

  const extMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6eef9,
    ...(farMarbleNorm ? { normalMap: farMarbleNorm, normalScale: new THREE.Vector2(0.36, 0.36) } : {}),
    ...(farMarbleRough ? { roughnessMap: farMarbleRough } : {}),
    roughness: 0.44,
    metalness: 0.04,
  }));
  // 哑光雪青石板瓦程序化纹理（roughness=0.76，彻底告别亮蓝塑料碗反光！）
  function makeSlateShingleTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#728dad');
    bg.addColorStop(0.55, '#597494');
    bg.addColorStop(1.0, '#455e7d');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);
    const rows = 10;
    const cols = 12;
    const rh = 256 / rows;
    const cw = 256 / cols;
    for (let r = 0; r < rows; r++) {
      const xOff = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + xOff;
        const y = r * rh;
        const shade = ((r * 7 + col * 13) % 5) * 4 - 8;
        g.fillStyle = `rgb(${84 + shade}, ${110 + shade}, ${140 + shade})`;
        g.beginPath();
        g.moveTo(x + 1, y);
        g.lineTo(x + cw - 1, y);
        g.lineTo(x + cw - 1, y + rh * 0.65);
        g.quadraticCurveTo(x + cw * 0.5, y + rh * 1.06, x + 1, y + rh * 0.65);
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(34, 48, 68, 0.42)';
        g.lineWidth = 1.2;
        g.stroke();
        g.strokeStyle = 'rgba(218, 232, 248, 0.16)';
        g.lineWidth = 0.8;
        g.beginPath();
        g.moveTo(x + 3, y + 2);
        g.lineTo(x + cw - 3, y + 2);
        g.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const extSlateDomeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe6f3,
    map: makeSlateShingleTex(),
    roughness: 0.76,
    metalness: 0.06,
  }));
  const extDomeRibMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9c8256,
    roughness: 0.42,
    metalness: 0.72,
  }));
  const extHedgeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x356451,
    roughness: 0.86,
    metalness: 0.02,
  }));
  const extHedgeLightMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c8976,
    roughness: 0.82,
    metalness: 0.02,
  }));
  const extHedgeFrostMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcebf8,
    roughness: 0.76,
    metalness: 0.02,
  }));
  const extLampCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffe8a3,
  }));

  // 窗外雪瓷石砌观景露台（仅位于露台与花园拱门外侧 x∈[-12, 4.8]，严避右侧礼拜堂 1.6m 进深凹室 [5.36..7.44]！）
  const terraceFloor = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(16.6, 0.24, 1.85)),
    extMarbleMat
  );
  terraceFloor.position.set(-3.6, -0.06, -5.78);
  const railTop = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(16.2, 0.11, 0.20)),
    extMarbleMat
  );
  railTop.position.set(-3.6, 1.04, -6.32);
  const railBase = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(16.2, 0.16, 0.24)),
    extMarbleMat
  );
  railBase.position.set(-3.6, 0.15, -6.32);
  exteriorGardenGroup.add(terraceFloor, railTop, railBase);

  // 经典宝瓶形雪瓷车削栏杆小柱（12 段顺滑轮廓）
  const balusterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.046, 0.08),
    new THREE.Vector2(0.064, 0.26),
    new THREE.Vector2(0.042, 0.50),
    new THREE.Vector2(0.036, 0.68),
    new THREE.Vector2(0.054, 0.78),
    new THREE.Vector2(0.002, 0.80),
  ], 12));
  for (let bx = -11.2; bx <= 4.1; bx += 0.56) {
    const balMesh = new THREE.Mesh(balusterGeo, extMarbleMat);
    balMesh.position.set(bx, 0.22, -6.32);
    exteriorGardenGroup.add(balMesh);
  }

  // 露台石墩与柔和暖金玻璃庭院灯
  const extLampHalos = [];
  const postXs = [-7.8, -4.9, -2.3, -0.1, 3.0];
  const postGeo = tracker.geo(new THREE.BoxGeometry(0.30, 1.18, 0.30));
  const lampOrbGeo = tracker.geo(new THREE.SphereGeometry(0.11, 12, 10));
  for (let i = 0; i < postXs.length; i++) {
    const px = postXs[i];
    const post = new THREE.Mesh(postGeo, extMarbleMat);
    post.position.set(px, 0.63, -6.32);
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.07, 0.36)), extMarbleMat);
    cap.position.set(px, 1.24, -6.32);
    const orb = new THREE.Mesh(lampOrbGeo, extLampCoreMat);
    orb.position.set(px, 1.38, -6.32);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffdf94,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(px, 1.38, -6.26);
    halo.scale.set(1.25, 1.25, 1);
    extLampHalos.push(haloMat);
    exteriorGardenGroup.add(post, cap, orb, halo);
  }

  // 彻底撤除遮挡远景的 5 块平涂灰绿 BoxGeometry 树篱墙，改于露台外侧低矮错落点缀轻柔灌木丛（严控高度 <= 0.48m），
  // 完整敞开双法式玻璃拱门视野，清晰透出绝美 garden_far.webp 雪山玫瑰园全景！
  const swayingExteriorBoughs = [];
  const lowShrubSpecs = [
    { x: -7.1, z: -7.5, s: 0.78, seed: 211 },
    { x: -5.3, z: -7.8, s: 0.62, seed: 227 },
    { x: -1.2, z: -7.9, s: 0.56, seed: 241 },
    { x: 3.7, z: -7.6, s: 0.68, seed: 257 },
  ];
  if (typeof H.createLayeredFoliageCluster === 'function') {
    lowShrubSpecs.forEach((sb, si) => {
      const bush = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: 'ivy',
        width: 1.05 * sb.s,
        height: 0.46 * sb.s,
        depth: 0.86 * sb.s,
        layers: isSoftware ? 3 : 4,
        color: si % 2 === 0 ? 0x628c7b : 0x89b0a3,
        swayAmp: 0.015,
        withShadow: false,
        seed: sb.seed,
      });
      bush.position.set(sb.x, 0.02, sb.z);
      exteriorGardenGroup.add(bush);
      swayingExteriorBoughs.push({ handle: bush, phase: si * 1.35, scale: 0.75 });
    });
  } else {
    const puffGeo = tracker.geo(new THREE.SphereGeometry(0.28, 10, 8));
    lowShrubSpecs.forEach((sb, si) => {
      const sg = new THREE.Group();
      sg.position.set(sb.x, 0.16, sb.z);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + si * 0.7;
        const m = new THREE.Mesh(puffGeo, k % 2 === 0 ? extHedgeMat : extHedgeLightMat);
        m.position.set(Math.cos(a) * 0.24 * sb.s, (k % 2) * 0.05, Math.sin(a) * 0.18 * sb.s);
        m.scale.set(1.15 * sb.s, 0.62 * sb.s, 0.95 * sb.s);
        sg.add(m);
      }
      exteriorGardenGroup.add(sg);
    });
  }

  // 远景经典白石哥特亭廊（升级为八瓣铜瓦肋脊 + 檐口雕花环 + 哑光雪青石板瓦哥特穹顶，彻底告别塑料亮蓝碗！）
  const pavilionSpecs = [
    { x: 1.4, z: -10.4, r: 1.32 },
    { x: -3.6, z: -10.6, r: 1.12 },
  ];
  pavilionSpecs.forEach((pv) => {
    const pg = new THREE.Group();
    pg.position.set(pv.x, 0, pv.z);
    const domeR = pv.r + 0.06;
    const domeH = pv.r * 1.12;

    const base = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(pv.r + 0.24, pv.r + 0.34, 0.30, 16)), extMarbleMat);
    base.position.y = 0.15;
    const entab = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(pv.r + 0.16, pv.r + 0.12, 0.24, 20)), extMarbleMat);
    entab.position.y = 2.74;
    // 檐口双层雕花装饰环（下石雕花环 + 上暗金压条 + 16 枚挑檐齿饰）
    const corniceLower = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(pv.r + 0.15, 0.042, 8, 24)), extMarbleMat);
    corniceLower.rotation.x = Math.PI * 0.5;
    corniceLower.position.y = 2.86;
    const corniceGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(pv.r + 0.17, 0.018, 8, 24)), revealTrimGoldMat);
    corniceGold.rotation.x = Math.PI * 0.5;
    corniceGold.position.y = 2.91;
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.085, 0.085, 0.09));
    for (let d = 0; d < 16; d++) {
      const da = (d / 16) * Math.PI * 2;
      const den = new THREE.Mesh(dentilGeo, extMarbleMat);
      den.position.set(Math.cos(da) * (pv.r + 0.15), 2.79, Math.sin(da) * (pv.r + 0.15));
      den.rotation.y = -da;
      pg.add(den);
    }

    // 微尖哥特穹顶轮廓（LatheGeometry 哑光雪青石板瓦，roughness 0.80）
    const domePts = [];
    for (let s = 0; s <= 12; s++) {
      const t = s / 12;
      const rad = Math.max(0.002, domeR * Math.pow(Math.cos(t * Math.PI * 0.5), 0.82));
      const y = Math.pow(Math.sin(t * Math.PI * 0.5), 1.15) * domeH;
      domePts.push(new THREE.Vector2(rad, y));
    }
    const domeGeo = tracker.geo(new THREE.LatheGeometry(domePts, 24));
    const dome = new THREE.Mesh(domeGeo, extSlateDomeMat);
    dome.position.y = 2.88;

    // 8 根立体铜瓦子午肋脊（沿哥特穹顶外表面精确隆起）
    const ribBasePts = [];
    for (let s = 0; s <= 10; s++) {
      const t = s / 10;
      const rad = (domeR + 0.022) * Math.pow(Math.cos(t * Math.PI * 0.5), 0.82);
      const y = 2.88 + Math.pow(Math.sin(t * Math.PI * 0.5), 1.15) * (domeH + 0.02);
      ribBasePts.push(new THREE.Vector3(rad, y, 0));
    }
    const singleRibGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribBasePts), 14, 0.024, 6, false));
    for (let r = 0; r < 8; r++) {
      const rib = new THREE.Mesh(singleRibGeo, extDomeRibMat);
      rib.rotation.y = (r / 8) * Math.PI * 2;
      pg.add(rib);
    }

    // 穹顶采光小塔冠与纤细金尖顶
    const lanternBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.24, 0.22, 8)), extMarbleMat);
    lanternBase.position.y = 2.88 + domeH + 0.08;
    const lanternRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.018, 6, 16)), revealTrimGoldMat);
    lanternRing.rotation.x = Math.PI * 0.5;
    lanternRing.position.y = 2.88 + domeH + 0.19;
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), revealTrimGoldMat);
    finial.scale.set(0.68, 1.65, 0.68);
    finial.position.y = 2.88 + domeH + 0.34;
    pg.add(base, entab, corniceLower, corniceGold, dome, lanternBase, lanternRing, finial);

    const colGeo = tracker.geo(new THREE.CylinderGeometry(0.085, 0.10, 2.38, 12));
    for (let c = 0; c < 6; c++) {
      const a = (c / 6) * Math.PI * 2 + 0.25;
      const col = new THREE.Mesh(colGeo, extMarbleMat);
      col.position.set(Math.cos(a) * pv.r, 1.48, Math.sin(a) * pv.r);
      pg.add(col);
    }
    exteriorGardenGroup.add(pg);
  });
  group.add(exteriorGardenGroup);

  // 2c. 窗外暮蓝薄雾 / 火夜烈焰远景过渡光幕（位于 z = -5.15，严格 < backWallZ - 1.2）
  // 日常呈现清透冰蓝远景大气薄雾，切换「火夜记忆回响」时丝滑涌现摇曳猩红火海，取代生硬切换
  const exteriorAtmosphereMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0x93c5fd) },
      uMistOpacity: { value: 0.14 },
      uFireMix: { value: 0.0 },
      uLightning: { value: 0.0 },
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
      uniform float uMistOpacity;
      uniform float uFireMix;
      uniform float uLightning;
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
        // 窗外清冷大气薄雾波纹（底部与高窗中段微润）
        float drift = noise(vec2(vUv.x * 5.0 + uTime * 0.08, vUv.y * 2.8));
        float mistBand = smoothstep(0.95, 0.12, vUv.y) * (0.65 + 0.35 * drift);
        vec3 col = uMistColor;
        float alpha = mistBand * uMistOpacity;

        // 火夜回响烈焰火幕叠加（平滑过渡，零跳变）
        if (uFireMix > 0.005) {
          float n1 = noise(vec2(vUv.x * 11.0, vUv.y * 5.0 - uTime * 1.55));
          float n2 = noise(vec2(vUv.x * 21.0 + 3.7, vUv.y * 9.0 - uTime * 2.65));
          float flame = n1 * 0.64 + n2 * 0.36;
          float hFade = smoothstep(1.02, 0.08, vUv.y);
          vec3 fireCol = mix(
            vec3(0.45, 0.06, 0.04),
            vec3(0.98, 0.28, 0.06),
            clamp(flame * hFade * 1.55, 0.0, 1.0)
          );
          fireCol += vec3(1.0, 0.72, 0.22) * smoothstep(0.56, 0.9, flame * hFade);
          col = mix(col, fireCol, uFireMix);
          alpha = mix(alpha, clamp(0.32 + flame * hFade * 0.66, 0.0, 0.92), uFireMix);
        }

        if (uLightning > 0.01) {
          col += vec3(0.82, 0.92, 1.0) * uLightning * 0.65;
          alpha = min(0.95, alpha + uLightning * 0.22);
        }

        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const exteriorAtmospherePlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(54, 14.5)),
    exteriorAtmosphereMat
  );
  exteriorAtmospherePlane.position.set(0, 5.2, -5.15);
  group.add(exteriorAtmospherePlane);

  // ---------------------------------------------------------------------------
  // 3. 远景体积窗光尘（H.createSunbeamDustMotes）、窗外漂雪星尘与深廊余光
  // ---------------------------------------------------------------------------
  const moteHandles = [];
  const moteDensityScale = isSoftware ? 0.68 : 1.0;

  // 3a. 沿 5 扇哥特高窗斜射走廊的多层冰蓝/暖金体积光尘束
  for (let i = 0; i < GOTHIC_WINDOWS.length; i++) {
    const ws = GOTHIC_WINDOWS[i];
    const colors = ws.theme === 'crimson'
      ? [0xffdf99, 0xfff5db, 0xffc794, 0xbae6fd]
      : ws.theme === 'frost'
        ? [0xbae6fd, 0xe0f2fe, 0xffe9a8, 0x7dd3fc]
        : [0xffe9a8, 0xfff8e6, 0x93c5fd, 0xbae6fd];

    const beamMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round((i === 2 ? 56 : 42) * moteDensityScale),
      width: ws.w * 1.15,
      height: 5.4,
      depth: 2.8,
      colors,
      size: i === 2 ? 23 : 20,
      opacity: 0.66,
      speed: 0.28,
      seed: 301 + i * 29,
    });
    beamMotes.group.position.set(
      ws.x + Math.sin(ws.az) * 1.55,
      ws.y - 2.15,
      -1.2
    );
    beamMotes.group.rotation.set(0.46, 0, ws.az);
    group.add(beamMotes.group);
    moteHandles.push({ handle: beamMotes, baseOpacity: 0.66, kind: 'interior' });
  }

  // 3b. 露台与中庭双法式拱门向廊内斜洒的冰白/淡金柔光光尘
  const lowerBeamSpecs = [
    { x: -3.6, y: 2.35, z: -1.55, w: 2.4, h: 3.6, colors: [0xbae6fd, 0xe0f2fe, 0xfff6dc], seed: 511 },
    { x: 1.4, y: 2.45, z: -1.45, w: 3.1, h: 4.0, colors: [0xffe9a8, 0xe0f2fe, 0x7dd3fc, 0xfff8e6], seed: 547 },
  ];
  for (let i = 0; i < lowerBeamSpecs.length; i++) {
    const lb = lowerBeamSpecs[i];
    const lm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(38 * moteDensityScale),
      width: lb.w,
      height: lb.h,
      depth: 2.6,
      colors: lb.colors,
      size: 19,
      opacity: 0.56,
      speed: 0.24,
      seed: lb.seed,
    });
    lm.group.position.set(lb.x, lb.y, lb.z);
    lm.group.rotation.set(0.32, 0, 0);
    group.add(lm.group);
    moteHandles.push({ handle: lm, baseOpacity: 0.56, kind: 'interior' });
  }

  // 3c. 窗外远景柔和星尘微光层（H.createSunbeamDustMotes 布置于 z = -7.8，严格在窗外）
  const extStarMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(110 * moteDensityScale),
    width: 46,
    height: 10.2,
    depth: 3.4,
    colors: [0xe0f2fe, 0x7dd3fc, 0xfff4cc, 0xc7d2fe],
    size: 26,
    opacity: 0.68,
    speed: 0.19,
    seed: 709,
  });
  extStarMotes.group.position.set(0, 5.6, -7.8);
  group.add(extStarMotes.group);
  moteHandles.push({ handle: extStarMotes, baseOpacity: 0.68, kind: 'exterior' });

  // 3d. 窗外远景柔和漂雪微粒系统（在 z = -5.5 ~ -9.6 之间轻盈飘落，火夜自动暖化为火星辉光）
  const snowCount = Math.round(170 * moteDensityScale);
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount * 3);
  const snowPhase = new Float32Array(snowCount);
  let seed = 14821;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < snowCount; i++) {
    const i3 = i * 3;
    snowPos[i3] = (nextRand() - 0.5) * 48;
    snowPos[i3 + 1] = 0.2 + nextRand() * 11.2;
    snowPos[i3 + 2] = -5.5 - nextRand() * 4.1;
    snowVel[i3] = -0.22 - nextRand() * 0.28;
    snowVel[i3 + 1] = -0.42 - nextRand() * 0.52;
    snowVel[i3 + 2] = (nextRand() - 0.5) * 0.08;
    snowPhase[i] = nextRand() * Math.PI * 2;
  }
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xe6f4ff,
    size: 0.34,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(snowPoints);

  // 3e. 高窗内口克制清透霜白晕光（呼应极简菱格玻璃，彻底告别炸死白 Bloom！）
  const windowGlowSprites = [];
  for (let i = 0; i < GOTHIC_WINDOWS.length; i++) {
    const ws = GOTHIC_WINDOWS[i];
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xd8eeff,
      transparent: true,
      opacity: 0.055,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(ws.x, ws.y, -3.50);
    sp.scale.set(ws.w * 1.45, ws.h * 1.15, 1);
    group.add(sp);
    windowGlowSprites.push({ mat: spMat, sprite: sp, theme: ws.theme, phase: i * 1.3, isCenter: i === 2 });
  }

  // 3f. R7 增补：5 扇哥特高窗冷暖双层体积光纱幕（在 dawn/noon/dusk/night/火夜回响 5 态下柔缓呼吸，增强光柱层次纵深）
  const volumeShaftCurtains = [];
  const shaftCurtainGeo = tracker.geo(new THREE.PlaneGeometry(1.0, 1.0, 1, 1));
  for (let i = 0; i < GOTHIC_WINDOWS.length; i++) {
    const ws = GOTHIC_WINDOWS[i];
    const curtainMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColorCore: { value: new THREE.Color(0xfff3d6) },
        uColorEdge: { value: new THREE.Color(0x93c5fd) },
        uOpacity: { value: 0.12 },
        uPhase: { value: i * 1.37 + 0.5 },
        uFireMix: { value: 0.0 },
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
        uniform vec3 uColorCore;
        uniform vec3 uColorEdge;
        uniform float uOpacity;
        uniform float uPhase;
        uniform float uFireMix;
        varying vec2 vUv;
        void main() {
          // 横向柔羽化 + 细密光柱丝缕微动
          float xDist = abs(vUv.x - 0.5) * 2.0;
          float hFade = smoothstep(1.0, 0.08, xDist);
          float vTop = smoothstep(1.0, 0.84, vUv.y);
          float vBot = smoothstep(0.0, 0.52, vUv.y);
          float rib1 = 0.72 + 0.28 * sin(vUv.x * 18.8 + uTime * 0.42 + uPhase);
          float rib2 = 0.78 + 0.22 * sin(vUv.x * 31.4 - uTime * 0.65 + uPhase * 1.7);
          float breath = 0.86 + 0.14 * sin(uTime * 1.15 + uPhase + vUv.y * 2.2);
          float fireRipple = mix(1.0, 0.82 + 0.34 * sin(uTime * 6.8 - vUv.y * 8.0 + uPhase), uFireMix);
          vec3 col = mix(uColorEdge, uColorCore, smoothstep(0.95, 0.15, xDist) * (0.45 + 0.55 * vUv.y));
          float alpha = hFade * vTop * vBot * rib1 * rib2 * breath * fireRipple * uOpacity;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const shaftMesh = new THREE.Mesh(shaftCurtainGeo, curtainMat);
    shaftMesh.scale.set(ws.w * 1.28, 6.45, 1);
    shaftMesh.position.set(ws.x + Math.sin(ws.az) * 1.35, ws.y - 2.32, -1.65);
    shaftMesh.rotation.set(0.49, 0, ws.az);
    shaftMesh.renderOrder = 3;
    group.add(shaftMesh);
    volumeShaftCurtains.push({ mat: curtainMat, theme: ws.theme, phase: i * 1.37 + 0.5 });
  }

  // 东西两端深廊高空漫反射余光（提升 54m 长廊纵深空气透视感）
  const corridorEndGlows = [];
  const endSpecs = [
    { x: -23.6, y: 6.2, z: -0.6, sx: 8.5, sy: 6.2, col: 0xffe4ad },
    { x: 23.6, y: 6.2, z: -0.6, sx: 8.5, sy: 6.2, col: 0xffe4ad },
    { x: 1.4, y: 3.1, z: -4.85, sx: 5.2, sy: 5.4, col: 0x93c5fd },
    { x: -3.6, y: 2.9, z: -4.85, sx: 4.2, sy: 4.8, col: 0x93c5fd },
  ];
  for (let i = 0; i < endSpecs.length; i++) {
    const es = endSpecs[i];
    const m = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: es.col,
      transparent: true,
      opacity: i < 2 ? 0.2 : 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(m);
    sp.position.set(es.x, es.y, es.z);
    sp.scale.set(es.sx, es.sy, 1);
    group.add(sp);
    corridorEndGlows.push({ mat: m, isDoorBackglow: i >= 2, phase: i * 1.7 });
  }

  // ---------------------------------------------------------------------------
  // 4. 零 GC 预分配颜色 scratch 与实时帧更新
  // ---------------------------------------------------------------------------
  const colSnowIce = new THREE.Color(0xe6f4ff);
  const colSnowDusk = new THREE.Color(0xffe1c4);
  const colSnowFire = new THREE.Color(0xff7838);

  const colMistDawn = new THREE.Color(0xbce0ff);
  const colMistDusk = new THREE.Color(0x9f8bd6);
  const colMistNight = new THREE.Color(0x3b68b8);

  const colBackdropBaseEmissive = new THREE.Color(0xe8f1ff);
  const colBackdropFireTint = new THREE.Color(0xff7a45);
  const colBackdropFireEmissive = new THREE.Color(0xff4218);

  const colWinDawn = new THREE.Color(0xdbeafe);
  const colWinDusk = new THREE.Color(0xffcfa0);
  const colWinNight = new THREE.Color(0x7dd3fc);
  const colWinFire = new THREE.Color(0xff5222);

  const colCorridorWarm = new THREE.Color(0xffe4ad);
  const colCorridorFire = new THREE.Color(0xff5c28);

  const colShaftDawnCore = new THREE.Color(0xfff1cc);
  const colShaftDawnEdge = new THREE.Color(0x93c5fd);
  const colShaftNoonCore = new THREE.Color(0xfffcf2);
  const colShaftNoonEdge = new THREE.Color(0xdbeafe);
  const colShaftDuskCore = new THREE.Color(0xffbd7a);
  const colShaftDuskEdge = new THREE.Color(0xf9a8d4);
  const colShaftNightCore = new THREE.Color(0xbce0ff);
  const colShaftNightEdge = new THREE.Color(0x3b82f6);
  const colShaftNightCrimson = new THREE.Color(0xc084fc);
  const colShaftFireCore = new THREE.Color(0xff7e38);
  const colShaftFireEdge = new THREE.Color(0xdc2626);

  const tmpCol = new THREE.Color();
  const tmpColCore = new THREE.Color();
  const tmpColEdge = new THREE.Color();

  function sampleFireNightMix() {
    if (found.vistaPlanes.length > 0) {
      const u = found.vistaPlanes[0].material && found.vistaPlanes[0].material.uniforms;
      if (u && u.uFireMix) return THREE.MathUtils.clamp(u.uFireMix.value, 0, 1);
    }
    if (translucentGlassMats.length > 0) {
      const b = translucentGlassMats[0].mat.emissive.b;
      return THREE.MathUtils.clamp((1 - b) / (1 - 20 / 255), 0, 1);
    }
    return 0;
  }

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = e.windStrength !== undefined ? e.windStrength : 0.25;
    const lightning = e.lightningFlash || 0;
    const fm = sampleFireNightMix();

    // 4a. 更新窗外微弧全景画幅（精准跟随玩家/镜头 X 视差 + 昼夜/火夜色调融合，温和控制天光防中央高窗过曝）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -17.5, camMeta.maxX ?? 17.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      const baseEm = 0.28 + sun * 0.15 + dusk * 0.13 + night * 0.12 + lightning * 0.42;
      if (fm > 0.01) {
        const flicker = 0.88 + 0.12 * Math.sin(elapsed * 9.2);
        backdrop.material.color.lerp(colBackdropFireTint, fm * 0.72);
        backdrop.material.emissive.copy(colBackdropBaseEmissive).lerp(colBackdropFireEmissive, fm);
        backdrop.material.emissiveIntensity = baseEm * (1 - fm * 0.45) + 0.92 * flicker * fm;
      } else {
        backdrop.material.emissive.copy(colBackdropBaseEmissive);
        backdrop.material.emissiveIntensity = baseEm;
      }
    }

    // 4b. 同步高窗半透菱格琉璃透明度（中央高窗保持高对比清晰铅条，火夜微增浓郁猩红琉璃火光）
    for (let i = 0; i < translucentGlassMats.length; i++) {
      const entry = translucentGlassMats[i];
      entry.mat.opacity = Math.min(0.95, entry.baseOp + fm * 0.14);
    }

    // 4c. 窗外远景薄雾 / 火夜烈焰过渡层
    tmpCol.copy(colMistDawn);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.85);
    exteriorAtmosphereMat.uniforms.uTime.value = elapsed;
    exteriorAtmosphereMat.uniforms.uMistColor.value.copy(tmpCol);
    exteriorAtmosphereMat.uniforms.uMistOpacity.value =
      0.12 + (e.fogDensity || 0) * 0.26 + dusk * 0.08 + night * 0.09;
    exteriorAtmosphereMat.uniforms.uFireMix.value = fm;
    exteriorAtmosphereMat.uniforms.uLightning.value = lightning;

    // 4d. 窗外露台庭院暖灯微颤
    const lampLevel = 0.32 + dusk * 0.46 + night * 0.58 + fm * 0.24;
    for (let i = 0; i < extLampHalos.length; i++) {
      const flk = 0.92 + 0.08 * Math.sin(elapsed * 5.2 + i * 1.9);
      extLampHalos[i].opacity = Math.min(0.88, lampLevel * flk);
    }

    // 4d-2. R7 窗外露台银叶霜玫瑰枝影随风微摆（零每帧 GC）
    if (swayingExteriorBoughs.length > 0) {
      const boughStrength = 0.55 + wind * 1.35 + fm * 0.45;
      for (let i = 0; i < swayingExteriorBoughs.length; i++) {
        const b = swayingExteriorBoughs[i];
        b.handle.sway(elapsed + b.phase, boughStrength * b.scale);
      }
    }

    // 4e. 室内外体积光尘群（H.createSunbeamDustMotes）
    const noonWeight = THREE.MathUtils.clamp((sun - 0.55) * 2.2, 0, 1) * (1 - dusk) * (1 - night);
    for (let i = 0; i < moteHandles.length; i++) {
      const item = moteHandles[i];
      item.handle.update(safeDt, elapsed, e);
      if (item.handle.material && item.handle.material.uniforms && item.handle.material.uniforms.uOpacity) {
        const uOp = item.handle.material.uniforms.uOpacity;
        if (item.kind === 'exterior') {
          const extScale = (0.72 + night * 0.45 + dusk * 0.28 + sun * 0.14) * (1 - fm * 0.35);
          uOp.value = Math.min(0.95, item.baseOpacity * extScale);
        } else {
          const intBreath = 0.92 + 0.08 * Math.sin(elapsed * 1.2 + i * 0.9);
          uOp.value = Math.min(0.95, uOp.value * (1.0 + noonWeight * 0.12) * intBreath * (1 - fm * 0.22));
        }
      }
    }

    // 4e-2. R7 高窗冷暖双层呼吸体积光纱（dawn / noon / dusk / night / 火夜 5 态纵深融合）
    if (volumeShaftCurtains.length > 0) {
      tmpColCore.copy(colShaftDawnCore);
      tmpColEdge.copy(colShaftDawnEdge);
      if (noonWeight > 0.01) {
        tmpColCore.lerp(colShaftNoonCore, noonWeight * 0.85);
        tmpColEdge.lerp(colShaftNoonEdge, noonWeight * 0.78);
      }
      if (dusk > 0.01) {
        tmpColCore.lerp(colShaftDuskCore, dusk * 0.88);
        tmpColEdge.lerp(colShaftDuskEdge, dusk * 0.65);
      }
      if (night > 0.01) {
        tmpColCore.lerp(colShaftNightCore, night * 0.9);
        tmpColEdge.lerp(colShaftNightEdge, night * 0.9);
      }
      if (fm > 0.01) {
        tmpColCore.lerp(colShaftFireCore, fm);
        tmpColEdge.lerp(colShaftFireEdge, fm);
      }
      const baseShaftOp = (0.042 + sun * 0.025 + noonWeight * 0.014 + dusk * 0.032 + night * 0.022 + lightning * 0.08)
        * (1 - fm * 0.35) + fm * 0.12;
      for (let i = 0; i < volumeShaftCurtains.length; i++) {
        const sc = volumeShaftCurtains[i];
        const u = sc.mat.uniforms;
        u.uTime.value = elapsed;
        u.uFireMix.value = fm;
        u.uColorCore.value.copy(tmpColCore);
        u.uColorEdge.value.copy(tmpColEdge);
        if (sc.theme === 'crimson' && night > 0.2 && fm < 0.4) {
          u.uColorEdge.value.lerp(colShaftNightCrimson, night * 0.65);
        }
        const localPulse = 0.88 + 0.12 * Math.sin(elapsed * 0.95 + sc.phase);
        u.uOpacity.value = Math.min(0.16, baseShaftOp * localPulse);
      }
    }

    // 4f. 窗外远景漂雪（火夜时转为上升/横掠暖橙微尘）
    tmpCol.copy(colSnowIce);
    if (dusk > 0.01) tmpCol.lerp(colSnowDusk, dusk * 0.42);
    if (fm > 0.01) tmpCol.lerp(colSnowFire, fm * 0.88);
    snowMat.color.copy(tmpCol);
    snowMat.opacity = Math.min(0.88, (0.48 + night * 0.22 + dusk * 0.14 + fm * 0.22));

    const posAttr = snowGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.65 + wind * 1.35;
    const dirY = fm > 0.5 ? -1.15 : 1.0; // 火夜热流微升，平常轻雪飘落
    for (let i = 0; i < snowCount; i++) {
      const i3 = i * 3;
      const ph = snowPhase[i];
      let x = arr[i3] + (snowVel[i3] * gust + Math.sin(elapsed * 0.95 + ph) * 0.28) * safeDt;
      let y = arr[i3 + 1] + snowVel[i3 + 1] * dirY * safeDt;
      let z = arr[i3 + 2] + (snowVel[i3 + 2] + Math.cos(elapsed * 0.65 + ph) * 0.08) * safeDt;

      if (y < 0.1) y = 11.4;
      else if (y > 11.5) y = 0.2;
      if (x < -24.5) x = 24.5;
      else if (x > 24.5) x = -24.5;
      if (z < -9.7) z = -5.5;
      else if (z > -5.45) z = -9.6;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 4g. 窗洞内沿柔和晕光（压低防止过曝）& 东西深廊余光呼吸动画
    tmpCol.copy(colWinDawn);
    if (dusk > 0.01) tmpCol.lerp(colWinDusk, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colWinNight, night * 0.78);
    if (fm > 0.01) tmpCol.lerp(colWinFire, fm);
    const winGlowBase = 0.045 + sun * 0.025 + dusk * 0.035 + night * 0.028 + fm * 0.14 + lightning * 0.16;
    for (let i = 0; i < windowGlowSprites.length; i++) {
      const wg = windowGlowSprites[i];
      const pulse = 0.9 + 0.1 * Math.sin(elapsed * 2.1 + wg.phase);
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.24, winGlowBase * (wg.isCenter ? 0.52 : 1.0) * pulse);
    }

    for (let i = 0; i < corridorEndGlows.length; i++) {
      const cg = corridorEndGlows[i];
      const breathe = 0.88 + 0.12 * Math.sin(elapsed * 1.45 + cg.phase);
      if (cg.isDoorBackglow) {
        cg.mat.color.copy(tmpCol);
        cg.mat.opacity = Math.min(0.65, (0.2 + sun * 0.1 + dusk * 0.12 + night * 0.08 + fm * 0.22) * breathe);
      } else {
        cg.mat.color.copy(colCorridorWarm).lerp(colCorridorFire, fm * 0.85);
        cg.mat.opacity = Math.min(0.45, (0.17 + dusk * 0.08 + night * 0.11 + fm * 0.14) * breathe);
      }
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
