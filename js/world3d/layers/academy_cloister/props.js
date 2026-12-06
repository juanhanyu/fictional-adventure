/**
 * js/world3d/layers/academy_cloister/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 哥特教学回廊 (academy_cloister) — 英雄级学术器物、生活烟火气与原著微交互精修层（Props Layer）
 *
 * 严格零 import 铁律：全部依赖由 enhanceProps(THREE, ctx, built) 注入，支持 ESM 与 file:// 双轨加载。
 * 核心层次（R5 + R6 + R7 + R8 + 1080p 低模可逆替换）：
 *   1. 可逆隐藏并原位替换基底低模件（dispose() 100% 还原）：
 *      - 8 座窗台花箱中 64 枚低模 IcosahedronGeometry 冬青球与 40 枚硬锥风铃花（保留 x=-3.6 交互绽放冰花与水壶），
 *        原位换装冬日 snowPine + frostBloom 高精度 H.createLayeredFoliageCluster 与 Lathe/Tube 精雕冰蓝风铃草；
 *      - 4 盏拱顶吊灯上 24 枚硬圆锥烛焰（ConeGeometry），原位换装 LatheGeometry 水滴柔焰与暖金辉晕。
 *   2. R5 英雄级学术招牌器物组：
 *      - 4 座雪瓷哥特壁龛学术雕塑组（LatheGeometry 大理石基座 + 鎏金铜牌 + 贤者半身雕像 + 星环）；
 *      - 窗下雕花雪瓷石凳（x=0, z=2.92）与学生遗落水/冰双修教材书堆（H.createDetailedBookstack + 牛皮书带）
 *        + 摊开手写双系魔法阵笔记 + 雕花鹅毛笔与钴蓝水晶墨水瓶；另丰富两张北侧木长凳书卷与讲义卷轴；
 *      - 4 幅廊道巴洛克描金框壁挂油画与「阿斯拉荣誉榜」（H.createOrnateFramePainting，withPointLight: false）；
 *      - 6 盏银蓝魔导水晶立柱灯（H.createCarvedLanternPost，withLight: false，晨昏星夜自动呼吸）。
 *   3. R6 次级微细节与生活烟火气：
 *      - 4 座窗台耐寒霜花银藤高脚石钵（严守冬日冷雅蓝银配色，零亮粉）；
 *      - 4 面壁挂阿斯拉统一校徽分支 GPT 织锦挂旗（H.createHeraldicBannerMesh）与 5 扇教室门口一室一貌专属微陈设；
 *      - 墙根散落遗失草稿纸页与冬日冰白雪瓣（H.createGroundScatterCluster）。
 *   4. R7 沿哥特高窗斜切入廊的体积窗光金青浮尘（H.createSunbeamDustMotes），零每帧 GC。
 *   5. R8 3 处贴合原著第二卷阿斯拉课间氛围的 [E] 微交互（与基底 7 出口 + 4 交互距离均 >= 2.28m）。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function createCanvasTex(THREE, tracker, canvas) {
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

/** 定制贴图 1：摊开的水/冰双修魔法阵手写笔记页 */
function createDualMagicNotesTex(THREE, tracker, H) {
  const w = 512;
  const h = 340;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温润羊皮纸双页底色 + 中缝阴影
  ctx.fillStyle = '#f8f0dc';
  ctx.fillRect(0, 0, w, h);
  const gutter = ctx.createLinearGradient(w * 0.5 - 24, 0, w * 0.5 + 24, 0);
  gutter.addColorStop(0, 'rgba(92, 68, 42, 0)');
  gutter.addColorStop(0.5, 'rgba(72, 52, 30, 0.34)');
  gutter.addColorStop(1, 'rgba(92, 68, 42, 0)');
  ctx.fillStyle = gutter;
  ctx.fillRect(w * 0.5 - 24, 0, 48, h);

  // 左右页纤细淡蓝页框
  ctx.strokeStyle = 'rgba(22, 88, 235, 0.38)';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, w * 0.5 - 32, h - 32);
  ctx.strokeRect(w * 0.5 + 16, 16, w * 0.5 - 32, h - 32);

  // 左页：冰晶六芒构型与水系流转魔法阵手绘图
  const lcx = w * 0.25;
  const lcy = 148;
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(lcx, lcy, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(lcx, lcy, 58, 0, Math.PI * 2);
  ctx.stroke();

  // 六芒寒冰星阵
  for (let tri = 0; tri < 2; tri++) {
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 - Math.PI * 0.5 + tri * Math.PI;
      const px = lcx + Math.cos(a) * 56;
      const py = lcy + Math.sin(a) * 56;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = tri === 0 ? '#1d4ed8' : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.arc(lcx, lcy, 7, 0, Math.PI * 2);
  ctx.fill();

  // 左页图铭与脚注 + 右页提瓦特/枫丹风花体课间手记（零汉字/拉丁字）
  if (H && typeof H.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, lcx, 44, 178, {
      size: 13.5, color: '#142c63', accentColor: '#1d4ed8', align: 'center', seed: 3101, density: 0.78, withFlourish: true,
    });
    H.drawFantasyScript(ctx, lcx, 256, 172, {
      size: 11, color: '#475569', accentColor: '#1d4ed8', align: 'center', seed: 3102, density: 0.80,
    });
    H.drawFantasyScript(ctx, lcx, 280, 152, {
      size: 10.5, color: '#475569', accentColor: '#0284c7', align: 'center', seed: 3103, density: 0.74,
    });
  }
  if (H && typeof H.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, w * 0.5 + 24, 34, w * 0.5 - 48, h - 68, {
      size: 12,
      lineHeight: 24,
      lines: 9,
      color: '#2f3a4d',
      titleColor: '#1e3a8a',
      accentColor: '#3b82f6',
      seed: 3110,
      withHeader: true,
      withDivider: true,
      withInitialCrest: false,
      withWaxSeal: false,
    });
  }

  // 右下角细淡墨水渍与雪花小涂鸦
  ctx.fillStyle = 'rgba(22, 88, 235, 0.22)';
  ctx.beginPath();
  ctx.arc(w - 46, h - 38, 9, 0, Math.PI * 2);
  ctx.fill();

  return createCanvasTex(THREE, tracker, c);
}

/** 定制贴图 3：学院纹章星穹羊皮卷荣誉展画（提瓦特/枫丹风花体名录与皇家蓝火漆印） */
function createHonorRollTex(THREE, tracker, H) {
  const w = 384;
  const h = 480;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 皇家深蓝丝绒底衬 + 鎏金框线
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0d1f4b');
  bg.addColorStop(0.5, '#16357d');
  bg.addColorStop(1, '#0e2252');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(22, 22, w - 44, h - 44);

  // 顶部八芒雪晶校徽与鎏金提瓦特花体题铭
  const cx = w * 0.5;
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, 66, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 20 : 8;
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, 66 + Math.sin(a) * r);
    else ctx.lineTo(cx + Math.cos(a) * r, 66 + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();

  if (H && typeof H.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, cx, 114, w - 68, {
      size: 18, color: '#fef3c7', accentColor: '#e5c16b', align: 'center', seed: 3121, density: 0.78, withFlourish: true,
    });
    H.drawFantasyScript(ctx, cx, 138, w - 104, {
      size: 11, color: '#93c5fd', accentColor: '#e5c16b', align: 'center', seed: 3122, density: 0.72,
    });
  }

  // 羊皮纸提瓦特花体荣誉名录面板（首字星徽 + 皇家蓝鎏金火漆章）
  ctx.fillStyle = '#f8f2e4';
  ctx.fillRect(34, 156, w - 68, 288);
  ctx.strokeStyle = '#cfa968';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 156, w - 68, 288);

  if (H && typeof H.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 48, 172, w - 96, 256, {
      size: 13,
      lineHeight: 24,
      lines: 8,
      color: '#1e293b',
      titleColor: '#1645a8',
      accentColor: '#cfa968',
      seed: 3130,
      withHeader: true,
      withDivider: true,
      withInitialCrest: true,
      crestBg: '#1645a8',
      withWaxSeal: true,
      sealColor: '#1658eb',
    });
  }

  return createCanvasTex(THREE, tracker, c);
}

/** 定制贴图 4：阿斯拉冬日雪庭与钟塔古典油画（挂于廊道壁面） */
function createAcademyWinterPaintingTex(THREE, tracker) {
  const w = 384;
  const h = 288;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 冬日清澄蓝天与暖阳云霞
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  sky.addColorStop(0, '#2c5ba8');
  sky.addColorStop(0.48, '#7eb4e8');
  sky.addColorStop(1, '#eaf4ff');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // 远山雪峰
  ctx.fillStyle = '#bfd6f2';
  ctx.beginPath();
  ctx.moveTo(0, 190);
  ctx.lineTo(68, 128);
  ctx.lineTo(140, 166);
  ctx.lineTo(228, 108);
  ctx.lineTo(318, 152);
  ctx.lineTo(384, 122);
  ctx.lineTo(384, 288);
  ctx.lineTo(0, 288);
  ctx.closePath();
  ctx.fill();

  // 雪庭地面
  const snow = ctx.createLinearGradient(0, 188, 0, h);
  snow.addColorStop(0, '#e8f3ff');
  snow.addColorStop(1, '#c8ddf5');
  ctx.fillStyle = snow;
  ctx.fillRect(0, 188, w, h - 188);

  // 阿斯拉蓝白主塔与钟楼剪影
  ctx.fillStyle = '#f2f7ff';
  ctx.fillRect(156, 78, 54, 124);
  ctx.fillRect(92, 134, 68, 68);
  ctx.fillRect(206, 138, 76, 64);

  // 皇家蓝尖顶屋面
  ctx.fillStyle = '#1658eb';
  ctx.beginPath();
  ctx.moveTo(150, 78);
  ctx.lineTo(183, 24);
  ctx.lineTo(216, 78);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(86, 134);
  ctx.lineTo(126, 98);
  ctx.lineTo(164, 134);
  ctx.closePath();
  ctx.fill();

  // 鎏金钟盘
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(183, 106, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d4a64a';
  ctx.lineWidth = 3;
  ctx.stroke();

  // 覆雪雪松剪影
  const pines = [[46, 210, 42], [296, 206, 48], [336, 214, 38], [84, 216, 32]];
  for (let i = 0; i < pines.length; i++) {
    const [px, py, ph] = pines[i];
    ctx.fillStyle = '#254a54';
    ctx.beginPath();
    ctx.moveTo(px, py - ph);
    ctx.lineTo(px + ph * 0.42, py);
    ctx.lineTo(px - ph * 0.42, py);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(240, 249, 255, 0.72)';
    ctx.beginPath();
    ctx.moveTo(px, py - ph);
    ctx.lineTo(px + ph * 0.25, py - ph * 0.45);
    ctx.lineTo(px - ph * 0.25, py - ph * 0.45);
    ctx.closePath();
    ctx.fill();
  }

  return createCanvasTex(THREE, tracker, c);
}

/** 定制贴图 5：壁龛深蓝天鹅绒凹壁暗角与哥特内框纹理（取代平涂蓝板与小学生白直线） */
function createNicheVelvetBackTex(THREE, tracker) {
  const w = 256;
  const h = 512;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 深邃大教堂皇家蓝丝绒凹壁立体渐变（边缘加深、中上柔和聚光烘托白石浮雕）
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.44, 18, w * 0.5, h * 0.48, h * 0.56);
  bg.addColorStop(0.0, '#1e3e86');
  bg.addColorStop(0.45, '#132a63');
  bg.addColorStop(0.82, '#0c1c45');
  bg.addColorStop(1.0, '#07122e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 极细腻古典菱格织锦暗纹
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.065)';
  ctx.lineWidth = 1.2;
  for (let i = -h; i < w + h; i += 28) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + h * 0.5, h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, h);
    ctx.lineTo(i + h * 0.5, 0);
    ctx.stroke();
  }

  // 顶部凹拱柔和垂光晕
  const topGlow = ctx.createRadialGradient(w * 0.5, h * 0.14, 4, w * 0.5, h * 0.14, 110);
  topGlow.addColorStop(0, 'rgba(186, 230, 253, 0.22)');
  topGlow.addColorStop(1, 'rgba(186, 230, 253, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, w, h * 0.45);

  return createCanvasTex(THREE, tracker, c);
}

/** 3A Fresnel 冰晶切面折射材质（用于右壁龛水冰双晶礼冠圣器与冰系八座静室多面切割冰晶矿簇，零 import、零泄漏） */
function createFresnelIceCrystalMat(THREE, tracker, {
  coreColor = 0x2682f2,
  iceTint = 0x9be8ff,
  rimColor = 0xf0fbff,
  opacity = 0.88,
} = {}) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uCoreColor: { value: new THREE.Color(coreColor) },
      uIceTint: { value: new THREE.Color(iceTint) },
      uRimColor: { value: new THREE.Color(rimColor) },
      uOpacity: { value: opacity },
      uBoost: { value: 0.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying vec3 vWorldNormal;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalV = normalize(normalMatrix * normal);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uCoreColor;
      uniform vec3 uIceTint;
      uniform vec3 uRimColor;
      uniform float uOpacity;
      uniform float uBoost;
      uniform float uTime;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying vec3 vWorldNormal;
      varying vec3 vLocalPos;
      void main() {
        vec3 N = normalize(vNormalV);
        if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(vViewPos);
        vec3 WN = normalize(vWorldNormal);

        float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.2);
        float wave = 0.5 + 0.5 * sin(WN.x * 6.0 + WN.z * 5.0 + vLocalPos.y * 14.0 + uTime * 0.7);
        vec3 baseCol = mix(uCoreColor, uIceTint, 0.35 + wave * 0.42);
        float heart = pow(ndotv, 1.4) * 0.48 + 0.38;
        vec3 body = baseCol * (0.72 + heart * 0.80) + uIceTint * (0.20 + 0.22 * max(0.0, WN.y));

        vec3 L1 = normalize(vec3(-0.48, 0.78, 0.46));
        vec3 L2 = normalize(vec3(0.45, 0.48, 0.76));
        float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 40.0) * 1.35;
        float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 32.0) * 0.65;
        float sparkle = 0.90 + 0.10 * sin(uTime * 3.0 + WN.x * 8.5 - WN.z * 7.5);

        vec3 col = mix(body, uRimColor * 1.25, clamp(fresnel * 0.92, 0.0, 1.0));
        col += uRimColor * (spec1 + spec2) * sparkle;
        col *= (1.0 + uBoost * 0.65);

        float alpha = clamp(mix(0.48, 0.96, clamp(fresnel * 1.15 + spec1 * 0.50 + spec2 * 0.25, 0.0, 1.0)) * uOpacity, 0.28, 0.96);
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));
}

/** 构造简洁 3D 立体浮雕纹章铜盾（彻底替换不可读小字乱码铜牌！） */
function buildHeraldicBronzeShield(THREE, tracker, mats, motif = 'star') {
  const sg = new THREE.Group();

  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(-0.145, 0.13);
  shieldShape.lineTo(0.145, 0.13);
  shieldShape.lineTo(0.145, 0.01);
  shieldShape.quadraticCurveTo(0.138, -0.105, 0.0, -0.175);
  shieldShape.quadraticCurveTo(-0.138, -0.105, -0.145, 0.01);
  shieldShape.closePath();

  const outerGeo = tracker.geo(new THREE.ExtrudeGeometry(shieldShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  outerGeo.translate(0, 0, -0.011);
  const outerShield = new THREE.Mesh(outerGeo, mats.gold);
  sg.add(outerShield);

  const innerShape = new THREE.Shape();
  innerShape.moveTo(-0.115, 0.102);
  innerShape.lineTo(0.115, 0.102);
  innerShape.lineTo(0.115, 0.008);
  innerShape.quadraticCurveTo(0.108, -0.084, 0.0, -0.140);
  innerShape.quadraticCurveTo(-0.108, -0.084, -0.115, 0.008);
  innerShape.closePath();
  const innerGeo = tracker.geo(new THREE.ExtrudeGeometry(innerShape, {
    depth: 0.010,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
    curveSegments: 12,
  }));
  const innerEnamel = new THREE.Mesh(innerGeo, mats.royalBlue);
  innerEnamel.position.z = 0.010;
  sg.add(innerEnamel);

  // 立体浮雕金纹章（左侧星盘环纹 / 右侧水冰双晶纹）
  if (motif === 'armillary') {
    const ringA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.008, 6, 20)), mats.gold);
    ringA.position.set(0, -0.004, 0.024);
    const ringB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.006, 6, 16)), mats.gold);
    ringB.position.set(0, -0.004, 0.025);
    const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 0.010, 0.008)), mats.gold);
    bar.rotation.z = 0.62;
    bar.position.set(0, -0.004, 0.026);
    const core = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.018, 0)), mats.gold);
    core.scale.set(1, 1, 0.45);
    core.position.set(0, -0.004, 0.028);
    sg.add(ringA, ringB, bar, core);
  } else {
    const mainGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.046, 0)), mats.gold);
    mainGem.scale.set(0.68, 1.42, 0.36);
    mainGem.position.set(0, -0.006, 0.026);
    const wingL = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.028, 0)), mats.gold);
    wingL.scale.set(0.56, 1.25, 0.34);
    wingL.rotation.z = 0.48;
    wingL.position.set(-0.044, -0.016, 0.024);
    const wingR = wingL.clone();
    wingR.rotation.z = -0.48;
    wingR.position.x = 0.044;
    const crownBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.125, 0.014, 0.010)), mats.gold);
    crownBand.position.set(0, -0.068, 0.025);
    sg.add(mainGem, wingL, wingR, crownBand);
  }

  return sg;
}

/** 构造多面体尖顶切割冰晶单柱几何体（厚实六棱柱体 + 锐利棱锥晶尖，实体稳固绝非折伞细锥！） */
function buildFacetedCrystalShard(THREE, tracker, { radius = 0.06, bodyH = 0.28, tipH = 0.14 } = {}) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 0.88, radius * 1.06, bodyH, 6)), null);
  shaft.position.y = bodyH * 0.5;
  const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(radius * 0.88, tipH, 6)), null);
  tip.position.y = bodyH + tipH * 0.5;
  g.add(shaft, tip);
  return { group: g, meshes: [shaft, tip] };
}

/** 精工机械浑天仪倒角刻度齿环（Notched Degree Ring · 单批次 ExtrudeGeometry 倒角齿圈） */
function buildCloisterNotchedRingGeo(THREE, tracker, {
  outerR = 0.34,
  innerR = 0.305,
  depth = 0.020,
  notches = 28,
  notchLen = 0.015,
  bevel = 0.0038,
} = {}) {
  const sh = new THREE.Shape();
  const step = (Math.PI * 2) / notches;
  const majorEvery = Math.max(1, Math.round(notches / 4));
  for (let i = 0; i < notches; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.28;
    const a2 = a0 + step * 0.36;
    const a3 = a0 + step * 0.64;
    const a4 = a0 + step * 0.72;
    const tipR = outerR + (i % majorEvery === 0 ? notchLen * 1.45 : notchLen);
    const pts = [
      [Math.cos(a0) * outerR, Math.sin(a0) * outerR],
      [Math.cos(a1) * outerR, Math.sin(a1) * outerR],
      [Math.cos(a2) * tipR, Math.sin(a2) * tipR],
      [Math.cos(a3) * tipR, Math.sin(a3) * tipR],
      [Math.cos(a4) * outerR, Math.sin(a4) * outerR],
    ];
    for (let k = 0; k < pts.length; k++) {
      if (i === 0 && k === 0) sh.moveTo(pts[k][0], pts[k][1]);
      else sh.lineTo(pts[k][0], pts[k][1]);
    }
  }
  sh.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, Math.max(0.018, innerR), 0, Math.PI * 2, true);
  sh.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments: 28,
  });
  geo.translate(0, 0, -depth * 0.5);
  return tracker.geo(geo);
}

/** 精工机械浑天仪倒角镂空啮合齿轮（Beveled Gear · 水平 XZ 盘面，支持减重圆孔） */
function buildCloisterBeveledGearGeo(THREE, tracker, {
  pitchR = 0.18,
  teeth = 20,
  toothDepth = 0.020,
  thickness = 0.018,
  boreR = 0.028,
  cutouts = 5,
  bevel = 0.0035,
} = {}) {
  const sh = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  const rRoot = Math.max(boreR + 0.015, pitchR - toothDepth * 0.55);
  const rTip = pitchR + toothDepth * 0.45;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.66;
    const a4 = a0 + step * 0.78;
    const pts = [
      [Math.cos(a0) * rRoot, Math.sin(a0) * rRoot],
      [Math.cos(a1) * rRoot, Math.sin(a1) * rRoot],
      [Math.cos(a2) * rTip, Math.sin(a2) * rTip],
      [Math.cos(a3) * rTip, Math.sin(a3) * rTip],
      [Math.cos(a4) * rRoot, Math.sin(a4) * rRoot],
    ];
    for (let k = 0; k < pts.length; k++) {
      if (i === 0 && k === 0) sh.moveTo(pts[k][0], pts[k][1]);
      else sh.lineTo(pts[k][0], pts[k][1]);
    }
  }
  sh.closePath();
  if (boreR > 0.005) {
    const bore = new THREE.Path();
    bore.absarc(0, 0, boreR, 0, Math.PI * 2, true);
    sh.holes.push(bore);
  }
  if (cutouts >= 3) {
    const midR = (boreR + rRoot) * 0.52;
    const maxHoleR = Math.min((rRoot - boreR) * 0.26, midR * Math.sin(Math.PI / cutouts) * 0.62);
    if (maxHoleR >= 0.010) {
      for (let c = 0; c < cutouts; c++) {
        const ca = (c / cutouts) * Math.PI * 2;
        const ch = new THREE.Path();
        ch.absarc(Math.cos(ca) * midR, Math.sin(ca) * midR, maxHoleR, 0, Math.PI * 2, true);
        sh.holes.push(ch);
      }
    }
  }
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, -thickness * 0.5, 0);
  return tracker.geo(geo);
}

/**
 * 构建单座：非镜像 3A 学院圣器雪瓷哥特壁龛
 * - variant === 'armillary'（左壁龛）：厚重雪瓷雕花台座 + 双色拉丝古铜 (#B8964E) × 深蓝淬火精钢 (#232D3F) 刻度齿环机械浑天仪 + 摊开镀金法典 + 立体纹章铜盾
 * - variant === 'crown_reliquary'（右壁龛）：厚重雪瓷雕花台座 + 皇家蓝金圣座 + Fresnel 切面水冰双晶礼冠圣器 + 立体纹章铜盾
 */
function buildRelicSanctuaryNiche(THREE, tracker, H, worldTex, mats, {
  variant = 'armillary',
  accentColor = 0x7dd3fc,
  seed = 1,
} = {}) {
  const root = new THREE.Group();

  // 接地接触阴影
  root.add(H.createContactShadowDecal(tracker, {
    w: 0.98,
    d: 0.76,
    opacity: 0.34,
    y: 0.009,
    shape: 'rect',
  }));

  // 1. 全高落地尖拱深蓝天鹅绒凹背（精炼宽 0.78m，确保在 ±2.10 位距中门与 ±3.25 柱墩均留净空，零穿模！）+ 哥特三叶尖饰拱顶
  const nicheShape = new THREE.Shape();
  nicheShape.moveTo(-0.39, 0.0);
  nicheShape.lineTo(-0.39, 2.72);
  nicheShape.quadraticCurveTo(-0.39, 3.30, 0, 3.52);
  nicheShape.quadraticCurveTo(0.39, 3.30, 0.39, 2.72);
  nicheShape.lineTo(0.39, 0.0);
  nicheShape.closePath();
  const backGeo = tracker.geo(new THREE.ShapeGeometry(nicheShape, 28));
  {
    const bp = backGeo.attributes.position;
    const bu = backGeo.attributes.uv;
    for (let i = 0; i < bp.count; i++) {
      bu.setXY(i, (bp.getX(i) + 0.39) / 0.78, bp.getY(i) / 3.52);
    }
    bu.needsUpdate = true;
  }
  const nicheVelvetTex = createNicheVelvetBackTex(THREE, tracker);
  const nicheBackMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: nicheVelvetTex ? 0xffffff : 0x132c68,
    ...(nicheVelvetTex ? { map: nicheVelvetTex } : {}),
    roughness: 0.86,
    metalness: 0.04,
  }));
  const backPanel = new THREE.Mesh(backGeo, nicheBackMat);
  backPanel.position.set(0, 0, -0.22);
  root.add(backPanel);

  // 哥特三叶弧顶石肋 + 顶心金星
  const trefoilArcs = [
    new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.37, 2.72, -0.15),
      new THREE.Vector3(-0.34, 3.04, -0.15),
      new THREE.Vector3(-0.17, 3.08, -0.15)
    ),
    new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.17, 3.08, -0.15),
      new THREE.Vector3(0.0, 3.44, -0.15),
      new THREE.Vector3(0.17, 3.08, -0.15)
    ),
    new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.17, 3.08, -0.15),
      new THREE.Vector3(0.34, 3.04, -0.15),
      new THREE.Vector3(0.37, 2.72, -0.15)
    ),
  ];
  for (let i = 0; i < trefoilArcs.length; i++) {
    root.add(new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(trefoilArcs[i], 18, 0.020, 8, false)),
      mats.porcelainMarble
    ));
  }
  [[-0.17, 3.08], [0.17, 3.08]].forEach(([cx, cy]) => {
    const cuspBud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 10, 8)), mats.porcelainStone);
    cuspBud.position.set(cx, cy, -0.14);
    root.add(cuspBud);
  });
  const archApexBoss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.034, 0)), mats.gold);
  archApexBoss.scale.set(0.82, 1.25, 0.45);
  archApexBoss.position.set(0, 3.24, -0.14);
  root.add(archApexBoss);

  // 全高落地雪瓷哥特尖拱外框 + 左右实心柱础（总外宽 1.00m，彻底杜绝切入中门拱框与 ±3.25 柱墩！）
  const nicheArch = H.createExtrudedGothicArch(tracker, {
    width: 0.78,
    height: 3.62,
    frameWidth: 0.11,
    depth: 0.26,
    springRatio: 0.745,
    color: 0xf2f7fe,
    accentColor: 0xe5c16b,
    tracery: false,
    stainedGlass: false,
    pillarBases: false,
    withShadow: false,
  });
  if (typeof mats.applyPureMarbleArch === 'function') {
    mats.applyPureMarbleArch(nicheArch);
  }
  nicheArch.position.set(0, 0.0, -0.14);
  root.add(nicheArch);

  const jambFootGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.16, 0.32));
  const jambPlinthGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.24, 0.28));
  [-0.44, 0.44].forEach((jx) => {
    const jf = new THREE.Mesh(jambFootGeo, mats.porcelainStone);
    jf.position.set(jx, 0.08, -0.12);
    const jp = new THREE.Mesh(jambPlinthGeo, mats.porcelainMarble);
    jp.position.set(jx, 0.26, -0.12);
    root.add(jf, jp);
  });

  // 2. 厚重雪瓷雕花分层台座（注入反塑料垂直凹槽 AO）+ 3D 立体浮雕纹章铜盾
  const applyAO = (geo, opts = {}) => {
    if (H && typeof H.applyVerticalCavityAO === 'function' && geo) {
      H.applyVerticalCavityAO(geo, { shadowColor: 0x586f96, maxDarken: 0.34, ...opts });
    }
    return geo;
  };
  const pedSubFoot = new THREE.Mesh(applyAO(tracker.geo(new THREE.BoxGeometry(0.76, 0.14, 0.60)), { bottomBand: 0.45, bottomStrength: 0.26 }), mats.porcelainStoneAO || mats.porcelainStone);
  pedSubFoot.position.set(0, 0.07, 0.04);
  const pedDie = new THREE.Mesh(applyAO(tracker.geo(new THREE.BoxGeometry(0.64, 0.80, 0.50)), { bottomBand: 0.20, bottomStrength: 0.22, topBand: 0.18, topStrength: 0.18 }), mats.carraraSculptAO || mats.porcelainMarble);
  pedDie.position.set(0, 0.54, 0.04);
  pedDie.castShadow = true;
  pedDie.receiveShadow = true;
  const pedFlute = new THREE.Mesh(applyAO(tracker.geo(new THREE.BoxGeometry(0.50, 0.58, 0.525)), { bottomBand: 0.24, bottomStrength: 0.22, topBand: 0.24, topStrength: 0.20 }), mats.porcelainStoneAO || mats.porcelainStone);
  pedFlute.position.set(0, 0.54, 0.04);
  const pedBlueBelt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.67, 0.042, 0.53)), mats.royalBlue);
  pedBlueBelt.position.set(0, 0.945, 0.04);
  const pedCapMid = new THREE.Mesh(applyAO(tracker.geo(new THREE.BoxGeometry(0.71, 0.09, 0.56)), { bottomBand: 0.40, bottomStrength: 0.24, downwardStrength: 0.26 }), mats.porcelainStoneAO || mats.porcelainStone);
  pedCapMid.position.set(0, 1.005, 0.04);
  const pedCapTop = new THREE.Mesh(applyAO(tracker.geo(new THREE.BoxGeometry(0.75, 0.11, 0.60)), { bottomBand: 0.40, bottomStrength: 0.24, downwardStrength: 0.28 }), mats.carraraSculptAO || mats.porcelainMarble);
  pedCapTop.position.set(0, 1.10, 0.04);
  const pedGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.024, 0.58)), mats.gold);
  pedGoldLine.position.set(0, 1.045, 0.04);
  root.add(pedSubFoot, pedDie, pedFlute, pedBlueBelt, pedCapMid, pedCapTop, pedGoldLine);

  // 正面立体浮雕纹章铜盾（零不可读小字乱码贴图！）
  const shield = buildHeraldicBronzeShield(THREE, tracker, mats, variant === 'armillary' ? 'armillary' : 'crown');
  shield.position.set(0, 0.56, 0.322);
  root.add(shield);

  // 3. 左右非镜像 3A 学院圣器雕塑主体（稳落于台座顶 y = 1.155）
  const relicGroup = new THREE.Group();
  relicGroup.position.set(0, 1.155, 0.04);
  root.add(relicGroup);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: accentColor,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0, 0.72, -0.06);
  halo.scale.set(0.84, 0.96, 1);
  relicGroup.add(halo);

  let animTick = null;

  if (variant === 'armillary') {
    // --- 左壁龛圣器：双色拉丝古铜黄铜 (#C8A458) × 冷钴蓝淬火精钢 (#28426B, roughness 0.28) 刻度齿环机械浑天仪 + 摊开镀金魔法典籍 ---
    const antiqueBrassMat = mats.antiqueBrass || tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc8a458,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.18,
      roughness: 0.27,
      metalness: 0.86,
      envMapIntensity: 1.38,
    }));
    const bluedSteelMat = mats.bluedSteel || tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x28426b,
      emissive: new THREE.Color(0x132644),
      emissiveIntensity: 0.22,
      roughness: 0.28,
      metalness: 0.84,
      envMapIntensity: 1.48,
    }));
    const cageWireMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x28426b,
      emissive: new THREE.Color(0x132644),
      emissiveIntensity: 0.20,
      roughness: 0.29,
      metalness: 0.84,
      envMapIntensity: 1.42,
      wireframe: true,
    }));
    const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x52321e,
      roughness: 0.56,
      metalness: 0.06,
    }));

    // 3a. 精工双色机械浑天仪（偏左后方稳立 x = -0.04, z = -0.04，高度充盈整个尖拱壁龛！）
    const armRig = new THREE.Group();
    armRig.position.set(-0.04, 0, -0.04);

    // 阶梯车旋拉丝古铜基座 + 三向淬火蓝钢雕塑卷爪足
    const footLathe = new THREE.Mesh(
      tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.22, 0.0),
        new THREE.Vector2(0.21, 0.04),
        new THREE.Vector2(0.15, 0.09),
        new THREE.Vector2(0.065, 0.17),
        new THREE.Vector2(0.095, 0.24),
        new THREE.Vector2(0.055, 0.31),
        new THREE.Vector2(0.078, 0.37),
        new THREE.Vector2(0.002, 0.39),
      ], 20)),
      antiqueBrassMat
    );
    armRig.add(footLathe);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + Math.PI / 6;
      const ca = Math.cos(a), sa = Math.sin(a);
      const claw = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
          new THREE.Vector3(ca * 0.07, 0.20, sa * 0.07),
          new THREE.Vector3(ca * 0.19, 0.11, sa * 0.19),
          new THREE.Vector3(ca * 0.24, 0.025, sa * 0.24),
        ]), 10, 0.018, 6, false)),
        bluedSteelMat
      );
      armRig.add(claw);
    }

    // 底座精工倒角啮合齿轮盘（20 齿古铜镂空主齿盘 + 3 枚 10 齿淬火蓝钢行星齿轮 + 六角紧固铜螺栓）
    const gearBaseY = 0.365;
    const masterGear = new THREE.Mesh(
      buildCloisterBeveledGearGeo(THREE, tracker, { pitchR: 0.175, teeth: 20, toothDepth: 0.019, thickness: 0.018, boreR: 0.036, cutouts: 5, bevel: 0.0035 }),
      antiqueBrassMat
    );
    masterGear.position.y = gearBaseY;
    const gearSpindleHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.044, 0.09, 14)), bluedSteelMat);
    gearSpindleHub.position.y = gearBaseY + 0.028;
    armRig.add(masterGear, gearSpindleHub);
    const nichePinionGeo = buildCloisterBeveledGearGeo(THREE, tracker, { pitchR: 0.074, teeth: 10, toothDepth: 0.016, thickness: 0.019, boreR: 0.016, cutouts: 0, bevel: 0.003 });
    const nichePinions = [];
    for (let p = 0; p < 3; p++) {
      const pa = (p / 3) * Math.PI * 2 + 0.35;
      const pin = new THREE.Mesh(nichePinionGeo, p % 2 === 0 ? bluedSteelMat : antiqueBrassMat);
      pin.position.set(Math.cos(pa) * 0.195, gearBaseY + 0.014, Math.sin(pa) * 0.195);
      const pinAxle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.014, 0.038, 8)), bluedSteelMat);
      pinAxle.position.copy(pin.position);
      armRig.add(pin, pinAxle);
      nichePinions.push(pin);
    }
    const boltGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.012, 6));
    for (let b = 0; b < 6; b++) {
      const ba = (b / 6) * Math.PI * 2;
      const bolt = new THREE.Mesh(boltGeo, antiqueBrassMat);
      bolt.position.set(Math.cos(ba) * 0.19, 0.045, Math.sin(ba) * 0.19);
      armRig.add(bolt);
    }

    // 承托外环的深蓝淬火精钢弧形实体子午支架（Cradle Bracket）
    const cradleY = 0.86;
    const cradleR = 0.415;
    const cradleArc = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(cradleR, 0.018, 8, 28, Math.PI * 1.15)),
      bluedSteelMat
    );
    cradleArc.position.set(0, cradleY, 0);
    cradleArc.rotation.z = -Math.PI * 1.075;
    armRig.add(cradleArc);

    // 水平倒角刻度地平圈（拉丝古铜 #B8964E 刻度齿圈 + 四方蓝钢/古铜双色角撑连接底座）
    const horizonRing = new THREE.Mesh(
      buildCloisterNotchedRingGeo(THREE, tracker, { outerR: 0.405, innerR: 0.365, depth: 0.020, notches: 32, notchLen: 0.015, bevel: 0.0038 }),
      antiqueBrassMat
    );
    horizonRing.rotation.x = Math.PI * 0.5;
    horizonRing.position.set(0, cradleY, 0);
    armRig.add(horizonRing);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const ca = Math.cos(a), sa = Math.sin(a);
      const brace = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
          new THREE.Vector3(ca * 0.07, 0.36, sa * 0.07),
          new THREE.Vector3(ca * 0.28, 0.54, sa * 0.28),
          new THREE.Vector3(ca * 0.39, cradleY, sa * 0.39),
        ]), 12, 0.012, 6, false)),
        k % 2 === 0 ? bluedSteelMat : antiqueBrassMat
      );
      armRig.add(brace);
    }

    // 多环双色精密刻度齿环转动天球核心（古铜子午齿圈 + 蓝钢正交齿圈 + 古铜黄道齿带 + 蓝钢游标环 + 游星细轨 + 蓝钢晶笼）
    const sphereCore = new THREE.Group();
    sphereCore.position.set(0, cradleY, 0);
    sphereCore.rotation.z = 0.41; // 23.5° 黄赤交角！

    const meridianA = new THREE.Mesh(
      buildCloisterNotchedRingGeo(THREE, tracker, { outerR: 0.348, innerR: 0.312, depth: 0.018, notches: 28, notchLen: 0.014, bevel: 0.0035 }),
      antiqueBrassMat
    );
    const meridianB = new THREE.Mesh(
      buildCloisterNotchedRingGeo(THREE, tracker, { outerR: 0.322, innerR: 0.288, depth: 0.017, notches: 24, notchLen: 0.013, bevel: 0.0032 }),
      bluedSteelMat
    );
    meridianB.rotation.y = Math.PI * 0.5;
    const eclipticBand = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.282, 0.282, 0.056, 32, 1, true)),
      tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xc8a458,
        emissive: new THREE.Color(0x5c4218),
        emissiveIntensity: 0.18,
        roughness: 0.27,
        metalness: 0.86,
        envMapIntensity: 1.38,
        side: THREE.DoubleSide,
      }))
    );
    eclipticBand.rotation.x = 0.42;
    const innerOrbit = new THREE.Mesh(
      buildCloisterNotchedRingGeo(THREE, tracker, { outerR: 0.228, innerR: 0.204, depth: 0.013, notches: 20, notchLen: 0.010, bevel: 0.0026 }),
      bluedSteelMat
    );
    innerOrbit.rotation.x = Math.PI * 0.5;
    // 12 枚黄道双色星辰铆钉（古铜与蓝钢交替）
    for (let s = 0; s < 12; s++) {
      const sa = (s / 12) * Math.PI * 2;
      const dot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.011, 6, 6)), s % 2 === 0 ? antiqueBrassMat : bluedSteelMat);
      dot.position.set(Math.cos(sa) * 0.285, 0, Math.sin(sa) * 0.285);
      eclipticBand.add(dot);
    }
    // 游星细铜丝轨道与微型游星球
    const nicheOrbitWire = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.172, 0.0045, 6, 28)), antiqueBrassMat);
    nicheOrbitWire.rotation.x = Math.PI * 0.38;
    const nichePlanet = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 10, 8)), antiqueBrassMat);
    nichePlanet.position.set(0.172, 0, 0);
    nicheOrbitWire.add(nichePlanet);
    // 贯穿天球的斜向古铜星轴指针
    const axisRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.88, 8)), antiqueBrassMat);
    const axisTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.026, 0.085, 6)), antiqueBrassMat);
    axisTip.position.y = 0.46;
    const axisTail = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 6)), bluedSteelMat);
    axisTail.position.y = -0.44;
    // 中心深蓝天球晶核 + 深蓝精钢几何线框笼
    const celestialMat = createFresnelIceCrystalMat(THREE, tracker, {
      coreColor: 0x2563eb,
      iceTint: 0x7dd3fc,
      rimColor: 0xe6f8ff,
      opacity: 0.88,
    });
    const celestialOrb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.095, 2)), celestialMat);
    const coreGeoCage = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.112, 0)), cageWireMat);
    sphereCore.add(meridianA, meridianB, eclipticBand, innerOrbit, nicheOrbitWire, axisRod, axisTip, axisTail, celestialOrb, coreGeoCage);
    armRig.add(sphereCore);
    relicGroup.add(armRig);

    // 3b. 台座右前方：摊开的镀金精装魔导法典（与星盘仪非对称高低错落，极富学院质感！）
    const codexGroup = new THREE.Group();
    codexGroup.position.set(0.18, 0.0, 0.16);
    codexGroup.rotation.y = -0.34;
    const standSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.032, 0.22)), walnutMat);
    standSlope.position.set(0, 0.048, 0);
    standSlope.rotation.x = 0.34;
    const standLegL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.068, 0.16)), walnutMat);
    standLegL.position.set(-0.11, 0.034, -0.02);
    const standLegR = standLegL.clone();
    standLegR.position.x = 0.11;
    const bookRig = new THREE.Group();
    bookRig.position.set(0, 0.068, 0.005);
    bookRig.rotation.x = 0.34;
    const coverL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.012, 0.22)), mats.royalBlue);
    coverL.position.set(-0.082, 0.008, 0);
    coverL.rotation.z = 0.10;
    const coverR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.012, 0.22)), mats.royalBlue);
    coverR.position.set(0.082, 0.008, 0);
    coverR.rotation.z = -0.10;
    const goldSpine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.225, 8)), mats.gold);
    goldSpine.rotation.x = Math.PI * 0.5;
    goldSpine.position.y = 0.006;
    const noteTex = createDualMagicNotesTex(THREE, tracker, H);
    const pageMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(noteTex ? { map: noteTex } : { color: 0xf7eed6 }),
      roughness: 0.76,
    }));
    const pageL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.145, 0.018, 0.20)), pageMat);
    pageL.position.set(-0.076, 0.020, 0);
    pageL.rotation.z = 0.10;
    const pageR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.145, 0.018, 0.20)), pageMat);
    pageR.position.set(0.076, 0.020, 0);
    pageR.rotation.z = -0.10;
    const goldClasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.016, 0.026, 0.055)), mats.gold);
    goldClasp.position.set(0.152, 0.016, 0.02);
    bookRig.add(coverL, coverR, goldSpine, pageL, pageR, goldClasp);
    codexGroup.add(standSlope, standLegL, standLegR, bookRig);
    relicGroup.add(codexGroup);

    animTick = (elapsed, boost, nightBoost) => {
      const rate = 0.28 + boost * 1.15;
      sphereCore.rotation.y = elapsed * rate + seed;
      eclipticBand.rotation.z = Math.sin(elapsed * 0.45 + seed) * 0.18;
      nicheOrbitWire.rotation.z = -elapsed * (0.58 + boost * 1.2) + seed;
      masterGear.rotation.y = elapsed * (0.26 + boost * 0.95) + seed;
      for (let i = 0; i < nichePinions.length; i++) {
        nichePinions[i].rotation.y = -elapsed * (0.26 + boost * 0.95) * (20 / 10) - seed;
      }
      celestialMat.uniforms.uTime.value = elapsed;
      celestialMat.uniforms.uBoost.value = nightBoost * 0.45 + boost * 0.95;
    };
  } else {
    // --- 右壁龛圣器：精雕皇家蓝金圣座 + Fresnel 切面水冰双晶礼冠圣器（严格零浮空圆环！） ---
    const crystalWaterMat = createFresnelIceCrystalMat(THREE, tracker, {
      coreColor: 0x1658eb,
      iceTint: 0x67d4fc,
      rimColor: 0xecfbff,
      opacity: 0.92,
    });
    const crystalIceMat = createFresnelIceCrystalMat(THREE, tracker, {
      coreColor: 0x4ca6f8,
      iceTint: 0xd0f4ff,
      rimColor: 0xffffff,
      opacity: 0.88,
    });

    // 3a. 精雕皇家蓝金圣座（八角雪瓷阶梯基台 + 鎏金四爪托盘 + 深蓝天鹅绒垫枕 + 实体金花柱托）
    const reliquaryBase = new THREE.Mesh(
      applyAO(tracker.geo(new THREE.CylinderGeometry(0.26, 0.31, 0.14, 8)), { bottomBand: 0.35, bottomStrength: 0.24 }),
      mats.carraraSculptAO || mats.porcelainMarble
    );
    reliquaryBase.rotation.y = Math.PI / 8;
    reliquaryBase.position.y = 0.07;

    const goldCollarLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.27, 0.015, 8, 8)), mats.gold);
    goldCollarLow.rotation.set(Math.PI * 0.5, 0, Math.PI / 8);
    goldCollarLow.position.y = 0.145;

    const royalStem = new THREE.Mesh(
      tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.002, 0.14),
        new THREE.Vector2(0.23, 0.14),
        new THREE.Vector2(0.16, 0.24),
        new THREE.Vector2(0.11, 0.36),
        new THREE.Vector2(0.18, 0.48),
        new THREE.Vector2(0.27, 0.56),
        new THREE.Vector2(0.25, 0.60),
        new THREE.Vector2(0.002, 0.60),
      ], 16)),
      mats.gold
    );

    // 皇家蓝天鹅绒软枕（稳托水冰双晶礼冠）
    const velvetPillow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.24, 0.095, 16)), mats.royalBlueVelvet);
    velvetPillow.position.y = 0.64;
    const pillowGoldTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.235, 0.013, 8, 24)), mats.gold);
    pillowGoldTrim.rotation.x = Math.PI * 0.5;
    pillowGoldTrim.position.y = 0.61;
    // 4 根弧形鎏金托翼紧抱天鹅绒圣座
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const ca = Math.cos(a), sa = Math.sin(a);
      const strut = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
          new THREE.Vector3(ca * 0.24, 0.15, sa * 0.24),
          new THREE.Vector3(ca * 0.19, 0.38, sa * 0.19),
          new THREE.Vector3(ca * 0.26, 0.60, sa * 0.26),
        ]), 10, 0.015, 6, false)),
        mats.gold
      );
      relicGroup.add(strut);
    }
    relicGroup.add(reliquaryBase, goldCollarLow, royalStem, velvetPillow, pillowGoldTrim);

    // 3b. 实体镶嵌水冰双晶礼冠圣器（稳稳安放于 y = 0.68 圣座之上，绝无浮空圆环！）
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 0.68, 0);

    // 鎏金精雕礼冠底箍 + 8 瓣哥特尖饰金齿
    const circlet = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.185, 0.172, 0.075, 16, 1, true)), mats.gold);
    circlet.position.y = 0.04;
    const circletRimBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.175, 0.014, 8, 24)), mats.gold);
    circletRimBot.rotation.x = Math.PI * 0.5;
    circletRimBot.position.y = 0.008;
    const circletRimTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.188, 0.012, 8, 24)), mats.gold);
    circletRimTop.rotation.x = Math.PI * 0.5;
    circletRimTop.position.y = 0.078;
    crownGroup.add(circlet, circletRimBot, circletRimTop);

    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const fleuronH = k % 2 === 0 ? 0.145 : 0.095;
      const fleuron = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.024, fleuronH, 4)), mats.gold);
      fleuron.position.set(ca * 0.184, 0.078 + fleuronH * 0.5, sa * 0.184);
      fleuron.rotation.y = -a + Math.PI * 0.25;
      const pearl = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.014, 8, 6)), crystalIceMat);
      pearl.position.set(ca * 0.184, 0.078 + fleuronH + 0.01, sa * 0.184);
      crownGroup.add(fleuron, pearl);
    }

    // 4 道拱起交汇于顶端的鎏金圣冠拱梁（实体托住核心圣晶，庄严高贵！）
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.182, 0.078, sa * 0.182),
        new THREE.Vector3(ca * 0.21, 0.26, sa * 0.21),
        new THREE.Vector3(ca * 0.10, 0.44, sa * 0.10),
        new THREE.Vector3(0, 0.50, 0),
      ]);
      crownGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(archCurve, 14, 0.011, 6, false)), mats.gold));
    }

    // 中心高耸通透切面皇家蓝水系主圣晶（坐落于冠心底座）+ 两侧斜出冰晶羽棱簇
    const mainSpire = buildFacetedCrystalShard(THREE, tracker, { radius: 0.072, bodyH: 0.40, tipH: 0.22 });
    mainSpire.meshes.forEach((m) => { m.material = crystalWaterMat; });
    mainSpire.group.position.set(0, 0.02, 0);
    crownGroup.add(mainSpire.group);

    const sideCrystalSpecs = [
      { x: -0.095, z: 0.02, rz: 0.30, rx: 0.08, r: 0.044, bh: 0.24, th: 0.14, mat: crystalIceMat },
      { x: 0.095,  z: 0.02, rz: -0.30, rx: 0.08, r: 0.044, bh: 0.24, th: 0.14, mat: crystalIceMat },
      { x: -0.055, z: -0.07, rz: 0.18, rx: -0.22, r: 0.038, bh: 0.20, th: 0.12, mat: crystalWaterMat },
      { x: 0.055,  z: -0.07, rz: -0.18, rx: -0.22, r: 0.038, bh: 0.20, th: 0.12, mat: crystalWaterMat },
      { x: 0.0,    z: 0.085, rz: 0.0, rx: 0.24, r: 0.036, bh: 0.18, th: 0.11, mat: crystalIceMat },
    ];
    for (let i = 0; i < sideCrystalSpecs.length; i++) {
      const sc = sideCrystalSpecs[i];
      const sh = buildFacetedCrystalShard(THREE, tracker, { radius: sc.r, bodyH: sc.bh, tipH: sc.th });
      sh.meshes.forEach((m) => { m.material = sc.mat; });
      sh.group.position.set(sc.x, 0.02, sc.z);
      sh.group.rotation.set(sc.rx, i * 0.5, sc.rz);
      crownGroup.add(sh.group);
    }

    // 冠顶鎏金十字星结（实体焊接于主圣晶顶前）
    const apexCrossV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.11, 0.016)), mats.gold);
    apexCrossV.position.set(0, 0.67, 0);
    const apexCrossH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.072, 0.016, 0.016)), mats.gold);
    apexCrossH.position.set(0, 0.69, 0);
    crownGroup.add(apexCrossV, apexCrossH);
    relicGroup.add(crownGroup);

    animTick = (elapsed, boost, nightBoost) => {
      crystalWaterMat.uniforms.uTime.value = elapsed;
      crystalIceMat.uniforms.uTime.value = elapsed + 1.3;
      const bVal = nightBoost * 0.42 + boost * 0.92;
      crystalWaterMat.uniforms.uBoost.value = bVal;
      crystalIceMat.uniforms.uBoost.value = bVal;
    };
  }

  let pulseTimer = 0;

  return {
    group: root,
    triggerInspect() {
      pulseTimer = 3.2;
    },
    update(dt, elapsed, env) {
      if (pulseTimer > 0) pulseTimer = Math.max(0, pulseTimer - dt);
      const boost = pulseTimer > 0 ? Math.sin(Math.min(1, pulseTimer / 3.2) * Math.PI) : 0;
      const nightBoost = ((env && env.nightFactor) || 0) * 0.24 + ((env && env.duskFactor) || 0) * 0.14;

      if (animTick) animTick(elapsed, boost, nightBoost);
      haloMat.opacity = Math.min(0.58, 0.10 + nightBoost * 0.22 + boost * 0.38);
      const sc = 0.84 + boost * 0.32 + Math.sin(elapsed * 1.8 + seed) * 0.03;
      halo.scale.set(sc, sc * 1.12, 1);
    },
  };
}

/**
 * 构建优雅轻盈的哥特雪瓷与胡桃木独立研习边几（从紧贴前石栏移至左落地窗下长凳旁！）
 * 承载：精装带书带教材书堆 + 摊开双系手记 + 切面钴蓝墨水瓶与细腻羽毛笔
 */
function buildHeroStudySideTableAssembly(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x563522,
    roughness: 0.56,
    metalness: 0.08,
  }));

  // 1. 紧凑接地接触阴影
  root.add(H.createContactShadowDecal(tracker, {
    w: 1.02,
    d: 0.60,
    opacity: 0.38,
    y: 0.009,
    shape: 'rect',
  }));

  // 2. 按 1.65m 主角人体工学重校写字边几（宽 0.90m × 深 0.48m × 高 0.76m，车旋花瓶桌腿 + 哥特围裙线脚！）
  const turnedLegProfile = [
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.034, 0.06),
    new THREE.Vector2(0.026, 0.14),
    new THREE.Vector2(0.035, 0.22),
    new THREE.Vector2(0.027, 0.34),
    new THREE.Vector2(0.038, 0.48),
    new THREE.Vector2(0.029, 0.58),
    new THREE.Vector2(0.036, 0.68),
  ];
  const turnedLegGeo = tracker.geo(new THREE.LatheGeometry(turnedLegProfile, 14));
  [[-0.37, -0.17], [0.37, -0.17], [-0.37, 0.17], [0.37, 0.17]].forEach(([lx, lz]) => {
    const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.046, 0.065, 10)), mats.gold);
    foot.position.set(lx, 0.032, lz);
    const leg = new THREE.Mesh(turnedLegGeo, walnutMat);
    leg.position.set(lx, 0.04, lz);
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.035, 0.008, 6, 14)), mats.gold);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(lx, 0.65, lz);
    const legAo = H.createContactShadowDecal(tracker, {
      w: 0.18,
      d: 0.18,
      opacity: 0.36,
      y: 0.010,
      shape: 'oval',
      color: 0x0d162a,
    });
    legAo.position.set(lx, 0.010, lz);
    root.add(foot, leg, collar, legAo);
  });

  // 下层书物托隔板与金边
  const lowerShelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.030, 0.36)), walnutMat);
  lowerShelf.position.y = 0.22;
  const lowerShelfGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.79, 0.010, 0.37)), mats.gold);
  lowerShelfGold.position.y = 0.22;
  // 边几桌面：哥特雕花围裙 + 胡桃木厚框 + 雪瓷嵌石台面 + 细金边线
  const apron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.082, 0.40)), walnutMat);
  apron.position.y = 0.675;
  const apronGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.835, 0.014, 0.415)), mats.gold);
  apronGold.position.y = 0.635;
  const topFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.90, 0.044, 0.48)), walnutMat);
  topFrame.position.y = 0.735;
  const topMarbleInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.80, 0.012, 0.39)), mats.porcelainMarble);
  topMarbleInlay.position.y = 0.760;
  const topGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.91, 0.015, 0.49)), mats.gold);
  topGoldTrim.position.y = 0.720;
  root.add(lowerShelf, lowerShelfGold, apron, apronGold, topFrame, topMarbleInlay, topGoldTrim);

  const tableY = 0.768;

  // 3. 边几左侧：精装教材书叠 + 牛皮书带
  const bookstack = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: true,
    leaning: 0,
    scale: 0.64,
    seed: 19,
    withShadow: false,
  });
  bookstack.position.set(-0.27, tableY, -0.02);
  bookstack.rotation.y = 0.18;
  root.add(bookstack);

  // 4. 边几中央：摊开的水/冰双修魔法阵手写笔记
  const noteRig = new THREE.Group();
  noteRig.position.set(0.04, tableY, 0.02);
  noteRig.rotation.y = -0.10;

  const noteCoverL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.19, 0.012, 0.26)), mats.royalBlue);
  noteCoverL.position.set(-0.096, 0.007, 0);
  noteCoverL.rotation.z = 0.05;
  const noteCoverR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.19, 0.012, 0.26)), mats.royalBlue);
  noteCoverR.position.set(0.096, 0.007, 0);
  noteCoverR.rotation.z = -0.05;
  const spineBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.26, 8)), mats.gold);
  spineBar.rotation.x = Math.PI * 0.5;
  spineBar.position.set(0, 0.007, 0);

  const spreadGeo = tracker.geo(new THREE.PlaneGeometry(0.36, 0.24, 16, 4));
  spreadGeo.rotateX(-Math.PI * 0.5);
  const spos = spreadGeo.attributes.position;
  for (let i = 0; i < spos.count; i++) {
    const x = spos.getX(i);
    const halfT = Math.abs(x) / 0.18;
    spos.setY(i, 0.016 + Math.sin(halfT * Math.PI) * 0.018 + halfT * 0.005);
  }
  spos.needsUpdate = true;
  spreadGeo.computeVertexNormals();

  const noteTex = createDualMagicNotesTex(THREE, tracker, H);
  const notePageMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(noteTex ? { map: noteTex } : { color: 0xf8f0dc }),
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.06,
    roughness: 0.78,
    side: THREE.DoubleSide,
  }));
  const notePages = new THREE.Mesh(spreadGeo, notePageMat);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const noteHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const noteHalo = new THREE.Sprite(noteHaloMat);
  noteHalo.position.set(0, 0.15, 0);
  noteHalo.scale.set(0.52, 0.44, 1);

  noteRig.add(noteCoverL, noteCoverR, spineBar, notePages, noteHalo);
  root.add(noteRig);

  // 5. 边几右侧：黄铜托盘 + 钴蓝水晶墨水瓶 + 细腻弧曲白羽鹅毛笔
  const inkSet = new THREE.Group();
  inkSet.position.set(0.30, tableY, 0.02);

  const tray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.095, 0.012, 16)), mats.gold);
  tray.position.y = 0.006;
  const bottleBody = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.012),
      new THREE.Vector2(0.040, 0.012),
      new THREE.Vector2(0.044, 0.056),
      new THREE.Vector2(0.022, 0.082),
      new THREE.Vector2(0.024, 0.102),
      new THREE.Vector2(0.018, 0.108),
    ], 8)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x1e40af,
      emissive: new THREE.Color(0x1d4ed8),
      emissiveIntensity: 0.22,
      roughness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.90,
    }))
  );
  const quillGroup = new THREE.Group();
  quillGroup.position.set(0.004, 0.095, 0);
  quillGroup.rotation.set(0.16, 0.35, -0.32);
  const shaftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.02, 0),
    new THREE.Vector3(0.010, 0.08, 0),
    new THREE.Vector3(0.036, 0.20, 0.01),
    new THREE.Vector3(0.072, 0.30, 0.02),
  ]);
  const quillShaft = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(shaftCurve, 12, 0.0038, 6, false)), mats.gold);
  const featherShape = new THREE.Shape();
  featherShape.moveTo(0, 0.05);
  featherShape.quadraticCurveTo(0.038, 0.12, 0.032, 0.19);
  featherShape.quadraticCurveTo(0.018, 0.25, 0.004, 0.28);
  featherShape.quadraticCurveTo(-0.020, 0.23, -0.026, 0.16);
  featherShape.quadraticCurveTo(-0.024, 0.09, 0, 0.05);
  const featherBlade = new THREE.Mesh(
    tracker.geo(new THREE.ShapeGeometry(featherShape, 10)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8fbff, roughness: 0.48, side: THREE.DoubleSide }))
  );
  featherBlade.position.set(0.018, 0.016, 0.005);
  featherBlade.rotation.z = -0.22;
  quillGroup.add(quillShaft, featherBlade);

  inkSet.add(tray, bottleBody, quillGroup);
  root.add(inkSet);

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 2.8;
    },
    update(dt, elapsed, env) {
      bookstack.update(elapsed);
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const lift = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 2.8) * Math.PI) : 0;
      const nightBoost = ((env && env.nightFactor) || 0) * 0.24;

      noteRig.position.y = tableY + lift * 0.14 + (lift > 0.01 ? Math.sin(elapsed * 5.0) * 0.012 : 0);
      noteRig.rotation.x = -0.14 * lift;
      notePageMat.emissiveIntensity = 0.06 + nightBoost + lift * 0.56;
      noteHaloMat.opacity = Math.min(0.84, 0.14 + 0.06 * Math.sin(elapsed * 2.5) + nightBoost * 0.32 + lift * 0.54);
      const sc = 0.52 + lift * 0.44 + 0.05 * Math.sin(elapsed * 3.0);
      noteHalo.scale.set(sc, sc * 0.85, 1);
      quillGroup.rotation.z = -0.32 + Math.sin(elapsed * 1.9) * 0.030 + lift * 0.18;
    },
  };
}

/**
 * 构建单个高精冬阳花箱 3D 体积叶丛与立体花朵（彻底废除扁平折纸绿三角与 #050a08 死黑洞！
 * 双层饱满 3D 有机多叶球体叶丛 + 7 朵双层立体花瓣冬日雪莲花 + 16 段光滑 Lathe 半透明铃兰花梗！）
 */
function buildPlanterWinterFlora(THREE, tracker, H, mats, { isHero = false, seed = 1 } = {}) {
  const root = new THREE.Group();

  // 1. 双层饱满 3D 体积叶丛（下层阔幅常青雪松垫填满花箱口杜绝黑洞，上层冰霜花冠增添柔光体积层次！）
  const pineCushion = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'snowPine',
    width: 1.54,
    height: isHero ? 0.28 : 0.30,
    depth: 0.48,
    layers: 7,
    color: 0xeaf6f0,
    swayAmp: 0.022,
    withShadow: false,
    seed: seed * 17 + 5,
  });
  pineCushion.position.set(0, 0.55, 0);
  root.add(pineCushion);

  const frostCrown = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 1.44,
    height: isHero ? 0.24 : 0.28,
    depth: 0.44,
    layers: 6,
    color: 0xf0f9ff,
    swayAmp: 0.026,
    withShadow: false,
    seed: seed * 29 + 13,
  });
  frostCrown.position.set(0, 0.62, 0);
  root.add(frostCrown);

  // 2. 7 朵 3D 立体双层杯状冬日铁筷子/雪莲花朵（球杯体积花瓣 + 温暖金蕊，近景俯视饱满立体零纸片！）
  const cupPetalGeo = tracker.geo(new THREE.SphereGeometry(0.036, 10, 8));
  cupPetalGeo.scale(1.0, 0.52, 1.45);
  cupPetalGeo.translate(0, 0.008, 0.036);
  const flowerCoreGeo = tracker.geo(new THREE.SphereGeometry(0.020, 8, 6));
  flowerCoreGeo.scale(1.0, 0.72, 1.0);
  const blossomNodes = [];

  const blossomLayouts = [
    { x: -0.58, y: 0.80, z: 0.09,  sc: 1.02, tint: false },
    { x: -0.38, y: 0.84, z: -0.08, sc: 0.96, tint: true  },
    { x: -0.18, y: 0.86, z: 0.10,  sc: 1.08, tint: false },
    { x: 0.02,  y: 0.87, z: -0.05, sc: 1.12, tint: true  },
    { x: 0.22,  y: 0.85, z: 0.09,  sc: 1.04, tint: false },
    { x: 0.42,  y: 0.83, z: -0.07, sc: 0.98, tint: true  },
    { x: 0.60,  y: 0.79, z: 0.06,  sc: 0.94, tint: false },
  ];
  for (let i = 0; i < blossomLayouts.length; i++) {
    const bl = blossomLayouts[i];
    const fg = new THREE.Group();
    const jitterX = Math.sin(seed * 2.7 + i * 1.9) * 0.035;
    const jitterZ = Math.cos(seed * 1.9 + i * 2.3) * 0.035;
    fg.position.set(bl.x + jitterX, bl.y + (isHero ? -0.015 : 0), bl.z + jitterZ);
    fg.rotation.set(
      (bl.z > 0 ? 0.22 : -0.18),
      seed * 0.9 + i * 1.2,
      (bl.x > 0 ? -0.12 : 0.12)
    );
    fg.scale.setScalar(bl.sc);

    const pMat = bl.tint ? mats.lilyBellTint : mats.lilyBellWhite;
    // 外层 5 瓣舒展 3D 球杯花瓣 + 内层错位 5 瓣微翘花冠
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      const outerPet = new THREE.Mesh(cupPetalGeo, pMat);
      outerPet.rotation.set(-0.22, a, 0);
      const innerPet = new THREE.Mesh(cupPetalGeo, mats.lilyBellWhite);
      innerPet.rotation.set(-0.56, a + Math.PI / 5, 0);
      innerPet.scale.setScalar(0.72);
      fg.add(outerPet, innerPet);
    }
    const core = new THREE.Mesh(flowerCoreGeo, mats.stamenGold);
    core.position.y = 0.022;
    fg.add(core);
    root.add(fg);
    blossomNodes.push({ g: fg, baseRx: fg.rotation.x, baseRz: fg.rotation.z, phase: seed * 1.1 + i * 0.9 });
  }

  // 3. 16 段光滑 LatheGeometry 柔和半透明白/淡蓝铃兰花萼（精致收腰外翻小铃铛）
  const bellProfile = [
    new THREE.Vector2(0.002, 0.056), // 顶部花梗衔接点
    new THREE.Vector2(0.015, 0.052),
    new THREE.Vector2(0.024, 0.036), // 丰润钟腹
    new THREE.Vector2(0.023, 0.018), // 微微收腰
    new THREE.Vector2(0.031, 0.005), // 优雅外翻花瓣裙边
    new THREE.Vector2(0.028, 0.0),
    new THREE.Vector2(0.018, 0.008),
  ];
  const bellGeo = tracker.geo(new THREE.LatheGeometry(bellProfile, 16));
  const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.0065, 6, 6));
  const stems = [];

  // 每座花箱 6 枝错落弧垂铃兰花梗，每枝悬垂 3 朵由大到小的雪瓷淡蓝铃兰小花！
  const xs = [-0.54, -0.32, -0.10, 0.12, 0.34, 0.54];
  for (let i = 0; i < xs.length; i++) {
    const sx = xs[i];
    const dir = i % 2 === 0 ? 1 : -1;
    const sh = (isHero ? 0.28 : 0.32) + (i % 3) * 0.04;
    const sg = new THREE.Group();
    sg.position.set(sx, 0.64, (i % 2 === 0 ? 0.06 : -0.05));

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(dir * 0.025, sh * 0.58, 0.02),
      new THREE.Vector3(dir * 0.095, sh, 0.065),
      new THREE.Vector3(dir * 0.175, sh - 0.055, 0.095),
    ]);
    const stem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 14, 0.0055, 6, false)), mats.frostStem);
    sg.add(stem);

    // 沿弧形弯茎挂 3 朵精致渐小铃兰花萼
    const flowerTs = [0.58, 0.78, 0.96];
    for (let f = 0; f < flowerTs.length; f++) {
      const pt = curve.getPoint(flowerTs[f]);
      const fScale = 1.05 - f * 0.18;
      const bell = new THREE.Mesh(bellGeo, f === 1 ? mats.lilyBellTint : mats.lilyBellWhite);
      bell.position.set(pt.x, pt.y - 0.052 * fScale, pt.z);
      bell.rotation.z = -dir * (0.16 + f * 0.08);
      bell.scale.setScalar(fScale);
      const st = new THREE.Mesh(stamenGeo, mats.stamenGold);
      st.position.set(pt.x, pt.y - 0.046 * fScale, pt.z);
      sg.add(bell, st);
    }

    root.add(sg);
    stems.push({ g: sg, phase: seed * 1.4 + i * 1.1 });
  }

  return {
    group: root,
    update(elapsed, env) {
      pineCushion.update(elapsed, env);
      frostCrown.update(elapsed, env);
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.25;
      const amp = 0.028 + wind * 0.058;
      for (let i = 0; i < stems.length; i++) {
        const s = stems[i];
        s.g.rotation.z = Math.sin(elapsed * 2.0 + s.phase) * amp;
        s.g.rotation.x = Math.cos(elapsed * 1.5 + s.phase) * amp * 0.45;
      }
      for (let i = 0; i < blossomNodes.length; i++) {
        const bn = blossomNodes[i];
        bn.g.rotation.x = bn.baseRx + Math.sin(elapsed * 1.7 + bn.phase) * amp * 0.45;
        bn.g.rotation.z = bn.baseRz + Math.cos(elapsed * 1.4 + bn.phase) * amp * 0.40;
      }
    },
  };
}

/* ============================================================================
 * 细部器物增强主入口 enhanceProps(THREE, ctx, built)
 * ============================================================================ */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'academy_cloister_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  const restorers = [];
  const detachedNodes = [];
  const softFlames = [];
  const updaters = [];

  // 共享阿斯拉雪瓷 / 皇家蓝 / 香槟金 / 冬青冷绿材质库（纯净 carvedMarble + marble 法线/粗糙度，零砖缝！）
  function cloneRepeatTex(tex, rx, ry) {
    const src = tex && typeof tex.clone === 'function' ? tex : (tex && tex.map && typeof tex.map.clone === 'function' ? tex.map : null);
    if (!src) return null;
    const c = src.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const carvedMarbleRaw = worldTex && typeof worldTex.carvedMarble === 'function' ? worldTex.carvedMarble('porcelain') : null;
  const carvedMarbleTex = cloneRepeatTex(carvedMarbleRaw, 1, 1);
  const carvedMarbleArchTex = cloneRepeatTex(carvedMarbleRaw, 0.35, 0.35);
  const marbleNormal = cloneRepeatTex(worldTex && worldTex.normals ? worldTex.normals.marble : null, 1, 1);
  const marbleArchNormal = cloneRepeatTex(worldTex && worldTex.normals ? worldTex.normals.marble : null, 0.35, 0.35);
  const marbleBump = cloneRepeatTex(worldTex && worldTex.bumps ? worldTex.bumps.marble : null, 1, 1);
  const marbleArchBump = cloneRepeatTex(worldTex && worldTex.bumps ? worldTex.bumps.marble : null, 0.35, 0.35);
  const marbleRough = cloneRepeatTex(worldTex && worldTex.roughness ? worldTex.roughness.marble : null, 1, 1);
  const marbleArchRough = cloneRepeatTex(worldTex && worldTex.roughness ? worldTex.roughness.marble : null, 0.35, 0.35);
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const ironNormal = cloneRepeatTex(worldTex && worldTex.normals ? worldTex.normals.iron : null, 2, 2);
  const ironRough = cloneRepeatTex(worldTex && worldTex.roughness ? worldTex.roughness.iron : null, 2, 2);

  const mats = {
    porcelainMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf3f7fe,
      ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.24, 0.24) }
        : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.012 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: marbleRough ? 0.86 : 0.34,
      metalness: 0.05,
      clearcoat: 0.48,
      clearcoatRoughness: 0.24,
    })),
    porcelainSculpt: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f8fd,
      roughness: 0.42,
      metalness: 0.03,
      clearcoat: 0.18,
      clearcoatRoughness: 0.36,
    })),
    carraraSculpt: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f6fb,
      ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.22, 0.22) } : {}),
      roughness: 0.48,
      metalness: 0.04,
    })),
    carraraSculptAO: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f6fc,
      ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.24, 0.24) } : {}),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: marbleRough ? 0.90 : 0.50,
      metalness: 0.05,
      vertexColors: true,
    })),
    carraraShadow: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd5e0ee,
      ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
      roughness: 0.54,
      metalness: 0.05,
    })),
    porcelainStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaf2fc,
      ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.26, 0.26) }
        : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.014 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: marbleRough ? 0.90 : 0.46,
      metalness: 0.05,
    })),
    porcelainStoneAO: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaf2fc,
      ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.28, 0.28) }
        : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.014 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: marbleRough ? 0.92 : 0.52,
      metalness: 0.05,
      vertexColors: true,
    })),
    applyPureMarbleArch(arch) {
      if (!arch || !arch.stoneMat) return arch;
      const sm = arch.stoneMat;
      if (carvedMarbleArchTex) sm.map = carvedMarbleArchTex;
      if (marbleArchNormal) {
        sm.bumpMap = null;
        sm.normalMap = marbleArchNormal;
        sm.normalScale = new THREE.Vector2(0.24, 0.24);
      } else {
        sm.bumpMap = marbleArchBump || null;
        sm.bumpScale = 0.014;
      }
      sm.roughnessMap = marbleArchRough || null;
      sm.roughness = marbleArchRough ? 0.86 : 0.42;
      sm.metalness = 0.05;
      sm.needsUpdate = true;
      return arch;
    },
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.36,
      metalness: 0.18,
    })),
    royalBlueVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x132c68,
      roughness: 0.84,
      metalness: 0.06,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8b15a,
      ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
      ...(ironRough ? { roughnessMap: ironRough } : {}),
      roughness: ironRough ? 0.42 : 0.32,
      metalness: 0.90,
      envMapIntensity: 1.35,
      emissive: new THREE.Color(0x8a641d),
      emissiveIntensity: 0.05,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc8a458,
      ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.30, 0.30) } : {}),
      ...(ironRough ? { roughnessMap: ironRough } : {}),
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.18,
      roughness: ironRough ? 0.30 : 0.27,
      metalness: 0.86,
      envMapIntensity: 1.38,
    })),
    bluedSteel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x28426b,
      ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.30, 0.30) } : {}),
      ...(ironRough ? { roughnessMap: ironRough } : {}),
      emissive: new THREE.Color(0x132644),
      emissiveIntensity: 0.22,
      roughness: ironRough ? 0.31 : 0.28,
      metalness: 0.84,
      envMapIntensity: 1.48,
    })),
    ironBracket: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x22324d,
      roughness: 0.42,
      metalness: 0.82,
    })),
    leather: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c341d,
      roughness: 0.70,
      metalness: 0.08,
    })),
    frostStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b7a62,
      roughness: 0.72,
    })),
    lilyLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2f6b56,
      roughness: 0.64,
      side: THREE.DoubleSide,
    })),
    lilyLeafLight: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4c8c76,
      roughness: 0.62,
      side: THREE.DoubleSide,
    })),
    lilyBellWhite: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf7fbff,
      emissive: new THREE.Color(0xcceaff),
      emissiveIntensity: 0.16,
      roughness: 0.24,
      clearcoat: 0.55,
      transparent: true,
      opacity: 0.90,
      side: THREE.DoubleSide,
    })),
    lilyBellTint: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff3ff,
      emissive: new THREE.Color(0x93d5ff),
      emissiveIntensity: 0.20,
      roughness: 0.24,
      clearcoat: 0.60,
      transparent: true,
      opacity: 0.90,
      side: THREE.DoubleSide,
    })),
    frostBell: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe6f6ff,
      emissive: new THREE.Color(0x93d5ff),
      emissiveIntensity: 0.18,
      roughness: 0.24,
      clearcoat: 0.58,
      transparent: true,
      opacity: 0.90,
      side: THREE.DoubleSide,
    })),
    stamenGold: tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfef3c7 })),
  };

  // ==========================================================================
  // 1. 1080p 低模扫描可逆隐藏 + 原位高精替换（窗台花箱低模球 + 吊灯硬圆锥烛焰）
  // ==========================================================================
  const softFlameOuterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.028),
    new THREE.Vector2(0.028, 0.075),
    new THREE.Vector2(0.012, 0.128),
    new THREE.Vector2(0.002, 0.155),
  ], 10));
  const softFlameInnerGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.008),
    new THREE.Vector2(0.018, 0.032),
    new THREE.Vector2(0.012, 0.078),
    new THREE.Vector2(0.002, 0.105),
  ], 8));
  const softFlameOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffc864,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const softFlameInnerMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfff8dc,
  }));
  const softFlameHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffd782,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // 1a. 隐藏 8 座花箱中低模 IcosahedronGeometry(0.18) 冬青球与 ConeGeometry(0.075, 0.14) 粗糙花锥
      //     严格放行特写花箱(x=-3.6)中 radius=0.065, height=0.21 的交互绽放霜花花瓣！
      if (gType === 'IcosahedronGeometry' && Math.abs((p.radius || 0) - 0.18) < 0.03 && tmpW.z > 2.0) {
        const prev = obj.visible;
        obj.visible = false;
        restorers.push(() => { try { obj.visible = prev; } catch (_) {} });
        return;
      }
      if (
        gType === 'ConeGeometry' &&
        Math.abs((p.radius || 0) - 0.075) < 0.008 &&
        Math.abs((p.height || 0) - 0.14) < 0.015 &&
        tmpW.z > 2.0 &&
        tmpW.y < 1.5
      ) {
        const prev = obj.visible;
        obj.visible = false;
        restorers.push(() => { try { obj.visible = prev; } catch (_) {} });
        return;
      }

      // 1b. 隐藏 4 盏拱顶吊灯上 24 枚硬圆锥烛焰（兼容降高至 y=5.42 的吊灯，y ∈ 4.6..7.9），
      //     并在其父节点原位换装水滴柔焰 + 暖金光晕（随吊灯同步缓摆，dispose 完整卸除还原）
      if (
        gType === 'ConeGeometry' &&
        Math.abs((p.radius || 0) - 0.045) < 0.006 &&
        Math.abs((p.height || 0) - 0.14) < 0.015 &&
        tmpW.y > 4.6 &&
        tmpW.y < 7.9 &&
        obj.parent
      ) {
        const prev = obj.visible;
        obj.visible = false;
        restorers.push(() => { try { obj.visible = prev; } catch (_) {} });

        const flameRig = new THREE.Group();
        flameRig.position.set(obj.position.x, obj.position.y - 0.07, obj.position.z);
        const outer = new THREE.Mesh(softFlameOuterGeo, softFlameOuterMat);
        const inner = new THREE.Mesh(softFlameInnerGeo, softFlameInnerMat);
        const halo = new THREE.Sprite(softFlameHaloMat);
        halo.position.y = 0.085;
        halo.scale.set(0.46, 0.46, 1);
        flameRig.add(outer, inner, halo);
        obj.parent.add(flameRig);
        detachedNodes.push(flameRig);
        softFlames.push({ rig: flameRig, phase: tmpW.x * 0.7 + obj.position.z * 2.1 });
      }
    });
  }

  // 在 8 座对称窗台花箱原位装填高精度柔叶铃兰花丛（与 academy_cloister.js 对称坐标 100% 同步！）
  const planterCoords = [
    { x: -19.5, z: 3.02, isHero: false, seed: 1 },
    { x: -13.0, z: 3.02, isHero: false, seed: 2 },
    { x: -7.65, z: 3.02, isHero: false, seed: 3 },
    { x: -5.18, z: 2.92, isHero: true,  seed: 4 },
    { x: 5.18,  z: 2.92, isHero: false, seed: 5 },
    { x: 7.65,  z: 3.02, isHero: false, seed: 6 },
    { x: 13.0,  z: 3.02, isHero: false, seed: 7 },
    { x: 19.5,  z: 3.02, isHero: false, seed: 8 },
  ];
  for (let i = 0; i < planterCoords.length; i++) {
    const pc = planterCoords[i];
    const flora = buildPlanterWinterFlora(THREE, tracker, H, mats, pc);
    flora.group.position.set(pc.x, 0, pc.z);
    group.add(flora.group);
    updaters.push((dt, elapsed, env) => flora.update(elapsed, env));
  }

  // ==========================================================================
  // 2. R5 英雄器物①：4 座非镜像 3A 学院圣器壁龛（内侧精准收拢至 x = ±2.08，宽 0.78，彻底避让 ±3.25 束柱方基座与中门！）
  // ==========================================================================
  const relicSpecs = [
    { x: -2.08,  z: -3.46, variant: 'armillary',       accent: 0x7dd3fc, seed: 11 },
    { x: 2.08,   z: -3.46, variant: 'crown_reliquary', accent: 0x93c5fd, seed: 22 },
    { x: -21.35, z: -3.46, variant: 'crown_reliquary', accent: 0x60a5fa, seed: 37 },
    { x: 21.35,  z: -3.46, variant: 'armillary',       accent: 0xc4b5fd, seed: 54 },
  ];
  const relicHandles = relicSpecs.map((rs) => {
    const rh = buildRelicSanctuaryNiche(THREE, tracker, H, worldTex, mats, {
      variant: rs.variant,
      accentColor: rs.accent,
      seed: rs.seed,
    });
    rh.group.position.set(rs.x, 0, rs.z);
    group.add(rh.group);
    updaters.push((dt, elapsed, env) => rh.update(dt, elapsed, env));
    return rh;
  });
  const heroSageBust = relicHandles[0];

  // ==========================================================================
  // 3. R5 英雄器物②：优雅哥特胡桃木雪瓷独立研习边几（精调至 x=-3.16, z=-2.22，全面净空！）
  // ==========================================================================
  const heroStudyBench = buildHeroStudySideTableAssembly(THREE, tracker, H, worldTex, mats);
  heroStudyBench.group.position.set(-3.16, 0, -2.22);
  heroStudyBench.group.rotation.y = 0.06;
  group.add(heroStudyBench.group);
  updaters.push((dt, elapsed, env) => heroStudyBench.update(dt, elapsed, env));

  // 北侧两张靠落地窗的既有木长凳（x=-4.72, +4.82）增设高精课本堆与讲义羊皮纸卷
  const scrollMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7eed8, roughness: 0.82 }));
  [
    { x: -5.06, y: 0.452, z: -2.74, rotY: 0.28, seed: 41 },
    { x: 4.48,  y: 0.452, z: -2.72, rotY: -0.28, seed: 67 },
  ].forEach((nb) => {
    const bs = H.createDetailedBookstack(tracker, {
      count: 3,
      openBook: true,
      openLayout: 'top',
      bookmark: true,
      leaning: 0,
      scale: 0.60,
      seed: nb.seed,
      withShadow: true,
    });
    bs.position.set(nb.x, nb.y, nb.z);
    bs.rotation.y = nb.rotY;
    group.add(bs);
    updaters.push((dt, elapsed) => bs.update(elapsed));

    // 紧邻书堆的系金丝羊皮纸讲义卷轴
    const scroll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.34, 10)), scrollMat);
    scroll.rotation.set(0.08, nb.rotY + 0.5, Math.PI * 0.5);
    scroll.position.set(nb.x + 0.28, nb.y + 0.027, nb.z + 0.06);
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.005, 6, 12)), mats.royalBlue);
    band.position.copy(scroll.position);
    band.rotation.y = nb.rotY + 0.5;
    group.add(scroll, band);
  });

  // ==========================================================================
  // 4. R5 英雄器物③：4 幅巴洛克描金框壁挂油画与「历届荣誉榜」（withPointLight: false）
  // ==========================================================================
  const honorRollTex = createHonorRollTex(THREE, tracker, H);
  const winterPaintingTex = createAcademyWinterPaintingTex(THREE, tracker);

  const wallFrameSpecs = [
    { x: -14.70, y: 2.75, z: -3.66, w: 1.44, h: 1.10, subject: 'alpine', customTex: winterPaintingTex, seed: 5 },
    { x: 11.20,  y: 2.48, z: -3.66, w: 1.16, h: 1.56, subject: 'starry', customTex: honorRollTex,      seed: 12 },
    { x: 14.70,  y: 2.75, z: -3.66, w: 1.44, h: 1.10, subject: 'starry', customTex: null,              seed: 17 },
    { x: -24.75, y: 2.75, z: -3.66, w: 1.48, h: 1.12, subject: 'alpine', customTex: null,              seed: 23 },
  ];
  for (let i = 0; i < wallFrameSpecs.length; i++) {
    const wf = wallFrameSpecs[i];
    const frame = H.createOrnateFramePainting(tracker, {
      width: wf.w,
      height: wf.h,
      frameWidth: 0.11,
      subject: wf.subject,
      seed: wf.seed,
      frameColor: 0xe5c16b,
      withLightBar: true,
      withPointLight: false, // 严格零新增 PointLight
    });
    frame.position.set(wf.x, wf.y, wf.z);

    if (wf.customTex) {
      const innerW = Math.max(0.2, wf.w - 0.30);
      const innerH = Math.max(0.2, wf.h - 0.30);
      const customMat = tracker.mat(new THREE.MeshStandardMaterial({
        map: wf.customTex,
        emissiveMap: wf.customTex,
        emissive: new THREE.Color(0x93c5fd),
        emissiveIntensity: 0.10,
        roughness: 0.44,
        metalness: 0.05,
      }));
      const face = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(innerW, innerH)), customMat);
      face.position.z = 0.036;
      frame.add(face);
      updaters.push((dt, elapsed, env) => {
        const nb = ((env && env.nightFactor) || 0) * 0.24 + ((env && env.duskFactor) || 0) * 0.16;
        customMat.emissiveIntensity = 0.08 + nb;
      });
    }

    group.add(frame);
    updaters.push((dt, elapsed, env) => frame.update(elapsed, env));
  }

  // （已彻底移除挡死门侧与长椅的 4 盏室外“保龄球瓶”立柱路灯，彻底解放三扇教室门与窗下长凳视线！）

  // ==========================================================================
  // 6. R6 非对称窗台静物 + 零穿柱壁挂院旗 + 一室一貌非对称 3A 门侧陈设
  // ==========================================================================

  // 6a. 两扇真透景落地拱窗台（y = 1.30, z = -3.70）非对称学院窗台静物（彻底告别 4 个镜像钢丝球碗！）
  {
    const sillBookCols = [0x1c3f8a, 0x72243a, 0x1e5c52];
    const brassHourMat = mats.gold;
    const glassHourMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe6f6ff,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.62,
    }));
    const sandMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c88a,
      roughness: 0.85,
    }));
    const branchBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b3528,
      roughness: 0.86,
    }));
    const snowBudMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.14,
      roughness: 0.56,
    }));

    // 左窗台（x = -3.95）：偏左精装三本错落书叠 + 偏右黄铜玻璃沙漏
    const leftBooks = new THREE.Group();
    leftBooks.position.set(-4.38, 1.30, -3.70);
    [
      { w: 0.30, h: 0.052, d: 0.22, y: 0.026, ry: 0.14, col: sillBookCols[0] },
      { w: 0.27, h: 0.048, d: 0.20, y: 0.076, ry: -0.18, col: sillBookCols[1] },
      { w: 0.24, h: 0.042, d: 0.18, y: 0.121, ry: 0.06, col: sillBookCols[2] },
    ].forEach((b) => {
      const bm = tracker.mat(new THREE.MeshStandardMaterial({ color: b.col, roughness: 0.62 }));
      const bk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(b.w, b.h, b.d)), bm);
      bk.position.y = b.y;
      bk.rotation.y = b.ry;
      const spine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(b.w * 0.94, b.h * 0.22, b.d + 0.006)), brassHourMat);
      spine.position.y = b.y;
      spine.rotation.y = b.ry;
      leftBooks.add(bk, spine);
    });
    group.add(leftBooks);

    const hourglass = new THREE.Group();
    hourglass.position.set(-3.76, 1.30, -3.78);
    const hgBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.098, 0.024, 16)), brassHourMat);
    hgBot.position.y = 0.012;
    const hgTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.092, 0.084, 0.024, 16)), brassHourMat);
    hgTop.position.y = 0.312;
    for (let p = 0; p < 3; p++) {
      const a = (p / 3) * Math.PI * 2 + 0.4;
      const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0065, 0.0065, 0.29, 6)), brassHourMat);
      rod.position.set(Math.cos(a) * 0.074, 0.162, Math.sin(a) * 0.074);
      hourglass.add(rod);
    }
    const bulbGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.024),
      new THREE.Vector2(0.056, 0.032),
      new THREE.Vector2(0.062, 0.082),
      new THREE.Vector2(0.012, 0.162),
      new THREE.Vector2(0.062, 0.242),
      new THREE.Vector2(0.056, 0.292),
      new THREE.Vector2(0.002, 0.300),
    ], 16));
    const bulbs = new THREE.Mesh(bulbGeo, glassHourMat);
    const sandBot = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.048, 0.076, 12)), sandMat);
    sandBot.position.y = 0.064;
    const sandTop = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.038, 0.048, 12)), sandMat);
    sandTop.rotation.x = Math.PI;
    sandTop.position.y = 0.205;
    hourglass.add(hgBot, hgTop, bulbs, sandBot, sandTop);
    group.add(hourglass);

    // 右窗台（x = +3.95）：白瓷长颈瓶精调至 x=3.78, z=-3.82（彻底脱离 +3.25 后柱柱身 ±3.564，且 100% 清空中挺右侧喷泉视野！）
    const vaseGroup = new THREE.Group();
    vaseGroup.position.set(3.78, 1.30, -3.82);
    const vaseGlazeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeaf4ff,
      roughness: 0.18,
      metalness: 0.05,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
    }));
    const vaseGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.076, 0.0),
      new THREE.Vector2(0.070, 0.035),
      new THREE.Vector2(0.118, 0.14),
      new THREE.Vector2(0.108, 0.24),
      new THREE.Vector2(0.044, 0.33),
      new THREE.Vector2(0.038, 0.42),
      new THREE.Vector2(0.054, 0.46),
      new THREE.Vector2(0.046, 0.465),
    ], 20));
    const vaseMesh = new THREE.Mesh(vaseGeo, vaseGlazeMat);
    const vaseBlueRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.114, 0.012, 8, 20)), mats.royalBlue);
    vaseBlueRing.rotation.x = Math.PI * 0.5;
    vaseBlueRing.position.y = 0.18;
    const vaseGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.007, 6, 18)), mats.gold);
    vaseGoldRim.rotation.x = Math.PI * 0.5;
    vaseGoldRim.position.y = 0.455;
    vaseGroup.add(vaseMesh, vaseBlueRing, vaseGoldRim);

    const twigPaths = [
      [new THREE.Vector3(0, 0.40, 0), new THREE.Vector3(-0.06, 0.62, 0.03), new THREE.Vector3(-0.11, 0.80, 0.05)],
      [new THREE.Vector3(0, 0.40, 0), new THREE.Vector3(0.05, 0.66, -0.02), new THREE.Vector3(0.14, 0.88, -0.03)],
      [new THREE.Vector3(0, 0.40, 0), new THREE.Vector3(-0.02, 0.58, 0.06), new THREE.Vector3(0.08, 0.72, 0.11)],
    ];
    twigPaths.forEach((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      vaseGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 12, 0.0075, 6, false)), branchBarkMat));
      [0.62, 0.82, 1.0].forEach((t, bIdx) => {
        const p = curve.getPoint(t);
        const bud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018 - bIdx * 0.002, 8, 6)), snowBudMat);
        bud.position.copy(p).add(new THREE.Vector3(0, 0.014, 0));
        vaseGroup.add(bud);
      });
    });
    group.add(vaseGroup);

    const sillScrollGroup = new THREE.Group();
    sillScrollGroup.position.set(4.68, 1.30, -3.68);
    const sRoll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.34, 12)), scrollMat);
    sRoll.rotation.set(0, 0.28, Math.PI * 0.5);
    sRoll.position.set(0, 0.028, 0.02);
    const sTie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.030, 0.0055, 6, 14)), mats.royalBlue);
    sTie.rotation.y = 0.28;
    sTie.position.set(0, 0.028, 0.02);
    const sPaperweight = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.044, 0)), mats.gold);
    sPaperweight.scale.set(1.0, 0.72, 1.0);
    sPaperweight.position.set(0.18, 0.032, -0.04);
    sillScrollGroup.add(sRoll, sTie, sPaperweight);
    group.add(sillScrollGroup);
  }

  // 6b. 4 面回廊壁挂阿斯拉统一校徽分支 GPT 织锦挂旗（H.createHeraldicBannerMesh）
  //     缩短 x = ±2.20 后壁挂旗横杆，彻底杜绝金色矛头刺进相邻 ±3.25 石柱！
  const wbPlateGeo = tracker.geo(new THREE.BoxGeometry(0.075, 0.24, 0.03));
  const wbArmGeo = tracker.geo(new THREE.BoxGeometry(0.040, 0.040, 0.24));
  const wbStrutGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, 0.22, 6));
  const wallBannerSpecs = [
    { x: -2.08,  y: 4.44, z: -3.56, w: 0.56, h: 0.94, key: 'banner_asra_water',  fringe: true,  shortRod: true,  phase: 0.6 },
    { x: 2.08,   y: 4.44, z: -3.56, w: 0.56, h: 0.94, key: 'banner_asra_grand',  fringe: true,  shortRod: true,  phase: 2.2 },
    { x: -24.75, y: 5.48, z: -3.46, w: 0.82, h: 1.66, key: 'banner_asra_combat', fringe: true,  shortRod: false, phase: 3.4 },
    { x: 24.75,  y: 5.48, z: -3.46, w: 0.82, h: 1.66, key: 'banner_asra_dorm',   fringe: false, shortRod: false, phase: 4.8 },
  ];
  for (let i = 0; i < wallBannerSpecs.length; i++) {
    const wb = wallBannerSpecs[i];
    const ban = H.createHeraldicBannerMesh(tracker, {
      textureKey: wb.key,
      width: wb.w,
      height: wb.h,
      hemStyle: 'straight',
      pleats: 3,
      foldDepth: 0.048,
      withRod: !wb.shortRod,
      withFringe: wb.fringe,
      withBrackets: false,
      goldColor: 0xd8b15a,
      anchor: 'center',
    });
    ban.position.set(wb.x, wb.y, wb.z);
    group.add(ban);

    const rodTopY = wb.y + wb.h * 0.5 + 0.030;
    if (wb.shortRod) {
      // 精短古法锻金横杆 + 紧凑鎏金圆帽（总半宽 <= 0.49m，距 ±3.25 柱边 ±2.93 留出 >= 22cm 呼吸间距，零穿柱！）
      const shortLen = wb.w + 0.12;
      const rodMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, shortLen, 10)), mats.gold);
      rodMesh.rotation.z = Math.PI * 0.5;
      rodMesh.position.set(wb.x, rodTopY, wb.z);
      group.add(rodMesh);
      [-1, 1].forEach((side) => {
        const capBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 8, 6)), mats.gold);
        capBall.position.set(wb.x + side * (shortLen * 0.5 + 0.016), rodTopY, wb.z);
        const capTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.022, 0.056, 8)), mats.gold);
        capTip.rotation.z = -side * Math.PI * 0.5;
        capTip.position.set(wb.x + side * (shortLen * 0.5 + 0.058), rodTopY, wb.z);
        group.add(capBall, capTip);
      });
    }

    // 实体墙面锻铁托架（锚接横杆顶缘左右两端，牢牢锁入后壁 z = -3.77）
    [-wb.w * 0.42, wb.w * 0.42].forEach((bx) => {
      const plate = new THREE.Mesh(wbPlateGeo, mats.ironBracket);
      plate.position.set(wb.x + bx, rodTopY - 0.05, -3.77);
      const arm = new THREE.Mesh(wbArmGeo, mats.ironBracket);
      arm.position.set(wb.x + bx, rodTopY, -3.65);
      const strut = new THREE.Mesh(wbStrutGeo, mats.ironBracket);
      strut.position.set(wb.x + bx, rodTopY - 0.075, -3.68);
      strut.rotation.x = 0.72;
      group.add(plate, arm, strut);
    });

    updaters.push((dt, elapsed, env) => {
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.22;
      ban.sway(elapsed + wb.phase, 0.34 + wind * 0.88);
    });
  }

  // 6b-2. 同排 5 扇教室门口「一室一貌」非对称 3A 门侧陈设（全面摒弃塑料桶插折伞/悬空白环/悬空蓝珠/乐高小夜灯！）
  {
    const applyPropAO = (geo, opts = {}) => {
      if (H && typeof H.applyVerticalCavityAO === 'function' && geo) {
        H.applyVerticalCavityAO(geo, { shadowColor: 0x586f96, maxDarken: 0.34, ...opts });
      }
      return geo;
    };

    const bronzePatinaMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6b5838,
      roughness: 0.38,
      metalness: 0.82,
      envMapIntensity: 1.25,
    }));
    const waterPoolMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x52c8fa,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.26,
      roughness: 0.06,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    }));
    const waterStreamMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xcff3ff,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const iceMineralFresnelMat = createFresnelIceCrystalMat(THREE, tracker, {
      coreColor: 0x3b96f6,
      iceTint: 0xc2f2ff,
      rimColor: 0xffffff,
      opacity: 0.90,
    });
    const iceMineralDeepMat = createFresnelIceCrystalMat(THREE, tracker, {
      coreColor: 0x1658eb,
      iceTint: 0x7dd3fc,
      rimColor: 0xe8fbff,
      opacity: 0.92,
    });
    const platinumMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce8f8,
      roughness: 0.24,
      metalness: 0.90,
      envMapIntensity: 1.4,
    }));
    const dormLampGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff3d4,
      emissive: new THREE.Color(0xffbd59),
      emissiveIntensity: 1.15,
      roughness: 0.20,
      transparent: true,
      opacity: 0.90,
    }));
    const iceLampGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaf8ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.95,
      roughness: 0.18,
      transparent: true,
      opacity: 0.90,
    }));
    const walnutWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x563522,
      roughness: 0.58,
      metalness: 0.08,
    }));
    const walnutDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3d2416,
      roughness: 0.64,
      metalness: 0.06,
    }));
    const parchmentEnvMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf7eed9,
      roughness: 0.80,
    }));
    const waxRedMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      roughness: 0.42,
    }));

    // --- 教室 ①：水系魔导教室（x = 0.0，左右非对称！前移至 z = -2.32 彻底脱离左右圣器壁龛与门阶，零穿模！）---
    // 左侧（x = -1.56, z = -2.32）：青铜雪瓷双层叠水圣泉台
    {
      const fg = new THREE.Group();
      fg.position.set(-1.56, 0, -2.32);
      fg.scale.setScalar(0.92);
      fg.add(H.createContactShadowDecal(tracker, { w: 0.64, d: 0.64, opacity: 0.36, y: 0.009, shape: 'oval' }));

      const baseOct = new THREE.Mesh(applyPropAO(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.22, 8)), {
        bottomBand: 0.35, bottomStrength: 0.24,
      }), mats.porcelainStoneAO);
      baseOct.position.y = 0.11;
      const lowerStem = new THREE.Mesh(applyPropAO(tracker.geo(new THREE.CylinderGeometry(0.10, 0.14, 0.40, 12)), {
        bottomBand: 0.24, bottomStrength: 0.22,
      }), mats.carraraSculptAO);
      lowerStem.position.y = 0.40;

      // 下层宽大青铜花瓣承水盆
      const lowerBowl = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.002, 0.56),
        new THREE.Vector2(0.12, 0.57),
        new THREE.Vector2(0.24, 0.65),
        new THREE.Vector2(0.27, 0.72),
        new THREE.Vector2(0.24, 0.74),
        new THREE.Vector2(0.19, 0.67),
      ], 18)), bronzePatinaMat);
      const lowerRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.255, 0.012, 8, 22)), mats.gold);
      lowerRim.rotation.x = Math.PI * 0.5;
      lowerRim.position.y = 0.73;
      const lowerPool = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.225, 20)), waterPoolMat);
      lowerPool.rotation.x = -Math.PI * 0.5;
      lowerPool.position.y = 0.71;

      // 上层雪瓷青铜叠水盘 + 莲苞出水口
      const upperStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.072, 0.32, 12)), bronzePatinaMat);
      upperStem.position.y = 0.85;
      const upperBowl = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.002, 0.96),
        new THREE.Vector2(0.08, 0.98),
        new THREE.Vector2(0.16, 1.05),
        new THREE.Vector2(0.175, 1.09),
        new THREE.Vector2(0.15, 1.10),
      ], 16)), mats.carraraSculptAO);
      const upperRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.010, 8, 20)), mats.gold);
      upperRim.rotation.x = Math.PI * 0.5;
      upperRim.position.y = 1.095;
      const upperPool = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.145, 16)), waterPoolMat);
      upperPool.rotation.x = -Math.PI * 0.5;
      upperPool.position.y = 1.08;
      const spoutBud = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.002, 1.06),
        new THREE.Vector2(0.042, 1.08),
        new THREE.Vector2(0.032, 1.18),
        new THREE.Vector2(0.014, 1.24),
        new THREE.Vector2(0.002, 1.26),
      ], 10)), mats.gold);

      // 4 道优雅弧落叠水细丝带（实实在在从上盆边缘汇入下盆水面！）
      const waterArcs = [];
      for (let w = 0; w < 4; w++) {
        const a = (w / 4) * Math.PI * 2 + Math.PI * 0.25;
        const ca = Math.cos(a), sa = Math.sin(a);
        const arc = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
          new THREE.Vector3(ca * 0.15, 1.08, sa * 0.15),
          new THREE.Vector3(ca * 0.185, 0.94, sa * 0.185),
          new THREE.Vector3(ca * 0.195, 0.71, sa * 0.195),
        ]), 10, 0.0085, 6, false)), waterStreamMat);
        fg.add(arc);
        waterArcs.push(arc);
      }

      const rippleMat = tracker.mat(new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.46,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const ripple = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.07, 0.19, 20)), rippleMat);
      ripple.rotation.x = -Math.PI * 0.5;
      ripple.position.y = 0.718;

      fg.add(baseOct, lowerStem, lowerBowl, lowerRim, lowerPool, upperStem, upperBowl, upperRim, upperPool, spoutBud, ripple);
      group.add(fg);

      updaters.push((dt, elapsed, env) => {
        const nf = (env && env.nightFactor) || 0;
        const rCycle = (elapsed * 0.55) % 1.0;
        ripple.scale.setScalar(0.45 + rCycle * 0.65);
        rippleMat.opacity = (1.0 - rCycle) * (0.42 + nf * 0.24);
        waterStreamMat.opacity = 0.48 + 0.12 * Math.sin(elapsed * 5.2);
      });
    }

    // 右侧（x = +1.56, z = -2.32）：重铸枫丹精雕三足卷草雪瓷胡桃木读经讲台（彻底取代原简陋单木棍，并与右壁龛/门阶保持 50cm+ 净空！）
    {
      const lg = new THREE.Group();
      lg.position.set(1.56, 0, -2.32);
      lg.rotation.y = -0.22;
      lg.add(H.createContactShadowDecal(tracker, { w: 0.60, d: 0.56, opacity: 0.36, y: 0.009, shape: 'oval' }));

      const lecPlinth = new THREE.Mesh(applyPropAO(tracker.geo(new THREE.CylinderGeometry(0.20, 0.24, 0.09, 8)), {
        bottomBand: 0.40, bottomStrength: 0.24,
      }), mats.porcelainStoneAO);
      lecPlinth.position.y = 0.045;
      // 车旋古典花瓶形精雕柱身（LatheGeometry 取代简陋直圆柱！）
      const lecShaftGeo = tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.16, 0.08),
        new THREE.Vector2(0.14, 0.14),
        new THREE.Vector2(0.085, 0.22),
        new THREE.Vector2(0.056, 0.44),
        new THREE.Vector2(0.084, 0.56),
        new THREE.Vector2(0.052, 0.68),
        new THREE.Vector2(0.058, 0.92),
        new THREE.Vector2(0.115, 1.02),
      ], 16));
      const lecPole = new THREE.Mesh(lecShaftGeo, walnutWoodMat);
      const lecRingA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.086, 0.012, 6, 16)), mats.gold);
      lecRingA.rotation.x = Math.PI * 0.5;
      lecRingA.position.y = 0.56;
      const lecRingB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.105, 0.012, 6, 16)), mats.gold);
      lecRingB.rotation.x = Math.PI * 0.5;
      lecRingB.position.y = 1.00;
      // 三向鎏金卷爪足与顶部三向哥特托臂
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + Math.PI / 6;
        const ca = Math.cos(a), sa = Math.sin(a);
        const footScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
          new THREE.Vector3(ca * 0.08, 0.24, sa * 0.08),
          new THREE.Vector3(ca * 0.19, 0.14, sa * 0.19),
          new THREE.Vector3(ca * 0.23, 0.06, sa * 0.23),
        ]), 10, 0.015, 6, false)), mats.gold);
        const topScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
          new THREE.Vector3(ca * 0.06, 0.80, sa * 0.06),
          new THREE.Vector3(ca * 0.17, 0.92, sa * 0.17),
          new THREE.Vector3(ca * 0.14, 1.04, sa * 0.14),
        ]), 10, 0.013, 6, false)), mats.gold);
        lg.add(footScroll, topScroll);
      }

      const deskPivot = new THREE.Group();
      deskPivot.position.set(0, 1.08, 0);
      deskPivot.rotation.x = 0.36;
      const deskBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 0.032, 0.36)), walnutWoodMat);
      const deskLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 0.036, 0.026)), mats.gold);
      deskLip.position.set(0, 0.026, 0.17);
      const deskTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.018, 0.38)), mats.gold);
      deskTrim.position.y = -0.005;

      // 摊开的水系星图魔导法典
      const lecNoteTex = createDualMagicNotesTex(THREE, tracker, H);
      const lecPageMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xffffff,
        ...(lecNoteTex ? { map: lecNoteTex } : { color: 0xf7eed8 }),
        roughness: 0.78,
      }));
      const covL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.19, 0.012, 0.25)), mats.royalBlue);
      covL.position.set(-0.098, 0.026, -0.01);
      covL.rotation.z = 0.07;
      const covR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.19, 0.012, 0.25)), mats.royalBlue);
      covR.position.set(0.098, 0.026, -0.01);
      covR.rotation.z = -0.07;
      const pgL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.175, 0.016, 0.23)), lecPageMat);
      pgL.position.set(-0.092, 0.038, -0.01);
      pgL.rotation.z = 0.07;
      const pgR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.175, 0.016, 0.23)), lecPageMat);
      pgR.position.set(0.092, 0.038, -0.01);
      pgR.rotation.z = -0.07;
      const crystalWeight = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.032, 0)), waterPoolMat);
      crystalWeight.position.set(0.15, 0.058, 0.06);
      deskPivot.add(deskBoard, deskLip, deskTrim, covL, covR, pgL, pgR, crystalWeight);

      lg.add(lecPlinth, lecPole, lecRingA, lecRingB, deskPivot);
      group.add(lg);
    }

    // --- 教室 ②：冰系八座静室（x = +7.5，升级八角雪瓷台皇家蓝星纹浮雕与铂金叶饰；右石灯前移至 9.06, -2.38 彻底脱离门框与柱墩！）---
    // 左侧（x = +6.26, z = -2.56）：厚重雕花八角雪瓷台 + 高低错落多面切割半透冰晶矿簇
    {
      const ig = new THREE.Group();
      ig.position.set(6.26, 0, -2.56);
      ig.add(H.createContactShadowDecal(tracker, { w: 0.62, d: 0.62, opacity: 0.36, y: 0.009, shape: 'oval' }));

      const octSubBase = new THREE.Mesh(applyPropAO(tracker.geo(new THREE.CylinderGeometry(0.275, 0.295, 0.08, 8)), {
        bottomBand: 0.45, bottomStrength: 0.28,
      }), mats.porcelainStoneAO);
      octSubBase.rotation.y = Math.PI / 8;
      octSubBase.position.y = 0.04;
      const octFoot = new THREE.Mesh(applyPropAO(tracker.geo(new THREE.CylinderGeometry(0.23, 0.265, 0.12, 8)), {
        bottomBand: 0.40, bottomStrength: 0.26,
      }), mats.porcelainStoneAO);
      octFoot.rotation.y = Math.PI / 8;
      octFoot.position.y = 0.13;
      const octBody = new THREE.Mesh(applyPropAO(tracker.geo(new THREE.CylinderGeometry(0.195, 0.215, 0.42, 8)), {
        bottomBand: 0.22, bottomStrength: 0.24, topBand: 0.20, topStrength: 0.18,
      }), mats.carraraSculptAO);
      octBody.rotation.y = Math.PI / 8;
      octBody.position.y = 0.39;
      // 八角立面皇家蓝珐琅镶嵌腰带与四向铂金菱星徽章
      const octBlueBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.208, 0.212, 0.08, 8)), mats.royalBlue);
      octBlueBand.rotation.y = Math.PI / 8;
      octBlueBand.position.y = 0.39;
      for (let m = 0; m < 4; m++) {
        const ma = (m / 4) * Math.PI * 2;
        const med = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), platinumMat);
        med.scale.set(1.0, 1.3, 0.45);
        med.position.set(Math.cos(ma) * 0.202, 0.39, Math.sin(ma) * 0.202);
        med.rotation.y = -ma;
        ig.add(med);
      }
      const octCap = new THREE.Mesh(applyPropAO(tracker.geo(new THREE.CylinderGeometry(0.255, 0.21, 0.10, 8)), {
        bottomBand: 0.42, bottomStrength: 0.24, downwardStrength: 0.26,
      }), mats.carraraSculptAO);
      octCap.rotation.y = Math.PI / 8;
      octCap.position.y = 0.64;
      const platBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.228, 0.015, 8, 8)), platinumMat);
      platBand.rotation.set(Math.PI * 0.5, 0, Math.PI / 8);
      platBand.position.y = 0.59;
      const platRimTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.252, 0.012, 8, 8)), mats.gold);
      platRimTop.rotation.set(Math.PI * 0.5, 0, Math.PI / 8);
      platRimTop.position.y = 0.69;
      const frostMatrixBed = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.155, 0)), mats.porcelainStoneAO);
      frostMatrixBed.scale.set(1.22, 0.34, 1.22);
      frostMatrixBed.position.y = 0.70;
      ig.add(octSubBase, octFoot, octBody, octBlueBand, octCap, platBand, platRimTop, frostMatrixBed);

      // 7 根厚实高低错落的多面切割半透冰晶矿簇（全部稳固扎根矿石床，零浮空圆环！）
      const clusterSpecs = [
        { x: 0.0,   z: 0.0,   rx: 0.04,  rz: -0.05, r: 0.068, bh: 0.42, th: 0.18, mat: iceMineralDeepMat },
        { x: 0.09,  z: 0.04,  rx: 0.20,  rz: -0.28, r: 0.052, bh: 0.30, th: 0.14, mat: iceMineralFresnelMat },
        { x: -0.09, z: 0.03,  rx: 0.16,  rz: 0.26,  r: 0.050, bh: 0.32, th: 0.14, mat: iceMineralFresnelMat },
        { x: 0.04,  z: -0.09, rx: -0.26, rz: -0.14, r: 0.046, bh: 0.26, th: 0.12, mat: iceMineralDeepMat },
        { x: -0.07, z: -0.07, rx: -0.22, rz: 0.24,  r: 0.042, bh: 0.24, th: 0.12, mat: iceMineralFresnelMat },
        { x: 0.14,  z: -0.02, rx: -0.04, rz: -0.46, r: 0.034, bh: 0.16, th: 0.09, mat: iceMineralFresnelMat },
        { x: -0.13, z: 0.07,  rx: 0.30,  rz: 0.42,  r: 0.034, bh: 0.18, th: 0.09, mat: iceMineralDeepMat },
      ];
      for (let c = 0; c < clusterSpecs.length; c++) {
        const cs = clusterSpecs[c];
        const shard = buildFacetedCrystalShard(THREE, tracker, { radius: cs.r, bodyH: cs.bh, tipH: cs.th });
        shard.meshes.forEach((m) => { m.material = cs.mat; });
        shard.group.position.set(cs.x, 0.67, cs.z);
        shard.group.rotation.set(cs.rx, c * 0.65, cs.rz);
        ig.add(shard.group);
      }
      group.add(ig);

      updaters.push((dt, elapsed, env) => {
        const nf = (env && env.nightFactor) || 0;
        iceMineralFresnelMat.uniforms.uTime.value = elapsed;
        iceMineralDeepMat.uniforms.uTime.value = elapsed + 0.9;
        iceMineralFresnelMat.uniforms.uBoost.value = nf * 0.42 + 0.08 * Math.sin(elapsed * 2.0);
        iceMineralDeepMat.uniforms.uBoost.value = nf * 0.46 + 0.08 * Math.cos(elapsed * 2.0);
      });
    }

    // 右侧（x = +9.18, z = -2.62）：低矮优雅霜花哥特石灯座（移至 9.18 并精炼底座 0.38m，彻底脱离冰门门阶与 9.75 簇柱基座！）
    {
      const slg = new THREE.Group();
      slg.position.set(9.18, 0, -2.62);
      slg.add(H.createContactShadowDecal(tracker, { w: 0.50, d: 0.50, opacity: 0.34, y: 0.009, shape: 'rect' }));

      const sFoot = new THREE.Mesh(applyPropAO(tracker.geo(new THREE.BoxGeometry(0.38, 0.14, 0.38)), {
        bottomBand: 0.42, bottomStrength: 0.24,
      }), mats.porcelainStoneAO);
      sFoot.position.y = 0.07;
      const sCol = new THREE.Mesh(applyPropAO(tracker.geo(new THREE.BoxGeometry(0.30, 0.62, 0.30)), {
        bottomBand: 0.20, bottomStrength: 0.22, topBand: 0.20, topStrength: 0.18,
      }), mats.carraraSculptAO);
      sCol.position.y = 0.45;
      const sCap = new THREE.Mesh(applyPropAO(tracker.geo(new THREE.BoxGeometry(0.38, 0.08, 0.38)), {
        bottomBand: 0.45, bottomStrength: 0.22, downwardStrength: 0.24,
      }), mats.porcelainStoneAO);
      sCap.position.y = 0.80;

      // 镂空六角铂金哥特灯笼 + 柔光冰青玻璃芯 + 低矮雪花尖冠
      const cageGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.115, 0.105, 0.30, 6)), iceLampGlowMat);
      cageGlass.position.y = 0.99;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.32, 6)), platinumMat);
        bar.position.set(Math.cos(a) * 0.125, 0.99, Math.sin(a) * 0.125);
        slg.add(bar);
      }
      const cageRingBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.011, 6, 6)), platinumMat);
      cageRingBot.rotation.x = Math.PI * 0.5;
      cageRingBot.position.y = 0.85;
      const cageRingTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.012, 6, 6)), platinumMat);
      cageRingTop.rotation.x = Math.PI * 0.5;
      cageRingTop.position.y = 1.14;
      const hoodCrown = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.145, 0.15, 6)), platinumMat);
      hoodCrown.position.y = 1.22;
      const hoodStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.032, 0)), iceMineralFresnelMat);
      hoodStar.scale.set(0.8, 1.35, 0.8);
      hoodStar.position.y = 1.33;
      const iceLampHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0x93e5ff,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })));
      iceLampHalo.position.set(0, 1.00, 0);
      iceLampHalo.scale.set(0.76, 0.76, 1);

      slg.add(sFoot, sCol, sCap, cageGlass, cageRingBot, cageRingTop, hoodCrown, hoodStar, iceLampHalo);
      group.add(slg);

      updaters.push((dt, elapsed, env) => {
        const nf = (env && env.nightFactor) || 0;
        const df = (env && env.duskFactor) || 0;
        const pulse = 0.90 + 0.10 * Math.sin(elapsed * 2.6 + 1.1);
        iceLampHalo.material.opacity = Math.min(0.68, (0.20 + df * 0.20 + nf * 0.34) * pulse);
      });
    }

    // --- 教室 ③：东区宿舍 312（x = -7.5，左右非对称！与柱墩/门阶/长凳全面留足 >=0.28m！）---
    // 左侧（x = -9.18, z = -2.46）：提亮温润蜂蜜胡桃木 + 香槟金五金拉环/铜脚套 + 雪瓷顶嵌板的归舍信件立柜（与中部研习边几质感统一！）
    {
      const cabinetWoodTex = cloneRepeatTex(
        worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('warm') : null,
        1, 1
      );
      const cabinetWoodNorm = cloneRepeatTex(worldTex && worldTex.normals ? worldTex.normals.wood : null, 1, 1);
      const warmChestnutMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0x94613c,
        ...(cabinetWoodTex ? { map: cabinetWoodTex } : {}),
        ...(cabinetWoodNorm ? { normalMap: cabinetWoodNorm, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
        roughness: 0.46,
        metalness: 0.08,
      }));
      const warmChestnutInsetMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0x734628,
        ...(cabinetWoodTex ? { map: cabinetWoodTex } : {}),
        ...(cabinetWoodNorm ? { normalMap: cabinetWoodNorm, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
        roughness: 0.50,
        metalness: 0.08,
      }));

      const mg = new THREE.Group();
      // 按 1.65m 主角重校古董归舍信件立柜比例（scale 1.24 → 宽 0.62m × 高 1.56m × 深 0.34m，并前移至 -8.98, -2.35 彻底避让 -9.75 柱墩与门阶！）
      mg.position.set(-8.98, 0, -2.35);
      mg.scale.set(1.24, 1.24, 1.18);
      mg.add(H.createContactShadowDecal(tracker, { w: 0.64, d: 0.44, opacity: 0.38, y: 0.009, shape: 'rect' }));

      // 4 条温润胡桃木高脚 + 香槟金铜脚套与腿顶鎏金箍环（与中部研习边几一脉相承！）
      [[-0.20, -0.11], [0.20, -0.11], [-0.20, 0.11], [0.20, 0.11]].forEach(([lx, lz]) => {
        const footCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, 0.068, 8)), mats.gold);
        footCap.position.set(lx, 0.034, lz);
        const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.019, 0.38, 10)), warmChestnutMat);
        leg.position.set(lx, 0.25, lz);
        const legCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.024, 0.006, 6, 12)), mats.gold);
        legCollar.rotation.x = Math.PI * 0.5;
        legCollar.position.set(lx, 0.415, lz);
        mg.add(footCap, leg, legCollar);
      });
      const cabinet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 0.26, 0.27)), warmChestnutMat);
      cabinet.position.set(0, 0.56, 0);
      const waistGoldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.515, 0.016, 0.282)), mats.gold);
      waistGoldBand.position.set(0, 0.692, 0);
      const baseGoldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.512, 0.014, 0.280)), mats.gold);
      baseGoldBand.position.set(0, 0.432, 0);
      const drawerFace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.18, 0.022)), warmChestnutInsetMat);
      drawerFace.position.set(0, 0.56, 0.135);
      // 抽屉香槟金四边细线嵌框 + 中央复古金锁孔 + 双鎏金圆盾拉环五金
      const dfTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.43, 0.012, 0.014)), mats.gold);
      dfTop.position.set(0, 0.650, 0.146);
      const dfBot = dfTop.clone();
      dfBot.position.y = 0.470;
      const dfLft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.012, 0.186, 0.014)), mats.gold);
      dfLft.position.set(-0.209, 0.56, 0.146);
      const dfRgt = dfLft.clone();
      dfRgt.position.x = 0.209;
      const keyPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, 0.044, 0.010)), mats.gold);
      keyPlate.position.set(0, 0.56, 0.149);
      [-0.115, 0.115].forEach((kx) => {
        const backDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.010, 12)), mats.gold);
        backDisc.rotation.x = Math.PI * 0.5;
        backDisc.position.set(kx, 0.56, 0.149);
        const pullRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.019, 0.0055, 6, 14)), mats.gold);
        pullRing.position.set(kx, 0.542, 0.160);
        const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.011, 8, 6)), mats.gold);
        knob.position.set(kx, 0.56, 0.156);
        mg.add(backDisc, pullRing, knob);
      });
      mg.add(cabinet, waistGoldBand, baseGoldBand, drawerFace, dfTop, dfBot, dfLft, dfRgt, keyPlate);

      // 上层 3×2 分层信格木架（温润蜂蜜胡桃木 + 雪瓷顶嵌板 + 双道香槟金雕花檐线）
      const backBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.52, 0.026)), warmChestnutInsetMat);
      backBoard.position.set(0, 0.95, -0.11);
      const sideL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, 0.52, 0.24)), warmChestnutMat);
      sideL.position.set(-0.23, 0.95, 0);
      const sideR = sideL.clone();
      sideR.position.x = 0.23;
      const topCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.048, 0.28)), warmChestnutMat);
      topCornice.position.set(0, 1.23, 0.01);
      const topMarbleCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.014, 0.23)), mats.porcelainMarble);
      topMarbleCap.position.set(0, 1.258, 0.01);
      const topBrassLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.526, 0.016, 0.288)), mats.gold);
      topBrassLine.position.set(0, 1.202, 0.01);
      const topBrassUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.516, 0.010, 0.278)), mats.gold);
      topBrassUpper.position.set(0, 1.254, 0.01);
      const shelfMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.022, 0.22)), warmChestnutMat);
      shelfMid.position.set(0, 0.95, 0);
      const shelfEdgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.010, 0.012)), mats.gold);
      shelfEdgeGold.position.set(0, 0.95, 0.112);
      mg.add(backBoard, sideL, sideR, topCornice, topMarbleCap, topBrassLine, topBrassUpper, shelfMid, shelfEdgeGold);

      [-0.078, 0.078].forEach((vx) => {
        const vDiv = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.50, 0.22)), warmChestnutMat);
        vDiv.position.set(vx, 0.95, 0);
        mg.add(vDiv);
      });

      // 各信格内错落插放的羊皮卷轴与火漆封口信封（满满温馨归舍生活气息！）
      [
        { x: -0.152, y: 0.74, type: 'env', rotZ: 0.08 },
        { x: 0.0,    y: 0.74, type: 'scroll', rotZ: -0.10 },
        { x: 0.152,  y: 0.74, type: 'env', rotZ: -0.05 },
        { x: -0.152, y: 1.00, type: 'scroll', rotZ: 0.12 },
        { x: 0.152,  y: 1.00, type: 'env', rotZ: 0.06 },
      ].forEach((it) => {
        if (it.type === 'scroll') {
          const sr = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.019, 0.019, 0.22, 10)), parchmentEnvMat);
          sr.rotation.set(Math.PI * 0.5 - 0.18, it.rotZ, 0);
          sr.position.set(it.x, it.y + 0.03, 0.04);
          const sBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.021, 0.004, 6, 10)), mats.royalBlue);
          sBand.position.set(it.x, it.y + 0.03, 0.06);
          mg.add(sr, sBand);
        } else {
          const envMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.110, 0.080, 0.014)), parchmentEnvMat);
          envMesh.position.set(it.x, it.y + 0.04, 0.05);
          envMesh.rotation.set(-0.22, 0, it.rotZ);
          const seal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 8)), waxRedMat);
          seal.rotation.x = Math.PI * 0.5 - 0.22;
          seal.position.set(it.x, it.y + 0.04, 0.062);
          mg.add(envMesh, seal);
        }
      });
      group.add(mg);
    }

    // 右侧（x = -6.02, z = -2.42）：按 1.65m 主角重校为高挑枫丹鹅颈暖光街灯（stemRod 加长至 2.05m，灯笼中心升至 2.08m，彻底告别侏儒灯！）
    {
      const flg = new THREE.Group();
      flg.position.set(-6.02, 0, -2.42);
      flg.add(H.createContactShadowDecal(tracker, { w: 0.58, d: 0.58, opacity: 0.38, y: 0.009, shape: 'oval' }));

      const baseMarblePad = new THREE.Mesh(applyPropAO(tracker.geo(new THREE.CylinderGeometry(0.19, 0.22, 0.08, 8)), {
        bottomBand: 0.40, bottomStrength: 0.24,
      }), mats.porcelainStoneAO);
      baseMarblePad.position.y = 0.04;
      const baseDisk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.145, 0.18, 0.06, 12)), mats.ironBracket);
      baseDisk.position.y = 0.11;
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + 0.5;
        const ca = Math.cos(a), sa = Math.sin(a);
        const scrollFoot = new THREE.Mesh(
          tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
            new THREE.Vector3(ca * 0.045, 0.28, sa * 0.045),
            new THREE.Vector3(ca * 0.15, 0.17, sa * 0.15),
            new THREE.Vector3(ca * 0.195, 0.085, sa * 0.195),
          ]), 10, 0.017, 6, false)),
          mats.ironBracket
        );
        flg.add(scrollFoot);
      }
      const stemRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.034, 2.05, 12)), mats.ironBracket);
      stemRod.position.y = 1.15;
      const stemCollarLo = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.011, 6, 14)), mats.gold);
      stemCollarLo.rotation.x = Math.PI * 0.5;
      stemCollarLo.position.y = 0.56;
      const stemCollarMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.010, 6, 14)), mats.gold);
      stemCollarMid.rotation.x = Math.PI * 0.5;
      stemCollarMid.position.y = 1.28;
      const stemCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.035, 0.010, 6, 14)), mats.gold);
      stemCollar.rotation.x = Math.PI * 0.5;
      stemCollar.position.y = 1.88;

      // 优雅锻铁鹅颈弯臂（顶点拱至 2.40m，轻垂吊起中心位于 y = 2.08m 的大号六角暖金磨砂玻璃灯笼！）
      const neckCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 2.15, 0),
        new THREE.Vector3(-0.04, 2.36, 0.02),
        new THREE.Vector3(-0.18, 2.40, 0.07),
        new THREE.Vector3(-0.27, 2.26, 0.09),
      ]);
      const neck = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(neckCurve, 16, 0.017, 8, false)), mats.ironBracket);
      const scrollBrace = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 1.92, 0),
        new THREE.Vector3(-0.12, 2.08, 0.04),
        new THREE.Vector3(-0.16, 2.32, 0.06),
      ]), 10, 0.011, 6, false)), mats.gold);

      const lanternHead = new THREE.Group();
      lanternHead.position.set(-0.27, 2.08, 0.09);
      const lhGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.116, 0.086, 0.28, 6)), dormLampGlowMat);
      const lhCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.150, 0.120, 6)), mats.ironBracket);
      lhCap.position.y = 0.185;
      const lhRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.124, 0.011, 6, 12)), mats.gold);
      lhRim.rotation.x = Math.PI * 0.5;
      lhRim.position.y = 0.138;
      const lhFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.025, 0.076, 6)), mats.gold);
      lhFinial.rotation.x = Math.PI;
      lhFinial.position.y = -0.175;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0075, 0.0075, 0.28, 5)), mats.ironBracket);
        rib.position.set(Math.cos(a) * 0.110, 0, Math.sin(a) * 0.110);
        lanternHead.add(rib);
      }
      const warmHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffd080,
        transparent: true,
        opacity: 0.30,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })));
      warmHalo.scale.set(1.02, 1.02, 1);
      lanternHead.add(lhGlass, lhCap, lhRim, lhFinial, warmHalo);

      flg.add(baseMarblePad, baseDisk, stemRod, stemCollarLo, stemCollarMid, stemCollar, neck, scrollBrace, lanternHead);
      group.add(flg);

      updaters.push((dt, elapsed, env) => {
        const nf = (env && env.nightFactor) || 0;
        const df = (env && env.duskFactor) || 0;
        const pulse = 0.90 + 0.10 * Math.sin(elapsed * 3.1 + 0.6);
        warmHalo.material.opacity = Math.min(0.72, (0.24 + df * 0.22 + nf * 0.34) * pulse);
      });
    }

    // --- 教室 ④：星穹藏书馆（x = +18.45）门框前左右（前移至 16.96, -2.36 与 20.15, -2.42 彻底脱离 16.25 柱墩、门阶与壁龛！）---
    {
      // 左侧（16.96, -2.36）：双色拉丝古铜 (#B8964E) × 深蓝淬火精钢 (#232D3F) 刻度齿环机械浑天仪
      const astGroup = new THREE.Group();
      astGroup.position.set(16.96, 0, -2.36);
      astGroup.add(H.createContactShadowDecal(tracker, { w: 0.66, d: 0.66, opacity: 0.36, y: 0.009, shape: 'oval' }));
      const astCol = new THREE.Mesh(applyPropAO(tracker.geo(new THREE.CylinderGeometry(0.16, 0.22, 0.78, 10)), {
        bottomBand: 0.24, bottomStrength: 0.24, topBand: 0.18, topStrength: 0.18,
      }), mats.carraraSculptAO);
      astCol.position.y = 0.39;
      const astCap = new THREE.Mesh(applyPropAO(tracker.geo(new THREE.CylinderGeometry(0.24, 0.18, 0.08, 10)), {
        bottomBand: 0.45, bottomStrength: 0.22, downwardStrength: 0.24,
      }), mats.porcelainStoneAO);
      astCap.position.y = 0.82;

      // 柱顶倒角啮合齿轮盘（20 齿古铜镂空主齿盘 + 3 枚 10 齿深蓝精钢小齿轮 + 蓝钢中轴套 + 6 枚六角铜螺栓）
      const astGearY = 0.875;
      const astMasterGear = new THREE.Mesh(
        buildCloisterBeveledGearGeo(THREE, tracker, { pitchR: 0.165, teeth: 20, toothDepth: 0.018, thickness: 0.018, boreR: 0.032, cutouts: 5, bevel: 0.0032 }),
        mats.antiqueBrass
      );
      astMasterGear.position.y = astGearY;
      const astSpindleHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.095, 12)), mats.bluedSteel);
      astSpindleHub.position.y = astGearY + 0.035;
      const astPinionGeo = buildCloisterBeveledGearGeo(THREE, tracker, { pitchR: 0.068, teeth: 10, toothDepth: 0.015, thickness: 0.019, boreR: 0.015, cutouts: 0, bevel: 0.0028 });
      const astPinions = [];
      for (let p = 0; p < 3; p++) {
        const pa = (p / 3) * Math.PI * 2 + 0.3;
        const pin = new THREE.Mesh(astPinionGeo, p % 2 === 0 ? mats.bluedSteel : mats.antiqueBrass);
        pin.position.set(Math.cos(pa) * 0.182, astGearY + 0.012, Math.sin(pa) * 0.182);
        const pinAxle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.013, 0.036, 8)), mats.bluedSteel);
        pinAxle.position.copy(pin.position);
        astGroup.add(pin, pinAxle);
        astPinions.push(pin);
      }
      const astBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.011, 6));
      for (let b = 0; b < 6; b++) {
        const ba = (b / 6) * Math.PI * 2;
        const bolt = new THREE.Mesh(astBoltGeo, mats.antiqueBrass);
        bolt.position.set(Math.cos(ba) * 0.21, 0.865, Math.sin(ba) * 0.21);
        astGroup.add(bolt);
      }

      // 深蓝精钢子午承托弧 + 古铜地平刻度齿圈
      const astCradleArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.288, 0.013, 8, 28, Math.PI * 1.12)), mats.bluedSteel);
      astCradleArc.position.set(0, 1.20, 0);
      astCradleArc.rotation.z = -Math.PI * 1.06;
      const astHorizon = new THREE.Mesh(
        buildCloisterNotchedRingGeo(THREE, tracker, { outerR: 0.285, innerR: 0.256, depth: 0.015, notches: 28, notchLen: 0.012, bevel: 0.003 }),
        mats.antiqueBrass
      );
      astHorizon.rotation.x = Math.PI * 0.5;
      astHorizon.position.set(0, 1.20, 0);

      // 三重双色倒角刻度齿环天球核心 + 蓝钢晶笼 + 游星细轨
      const sphereRig = new THREE.Group();
      sphereRig.position.set(0, 1.20, 0);
      const ringA = new THREE.Mesh(
        buildCloisterNotchedRingGeo(THREE, tracker, { outerR: 0.246, innerR: 0.220, depth: 0.014, notches: 24, notchLen: 0.011, bevel: 0.0028 }),
        mats.antiqueBrass
      );
      const ringB = new THREE.Mesh(
        buildCloisterNotchedRingGeo(THREE, tracker, { outerR: 0.206, innerR: 0.184, depth: 0.013, notches: 20, notchLen: 0.0095, bevel: 0.0025 }),
        mats.bluedSteel
      );
      ringB.rotation.x = Math.PI * 0.36;
      const ringC = new THREE.Mesh(
        buildCloisterNotchedRingGeo(THREE, tracker, { outerR: 0.162, innerR: 0.144, depth: 0.010, notches: 16, notchLen: 0.008, bevel: 0.0022 }),
        mats.antiqueBrass
      );
      ringC.rotation.y = Math.PI * 0.42;
      const astAxis = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.58, 8)), mats.antiqueBrass);
      astAxis.rotation.z = 0.28;
      const astCage = new THREE.Mesh(
        tracker.geo(new THREE.IcosahedronGeometry(0.072, 0)),
        tracker.mat(new THREE.MeshStandardMaterial({
          color: 0x28426b,
          emissive: new THREE.Color(0x132644),
          emissiveIntensity: 0.20,
          roughness: 0.29,
          metalness: 0.84,
          envMapIntensity: 1.42,
          wireframe: true,
        }))
      );
      const astStarCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
        color: 0x60a5fa,
        emissive: new THREE.Color(0x38bdf8),
        emissiveIntensity: 0.58,
        roughness: 0.10,
        metalness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        transparent: true,
        opacity: 0.86,
      }));
      const starCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.056, 0)), astStarCoreMat);
      const astOrbSphere = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.016, 10, 8)), mats.antiqueBrass);
      astOrbSphere.position.set(0.162, 0, 0);
      ringC.add(astOrbSphere);
      sphereRig.add(ringA, ringB, ringC, astAxis, astCage, starCore);

      const astStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.026, 0.14, 8)), mats.antiqueBrass);
      astStem.position.y = 0.92;
      astGroup.add(astCol, astCap, astMasterGear, astSpindleHub, astStem, astCradleArc, astHorizon, sphereRig);
      group.add(astGroup);

      updaters.push((dt, elapsed) => {
        ringA.rotation.y = elapsed * 0.35;
        ringB.rotation.z = -elapsed * 0.48;
        ringC.rotation.x = elapsed * 0.62;
        starCore.rotation.y = -elapsed * 0.9;
        astCage.rotation.y = elapsed * 0.45;
        astMasterGear.rotation.y = elapsed * 0.30;
        for (let i = 0; i < astPinions.length; i++) {
          astPinions[i].rotation.y = -elapsed * 0.30 * (20 / 10);
        }
      });

      // 右侧（20.15, -2.42）：胡桃木雕花精装典籍还书立架
      const shelfGroup = new THREE.Group();
      shelfGroup.position.set(20.15, 0, -2.42);
      shelfGroup.add(H.createContactShadowDecal(tracker, { w: 0.78, d: 0.50, opacity: 0.36, y: 0.009, shape: 'rect' }));
      const shFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 1.02, 0.34)), walnutWoodMat);
      shFrameL.position.set(-0.30, 0.51, 0);
      const shFrameR = shFrameL.clone();
      shFrameR.position.x = 0.30;
      const shBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.05, 0.34)), walnutWoodMat);
      shBot.position.y = 0.14;
      const shMid = shBot.clone();
      shMid.position.y = 0.54;
      const shTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.06, 0.38)), walnutWoodMat);
      shTop.position.y = 1.02;
      const shTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.022, 0.39)), mats.gold);
      shTrim.position.y = 0.985;
      shelfGroup.add(shFrameL, shFrameR, shBot, shMid, shTop, shTrim);

      const libBooks = H.createDetailedBookstack(tracker, {
        count: 4,
        openBook: true,
        openLayout: 'top',
        bookmark: true,
        leaning: 1,
        scale: 0.66,
        seed: 73,
        withShadow: false,
      });
      libBooks.position.set(-0.04, 1.05, 0);
      shelfGroup.add(libBooks);
      updaters.push((dt, elapsed) => libBooks.update(elapsed));

      // 下两层错落竖排彩色精装古籍
      const spineCols = [0x1c3f8a, 0x6b2038, 0x1e5a5c, 0x4b2e78, 0x8a5c24];
      [0.31, 0.71].forEach((rowY, rIdx) => {
        for (let b = 0; b < 6; b++) {
          const bh = 0.24 + ((b + rIdx) % 3) * 0.032;
          const bMat = tracker.mat(new THREE.MeshStandardMaterial({
            color: spineCols[(b + rIdx * 2) % spineCols.length],
            roughness: 0.65,
          }));
          const bk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.062, bh, 0.22)), bMat);
          bk.position.set(-0.20 + b * 0.08, rowY - (0.30 - bh) * 0.5, 0.02);
          if (b === 5) bk.rotation.z = -0.14;
          shelfGroup.add(bk);
        }
      });
      group.add(shelfGroup);
    }

    // --- 教室 ⑤：皇家星穹礼堂（x = -18.45）门框前左右（前移至 -20.15, -2.42 与 -16.96, -2.36 彻底脱离 -16.25 柱墩、门阶与壁龛！）---
    const candBaseGeo = applyPropAO(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.22, 0.0),
      new THREE.Vector2(0.18, 0.12),
      new THREE.Vector2(0.10, 0.24),
      new THREE.Vector2(0.065, 0.92),
      new THREE.Vector2(0.15, 1.02),
      new THREE.Vector2(0.12, 1.06),
    ], 12)), { bottomBand: 0.22, bottomStrength: 0.22, downwardStrength: 0.22 });
    const waxCandleGeo = tracker.geo(new THREE.CylinderGeometry(0.034, 0.038, 0.24, 10));
    const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfbf4e2, roughness: 0.62 }));

    [
      { ax: -20.15, az: -2.42 },
      { ax: -16.96, az: -2.36 },
    ].forEach(({ ax, az }, idx) => {
      const ag = new THREE.Group();
      ag.position.set(ax, 0, az);
      ag.add(H.createContactShadowDecal(tracker, { w: 0.62, d: 0.62, opacity: 0.36, y: 0.009, shape: 'oval' }));
      const stand = new THREE.Mesh(candBaseGeo, mats.carraraSculptAO);
      const goldBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.016, 8, 18)), mats.gold);
      goldBand.rotation.x = Math.PI * 0.5;
      goldBand.position.y = 1.02;
      const candle = new THREE.Mesh(waxCandleGeo, waxMat);
      candle.position.y = 1.18;
      const flameRig = new THREE.Group();
      flameRig.position.y = 1.30;
      const fOut = new THREE.Mesh(softFlameOuterGeo, softFlameOuterMat);
      const fIn = new THREE.Mesh(softFlameInnerGeo, softFlameInnerMat);
      const fHalo = new THREE.Sprite(softFlameHaloMat);
      fHalo.position.y = 0.09;
      fHalo.scale.set(0.56, 0.56, 1);
      flameRig.add(fOut, fIn, fHalo);
      softFlames.push({ rig: flameRig, phase: idx * 2.3 + 0.9 });
      ag.add(stand, goldBand, candle, flameRig);
      group.add(ag);
    });
  }

  // 6c. 墙根极克制散落魔导草稿纸页（彻底移除易显脏斑的地面灰白散片 frostPetalSpecs！）
  const paperSpecs = [
    { x: -11.6, z: -2.72, w: 1.85, d: 0.78, count: 6, color: 0x9b1c2c, seed: 839 },
    { x: -4.65, z: -2.28, w: 1.45, d: 0.68, count: 4, color: 0x1e40af, seed: 821 },
    { x: 4.80,  z: -2.22, w: 1.35, d: 0.64, count: 4, color: 0x1658eb, seed: 827 },
  ];
  for (let i = 0; i < paperSpecs.length; i++) {
    const ps = paperSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'papers',
      count: ps.count,
      width: ps.w,
      depth: ps.d,
      scale: 0.85,
      color: ps.color,
      y: 0.013,
      seed: ps.seed,
    });
    sc.position.set(ps.x, 0, ps.z);
    group.add(sc);
    updaters.push((dt, elapsed, env) => sc.update(elapsed, env));
  }

  // ==========================================================================
  // 7. R7 沿哥特高窗斜切入廊的柔和冰蓝微光雪尘（中央压低高度，彻底清理 WATER MAGIC 牌面微白点！）
  // ==========================================================================
  const moteDensity = isSoftware ? 0.56 : 1.0;
  const sunMoteXs = [-13.0, -6.5, 0.0, 6.5, 13.0];
  for (let i = 0; i < sunMoteXs.length; i++) {
    const mx = sunMoteXs[i];
    const isCenter = Math.abs(mx) < 7.0;
    const motes = H.createSunbeamDustMotes(tracker, {
      count: Math.round((mx === 0 ? 34 : 26) * moteDensity),
      width: 3.4,
      height: isCenter ? 3.8 : 5.4,
      depth: 3.0,
      colors: [0xe0f2fe, 0xbae6fd, 0x7dd3fc, 0xfff8e6],
      size: 8.5,
      opacity: 0.30,
      speed: 0.24,
      seed: 1103 + i * 37,
    });
    motes.position.set(mx + 0.25, isCenter ? 2.35 : 3.15, 0.95);
    motes.rotation.set(-0.40, 0, 0.20);
    group.add(motes);
    updaters.push((dt, elapsed, env) => motes.update(dt, elapsed, env));
  }

  // 东落地窗前遥望钟塔交互专属冰晶微风闪烁光环（触发时点亮）
  const vistaSparkMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const vistaSpark = new THREE.Sprite(vistaSparkMat);
  vistaSpark.position.set(3.95, 3.85, -3.55);
  vistaSpark.scale.set(3.2, 4.6, 1);
  group.add(vistaSpark);
  let vistaPulseTimer = 0;

  // ==========================================================================
  // 8. R8 3 处贴合原著第二卷阿斯拉课间回廊氛围的克制 [E] 微交互
  //    坐标严检：全部位于 walkBounds 内且距出口/基底交互安全分隔！
  // ==========================================================================
  const dualNotesLines = [
    '翻开窗下边几上摊开的水/冰双修课堂手记：左侧仔细勾勒着六芒霜晶构型，右侧批注着安娜导师的提醒——「凝水为镜，先听魔力如溪流，再化零度寒晶。」',
    '书页间夹着一枚冰蓝丝带书签，旁注着细小笔迹：「上午听完安娜导师的水系课，午后去霍尔老师仅有八座的冰系静室，下课再去东端食堂抢焦糖布丁！」',
    '微风拂过白羽鹅毛笔与钴蓝墨水瓶，泛黄纸页浮起淡淡冰青微光——在阿斯拉的冬阳落地窗边慢慢抄录魔导笔记，真是再惬意不过的日常了。',
  ];
  const sageBustLines = [
    '端详雪瓷壁龛中的「星穹浑天星盘仪」与摊开镀金法典：黄铜星轨缓缓运转，底座铜盾镌刻着阿斯拉创校徽记。',
    '与右侧壁龛的水冰双晶礼冠遥遥呼应，这组圣器记述着学院星穹观象与冰系八座小班的百年学脉传承。',
    '指尖轻触冰凉如玉的大理石台座，铜环间泛起细微冰青微辉，回廊仿佛回荡着魔导先贤踏雪讲学的静谧余韵。',
  ];
  const belltowerVistaLines = [
    '驻足落地哥特尖拱窗前极目远眺：覆雪中庭喷泉静谧澄明，远处高耸的圣晶钟塔在冬阳下泛起皇家蓝与香槟金辉。',
    '穿廊寒风携来钟塔悠远的课前预备铃声——安娜·贝尔导师的水系魔导课快要开讲了，教室就在左手边几步之外。',
    '几片细雪拂过清透水晶窗棂，映出钟塔尖顶的蓝白尖廓：十二岁踏入阿斯拉后的每一个雪日，都比想象中温柔明亮许多。',
  ];

  let notesIdx = 0;
  let bustIdx = 0;
  let vistaIdx = 0;

  const interactables = [
    {
      id: 'cloister_dual_magic_notes',
      label: '翻阅窗下边几的水/冰双修笔记',
      prompt: '按 [E] 翻阅窗下边几遗落的水/冰双修笔记',
      x: -3.26,
      z: -1.48,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('paper');
        sfx('crystal');
        heroStudyBench.triggerInspect();
        pulse({ color: 0x7dd3fc, intensity: 3.4, x: -3.14, y: 1.1, z: -2.26 });
        msg(dualNotesLines[notesIdx % dualNotesLines.length], 4600);
        notesIdx++;
      },
    },
    {
      id: 'cloister_sage_bust_plaque',
      label: '端详壁龛「星穹浑天仪」学院圣器',
      prompt: '按 [E] 端详壁龛「星穹浑天仪」学院圣器',
      x: -2.08,
      z: -1.65,
      radius: 1.55,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('chime');
        heroSageBust.triggerInspect();
        pulse({ color: 0x93c5fd, intensity: 3.6, x: -2.08, y: 2.0, z: -3.2 });
        msg(sageBustLines[bustIdx % sageBustLines.length], 4600);
        bustIdx++;
      },
    },
    {
      id: 'cloister_belltower_vista',
      label: '临窗遥望雪庭与圣晶钟塔',
      prompt: '按 [E] 临窗遥望阿斯拉雪庭与钟塔',
      x: 3.95,
      z: -1.75,
      radius: 1.65,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('bell');
        vistaPulseTimer = 3.4;
        pulse({ color: 0xbae6fd, intensity: 3.8, x: 3.95, y: 3.6, z: -3.6 });
        msg(belltowerVistaLines[vistaIdx % belltowerVistaLines.length], 4600);
        vistaIdx++;
      },
    },
  ];

  // 为 3 处新增微交互铺设统一冰青地面呼吸印记，并将浮空菱形缩小 65% 化作柔和冰蓝微光雪尘！
  const interactMarkers = interactables.map((item) => {
    const mk = H.createFloorMarker(tracker, {
      color: 0x7dd3fc,
      radius: 0.54,
      isPortal: false,
    });
    mk.group.traverse((child) => {
      if (child && child.isMesh && child.geometry && child.geometry.type === 'OctahedronGeometry') {
        child.scale.multiplyScalar(0.35);
        if (child.material) {
          child.material.color.setHex(0x7dd3fc);
          child.material.blending = THREE.AdditiveBlending;
          child.material.opacity = 0.22;
        }
      }
    });
    mk.group.position.set(item.x, 0, item.z);
    group.add(mk.group);
    return mk;
  });

  // ==========================================================================
  // 每帧零 GC 联动 update(dt, elapsed, env) 与全量释放 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.08, Math.max(0, dt || 0.016));
    const t = elapsed || 0;
    const e = env || {};

    // 1. 更新替换后的吊灯水滴柔焰轻颤
    const nightBoost = (e.nightFactor || 0) * 0.35 + (e.duskFactor || 0) * 0.22;
    softFlameHaloMat.opacity = Math.min(0.78, 0.36 + nightBoost * 0.42 + Math.sin(t * 7.2) * 0.05);
    for (let i = 0; i < softFlames.length; i++) {
      const sf = softFlames[i];
      const sy = 0.88 + 0.18 * Math.sin(t * 8.6 + sf.phase);
      const sx = 0.94 + 0.06 * Math.cos(t * 7.1 + sf.phase);
      sf.rig.scale.set(sx, sy, sx);
    }

    // 2. 更新窗台冰蓝风铃草材质夜光
    mats.frostBell.emissiveIntensity = 0.24 + nightBoost * 0.55 + Math.sin(t * 2.0) * 0.06;

    // 3. 更新临窗遥望钟塔交互微风闪烁光辉
    if (vistaPulseTimer > 0) {
      vistaPulseTimer = Math.max(0, vistaPulseTimer - safeDt);
      const envA = Math.sin(Math.min(1, vistaPulseTimer / 3.4) * Math.PI);
      vistaSparkMat.opacity = envA * 0.48 * (0.86 + 0.14 * Math.sin(t * 6.5));
      const vs = 1.0 + envA * 0.22;
      vistaSpark.scale.set(3.2 * vs, 4.6 * vs, 1);
    } else {
      vistaSparkMat.opacity = 0;
    }

    // 4. 更新全部器物、花箱植被、壁龛雕像、灯柱、院旗与体积光尘
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, t, e);
    }

    // 5. 更新地面微交互印记
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(t);
    }
  }

  function dispose() {
    for (let i = detachedNodes.length - 1; i >= 0; i--) {
      try {
        const node = detachedNodes[i];
        if (node && node.parent) node.parent.remove(node);
      } catch (_) {}
    }
    detachedNodes.length = 0;

    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;

    updaters.length = 0;
    softFlames.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
