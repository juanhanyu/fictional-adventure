/**
 * js/world3d/layers/study/props.js
 * 三层精修 · 英雄级细致物品景、书香烟火与原著微交互层（R4 + R5 + R6 + R7 + R8）
 * 场景：公爵府 · 三千册图书室（study）
 *
 * 契约：
 * - 零外部模块引入语句；仅导出 enhanceProps(THREE, ctx, built)
 * - 全三层合计新增 PointLight <= 2（isSoftware 下严格为 0）
 * - 每件落地摆件与桌面器物均配备 H.createContactShadowDecal 接触阴影
 * - 全部新建几何体 / 材质 / 贴图由 H.createTracker() 托管并于 dispose() 彻底释放
 * - 严禁遮挡 walkBounds 通行廊道、3 处出口传送门与既有 5 处微交互
 */

const ASTRAL_MANUSCRIPT_NOTES = [
  '摊开羊皮星图手稿，空白处密密麻麻写着前些日子推演的水冰魔力回路——把元素视作流动的细丝而非蛮力倾泻，施法时的滞涩感果然轻了不少。',
  '指尖轻拨案头的微缩黄铜天文仪，北境冬季星位与圣阿斯拉王都的经纬在铜环间缓缓错位。过几年便要去那座学院念书了，在那之前，先把基础理论悄悄补扎实吧。',
  '星图夹页里压着一片风干的雪松针叶，纸角批着一行工整小字：“等掌握足够自保的冰系魔法，就能安心在暖烘烘的屋子里看书偷懒了。”',
];

const HEARTH_TEA_POETRY_NOTES = [
  '壁炉柴火噼啪作响，雪瓷茶壶里的蜜桃红茶还冒着细白热气。比起贵族茶会上的客套寒暄，果然还是捧着旧诗集赖在炉火边发呆最令人舒心。',
  '翻开书脊微微泛软的北境旧诗集，铜书签停在一首写冬日炉烟与雪原归灯的短诗上。转生到这个世界之后，能拥有这样安静温暖的午后，就已经很奢侈了呢。',
  '三层瓷盘里的奶油马卡龙只剩最后两枚，空气里混着红茶香、旧羊皮纸味与松木炭火的暖意。若以后的日子也能一直像这间图书室一样安稳悠闲，那就再好不过了。',
];

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'study_layer_props';

  const updaters = [];
  const restorers = [];

  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => {
      mesh.visible = prevVisible;
    });
  }

  // ===========================================================================
  // 0. 可逆替换原场景粗糙低模占位物（仅视觉网格，绝不动交互/出口/光源，dispose 100% 复原）
  //    ① 西侧石壁炉硬边圆锥火焰 -> 柔和多层 GLSL 流动有机炉火与炭火余晖
  //    ② 4 盆落地绿植低模多面体球块 -> 多层绘本感茂密室内绿植叶簇（H.createLayeredFoliageCluster）
  // ===========================================================================
  const plantAnchors = [
    { x: -15.3, z: -3.5, scale: 1.15, seed: 401 },
    { x: -9.9, z: -3.75, scale: 0.95, seed: 419 },
    { x: 9.9, z: -3.75, scale: 0.95, seed: 433 },
    { x: 15.2, z: -3.5, scale: 1.15, seed: 449 },
  ];
  let replacedCones = 0;
  let replacedPlantBlobs = 0;

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      obj.getWorldPosition(tmpW);

      // ① 识别壁炉硬边圆锥火焰（x≈-11.55, z≈-4.74, y∈[0.1,1.1]）
      if (
        gType === 'ConeGeometry' &&
        Math.abs(tmpW.x - (-11.55)) < 0.7 &&
        Math.abs(tmpW.z - (-4.75)) < 0.65 &&
        tmpW.y > 0.1 && tmpW.y < 1.15
      ) {
        hideTemporarily(obj);
        replacedCones++;
        return;
      }

      // ② 识别 4 盆落地绿植的平直着色二十面体球块（精准匹配坐标，绝不误伤天球仪地球核）
      if (gType === 'IcosahedronGeometry' && tmpW.y > 1.0 && tmpW.y < 2.95 && tmpW.z < -3.0) {
        for (let p = 0; p < plantAnchors.length; p++) {
          const pa = plantAnchors[p];
          if (Math.hypot(tmpW.x - pa.x, tmpW.z - pa.z) < 0.85) {
            hideTemporarily(obj);
            replacedPlantBlobs++;
            break;
          }
        }
      }
    });
  }

  // ① 柔和多层流动 GLSL 炉火火焰（零硬边圆锥感，含跃动火舌、炽金内核与暖红灰烬底光）
  let organicFlameMat = null;
  if (replacedCones > 0) {
    organicFlameMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 1.0 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float sway = sin(uTime * 5.2 + uv.y * 6.5 + position.x * 4.0) * 0.065 * uv.y;
          p.x += sway;
          p.z += cos(uTime * 4.4 + uv.y * 5.0) * 0.035 * uv.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uIntensity;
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
          vec2 uv = vUv;
          float n1 = noise(vec2(uv.x * 4.2, uv.y * 3.8 - uTime * 3.4));
          float n2 = noise(vec2(uv.x * 8.5 + 2.3, uv.y * 7.2 - uTime * 5.6));
          float turb = n1 * 0.65 + n2 * 0.35;

          float cx = abs(uv.x - 0.5) * 2.0;
          float taper = mix(0.88, 0.06, pow(uv.y, 0.85));
          float shape = smoothstep(taper + 0.14, max(0.0, taper - 0.22), cx + (turb - 0.5) * 0.42 * (0.35 + uv.y));
          float vFade = smoothstep(0.0, 0.18, uv.y) * smoothstep(1.0, 0.32, uv.y);
          float alpha = shape * vFade * (0.72 + 0.28 * turb);
          if (alpha < 0.02) discard;

          vec3 colOuter = vec3(0.95, 0.28, 0.05);
          vec3 colMid = vec3(1.0, 0.62, 0.14);
          vec3 colCore = vec3(1.0, 0.94, 0.68);
          float coreMask = smoothstep(0.62, 0.08, cx) * smoothstep(0.75, 0.1, uv.y);
          vec3 col = mix(colOuter, colMid, smoothstep(0.15, 0.72, alpha));
          col = mix(col, colCore, coreMask * 0.78);
          gl_FragColor = vec4(col * (0.95 + 0.25 * uIntensity), alpha * 0.86);
        }
      `,
    }));

    const flameGroup = new THREE.Group();
    flameGroup.position.set(-11.55, 0.26, -4.72);
    const flameGeo = tracker.geo(new THREE.PlaneGeometry(0.96, 1.08, 6, 10));
    flameGeo.translate(0, 0.48, 0);
    const flameAngles = [0.0, 0.48, -0.48];
    for (let f = 0; f < flameAngles.length; f++) {
      const fm = new THREE.Mesh(flameGeo, organicFlameMat);
      fm.rotation.y = flameAngles[f];
      fm.position.set((f - 1) * 0.14, 0, f === 0 ? 0.04 : -0.02);
      fm.scale.set(f === 0 ? 1.0 : 0.78, f === 0 ? 1.04 : 0.86, 1);
      flameGroup.add(fm);
    }
    group.add(flameGroup);
  }

  // ② 4 盆落地绿植替换冠层（绘本感深翠绿与银灰叶簇，协调胡桃木与雪瓷调性）
  const replacedPlantCanopies = [];
  if (replacedPlantBlobs > 0) {
    for (let i = 0; i < plantAnchors.length; i++) {
      const pa = plantAnchors[i];
      const canopy = H.createLayeredFoliageCluster(tracker, {
        variant: 'canopy',
        style: 'oak',
        width: 1.42 * pa.scale,
        height: 1.24 * pa.scale,
        depth: 1.26 * pa.scale,
        layers: 9,
        color: 0xd0e8dd,
        swayAmp: 0.018,
        withShadow: false,
        seed: pa.seed,
      });
      canopy.position.set(pa.x, 1.72 * pa.scale, pa.z);
      group.add(canopy);
      replacedPlantCanopies.push({ handle: canopy, phase: i * 1.4 });
    }
  }

  // ===========================================================================
  // 程序化高精 Canvas 贴图工坊（严格 DOM 防护，支持 Node 无 DOM 冒烟测试）
  // ===========================================================================
  function makeAstralScrollTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 320;
    const g = c.getContext('2d');
    if (!g) return null;

    // 温暖羊皮纸底色与做旧卷边暗影
    const bg = g.createLinearGradient(0, 0, 512, 320);
    bg.addColorStop(0.0, '#efe1c2');
    bg.addColorStop(0.5, '#f8efda');
    bg.addColorStop(1.0, '#ead7b2');
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 320);

    // 皇家蓝与暗金双框线
    g.strokeStyle = '#1b3f8c';
    g.lineWidth = 4;
    g.strokeRect(16, 16, 480, 288);
    g.strokeStyle = '#b98932';
    g.lineWidth = 1.6;
    g.strokeRect(24, 24, 464, 272);

    // 左侧：手绘北境星盘与冰晶魔力回路圆图
    const cx = 152;
    const cy = 160;
    g.strokeStyle = '#1d4ed8';
    g.lineWidth = 2.2;
    g.beginPath(); g.arc(cx, cy, 94, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(cx, cy, 74, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#b98932';
    g.lineWidth = 1.5;
    g.beginPath(); g.arc(cx, cy, 46, 0, Math.PI * 2); g.stroke();

    // 黄道星线与节点
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.strokeStyle = i % 2 === 0 ? 'rgba(29,78,216,0.55)' : 'rgba(185,137,50,0.45)';
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
      g.lineTo(cx + Math.cos(a) * 94, cy + Math.sin(a) * 94);
      g.stroke();
    }
    const stars = [
      [cx - 42, cy - 28], [cx - 8, cy - 48], [cx + 26, cy - 22],
      [cx + 46, cy + 16], [cx + 8, cy + 44], [cx - 34, cy + 28],
    ];
    g.strokeStyle = '#0284c7';
    g.lineWidth = 2.0;
    g.beginPath();
    for (let i = 0; i < stars.length; i++) {
      if (i === 0) g.moveTo(stars[i][0], stars[i][1]);
      else g.lineTo(stars[i][0], stars[i][1]);
    }
    g.closePath();
    g.stroke();
    g.fillStyle = '#0ea5e9';
    for (let i = 0; i < stars.length; i++) {
      g.beginPath();
      g.arc(stars[i][0], stars[i][1], 4.2, 0, Math.PI * 2);
      g.fill();
    }

    // 右侧：细腻手写魔导笔记与冰晶批注图样
    g.fillStyle = '#1e3a6d';
    g.fillRect(284, 52, 168, 6);
    g.fillStyle = '#334155';
    for (let r = 0; r < 11; r++) {
      const y = 76 + r * 18;
      const len = 172 - ((r * 29) % 48);
      g.fillRect(284, y, len, 3.2);
    }
    // 绯红小火漆记号
    g.fillStyle = '#9b1c2c';
    g.beginPath();
    g.arc(442, 258, 12, 0, Math.PI * 2);
    g.fill();

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeGrimoireSpreadTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 360;
    const g = c.getContext('2d');
    if (!g) return null;

    g.fillStyle = '#f6ecd7';
    g.fillRect(0, 0, 512, 360);

    // 书脊中缝渐变阴影
    const gutter = g.createLinearGradient(236, 0, 276, 0);
    gutter.addColorStop(0, 'rgba(60,36,18,0)');
    gutter.addColorStop(0.5, 'rgba(60,36,18,0.28)');
    gutter.addColorStop(1, 'rgba(60,36,18,0)');
    g.fillStyle = gutter;
    g.fillRect(236, 0, 40, 360);

    // 左右页烫金边框
    g.strokeStyle = '#c5983d';
    g.lineWidth = 3;
    g.strokeRect(20, 20, 218, 320);
    g.strokeRect(274, 20, 218, 320);

    // 左页：冰系六芒霜花插图
    const lcx = 129;
    const lcy = 150;
    g.strokeStyle = '#1658eb';
    g.lineWidth = 2.6;
    g.beginPath(); g.arc(lcx, lcy, 62, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.beginPath();
      g.moveTo(lcx, lcy);
      g.lineTo(lcx + Math.cos(a) * 56, lcy + Math.sin(a) * 56);
      g.stroke();
    }
    g.fillStyle = '#1e3a8a';
    g.font = 'bold 18px Georgia, "Microsoft YaHei", serif';
    g.textAlign = 'center';
    g.fillText('北境冰系魔导史', lcx, 266);

    // 右页：典籍章句排版
    g.fillStyle = '#7c2d12';
    g.fillRect(298, 46, 36, 36);
    g.fillStyle = '#2c221a';
    for (let r = 0; r < 12; r++) {
      const startX = r < 2 ? 344 : 298;
      const maxW = r < 2 ? 124 : 170;
      const w = maxW - ((r * 19) % 34);
      g.fillRect(startX, 52 + r * 21, w, 4);
    }

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makePorcelainPlanterTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 192;
    const g = c.getContext('2d');
    if (!g) return null;

    const bg = g.createLinearGradient(0, 0, 0, 192);
    bg.addColorStop(0, '#f8fbff');
    bg.addColorStop(0.7, '#e8f1fb');
    bg.addColorStop(1, '#d7e4f5');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 192);

    g.fillStyle = '#1658eb';
    g.fillRect(0, 12, 256, 9);
    g.fillRect(0, 168, 256, 8);
    g.strokeStyle = '#1e4fc2';
    g.lineWidth = 2.2;
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      g.beginPath();
      g.arc(cx, 96, 20, 0, Math.PI * 2);
      g.stroke();
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2;
        g.beginPath();
        g.moveTo(cx, 96);
        g.lineTo(cx + Math.cos(a) * 16, 96 + Math.sin(a) * 16);
        g.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // ===========================================================================
  // 共享精工材质库（仅使用合法 worldTex PBR 键，全部纳入 tracker）
  // ===========================================================================
  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;
  const darkWoodMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function'
    ? worldTex.glowDisc()
    : null;

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2d1b,
      map: darkWoodMap || null,
      bumpMap: walnutBump,
      bumpScale: 0.02,
      roughnessMap: walnutRough,
      roughness: 0.44,
      metalness: 0.08,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x351e12,
      bumpMap: walnutBump,
      bumpScale: 0.022,
      roughness: 0.42,
      metalness: 0.09,
    })),
    leatherBlotter: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x15364a,
      roughness: 0.46,
      metalness: 0.08,
    })),
    snowMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f8fe,
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.86,
      clearcoatRoughness: 0.12,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3be67,
      roughness: 0.24,
      metalness: 0.9,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb68d3e,
      roughness: 0.34,
      metalness: 0.84,
    })),
    velvetRoyal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x173473,
      bumpMap: worldTex && worldTex.bumps ? worldTex.bumps.tapestry : null,
      bumpScale: 0.012,
      roughness: 0.84,
      metalness: 0.04,
    })),
    crimsonRibbon: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x991b2e,
      roughness: 0.62,
    })),
    porcelainPot: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makePorcelainPlanterTex(),
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    })),
    sapphireGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x60a5fa,
      emissive: new THREE.Color(0x2563eb),
      emissiveIntensity: 0.85,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    })),
    lensGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.05,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.56,
    })),
    scrollPaper: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeAstralScrollTex(),
      color: 0xfffaf0,
      roughness: 0.8,
      side: THREE.DoubleSide,
    })),
    folioSpread: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeGrimoireSpreadTex(),
      color: 0xfffaf0,
      roughness: 0.82,
      side: THREE.DoubleSide,
    })),
    folioCover: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x163878,
      roughness: 0.5,
      metalness: 0.16,
    })),
    quillFeather: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.48,
    })),
  };

  // ===========================================================================
  // 公共精雕家具几何构件
  // ===========================================================================
  const turnedLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.042, 0.045),
    new THREE.Vector2(0.028, 0.09),
    new THREE.Vector2(0.034, 0.24),
    new THREE.Vector2(0.046, 0.28),
    new THREE.Vector2(0.031, 0.34),
    new THREE.Vector2(0.038, 0.58),
    new THREE.Vector2(0.05, 0.66),
    new THREE.Vector2(0.044, 0.76),
  ], 12));
  const brassCollarGeo = tracker.geo(new THREE.TorusGeometry(0.044, 0.0065, 6, 14));
  brassCollarGeo.rotateX(Math.PI * 0.5);

  function buildExtrudedPlanGeo(shape, thickness, bevel = 0.015) {
    const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 22,
    }));
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  function makeSalonShape(wHalf, dVal) {
    const sh = new THREE.Shape();
    const r = dVal * 0.5;
    const straight = Math.max(0.04, wHalf - r);
    sh.moveTo(-straight, -r);
    sh.lineTo(straight, -r);
    sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
    sh.lineTo(-straight, r);
    sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
    sh.closePath();
    return sh;
  }

  // ===========================================================================
  // 1. R5 英雄级核心细致物品景 ①：
  //    东中侧「学者魔导星图与微缩黄铜天文仪阅览桌」（x = 2.65, z = 2.55）
  //    hero / props 镜头黄金构图位，与场景右侧 4.2m 主天球仪形成近远呼应！
  // ===========================================================================
  const astralTable = new THREE.Group();
  astralTable.name = 'study_hero_astral_console';
  astralTable.position.set(2.65, 0, 2.55);
  group.add(astralTable);

  const tblW = 1.92;
  const tblD = 0.78;
  const tblH = 0.82;
  const tblBevel = 0.014;
  const tblSurfaceY = tblH + 0.002;

  const tblTop = new THREE.Mesh(buildExtrudedPlanGeo(makeSalonShape(tblW * 0.5, tblD), 0.044, tblBevel), mats.walnut);
  tblTop.position.y = tblH - tblBevel;
  tblTop.castShadow = true;
  tblTop.receiveShadow = true;
  const tblBlotter = new THREE.Mesh(buildExtrudedPlanGeo(makeSalonShape(tblW * 0.5 - 0.07, tblD - 0.08), 0.01, 0.004), mats.leatherBlotter);
  tblBlotter.position.y = tblH - 0.002;
  const tblApron = new THREE.Mesh(buildExtrudedPlanGeo(makeSalonShape(tblW * 0.5 - 0.06, tblD - 0.06), 0.105, 0.008), mats.walnutDark);
  tblApron.position.y = tblH - 0.062;
  const tblLowerShelf = new THREE.Mesh(buildExtrudedPlanGeo(makeSalonShape(tblW * 0.5 - 0.16, tblD - 0.16), 0.024, 0.006), mats.walnutDark);
  tblLowerShelf.position.y = 0.22;
  astralTable.add(tblTop, tblBlotter, tblApron, tblLowerShelf);

  const legScaleY = (tblH - 0.075) / 0.76;
  [
    [-tblW * 0.5 + 0.32, -tblD * 0.3],
    [tblW * 0.5 - 0.32, -tblD * 0.3],
    [-tblW * 0.5 + 0.32, tblD * 0.3],
    [tblW * 0.5 - 0.32, tblD * 0.3],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(turnedLegGeo, mats.walnut);
    leg.position.set(lx, 0, lz);
    leg.scale.set(1, legScaleY, 1);
    leg.castShadow = true;
    const c1 = new THREE.Mesh(brassCollarGeo, mats.brass);
    c1.position.set(lx, 0.06 * legScaleY, lz);
    const c2 = new THREE.Mesh(brassCollarGeo, mats.brass);
    c2.position.set(lx, 0.64 * legScaleY, lz);
    astralTable.add(leg, c1, c2);
  });

  // 桌底接触阴影 + 底层搁板待阅典籍
  astralTable.add(H.createContactShadowDecal(tracker, { w: tblW + 0.36, d: tblD + 0.34, opacity: 0.46, y: 0.008 }));
  const underShelfBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: false,
    leaning: 1,
    scale: 0.56,
    seed: 14,
    withShadow: false,
  });
  underShelfBooks.position.set(-0.22, 0.226, 0.02);
  astralTable.add(underShelfBooks);

  // 1a. 桌面定制车削微缩黄铜天文仪（LatheGeometry 底座 + 三重倾角黄道环 + 冰蓝晶核，可随交互加速自转）
  const miniArmGroup = new THREE.Group();
  miniArmGroup.position.set(-0.56, tblSurfaceY, -0.02);
  astralTable.add(miniArmGroup);

  const miniPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.102, 0.018),
    new THREE.Vector2(0.068, 0.042),
    new THREE.Vector2(0.028, 0.072),
    new THREE.Vector2(0.022, 0.145),
    new THREE.Vector2(0.045, 0.168),
    new THREE.Vector2(0.032, 0.184),
  ], 18));
  miniArmGroup.add(new THREE.Mesh(miniPedGeo, mats.antiqueBrass));
  miniArmGroup.add(H.createContactShadowDecal(tracker, { w: 0.28, d: 0.28, opacity: 0.36, y: 0.003 }));

  // 半圆弧托架
  const cradleArc = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.165, 0.01, 8, 24, Math.PI)),
    mats.brass
  );
  cradleArc.rotation.z = Math.PI;
  cradleArc.position.y = 0.345;
  miniArmGroup.add(cradleArc);

  const miniOuterSpin = new THREE.Group();
  miniOuterSpin.position.y = 0.345;
  miniArmGroup.add(miniOuterSpin);

  const miniRing1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.15, 0.009, 8, 28)), mats.brass);
  miniOuterSpin.add(miniRing1);

  const miniMidSpin = new THREE.Group();
  miniMidSpin.rotation.z = 0.42;
  miniOuterSpin.add(miniMidSpin);
  const miniRing2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.122, 0.008, 8, 24)), mats.brass);
  miniRing2.rotation.x = Math.PI * 0.5;
  miniMidSpin.add(miniRing2);

  for (let s = 0; s < 8; s++) {
    const a = (s / 8) * Math.PI * 2;
    const stud = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.011, 0)), mats.brass);
    stud.position.set(Math.cos(a) * 0.122, 0, Math.sin(a) * 0.122);
    miniMidSpin.add(stud);
  }

  const miniInnerSpin = new THREE.Group();
  miniInnerSpin.rotation.x = 0.55;
  miniMidSpin.add(miniInnerSpin);
  const miniRing3 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.0065, 8, 22)), mats.antiqueBrass);
  miniInnerSpin.add(miniRing3);

  const miniCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.044, 1)), mats.sapphireGlass);
  miniCore.position.y = 0.345;
  miniArmGroup.add(miniCore);

  // 1b. 展开的羊皮卷魔导星图手稿 + 卷轴木杆 + 黄铜放大镜 + 墨水羽毛笔
  const scrollGroup = new THREE.Group();
  scrollGroup.position.set(0.06, tblSurfaceY + 0.006, 0.04);
  scrollGroup.rotation.y = -0.06;
  astralTable.add(scrollGroup);

  const scrollGeo = tracker.geo(new THREE.PlaneGeometry(0.56, 0.36, 18, 4));
  scrollGeo.rotateX(-Math.PI * 0.5);
  const scPos = scrollGeo.attributes.position;
  for (let i = 0; i < scPos.count; i++) {
    const x = scPos.getX(i);
    const edgeT = Math.abs(x) / 0.28;
    const curl = Math.pow(edgeT, 3) * 0.022 + Math.sin(x * 11.0) * 0.003;
    scPos.setY(i, 0.005 + curl);
  }
  scPos.needsUpdate = true;
  scrollGeo.computeVertexNormals();
  scrollGroup.add(new THREE.Mesh(scrollGeo, mats.scrollPaper));

  // 左右卷轴木杆与鎏金轴头
  const rollerGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.4, 10));
  rollerGeo.rotateX(Math.PI * 0.5);
  const knobGeo = tracker.geo(new THREE.SphereGeometry(0.022, 8, 8));
  [-0.285, 0.285].forEach((rx) => {
    const rod = new THREE.Mesh(rollerGeo, mats.walnutDark);
    rod.position.set(rx, 0.022, 0);
    const k1 = new THREE.Mesh(knobGeo, mats.brass);
    k1.position.set(rx, 0.022, -0.21);
    const k2 = new THREE.Mesh(knobGeo, mats.brass);
    k2.position.set(rx, 0.022, 0.21);
    scrollGroup.add(rod, k1, k2);
  });

  // 黄铜放大镜斜置在星图右上角
  const loupe = new THREE.Group();
  loupe.position.set(0.14, 0.022, 0.11);
  loupe.rotation.y = 0.65;
  const loupeRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.008, 8, 20)), mats.brass);
  loupeRim.rotation.x = Math.PI * 0.5;
  const loupeGlass = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.052, 18)), mats.lensGlass);
  loupeGlass.rotation.x = -Math.PI * 0.5;
  const loupeHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.013, 0.13, 8)), mats.walnutDark);
  loupeHandle.rotation.z = Math.PI * 0.5;
  loupeHandle.position.set(0.115, 0, 0);
  loupe.add(loupeRim, loupeGlass, loupeHandle);
  scrollGroup.add(loupe);

  // 墨水瓶与银羽鹅毛笔
  const deskInk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.036, 0.068, 10)), mats.sapphireGlass);
  deskInk.position.set(-0.22, 0.036, -0.22);
  const deskQuill = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.022, 0.28, 6)), mats.quillFeather);
  deskQuill.position.set(-0.18, 0.155, -0.22);
  deskQuill.rotation.z = -0.34;
  scrollGroup.add(deskInk, deskQuill);

  // 1c. 桌面右侧精装参考典籍摞（H.createDetailedBookstack）
  const astralBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.58,
    seed: 21,
    withShadow: true,
  });
  astralBooks.position.set(0.64, tblSurfaceY, -0.02);
  astralBooks.rotation.y = -0.28;
  astralTable.add(astralBooks);

  // 微交互 ① 触发时的冰蓝星尘柔光脉动精灵
  const astralPulseMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const astralPulseSprite = new THREE.Sprite(astralPulseMat);
  astralPulseSprite.position.set(-0.18, tblSurfaceY + 0.42, 0.02);
  astralPulseSprite.scale.set(1.4, 1.2, 1);
  astralTable.add(astralPulseSprite);

  updaters.push((dt, elapsed) => {
    astralBooks.update(elapsed);
  });

  // ===========================================================================
  // 2. R5 英雄级核心细致物品景 ②：
  //    西中侧「胡桃木车削读经台与多层精装典籍书山」（x = -2.85, z = 2.55）
  //    与东侧星图桌左右对称平衡构图，中间留出 4.0m 宽阔主廊道！
  // ===========================================================================
  const readingNook = new THREE.Group();
  readingNook.name = 'study_hero_lectern_book_mountain';
  readingNook.position.set(-2.85, 0, 2.55);
  group.add(readingNook);

  // 2a. 定制车削胡桃木读经台（LatheGeometry 柱身 + 斜置烫金托板 + 摊开《北境冰系魔导史》）
  const lectPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.26, 0.04),
    new THREE.Vector2(0.18, 0.09),
    new THREE.Vector2(0.11, 0.16),
    new THREE.Vector2(0.068, 0.24),
    new THREE.Vector2(0.056, 0.56),
    new THREE.Vector2(0.088, 0.64),
    new THREE.Vector2(0.062, 0.72),
    new THREE.Vector2(0.058, 0.94),
    new THREE.Vector2(0.125, 1.02),
    new THREE.Vector2(0.002, 1.04),
  ], 16));
  const lectPed = new THREE.Mesh(lectPedGeo, mats.walnut);
  lectPed.castShadow = true;
  readingNook.add(lectPed);

  const lectRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.012, 8, 18)), mats.brass);
  lectRing.rotation.x = Math.PI * 0.5;
  lectRing.position.y = 0.64;
  readingNook.add(lectRing);

  const lectBoard = new THREE.Group();
  lectBoard.position.set(0, 1.08, 0.02);
  lectBoard.rotation.set(0.32, 0.18, 0);
  readingNook.add(lectBoard);

  const boardSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.045, 0.54)), mats.walnut);
  const boardLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.055, 0.036)), mats.brass);
  boardLip.position.set(0, 0.036, 0.255);
  lectBoard.add(boardSlab, boardLip);

  // 摊开烫金精装《北境冰系魔导史》
  const folioCoverL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.018, 0.44)), mats.folioCover);
  folioCoverL.position.set(-0.165, 0.036, 0);
  folioCoverL.rotation.z = 0.08;
  const folioCoverR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.018, 0.44)), mats.folioCover);
  folioCoverR.position.set(0.165, 0.036, 0);
  folioCoverR.rotation.z = -0.08;

  const spreadGeo = tracker.geo(new THREE.PlaneGeometry(0.6, 0.4, 18, 4));
  spreadGeo.rotateX(-Math.PI * 0.5);
  const fPos = spreadGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const x = fPos.getX(i);
    const t = Math.abs(x) / 0.3;
    fPos.setY(i, 0.052 + Math.sin(t * Math.PI) * 0.024);
  }
  fPos.needsUpdate = true;
  spreadGeo.computeVertexNormals();
  const folioSpread = new THREE.Mesh(spreadGeo, mats.folioSpread);

  const bookmarkRibbon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.004, 0.36)), mats.crimsonRibbon);
  bookmarkRibbon.position.set(0.02, 0.068, 0.14);
  bookmarkRibbon.rotation.y = 0.12;
  lectBoard.add(folioCoverL, folioCoverR, folioSpread, bookmarkRibbon);

  readingNook.add(H.createContactShadowDecal(tracker, { w: 0.92, d: 0.92, opacity: 0.46, y: 0.008 }));

  // 2b. 多组错落堆叠的精装典籍书山（H.createDetailedBookstack，带斜倚典籍与铜书签）
  const mountainSpecs = [
    { x: -0.68, z: 0.06, rotY: 0.35, count: 7, open: false, lean: 2, scale: 1.04, seed: 31 },
    { x: 0.64, z: 0.1, rotY: -0.42, count: 5, open: true, lean: 1, scale: 0.94, seed: 47 },
    { x: -0.22, z: 0.44, rotY: 0.18, count: 4, open: false, lean: 1, scale: 0.86, seed: 53 },
  ];
  for (let i = 0; i < mountainSpecs.length; i++) {
    const ms = mountainSpecs[i];
    const bs = H.createDetailedBookstack(tracker, {
      count: ms.count,
      openBook: ms.open,
      openLayout: 'top',
      bookmark: ms.open,
      leaning: ms.lean,
      scale: ms.scale,
      seed: ms.seed,
      withShadow: true,
    });
    bs.position.set(ms.x, 0, ms.z);
    bs.rotation.y = ms.rotY;
    readingNook.add(bs);
    if (ms.open) {
      updaters.push((dt, elapsed) => bs.update(elapsed));
    }
  }

  // 东翼补缀一簇待归档精装书山（x = 8.45, z = 2.52，丰富右翼远近景）
  const eastBookMountain = H.createDetailedBookstack(tracker, {
    count: 6,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 2,
    scale: 0.96,
    seed: 67,
    withShadow: true,
  });
  eastBookMountain.position.set(8.45, 0, 2.52);
  eastBookMountain.rotation.y = -0.35;
  group.add(eastBookMountain);
  updaters.push((dt, elapsed) => eastBookMountain.update(elapsed));

  // ===========================================================================
  // 3. R5 英雄级核心细致物品景 ③：
  //    壁炉旁「贵族晚茶矮几与旧诗集休憩角」（x = -9.25, z = 2.52）
  //    搭配 H.createTeaServiceSet 暖光雪瓷茶具 + 丝绒脚凳 + 旧诗集
  // ===========================================================================
  const teaLounge = new THREE.Group();
  teaLounge.name = 'study_hero_hearth_tea_lounge';
  teaLounge.position.set(-9.25, 0, 2.52);
  group.add(teaLounge);

  const lowH = 0.68;
  const lowSurfaceY = lowH + 0.002;
  const lowTop = new THREE.Mesh(buildExtrudedPlanGeo(makeSalonShape(0.68, 0.78), 0.038, 0.012), mats.walnut);
  lowTop.position.y = lowH - 0.012;
  lowTop.castShadow = true;
  lowTop.receiveShadow = true;
  const lowInlay = new THREE.Mesh(buildExtrudedPlanGeo(makeSalonShape(0.61, 0.7), 0.01, 0.004), mats.snowMarble);
  lowInlay.position.y = lowH - 0.002;
  const lowPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.28, 0.045),
    new THREE.Vector2(0.11, 0.1),
    new THREE.Vector2(0.078, 0.28),
    new THREE.Vector2(0.118, 0.38),
    new THREE.Vector2(0.072, 0.48),
    new THREE.Vector2(0.09, 0.64),
  ], 18));
  const lowPed = new THREE.Mesh(lowPedGeo, mats.walnut);
  lowPed.castShadow = true;
  const lowBrassRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.118, 0.012, 8, 20)), mats.brass);
  lowBrassRing.rotation.x = Math.PI * 0.5;
  lowBrassRing.position.y = 0.38;
  teaLounge.add(lowTop, lowInlay, lowPed, lowBrassRing);
  teaLounge.add(H.createContactShadowDecal(tracker, { w: 1.56, d: 1.06, opacity: 0.46, y: 0.008 }));

  // 贵族雪瓷银金边下午茶具组（含三层甜点架、天鹅嘴茶壶、缕缕热茶白汽）
  const hearthTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.7,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  hearthTeaSet.position.set(-0.16, lowSurfaceY, 0.02);
  teaLounge.add(hearthTeaSet);

  // 茶几一侧的北境旧诗集与铜书签
  const poetryBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.52,
    seed: 79,
    withShadow: true,
  });
  poetryBooks.position.set(0.38, lowSurfaceY, 0.04);
  poetryBooks.rotation.y = -0.35;
  teaLounge.add(poetryBooks);

  // 旁侧深皇家蓝丝绒雕花软榻脚凳（面向壁炉）
  const ottoman = new THREE.Group();
  ottoman.position.set(-1.12, 0, -0.04);
  ottoman.rotation.y = 0.24;
  const ottSeat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.4, 0.22, 18)), mats.velvetRoyal);
  ottSeat.position.y = 0.34;
  const ottPipe = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.385, 0.014, 8, 24)), mats.brass);
  ottPipe.rotation.x = Math.PI * 0.5;
  ottPipe.position.y = 0.44;
  const ottTrim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.41, 0.41, 0.05, 18)), mats.walnutDark);
  ottTrim.position.y = 0.22;
  ottoman.add(ottSeat, ottPipe, ottTrim);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const oLeg = new THREE.Mesh(turnedLegGeo, mats.walnut);
    oLeg.scale.set(0.65, 0.3, 0.65);
    oLeg.position.set(Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28);
    ottoman.add(oLeg);
  }
  ottoman.add(H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.44, y: 0.008 }));
  teaLounge.add(ottoman);

  // 微交互 ② 触发时的暖金余晖脉动精灵
  const hearthPulseMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffcf78,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthPulseSprite = new THREE.Sprite(hearthPulseMat);
  hearthPulseSprite.position.set(0.05, lowSurfaceY + 0.44, 0.02);
  hearthPulseSprite.scale.set(1.45, 1.25, 1);
  teaLounge.add(hearthPulseSprite);

  updaters.push((dt, elapsed) => {
    hearthTeaSet.update(elapsed);
    poetryBooks.update(elapsed);
  });

  // ===========================================================================
  // 4. R5 巴洛克描金精框挂画与东翼落地画架（H.createOrnateFramePainting，零额外点光）
  // ===========================================================================
  const paintings = [];

  // 4a. 东翼落地雕花胡桃木画架 + 北境雪原风物油画（位于 8.95, 0, -2.45，避开书梯与天球仪）
  const alpineEasel = new THREE.Group();
  alpineEasel.position.set(8.95, 0, -2.45);
  alpineEasel.rotation.y = -0.34;
  alpineEasel.add(H.createContactShadowDecal(tracker, { w: 1.48, d: 1.32, opacity: 0.44, y: 0.008 }));

  const easelTilt = new THREE.Group();
  easelTilt.rotation.x = -0.11;
  [-0.38, 0.38].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.058, 2.34, 0.062)), mats.walnut);
    leg.position.set(lx * 0.72, 1.18, 0);
    leg.rotation.z = lx > 0 ? 0.14 : -0.14;
    easelTilt.add(leg);
  });
  const eLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.28, 0.07, 0.16)), mats.walnut);
  eLedge.position.set(0, 0.92, 0.07);
  const eBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.055, 0.052)), mats.walnutDark);
  eBar.position.set(0, 0.4, 0);
  const eFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), mats.brass);
  eFinial.position.set(0, 2.46, 0);
  easelTilt.add(eLedge, eBar, eFinial);

  const eBackLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 2.24, 0.058)), mats.walnut);
  eBackLeg.position.set(0, 1.1, -0.32);
  eBackLeg.rotation.x = 0.28;
  alpineEasel.add(eBackLeg);

  const easelArt = H.createOrnateFramePainting(tracker, {
    width: 1.18,
    height: 1.42,
    frameWidth: 0.1,
    subject: 'alpine',
    seed: 12,
    frameColor: 0xe3be67,
    withLightBar: true,
    withPointLight: false,
  });
  easelArt.position.set(0, 1.68, 0.06);
  easelTilt.add(easelArt);
  alpineEasel.add(easelTilt);
  group.add(alpineEasel);
  paintings.push(easelArt);

  // 4b. 东西两侧留白高墙与侧墙 4 幅巴洛克描金框油画（精准避开既有肖像与门框）
  const wallPaintingSpecs = [
    { x: -17.02, y: 3.15, z: 3.15, rotY: Math.PI * 0.5, w: 1.32, h: 1.56, subject: 'estate', seed: 5 },
    { x: 17.02, y: 3.15, z: 3.15, rotY: -Math.PI * 0.5, w: 1.32, h: 1.56, subject: 'stilllife', seed: 8 },
    { x: -17.02, y: 7.05, z: -2.4, rotY: Math.PI * 0.5, w: 1.52, h: 1.24, subject: 'portrait', seed: 9 },
    { x: 17.02, y: 7.05, z: -2.4, rotY: -Math.PI * 0.5, w: 1.52, h: 1.24, subject: 'starry', seed: 11 },
  ];
  for (let i = 0; i < wallPaintingSpecs.length; i++) {
    const wp = wallPaintingSpecs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: wp.w,
      height: wp.h,
      frameWidth: 0.11,
      subject: wp.subject,
      seed: wp.seed,
      frameColor: 0xdcb45c,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(wp.x, wp.y, wp.z);
    p.rotation.y = wp.rotY;
    group.add(p);
    paintings.push(p);
  }

  // ===========================================================================
  // 5. R5 黄铜阅读立灯（H.createCarvedLanternPost）
  //    严格遵守全三层 PointLight <= 2 预算（仅前 2 盏在 !isSoftware 下启用点光）
  // ===========================================================================
  const lanternSpecs = [
    { x: 4.12, z: 2.54, rotY: -Math.PI * 0.85, height: 2.38, style: 'curved', color: 0xffd380, withLight: !isSoftware, scale: 0.92 },
    { x: -7.72, z: 2.5, rotY: -0.25, height: 2.34, style: 'curved', color: 0xffc470, withLight: !isSoftware, scale: 0.9 },
    { x: -4.18, z: 2.54, rotY: 0, height: 2.26, style: 'standing', color: 0xffd688, withLight: false, scale: 0.88 },
    { x: 10.15, z: 2.48, rotY: 0, height: 2.26, style: 'standing', color: 0xffd688, withLight: false, scale: 0.88 },
  ];
  const lanternPosts = [];
  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.height,
      style: ls.style,
      color: ls.color,
      ironColor: 0x3b2c1a,
      goldTrim: true,
      withLight: ls.withLight,
      withShadow: true,
      scale: ls.scale,
    });
    post.position.set(ls.x, 0, ls.z);
    if (ls.rotY) post.rotation.y = ls.rotY;
    group.add(post);
    lanternPosts.push(post);
  }

  // ===========================================================================
  // 6. R6 次级微细节与书香烟火气：
  //    - 窗畔与廊角青花雪瓷银叶蕨盆栽（H.createLayeredFoliageCluster）
  //    - 维斯特利亚家徽绒面书阁挂毯与高窗侧垂旗（H.createDrapedFabricBanner）
  //    - 壁炉暖光余晖与零星散落羊皮书页/花瓣（H.createGroundScatterCluster）
  // ===========================================================================
  const planterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.15, 0.0),
    new THREE.Vector2(0.145, 0.03),
    new THREE.Vector2(0.21, 0.14),
    new THREE.Vector2(0.23, 0.28),
    new THREE.Vector2(0.20, 0.36),
    new THREE.Vector2(0.225, 0.40),
    new THREE.Vector2(0.195, 0.41),
  ], 18));
  const planterRimGeo = tracker.geo(new THREE.TorusGeometry(0.215, 0.014, 8, 22));
  planterRimGeo.rotateX(Math.PI * 0.5);
  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2c1d13, roughness: 0.94 }));
  const soilGeo = tracker.geo(new THREE.CircleGeometry(0.19, 14));
  soilGeo.rotateX(-Math.PI * 0.5);

  const foliageClusters = [];
  const fernSpots = [
    // 落地大型青花雪瓷银叶蕨（前景两翼与露台高窗两侧）
    { x: -5.05, y: 0, z: 2.66, scale: 1.05, seed: 101, onFloor: true },
    { x: 5.05, y: 0, z: 2.66, scale: 1.05, seed: 113, onFloor: true },
    { x: 15.62, y: 0, z: -1.68, scale: 1.02, seed: 127, onFloor: true },
    { x: 15.62, y: 0, z: 2.38, scale: 1.02, seed: 139, onFloor: true },
    // 双哥特花窗矮柜飘窗台面精巧小银叶蕨
    { x: -6.32, y: 1.32, z: -4.96, scale: 0.62, seed: 151, onFloor: false },
    { x: 6.32, y: 1.32, z: -4.96, scale: 0.62, seed: 163, onFloor: false },
  ];

  for (let i = 0; i < fernSpots.length; i++) {
    const fs = fernSpots[i];
    const pg = new THREE.Group();
    pg.position.set(fs.x, fs.y, fs.z);

    const pot = new THREE.Mesh(planterGeo, mats.porcelainPot);
    pot.castShadow = true;
    const rim = new THREE.Mesh(planterRimGeo, mats.brass);
    rim.position.y = 0.402;
    const soil = new THREE.Mesh(soilGeo, soilMat);
    soil.position.y = 0.37;
    pg.add(pot, rim, soil);

    const fern = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'frostBloom',
      width: 0.72,
      height: 0.66,
      depth: 0.72,
      layers: 7,
      color: 0xd6ebf8,
      swayAmp: 0.022,
      withShadow: false,
      seed: fs.seed,
    });
    fern.position.y = 0.34;
    pg.add(fern);
    foliageClusters.push({ handle: fern, phase: i * 1.15 });

    pg.add(H.createContactShadowDecal(tracker, {
      w: fs.onFloor ? 0.72 : 0.42,
      d: fs.onFloor ? 0.72 : 0.42,
      opacity: fs.onFloor ? 0.42 : 0.3,
      y: 0.006,
    }));

    if (fs.scale !== 1.0) pg.scale.setScalar(fs.scale);
    group.add(pg);
  }

  // 6b. 维斯特利亚家徽绒面书阁垂旗与端墙挂毯（精准避让壁灯与滑动书梯）
  const banners = [];
  const bannerSpecs = [
    // 双花窗左右壁柱高处对称垂旗（z = -4.42，无壁灯且在二楼回廊之上）
    { x: -6.78, y: 7.42, z: -4.42, rotY: 0, style: 'banner', w: 0.66, h: 2.15, emblem: 'crystal', phase: 0.4 },
    { x: -3.9, y: 7.42, z: -4.42, rotY: 0, style: 'banner', w: 0.66, h: 2.15, emblem: 'crest', phase: 1.3 },
    { x: 3.9, y: 7.42, z: -4.42, rotY: 0, style: 'banner', w: 0.66, h: 2.15, emblem: 'crest', phase: 2.2 },
    { x: 6.78, y: 7.42, z: -4.42, rotY: 0, style: 'banner', w: 0.66, h: 2.15, emblem: 'crystal', phase: 3.1 },
    // 东西端墙门廊上方维斯特利亚公爵纹章绒面挂毯
    { x: -16.94, y: 7.45, z: 0.4, rotY: Math.PI * 0.5, style: 'tapestry', w: 1.56, h: 2.65, emblem: 'crest', phase: 0.9 },
    { x: 16.94, y: 7.55, z: 0.4, rotY: -Math.PI * 0.5, style: 'tapestry', w: 1.56, h: 2.55, emblem: 'crystal', phase: 2.6 },
  ];
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const bn = H.createDrapedFabricBanner(tracker, {
      style: bs.style,
      width: bs.w,
      height: bs.h,
      primaryColor: '#1646b8',
      accentColor: '#e8c776',
      emblem: bs.emblem,
      pleats: bs.style === 'tapestry' ? 4 : 3,
      foldDepth: bs.style === 'tapestry' ? 0.075 : 0.06,
      swallowtail: bs.style === 'banner',
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    bn.position.set(bs.x, bs.y, bs.z);
    if (bs.rotY) bn.rotation.y = bs.rotY;
    group.add(bn);
    banners.push({ handle: bn, phase: bs.phase });
  }

  // 6c. 壁炉余晖暖光晕（地面暖光漫反射 + 炉口摇曳暖晕，零 PointLight 消耗）
  const hearthGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffa64d,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthGlowSprite = new THREE.Sprite(hearthGlowMat);
  hearthGlowSprite.position.set(-11.55, 1.05, -4.22);
  hearthGlowSprite.scale.set(3.4, 2.5, 1);
  group.add(hearthGlowSprite);

  const hearthFloorGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xff9e42,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthFloorGlow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.8, 3.6)), hearthFloorGlowMat);
  hearthFloorGlow.rotation.x = -Math.PI * 0.5;
  hearthFloorGlow.position.set(-11.55, 0.022, -3.15);
  group.add(hearthFloorGlow);

  // 6d. 零星散落羊皮书页手稿与细碎干花瓣（H.createGroundScatterCluster）
  const scatterClusters = [];
  const paperSpots = [
    { x: 2.85, z: 1.92, w: 1.35, d: 0.65, count: 6, seed: 201 },
    { x: -2.95, z: 1.92, w: 1.35, d: 0.65, count: 7, seed: 215 },
    { x: -4.45, z: -2.55, w: 1.25, d: 0.85, count: 6, seed: 229 },
    { x: -9.3, z: 1.88, w: 1.15, d: 0.58, count: 5, seed: 243 },
  ];
  for (let i = 0; i < paperSpots.length; i++) {
    const ps = paperSpots[i];
    const pc = H.createGroundScatterCluster(tracker, {
      type: 'papers',
      count: ps.count,
      width: ps.w,
      depth: ps.d,
      scale: 0.82,
      color: 0x9b1c2c,
      y: 0.02,
      seed: ps.seed,
    });
    pc.position.set(ps.x, 0, ps.z);
    group.add(pc);
    scatterClusters.push(pc);
  }

  // 茶几与窗下极少许淡金干燥花瓣与羽屑点缀
  const petalScatter = H.createGroundScatterCluster(tracker, {
    type: 'petals',
    count: 10,
    width: 1.8,
    depth: 0.9,
    scale: 0.72,
    color: 0xfef3c7,
    y: 0.018,
    seed: 261,
  });
  petalScatter.position.set(-9.6, 0, 2.05);
  group.add(petalScatter);
  scatterClusters.push(petalScatter);

  // ===========================================================================
  // 7. R7 局部阅读区丁达尔微尘与炉火暖光浮尘（H.createSunbeamDustMotes）
  // ===========================================================================
  const moteDensity = isSoftware ? 0.65 : 1.0;
  const localMotes = [];
  const localMoteSpecs = [
    { x: 2.65, y: 1.75, z: 2.15, w: 2.4, h: 2.2, d: 1.8, count: 34, colors: [0xbae6fd, 0xffe9a8, 0xe0f2fe], seed: 311 },
    { x: -2.85, y: 1.75, z: 2.15, w: 2.4, h: 2.2, d: 1.8, count: 32, colors: [0xffe9a8, 0xfff6dc, 0xbae6fd], seed: 337 },
    { x: -10.35, y: 1.55, z: -2.25, w: 3.4, h: 2.6, d: 2.6, count: 38, colors: [0xffcf7a, 0xff9e54, 0xfff3d4], seed: 359 },
  ];
  for (let i = 0; i < localMoteSpecs.length; i++) {
    const ms = localMoteSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(ms.count * moteDensity),
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: ms.colors,
      size: 19,
      opacity: 0.62,
      speed: 0.22,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    localMotes.push(dm);
  }

  // ===========================================================================
  // 8. R8 新增 2 处原著感 [E] 微交互（精准避开既有 5 交互与 3 出口半径）
  // ===========================================================================
  const state = {
    astralIdx: 0,
    astralPulse: 0,
    miniSpinBoost: 0,
    hearthIdx: 0,
    hearthPulse: 0,
  };

  const interactDefs = [
    {
      id: 'study_astral_manuscript',
      label: '翻阅案头魔导星图手稿',
      prompt: '按 [E] 翻阅案头魔导星图手稿',
      x: 2.65,
      z: 1.65,
      radius: 1.42,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = ASTRAL_MANUSCRIPT_NOTES[state.astralIdx % ASTRAL_MANUSCRIPT_NOTES.length];
        state.astralIdx++;
        state.astralPulse = 1.0;
        state.miniSpinBoost = 3.8;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.4, x: 2.65, y: 1.35, z: 2.45 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 5200);
        }
      },
    },
    {
      id: 'study_hearthside_tea_poetry',
      label: '轻抚壁炉畔的午后红茶与旧诗集',
      prompt: '按 [E] 轻抚壁炉畔的午后红茶与旧诗集',
      x: -9.25,
      z: 1.72,
      radius: 1.42,
      markerColor: 0xffcf78,
      onInteract(api) {
        const msg = HEARTH_TEA_POETRY_NOTES[state.hearthIdx % HEARTH_TEA_POETRY_NOTES.length];
        state.hearthIdx++;
        state.hearthPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffc670, intensity: 4.2, x: -9.25, y: 1.25, z: 2.45 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 5200);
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
    });
    mk.group.position.set(d.x, 0, d.z);
    group.add(mk.group);
    interactMarkers.push(mk);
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

  // ===========================================================================
  // 9. 零 GC 实时帧更新
  // ===========================================================================
  const indoorEnv = {
    sunFactor: 0.5,
    duskFactor: 0.42,
    nightFactor: 0.0,
    fogDensity: 0.0,
    windStrength: 0.16,
  };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || indoorEnv;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.42);
    indoorEnv.nightFactor = e.nightFactor || 0;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = e.windStrength !== undefined ? e.windStrength : 0.16;

    // 9a. 桌面微缩黄铜天文仪缓慢自转（交互时优雅加速并亮起蓝晶核）
    state.miniSpinBoost = Math.max(0, state.miniSpinBoost - safeDt * 1.45);
    const spinSpd = 0.42 + state.miniSpinBoost;
    miniOuterSpin.rotation.y += safeDt * spinSpd * 0.65;
    miniMidSpin.rotation.y -= safeDt * spinSpd * 0.95;
    miniMidSpin.rotation.x = 0.2 * Math.sin(elapsed * 0.8);
    miniInnerSpin.rotation.z += safeDt * spinSpd * 1.28;
    miniCore.rotation.y += safeDt * (0.65 + state.miniSpinBoost * 0.5);
    mats.sapphireGlass.emissiveIntensity = 0.8 + Math.sin(elapsed * 2.2) * 0.15 + state.astralPulse * 1.15;

    // 9b. 画框画灯、阅读立灯烛焰呼吸
    for (let i = 0; i < paintings.length; i++) {
      paintings[i].update(elapsed + i * 0.45, indoorEnv);
    }
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.72, indoorEnv);
    }

    // 9c. 壁炉暖光余晖与柔和有机炉火呼吸
    const warmBoost = 0.78 + indoorEnv.duskFactor * 0.34 + indoorEnv.nightFactor * 0.42;
    const hearthFlk = 0.9 + 0.1 * Math.sin(elapsed * 6.8) + 0.05 * Math.sin(elapsed * 13.4);
    if (organicFlameMat) {
      organicFlameMat.uniforms.uTime.value = elapsed;
      organicFlameMat.uniforms.uIntensity.value = warmBoost * hearthFlk + state.hearthPulse * 0.45;
    }
    hearthGlowMat.opacity = Math.min(0.68, 0.36 * warmBoost * hearthFlk + state.hearthPulse * 0.18);
    const hSc = 3.25 + 0.28 * hearthFlk;
    hearthGlowSprite.scale.set(hSc, hSc * 0.74, 1);
    hearthFloorGlowMat.opacity = Math.min(0.42, 0.2 * warmBoost * hearthFlk + state.hearthPulse * 0.12);

    // 9d. 室内银叶蕨、替换高盆绿植与家徽挂毯微风轻摆
    for (let i = 0; i < foliageClusters.length; i++) {
      const fc = foliageClusters[i];
      fc.handle.sway(elapsed + fc.phase, 0.42 + indoorEnv.windStrength * 0.65);
    }
    for (let i = 0; i < replacedPlantCanopies.length; i++) {
      const rpc = replacedPlantCanopies[i];
      rpc.handle.sway(elapsed + rpc.phase, 0.38 + indoorEnv.windStrength * 0.55);
    }
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < banners.length; i += stride) {
      banners[i].handle.update(elapsed + banners[i].phase, indoorEnv);
    }
    frameTick++;

    // 9e. 散落书页、局部光尘与茶具/书签动画
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, e);
    }
    for (let i = 0; i < localMotes.length; i++) {
      localMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.9);
    }

    // 9f. 两处新增微交互的光晕脉冲衰减
    if (state.astralPulse > 0.001) {
      state.astralPulse = Math.max(0, state.astralPulse - safeDt * 0.68);
      const p = Math.sin(state.astralPulse * Math.PI);
      astralPulseMat.opacity = p * 0.52;
      const sc = 1.2 + (1.0 - state.astralPulse) * 0.52;
      astralPulseSprite.scale.set(sc, sc * 0.85, 1);
    } else if (astralPulseMat.opacity > 0) {
      astralPulseMat.opacity = 0;
    }

    if (state.hearthPulse > 0.001) {
      state.hearthPulse = Math.max(0, state.hearthPulse - safeDt * 0.65);
      const p = Math.sin(state.hearthPulse * Math.PI);
      hearthPulseMat.opacity = p * 0.52;
      const sc = 1.25 + (1.0 - state.hearthPulse) * 0.48;
      hearthPulseSprite.scale.set(sc, sc * 0.85, 1);
      if (lanternPosts[1] && lanternPosts[1].light) {
        lanternPosts[1].light.intensity += p * 0.85;
      }
    } else if (hearthPulseMat.opacity > 0) {
      hearthPulseMat.opacity = 0;
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    updaters.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
