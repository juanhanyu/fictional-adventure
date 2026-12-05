/**
 * js/world3d/layers/chenglan_town/props.js
 * 澄岚镇 · 草叶船溪街（chenglan_town）— 英雄级器物景、溪街烟火与剧情微交互层（R4 + R5 + R6 + R7 + R8）
 *
 * 严格遵循零 import、零新增 PointLight、不与既有 5 出口 / 5 交互重叠、热循环零 GC 铁律：
 *   - 可逆替换原场景粗糙低模占位：杂货铺 2 团十二面体药草球与溪岸晒架 5 枚硬圆锥，替换为手绘草簇、药草束与细雕银鱼（dispose 100% 恢复）
 *   - R5-1 溪街暖黄灯笼阵：4 盏雕花木铁混构提灯柱（H.createCarvedLanternPost，withLight: false + 湿石暖黄倒影光池）
 *   - R5-2 定制招牌物 ① 溪畔编织草叶小船泊岸小景（5 艘 ExtrudeGeometry/TubeGeometry/LatheGeometry 精雕泊岸草叶小船 + 船头暖光纸灯 + 麻绳木桩 + 水面涟漪 + 岸边编船草篮）
 *   - R5-3 定制招牌物 ② 暖黄灯笼茶点/编织烟火小摊（青蓝染布挑帘 + 手绘价目与折船图谱木牌 + H.createTeaServiceSet 暖瓷茶点 + 冒热气竹蒸笼/烤饼铜盘 + H.createDetailedBookstack 镇志图谱）
 *   - R5-4 定制招牌物 ③ 溪桥头手绘风物木画廊（H.createOrnateFramePainting 澄岚水乡画卷 + 手绘风物布告与霁馆杂记）
 *   - R6 岸边绣球/水鸢尾/垂藤花箱 + 湿石岸缘自然散落物（petals / leaves / pebbles / moss）
 *   - R8 2 处原著澄岚旅居日常 [E] 微交互（与既有 5 出口、5 交互间距均 >= 2.88m，配 H.createFloorMarker）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 编织草叶小船手绘叶脉纹理（暖翠绿 + 金绿中脉） */
function createLeafBoatTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 256, 128);
  grad.addColorStop(0.0, '#2a6f45');
  grad.addColorStop(0.5, '#3e9255');
  grad.addColorStop(1.0, '#25613d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // 中央主叶脉与两侧细密人字叶纹
  ctx.strokeStyle = 'rgba(182, 232, 152, 0.72)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(256, 64);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(164, 218, 138, 0.36)';
  ctx.lineWidth = 1.6;
  for (let x = 12; x < 248; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 14, 14);
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 14, 114);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 暖灯茶点小摊：蓝染印花布艺挑帘 CanvasTexture */
function createIndigoStallCanopyTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const stripes = 8;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#214568' : '#f4ecd9';
    ctx.fillRect(i * sw, 0, sw + 1, 256);
    if (i % 2 === 0) {
      // 靛蓝织布暗菱纹
      ctx.fillStyle = 'rgba(244, 236, 217, 0.14)';
      for (let y = 18; y < 210; y += 32) {
        ctx.beginPath();
        ctx.arc(i * sw + sw * 0.5, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // 暖金织带与靛蓝包边底裙
  ctx.fillStyle = '#dcb262';
  ctx.fillRect(0, 220, 256, 10);
  ctx.fillStyle = '#193552';
  ctx.fillRect(0, 230, 256, 26);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 茶点小摊：手绘草叶折船图谱与肉饼茶点价目木牌 CanvasTexture */
function createTeaWeavingBoardTex(THREE, tracker) {
  const c = makeSafeCanvas(320, 448);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 0, 448);
  bg.addColorStop(0, '#362317');
  bg.addColorStop(1, '#26170f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 320, 448);

  // 暖金与靛蓝双道木牌边框
  ctx.strokeStyle = '#dfb564';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, 296, 424);
  ctx.strokeStyle = 'rgba(186, 230, 212, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(22, 22, 276, 404);

  // 顶部手绘草叶小船简图（三笔勾勒舟形与船头纸灯）
  ctx.strokeStyle = '#a7e8be';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(92, 68);
  ctx.quadraticCurveTo(160, 92, 228, 66);
  ctx.quadraticCurveTo(160, 48, 92, 68);
  ctx.stroke();
  ctx.fillStyle = '#ffd078';
  ctx.beginPath();
  ctx.arc(214, 54, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef0c7';
  ctx.font = 'bold 28px "STKaiti", "Microsoft YaHei", Georgia, serif';
  ctx.fillText('澄岚溪畔 · 茶点摊', 160, 114);

  ctx.fillStyle = '#a7e4c8';
  ctx.font = '15px "Microsoft YaHei", serif';
  ctx.fillText('— 草叶折舟 · 暮茶热饼 —', 160, 144);

  ctx.strokeStyle = 'rgba(223, 181, 100, 0.52)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(42, 166);
  ctx.lineTo(278, 166);
  ctx.stroke();

  const items = [
    ['桂花芝麻烤饼', '4 铜币'],
    ['热蒸竹笼鲜肉包', '5 铜币'],
    ['澄岚青梅温茶', '2 铜币'],
    ['草叶纸灯小船材', '1 铜币'],
  ];
  ctx.font = '19px "Microsoft YaHei", "PingFang SC", serif';
  items.forEach(([name, price], i) => {
    const y = 204 + i * 42;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8f3e6';
    ctx.fillText(name, 38, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fde08a';
    ctx.fillText(price, 282, y);
  });

  ctx.strokeStyle = 'rgba(186, 230, 212, 0.35)';
  ctx.beginPath();
  ctx.moveTo(42, 366);
  ctx.lineTo(278, 366);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#e6d8be';
  ctx.font = '15px "Microsoft YaHei", serif';
  ctx.fillText('案头备有《草叶编织图谱》免费借阅', 160, 394);
  ctx.fillStyle = '#ffd27d';
  ctx.font = '14px "Microsoft YaHei", serif';
  ctx.fillText('※ 傍晚溪埠放船，赠暖芯小纸灯', 160, 418);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 溪桥头手绘风物木画廊右侧：澄岚镇风物布告与霁馆杂记 CanvasTexture */
function createChenglanChronicleTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0, '#f6efe0');
  bg.addColorStop(1, '#e6d8be');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 顶部靛青水乡纹头栏
  const hdr = ctx.createLinearGradient(0, 0, 384, 146);
  hdr.addColorStop(0, '#1c3c56');
  hdr.addColorStop(0.55, '#26536e');
  hdr.addColorStop(1, '#1a384c');
  ctx.fillStyle = hdr;
  ctx.fillRect(14, 14, 356, 134);

  ctx.strokeStyle = '#d9b060';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 356, 484);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(22, 22, 340, 118);

  // 澄岚草叶水纹徽标
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(192, 68, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#a7e8be';
  ctx.beginPath();
  ctx.moveTo(166, 70);
  ctx.quadraticCurveTo(192, 86, 218, 68);
  ctx.quadraticCurveTo(192, 54, 166, 70);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 21px "STKaiti", "Microsoft YaHei", serif';
  ctx.fillText('苏秦边陲 · 澄岚溪镇', 192, 122);

  ctx.fillStyle = '#243442';
  ctx.font = 'bold 22px "Microsoft YaHei", serif';
  ctx.fillText('澄岚风物与旅人便览', 192, 184);

  ctx.strokeStyle = 'rgba(38, 83, 110, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, 204);
  ctx.lineTo(338, 204);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#364552';
  ctx.font = '16px "Microsoft YaHei", serif';
  const lines = [
    '• 暮色澄岚溪：镇民常于石埠放流草叶小船',
    '• 镇东古樟树：祈福木牌随风轻响可许安宁',
    '• 北林防兽闸：近日影豺出没，建议结伴进林',
    '• 东坡春夜径：夜深可见萤尾羊群漫步山丘',
  ];
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, 36, 238 + idx * 32);
  });

  // 右下角斜贴一张温情便签（致敬第三卷澄岚霁馆日常）
  ctx.save();
  ctx.translate(204, 412);
  ctx.rotate(-0.05);
  ctx.fillStyle = '#fffdf6';
  ctx.fillRect(-138, -56, 276, 112);
  ctx.strokeStyle = '#c8b490';
  ctx.lineWidth = 2;
  ctx.strokeRect(-138, -56, 276, 112);
  ctx.fillStyle = '#b4532a';
  ctx.beginPath();
  ctx.arc(0, -44, 6.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#7c3214';
  ctx.font = 'bold 17px "Microsoft YaHei", serif';
  ctx.fillText('澄岚茶摊旧笺', -120, -18);
  ctx.fillStyle = '#475569';
  ctx.font = '14px "Microsoft YaHei", serif';
  ctx.fillText('“折好一片青草叶，放进清溪里，', -120, 10);
  ctx.fillText('  总比赶路时的账本轻快得多。”', -120, 34);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chenglan_town_props_layer';

  function cloneTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全延迟事件队列（由 update 驱动，dispose 清空，零定时器泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 PBR 凹凸与粗糙度贴图（严禁放进 tracker.tex）
  const walnutBump = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const walnutRough = (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const ironBump = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const ironRough = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;

  const darkPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('dark').map, 1.5, 1.5)
    : null;
  const warmPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('warm').map, 1.5, 1.5)
    : null;

  // 温润江南西幻器物材质
  const camphorDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b2f1f,
    map: darkPlankMap,
    bumpMap: walnutBump,
    bumpScale: 0.016,
    roughnessMap: walnutRough,
    roughness: 0.72,
    metalness: 0.05,
  }));

  const cedarWarmMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x825737,
    map: warmPlankMap,
    bumpMap: walnutBump,
    bumpScale: 0.014,
    roughnessMap: walnutRough,
    roughness: 0.70,
    metalness: 0.04,
  }));

  const bambooMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc9a86c,
    bumpMap: walnutBump,
    bumpScale: 0.010,
    roughness: 0.74,
    metalness: 0.03,
  }));

  const bambooRimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9b7642,
    roughness: 0.78,
    metalness: 0.04,
  }));

  const bluestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb2bac2,
    bumpMap: ashlarBump,
    bumpScale: 0.022,
    roughness: 0.72,
    metalness: 0.06,
  }));

  const slateEaveMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x35485a,
    roughness: 0.62,
    metalness: 0.10,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26262a,
    bumpMap: ironBump,
    bumpScale: 0.014,
    roughnessMap: ironRough,
    roughness: 0.42,
    metalness: 0.82,
  }));

  const copperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc97b42,
    roughness: 0.30,
    metalness: 0.86,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdfb662,
    roughness: 0.28,
    metalness: 0.86,
  }));

  const hempRopeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbca178,
    roughness: 0.94,
    metalness: 0.02,
  }));

  const pastryGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdc933a,
    roughness: 0.58,
    metalness: 0.04,
  }));

  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const streetY = 0.01; // mainStreet 顶面精确高程
  const streetShadowY = 0.020; // 严格高于 mainStreet 顶面，零 Z-fighting

  const rainWetMats = [camphorDarkMat, cedarWarmMat, slateEaveMat];
  const baseRoughness = [0.72, 0.70, 0.62];
  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const maskedCrudePlaceholders = [];

  /* ==========================================================================
   * 【零】可逆替换原场景粗糙低模占位（总控 1080p 审图即时纠偏 #1）
   *   1. 杂货铺篮筐顶部 2 团低模 DodecahedronGeometry(0.32, 0) 药草球 → 替换手绘多层药草花叶簇
   *   2. 溪岸晾晒木架上 5 枚硬圆锥 ConeGeometry(0.11, 0.46, 6) → 替换细雕捆束药草与银鱼 + 编织竹匾
   * ========================================================================== */
  if (built && built.group && Array.isArray(built.group.children)) {
    const ch = built.group.children;
    for (let i = 0; i < ch.length; i++) {
      const grp = ch[i];
      if (!grp || !grp.position || !Array.isArray(grp.children)) continue;

      // 定位杂货铺 (-10.8, 0, -6.2) 内的 2 团低模药草多面体
      if (Math.abs(grp.position.x + 10.8) < 0.25 && Math.abs(grp.position.z + 6.2) < 0.25) {
        for (let k = 0; k < grp.children.length; k++) {
          const child = grp.children[k];
          if (
            child &&
            child.isMesh &&
            child.geometry &&
            child.geometry.type === 'DodecahedronGeometry' &&
            child.geometry.parameters &&
            child.geometry.parameters.radius <= 0.36
          ) {
            maskedCrudePlaceholders.push({ obj: child, prevVisible: child.visible });
            child.visible = false;
          }
        }
      }

      // 定位溪边晾晒架 (-10.2, 0, 2.55) 内的 5 枚低模硬圆锥
      if (Math.abs(grp.position.x + 10.2) < 0.25 && Math.abs(grp.position.z - 2.55) < 0.25) {
        for (let k = 0; k < grp.children.length; k++) {
          const child = grp.children[k];
          if (
            child &&
            child.isMesh &&
            child.geometry &&
            child.geometry.type === 'ConeGeometry' &&
            child.geometry.parameters &&
            child.geometry.parameters.radius <= 0.15
          ) {
            maskedCrudePlaceholders.push({ obj: child, prevVisible: child.visible });
            child.visible = false;
          }
        }
      }
    }
  }

  // 原位替换杂货铺 2 只竹篮顶部的繁茂手绘药草与洋甘菊束
  [
    { x: -12.15, z: -2.95, style: 'birch', seed: 901 },
    { x: -9.58,  z: -2.95, style: 'frostBloom', seed: 902 },
  ].forEach((hb) => {
    const herbCluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: hb.style,
      width: 0.68,
      height: 0.44,
      depth: 0.68,
      layers: 6,
      color: 0xdff6d4,
      swayAmp: 0.032,
      seed: hb.seed,
      withShadow: false,
    });
    herbCluster.position.set(hb.x, 0.34, hb.z);
    group.add(herbCluster);
    foliageItems.push(herbCluster);
  });

  // 原位替换晾晒架 (-10.2, 0, 2.55) 上的精细药草倒挂束、银鱼干与架下竹筛匾
  const rackUpgradeGroup = new THREE.Group();
  rackUpgradeGroup.position.set(-10.2, 0, 2.55);
  const silverFishMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2ccd4,
    roughness: 0.36,
    metalness: 0.52,
  }));
  const fishShape = new THREE.Shape();
  fishShape.moveTo(0, 0.20);
  fishShape.quadraticCurveTo(0.065, 0.08, 0.042, -0.10);
  fishShape.lineTo(0.085, -0.22);
  fishShape.lineTo(0, -0.16);
  fishShape.lineTo(-0.085, -0.22);
  fishShape.lineTo(-0.042, -0.10);
  fishShape.quadraticCurveTo(-0.065, 0.08, 0, 0.20);
  const fishGeo = tracker.geo(new THREE.ExtrudeGeometry(fishShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  }));
  fishGeo.translate(0, 0, -0.012);

  const rackHangItems = [];
  for (let i = 0; i < 5; i++) {
    const piv = new THREE.Group();
    piv.position.set(-0.68 + i * 0.34, 1.64, 0);
    const twine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 5)), hempRopeMat);
    twine.position.y = -0.11;
    piv.add(twine);
    if (i % 2 === 0) {
      const herb = H.createLayeredFoliageCluster(tracker, {
        variant: 'vine',
        style: 'ivy',
        width: 0.28,
        height: 0.44,
        depth: 0.18,
        layers: 4,
        color: 0xcce8b8,
        swayAmp: 0.03,
        seed: 910 + i,
        withShadow: false,
      });
      herb.position.y = -0.18;
      piv.add(herb);
      foliageItems.push(herb);
    } else {
      const fish = new THREE.Mesh(fishGeo, silverFishMat);
      fish.position.y = -0.36;
      fish.rotation.y = (i - 2) * 0.22;
      piv.add(fish);
    }
    rackUpgradeGroup.add(piv);
    rackHangItems.push({ piv, phase: i * 1.1 });
  }
  // 架下浅口竹筛匾（配接触阴影）
  const trayGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.40, 0.08),
    new THREE.Vector2(0.38, 0.095),
    new THREE.Vector2(0.30, 0.025),
    new THREE.Vector2(0.002, 0.025),
  ], 18));
  const dryingTray = new THREE.Mesh(trayGeo, bambooMat);
  dryingTray.position.set(0, streetY + 0.01, 0.04);
  rackUpgradeGroup.add(dryingTray);
  group.add(rackUpgradeGroup);

  /* ==========================================================================
   * 【R5-1】溪街暖黄灯笼阵（4 盏 H.createCarvedLanternPost，withLight: false 零新增 PointLight！）
   * ========================================================================== */
  const carvedLanternSpecs = [
    { x: -3.85, z: 2.68, style: 'curved', height: 2.75, ry: -0.45, tag: 'boat' },
    { x: 5.35,  z: 2.68, style: 'curved', height: 2.75, ry: Math.PI + 0.45, tag: 'boat' },
    { x: 8.45,  z: -2.18, style: 'curved', height: 2.85, ry: Math.PI - 0.25, tag: 'tea' },
    { x: 12.35, z: 2.68, style: 'standing', height: 3.05, ry: 0.0, tag: 'east' },
  ];

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.32, 22));
  poolGeo.rotateX(-Math.PI * 0.5);

  carvedLanternSpecs.forEach((spec, idx) => {
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xffc668,
      ironColor: 0x2c231e,
      goldTrim: true,
      withLight: false, // 严格遵守零新增 PointLight 铁律！
      withShadow: false,
      scale: 0.96,
    });
    post.position.set(spec.x, streetY, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    // 显式铺设位于 mainStreet 顶面 0.010 之上的接触阴影（y = 0.020）
    const sh = H.createContactShadowDecal(tracker, { w: 1.15, d: 1.15, opacity: 0.42, y: streetShadowY });
    sh.position.set(spec.x, streetShadowY, spec.z);
    group.add(sh);

    // 湿石暖黄倒影光池（Additive 柔晕，零光源负担）
    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffcb72,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.56 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.56 : 0;
    pool.position.set(spec.x + ox, 0.023, spec.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: idx * 1.4, tag: spec.tag });
  });

  /* ==========================================================================
   * 【R5-2】定制招牌物 ①：溪畔编织草叶小船泊岸小景（致敬原著澄岚草叶船！）
   *   - 5 艘高精编织草叶小船（ExtrudeGeometry 弯翘叶壳 + TubeGeometry 叶脉龙骨与提灯竹钩 + LatheGeometry 船头暖光纸灯）
   *   - 扎入河床 y = -1.10 的樟木拴船桩 + 悬垂麻绳（TubeGeometry 悬链线）+ 水面微光与涟漪圈
   *   - 岸边草叶编织竹篮、半成品草叶小船与油灯陶罐（位于 -4.72, 2.48）
   * ========================================================================== */
  const leafBoatTex = createLeafBoatTex(THREE, tracker);
  const boatLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: leafBoatTex,
    color: 0x70c67c,
    emissive: new THREE.Color(0x14482a),
    emissiveIntensity: 0.24,
    roughness: 0.48,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const boatRibMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9ce28f,
    roughness: 0.52,
  }));
  const miniLanternPaperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff0ce,
    emissive: new THREE.Color(0xffb44c),
    emissiveIntensity: 1.25,
    roughness: 0.42,
  }));

  // 共享弯曲草叶船舷壳（ExtrudeGeometry 尖梢叶形，左右对称拼合出空心舟舱）
  const leafWallShape = new THREE.Shape();
  leafWallShape.moveTo(-0.56, 0.14);
  leafWallShape.quadraticCurveTo(-0.26, -0.02, 0.0, -0.03);
  leafWallShape.quadraticCurveTo(0.28, -0.02, 0.58, 0.16);
  leafWallShape.quadraticCurveTo(0.26, 0.11, 0.0, 0.11);
  leafWallShape.quadraticCurveTo(-0.24, 0.11, -0.56, 0.14);
  const leafWallGeo = tracker.geo(new THREE.ExtrudeGeometry(leafWallShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  leafWallGeo.translate(0, 0, -0.011);

  const keelCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.56, 0.15, 0),
    new THREE.Vector3(-0.22, 0.01, 0),
    new THREE.Vector3(0.0, -0.01, 0),
    new THREE.Vector3(0.24, 0.02, 0),
    new THREE.Vector3(0.58, 0.17, 0),
  ]);
  const keelGeo = tracker.geo(new THREE.TubeGeometry(keelCurve, 16, 0.024, 7, false));

  const prowHookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.42, 0.11, 0),
    new THREE.Vector3(0.48, 0.30, 0),
    new THREE.Vector3(0.56, 0.36, 0),
    new THREE.Vector3(0.60, 0.30, 0),
  ]);
  const prowHookGeo = tracker.geo(new THREE.TubeGeometry(prowHookCurve, 12, 0.011, 6, false));

  const miniLanternGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.01),
    new THREE.Vector2(0.056, 0.055),
    new THREE.Vector2(0.052, 0.105),
    new THREE.Vector2(0.030, 0.135),
    new THREE.Vector2(0.002, 0.142),
  ], 10));

  const boatFloorGeo = tracker.geo(new THREE.BoxGeometry(0.66, 0.018, 0.20));
  const boatSeatGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.020, 0.26));
  const rippleRingGeo = tracker.geo(new THREE.RingGeometry(0.54, 0.64, 24));
  rippleRingGeo.rotateX(-Math.PI * 0.5);
  const boatWaterGlowGeo = tracker.geo(new THREE.CircleGeometry(0.52, 18));
  boatWaterGlowGeo.rotateX(-Math.PI * 0.5);

  function buildMooredLeafBoat({ x, z, ry, scale = 1.0, stakeX, stakeZ, phase }) {
    const boatRoot = new THREE.Group();
    boatRoot.position.set(x, -0.39, z);
    boatRoot.rotation.y = ry;
    boatRoot.scale.setScalar(scale);

    // 左右微倾围合成空心舟形的编织草叶船舷
    const leftSide = new THREE.Mesh(leafWallGeo, boatLeafMat);
    leftSide.position.set(0, 0.02, -0.10);
    leftSide.rotation.x = 0.32;
    const rightSide = new THREE.Mesh(leafWallGeo, boatLeafMat);
    rightSide.position.set(0, 0.02, 0.10);
    rightSide.rotation.x = -0.32;

    const keel = new THREE.Mesh(keelGeo, boatRibMat);
    const floorSlat = new THREE.Mesh(boatFloorGeo, bambooMat);
    floorSlat.position.set(0, 0.03, 0);
    const seat = new THREE.Mesh(boatSeatGeo, bambooRimMat);
    seat.position.set(-0.04, 0.085, 0);

    // 船头弧形竹灯钩 + 迷你暖杏纸灯 + 柔和暖光晕
    const hook = new THREE.Mesh(prowHookGeo, bambooRimMat);
    const lantern = new THREE.Mesh(miniLanternGeo, miniLanternPaperMat);
    lantern.position.set(0.60, 0.16, 0);
    const lanternCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.056, 0.038, 6)), camphorDarkMat);
    lanternCap.position.set(0.60, 0.31, 0);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffc86c,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0.60, 0.23, 0);
    halo.scale.set(0.62, 0.62, 1);

    // 舟底水面暖光倒影圈
    const waterGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffc670,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const waterGlow = new THREE.Mesh(boatWaterGlowGeo, waterGlowMat);
    waterGlow.position.set(0.28, -0.012, 0);

    boatRoot.add(leftSide, rightSide, keel, floorSlat, seat, hook, lantern, lanternCap, halo, waterGlow);
    group.add(boatRoot);

    // 围绕小船缓缓扩散的水波涟漪环
    const ripMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xd8f5ec,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const ripple = new THREE.Mesh(rippleRingGeo, ripMat);
    ripple.position.set(x, -0.392, z);
    group.add(ripple);

    // 扎入河床（y = -1.10..+0.46）的拴船木桩 + 麻绳绕结 + 悬链系船绳
    if (typeof stakeX === 'number' && typeof stakeZ === 'number') {
      const stake = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.088, 1.56, 8)), camphorDarkMat);
      stake.position.set(stakeX, -0.32, stakeZ);
      const wrapRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.082, 0.018, 6, 12)), hempRopeMat);
      wrapRing.rotation.x = Math.PI * 0.5;
      wrapRing.position.set(stakeX, 0.22, stakeZ);
      group.add(stake, wrapRing);

      // 系船麻绳从木桩自然下垂至小船尾部系环
      const sternX = x - Math.cos(ry) * 0.48 * scale;
      const sternZ = z + Math.sin(ry) * 0.48 * scale;
      const midX = (stakeX + sternX) * 0.5;
      const midZ = (stakeZ + sternZ) * 0.5;
      const ropeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(stakeX, 0.22, stakeZ),
        new THREE.Vector3(midX, -0.14, midZ),
        new THREE.Vector3(sternX, -0.27, sternZ),
      ]);
      const ropeMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ropeCurve, 10, 0.013, 5, false)), hempRopeMat);
      group.add(ropeMesh);
    }

    return {
      root: boatRoot,
      baseX: x,
      baseY: -0.39,
      baseZ: z,
      baseRy: ry,
      haloMat,
      waterGlowMat,
      ripple,
      ripMat,
      phase,
    };
  }

  const mooredBoats = [
    // 西泊岸主景（对应交互点 ① chenglan_moored_leaf_boats @ -4.65, 1.55）
    buildMooredLeafBoat({ x: -4.75, z: 4.18, ry: 0.28, scale: 1.12, stakeX: -5.18, stakeZ: 3.55, phase: 0.2 }),
    buildMooredLeafBoat({ x: -3.58, z: 4.62, ry: -0.22, scale: 1.02, stakeX: -3.95, stakeZ: 3.58, phase: 1.9 }),
    buildMooredLeafBoat({ x: -5.68, z: 4.86, ry: 0.42, scale: 0.94, stakeX: -6.12, stakeZ: 3.62, phase: 3.4 }),
    // 东泊岸对称呼应景（邻近放船青石埠）
    buildMooredLeafBoat({ x: 4.35, z: 4.24, ry: -0.30, scale: 1.08, stakeX: 4.02, stakeZ: 3.55, phase: 4.7 }),
    buildMooredLeafBoat({ x: 5.48, z: 4.78, ry: 0.18, scale: 0.96, stakeX: 5.12, stakeZ: 3.58, phase: 5.8 }),
  ];

  // 岸边编船竹篮小景（位于 x = -4.72, z = 2.48，紧靠北溪岸）
  const weavingNook = new THREE.Group();
  weavingNook.position.set(-4.72, streetY, 2.48);
  const basketGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.32, 0.18),
    new THREE.Vector2(0.35, 0.34),
    new THREE.Vector2(0.31, 0.36),
    new THREE.Vector2(0.28, 0.16),
    new THREE.Vector2(0.20, 0.03),
    new THREE.Vector2(0.002, 0.03),
  ], 16));
  const reedBasket = new THREE.Mesh(basketGeo, bambooMat);
  reedBasket.castShadow = true;
  const basketRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.335, 0.018, 6, 20)), bambooRimMat);
  basketRim.rotation.x = Math.PI * 0.5;
  basketRim.position.y = 0.35;
  weavingNook.add(reedBasket, basketRim);

  // 竹篮内斜插新鲜青绿菖蒲/草叶原料簇
  const reedBundle = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'birch',
    width: 0.56,
    height: 0.54,
    depth: 0.56,
    layers: 5,
    color: 0xc2eab4,
    swayAmp: 0.03,
    seed: 931,
    withShadow: false,
  });
  reedBundle.position.set(0, 0.26, 0);
  weavingNook.add(reedBundle);
  foliageItems.push(reedBundle);

  // 篮旁矮竹凳 + 刚折好的小巧草叶模型舟与油纸小罐
  const lowBench = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.06, 0.34)), cedarWarmMat);
  lowBench.position.set(0.62, 0.32, 0.04);
  [-0.24, 0.24].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.32, 0.28)), camphorDarkMat);
    leg.position.set(0.62 + lx, 0.16, 0.04);
    weavingNook.add(leg);
  });
  const sampleBoat = new THREE.Mesh(leafWallGeo, boatLeafMat);
  sampleBoat.scale.setScalar(0.46);
  sampleBoat.position.set(0.56, 0.38, 0.04);
  sampleBoat.rotation.set(0.25, 0.35, 0);
  const oilPot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.072, 0.12, 10)), copperMat);
  oilPot.position.set(0.84, 0.41, 0.02);
  const nookShadow = H.createContactShadowDecal(tracker, { w: 1.65, d: 0.92, opacity: 0.42, y: streetShadowY - streetY, shape: 'rect' });
  nookShadow.position.set(0.32, streetShadowY - streetY, 0.02);
  weavingNook.add(lowBench, sampleBoat, oilPot, nookShadow);
  group.add(weavingNook);

  /* ==========================================================================
   * 【R5-3】定制招牌物 ②：暖黄灯笼茶点 / 草叶编织烟火小摊（x = 7.05, z = -2.28）
   *   避开肉饼摊(4.2,-4.4)、古樟广场(9.8,-4.6)与既有路灯(7.2,-3.1)，对应交互点 ② @ (7.05, -0.95)
   * ========================================================================== */
  const teaStallGroup = new THREE.Group();
  teaStallGroup.name = 'chenglan_tea_weaving_stall';
  teaStallGroup.position.set(7.05, streetY, -2.28);
  group.add(teaStallGroup);

  // 整摊底面接触阴影（y = 0.020）
  teaStallGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.55, d: 1.38, opacity: 0.46, y: streetShadowY - streetY, shape: 'rect' })
  );

  // 四根温棕樟木摊柱 + 暖木案台与下层储茶隔板
  [[-0.96, -0.44], [0.96, -0.44], [-0.96, 0.44], [0.96, 0.44]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.052, 2.24, 8)), camphorDarkMat);
    post.position.set(px, 1.12, pz);
    post.castShadow = true;
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.10, 0.14)), bluestoneMat);
    plinth.position.set(px, 0.05, pz);
    teaStallGroup.add(post, plinth);
  });

  const counterBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 0.72, 0.84)), camphorDarkMat);
  counterBody.position.set(0, 0.40, 0);
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  const counterTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.10, 0.065, 0.96)), cedarWarmMat);
  counterTop.position.set(0, 0.79, 0.02);
  counterTop.receiveShadow = true;
  const counterTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.04, 0.88)), brassMat);
  counterTrim.position.set(0, 0.14, 0);
  teaStallGroup.add(counterBody, counterTop, counterTrim);

  // 蓝染印花布艺挑帘顶棚 + 微风摆动前垂裙边
  const stallCanopyTex = createIndigoStallCanopyTex(THREE, tracker);
  const stallCanopyMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: stallCanopyTex,
    roughness: 0.76,
    side: THREE.DoubleSide,
  }));
  const stallRoof = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.38, 1.38)), stallCanopyMat);
  stallRoof.position.set(0, 2.24, 0.06);
  stallRoof.rotation.x = -Math.PI * 0.42;
  stallRoof.castShadow = true;
  teaStallGroup.add(stallRoof);

  const stallValancePivot = new THREE.Group();
  stallValancePivot.position.set(0, 2.06, 0.72);
  const stallValance = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.38, 0.24)), stallCanopyMat);
  stallValance.position.y = -0.12;
  stallValancePivot.add(stallValance);
  teaStallGroup.add(stallValancePivot);

  // 摊檐双角悬挂暖黄小纸灯笼（零 PointLight，纯温柔透纸自发光）
  const stallLanternPivots = [];
  [-0.96, 0.96].forEach((lx, idx) => {
    const lp = new THREE.Group();
    lp.position.set(lx, 2.04, 0.56);
    const body = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0),
      new THREE.Vector2(0.06, 0.02),
      new THREE.Vector2(0.105, 0.10),
      new THREE.Vector2(0.10, 0.20),
      new THREE.Vector2(0.055, 0.26),
      new THREE.Vector2(0.002, 0.27),
    ], 10)), miniLanternPaperMat);
    body.position.y = -0.30;
    const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.08, 0.03, 8)), camphorDarkMat);
    cap.position.y = -0.04;
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffc870,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.y = -0.17;
    sp.scale.set(0.86, 0.86, 1);
    lp.add(body, cap, sp);
    teaStallGroup.add(lp);
    stallLanternPivots.push({ pivot: lp, spMat, phase: idx * 2.1 });
  });

  // 桌面器物 ①：H.createTeaServiceSet 暖瓷茶碗点心组
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.86,
    includeStand: true,
    cups: 3,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xfbf7ee,
    goldColor: 0xdfb660,
    accentBlue: 0x245276,
  });
  teaService.position.set(-0.46, 0.825, 0.04);
  teaService.rotation.y = 0.18;
  teaStallGroup.add(teaService);

  // 桌面器物 ②：冒细白热气的双层竹蒸笼（LatheGeometry）+ 锤纹烤饼铜盘（LatheGeometry）
  const steamerGroup = new THREE.Group();
  steamerGroup.position.set(0.16, 0.825, -0.14);
  const tierGeo = tracker.geo(new THREE.CylinderGeometry(0.175, 0.175, 0.10, 18));
  const bandGeo = tracker.geo(new THREE.TorusGeometry(0.178, 0.011, 6, 20));
  for (let t = 0; t < 2; t++) {
    const tier = new THREE.Mesh(tierGeo, bambooMat);
    tier.position.y = 0.05 + t * 0.105;
    const band = new THREE.Mesh(bandGeo, bambooRimMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.095 + t * 0.105;
    steamerGroup.add(tier, band);
  }
  const lidGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.165, 0.032),
    new THREE.Vector2(0.08, 0.062),
    new THREE.Vector2(0.002, 0.072),
  ], 18));
  const steamerLid = new THREE.Mesh(lidGeo, bambooMat);
  steamerLid.position.y = 0.21;
  const lidHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.009, 6, 12, Math.PI)), bambooRimMat);
  lidHandle.position.y = 0.275;
  steamerGroup.add(steamerLid, lidHandle);

  // 竹蒸笼袅袅细白热气 Sprite 池
  const steamerWisps = [];
  for (let i = 0; i < 4; i++) {
    const wm = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xf7fbff,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }));
    const ws = new THREE.Sprite(wm);
    ws.position.set((i - 1.5) * 0.03, 0.32 + i * 0.08, 0);
    ws.scale.set(0.14, 0.18, 1);
    steamerGroup.add(ws);
    steamerWisps.push({ sprite: ws, mat: wm, phase: i * 1.55 });
  }
  teaStallGroup.add(steamerGroup);

  // 烤饼铜盘与 5 枚金黄芝麻烤饼
  const copperTrayGroup = new THREE.Group();
  copperTrayGroup.position.set(0.24, 0.825, 0.22);
  const copperPanGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.20, 0.032),
    new THREE.Vector2(0.188, 0.036),
    new THREE.Vector2(0.15, 0.008),
    new THREE.Vector2(0.002, 0.008),
  ], 18));
  copperTrayGroup.add(new THREE.Mesh(copperPanGeo, copperMat));
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2;
    const pie = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.062, 0.026, 12)), pastryGoldMat);
    pie.position.set(Math.cos(a) * 0.075, 0.022 + (p % 2) * 0.016, Math.sin(a) * 0.075);
    copperTrayGroup.add(pie);
  }
  teaStallGroup.add(copperTrayGroup);

  // 桌面器物 ③：H.createDetailedBookstack 澄岚镇志手抄册与草叶编织图谱
  const weavingBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.74,
    seed: 82,
    withShadow: true,
  });
  weavingBooks.position.set(0.68, 0.825, 0.02);
  weavingBooks.rotation.y = -0.28;
  teaStallGroup.add(weavingBooks);

  // 小摊西侧人字手绘价目与折船木牌（x = 5.88, z = -2.02，带接触阴影）
  const boardGroup = new THREE.Group();
  boardGroup.position.set(5.88, streetY, -2.02);
  boardGroup.rotation.y = 0.28;
  const boardTex = createTeaWeavingBoardTex(THREE, tracker);
  const boardFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: boardTex,
    roughness: 0.62,
    metalness: 0.04,
  }));
  const fLeaf = new THREE.Group();
  fLeaf.position.set(0, 0.88, 0);
  fLeaf.rotation.x = -0.18;
  const fFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.84, 0.045)), camphorDarkMat);
  fFrame.position.y = -0.32;
  fFrame.castShadow = true;
  const fPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.52, 0.74)), boardFaceMat);
  fPlane.position.set(0, -0.32, 0.025);
  [-0.26, 0.26].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.94, 0.042)), camphorDarkMat);
    leg.position.set(lx, -0.45, 0);
    fLeaf.add(leg);
  });
  fLeaf.add(fFrame, fPlane);

  const bLeaf = new THREE.Group();
  bLeaf.position.set(0, 0.88, 0);
  bLeaf.rotation.x = 0.20;
  [-0.26, 0.26].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.94, 0.042)), camphorDarkMat);
    leg.position.set(lx, -0.45, 0);
    bLeaf.add(leg);
  });
  const bBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.036, 0.03)), camphorDarkMat);
  bBrace.position.set(0, -0.58, 0);
  bLeaf.add(bBrace);
  boardGroup.add(
    fLeaf,
    bLeaf,
    H.createContactShadowDecal(tracker, { w: 0.78, d: 0.68, opacity: 0.40, y: streetShadowY - streetY, shape: 'rect' })
  );
  group.add(boardGroup);

  // 摊前两张温润樟木茶凳（各带接触阴影）
  [[6.38, -1.66], [7.72, -1.68]].forEach(([sx, sz]) => {
    const sg = new THREE.Group();
    sg.position.set(sx, streetY, sz);
    const seat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.21, 0.19, 0.045, 14)), cedarWarmMat);
    seat.position.y = 0.42;
    seat.castShadow = true;
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.3;
      const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.42, 6)), camphorDarkMat);
      leg.position.set(Math.cos(a) * 0.13, 0.21, Math.sin(a) * 0.13);
      leg.rotation.z = -Math.cos(a) * 0.12;
      leg.rotation.x = Math.sin(a) * 0.12;
      sg.add(leg);
    }
    sg.add(H.createContactShadowDecal(tracker, { w: 0.64, d: 0.64, opacity: 0.38, y: streetShadowY - streetY }));
    group.add(sg);
  });

  /* ==========================================================================
   * 【R5-4】定制招牌物 ③：溪桥头手绘风物木画廊（x = 1.48, z = -2.55）
   *   立于公会与肉饼摊之间的街巷空位，内嵌 H.createOrnateFramePainting 澄岚水乡画卷 + 手绘澄岚风物布告
   * ========================================================================== */
  const galleryGroup = new THREE.Group();
  galleryGroup.name = 'chenglan_scenic_gallery';
  galleryGroup.position.set(1.48, streetY, -2.55);
  galleryGroup.rotation.y = -0.14;
  group.add(galleryGroup);

  galleryGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.68, d: 1.24, opacity: 0.44, y: streetShadowY - streetY, shape: 'rect' })
  );

  [-1.08, 1.08].forEach((px) => {
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.22, 0.32)), bluestoneMat);
    plinth.position.set(px, 0.11, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 2.22, 0.13)), camphorDarkMat);
    post.position.set(px, 1.22, 0);
    post.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.045, 0.18)), brassMat);
    collar.position.set(px, 2.26, 0);
    galleryGroup.add(plinth, post, collar);
  });

  const galBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 1.28, 0.08)), camphorDarkMat);
  galBack.position.set(0, 1.42, 0);
  galBack.castShadow = true;
  const galLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.24, 0.075, 0.20)), cedarWarmMat);
  galLedge.position.set(0, 0.76, 0.04);
  const galTopBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.10, 0.22)), camphorDarkMat);
  galTopBeam.position.set(0, 2.14, 0);
  galleryGroup.add(galBack, galLedge, galTopBeam);

  // 青瓦双坡防雨小檐
  const eaveF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.56, 0.075, 0.52)), slateEaveMat);
  eaveF.position.set(0, 2.38, 0.18);
  eaveF.rotation.x = 0.44;
  eaveF.castShadow = true;
  const eaveB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.56, 0.075, 0.48)), slateEaveMat);
  eaveB.position.set(0, 2.38, -0.16);
  eaveB.rotation.x = -0.44;
  const eaveRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.065, 0.085)), brassMat);
  eaveRidge.position.set(0, 2.52, 0.01);
  galleryGroup.add(eaveF, eaveB, eaveRidge);

  // 左侧主画卷：H.createOrnateFramePainting 展示澄岚水乡画卷（withPointLight: false 零光源负担）
  const scenicPainting = H.createOrnateFramePainting(tracker, {
    width: 1.16,
    height: 0.92,
    frameWidth: 0.085,
    subject: 'seascape',
    seed: 18,
    frameColor: 0xd9ad58,
    withLightBar: true,
    withPointLight: false,
    scale: 1.0,
  });
  scenicPainting.position.set(-0.36, 1.42, 0.055);
  galleryGroup.add(scenicPainting);

  // 右侧展区：手绘澄岚镇风物布告
  const chronTex = createChenglanChronicleTex(THREE, tracker);
  const chronFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.96, 0.04)), brassMat);
  chronFrame.position.set(0.60, 1.42, 0.06);
  const chronPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.67, 0.89)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: chronTex, roughness: 0.72, metalness: 0.04 }))
  );
  chronPlane.position.set(0.60, 1.42, 0.084);
  galleryGroup.add(chronFrame, chronPlane);

  // 画廊底前绣球与鸢尾木花槽
  const galBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.28, 0.34)), camphorDarkMat);
  galBox.position.set(0, 0.14, 0.22);
  const galFlowers = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 1.32,
    height: 0.54,
    depth: 0.42,
    layers: 6,
    seed: 941,
    swayAmp: 0.04,
    withShadow: false,
  });
  galFlowers.position.set(0, 0.27, 0.22);
  galleryGroup.add(galBox, galFlowers);
  foliageItems.push(galFlowers);

  /* ==========================================================================
   * 【R6】次级微细节：岸边绣球 / 水鸢尾 / 垂藤花箱 + 湿石岸缘自然散落物
   * ========================================================================== */

  // 1. 溪岸 3 组雕木绣球/水鸢尾/垂藤花箱（紧贴北岸石沿，绝不挡通道）
  [
    { x: -6.28, z: 2.52, primary: 'frostBloom', vine: 'wisteria', seed: 951 },
    { x: 4.32,  z: 2.52, primary: 'wisteria',   vine: 'ivy',      seed: 952 },
    { x: 10.95, z: 2.52, primary: 'rose',       vine: 'ivy',      seed: 953 },
  ].forEach((pb) => {
    const pg = new THREE.Group();
    pg.position.set(pb.x, streetY, pb.z);
    const box = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.34, 0.40)), camphorDarkMat);
    box.position.y = 0.17;
    box.castShadow = true;
    const rim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.34, 0.048, 0.46)), cedarWarmMat);
    rim.position.y = 0.35;
    const bed = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: pb.primary,
      width: 1.18,
      height: 0.62,
      depth: 0.46,
      layers: 6,
      seed: pb.seed,
      swayAmp: 0.045,
      withShadow: false,
    });
    bed.position.y = 0.34;
    const drape = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: pb.vine,
      width: 1.06,
      height: 0.48,
      depth: 0.14,
      layers: 4,
      seed: pb.seed + 10,
      swayAmp: 0.055,
      withShadow: false,
    });
    drape.position.set(0, 0.36, 0.22);
    pg.add(
      box,
      rim,
      bed,
      drape,
      H.createContactShadowDecal(tracker, { w: 1.52, d: 0.66, opacity: 0.40, y: streetShadowY - streetY, shape: 'rect' })
    );
    group.add(pg);
    foliageItems.push(bed, drape);
  });

  // 2. 为既有 4 组街边花箱补缀垂瓣花藤（丰富建筑墙脚过渡）
  [
    { x: -12.6, z: -2.68, style: 'rose', seed: 961 },
    { x: -0.4,  z: -2.96, style: 'wisteria', seed: 962 },
    { x: 6.2,   z: -2.86, style: 'frostBloom', seed: 963 },
    { x: 12.8,  z: -2.96, style: 'ivy', seed: 964 },
  ].forEach((eb) => {
    const fl = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: eb.style,
      width: 0.96,
      height: 0.42,
      depth: 0.16,
      layers: 4,
      seed: eb.seed,
      swayAmp: 0.042,
      withShadow: false,
    });
    fl.position.set(eb.x, 0.44, eb.z);
    group.add(fl);
    foliageItems.push(fl);
  });

  // 3. 湿石岸缘自然散落物（H.createGroundScatterCluster：花瓣、枫柳落叶、湿润溪卵石、柔和岸石青苔）
  const scatterSpecs = [
    // 飘落花瓣：散落于茶点摊、画廊与溪岸花箱周边（y = 0.024 严高于 mainStreet 0.010）
    { x: 7.05,  z: -1.45, opts: { type: 'petals', count: 22, width: 3.4, depth: 1.5, scale: 0.98, y: 0.024, seed: 201 } },
    { x: 1.48,  z: -1.92, opts: { type: 'petals', count: 18, radius: 1.7, scale: 0.94, y: 0.024, seed: 202 } },
    { x: -5.45, z: 2.10,  opts: { type: 'petals', count: 20, radius: 2.0, scale: 0.96, y: 0.024, seed: 203 } },
    // 枫柳落叶：沿着桥头石板、古樟树前与溪岸飘散
    { x: 9.65,  z: -1.65, opts: { type: 'leaves', count: 24, width: 4.8, depth: 2.2, scale: 0.92, y: 0.024, seed: 301 } },
    { x: -0.25, z: 2.15,  opts: { type: 'leaves', count: 18, width: 5.2, depth: 1.1, scale: 0.88, y: 0.024, seed: 302 } },
    { x: -13.2, z: 1.95,  opts: { type: 'leaves', count: 18, width: 4.6, depth: 1.2, scale: 0.90, y: 0.024, seed: 303 } },
    // 湿润溪卵石：点缀南北路缘与溪岸石缝
    { x: -8.2,  z: -2.92, opts: { type: 'pebbles', count: 24, width: 12.0, depth: 0.48, scale: 0.76, color: 0x6d7b82, seed: 401 } },
    { x: 8.6,   z: -2.92, opts: { type: 'pebbles', count: 24, width: 12.0, depth: 0.48, scale: 0.76, color: 0x6d7b82, seed: 402 } },
    { x: -7.8,  z: 2.86,  opts: { type: 'pebbles', count: 26, width: 11.0, depth: 0.42, scale: 0.74, color: 0x62727a, seed: 403 } },
    { x: 9.4,   z: 2.86,  opts: { type: 'pebbles', count: 24, width: 10.5, depth: 0.42, scale: 0.74, color: 0x62727a, seed: 404 } },
    // 柔和岸石青苔枕（自然替代原场景 28 块粗糙十二面体青苔）
    { x: -10.5, z: 3.12,  opts: { type: 'moss', count: 18, width: 14.0, depth: 0.46, scale: 0.72, color: 0x3a6b42, y: 0.16, seed: 501 } },
    { x: 11.2,  z: 3.12,  opts: { type: 'moss', count: 16, width: 13.0, depth: 0.46, scale: 0.72, color: 0x3f7044, y: 0.16, seed: 502 } },
    { x: -7.0,  z: -3.60, opts: { type: 'moss', count: 10, radius: 1.55, scale: 0.56, color: 0x3b6c40, y: 0.12, seed: 503 } },
  ];

  scatterSpecs.forEach((sc) => {
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  });

  /* ==========================================================================
   * 【R8】2 处原著澄岚旅居日常 [E] 微交互（间距全部 >= 2.88m，严格位于 walkBounds 内）
   *   1. chenglan_moored_leaf_boats @ (-4.65, +1.55) r = 1.70
   *   2. chenglan_tea_weaving_stall @ (+7.05, -0.95) r = 1.65
   * ========================================================================== */
  const fxState = {
    boatBurstTimer: 0,
    boatBurstTotal: 4.4,
    boatDialogIdx: 0,

    teaBurstTimer: 0,
    teaBurstTotal: 4.2,
    teaDialogIdx: 0,
  };

  const mooredBoatLines = [
    '几艘用新鲜菖蒲与宽叶折好的草叶小船静静泊在岸边，船头系着小巧的暖黄油纸灯。麻绳随水波一紧一松，映得整条澄岚溪都软和下来。',
    '竹篮里还留着半折好的宽叶和一卷细麻线。……白天在北林和影豺周旋，傍晚蹲在溪边看人折草叶小船，这种反差倒意外地让人安心。',
    '水面上几盏迷你纸灯轻轻晃着，把岸石的倒影扯成一缕缕暖金色。不用压着魔力算计魔兽的扑击路线，只听溪水声发会儿呆，其实挺奢侈的。',
    '折草叶船的手艺看着简单，可要让船身在溪里漂得稳又不进水，叶脉的折痕得掐得很准。改天回霁馆，顺手折两只带给霁岚看看吧。',
  ];

  const teaWeavingLines = [
    '木牌上画着草叶船的三步折法，旁边写着「桂花芝麻烤饼四铜，青梅温茶两铜」。竹蒸笼掀开一角，白气混着桂花香往鼻尖直钻。',
    '案头上摊着一本翻旧了的《澄岚风物志》，书页里夹着干枯的樟树叶。页边有人用炭笔记着：暮色放船最宜从北岸石埠顺流送出。',
    '铜盘里的芝麻烤饼烤得焦黄酥脆。……霁岚今早又在院里扫完砂地就盯着空账本叹气，一会儿不如多买两块热饼带回霁馆当晚点。',
    '端起青花暖瓷杯吹了吹热气，青梅茶微酸带甜，正好压住春风里的干燥尘味。在澄岚住下的这三个月，大概是逃离王都后最平静的一段日子了。',
  ];

  function addPropMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.66, isPortal: false });
    m.group.position.set(x, 0.015, z); // 严格浮于 mainStreet 0.010 之上
    group.add(m.group);
    interactMarkers.push(m);
  }
  addPropMarker(-4.65, 1.55, 0x86efac);
  addPropMarker(7.05, -0.95, 0xfcd34d);

  const interactables = [
    {
      id: 'chenglan_moored_leaf_boats',
      label: '细看溪畔泊岸的草叶小船与纸灯',
      prompt: '按 [E] 俯身细看溪畔泊岸的草叶小船与暖纸灯',
      x: -4.65,
      z: 1.55,
      radius: 1.70,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.boatBurstTimer = fxState.boatBurstTotal;
        playSfx('water');
        scheduleEvent(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xffcf78, intensity: 4.0, x: -4.55, y: 0.6, z: 4.25 });

        const msg = mooredBoatLines[fxState.boatDialogIdx % mooredBoatLines.length];
        fxState.boatDialogIdx++;
        notify(msg, 4600);
      },
    },
    {
      id: 'chenglan_tea_weaving_stall',
      label: '驻足茶点小摊翻看草叶编织图谱与价目',
      prompt: '按 [E] 驻足暖灯茶点摊 · 翻看草叶编织图谱与价目',
      x: 7.05,
      z: -0.95,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.teaBurstTimer = fxState.teaBurstTotal;
        playSfx('paper');
        scheduleEvent(0.26, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xfde08a, intensity: 3.8, x: 7.05, y: 1.6, z: -2.28 });

        const msg = teaWeavingLines[fxState.teaDialogIdx % teaWeavingLines.length];
        fxState.teaDialogIdx++;
        notify(msg, 4600);
      },
    },
  ];

  /* ==========================================================================
   * 实时动态更新循环 update(dt, elapsed, env)（零每帧 GC）与完整释放 dispose()
   * ========================================================================== */
  let steamClock = 0;
  const flutterEnv = { windStrength: 0.3 };

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const rain = safeEnv.rainIntensity || 0;
    const wind = safeEnv.windStrength ?? 0.30;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const warmLv = 0.32 + dusk * 0.66 + night * 1.02;

    // 1. 驱动安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互高亮衰减
    let boatBoost = 0;
    if (fxState.boatBurstTimer > 0) {
      fxState.boatBurstTimer = Math.max(0, fxState.boatBurstTimer - safeDt);
      boatBoost = Math.sin((1 - fxState.boatBurstTimer / fxState.boatBurstTotal) * Math.PI);
    }
    let teaBoost = 0;
    if (fxState.teaBurstTimer > 0) {
      fxState.teaBurstTimer = Math.max(0, fxState.teaBurstTimer - safeDt);
      teaBoost = Math.sin((1 - fxState.teaBurstTimer / fxState.teaBurstTotal) * Math.PI);
    }

    // 3. 雨天露天木面/瓦檐微湿高光
    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = THREE.MathUtils.lerp(baseRoughness[i], baseRoughness[i] * 0.46, rain);
    }

    // 4. 溪街 4 盏雕花木铁提灯柱烛芯微颤 + 湿石暖黄倒影光池
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'boat' ? boatBoost : cl.tag === 'tea' ? teaBoost : 0;
      cl.post.setForcedOn(tagBoost > 0.12);
      cl.post.update(elapsed, safeEnv);
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.4 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.54,
        (0.11 + warmLv * 0.15 + rain * 0.12 + tagBoost * 0.18) * breath
      );
    }

    // 5. 5 艘泊岸草叶小船随水波轻浮摇摆、船头纸灯微颤与水面涟漪圈
    miniLanternPaperMat.emissiveIntensity = (0.72 + warmLv * 0.62 + boatBoost * 0.55 + teaBoost * 0.30)
      * (0.94 + 0.06 * Math.sin(elapsed * 5.2));
    for (let i = 0; i < mooredBoats.length; i++) {
      const b = mooredBoats[i];
      const waveAmp = 1.0 + wind * 0.45 + boatBoost * 0.55;
      b.root.position.y = b.baseY + Math.sin(elapsed * 2.1 + b.phase) * 0.026 * waveAmp;
      b.root.position.z = b.baseZ + Math.cos(elapsed * 1.15 + b.phase) * 0.045;
      b.root.rotation.z = Math.sin(elapsed * 1.85 + b.phase) * 0.055 * waveAmp;
      b.root.rotation.x = Math.cos(elapsed * 1.55 + b.phase) * 0.042 * waveAmp;
      b.root.rotation.y = b.baseRy + Math.sin(elapsed * 0.9 + b.phase) * 0.065;

      const glowFlicker = 0.88 + 0.12 * Math.sin(elapsed * 5.4 + b.phase);
      b.haloMat.opacity = Math.min(0.76, (0.24 + warmLv * 0.28 + boatBoost * 0.22) * glowFlicker);
      b.waterGlowMat.opacity = Math.min(0.46, (0.14 + warmLv * 0.16 + boatBoost * 0.16) * glowFlicker);

      const ripCycle = ((elapsed * (0.42 + boatBoost * 0.35) + b.phase * 0.31) % 1.0);
      const rScale = 0.72 + ripCycle * 0.92;
      b.ripple.scale.set(rScale, 1, rScale);
      b.ripMat.opacity = Math.sin(ripCycle * Math.PI) * (0.18 + boatBoost * 0.16);
    }

    // 6. 茶点摊热气（单调时钟）、竹蒸笼细白炊气、蓝染布帘、画廊顶灯、书堆铜书签与晾晒架微摆
    steamClock += safeDt * (1.0 + teaBoost * 0.95);
    teaService.update(steamClock);
    weavingBooks.update(elapsed);
    scenicPainting.update(elapsed, safeEnv);

    for (let i = 0; i < steamerWisps.length; i++) {
      const sw = steamerWisps[i];
      const cyc = ((steamClock * 0.38 + sw.phase) % 1.0);
      sw.sprite.position.y = 0.28 + cyc * 0.42;
      sw.sprite.position.x = Math.sin(elapsed * 1.6 + sw.phase) * 0.045 + cyc * wind * 0.14;
      const sc = 0.10 + cyc * (0.18 + teaBoost * 0.08);
      sw.sprite.scale.set(sc, sc * 1.25, 1);
      sw.mat.opacity = Math.sin(cyc * Math.PI) * (0.24 + teaBoost * 0.18);
    }

    stallValancePivot.rotation.x = Math.sin(elapsed * (2.0 + wind * 2.5)) * (0.045 + wind * 0.085);
    for (let i = 0; i < stallLanternPivots.length; i++) {
      const sl = stallLanternPivots[i];
      sl.pivot.rotation.z = Math.sin(elapsed * (1.8 + wind * 2.0) + sl.phase) * (0.04 + wind * 0.08);
      sl.spMat.opacity = Math.min(0.62, (0.18 + warmLv * 0.22 + teaBoost * 0.20));
    }
    for (let i = 0; i < rackHangItems.length; i++) {
      const rh = rackHangItems[i];
      rh.piv.rotation.z = Math.sin(elapsed * (2.1 + wind * 2.2) + rh.phase) * (0.04 + wind * 0.09);
    }

    // 7. 花箱垂藤、岸缘散落物与交互符印呼吸（零每帧临时对象分配）
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    flutterEnv.windStrength = (boatBoost > 0.05 || teaBoost > 0.05) ? Math.max(wind, 0.56) : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedCrudePlaceholders.length; i++) {
      try {
        maskedCrudePlaceholders[i].obj.visible = maskedCrudePlaceholders[i].prevVisible;
      } catch (_) {}
    }
    maskedCrudePlaceholders.length = 0;
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
