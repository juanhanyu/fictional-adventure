/**
 * js/world3d/layers/dream_duel_arena/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 秘境 · 梦境虚拟决斗场 — 近景折光棱晶与全场接地阴影精修层（Near Layer）
 *
 * 设计铁律（严格零 import、零额外 PointLight、纯 LF、全量 tracker 释放）：
 *   1. 可逆替换粗糙占位：仅精准定位并可逆隐藏 built.group 中 8 枚低模单八面体前景浮晶
 *      （z >= 5.0, |x| >= 7.5, y >= 0.35, r < 16.5），不动宿敌投影台、记忆晶门、3 道星环、
 *      8 根浮柱、星轨时流仪及全部出口/交互，原位替换为高精多面切面折光棱晶簇，dispose() 100% 还原。
 *   2. 零视线遮挡与零冗余护栏：彻底移除阻挡茶案/鼓凳/时流仪的前景巨拱、碰撞翼屏及与外圈
 *      古典哥特柱廊重复的内圈护栏墩，保持中央决斗台、星雪镜面与两翼观景 100% 通透。
 *   3. 零浑浊水洼：彻底移除切割镶金魔法阵的暗灰水洼，完整呈现原生星雪镜面浮空擂台倒影。
 *   4. 全场记忆晶门、侧翼出口与核心交互法坛遍铺柔和 H.createContactShadowDecal，稳固接地。
 *   5. 色彩严守：雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青 (#7dd3fc) · 香槟淡金 (#f4d78e)。
 */

/**
 * 精准识别 built.group 中 8 枚低模单八面体前景浮晶占位网格（严禁触碰擂台外缘 24 锚点及任何核心装置）
 */
function findForegroundPlaceholderShards(built) {
  const found = [];
  if (!built || !built.group || !Array.isArray(built.group.children)) return found;
  const children = built.group.children;
  for (let i = 0; i < children.length; i++) {
    const obj = children[i];
    if (
      obj &&
      obj.isMesh &&
      obj.geometry &&
      obj.geometry.type === 'OctahedronGeometry' &&
      obj.position &&
      obj.position.z >= 5.0 &&
      obj.position.y >= 0.35 &&
      Math.abs(obj.position.x) >= 7.5
    ) {
      const radial = Math.hypot(obj.position.x, obj.position.z);
      if (radial < 16.5) {
        found.push({
          obj,
          prevVisible: obj.visible,
          x: obj.position.x,
          y: obj.position.y,
          z: obj.position.z,
          scaleY: obj.scale ? obj.scale.y : 1.0,
        });
      }
    }
  }
  return found;
}

/** 构建高精切面折光棱晶簇（替代单八面体占位：六角双尖主棱晶 + 伴生斜晶 + 香槟金悬戒环 + 折光星芒） */
function buildRefractivePrismCluster(THREE, tracker, sharedGeos, mats, glowTex, {
  scale = 1.0,
  phase = 0,
} = {}) {
  const root = new THREE.Group();

  // 主切面六角双尖冰晶 + 内部柔和冰核
  const mainBody = new THREE.Mesh(sharedGeos.hexSpire, mats.icePrism);
  mainBody.scale.setScalar(scale);
  const innerCore = new THREE.Mesh(sharedGeos.hexSpire, mats.iceCore);
  innerCore.scale.set(scale * 0.42, scale * 0.68, scale * 0.42);
  root.add(mainBody, innerCore);

  // 两枚错落斜插伴生切面副晶
  const subA = new THREE.Mesh(sharedGeos.hexSpire, mats.icePrismSub);
  subA.scale.set(scale * 0.44, scale * 0.54, scale * 0.44);
  subA.position.set(0.24 * scale, -0.18 * scale, 0.10 * scale);
  subA.rotation.set(0.22, 0.6, -0.44);

  const subB = new THREE.Mesh(sharedGeos.hexSpire, mats.icePrismSub);
  subB.scale.set(scale * 0.36, scale * 0.46, scale * 0.36);
  subB.position.set(-0.22 * scale, -0.24 * scale, -0.12 * scale);
  subB.rotation.set(-0.26, -0.7, 0.38);
  root.add(subA, subB);

  // 香槟金斜向浮空细戒环（外径宽松清晰，零穿模）
  const ring = new THREE.Mesh(sharedGeos.collarRing, mats.gold);
  ring.scale.setScalar(scale);
  ring.rotation.set(Math.PI * 0.38, 0.25, 0.32);
  root.add(ring);

  let glintMat = null;
  let glintSp = null;
  if (glowTex) {
    glintMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    glintSp = new THREE.Sprite(glintMat);
    glintSp.scale.set(1.25 * scale, 1.65 * scale, 1);
    root.add(glintSp);
  }

  return {
    group: root,
    ring,
    glintMat,
    glintSp,
    baseScale: scale,
    phase,
  };
}

/* ============================================================================
 * 近景与中景精修主入口 enhanceNear(THREE, ctx, built)
 * ============================================================================ */
export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dream_duel_arena_near_layer';

  const glowTex = worldTex?.glowDisc?.() || null;

  const mats = {
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4d78e,
      roughness: 0.28,
      metalness: 0.62,
      emissive: new THREE.Color(0x8f6b24),
      emissiveIntensity: 0.28,
    })),
    icePrism: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc2ecff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.48,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.72,
    })),
    icePrismSub: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeef6ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.36,
      roughness: 0.10,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.64,
    })),
    iceCore: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xdff4ff,
      transparent: true,
      opacity: 0.50,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  };

  // 共享复用几何体（低 draw-call 友好 + 精雕切面轮廓）
  const sharedGeos = {
    hexSpire: tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.004, -0.78),
      new THREE.Vector2(0.24, -0.26),
      new THREE.Vector2(0.30, 0.14),
      new THREE.Vector2(0.18, 0.56),
      new THREE.Vector2(0.004, 0.96),
    ], 6)),
    collarRing: tracker.geo(new THREE.TorusGeometry(0.46, 0.020, 10, 32)),
  };

  // ==========================================================================
  // 一、可逆替换粗糙前景单八面体占位 -> 高精多面切面折光棱晶簇
  // ==========================================================================
  const hiddenPlaceholders = findForegroundPlaceholderShards(built);
  const replacedPrisms = [];
  const prismGroup = new THREE.Group();
  prismGroup.name = 'dream_duel_arena_upgraded_fg_prisms';
  group.add(prismGroup);

  for (let i = 0; i < hiddenPlaceholders.length; i++) {
    const item = hiddenPlaceholders[i];
    item.obj.visible = false;

    const clusterScale = Math.max(0.42, Math.min(0.80, item.scaleY * 0.40));
    const prism = buildRefractivePrismCluster(THREE, tracker, sharedGeos, mats, glowTex, {
      scale: clusterScale,
      phase: i * 1.15,
    });
    prism.group.position.set(item.x, item.y, item.z);
    prism.group.rotation.set((i % 2 === 0 ? 0.14 : -0.12), i * 0.85, (item.x < 0 ? 0.16 : -0.16));
    prismGroup.add(prism.group);
    replacedPrisms.push({
      prism,
      baseY: item.y,
      phase: i * 1.15,
      spinDir: i % 2 === 0 ? 1 : -1,
    });
  }

  // ==========================================================================
  // 二、全场基底装置、记忆晶门脚与出口地标柔和接触阴影（彻底去悬浮，无水洼无冗余护栏）
  // ==========================================================================
  const shadowGroup = new THREE.Group();
  shadowGroup.name = 'dream_duel_arena_contact_shadows';
  group.add(shadowGroup);

  const shadowColor = 0x0b1630;
  const shadowSpecs = [
    // 记忆晶门厚实主台阶底阶贴地阴影（z ∈ [-5.85, -2.85]）、双主柱柱础阴影（抬升至 step2 顶面 y = 0.50 之上）与外移至 (±4.02, -5.42) 贴地裂纹冰晶簇阴影
    { x: 0.0,   z: -4.35, w: 7.6,  d: 3.65, op: 0.44, y: 0.009, shape: 'rect' },
    { x: -2.20, z: -5.45, w: 1.48, d: 1.38, op: 0.46, y: 0.512, shape: 'oval' },
    { x: 2.20,  z: -5.45, w: 1.48, d: 1.38, op: 0.46, y: 0.512, shape: 'oval' },
    { x: -4.02, z: -5.42, w: 1.66, d: 1.54, op: 0.44, y: 0.010, shape: 'oval' },
    { x: 4.02,  z: -5.42, w: 1.66, d: 1.54, op: 0.44, y: 0.010, shape: 'oval' },
    // 3 处侧翼出口地标脚（星光残柱门 / 梦境光镜 / 星辉裂隙）
    { x: -14.2, z: -1.45, w: 3.1,  d: 1.65, op: 0.40, y: 0.009, shape: 'rect', ry: Math.PI * 0.42 },
    { x: -14.2, z: 1.55,  w: 1.95, d: 1.95, op: 0.42, y: 0.009, shape: 'oval' },
    { x: 14.2,  z: 0.20,  w: 2.25, d: 1.85, op: 0.34, y: 0.009, shape: 'oval' },
    // 5 处基底核心微交互法坛/万向节晶柱/时流仪/星盘凝望台/记忆残响星碑基座
    { x: -3.2,  z: 0.90,  w: 2.25, d: 2.25, op: 0.48, y: 0.010, shape: 'oval' },
    { x: 3.4,   z: 0.90,  w: 2.25, d: 2.25, op: 0.48, y: 0.010, shape: 'oval' },
    { x: 9.2,   z: -0.90, w: 2.10, d: 2.10, op: 0.44, y: 0.010, shape: 'oval' },
    { x: -8.6,  z: 1.60,  w: 2.35, d: 2.35, op: 0.42, y: 0.009, shape: 'oval' },
    { x: -9.4,  z: -1.10, w: 1.85, d: 1.50, op: 0.46, y: 0.010, shape: 'rect', ry: 0.35 },
  ];

  const contactShadows = [];
  for (let i = 0; i < shadowSpecs.length; i++) {
    const s = shadowSpecs[i];
    const decal = H.createContactShadowDecal(tracker, {
      w: s.w,
      d: s.d,
      opacity: s.op,
      y: s.y,
      color: shadowColor,
      shape: s.shape,
    });
    decal.position.x = s.x;
    decal.position.z = s.z;
    if (s.ry) decal.rotation.y = s.ry;
    shadowGroup.add(decal);
    contactShadows.push({ decal, baseOp: s.op });
  }

  // ==========================================================================
  // 三、每帧动态联动 update(dt, elapsed, env) 与 100% 可逆释放 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeEl = elapsed || 0;
    const sunF = env.sunFactor ?? 0;
    const nightF = env.nightFactor !== undefined ? env.nightFactor : 1;
    const duskF = env.duskFactor ?? 0;
    const flash = env.lightningFlash ?? 0;

    // 1. 替换后的高精折光棱晶簇缓转、呼吸与折射闪耀（严控 emissiveIntensity <= 0.72 防过曝死白）
    const prismGlow = Math.min(0.72, 0.42 + nightF * 0.16 + duskF * 0.08 + flash * 0.14);
    mats.icePrism.emissiveIntensity = prismGlow;
    mats.icePrismSub.emissiveIntensity = Math.min(0.62, prismGlow * 0.78);

    for (let i = 0; i < replacedPrisms.length; i++) {
      const rp = replacedPrisms[i];
      rp.prism.group.position.y = rp.baseY + Math.sin(safeEl * 1.15 + rp.phase) * 0.16;
      rp.prism.group.rotation.y = safeEl * 0.38 * rp.spinDir + rp.phase;
      rp.prism.ring.rotation.z = -safeEl * 0.65 * rp.spinDir + rp.phase;
      if (rp.prism.glintMat && rp.prism.glintSp) {
        const tw = 0.78 + 0.22 * Math.sin(safeEl * 2.6 + rp.phase);
        rp.prism.glintMat.opacity = Math.min(0.56, (0.20 + nightF * 0.12 + flash * 0.20) * tw);
        const sc = rp.prism.baseScale * (1.20 + 0.12 * tw);
        rp.prism.glintSp.scale.set(sc, sc * 1.32, 1);
      }
    }

    // 2. 接触阴影随昼夜亮度微调
    const shadowScale = 0.80 + 0.20 * Math.max(sunF, duskF * 0.6);
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shadowScale);
    }
  }

  function dispose() {
    // 100% 可逆还原被隐藏的基底 8 枚低模前景浮晶
    for (let i = 0; i < hiddenPlaceholders.length; i++) {
      try {
        if (hiddenPlaceholders[i].obj) {
          hiddenPlaceholders[i].obj.visible = hiddenPlaceholders[i].prevVisible;
        }
      } catch (_) {}
    }
    hiddenPlaceholders.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
