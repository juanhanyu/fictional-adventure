/**
 * js/world3d/layers/wind_god_altar/near.js
 * 风暴眼 · 云巅风神古祭坛（wind_god_altar）— 前景框景与中景神殿精修层
 *
 * 严格遵循零 import、零新增 PointLight、纯 LF、绝不污染共享 worldTex 贴图、严防遮挡 4 机位铁律：
 *   1. 可逆替换粗糙占位（dispose() 100% 复原）：
 *      - 隐藏原景 6 座硬圆锥火焰火盆，原位精建雪瓷香槟金车床莲座灵火火盆 + GLSL 流动双色青金灵焰
 *      - 隐藏前缘 3 块粗方压边盒，原位精建风蚀斜角雕纹崖边护石
 *   2. R2 电影级前景框景（z >= 3.35 > walkBounds.maxZ + 0.75，严守左右外翼 |x| >= 7.4，零遮挡中央与 4 机位）：
 *      - 左右风蚀古神石拱翼（简洁无多余突兀圆箍与十二面体碎石块）+ 24 面真凹槽古典残柱鼓石
 *      - 4 道极纤细高斯羽化半透明淡青丝缕气流带（零粗水管，严格避开石拱柱体）
 *   3. R3 中景祭坛神柱与古石台立面精雕：
 *      - 沿后弧 8 根希腊科林斯神柱间改建通透低矮古典大理石雕栏护槛（彻底移除与希腊柱冲突的尖顶哥特拱）
 *      - 4 面悬于完整主柱、迎风顺流翻卷 38°–52° 的天翼风纹神殿绸幡（无中世纪十字盾、无独立落地旗杆）
 *   4. R4 全景建筑/仪器全量接触阴影贴花（零暗黑油斑水洼贴花）
 *   5. R7 螺旋升腾的冰青与香槟金体积魔力光尘（H.createSunbeamDustMotes）
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'wind_god_altar_near_layer';

  const walkBounds =
    (sceneMeta && sceneMeta.walkBounds) ||
    (meta && meta.walkBounds) ||
    { minX: -16.5, maxX: 16.5, minZ: -2.4, maxZ: 2.5 };
  const fgEdgeZ = walkBounds.maxZ + 0.85; // 3.35，严格位于 walkBounds 前缘之外
  const ALTAR_Z = -4.2;

  // 精确匹配祭坛圆盘 (y=0.004)、滑翔断台 (y=0.0)、主走道 (y=-0.015) 与两侧断桥 (y=-0.01) 地表高度，杜绝悬浮与 Z-fighting
  function getSurfaceY(x, z) {
    const dx = x;
    const dz = z - ALTAR_Z;
    if (dx * dx + dz * dz <= 8.30 * 8.30) return 0.004;
    if (x >= 8.2 && x <= 11.4 && z >= -0.05 && z <= 3.35) return 0.0;
    if (Math.abs(x) <= 10.4 && z >= -2.55 && z <= 2.65) return -0.015;
    return -0.010;
  }

  // 共享 PBR 凹凸/粗糙度贴图（严禁放进 tracker.tex()！）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 哑光古雪瓷白石 / 风化圣石 / 崖岩 / 香槟古铜 / 克制冰青符文材质（干石 roughness 0.72~0.86，严禁死白过曝！）
  const porcelainStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe6f4,
    bumpMap: bumpAshlar,
    bumpScale: 0.032,
    roughnessMap: roughAshlar,
    roughness: 0.74,
    metalness: 0.04,
  }));

  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb4c6dc,
    bumpMap: bumpAshlar,
    bumpScale: 0.038,
    roughnessMap: roughAshlar,
    roughness: 0.82,
    metalness: 0.04,
  }));

  const cliffRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x738aa8,
    bumpMap: bumpAshlar,
    bumpScale: 0.040,
    roughnessMap: roughAshlar,
    roughness: 0.88,
    metalness: 0.04,
  }));

  const champagneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb96c,
    bumpMap: bumpIron,
    bumpScale: 0.014,
    roughnessMap: roughIron,
    roughness: 0.36,
    metalness: 0.78,
  }));

  const bronzeFiligreeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6a6152,
    bumpMap: bumpIron,
    bumpScale: 0.018,
    roughnessMap: roughIron,
    roughness: 0.44,
    metalness: 0.76,
  }));

  const iceRuneGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9ceeff,
    emissive: new THREE.Color(0x4ce8ff),
    emissiveIntensity: 0.76,
    roughness: 0.24,
    metalness: 0.16,
  }));

  const goldRuneGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4e3b2,
    emissive: new THREE.Color(0xe6be68),
    emissiveIntensity: 0.72,
    roughness: 0.26,
    metalness: 0.22,
  }));

  const emberCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a5cc8,
    emissive: new THREE.Color(0x1658eb),
    emissiveIntensity: 0.56,
    roughness: 0.68,
    metalness: 0.08,
  }));

  // 精细凹槽石雕 + 风化做旧 PBR 纹理套组（专供 6 尊火盆高脚石座，告别光滑白塑料高脚杯！）
  function createFlutedBrazierPedestalPbr() {
    const sz = 256;
    const hash2 = (ix, iy, sd) => {
      let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(sd, 1442695041);
      n = (n ^ (n >>> 13)) >>> 0;
      n = Math.imul(n, 1274126177) >>> 0;
      return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    };
    const tNoise = (u, v, p, sd) => {
      const x = ((u % 1) + 1) % 1 * p;
      const y = ((v % 1) + 1) % 1 * p;
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const x1 = (x0 + 1) % p;
      const y1 = (y0 + 1) % p;
      const fx = x - x0;
      const fy = y - y0;
      const sx = fx * fx * (3 - 2 * fx);
      const sy = fy * fy * (3 - 2 * fy);
      return (hash2(x0, y0, sd) + (hash2(x1, y0, sd) - hash2(x0, y0, sd)) * sx) * (1 - sy)
           + (hash2(x0, y1, sd) + (hash2(x1, y1, sd) - hash2(x0, y1, sd)) * sx) * sy;
    };
    const diff = new Uint8Array(sz * sz * 4);
    const rough = new Uint8Array(sz * sz * 4);
    const hBuf = new Float32Array(sz * sz);
    const flutes = 16;

    for (let y = 0; y < sz; y++) {
      const v = y / sz;
      // 中柱段 v ∈ [0.22, 0.78] 呈现清晰古典垂直凹槽，上下端呈现横向石雕线脚与底座风化积灰
      const fluteBand = Math.max(0.0, Math.min(1.0, Math.min((v - 0.18) / 0.08, (0.82 - v) / 0.08)));
      const baseGrime = Math.max(0.0, 1.0 - v / 0.24) * 0.14;
      const ringGroove = (Math.abs(v - 0.19) < 0.014 || Math.abs(v - 0.81) < 0.014) ? 0.55 : 1.0;

      for (let x = 0; x < sz; x++) {
        const u = x / sz;
        const fp = (u * flutes) % 1.0;
        let fluteCut = 0.0;
        if (fp > 0.14 && fp < 0.86) {
          fluteCut = Math.sin(((fp - 0.14) / 0.72) * Math.PI);
        }
        const grain = tNoise(u, v, 16, 4401) * 0.55 + tNoise(u, v, 32, 4457) * 0.30 + tNoise(u, v, 64, 4513) * 0.15;
        const hVal = Math.max(0.0, (0.62 - fluteCut * 0.36 * fluteBand) * ringGroove + (grain - 0.5) * 0.18);
        hBuf[y * sz + x] = hVal;

        // 冷调风化雪瓷灰白石（凹槽内沉入柔和蓝灰 AO 阴影，彻底消除白塑料高脚杯感！）
        const ao = 1.0 - fluteCut * 0.20 * fluteBand - baseGrime - (1.0 - ringGroove) * 0.26;
        const shade = (0.86 + grain * 0.16) * ao;
        const idx = (y * sz + x) * 4;
        diff[idx] = Math.max(0, Math.min(255, Math.round(202 * shade)));
        diff[idx + 1] = Math.max(0, Math.min(255, Math.round(212 * shade)));
        diff[idx + 2] = Math.max(0, Math.min(255, Math.round(226 * shade)));
        diff[idx + 3] = 255;

        const rghByte = Math.max(212, Math.min(250, Math.round((0.86 + (1.0 - grain) * 0.10 + fluteCut * 0.04 * fluteBand) * 255)));
        rough[idx] = rghByte;
        rough[idx + 1] = rghByte;
        rough[idx + 2] = rghByte;
        rough[idx + 3] = 255;
      }
    }

    const norm = new Uint8Array(sz * sz * 4);
    const strength = 3.6;
    for (let y = 0; y < sz; y++) {
      const ym = Math.max(0, y - 1);
      const yp = Math.min(sz - 1, y + 1);
      for (let x = 0; x < sz; x++) {
        const xm = (x - 1 + sz) % sz;
        const xp = (x + 1) % sz;
        const gx = (hBuf[ym * sz + xp] + 2 * hBuf[y * sz + xp] + hBuf[yp * sz + xp])
                 - (hBuf[ym * sz + xm] + 2 * hBuf[y * sz + xm] + hBuf[yp * sz + xm]);
        const gy = (hBuf[yp * sz + xm] + 2 * hBuf[yp * sz + x] + hBuf[yp * sz + xp])
                 - (hBuf[ym * sz + xm] + 2 * hBuf[ym * sz + x] + hBuf[ym * sz + xp]);
        let nx = -gx * strength;
        let ny = -gy * strength;
        let nz = 1.0;
        const inv = 1.0 / Math.max(1e-5, Math.hypot(nx, ny, nz));
        nx *= inv; ny *= inv; nz *= inv;
        const idx = (y * sz + x) * 4;
        norm[idx] = Math.round((nx * 0.5 + 0.5) * 255);
        norm[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        norm[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        norm[idx + 3] = 255;
      }
    }

    const map = tracker.tex(new THREE.DataTexture(diff, sz, sz, THREE.RGBAFormat));
    const normalMap = tracker.tex(new THREE.DataTexture(norm, sz, sz, THREE.RGBAFormat));
    const roughnessMap = tracker.tex(new THREE.DataTexture(rough, sz, sz, THREE.RGBAFormat));
    if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
    [map, normalMap, roughnessMap].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.anisotropy = 16;
      t.needsUpdate = true;
    });
    return { map, normalMap, roughnessMap };
  }

  const brazierPedPbr = createFlutedBrazierPedestalPbr();
  const brazierPedStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: brazierPedPbr.map,
    normalMap: brazierPedPbr.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: brazierPedPbr.roughnessMap,
    roughness: 0.80,
    metalness: 0.03,
    envMapIntensity: 0.30,
  }));

  // 哑光锻打黑铁钵材质（内壁粗糙度 0.78 >= 0.70，彻底消除铁碗内壁镜面死白！）
  const brazierIronBowlMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x363d48,
    bumpMap: bumpIron,
    bumpScale: 0.028,
    roughnessMap: roughIron,
    roughness: 0.78,
    metalness: 0.42,
    envMapIntensity: 0.26,
  }));

  // 动画与可逆掩隐容器
  const maskedNearObjs = [];
  const windFlowShaders = [];
  const spiritFlameMats = [];
  const spiritHaloEntries = [];
  const bannerAnimators = [];
  const dustAnimators = [];

  /* ==========================================================================
   * 【零】可逆替换原场景粗糙硬圆锥火焰火盆（6 座）与前缘粗方石盒（3 块）
   *       原场景 2 盏 brazierLights 直接挂在 built.group 下，掩隐火盆组完全保留原有光源
   * ========================================================================== */
  const brazierXs = [-8.6, -5.0, -2.3, 2.3, 5.0, 8.6];
  if (built && built.group && Array.isArray(built.group.children)) {
    const topChildren = built.group.children;
    for (let i = 0; i < topChildren.length; i++) {
      const obj = topChildren[i];
      if (!obj || !obj.isGroup) continue;

      // 精确匹配 6 座原始硬圆锥火焰火盆组
      const px = obj.position.x;
      const pz = obj.position.z;
      const matchesBrazierPos = brazierXs.some(
        (bx) => Math.abs(px - bx) < 0.15 && Math.abs(pz - (-3.4 - Math.abs(bx) * 0.14)) < 0.15
      );
      if (
        matchesBrazierPos &&
        Array.isArray(obj.children) &&
        obj.children.some((c) => c.isMesh && c.geometry && c.geometry.type === 'ConeGeometry')
      ) {
        maskedNearObjs.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
        continue;
      }

      // 精确匹配 altarGroup 内前缘 z=2.72 的 3 块粗方压边盒
      if (Math.abs(px) < 0.01 && Math.abs(pz) < 0.01 && Array.isArray(obj.children) && obj.children.length > 20) {
        for (let j = 0; j < obj.children.length; j++) {
          const ch = obj.children[j];
          if (
            ch &&
            ch.isMesh &&
            ch.geometry &&
            ch.geometry.type === 'BoxGeometry' &&
            ch.position &&
            Math.abs(ch.position.z - 2.72) < 0.08 &&
            Math.abs(ch.position.y - 0.12) < 0.08
          ) {
            maskedNearObjs.push({ obj: ch, prevVisible: ch.visible });
            ch.visible = false;
          }
        }
      }
    }
  }

  // 共享精细古典 16 凹槽石雕火盆高脚底座（48 段周向 + 实体凹凸柱槽）+ 32 段锻打黑铁莲瓣钵
  function createFlutedBrazierPedGeo() {
    const profile = [
      [0.002, 0.00, 0.0],
      [0.42,  0.00, 0.0],
      [0.41,  0.08, 0.0],
      [0.37,  0.13, 0.0],
      [0.32,  0.18, 0.0],
      [0.25,  0.24, 0.45],
      [0.215, 0.34, 1.0],
      [0.235, 0.50, 1.0],
      [0.205, 0.64, 1.0],
      [0.23,  0.71, 0.45],
      [0.34,  0.79, 0.0],
      [0.35,  0.82, 0.0],
      [0.002, 0.82, 0.0],
    ];
    const flutes = 16;
    const radSegs = 48;
    const stride = radSegs + 1;
    const pos = [];
    const uv = [];
    const idx = [];

    for (let iy = 0; iy < profile.length; iy++) {
      const [baseR, py, fluteWeight] = profile[iy];
      const v = Math.max(0, Math.min(1, py / 0.82));
      for (let ix = 0; ix <= radSegs; ix++) {
        const u = ix / radSegs;
        const th = u * Math.PI * 2;
        const fp = (u * flutes) % 1.0;
        let groove = 0.0;
        if (fp > 0.15 && fp < 0.85) {
          groove = Math.sin(((fp - 0.15) / 0.70) * Math.PI);
        }
        const r = Math.max(0.002, baseR - groove * 0.018 * fluteWeight);
        pos.push(Math.cos(th) * r, py, Math.sin(th) * r);
        uv.push(u, v);
      }
    }
    for (let iy = 0; iy < profile.length - 1; iy++) {
      for (let ix = 0; ix < radSegs; ix++) {
        const a = iy * stride + ix;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  const brazierPedGeo = createFlutedBrazierPedGeo();

  const brazierBowlGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.78),
    new THREE.Vector2(0.24, 0.80),
    new THREE.Vector2(0.46, 0.96),
    new THREE.Vector2(0.50, 1.06),
    new THREE.Vector2(0.42, 1.08),
    new THREE.Vector2(0.32, 0.94),
    new THREE.Vector2(0.002, 0.90),
  ], 32));

  const brazierCollarGeo = tracker.geo(new THREE.TorusGeometry(0.465, 0.024, 8, 24));
  const brazierLowRingGeo = tracker.geo(new THREE.TorusGeometry(0.39, 0.018, 8, 22));
  const brazierBaseRingGeo = tracker.geo(new THREE.TorusGeometry(0.35, 0.020, 8, 20));
  // 敞口外扩莲花护爪（由钵口 r=0.44 向外上方优雅翻卷至 r=0.61, y=1.24，绝不封顶交叉穿焰！）
  const brazierGuardCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.41, 0.96, 0),
    new THREE.Vector3(0.50, 1.07, 0),
    new THREE.Vector3(0.58, 1.18, 0),
    new THREE.Vector3(0.61, 1.24, 0),
  ]);
  const brazierGuardGeo = tracker.geo(new THREE.TubeGeometry(brazierGuardCurve, 12, 0.017, 6, false));
  const brazierClawTipGeo = tracker.geo(new THREE.SphereGeometry(0.028, 8, 8));

  // 三片轻盈交错星形曲面（60° 均分 + 柔和灵焰轮廓，完全收束于敞口之内 r <= 0.30 < 0.44 零互插！）
  function buildLayeredFlameGeo() {
    const planes = [];
    for (let k = 0; k < 3; k++) {
      const p = new THREE.PlaneGeometry(0.58, 0.96, 6, 14);
      p.translate(0, 0.44, 0);
      p.rotateY((k / 3) * Math.PI);
      planes.push(p);
    }
    let totalVerts = 0;
    let totalIdx = 0;
    planes.forEach((p) => {
      totalVerts += p.attributes.position.count;
      totalIdx += p.index.count;
    });
    const mPos = new Float32Array(totalVerts * 3);
    const mUv = new Float32Array(totalVerts * 2);
    const mIdx = new Uint16Array(totalIdx);
    let vOff = 0;
    let iOff = 0;
    planes.forEach((p) => {
      mPos.set(p.attributes.position.array, vOff * 3);
      mUv.set(p.attributes.uv.array, vOff * 2);
      const idxArr = p.index.array;
      for (let j = 0; j < idxArr.length; j++) mIdx[iOff + j] = idxArr[j] + vOff;
      vOff += p.attributes.position.count;
      iOff += idxArr.length;
      p.dispose();
    });
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(mUv, 2));
    geo.setIndex(new THREE.BufferAttribute(mIdx, 1));
    return geo;
  }
  const spiritFlameGeo = buildLayeredFlameGeo();

  function createSpiritFlameMat(phase) {
    // 严格防过曝控光：底端压低亮度起燃（深皇家蓝 #1658EB -> 冰晶青 #38D9FF -> 柔青顶），向 -X（左下）轻盈迎风倾斜与 4 面旗帜统一！
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uPhase: { value: phase },
        uWind: { value: 0.78 },
        uEmissiveScale: { value: 0.76 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        uniform float uWind;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float h = clamp(uv.y, 0.0, 1.0);
          float bend = pow(h, 1.25);
          float sway = sin(uTime * 5.8 + h * 4.8 + uPhase) * 0.068 * h * h;
          // 与 4 面柱旗与暴风雨丝完全同向：向 -X（左下）轻盈迎风斜曳
          float gust = (0.145 + uWind * 0.165) * bend;
          p.x += sway - gust;
          p.y -= 0.048 * bend * (0.60 + uWind * 0.50);
          p.z += cos(uTime * 4.9 + h * 4.0 + uPhase) * 0.044 * h * h;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        uniform float uEmissiveScale;
        varying vec2 vUv;
        void main() {
          vec2 uv = vUv;
          float cx = (uv.x - 0.5) * 2.0;
          // 多频轻盈焰舌剪影（外舌摇曳分叉 + 顺风尖顶轻扬，杜绝柱状白炽灯管）
          float w1 = sin(uv.y * 8.5 - uTime * 7.6 + uPhase) * 0.16;
          float w2 = cos(uv.y * 15.0 - uTime * 10.8 + uPhase * 1.9) * 0.08;
          float shiftX = cx - (w1 * 0.55 + w2 * 0.45) * pow(uv.y, 0.9);
          float halfW = mix(0.66, 0.04, pow(uv.y, 0.78)) + abs(w2) * 0.34 * (1.0 - uv.y * 0.4);
          float radial = 1.0 - smoothstep(halfW * 0.22, max(0.05, halfW), abs(shiftX));
          // 焰舌顶部轻盈分叉缺口
          float lick = 0.78 + 0.22 * sin(cx * 5.2 + uv.y * 11.0 - uTime * 9.0 + uPhase);
          float vMask = smoothstep(0.0, 0.16, uv.y) * (1.0 - smoothstep(0.60, 0.98, uv.y / lick));

          float coreFactor = smoothstep(0.50, 0.0, abs(shiftX) / max(0.08, halfW)) * smoothstep(0.18, 0.52, uv.y) * (1.0 - smoothstep(0.55, 0.92, uv.y));
          float heightGrad = smoothstep(0.08, 0.68, uv.y);

          // 深皇家蓝 #1658EB -> 冰晶青 #38D9FF -> 柔青顶 #8EEBFF（底端显式压暗彻底杜绝死白过曝！）
          vec3 baseRoyalBlue = vec3(0.086, 0.345, 0.922);
          vec3 midIceCyan    = vec3(0.220, 0.851, 1.000);
          vec3 tipSoftCyan   = vec3(0.557, 0.922, 1.000);
          vec3 col = mix(baseRoyalBlue, midIceCyan, heightGrad);
          col = mix(col, tipSoftCyan, smoothstep(0.52, 0.96, uv.y) * 0.68 + coreFactor * 0.36);

          // 火焰底端压低亮度避免三片交叠烧白
          float baseDim = mix(0.52, 1.0, smoothstep(0.0, 0.32, uv.y));
          col *= baseDim * clamp(uEmissiveScale, 0.45, 0.82);

          float flicker = 0.86 + 0.10 * sin(uTime * 9.5 + uPhase);
          float alpha = clamp(radial * vMask * flicker * 0.78, 0.0, 0.76);
          if (alpha < 0.015) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    mat.userData.isBrazierFlame = true;
    mat.userData.emissiveIntensity = 0.76;
    spiritFlameMats.push(mat);
    return mat;
  }

  brazierXs.forEach((bx, idx) => {
    const bz = -3.4 - Math.abs(bx) * 0.14;
    const bg = new THREE.Group();
    bg.name = `wind_altar_brazier_${idx}`;
    bg.position.set(bx, getSurfaceY(bx, bz), bz);

    const ped = new THREE.Mesh(brazierPedGeo, brazierPedStoneMat);
    ped.name = `brazier_pedestal_${idx}`;
    ped.castShadow = true;
    ped.receiveShadow = true;
    const bowl = new THREE.Mesh(brazierBowlGeo, brazierIronBowlMat);
    bowl.name = `brazier_iron_bowl_${idx}`;
    bowl.castShadow = true;
    bowl.receiveShadow = true;

    const collar = new THREE.Mesh(brazierCollarGeo, champagneGoldMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 1.04;
    const lowRing = new THREE.Mesh(brazierLowRingGeo, champagneGoldMat);
    lowRing.rotation.x = Math.PI * 0.5;
    lowRing.position.y = 0.90;
    const baseRing = new THREE.Mesh(brazierBaseRingGeo, champagneGoldMat);
    baseRing.rotation.x = Math.PI * 0.5;
    baseRing.position.y = 0.16;

    // 8 道镂空雕花青铜/秘银立肋与符文腰饰（严格包覆钵体外缘 r >= 0.44 零穿焰，呈现精细雕镂火盆质感！）
    const filigreeRibGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.016, 0.24, 6));
    const runeStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.026, 0));
    for (let f = 0; f < 8; f++) {
      const fa = (f / 8) * Math.PI * 2;
      const fRib = new THREE.Mesh(filigreeRibGeo, champagneGoldMat);
      fRib.position.set(Math.cos(fa) * 0.455, 0.96, Math.sin(fa) * 0.455);
      fRib.rotation.order = 'YXZ';
      fRib.rotation.y = -fa;
      fRib.rotation.z = -0.34;
      const stud = new THREE.Mesh(runeStudGeo, f % 2 === 0 ? emberCoreMat : champagneGoldMat);
      stud.position.set(Math.cos(fa) * 0.472, 1.04, Math.sin(fa) * 0.472);
      bg.add(fRib, stud);
    }

    // 4 道敞口外扩雕花黄铜护爪（完全向外敞开，零顶部交叉架穿焰！）
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const rib = new THREE.Mesh(brazierGuardGeo, champagneGoldMat);
      rib.rotation.y = a;
      const tip = new THREE.Mesh(brazierClawTipGeo, champagneGoldMat);
      tip.position.set(Math.cos(a) * 0.61, 1.24, -Math.sin(a) * 0.61);
      bg.add(rib, tip);
    }

    // 钵心克制冰晶炭芯 + 多层轻盈灵火 + 微弱冰青辉晕（彻底清零死白过曝！）
    const ember = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.14, 1)), emberCoreMat);
    ember.scale.set(1.15, 0.50, 1.15);
    ember.position.y = 0.96;

    const flameMat = createSpiritFlameMat(idx * 1.37);
    const flame = new THREE.Mesh(spiritFlameGeo, flameMat);
    flame.name = `brazier_flame_${idx}`;
    flame.position.y = 0.97;

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0x38b8ff,
      transparent: true,
      opacity: 0.15,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(-0.08, 1.32, 0);
    halo.scale.set(1.26, 1.26, 1);
    spiritHaloEntries.push({ mat: haloMat, sprite: halo, phase: idx * 1.2 });

    bg.add(
      ped,
      bowl,
      collar,
      lowRing,
      baseRing,
      ember,
      flame,
      halo,
      H.createContactShadowDecal(tracker, { w: 1.28, d: 1.28, opacity: 0.42, y: 0.010 })
    );
    group.add(bg);
  });

  // 替换前缘 3 块粗方压边盒为精雕倒角梯形雪瓷崖边护石（ExtrudeGeometry 取代 6 边圆筒！）
  const curbProfileShape = new THREE.Shape();
  curbProfileShape.moveTo(-0.24, 0.0);
  curbProfileShape.lineTo(0.24, 0.0);
  curbProfileShape.lineTo(0.18, 0.24);
  curbProfileShape.lineTo(-0.18, 0.24);
  curbProfileShape.closePath();
  const cliffCurbGeo = tracker.geo(new THREE.ExtrudeGeometry(curbProfileShape, {
    depth: 1.56,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 2,
  }));
  cliffCurbGeo.rotateY(Math.PI * 0.5);
  cliffCurbGeo.translate(-0.78, 0, 0);
  const curbBolsterGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.29, 0.46));
  [-12.4, -7.8, 12.6].forEach((fx, idx) => {
    const cg = new THREE.Group();
    cg.position.set(fx, -0.01, 2.72);
    cg.rotation.y = (idx - 1) * 0.16;
    const stone = new THREE.Mesh(cliffCurbGeo, weatheredStoneMat);
    stone.castShadow = true;
    stone.receiveShadow = true;
    const capSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.055, 0.42)), porcelainStoneMat);
    capSlab.position.y = 0.265;
    const trim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.032, 0.10)), champagneGoldMat);
    trim.position.set(0, 0.30, 0);
    [-0.78, 0.78].forEach((bx) => {
      const bol = new THREE.Mesh(curbBolsterGeo, porcelainStoneMat);
      bol.position.set(bx, 0.145, 0);
      cg.add(bol);
    });
    cg.add(stone, capSlab, trim, H.createContactShadowDecal(tracker, { w: 1.92, d: 0.68, opacity: 0.36, y: 0.012, shape: 'rect' }));
    group.add(cg);
  });

  /* ==========================================================================
   * 【一】R2：电影级前景框景 — 残破古神石拱、真凹槽古典残柱鼓石与高斯羽化细风丝
   *       经 4 机位精确视锥验算：x = ±8.65, z = 5.15 仅在 hero/far 极左右边缘构图，
   *       彻底删除突兀白圆箍、低模十二面体石骰与粗塑胶水管！
   * ========================================================================== */
  const cliffPierGeo = tracker.geo(new THREE.ConeGeometry(1.65, 3.8, 10));
  cliffPierGeo.rotateX(Math.PI);

  // 真凹槽古典风化大理石残柱鼓石几何工厂（14 道凹槽 + 上下微斜风蚀端面，零粗陋 10 边圆柱）
  function createFlutedRuinDrumGeo(rTop, rBot, height, flutes = 14) {
    const radSegs = flutes * 3;
    const stride = radSegs + 1;
    const hSegs = 6;
    const pos = [];
    const uv = [];
    const idx = [];
    for (let iy = 0; iy <= hSegs; iy++) {
      const v = iy / hSegs;
      const edgeFade = Math.min(1.0, Math.min(v / 0.14, (1.0 - v) / 0.14));
      for (let ix = 0; ix <= radSegs; ix++) {
        const u = ix / radSegs;
        const th = u * Math.PI * 2;
        const fp = (u * flutes) % 1.0;
        let groove = 0;
        if (fp > 0.15 && fp < 0.85) {
          groove = Math.sin(((fp - 0.15) / 0.70) * Math.PI);
        }
        const r = (rBot + (rTop - rBot) * v) - groove * 0.036 * edgeFade;
        const slant = v * (Math.cos(th) * 0.075 + Math.sin(th * 2.0) * 0.025);
        pos.push(Math.cos(th) * r, v * height + slant, Math.sin(th) * r);
        uv.push(u * 2.0, v);
      }
    }
    for (let iy = 0; iy < hSegs; iy++) {
      for (let ix = 0; ix < radSegs; ix++) {
        const a = iy * stride + ix;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    // 顶部斜断石质封盖
    const topCenter = pos.length / 3;
    pos.push(0, height + 0.03, 0);
    uv.push(0.5, 0.5);
    const rimStart = pos.length / 3;
    for (let ix = 0; ix < radSegs; ix++) {
      const u = ix / radSegs;
      const th = u * Math.PI * 2;
      const r = rTop - 0.01;
      const slant = Math.cos(th) * 0.075 + Math.sin(th * 2.0) * 0.025;
      pos.push(Math.cos(th) * r, height + slant, Math.sin(th) * r);
      uv.push(0.5 + Math.cos(th) * 0.5, 0.5 + Math.sin(th) * 0.5);
    }
    for (let ix = 0; ix < radSegs; ix++) {
      idx.push(topCenter, rimStart + ((ix + 1) % radSegs), rimStart + ix);
    }
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  // P1 必清零项：彻底替换 4 座光滑塑料感哥特尖拱，重建与主殿古希腊 16 凹槽残柱 100% 统一画风的
  // 「风化凹槽古典断柱 + 残缺三槽雕花额枋」前景框景翼柱，并将内对翼柱外退至 x = ±10.2，彻底释放 starRingRoot (6.85, 1.95) 空间！
  const wingBaseProfileGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.62, 0.0),
    new THREE.Vector2(0.60, 0.12),
    new THREE.Vector2(0.50, 0.22),
    new THREE.Vector2(0.54, 0.30),
    new THREE.Vector2(0.45, 0.38),
  ], 24));
  const wingCapProfileGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.38, 0.0),
    new THREE.Vector2(0.42, 0.12),
    new THREE.Vector2(0.54, 0.30),
    new THREE.Vector2(0.58, 0.42),
  ], 24));
  const wingPlinthBoxGeo = tracker.geo(new THREE.BoxGeometry(1.32, 0.22, 1.32));
  const wingAbacusBoxGeo = tracker.geo(new THREE.BoxGeometry(1.24, 0.16, 1.24));
  const wingTallFlutedGeo = createFlutedRuinDrumGeo(0.39, 0.45, 5.45, 16);
  const wingShortFlutedGeo = createFlutedRuinDrumGeo(0.41, 0.45, 3.65, 16);
  const wingOuterTallFlutedGeo = createFlutedRuinDrumGeo(0.35, 0.41, 4.75, 16);
  const wingOuterShortFlutedGeo = createFlutedRuinDrumGeo(0.37, 0.41, 3.15, 16);

  function addForegroundBrokenArchWing(x, z, rotY, opts = {}) {
    const {
      width = 2.55,
      height = 6.85,
      depth = 0.56,
      isOuter = false,
    } = opts;

    const wing = new THREE.Group();
    wing.name = `wind_altar_classical_wing_${x < 0 ? 'L' : 'R'}_${isOuter ? 'out' : 'in'}`;
    wing.position.set(x, -0.35, z);
    wing.rotation.y = rotY;

    const halfSpan = width * 0.52;
    const outerSide = x < 0 ? -1 : 1; // 外侧柱完整承托残缺额枋，内侧柱自然斜断
    const innerSide = -outerSide;
    const tallH = isOuter ? 4.75 : 5.45;
    const shaftTallGeo = isOuter ? wingOuterTallFlutedGeo : wingTallFlutedGeo;
    const shaftShortGeo = isOuter ? wingOuterShortFlutedGeo : wingShortFlutedGeo;

    // 1. 完整外侧 16 凹槽风化古典大理石立柱（阿提卡柱础 + 铜箍 + 凹槽柱身 + 柱头冠板）
    const colTall = new THREE.Group();
    colTall.position.set(outerSide * halfSpan, 0.14, 0);
    const tPlinth = new THREE.Mesh(wingPlinthBoxGeo, weatheredStoneMat);
    tPlinth.position.y = 0.11;
    tPlinth.receiveShadow = true;
    const tBase = new THREE.Mesh(wingBaseProfileGeo, porcelainStoneMat);
    tBase.position.y = 0.22;
    const tShaft = new THREE.Mesh(shaftTallGeo, weatheredStoneMat);
    tShaft.position.y = 0.56;
    tShaft.castShadow = true;
    tShaft.receiveShadow = true;
    const tBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(isOuter ? 0.39 : 0.43, 0.024, 8, 24)), champagneGoldMat);
    tBand.rotation.x = Math.PI * 0.5;
    tBand.position.y = 0.56 + tallH * 0.52;
    const tCap = new THREE.Mesh(wingCapProfileGeo, porcelainStoneMat);
    tCap.position.y = 0.56 + tallH - 0.04;
    const tAbacus = new THREE.Mesh(wingAbacusBoxGeo, porcelainStoneMat);
    tAbacus.position.y = 0.56 + tallH + 0.44;
    const tGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.28, 0.036, 1.28)), champagneGoldMat);
    tGold.position.y = 0.56 + tallH + 0.53;
    colTall.add(tPlinth, tBase, tShaft, tBand, tCap, tAbacus, tGold);
    wing.add(colTall);

    // 2. 内侧自然斜断 16 凹槽古典残柱（斜劈风蚀断口朝向祭坛风暴眼，视野通透不压迫！）
    const colBroken = new THREE.Group();
    colBroken.position.set(innerSide * halfSpan, 0.14, 0);
    const bPlinth = new THREE.Mesh(wingPlinthBoxGeo, weatheredStoneMat);
    bPlinth.position.y = 0.11;
    bPlinth.receiveShadow = true;
    const bBase = new THREE.Mesh(wingBaseProfileGeo, porcelainStoneMat);
    bBase.position.y = 0.22;
    const bShaft = new THREE.Mesh(shaftShortGeo, weatheredStoneMat);
    bShaft.position.y = 0.56;
    bShaft.rotation.y = outerSide > 0 ? 0.3 : Math.PI - 0.3;
    bShaft.castShadow = true;
    bShaft.receiveShadow = true;
    const bBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(isOuter ? 0.40 : 0.44, 0.022, 8, 24)), champagneGoldMat);
    bBand.rotation.x = Math.PI * 0.5;
    bBand.position.y = 0.56 + (isOuter ? 1.85 : 2.15);
    colBroken.add(bPlinth, bBase, bShaft, bBand);
    wing.add(colBroken);

    // 3. 外侧柱顶悬挑的残缺古典三阶额枋（Architrave + Triglyph Frieze + Dentil Cornice，内端折断呼应神殿史诗！）
    const entY = 0.14 + 0.56 + tallH + 0.55;
    const entLen = width * 0.84;
    const entCenterX = outerSide * (halfSpan - entLen * 0.26);
    const entGroup = new THREE.Group();
    entGroup.position.set(entCenterX, entY, 0);

    const architrave = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(entLen, 0.34, depth + 0.36)), weatheredStoneMat);
    architrave.position.y = 0.17;
    architrave.castShadow = true;
    const frieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(entLen * 0.94, 0.36, depth + 0.30)), porcelainStoneMat);
    frieze.position.set(outerSide * 0.05, 0.52, 0);
    const cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(entLen * 1.04, 0.16, depth + 0.56)), porcelainStoneMat);
    cornice.position.set(outerSide * 0.04, 0.78, 0);
    const entGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(entLen * 0.98, 0.036, depth + 0.42)), champagneGoldMat);
    entGold.position.set(outerSide * 0.04, 0.35, 0);
    entGroup.add(architrave, frieze, cornice, entGold);

    // 额枋腰带立体三槽饰块（Triglyphs）强化古希腊建筑细节
    const trigGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.34, depth + 0.38));
    for (let ti = -1; ti <= 1; ti++) {
      const trig = new THREE.Mesh(trigGeo, weatheredStoneMat);
      trig.position.set(ti * (entLen * 0.28) + outerSide * 0.04, 0.52, 0);
      entGroup.add(trig);
    }
    wing.add(entGroup);

    // 4. 下方双阶古典柱廊石基台 + 嶙峋浮岩托座（探入云海，绝不悬空截断）
    const spanW = width + 1.65;
    const slabBase = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 0.46, depth + 1.12)),
      weatheredStoneMat
    );
    slabBase.position.set(0, -0.18, 0);
    slabBase.receiveShadow = true;
    const slabCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.22, 0.14, depth + 1.26)),
      porcelainStoneMat
    );
    slabCap.position.set(0, 0.08, 0);
    slabCap.receiveShadow = true;
    const slabGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.16, 0.032, depth + 1.22)),
      champagneGoldMat
    );
    slabGold.position.set(0, 0.005, 0);
    const underRockA = new THREE.Mesh(cliffPierGeo, cliffRockMat);
    underRockA.position.set(-0.75, -2.05, 0);
    underRockA.scale.set(1.08, 1.0, 0.78);
    const underRockB = new THREE.Mesh(cliffPierGeo, cliffRockMat);
    underRockB.position.set(0.82, -2.25, 0.12);
    underRockB.scale.set(0.92, 1.12, 0.72);
    wing.add(slabBase, slabCap, slabGold, underRockA, underRockB);

    group.add(wing);
    return wing;
  }

  // 主画面左右对称古典凹槽残柱与残缺额枋翼（内对翼柱外退至 x = ±10.2，彻底避让右侧 starRingRoot (6.85, 1.95)！）
  addForegroundBrokenArchWing(-10.2, fgEdgeZ + 1.85, 0.46, { width: 2.55, height: 6.85, depth: 0.56, isOuter: false });
  addForegroundBrokenArchWing(10.2,  fgEdgeZ + 1.85, -0.46, { width: 2.55, height: 6.85, depth: 0.56, isOuter: false });

  // 东西远端漫游崖翼续接框景古典残柱列
  addForegroundBrokenArchWing(-17.4, fgEdgeZ + 1.40, 0.42, { width: 2.25, height: 6.05, depth: 0.50, isOuter: true });
  addForegroundBrokenArchWing(17.4,  fgEdgeZ + 1.40, -0.42, { width: 2.25, height: 6.05, depth: 0.50, isOuter: true });

  // 极左右下角古典 14 凹槽大理石残柱鼓石与倒角大理石残块：全部坐落于实体浮岩悬崖基座与雪瓷石台上（彻底消灭浮空石块！）
  const flutedDrumGeo = createFlutedRuinDrumGeo(0.50, 0.56, 1.48, 14);
  const drumBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.68, 0.0),
    new THREE.Vector2(0.66, 0.12),
    new THREE.Vector2(0.59, 0.22),
    new THREE.Vector2(0.56, 0.28),
  ], 24));
  const marbleBlockGeo = tracker.geo(new THREE.BoxGeometry(0.96, 0.44, 0.68));
  const marbleBlockCapGeo = tracker.geo(new THREE.BoxGeometry(1.04, 0.08, 0.74));
  const outcropSlabBaseGeo = tracker.geo(new THREE.BoxGeometry(2.80, 0.44, 1.72));
  const outcropSlabCapGeo = tracker.geo(new THREE.BoxGeometry(2.96, 0.12, 1.88));
  const outcropGoldTrimGeo = tracker.geo(new THREE.BoxGeometry(2.88, 0.03, 1.82));

  function addForegroundCornerOutcrop(side) {
    // 独立实体浮岩露头（随内翼柱外扩至 ±9.35, z = fgEdgeZ + 3.15，与前景古典残柱翼错层不挤占 starRingRoot！）
    const outcrop = new THREE.Group();
    outcrop.position.set(side * 9.35, -0.28, fgEdgeZ + 3.15);
    outcrop.rotation.y = -side * 0.42;

    const slabBase = new THREE.Mesh(outcropSlabBaseGeo, weatheredStoneMat);
    slabBase.position.set(0, -0.32, 0);
    slabBase.receiveShadow = true;
    const slabCap = new THREE.Mesh(outcropSlabCapGeo, porcelainStoneMat);
    slabCap.position.set(0, -0.06, 0);
    slabCap.receiveShadow = true;
    const goldTrim = new THREE.Mesh(outcropGoldTrimGeo, champagneGoldMat);
    goldTrim.position.set(0, -0.125, 0);

    const pierA = new THREE.Mesh(cliffPierGeo, cliffRockMat);
    pierA.position.set(-0.68, -2.18, -0.06);
    pierA.scale.set(0.92, 1.04, 0.78);
    const pierB = new THREE.Mesh(cliffPierGeo, cliffRockMat);
    pierB.position.set(0.66, -2.30, 0.14);
    pierB.scale.set(0.84, 1.08, 0.72);
    const pierC = new THREE.Mesh(cliffPierGeo, cliffRockMat);
    pierC.position.set(0.02, -2.55, 0.02);
    pierC.scale.set(0.68, 1.18, 0.64);
    outcrop.add(slabBase, slabCap, goldTrim, pierA, pierB, pierC);

    // 1. 14 凹槽古典大理石残柱鼓石（水平坐实于石台顶面 y = 0.00，零悬空倾缝）
    const drumGroup = new THREE.Group();
    drumGroup.position.set(-side * 0.64, 0.0, -0.06);
    drumGroup.rotation.set(0, -side * 0.24, 0);
    drumGroup.scale.setScalar(0.94);
    const base = new THREE.Mesh(drumBaseGeo, porcelainStoneMat);
    base.castShadow = true;
    base.receiveShadow = true;
    const drum = new THREE.Mesh(flutedDrumGeo, weatheredStoneMat);
    drum.position.y = 0.24;
    drum.castShadow = true;
    drum.receiveShadow = true;
    drumGroup.add(base, drum);
    const drumShadow = H.createContactShadowDecal(tracker, {
      w: 1.48,
      d: 1.48,
      opacity: 0.44,
      y: 0.010,
      color: 0x10203a,
    });
    drumShadow.position.set(-side * 0.64, 0.010, -0.06);
    outcrop.add(drumGroup, drumShadow);

    // 2. 倒角雪瓷大理石残块（底面精准落于石台顶面 y = 0.00，零悬空、配贴地接触影）
    const blockGroup = new THREE.Group();
    blockGroup.position.set(side * 0.64, 0.0, 0.22);
    blockGroup.rotation.set(0, side * 0.35, 0);
    blockGroup.scale.setScalar(0.88);
    const blk = new THREE.Mesh(marbleBlockGeo, weatheredStoneMat);
    blk.position.y = 0.22;
    blk.castShadow = true;
    blk.receiveShadow = true;
    const cap = new THREE.Mesh(marbleBlockCapGeo, porcelainStoneMat);
    cap.position.y = 0.47;
    cap.castShadow = true;
    cap.receiveShadow = true;
    blockGroup.add(blk, cap);
    const blockShadow = H.createContactShadowDecal(tracker, {
      w: 1.18,
      d: 0.92,
      opacity: 0.40,
      y: 0.010,
      shape: 'rect',
      color: 0x10203a,
    });
    blockShadow.position.set(side * 0.64, 0.010, 0.22);
    blockShadow.rotation.y = side * 0.35;
    outcrop.add(blockGroup, blockShadow);

    group.add(outcrop);
  }

  addForegroundCornerOutcrop(-1);
  addForegroundCornerOutcrop(1);

  // 4 道极纤细、边缘高斯羽化的半透明淡冰青微风丝缕（彻底淘汰粗 17cm LED 水管，严格远离前景石拱！）
  function addFeatheredWindWisp(pointsArr, halfWidth, colA, colB, speed, phase, baseOpacity = 0.24) {
    const curve = new THREE.CatmullRomCurve3(pointsArr);
    const segs = 44;
    const pts = curve.getPoints(segs);
    const positions = [];
    const uvs = [];
    const indices = [];
    const tangent = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const side = new THREE.Vector3();
    const normal = new THREE.Vector3();

    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      curve.getTangent(u, tangent).normalize();
      side.crossVectors(tangent, up);
      if (side.lengthSq() < 0.0001) side.set(1, 0, 0);
      side.normalize();
      normal.crossVectors(side, tangent).normalize();
      const twist = u * Math.PI * 1.35 + phase;
      const taper = Math.sin(u * Math.PI);
      const hw = halfWidth * (0.28 + 0.72 * taper);
      const ox = (side.x * Math.cos(twist) + normal.x * Math.sin(twist)) * hw;
      const oy = (side.y * Math.cos(twist) + normal.y * Math.sin(twist)) * hw;
      const oz = (side.z * Math.cos(twist) + normal.z * Math.sin(twist)) * hw;
      const p = pts[i];
      positions.push(p.x - ox, p.y - oy, p.z - oz);
      positions.push(p.x + ox, p.y + oy, p.z + oz);
      uvs.push(u, 0, u, 1);
      if (i < segs) {
        const b = i * 2;
        indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }

    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: speed },
        uPhase: { value: phase },
        uOpacity: { value: baseOpacity },
        uColA: { value: new THREE.Color(colA) },
        uColB: { value: new THREE.Color(colB) },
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
        uniform float uSpeed;
        uniform float uPhase;
        uniform float uOpacity;
        uniform vec3 uColA;
        uniform vec3 uColB;
        varying vec2 vUv;
        void main() {
          // 横向高斯羽化边缘，零硬管轮廓
          float across = (vUv.y - 0.5) * 2.0;
          float gauss = exp(-across * across * 6.5);
          float endFade = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.74, vUv.x);
          float flow = 0.5 + 0.5 * sin(vUv.x * 11.0 - uTime * uSpeed + uPhase);
          float wisp = smoothstep(0.18, 0.94, flow) * 0.72 + 0.28;
          vec3 col = mix(uColA, uColB, gauss * 0.65 + flow * 0.25);
          float alpha = clamp(gauss * endFade * wisp * uOpacity, 0.0, 0.42);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
    windFlowShaders.push({ mat, baseOpacity, speed });
    return mesh;
  }

  // 高空左右外翼掠风丝缕（严格避开前景石拱框景与中央视线）
  addFeatheredWindWisp([
    new THREE.Vector3(-14.2, 7.6, 2.2),
    new THREE.Vector3(-11.4, 8.9, 1.4),
    new THREE.Vector3(-8.4, 9.8, 0.8),
    new THREE.Vector3(-5.6, 10.3, 0.4),
  ], 0.075, 0x9ce3ff, 0xf2fbff, 2.6, 0.3, 0.24);

  addFeatheredWindWisp([
    new THREE.Vector3(-13.8, 3.4, 1.6),
    new THREE.Vector3(-11.8, 4.6, 0.8),
    new THREE.Vector3(-10.2, 6.0, 0.2),
  ], 0.055, 0xf2dba0, 0xe8f8ff, 3.1, 2.0, 0.19);

  addFeatheredWindWisp([
    new THREE.Vector3(14.2, 7.7, 2.2),
    new THREE.Vector3(11.4, 9.0, 1.4),
    new THREE.Vector3(8.4, 9.9, 0.8),
    new THREE.Vector3(5.6, 10.4, 0.4),
  ], 0.075, 0x9ce3ff, 0xf2fbff, 2.7, 1.5, 0.24);

  addFeatheredWindWisp([
    new THREE.Vector3(13.8, 3.5, 1.6),
    new THREE.Vector3(11.8, 4.7, 0.8),
    new THREE.Vector3(10.2, 6.1, 0.2),
  ], 0.055, 0xf2dba0, 0xe8f8ff, 3.0, 3.6, 0.19);

  /* ==========================================================================
   * 【二】R3：中景后弧希腊柱列精雅低矮大理石雕栏护槛 + 顺风翻卷天翼绸幡
   *       - 彻底移除与希腊柱格格不入的 6 道尖顶哥特石拱，改为低矮古典柱间石栏与香槟金压顶
   *       - 正中 3-4 跨保持极低神坛石槛，让手绘雪峰与风暴眼苍穹全景通透呼吸！
   * ========================================================================== */
  const pillarCoords = [];
  const pillarCount = 8;
  for (let i = 0; i < pillarCount; i++) {
    const frac = i / (pillarCount - 1);
    const angle = Math.PI + 0.24 + frac * (Math.PI - 0.48);
    const px = Math.cos(angle) * 8.65;
    const pz = ALTAR_Z + Math.sin(angle) * 8.65;
    pillarCoords.push({ x: px, z: pz, angle, isIntact: !(i === 1 || i === 3 || i === 4 || i === 6) });
  }

  // 沿后弧相邻希腊神柱间铺设通透低矮古典大理石护栏（h = 0.62m，零尖顶哥特拱遮挡！）
  const balusterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.068, 0.06),
    new THREE.Vector2(0.042, 0.14),
    new THREE.Vector2(0.062, 0.24),
    new THREE.Vector2(0.038, 0.34),
    new THREE.Vector2(0.056, 0.40),
  ], 10));

  const balustradeBays = [
    { a: 0, b: 1 },
    { a: 1, b: 2 },
    { a: 2, b: 3 },
    { a: 4, b: 5 },
    { a: 5, b: 6 },
    { a: 6, b: 7 },
  ];

  // 穿模清零：按两柱实测弦长动态扣减方形柱础外宽 (1.90m)，精准严丝合缝卡入相邻柱础净空之间，绝不刺入柱础与凹槽柱身！
  const endPilasterGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.66, 0.42));
  balustradeBays.forEach((bay) => {
    const pa = pillarCoords[bay.a];
    const pb = pillarCoords[bay.b];
    const mx = (pa.x + pb.x) * 0.5;
    const mz = (pa.z + pb.z) * 0.5;
    const dx = pb.x - pa.x;
    const dz = pb.z - pa.z;
    const chord = Math.hypot(dx, dz);
    const clearSpan = Math.max(0.85, chord - 1.90); // 约 1.37m，端头贴齐 1.92m 柱础外沿零互插！
    const rotY = Math.atan2(-dz, dx);

    const bayG = new THREE.Group();
    bayG.position.set(mx, 0.0, mz);
    bayG.rotation.y = rotY;

    // 底部古大理石栏座 + 两端雕石贴壁短墩 + 上沿倒角扶手与香槟金细线
    const sill = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(clearSpan, 0.20, 0.42)),
      weatheredStoneMat
    );
    sill.position.y = 0.10;
    sill.receiveShadow = true;
    const rail = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(clearSpan + 0.06, 0.09, 0.46)),
      porcelainStoneMat
    );
    rail.position.y = 0.62;
    const railGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(clearSpan + 0.02, 0.028, 0.48)),
      champagneGoldMat
    );
    railGold.position.y = 0.67;
    bayG.add(sill, rail, railGold);

    [-1, 1].forEach((es) => {
      const endP = new THREE.Mesh(endPilasterGeo, porcelainStoneMat);
      endP.position.set(es * (clearSpan * 0.5 - 0.09), 0.33, 0);
      bayG.add(endP);
    });

    // 5 根古典车床大理石小栏柱，均匀嵌于两端短墩之间
    const innerSpan = Math.max(0.5, clearSpan - 0.36);
    for (let k = -2; k <= 2; k++) {
      const bal = new THREE.Mesh(balusterGeo, porcelainStoneMat);
      bal.position.set(k * (innerSpan * 0.22), 0.19, 0);
      bayG.add(bal);
    }
    group.add(bayG);
  });

  // 正中 3-4 跨低矮雕纹雪瓷神坛护槛（精准裁剪为 1.38m 严避两侧柱础穿模，高 0.42m 让风暴眼苍穹全景完美呈现！）
  {
    const p3 = pillarCoords[3];
    const p4 = pillarCoords[4];
    const mx = (p3.x + p4.x) * 0.5;
    const mz = (p3.z + p4.z) * 0.5;
    const lowCurb = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(1.38, 0.34, 0.50)),
      porcelainStoneMat
    );
    lowCurb.position.set(mx, 0.17, mz);
    lowCurb.receiveShadow = true;
    const lowCurbCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(1.44, 0.06, 0.56)),
      weatheredStoneMat
    );
    lowCurbCap.position.set(mx, 0.36, mz);
    const goldInlay = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(1.30, 0.036, 0.58)),
      champagneGoldMat
    );
    goldInlay.position.set(mx, 0.40, mz);
    group.add(lowCurb, lowCurbCap, goldInlay);
  }

  // 8 根后弧神柱底层倒角方形雪瓷阶缘踏步基座（严格外包 1.76×1.76 方座，彻底消除旧圆箍与方座互切穿模！）
  function createChamferedSquarePlinthGeo(halfSize, chamfer, height, bevel = 0.012) {
    const h = halfSize - bevel;
    const c = Math.max(0.02, chamfer);
    const sh = new THREE.Shape();
    sh.moveTo(-h + c, -h);
    sh.lineTo(h - c, -h);
    sh.lineTo(h, -h + c);
    sh.lineTo(h, h - c);
    sh.lineTo(h - c, h);
    sh.lineTo(-h + c, h);
    sh.lineTo(-h, h - c);
    sh.lineTo(-h, -h + c);
    sh.closePath();
    const depth = Math.max(0.01, height - bevel * 2);
    const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    }));
    geo.rotateX(-Math.PI * 0.5);
    geo.translate(0, bevel, 0);
    return geo;
  }

  const plinthStepGeo = createChamferedSquarePlinthGeo(0.96, 0.08, 0.105, 0.012);
  const plinthGoldLipGeo = createChamferedSquarePlinthGeo(0.91, 0.07, 0.022, 0.004);
  pillarCoords.forEach((pc) => {
    const step = new THREE.Mesh(plinthStepGeo, porcelainStoneMat);
    step.position.set(pc.x, 0.004, pc.z);
    step.receiveShadow = true;
    const goldLip = new THREE.Mesh(plinthGoldLipGeo, champagneGoldMat);
    goldLip.position.set(pc.x, 0.109, pc.z);
    group.add(step, goldLip);
  });

  // 左右两侧浮空断桥石台精雕斜角压边线脚与香槟金圆柱角饰（零裸八面体）
  const bridgeEdgeGeo = tracker.geo(new THREE.BoxGeometry(2.36, 0.09, 0.16));
  const bridgeCornerCapGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.085, 0.14, 10));
  [-1, 1].forEach((dir) => {
    const stepSpecs = [
      { x: dir * 11.4, w: 2.3, d: 3.6 },
      { x: dir * 13.6, w: 2.0, d: 3.1 },
      { x: dir * 15.55, w: 2.6, d: 3.5 },
    ];
    stepSpecs.forEach((st) => {
      [-st.d * 0.5 + 0.35, st.d * 0.5 + 0.35].forEach((ez) => {
        const edge = new THREE.Mesh(bridgeEdgeGeo, porcelainStoneMat);
        edge.scale.x = st.w / 2.3;
        edge.position.set(st.x, 0.015, ez);
        group.add(edge);
      });
      [-st.w * 0.45, st.w * 0.45].forEach((ox) => {
        const corner = new THREE.Mesh(bridgeCornerCapGeo, champagneGoldMat);
        corner.position.set(st.x + ox, 0.07, -st.d * 0.46 + 0.35);
        group.add(corner);
      });
    });
  });

  // 4 面悬于完整主柱、迎风顺流翻卷 38°–52° 的天翼风纹神殿古绸幡
  // （彻底删除 2 根独立落地雨伞旗杆，彻底替换中世纪十字盾纹章为苍穹羽翼与风眼螺旋纹！）
  function createSkyWingBannerTex(primaryHex, accentHex) {
    if (typeof document === 'undefined' || !document || typeof document.createElement !== 'function') {
      return null;
    }
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx2d = c.getContext('2d');
    if (!ctx2d) return null;

    // 冰蓝天青丝绸渐变底色
    const bg = ctx2d.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, primaryHex);
    bg.addColorStop(0.65, '#1d6ab8');
    bg.addColorStop(1, '#12468a');
    ctx2d.fillStyle = bg;
    ctx2d.fillRect(0, 0, 256, 512);

    // 丝绸纵褶柔光
    const sheen = ctx2d.createLinearGradient(0, 0, 256, 0);
    sheen.addColorStop(0, 'rgba(10,24,52,0.22)');
    sheen.addColorStop(0.45, 'rgba(230,248,255,0.14)');
    sheen.addColorStop(1, 'rgba(10,24,52,0.24)');
    ctx2d.fillStyle = sheen;
    ctx2d.fillRect(0, 0, 256, 512);

    // 精致香槟金双道边缘滚线
    ctx2d.strokeStyle = accentHex;
    ctx2d.lineWidth = 7;
    ctx2d.strokeRect(14, 14, 228, 484);
    ctx2d.lineWidth = 2;
    ctx2d.strokeRect(26, 26, 204, 460);

    const cx = 128;
    const cy = 200;

    // 中央苍穹风眼螺旋纹（阿基米德优雅旋涡 + 外围星轨）
    ctx2d.save();
    ctx2d.strokeStyle = accentHex;
    ctx2d.lineWidth = 3.2;
    ctx2d.beginPath();
    for (let s = 0; s <= 90; s++) {
      const t = s / 90;
      const a = t * Math.PI * 3.8;
      const r = 4 + t * 30;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (s === 0) ctx2d.moveTo(px, py);
      else ctx2d.lineTo(px, py);
    }
    ctx2d.stroke();

    // 展翼风神圣羽（左右对称三层流线羽翼，替代旧中世纪十字盾）
    [-1, 1].forEach((side) => {
      ctx2d.strokeStyle = accentHex;
      ctx2d.lineWidth = 3.5;
      for (let f = 0; f < 3; f++) {
        const oy = f * 18 - 10;
        const reach = 82 - f * 14;
        ctx2d.beginPath();
        ctx2d.moveTo(cx + side * 24, cy + oy + 8);
        ctx2d.quadraticCurveTo(cx + side * (reach * 0.62), cy + oy - 24, cx + side * reach, cy + oy - 8);
        ctx2d.quadraticCurveTo(cx + side * (reach * 0.56), cy + oy + 6, cx + side * 26, cy + oy + 14);
        ctx2d.stroke();
      }
    });

    // 底部修长风流几何尾饰
    ctx2d.strokeStyle = 'rgba(220, 248, 255, 0.72)';
    ctx2d.lineWidth = 2.4;
    ctx2d.beginPath();
    ctx2d.moveTo(cx, cy + 48);
    ctx2d.lineTo(cx, 396);
    ctx2d.moveTo(cx - 26, cy + 72);
    ctx2d.quadraticCurveTo(cx - 10, 340, cx - 28, 412);
    ctx2d.moveTo(cx + 26, cy + 72);
    ctx2d.quadraticCurveTo(cx + 10, 340, cx + 28, 412);
    ctx2d.stroke();
    ctx2d.restore();

    const tex = tracker.tex(new THREE.CanvasTexture(c));
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  // 接入 GPT 二次元动漫风「风暴苍蓝银翼神纹长旗」(banner_wind_altar，共享纹理严禁入 tracker.tex！)
  const windAltarArtTex = worldTex && typeof worldTex.heraldryTexture === 'function'
    ? worldTex.heraldryTexture('banner_wind_altar')
    : null;
  if (windAltarArtTex) {
    windAltarArtTex.wrapS = THREE.ClampToEdgeWrapping;
    windAltarArtTex.wrapT = THREE.ClampToEdgeWrapping;
    windAltarArtTex.repeat.set(1, 1);
    windAltarArtTex.offset.set(0, 0);
    windAltarArtTex.anisotropy = Math.max(windAltarArtTex.anisotropy || 1, 8);
  }
  const bannerTexRoyal = windAltarArtTex || createSkyWingBannerTex('#1b5dd6', '#eed184');
  const bannerTexCerulean = windAltarArtTex || createSkyWingBannerTex('#2577bd', '#f4dc98');

  function createWindSweptBanner(w, h, tex, fallbackColor, windTiltRad, rotY = 0) {
    const holder = new THREE.Group();
    // 世界空间暴风雨丝矢量固定向左下（-X），精确反投影到当前绸幡局部坐标轴
    // 局部旋转 Ry 后：localX -> (cos(ry), 0, -sin(ry))，localZ -> (sin(ry), 0, cos(ry))
    // 因此世界 (-1, 0, 0) 在局部坐标系的分量为 (-cos(ry), 0, -sin(ry))
    const windLocalX = -Math.cos(rotY);
    const windLocalZ = -Math.sin(rotY);
    holder.userData.isPillarBanner = true;
    holder.userData.windDirWorldX = -1;
    holder.userData.heraldryKey = 'banner_wind_altar';

    // 顶部古铜横杆与柱侧挂架
    const rodLen = w + 0.24;
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, rodLen, 10)), champagneGoldMat);
    rod.rotation.z = Math.PI * 0.5;
    holder.add(rod);

    const finGeo = tracker.geo(new THREE.SphereGeometry(0.048, 8, 8));
    [-rodLen * 0.5, rodLen * 0.5].forEach((fx) => {
      const fin = new THREE.Mesh(finGeo, champagneGoldMat);
      fin.position.x = fx;
      holder.add(fin);
    });

    // 横杆三处香槟金抱杆挂环（与柱身主托臂及左右分叉托臂精准咬合）
    const rodSaddleGeo = tracker.geo(new THREE.TorusGeometry(0.038, 0.011, 8, 16));
    [-w * 0.28, 0, w * 0.28].forEach((rx) => {
      const saddle = new THREE.Mesh(rodSaddleGeo, champagneGoldMat);
      saddle.rotation.y = Math.PI * 0.5;
      saddle.position.x = rx;
      holder.add(saddle);
    });

    // 多段丝绸旗面（与暴风雨丝矢量一致向左下方 -X 飘扬 38°–52°，逐帧注入顺风丝绸浪涌，完整呈现 banner_wind_altar 流苏下摆）
    const segsX = 14;
    const segsY = 24;
    const clothGeo = tracker.geo(new THREE.PlaneGeometry(w, h, segsX, segsY));
    const pos = clothGeo.attributes.position;
    const baseCoords = new Float32Array(pos.count * 2); // (u, downT)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const u = Math.max(0, Math.min(1, x / w + 0.5));
      const downT = Math.max(0, Math.min(1, 0.5 - y / h)); // 0 at top rod, 1 at bottom tip
      baseCoords[i * 2] = u;
      baseCoords[i * 2 + 1] = downT;
    }

    const clothMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: tex || null,
      normalMap: (tex && tex.userData && tex.userData.normalMap) || null,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: (tex && tex.userData && tex.userData.roughnessMap) || null,
      color: tex ? 0xffffff : fallbackColor,
      emissiveMap: tex || null,
      emissive: new THREE.Color(0x52c8ff),
      emissiveIntensity: 0.14,
      roughness: 0.68,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }));
    const clothMesh = new THREE.Mesh(clothGeo, clothMat);
    clothMesh.name = 'pillar_banner_cloth';
    clothMesh.castShadow = true;
    holder.add(clothMesh);

    function applyBillow(elapsed, windStr) {
      const effTilt = Math.abs(windTiltRad) * (0.86 + Math.min(0.42, windStr * 0.22));
      const sinT = Math.sin(effTilt);
      const cosT = Math.cos(effTilt);
      const waveAmp = 0.11 + windStr * 0.065;

      for (let i = 0; i < pos.count; i++) {
        const u = baseCoords[i * 2];
        const downT = Math.max(0, baseCoords[i * 2 + 1]);
        // 保留 banner_wind_altar 完整底边流苏织纹，仅在左右边缘略微柔和收弧
        const arcLen = Math.max(0, downT * h);
        // 顺暴风雨丝向左下方（世界 -X）悬链线吹扬 + 顺风涟漪
        const curveFactor = Math.pow(downT, 1.26);
        const sweepDist = arcLen * sinT * (0.62 + 0.48 * curveFactor);
        const ripple = Math.sin(downT * 7.6 - elapsed * 6.0 - u * 3.0) * waveAmp * downT
                     + Math.cos(downT * 3.8 - elapsed * 3.4) * waveAmp * 0.42 * curveFactor;
        const bx = (u - 0.5) * w + windLocalX * sweepDist;
        const by = -arcLen * cosT + Math.sin(downT * 6.4 - elapsed * 5.2 - u * 2.0) * waveAmp * downT * 0.48;
        const bz = windLocalZ * sweepDist + ripple;
        pos.setXYZ(i, bx, by, bz);
      }
      pos.needsUpdate = true;
      clothGeo.computeVertexNormals();
    }

    applyBillow(0, 0.85);
    return { holder, applyBillow };
  }

  const bannerSpecs = [
    { pillarIdx: 0, x: pillarCoords[0].x + 0.08, y: 6.55, z: pillarCoords[0].z + 0.82, ry: 0.16, w: 0.88, h: 2.08, tex: bannerTexCerulean, col: 0x2577bd, tilt: 0.74 },
    { pillarIdx: 2, x: pillarCoords[2].x + 0.06, y: 6.75, z: pillarCoords[2].z + 0.80, ry: 0.10, w: 0.88, h: 2.04, tex: bannerTexRoyal, col: 0x1b5dd6, tilt: 0.80 },
    { pillarIdx: 5, x: pillarCoords[5].x - 0.30, y: 6.95, z: pillarCoords[5].z + 0.62, ry: -0.22, w: 1.00, h: 2.28, tex: bannerTexRoyal, col: 0x1b5dd6, tilt: 0.84 },
    { pillarIdx: 7, x: pillarCoords[7].x - 0.46, y: 6.75, z: pillarCoords[7].z + 0.56, ry: -0.42, w: 1.04, h: 2.38, tex: bannerTexCerulean, col: 0x2577bd, tilt: 0.78 },
  ];

  // 共享柱身香槟金固定抱箍与铆接护板几何（消除绸幡横杆无托臂悬空！）
  const bannerCollarUpperGeo = tracker.geo(new THREE.TorusGeometry(0.515, 0.036, 10, 28));
  const bannerCollarLowerGeo = tracker.geo(new THREE.TorusGeometry(0.520, 0.026, 8, 28));
  const bannerMountBossGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.42, 0.08));
  const bannerJointBossGeo = tracker.geo(new THREE.SphereGeometry(0.044, 8, 8));

  bannerSpecs.forEach((bs, idx) => {
    const b = createWindSweptBanner(bs.w, bs.h, bs.tex, bs.col, bs.tilt, bs.ry);
    b.holder.position.set(bs.x, bs.y, bs.z);
    b.holder.rotation.y = bs.ry;
    group.add(b.holder);

    // 实体香槟金柱身固定抱箍 + 主横托臂 + 左右分叉支臂 + 下斜撑弧形托架
    const pc = pillarCoords[bs.pillarIdx];
    const bracketGroup = new THREE.Group();
    bracketGroup.position.set(pc.x, bs.y, pc.z);

    const upperCollar = new THREE.Mesh(bannerCollarUpperGeo, champagneGoldMat);
    upperCollar.rotation.x = Math.PI * 0.5;
    const lowerCollar = new THREE.Mesh(bannerCollarLowerGeo, champagneGoldMat);
    lowerCollar.rotation.x = Math.PI * 0.5;
    lowerCollar.position.y = -0.34;
    bracketGroup.add(upperCollar, lowerCollar);

    const pCenter = new THREE.Vector3(bs.x - pc.x, 0, bs.z - pc.z);
    const dirOut = pCenter.clone().normalize();
    const rodAxis = new THREE.Vector3(Math.cos(bs.ry), 0, -Math.sin(bs.ry));

    const mountBoss = new THREE.Mesh(bannerMountBossGeo, bronzeFiligreeMat);
    mountBoss.position.set(dirOut.x * 0.50, -0.17, dirOut.z * 0.50);
    mountBoss.rotation.y = Math.atan2(dirOut.x, dirOut.z);
    bracketGroup.add(mountBoss);

    const pColTop = dirOut.clone().multiplyScalar(0.49);
    const pColBot = dirOut.clone().multiplyScalar(0.495);
    pColBot.y = -0.34;

    // 1. 中央香槟金主横托臂（由上抱箍直连绸幡横杆中心）
    const mainArmCurve = new THREE.LineCurve3(pColTop, pCenter);
    const mainArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(mainArmCurve, 6, 0.030, 8, false)), champagneGoldMat);
    mainArm.castShadow = true;
    const jointBoss = new THREE.Mesh(bannerJointBossGeo, champagneGoldMat);
    jointBoss.position.copy(pCenter);
    bracketGroup.add(mainArm, jointBoss);

    // 2. 左右分叉横托支臂（由柱箍两端连至横杆 ±0.28w 抱环挂扣）
    [-1, 1].forEach((sideSign) => {
      const pRodPt = pCenter.clone().addScaledVector(rodAxis, sideSign * bs.w * 0.28);
      const pColSide = pColTop.clone().addScaledVector(rodAxis, sideSign * 0.14).normalize().multiplyScalar(0.49);
      const pMid = pColSide.clone().lerp(pRodPt, 0.52).addScaledVector(dirOut, 0.03);
      const sideCurve = new THREE.CatmullRomCurve3([pColSide, pMid, pRodPt]);
      const sideArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sideCurve, 10, 0.020, 7, false)), champagneGoldMat);
      bracketGroup.add(sideArm);
    });

    // 3. 下方弧形斜撑加强托臂（由下抱箍优雅承托主横托臂下腹）
    const pStrutMid = dirOut.clone().multiplyScalar(0.58);
    pStrutMid.y = -0.15;
    const pStrutEnd = pCenter.clone().multiplyScalar(0.92);
    pStrutEnd.y = -0.022;
    const strutCurve = new THREE.CatmullRomCurve3([pColBot, pStrutMid, pStrutEnd]);
    const strutMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strutCurve, 12, 0.022, 7, false)), champagneGoldMat);
    bracketGroup.add(strutMesh);

    group.add(bracketGroup);
    bannerAnimators.push({ applyBillow: b.applyBillow, phase: idx * 1.05 });
  });

  /* ==========================================================================
   * 【三】R4：全场景柱脚/石阶/石碑/仪器全量接触阴影（已彻底移除暗黑油斑水洼贴花！）
   * ========================================================================== */

  // 全量接触阴影辅助函数（按精确地表高程贴合，彻底去悬浮）
  function addGroundedShadow(x, z, w, d, opacity = 0.42, shape = 'oval') {
    const y = getSurfaceY(x, z) + 0.010;
    const sh = H.createContactShadowDecal(tracker, {
      w,
      d,
      opacity,
      y,
      shape,
      color: 0x10203a,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // 8 根后弧残破巨柱脚部接触阴影
  pillarCoords.forEach((pc) => addGroundedShadow(pc.x, pc.z, 2.35, 2.35, 0.46, 'oval'));
  // 中央风神试剑古石碑三层圆台接触阴影
  addGroundedShadow(0, -2.85, 5.85, 5.85, 0.36, 'oval');
  // 左侧风神刻铭巨石碑接触阴影
  addGroundedShadow(-6.8, -2.85, 2.65, 1.55, 0.44, 'rect');
  // 右侧古青铜浑天风仪接触阴影
  addGroundedShadow(5.4, -2.85, 2.25, 2.25, 0.44, 'oval');
  // 右前御风滑翔断台两侧短柱接触阴影
  addGroundedShadow(8.45, 2.45, 0.72, 0.72, 0.36, 'rect');
  addGroundedShadow(11.15, 2.45, 0.72, 0.72, 0.36, 'rect');
  // 左右浮空断桥出口跃台石标柱接触阴影
  addGroundedShadow(-16.2, -1.15, 0.96, 0.96, 0.40, 'oval');
  addGroundedShadow(16.2, -1.15, 0.96, 0.96, 0.40, 'oval');

  // 希尔维亚左右双靴鞋底柔和双椭圆 Contact AO 阴影组（实时紧贴 env.playerX / env.playerZ 与地表，确保右靴脚底 equally 扎实接地！）
  function createSoftBootAoTex() {
    const sz = 64;
    const data = new Uint8Array(sz * sz * 4);
    for (let y = 0; y < sz; y++) {
      for (let x = 0; x < sz; x++) {
        const dx = (x + 0.5) / sz * 2.0 - 1.0;
        const dy = (y + 0.5) / sz * 2.0 - 1.0;
        const d = Math.hypot(dx, dy);
        let a = 0;
        if (d < 1.0) {
          const core = Math.exp(-d * d * 4.2);
          const edge = (1.0 - d) * (1.0 - d);
          a = Math.min(1.0, core * 0.78 + edge * 0.28);
        }
        const idx = (y * sz + x) * 4;
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
        data[idx + 3] = Math.round(a * 255);
      }
    }
    const tex = tracker.tex(new THREE.DataTexture(data, sz, sz, THREE.RGBAFormat));
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  const bootAoTex = createSoftBootAoTex();
  const sylviaBootsAoGroup = new THREE.Group();
  sylviaBootsAoGroup.name = 'sylvia_dual_boot_contact_ao';

  const makeBootAoMesh = (w, d, ox, oz, opacity, name) => {
    const geo = tracker.geo(new THREE.PlaneGeometry(w, d));
    geo.rotateX(-Math.PI * 0.5);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x081122,
      map: bootAoTex,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }));
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.position.set(ox, 0, oz);
    m.renderOrder = 3;
    return m;
  };

  const leftBootAo = makeBootAoMesh(0.46, 0.24, -0.21, 0.01, 0.58, 'sylvia_boot_ao_left');
  const rightBootAo = makeBootAoMesh(0.48, 0.25, 0.21, 0.01, 0.60, 'sylvia_boot_ao_right');
  const bootsBridgeAo = makeBootAoMesh(0.82, 0.30, 0.0, 0.015, 0.24, 'sylvia_boot_ao_bridge');
  sylviaBootsAoGroup.add(bootsBridgeAo, leftBootAo, rightBootAo);
  sylviaBootsAoGroup.position.set(0, getSurfaceY(0, 1.45) + 0.014, 1.45);
  group.add(sylviaBootsAoGroup);

  /* ==========================================================================
   * 【四】R7：风暴眼螺旋升腾的冰青与香槟金魔力星尘（H.createSunbeamDustMotes + 近相机距离 < 3.0m 渐隐防糊脸！）
   * ========================================================================== */
  function applyNearCameraFadeToDustMotes(dm, maxPx = 8.0) {
    if (!dm || !Array.isArray(dm.children)) return;
    for (let i = 0; i < dm.children.length; i++) {
      const ch = dm.children[i];
      if (ch && ch.isPoints && ch.material && ch.material.isShaderMaterial) {
        ch.material.vertexShader = /* glsl */ `
          attribute vec3 aColor;
          attribute float aSize;
          attribute float aPhase;
          uniform float uTime;
          uniform float uPixelRatio;
          varying vec3 vColor;
          varying float vTwinkle;
          varying float vNearFade;
          void main() {
            vColor = aColor;
            vTwinkle = 0.45 + 0.55 * sin(uTime * 1.85 + aPhase * 3.1);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            float camDist = length(mv.xyz);
            float dist = max(2.2, -mv.z);
            // 近相机距离 < 3.0m 强力渐隐裁剪，避免超大模糊蓝点糊在石碑与书台正前方
            vNearFade = smoothstep(2.2, 3.8, camDist) * smoothstep(1.9, 3.4, -mv.z);
            gl_PointSize = clamp(aSize * uPixelRatio * (7.2 / (dist + 2.8)), 1.5 * uPixelRatio, ${maxPx.toFixed(1)} * uPixelRatio);
            gl_Position = projectionMatrix * mv;
          }
        `;
        ch.material.needsUpdate = true;
      }
    }
  }

  const dustConfigs = [
    {
      x: -6.2, y: 4.1, z: -4.2, rz: -0.14,
      opts: { count: 78, width: 6.4, height: 6.8, depth: 5.2, colors: [0x7dd3fc, 0xe8c776, 0xe0f7ff, 0x99f6e4], size: 15, opacity: 0.68, speed: 0.42, seed: 901 },
    },
    {
      x: 6.2, y: 4.1, z: -4.2, rz: 0.14,
      opts: { count: 78, width: 6.4, height: 6.8, depth: 5.2, colors: [0x7dd3fc, 0xe8c776, 0xe0f7ff, 0x99f6e4], size: 15, opacity: 0.68, speed: 0.42, seed: 902 },
    },
    {
      x: 0.0, y: 4.6, z: -0.8, rz: 0.0,
      opts: { count: 64, width: 8.6, height: 6.0, depth: 4.4, colors: [0xbae6fd, 0xfef3c7, 0x7dd3fc, 0xf4d58d], size: 14, opacity: 0.64, speed: 0.38, seed: 903 },
    },
  ];

  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    applyNearCameraFadeToDustMotes(dm, 8.0);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 【五】动态更新循环 update(dt, elapsed, env) — 热循环零 GC 分配
   * ========================================================================== */
  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.12);
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.75;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 符文自发光呼吸与雷电响应（严格限幅 <= 0.84 防过曝烧白）
    const runeBreath = 0.96 + 0.06 * Math.sin(elapsed * 2.6) + lightning * 0.06;
    iceRuneGlowMat.emissiveIntensity = Math.min(0.84, (0.68 + dusk * 0.06 + night * 0.08) * runeBreath);
    goldRuneGlowMat.emissiveIntensity = Math.min(0.82, (0.64 + dusk * 0.06 + night * 0.08) * runeBreath);
    emberCoreMat.emissiveIntensity = Math.min(0.64, (0.52 + night * 0.06) * runeBreath);

    // 2. 6 座灵火火盆流动灵焰与柔光辉晕（严格限制 <= 0.82 <= 0.85，底端压暗清零白炽灯管过曝！）
    const flameEmissive = Math.min(0.82, 0.72 + dusk * 0.03 + night * 0.05 + lightning * 0.03);
    for (let i = 0; i < spiritFlameMats.length; i++) {
      const m = spiritFlameMats[i];
      const u = m.uniforms;
      u.uTime.value = elapsed;
      u.uWind.value = wind;
      u.uEmissiveScale.value = flameEmissive;
      m.userData.emissiveIntensity = flameEmissive;
    }
    for (let i = 0; i < spiritHaloEntries.length; i++) {
      const sh = spiritHaloEntries[i];
      const pulse = 0.92 + 0.08 * Math.sin(elapsed * 5.2 + sh.phase);
      sh.mat.opacity = Math.min(0.18, 0.14 * pulse);
      const sc = 1.22 + 0.12 * pulse;
      sh.sprite.scale.set(sc, sc, 1);
    }

    // 3. 高空羽化淡青微风丝缕流动
    const windBoost = 0.82 + wind * 0.72;
    for (let i = 0; i < windFlowShaders.length; i++) {
      const wf = windFlowShaders[i];
      wf.mat.uniforms.uTime.value = elapsed * windBoost;
      wf.mat.uniforms.uOpacity.value = Math.min(0.32, wf.baseOpacity * (0.85 + wind * 0.26 + lightning * 0.14));
    }

    // 4. 4 面柱悬天翼神殿古绸幡顺暴风雨丝（向左下 -X）翻卷浪涌
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.applyBillow(elapsed + ba.phase, wind);
    }

    // 5. 希尔维亚双靴接触 AO 紧贴主角实时坐标与地表高程
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : 0;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 1.45;
    sylviaBootsAoGroup.position.set(px, getSurfaceY(px, pz) + 0.014, pz);

    // 6. 螺旋升腾魔力星尘粒子更新
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedNearObjs.length; i++) {
      try {
        maskedNearObjs[i].obj.visible = maskedNearObjs[i].prevVisible;
      } catch (_) {}
    }
    maskedNearObjs.length = 0;
    windFlowShaders.length = 0;
    spiritFlameMats.length = 0;
    spiritHaloEntries.length = 0;
    bannerAnimators.length = 0;
    dustAnimators.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
