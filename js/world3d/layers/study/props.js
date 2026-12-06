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
  '指尖轻拨案头的微缩黄铜天文仪，北境冬季星位与阿斯拉王都的经纬在铜环间缓缓错位。过几年便要去那座学院念书了，在那之前，先把基础理论悄悄补扎实吧。',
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
  // 0. 可逆替换壁炉硬边圆锥火焰 -> 压实橘红/暖金层次的有机流动炉火（NormalBlending 严防中心烧白）
  //    （高大室内绿植已在 scenes/study.js 原地升级为多分支立体枝干 + H.createLayeredFoliageCluster，零重复叠加）
  // ===========================================================================
  let replacedCones = 0;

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
      }
    });
  }

  // ① 柔和多层流动 GLSL 炉火火焰（NormalBlending 压实核心橙金层次，严禁叠成死白！）
  let organicFlameMat = null;
  if (replacedCones > 0) {
    organicFlameMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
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
          float sway = sin(uTime * 5.2 + uv.y * 6.5 + position.x * 4.0) * 0.060 * uv.y;
          p.x += sway;
          p.z += cos(uTime * 4.4 + uv.y * 5.0) * 0.032 * uv.y;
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
          float n1 = noise(vec2(uv.x * 4.4, uv.y * 3.8 - uTime * 3.4));
          float n2 = noise(vec2(uv.x * 8.8 + 2.3, uv.y * 7.2 - uTime * 5.6));
          float turb = n1 * 0.65 + n2 * 0.35;

          float cx = abs(uv.x - 0.5) * 2.0;
          float taper = mix(0.84, 0.06, pow(uv.y, 0.85));
          float shape = smoothstep(taper + 0.14, max(0.0, taper - 0.22), cx + (turb - 0.5) * 0.42 * (0.35 + uv.y));
          float vFade = smoothstep(0.0, 0.16, uv.y) * smoothstep(1.0, 0.30, uv.y);
          float alpha = shape * vFade * (0.76 + 0.24 * turb);
          if (alpha < 0.03) discard;

          vec3 colOuter = vec3(0.72, 0.14, 0.02);
          vec3 colMid = vec3(0.95, 0.42, 0.05);
          vec3 colCore = vec3(1.0, 0.74, 0.24);
          float coreMask = smoothstep(0.56, 0.06, cx) * smoothstep(0.68, 0.08, uv.y);
          vec3 col = mix(colOuter, colMid, smoothstep(0.18, 0.74, alpha));
          col = mix(col, colCore, coreMask * 0.74);
          col = min(col * (0.86 + 0.16 * clamp(uIntensity, 0.5, 1.35)), vec3(1.0, 0.78, 0.32));
          gl_FragColor = vec4(col, clamp(alpha * 0.90, 0.0, 0.92));
        }
      `,
    }));

    const flameGroup = new THREE.Group();
    flameGroup.position.set(-11.55, 0.26, -4.72);
    const flameGeo = tracker.geo(new THREE.PlaneGeometry(0.90, 1.00, 6, 10));
    flameGeo.translate(0, 0.44, 0);
    const flameAngles = [0.0, 0.46, -0.46];
    for (let f = 0; f < flameAngles.length; f++) {
      const fm = new THREE.Mesh(flameGeo, organicFlameMat);
      fm.rotation.y = flameAngles[f];
      fm.position.set((f - 1) * 0.13, 0, f === 0 ? 0.04 : -0.02);
      fm.scale.set(f === 0 ? 1.0 : 0.76, f === 0 ? 1.02 : 0.84, 1);
      flameGroup.add(fm);
    }
    group.add(flameGroup);
  }

  // ===========================================================================
  // 程序化高精古典羊皮纸、密文与墨绿压花真皮贴图工坊（严格 DOM 防护，告别粗黑线简笔画与塑料桌面）
  // ===========================================================================
  function paintParchmentBase(g, w, h, seed) {
    const bg = g.createRadialGradient(w * 0.5, h * 0.48, 24, w * 0.5, h * 0.5, Math.max(w, h) * 0.68);
    bg.addColorStop(0.0, '#f8f0dc');
    bg.addColorStop(0.62, '#efe0be');
    bg.addColorStop(0.88, '#dec89c');
    bg.addColorStop(1.0, '#c8ad7c');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 细腻羊皮纸纤维丝纹与做旧暗斑
    let s = (seed * 1664525 + 1013904223) >>> 0;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = 0; i < 420; i++) {
      const fx = rnd() * w;
      const fy = rnd() * h;
      const len = 8 + rnd() * 26;
      const ang = (rnd() - 0.5) * 0.5;
      g.strokeStyle = rnd() > 0.5 ? 'rgba(138, 102, 56, 0.08)' : 'rgba(255, 250, 238, 0.14)';
      g.lineWidth = 0.8 + rnd() * 0.8;
      g.beginPath();
      g.moveTo(fx, fy);
      g.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
      g.stroke();
    }
    for (let j = 0; j < 18; j++) {
      const sx = rnd() * w, sy = rnd() * h, sr = 18 + rnd() * 52;
      const sg = g.createRadialGradient(sx, sy, 2, sx, sy, sr);
      sg.addColorStop(0, 'rgba(130, 92, 46, 0.08)');
      sg.addColorStop(1, 'rgba(130, 92, 46, 0)');
      g.fillStyle = sg;
      g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
    }
    return rnd;
  }

  function paintCalligraphyLines(g, x0, y0, maxW, lineCount, lineStep, rnd, {
    ink = 'rgba(54, 38, 24, 0.72)',
    rubricIdx = -1,
    indentFirst = 0,
    indentRows = 0,
  } = {}) {
    g.lineCap = 'round';
    for (let r = 0; r < lineCount; r++) {
      const y = y0 + r * lineStep;
      const sx = x0 + (r < indentRows ? indentFirst : 0);
      const avail = maxW - (r < indentRows ? indentFirst : 0) - (r === lineCount - 1 ? maxW * 0.28 : rnd() * 34);
      let cx = sx;
      g.strokeStyle = r === rubricIdx ? 'rgba(146, 36, 36, 0.78)' : ink;
      g.lineWidth = r === rubricIdx ? 1.5 : 1.15;
      while (cx < sx + avail - 14) {
        const wordLen = 14 + rnd() * 36;
        const endX = Math.min(sx + avail, cx + wordLen);
        g.beginPath();
        g.moveTo(cx, y + (rnd() - 0.5) * 1.4);
        for (let px = cx + 4; px <= endX; px += 4.5) {
          const strokeY = y + Math.sin(px * 0.55 + r * 1.7) * (1.8 + rnd() * 1.4) + (rnd() - 0.5) * 1.8;
          g.lineTo(px, strokeY);
        }
        g.stroke();
        cx = endX + 5 + rnd() * 6;
      }
    }
  }

  function makeAstralScrollTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 1024, h = 640;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;

    const rnd = paintParchmentBase(g, w, h, 3109);

    // 暗金与深靛蓝双层精细花边边框
    g.strokeStyle = '#9c7328';
    g.lineWidth = 5;
    g.strokeRect(24, 24, w - 48, h - 48);
    g.strokeStyle = '#1e3c7a';
    g.lineWidth = 2;
    g.strokeRect(36, 36, w - 72, h - 72);
    g.strokeStyle = 'rgba(156, 115, 40, 0.55)';
    g.lineWidth = 1.2;
    g.strokeRect(44, 44, w - 88, h - 88);

    // 左侧：精密 360° 暗金星轨分度盘与北境星座图
    const cx = 308, cy = 320;
    // 柔和青蓝星云水彩底晕
    const neb = g.createRadialGradient(cx, cy, 18, cx, cy, 206);
    neb.addColorStop(0.0, 'rgba(28, 72, 148, 0.24)');
    neb.addColorStop(0.55, 'rgba(32, 96, 168, 0.12)');
    neb.addColorStop(1.0, 'rgba(32, 96, 168, 0.0)');
    g.fillStyle = neb;
    g.beginPath(); g.arc(cx, cy, 206, 0, Math.PI * 2); g.fill();

    // 同心暗金刻度环与细虚线轨道
    const ringRadii = [210, 192, 166, 122, 74];
    ringRadii.forEach((r, idx) => {
      g.strokeStyle = idx % 2 === 0 ? '#9c7226' : '#244b8f';
      g.lineWidth = idx === 0 ? 3.2 : 1.5;
      g.setLineDash(idx === 3 ? [5, 5] : []);
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    });
    g.setLineDash([]);

    // 72 道精密分度刻度线 + 12 宫暗金方位星标
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const major = i % 6 === 0;
      g.strokeStyle = major ? '#8c631c' : 'rgba(128, 92, 34, 0.58)';
      g.lineWidth = major ? 2.0 : 0.9;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * (major ? 186 : 194), cy + Math.sin(a) * (major ? 186 : 194));
      g.lineTo(cx + Math.cos(a) * 210, cy + Math.sin(a) * 210);
      g.stroke();
      if (major) {
        g.strokeStyle = 'rgba(36, 75, 143, 0.28)';
        g.lineWidth = 1.0;
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32);
        g.lineTo(cx + Math.cos(a) * 186, cy + Math.sin(a) * 186);
        g.stroke();
      }
    }

    // 偏心黄道暗金椭圆轨与星辰连线
    g.strokeStyle = 'rgba(168, 118, 36, 0.82)';
    g.lineWidth = 2.0;
    g.beginPath();
    g.ellipse(cx + 10, cy - 8, 152, 112, -0.36, 0, Math.PI * 2);
    g.stroke();

    const starChains = [
      [[cx - 98, cy - 62], [cx - 42, cy - 102], [cx + 22, cy - 78], [cx + 88, cy - 34], [cx + 58, cy + 44]],
      [[cx - 82, cy + 46], [cx - 18, cy + 16], [cx + 28, cy + 72], [cx - 44, cy + 106]],
    ];
    starChains.forEach((chain) => {
      g.strokeStyle = 'rgba(26, 86, 168, 0.72)';
      g.lineWidth = 1.4;
      g.beginPath();
      chain.forEach(([sx, sy], idx) => (idx === 0 ? g.moveTo(sx, sy) : g.lineTo(sx, sy)));
      g.stroke();
      chain.forEach(([sx, sy], idx) => {
        const sr = idx % 2 === 0 ? 5.2 : 3.4;
        g.fillStyle = '#b48224';
        g.beginPath();
        g.moveTo(sx, sy - sr * 1.6); g.lineTo(sx + sr * 0.45, sy - sr * 0.45);
        g.lineTo(sx + sr * 1.6, sy); g.lineTo(sx + sr * 0.45, sy + sr * 0.45);
        g.lineTo(sx, sy + sr * 1.6); g.lineTo(sx - sr * 0.45, sy + sr * 0.45);
        g.lineTo(sx - sr * 1.6, sy); g.lineTo(sx - sr * 0.45, sy - sr * 0.45);
        g.closePath();
        g.fill();
      });
    });

    // 右侧：提瓦特/枫丹风纯矢量异世界花体密文块 + 泥金首星装饰框 + 立体火漆印章（零英文字母/fillText）
    if (typeof H?.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(g, 574, 86, 376, 300, {
        size: 13,
        lineHeight: 24,
        lines: 10,
        color: 'rgba(54, 38, 22, 0.78)',
        titleColor: '#7e2222',
        accentColor: '#c59638',
        seed: 3107,
        withHeader: true,
        withDivider: true,
        withInitialCrest: true,
        crestBg: '#7e2222',
        withWaxSeal: false,
      });
      H.drawFantasyGlyphBlock(g, 574, 408, 340, 148, {
        size: 12,
        lineHeight: 22,
        lines: 5,
        color: 'rgba(34, 52, 92, 0.74)',
        titleColor: '#1e3a8a',
        accentColor: '#c59638',
        seed: 3189,
        withHeader: false,
        withDivider: false,
        withWaxSeal: false,
      });
    } else {
      g.fillStyle = '#7e2222';
      g.fillRect(574, 88, 52, 52);
      g.strokeStyle = '#c59638';
      g.lineWidth = 2.4;
      g.strokeRect(574, 88, 52, 52);
      g.fillStyle = '#faefd2';
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 - Math.PI * 0.5;
        const r = i % 2 === 0 ? 18 : 6;
        if (i === 0) g.moveTo(600 + Math.cos(a) * r, 114 + Math.sin(a) * r);
        else g.lineTo(600 + Math.cos(a) * r, 114 + Math.sin(a) * r);
      }
      g.closePath();
      g.fill();
      paintCalligraphyLines(g, 574, 96, 380, 12, 24, rnd, {
        ink: 'rgba(54, 38, 22, 0.74)',
        rubricIdx: 6,
        indentFirst: 64,
        indentRows: 3,
      });
      paintCalligraphyLines(g, 574, 412, 340, 6, 22, rnd, {
        ink: 'rgba(34, 52, 92, 0.70)',
        rubricIdx: 0,
      });
    }

    // 右下角立体火漆印章与丝带压痕
    const sealG = g.createRadialGradient(892, 536, 4, 898, 542, 24);
    sealG.addColorStop(0, '#c82838');
    sealG.addColorStop(0.7, '#8f1826');
    sealG.addColorStop(1, '#580d16');
    g.fillStyle = sealG;
    g.beginPath(); g.arc(898, 542, 23, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#d4a652';
    g.lineWidth = 1.6;
    g.beginPath(); g.arc(898, 542, 16, 0, Math.PI * 2); g.stroke();

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeGrimoireSpreadTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 1024, h = 720;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;

    const rnd = paintParchmentBase(g, w, h, 5271);

    // 书脊中缝立体装订压影
    const gutter = g.createLinearGradient(w * 0.5 - 48, 0, w * 0.5 + 48, 0);
    gutter.addColorStop(0.0, 'rgba(48, 28, 12, 0)');
    gutter.addColorStop(0.42, 'rgba(48, 28, 12, 0.20)');
    gutter.addColorStop(0.50, 'rgba(32, 18, 8, 0.42)');
    gutter.addColorStop(0.58, 'rgba(48, 28, 12, 0.20)');
    gutter.addColorStop(1.0, 'rgba(48, 28, 12, 0)');
    g.fillStyle = gutter;
    g.fillRect(w * 0.5 - 48, 0, 96, h);

    // 左右双页烫金蔓草花框
    [36, w * 0.5 + 30].forEach((ox) => {
      const pw = w * 0.5 - 66;
      g.strokeStyle = '#a87d2e';
      g.lineWidth = 4;
      g.strokeRect(ox, 34, pw, h - 68);
      g.strokeStyle = 'rgba(30, 62, 128, 0.65)';
      g.lineWidth = 1.6;
      g.strokeRect(ox + 12, 46, pw - 24, h - 92);
    });

    // 左页：古典精绘冰晶六芒魔法星盘与刻度铭文环
    const lcx = w * 0.25, lcy = 286;
    const halo = g.createRadialGradient(lcx, lcy, 12, lcx, lcy, 152);
    halo.addColorStop(0.0, 'rgba(56, 132, 224, 0.20)');
    halo.addColorStop(1.0, 'rgba(56, 132, 224, 0.0)');
    g.fillStyle = halo;
    g.beginPath(); g.arc(lcx, lcy, 152, 0, Math.PI * 2); g.fill();

    [146, 128, 92, 44].forEach((r, idx) => {
      g.strokeStyle = idx % 2 === 0 ? '#a87c2b' : '#1e4ea8';
      g.lineWidth = idx === 0 ? 3.0 : 1.6;
      g.beginPath(); g.arc(lcx, lcy, r, 0, Math.PI * 2); g.stroke();
    });
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      g.strokeStyle = i % 3 === 0 ? '#9c7224' : 'rgba(130, 96, 36, 0.55)';
      g.lineWidth = i % 3 === 0 ? 1.8 : 0.9;
      g.beginPath();
      g.moveTo(lcx + Math.cos(a) * 128, lcy + Math.sin(a) * 128);
      g.lineTo(lcx + Math.cos(a) * 146, lcy + Math.sin(a) * 146);
      g.stroke();
    }
    // 精细重叠六芒星与雪花晶脉
    g.strokeStyle = '#1b4da6';
    g.lineWidth = 2.0;
    for (let pass = 0; pass < 2; pass++) {
      g.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + pass * (Math.PI / 3) - Math.PI * 0.5;
        const px = lcx + Math.cos(a) * 124;
        const py = lcy + Math.sin(a) * 124;
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath();
      g.stroke();
    }
    // 左页下方图注提瓦特/枫丹风花体密文
    if (typeof H?.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(g, 82, 476, 344, 152, {
        size: 12,
        lineHeight: 23,
        lines: 5,
        color: 'rgba(42, 34, 24, 0.76)',
        titleColor: '#1a3c7c',
        accentColor: '#c89e4b',
        seed: 5277,
        withHeader: false,
        withDivider: false,
        withWaxSeal: false,
      });
    } else {
      paintCalligraphyLines(g, 82, 488, 344, 6, 24, rnd, {
        ink: 'rgba(42, 34, 24, 0.72)',
        rubricIdx: 0,
      });
    }

    // 右页：皇家蓝泥金星纹首框 + 提瓦特/枫丹风两段异世界花体密文 + 蜡封（严格零英文字母/fillText）
    if (typeof H?.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(g, 584, 84, 366, 316, {
        size: 13.5,
        lineHeight: 25,
        lines: 10,
        color: 'rgba(52, 36, 22, 0.78)',
        titleColor: '#1a3c7c',
        accentColor: '#d4a644',
        seed: 5309,
        withHeader: true,
        withDivider: true,
        withInitialCrest: true,
        crestBg: '#1a3c7c',
        withWaxSeal: false,
      });
      H.drawFantasyGlyphBlock(g, 584, 412, 366, 224, {
        size: 13,
        lineHeight: 25,
        lines: 7,
        color: 'rgba(52, 36, 22, 0.74)',
        titleColor: '#7e2222',
        accentColor: '#d4a644',
        seed: 5347,
        withHeader: false,
        withDivider: false,
        withWaxSeal: true,
        sealColor: '#8e2430',
      });
    } else {
      g.fillStyle = '#1a3c7c';
      g.fillRect(584, 88, 66, 66);
      g.strokeStyle = '#d4a644';
      g.lineWidth = 3;
      g.strokeRect(584, 88, 66, 66);
      g.fillStyle = '#fbf0d0';
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 - Math.PI * 0.5;
        const r = i % 2 === 0 ? 22 : 7;
        if (i === 0) g.moveTo(617 + Math.cos(a) * r, 121 + Math.sin(a) * r);
        else g.lineTo(617 + Math.cos(a) * r, 121 + Math.sin(a) * r);
      }
      g.closePath();
      g.fill();
      paintCalligraphyLines(g, 584, 96, 366, 11, 26, rnd, {
        ink: 'rgba(52, 36, 22, 0.74)',
        rubricIdx: 5,
        indentFirst: 80,
        indentRows: 3,
      });
      paintCalligraphyLines(g, 584, 412, 366, 8, 25, rnd, {
        ink: 'rgba(52, 36, 22, 0.70)',
        rubricIdx: 0,
      });
    }

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  /** 墨绿压花牛皮镶暗金花边桌垫 PBR 纹理套件（彻底告别单色塑料圆盘感） */
  function makeEmeraldLeatherPbr() {
    if (typeof document === 'undefined' || !document.createElement) return { map: null, bumpMap: null };
    const w = 512, h = 256;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const b = document.createElement('canvas');
    b.width = w; b.height = h;
    const bg = b.getContext('2d');
    if (!g || !bg) return { map: null, bumpMap: null };

    // 深墨绿手工擦色渐变真皮底色
    const grad = g.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, 290);
    grad.addColorStop(0.0, '#1c4d3c');
    grad.addColorStop(0.65, '#13382c');
    grad.addColorStop(1.0, '#0a221b');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    bg.fillStyle = '#808080';
    bg.fillRect(0, 0, w, h);

    // 荔枝皮自然微颗粒与折纹
    let s = 82913;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = 0; i < 4800; i++) {
      const px = rnd() * w, py = rnd() * h, pr = 1.0 + rnd() * 1.8;
      g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.038)' : 'rgba(0,0,0,0.085)';
      g.fillRect(px, py, pr, pr);
      bg.fillStyle = rnd() > 0.5 ? 'rgba(210,210,210,0.28)' : 'rgba(40,40,40,0.28)';
      bg.fillRect(px, py, pr, pr);
    }

    // 双道暗金压花细框与四角古典卷草角花
    g.strokeStyle = 'rgba(214, 174, 92, 0.82)';
    g.lineWidth = 3.2;
    g.strokeRect(16, 16, w - 32, h - 32);
    g.lineWidth = 1.4;
    g.strokeRect(26, 26, w - 52, h - 52);
    bg.strokeStyle = '#383838';
    bg.lineWidth = 3.2;
    bg.strokeRect(16, 16, w - 32, h - 32);

    const mapTex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) mapTex.colorSpace = THREE.SRGBColorSpace;
    mapTex.anisotropy = 4;
    mapTex.needsUpdate = true;
    const bumpTex = new THREE.CanvasTexture(b);
    bumpTex.needsUpdate = true;
    return { map: tracker.tex(mapTex), bumpMap: tracker.tex(bumpTex) };
  }

  /** 古典雪瓷青花描金缠枝莲纹花盆贴图（彻底取代旧版“米字简笔画”白盆！） */
  function makePorcelainPlanterTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 512, h = 384;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;

    // 温润雪瓷釉面竖向过渡底色
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#fbfdff');
    bg.addColorStop(0.55, '#eef5fc');
    bg.addColorStop(0.86, '#dce8f6');
    bg.addColorStop(1.0, '#c9d9ee');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 盆口与盆底描金釉带 + 古典钴蓝青花弦纹
    g.fillStyle = '#d6b05c';
    g.fillRect(0, 8, w, 10);
    g.fillRect(0, h - 18, w, 9);
    g.fillStyle = '#1b479e';
    g.fillRect(0, 22, w, 6);
    g.fillRect(0, 48, w, 4);
    g.fillRect(0, h - 30, w, 5);
    g.fillRect(0, h - 62, w, 3);

    // 肩部古典回纹/如意云头青花边饰
    g.strokeStyle = '#1e4ea8';
    g.lineWidth = 2.4;
    for (let x = 0; x < w; x += 32) {
      g.beginPath();
      g.arc(x + 16, 48, 13, 0, Math.PI, false);
      g.stroke();
      g.fillStyle = '#c89f48';
      g.beginPath();
      g.arc(x + 16, 36, 3.2, 0, Math.PI * 2);
      g.fill();
    }

    // 腹部青花缠枝忍冬卷草与宝相花主纹（8 组连续古典卷草花蔓）
    g.strokeStyle = '#1c499c';
    g.lineWidth = 3.0;
    g.beginPath();
    for (let x = 0; x <= w; x += 4) {
      const y = 188 + Math.sin((x / w) * Math.PI * 4) * 44;
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();

    for (let i = 0; i < 4; i++) {
      const cx = 64 + i * 128;
      const cy = i % 2 === 0 ? 174 : 204;
      // 柔和釉下晕染青花花瓣（分层饱满花瓣而非线段！）
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        g.save();
        g.translate(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20);
        g.rotate(a);
        g.fillStyle = p % 2 === 0 ? 'rgba(28, 73, 156, 0.84)' : 'rgba(56, 108, 198, 0.65)';
        g.beginPath();
        g.ellipse(0, 0, 14, 7.5, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      // 描金花蕊与青花叶蔓
      g.fillStyle = '#e0be6a';
      g.beginPath(); g.arc(cx, cy, 8, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#193f8a';
      g.lineWidth = 2.0;
      g.beginPath(); g.arc(cx, cy, 8, 0, Math.PI * 2); g.stroke();

      // 两侧舒展青花卷叶
      [-1, 1].forEach((side) => {
        g.save();
        g.translate(cx + side * 44, cy + (i % 2 === 0 ? 18 : -16));
        g.rotate(side * 0.45);
        g.fillStyle = 'rgba(30, 78, 168, 0.72)';
        g.beginPath();
        g.ellipse(0, 0, 18, 6.5, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      });
    }

    // 底部仰莲瓣青花裙边
    g.strokeStyle = '#1c499c';
    g.lineWidth = 2.6;
    for (let x = 0; x < w; x += 32) {
      g.fillStyle = 'rgba(38, 90, 182, 0.24)';
      g.beginPath();
      g.moveTo(x + 2, h - 30);
      g.quadraticCurveTo(x + 16, h - 86, x + 30, h - 30);
      g.closePath();
      g.fill();
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  /** 蒂芙尼琥珀磨砂镶铜彩绘玻璃灯罩贴图（温润琥珀蜜糖光泽，绝不惨白死块爆光！） */
  function makeTiffanyShadeTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 512, h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;

    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#c67a28');
    bg.addColorStop(0.42, '#e6a84c');
    bg.addColorStop(0.74, '#f2c874');
    bg.addColorStop(1.0, '#b86820');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 16 瓣蒂芙尼温润琥珀/蜜桃/乳白渐变玻片 + 古铜细铅条分格
    const cols = 16;
    const cw = w / cols;
    const paneColors = ['#e8ac52', '#f3cd7e', '#d9933b', '#eec068'];
    for (let i = 0; i < cols; i++) {
      const x = i * cw;
      g.fillStyle = paneColors[i % paneColors.length];
      g.fillRect(x + 2, 16, cw - 4, 156);
      // 下缘古典琥珀与苔绿珠宝色镶边裙带
      g.fillStyle = i % 2 === 0 ? '#9c4e18' : '#3d6346';
      g.fillRect(x + 2, 178, cw - 4, 42);
      g.fillStyle = '#e5a448';
      g.fillRect(x + 2, 224, cw - 4, 24);
    }

    // 深青铜铅条网格线
    g.strokeStyle = '#332010';
    g.lineWidth = 4.2;
    for (let i = 0; i <= cols; i++) {
      g.beginPath(); g.moveTo(i * cw, 0); g.lineTo(i * cw, h); g.stroke();
    }
    [16, 92, 174, 222, 248].forEach((y) => {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    });

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  /** 3D 立体观叶蕨羽片透明贴图（鲜润翠绿羽状复叶，彻底替代“发霉黑点海绵球”！） */
  function makeFernFrondTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 128, h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;
    g.clearRect(0, 0, w, h);

    // 中心柔韧翠绿叶轴
    const stemGrad = g.createLinearGradient(0, h, 0, 8);
    stemGrad.addColorStop(0, '#1c4a2b');
    stemGrad.addColorStop(0.6, '#2f7242');
    stemGrad.addColorStop(1, '#5da363');
    g.strokeStyle = stemGrad;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(w * 0.5, h - 4);
    g.lineTo(w * 0.5, 14);
    g.stroke();

    // 11 对舒展羽状小叶（自然尖端渐小 + 浅脉纹）
    const pairs = 11;
    for (let i = 0; i < pairs; i++) {
      const t = i / (pairs - 1);
      const y = h - 22 - t * (h - 46);
      const env = Math.sin(Math.pow(t, 0.72) * Math.PI * 0.88 + 0.18);
      const len = 14 + env * 40;
      const wid = 5 + env * 5.2;
      const greens = ['#1f5633', '#2a6b3e', '#38824b', '#4d995c'];
      const leafCol = greens[Math.min(greens.length - 1, Math.floor(t * greens.length))];

      [-1, 1].forEach((side) => {
        g.save();
        g.translate(w * 0.5 + side * 2, y);
        g.rotate(side * (-0.34 - t * 0.14));
        g.fillStyle = leafCol;
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(side * len * 0.48, -wid, side * len, -wid * 0.18);
        g.quadraticCurveTo(side * len * 0.52, wid * 0.85, 0, 2);
        g.closePath();
        g.fill();
        // 细腻中脉高光
        g.strokeStyle = 'rgba(175, 224, 168, 0.42)';
        g.lineWidth = 1.1;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(side * len * 0.82, -wid * 0.12);
        g.stroke();
        g.restore();
      });
    }
    // 顶部尖叶
    g.fillStyle = '#53a160';
    g.beginPath();
    g.ellipse(w * 0.5, 14, 6, 12, 0, 0, Math.PI * 2);
    g.fill();

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  /** 散落地面高精手写羊皮信纸贴图（暖米羊皮纤维 + 清晰手写棕墨密文 + 绯红火漆印，杜绝远看灰绿无质感薄片） */
  function makeCurledLetterTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 384, h = 512;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;

    const rnd = paintParchmentBase(g, w, h, 9047);
    g.strokeStyle = 'rgba(156, 112, 48, 0.72)';
    g.lineWidth = 3.2;
    g.strokeRect(18, 18, w - 36, h - 36);
    g.strokeStyle = 'rgba(156, 112, 48, 0.42)';
    g.lineWidth = 1.6;
    g.strokeRect(27, 27, w - 54, h - 54);

    // 醒目朱砂首字装饰框与清晰暖棕手写密文
    g.fillStyle = '#8b2424';
    g.fillRect(42, 54, 34, 34);
    g.strokeStyle = '#d4a648';
    g.lineWidth = 1.8;
    g.strokeRect(42, 54, 34, 34);
    paintCalligraphyLines(g, 42, 64, w - 88, 14, 25, rnd, {
      ink: 'rgba(42, 26, 14, 0.84)',
      rubricIdx: 4,
      indentFirst: 44,
      indentRows: 2,
    });
    // 右下角微立体绯红火漆印
    const sg = g.createRadialGradient(w - 64, h - 68, 3, w - 62, h - 66, 20);
    sg.addColorStop(0, '#d62e3e');
    sg.addColorStop(0.75, '#961928');
    sg.addColorStop(1, '#5c0e18');
    g.fillStyle = sg;
    g.beginPath();
    g.arc(w - 62, h - 66, 19, 0, Math.PI * 2);
    g.fill();

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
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
  const emeraldLeatherPbr = makeEmeraldLeatherPbr();
  const safeCloneTex = (src, rx, ry) => {
    if (!src || typeof src.clone !== 'function') return src || null;
    const t = src.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  };

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2d1b,
      map: safeCloneTex(darkWoodMap, 2.2, 2.2),
      bumpMap: safeCloneTex(walnutBump, 2.2, 2.2),
      bumpScale: 0.024,
      roughnessMap: safeCloneTex(walnutRough, 2.2, 2.2),
      roughness: 0.54,
      metalness: 0.05,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x341e12,
      map: safeCloneTex(darkWoodMap, 2.0, 2.0),
      bumpMap: safeCloneTex(walnutBump, 2.0, 2.0),
      bumpScale: 0.024,
      roughnessMap: safeCloneTex(walnutRough, 2.0, 2.0),
      roughness: 0.56,
      metalness: 0.05,
    })),
    // 墨绿压花真皮桌面 PBR（带漫反射+压花凹凸+粗糙度通道，告别塑料圆盘桌面！）
    leatherBlotter: tracker.mat(new THREE.MeshStandardMaterial({
      color: emeraldLeatherPbr.map ? 0xffffff : 0x164032,
      ...(emeraldLeatherPbr.map ? { map: emeraldLeatherPbr.map } : {}),
      bumpMap: emeraldLeatherPbr.bumpMap || walnutBump,
      bumpScale: 0.016,
      roughnessMap: safeCloneTex(walnutRough, 3.0, 2.0),
      roughness: 0.58,
      metalness: 0.04,
    })),
    snowMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e0ea,
      bumpMap: worldTex && worldTex.bumps ? worldTex.bumps.marble : null,
      bumpScale: 0.022,
      roughnessMap: worldTex && worldTex.roughness ? worldTex.roughness.marble : null,
      roughness: 0.52,
      metalness: 0.04,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3be67,
      roughness: 0.24,
      metalness: 0.9,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc2a054,
      roughness: 0.30,
      metalness: 0.86,
      envMapIntensity: 1.2,
    })),
    orreryBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc8a556,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.20,
      roughness: 0.27,
      metalness: 0.86,
      envMapIntensity: 1.30,
    })),
    orreryBrightBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4c67c,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.24,
      roughness: 0.21,
      metalness: 0.90,
      envMapIntensity: 1.35,
    })),
    orreryGunmetal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x263246,
      emissive: new THREE.Color(0x162238),
      emissiveIntensity: 0.16,
      roughness: 0.32,
      metalness: 0.84,
      envMapIntensity: 1.24,
    })),
    orreryBluedSteel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x233148,
      emissive: new THREE.Color(0x162238),
      emissiveIntensity: 0.19,
      roughness: 0.27,
      metalness: 0.87,
      envMapIntensity: 1.30,
    })),
    orrerySteelCollar: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9aa9bc,
      emissive: new THREE.Color(0x203048),
      emissiveIntensity: 0.15,
      roughness: 0.24,
      metalness: 0.88,
      envMapIntensity: 1.28,
    })),
    orrerySun: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffe49c,
      emissive: new THREE.Color(0xf59e0b),
      emissiveIntensity: 0.56,
      roughness: 0.24,
      metalness: 0.18,
    })),
    orreryCage: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e293c,
      emissive: new THREE.Color(0x162238),
      emissiveIntensity: 0.15,
      roughness: 0.29,
      metalness: 0.85,
      envMapIntensity: 1.24,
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
      roughness: 0.46,
      side: THREE.DoubleSide,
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
  const tblApronGold = new THREE.Mesh(buildExtrudedPlanGeo(makeSalonShape(tblW * 0.5 - 0.052, tblD - 0.052), 0.014, 0.003), mats.antiqueBrass);
  tblApronGold.position.y = tblH - 0.156;
  const tblLowerShelf = new THREE.Mesh(buildExtrudedPlanGeo(makeSalonShape(tblW * 0.5 - 0.16, tblD - 0.16), 0.024, 0.006), mats.walnutDark);
  tblLowerShelf.position.y = 0.22;
  astralTable.add(tblTop, tblBlotter, tblApron, tblApronGold, tblLowerShelf);

  // 裙板前侧双假抽屉鎏金饰框与香槟金拉环
  const apronPullGeo = tracker.geo(new THREE.TorusGeometry(0.026, 0.006, 6, 12));
  const apronEscGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.032, 0.012));
  const apronFrameGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.062, 0.014));
  [-0.32, 0.32].forEach((dx) => {
    const df = new THREE.Mesh(apronFrameGeo, mats.antiqueBrass);
    df.position.set(dx, tblH - 0.106, tblD * 0.5 - 0.026);
    const de = new THREE.Mesh(apronEscGeo, mats.brass);
    de.position.set(dx, tblH - 0.106, tblD * 0.5 - 0.017);
    const dp = new THREE.Mesh(apronPullGeo, mats.brass);
    dp.position.set(dx, tblH - 0.116, tblD * 0.5 - 0.006);
    dp.rotation.x = 0.3;
    astralTable.add(df, de, dp);
  });

  const legScaleY = (tblH - 0.075) / 0.76;
  const sabotCupGeo = tracker.geo(new THREE.CylinderGeometry(0.030, 0.024, 0.065, 12));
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
    const sabot = new THREE.Mesh(sabotCupGeo, mats.antiqueBrass);
    sabot.position.set(lx, 0.032, lz);
    const c1 = new THREE.Mesh(brassCollarGeo, mats.brass);
    c1.position.set(lx, 0.068 * legScaleY, lz);
    const c2 = new THREE.Mesh(brassCollarGeo, mats.brass);
    c2.position.set(lx, 0.64 * legScaleY, lz);
    const footSh = H.createContactShadowDecal(tracker, { w: 0.15, d: 0.15, opacity: 0.44, y: 0.009, shape: 'oval', color: 0x0b0e18 });
    footSh.position.set(lx, 0.009, lz);
    astralTable.add(leg, sabot, c1, c2, footSh);
  });

  // 桌底接触阴影 + 底层搁板待阅典籍（leaning: 0 严禁斜书穿模）
  astralTable.add(H.createContactShadowDecal(tracker, { w: tblW + 0.36, d: tblD + 0.34, opacity: 0.46, y: 0.008 }));
  const underShelfBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: false,
    leaning: 0,
    scale: 0.56,
    seed: 14,
    withShadow: false,
  });
  underShelfBooks.position.set(-0.22, 0.236, 0.02);
  astralTable.add(underShelfBooks);

  // 1a. 桌面 200+ 部件级精密机械微缩浑天仪（深枪灰钢 #232D3F + 钢领 + 古黄铜 #C2A054 六角螺栓阶梯座、
  //     3 枚实时反向啮合倒角直齿轮 + 弧形蓝钢托臂 + 黄铜/蓝钢交替带刻度凸齿常平环与轴销 +
  //     暖金太阳球/120杆深金属测地线框笼/3层发丝行星轨与黄铜行星，零额外点光！）
  const miniArmGroup = new THREE.Group();
  miniArmGroup.name = 'study_tabletop_precision_orrery';
  miniArmGroup.position.set(-0.56, tblSurfaceY, -0.02);
  astralTable.add(miniArmGroup);
  miniArmGroup.add(H.createContactShadowDecal(tracker, { w: 0.36, d: 0.36, opacity: 0.40, y: 0.003 }));

  const buildMiniSpurGearGeo = (teeth, mod, thickness, webHoleCount, boreR) => {
    const rp = (mod * teeth) * 0.5;
    const ra = rp + mod * 0.82;
    const rf = Math.max(boreR + mod * 0.75, rp - mod * 1.02);
    const step = (Math.PI * 2) / teeth;
    const shape = new THREE.Shape();
    for (let i = 0; i < teeth; i++) {
      const base = i * step;
      const a0 = base - step * 0.35;
      const a1 = base - step * 0.165;
      const a2 = base + step * 0.165;
      const a3 = base + step * 0.35;
      const x0 = Math.cos(a0) * rf, y0 = Math.sin(a0) * rf;
      if (i === 0) shape.moveTo(x0, y0);
      else shape.lineTo(x0, y0);
      shape.lineTo(Math.cos(a1) * ra, Math.sin(a1) * ra);
      shape.lineTo(Math.cos(a2) * ra, Math.sin(a2) * ra);
      shape.lineTo(Math.cos(a3) * rf, Math.sin(a3) * rf);
    }
    shape.closePath();

    const addCwHole = (cx, cy, rad, segs = 14) => {
      const hole = new THREE.Path();
      for (let k = 0; k < segs; k++) {
        const ang = -(k / segs) * Math.PI * 2;
        const hx = cx + Math.cos(ang) * rad;
        const hy = cy + Math.sin(ang) * rad;
        if (k === 0) hole.moveTo(hx, hy);
        else hole.lineTo(hx, hy);
      }
      hole.closePath();
      shape.holes.push(hole);
    };

    if (boreR > 0.002) addCwHole(0, 0, boreR, 14);
    if (webHoleCount > 0) {
      const holeRingR = boreR + (rf - boreR) * 0.54;
      const maxRadial = Math.min(holeRingR - boreR - mod * 0.65, rf - holeRingR - mod * 0.72);
      const maxChord = holeRingR * Math.sin(Math.PI / webHoleCount) * 0.58;
      const holeR = Math.min(maxRadial, maxChord);
      if (holeR > 0.004) {
        for (let h = 0; h < webHoleCount; h++) {
          const ha = (h / webHoleCount) * Math.PI * 2 + Math.PI / webHoleCount;
          addCwHole(Math.cos(ha) * holeRingR, Math.sin(ha) * holeRingR, holeR, 12);
        }
      }
    }

    const bev = Math.min(mod * 0.14, thickness * 0.16);
    const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bev,
      bevelSize: bev,
      bevelSegments: 2,
      curveSegments: 10,
    }));
    geo.translate(0, 0, -thickness * 0.5);
    geo.rotateX(-Math.PI * 0.5);
    return geo;
  };

  const buildMiniGraduatedRing = (outerR, innerR, depth, bandMat, tickMat, tickCount, majorEvery = 4, segs = 44) => {
    const g = new THREE.Group();
    const shape = new THREE.Shape();
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const px = Math.cos(a) * outerR, py = Math.sin(a) * outerR;
      if (i === 0) shape.moveTo(px, py);
      else shape.lineTo(px, py);
    }
    shape.closePath();
    const hole = new THREE.Path();
    for (let i = 0; i < segs; i++) {
      const a = -(i / segs) * Math.PI * 2;
      const px = Math.cos(a) * innerR, py = Math.sin(a) * innerR;
      if (i === 0) hole.moveTo(px, py);
      else hole.lineTo(px, py);
    }
    hole.closePath();
    shape.holes.push(hole);

    const bw = outerR - innerR;
    const bev = Math.min(0.0014, bw * 0.12, depth * 0.18);
    const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: bev,
      bevelSize: bev,
      bevelSegments: 2,
      curveSegments: 12,
    }));
    geo.translate(0, 0, -depth * 0.5);
    g.add(new THREE.Mesh(geo, bandMat));

    const tickGeo = tracker.geo(new THREE.BoxGeometry(1, 1, 1));
    const tickInst = new THREE.InstancedMesh(tickGeo, tickMat, tickCount);
    const dm = new THREE.Object3D();
    for (let i = 0; i < tickCount; i++) {
      const a = (i / tickCount) * Math.PI * 2;
      const isMajor = (i % majorEvery) === 0;
      const lugLen = isMajor ? bw * 0.62 : bw * 0.36;
      const lugW = isMajor ? Math.max(0.0032, outerR * 0.026) : Math.max(0.0020, outerR * 0.015);
      const lugD = isMajor ? depth * 0.90 : depth * 0.66;
      const rMid = outerR + lugLen * 0.44;
      dm.position.set(Math.cos(a) * rMid, Math.sin(a) * rMid, 0);
      dm.rotation.set(0, 0, a);
      dm.scale.set(lugLen, lugW, lugD);
      dm.updateMatrix();
      tickInst.setMatrixAt(i, dm.matrix);
    }
    tickInst.instanceMatrix.needsUpdate = true;
    g.add(tickInst);
    return g;
  };

  const buildMiniGeodesicCage = (cageR, strutR, strutMat, nodeMat) => {
    const cg = new THREE.Group();
    const ico = new THREE.IcosahedronGeometry(cageR, 1);
    const pos = ico.attributes.position;
    const vertMap = new Map();
    const uniqueVerts = [];
    const edgeSet = new Set();
    const edges = [];

    const getV = (vx, vy, vz) => {
      const key = `${Math.round(vx * 100000)}_${Math.round(vy * 100000)}_${Math.round(vz * 100000)}`;
      let idx = vertMap.get(key);
      if (idx === undefined) {
        idx = uniqueVerts.length;
        vertMap.set(key, idx);
        uniqueVerts.push(new THREE.Vector3(vx, vy, vz));
      }
      return idx;
    };
    const addE = (a, b) => {
      const lo = a < b ? a : b;
      const hi = a < b ? b : a;
      const ek = `${lo}_${hi}`;
      if (!edgeSet.has(ek)) {
        edgeSet.add(ek);
        edges.push([lo, hi]);
      }
    };
    for (let i = 0; i < pos.count; i += 3) {
      const i0 = getV(pos.getX(i), pos.getY(i), pos.getZ(i));
      const i1 = getV(pos.getX(i + 1), pos.getY(i + 1), pos.getZ(i + 1));
      const i2 = getV(pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2));
      addE(i0, i1); addE(i1, i2); addE(i2, i0);
    }
    ico.dispose();

    const strutGeo = tracker.geo(new THREE.CylinderGeometry(strutR, strutR, 1.0, 5));
    const strutInst = new THREE.InstancedMesh(strutGeo, strutMat, edges.length);
    const upV = new THREE.Vector3(0, 1, 0);
    const midV = new THREE.Vector3();
    const dirV = new THREE.Vector3();
    const dm = new THREE.Object3D();
    for (let e = 0; e < edges.length; e++) {
      const va = uniqueVerts[edges[e][0]];
      const vb = uniqueVerts[edges[e][1]];
      midV.addVectors(va, vb).multiplyScalar(0.5);
      dirV.subVectors(vb, va);
      const len = dirV.length();
      if (len < 1e-5) continue;
      dirV.multiplyScalar(1.0 / len);
      dm.position.copy(midV);
      dm.quaternion.setFromUnitVectors(upV, dirV);
      dm.scale.set(1, len, 1);
      dm.updateMatrix();
      strutInst.setMatrixAt(e, dm.matrix);
    }
    strutInst.instanceMatrix.needsUpdate = true;

    const nodeGeo = tracker.geo(new THREE.SphereGeometry(strutR * 1.5, 6, 5));
    const nodeInst = new THREE.InstancedMesh(nodeGeo, nodeMat, uniqueVerts.length);
    for (let v = 0; v < uniqueVerts.length; v++) {
      dm.position.copy(uniqueVerts[v]);
      dm.rotation.set(0, 0, 0);
      dm.scale.setScalar(1);
      dm.updateMatrix();
      nodeInst.setMatrixAt(v, dm.matrix);
    }
    nodeInst.instanceMatrix.needsUpdate = true;
    cg.add(strutInst, nodeInst);
    return cg;
  };

  // 三阶精密底座：深枪灰钢基座(#232D3F) + 拉丝钢过渡领 + 拉丝古黄铜齿轮台面(#C2A054) + 12 枚微型六角螺栓
  const miniGunmetalBase = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.156, 0.166, 0.030, 36)),
    mats.orreryGunmetal
  );
  miniGunmetalBase.position.y = 0.015;
  const miniSteelCollar = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.136, 0.144, 0.024, 36)),
    mats.orrerySteelCollar
  );
  miniSteelCollar.position.y = 0.042;
  const miniBrassDeck = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.120, 0.128, 0.026, 36)),
    mats.orreryBrass
  );
  miniBrassDeck.position.y = 0.067;
  const miniDeckBead = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.121, 0.004, 8, 36)), mats.orreryBrightBrass);
  miniDeckBead.rotation.x = Math.PI * 0.5;
  miniDeckBead.position.y = 0.080;
  const miniCenterCol = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.018, 0.026, 0.115, 18)),
    mats.orreryGunmetal
  );
  miniCenterCol.position.y = 0.136;
  miniArmGroup.add(miniGunmetalBase, miniSteelCollar, miniBrassDeck, miniDeckBead, miniCenterCol);

  const miniBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.008, 6));
  const miniBoltInst = new THREE.InstancedMesh(miniBoltGeo, mats.orreryBrightBrass, 12);
  const miniDm = new THREE.Object3D();
  for (let b = 0; b < 12; b++) {
    const a = (b / 12) * Math.PI * 2 + 0.15;
    miniDm.position.set(Math.cos(a) * 0.148, 0.034, Math.sin(a) * 0.148);
    miniDm.rotation.set(0, a, 0);
    miniDm.scale.setScalar(1);
    miniDm.updateMatrix();
    miniBoltInst.setMatrixAt(b, miniDm.matrix);
  }
  miniBoltInst.instanceMatrix.needsUpdate = true;
  miniArmGroup.add(miniBoltInst);

  // 桌面 3 枚精确啮合倒角直齿轮（模数 m=0.0076，齿数 20 / 12 / 10 + 钢轴螺帽）
  const mMod = 0.0076;
  const mGearY = 0.091;
  const mZ0 = 20, mZ1 = 12, mZ2 = 10;
  const mD01 = (mMod * (mZ0 + mZ1)) * 0.5;
  const mD02 = (mMod * (mZ0 + mZ2)) * 0.5;
  const mA1 = -2.24, mA2 = -0.52;
  const mPh1 = mA1 + Math.PI + (mZ0 * mA1 - Math.PI) / mZ1;
  const mPh2 = mA2 + Math.PI + (mZ0 * mA2 - Math.PI) / mZ2;

  const miniGear0 = new THREE.Mesh(buildMiniSpurGearGeo(mZ0, mMod, 0.014, 6, 0.022), mats.orreryBrass);
  miniGear0.position.set(0, mGearY, 0);
  const miniGear1 = new THREE.Mesh(buildMiniSpurGearGeo(mZ1, mMod, 0.013, 4, 0.010), mats.orreryBrightBrass);
  miniGear1.position.set(Math.cos(mA1) * mD01, mGearY, -Math.sin(mA1) * mD01);
  miniGear1.rotation.y = mPh1;
  const miniGear2 = new THREE.Mesh(buildMiniSpurGearGeo(mZ2, mMod, 0.013, 4, 0.009), mats.orreryBrightBrass);
  miniGear2.position.set(Math.cos(mA2) * mD02, mGearY, -Math.sin(mA2) * mD02);
  miniGear2.rotation.y = mPh2;
  const miniPinion = new THREE.Mesh(buildMiniSpurGearGeo(10, 0.0052, 0.010, 0, 0.012), mats.orrerySteelCollar);
  miniPinion.position.set(0, mGearY + 0.017, 0);
  miniArmGroup.add(miniGear0, miniGear1, miniGear2, miniPinion);

  [
    { x: miniGear1.position.x, z: miniGear1.position.z },
    { x: miniGear2.position.x, z: miniGear2.position.z },
  ].forEach((gp) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.016, 0.068, 12)), mats.orreryGunmetal);
    post.position.set(gp.x, 0.056, gp.z);
    const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.010, 6)), mats.orrerySteelCollar);
    cap.position.set(gp.x, mGearY + 0.014, gp.z);
    miniArmGroup.add(post, cap);
  });

  const miniOrreryGears = [
    { mesh: miniGear0, ratio: 1.0, phase0: 0.0 },
    { mesh: miniGear1, ratio: -(mZ0 / mZ1), phase0: mPh1 },
    { mesh: miniGear2, ratio: -(mZ0 / mZ2), phase0: mPh2 },
    { mesh: miniPinion, ratio: 1.5, phase0: 0.0 },
  ];

  // 弧形深蓝钢托臂（前/后对称弧形托臂 + 抱箍节点）
  const miniCenterY = 0.345;
  [Math.PI * 0.48, -Math.PI * 0.52].forEach((ang) => {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const cCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.110, 0.080, sa * 0.110),
      new THREE.Vector3(ca * 0.165, 0.084, sa * 0.165),
      new THREE.Vector3(ca * 0.194, 0.215, sa * 0.194),
      new THREE.Vector3(ca * 0.180, miniCenterY, sa * 0.180),
      new THREE.Vector3(ca * 0.132, miniCenterY + 0.125, sa * 0.132),
      new THREE.Vector3(ca * 0.042, miniCenterY + 0.174, sa * 0.042),
    ]);
    const cTube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cCurve, 22, 0.0082, 10, false)), mats.orreryBluedSteel);
    const clamp = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.013, 10, 8)), mats.orreryBrightBrass);
    clamp.position.set(ca * 0.180, miniCenterY, sa * 0.180);
    miniArmGroup.add(cTube, clamp);
  });

  // 垂直极轴与黄铜顶冠
  const miniPolarRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0038, 0.0038, 0.37, 10)), mats.orreryBrightBrass);
  miniPolarRod.position.y = miniCenterY + 0.008;
  const miniFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.009, 0.032, 10)), mats.orreryBrightBrass);
  miniFinial.position.y = miniCenterY + 0.198;
  miniArmGroup.add(miniPolarRod, miniFinial);

  // 4 层黄铜/蓝钢交替精密带刻度凸齿常平环 + 环间连接轴销
  const miniHorizonRing = buildMiniGraduatedRing(0.172, 0.154, 0.010, mats.orreryBrass, mats.orreryBrightBrass, 36, 4, 48);
  miniHorizonRing.rotation.x = Math.PI * 0.5;
  miniHorizonRing.position.y = miniCenterY;
  miniArmGroup.add(miniHorizonRing);

  const miniOuterSpin = new THREE.Group();
  miniOuterSpin.position.y = miniCenterY;
  miniArmGroup.add(miniOuterSpin);
  const miniRing1 = buildMiniGraduatedRing(0.150, 0.134, 0.009, mats.orreryBluedSteel, mats.orrerySteelCollar, 32, 4, 44);
  miniOuterSpin.add(miniRing1);

  const miniPinGeo = tracker.geo(new THREE.CylinderGeometry(0.0034, 0.0034, 0.026, 8));
  [-0.130, 0.130].forEach((px) => {
    const pin = new THREE.Mesh(miniPinGeo, mats.orreryBrightBrass);
    pin.rotation.z = Math.PI * 0.5;
    pin.position.set(px, 0, 0);
    miniOuterSpin.add(pin);
  });

  const miniMidSpin = new THREE.Group();
  miniMidSpin.rotation.z = 0.42;
  miniOuterSpin.add(miniMidSpin);
  const miniRing2 = buildMiniGraduatedRing(0.126, 0.111, 0.008, mats.orreryBrass, mats.orreryBrightBrass, 28, 4, 40);
  miniRing2.rotation.x = Math.PI * 0.5;
  miniMidSpin.add(miniRing2);
  [-0.106, 0.106].forEach((py) => {
    const pin = new THREE.Mesh(miniPinGeo, mats.orrerySteelCollar);
    pin.position.set(0, py, 0);
    miniMidSpin.add(pin);
  });

  const miniInnerSpin = new THREE.Group();
  miniInnerSpin.rotation.x = 0.55;
  miniMidSpin.add(miniInnerSpin);
  const miniRing3 = buildMiniGraduatedRing(0.100, 0.088, 0.0065, mats.orreryBluedSteel, mats.orrerySteelCollar, 24, 4, 36);
  miniInnerSpin.add(miniRing3);

  // 暖金太阳核 + 120 杆深金属测地线框笼 + 3 条发丝级倾斜行星轨与微型黄铜行星 + 贴身暖金掠射补光
  const miniCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 22, 16)), mats.orrerySun);
  miniCore.position.y = miniCenterY;
  const miniCage = buildMiniGeodesicCage(0.045, 0.0012, mats.orreryCage, mats.orreryGunmetal);
  miniCage.position.y = miniCenterY;
  miniArmGroup.add(miniCore, miniCage);
  if (!isSoftware) {
    const miniOrreryFill = new THREE.PointLight(0xffe0a4, 0.92, 2.4, 2.0);
    miniOrreryFill.position.set(0.24, 0.38, 0.42);
    miniArmGroup.add(miniOrreryFill);
  }

  const miniPlanets = [];
  [
    { r: 0.060, pR: 0.0068, rx: 0.28, rz: -0.24, spd: 1.15 },
    { r: 0.074, pR: 0.0085, rx: -0.35, rz: 0.30, spd: 0.78 },
    { r: 0.086, pR: 0.0062, rx: 0.44, rz: 0.16, spd: 0.54 },
  ].forEach((ps, idx) => {
    const tilt = new THREE.Group();
    tilt.position.y = miniCenterY;
    tilt.rotation.set(ps.rx, idx * 1.1, ps.rz);
    miniArmGroup.add(tilt);
    const rail = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(ps.r, 0.0011, 6, 40)),
      idx % 2 === 0 ? mats.orrerySteelCollar : mats.orreryBrightBrass
    );
    rail.rotation.x = Math.PI * 0.5;
    tilt.add(rail);
    const orb = new THREE.Group();
    const pl = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(ps.pR, 12, 10)), idx === 1 ? mats.orreryBrightBrass : mats.orreryBrass);
    pl.position.set(ps.r, 0, 0);
    orb.add(pl);
    tilt.add(orb);
    miniPlanets.push({ group: orb, spd: ps.spd });
  });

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

  // 墨水瓶（Lathe 切晶瓶身 + 铜口）与真羽翎雪白鹅毛笔（TubeGeometry 弯笔杆 + 镀金笔尖 + ShapeGeometry 弧形羽片）
  const inkStand = new THREE.Group();
  inkStand.position.set(-0.22, 0.004, -0.22);
  const deskInkGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.034, 0.0),
    new THREE.Vector2(0.038, 0.016),
    new THREE.Vector2(0.035, 0.044),
    new THREE.Vector2(0.018, 0.058),
    new THREE.Vector2(0.022, 0.070),
    new THREE.Vector2(0.015, 0.074),
  ], 10));
  const deskInk = new THREE.Mesh(deskInkGeo, mats.sapphireGlass);
  const deskInkCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.02, 0.0045, 6, 12)), mats.brass);
  deskInkCollar.rotation.x = Math.PI * 0.5;
  deskInkCollar.position.y = 0.068;

  const astralQuillGroup = new THREE.Group();
  astralQuillGroup.position.set(0.0, 0.064, 0.0);
  astralQuillGroup.rotation.set(0.10, 0.28, -0.32);
  const aqSpineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.016, 0),
    new THREE.Vector3(0.006, 0.085, 0),
    new THREE.Vector3(0.032, 0.195, 0.008),
    new THREE.Vector3(0.082, 0.305, 0.016),
  ]);
  const aqShaft = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(aqSpineCurve, 14, 0.0048, 6, false)), mats.quillFeather);
  const aqNib = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.0075, 0.036, 6)), mats.brass);
  aqNib.rotation.x = Math.PI;
  aqNib.position.y = -0.026;
  const aqVaneShape = new THREE.Shape();
  aqVaneShape.moveTo(0.008, 0.082);
  aqVaneShape.quadraticCurveTo(-0.042, 0.155, -0.016, 0.238);
  aqVaneShape.quadraticCurveTo(0.030, 0.312, 0.088, 0.326);
  aqVaneShape.quadraticCurveTo(0.098, 0.252, 0.064, 0.184);
  aqVaneShape.lineTo(0.046, 0.176);
  aqVaneShape.lineTo(0.058, 0.154);
  aqVaneShape.quadraticCurveTo(0.034, 0.106, 0.008, 0.082);
  aqVaneShape.closePath();
  const aqVane = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(aqVaneShape, 12)), mats.quillFeather);
  astralQuillGroup.add(aqShaft, aqNib, aqVane);
  inkStand.add(deskInk, deskInkCollar, astralQuillGroup);
  scrollGroup.add(inkStand);

  // 1c. 桌面右侧精装参考典籍摞（平叠稳固零悬停，openBook: false 避免翻开书双倍超宽悬空在窄书顶）
  const astralBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: false,
    bookmark: false,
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
  // 读经台底座 3 支雕花卷爪木支脚 + 黄铜脚套
  const tripodScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, 0.20, 0),
    new THREE.Vector3(0.18, 0.13, 0),
    new THREE.Vector3(0.27, 0.045, 0),
    new THREE.Vector3(0.30, 0.016, 0),
  ]);
  const tripodScrollGeo = tracker.geo(new THREE.TubeGeometry(tripodScrollCurve, 12, 0.022, 8, false));
  const tripodPawGeo = tracker.geo(new THREE.SphereGeometry(0.026, 8, 6));
  for (let ti = 0; ti < 3; ti++) {
    const ta = (ti / 3) * Math.PI * 2 + 0.35;
    const legWrap = new THREE.Group();
    legWrap.rotation.y = ta;
    const legScroll = new THREE.Mesh(tripodScrollGeo, mats.walnutDark);
    const paw = new THREE.Mesh(tripodPawGeo, mats.antiqueBrass);
    paw.scale.set(1.25, 0.65, 1.0);
    paw.position.set(0.305, 0.017, 0);
    legWrap.add(legScroll, paw);
    readingNook.add(legWrap);
  }
  readingNook.add(lectRing);

  const lectBoard = new THREE.Group();
  lectBoard.position.set(0, 1.08, 0.02);
  lectBoard.rotation.set(0.32, 0.18, 0);
  readingNook.add(lectBoard);

  const boardSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.045, 0.54)), mats.walnut);
  const boardGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.018, 0.56)), mats.antiqueBrass);
  boardGoldTrim.position.y = -0.016;
  const boardLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.055, 0.036)), mats.brass);
  boardLip.position.set(0, 0.036, 0.255);
  lectBoard.add(boardSlab, boardGoldTrim, boardLip);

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

  // 2b. 左下小阅书台旁物理零穿模零悬空书堆（每层严密从大到小平叠，三角几何精准计算斜倚书零穿透，翻开书平放于宽大底册上！）
  const pileCoverCols = [0x1c3a6e, 0x62202a, 0x204432, 0x4b2f1c, 0x3a2858, 0x5c4226];
  const pilePageMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6d7b8, roughness: 0.86 }));
  const buildGroundedFolio = (w, h, d, colHex) => {
    const fg = new THREE.Group();
    const coverMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: colHex,
      bumpMap: worldTex && worldTex.bumps ? worldTex.bumps.tapestry : null,
      bumpScale: 0.006,
      roughness: 0.66,
      metalness: 0.05,
    }));
    const bt = Math.min(0.011, h * 0.18);
    const bot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, bt, d)), coverMat);
    bot.position.y = bt * 0.5;
    const top = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, bt, d)), coverMat);
    top.position.y = h - bt * 0.5;
    const pages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.022, h - bt * 1.9, d - 0.024)), pilePageMat);
    pages.position.set(0.005, h * 0.5, 0);
    const spine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(h * 0.5, h * 0.5, d, 10)), coverMat);
    spine.rotation.x = Math.PI * 0.5;
    spine.position.set(-w * 0.5, h * 0.5, 0);
    fg.add(bot, top, pages, spine);
    [-d * 0.3, 0, d * 0.3].forEach((sz) => {
      const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(h * 0.506, 0.0036, 6, 12, Math.PI)), mats.antiqueBrass);
      band.rotation.z = Math.PI * 0.5;
      band.position.set(-w * 0.5, h * 0.5, sz);
      fg.add(band);
    });
    return fg;
  };

  const buildGroundedBookPile = ({ count, hasLeaner = false, hasOpenTop = false, seed = 1, baseW = 0.40, baseD = 0.32 } = {}) => {
    const pg = new THREE.Group();
    let accY = 0;
    let curW = baseW;
    let curD = baseD;
    for (let i = 0; i < count; i++) {
      const shrink = 1.0 - (i / Math.max(3, count)) * (hasOpenTop ? 0.08 : 0.18);
      const w = baseW * shrink;
      const d = baseD * shrink;
      const bh = 0.056 + ((i + seed) % 3) * 0.008;
      const bk = buildGroundedFolio(w, bh, d, pileCoverCols[(i * 2 + seed) % pileCoverCols.length]);
      const maxShift = Math.min(0.014, (curW - w) * 0.35);
      bk.position.set(Math.sin(i * 1.7 + seed) * maxShift, accY, Math.cos(i * 1.3 + seed) * maxShift);
      bk.rotation.y = Math.sin(i * 1.9 + seed) * 0.10;
      pg.add(bk);
      accY += bh;
      curW = w;
      curD = d;
    }

    // 严格三角几何防穿模斜倚书：精准补偿圆脊半径使最低顶点恒落在 y=+0.005m，并向外挪出 3cm 稳固贴靠消除侧缘微穿插！
    if (hasLeaner) {
      const lw = 0.28;
      const lh = 0.048;
      const ld = 0.34;
      const tilt = 1.13; // 与地面夹角 ~64.7°，稳固斜靠且零侧缘穿插
      const leaner = buildGroundedFolio(lw, lh, ld, pileCoverCols[(seed + 4) % pileCoverCols.length]);
      const halfSpanX = lw * 0.5 * Math.cos(tilt) + lh * 0.5 * Math.sin(tilt);
      // 圆脊位于 (-lw/2, lh/2)，旋转后最低点在 -lw/2*sin(tilt) + lh/2*cos(tilt) - (lh/2 + 0.006)
      const centerY = lw * 0.5 * Math.sin(tilt) - lh * 0.5 * Math.cos(tilt) + lh * 0.5 + 0.009;
      // 主书摞左外缘含圆脊与铜饰约至 -baseW * 0.5 - 0.036，向外微挪 3cm 令斜靠单书与书摞侧缘零穿插且稳固贴靠
      const centerX = -(baseW * 0.5 + halfSpanX + 0.050);
      leaner.position.set(centerX, centerY, 0.0);
      leaner.rotation.z = tilt;
      pg.add(leaner);
    }

    // 若顶部平放翻开书：要求展宽严格 <= 顶书支撑宽度且零间隙平贴于 accY，绝不违背重力悬停！
    if (hasOpenTop) {
      const og = new THREE.Group();
      og.position.set(0, accY, 0);
      const coverW = Math.min(0.21, curW * 0.47);
      const coverD = Math.min(0.27, curD * 0.88);
      [-1, 1].forEach((side) => {
        const cb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(coverW, 0.011, coverD)), mats.folioCover);
        cb.position.set(side * (coverW * 0.5 + 0.004), 0.006, 0);
        const pb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(coverW - 0.014, 0.018, coverD - 0.018)), pilePageMat);
        pb.position.set(side * (coverW * 0.5 + 0.002), 0.019, 0);
        og.add(cb, pb);
      });
      const spGeo = tracker.geo(new THREE.PlaneGeometry(coverW * 1.92, coverD * 0.90, 16, 4));
      spGeo.rotateX(-Math.PI * 0.5);
      const sp = spGeo.attributes.position;
      for (let i = 0; i < sp.count; i++) {
        const t = Math.abs(sp.getX(i)) / (coverW * 0.96);
        sp.setY(i, 0.029 + Math.sin(t * Math.PI) * 0.016);
      }
      sp.needsUpdate = true;
      spGeo.computeVertexNormals();
      og.add(new THREE.Mesh(spGeo, mats.folioSpread));
      const rib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.003, coverD * 0.78)), mats.crimsonRibbon);
      rib.position.set(0.012, 0.044, 0.04);
      rib.rotation.y = 0.14;
      og.add(rib);
      pg.add(og);
    }

    const shW = baseW + (hasLeaner ? 0.46 : 0.24);
    const shD = baseD + 0.24;
    const sh = H.createContactShadowDecal(tracker, { w: shW, d: shD, opacity: 0.48, y: 0.007, shape: 'oval', color: 0x0b0e18 });
    sh.position.x = hasLeaner ? -0.10 : 0;
    pg.add(sh);
    return pg;
  };

  // 重排左下角小阅书台旁三堆典籍（与读经台底座 r=0.28 及彼此严格拉开净空，零穿模零悬停！）
  const leftPile = buildGroundedBookPile({ count: 6, hasLeaner: true, hasOpenTop: false, seed: 31, baseW: 0.42, baseD: 0.34 });
  leftPile.position.set(-0.78, 0, 0.06);
  leftPile.rotation.y = 0.26;
  const rightPile = buildGroundedBookPile({ count: 4, hasLeaner: false, hasOpenTop: true, seed: 47, baseW: 0.48, baseD: 0.36 });
  rightPile.position.set(0.74, 0, 0.14);
  rightPile.rotation.y = -0.32;
  const frontPile = buildGroundedBookPile({ count: 3, hasLeaner: false, hasOpenTop: false, seed: 53, baseW: 0.38, baseD: 0.30 });
  frontPile.position.set(-0.18, 0, 0.62);
  frontPile.rotation.y = 0.16;
  readingNook.add(leftPile, rightPile, frontPile);

  // 东翼待归档精装书山（移至 x=7.18, z=2.88 让出右侧阅读落地灯，leaning: 0 零穿模）
  const eastBookMountain = H.createDetailedBookstack(tracker, {
    count: 5,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.94,
    seed: 67,
    withShadow: true,
  });
  eastBookMountain.position.set(7.18, 0, 2.88);
  eastBookMountain.rotation.y = -0.35;
  group.add(eastBookMountain);
  updaters.push((dt, elapsed) => eastBookMountain.update(elapsed));

  // ===========================================================================
  // 3. R5 英雄级核心细致物品景 ③：
  //    壁炉旁「贵族晚茶矮几与旧诗集休憩角」（x = -10.85, z = 2.25，移入西侧拱跨净空彻底避开前景柱帘）
  //    搭配 H.createTeaServiceSet 暖光雪瓷茶具 + 丝绒脚凳 + 旧诗集
  // ===========================================================================
  const teaLounge = new THREE.Group();
  teaLounge.name = 'study_hero_hearth_tea_lounge';
  teaLounge.position.set(-10.85, 0, 2.25);
  group.add(teaLounge);

  const lowH = 0.68;
  const lowSurfaceY = lowH + 0.002;
  const lowTop = new THREE.Mesh(buildExtrudedPlanGeo(makeSalonShape(0.76, 0.86), 0.038, 0.012), mats.walnut);
  lowTop.position.y = lowH - 0.012;
  lowTop.castShadow = true;
  lowTop.receiveShadow = true;
  const lowInlay = new THREE.Mesh(buildExtrudedPlanGeo(makeSalonShape(0.69, 0.78), 0.01, 0.004), mats.snowMarble);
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
  teaLounge.add(H.createContactShadowDecal(tracker, { w: 1.70, d: 1.14, opacity: 0.46, y: 0.008 }));

  // 贵族雪瓷银金边下午茶具组（按 0.98 真实比例饱满呈现三层甜点架、天鹅嘴茶壶与热茶白汽）
  const hearthTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.98,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  hearthTeaSet.position.set(-0.20, lowSurfaceY, 0.02);
  teaLounge.add(hearthTeaSet);

  // 茶几一侧的北境旧诗集（平叠稳固零悬停，与饱满茶具组留出清爽净距）
  const poetryBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: false,
    leaning: 0,
    scale: 0.56,
    seed: 79,
    withShadow: true,
  });
  poetryBooks.position.set(0.45, lowSurfaceY, 0.06);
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

  // 4a. 东翼落地雕花胡桃木画架 + 北境雪原风物油画（置于 8.76, -2.02 既离开天球仪铜毯缘 x=8.45 又与右烛台留足 >0.14m 净空！）
  const alpineEasel = new THREE.Group();
  alpineEasel.name = 'study_east_alpine_easel';
  alpineEasel.position.set(8.76, 0, -2.02);
  alpineEasel.rotation.y = -0.36;
  alpineEasel.add(H.createContactShadowDecal(tracker, { w: 1.48, d: 1.32, opacity: 0.44, y: 0.008 }));

  const easelTilt = new THREE.Group();
  easelTilt.rotation.x = -0.11;
  [-0.38, 0.38].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 2.42, 0.060)), mats.walnut);
    leg.position.set(lx * 0.72, 1.21, 0);
    leg.rotation.z = lx > 0 ? 0.135 : -0.135;
    const brassFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.032, 0.07, 10)), mats.antiqueBrass);
    brassFoot.position.set(lx * 1.15, 0.035, 0);
    easelTilt.add(leg, brassFoot);
  });
  // 中央雕花竖桅（承托画幅顶夹与铜饰尖顶）
  const eMast = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.058, 2.18, 0.052)), mats.walnutDark);
  eMast.position.set(0, 1.44, -0.01);
  const eLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.30, 0.068, 0.165)), mats.walnut);
  eLedge.position.set(0, 0.90, 0.075);
  const eLedgeLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.30, 0.036, 0.024)), mats.antiqueBrass);
  eLedgeLip.position.set(0, 0.945, 0.148);
  // 画框下托双黄铜调节翼螺钉
  [-0.32, 0.32].forEach((sx) => {
    const screw = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.055, 8)), mats.brass);
    screw.rotation.x = Math.PI * 0.5;
    screw.position.set(sx, 0.90, 0.165);
    easelTilt.add(screw);
  });
  // 画架木托盘上的小调色盘与画笔
  const paletteGeo = tracker.geo(new THREE.CylinderGeometry(0.095, 0.095, 0.012, 16));
  const palette = new THREE.Mesh(paletteGeo, mats.walnutDark);
  palette.scale.set(1.25, 1.0, 0.78);
  palette.position.set(0.42, 0.942, 0.09);
  const brush = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.009, 0.24, 6)), mats.brass);
  brush.rotation.z = Math.PI * 0.5;
  brush.rotation.y = 0.22;
  brush.position.set(-0.36, 0.944, 0.10);
  const eBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.055, 0.052)), mats.walnutDark);
  eBar.position.set(0, 0.38, 0);
  // 顶部黄铜压框夹 + 车花铜顶珠（位于 y=2.57 完整露出于画框顶 y=2.45 之上，彻底消除顶珠埋入画框！）
  const eTopClamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.052, 0.11)), mats.antiqueBrass);
  eTopClamp.position.set(0, 2.47, 0.035);
  const eFinial = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.042, 0.01),
      new THREE.Vector2(0.026, 0.04),
      new THREE.Vector2(0.046, 0.085),
      new THREE.Vector2(0.022, 0.13),
      new THREE.Vector2(0.002, 0.165),
    ], 12)),
    mats.brass
  );
  eFinial.position.set(0, 2.50, 0.0);
  easelTilt.add(eMast, eLedge, eLedgeLip, palette, brush, eBar, eTopClamp, eFinial);

  // 延长后撑腿顶铰接前架汇交背点 (0, 2.34, -0.275) 并配黄铜折页铰链销，底部稳踏地面 y=0.012
  const eBackLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.054, 2.42, 0.056)), mats.walnut);
  eBackLeg.position.set(0, 1.175, -0.615);
  eBackLeg.rotation.x = 0.285;
  const eTopHinge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.088, 0.078, 0.078)), mats.antiqueBrass);
  eTopHinge.position.set(0, 2.34, -0.275);
  alpineEasel.add(eBackLeg, eTopHinge);

  const easelArt = H.createOrnateFramePainting(tracker, {
    width: 1.18,
    height: 1.42,
    frameWidth: 0.1,
    subject: 'alpine',
    seed: 12,
    frameColor: 0xe3be67,
    withLightBar: false,
    withPointLight: false,
  });
  // 微提右侧画架油画画布明度，令北境雪原景致通透鲜活
  easelArt.traverse((obj) => {
    if (obj && obj.isMesh && obj.material && obj.material.isMeshStandardMaterial && obj.material.map) {
      obj.material.emissiveMap = obj.material.map;
      obj.material.emissive = new THREE.Color(0xdce8f8);
      obj.material.emissiveIntensity = 0.18;
      obj.material.roughness = 0.46;
      obj.material.needsUpdate = true;
    }
  });
  easelArt.position.set(0, 1.66, 0.06);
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
  // 5. R5 不对称双制式室内落地灯（零 PointLight 严格守住全场景总 PointLight <= 7！）
  //    - 左灯 (-7.10, 2.82)：经典高雅琥珀蒂芙尼伞罩直杆落地灯，与壁炉小茶几拉出 >1.2m 呼吸净空！
  //    - 右灯 (+8.15, 2.42)：略矮的复古鹅颈弯臂莲花彩璃阅读落地灯，彻底打破呆板镜像复制！
  // ===========================================================================
  const tiffanyShadeTex = makeTiffanyShadeTex();
  // 左经典蒂芙尼直杆落地灯加高 +0.25m（总高 ~2.04m 挺拔高于 1.65m 主角！）
  const tiffanyBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.23, 0.032),
    new THREE.Vector2(0.18, 0.068),
    new THREE.Vector2(0.11, 0.12),
    new THREE.Vector2(0.048, 0.19),
    new THREE.Vector2(0.062, 0.24),
    new THREE.Vector2(0.036, 0.30),
    new THREE.Vector2(0.026, 1.12),
    new THREE.Vector2(0.05, 1.18),
    new THREE.Vector2(0.024, 1.24),
    new THREE.Vector2(0.022, 1.63),
    new THREE.Vector2(0.056, 1.69),
    new THREE.Vector2(0.034, 1.73),
  ], 24));
  const tiffanyDomeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.30, 0.0),
    new THREE.Vector2(0.285, 0.07),
    new THREE.Vector2(0.245, 0.16),
    new THREE.Vector2(0.175, 0.24),
    new THREE.Vector2(0.088, 0.29),
    new THREE.Vector2(0.028, 0.305),
  ], 24));
  const tiffanyCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.052, 0.0),
    new THREE.Vector2(0.035, 0.03),
    new THREE.Vector2(0.014, 0.09),
    new THREE.Vector2(0.002, 0.11),
  ], 12));
  // 右鹅颈弯臂莲花落地灯加高 +0.48m（总高 ~2.04m，彻底告别低于角色身高的矮柱！）
  const gooseneckBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.21, 0.045),
    new THREE.Vector2(0.14, 0.10),
    new THREE.Vector2(0.052, 0.18),
    new THREE.Vector2(0.026, 1.66),
    new THREE.Vector2(0.042, 1.72),
    new THREE.Vector2(0.022, 1.76),
  ], 22));
  const gooseneckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.74, 0),
    new THREE.Vector3(-0.04, 1.96, 0.02),
    new THREE.Vector3(-0.18, 2.04, 0.04),
    new THREE.Vector3(-0.30, 1.94, 0.05),
    new THREE.Vector3(-0.32, 1.86, 0.05),
  ]);
  const gooseneckArmGeo = tracker.geo(new THREE.TubeGeometry(gooseneckCurve, 18, 0.016, 8, false));
  const lotusShadeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.21, 0.06),
    new THREE.Vector2(0.16, 0.15),
    new THREE.Vector2(0.09, 0.22),
    new THREE.Vector2(0.032, 0.25),
  ], 24));

  const tiffanyLampSpecs = [
    { x: -7.10, z: 2.82, style: 'classic', color: 0xffc470, phase: 0.3 },
    { x:  8.15, z: 2.42, style: 'gooseneck', color: 0xffd088, phase: 2.1 },
  ];
  const tiffanyLamps = [];
  for (let i = 0; i < tiffanyLampSpecs.length; i++) {
    const ls = tiffanyLampSpecs[i];
    const lg = new THREE.Group();
    lg.name = `study_tiffany_floor_lamp_${i}`;
    lg.position.set(ls.x, 0, ls.z);

    const isGoose = ls.style === 'gooseneck';
    const shadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: isGoose ? 0xf5d698 : 0xf4c26b,
      map: tiffanyShadeTex,
      emissiveMap: tiffanyShadeTex,
      emissive: new THREE.Color(isGoose ? 0xdca048 : 0xe08e2c),
      emissiveIntensity: 0.42,
      roughness: 0.38,
      metalness: 0.05,
      clearcoat: 0.48,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    }));

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: ls.color,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);

    // 地面柔温暖光池 decal（替代 PointLight，温柔提亮脚下木地板且绝不产生额外点光源或过曝）
    const floorPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: ls.color,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const floorPool = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.1, 2.1)), floorPoolMat);
    floorPool.rotation.x = -Math.PI * 0.5;
    floorPool.position.set(isGoose ? -0.24 : 0, 0.009, 0.04);
    lg.add(floorPool);

    if (isGoose) {
      const stand = new THREE.Mesh(gooseneckBaseGeo, mats.antiqueBrass);
      stand.castShadow = true;
      const marbleCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.20, 0.04, 22)), mats.snowMarble);
      marbleCollar.position.y = 0.06;
      const arm = new THREE.Mesh(gooseneckArmGeo, mats.brass);
      const shade = new THREE.Mesh(lotusShadeGeo, shadeMat);
      shade.position.set(-0.32, 1.63, 0.05);
      shade.rotation.z = -0.14;
      const lotusRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.008, 8, 28)), mats.brass);
      lotusRim.rotation.x = Math.PI * 0.5;
      lotusRim.rotation.y = 0.14;
      lotusRim.position.set(-0.32, 1.63, 0.05);
      const bulb = new THREE.Mesh(
        tracker.geo(new THREE.SphereGeometry(0.042, 12, 10)),
        tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe4a4 }))
      );
      bulb.position.set(-0.32, 1.72, 0.05);
      halo.position.set(-0.32, 1.72, 0.05);
      halo.scale.set(0.95, 0.82, 1);
      lg.add(stand, marbleCollar, arm, shade, lotusRim, bulb, halo);
    } else {
      const stand = new THREE.Mesh(tiffanyBaseGeo, mats.antiqueBrass);
      stand.castShadow = true;
      const woodSleeve = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.042, 0.50, 14)), mats.walnut);
      woodSleeve.position.y = 0.74;
      const brassRingMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.054, 0.008, 8, 18)), mats.brass);
      brassRingMid.rotation.x = Math.PI * 0.5;
      brassRingMid.position.y = 1.18;
      const shade = new THREE.Mesh(tiffanyDomeGeo, shadeMat);
      shade.position.y = 1.63;
      const domeRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.30, 0.009, 8, 28)), mats.brass);
      domeRim.rotation.x = Math.PI * 0.5;
      domeRim.position.y = 1.63;
      const cap = new THREE.Mesh(tiffanyCapGeo, mats.brass);
      cap.position.y = 1.93;
      const innerBulb = new THREE.Mesh(
        tracker.geo(new THREE.SphereGeometry(0.048, 12, 10)),
        tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe29c }))
      );
      innerBulb.position.y = 1.73;
      [-0.08, 0.08].forEach((px) => {
        const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0038, 0.0038, 0.14, 6)), mats.brass);
        chain.position.set(px, 1.59, 0.02);
        const drop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.011, 8, 8)), mats.brass);
        drop.position.set(px, 1.515, 0.02);
        lg.add(chain, drop);
      });
      halo.position.set(0, 1.73, 0);
      halo.scale.set(1.05, 0.88, 1);
      lg.add(stand, woodSleeve, brassRingMid, shade, domeRim, cap, innerBulb, halo);
    }

    lg.add(H.createContactShadowDecal(tracker, { w: 0.72, d: 0.72, opacity: 0.48, y: 0.01 }));
    group.add(lg);
    tiffanyLamps.push({ group: lg, shadeMat, haloMat, light: null, phase: ls.phase });
  }

  // ===========================================================================
  // 6. R6 次级微细节与书香烟火气：
  //    - 差异化雪瓷青花盆栽：升级为 H.createLayeredFoliageCluster 体积叶簇 + 饱满花簇 + 腐殖土，彻底告别硬纸片插枝与镜像对称！
  //    - 东西端墙维斯特利亚家徽挂毯
  //    - 克制壁炉余晖暖光晕 + 严密贴地手写羊皮信纸（floorY + 0.004 零悬空零斜插地毯）
  // ===========================================================================
  const planterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.165, 0.0),
    new THREE.Vector2(0.16, 0.036),
    new THREE.Vector2(0.12, 0.072),
    new THREE.Vector2(0.145, 0.11),
    new THREE.Vector2(0.225, 0.20),
    new THREE.Vector2(0.245, 0.30),
    new THREE.Vector2(0.205, 0.38),
    new THREE.Vector2(0.238, 0.43),
    new THREE.Vector2(0.205, 0.445),
    new THREE.Vector2(0.195, 0.38),
    new THREE.Vector2(0.002, 0.38),
  ], 28));
  // 差异化矮胖广口青花瓷钵（用于打破左右前景花盆镜像复制）
  const wideBowlPlanterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.18, 0.04),
    new THREE.Vector2(0.255, 0.14),
    new THREE.Vector2(0.28, 0.24),
    new THREE.Vector2(0.25, 0.32),
    new THREE.Vector2(0.275, 0.36),
    new THREE.Vector2(0.24, 0.37),
    new THREE.Vector2(0.225, 0.31),
    new THREE.Vector2(0.002, 0.31),
  ], 28));
  const planterRimGeo = tracker.geo(new THREE.TorusGeometry(0.226, 0.015, 10, 28));
  planterRimGeo.rotateX(Math.PI * 0.5);
  const wideBowlRimGeo = tracker.geo(new THREE.TorusGeometry(0.262, 0.015, 10, 28));
  wideBowlRimGeo.rotateX(Math.PI * 0.5);
  const planterFootRingGeo = tracker.geo(new THREE.TorusGeometry(0.162, 0.013, 8, 24));
  planterFootRingGeo.rotateX(Math.PI * 0.5);
  const urnHandleGeo = tracker.geo(new THREE.TorusGeometry(0.068, 0.011, 8, 16, Math.PI * 1.15));
  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2c1d13, roughness: 0.95 }));
  const soilGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.196, -0.018),
    new THREE.Vector2(0.188, 0.0),
    new THREE.Vector2(0.135, 0.011),
    new THREE.Vector2(0.065, 0.017),
    new THREE.Vector2(0.002, 0.019),
  ], 22));

  const rosePetalOuterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf6f9fd,
    roughness: 0.46,
    side: THREE.DoubleSide,
  }));
  const rosePetalBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb8daf8,
    roughness: 0.44,
    side: THREE.DoubleSide,
  }));
  const rosePetalInnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7efe0,
    roughness: 0.42,
    side: THREE.DoubleSide,
  }));
  const roseCenterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2c374,
    roughness: 0.48,
  }));
  const roseStemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x295c38,
    roughness: 0.78,
  }));
  const rosePetalGeo = tracker.geo(new THREE.SphereGeometry(0.040, 8, 6, 0, Math.PI * 1.1, 0, Math.PI * 0.65));

  // 彻底升级为 H.createLayeredFoliageCluster 体积叶簇 + 立体弯曲花茎与多瓣玫瑰/风铃花簇（告别硬纸片插枝！）
  function buildVolumetricBotanicalPlanter(seed = 1, styleKind = 'rose_ivy') {
    const plantGroup = new THREE.Group();
    const isBlueOlive = styleKind === 'blue_olive';
    let rngS = (seed * 2654435761) >>> 0;
    const rng = () => {
      rngS = (rngS * 1664525 + 1013904223) >>> 0;
      return rngS / 4294967296;
    };

    const swayTargets = [];
    if (typeof H.createLayeredFoliageCluster === 'function') {
      const mainBush = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: isBlueOlive ? 'oak' : 'ivy',
        width: isBlueOlive ? 0.56 : 0.66,
        height: isBlueOlive ? 0.54 : 0.42,
        depth: isBlueOlive ? 0.54 : 0.64,
        layers: 7,
        color: isBlueOlive ? 0xb4d6c0 : 0x9ec8a4,
        swayAmp: 0.016,
        withShadow: false,
        seed: seed * 13 + 7,
      });
      mainBush.position.set(0, 0.02, 0);
      plantGroup.add(mainBush);
      swayTargets.push(mainBush);

      // 二次错落枝梢体积叶簇，营造自然不对称层次
      const upperTuft = H.createLayeredFoliageCluster(tracker, {
        variant: 'canopy',
        style: 'oak',
        width: isBlueOlive ? 0.42 : 0.36,
        height: isBlueOlive ? 0.38 : 0.28,
        depth: isBlueOlive ? 0.40 : 0.36,
        layers: 5,
        color: isBlueOlive ? 0xc4e0ce : 0xaed2b2,
        swayAmp: 0.018,
        withShadow: false,
        seed: seed * 19 + 3,
      });
      upperTuft.position.set(isBlueOlive ? -0.06 : 0.08, isBlueOlive ? 0.44 : 0.30, isBlueOlive ? 0.04 : -0.05);
      plantGroup.add(upperTuft);
      swayTargets.push(upperTuft);
    }

    // 5~6 朵立体饱满的雪瓷白玫瑰或淡冰蓝铃花自然点缀于体积叶簇间
    const bloomCount = isBlueOlive ? 6 : 5;
    const outerMat = isBlueOlive ? rosePetalBlueMat : rosePetalOuterMat;
    for (let r = 0; r < bloomCount; r++) {
      const a = (r / bloomCount) * Math.PI * 2 + 0.35 + (rng() - 0.5) * 0.35;
      const rad = r === 0 ? 0.04 : 0.12 + rng() * 0.08;
      const rh = isBlueOlive ? (0.34 + rng() * 0.18) : (0.24 + rng() * 0.12);
      const tilt = r === 0 ? 0.10 : 0.28 + rng() * 0.18;
      const rg = new THREE.Group();
      rg.position.set(Math.cos(a) * rad, 0.02, Math.sin(a) * rad);
      rg.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);

      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(Math.cos(a) * 0.02, rh * 0.55, Math.sin(a) * 0.02),
        new THREE.Vector3(Math.cos(a) * 0.04, rh, Math.sin(a) * 0.04),
      ]);
      const stem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 6, 0.006, 5, false)), roseStemMat);
      rg.add(stem);

      const bloom = new THREE.Group();
      bloom.position.set(Math.cos(a) * 0.04, rh, Math.sin(a) * 0.04);
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const pet = new THREE.Mesh(rosePetalGeo, outerMat);
        pet.scale.setScalar(isBlueOlive ? 0.84 : 1.0);
        pet.position.set(Math.cos(pa) * 0.018, 0.006, Math.sin(pa) * 0.018);
        pet.rotation.set(0.42, pa, 0);
        bloom.add(pet);
      }
      for (let p = 0; p < 4; p++) {
        const pa = (p / 4) * Math.PI * 2 + 0.4;
        const pet = new THREE.Mesh(rosePetalGeo, rosePetalInnerMat);
        pet.scale.setScalar(isBlueOlive ? 0.56 : 0.68);
        pet.position.set(Math.cos(pa) * 0.01, 0.016, Math.sin(pa) * 0.01);
        pet.rotation.set(0.24, pa, 0);
        bloom.add(pet);
      }
      const center = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.015, 8, 6)), roseCenterMat);
      center.position.y = 0.018;
      bloom.add(center);

      rg.add(bloom);
      plantGroup.add(rg);
    }

    return {
      group: plantGroup,
      sway(elapsed, strength) {
        for (let i = 0; i < swayTargets.length; i++) {
          if (typeof swayTargets[i].sway === 'function') {
            swayTargets[i].sway(elapsed + i * 0.9, strength);
          }
        }
      },
    };
  }

  const foliageClusters = [];
  const fernSpots = [
    // 前景两盆打破呆板镜像复制：左侧矮胖青花钵+白玫瑰常春藤，右侧细颈高足瓷瓮+银绿冰蓝花束，位置/株高/造型全差异化！
    { x: -5.25, y: 0, z: 3.22, scale: 0.98, rotY: 0.45, seed: 101, onFloor: true, potType: 'wideBowl', styleKind: 'rose_ivy' },
    { x:  5.85, y: 0, z: 3.02, scale: 0.92, rotY: -1.18, seed: 113, onFloor: true, potType: 'urn', styleKind: 'blue_olive' },
    { x: 15.62, y: 0, z: -1.68, scale: 1.00, rotY: 0.22, seed: 127, onFloor: true, potType: 'urn', styleKind: 'rose_ivy' },
    { x: 15.62, y: 0, z: 2.38, scale: 0.94, rotY: -0.76, seed: 139, onFloor: true, potType: 'wideBowl', styleKind: 'blue_olive' },
    // 双哥特花窗矮柜飘窗台面精巧青花小盆栽
    { x: -4.58, y: 1.47, z: -4.96, scale: 0.54, rotY: 0.3, seed: 151, onFloor: false, potType: 'wideBowl', styleKind: 'rose_ivy' },
    { x:  4.58, y: 1.47, z: -4.96, scale: 0.52, rotY: -0.9, seed: 163, onFloor: false, potType: 'urn', styleKind: 'blue_olive' },
  ];

  const standRingGeo = tracker.geo(new THREE.CylinderGeometry(0.24, 0.26, 0.042, 20));
  const standFootGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.024, 0.045),
    new THREE.Vector2(0.036, 0.095),
    new THREE.Vector2(0.028, 0.13),
  ], 10));

  for (let i = 0; i < fernSpots.length; i++) {
    const fs = fernSpots[i];
    const pg = new THREE.Group();
    pg.position.set(fs.x, fs.y, fs.z);
    pg.rotation.y = fs.rotY || 0;

    const isWide = fs.potType === 'wideBowl';
    const standLift = fs.onFloor ? 0.115 : 0.0;
    if (fs.onFloor) {
      // 落地青花瓷钵配雕花深胡桃木三足莲台花几，告别瓷盆直接裸落木地板
      const sTop = new THREE.Mesh(standRingGeo, mats.walnutDark);
      sTop.scale.set(isWide ? 1.12 : 0.96, 1.0, isWide ? 1.12 : 0.96);
      sTop.position.y = standLift - 0.015;
      const sGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(isWide ? 0.275 : 0.236, 0.010, 6, 24)), mats.antiqueBrass);
      sGold.rotation.x = Math.PI * 0.5;
      sGold.position.y = standLift - 0.012;
      pg.add(sTop, sGold);
      const footR = isWide ? 0.22 : 0.185;
      for (let fi = 0; fi < 4; fi++) {
        const fa = (fi / 4) * Math.PI * 2 + Math.PI * 0.25;
        const sf = new THREE.Mesh(standFootGeo, mats.walnut);
        sf.position.set(Math.cos(fa) * footR, 0, Math.sin(fa) * footR);
        pg.add(sf);
      }
    }

    const pot = new THREE.Mesh(isWide ? wideBowlPlanterGeo : planterGeo, mats.porcelainPot);
    pot.position.y = standLift;
    pot.castShadow = true;
    const rim = new THREE.Mesh(isWide ? wideBowlRimGeo : planterRimGeo, mats.brass);
    rim.position.y = standLift + (isWide ? 0.358 : 0.432);
    const footRing = new THREE.Mesh(planterFootRingGeo, mats.antiqueBrass);
    footRing.scale.setScalar(isWide ? 1.15 : 1.0);
    footRing.position.y = standLift + 0.036;
    const soil = new THREE.Mesh(soilGeo, soilMat);
    soil.scale.setScalar(isWide ? 1.18 : 1.0);
    soil.position.y = standLift + (isWide ? 0.345 : 0.422);
    pg.add(pot, rim, footRing, soil);

    if (!isWide) {
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(urnHandleGeo, mats.brass);
        ear.position.set(side * 0.235, standLift + 0.29, 0);
        ear.rotation.z = side > 0 ? -Math.PI * 0.58 : Math.PI * 0.58;
        pg.add(ear);
      });
    }

    const sculpted = buildVolumetricBotanicalPlanter(fs.seed, fs.styleKind);
    sculpted.group.position.y = standLift + (isWide ? 0.335 : 0.415);
    pg.add(sculpted.group);
    foliageClusters.push({ handle: sculpted, phase: i * 1.15 });

    pg.add(H.createContactShadowDecal(tracker, {
      w: fs.onFloor ? (isWide ? 0.92 : 0.82) : 0.44,
      d: fs.onFloor ? (isWide ? 0.92 : 0.82) : 0.44,
      opacity: fs.onFloor ? 0.5 : 0.32,
      y: 0.008,
    }));

    if (fs.scale !== 1.0) pg.scale.setScalar(fs.scale);
    group.add(pg);
  }

  // 6b. 东西端墙南翼净实墙段（z=3.06, y=6.72，避开西门拱、东露台拱、下层挂画与前景拱）维斯特利亚公爵纹章动漫丝绸挂毯
  const banners = [];
  const bannerSpecs = [
    { x: -17.04, y: 6.72, z: 3.06, rotY: Math.PI * 0.5, textureKey: 'banner_vesteria_hallway', w: 0.96, h: 2.10, phase: 0.9 },
    { x: 17.04, y: 6.72, z: 3.06, rotY: -Math.PI * 0.5, textureKey: 'banner_vesteria_hallway', w: 0.96, h: 2.10, phase: 2.6 },
  ];
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const bn = typeof H.createHeraldicBannerMesh === 'function'
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: bs.textureKey,
          width: bs.w,
          height: bs.h,
          hemStyle: 'straight',
          pleats: 4,
          foldDepth: 0.068,
          withRod: true,
          withFringe: false,
          withBrackets: true,
          goldColor: 0xe8c776,
          anchor: 'center',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'tapestry',
          width: bs.w,
          height: bs.h,
          primaryColor: '#1646b8',
          accentColor: '#e8c776',
          emblem: 'crest',
          pleats: 4,
          foldDepth: 0.075,
          swallowtail: false,
          tieBack: false,
          fringe: false,
          withRod: true,
          anchor: 'center',
        });
    bn.position.set(bs.x, bs.y, bs.z);
    if (bs.rotY) bn.rotation.y = bs.rotY;
    group.add(bn);
    banners.push({ handle: bn, phase: bs.phase });
  }

  // 6c. 克制壁炉余晖暖光晕（严格压低留在炉口下方 y=0.78，绝不烤白上方大理石楣板与公爵肖像金框！）
  const hearthGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xe66d20,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthGlowSprite = new THREE.Sprite(hearthGlowMat);
  hearthGlowSprite.position.set(-11.55, 0.78, -4.32);
  hearthGlowSprite.scale.set(2.05, 1.42, 1);
  group.add(hearthGlowSprite);

  const hearthFloorGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xe67c2e,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthFloorGlow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.2, 3.2)), hearthFloorGlowMat);
  hearthFloorGlow.rotation.x = -Math.PI * 0.5;
  hearthFloorGlow.position.set(-11.55, 0.014, -3.25);
  group.add(hearthFloorGlow);

  // 6d. 地面散落暖米色带字迹微翘手写羊皮信纸（严格按表面高度对齐 floorY + 0.004，严选离所有地毯边缘 >= 0.45m 净区，绝不发灰偏绿！）
  const scatterClusters = [];
  const curledLetterTex = makeCurledLetterTex();
  const curledLetterMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: curledLetterTex,
    color: 0xfff4dc,
    emissive: new THREE.Color(0x4a3820),
    emissiveIntensity: 0.16,
    roughness: 0.84,
    metalness: 0.0,
    side: THREE.DoubleSide,
  }));
  // 紧贴地面的平展自然微翘羊皮纸（中部严密着地，纸角自然微翘 <= 0.009m，温润立体且零悬空！）
  const curledLetterGeo = (() => {
    const g = tracker.geo(new THREE.PlaneGeometry(0.24, 0.31, 6, 6));
    g.rotateX(-Math.PI * 0.5);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i);
      const lz = p.getZ(i);
      const cornerCurl = Math.pow(Math.max(0, lx - 0.03) / 0.09, 2) * 0.0052
        + Math.pow(Math.max(0, lz - 0.05) / 0.105, 2) * 0.0040;
      const microRipple = Math.sin(lx * 16.0 + lz * 10.0) * 0.0010;
      p.setY(i, Math.max(0.0, cornerCurl + microRipple));
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  })();

  // 精确查询该坐标所在表面高度（地板 0.0 或各张地毯顶面）
  const resolvePaperSurfaceY = (wx, wz) => {
    if (Math.hypot(wx - 6.2, wz - (-2.55)) <= 2.30) return 0.018;
    if (wx >= -9.05 && wx <= -3.75 && wz >= -4.50 && wz <= -0.60) return 0.016;
    if (wx >= -1.95 && wx <= 1.95 && wz >= -4.25 && wz <= -0.55) return 0.015;
    if (wx >= -14.55 && wx <= 14.55 && wz >= 0.18 && wz <= 1.66) return 0.012;
    return 0.0;
  };

  // 全部 4 组散落书页严格位于开阔木地板净区，距所有地毯边缘 >= 0.45m、距家具边缘 >= 0.45m，绝不横跨地毯边界！
  const paperSpots = [
    { x: -2.85, z: -1.25, w: 0.38, d: 0.28, count: 2, seed: 201 }, // 左中净地：x∈[-3.04,-2.66] 距两毯各 >= 0.76m
    { x:  3.05, z: -0.92, w: 0.42, d: 0.32, count: 3, seed: 215 }, // 右中净地：距 centerCarpet >=0.94m, armRug >=1.2m, runner >=0.98m
    { x: -10.25, z: -1.22, w: 0.42, d: 0.32, count: 2, seed: 229 }, // 西翼净地：距 deskCarpet >=1.04m, runner >=1.28m
    { x:  4.68, z:  2.36, w: 0.40, d: 0.28, count: 2, seed: 243 }, // 右前净地：距 runner >=0.60m, astralTable >=0.85m
  ];
  for (let i = 0; i < paperSpots.length; i++) {
    const ps = paperSpots[i];
    const pg = new THREE.Group();
    pg.position.set(ps.x, 0, ps.z);
    let rSeed = (ps.seed * 1664525 + 1013904223) >>> 0;
    const pRand = () => {
      rSeed = (rSeed * 1664525 + 1013904223) >>> 0;
      return rSeed / 4294967296;
    };
    for (let k = 0; k < ps.count; k++) {
      const ox = (pRand() - 0.5) * ps.w;
      const oz = (pRand() - 0.5) * ps.d;
      const rotY = pRand() * Math.PI * 2;
      const sc = 0.80 + pRand() * 0.18;
      const surfY = resolvePaperSurfaceY(ps.x + ox, ps.z + oz);
      const sheetY = surfY + 0.004 + k * 0.0018;

      const sheet = new THREE.Mesh(curledLetterGeo, curledLetterMat);
      sheet.position.set(ox, sheetY, oz);
      sheet.rotation.y = rotY;
      sheet.scale.setScalar(sc);
      sheet.renderOrder = 3;

      // 紧贴纸底的极淡接触压暗影（极微小偏移 0.004m，彻底消除悬浮投影缝隙）
      const sh = H.createContactShadowDecal(tracker, {
        w: 0.27 * sc,
        d: 0.34 * sc,
        opacity: 0.24,
        y: surfY + 0.0022,
        shape: 'rect',
        color: 0x161210,
      });
      sh.position.set(ox + 0.004, surfY + 0.0022, oz + 0.004);
      sh.rotation.y = rotY;
      sh.renderOrder = 2;

      pg.add(sh, sheet);
    }
    group.add(pg);
  }

  // 壁炉茶几前开阔地板少许淡金干燥花瓣点缀（严格避开前景晚茶几与长毯）
  const petalScatter = H.createGroundScatterCluster(tracker, {
    type: 'petals',
    count: 8,
    width: 1.05,
    depth: 0.58,
    scale: 0.68,
    color: 0xfef3c7,
    y: 0.016,
    seed: 261,
  });
  petalScatter.position.set(-11.45, 0, -1.62);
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
    miniGearAngle: 0,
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
      x: -10.85,
      z: 1.85,
      radius: 1.28,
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
          api.triggerAtmospherePulse({ color: 0xffc670, intensity: 4.2, x: -10.85, y: 1.25, z: 2.25 });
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
    let ringMat = null;
    mk.group.traverse((child) => {
      if (child.isMesh && child.geometry) {
        if (child.geometry.type === 'OctahedronGeometry') {
          child.visible = false; // 隐藏悬浮八面体菱晶，保持宫廷古雅观感
        } else if (child.material && child.material.uniforms && child.material.uniforms.uOpacity) {
          ringMat = child.material;
        }
      }
    });
    mk.group.visible = false;
    group.add(mk.group);
    interactMarkers.push({ mk, x: d.x, z: d.z, ringMat });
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

    // 9a. 桌面精密机械微缩浑天仪三齿轮实时反向啮合 + 常平环/测地笼/行星公转（交互时优雅加速并提亮暖金日核）
    state.miniSpinBoost = Math.max(0, state.miniSpinBoost - safeDt * 1.45);
    const spinSpd = 0.42 + state.miniSpinBoost;
    state.miniGearAngle += safeDt * spinSpd * 0.62;
    for (let g = 0; g < miniOrreryGears.length; g++) {
      const mg = miniOrreryGears[g];
      mg.mesh.rotation.y = mg.phase0 + state.miniGearAngle * mg.ratio;
    }
    miniOuterSpin.rotation.y += safeDt * spinSpd * 0.60;
    miniMidSpin.rotation.y -= safeDt * spinSpd * 0.90;
    miniMidSpin.rotation.x = 0.2 * Math.sin(elapsed * 0.8);
    miniInnerSpin.rotation.z += safeDt * spinSpd * 1.22;
    miniCore.rotation.y += safeDt * (0.65 + state.miniSpinBoost * 0.5);
    miniCage.rotation.y -= safeDt * (0.36 + state.miniSpinBoost * 0.32);
    for (let p = 0; p < miniPlanets.length; p++) {
      miniPlanets[p].group.rotation.y += safeDt * miniPlanets[p].spd * (1 + spinSpd * 0.45);
    }
    mats.orrerySun.emissiveIntensity = Math.min(0.92, 0.56 + Math.sin(elapsed * 2.2) * 0.05 + state.astralPulse * 0.32);
    mats.sapphireGlass.emissiveIntensity = 0.8 + Math.sin(elapsed * 2.2) * 0.15 + state.astralPulse * 1.15;

    // 9b. 画框画灯、蒂芙尼琥珀室内落地灯温润呼吸
    const warmBoost = 0.78 + indoorEnv.duskFactor * 0.34 + indoorEnv.nightFactor * 0.42;
    for (let i = 0; i < paintings.length; i++) {
      paintings[i].update(elapsed + i * 0.45, indoorEnv);
    }
    for (let i = 0; i < tiffanyLamps.length; i++) {
      const tl = tiffanyLamps[i];
      const br = 0.94 + 0.06 * Math.sin(elapsed * 2.4 + tl.phase);
      tl.shadeMat.emissiveIntensity = Math.min(0.62, 0.42 * warmBoost * br);
      tl.haloMat.opacity = Math.min(0.30, 0.20 * warmBoost * br);
      if (tl.light) {
        tl.light.intensity = 1.25 * warmBoost * br;
      }
    }

    // 9c. 壁炉暖光余晖与柔和有机炉火呼吸（压低上限绝不烤白大理石与肖像金框）
    const hearthFlk = 0.9 + 0.1 * Math.sin(elapsed * 6.8) + 0.05 * Math.sin(elapsed * 13.4);
    if (organicFlameMat) {
      organicFlameMat.uniforms.uTime.value = elapsed;
      organicFlameMat.uniforms.uIntensity.value = Math.min(1.3, warmBoost * hearthFlk + state.hearthPulse * 0.28);
    }
    hearthGlowMat.opacity = Math.min(0.24, 0.15 * warmBoost * hearthFlk + state.hearthPulse * 0.08);
    const hSc = 2.0 + 0.14 * hearthFlk;
    hearthGlowSprite.scale.set(hSc, hSc * 0.70, 1);
    hearthFloorGlowMat.opacity = Math.min(0.26, 0.14 * warmBoost * hearthFlk + state.hearthPulse * 0.08);

    // 9d. 室内体积叶簇盆栽与家徽挂毯微风轻摆
    for (let i = 0; i < foliageClusters.length; i++) {
      const fc = foliageClusters[i];
      fc.handle.sway(elapsed + fc.phase, 0.42 + indoorEnv.windStrength * 0.65);
    }
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < banners.length; i += stride) {
      banners[i].handle.update(elapsed + banners[i].phase, indoorEnv);
    }
    frameTick++;

    // 9e. 散落干花瓣、局部光尘与茶具/书签动画
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, e);
    }
    for (let i = 0; i < localMotes.length; i++) {
      localMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    const pX = typeof e.playerX === 'number' ? e.playerX : -0.90;
    const pZ = typeof e.playerZ === 'number' ? e.playerZ : 1.35;
    for (let i = 0; i < interactMarkers.length; i++) {
      const item = interactMarkers[i];
      const dist = Math.hypot(pX - item.x, pZ - item.z);
      const fade = Math.max(0, Math.min(1, (2.3 - dist) / 1.15));
      item.mk.group.visible = fade > 0.01;
      if (fade > 0.01) {
        item.mk.update(elapsed + i * 0.9);
        if (item.ringMat && item.ringMat.uniforms && item.ringMat.uniforms.uOpacity) {
          item.ringMat.uniforms.uOpacity.value *= fade;
        }
      }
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
      if (tiffanyLamps[0] && tiffanyLamps[0].light) {
        tiffanyLamps[0].light.intensity += p * 0.72;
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
