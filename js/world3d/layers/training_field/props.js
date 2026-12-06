/**
 * js/world3d/layers/training_field/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 结界演武训练场 — 英雄级细致物品景、次级微细节与原著感微交互层（Props Layer）
 *
 * 严格遵循零模块导入、零新增点光源、全 Canvas 兜底、零每帧 GC 与全器物配接触阴影铁律：
 *   1. 精雕演武武器架（定制 LatheGeometry / ExtrudeGeometry 骑士练习长剑、冰晶仪典矛、实木魔杖与黄铜护手槽架）
 *   2. 符文地阵光环外圈雕石嵌纹与微颤冰青/淡金流光（与基底中心 (0, -0.35) 大阵同心协调）
 *   3. 碎冰击痕与斜插寒霜冰簇（含程序化霜裂剑痕贴图、斜插晶棱与交互冰波响应）
 *   4. 备战实木铸铁长椅 + 伴生雕花小茶几 + 精装《魔导演武守则》书堆（H.createDetailedBookstack）+ 温热备战茶组（H.createTeaServiceSet）
 *   5. 4 盏对称银蓝结界魔晶灯柱（H.createCarvedLanternPost，严格 withLight: false，晶核呼吸微颤）
 *   6. 4 座石砌寒霜花坛（H.createLayeredFoliageCluster flowerbed）、散落残雪/演武石砾/书笺（H.createGroundScatterCluster）与体积雪晶光尘
 *   7. 3 处严格位于 walkBounds 内且与所有既有出口/交互点间距 >= 2.4m 的原著感 [E] 微交互
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeCanvasTex(THREE, tracker, canvas) {
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 程序化绘制：冰上切磋弯弧碎冰击痕贴图（白砂浅裂 + 冰晶霜花边缘，无 DOM 自动降级 null） */
function createFrostScarTexture(THREE, tracker) {
  const sz = 512;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, sz, sz);

  const cx = sz * 0.5;
  const cy = sz * 0.5;

  // 外圈柔白寒霜晕染
  const aura = ctx.createRadialGradient(cx, cy, 24, cx, cy, 232);
  aura.addColorStop(0.0, 'rgba(186, 230, 253, 0.56)');
  aura.addColorStop(0.42, 'rgba(147, 197, 253, 0.28)');
  aura.addColorStop(0.78, 'rgba(238, 246, 255, 0.10)');
  aura.addColorStop(1.0, 'rgba(238, 246, 255, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, sz, sz);

  // 主弯弧剑气霜裂沟壑
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(22, 88, 235, 0.42)';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(cx - 26, cy + 54, 152, -Math.PI * 0.72, -Math.PI * 0.16);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(147, 197, 253, 0.85)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx - 26, cy + 54, 152, -Math.PI * 0.72, -Math.PI * 0.16);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(244, 250, 255, 0.96)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx - 26, cy + 54, 152, -Math.PI * 0.70, -Math.PI * 0.18);
  ctx.stroke();

  // 放射状细微冰晶裂纹分支
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.76)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    const ang = -Math.PI * 0.70 + t * (Math.PI * 0.52);
    const sx = cx - 26 + Math.cos(ang) * 152;
    const sy = cy + 54 + Math.sin(ang) * 152;
    const dir = (i % 2 === 0 ? 1 : -1) * (0.45 + (i % 3) * 0.22);
    const len = 26 + (i % 4) * 14;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(ang + dir) * len, sy + Math.sin(ang + dir) * len);
    ctx.stroke();
  }
  ctx.restore();

  return finalizeCanvasTex(THREE, tracker, canvas);
}

/**
 * 1. 英雄道具①：精雕阿斯拉演武武器架
 *    定制立体菱形中脊长剑（配皮革/黄铜护鞘托靴）+ LatheGeometry 冰晶仪典矛 & 加粗镶金演武长杖 + 黄铜护手槽架
 */
function createDiamondSwordBladeGeo(THREE, tracker) {
  // 立体菱形中脊折面剑身（剑肩 y=1.04 向下优雅收束至底部剑尖 y=0.03，独立分面法线呈现锋利折光中脊）
  const sections = [
    { y: 1.04, hw: 0.032, hd: 0.015 },
    { y: 0.84, hw: 0.029, hd: 0.0135 },
    { y: 0.50, hw: 0.025, hd: 0.0115 },
    { y: 0.24, hw: 0.019, hd: 0.0090 },
    { y: 0.12, hw: 0.011, hd: 0.0055 },
  ];
  const tip = [0, 0.03, 0];
  const positions = [];
  const pushTri = (a, b, c) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };
  const ringPts = (s) => [
    [-s.hw, s.y, 0],
    [0, s.y, s.hd],
    [s.hw, s.y, 0],
    [0, s.y, -s.hd],
  ];

  // 顶面封口（衔接剑格下沿）
  const topR = ringPts(sections[0]);
  pushTri(topR[0], topR[1], topR[2]);
  pushTri(topR[0], topR[2], topR[3]);

  // 4 道立体菱形折面沿剑身向下收束
  for (let i = 0; i < sections.length - 1; i++) {
    const r0 = ringPts(sections[i]);
    const r1 = ringPts(sections[i + 1]);
    for (let k = 0; k < 4; k++) {
      const kn = (k + 1) % 4;
      pushTri(r0[k], r1[k], r1[kn]);
      pushTri(r0[k], r1[kn], r0[kn]);
    }
  }

  // 底部四棱剑尖收束三角面
  const botR = ringPts(sections[sections.length - 1]);
  for (let k = 0; k < 4; k++) {
    const kn = (k + 1) % 4;
    pushTri(botR[k], tip, botR[kn]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

function buildOrnateWeaponRack(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();
  root.name = 'asra_training_weapon_rack';

  // 接地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 3.05,
    d: 1.32,
    opacity: 0.46,
    y: 0.008,
    color: 0x101c34,
    shape: 'rect',
  });
  shadow.userData.isContactShadow = true;
  root.add(shadow);

  // 左右阶梯雪瓷石脚与锻铁卷花 A 字立架
  const trestleFootGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.14, 0.76));
  const postGeo = tracker.geo(new THREE.BoxGeometry(0.11, 1.72, 0.11));
  const topCapGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));

  [-1.14, 1.14].forEach((sx) => {
    const foot = new THREE.Mesh(trestleFootGeo, mats.porcelainStone);
    foot.position.set(sx, 0.07, 0);
    foot.receiveShadow = true;
    foot.castShadow = true;

    const frontLeg = new THREE.Mesh(postGeo, mats.walnut);
    frontLeg.position.set(sx, 0.96, 0.14);
    frontLeg.rotation.x = -0.11;
    frontLeg.castShadow = true;
    frontLeg.receiveShadow = true;

    const backLeg = new THREE.Mesh(postGeo, mats.walnut);
    backLeg.position.set(sx, 0.96, -0.14);
    backLeg.rotation.x = 0.11;
    backLeg.castShadow = true;
    backLeg.receiveShadow = true;

    // 侧方铸铁卷花支撑弧
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.18, -0.32),
      new THREE.Vector3(sx, 0.44, -0.18),
      new THREE.Vector3(sx, 0.44, 0.18),
      new THREE.Vector3(sx, 0.18, 0.32),
    ]);
    const scroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 14, 0.022, 6, false)), mats.iron);
    scroll.castShadow = true;

    const finial = new THREE.Mesh(topCapGeo, mats.gold);
    finial.scale.set(0.82, 1.45, 0.82);
    finial.position.set(sx, 1.92, 0);
    finial.castShadow = true;

    root.add(foot, frontLeg, backLeg, scroll, finial);
  });

  // 上中下胡桃木横梁 + 皇家蓝纹饰牌 + 黄铜护手槽架
  const lowTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.10, 0.48)), mats.walnut);
  lowTray.position.set(0, 0.24, 0);
  lowTray.receiveShadow = true;
  lowTray.castShadow = true;

  const midBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 0.09, 0.12)), mats.walnut);
  midBar.position.set(0, 1.35, 0.0);
  midBar.castShadow = true;
  midBar.receiveShadow = true;

  const topCrestBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.46, 0.12, 0.18)), mats.walnut);
  topCrestBar.position.set(0, 1.78, 0);
  topCrestBar.castShadow = true;
  topCrestBar.receiveShadow = true;

  // 黄铜护手托槽横轨（前表面 z=0.1425 与顶面 y=1.3945 精准承托剑身背部与护手下沿，彻底错开 midBar z∈[-0.06,+0.06]！）
  const brassRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.18, 0.045, 0.085)), mats.gold);
  brassRail.position.set(0, 1.372, 0.10);
  brassRail.castShadow = true;
  root.add(lowTray, midBar, topCrestBar, brassRail);

  const notchGeo = tracker.geo(new THREE.BoxGeometry(0.036, 0.08, 0.115));
  const notchXs = [-1.03, -0.725, -0.415, -0.09, 0.22, 0.51, 0.795, 1.05];
  for (let n = 0; n < notchXs.length; n++) {
    const notch = new THREE.Mesh(notchGeo, mats.gold);
    notch.position.set(notchXs[n], 1.395, 0.155);
    root.add(notch);
  }

  // 顶额倒角哥特盾徽（皇家蓝盾牌 + 香槟金镶边与冰晶纹章，取代扁平八面体）
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(0, -0.22);
  shieldShape.quadraticCurveTo(0.18, -0.10, 0.17, 0.14);
  shieldShape.lineTo(0.13, 0.20);
  shieldShape.lineTo(-0.13, 0.20);
  shieldShape.lineTo(-0.17, 0.14);
  shieldShape.quadraticCurveTo(-0.18, -0.10, 0, -0.22);
  shieldShape.closePath();
  const crestShieldGeo = tracker.geo(new THREE.ExtrudeGeometry(shieldShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  crestShieldGeo.center();
  const crestShield = new THREE.Mesh(crestShieldGeo, mats.royalBlue);
  crestShield.position.set(0, 1.82, 0.105);

  const crestRim = new THREE.Mesh(crestShieldGeo, mats.gold);
  crestRim.scale.set(1.12, 1.10, 0.72);
  crestRim.position.set(0, 1.82, 0.095);

  const crestEmblem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.065, 0.024, 6)), mats.gold);
  crestEmblem.rotation.x = Math.PI * 0.5;
  crestEmblem.position.set(0, 1.84, 0.132);
  root.add(crestRim, crestShield, crestEmblem);

  // --- 3 柄定制立体菱形中脊阿斯拉骑士练习长剑（横护手收窄 ~19%、槽距拓宽至 0.31m 并错开挂高，绝不粘连！）---
  const bladeGeo = createDiamondSwordBladeGeo(THREE, tracker);
  const fullerGeo = tracker.geo(new THREE.BoxGeometry(0.012, 0.54, 0.025));

  // 底部皮革护鞘托靴 + 黄铜剑尖护靴箍（稳托收束剑尖并优雅落于下托槽）
  const scabbardBootGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.00),
    new THREE.Vector2(0.015, 0.045),
    new THREE.Vector2(0.023, 0.12),
    new THREE.Vector2(0.027, 0.21),
    new THREE.Vector2(0.024, 0.22),
  ], 8));
  const chapeTipGeo = tracker.geo(new THREE.ConeGeometry(0.018, 0.055, 8));
  const chapeCollarGeo = tracker.geo(new THREE.TorusGeometry(0.026, 0.006, 6, 14));
  const throatCollarGeo = tracker.geo(new THREE.BoxGeometry(0.072, 0.032, 0.038));

  const gripProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.030, 0.018),
    new THREE.Vector2(0.018, 0.045),
    new THREE.Vector2(0.020, 0.14),
    new THREE.Vector2(0.022, 0.24),
    new THREE.Vector2(0.018, 0.27),
  ];
  const gripGeo = tracker.geo(new THREE.LatheGeometry(gripProfile, 12));
  // 香槟金横护手较初版 0.24m 收窄 ~21% 至 0.188m，端球 r=0.017m 落位于 ±0.096m（总宽 0.226m < 槽距 0.310m，净空 8.4cm）
  const guardGeo = tracker.geo(new THREE.BoxGeometry(0.188, 0.028, 0.038));
  const guardCenterGeo = tracker.geo(new THREE.BoxGeometry(0.054, 0.042, 0.046));
  const guardTipGeo = tracker.geo(new THREE.SphereGeometry(0.017, 10, 8));
  const pommelGeo = tracker.geo(new THREE.OctahedronGeometry(0.034, 0));

  const swordXs = [-0.88, -0.57, -0.26];
  const swordRestZ = 0.195;
  const swordRestBaseGeo = tracker.geo(new THREE.BoxGeometry(0.115, 0.058, 0.11));
  const swordRestRimGeo = tracker.geo(new THREE.BoxGeometry(0.125, 0.016, 0.12));
  const swordRigs = [];
  for (let i = 0; i < 3; i++) {
    // 底部深棕实心横木顶面 (y=0.29) 前排专属胡桃木镶黄铜剑尖托槽（z=0.195，使剑身完全靠于黄铜槽前、零切穿 midBar）
    const restBase = new THREE.Mesh(swordRestBaseGeo, mats.walnut);
    restBase.position.set(swordXs[i], 0.319, swordRestZ);
    restBase.castShadow = true;
    restBase.receiveShadow = true;
    const restRim = new THREE.Mesh(swordRestRimGeo, mats.gold);
    restRim.position.set(swordXs[i], 0.348, swordRestZ);
    root.add(restBase, restRim);

    const sg = new THREE.Group();
    sg.name = `rack_training_sword_${i}`;

    const blade = new THREE.Mesh(bladeGeo, mats.steelBlade);
    blade.castShadow = true;
    blade.receiveShadow = true;

    const fuller = new THREE.Mesh(fullerGeo, mats.iron);
    fuller.position.y = 0.72;

    const throat = new THREE.Mesh(throatCollarGeo, mats.gold);
    throat.position.y = 1.03;

    const boot = new THREE.Mesh(scabbardBootGeo, mats.leather);
    boot.scale.set(1.22, 1.0, 0.68);
    boot.position.y = 0.02;
    boot.castShadow = true;
    const chapeTip = new THREE.Mesh(chapeTipGeo, mats.gold);
    chapeTip.rotation.x = Math.PI;
    chapeTip.position.y = 0.018;
    const chapeBand = new THREE.Mesh(chapeCollarGeo, mats.gold);
    chapeBand.rotation.x = Math.PI * 0.5;
    chapeBand.scale.set(1.24, 0.70, 1.0);
    chapeBand.position.y = 0.22;

    const guardGroup = new THREE.Group();
    guardGroup.name = `sword_guard_${i}`;
    guardGroup.position.y = 1.06;
    const guard = new THREE.Mesh(guardGeo, mats.gold);
    guard.castShadow = true;
    const guardCenter = new THREE.Mesh(guardCenterGeo, mats.gold);
    const tipL = new THREE.Mesh(guardTipGeo, mats.gold);
    tipL.position.set(-0.096, 0, 0);
    const tipR = new THREE.Mesh(guardTipGeo, mats.gold);
    tipR.position.set(0.096, 0, 0);
    guardGroup.add(guard, guardCenter, tipL, tipR);

    const grip = new THREE.Mesh(gripGeo, mats.leather);
    grip.position.y = 1.075;
    grip.castShadow = true;

    const pommel = new THREE.Mesh(pommelGeo, mats.gold);
    pommel.position.y = 1.37;

    sg.add(blade, fuller, throat, boot, chapeTip, chapeBand, guardGroup, grip, pommel);
    // 全部 3 把长剑按剑尖精确坐实托槽顶面（baseY=0.356，零悬空）、护手下沿稳压黄铜托轨 y=1.395、剑身靠于槽前零切穿 midBar
    const baseY = 0.356;
    sg.position.set(swordXs[i], baseY, swordRestZ);
    sg.rotation.x = -0.036;
    root.add(sg);
    swordRigs.push({ group: sg, baseY });
  }

  // --- 2 柄 LatheGeometry + 晶体矛头 冰晶仪典矛 ---
  const spearShaftProfile = [
    new THREE.Vector2(0.018, 0.0),
    new THREE.Vector2(0.026, 0.16),
    new THREE.Vector2(0.022, 1.15),
    new THREE.Vector2(0.027, 1.54),
    new THREE.Vector2(0.036, 1.62),
    new THREE.Vector2(0.018, 1.68),
  ];
  const spearShaftGeo = tracker.geo(new THREE.LatheGeometry(spearShaftProfile, 10));
  const spearHeadGeo = tracker.geo(new THREE.OctahedronGeometry(0.088, 0));
  const spearFlangeGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.028, 0.028));

  const iceCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbfe9ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.56,
    roughness: 0.08,
    metalness: 0.10,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.90,
  }));

  const spearRigs = [];
  for (let i = 0; i < 2; i++) {
    const spg = new THREE.Group();
    const shaft = new THREE.Mesh(spearShaftGeo, mats.porcelainStone);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    const collar = new THREE.Mesh(spearFlangeGeo, mats.gold);
    collar.position.y = 1.64;
    const tassel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.048, 0.18, 8)), mats.royalBlue);
    tassel.position.set(0, 1.50, 0.03);
    const head = new THREE.Mesh(spearHeadGeo, iceCrystalMat);
    head.scale.set(0.68, 2.55, 0.48);
    head.position.y = 1.88;

    spg.add(shaft, collar, tassel, head);
    const sx = 0.08 + i * 0.28;
    spg.position.set(sx, 0.295, 0.205);
    spg.rotation.x = -0.036;
    root.add(spg);
    spearRigs.push({ group: spg, baseY: 0.295 });
  }

  // --- 2 柄加粗实木镶香槟金杖箍与端帽演武长杖（直径强化 ~48%，增补三道香槟金杖箍、黄铜底端帽与托晶冠座）---
  const wandProfile = [
    new THREE.Vector2(0.022, 0.08),
    new THREE.Vector2(0.034, 0.24),
    new THREE.Vector2(0.028, 0.78),
    new THREE.Vector2(0.026, 1.38),
    new THREE.Vector2(0.038, 1.49),
    new THREE.Vector2(0.028, 1.56),
  ];
  const wandGeo = tracker.geo(new THREE.LatheGeometry(wandProfile, 12));
  const wandEndCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.008, 0.00),
    new THREE.Vector2(0.025, 0.035),
    new THREE.Vector2(0.030, 0.10),
    new THREE.Vector2(0.026, 0.13),
  ], 12));
  const wandBandSleeveGeo = tracker.geo(new THREE.CylinderGeometry(0.033, 0.033, 0.055, 12));
  const wandBandRimGeo = tracker.geo(new THREE.TorusGeometry(0.035, 0.007, 6, 16));
  const wandCrownCupGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.028, 0.085, 10));
  const wandGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.072, 0));
  const wandRingGeo = tracker.geo(new THREE.TorusGeometry(0.102, 0.013, 8, 20));

  const wandGems = [];
  for (let i = 0; i < 2; i++) {
    const wg = new THREE.Group();
    wg.name = `rack_training_staff_${i}`;
    const body = new THREE.Mesh(wandGeo, mats.oak);
    body.castShadow = true;
    body.receiveShadow = true;

    const endCap = new THREE.Mesh(wandEndCapGeo, mats.gold);
    endCap.castShadow = true;

    // 3 道香槟金杖箍（握柄下箍 / 中段饰箍 / 上颈承托箍）
    const bandYs = [0.42, 0.94, 1.44];
    for (let b = 0; b < bandYs.length; b++) {
      const sleeve = new THREE.Mesh(wandBandSleeveGeo, mats.gold);
      sleeve.position.y = bandYs[b];
      const rimTop = new THREE.Mesh(wandBandRimGeo, mats.gold);
      rimTop.rotation.x = Math.PI * 0.5;
      rimTop.position.y = bandYs[b] + 0.028;
      const rimBot = new THREE.Mesh(wandBandRimGeo, mats.gold);
      rimBot.rotation.x = Math.PI * 0.5;
      rimBot.position.y = bandYs[b] - 0.028;
      wg.add(sleeve, rimTop, rimBot);
    }

    const crownCup = new THREE.Mesh(wandCrownCupGeo, mats.gold);
    crownCup.position.y = 1.56;
    const ring = new THREE.Mesh(wandRingGeo, mats.gold);
    ring.position.y = 1.68;
    const gem = new THREE.Mesh(wandGemGeo, iceCrystalMat);
    gem.position.y = 1.68;

    wg.add(body, endCap, crownCup, ring, gem);
    wg.position.set(0.66 + i * 0.27, 0.295, 0.208);
    wg.rotation.x = -0.036;
    root.add(wg);
    wandGems.push(gem);
  }

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const rackHaloMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let rackHalo = null;
  if (rackHaloMat) {
    rackHalo = new THREE.Sprite(rackHaloMat);
    rackHalo.position.set(0.18, 1.95, 0.08);
    rackHalo.scale.set(1.8, 1.1, 1);
    root.add(rackHalo);
  }

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      inspectPulse = Math.max(0, inspectPulse - dt * 0.65);
      const lift = Math.sin(inspectPulse * Math.PI);
      const nightF = (env && env.nightFactor) || 0;
      const flash = (env && env.lightningFlash) || 0;

      // 领衔练习剑与冰晶仪典矛响应交互微颤轻升
      swordRigs[1].group.position.y = swordRigs[1].baseY + lift * 0.14;
      spearRigs[0].group.position.y = spearRigs[0].baseY + lift * 0.11;

      for (let i = 0; i < wandGems.length; i++) {
        wandGems[i].rotation.y = elapsed * (1.2 + lift * 3.0) + i;
      }

      iceCrystalMat.emissiveIntensity = Math.min(1.30, 0.48 + nightF * 0.32 + lift * 0.48 + flash * 0.28);
      if (rackHaloMat && rackHalo) {
        rackHaloMat.opacity = Math.min(0.46, 0.12 + nightF * 0.16 + lift * 0.24);
        const sc = 1.65 + lift * 0.72;
        rackHalo.scale.set(sc, sc * 0.62, 1);
      }
    },
  };
}

/**
 * 2. 英雄道具②：平滑 64 段倒角雕石嵌纹椭圆环与微颤冰青/淡金流光
 *    连续扫掠平滑贴砂石环（rx=5.18 / rz=4.72），零 16 边直条与凸起方贴纸，与基底霜阵完美同心
 */
function buildOuterRuneStoneRing(THREE, tracker, mats) {
  const root = new THREE.Group();
  root.position.set(0, 0.018, -0.35);

  const rx = 5.18;
  const rz = 4.72;
  const segCount = 64;

  // 连续 64 段倒角石雕椭圆截面扫掠体（内斜面 -> 平面石顶 -> 外斜面，完全平滑无折角）
  const profile = [
    { dr: -0.22, y: 0.000 },
    { dr: -0.17, y: 0.022 },
    { dr: 0.17,  y: 0.022 },
    { dr: 0.22,  y: 0.000 },
  ];
  const pCount = profile.length;
  const ringPos = [];
  const ringUvs = [];
  const ringIdx = [];
  for (let i = 0; i <= segCount; i++) {
    const u = i / segCount;
    const ang = u * Math.PI * 2;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    // 椭圆单位外法向
    let nx = c / rx;
    let nz = s / rz;
    const nLen = Math.hypot(nx, nz) || 1;
    nx /= nLen;
    nz /= nLen;
    const bx = c * rx;
    const bz = s * rz;
    for (let k = 0; k < pCount; k++) {
      const pt = profile[k];
      ringPos.push(bx + nx * pt.dr, pt.y, bz + nz * pt.dr);
      ringUvs.push(u * 12, k / (pCount - 1));
    }
    if (i < segCount) {
      for (let k = 0; k < pCount - 1; k++) {
        const a = i * pCount + k;
        const b = a + 1;
        const d = (i + 1) * pCount + k;
        const e = d + 1;
        ringIdx.push(a, d, b, b, d, e);
      }
    }
  }
  const stoneRingGeo = tracker.geo(new THREE.BufferGeometry());
  stoneRingGeo.setAttribute('position', new THREE.Float32BufferAttribute(ringPos, 3));
  stoneRingGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ringUvs, 2));
  stoneRingGeo.setIndex(ringIdx);
  stoneRingGeo.computeVertexNormals();
  const stoneRingMesh = new THREE.Mesh(stoneRingGeo, mats.porcelainStone);
  stoneRingMesh.receiveShadow = true;
  root.add(stoneRingMesh);

  // 连续 64 段嵌入式香槟金细铜嵌线（紧贴雕石表面 y=0.024，精细勾勒演武界环）
  const inlayPos = [];
  const inlayIdx = [];
  const inlayHalfW = 0.028;
  for (let i = 0; i <= segCount; i++) {
    const ang = (i / segCount) * Math.PI * 2;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    let nx = c / rx;
    let nz = s / rz;
    const nLen = Math.hypot(nx, nz) || 1;
    nx /= nLen;
    nz /= nLen;
    const bx = c * rx;
    const bz = s * rz;
    inlayPos.push(bx - nx * inlayHalfW, 0.0245, bz - nz * inlayHalfW);
    inlayPos.push(bx + nx * inlayHalfW, 0.0245, bz + nz * inlayHalfW);
    if (i < segCount) {
      const base = i * 2;
      inlayIdx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
  }
  const inlayGeo = tracker.geo(new THREE.BufferGeometry());
  inlayGeo.setAttribute('position', new THREE.Float32BufferAttribute(inlayPos, 3));
  inlayGeo.setIndex(inlayIdx);
  inlayGeo.computeVertexNormals();
  const inlayMesh = new THREE.Mesh(inlayGeo, mats.gold);
  root.add(inlayMesh);

  // 12 枚平嵌式圆形铜饰方位锚钉（与石面齐平，告别棱角方贴纸）
  const rivetGeo = tracker.geo(new THREE.CylinderGeometry(0.085, 0.095, 0.008, 12));
  const rivetBlueGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.052, 0.010, 12));
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const kx = Math.cos(ang) * rx;
    const kz = Math.sin(ang) * rz;
    const rivet = new THREE.Mesh(rivetGeo, mats.gold);
    rivet.position.set(kx, 0.024, kz);
    const jewel = new THREE.Mesh(rivetBlueGeo, i % 3 === 0 ? mats.royalBlue : mats.ashlarStone);
    jewel.position.set(kx, 0.025, kz);
    root.add(rivet, jewel);
  }

  // 椭圆流光着色器细带（冰青 × 淡金顺逆交替微辉，贴合雕石内槽）
  const segRing = 96;
  const innerR = 0.968;
  const outerR = 1.032;
  const verts = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= segRing; i++) {
    const u = i / segRing;
    const ang = u * Math.PI * 2;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    verts.push(c * rx * innerR, 0.027, s * rz * innerR);
    uvs.push(u, 0);
    verts.push(c * rx * outerR, 0.027, s * rz * outerR);
    uvs.push(u, 1);
    if (i < segRing) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  const flowGeo = tracker.geo(new THREE.BufferGeometry());
  flowGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  flowGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  flowGeo.setIndex(indices);

  const flowMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 0.72 },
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
      varying vec2 vUv;
      void main() {
        float radial = 1.0 - abs(vUv.y - 0.5) * 2.0;
        radial = pow(max(0.0, radial), 2.1);
        float w1 = 0.5 + 0.5 * sin(vUv.x * 50.265 - uTime * 2.0);
        float w2 = 0.5 + 0.5 * sin(vUv.x * 100.53 + uTime * 2.8);
        float ticks = pow(max(0.0, cos(vUv.x * 75.398)), 10.0);
        vec3 cyan = vec3(0.576, 0.773, 0.992);
        vec3 gold = vec3(0.898, 0.757, 0.420);
        vec3 col = mix(cyan, gold, 0.28 + 0.42 * w2);
        float a = radial * (0.14 + 0.26 * w1 + 0.18 * ticks) * uBoost;
        gl_FragColor = vec4(col, min(0.76, a));
      }
    `,
  }));
  const flowMesh = new THREE.Mesh(flowGeo, flowMat);
  flowMesh.renderOrder = 2;
  root.add(flowMesh);

  return {
    group: root,
    update(elapsed, env) {
      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;
      const flash = (env && env.lightningFlash) || 0;
      flowMat.uniforms.uTime.value = elapsed;
      flowMat.uniforms.uBoost.value = 0.72 + duskF * 0.28 + nightF * 0.58 + flash * 0.75;
    },
  };
}

/**
 * 3. 英雄道具③：碎冰击痕与斜插寒霜冰簇（支持交互霜波激发）
 */
function buildFrostScarCluster(THREE, tracker, H, worldTex, mats, { scale = 1.0, interactive = true } = {}) {
  const root = new THREE.Group();

  // 接地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.15 * scale,
    d: 1.85 * scale,
    opacity: 0.34,
    y: 0.006,
    color: 0x101c34,
    shape: 'oval',
  });
  root.add(shadow);

  // 弯弧碎冰击痕贴花（带无 DOM 纯色降级）
  const scarTex = createFrostScarTexture(THREE, tracker);
  const scarMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(scarTex ? { map: scarTex } : {}),
    color: 0xcbe8ff,
    transparent: true,
    opacity: scarTex ? 0.88 : 0.38,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  }));
  const scarMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.35 * scale, 2.15 * scale)), scarMat);
  scarMesh.rotation.x = -Math.PI * 0.5;
  scarMesh.position.y = 0.018;
  scarMesh.renderOrder = 2;
  root.add(scarMesh);

  // 3.1 柔和凝霜雪裙底座（有机交叠低矮雪丘，让寒霜晶刃自然破雪而出，绝不裸插光秃砂面）
  const snowSkirtMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef6ff,
    roughness: 0.62,
    metalness: 0.02,
    emissive: new THREE.Color(0xcbe8ff),
    emissiveIntensity: 0.08,
  }));
  const snowMoundGeo = tracker.geo(new THREE.SphereGeometry(0.46 * scale, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52));
  const skirtSpecs = [
    { x: 0.02,  z: 0.0,   sx: 1.55, sy: 0.28, sz: 1.38, ry: 0.2 },
    { x: -0.34, z: 0.16,  sx: 1.05, sy: 0.22, sz: 0.92, ry: 1.1 },
    { x: 0.36,  z: 0.08,  sx: 1.00, sy: 0.20, sz: 0.88, ry: -0.6 },
    { x: -0.08, z: -0.30, sx: 0.96, sy: 0.19, sz: 0.86, ry: 0.8 },
  ];
  for (let i = 0; i < skirtSpecs.length; i++) {
    const sk = skirtSpecs[i];
    const mound = new THREE.Mesh(snowMoundGeo, snowSkirtMat);
    mound.position.set(sk.x * scale, 0.004, sk.z * scale);
    mound.scale.set(sk.sx, sk.sy, sk.sz);
    mound.rotation.y = sk.ry;
    mound.receiveShadow = true;
    root.add(mound);
  }

  // 3.2 多面削切寒霜冰晶刃簇（flatShading 棱面折光 + 六棱锥顶 LatheGeometry 晶体）
  const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd4f1ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.48,
    roughness: 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    flatShading: true,
    transparent: true,
    opacity: 0.90,
  }));

  function createFacetedShardGeo(r, h) {
    const pts = [
      new THREE.Vector2(r * 0.84, 0.0),
      new THREE.Vector2(r * 1.04, h * 0.22),
      new THREE.Vector2(r * 0.88, h * 0.68),
      new THREE.Vector2(r * 0.42, h * 0.86),
      new THREE.Vector2(0.004,    h),
    ];
    const g = new THREE.LatheGeometry(pts, 6);
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  const shardSpecs = [
    { x: 0.04,  z: -0.02, r: 0.135, h: 0.82, rx: 0.30,  rz: -0.24 },
    { x: -0.24, z: 0.12,  r: 0.108, h: 0.60, rx: 0.38,  rz: 0.26 },
    { x: 0.28,  z: 0.08,  r: 0.098, h: 0.54, rx: -0.24, rz: -0.40 },
    { x: -0.10, z: -0.24, r: 0.092, h: 0.48, rx: -0.36, rz: 0.18 },
    { x: 0.19,  z: -0.20, r: 0.080, h: 0.40, rx: 0.20,  rz: -0.48 },
    { x: -0.34, z: -0.08, r: 0.072, h: 0.34, rx: -0.18, rz: 0.44 },
  ];
  const crystalMeshes = [];
  for (let i = 0; i < shardSpecs.length; i++) {
    const sp = shardSpecs[i];
    const geo = createFacetedShardGeo(sp.r * scale, sp.h * scale);
    const mesh = new THREE.Mesh(geo, crystalMat);
    mesh.position.set(sp.x * scale, 0.02 * scale, sp.z * scale);
    mesh.rotation.set(sp.rx, i * 0.92, sp.rz);
    mesh.castShadow = true;
    root.add(mesh);
    crystalMeshes.push(mesh);
  }

  // 散落于雪裙外沿的锋锐多面碎冰碴
  const chipGeo = tracker.geo(new THREE.TetrahedronGeometry(0.075 * scale, 0));
  const chipCoords = [
    [-0.56, 0.24, 0.95], [-0.40, -0.32, 1.05], [0.54, 0.26, 0.88],
    [0.46, -0.34, 0.98], [0.06, 0.48, 0.90], [-0.18, 0.42, 0.78],
    [0.68, -0.06, 0.72],
  ];
  for (let i = 0; i < chipCoords.length; i++) {
    const [cx, cz, sc] = chipCoords[i];
    const chip = new THREE.Mesh(chipGeo, crystalMat);
    chip.scale.set(sc * 1.35, sc * 0.42, sc * 0.92);
    chip.position.set(cx * scale, 0.028 * scale, cz * scale);
    chip.rotation.set(0.35 + i * 0.2, i * 1.15, 0.22);
    root.add(chip);
  }

  // 霜气柔光 Halo 与交互扩张冰环
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const mistMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let mistSprite = null;
  if (mistMat) {
    mistSprite = new THREE.Sprite(mistMat);
    mistSprite.position.set(0, 0.34 * scale, 0);
    mistSprite.scale.set(1.65 * scale, 1.10 * scale, 1);
    root.add(mistSprite);
  }

  let ringMesh = null;
  let ringMat = null;
  if (interactive) {
    ringMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    ringMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.45, 0.62, 28)), ringMat);
    ringMesh.rotation.x = -Math.PI * 0.5;
    ringMesh.position.y = 0.04;
    ringMesh.visible = false;
    root.add(ringMesh);
  }

  let pulseT = 0;

  return {
    group: root,
    triggerInspect() {
      pulseT = 1.0;
    },
    update(dt, elapsed, env) {
      pulseT = Math.max(0, pulseT - dt * 0.72);
      const nightF = (env && env.nightFactor) || 0;
      const flash = (env && env.lightningFlash) || 0;
      const shimmer = 0.92 + 0.08 * Math.sin(elapsed * 2.4);

      crystalMat.emissiveIntensity = Math.min(1.30, (0.42 + nightF * 0.34) * shimmer + pulseT * 0.52 + flash * 0.28);
      if (mistMat && mistSprite) {
        mistMat.opacity = Math.min(0.50, (0.18 + nightF * 0.16) * shimmer + pulseT * 0.24);
        const sc = (1.55 + pulseT * 0.75) * scale;
        mistSprite.scale.set(sc, sc * 0.68, 1);
      }
      if (ringMesh && ringMat) {
        if (pulseT > 0.01) {
          ringMesh.visible = true;
          const prog = 1.0 - pulseT;
          const rSc = 0.55 + prog * 2.45;
          ringMesh.scale.set(rSc, rSc, 1);
          ringMat.opacity = pulseT * 0.78;
        } else {
          ringMesh.visible = false;
        }
      }
    },
  };
}

/**
 * 4. 英雄道具④：备战实木铸铁长椅 + 伴生雕花茶几 + 精装《魔导演武守则》书堆 + 温热备战茶组
 *    全量子网强制 castShadow = true & receiveShadow = true，独立接地接触阴影组含四腿独立 AO 压暗贴片，
 *    白色小茶几沿 X 向左外移 0.36m 并与右侧深棕木长椅拉开 ~0.29m 通透间隙。
 */
function buildWarmupBenchAndTeaNook(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();
  root.name = 'prep_bench_tea_codex';

  const shadowGroup = new THREE.Group();
  shadowGroup.name = 'prep_bench_tea_codex_contact_shadows';

  const addGroundAoDecal = (parent, opts) => {
    const decal = H.createContactShadowDecal(tracker, opts);
    decal.renderOrder = 3;
    decal.userData.isContactShadow = true;
    parent.add(decal);
    return decal;
  };

  // --- 4A. 备战实木铸铁长椅（位于局部 (0.80, 0, 0.06)，与左侧茶几拉开清晰透气间隙）---
  const bench = new THREE.Group();
  bench.name = 'prep_bench';
  bench.position.set(0.80, 0, 0.06);
  bench.rotation.y = Math.PI - 0.10;

  // 长椅底座与 4 条铸铁腿正下方独立接地接触影 / AO 贴片（位于独立阴影组，避免透明片自投硬影）
  const benchShadowPivot = new THREE.Group();
  benchShadowPivot.position.copy(bench.position);
  benchShadowPivot.rotation.copy(bench.rotation);
  addGroundAoDecal(benchShadowPivot, {
    w: 2.34,
    d: 1.08,
    opacity: 0.56,
    y: 0.015,
    color: 0x0d172c,
    shape: 'rect',
  });
  const benchCastSoft = addGroundAoDecal(benchShadowPivot, {
    w: 2.12,
    d: 0.94,
    opacity: 0.32,
    y: 0.014,
    color: 0x101c34,
    shape: 'oval',
  });
  benchCastSoft.position.set(-0.20, 0.014, 0.14);

  // 两侧精致铸铁曲线卷花腿架、加强底脚垫、优雅弧形卷草扶手与香槟金铆钉（彻底告别生硬直方铁棍腿！）
  const legFrontCurve = (lx) => new THREE.CatmullRomCurve3([
    new THREE.Vector3(lx, 0.02, 0.25),
    new THREE.Vector3(lx, 0.14, 0.21),
    new THREE.Vector3(lx, 0.32, 0.23),
    new THREE.Vector3(lx, 0.46, 0.20),
  ]);
  const legBackCurve = (lx) => new THREE.CatmullRomCurve3([
    new THREE.Vector3(lx, 0.02, -0.25),
    new THREE.Vector3(lx, 0.16, -0.20),
    new THREE.Vector3(lx, 0.34, -0.21),
    new THREE.Vector3(lx, 0.47, -0.20),
  ]);
  const benchFootPadGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.068, 0.028, 10));
  [-0.86, 0.86].forEach((lx) => {
    const legF = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legFrontCurve(lx), 12, 0.032, 8, false)), mats.iron);
    const footF = new THREE.Mesh(benchFootPadGeo, mats.gold);
    footF.position.set(lx, 0.014, 0.25);

    const legB = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legBackCurve(lx), 12, 0.032, 8, false)), mats.iron);
    const footB = new THREE.Mesh(benchFootPadGeo, mats.gold);
    footB.position.set(lx, 0.014, -0.25);

    // 每条铸铁椅腿正下方紧凑深邃 AO 接地贴片
    [0.24, -0.24].forEach((lz) => {
      const legAo = addGroundAoDecal(benchShadowPivot, {
        w: 0.36,
        d: 0.36,
        opacity: 0.64,
        y: 0.016,
        color: 0x0a1224,
        shape: 'oval',
      });
      legAo.position.set(lx, 0.016, lz);
    });

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.45, 0.22),
      new THREE.Vector3(lx, 0.67, 0.26),
      new THREE.Vector3(lx, 0.69, 0.04),
      new THREE.Vector3(lx, 0.68, -0.15),
      new THREE.Vector3(lx, 0.96, -0.28),
    ]);
    const armScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 18, 0.026, 8, false)), mats.iron);

    // 侧框铁艺 S 形雕花加强卷草（替代生硬水平方条）
    const sideScrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.16, 0.20),
      new THREE.Vector3(lx, 0.28, 0.08),
      new THREE.Vector3(lx, 0.24, -0.06),
      new THREE.Vector3(lx, 0.18, -0.20),
    ]);
    const sideScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sideScrollCurve, 14, 0.018, 6, false)), mats.iron);

    const rivet = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.026, 8, 8)), mats.gold);
    rivet.position.set(lx, 0.67, 0.26);
    const backTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 8, 8)), mats.gold);
    backTip.position.set(lx, 0.96, -0.28);

    bench.add(legF, footF, legB, footB, armScroll, sideScroll, rivet, backTip);
  });
  shadowGroup.add(benchShadowPivot);

  // 温润倒角实木座板（3 条）与微仰雕花靠背木条（2 条 + 中央香槟金星徽支撑肋）
  const seatSlatGeo = tracker.geo(new THREE.BoxGeometry(1.94, 0.052, 0.145));
  for (let s = 0; s < 3; s++) {
    const slat = new THREE.Mesh(seatSlatGeo, mats.oak);
    slat.position.set(0, 0.47, -0.15 + s * 0.16);
    bench.add(slat);
  }
  const backSlatGeo = tracker.geo(new THREE.BoxGeometry(1.94, 0.125, 0.044));
  for (let b = 0; b < 2; b++) {
    const bSlat = new THREE.Mesh(backSlatGeo, mats.oak);
    bSlat.position.set(0, 0.72 + b * 0.17, -0.24 - b * 0.03);
    bSlat.rotation.x = -0.16;
    bench.add(bSlat);
  }
  const backCenterRib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.44, 0.032)), mats.iron);
  backCenterRib.position.set(0, 0.74, -0.24);
  backCenterRib.rotation.x = -0.16;
  const backCrestGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), mats.gold);
  backCrestGem.scale.set(1.2, 0.85, 0.5);
  backCrestGem.position.set(0, 0.89, -0.25);
  bench.add(backCenterRib, backCrestGem);

  // 椅端自然搭垂的柔和折叠皇家蓝鎏金丝绒披风（带软褶曲面与前垂边，告别硬方盒！）
  const cloakGroup = new THREE.Group();
  cloakGroup.position.set(0.56, 0.505, 0.02);
  cloakGroup.rotation.y = -0.14;
  const cloakTopGeo = tracker.geo(new THREE.PlaneGeometry(0.46, 0.44, 10, 8));
  cloakTopGeo.rotateX(-Math.PI * 0.5);
  const ctPos = cloakTopGeo.attributes.position;
  for (let i = 0; i < ctPos.count; i++) {
    const cx = ctPos.getX(i), cz = ctPos.getZ(i);
    const fold = 0.016 + Math.sin(cx * 22 + cz * 6) * 0.009 + Math.cos(cx * 11) * 0.008;
    ctPos.setY(i, fold);
  }
  ctPos.needsUpdate = true;
  cloakTopGeo.computeVertexNormals();
  const cloakTop = new THREE.Mesh(cloakTopGeo, mats.royalBlue);
  const cloakDrapeGeo = tracker.geo(new THREE.PlaneGeometry(0.46, 0.24, 10, 6));
  const cdPos = cloakDrapeGeo.attributes.position;
  for (let i = 0; i < cdPos.count; i++) {
    const cx = cdPos.getX(i), cy = cdPos.getY(i);
    const wave = Math.sin(cx * 20) * 0.014 * (0.5 - cy / 0.24);
    cdPos.setZ(i, wave);
  }
  cdPos.needsUpdate = true;
  cloakDrapeGeo.computeVertexNormals();
  const cloakDrape = new THREE.Mesh(cloakDrapeGeo, mats.royalBlue);
  cloakDrape.position.set(0, -0.105, 0.225);
  cloakDrape.rotation.x = 0.08;
  const cloakTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.024, 0.018)), mats.gold);
  cloakTrim.position.set(0, -0.215, 0.234);
  cloakGroup.add(cloakTop, cloakDrape, cloakTrim);
  bench.add(cloakGroup);

  // 长椅座面上摆放的精装《魔导演武守则》书堆（H.createDetailedBookstack）
  const benchBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.88,
    seed: 42,
    withShadow: false,
  });
  benchBooks.position.set(-0.42, 0.495, -0.02);
  benchBooks.rotation.y = 0.34;
  bench.add(benchBooks);

  root.add(bench);

  // --- 4B. 伴生雕花实木雪瓷备战小茶几（向左外移 0.36m 至局部 (-1.06, 0, -0.06)，与长椅清晰分离）---
  const table = new THREE.Group();
  table.name = 'prep_tea_table';
  table.position.set(-1.06, 0, -0.06);
  table.rotation.y = 0.12;

  const tableShadowPivot = new THREE.Group();
  tableShadowPivot.position.copy(table.position);
  tableShadowPivot.rotation.copy(table.rotation);
  addGroundAoDecal(tableShadowPivot, {
    w: 1.44,
    d: 1.08,
    opacity: 0.54,
    y: 0.015,
    color: 0x0d172c,
    shape: 'rect',
  });
  const tableCastSoft = addGroundAoDecal(tableShadowPivot, {
    w: 1.32,
    d: 0.94,
    opacity: 0.32,
    y: 0.014,
    color: 0x101c34,
    shape: 'oval',
  });
  tableCastSoft.position.set(0.20, 0.014, -0.14);

  // 加固车旋实木桌腿（4 根精校高度至 0.66m 对齐 1.65m 角色比例 + 底座黄铜护脚箍 + 顶部铜项圈 + 四腿正下方独立接触阴影贴片）
  const tLegProfile = [
    new THREE.Vector2(0.052, 0.00),
    new THREE.Vector2(0.050, 0.045),
    new THREE.Vector2(0.038, 0.09),
    new THREE.Vector2(0.032, 0.21),
    new THREE.Vector2(0.048, 0.42),
    new THREE.Vector2(0.036, 0.56),
    new THREE.Vector2(0.048, 0.65),
  ];
  const tLegGeo = tracker.geo(new THREE.LatheGeometry(tLegProfile, 14));
  const tLegFerruleGeo = tracker.geo(new THREE.CylinderGeometry(0.051, 0.054, 0.038, 12));
  [[-0.43, -0.28], [0.43, -0.28], [-0.43, 0.28], [0.43, 0.28]].forEach(([tx, tz]) => {
    const leg = new THREE.Mesh(tLegGeo, mats.walnut);
    leg.position.set(tx, 0, tz);
    const ferrule = new THREE.Mesh(tLegFerruleGeo, mats.gold);
    ferrule.position.set(tx, 0.019, tz);
    table.add(leg, ferrule);

    const footAo = addGroundAoDecal(tableShadowPivot, {
      w: 0.32,
      d: 0.32,
      opacity: 0.64,
      y: 0.016,
      color: 0x0a1224,
      shape: 'oval',
    });
    footAo.position.set(tx, 0.016, tz);
  });
  shadowGroup.add(tableShadowPivot);

  const lowShelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.90, 0.046, 0.58)), mats.walnut);
  lowShelf.position.y = 0.20;
  const topApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.088, 0.72)), mats.walnut);
  topApron.position.y = 0.640;
  // 圆角倒角雪瓷大理石桌面（告别硬尖直角板！）
  const slabShape = new THREE.Shape();
  const sW = 0.54, sD = 0.40, sR = 0.07;
  slabShape.moveTo(-sW + sR, -sD);
  slabShape.lineTo(sW - sR, -sD);
  slabShape.quadraticCurveTo(sW, -sD, sW, -sD + sR);
  slabShape.lineTo(sW, sD - sR);
  slabShape.quadraticCurveTo(sW, sD, sW - sR, sD);
  slabShape.lineTo(-sW + sR, sD);
  slabShape.quadraticCurveTo(-sW, sD, -sW, sD - sR);
  slabShape.lineTo(-sW, -sD + sR);
  slabShape.quadraticCurveTo(-sW, -sD, -sW + sR, -sD);
  slabShape.closePath();
  const topSlabGeo = tracker.geo(new THREE.ExtrudeGeometry(slabShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.010,
    bevelSegments: 2,
    curveSegments: 12,
  }));
  topSlabGeo.rotateX(Math.PI * 0.5);
  const topSlab = new THREE.Mesh(topSlabGeo, mats.porcelain);
  topSlab.position.y = 0.715;
  const topGoldEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.018, 0.76)), mats.gold);
  topGoldEdge.position.y = 0.680;
  table.add(lowShelf, topApron, topSlab, topGoldEdge);

  // 温热备战茶组（H.createTeaServiceSet：雪瓷茶壶、双茶杯与袅袅热雾，稳落新桌面 y = 0.726！）
  const teaSet = H.createTeaServiceSet(tracker, {
    scale: 0.92,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  teaSet.position.set(-0.06, 0.726, 0.02);
  teaSet.rotation.y = 0.28;
  table.add(teaSet);

  // 桌面角落微光暖茶符石小杯垫 + 互动淡金辉光
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const warmHaloMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xfde68a,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let warmHalo = null;
  if (warmHaloMat) {
    warmHalo = new THREE.Sprite(warmHaloMat);
    warmHalo.position.set(-0.16, 0.96, 0.04);
    warmHalo.scale.set(0.92, 0.92, 1);
    table.add(warmHalo);
  }

  // 原地面三册精装手札整齐收纳于茶几下层木隔板之上（告别雪地抛书，构图精致生活化！）
  const shelfStack = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: true,
    leaning: 0,
    scale: 0.76,
    seed: 77,
    withShadow: false,
  });
  shelfStack.position.set(0.04, 0.224, 0.02);
  shelfStack.rotation.y = 0.26;
  table.add(shelfStack);

  root.add(table);

  // 全量强制 prep_bench_tea_codex 全部子网格开启完整投射阴影与阴影接收（彻底消除前景抠图漂浮感）
  root.traverse((obj) => {
    if (obj && obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  let inspectPulse = 0;

  return {
    group: root,
    shadowGroup,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      inspectPulse = Math.max(0, inspectPulse - dt * 0.68);
      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;

      teaSet.update(elapsed + inspectPulse * 1.4);
      benchBooks.update(elapsed);
      shelfStack.update(elapsed);

      if (warmHaloMat && warmHalo) {
        const breath = 0.86 + 0.14 * Math.sin(elapsed * 2.1);
        warmHaloMat.opacity = Math.min(0.72, (0.14 + duskF * 0.14 + nightF * 0.24) * breath + inspectPulse * 0.42);
        const sc = 0.90 + inspectPulse * 0.55 + breath * 0.08;
        warmHalo.scale.set(sc, sc, 1);
      }
    },
  };
}

/**
 * 5. 英雄道具⑤：银蓝结界魔晶灯柱（H.createCarvedLanternPost, withLight: false + 呼吸晶核 + 接触阴影）
 */
function buildBarrierCrystalLantern(THREE, tracker, H, worldTex, mats, { height = 3.45, idx = 0 } = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 1.48,
    d: 1.48,
    opacity: 0.44,
    y: 0.006,
    color: 0x101c34,
    shape: 'oval',
  }));

  // 八角雪瓷石础 + 皇家蓝嵌带 + 香槟金腰环
  const plinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.44, 0.24, 8)), mats.porcelain);
  plinth.position.y = 0.12;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  const plinthBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.38, 0.07, 8)), mats.royalBlue);
  plinthBlue.position.y = 0.15;
  const plinthGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.33, 0.020, 8, 8)), mats.gold);
  plinthGold.rotation.x = Math.PI * 0.5;
  plinthGold.rotation.z = Math.PI / 8;
  plinthGold.position.y = 0.24;
  root.add(plinth, plinthBlue, plinthGold);

  // 严格 withLight: false（零新增点光源）
  const lantern = H.createCarvedLanternPost(tracker, {
    height,
    style: 'standing',
    color: 0x93c5fd,
    ironColor: 0x263f6d,
    goldTrim: true,
    withLight: false,
    withShadow: false,
  });
  lantern.position.y = 0.24;
  root.add(lantern);

  // 实体焊接四爪鎏金冠托（严丝合缝卡接于灯顶尖顶颈部 y = 0.24 + height + 0.84，稳托冰晶尖芯，绝对零悬空与浮环！）
  const cradleBaseY = 0.24 + height + 0.82;
  const crownGroup = new THREE.Group();
  crownGroup.position.y = cradleBaseY;

  const calyxGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.038, 0.00),
    new THREE.Vector2(0.068, 0.025),
    new THREE.Vector2(0.056, 0.065),
    new THREE.Vector2(0.112, 0.135),
    new THREE.Vector2(0.092, 0.155),
    new THREE.Vector2(0.042, 0.130),
  ], 10));
  const calyx = new THREE.Mesh(calyxGeo, mats.gold);
  crownGroup.add(calyx);

  const prongCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.082, 0.11, 0),
    new THREE.Vector3(0.122, 0.22, 0),
    new THREE.Vector3(0.096, 0.34, 0),
    new THREE.Vector3(0.060, 0.39, 0),
  ]);
  const prongGeo = tracker.geo(new THREE.TubeGeometry(prongCurve, 12, 0.013, 6, false));
  for (let p = 0; p < 4; p++) {
    const prong = new THREE.Mesh(prongGeo, mats.gold);
    prong.rotation.y = (p / 4) * Math.PI * 2 + Math.PI * 0.25;
    crownGroup.add(prong);
  }

  const coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xcbeeff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.72,
    roughness: 0.08,
    metalness: 0.10,
    clearcoat: 1.0,
    flatShading: true,
    transparent: true,
    opacity: 0.92,
  }));
  const coreGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.00),
    new THREE.Vector2(0.092, 0.10),
    new THREE.Vector2(0.086, 0.26),
    new THREE.Vector2(0.004, 0.42),
  ], 6));
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.position.y = 0.095;
  crownGroup.add(core);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let halo = null;
  if (haloMat) {
    halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.28;
    halo.scale.set(1.35, 1.35, 1);
    crownGroup.add(halo);
  }

  root.add(crownGroup);

  return {
    group: root,
    update(elapsed, env) {
      lantern.update(elapsed, env);
      const isDawn = env && env.timeOfDay === 'dawn' ? 1.0 : 0.0;
      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;
      const fogF = (env && env.fogDensity) || 0;
      const flash = (env && env.lightningFlash) || 0;

      const autoBoost = Math.min(1.25, Math.max(nightF * 1.15, isDawn * 0.88, duskF * 0.72) + fogF * 0.35);
      const breath = 0.5 + 0.5 * Math.sin(elapsed * 2.1 + idx * 1.5);
      const tremor = 0.94 + 0.06 * Math.sin(elapsed * 6.2 + idx * 2.1);

      const level = (0.38 + breath * 0.22) + autoBoost * (0.88 + breath * 0.78);
      coreMat.emissiveIntensity = Math.min(1.32, level * 0.46 * tremor + flash * 0.32);
      if (haloMat && halo) {
        haloMat.opacity = Math.min(0.46, (0.16 + autoBoost * 0.20) * (0.72 + breath * 0.34) * tremor);
        const hSc = 1.18 + autoBoost * 0.44 + breath * (0.12 + autoBoost * 0.18);
        halo.scale.set(hSc, hSc, 1);
      }
    },
  };
}

/**
 * 6. 次级微细节：石砌寒霜花坛（雪瓷台座 + 矮雪松 + 冰蓝霜花簇 + 接触阴影）
 */
function buildFrostFlowerbed(THREE, tracker, H, mats, { width = 1.75, depth = 0.94, height = 0.42, seed = 1 } = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: width + 0.52,
    d: depth + 0.52,
    opacity: 0.40,
    y: 0.006,
    color: 0x101c34,
    shape: 'rect',
  }));

  const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.12, 0.09, depth + 0.12)), mats.porcelainStone);
  foot.position.y = 0.045;
  foot.receiveShadow = true;

  const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, height - 0.09, depth)), mats.porcelain);
  body.position.y = 0.09 + (height - 0.09) * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;

  // 雅致香槟金细线腰箍与居中八面菱星浮雕饰件（无牌匾无文字）
  const goldTrimBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.024, 0.032, depth + 0.024)), mats.gold);
  goldTrimBand.position.y = height * 0.56;
  const centerGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), mats.gold);
  centerGem.scale.set(1.15, 0.85, 0.45);
  centerGem.position.set(0, height * 0.56, depth * 0.5 + 0.014);

  const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.12, 0.075, depth + 0.12)), mats.porcelain);
  coping.position.y = height;
  coping.receiveShadow = true;

  const soil = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width - 0.16, 0.04, depth - 0.16)),
    mats.soil
  );
  soil.position.y = height + 0.015;
  root.add(foot, body, goldTrimBand, centerGem, coping, soil);

  // 四角淡金小铆饰与边沿积雪
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const stud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.030, 8, 6)), mats.gold);
    stud.position.set(sx * (width * 0.5 + 0.03), height * 0.56, sz * (depth * 0.5 + 0.03));
    root.add(stud);
  });

  const bedY = height + 0.02;
  const pine = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'snowPine',
    width: Math.min(1.12, width * 0.62),
    height: 0.94,
    depth: Math.min(0.78, depth * 0.78),
    layers: 7,
    seed: seed * 19 + 5,
    swayAmp: 0.036,
    withShadow: false,
  });
  pine.position.set(-width * 0.20, bedY, -depth * 0.04);

  const frostBloom = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: Math.min(1.18, width * 0.68),
    height: 0.62,
    depth: Math.min(0.74, depth * 0.76),
    layers: 7,
    seed: seed * 31 + 13,
    color: 0xeef6ff,
    swayAmp: 0.052,
    withShadow: false,
  });
  frostBloom.position.set(width * 0.16, bedY, depth * 0.05);
  root.add(pine, frostBloom);

  return {
    group: root,
    update(elapsed, env) {
      pine.update(elapsed, env);
      frostBloom.update(elapsed, env);
    },
  };
}

/* ============================================================================
 * 物品景增强层主入口：enhanceProps(THREE, ctx, built)
 * ============================================================================ */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, texLib, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'training_field_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  // 共享材质库（纯净 carvedMarble / marble PBR，彻底移除 stoneWall 与 ashlar 砖缝）
  const safeTex = (fn) => {
    try { return fn(); } catch (_) { return null; }
  };
  const carvedMarbleRaw = worldTex && typeof worldTex.carvedMarble === 'function' ? safeTex(() => worldTex.carvedMarble()) : null;
  const marblePbr = worldTex && typeof worldTex.pbrMaps === 'function' ? safeTex(() => worldTex.pbrMaps('marble')) : null;
  const marbleLib = texLib && texLib.marble ? texLib.marble : null;
  const carvedMarbleMap = (carvedMarbleRaw && (carvedMarbleRaw.isTexture ? carvedMarbleRaw : carvedMarbleRaw.map))
    || (marbleLib && marbleLib.map) || null;
  const marbleNormal = (carvedMarbleRaw && (carvedMarbleRaw.normalMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.normalMap)))
    || (marblePbr && marblePbr.normalMap) || (marbleLib && marbleLib.normalMap) || null;
  const marbleBump = (carvedMarbleRaw && (carvedMarbleRaw.bumpMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.bumpMap)))
    || (marblePbr && marblePbr.bumpMap) || null;
  const marbleRough = (carvedMarbleRaw && (carvedMarbleRaw.roughnessMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.roughnessMap)))
    || (marblePbr && marblePbr.roughnessMap) || (marbleLib && marbleLib.roughnessMap) || null;
  const woodWarm = worldTex && typeof worldTex.woodPlanks === 'function' ? safeTex(() => worldTex.woodPlanks('warm')) : null;
  const woodDark = worldTex && typeof worldTex.woodPlanks === 'function' ? safeTex(() => worldTex.woodPlanks('dark')) : null;

  const mats = {
    porcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      ...(carvedMarbleMap ? { map: carvedMarbleMap } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.32, 0.32) } : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.016 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.34,
      metalness: 0.06,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.03,
    })),
    porcelainStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4eef9,
      ...(carvedMarbleMap ? { map: carvedMarbleMap } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.40, 0.40) } : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.020 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.46,
      metalness: 0.06,
    })),
    ashlarStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd0ddec,
      ...(carvedMarbleMap ? { map: carvedMarbleMap } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.44, 0.44) } : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.022 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.52,
      metalness: 0.07,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.36,
      metalness: 0.16,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.86,
      emissive: new THREE.Color(0x9a7020),
      emissiveIntensity: 0.07,
    })),
    steelBlade: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce8f8,
      roughness: 0.20,
      metalness: 0.90,
    })),
    iron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x222c3e,
      roughness: 0.40,
      metalness: 0.84,
    })),
    oak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7c5436,
      ...(woodWarm && woodWarm.map ? { map: woodWarm.map } : {}),
      roughness: 0.72,
      metalness: 0.04,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b3120,
      ...(woodDark && woodDark.map ? { map: woodDark.map } : {}),
      roughness: 0.74,
      metalness: 0.04,
    })),
    leather: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c341d,
      roughness: 0.70,
      metalness: 0.08,
    })),
    soil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b332f,
      roughness: 0.94,
    })),
  };

  // ==========================================================================
  // R5-1：精雕演武武器架（落位于 (-4.65, 0.02, -3.55)，位于艾诺与晶碑之间，视线与走道全通透）
  // ==========================================================================
  const weaponRack = buildOrnateWeaponRack(THREE, tracker, H, worldTex, mats);
  weaponRack.group.position.set(-4.65, 0.02, -3.55);
  weaponRack.group.rotation.y = 0.22;
  group.add(weaponRack.group);

  // ==========================================================================
  // R5-2：符文地阵光环外圈雕石嵌纹与微颤冰青/淡金流光（同心包覆基底圆阵）
  // ==========================================================================
  const outerRuneRing = buildOuterRuneStoneRing(THREE, tracker, mats);
  group.add(outerRuneRing.group);

  // ==========================================================================
  // R5-3：碎冰击痕与斜插寒霜冰簇（移至 walkBounds 外侧边缘，彻底杜绝行走区穿模！）
  // ==========================================================================
  const primaryFrostScar = buildFrostScarCluster(THREE, tracker, H, worldTex, mats, {
    scale: 1.0,
    interactive: true,
  });
  primaryFrostScar.group.position.set(2.85, 0.02, 3.72);
  primaryFrostScar.group.rotation.y = -0.35;
  group.add(primaryFrostScar.group);

  const secondaryFrostScar = buildFrostScarCluster(THREE, tracker, H, worldTex, mats, {
    scale: 0.58,
    interactive: false,
  });
  secondaryFrostScar.group.position.set(-6.65, 0.02, -3.55);
  secondaryFrostScar.group.rotation.y = 0.92;
  group.add(secondaryFrostScar.group);

  // ==========================================================================
  // R5-4：备战实木铸铁长椅 + 伴生雕花茶几 + 《魔导演武守则》书堆 + 温热备战茶组
  //       （落位于 (-5.35, 0.02, 3.82)，完整收纳于默认出生与中轴两套 1080p 画幅内，绝不被画边裁切！）
  // ==========================================================================
  const warmupNook = buildWarmupBenchAndTeaNook(THREE, tracker, H, worldTex, mats);
  warmupNook.group.position.set(-5.35, 0.02, 3.82);
  warmupNook.group.rotation.y = 0.10;
  group.add(warmupNook.group);
  if (warmupNook.shadowGroup) {
    warmupNook.shadowGroup.position.copy(warmupNook.group.position);
    warmupNook.shadowGroup.rotation.copy(warmupNook.group.rotation);
    group.add(warmupNook.shadowGroup);
  }

  // ==========================================================================
  // R5-5：4 盏对称银蓝结界魔晶灯柱（后排左灯移至 x=-6.80 彻底摆脱公告板 -8.8,-2.45 遮挡！前排双灯外扩至 ±9.65 与矮石栏柱 ±7.2 及茶几拉足净距！）
  // ==========================================================================
  const lanternSpecs = [
    { x: -9.65, z:  4.35, height: 3.35 },
    { x:  9.65, z:  4.35, height: 3.35 },
    { x: -6.80, z: -4.85, height: 2.45 },
    { x:  7.55, z: -4.85, height: 2.45 },
  ];
  const crystalLanterns = lanternSpecs.map((spec, idx) => {
    const lp = buildBarrierCrystalLantern(THREE, tracker, H, worldTex, mats, {
      height: spec.height,
      idx,
    });
    lp.group.position.set(spec.x, 0.02, spec.z);
    group.add(lp.group);
    return lp;
  });

  // ==========================================================================
  // R6：次级微细节（4 座石砌寒霜花坛 + 场边残雪 + 紧贴石沿的棱角界边碎石，彻底清除地面散纸与圆豆石子）
  // ==========================================================================
  const flowerbedSpecs = [
    { x: -11.20, y: 0.02, z: 4.28,  width: 1.56, depth: 0.86, height: 0.42, seed: 19 },
    { x: 7.45,   y: 0.02, z: 4.35,  width: 1.72, depth: 0.90, height: 0.42, seed: 37 },
    { x: -15.6,  y: 0.0,  z: -3.35, width: 1.90, depth: 0.96, height: 0.44, seed: 53 },
    { x: 15.6,   y: 0.0,  z: -2.85, width: 1.90, depth: 0.96, height: 0.44, seed: 71 },
  ];
  const flowerbeds = flowerbedSpecs.map((spec) => {
    const fb = buildFrostFlowerbed(THREE, tracker, H, mats, spec);
    fb.group.position.set(spec.x, spec.y, spec.z);
    group.add(fb.group);
    return fb;
  });

  const scatters = [];
  // 场地边缘自然残雪堆
  const snowScatters = [
    { x: -12.2, y: 0.02, z: 4.20,  count: 11, radius: 1.35, scale: 0.76, seed: 103 },
    { x: 4.80,  y: 0.02, z: 4.35,  count: 11, radius: 1.35, scale: 0.76, seed: 113 },
    { x: -12.6, y: 0.02, z: -4.95, count: 10, radius: 1.30, scale: 0.74, seed: 127 },
    { x: 12.6,  y: 0.02, z: -4.95, count: 10, radius: 1.30, scale: 0.74, seed: 139 },
  ];
  for (let i = 0; i < snowScatters.length; i++) {
    const sp = snowScatters[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'snow',
      count: sp.count,
      radius: sp.radius,
      scale: sp.scale,
      seed: sp.seed,
      color: 0xf2f8ff,
      y: sp.y,
    });
    sc.position.set(sp.x, 0, sp.z);
    group.add(sc);
    scatters.push(sc);
  }

  // 紧贴青灰石砌界沿内缘的棱角界石碎块（低矮半埋贴砂，绝不散落场地中央，彻底取代均匀灰圆豆）
  const borderStoneGeo = tracker.geo(new THREE.DodecahedronGeometry(0.068, 0));
  const borderStoneMatA = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa8bc,
    roughness: 0.88,
    metalness: 0.04,
    flatShading: true,
  }));
  const borderStoneMatB = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2cfe0,
    roughness: 0.82,
    metalness: 0.05,
    flatShading: true,
  }));
  const curbBorderRuns = [
    { x0: -12.8, x1: -4.2, z: -5.50, count: 12, seed: 211 },
    { x0: 4.2,   x1: 12.8, z: -5.50, count: 12, seed: 223 },
    { x0: -12.8, x1: -6.8, z: 4.70,  count: 9,  seed: 239 },
    { x0: 5.2,   x1: 12.8, z: 4.70,  count: 10, seed: 251 },
  ];
  for (let r = 0; r < curbBorderRuns.length; r++) {
    const run = curbBorderRuns[r];
    let stSeed = run.seed;
    const nextR = () => {
      stSeed = (stSeed * 1664525 + 1013904223) >>> 0;
      return stSeed / 4294967296;
    };
    for (let k = 0; k < run.count; k++) {
      const t = (k + 0.15 + nextR() * 0.7) / run.count;
      const sx = run.x0 + (run.x1 - run.x0) * t;
      const sz = run.z + (nextR() - 0.5) * 0.24;
      const st = new THREE.Mesh(borderStoneGeo, k % 3 === 0 ? borderStoneMatB : borderStoneMatA);
      const scX = 0.65 + nextR() * 0.95;
      const scY = 0.26 + nextR() * 0.24;
      const scZ = 0.55 + nextR() * 0.85;
      st.scale.set(scX, scY, scZ);
      st.position.set(sx, 0.014, sz);
      st.rotation.set(nextR() * 0.4, nextR() * Math.PI * 2, nextR() * 0.4);
      st.receiveShadow = true;
      group.add(st);
    }
  }

  // R7：场地近中景体积雪晶与淡金魔力尘（H.createSunbeamDustMotes）
  const arenaDustMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 46 : 96,
    width: 24,
    height: 5.4,
    depth: 8.6,
    colors: [0xeef6ff, 0x93c5fd, 0xbae6fd, 0xfef3c7, 0xe5c16b],
    size: 18,
    opacity: 0.62,
    speed: 0.22,
    seed: 613,
  });
  arenaDustMotes.position.set(0, 2.75, 0.35);
  group.add(arenaDustMotes);

  // ==========================================================================
  // R8：3 处原著感 [E] 微交互（坐标严格在 walkBounds [-18,18]×[-2.8,3.0] 内，与全部既有出口/交互点间距 >= 2.4m）
  // ==========================================================================
  const weaponRackLore = [
    '架上三柄阿斯拉练习长剑皆去了锋口，胡桃木握柄已被历届晨训磨得温润发亮，配重恰贴合单手起势的回转重心。',
    '一旁的冰晶仪典矛矛尖嵌着低阶导魔冰髓——只需注入极微的魔力，便能在霜阵里勾勒出不伤同窗的清冷剑路。',
    '最右侧的实木演武杖留着细微的霜痕，杖尾刻着学院制式编号；看来晨课散场不久，连木纹间都还带着微凉的雪气。',
  ];

  const iceScarLore = [
    '白砂上斜掠着一道干净利落的弯弧霜裂，边缘凝出细密的六角霜晶——落刃处寒意凝而不散，周围半尺外的沙粒却几乎未被掀动。',
    '蹲下细看，几枚斜插的寒霜冰棱仍透着清澈的冰蓝微光；这是收束魔力至一线的标准“凝霜斩”痕迹，丝毫没有浪费多余魔力。',
    '指尖轻触冰棱，清冽的魔力余韵轻轻一颤，在砂面漾开一圈淡蓝霜纹——比起声势浩大的轰击，这样克制而精准的控制反倒更难修习。',
  ];

  const teaCodexLore = [
    '雕花小几上的雪瓷茶壶被一枚温热小符石托着，壶口正悠悠冒着细白茶雾——姜蜜红茶的暖香散进寒冬演武场，刚好驱散指尖的霜意。',
    '长椅上摊开着一册皮面精装的《魔导演武守则》，扉页旁用清秀字迹补注着：“连步踏阵时宁缓半拍，先稳气息，再续冰核。”',
    '两只烫金雪瓷茶杯已经温好，旁侧还搭着叠齐的蓝边演武披风；高强度切磋之后坐下喝一口热茶，才算得上悠闲而从容的学院日常。',
  ];

  let weaponIdx = 0;
  let scarIdx = 0;
  let teaIdx = 0;

  const interactables = [
    {
      id: 'asra_training_weapon_rack',
      label: '演武武器架·阿斯拉训练剑',
      prompt: '按 [E] 检视 · 演武武器架与阿斯拉训练剑',
      x: -4.65,
      z: -2.45,
      radius: 1.35,
      onInteract(api) {
        const sfx = (api && typeof api.playSfx === 'function') ? api.playSfx : safeSfx;
        const pulse = (api && typeof api.triggerAtmospherePulse === 'function') ? api.triggerAtmospherePulse : safePulse;
        const msg = (api && typeof api.notify === 'function') ? api.notify : safeNotify;
        sfx('crystal');
        weaponRack.triggerInspect();
        pulse({ color: 0x93c5fd, intensity: 2.8, x: -4.65, y: 1.6, z: -3.55 });
        msg(weaponRackLore[weaponIdx % weaponRackLore.length], 4600);
        weaponIdx++;
      },
    },
    {
      id: 'frost_sparring_ice_scar',
      label: '冰上切磋碎冰击痕',
      prompt: '按 [E] 细察 · 冰上切磋碎冰击痕',
      x: 2.85,
      z: 2.65,
      radius: 1.45,
      onInteract(api) {
        const sfx = (api && typeof api.playSfx === 'function') ? api.playSfx : safeSfx;
        const pulse = (api && typeof api.triggerAtmospherePulse === 'function') ? api.triggerAtmospherePulse : safePulse;
        const msg = (api && typeof api.notify === 'function') ? api.notify : safeNotify;
        sfx('magic');
        primaryFrostScar.triggerInspect();
        pulse({ color: 0xbae6fd, intensity: 3.1, x: 2.85, y: 0.7, z: 3.72 });
        msg(iceScarLore[scarIdx % iceScarLore.length], 4600);
        scarIdx++;
      },
    },
    {
      id: 'prep_bench_tea_codex',
      label: '备战长椅·温茶与演武手札',
      prompt: '按 [E] 驻足 · 备战长椅、温茶与演武手札',
      x: -5.35,
      z: 2.55,
      radius: 1.45,
      onInteract(api) {
        const sfx = (api && typeof api.playSfx === 'function') ? api.playSfx : safeSfx;
        const pulse = (api && typeof api.triggerAtmospherePulse === 'function') ? api.triggerAtmospherePulse : safePulse;
        const msg = (api && typeof api.notify === 'function') ? api.notify : safeNotify;
        sfx('paper');
        warmupNook.triggerInspect();
        pulse({ color: 0xfde68a, intensity: 2.6, x: -5.35, y: 1.0, z: 3.78 });
        msg(teaCodexLore[teaIdx % teaCodexLore.length], 4600);
        teaIdx++;
      },
    },
  ];

  // 为 3 处微交互配置近距淡现地面导引环（远离时 opacity=0 且隐藏悬浮八面体菱晶，绝不污染白砂地阵！）
  const markerColors = [0x93c5fd, 0xbae6fd, 0xe5c16b];
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: markerColors[idx % markerColors.length],
      radius: 0.54,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0.022, item.z);
    let ringMat = null;
    mk.group.traverse((child) => {
      if (!child || !child.isMesh) return;
      if (child.geometry && child.geometry.type === 'OctahedronGeometry') {
        child.visible = false;
      } else if (child.material && child.material.uniforms && child.material.uniforms.uOpacity) {
        ringMat = child.material;
        ringMat.uniforms.uOpacity.value = 0;
      }
    });
    mk.group.visible = false;
    group.add(mk.group);
    return { mk, x: item.x, z: item.z, ringMat };
  });

  // ==========================================================================
  // 每帧动画联动 update(dt, elapsed, env) 与零泄漏 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';

    weaponRack.update(safeDt, safeElapsed, env);
    outerRuneRing.update(safeElapsed, env);
    primaryFrostScar.update(safeDt, safeElapsed, env);
    secondaryFrostScar.update(safeDt, safeElapsed, env);
    warmupNook.update(safeDt, safeElapsed, env);

    for (let i = 0; i < crystalLanterns.length; i++) {
      crystalLanterns[i].update(safeElapsed, env);
    }
    for (let i = 0; i < flowerbeds.length; i++) {
      flowerbeds[i].update(safeElapsed, env);
    }
    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(safeElapsed, env);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      const dist = hasPlayer ? Math.hypot(env.playerX - im.x, env.playerZ - im.z) : 999;
      const fade = dist < 1.52 ? THREE.MathUtils.clamp((1.52 - dist) / 0.72, 0, 1) : 0;
      if (fade > 0.005) {
        im.mk.group.visible = true;
        im.mk.update(safeElapsed);
        if (im.ringMat) im.ringMat.uniforms.uOpacity.value *= fade * 0.78;
      } else {
        im.mk.group.visible = false;
        if (im.ringMat) im.ringMat.uniforms.uOpacity.value = 0;
      }
    }
    arenaDustMotes.update(safeDt, safeElapsed, env);
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group,
    interactables,
    update,
    dispose,
  };
}
