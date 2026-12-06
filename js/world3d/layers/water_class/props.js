/**
 * js/world3d/layers/water_class/props.js
 * Squad S6 细致物品景与原著微交互层 — 圣阿斯拉 · 水系魔导教室（water_class）
 *
 * 严格零 import 约束：仅导出 enhanceProps(THREE, ctx, built)，完全通过 ctx.H / ctx.worldTex 协作。
 * 核心层次（R5 + R6 + R7 + R8）：
 * 1. R5 英雄级定制核心器物 #1：「实验水晶水盆与悬空折射水球仪」（-2.05, 0, 2.98）：
 *    - 倒角八瓣大理石基座（ExtrudeGeometry）+ 车削雪瓷青金柱（LatheGeometry）+ 三足鎏金卷草支脚（TubeGeometry）
 *    - 晶透高釉水晶水盆（LatheGeometry）+ 池底青金刻度深水层 + 动态微涟漪着色水面 + 悬空三环鎏金水球仪
 *    - 侧翼青铜试剂架经实心黄铜抱箍牢牢锚入大理石中柱：5 支水系魔力玻璃试管与 2 支车削水晶滴管
 * 2. R5 英雄级定制核心器物 #2：「安娜导师水系魔导手稿与薄荷红茶实验几」（1.82, 0, 2.98）：
 *    - 双弧倒角胡桃木镶雪瓷大理石边几 + H.createDetailedBookstack + H.createTeaServiceSet + 车削青花试液瓶
 * 3. R5 描金框潮汐图谱画架与后墙双幅油画（H.createOrnateFramePainting）+ 4 盏纤细雪瓷香槟金室内水晶落地烛台
 * 4. R6 次级微细节：5 尊冬日雪瓷霜叶/常春藤花盆（严禁亮粉）
 * 5. R7 前中景体积折射光尘（H.createSunbeamDustMotes）与零 GC 呼吸律动
 * 6. R8 2 处原著轻小说质感 [E] 微交互（近距渐显地坪星环，远距全隐无待机圆圈）
 */

const HYDRO_BASIN_NOTES = [
  '盆中清水借着悬空星环维持着近乎静止的表面张力——只要指尖分出一丝极细的水魔力，连折射光斑的偏移角都能听话地停在刻度线上。不过这种小把戏，课上可不能露得太显眼呀。',
  '安娜导师大概又在滴管架里留了清晨刚取的冰泉试液。水温比室温低了两度，拿来练流体收敛固然顺手，若顺便冰镇一壶课间薄荷茶，好像也没什么不妥。',
  '悬空的水球仪缓缓转过半周，水滴顺着鎏金刻度环折射出细碎的淡青光晕。趁大家都在抄板书，偷偷把魔力波动压到几乎察觉不到的程度，才是最省心的做法。',
];

const ANNA_MANUSCRIPT_NOTES = [
  '摊开的羊皮手稿上绘着层流与涡环的推导图谱，页眉夹着一枚铜制水滴书签。安娜导师在空白处批了一句：“魔力贵在松弛有度，切忌蛮力硬推。”——嗯，论偷懒松弛，我大概颇有心得。',
  '手稿旁摆着两只雪瓷茶杯，白瓷壶里还冒着淡淡的薄荷清香。听说安娜导师备完早课总爱在这里歇上一刻钟，比起紧绷着背诵冗长咒文，这般节奏倒挺令人安心。',
  '再往后翻两页，夹着一张水冰相变临界点的速记便签。上面字迹工整清秀，末行还顺手记了句“下午记得提醒希尔维亚同学别在后排打盹”……真是位眼尖又温柔的导师呢。',
];

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'water_class_layer_props';

  const updaters = [];

  // =========================================================================
  // 无 DOM 兼容的程序化 Canvas2D 纹理工具（Node 运行态冒烟安全返回 null）
  // =========================================================================
  function makePorcelainFlaskTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#f8fbff');
    bg.addColorStop(0.55, '#ebf3fc');
    bg.addColorStop(1.0, '#d8e7f7');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    g.fillStyle = '#1658eb';
    g.fillRect(0, 16, 256, 8);
    g.fillRect(0, 224, 256, 9);
    g.fillStyle = '#e6c87a';
    g.fillRect(0, 26, 256, 3);
    g.fillRect(0, 219, 256, 3);

    // 青花水波纹带
    g.strokeStyle = '#1b4fc2';
    g.lineWidth = 2.6;
    for (let row = 0; row < 3; row++) {
      const by = 88 + row * 38;
      g.beginPath();
      for (let x = 0; x <= 256; x += 8) {
        const y = by + Math.sin((x / 256) * Math.PI * 8 + row) * 9;
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function buildEaselWaterPlaque(title, subtitle, width = 0.78, height = 0.39) {
    if (typeof H.createHeraldicPlaqueMesh !== 'function') return new THREE.Group();
    const plaque = H.createHeraldicPlaqueMesh(tracker, {
      textureKey: 'plaque_asra_water',
      width,
      height,
      depth: 0.036,
      title: '',
      subtitle: '',
      labelPlate: false,
      frameStyle: 'gold',
      mounting: 'wall',
    });
    for (let i = 0; i < plaque.children.length; i++) {
      const ch = plaque.children[i];
      if (ch !== plaque.plateMesh && ch !== plaque.textMesh) {
        ch.visible = false;
      }
    }
    if (plaque.plateMesh) {
      const safeW = Math.max(0.32, Number(width) || 0.78);
      const safeH = Math.max(0.22, Number(height) || 0.39);
      const fw = Math.min(safeW, safeH) * 0.095;
      const innerW = Math.max(0.10, safeW * 0.5 - fw) * 2.02;
      const innerH = Math.max(0.08, safeH * 0.5 - fw) * 2.02;
      plaque.plateMesh.scale.set(width / innerW, height / innerH, 1);
      plaque.plateMesh.position.z = 0.014;
      const pm = plaque.plateMesh.material;
      if (pm) {
        pm.transparent = true;
        pm.alphaTest = 0.14;
        pm.roughness = 0.40;
        pm.metalness = 0.14;
        pm.needsUpdate = true;
      }
    }
    if ((title || subtitle) && typeof document !== 'undefined' && document.createElement) {
      const tc = document.createElement('canvas');
      tc.width = 640;
      tc.height = 320;
      const g = tc.getContext && tc.getContext('2d');
      if (g) {
        g.clearRect(0, 0, 640, 320);
        const cx = 320;
        const cy = 188;
        const bandW = 440;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        if (title) {
          g.font = '700 42px "Noto Serif SC", "Microsoft YaHei", serif';
          g.fillStyle = 'rgba(4, 12, 30, 0.86)';
          g.fillText(title, cx + 2, cy - (subtitle ? 18 : 0) + 2, bandW * 0.92);
          g.fillStyle = '#fae6b1';
          g.fillText(title, cx, cy - (subtitle ? 18 : 0), bandW * 0.92);
        }
        if (subtitle) {
          g.font = '600 18px "Cinzel", Georgia, serif';
          g.fillStyle = 'rgba(4, 12, 30, 0.78)';
          g.fillText(subtitle, cx + 1.5, cy + 26 + 1.5, bandW * 0.90);
          g.fillStyle = '#bae6fd';
          g.fillText(subtitle, cx, cy + 26, bandW * 0.90);
        }
        const tex = tracker.tex(new THREE.CanvasTexture(tc));
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        const tMat = tracker.mat(new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }));
        const overlay = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width, height)), tMat);
        overlay.position.z = 0.022;
        overlay.renderOrder = 2;
        plaque.add(overlay);
      }
    }
    return plaque;
  }

  // =========================================================================
  // 共享精工材质库（全部纳入 tracker 管理）
  // =========================================================================
  const darkWoodBase = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x573623,
      map: darkWoodBase || null,
      roughness: 0.44,
      metalness: 0.06,
    })),
    walnutTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3f2517,
      roughness: 0.4,
      metalness: 0.08,
    })),
    snowMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff,
      bumpMap: marbleBump,
      bumpScale: 0.016,
      roughnessMap: marbleRough,
      roughness: 0.18,
      metalness: 0.05,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    })),
    lapis: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x164285,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 0.22,
      roughness: 0.2,
      metalness: 0.2,
      clearcoat: 0.82,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe7c873,
      roughness: 0.24,
      metalness: 0.9,
    })),
    bronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa27e46,
      roughness: 0.34,
      metalness: 0.84,
    })),
    silver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce8f7,
      roughness: 0.18,
      metalness: 0.92,
    })),
    crystalGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdbf4ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.18,
      roughness: 0.05,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
    })),
    waterOrb: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7be2ff,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.54,
      roughness: 0.04,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.84,
    })),
    basinWater: tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uSurge: { value: 0 },
        uNight: { value: 0 },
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
        uniform float uSurge;
        uniform float uNight;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;

          // 多层同心微涟漪与清透水波焦散
          float rWave1 = sin(r * 22.0 - uTime * 3.0) * 0.5 + 0.5;
          float rWave2 = cos(p.x * 14.0 + uTime * 1.9 + sin(p.y * 12.0 - uTime * 1.5)) * 0.5 + 0.5;
          float caustic = pow(rWave1 * 0.55 + rWave2 * 0.45, 3.2);
          float rimSpec = smoothstep(0.68, 0.99, r) * 0.45;
          float centerGlow = exp(-r * r * 3.8) * (0.35 + uSurge * 0.65);

          vec3 deepCol = mix(vec3(0.06, 0.34, 0.64), vec3(0.05, 0.24, 0.52), uNight);
          vec3 surfCol = vec3(0.32, 0.84, 0.99);
          vec3 col = mix(surfCol, deepCol, smoothstep(0.08, 0.92, r));
          col += vec3(0.78, 0.97, 1.0) * (caustic * (0.42 + uSurge * 0.45) + rimSpec);
          col += vec3(0.95, 0.92, 0.72) * centerGlow * 0.35;

          float alpha = clamp(0.46 + r * 0.28 + caustic * 0.16 + rimSpec * 0.2, 0.42, 0.86);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    })),
    porcelainFlask: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makePorcelainFlaskTex(),
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    })),
    cork: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa97d52,
      roughness: 0.86,
    })),
    amberBulb: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd48b48,
      roughness: 0.42,
      metalness: 0.08,
    })),
    velvetBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x16449e,
      roughness: 0.82,
      metalness: 0.04,
    })),
  };

  function buildExtrudedPlanGeo(shape, thickness, bevel = 0.015) {
    const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 24,
    }));
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  // =========================================================================
  // 1. R5 英雄级核心细致物品景 #1：「实验水晶水盆与悬空折射水球仪」
  //    坐标：(-2.05, 0, 2.98)，退居行走区南缘之外（walkBounds.maxZ = 2.25），防穿台并稳落黄金左前焦段
  // =========================================================================
  const heroBasinGroup = new THREE.Group();
  heroBasinGroup.name = 'water_class_hero_hydro_basin';
  heroBasinGroup.position.set(-2.05, 0, 2.98);
  heroBasinGroup.rotation.y = 0.24;

  // 1a. 落地接触阴影（严格去悬浮）
  heroBasinGroup.add(H.createContactShadowDecal(tracker, {
    w: 1.48,
    d: 1.32,
    opacity: 0.48,
    y: 0.008,
  }));

  // 1b. 八角雕瓣雪瓷大理石倒角基座（ExtrudeGeometry）
  const octShape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const r = 0.42;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) octShape.moveTo(px, py);
    else octShape.lineTo(px, py);
  }
  octShape.closePath();
  const plinthSlab = new THREE.Mesh(buildExtrudedPlanGeo(octShape, 0.09, 0.018), mats.snowMarble);
  plinthSlab.position.y = 0.095;
  plinthSlab.castShadow = true;
  plinthSlab.receiveShadow = true;
  heroBasinGroup.add(plinthSlab);

  // 1c. 车削雪瓷青金中柱（LatheGeometry）+ 鎏金束腰环
  const stemProfile = [
    new THREE.Vector2(0.002, 0.09),
    new THREE.Vector2(0.29, 0.09),
    new THREE.Vector2(0.25, 0.16),
    new THREE.Vector2(0.15, 0.26),
    new THREE.Vector2(0.125, 0.44),
    new THREE.Vector2(0.165, 0.50),
    new THREE.Vector2(0.115, 0.56),
    new THREE.Vector2(0.135, 0.72),
    new THREE.Vector2(0.24, 0.80),
    new THREE.Vector2(0.28, 0.84),
    new THREE.Vector2(0.002, 0.84),
  ];
  const stemMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stemProfile, 24)), mats.snowMarble);
  stemMesh.castShadow = true;
  heroBasinGroup.add(stemMesh);

  const waistLapis = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.152, 0.152, 0.1, 16)), mats.lapis);
  waistLapis.position.y = 0.5;
  const collarGold1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.014, 8, 24)), mats.gold);
  collarGold1.rotation.x = Math.PI * 0.5;
  collarGold1.position.y = 0.555;
  const collarGold2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.275, 0.016, 8, 24)), mats.gold);
  collarGold2.rotation.x = Math.PI * 0.5;
  collarGold2.position.y = 0.83;
  heroBasinGroup.add(waistLapis, collarGold1, collarGold2);

  // 1d. 鎏金三足卷草支脚（3 组 S 形 CatmullRom TubeGeometry + 铜爪脚垫）
  const pawGeo = tracker.geo(new THREE.SphereGeometry(0.044, 10, 8));
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + 0.35;
    const legGroup = new THREE.Group();
    legGroup.rotation.y = ang;
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.32, 0.12, 0),
      new THREE.Vector3(0.36, 0.28, 0),
      new THREE.Vector3(0.21, 0.48, 0),
      new THREE.Vector3(0.26, 0.68, 0),
      new THREE.Vector3(0.37, 0.86, 0),
    ]);
    const legTube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 22, 0.022, 8, false)), mats.gold);
    const paw = new THREE.Mesh(pawGeo, mats.bronze);
    paw.scale.set(1.25, 0.65, 1.0);
    paw.position.set(0.33, 0.11, 0);
    const finialTip = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.032, 0)), mats.gold);
    finialTip.position.set(0.38, 0.88, 0);
    legGroup.add(legTube, paw, finialTip);
    heroBasinGroup.add(legGroup);
  }

  // 1e. 多层精雕实验水晶水盆（LatheGeometry 敞口晶碗 + 鎏金波纹唇沿 + 魔导刻度水面）
  const basinProfile = [
    new THREE.Vector2(0.002, 0.83),
    new THREE.Vector2(0.23, 0.835),
    new THREE.Vector2(0.34, 0.89),
    new THREE.Vector2(0.41, 0.99),
    new THREE.Vector2(0.435, 1.035),
    new THREE.Vector2(0.41, 1.045),
    new THREE.Vector2(0.375, 0.99),
    new THREE.Vector2(0.30, 0.90),
    new THREE.Vector2(0.18, 0.865),
    new THREE.Vector2(0.002, 0.865),
  ];
  const crystalBowl = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(basinProfile, 32)), mats.crystalGlass);
  const rimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.425, 0.015, 8, 36)), mats.gold);
  rimGold.rotation.x = Math.PI * 0.5;
  rimGold.position.y = 1.04;
  // 盆底青金石深水床 + 水下鎏金刻环（透过半透动态水面呈现真实水深层次，彻底告别平面贴纸感）
  const basinFloorBed = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.24, 24)), mats.lapis);
  basinFloorBed.rotation.x = -Math.PI * 0.5;
  basinFloorBed.position.y = 0.874;
  const subRingOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.006, 6, 28)), mats.gold);
  subRingOuter.rotation.x = Math.PI * 0.5;
  subRingOuter.position.y = 0.882;
  const subRingInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.005, 6, 24)), mats.gold);
  subRingInner.rotation.x = Math.PI * 0.5;
  subRingInner.position.y = 0.882;

  const basinWaterDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.37, 36)), mats.basinWater);
  basinWaterDisc.rotation.x = -Math.PI * 0.5;
  basinWaterDisc.position.y = 0.986;
  basinWaterDisc.renderOrder = 2;

  // 盆口 6 枚微光水纹晶钉
  const studGeo = tracker.geo(new THREE.OctahedronGeometry(0.022, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const stud = new THREE.Mesh(studGeo, mats.waterOrb);
    stud.position.set(Math.cos(a) * 0.425, 1.052, Math.sin(a) * 0.425);
    heroBasinGroup.add(stud);
  }
  heroBasinGroup.add(basinFloorBed, subRingOuter, subRingInner, crystalBowl, rimGold, basinWaterDisc);

  // 1f. 悬空折射水球仪（3 重鎏金刻度星环 + 核心脉动折射水球 + 8 颗环绕水珠）
  const astrolabeRig = new THREE.Group();
  astrolabeRig.position.set(0, 1.38, 0);

  const astroOrb = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.135, 3)), mats.waterOrb);
  const astroCore = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.058, 0)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xe0f8ff }))
  );
  astrolabeRig.add(astroOrb, astroCore);

  const astroRingOuter = new THREE.Group();
  astroRingOuter.add(new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.285, 0.012, 8, 36)), mats.gold));
  const tickGeo = tracker.geo(new THREE.SphereGeometry(0.016, 6, 6));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tk = new THREE.Mesh(tickGeo, mats.silver);
    tk.position.set(Math.cos(a) * 0.285, Math.sin(a) * 0.285, 0);
    astroRingOuter.add(tk);
  }

  const astroRingMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.23, 0.01, 8, 32)), mats.gold);
  astroRingMid.rotation.set(Math.PI * 0.35, 0.4, 0);
  const astroRingInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.008, 8, 28)), mats.silver);
  astroRingInner.rotation.set(-0.55, 0.65, 0.3);
  astrolabeRig.add(astroRingOuter, astroRingMid, astroRingInner);

  // 8 颗公转折射微水珠
  const microBeadGeo = tracker.geo(new THREE.SphereGeometry(0.022, 8, 8));
  const microBeads = [];
  for (let i = 0; i < 8; i++) {
    const bd = new THREE.Mesh(microBeadGeo, mats.waterOrb);
    astrolabeRig.add(bd);
    microBeads.push({
      mesh: bd,
      ang: (i / 8) * Math.PI * 2,
      rad: 0.21 + (i % 3) * 0.055,
      elev: ((i % 4) - 1.5) * 0.06,
      spd: 1.15 + (i % 3) * 0.38,
    });
  }

  // 水球仪柔和光晕（与交互脉冲联动）
  const astroHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const astroHalo = new THREE.Sprite(astroHaloMat);
  astroHalo.scale.set(0.92, 0.92, 1);
  astrolabeRig.add(astroHalo);
  heroBasinGroup.add(astrolabeRig);

  // 1g. 侧翼附挂青铜实验托盘：实心黄铜抱箍牢牢箍紧大理石中柱 + 5 支水系试管架 + 2 支车削水晶滴管
  const stemClampCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.146, 0.148, 0.072, 24)), mats.bronze);
  stemClampCollar.position.y = 0.61;
  const stemClampBeadT = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.15, 0.011, 8, 24)), mats.gold);
  stemClampBeadT.rotation.x = Math.PI * 0.5;
  stemClampBeadT.position.y = 0.646;
  const stemClampBeadB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.15, 0.011, 8, 24)), mats.gold);
  stemClampBeadB.rotation.x = Math.PI * 0.5;
  stemClampBeadB.position.y = 0.574;
  heroBasinGroup.add(stemClampCollar, stemClampBeadT, stemClampBeadB);

  const labWing = new THREE.Group();
  labWing.position.set(0.49, 0.85, 0.05);
  labWing.rotation.y = -0.25;

  // 托盘曲面青铜托臂（起点精确嵌入主柱 y=0.61 实心黄铜抱箍内部，终点接入盘底黄铜法兰座，零悬空缝隙）
  const wingArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.38, -0.24, 0.055),
    new THREE.Vector3(-0.24, -0.17, 0.03),
    new THREE.Vector3(-0.09, -0.05, 0.01),
    new THREE.Vector3(0.0, -0.015, 0.0),
  ]);
  labWing.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(wingArmCurve, 16, 0.017, 8, false)), mats.bronze));
  const trayUnderFlange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.058, 0.032, 0.032, 12)), mats.gold);
  trayUnderFlange.position.set(0, -0.02, 0);
  labWing.add(trayUnderFlange);

  const trayDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.22, 0.026, 18)), mats.walnut);
  const trayRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.235, 0.01, 6, 24)), mats.gold);
  trayRim.rotation.x = Math.PI * 0.5;
  trayRim.position.y = 0.016;
  labWing.add(trayDisc, trayRim);

  // 迷你胡桃木+黄铜 5 孔试管架
  const rackGroup = new THREE.Group();
  rackGroup.position.set(-0.03, 0.015, -0.05);
  const rBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.016, 0.075)), mats.walnutTrim);
  rBase.position.y = 0.008;
  const rTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.014, 0.068)), mats.walnutTrim);
  rTop.position.y = 0.135;
  [-0.125, 0.125].forEach((rx) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.009, 0.13, 8)), mats.gold);
    post.position.set(rx, 0.072, 0);
    rackGroup.add(post);
  });
  rackGroup.add(rBase, rTop);

  const tubeGlassGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.015, 0.205, 10));
  const tubeLipGeo = tracker.geo(new THREE.TorusGeometry(0.017, 0.003, 6, 12));
  const tubeCorkGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.012, 0.024, 8));
  const reagentCols = [0x38bdf8, 0x0ea5e9, 0x7dd3fc, 0x2563eb, 0x99f6e4];
  const reagentMats = [];
  for (let i = 0; i < 5; i++) {
    const tx = -0.092 + i * 0.046;
    const liqH = 0.085 + (i % 3) * 0.026;
    const rMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: reagentCols[i],
      emissive: new THREE.Color(reagentCols[i]),
      emissiveIntensity: 0.45,
      roughness: 0.14,
      transparent: true,
      opacity: 0.88,
    }));
    reagentMats.push(rMat);
    const liq = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, liqH, 8)), rMat);
    liq.position.set(tx, 0.022 + liqH * 0.5, 0);
    const glass = new THREE.Mesh(tubeGlassGeo, mats.crystalGlass);
    glass.position.set(tx, 0.12, 0);
    const lip = new THREE.Mesh(tubeLipGeo, mats.silver);
    lip.rotation.x = Math.PI * 0.5;
    lip.position.set(tx, 0.222, 0);
    const cork = new THREE.Mesh(tubeCorkGeo, mats.cork);
    cork.position.set(tx, 0.232, 0);
    rackGroup.add(liq, glass, lip, cork);
  }
  labWing.add(rackGroup);

  // 2 支精工车削玻璃滴管（LatheGeometry 锥尖玻璃管 + 琥珀胶头），置于雪瓷浅碟之上
  const dish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.072, 0.014, 16)), mats.snowMarble);
  dish.position.set(0.03, 0.02, 0.085);
  labWing.add(dish);

  const pipetteGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.005, 0.035),
    new THREE.Vector2(0.010, 0.065),
    new THREE.Vector2(0.010, 0.145),
    new THREE.Vector2(0.014, 0.155),
    new THREE.Vector2(0.008, 0.16),
  ], 10));
  const bulbGeo = tracker.geo(new THREE.SphereGeometry(0.016, 8, 8));
  for (let p = 0; p < 2; p++) {
    const pg = new THREE.Group();
    const shaft = new THREE.Mesh(pipetteGeo, mats.crystalGlass);
    const bulb = new THREE.Mesh(bulbGeo, mats.amberBulb);
    bulb.scale.set(0.95, 1.45, 0.95);
    bulb.position.y = 0.172;
    pg.add(shaft, bulb);
    pg.rotation.z = Math.PI * 0.5;
    pg.rotation.y = p === 0 ? 0.18 : -0.14;
    pg.position.set(0.095, 0.036, 0.065 + p * 0.038);
    labWing.add(pg);
  }
  heroBasinGroup.add(labWing);
  group.add(heroBasinGroup);

  // =========================================================================
  // 2. R5 英雄级核心细致物品景 #2：「安娜导师水系魔导手稿与薄荷红茶实验几」
  //    坐标：(1.82, 0, 2.98)，与水盆仪左右对称呼应且完全脱离行走区，构筑 props / hero 黄金双主景
  // =========================================================================
  const legProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.034, 0.0),
    new THREE.Vector2(0.04, 0.045),
    new THREE.Vector2(0.026, 0.085),
    new THREE.Vector2(0.032, 0.22),
    new THREE.Vector2(0.044, 0.26),
    new THREE.Vector2(0.03, 0.31),
    new THREE.Vector2(0.036, 0.54),
    new THREE.Vector2(0.048, 0.63),
    new THREE.Vector2(0.04, 0.72),
    new THREE.Vector2(0.044, 0.75),
  ];
  const turnedLegGeo = tracker.geo(new THREE.LatheGeometry(legProfile, 12));
  const legRingGeo = tracker.geo(new THREE.TorusGeometry(0.044, 0.006, 6, 14));
  legRingGeo.rotateX(Math.PI * 0.5);
  const apronRosGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.034, 0.02, 8));
  apronRosGeo.rotateX(Math.PI * 0.5);

  function createCarvedStudyTable({ width = 1.56, depth = 0.68, height = 0.80 } = {}) {
    const tg = new THREE.Group();
    const hw = width * 0.5;
    const bevel = 0.014;
    const topThick = 0.042;

    function makeSalonContour(wHalf, dVal) {
      const sh = new THREE.Shape();
      const r = dVal * 0.5;
      const straight = Math.max(0.05, wHalf - r);
      sh.moveTo(-straight, -r);
      sh.lineTo(straight, -r);
      sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
      sh.lineTo(-straight, r);
      sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
      sh.closePath();
      return sh;
    }

    const topMesh = new THREE.Mesh(buildExtrudedPlanGeo(makeSalonContour(hw, depth), topThick, bevel), mats.walnut);
    topMesh.position.y = height - bevel;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;

    const inlayMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeSalonContour(hw - 0.05, depth - 0.05), 0.012, 0.004),
      mats.snowMarble
    );
    inlayMesh.position.y = height - 0.002;
    inlayMesh.receiveShadow = true;

    const apronMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeSalonContour(hw - 0.055, depth - 0.055), 0.105, 0.007),
      mats.walnutTrim
    );
    apronMesh.position.y = height - topThick - bevel - 0.005;

    const shelfMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeSalonContour(hw - 0.15, depth - 0.15), 0.022, 0.005),
      mats.walnutTrim
    );
    shelfMesh.position.y = 0.22;
    tg.add(topMesh, inlayMesh, apronMesh, shelfMesh);

    // 鎏金玫瑰饰钉
    const rHalf = depth * 0.5 - 0.018;
    const apronY = height - topThick - bevel - 0.058;
    [-1, 1].forEach((side) => {
      [-0.36, 0, 0.36].forEach((ox) => {
        const ros = new THREE.Mesh(apronRosGeo, mats.gold);
        ros.position.set(ox, apronY, side * rHalf);
        tg.add(ros);
      });
    });

    // 4 根车削胡桃木桌腿 + 鎏金箍环
    const legTopY = height - topThick - bevel - 0.018;
    const legScaleY = legTopY / 0.75;
    [
      [-hw + 0.32, -depth * 0.31],
      [hw - 0.32, -depth * 0.31],
      [-hw + 0.32, depth * 0.31],
      [hw - 0.32, depth * 0.31],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(turnedLegGeo, mats.walnut);
      leg.position.set(lx, 0, lz);
      leg.scale.set(1, legScaleY, 1);
      leg.castShadow = true;
      const c1 = new THREE.Mesh(legRingGeo, mats.gold);
      c1.position.set(lx, 0.055 * legScaleY, lz);
      const c2 = new THREE.Mesh(legRingGeo, mats.gold);
      c2.position.set(lx, 0.63 * legScaleY, lz);
      tg.add(leg, c1, c2);
    });

    // 桌底精确接触阴影
    tg.add(H.createContactShadowDecal(tracker, {
      w: width + 0.34,
      d: depth + 0.34,
      opacity: 0.46,
      y: 0.008,
    }));

    return { group: tg, surfaceY: height + 0.002 };
  }

  const studyTable = createCarvedStudyTable({ width: 1.58, depth: 0.68, height: 0.80 });
  studyTable.group.position.set(1.82, 0, 2.98);
  studyTable.group.rotation.y = -0.18;

  // 左侧：安娜·贝尔导师水系魔导手稿与翻开流体图谱（H.createDetailedBookstack）
  const annaBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.6,
    seed: 14,
    withShadow: true,
  });
  annaBooks.position.set(-0.34, studyTable.surfaceY, 0.02);
  studyTable.group.add(annaBooks);

  // 右侧：课间雪瓷薄荷红茶具与三层点心架（H.createTeaServiceSet）
  const mintTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.56,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xdce7f5,
    accentBlue: 0x1658eb,
  });
  mintTeaSet.position.set(0.36, studyTable.surfaceY, 0.03);
  studyTable.group.add(mintTeaSet);

  // 桌角后沿：青花雪瓷薄荷试液瓶（LatheGeometry + 接触阴影）
  const flaskGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.056, 0),
    new THREE.Vector2(0.052, 0.018),
    new THREE.Vector2(0.072, 0.085),
    new THREE.Vector2(0.064, 0.145),
    new THREE.Vector2(0.028, 0.185),
    new THREE.Vector2(0.036, 0.215),
    new THREE.Vector2(0.026, 0.222),
  ], 20));
  const flaskGroup = new THREE.Group();
  flaskGroup.position.set(0.02, studyTable.surfaceY, -0.2);
  flaskGroup.add(new THREE.Mesh(flaskGeo, mats.porcelainFlask));
  const flaskStop = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.026, 0)), mats.waterOrb);
  flaskStop.position.y = 0.242;
  flaskGroup.add(flaskStop, H.createContactShadowDecal(tracker, { w: 0.16, d: 0.16, opacity: 0.34, y: 0.004 }));
  studyTable.group.add(flaskGroup);

  // 下层搁板：备用参考典籍叠放
  const shelfBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: false,
    leaning: 0,
    scale: 0.52,
    seed: 29,
    withShadow: true,
  });
  shelfBooks.position.set(-0.18, 0.232, 0.0);
  studyTable.group.add(shelfBooks);

  // 翻阅手稿交互触发的暖金柔光精灵
  const manuscriptGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffe49e,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const manuscriptGlow = new THREE.Sprite(manuscriptGlowMat);
  manuscriptGlow.position.set(-0.22, studyTable.surfaceY + 0.34, 0.06);
  manuscriptGlow.scale.set(1.25, 1.05, 1);
  studyTable.group.add(manuscriptGlow);

  group.add(studyTable.group);
  updaters.push((dt, elapsed) => {
    annaBooks.update(elapsed);
    mintTeaSet.update(elapsed);
  });

  // =========================================================================
  // 3. R5 描金框水系先贤/潮汐图谱油画（H.createOrnateFramePainting）
  //    ① 左前展示角地面雕花胡桃木画架（-7.15, 0, -2.58，略微外移斜置 26°，不再紧堵第一排阶梯护栏）
  //    ②–③ 后墙双窗间空石壁（x = -10.8, +10.8, y = 5.05, z = -10.56）对称挂画
  //    所有画作 withPointLight: false（保持总新增 PointLight <= 2，顶灯条仍带自发光与暖光晕）
  // =========================================================================
  const hydroEasel = new THREE.Group();
  hydroEasel.position.set(-7.15, 0, -2.58);
  hydroEasel.rotation.y = 0.46;

  hydroEasel.add(H.createContactShadowDecal(tracker, {
    w: 1.54,
    d: 1.36,
    opacity: 0.45,
    y: 0.008,
  }));

  const easelFrame = new THREE.Group();
  easelFrame.rotation.x = -0.1;
  [-0.4, 0.4].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 2.42, 0.065)), mats.walnut);
    leg.position.set(lx * 0.72, 1.21, 0);
    leg.rotation.z = lx > 0 ? 0.14 : -0.14;
    leg.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.038, 0.08, 8)), mats.gold);
    cap.position.set(lx * 1.04, 0.04, 0.01);
    easelFrame.add(leg, cap);
  });
  const eBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.9, 0.056, 0.052)), mats.walnutTrim);
  eBar.position.set(0, 0.42, 0);
  const eCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.1, 0.072)), mats.walnutTrim);
  eCrown.position.set(0, 2.46, 0);
  const eFin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.072, 0)), mats.gold);
  eFin.scale.set(0.85, 1.38, 0.85);
  eFin.position.set(0, 2.6, 0);

  const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.34, 0.072, 0.17)), mats.walnut);
  ledge.position.set(0, 0.94, 0.072);
  const ledgePad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.018, 0.11)), mats.velvetBlue);
  ledgePad.position.set(0, 0.985, 0.072);
  const easelPlaque = buildEaselWaterPlaque('潮汐谐振图谱', 'TIDAL HARMONICS · ST. ASRA', 0.78, 0.39);
  easelPlaque.name = 'water_class_easel_heraldic_plaque';
  easelPlaque.position.set(0, 0.72, 0.088);
  easelFrame.add(eBar, eCrown, eFin, ledge, ledgePad, easelPlaque);

  // 后支腿：精确铰接于画框背部 (0, 2.24, -0.28) 并向后下方 (-z) 伸展至 (0, 0.02, -0.92)，彻底远离油画正面零穿刺
  const backHinge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.08, 0.08)), mats.gold);
  backHinge.position.set(0, 2.24, -0.27);
  const backLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 2.31, 0.06)), mats.walnut);
  backLeg.position.set(0, 1.13, -0.60);
  backLeg.rotation.x = 0.281;
  backLeg.castShadow = true;
  const backFootCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.08, 8)), mats.gold);
  backFootCap.position.set(0, 0.04, -0.91);
  const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.042, 0.72)), mats.walnutTrim);
  brace.position.set(0, 0.52, -0.41);
  hydroEasel.add(backHinge, backLeg, backFootCap, brace);

  const easelPainting = H.createOrnateFramePainting(tracker, {
    width: 1.22,
    height: 1.48,
    frameWidth: 0.11,
    subject: 'seascape',
    seed: 12,
    frameColor: 0xe6c87a,
    withLightBar: false,
    withPointLight: false,
  });
  easelPainting.position.set(0, 1.74, 0.06);
  easelFrame.add(easelPainting);
  hydroEasel.add(easelFrame);
  group.add(hydroEasel);

  const allPaintings = [easelPainting];
  const paintingLampMats = [];
  // 后墙双幅油画精确居于双窗间无柱完整石壁画龛（±10.8 柱已移除，宽度严控 1.04m 零撞窗框，z=-10.56 贴墙）
  const wallPaintingDefs = [
    { x: -10.8, y: 5.05, z: -10.56, w: 1.04, h: 1.52, subject: 'seascape', seed: 18 },
    { x: 10.8, y: 5.05, z: -10.56, w: 1.04, h: 1.52, subject: 'starry', seed: 27 },
  ];
  for (let i = 0; i < wallPaintingDefs.length; i++) {
    const wp = wallPaintingDefs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: wp.w,
      height: wp.h,
      frameWidth: 0.085,
      subject: wp.subject,
      seed: wp.seed,
      frameColor: 0xe2be68,
      withLightBar: true,
      withPointLight: false,
    });
    p.traverse((ch) => {
      if (ch && ch.isMesh && ch.material && typeof ch.material.emissiveIntensity === 'number' && ch.material.emissiveIntensity > 1.35) {
        ch.material.emissiveIntensity = 1.05;
        paintingLampMats.push(ch.material);
      }
    });
    p.position.set(wp.x, wp.y, wp.z);
    group.add(p);
    allPaintings.push(p);
  }

  // =========================================================================
  // 4. R5 纤细雪瓷香槟金室内水晶三枝落地烛台（彻底替代户外黑色路灯柱）
  //    严密避让西翼画架 (-6.35, -2.85) 与星穹图书馆拱门 (7.4, -2.0)，总新增 PointLight <= 2
  // =========================================================================
  const candelabraBaseShape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = Math.cos(a) * 0.22;
    const py = Math.sin(a) * 0.22;
    if (i === 0) candelabraBaseShape.moveTo(px, py);
    else candelabraBaseShape.lineTo(px, py);
  }
  candelabraBaseShape.closePath();
  const candPlinthGeo = buildExtrudedPlanGeo(candelabraBaseShape, 0.065, 0.012);
  const candStemGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.06),
    new THREE.Vector2(0.145, 0.06),
    new THREE.Vector2(0.115, 0.14),
    new THREE.Vector2(0.056, 0.24),
    new THREE.Vector2(0.044, 0.62),
    new THREE.Vector2(0.068, 0.70),
    new THREE.Vector2(0.040, 0.78),
    new THREE.Vector2(0.036, 1.24),
    new THREE.Vector2(0.062, 1.34),
    new THREE.Vector2(0.092, 1.44),
    new THREE.Vector2(0.002, 1.45),
  ], 20));
  const candCollarGeo = tracker.geo(new THREE.TorusGeometry(0.070, 0.009, 6, 20));
  candCollarGeo.rotateX(Math.PI * 0.5);
  const candArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.03, 1.36, 0),
    new THREE.Vector3(0.14, 1.32, 0),
    new THREE.Vector3(0.22, 1.42, 0),
    new THREE.Vector3(0.22, 1.50, 0),
  ]);
  const candArmGeo = tracker.geo(new THREE.TubeGeometry(candArmCurve, 14, 0.011, 8, false));
  const candBobecheGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.024, 0.026, 12));
  const candShadeGeo = tracker.geo(new THREE.CylinderGeometry(0.064, 0.046, 0.19, 8, 1, true));
  const candWaxGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.11, 8));
  const candFlameGeo = tracker.geo(new THREE.OctahedronGeometry(0.018, 0));
  const candFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.052, 0));
  const candWaxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef5df, roughness: 0.54 }));
  const candShadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf2faff,
    emissive: new THREE.Color(0xffe6b0),
    emissiveIntensity: 0.26,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));

  function createIndoorCrystalCandelabra({ heightScale = 1.0, withLight = false, phase = 0 }) {
    const cg = new THREE.Group();
    const plinth = new THREE.Mesh(candPlinthGeo, mats.snowMarble);
    plinth.position.y = 0.072;
    plinth.castShadow = true;
    const stem = new THREE.Mesh(candStemGeo, mats.snowMarble);
    stem.castShadow = true;
    const lapisNode = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.062, 0.065, 16)), mats.lapis);
    lapisNode.position.y = 0.70;
    const c1 = new THREE.Mesh(candCollarGeo, mats.gold);
    c1.position.y = 0.74;
    const c2 = new THREE.Mesh(candCollarGeo, mats.gold);
    c2.position.y = 1.38;
    const topCrown = new THREE.Mesh(candFinialGeo, mats.waterOrb);
    topCrown.scale.set(0.75, 1.55, 0.75);
    topCrown.position.y = 1.56;
    cg.add(plinth, stem, lapisNode, c1, c2, topCrown);

    const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff5d4 }));
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffe4a8,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));

    const flames = [];
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.4;
      const br = new THREE.Group();
      br.rotation.y = a;
      const arm = new THREE.Mesh(candArmGeo, mats.gold);
      const bob = new THREE.Mesh(candBobecheGeo, mats.gold);
      bob.position.set(0.22, 1.50, 0);
      const wax = new THREE.Mesh(candWaxGeo, candWaxMat);
      wax.position.set(0.22, 1.565, 0);
      const fl = new THREE.Mesh(candFlameGeo, flameMat);
      fl.scale.set(0.65, 1.65, 0.65);
      fl.position.set(0.22, 1.64, 0);
      const shade = new THREE.Mesh(candShadeGeo, candShadeMat);
      shade.position.set(0.22, 1.60, 0);
      const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.063, 0.005, 6, 16)), mats.gold);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.set(0.22, 1.695, 0);
      br.add(arm, bob, wax, fl, shade, rim);
      cg.add(br);
      flames.push(fl);
    }

    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 1.62, 0);
    halo.scale.set(1.15, 1.05, 1);
    cg.add(halo);

    let pt = null;
    if (withLight) {
      pt = new THREE.PointLight(0xffe2a8, 1.1, 6.8, 1.7);
      pt.position.set(0, 1.68, 0);
      cg.add(pt);
    }

    if (heightScale !== 1.0) cg.scale.setScalar(heightScale);
    cg.add(H.createContactShadowDecal(tracker, { w: 0.66, d: 0.66, opacity: 0.40, y: 0.008 }));

    return {
      group: cg,
      update(t, env) {
        const lv = 0.58 + (env.duskFactor || 0) * 0.42 + (env.nightFactor || 0) * 0.62;
        const flick = 0.94 + 0.06 * Math.sin(t * 7.2 + phase);
        haloMat.opacity = Math.min(0.54, 0.28 * lv * flick);
        for (let f = 0; f < flames.length; f++) {
          flames[f].scale.y = 1.55 + 0.22 * Math.sin(t * 9.5 + phase + f * 1.9);
        }
        if (pt) pt.intensity = 1.05 * lv * flick;
      },
    };
  }

  const candelabraSpecs = [
    { x: -13.6, z: 3.12, scale: 0.96, withLight: false },
    { x: -4.55, z: 3.12, scale: 1.02, withLight: !isSoftware },
    { x: 4.55, z: 3.12, scale: 1.02, withLight: !isSoftware },
    { x: 13.6, z: 3.12, scale: 0.96, withLight: false },
  ];
  const indoorCandelabras = [];
  for (let i = 0; i < candelabraSpecs.length; i++) {
    const cs = candelabraSpecs[i];
    const cand = createIndoorCrystalCandelabra({
      heightScale: cs.scale,
      withLight: cs.withLight,
      phase: i * 1.35,
    });
    cand.group.position.set(cs.x, 0, cs.z);
    group.add(cand.group);
    indoorCandelabras.push(cand);
  }

  // =========================================================================
  // 5. R6 次级微细节与生活烟火气：冬日雪瓷霜叶花盆（严守冬日雪瓷配色，清除窗台杂草与地坪杂物）
  // =========================================================================
  const planterUrnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.16, 0.045),
    new THREE.Vector2(0.11, 0.11),
    new THREE.Vector2(0.21, 0.24),
    new THREE.Vector2(0.24, 0.38),
    new THREE.Vector2(0.21, 0.44),
    new THREE.Vector2(0.25, 0.47),
    new THREE.Vector2(0.21, 0.48),
  ], 18));
  const urnRimGeo = tracker.geo(new THREE.TorusGeometry(0.242, 0.011, 6, 22));
  urnRimGeo.rotateX(Math.PI * 0.5);

  const urnSoilGeo = tracker.geo(new THREE.SphereGeometry(0.205, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5));
  const urnSoilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2c20,
    roughness: 0.92,
    metalness: 0.02,
  }));

  const foliageHandles = [];
  const planterSpecs = [
    { x: -11.6, z: 3.16, style: 'frostBloom', color: 0xdff4ff, seed: 101 },
    { x: 11.6, z: 3.16, style: 'frostBloom', color: 0xdff4ff, seed: 113 },
    { x: -6.95, z: 3.16, style: 'ivy', color: 0xcbe8e0, seed: 127 },
    { x: 6.95, z: 3.16, style: 'ivy', color: 0xcbe8e0, seed: 139 },
    { x: -14.2, z: -3.15, style: 'frostBloom', color: 0xe4f5ff, seed: 151 },
  ];
  for (let i = 0; i < planterSpecs.length; i++) {
    const ps = planterSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(ps.x, 0, ps.z);

    const urn = new THREE.Mesh(planterUrnGeo, mats.snowMarble);
    urn.castShadow = true;
    const uRim = new THREE.Mesh(urnRimGeo, mats.gold);
    uRim.position.y = 0.468;
    const uBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.235, 0.012, 6, 22)), mats.lapis);
    uBand.rotation.x = Math.PI * 0.5;
    uBand.position.y = 0.34;
    const uSoil = new THREE.Mesh(urnSoilGeo, urnSoilMat);
    uSoil.scale.set(1, 0.36, 1);
    uSoil.position.y = 0.415;
    const foliage = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: ps.style,
      width: 0.78,
      height: 0.72,
      depth: 0.78,
      layers: isSoftware ? 4 : 6,
      color: ps.color,
      swayAmp: 0.022,
      withShadow: false,
      seed: ps.seed,
    });
    foliage.position.y = 0.44;
    pg.add(
      urn,
      uRim,
      uBand,
      uSoil,
      foliage,
      H.createContactShadowDecal(tracker, { w: 0.78, d: 0.78, opacity: 0.42, y: 0.008 })
    );
    group.add(pg);
    foliageHandles.push({ handle: foliage, phase: i * 1.1 });
  }

  // =========================================================================
  // 6. R7 前中景极轻柔圆形水珠光尘（H.createSunbeamDustMotes，零六角星芒）
  // =========================================================================
  const dustMotes = [];
  const moteSpecs = [
    { x: -2.05, y: 1.88, z: 2.70, w: 2.2, h: 2.4, d: 1.8, count: isSoftware ? 20 : 30, seed: 501 },
    { x: 1.65, y: 1.95, z: 1.95, w: 2.8, h: 2.6, d: 2.2, count: isSoftware ? 22 : 34, seed: 607 },
  ];
  for (let i = 0; i < moteSpecs.length; i++) {
    const ms = moteSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: ms.count,
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: [0x7dd3fc, 0xbae6fd, 0xf7e3b2, 0x93c5fd],
      size: 14,
      opacity: 0.34,
      speed: 0.20,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    dustMotes.push(dm);
  }

  // =========================================================================
  // 7. R8 新增 2 处原著感 [E] 微交互（带 H.createFloorMarker，间距 >= 2.08m）
  // =========================================================================
  const state = {
    basinIdx: 0,
    basinPulse: 0,
    manuscriptIdx: 0,
    manuscriptPulse: 0,
  };

  const interactDefs = [
    {
      id: 'hydro_basin_astrolabe',
      label: '端详实验水晶水盆与折射水球仪',
      prompt: '按 [E] 端详实验水晶水盆与折射水球仪',
      x: -2.15,
      z: 1.65,
      radius: 1.65,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = HYDRO_BASIN_NOTES[state.basinIdx % HYDRO_BASIN_NOTES.length];
        state.basinIdx++;
        state.basinPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('water');
          api.playSfx('crystal');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.6, x: -2.05, y: 1.42, z: 2.98 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
    {
      id: 'anna_water_manuscript',
      label: '翻阅安娜导师的水系魔导手稿',
      prompt: '按 [E] 翻阅安娜导师的水系魔导手稿',
      x: 2.05,
      z: 1.65,
      radius: 1.65,
      markerColor: 0xe8c468,
      onInteract(api) {
        const msg = ANNA_MANUSCRIPT_NOTES[state.manuscriptIdx % ANNA_MANUSCRIPT_NOTES.length];
        state.manuscriptIdx++;
        state.manuscriptPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffe49e, intensity: 4.0, x: 1.82, y: 1.25, z: 2.98 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
  ];

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.56,
      isPortal: false,
      opacity: 0,
    });
    mk.group.position.set(d.x, 0, d.z);
    mk.group.visible = false;
    let ringMesh = null;
    mk.group.traverse((child) => {
      if (!child || !child.isMesh) return;
      child.visible = false;
      if (child.material && child.material.uniforms && child.material.uniforms.uOpacity) {
        ringMesh = child;
        child.material.uniforms.uOpacity.value = 0;
      }
    });
    group.add(mk.group);
    interactMarkers.push({ mk, x: d.x, z: d.z, ringMesh, maxOp: 0 });
    return {
      id: d.id,
      label: d.label,
      prompt: d.prompt,
      x: d.x,
      z: d.z,
      radius: d.radius,
      onInteract: d.onInteract,
    };
  });

  // =========================================================================
  // 8. 帧更新：零 GC 预分配室内环境对象，驱动星环公转、水盆涟漪、室内烛台与近距微交互反馈
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.7,
    duskFactor: 0.34,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.18,
  };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const t = typeof elapsed === 'number' ? elapsed : 0;
    const e = env || indoorEnv;

    indoorEnv.sunFactor = e.sunFactor !== undefined ? e.sunFactor : 0.7;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.34);
    indoorEnv.nightFactor = e.nightFactor || 0;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = e.windStrength !== undefined ? e.windStrength : 0.18;

    // 8a. 英雄水晶水盆与悬空折射水球仪：动态水面微涟漪 + 交互脉冲衰减 + 三环逆转
    let basinSurge = 0;
    if (state.basinPulse > 0.001) {
      state.basinPulse = Math.max(0, state.basinPulse - safeDt * 0.62);
      basinSurge = Math.sin(state.basinPulse * Math.PI);
    }
    const spinBoost = 1.0 + basinSurge * 2.4;
    astrolabeRig.position.y = 1.38 + Math.sin(t * 2.05) * 0.036 + basinSurge * 0.08;
    astroOrb.rotation.y = t * 0.85 * spinBoost;
    astroOrb.scale.setScalar(1.0 + Math.sin(t * 3.1) * 0.045 + basinSurge * 0.14);
    astroCore.rotation.y = -t * 1.4;
    astroCore.rotation.x = t * 0.9;

    astroRingOuter.rotation.y = t * 0.55 * spinBoost;
    astroRingOuter.rotation.x = Math.sin(t * 0.7) * 0.22;
    astroRingMid.rotation.z = -t * 0.95 * spinBoost;
    astroRingMid.rotation.y = t * 0.42;
    astroRingInner.rotation.x = t * 1.25 * spinBoost;
    astroRingInner.rotation.z = Math.cos(t * 0.85) * 0.35;

    for (let i = 0; i < microBeads.length; i++) {
      const mb = microBeads[i];
      const a = mb.ang + t * mb.spd * (1.0 + basinSurge * 1.6);
      const r = mb.rad + basinSurge * 0.075;
      mb.mesh.position.set(
        Math.cos(a) * r,
        mb.elev + Math.sin(t * 2.4 + mb.ang * 2.0) * 0.032,
        Math.sin(a) * r
      );
      mb.mesh.scale.setScalar(0.88 + 0.18 * Math.sin(t * 3.4 + i) + basinSurge * 0.28);
    }

    mats.waterOrb.emissiveIntensity = Math.min(1.32, 0.52 + indoorEnv.nightFactor * 0.26 + basinSurge * 0.52);
    mats.basinWater.uniforms.uTime.value = t;
    mats.basinWater.uniforms.uSurge.value = basinSurge;
    mats.basinWater.uniforms.uNight.value = indoorEnv.nightFactor;
    astroHaloMat.opacity = 0.36 + indoorEnv.nightFactor * 0.2 + basinSurge * 0.4;
    const haloSc = 0.88 + Math.sin(t * 2.2) * 0.08 + basinSurge * 0.42;
    astroHalo.scale.set(haloSc, haloSc, 1);

    for (let i = 0; i < reagentMats.length; i++) {
      reagentMats[i].emissiveIntensity = Math.min(1.25, 0.42 + Math.sin(t * 2.6 + i * 1.2) * 0.1 + basinSurge * 0.65);
    }

    // 8b. 翻阅手稿暖金柔光脉冲衰减
    if (state.manuscriptPulse > 0.001) {
      state.manuscriptPulse = Math.max(0, state.manuscriptPulse - safeDt * 0.72);
      const p = Math.sin(state.manuscriptPulse * Math.PI);
      manuscriptGlowMat.opacity = p * 0.5;
      const sc = 1.15 + (1.0 - state.manuscriptPulse) * 0.42;
      manuscriptGlow.scale.set(sc, sc * 0.85, 1);
    } else if (manuscriptGlowMat.opacity > 0) {
      manuscriptGlowMat.opacity = 0;
    }

    // 8c. 画框顶灯、室内水晶烛台、叶簇微摆、光尘、近距渐显微交互星环
    for (let i = 0; i < allPaintings.length; i++) {
      allPaintings[i].update(t + i * 0.5, indoorEnv);
    }
    for (let i = 0; i < paintingLampMats.length; i++) {
      paintingLampMats[i].emissiveIntensity = Math.min(1.28, paintingLampMats[i].emissiveIntensity * 0.45);
    }
    for (let i = 0; i < indoorCandelabras.length; i++) {
      indoorCandelabras[i].update(t, indoorEnv);
    }
    for (let i = 0; i < foliageHandles.length; i++) {
      const fh = foliageHandles[i];
      fh.handle.update(t + fh.phase, indoorEnv);
    }
    for (let i = 0; i < dustMotes.length; i++) {
      dustMotes[i].update(safeDt, t, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, t, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      if (im.mk && im.mk.group) im.mk.group.visible = false;
      if (im.ringMesh) {
        im.ringMesh.material.uniforms.uOpacity.value = 0;
        im.ringMesh.visible = false;
      }
    }
  }

  function dispose() {
    updaters.length = 0;
    foliageHandles.length = 0;
    dustMotes.length = 0;
    indoorCandelabras.length = 0;
    allPaintings.length = 0;
    paintingLampMats.length = 0;
    interactMarkers.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
