/**
 * js/world3d/layers/training_field/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 结界演武训练场 — 英雄级细致物品景、次级微细节与原著感微交互层（Props Layer）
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
 * 1. 英雄道具①：精雕圣阿斯拉演武武器架
 *    定制 ExtrudeGeometry 骑士练习长剑 + LatheGeometry 冰晶仪典矛 & 实木魔杖 + 黄铜护手槽架
 */
function buildOrnateWeaponRack(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 接地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.95,
    d: 1.28,
    opacity: 0.44,
    y: 0.006,
    color: 0x101c34,
    shape: 'rect',
  });
  root.add(shadow);

  // 左右阶梯雪瓷石脚与锻铁卷花 A 字立架
  const trestleFootGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.14, 0.76));
  const postGeo = tracker.geo(new THREE.BoxGeometry(0.11, 1.72, 0.11));
  const topCapGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));

  [-1.12, 1.12].forEach((sx) => {
    const foot = new THREE.Mesh(trestleFootGeo, mats.porcelainStone);
    foot.position.set(sx, 0.07, 0);
    foot.receiveShadow = true;
    foot.castShadow = true;

    const frontLeg = new THREE.Mesh(postGeo, mats.walnut);
    frontLeg.position.set(sx, 0.96, 0.14);
    frontLeg.rotation.x = -0.11;
    frontLeg.castShadow = true;

    const backLeg = new THREE.Mesh(postGeo, mats.walnut);
    backLeg.position.set(sx, 0.96, -0.14);
    backLeg.rotation.x = 0.11;
    backLeg.castShadow = true;

    // 侧方铸铁卷花支撑弧
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.18, -0.32),
      new THREE.Vector3(sx, 0.44, -0.18),
      new THREE.Vector3(sx, 0.44, 0.18),
      new THREE.Vector3(sx, 0.18, 0.32),
    ]);
    const scroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 14, 0.022, 6, false)), mats.iron);

    const finial = new THREE.Mesh(topCapGeo, mats.gold);
    finial.scale.set(0.82, 1.45, 0.82);
    finial.position.set(sx, 1.92, 0);

    root.add(foot, frontLeg, backLeg, scroll, finial);
  });

  // 上中下胡桃木横梁 + 皇家蓝纹饰牌 + 黄铜护手槽架
  const lowTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 0.10, 0.48)), mats.walnut);
  lowTray.position.set(0, 0.24, 0);
  lowTray.receiveShadow = true;

  const midBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.30, 0.09, 0.16)), mats.walnut);
  midBar.position.set(0, 1.24, 0.04);

  const topCrestBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.42, 0.12, 0.18)), mats.walnut);
  topCrestBar.position.set(0, 1.78, 0);

  // 黄铜护手卡槽条（带等距 U 形黄铜卡扣）
  const brassRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.045, 0.08)), mats.gold);
  brassRail.position.set(0, 1.26, 0.12);
  root.add(lowTray, midBar, topCrestBar, brassRail);

  const notchGeo = tracker.geo(new THREE.BoxGeometry(0.045, 0.08, 0.11));
  for (let n = 0; n < 8; n++) {
    const nx = -0.96 + n * 0.274;
    const notch = new THREE.Mesh(notchGeo, mats.gold);
    notch.position.set(nx, 1.28, 0.14);
    root.add(notch);
  }

  // 顶额皇家蓝与淡金学院菱形盾徽
  const crestShield = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 0)), mats.royalBlue);
  crestShield.scale.set(1.15, 1.32, 0.26);
  crestShield.position.set(0, 1.82, 0.10);
  const crestStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.09, 0)), mats.gold);
  crestStar.scale.set(0.95, 1.15, 0.32);
  crestStar.position.set(0, 1.82, 0.14);
  root.add(crestShield, crestStar);

  // --- 3 柄定制 ExtrudeGeometry + LatheGeometry 圣阿斯拉骑士练习长剑 ---
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.028, 0);
  bladeShape.lineTo(0.028, 0);
  bladeShape.lineTo(0.022, 0.88);
  bladeShape.lineTo(0.0, 1.02);
  bladeShape.lineTo(-0.022, 0.88);
  bladeShape.closePath();

  const bladeGeo = tracker.geo(new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  }));
  bladeGeo.center();

  const gripProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.018),
    new THREE.Vector2(0.018, 0.045),
    new THREE.Vector2(0.020, 0.14),
    new THREE.Vector2(0.022, 0.24),
    new THREE.Vector2(0.018, 0.27),
  ];
  const gripGeo = tracker.geo(new THREE.LatheGeometry(gripProfile, 12));
  const guardGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.032, 0.042));
  const guardTipGeo = tracker.geo(new THREE.SphereGeometry(0.022, 8, 8));

  const swordRigs = [];
  for (let i = 0; i < 3; i++) {
    const sg = new THREE.Group();
    const blade = new THREE.Mesh(bladeGeo, mats.steelBlade);
    blade.position.y = 0.56;
    blade.castShadow = true;

    const guard = new THREE.Mesh(guardGeo, mats.gold);
    guard.position.y = 1.07;
    const tipL = new THREE.Mesh(guardTipGeo, mats.gold);
    tipL.position.set(-0.125, 1.07, 0);
    const tipR = new THREE.Mesh(guardTipGeo, mats.gold);
    tipR.position.set(0.125, 1.07, 0);

    const grip = new THREE.Mesh(gripGeo, mats.leather);
    grip.position.y = 1.08;

    const pommel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), mats.gold);
    pommel.position.y = 1.38;

    sg.add(blade, guard, tipL, tipR, grip, pommel);
    const sx = -0.82 + i * 0.275;
    sg.position.set(sx, 0.29, 0.10);
    sg.rotation.x = -0.07;
    root.add(sg);
    swordRigs.push({ group: sg, baseY: 0.29 });
  }

  // --- 2 柄 LatheGeometry + 晶体矛头 冰晶仪典矛 ---
  const spearShaftProfile = [
    new THREE.Vector2(0.016, 0.0),
    new THREE.Vector2(0.024, 0.16),
    new THREE.Vector2(0.020, 1.15),
    new THREE.Vector2(0.025, 1.54),
    new THREE.Vector2(0.034, 1.62),
    new THREE.Vector2(0.016, 1.68),
  ];
  const spearShaftGeo = tracker.geo(new THREE.LatheGeometry(spearShaftProfile, 10));
  const spearHeadGeo = tracker.geo(new THREE.OctahedronGeometry(0.088, 0));
  const spearFlangeGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.028, 0.028));

  const iceCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbfe9ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.72,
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
    const collar = new THREE.Mesh(spearFlangeGeo, mats.gold);
    collar.position.y = 1.64;
    const tassel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.048, 0.18, 8)), mats.royalBlue);
    tassel.position.set(0, 1.50, 0.03);
    const head = new THREE.Mesh(spearHeadGeo, iceCrystalMat);
    head.scale.set(0.68, 2.55, 0.48);
    head.position.y = 1.88;

    spg.add(shaft, collar, tassel, head);
    const sx = 0.04 + i * 0.29;
    spg.position.set(sx, 0.28, -0.02);
    spg.rotation.x = 0.05;
    root.add(spg);
    spearRigs.push({ group: spg, baseY: 0.28 });
  }

  // --- 2 柄定制实木镶银演武魔杖 ---
  const wandProfile = [
    new THREE.Vector2(0.014, 0.0),
    new THREE.Vector2(0.024, 0.22),
    new THREE.Vector2(0.018, 0.78),
    new THREE.Vector2(0.015, 1.38),
    new THREE.Vector2(0.028, 1.48),
    new THREE.Vector2(0.016, 1.54),
  ];
  const wandGeo = tracker.geo(new THREE.LatheGeometry(wandProfile, 10));
  const wandGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
  const wandRingGeo = tracker.geo(new THREE.TorusGeometry(0.095, 0.011, 6, 18));

  const wandGems = [];
  for (let i = 0; i < 2; i++) {
    const wg = new THREE.Group();
    const body = new THREE.Mesh(wandGeo, mats.oak);
    body.castShadow = true;
    const ring = new THREE.Mesh(wandRingGeo, mats.gold);
    ring.position.y = 1.62;
    const gem = new THREE.Mesh(wandGemGeo, iceCrystalMat);
    gem.position.y = 1.62;
    wg.add(body, ring, gem);
    wg.position.set(0.64 + i * 0.26, 0.28, 0.04);
    wg.rotation.x = -0.05;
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

      iceCrystalMat.emissiveIntensity = 0.58 + nightF * 0.48 + lift * 1.45 + flash * 0.90;
      if (rackHaloMat && rackHalo) {
        rackHaloMat.opacity = Math.min(0.75, 0.14 + nightF * 0.22 + lift * 0.48);
        const sc = 1.65 + lift * 0.72;
        rackHalo.scale.set(sc, sc * 0.62, 1);
      }
    },
  };
}

/**
 * 2. 英雄道具②：符文地阵光环外圈雕石嵌纹与微颤冰青/淡金流光
 *    同心环绕基底 GLSL 结界圆阵（中心 (0, -0.35)，长半轴 rx=5.18 / 短半轴 rz=4.72），零 z-fighting
 */
function buildOuterRuneStoneRing(THREE, tracker, mats) {
  const root = new THREE.Group();
  root.position.set(0, 0.02, -0.35);

  const rx = 5.18;
  const rz = 4.72;
  const segCount = 16;

  const kerbGeo = tracker.geo(new THREE.BoxGeometry(1.52, 0.024, 0.34));
  const keystoneGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.028, 0.44));
  const goldInlayGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.008, 0.24));

  for (let i = 0; i < segCount; i++) {
    const a0 = (i / segCount) * Math.PI * 2;
    const aMid = ((i + 0.5) / segCount) * Math.PI * 2;

    // 雕石嵌纹弧段（低矮贴砂 y=0.012，行走顺滑且精准包覆基底圆阵外环）
    const sx = Math.cos(aMid) * rx;
    const sz = Math.sin(aMid) * rz;
    const tx = -Math.sin(aMid) * rx;
    const tz = Math.cos(aMid) * rz;
    const tangentYaw = Math.atan2(-tz, tx);

    const kerb = new THREE.Mesh(kerbGeo, mats.porcelainStone);
    kerb.position.set(sx, 0.012, sz);
    kerb.rotation.y = tangentYaw;
    kerb.receiveShadow = true;
    root.add(kerb);

    // 16 枚菱形淡金/冰青嵌纹界石
    const kx = Math.cos(a0) * rx;
    const kz = Math.sin(a0) * rz;
    const kYaw = Math.atan2(-(Math.cos(a0) * rz), -Math.sin(a0) * rx);

    const keystone = new THREE.Mesh(keystoneGeo, mats.ashlarStone);
    keystone.position.set(kx, 0.014, kz);
    keystone.rotation.y = kYaw;
    keystone.receiveShadow = true;

    const inlay = new THREE.Mesh(goldInlayGeo, i % 2 === 0 ? mats.gold : mats.royalBlue);
    inlay.position.set(kx, 0.029, kz);
    inlay.rotation.y = kYaw + Math.PI * 0.25;

    root.add(keystone, inlay);
  }

  // 椭圆流光着色器细带（冰青 × 淡金顺逆交替脉冲微颤，零每帧 GC）
  const segRing = 96;
  const innerR = 0.965;
  const outerR = 1.035;
  const verts = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= segRing; i++) {
    const u = i / segRing;
    const ang = u * Math.PI * 2;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    verts.push(c * rx * innerR, 0.028, s * rz * innerR);
    uvs.push(u, 0);
    verts.push(c * rx * outerR, 0.028, s * rz * outerR);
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
      uBoost: { value: 1.0 },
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
        radial = pow(max(0.0, radial), 1.8);
        float w1 = 0.5 + 0.5 * sin(vUv.x * 50.265 - uTime * 2.2);
        float w2 = 0.5 + 0.5 * sin(vUv.x * 100.53 + uTime * 3.1);
        float ticks = pow(max(0.0, cos(vUv.x * 100.53)), 8.0);
        vec3 cyan = vec3(0.576, 0.773, 0.992);
        vec3 gold = vec3(0.898, 0.757, 0.420);
        vec3 col = mix(cyan, gold, 0.25 + 0.45 * w2);
        float a = radial * (0.20 + 0.36 * w1 + 0.24 * ticks) * uBoost;
        gl_FragColor = vec4(col, min(0.86, a));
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

  // 斜插多面寒霜冰晶簇（5 枚主副斜插晶刃 + 环绕碎冰碴）
  const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xcbeeff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.58,
    roughness: 0.07,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.88,
  }));

  const shardSpecs = [
    { x: 0.05,  z: -0.04, r: 0.14, h: 0.78, rx: 0.34,  rz: -0.28 },
    { x: -0.26, z: 0.14,  r: 0.11, h: 0.58, rx: 0.42,  rz: 0.24 },
    { x: 0.32,  z: 0.10,  r: 0.10, h: 0.52, rx: -0.26, rz: -0.44 },
    { x: -0.10, z: -0.28, r: 0.09, h: 0.46, rx: -0.40, rz: 0.16 },
    { x: 0.22,  z: -0.22, r: 0.08, h: 0.38, rx: 0.22,  rz: -0.52 },
  ];
  const crystalMeshes = [];
  for (let i = 0; i < shardSpecs.length; i++) {
    const sp = shardSpecs[i];
    const geo = tracker.geo(new THREE.CylinderGeometry(0.015 * scale, sp.r * scale, sp.h * scale, 6));
    const mesh = new THREE.Mesh(geo, crystalMat);
    mesh.position.set(sp.x * scale, sp.h * scale * 0.36, sp.z * scale);
    mesh.rotation.set(sp.rx, i * 0.85, sp.rz);
    mesh.castShadow = true;
    root.add(mesh);
    crystalMeshes.push(mesh);
  }

  // 散落地面多面碎冰碴
  const chipGeo = tracker.geo(new THREE.OctahedronGeometry(0.065 * scale, 0));
  const chipCoords = [
    [-0.56, 0.26, 0.9], [-0.42, -0.34, 1.1], [0.58, 0.28, 0.85],
    [0.48, -0.36, 1.0], [0.06, 0.52, 0.95], [-0.18, 0.44, 0.75],
    [0.72, -0.06, 0.7],
  ];
  for (let i = 0; i < chipCoords.length; i++) {
    const [cx, cz, sc] = chipCoords[i];
    const chip = new THREE.Mesh(chipGeo, crystalMat);
    chip.scale.set(sc * 1.2, sc * 0.46, sc * 0.95);
    chip.position.set(cx * scale, 0.03 * scale, cz * scale);
    chip.rotation.y = i * 1.1;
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

      crystalMat.emissiveIntensity = (0.48 + nightF * 0.52) * shimmer + pulseT * 1.55 + flash * 0.85;
      if (mistMat && mistSprite) {
        mistMat.opacity = Math.min(0.80, (0.22 + nightF * 0.24) * shimmer + pulseT * 0.45);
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
 */
function buildWarmupBenchAndTeaNook(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // --- 4A. 备战实木铸铁长椅（位于局部 (0.78, 0, 0.05)）---
  const bench = new THREE.Group();
  bench.position.set(0.78, 0, 0.05);
  bench.rotation.y = Math.PI + 0.22;

  bench.add(H.createContactShadowDecal(tracker, {
    w: 2.30,
    d: 1.12,
    opacity: 0.44,
    y: 0.006,
    color: 0x101c34,
    shape: 'rect',
  }));

  // 两侧铸铁卷花腿架与扶手
  const legGeo = tracker.geo(new THREE.BoxGeometry(0.065, 0.46, 0.065));
  [-0.86, 0.86].forEach((lx) => {
    const legF = new THREE.Mesh(legGeo, mats.iron);
    legF.position.set(lx, 0.23, 0.22);
    legF.castShadow = true;
    const legB = new THREE.Mesh(legGeo, mats.iron);
    legB.position.set(lx, 0.23, -0.22);
    legB.castShadow = true;

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.45, 0.25),
      new THREE.Vector3(lx, 0.67, 0.24),
      new THREE.Vector3(lx, 0.68, -0.14),
      new THREE.Vector3(lx, 0.94, -0.26),
    ]);
    const armScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 16, 0.024, 7, false)), mats.iron);
    armScroll.castShadow = true;

    const stretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.05, 0.48)), mats.iron);
    stretcher.position.set(lx, 0.16, 0);

    const rivet = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), mats.gold);
    rivet.position.set(lx, 0.67, 0.24);

    bench.add(legF, legB, armScroll, stretcher, rivet);
  });

  // 温润实木座板（3 条）与微仰靠背木条（2 条）
  const seatSlatGeo = tracker.geo(new THREE.BoxGeometry(1.94, 0.048, 0.145));
  for (let s = 0; s < 3; s++) {
    const slat = new THREE.Mesh(seatSlatGeo, mats.oak);
    slat.position.set(0, 0.47, -0.15 + s * 0.16);
    slat.castShadow = true;
    slat.receiveShadow = true;
    bench.add(slat);
  }
  const backSlatGeo = tracker.geo(new THREE.BoxGeometry(1.94, 0.125, 0.042));
  for (let b = 0; b < 2; b++) {
    const bSlat = new THREE.Mesh(backSlatGeo, mats.oak);
    bSlat.position.set(0, 0.72 + b * 0.17, -0.24 - b * 0.03);
    bSlat.rotation.x = -0.16;
    bSlat.castShadow = true;
    bench.add(bSlat);
  }

  // 椅端随意搭放的皇家蓝镶金边演武披风
  const cloakBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.045, 0.42)), mats.royalBlue);
  cloakBody.position.set(0.56, 0.515, 0.02);
  cloakBody.rotation.y = -0.14;
  const cloakTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.018, 0.05)), mats.gold);
  cloakTrim.position.set(0.56, 0.525, 0.22);
  cloakTrim.rotation.y = -0.14;
  bench.add(cloakBody, cloakTrim);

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

  // --- 4B. 伴生雕花实木雪瓷备战小茶几（局部 (-0.72, 0, -0.06)）+ H.createTeaServiceSet ---
  const table = new THREE.Group();
  table.position.set(-0.72, 0, -0.06);
  table.rotation.y = -0.18;

  table.add(H.createContactShadowDecal(tracker, {
    w: 1.44,
    d: 1.12,
    opacity: 0.42,
    y: 0.006,
    color: 0x101c34,
    shape: 'rect',
  }));

  // LatheGeometry 车旋实木桌腿（4 根）+ 下隔板 + 雪瓷大理石嵌面
  const tLegProfile = [
    new THREE.Vector2(0.022, 0.0),
    new THREE.Vector2(0.036, 0.06),
    new THREE.Vector2(0.024, 0.16),
    new THREE.Vector2(0.038, 0.36),
    new THREE.Vector2(0.026, 0.50),
    new THREE.Vector2(0.038, 0.58),
  ];
  const tLegGeo = tracker.geo(new THREE.LatheGeometry(tLegProfile, 10));
  [[-0.44, -0.28], [0.44, -0.28], [-0.44, 0.28], [0.44, 0.28]].forEach(([tx, tz]) => {
    const leg = new THREE.Mesh(tLegGeo, mats.walnut);
    leg.position.set(tx, 0, tz);
    leg.castShadow = true;
    table.add(leg);
  });

  const lowShelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.036, 0.58)), mats.walnut);
  lowShelf.position.y = 0.18;
  const topApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.065, 0.72)), mats.walnut);
  topApron.position.y = 0.58;
  const topSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.042, 0.78)), mats.porcelain);
  topSlab.position.y = 0.625;
  topSlab.castShadow = true;
  topSlab.receiveShadow = true;
  const topGoldEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.135, 0.016, 0.795)), mats.gold);
  topGoldEdge.position.y = 0.618;
  table.add(lowShelf, topApron, topSlab, topGoldEdge);

  // 温热备战茶组（H.createTeaServiceSet：雪瓷茶壶、双茶杯与袅袅热雾）
  const teaSet = H.createTeaServiceSet(tracker, {
    scale: 0.90,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  teaSet.position.set(-0.08, 0.646, 0.02);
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
    warmHalo.position.set(-0.18, 0.88, 0.04);
    warmHalo.scale.set(0.95, 0.95, 1);
    table.add(warmHalo);
  }

  root.add(table);

  // 茶几旁地面额外叠放两册精装手札（配独立接地接触阴影）
  const floorBooks = new THREE.Group();
  floorBooks.position.set(-1.52, 0, 0.08);
  floorBooks.rotation.y = 0.42;
  floorBooks.add(H.createContactShadowDecal(tracker, {
    w: 0.78,
    d: 0.72,
    opacity: 0.36,
    y: 0.006,
    color: 0x101c34,
    shape: 'oval',
  }));
  const floorStack = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: true,
    leaning: 0,
    scale: 0.94,
    seed: 77,
    withShadow: false,
  });
  floorBooks.add(floorStack);
  root.add(floorBooks);

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      inspectPulse = Math.max(0, inspectPulse - dt * 0.68);
      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;

      teaSet.update(elapsed + inspectPulse * 1.4);
      benchBooks.update(elapsed);
      floorStack.update(elapsed);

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

  // 顶悬呼吸冰青晶核 + 旋转淡金星环 + 柔光 Sprite
  const crystalY = 0.24 + height + 1.08;
  const rig = new THREE.Group();
  rig.position.y = crystalY;

  const coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xcbeeff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.90,
    roughness: 0.08,
    metalness: 0.10,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const core = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.14, 0)), coreMat);
  core.scale.set(0.84, 1.48, 0.84);
  const orbitRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.23, 0.014, 8, 22)), mats.gold);
  orbitRing.rotation.x = Math.PI * 0.36;
  rig.add(core, orbitRing);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let halo = null;
  if (haloMat) {
    halo = new THREE.Sprite(haloMat);
    halo.scale.set(1.50, 1.50, 1);
    rig.add(halo);
  }

  root.add(rig);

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

      rig.position.y = crystalY + Math.sin(elapsed * 2.2 + idx * 1.1) * 0.06;
      core.rotation.y = elapsed * (0.95 + autoBoost * 0.55) + idx;
      orbitRing.rotation.z = -elapsed * 0.82 + idx;
      orbitRing.rotation.y = elapsed * 0.62;

      const level = (0.42 + breath * 0.24) + autoBoost * (0.92 + breath * 0.82);
      coreMat.emissiveIntensity = level * 1.32 * tremor + flash * 1.5;
      if (haloMat && halo) {
        haloMat.opacity = Math.min(0.90, (0.24 + autoBoost * 0.42) * (0.72 + breath * 0.36) * tremor);
        const hSc = 1.26 + autoBoost * 0.50 + breath * (0.14 + autoBoost * 0.22);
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

  const blueBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.03, 0.08, depth + 0.03)), mats.royalBlue);
  blueBand.position.y = height * 0.56;

  const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.14, 0.08, depth + 0.14)), mats.porcelain);
  coping.position.y = height;
  coping.receiveShadow = true;

  const soil = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width - 0.16, 0.04, depth - 0.16)),
    mats.soil
  );
  soil.position.y = height + 0.015;
  root.add(foot, body, blueBand, coping, soil);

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
  const { H, worldTex, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'training_field_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  // 共享材质库（严守雪瓷冰白 #eef6ff / 皇家蓝 #1658eb / 冰青 #93c5fd / 淡金 #e5c16b + 温木锻铁）
  const safeTex = (fn) => {
    try { return fn(); } catch (_) { return null; }
  };
  const stoneTex = worldTex && typeof worldTex.stoneWall === 'function' ? safeTex(() => worldTex.stoneWall('porcelain')) : null;
  const ashlarPbr = worldTex && typeof worldTex.pbrMaps === 'function' ? safeTex(() => worldTex.pbrMaps('ashlar')) : null;
  const woodWarm = worldTex && typeof worldTex.woodPlanks === 'function' ? safeTex(() => worldTex.woodPlanks('warm')) : null;
  const woodDark = worldTex && typeof worldTex.woodPlanks === 'function' ? safeTex(() => worldTex.woodPlanks('dark')) : null;

  const mats = {
    porcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      roughness: 0.34,
      metalness: 0.06,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.03,
    })),
    porcelainStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe1ecf8,
      ...(stoneTex ? { map: stoneTex } : {}),
      roughness: 0.56,
      metalness: 0.05,
    })),
    ashlarStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc2d0e2,
      ...(ashlarPbr && ashlarPbr.bumpMap ? { bumpMap: ashlarPbr.bumpMap, bumpScale: 0.028 } : {}),
      ...(ashlarPbr && ashlarPbr.roughnessMap ? { roughnessMap: ashlarPbr.roughnessMap } : {}),
      roughness: 0.68,
      metalness: 0.08,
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
  // R5-3：碎冰击痕与斜插寒霜冰簇（主交互冰痕 + 左翼精致小冰痕呼应）
  // ==========================================================================
  const primaryFrostScar = buildFrostScarCluster(THREE, tracker, H, worldTex, mats, {
    scale: 1.0,
    interactive: true,
  });
  primaryFrostScar.group.position.set(2.85, 0.02, 1.35);
  primaryFrostScar.group.rotation.y = -0.35;
  group.add(primaryFrostScar.group);

  const secondaryFrostScar = buildFrostScarCluster(THREE, tracker, H, worldTex, mats, {
    scale: 0.58,
    interactive: false,
  });
  secondaryFrostScar.group.position.set(-4.35, 0.02, 0.55);
  secondaryFrostScar.group.rotation.y = 0.92;
  group.add(secondaryFrostScar.group);

  // ==========================================================================
  // R5-4：备战实木铸铁长椅 + 伴生雕花茶几 + 《魔导演武守则》书堆 + 温热备战茶组
  // ==========================================================================
  const warmupNook = buildWarmupBenchAndTeaNook(THREE, tracker, H, worldTex, mats);
  warmupNook.group.position.set(5.75, 0.02, 3.74);
  group.add(warmupNook.group);

  // ==========================================================================
  // R5-5：4 盏对称银蓝结界魔晶灯柱（withLight: false，零新增点光源，晨/夜呼吸微颤）
  // ==========================================================================
  const lanternSpecs = [
    { x: -8.55, z: 4.15,  height: 3.35 },
    { x: 8.55,  z: 4.15,  height: 3.35 },
    { x: -7.85, z: -5.25, height: 3.55 },
    { x: 7.85,  z: -5.25, height: 3.55 },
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
  // R6：次级微细节（4 座石砌寒霜花坛 + 散落残雪/演武石砾/书笺 + 场地体积雪晶光尘）
  // ==========================================================================
  const flowerbedSpecs = [
    { x: -4.95, y: 0.02,  z: 4.35,  width: 1.72, depth: 0.90, height: 0.42, seed: 19 },
    { x: 10.65, y: 0.02,  z: 4.35,  width: 1.72, depth: 0.90, height: 0.42, seed: 37 },
    { x: -15.6, y: -0.06, z: -3.35, width: 1.90, depth: 0.96, height: 0.44, seed: 53 },
    { x: 15.6,  y: -0.06, z: -2.85, width: 1.90, depth: 0.96, height: 0.44, seed: 71 },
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
    { x: -11.4, y: 0.02, z: 4.25,  count: 12, radius: 1.45, scale: 0.78, seed: 103 },
    { x: 11.8,  y: 0.02, z: 4.15,  count: 12, radius: 1.45, scale: 0.78, seed: 113 },
    { x: -12.6, y: 0.02, z: -4.95, count: 10, radius: 1.35, scale: 0.76, seed: 127 },
    { x: 12.6,  y: 0.02, z: -4.95, count: 10, radius: 1.35, scale: 0.76, seed: 139 },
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

  // 演武场石砾与细碎砂石
  const pebbleScatters = [
    { x: -5.4, y: 0.026, z: -3.25, count: 14, radius: 1.55, scale: 0.82, seed: 211 },
    { x: 8.6,  y: 0.026, z: -3.65, count: 16, radius: 1.85, scale: 0.85, seed: 223 },
    { x: 2.8,  y: 0.026, z: 1.55,  count: 10, radius: 1.35, scale: 0.72, seed: 239 },
  ];
  for (let i = 0; i < pebbleScatters.length; i++) {
    const pp = pebbleScatters[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'pebbles',
      count: pp.count,
      radius: pp.radius,
      scale: pp.scale,
      seed: pp.seed,
      color: 0x9aa8bc,
      y: pp.y,
    });
    sc.position.set(pp.x, 0, pp.z);
    group.add(sc);
    scatters.push(sc);
  }

  // 散落演武记录纸笺（紧邻艾诺记录板与备战茶几旁）
  const paperScatters = [
    { x: -8.35, y: 0.036, z: -2.05, count: 7, width: 1.85, depth: 1.05, scale: 0.92, color: 0x1658eb, seed: 307 },
    { x: 5.15,  y: 0.036, z: 3.10,  count: 7, width: 1.75, depth: 0.95, scale: 0.90, color: 0xe5c16b, seed: 317 },
  ];
  for (let i = 0; i < paperScatters.length; i++) {
    const pa = paperScatters[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'papers',
      count: pa.count,
      width: pa.width,
      depth: pa.depth,
      scale: pa.scale,
      color: pa.color,
      seed: pa.seed,
      y: pa.y,
    });
    sc.position.set(pa.x, 0, pa.z);
    group.add(sc);
    scatters.push(sc);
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
    '架上三柄圣阿斯拉练习长剑皆去了锋口，胡桃木握柄已被历届晨训磨得温润发亮，配重恰贴合单手起势的回转重心。',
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
      label: '演武武器架·圣阿斯拉训练剑',
      prompt: '按 [E] 检视 · 演武武器架与圣阿斯拉训练剑',
      x: -4.65,
      z: -2.45,
      radius: 1.65,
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
      z: 1.35,
      radius: 1.65,
      onInteract(api) {
        const sfx = (api && typeof api.playSfx === 'function') ? api.playSfx : safeSfx;
        const pulse = (api && typeof api.triggerAtmospherePulse === 'function') ? api.triggerAtmospherePulse : safePulse;
        const msg = (api && typeof api.notify === 'function') ? api.notify : safeNotify;
        sfx('magic');
        primaryFrostScar.triggerInspect();
        pulse({ color: 0xbae6fd, intensity: 3.1, x: 2.85, y: 0.7, z: 1.35 });
        msg(iceScarLore[scarIdx % iceScarLore.length], 4600);
        scarIdx++;
      },
    },
    {
      id: 'prep_bench_tea_codex',
      label: '备战长椅·温茶与演武手札',
      prompt: '按 [E] 驻足 · 备战长椅、温茶与演武手札',
      x: 5.35,
      z: 2.45,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && typeof api.playSfx === 'function') ? api.playSfx : safeSfx;
        const pulse = (api && typeof api.triggerAtmospherePulse === 'function') ? api.triggerAtmospherePulse : safePulse;
        const msg = (api && typeof api.notify === 'function') ? api.notify : safeNotify;
        sfx('paper');
        warmupNook.triggerInspect();
        pulse({ color: 0xfde68a, intensity: 2.6, x: 5.05, y: 1.0, z: 3.68 });
        msg(teaCodexLore[teaIdx % teaCodexLore.length], 4600);
        teaIdx++;
      },
    },
  ];

  // 为 3 处新增微交互配置地面导引光环（H.createFloorMarker，落于砂场表面之上 y=0.022）
  const markerColors = [0x93c5fd, 0xbae6fd, 0xe5c16b];
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: markerColors[idx % markerColors.length],
      radius: 0.54,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0.022, item.z);
    group.add(mk.group);
    return mk;
  });

  // ==========================================================================
  // 每帧动画联动 update(dt, elapsed, env) 与零泄漏 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;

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
      interactMarkers[i].update(safeElapsed);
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
