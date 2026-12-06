/**
 * js/world3d/layers/cellar/props.js
 * R5 / R6 / R7 / R8 英雄级细致物品景、次级微细节、柔和火把替换与原著微交互层 — 公爵府 · 拱窟地下酒窖（cellar）
 *
 * 严格零外部模块引入约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心内容：
 *  1. 可逆隐藏 cellar.js 6 支壁挂火把与账簿蜡烛的硬边圆锥几何焰（保留原火把点光与点亮逻辑），
 *     在原位叠放自定义 GLSL 柔羽动态火舌与暖金辉晕，并实时同步深窟火把/石碑火把的明暗切换；
 *  2. 地下拱窟专属锻铁壁灯托架（贴合石墩零阻挡巨桶）+ 品酒台精工黄铜防风灯，
 *     全三层合计仅新增 2 盏 PointLight（isSoftware 严格为 0），营造温暖沉静的酒窖氛围；
 *  3. 英雄级品酒验货台（车削 LatheGeometry 宝瓶桌腿 + 斜角木台面 + 写实半透琉璃酒瓶、水晶醒酒器、
 *     银质品酒杯、铜制取酒虹吸管、火漆印章与软木塞篮）+ 中景橡木试酒小桶台；
 *  4. 老管家私藏年份账簿与试酒手记台（H.createDetailedBookstack + 铜烛台）；
 *  5. 潮湿幽苔、锻铁支架锚固的年份铜牌、碎石与软木塞散落细节 + 细微浮尘；
 *  6. 2 处原著感 [E] 微交互（隐藏悬浮八面体标记，地面星环严格 2.6m 距渐显）。
 */

const ICE_WINE_NOTES = [
  '凑近蓝蜡封口的琉璃酒瓶，泛黄标签上写着公爵亲笔的年份——正是我出生的那一年。冰酒在魔导提灯下透出淡青微光，瓶身凝着一层细凉霜雾。',
  '取过一旁铜制虹吸管轻嗅残留酒香，是北境晚霜冰葡萄的清冽甜意。阿尔弗雷德总说这批冰酒要留到成年礼才肯启封，真想早些尝一口呀。',
  '橡木塞篮底压着张旧酒单，把冰酒、黑醋栗红酿与苹果白兰地的封存日期记得一清二楚——父亲大概也常在夜深时独自下窖小酌半杯吧。',
];

const BUTLER_NOTES = [
  '翻开桌面摊开的皮面巡检簿，阿尔弗雷德的工整小字记着每月潮气读数：“东壁石缝每逢雪夜渗寒，须添置两盏魔晶提灯防木桶受潮。”',
  '手记夹页里有一张领地旧葡萄园的褪色草图，旁边标注着三批运往北风堡的耐寒酒桶编号——原来公爵府的地下酒窖，也连着北境的补给线。',
  '末页折角处用淡灰铅笔补记了一行：“东侧纹章石壁前勿堆木箱，保持走道通畅。”字迹刻意放轻，仿佛早料到有朝一日会派上用场。',
];

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'cellar_layer_props';

  const restorers = [];
  const updaters = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // =========================================================================
  // 0. 审图纠偏：可逆隐藏 cellar.js 硬边圆锥火把焰与账簿烛焰，叠放柔和多层火光辉晕
  //    通过 material.visible = false 隐藏，不与 cellar.js 的 fl.visible 帧更新冲突，
  //    并实时读取同组 PointLight.intensity 驱动柔羽火舌强度，dispose() 100% 还原。
  // =========================================================================
  const torchFlameBindings = [];
  let ledgerCandlePos = null;

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const seenTorchGroups = new Set();
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry || !obj.material) return;
      if (obj.geometry.type !== 'ConeGeometry') return;
      const p = obj.geometry.parameters || {};
      const colHex = obj.material.color ? obj.material.color.getHex() : -1;

      // 识别 6 支壁挂火把的三层硬边圆锥焰（0xff4500 / 0xff9800 / 0xfff0a0）
      if (colHex === 0xff4500 || colHex === 0xff9800 || colHex === 0xfff0a0) {
        const prevMatVis = obj.material.visible;
        obj.material.visible = false;
        restorers.push(() => { obj.material.visible = prevMatVis; });

        const parentG = obj.parent;
        if (parentG && !seenTorchGroups.has(parentG)) {
          seenTorchGroups.add(parentG);
          let siblingLight = null;
          for (let i = 0; i < parentG.children.length; i++) {
            if (parentG.children[i] && parentG.children[i].isPointLight) {
              siblingLight = parentG.children[i];
              break;
            }
          }
          obj.getWorldPosition(tmpWorld);
          torchFlameBindings.push({
            pos: tmpWorld.clone(),
            light: siblingLight,
            phase: tmpWorld.x * 1.43 + tmpWorld.z * 0.77,
          });
        }
        return;
      }

      // 识别既有账簿台蜡烛硬边圆锥焰（0xffdf78，r≈0.038）
      if (colHex === 0xffdf78 && Math.abs((p.radius || 0) - 0.038) < 0.012) {
        const prevMatVis = obj.material.visible;
        obj.material.visible = false;
        restorers.push(() => { obj.material.visible = prevMatVis; });
        obj.getWorldPosition(tmpWorld);
        ledgerCandlePos = tmpWorld.clone();
      }
    });
  }

  // 自定义 GLSL 柔和羽化动态火舌材质构造器（彻底消除生硬三角几何边）
  const softFlameGeo = tracker.geo(new THREE.PlaneGeometry(0.46, 0.74));
  const softFlameEntries = [];

  for (let i = 0; i < torchFlameBindings.length; i++) {
    const tb = torchFlameBindings[i];
    const flameMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uPower: { value: 1.0 },
        uPhase: { value: tb.phase },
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
        uniform float uPower;
        uniform float uPhase;
        varying vec2 vUv;

        void main() {
          if (uPower < 0.03) discard;
          vec2 p = vUv;
          float sway = sin(uTime * 6.8 + uPhase + p.y * 5.2) * 0.11 * p.y
                     + cos(uTime * 11.4 + uPhase * 1.7 - p.y * 7.5) * 0.05 * p.y;
          float dx = (p.x - 0.5 + sway) * 2.0;
          float dy = p.y;
          // 柔和上尖下圆的水滴火舌轮廓
          float widthAtY = mix(0.68, 0.04, pow(clamp(dy, 0.0, 1.0), 0.78)) * (0.9 + 0.1 * sin(uTime * 9.0 + uPhase));
          float radial = abs(dx) / max(0.05, widthAtY);
          float vEnv = smoothstep(0.0, 0.18, dy) * smoothstep(1.0, 0.24, dy);
          float body = smoothstep(1.08, 0.08, radial) * vEnv;
          float core = smoothstep(0.58, 0.0, radial) * smoothstep(0.04, 0.24, dy) * smoothstep(0.72, 0.18, dy);

          vec3 outerCol = vec3(0.98, 0.34, 0.06);
          vec3 midCol = vec3(1.0, 0.68, 0.18);
          vec3 innerCol = vec3(1.0, 0.96, 0.76);
          vec3 col = mix(outerCol, midCol, smoothstep(0.15, 0.75, body));
          col = mix(col, innerCol, core);
          float alpha = clamp((body * 0.78 + core * 0.48) * min(1.35, uPower), 0.0, 0.96);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));

    const fg = new THREE.Group();
    fg.position.set(tb.pos.x, tb.pos.y + 0.06, tb.pos.z);

    const planeA = new THREE.Mesh(softFlameGeo, flameMat);
    const planeB = new THREE.Mesh(softFlameGeo, flameMat);
    planeB.rotation.y = Math.PI * 0.42;
    planeB.scale.set(0.88, 0.92, 1);

    const warmHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffa64d,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const warmHalo = new THREE.Sprite(warmHaloMat);
    warmHalo.position.y = -0.02;
    warmHalo.scale.set(1.55, 1.75, 1);

    fg.add(planeA, planeB, warmHalo);
    group.add(fg);
    softFlameEntries.push({
      group: fg,
      mat: flameMat,
      haloMat: warmHaloMat,
      halo: warmHalo,
      light: tb.light,
      phase: tb.phase,
    });
  }

  // 账簿台细蜡烛柔和车制水滴火苗与小辉晕
  const teardropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.018, 0.018),
    new THREE.Vector2(0.015, 0.048),
    new THREE.Vector2(0.006, 0.078),
    new THREE.Vector2(0.002, 0.095),
  ], 10));
  const softCandleFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff1ba }));

  function createSoftCandleFlame(posVec, phaseOffset = 0) {
    const cg = new THREE.Group();
    cg.position.copy(posVec);
    const wickFlame = new THREE.Mesh(teardropGeo, softCandleFlameMat);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffcb74,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.048;
    halo.scale.set(0.55, 0.62, 1);
    cg.add(wickFlame, halo);
    updaters.push((dt, elapsed) => {
      const f = 0.90 + 0.14 * Math.sin(elapsed * 9.5 + phaseOffset) + 0.06 * Math.cos(elapsed * 15.2 + phaseOffset);
      wickFlame.scale.set(0.95, f, 0.95);
      haloMat.opacity = 0.40 * f;
    });
    return cg;
  }

  if (ledgerCandlePos) {
    ledgerCandlePos.y -= 0.05;
    group.add(createSoftCandleFlame(ledgerCandlePos, 1.1));
  }

  // =========================================================================
  // 共享精工材质库与 Canvas2D 贴图（全部做 typeof document 无 DOM 防护）
  // =========================================================================
  function makePlaqueTex(title, subtitle, { bgHex = '#241b14', borderHex = '#c9a35a', textHex = '#f5e7c8' } = {}) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 84;
    const g = c.getContext('2d');
    if (!g) return null;

    g.fillStyle = bgHex;
    g.fillRect(0, 0, 256, 84);
    g.strokeStyle = borderHex;
    g.lineWidth = 4;
    g.strokeRect(5, 5, 246, 74);
    g.lineWidth = 1.4;
    g.strokeRect(11, 11, 234, 62);
    g.fillStyle = textHex;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 20px "Microsoft YaHei", Georgia, serif';
    g.fillText(title, 128, subtitle ? 32 : 42);
    if (subtitle) {
      g.fillStyle = borderHex;
      g.font = '13px Georgia, serif';
      g.fillText(subtitle, 128, 57);
    }

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeWineLabelTex(yearText, nameText, accentHex = '#1e4fa8') {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');
    if (!g) return null;

    g.fillStyle = '#efe2c3';
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = accentHex;
    g.lineWidth = 5;
    g.strokeRect(6, 6, 244, 116);
    g.fillStyle = '#2d1e12';
    g.textAlign = 'center';
    g.font = 'bold 34px Georgia, serif';
    g.fillText(yearText, 128, 52);
    g.fillStyle = accentHex;
    g.font = 'bold 20px "Microsoft YaHei", Georgia, serif';
    g.fillText(nameText, 128, 94);

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const darkWoodMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;

  const mats = {
    darkOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x563622,
      map: darkWoodMap || null,
      bumpMap: walnutBump,
      bumpScale: 0.022,
      roughnessMap: walnutRough,
      roughness: 0.70,
      metalness: 0.06,
    })),
    oakTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3f2617,
      bumpMap: walnutBump,
      bumpScale: 0.018,
      roughness: 0.62,
      metalness: 0.08,
    })),
    wroughtIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x202632,
      bumpMap: ironBump,
      bumpScale: 0.016,
      roughness: 0.40,
      metalness: 0.86,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd1a44e,
      roughness: 0.28,
      metalness: 0.88,
    })),
    copper: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc97b46,
      roughness: 0.26,
      metalness: 0.90,
    })),
    silver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe6f4,
      roughness: 0.16,
      metalness: 0.94,
    })),
    cork: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb68b5d,
      roughness: 0.90,
      metalness: 0.02,
    })),
    parchment: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeadcc0,
      roughness: 0.88,
      metalness: 0.02,
    })),
    waxIceBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      roughness: 0.34,
      metalness: 0.12,
    })),
    waxCrimson: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8f1d2e,
      roughness: 0.34,
      metalness: 0.10,
    })),
    waxGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8a948,
      roughness: 0.30,
      metalness: 0.38,
    })),
    glassIceWine: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x6ea8c8,
      emissive: new THREE.Color(0x16425b),
      emissiveIntensity: 0.08,
      roughness: 0.06,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.84,
    })),
    glassRuby: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x4e1020,
      emissive: new THREE.Color(0x28060e),
      emissiveIntensity: 0.04,
      roughness: 0.07,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.88,
    })),
    glassAmber: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x6e3b12,
      emissive: new THREE.Color(0x301706),
      emissiveIntensity: 0.04,
      roughness: 0.08,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.86,
    })),
    crystalClear: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdfeaf5,
      roughness: 0.05,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.56,
    })),
    lanternAmberGlass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffdf9e,
      emissive: new THREE.Color(0xff9b38),
      emissiveIntensity: 1.25,
      roughness: 0.24,
      metalness: 0.05,
      transparent: true,
      opacity: 0.86,
    })),
    candleWax: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4ead2,
      roughness: 0.60,
    })),
  };

  // =========================================================================
  // 1. R5-① 地下拱窟专属锻铁壁灯托架（完全取代违和室外路灯柱，100% 释放橡木巨桶视野）
  //    全三层 PointLight 严格总预算：!isSoftware 时为 2（1 盏石墩壁灯 + 1 盏桌面黄铜防风灯），isSoftware 为 0！
  // =========================================================================
  const sconceBracketCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.14, 0.02),
    new THREE.Vector3(0, 0.19, 0.16),
    new THREE.Vector3(0, 0.17, 0.34),
    new THREE.Vector3(0, 0.10, 0.42),
  ]);
  const sconceScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.18, 0.03),
    new THREE.Vector3(0, -0.14, 0.14),
    new THREE.Vector3(0, 0.02, 0.24),
    new THREE.Vector3(0, 0.15, 0.30),
  ]);
  const sconceArmGeo = tracker.geo(new THREE.TubeGeometry(sconceBracketCurve, 14, 0.018, 7, false));
  const sconceScrollGeo = tracker.geo(new THREE.TubeGeometry(sconceScrollCurve, 12, 0.013, 6, false));
  const sconceBackGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.48, 0.04));
  const sconceRoofGeo = tracker.geo(new THREE.ConeGeometry(0.17, 0.15, 6));
  const sconceBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.07, 0.08, 6));
  const sconceGlassGeo = tracker.geo(new THREE.CylinderGeometry(0.125, 0.095, 0.28, 6));
  const sconceStrutGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.30, 5));

  const wallSconces = [];
  function createPierWallSconce({ x, y, z, rotY = 0, withLight = false, phase = 0 }) {
    const sg = new THREE.Group();
    sg.position.set(x, y, z);
    sg.rotation.y = rotY;

    const plate = new THREE.Mesh(sconceBackGeo, mats.wroughtIron);
    const arm = new THREE.Mesh(sconceArmGeo, mats.wroughtIron);
    const scroll = new THREE.Mesh(sconceScrollGeo, mats.wroughtIron);
    sg.add(plate, arm, scroll);

    // 悬吊式六角锻铁笼灯（精准呼应 cellar_far.webp 拱柱暖黄壁灯美学）
    const lanternG = new THREE.Group();
    lanternG.position.set(0, -0.08, 0.42);
    const hook = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.008, 6, 12)), mats.wroughtIron);
    hook.position.y = 0.18;
    const roof = new THREE.Mesh(sconceRoofGeo, mats.wroughtIron);
    roof.position.y = 0.10;
    const glass = new THREE.Mesh(sconceGlassGeo, mats.lanternAmberGlass);
    glass.position.y = -0.10;
    const base = new THREE.Mesh(sconceBaseGeo, mats.wroughtIron);
    base.position.y = -0.27;
    lanternG.add(hook, roof, glass, base);

    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const strut = new THREE.Mesh(sconceStrutGeo, mats.wroughtIron);
      strut.position.set(Math.cos(a) * 0.122, -0.10, Math.sin(a) * 0.122);
      lanternG.add(strut);
    }

    const glowMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffb35c,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glow = new THREE.Sprite(glowMat);
    glow.position.y = -0.10;
    glow.scale.set(0.76, 0.82, 1);
    lanternG.add(glow);

    let ptLight = null;
    if (withLight) {
      ptLight = new THREE.PointLight(0xffb45c, 1.85, 10.5, 1.65);
      ptLight.position.set(0, -0.10, 0.12);
      lanternG.add(ptLight);
    }

    sg.add(lanternG);
    group.add(sg);
    wallSconces.push({ lanternG, glowMat, ptLight, phase });
  }

  // 壁灯 #1：安置于中左石墩 Pier 2 上段正面（高过叠桶顶沿，零遮挡巨桶，PointLight #1/2）
  createPierWallSconce({ x: -3.4, y: 4.04, z: -4.83, rotY: 0, withLight: !isSoftware, phase: 0.4 });
  // 壁灯 #2：安置于东侧石墩 Pier 4 左侧石面，斜映初代公爵石碑与管家手记台（0 PointLight）
  createPierWallSconce({ x: 6.90, y: 2.90, z: -5.22, rotY: -Math.PI * 0.5, withLight: false, phase: 2.1 });

  // =========================================================================
  // 2. R5-② 英雄级品酒验货台与定制 LatheGeometry 密藏琉璃酒瓶组
  //    ① 前景英雄品酒验货台 (-1.15, 0, 2.94)（严于 walkBounds.maxZ = 2.6 外侧，[E] #1）
  //    ② 中景试酒橡木小桶台 (1.15, 0, -2.68)（严于 walkBounds.minZ = -2.2 外侧，props/near/hero 焦点）
  // =========================================================================

  // 共享 LatheGeometry 精致器物几何体
  const wineBottleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.060, 0.025),
    new THREE.Vector2(0.062, 0.185),
    new THREE.Vector2(0.052, 0.232),
    new THREE.Vector2(0.024, 0.275),
    new THREE.Vector2(0.022, 0.345),
    new THREE.Vector2(0.028, 0.358),
    new THREE.Vector2(0.024, 0.372),
    new THREE.Vector2(0.002, 0.372),
  ], 18));

  const waxCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.026, 0.320),
    new THREE.Vector2(0.028, 0.346),
    new THREE.Vector2(0.031, 0.362),
    new THREE.Vector2(0.027, 0.378),
    new THREE.Vector2(0.002, 0.380),
  ], 14));

  const labelCylGeo = tracker.geo(new THREE.CylinderGeometry(0.0635, 0.0635, 0.105, 16, 1, true, -Math.PI * 0.42, Math.PI * 0.84));

  const decanterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.118, 0.055),
    new THREE.Vector2(0.104, 0.125),
    new THREE.Vector2(0.045, 0.185),
    new THREE.Vector2(0.028, 0.255),
    new THREE.Vector2(0.038, 0.278),
    new THREE.Vector2(0.028, 0.282),
  ], 20));

  const gobletGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.036, 0.012),
    new THREE.Vector2(0.010, 0.025),
    new THREE.Vector2(0.008, 0.092),
    new THREE.Vector2(0.038, 0.122),
    new THREE.Vector2(0.046, 0.168),
    new THREE.Vector2(0.042, 0.195),
    new THREE.Vector2(0.037, 0.195),
    new THREE.Vector2(0.038, 0.130),
    new THREE.Vector2(0.002, 0.108),
  ], 16));

  const labelMats = {
    ice: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeWineLabelTex('1198', '极北霜露冰酒', '#1658eb'),
      color: 0xffffff,
      roughness: 0.78,
    })),
    ruby: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeWineLabelTex('1184', '公爵红酿', '#8f1d2e'),
      color: 0xffffff,
      roughness: 0.80,
    })),
    amber: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeWineLabelTex('1191', '琥珀白兰地', '#9a4d12'),
      color: 0xffffff,
      roughness: 0.80,
    })),
  };

  function createVintageBottle({ kind = 'ice', scale = 1.0 } = {}) {
    const bg = new THREE.Group();
    const glassMat = kind === 'ice' ? mats.glassIceWine : kind === 'ruby' ? mats.glassRuby : mats.glassAmber;
    const waxMat = kind === 'ice' ? mats.waxIceBlue : kind === 'ruby' ? mats.waxGold : mats.waxCrimson;
    const lblMat = labelMats[kind] || labelMats.ice;

    const body = new THREE.Mesh(wineBottleGeo, glassMat);
    body.castShadow = true;
    const wax = new THREE.Mesh(waxCapGeo, waxMat);
    const label = new THREE.Mesh(labelCylGeo, lblMat);
    label.position.y = 0.125;
    bg.add(body, wax, label);
    bg.add(H.createContactShadowDecal(tracker, { w: 0.17, d: 0.17, opacity: 0.38, y: 0.004 }));

    if (scale !== 1.0) bg.scale.setScalar(scale);
    return bg;
  }

  function createSilverGoblet({ wineColor = 0x7c1129, scale = 1.0 } = {}) {
    const gg = new THREE.Group();
    gg.add(new THREE.Mesh(gobletGeo, mats.silver));
    const liq = new THREE.Mesh(
      tracker.geo(new THREE.CircleGeometry(0.038, 14)),
      tracker.mat(new THREE.MeshPhysicalMaterial({
        color: wineColor,
        roughness: 0.08,
        clearcoat: 1.0,
      }))
    );
    liq.rotation.x = -Math.PI * 0.5;
    liq.position.y = 0.162;
    gg.add(liq, H.createContactShadowDecal(tracker, { w: 0.12, d: 0.12, opacity: 0.34, y: 0.004 }));
    if (scale !== 1.0) gg.scale.setScalar(scale);
    return gg;
  }

  // 精工车削宝瓶形实木桌腿（LatheGeometry）与斜角边木桌面
  function buildTurnedLegGeo(legH) {
    const pts = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.044, 0.0),
      new THREE.Vector2(0.046, 0.05),
      new THREE.Vector2(0.032, 0.085),
      new THREE.Vector2(0.028, legH * 0.24),
      new THREE.Vector2(0.042, legH * 0.30),
      new THREE.Vector2(0.030, legH * 0.36),
      new THREE.Vector2(0.035, legH * 0.48),
      new THREE.Vector2(0.054, legH * 0.64),
      new THREE.Vector2(0.048, legH * 0.76),
      new THREE.Vector2(0.034, legH * 0.83),
      new THREE.Vector2(0.048, legH * 0.88),
      new THREE.Vector2(0.048, legH),
      new THREE.Vector2(0.002, legH),
    ];
    return tracker.geo(new THREE.LatheGeometry(pts, 14));
  }

  function createCellarOakTable({ width = 1.68, depth = 0.66, height = 0.86 } = {}) {
    const tg = new THREE.Group();

    // 斜角收边厚橡木桌面（上沿倒角盖板 + 实木芯板 + 下缩线脚裙边）
    const topUpper = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width - 0.04, 0.032, depth - 0.04)),
      mats.darkOak
    );
    topUpper.position.y = height - 0.016;
    topUpper.castShadow = true;
    topUpper.receiveShadow = true;

    const topMain = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width, 0.038, depth)),
      mats.darkOak
    );
    topMain.position.y = height - 0.046;
    topMain.castShadow = true;
    topMain.receiveShadow = true;

    const topBevelUnder = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width - 0.06, 0.024, depth - 0.06)),
      mats.oakTrim
    );
    topBevelUnder.position.y = height - 0.075;

    const apron = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width - 0.18, 0.095, depth - 0.16)),
      mats.oakTrim
    );
    apron.position.y = height - 0.132;

    const shelf = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width - 0.24, 0.036, depth - 0.20)),
      mats.oakTrim
    );
    shelf.position.y = 0.23;

    // 底部纵横木拉撑
    const railLongGeo = tracker.geo(new THREE.BoxGeometry(width - 0.24, 0.038, 0.038));
    const railShortGeo = tracker.geo(new THREE.BoxGeometry(0.038, 0.038, depth - 0.22));
    const lx = width * 0.5 - 0.12;
    const lz = depth * 0.5 - 0.11;
    [-lz, lz].forEach((rz) => {
      const rL = new THREE.Mesh(railLongGeo, mats.darkOak);
      rL.position.set(0, 0.21, rz);
      tg.add(rL);
    });
    [-lx, lx].forEach((rx) => {
      const rS = new THREE.Mesh(railShortGeo, mats.darkOak);
      rS.position.set(rx, 0.21, 0);
      tg.add(rS);
    });

    tg.add(topUpper, topMain, topBevelUnder, apron, shelf);

    const legH = height - 0.082;
    const turnedLegGeo = buildTurnedLegGeo(legH);
    const ferruleGeo = tracker.geo(new THREE.CylinderGeometry(0.047, 0.048, 0.055, 12));
    const cornerBraceGeo = tracker.geo(new THREE.BoxGeometry(0.088, 0.042, 0.088));
    [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(turnedLegGeo, mats.darkOak);
      leg.position.set(x, 0, z);
      leg.castShadow = true;
      const shoe = new THREE.Mesh(ferruleGeo, mats.wroughtIron);
      shoe.position.set(x, 0.028, z);
      const brace = new THREE.Mesh(cornerBraceGeo, mats.wroughtIron);
      brace.position.set(x, height - 0.048, z);
      tg.add(leg, shoe, brace);
    });

    tg.add(H.createContactShadowDecal(tracker, {
      w: width + 0.36,
      d: depth + 0.36,
      opacity: 0.48,
      shape: 'rect',
      y: 0.009,
    }));
    return { group: tg, surfaceY: height };
  }

  // 2A. 英雄级品酒验货台（略微左移至 -2.85, 0, 2.96 留出中央主角宽敞呼吸空间 + [E] #1）
  const tastingTable = createCellarOakTable({ width: 1.68, depth: 0.66, height: 0.86 });
  tastingTable.group.position.set(-2.85, 0, 2.96);
  tastingTable.group.rotation.y = 0.08;
  const tY = tastingTable.surfaceY;

  // 三款百年陈酿蜡封琉璃酒瓶组（宝石红 / 琥珀金 / 希尔维亚生辰冰霜白冰酒）
  const iceBottleHero = createVintageBottle({ kind: 'ice', scale: 1.15 });
  iceBottleHero.position.set(-0.32, tY, -0.02);
  iceBottleHero.rotation.y = 0.25;
  const rubyBottle = createVintageBottle({ kind: 'ruby', scale: 1.06 });
  rubyBottle.position.set(-0.56, tY, -0.09);
  rubyBottle.rotation.y = -0.18;
  const amberBottle = createVintageBottle({ kind: 'amber', scale: 1.04 });
  amberBottle.position.set(-0.46, tY, 0.12);
  amberBottle.rotation.y = 0.52;
  tastingTable.group.add(iceBottleHero, rubyBottle, amberBottle);

  // 水晶醒酒器（带宝石红酒液内芯与水晶多面塞）
  const decanterG = new THREE.Group();
  decanterG.position.set(0.06, tY, -0.08);
  decanterG.add(new THREE.Mesh(decanterGeo, mats.crystalClear));
  const decLiquid = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.088, 14, 10)), mats.glassRuby);
  decLiquid.scale.set(1.0, 0.62, 1.0);
  decLiquid.position.y = 0.068;
  const decStopper = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.032, 0)), mats.crystalClear);
  decStopper.position.y = 0.295;
  decanterG.add(decLiquid, decStopper, H.createContactShadowDecal(tracker, { w: 0.24, d: 0.24, opacity: 0.36, y: 0.004 }));
  tastingTable.group.add(decanterG);

  // 两只银质品酒高脚杯（冰酒清浅冰青 + 红酿宝石红）
  const gobletIce = createSilverGoblet({ wineColor: 0xbae6fd, scale: 1.02 });
  gobletIce.position.set(-0.08, tY, 0.15);
  const gobletRuby = createSilverGoblet({ wineColor: 0x7c1129, scale: 1.02 });
  gobletRuby.position.set(0.18, tY, 0.14);
  tastingTable.group.add(gobletIce, gobletRuby);

  // 铜制取酒虹吸管 + 黄铜试酒碟
  const siphonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, tY + 0.014, 0.22),
    new THREE.Vector3(0.06, tY + 0.022, 0.24),
    new THREE.Vector3(0.32, tY + 0.035, 0.16),
    new THREE.Vector3(0.42, tY + 0.085, 0.11),
  ]);
  const siphon = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(siphonCurve, 18, 0.010, 8, false)), mats.copper);
  const saucer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.062, 0.016, 16)), mats.antiqueBrass);
  saucer.position.set(0.36, tY + 0.008, -0.10);
  tastingTable.group.add(siphon, saucer);

  // 密封火漆印章 + 红色火漆棒 + 滴落火漆印记
  const stampHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.012, 0.075, 10)), mats.oakTrim);
  stampHandle.position.set(0.35, tY + 0.052, -0.09);
  const stampHead = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.024, 0.022, 12)), mats.antiqueBrass);
  stampHead.position.set(0.35, tY + 0.014, -0.09);
  const waxStick = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.018, 0.018)), mats.waxCrimson);
  waxStick.position.set(0.46, tY + 0.009, 0.01);
  waxStick.rotation.y = 0.35;
  const waxDrop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.032, 0.006, 12)), mats.waxIceBlue);
  waxDrop.position.set(0.42, tY + 0.003, -0.16);
  tastingTable.group.add(stampHandle, stampHead, waxStick, waxDrop);

  // 橡木软木塞篮（内盛多枚软木塞）+ 右后角精工黄铜桌面防风油灯（PointLight #2/2）
  const basketG = new THREE.Group();
  basketG.position.set(0.58, tY, 0.13);
  const basketRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.135, 0.108, 0.105, 14, 1, true)), mats.oakTrim);
  basketRim.position.y = 0.052;
  const basketBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.108, 0.108, 0.018, 14)), mats.darkOak);
  basketBot.position.y = 0.009;
  const basketHoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.008, 6, 16)), mats.wroughtIron);
  basketHoop.rotation.x = Math.PI * 0.5;
  basketHoop.position.y = 0.102;
  basketG.add(basketRim, basketBot, basketHoop);
  const corkGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.015, 0.044, 8));
  for (let c = 0; c < 9; c++) {
    const ang = (c / 9) * Math.PI * 2;
    const rad = c === 0 ? 0 : 0.044 + (c % 2) * 0.028;
    const ck = new THREE.Mesh(corkGeo, mats.cork);
    ck.position.set(Math.cos(ang) * rad, 0.048 + (c % 3) * 0.015, Math.sin(ang) * rad);
    ck.rotation.set(0.4 + c * 0.5, ang, 0.8 + c * 0.3);
    basketG.add(ck);
  }
  basketG.add(H.createContactShadowDecal(tracker, { w: 0.28, d: 0.28, opacity: 0.36, y: 0.004 }));
  tastingTable.group.add(basketG);

  // 精工暖光黄铜桌面防风油灯（替代室外路灯，温润照亮品酒台瓶身与酒杯，PointLight #2/2）
  const tableLampG = new THREE.Group();
  tableLampG.position.set(0.62, tY, -0.14);
  const lampBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.086, 0.0),
    new THREE.Vector2(0.092, 0.022),
    new THREE.Vector2(0.074, 0.056),
    new THREE.Vector2(0.082, 0.088),
    new THREE.Vector2(0.062, 0.112),
    new THREE.Vector2(0.054, 0.124),
  ], 16));
  const lampChimneyGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.048, 0.120),
    new THREE.Vector2(0.072, 0.185),
    new THREE.Vector2(0.064, 0.270),
    new THREE.Vector2(0.046, 0.335),
    new THREE.Vector2(0.050, 0.352),
  ], 16));
  const lampCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.068, 0.348),
    new THREE.Vector2(0.052, 0.382),
    new THREE.Vector2(0.028, 0.402),
    new THREE.Vector2(0.002, 0.412),
  ], 14));
  const lampBase = new THREE.Mesh(lampBaseGeo, mats.antiqueBrass);
  const lampChimney = new THREE.Mesh(lampChimneyGeo, mats.crystalClear);
  const lampCap = new THREE.Mesh(lampCapGeo, mats.antiqueBrass);
  const lampRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.006, 6, 12)), mats.antiqueBrass);
  lampRing.position.y = 0.432;
  tableLampG.add(lampBase, lampChimney, lampCap, lampRing);

  const guardRodGeo = tracker.geo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.245, 5));
  for (let r = 0; r < 4; r++) {
    const a = (r / 4) * Math.PI * 2 + Math.PI * 0.25;
    const rod = new THREE.Mesh(guardRodGeo, mats.antiqueBrass);
    rod.position.set(Math.cos(a) * 0.076, 0.232, Math.sin(a) * 0.076);
    tableLampG.add(rod);
  }
  const lampFlame = createSoftCandleFlame(new THREE.Vector3(0, 0.155, 0), 2.3);
  tableLampG.add(lampFlame);
  tableLampG.add(H.createContactShadowDecal(tracker, { w: 0.24, d: 0.24, opacity: 0.38, y: 0.004 }));

  let tableLampLight = null;
  if (!isSoftware) {
    tableLampLight = new THREE.PointLight(0xffbd6b, 1.48, 7.0, 1.75);
    tableLampLight.position.set(0, 0.24, 0.04);
    tableLampG.add(tableLampLight);
  }
  tastingTable.group.add(tableLampG);

  // 桌面下层搁板卧放 4 瓶备酿琉璃酒瓶
  [-0.42, -0.14, 0.14, 0.42].forEach((bx, bi) => {
    const sb = createVintageBottle({ kind: bi % 2 === 0 ? 'ruby' : 'amber', scale: 0.92 });
    sb.rotation.x = Math.PI * 0.5;
    sb.position.set(bx, 0.318, -0.14);
    tastingTable.group.add(sb);
  });

  // 查验冰酒互动时的冰蓝霜光辉晕
  const iceWineAuraMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const iceWineAura = new THREE.Sprite(iceWineAuraMat);
  iceWineAura.position.set(-0.32, tY + 0.24, -0.02);
  iceWineAura.scale.set(0.95, 1.15, 1);
  tastingTable.group.add(iceWineAura);
  group.add(tastingTable.group);

  // 2B. 中景立式橡木试酒小桶台（位于 1.15, 0, -2.68，props/near/hero 焦点摆件，不占 walkBounds）
  const caskStand = new THREE.Group();
  caskStand.position.set(1.15, 0, -2.68);
  const caskProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.38, 0.44),
    new THREE.Vector2(0.33, 0.88),
    new THREE.Vector2(0.002, 0.88),
  ];
  const caskBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(caskProfile, 18)), mats.darkOak);
  caskBody.castShadow = true;
  caskBody.receiveShadow = true;
  const caskTopTray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.40, 0.045, 20)), mats.oakTrim);
  caskTopTray.position.y = 0.90;
  caskStand.add(caskBody, caskTopTray);
  [0.14, 0.44, 0.74].forEach((hy, hi) => {
    const r = hi === 1 ? 0.385 : 0.348;
    const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r, 0.016, 6, 20)), mats.wroughtIron);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.y = hy;
    caskStand.add(hoop);
  });
  const standBottle = createVintageBottle({ kind: 'ice', scale: 1.04 });
  standBottle.position.set(-0.14, 0.922, -0.06);
  const standGoblet = createSilverGoblet({ wineColor: 0xbae6fd, scale: 0.96 });
  standGoblet.position.set(0.12, 0.922, 0.08);
  const standBooks = H.createDetailedBookstack(tracker, {
    count: 2,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.48,
    seed: 19,
    withShadow: true,
  });
  standBooks.position.set(0.05, 0.922, -0.14);
  caskStand.add(standBottle, standGoblet, standBooks);
  caskStand.add(H.createContactShadowDecal(tracker, { w: 1.08, d: 1.08, opacity: 0.48, y: 0.009 }));
  group.add(caskStand);
  updaters.push((dt, elapsed) => { standBooks.update(elapsed); });

  // =========================================================================
  // 3. R5-③ 老管家私藏年份账簿与试酒手记台（7.05, 0, -2.58，[E] #2）
  //    含 H.createDetailedBookstack + 铜烛台 + 斑驳庄园葡萄园旧画 H.createOrnateFramePainting
  // =========================================================================
  const butlerDesk = createCellarOakTable({ width: 1.48, depth: 0.68, height: 0.88 });
  butlerDesk.group.position.set(7.05, 0, -2.58);
  const dY = butlerDesk.surfaceY;

  const butlerBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.66,
    seed: 27,
    withShadow: true,
  });
  butlerBooks.position.set(-0.22, dY, 0.02);
  butlerDesk.group.add(butlerBooks);
  updaters.push((dt, elapsed) => { butlerBooks.update(elapsed); });

  // 车制黄铜矮烛台 + 柔软水滴烛焰（0 PointLight）
  const brassHolderGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.056, 0.018),
    new THREE.Vector2(0.018, 0.048),
    new THREE.Vector2(0.024, 0.115),
    new THREE.Vector2(0.045, 0.132),
    new THREE.Vector2(0.032, 0.142),
  ], 14));
  const holder = new THREE.Mesh(brassHolderGeo, mats.antiqueBrass);
  holder.position.set(0.44, dY, -0.06);
  const dCandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.025, 0.16, 10)), mats.candleWax);
  dCandle.position.set(0.44, dY + 0.21, -0.06);
  const dFlame = createSoftCandleFlame(new THREE.Vector3(0.44, dY + 0.29, -0.06), 3.4);
  butlerDesk.group.add(holder, dCandle, dFlame);

  // 墨水瓶、鹅毛笔与蓝带束卷地窖平面图
  const inkwell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.036, 0.055, 8)), mats.wroughtIron);
  inkwell.position.set(0.32, dY + 0.028, 0.15);
  const quill = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.014, 0.24, 6)), mats.parchment);
  quill.position.set(0.36, dY + 0.13, 0.14);
  quill.rotation.z = -0.38;
  const scroll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.34, 10)), mats.parchment);
  scroll.rotation.z = Math.PI * 0.5;
  scroll.rotation.y = -0.28;
  scroll.position.set(0.48, dY + 0.028, 0.16);
  const scrollBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.030, 0.006, 6, 14)), mats.waxIceBlue);
  scrollBand.rotation.y = Math.PI * 0.5 - 0.28;
  scrollBand.position.set(0.48, dY + 0.028, 0.16);
  butlerDesk.group.add(inkwell, quill, scroll, scrollBand);

  // 互动暖烛翻页辉晕精灵
  const butlerGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffd78a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const butlerGlow = new THREE.Sprite(butlerGlowMat);
  butlerGlow.position.set(0.08, dY + 0.32, 0.04);
  butlerGlow.scale.set(1.25, 1.05, 1);
  butlerDesk.group.add(butlerGlow);
  group.add(butlerDesk.group);

  // =========================================================================
  // 4. R6 次级微细节：潮湿石缝幽苔、年份铜牌、防潮垂旗与散落碎石/软木塞
  // =========================================================================

  // 4a. 石缝潮湿暗绿幽苔簇（克制暗苔色调 0x365240，绝无荧光粉或刺眼亮绿）
  const mossClumpSpots = [
    { x: -13.55, z: -4.65, w: 0.72, h: 0.34, seed: 31 },
    { x: -8.15, z: -4.68, w: 0.68, h: 0.30, seed: 47 },
    { x: -2.85, z: -4.62, w: 0.64, h: 0.28, seed: 59 },
    { x: 2.55, z: -4.65, w: 0.70, h: 0.32, seed: 73 },
    { x: 12.15, z: -4.65, w: 0.66, h: 0.30, seed: 89 },
  ];
  const mossClusters = [];
  for (let i = 0; i < mossClumpSpots.length; i++) {
    const ms = mossClumpSpots[i];
    const tuft = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'ivy',
      width: ms.w,
      height: ms.h,
      depth: 0.44,
      layers: 5,
      color: 0x365240,
      swayAmp: 0.012,
      withShadow: true,
      seed: ms.seed,
    });
    tuft.position.set(ms.x, 0, ms.z);
    group.add(tuft);
    mossClusters.push(tuft);
  }

  // 4b. 巨型橡木桶年份铜牌（3 处：通过实心锻铁支架与马鞍抱箍牢牢铆接于桶前铁箍顶沿，零悬浮！）
  const plaqueGeo = tracker.geo(new THREE.BoxGeometry(0.74, 0.23, 0.030));
  const plaqueFaceGeo = tracker.geo(new THREE.PlaneGeometry(0.70, 0.20));
  const bracketPostGeo = tracker.geo(new THREE.BoxGeometry(0.036, 0.22, 0.032));
  const bracketFootGeo = tracker.geo(new THREE.BoxGeometry(0.075, 0.036, 0.14));
  const bracketRivetGeo = tracker.geo(new THREE.SphereGeometry(0.012, 6, 6));
  [
    { x: -10.59, y: 1.95, z: -3.13, ry: 0.12, title: '1184 · 霜果陈酿', sub: 'Vesteria Reserve' },
    { x: -4.80, y: 2.09, z: -2.55, ry: 0.0, title: '1191 · 琥珀白兰地', sub: 'Cellar Vault IV' },
    { x: -2.12, y: 1.91, z: -3.17, ry: -0.08, title: '1198 · 生辰冰酒', sub: 'Frost Vintage' },
  ].forEach((pq) => {
    const pg = new THREE.Group();
    pg.position.set(pq.x, pq.y, pq.z);
    pg.rotation.y = pq.ry;

    // 铜牌本体与铭文面板
    const frame = new THREE.Mesh(plaqueGeo, mats.antiqueBrass);
    pg.add(frame);
    const tex = makePlaqueTex(pq.title, pq.sub);
    const face = new THREE.Mesh(
      plaqueFaceGeo,
      tracker.mat(new THREE.MeshStandardMaterial({
        map: tex,
        color: tex ? 0xffffff : 0x3b2b1a,
        roughness: 0.36,
        metalness: 0.42,
      }))
    );
    face.position.z = 0.017;
    pg.add(face);

    // 两侧锻铁支脚、抱箍卡座与黄铜铆钉（直接向下铆接至橡木桶前铁箍）
    [-0.24, 0.24].forEach((bx) => {
      const post = new THREE.Mesh(bracketPostGeo, mats.wroughtIron);
      post.position.set(bx, -0.14, -0.022);
      const foot = new THREE.Mesh(bracketFootGeo, mats.wroughtIron);
      foot.position.set(bx, -0.235, -0.068);
      const rvTop = new THREE.Mesh(bracketRivetGeo, mats.antiqueBrass);
      rvTop.position.set(bx, -0.05, 0.016);
      const rvBot = new THREE.Mesh(bracketRivetGeo, mats.antiqueBrass);
      rvBot.position.set(bx, -0.215, -0.04);
      pg.add(post, foot, rvTop, rvBot);
    });
    // 背部横连锻铁筋条
    const crossBar = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.56, 0.032, 0.022)),
      mats.wroughtIron
    );
    crossBar.position.set(0, -0.14, -0.026);
    pg.add(crossBar);

    group.add(pg);
  });

  // 4d. 地坪潮湿碎石块（H.createGroundScatterCluster）与散落软木塞单批次实例化群
  const pebbleZones = [
    { x: -13.2, z: -0.6, w: 2.2, d: 2.4, count: 14, seed: 101 },
    { x: -5.4, z: -2.2, w: 2.6, d: 1.2, count: 12, seed: 113 },
    { x: 4.1, z: -2.2, w: 2.4, d: 1.2, count: 12, seed: 127 },
    { x: 11.8, z: -1.1, w: 2.2, d: 2.2, count: 16, seed: 139 },
  ];
  for (let i = 0; i < pebbleZones.length; i++) {
    const pz = pebbleZones[i];
    const pc = H.createGroundScatterCluster(tracker, {
      type: 'pebbles',
      count: pz.count,
      width: pz.w,
      depth: pz.d,
      scale: 0.62,
      color: 0x627084,
      y: 0.012,
      seed: pz.seed,
    });
    pc.position.set(pz.x, 0, pz.z);
    group.add(pc);
  }

  // 品酒台与核心橡木桶旁散落软木塞与细木屑（单次 DrawCall InstancedMesh）
  {
    const scatterCorks = new THREE.InstancedMesh(corkGeo, mats.cork, 18);
    const dummy = new THREE.Object3D();
    const spots = [
      [-3.55, 2.55], [-3.22, 2.48], [-2.42, 2.52], [-2.14, 2.62], [-2.75, 3.36],
      [-5.35, -2.05], [-4.42, -2.18], [-4.95, -2.42], [-4.25, -2.55],
      [0.82, -2.24], [1.46, -2.35], [1.28, -2.18],
      [6.55, -2.15], [7.42, -2.18], [-8.25, -2.12], [-9.22, -2.24],
      [-3.88, 2.56], [-1.98, 2.44],
    ];
    for (let i = 0; i < spots.length; i++) {
      dummy.position.set(spots[i][0], 0.016, spots[i][1]);
      dummy.rotation.set(Math.PI * 0.5, i * 1.17, (i % 3) * 0.4);
      const sc = 0.85 + (i % 4) * 0.14;
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      scatterCorks.setMatrixAt(i, dummy.matrix);
    }
    scatterCorks.instanceMatrix.needsUpdate = true;
    group.add(scatterCorks);
  }

  // =========================================================================
  // 5. R7 地窖柔和微尘（细微暖光/灰尘光粒，彻底告别刺眼大雪花光斑）
  // =========================================================================
  const moteDensity = isSoftware ? 0.55 : 0.85;
  const dustSpecs = [
    { x: -2.85, y: 1.75, z: 2.35, w: 2.6, h: 2.6, d: 2.0, count: 24, colors: [0xffe4b5, 0xf5deb3, 0xe2e8f0], seed: 809 },
    { x: 5.85, y: 2.15, z: -2.45, w: 3.0, h: 3.2, d: 2.2, count: 26, colors: [0xf5deb3, 0xcbd5e1, 0xbae6fd], seed: 827 },
    { x: 0.10, y: 1.65, z: 0.45, w: 4.0, h: 2.4, d: 2.8, count: 24, colors: [0xffe4b5, 0xe2e8f0, 0xf8fafc], seed: 853 },
  ];
  const dustMotes = [];
  for (let i = 0; i < dustSpecs.length; i++) {
    const ds = dustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(ds.count * moteDensity),
      width: ds.w,
      height: ds.h,
      depth: ds.d,
      colors: ds.colors,
      size: 11,
      opacity: 0.34,
      speed: 0.18,
      seed: ds.seed,
    });
    dm.group.position.set(ds.x, ds.y, ds.z);
    group.add(dm.group);
    dustMotes.push(dm);
  }

  // =========================================================================
  // 6. R8 新增 2 处原著感 [E] 微交互（严避既有 5 处交互与 3 处出口）
  // =========================================================================
  const state = {
    iceWineIdx: 0,
    iceWinePulse: 0,
    butlerIdx: 0,
    butlerPulse: 0,
  };

  const interactDefs = [
    {
      id: 'vintage_ice_wine_tasting',
      label: '查验蜡封密藏冰霜葡萄酒瓶',
      prompt: '按 [E] 查验蜡封密藏冰霜葡萄酒瓶',
      x: -2.85,
      z: 1.92,
      radius: 1.55,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = ICE_WINE_NOTES[state.iceWineIdx % ICE_WINE_NOTES.length];
        state.iceWineIdx += 1;
        state.iceWinePulse = 1.0;
        if (api && typeof api.playSfx === 'function') api.playSfx('crystal');
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.4, x: -2.85, y: 1.25, z: 2.96 });
        }
        if (api && typeof api.notify === 'function') api.notify(msg, 4800);
      },
    },
    {
      id: 'butler_cellar_notes',
      label: '核对老管家的地下密窖巡检手记',
      prompt: '按 [E] 核对老管家的地下密窖巡检手记',
      x: 7.05,
      z: -1.25,
      radius: 1.55,
      markerColor: 0xe5c16b,
      onInteract(api) {
        const msg = BUTLER_NOTES[state.butlerIdx % BUTLER_NOTES.length];
        state.butlerIdx += 1;
        state.butlerPulse = 1.0;
        if (api && typeof api.playSfx === 'function') api.playSfx('paper');
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffd68a, intensity: 4.0, x: 7.05, y: 1.35, z: -2.55 });
        }
        if (api && typeof api.notify === 'function') api.notify(msg, 4800);
      },
    },
  ];

  // 隐藏所有悬浮八面体标记，地面星环仅在玩家靠近 <= 2.6m 时柔和渐显
  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(d.x, 0, d.z);
    let ringMesh = null;
    for (let c = 0; c < mk.group.children.length; c++) {
      const ch = mk.group.children[c];
      if (!ch || !ch.geometry) continue;
      if (ch.geometry.type === 'OctahedronGeometry') {
        ch.visible = false;
      } else if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
        ringMesh = ch;
        ch.visible = false;
        ch.material.uniforms.uOpacity.value = 0;
      }
    }
    group.add(mk.group);
    interactMarkers.push({ mk, ringMesh, x: d.x, z: d.z });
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
  // 7. 零 GC 实时帧更新
  // =========================================================================
  const cellarEnv = {
    sunFactor: 0.0,
    duskFactor: 0.25,
    nightFactor: 0.85,
    fogDensity: 0.45,
    windStrength: 0.18,
  };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || cellarEnv;
    const px = typeof e.playerX === 'number' ? e.playerX : 0;
    const pz = typeof e.playerZ === 'number' ? e.playerZ : 0.6;

    cellarEnv.sunFactor = e.sunFactor || 0;
    cellarEnv.duskFactor = Math.max(e.duskFactor || 0, 0.35);
    cellarEnv.nightFactor = Math.max(e.nightFactor || 0, 0.65);
    cellarEnv.fogDensity = e.fogDensity || 0;
    cellarEnv.windStrength = e.windStrength !== undefined ? e.windStrength : 0.18;

    // 7a. 柔羽火把焰实时同步 cellar.js 火把点光强弱（含点亮深窟火把与烘干石碑联动）
    for (let i = 0; i < softFlameEntries.length; i++) {
      const sf = softFlameEntries[i];
      const power = sf.light ? THREE.MathUtils.clamp(sf.light.intensity / 3.25, 0, 1.45) : 0.9;
      sf.group.visible = power > 0.04;
      if (sf.group.visible) {
        sf.mat.uniforms.uTime.value = elapsed;
        sf.mat.uniforms.uPower.value = power;
        const pulse = 0.90 + 0.10 * Math.sin(elapsed * 8.6 + sf.phase);
        sf.haloMat.opacity = Math.min(0.65, 0.38 * power * pulse);
        const hs = 1.25 + 0.35 * power * pulse;
        sf.halo.scale.set(hs, hs * 1.12, 1);
      }
    }

    // 7b. 石墩锻铁壁灯与桌面黄铜防风油灯微光呼吸
    for (let i = 0; i < wallSconces.length; i++) {
      const ws = wallSconces[i];
      const flicker = 0.92 + 0.08 * Math.sin(elapsed * 6.4 + ws.phase) + 0.04 * Math.cos(elapsed * 11.2 + ws.phase);
      ws.lanternG.rotation.z = Math.sin(elapsed * 0.9 + ws.phase) * 0.014;
      ws.glowMat.opacity = 0.25 * flicker;
      if (ws.ptLight) ws.ptLight.intensity = 1.85 * flicker;
    }
    if (tableLampLight) {
      const lf = 0.92 + 0.08 * Math.sin(elapsed * 8.4 + 1.7);
      tableLampLight.intensity = 1.48 * lf;
    }

    // 7c. 石缝幽苔微摆
    for (let i = 0; i < mossClusters.length; i++) {
      mossClusters[i].sway(elapsed + i * 0.7, 0.25);
    }

    // 7d. 体积光尘、子组件动画与近距渐显地面星环更新（玩家 > 2.6m 完全隐藏）
    for (let i = 0; i < dustMotes.length; i++) {
      dustMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      const dist = Math.hypot(px - im.x, pz - im.z);
      if (dist > 2.6) {
        if (im.ringMesh) {
          im.ringMesh.visible = false;
          im.ringMesh.material.uniforms.uOpacity.value = 0;
        }
      } else {
        im.mk.update(elapsed + i * 0.9);
        if (im.ringMesh) {
          const fade = THREE.MathUtils.smoothstep(2.6 - dist, 0.0, 1.3);
          im.ringMesh.visible = fade > 0.01;
          im.ringMesh.material.uniforms.uOpacity.value *= fade;
        }
      }
    }

    // 7e. 两处新增 [E] 互动柔光脉动衰减
    if (state.iceWinePulse > 0.001) {
      state.iceWinePulse = Math.max(0, state.iceWinePulse - safeDt * 0.72);
      const p = Math.sin(state.iceWinePulse * Math.PI);
      iceWineAuraMat.opacity = 0.12 + p * 0.45;
      const sc = 0.85 + p * 0.52;
      iceWineAura.scale.set(sc, sc * 1.15, 1);
      mats.glassIceWine.emissiveIntensity = 0.08 + p * 0.48;
    } else {
      iceWineAuraMat.opacity = 0.10 + 0.03 * Math.sin(elapsed * 2.4);
      mats.glassIceWine.emissiveIntensity = 0.08;
    }

    if (state.butlerPulse > 0.001) {
      state.butlerPulse = Math.max(0, state.butlerPulse - safeDt * 0.72);
      const p = Math.sin(state.butlerPulse * Math.PI);
      butlerGlowMat.opacity = p * 0.42;
      const sc = 1.10 + (1.0 - state.butlerPulse) * 0.36;
      butlerGlow.scale.set(sc, sc * 0.85, 1);
    } else if (butlerGlowMat.opacity > 0) {
      butlerGlowMat.opacity = 0;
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
    interactables,
    dispose,
  };
}
