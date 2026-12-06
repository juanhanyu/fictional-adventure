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

  function hideTemporarily(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prevVisible; });
  }

  // =========================================================================
  // 0. 审图纠偏：
  //    (a) P1-2：可逆隐藏 cellar.js 6 支壁挂火把硬边圆锥焰 + 原火把 halo Sprite，
  //        杜绝双层 AdditiveBlending 过曝，仅保留单层收敛 warmHalo（0.30..0.44）；
  //    (b) P1-1：可逆隐藏原简陋方块 ledgerStand 及 5 座裸方块木箱，原位替换为
  //        车削桌腿账簿台与带板条/铁箍角件/酒瓶的精雕木条箱，dispose() 100% 复原。
  // =========================================================================
  const RAW_CRATE_SPECS = [
    { x: -11.8, y: 0.36, z: -2.8, w: 0.72, h: 0.72, d: 0.72, ry: 0.2, variant: 'sealed_ice', code: 'LOT-I · 1184' },
    { x: 9.4, y: 0.38, z: -3.55, w: 0.82, h: 0.76, d: 0.74, ry: -0.18, variant: 'open_bottles_large', code: 'RESERVE · VI' },
    { x: 10.25, y: 0.32, z: -3.75, w: 0.64, h: 0.64, d: 0.64, ry: 0.28, variant: 'branded_amber', code: 'BRANDY · 1191' },
    { x: -13.4, y: 0.24, z: 3.85, w: 0.58, h: 0.48, d: 0.52, ry: 0.35, variant: 'fg_open_left', code: 'VESTERIA · IV' },
    { x: 11.4, y: 0.22, z: 4.05, w: 0.56, h: 0.44, d: 0.50, ry: -0.28, variant: 'fg_open_right', code: 'FROST · 1198' },
  ];

  const torchFlameBindings = [];
  let ledgerCandlePos = null;
  let hiddenOldLedger = false;
  const hiddenCrateSet = new Set();

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const seenTorchGroups = new Set();
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj) return;

      // 优先探测并可逆隐藏旧简陋账簿台 ledgerStand
      if (!hiddenOldLedger) {
        if (obj.name === 'cellar_ledger_stand') {
          hideTemporarily(obj);
          hiddenOldLedger = true;
          return;
        }
        if (obj.isGroup && obj !== built.group) {
          obj.getWorldPosition(tmpWorld);
          if (Math.abs(tmpWorld.x - (-8.8)) < 0.12 && Math.abs(tmpWorld.z - (-2.65)) < 0.12 && Math.abs(tmpWorld.y) < 0.12) {
            hideTemporarily(obj);
            hiddenOldLedger = true;
            return;
          }
        }
      }

      if (!obj.isMesh || !obj.geometry || !obj.material) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};

      // 探测并可逆隐藏 5 座裸方块木箱
      if (gType === 'BoxGeometry') {
        if (obj.name && obj.name.startsWith('cellar_raw_crate_')) {
          if (!hiddenCrateSet.has(obj)) {
            hiddenCrateSet.add(obj);
            hideTemporarily(obj);
          }
          return;
        }
        obj.getWorldPosition(tmpWorld);
        for (let ci = 0; ci < RAW_CRATE_SPECS.length; ci++) {
          const cs = RAW_CRATE_SPECS[ci];
          if (
            Math.abs(tmpWorld.x - cs.x) < 0.08 &&
            Math.abs(tmpWorld.y - cs.y) < 0.08 &&
            Math.abs(tmpWorld.z - cs.z) < 0.08 &&
            Math.abs((p.width || 0) - cs.w) < 0.06 &&
            Math.abs((p.height || 0) - cs.h) < 0.06
          ) {
            if (!hiddenCrateSet.has(obj)) {
              hiddenCrateSet.add(obj);
              hideTemporarily(obj);
            }
            return;
          }
        }
      }

      if (gType !== 'ConeGeometry') return;
      const colHex = obj.material.color ? obj.material.color.getHex() : -1;

      // 识别 6 支壁挂火把的三层硬边圆锥焰（0xff4500 / 0xff9800 / 0xfff0a0）并同步隐藏原火把 halo Sprite
      if (colHex === 0xff4500 || colHex === 0xff9800 || colHex === 0xfff0a0) {
        const prevMatVis = obj.material.visible;
        obj.material.visible = false;
        restorers.push(() => { obj.material.visible = prevMatVis; });

        const parentG = obj.parent;
        if (parentG && !seenTorchGroups.has(parentG)) {
          seenTorchGroups.add(parentG);
          let siblingLight = null;
          for (let i = 0; i < parentG.children.length; i++) {
            const ch = parentG.children[i];
            if (!ch) continue;
            if (ch.isPointLight && !siblingLight) {
              siblingLight = ch;
            }
            // P1-2：同步可逆隐藏 cellar.js 原火把 halo Sprite，彻底消除双层光晕叠加过曝
            if (ch.isSprite || ch.name === 'cellar_torch_base_halo') {
              hideTemporarily(ch);
              if (ch.material) {
                const prevHaloMatVis = ch.material.visible;
                ch.material.visible = false;
                restorers.push(() => { ch.material.visible = prevHaloMatVis; });
              }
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

      // 兜底：若未能整体隐藏旧 ledgerStand，再单独隐藏其旧蜡烛硬边圆锥焰
      if (!hiddenOldLedger && colHex === 0xffdf78 && Math.abs((p.radius || 0) - 0.038) < 0.012) {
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

          vec3 outerCol = vec3(0.96, 0.33, 0.06);
          vec3 midCol = vec3(0.98, 0.65, 0.18);
          vec3 innerCol = vec3(1.0, 0.90, 0.66);
          vec3 col = mix(outerCol, midCol, smoothstep(0.15, 0.75, body));
          col = mix(col, innerCol, core * 0.78);
          float alpha = clamp((body * 0.62 + core * 0.34) * min(1.10, uPower), 0.0, 0.80);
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
      color: 0xff9d42,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const warmHalo = new THREE.Sprite(warmHaloMat);
    warmHalo.position.y = -0.02;
    warmHalo.scale.set(1.26, 1.40, 1);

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
  const softCandleFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf2cf84 }));

  function createSoftCandleFlame(posVec, phaseOffset = 0) {
    const cg = new THREE.Group();
    cg.position.copy(posVec);
    const wickFlame = new THREE.Mesh(teardropGeo, softCandleFlameMat);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xf5b95e,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.048;
    halo.scale.set(0.50, 0.56, 1);
    cg.add(wickFlame, halo);
    updaters.push((dt, elapsed) => {
      const f = 0.90 + 0.14 * Math.sin(elapsed * 9.5 + phaseOffset) + 0.06 * Math.cos(elapsed * 15.2 + phaseOffset);
      wickFlame.scale.set(0.95, f, 0.95);
      haloMat.opacity = 0.30 * f;
    });
    return cg;
  }

  if (!hiddenOldLedger && ledgerCandlePos) {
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
  const cobbleBump = worldTex && worldTex.bumps ? worldTex.bumps.cobble : null;
  const cobbleRough = worldTex && worldTex.roughness ? worldTex.roughness.cobble : null;
  const darkWoodMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;

  /** P1-3：立式小酒桶加厚圆木桌板高清拼板木纹 + 拼缝凹槽 bumpMap + roughnessMap（零塑料飞盘感） */
  function createCaskTabletopTextures() {
    if (typeof document === 'undefined' || !document.createElement) {
      return { map: null, bumpMap: null, roughnessMap: null };
    }
    const sz = 512;
    const colC = document.createElement('canvas');
    colC.width = sz; colC.height = sz;
    const g = colC.getContext('2d');

    const bumpC = document.createElement('canvas');
    bumpC.width = sz; bumpC.height = sz;
    const bg = bumpC.getContext('2d');

    const roughC = document.createElement('canvas');
    roughC.width = sz; roughC.height = sz;
    const rg = roughC.getContext('2d');
    if (!g || !bg || !rg) return { map: null, bumpMap: null, roughnessMap: null };

    let s = 91453;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };

    g.fillStyle = '#472a18';
    g.fillRect(0, 0, sz, sz);
    bg.fillStyle = '#8a8a8a';
    bg.fillRect(0, 0, sz, sz);
    rg.fillStyle = '#b4b4b4';
    rg.fillRect(0, 0, sz, sz);

    // 7 条拼接厚橡木桌板 + 木纹纤维 + 深色拼板槽缝 + 边缘微斜高光
    const planks = 7;
    const pw = sz / planks;
    for (let i = 0; i < planks; i++) {
      const x = i * pw;
      const d = (rand() - 0.5) * 26;
      const r = Math.min(148, Math.max(54, 96 + d));
      const gr = Math.min(102, Math.max(32, 60 + d * 0.68));
      const b = Math.min(68, Math.max(18, 36 + d * 0.45));
      g.fillStyle = `rgb(${r | 0},${gr | 0},${b | 0})`;
      g.fillRect(x + 2, 0, pw - 4, sz);

      const roughTone = (165 + (rand() - 0.5) * 32) | 0;
      rg.fillStyle = `rgb(${roughTone},${roughTone},${roughTone})`;
      rg.fillRect(x + 2, 0, pw - 4, sz);

      // 细腻顺纹木纤维与弧形年轮暗带
      for (let k = 0; k < 34; k++) {
        const fx = x + 3 + rand() * (pw - 6);
        const alpha = 0.06 + rand() * 0.12;
        g.fillStyle = rand() > 0.35 ? `rgba(28, 13, 6, ${alpha.toFixed(3)})` : `rgba(168, 120, 74, ${(alpha * 0.55).toFixed(3)})`;
        g.fillRect(fx, 0, 1.0 + rand() * 1.6, sz);
        bg.fillStyle = rand() > 0.5 ? 'rgba(155,155,155,0.22)' : 'rgba(95,95,95,0.22)';
        bg.fillRect(fx, 0, 1.4, sz);
      }

      // 木板拼缝凹槽（深暗缝隙 + 两侧微倒角亮线 + 对应深凹 bump & 高粗糙度）
      if (i > 0) {
        g.fillStyle = 'rgba(16, 7, 3, 0.86)';
        g.fillRect(x - 1.8, 0, 3.6, sz);
        g.fillStyle = 'rgba(176, 128, 80, 0.18)';
        g.fillRect(x + 1.8, 0, 1.6, sz);
        bg.fillStyle = '#1c1c1c';
        bg.fillRect(x - 2.0, 0, 4.0, sz);
        rg.fillStyle = '#f0f0f0';
        rg.fillRect(x - 2.5, 0, 5.0, sz);
      }
    }

    // 外圈岁月包浆压暗与细微倒角高光环（让圆形桌板边缘立体厚重）
    const edgeAo = g.createRadialGradient(256, 256, 150, 256, 256, 256);
    edgeAo.addColorStop(0.0, 'rgba(0,0,0,0)');
    edgeAo.addColorStop(0.78, 'rgba(20, 9, 4, 0.16)');
    edgeAo.addColorStop(0.93, 'rgba(145, 102, 60, 0.12)');
    edgeAo.addColorStop(1.0, 'rgba(12, 5, 2, 0.58)');
    g.fillStyle = edgeAo;
    g.fillRect(0, 0, sz, sz);

    // 淡雅古铜酒渍印圈（真实酒窖试酒台故事感）
    g.strokeStyle = 'rgba(72, 16, 22, 0.24)';
    g.lineWidth = 4.5;
    g.beginPath();
    g.arc(320, 315, 34, 0, Math.PI * 2);
    g.stroke();

    const mapTex = new THREE.CanvasTexture(colC);
    if ('SRGBColorSpace' in THREE) mapTex.colorSpace = THREE.SRGBColorSpace;
    mapTex.anisotropy = 4;
    mapTex.needsUpdate = true;

    const bumpTex = new THREE.CanvasTexture(bumpC);
    bumpTex.anisotropy = 4;
    bumpTex.needsUpdate = true;

    const roughTex = new THREE.CanvasTexture(roughC);
    roughTex.anisotropy = 4;
    roughTex.needsUpdate = true;

    return {
      map: tracker.tex(mapTex),
      bumpMap: tracker.tex(bumpTex),
      roughnessMap: tracker.tex(roughTex),
    };
  }

  /** 立式试酒小木桶桶身竖拼橡木板贴图 */
  function createCaskStaveTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 256;
    const c = document.createElement('canvas');
    c.width = sz; c.height = sz;
    const g = c.getContext('2d');
    if (!g) return null;
    let s = 33817;
    const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

    g.fillStyle = '#3f2414';
    g.fillRect(0, 0, sz, sz);
    const staves = 14;
    const sw = sz / staves;
    for (let i = 0; i < staves; i++) {
      const x = i * sw;
      const d = (rand() - 0.5) * 24;
      g.fillStyle = `rgb(${(88 + d) | 0},${(53 + d * 0.7) | 0},${(31 + d * 0.5) | 0})`;
      g.fillRect(x + 1, 0, sw - 2, sz);
      for (let k = 0; k < 10; k++) {
        g.fillStyle = `rgba(20, 9, 4, ${(0.07 + rand() * 0.1).toFixed(3)})`;
        g.fillRect(x + 2 + rand() * (sw - 4), 0, 1.2, sz);
      }
      g.fillStyle = 'rgba(14, 6, 3, 0.78)';
      g.fillRect(x, 0, 1.6, sz);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const caskTopTexPack = createCaskTabletopTextures();
  const caskStaveTex = createCaskStaveTex();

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
      color: 0x966d46,
      roughness: 0.91,
      metalness: 0.02,
      envMapIntensity: 0.42,
    })),
    agedFloorCork: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x765134,
      roughness: 0.93,
      metalness: 0.02,
      envMapIntensity: 0.34,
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
    // P2：压低壁挂灯笼灯芯最中心自发光峰值（<= 1.15 防极小区域死白，保留温润琥珀暖光）
    lanternAmberGlass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2be74,
      emissive: new THREE.Color(0xe8882c),
      emissiveIntensity: 0.92,
      roughness: 0.28,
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
  const sconceArmGeo = tracker.geo(new THREE.TubeGeometry(sconceBracketCurve, 14, 0.022, 7, false));
  const sconceScrollGeo = tracker.geo(new THREE.TubeGeometry(sconceScrollCurve, 12, 0.016, 6, false));
  const sconceBackGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.48, 0.04));
  const sconceAnchorBeamGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.22, 0.22));
  const sconceRoofGeo = tracker.geo(new THREE.ConeGeometry(0.17, 0.15, 6));
  const sconceBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.07, 0.08, 6));
  const sconceGlassGeo = tracker.geo(new THREE.CylinderGeometry(0.125, 0.095, 0.28, 6));
  const sconceStrutGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.30, 5));

  const wallSconces = [];
  function createPierWallSconce({ x, y, z, rotY = 0, withLight = false, phase = 0, name = '' }) {
    const sg = new THREE.Group();
    if (name) sg.name = name;
    sg.position.set(x, y, z);
    sg.rotation.y = rotY;

    const anchorBeam = new THREE.Mesh(sconceAnchorBeamGeo, mats.wroughtIron);
    anchorBeam.position.set(0, 0, -0.10);
    const plate = new THREE.Mesh(sconceBackGeo, mats.wroughtIron);
    const arm = new THREE.Mesh(sconceArmGeo, mats.wroughtIron);
    const scroll = new THREE.Mesh(sconceScrollGeo, mats.wroughtIron);
    sg.add(anchorBeam, plate, arm, scroll);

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
      color: 0xf5a650,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glow = new THREE.Sprite(glowMat);
    glow.position.y = -0.10;
    glow.scale.set(0.68, 0.74, 1);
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

  // 壁灯 #1：安置于中左石墩 Pier 2 上段正面（锚固钢梁深入石墩 0.20m，零遮挡巨桶，PointLight #1/2）
  createPierWallSconce({ x: -3.4, y: 4.30, z: -4.83, rotY: 0, withLight: !isSoftware, phase: 0.4, name: 'cellar_pier_sconce_2' });
  // 壁灯 #2：安置于东侧石墩 Pier 4 左侧石面（锚固钢梁深入石墩 0.20m），斜映初代公爵石碑与管家手记台（0 PointLight）
  createPierWallSconce({ x: 6.91, y: 2.90, z: -5.22, rotY: -Math.PI * 0.5, withLight: false, phase: 2.1, name: 'cellar_pier_sconce_4' });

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

  function createVintageBottle({ kind = 'ice', scale = 1.0, withShadow = true } = {}) {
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
    if (withShadow) {
      bg.add(H.createContactShadowDecal(tracker, { w: 0.16, d: 0.16, opacity: 0.34, y: 0.004 }));
    }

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

  // 两只银质品酒高脚杯（冰酒清浅冰青 + 红酿宝石红，与其余桌面道具严守 >= 0.08m 净距）
  const gobletIce = createSilverGoblet({ wineColor: 0xbae6fd, scale: 1.02 });
  gobletIce.name = 'cellar_tasting_goblet_ice';
  gobletIce.position.set(-0.08, tY, 0.15);
  const gobletRuby = createSilverGoblet({ wineColor: 0x7c1129, scale: 1.02 });
  gobletRuby.name = 'cellar_tasting_goblet_ruby';
  gobletRuby.position.set(0.18, tY, 0.14);
  tastingTable.group.add(gobletIce, gobletRuby);

  // P1-4 修复：彻底清理原擦穿高脚杯底的红棕色悬翘细弯管 siphon；
  // 在黄铜试酒碟后方（距两只高脚杯底水平净距均 > 0.30m）规整平放银质品酒勺
  const saucer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.062, 0.016, 16)), mats.antiqueBrass);
  saucer.position.set(0.36, tY + 0.008, -0.10);
  const tastingSpoonG = new THREE.Group();
  tastingSpoonG.name = 'cellar_tasting_spoon';
  tastingSpoonG.position.set(0.32, tY + 0.007, -0.22);
  tastingSpoonG.rotation.y = 0.14;
  const spoonHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0042, 0.0052, 0.125, 8)), mats.silver);
  spoonHandle.rotation.z = Math.PI * 0.5;
  spoonHandle.position.x = -0.02;
  const spoonBowl = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 10, 8, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48)), mats.silver);
  spoonBowl.scale.set(1.25, 0.45, 0.92);
  spoonBowl.position.set(0.055, 0.004, 0);
  tastingSpoonG.add(spoonHandle, spoonBowl);
  tastingTable.group.add(saucer, tastingSpoonG);

  // P2-1 清理归位：密封火漆印章与圆润蓝蜡印记规整收纳于黄铜试酒碟内，彻底清除黑碗左下方孤立细小红蜡条
  const stampHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.012, 0.075, 10)), mats.oakTrim);
  stampHandle.position.set(0.35, tY + 0.052, -0.09);
  const stampHead = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.024, 0.022, 12)), mats.antiqueBrass);
  stampHead.position.set(0.35, tY + 0.018, -0.09);
  const waxDrop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.006, 12)), mats.waxIceBlue);
  waxDrop.position.set(0.39, tY + 0.018, -0.12);
  tastingTable.group.add(stampHandle, stampHead, waxDrop);

  // P1-4 修复：橡木软木塞篮（黑碗）左前移至 (0.42, tY, 0.165) 与右后角黄铜防风油灯 (0.68, tY, -0.155)
  // 拉开 Box3 实测水平净距 >= 0.10m（远超 0.08m 门槛，杜绝擦边与阴影重叠！）
  const basketG = new THREE.Group();
  basketG.name = 'cellar_tasting_cork_basket';
  basketG.position.set(0.42, tY, 0.165);
  const basketRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.118, 0.096, 0.100, 16, 1, true)), mats.darkOak);
  basketRim.position.y = 0.050;
  const basketBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.096, 0.096, 0.018, 16)), mats.darkOak);
  basketBot.position.y = 0.009;
  const basketHoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.116, 0.007, 6, 18)), mats.wroughtIron);
  basketHoop.rotation.x = Math.PI * 0.5;
  basketHoop.position.y = 0.098;
  basketG.add(basketRim, basketBot, basketHoop);
  const corkGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.015, 0.044, 8));
  for (let c = 0; c < 9; c++) {
    const ang = (c / 9) * Math.PI * 2;
    const rad = c === 0 ? 0 : 0.038 + (c % 2) * 0.024;
    const ck = new THREE.Mesh(corkGeo, mats.cork);
    ck.position.set(Math.cos(ang) * rad, 0.046 + (c % 3) * 0.014, Math.sin(ang) * rad);
    ck.rotation.set(0.4 + c * 0.5, ang, 0.8 + c * 0.3);
    basketG.add(ck);
  }
  const basketShadow = H.createContactShadowDecal(tracker, { w: 0.24, d: 0.24, opacity: 0.34, y: 0.004 });
  basketShadow.name = 'cellar_tasting_cork_basket_shadow';
  basketG.add(basketShadow);
  tastingTable.group.add(basketG);

  // 精工暖光黄铜桌面防风油灯（右后角 0.68, tY, -0.155，与黑碗拉开充足净距，PointLight #2/2）
  const tableLampG = new THREE.Group();
  tableLampG.name = 'cellar_tasting_brass_lamp';
  tableLampG.position.set(0.68, tY, -0.155);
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
  const lampShadow = H.createContactShadowDecal(tracker, { w: 0.20, d: 0.20, opacity: 0.36, y: 0.004 });
  lampShadow.name = 'cellar_tasting_brass_lamp_shadow';
  tableLampG.add(lampShadow);

  let tableLampLight = null;
  if (!isSoftware) {
    tableLampLight = new THREE.PointLight(0xffbd6b, 1.48, 7.0, 1.75);
    tableLampLight.position.set(0, 0.24, 0.04);
    tableLampG.add(tableLampLight);
  }
  tastingTable.group.add(tableLampG);

  // P2-1 修复：品酒桌下层隔板 4 支卧放酒瓶底部增补双深橡木防滚横档托架 + 瓶间木卡挡块（底贴搁板 y=0.248、顶托瓶腹 y=0.261 零悬空）
  const bottleCradleG = new THREE.Group();
  bottleCradleG.name = 'cellar_tasting_bottle_cradle_group';
  const cradleRailGeo = tracker.geo(new THREE.BoxGeometry(1.12, 0.016, 0.024));
  const cradleChockGeo = tracker.geo(new THREE.BoxGeometry(0.044, 0.026, 0.028));
  [
    { name: 'cellar_tasting_bottle_cradle_rail_back', z: -0.105 },
    { name: 'cellar_tasting_bottle_cradle_rail_front', z: 0.015 },
  ].forEach((railSpec) => {
    const rail = new THREE.Mesh(cradleRailGeo, mats.darkOak);
    rail.name = railSpec.name;
    rail.position.set(0, 0.256, railSpec.z);
    rail.castShadow = true;
    rail.receiveShadow = true;
    bottleCradleG.add(rail);

    [-0.54, -0.28, 0.0, 0.28, 0.54].forEach((cx) => {
      const chock = new THREE.Mesh(cradleChockGeo, mats.oakTrim);
      chock.position.set(cx, 0.261, railSpec.z);
      chock.receiveShadow = true;
      bottleCradleG.add(chock);
    });
  });
  tastingTable.group.add(bottleCradleG);

  // 桌面下层搁板卧放 4 瓶备酿琉璃酒瓶（稳卡于双木横档防滚托架中，关闭立式底影贴片避免 90° 竖片）
  [-0.42, -0.14, 0.14, 0.42].forEach((bx, bi) => {
    const sb = createVintageBottle({ kind: bi % 2 === 0 ? 'ruby' : 'amber', scale: 0.92, withShadow: false });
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

  // 2B. P0-1 & P1-3 修复：中景立式橡木试酒小桶台（1.15, 0, -2.68）
  //     - 加厚斜切倒角圆木拼板桌板（木板拼缝纹理 + bumpMap + roughnessMap + 锻铁外沿包箍与铜铆钉）
  //     - 黄金三角无穿模桌面陈设：高脚杯与书本水平净距 >= 0.09m，杯座/书本/酒瓶 100% 稳落于平顶 R=0.448m 内零悬空
  const caskStand = new THREE.Group();
  caskStand.name = 'cellar_upright_cask_stand';
  caskStand.position.set(1.15, 0, -2.68);

  const caskStaveMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: caskStaveTex ? 0xb59f8c : 0x563622,
    map: caskStaveTex || darkWoodMap || null,
    bumpMap: walnutBump,
    bumpScale: 0.028,
    roughnessMap: walnutRough,
    roughness: 0.76,
    metalness: 0.04,
  }));
  const caskTopFlatMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: caskTopTexPack.map ? 0xc2aa92 : 0x563622,
    map: caskTopTexPack.map || darkWoodMap || null,
    bumpMap: caskTopTexPack.bumpMap || walnutBump,
    bumpScale: 0.032,
    roughnessMap: caskTopTexPack.roughnessMap || walnutRough,
    roughness: 0.74,
    metalness: 0.04,
  }));

  function caskRadiusAtY(y) {
    const t = Math.max(0, Math.min(1, y / 0.88));
    return 0.32 + Math.sin(t * Math.PI) * 0.068;
  }
  const caskProfile = [new THREE.Vector2(0.002, 0.0), new THREE.Vector2(0.32, 0.0)];
  for (let s = 0; s <= 12; s++) {
    const y = (s / 12) * 0.88;
    caskProfile.push(new THREE.Vector2(caskRadiusAtY(y), y));
  }
  caskProfile.push(new THREE.Vector2(0.002, 0.88));
  const caskBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(caskProfile, 24)), caskStaveMat);
  caskBody.castShadow = true;
  caskBody.receiveShadow = true;

  // 加厚斜切倒角实木圆桌板（总厚 0.072m：下嵌木衬圈 + 斜坡承托 + 实木侧沿 + 上沿 45° 斜切倒角至平顶 R = 0.448m, y = 0.934）
  const caskTopY = 0.934;
  const caskTopFlatR = 0.448;
  const caskBevelRimProfile = [
    new THREE.Vector2(0.338, 0.862),
    new THREE.Vector2(0.352, 0.862),
    new THREE.Vector2(0.356, 0.878),
    new THREE.Vector2(0.454, 0.896),
    new THREE.Vector2(0.464, 0.902),
    new THREE.Vector2(0.464, 0.922),
    new THREE.Vector2(0.448, caskTopY),
    new THREE.Vector2(0.420, caskTopY - 0.001),
    new THREE.Vector2(0.420, 0.878),
    new THREE.Vector2(0.338, 0.878),
  ];
  const caskTopRim = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(caskBevelRimProfile, 32)), mats.darkOak);
  caskTopRim.name = 'cellar_cask_beveled_rim';
  caskTopRim.castShadow = true;
  caskTopRim.receiveShadow = true;

  // 独立平面 UV 圆形拼板顶盖（完美展现 7 块橡木拼缝与凹凸法线，杜绝极点拉丝与塑料飞盘感）
  const caskTopFlatGeo = tracker.geo(new THREE.CircleGeometry(caskTopFlatR, 32));
  caskTopFlatGeo.rotateX(-Math.PI * 0.5);
  const caskTopFlat = new THREE.Mesh(caskTopFlatGeo, caskTopFlatMat);
  caskTopFlat.name = 'cellar_cask_tabletop_surface';
  caskTopFlat.position.y = caskTopY;
  caskTopFlat.receiveShadow = true;
  caskTopFlat.userData = { flatRadius: caskTopFlatR, topY: caskTopY };

  // 圆木桌板外侧沿窄锻铁包边箍带 + 8 枚黄铜小铆钉
  const topIronBand = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.466, 0.466, 0.022, 32, 1, true)),
    mats.wroughtIron
  );
  topIronBand.position.y = 0.912;
  const topRivetGeo = tracker.geo(new THREE.SphereGeometry(0.0075, 6, 6));
  for (let r = 0; r < 8; r++) {
    const a = (r / 8) * Math.PI * 2;
    const rv = new THREE.Mesh(topRivetGeo, mats.antiqueBrass);
    rv.position.set(Math.cos(a) * 0.468, 0.912, Math.sin(a) * 0.468);
    caskStand.add(rv);
  }
  caskStand.add(caskBody, caskTopRim, caskTopFlat, topIronBand);

  // 4 道宽扁贴合桶腹斜率的锻铁箍圈（替代廉价圆管环）
  [0.12, 0.34, 0.58, 0.78].forEach((hy) => {
    const hw = 0.034;
    const rBot = caskRadiusAtY(hy - hw * 0.5) + 0.006;
    const rTop = caskRadiusAtY(hy + hw * 0.5) + 0.006;
    const hoop = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(rTop, rBot, hw, 24, 1, true)),
      mats.wroughtIron
    );
    hoop.position.y = hy;
    caskStand.add(hoop);
  });

  // 桌面黄金三角无穿模摆件（高脚杯在右前，书本在左后，冰酒瓶在左前，全量落于平顶 R=0.448m 内）
  const standBottle = createVintageBottle({ kind: 'ice', scale: 0.96 });
  standBottle.name = 'cellar_cask_bottle';
  standBottle.position.set(-0.23, caskTopY, 0.13);
  standBottle.rotation.y = 0.28;

  const standGoblet = createSilverGoblet({ wineColor: 0xbae6fd, scale: 0.96 });
  standGoblet.name = 'cellar_cask_goblet';
  standGoblet.position.set(0.22, caskTopY, 0.14);

  const standBooks = H.createDetailedBookstack(tracker, {
    count: 2,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.40,
    seed: 19,
    withShadow: true,
  });
  standBooks.name = 'cellar_cask_books';
  standBooks.position.set(-0.08, caskTopY, -0.15);
  standBooks.rotation.y = 0.14;

  caskStand.add(standBottle, standGoblet, standBooks);
  caskStand.add(H.createContactShadowDecal(tracker, { w: 0.86, d: 0.86, opacity: 0.36, y: 0.009 }));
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
  // 3B. P1-1 修复：精雕车削桌腿陈酿账簿台（原位替换 cellar.js 简陋方块 ledgerStand）
  //     位于 (-8.98, 0, -2.56)，与桶 #2 滴酒盆零干涉，完美呼应 [E] #5 翻阅陈酿录
  // =========================================================================
  const craftedLedger = createCellarOakTable({ width: 1.24, depth: 0.68, height: 0.94 });
  craftedLedger.group.name = 'cellar_crafted_ledger_stand';
  craftedLedger.group.position.set(-8.98, 0, -2.56);
  const lY = craftedLedger.surfaceY;

  // 橡木微倾读经书托座 + 精雕摊开皮面陈酿账簿（带动态微摆书签）
  const lecternBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.035, 0.36)), mats.oakTrim);
  lecternBase.position.set(-0.18, lY + 0.018, 0.02);
  lecternBase.rotation.y = 0.12;
  const lecternSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.022, 0.34)), mats.darkOak);
  lecternSlope.position.set(-0.18, lY + 0.056, 0.00);
  lecternSlope.rotation.set(0.16, 0.12, 0);
  const lecternLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.028, 0.024)), mats.antiqueBrass);
  lecternLip.position.set(-0.16, lY + 0.044, 0.16);
  lecternLip.rotation.y = 0.12;
  craftedLedger.group.add(lecternBase, lecternSlope, lecternLip);

  const ledgerBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.58,
    seed: 41,
    withShadow: true,
  });
  ledgerBooks.position.set(-0.18, lY + 0.068, 0.01);
  ledgerBooks.rotation.y = 0.12;
  craftedLedger.group.add(ledgerBooks);
  updaters.push((dt, elapsed) => { ledgerBooks.update(elapsed); });

  // 烟熏红琉璃醒酒瓶 + 银质高脚品酒杯
  const ledgerDecanterG = new THREE.Group();
  ledgerDecanterG.position.set(0.28, lY, -0.10);
  ledgerDecanterG.add(new THREE.Mesh(decanterGeo, mats.glassRuby));
  const ledgerStopper = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.028, 0)), mats.crystalClear);
  ledgerStopper.position.y = 0.292;
  ledgerDecanterG.add(ledgerStopper, H.createContactShadowDecal(tracker, { w: 0.22, d: 0.22, opacity: 0.34, y: 0.004 }));
  const ledgerGoblet = createSilverGoblet({ wineColor: 0x7c1129, scale: 0.96 });
  ledgerGoblet.position.set(0.22, lY, 0.14);
  craftedLedger.group.add(ledgerDecanterG, ledgerGoblet);

  // 车削黄铜矮烛台 + 白蜡烛 + 柔羽水滴烛焰（0 PointLight，防过曝）
  const lHolder = new THREE.Mesh(brassHolderGeo, mats.antiqueBrass);
  lHolder.position.set(0.45, lY, 0.12);
  const lCandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.021, 0.024, 0.15, 10)), mats.candleWax);
  lCandle.position.set(0.45, lY + 0.205, 0.12);
  const lFlame = createSoftCandleFlame(new THREE.Vector3(0.45, lY + 0.28, 0.12), 1.15);
  const lInkwell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.032, 0.048, 8)), mats.wroughtIron);
  lInkwell.position.set(0.44, lY + 0.024, -0.14);
  const lQuill = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.012, 0.21, 6)), mats.parchment);
  lQuill.position.set(0.48, lY + 0.115, -0.15);
  lQuill.rotation.z = -0.35;
  craftedLedger.group.add(lHolder, lCandle, lFlame, lInkwell, lQuill);

  // 下层搁板卧放 3 瓶年份备酿琉璃酒瓶
  [-0.32, 0.0, 0.32].forEach((bx, bi) => {
    const sb = createVintageBottle({ kind: bi === 0 ? 'ice' : bi === 1 ? 'ruby' : 'amber', scale: 0.88, withShadow: false });
    sb.rotation.x = Math.PI * 0.5;
    sb.position.set(bx, 0.315, -0.12);
    craftedLedger.group.add(sb);
  });
  group.add(craftedLedger.group);

  // =========================================================================
  // 3C. P1-1 修复：5 座精雕实木板条储酒箱（原位替换 cellar.js 5 座裸方块木箱）
  //     含真实板条缝隙、四角加厚木柱、八角锻铁包角铁件、加固铁箍、提环与蜡封琉璃酒瓶
  // =========================================================================
  const crateStrawMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8b6f42,
    roughness: 0.94,
    metalness: 0.02,
  }));
  const crateInnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26170d,
    roughness: 0.88,
    metalness: 0.04,
  }));
  const crateRingGeo = tracker.geo(new THREE.TorusGeometry(0.042, 0.0085, 6, 14));
  const crateRivetGeo = tracker.geo(new THREE.SphereGeometry(0.009, 6, 6));
  const strawStrandGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.008, 0.010));

  function createCraftedWineCrate(spec, idx) {
    const { w, h, d, variant, code } = spec;
    const isOpen = variant === 'open_bottles_large' || variant === 'fg_open_left' || variant === 'fg_open_right';
    const cg = new THREE.Group();
    cg.name = `cellar_crafted_crate_${idx}`;
    cg.position.set(spec.x, 0, spec.z);
    cg.rotation.y = spec.ry;

    const slatT = 0.022;
    const postS = 0.048;
    const footH = 0.024;
    const bodyH = h - footH;

    // 贴地双防潮橡木垫条
    const skidGeo = tracker.geo(new THREE.BoxGeometry(w - 0.04, footH, 0.065));
    [-d * 0.34, d * 0.34].forEach((sz) => {
      const skid = new THREE.Mesh(skidGeo, mats.oakTrim);
      skid.position.set(0, footH * 0.5, sz);
      cg.add(skid);
    });

    // 内缩深色木箱芯（封顶箱为完整内芯，敞口箱为空心底板+四内壁以容纳酒瓶）
    if (isOpen) {
      const innerBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.06, 0.028, d - 0.06)), crateInnerMat);
      innerBot.position.y = footH + 0.014;
      const wallFBGeo = tracker.geo(new THREE.BoxGeometry(w - 0.06, bodyH - 0.03, 0.018));
      const wallLRGeo = tracker.geo(new THREE.BoxGeometry(0.018, bodyH - 0.03, d - 0.08));
      [-1, 1].forEach((s) => {
        const wFB = new THREE.Mesh(wallFBGeo, crateInnerMat);
        wFB.position.set(0, footH + (bodyH - 0.03) * 0.5, s * (d * 0.5 - 0.032));
        const wLR = new THREE.Mesh(wallLRGeo, crateInnerMat);
        wLR.position.set(s * (w * 0.5 - 0.032), footH + (bodyH - 0.03) * 0.5, 0);
        cg.add(wFB, wLR);
      });
      cg.add(innerBot);
    } else {
      const core = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.052, bodyH - 0.024, d - 0.052)), crateInnerMat);
      core.position.y = footH + bodyH * 0.5;
      core.castShadow = true;
      core.receiveShadow = true;
      cg.add(core);
    }

    // 四角竖向加厚木立柱
    const postGeo = tracker.geo(new THREE.BoxGeometry(postS, bodyH, postS));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const post = new THREE.Mesh(postGeo, mats.oakTrim);
      post.position.set(sx * (w * 0.5 - postS * 0.5), footH + bodyH * 0.5, sz * (d * 0.5 - postS * 0.5));
      post.castShadow = true;
      cg.add(post);
    });

    // 四面水平橡木板条（带真实板缝凹凸立体感）
    const slatCount = bodyH >= 0.62 ? 4 : 3;
    const slatGap = 0.016;
    const slatH = (bodyH - slatGap * (slatCount + 1)) / slatCount;
    const slatFBGeo = tracker.geo(new THREE.BoxGeometry(w - 0.01, slatH, slatT));
    const slatLRGeo = tracker.geo(new THREE.BoxGeometry(slatT, slatH, d - 0.01));
    for (let si = 0; si < slatCount; si++) {
      const sy = footH + slatGap + slatH * 0.5 + si * (slatH + slatGap);
      [-1, 1].forEach((s) => {
        const sFB = new THREE.Mesh(slatFBGeo, si % 2 === 0 ? mats.darkOak : mats.oakTrim);
        sFB.position.set(0, sy, s * (d * 0.5 - slatT * 0.45));
        sFB.castShadow = true;
        sFB.receiveShadow = true;
        const sLR = new THREE.Mesh(slatLRGeo, si % 2 === 0 ? mats.darkOak : mats.oakTrim);
        sLR.position.set(s * (w * 0.5 - slatT * 0.45), sy, 0);
        sLR.castShadow = true;
        sLR.receiveShadow = true;
        cg.add(sFB, sLR);
      });
    }

    // 封顶箱增加顶部拼缝盖板木条
    if (!isOpen) {
      const lidPlanks = 3;
      const plankD = (d - 0.04) / lidPlanks;
      const lidGeo = tracker.geo(new THREE.BoxGeometry(w - 0.01, 0.024, plankD - 0.012));
      for (let li = 0; li < lidPlanks; li++) {
        const lz = -d * 0.5 + 0.02 + plankD * (li + 0.5);
        const lp = new THREE.Mesh(lidGeo, li === 1 ? mats.oakTrim : mats.darkOak);
        lp.position.set(0, h - 0.012, lz);
        lp.receiveShadow = true;
        cg.add(lp);
      }
    }

    // 八角锻铁 L 形包角加固铁件 + 锻铁铆钉 + 上下双道铁箍带
    const cornerArmXGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.044, 0.014));
    const cornerArmZGeo = tracker.geo(new THREE.BoxGeometry(0.014, 0.044, 0.10));
    const bandFBGeo = tracker.geo(new THREE.BoxGeometry(w + 0.012, 0.026, 0.010));
    const bandLRGeo = tracker.geo(new THREE.BoxGeometry(0.010, 0.026, d + 0.012));
    [footH + 0.045, h - 0.045].forEach((by) => {
      [-1, 1].forEach((s) => {
        const bFB = new THREE.Mesh(bandFBGeo, mats.wroughtIron);
        bFB.position.set(0, by, s * (d * 0.5 + 0.004));
        const bLR = new THREE.Mesh(bandLRGeo, mats.wroughtIron);
        bLR.position.set(s * (w * 0.5 + 0.004), by, 0);
        cg.add(bFB, bLR);
      });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
        const cX = new THREE.Mesh(cornerArmXGeo, mats.wroughtIron);
        cX.position.set(sx * (w * 0.5 - 0.042), by, sz * (d * 0.5 + 0.006));
        const cZ = new THREE.Mesh(cornerArmZGeo, mats.wroughtIron);
        cZ.position.set(sx * (w * 0.5 + 0.006), by, sz * (d * 0.5 - 0.042));
        const rv = new THREE.Mesh(crateRivetGeo, mats.antiqueBrass);
        rv.position.set(sx * (w * 0.5 - 0.028), by, sz * (d * 0.5 + 0.014));
        cg.add(cX, cZ, rv);
      });
    });

    // 两侧锻铁提手环 + 正面年份货牌
    [-1, 1].forEach((sx) => {
      const ring = new THREE.Mesh(crateRingGeo, mats.wroughtIron);
      ring.rotation.y = Math.PI * 0.5;
      ring.position.set(sx * (w * 0.5 + 0.016), footH + bodyH * 0.54, 0);
      cg.add(ring);
    });
    const crateLabelTex = makePlaqueTex('VESTERIA', code, {
      bgHex: '#2f1e13',
      borderHex: '#a98548',
      textHex: '#ebd9b5',
    });
    const crateLabel = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(Math.min(0.36, w * 0.54), 0.11)),
      tracker.mat(new THREE.MeshStandardMaterial({
        map: crateLabelTex,
        color: crateLabelTex ? 0xffffff : 0x3b2617,
        roughness: 0.72,
        metalness: 0.12,
      }))
    );
    crateLabel.position.set(0, footH + bodyH * 0.52, d * 0.5 + 0.012);
    cg.add(crateLabel);

    // 差异化叙事酒瓶与开箱细节
    if (variant === 'sealed_ice') {
      const topBottle = createVintageBottle({ kind: 'ice', scale: 0.94 });
      topBottle.position.set(-0.12, h, -0.04);
      topBottle.rotation.y = 0.42;
      const layBottle = createVintageBottle({ kind: 'ruby', scale: 0.92, withShadow: false });
      layBottle.rotation.set(Math.PI * 0.5, 0, -0.35);
      layBottle.position.set(0.14, h + 0.056, 0.08);
      cg.add(topBottle, layBottle);
    } else if (variant === 'open_bottles_large') {
      const trayY = h - 0.30;
      const tray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.09, 0.025, d - 0.09)), mats.oakTrim);
      tray.position.y = trayY;
      const divX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.09, 0.24, 0.016)), mats.oakTrim);
      divX.position.y = trayY + 0.13;
      const divZ1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.016, 0.24, d - 0.09)), mats.oakTrim);
      divZ1.position.set(-w * 0.16, trayY + 0.13, 0);
      const divZ2 = divZ1.clone();
      divZ2.position.x = w * 0.16;
      cg.add(tray, divX, divZ1, divZ2);

      const kinds = ['ruby', 'ice', 'amber', 'ice', 'ruby', 'amber'];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          const b = createVintageBottle({ kind: kinds[r * 3 + c], scale: 0.96 });
          b.position.set((c - 1) * 0.22, trayY + 0.012, (r - 0.5) * 0.24);
          b.rotation.y = (r * 3 + c) * 0.7;
          cg.add(b);
        }
      }
      // 斜靠箱侧的掀开木盖板（精确三角落底 y=0 且上沿紧靠木箱外壁，零浮空零穿箱）
      const lidLen = w * 0.48;
      const lidThick = 0.026;
      const lidTilt = 1.24;
      const lidHalfL = lidLen * 0.5;
      const lidHalfT = lidThick * 0.5;
      const lidCenterY = lidHalfL * Math.sin(lidTilt) + lidHalfT * Math.cos(lidTilt);
      const lidCenterX = -w * 0.5 - slatT * 0.5 - (lidHalfL * Math.cos(lidTilt) + lidHalfT * Math.sin(lidTilt));
      const leanLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(lidLen, lidThick, d * 0.90)), mats.darkOak);
      leanLid.position.set(lidCenterX, lidCenterY, 0.02);
      leanLid.rotation.z = lidTilt;
      cg.add(leanLid);
    } else if (variant === 'branded_amber') {
      const topBrandy = createVintageBottle({ kind: 'amber', scale: 0.96 });
      topBrandy.position.set(0.08, h, -0.06);
      const topGoblet = createSilverGoblet({ wineColor: 0x9a4d12, scale: 0.90 });
      topGoblet.position.set(-0.12, h, 0.10);
      cg.add(topBrandy, topGoblet);
      for (let k = 0; k < 4; k++) {
        const ck = new THREE.Mesh(corkGeo, mats.cork);
        ck.position.set(-0.16 + k * 0.06, h + 0.016, -0.14 + (k % 2) * 0.06);
        ck.rotation.set(Math.PI * 0.5, k * 0.9, 0.2);
        cg.add(ck);
      }
    } else if (variant === 'fg_open_left' || variant === 'fg_open_right') {
      const trayY = h - 0.28;
      const tray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.08, 0.022, d - 0.08)), mats.oakTrim);
      tray.position.y = trayY;
      const divX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.08, 0.21, 0.014)), mats.oakTrim);
      divX.position.y = trayY + 0.115;
      const divZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014, 0.21, d - 0.08)), mats.oakTrim);
      divZ.position.y = trayY + 0.115;
      cg.add(tray, divX, divZ);

      // 箱内防震稻草护垫丝条
      for (let st = 0; st < 8; st++) {
        const strand = new THREE.Mesh(strawStrandGeo, crateStrawMat);
        strand.position.set(((st % 4) - 1.5) * 0.09, trayY + 0.018 + (st % 2) * 0.01, (st < 4 ? -0.08 : 0.09));
        strand.rotation.set(0.08, st * 0.72, (st % 3 - 1) * 0.12);
        cg.add(strand);
      }

      if (variant === 'fg_open_left') {
        const spots = [
          [-0.12, -0.10, 'ice'],
          [0.12, -0.10, 'ruby'],
          [-0.12, 0.10, 'amber'],
          [0.12, 0.10, 'ice'],
        ];
        spots.forEach(([bx, bz, kind], bi) => {
          const b = createVintageBottle({ kind, scale: 0.92 });
          b.position.set(bx, trayY + 0.012, bz);
          b.rotation.y = bi * 0.85;
          cg.add(b);
        });
      } else {
        const b1 = createVintageBottle({ kind: 'ice', scale: 0.90 });
        b1.position.set(-0.11, trayY + 0.012, -0.09);
        const b2 = createVintageBottle({ kind: 'ruby', scale: 0.90 });
        b2.position.set(0.11, trayY + 0.012, -0.09);
        const b3 = createVintageBottle({ kind: 'amber', scale: 0.88 });
        b3.position.set(-0.04, trayY + 0.06, 0.09);
        b3.rotation.set(0.32, 0.4, -0.28);
        // 半搭箱沿的启开木条板
        const halfLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w * 0.96, 0.022, d * 0.34)), mats.darkOak);
        halfLid.position.set(0.04, h + 0.012, -d * 0.30);
        halfLid.rotation.y = 0.18;
        cg.add(b1, b2, b3, halfLid);
      }
    }

    return cg;
  }

  for (let ci = 0; ci < RAW_CRATE_SPECS.length; ci++) {
    group.add(createCraftedWineCrate(RAW_CRATE_SPECS[ci], ci));
  }

  // =========================================================================
  // 4. R6 次级微细节：潮湿石缝幽苔、年份铜牌、防潮垂旗与散落碎石/软木塞
  // =========================================================================

  // 4a. P1-2 协同：柱根石缝潮湿暗绿幽苔簇（收敛退靠石墩墙根 z = -4.82，与 near.js 柱脚立体湿润青灰垫石错落衔接不遮盖！）
  const mossClumpSpots = [
    { x: -13.55, z: -4.82, w: 0.52, h: 0.28, seed: 31 },
    { x: -8.15, z: -4.82, w: 0.50, h: 0.26, seed: 47 },
    { x: -2.85, z: -4.80, w: 0.48, h: 0.24, seed: 59 },
    { x: 2.58, z: -4.82, w: 0.50, h: 0.25, seed: 73 },
    { x: 12.15, z: -4.82, w: 0.50, h: 0.26, seed: 89 },
  ];
  const mossClusters = [];
  for (let i = 0; i < mossClumpSpots.length; i++) {
    const ms = mossClumpSpots[i];
    const tuft = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'ivy',
      width: ms.w,
      height: ms.h,
      depth: 0.30,
      layers: 5,
      color: 0x628668,
      swayAmp: 0.012,
      withShadow: false,
      seed: ms.seed,
    });
    tuft.position.set(ms.x, 0, ms.z);
    group.add(tuft);
    mossClusters.push(tuft);

    const softMossAo = H.createContactShadowDecal(tracker, {
      w: ms.w * 1.05,
      d: 0.36,
      opacity: 0.14,
      shape: 'oval',
      y: 0.006,
      color: 0x111a2a,
    });
    softMossAo.position.set(ms.x, 0.006, ms.z);
    group.add(softMossAo);
  }

  // 4b. 巨型橡木桶年份精雕橡木铁艺动漫铭牌（3 处：plaque_medieval_town 透明精雕框 + 居中暖金年份铭文，实心锻铁支架牢牢铆接桶前铁箍零悬浮！）
  const barrelPlaqueBaseTex = typeof worldTex?.heraldryTexture === 'function'
    ? worldTex.heraldryTexture('plaque_medieval_town')
    : (typeof worldTex?.artTexture === 'function' ? worldTex.artTexture('plaque_medieval_town') : null);
  const barrelPlaqueGeo = tracker.geo(new THREE.PlaneGeometry(0.78, 0.39));
  const barrelPlaqueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: barrelPlaqueBaseTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: barrelPlaqueBaseTex,
    emissiveIntensity: 0.16,
    transparent: true,
    alphaTest: 0.14,
    depthWrite: true,
    roughness: 0.48,
    metalness: 0.16,
  }));
  const barrelPlaqueShadowMat = barrelPlaqueBaseTex
    ? tracker.mat(new THREE.MeshBasicMaterial({
        map: barrelPlaqueBaseTex,
        color: 0x000000,
        transparent: true,
        opacity: 0.28,
        alphaTest: 0.14,
        depthWrite: false,
      }))
    : null;
  function makeBarrelPlaqueTextTex(title, sub) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const g = c.getContext('2d');
    if (!g) return null;
    g.clearRect(0, 0, 512, 256);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '700 38px "Noto Serif SC", "Songti SC", "Microsoft YaHei", Georgia, serif';
    g.save();
    g.shadowColor = 'rgba(10, 5, 2, 0.95)';
    g.shadowBlur = 6;
    g.shadowOffsetY = 2;
    g.lineJoin = 'round';
    g.lineWidth = 4;
    g.strokeStyle = 'rgba(14, 7, 3, 0.92)';
    g.strokeText(title, 256, 122, 340);
    g.fillStyle = '#fff1c9';
    g.fillText(title, 256, 122, 340);
    g.restore();
    if (sub) {
      g.font = '700 18px "Cinzel", Georgia, serif';
      g.save();
      g.shadowColor = 'rgba(10, 5, 2, 0.90)';
      g.shadowBlur = 4;
      g.lineJoin = 'round';
      g.lineWidth = 2.5;
      g.strokeStyle = 'rgba(14, 7, 3, 0.88)';
      g.strokeText(sub, 256, 170, 320);
      g.fillStyle = '#f2d59b';
      g.fillText(sub, 256, 170, 320);
      g.restore();
    }
    const t = tracker.tex(new THREE.CanvasTexture(c));
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  }
  const bracketPostGeo = tracker.geo(new THREE.BoxGeometry(0.036, 0.24, 0.032));
  const bracketFootGeo = tracker.geo(new THREE.BoxGeometry(0.075, 0.036, 0.14));
  const bracketRivetGeo = tracker.geo(new THREE.SphereGeometry(0.012, 6, 6));
  [
    { x: -10.59, y: 1.98, z: -3.13, ry: 0.12, title: '1184 · 霜果陈酿', sub: 'Vesteria Reserve' },
    { x: -4.80, y: 2.12, z: -2.55, ry: 0.0, title: '1191 · 琥珀白兰地', sub: 'Cellar Vault IV' },
    { x: -2.12, y: 1.94, z: -3.17, ry: -0.08, title: '1198 · 生辰冰酒', sub: 'Frost Vintage' },
  ].forEach((pq) => {
    const pg = new THREE.Group();
    pg.position.set(pq.x, pq.y, pq.z);
    pg.rotation.y = pq.ry;

    if (barrelPlaqueShadowMat) {
      const sh = new THREE.Mesh(barrelPlaqueGeo, barrelPlaqueShadowMat);
      sh.position.set(0.012, -0.014, -0.008);
      sh.renderOrder = 1;
      pg.add(sh);
    }
    const basePlate = new THREE.Mesh(barrelPlaqueGeo, barrelPlaqueMat);
    basePlate.position.z = 0.006;
    pg.add(basePlate);

    const textTex = makeBarrelPlaqueTextTex(pq.title, pq.sub);
    if (textTex) {
      const face = new THREE.Mesh(
        barrelPlaqueGeo,
        tracker.mat(new THREE.MeshBasicMaterial({
          map: textTex,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }))
      );
      face.position.z = 0.016;
      face.renderOrder = 4;
      pg.add(face);
    }

    // 两侧锻铁支脚、抱箍卡座与黄铜铆钉（直接向下铆接至橡木桶前铁箍）
    [-0.24, 0.24].forEach((bx) => {
      const post = new THREE.Mesh(bracketPostGeo, mats.wroughtIron);
      post.position.set(bx, -0.16, -0.022);
      const foot = new THREE.Mesh(bracketFootGeo, mats.wroughtIron);
      foot.position.set(bx, -0.265, -0.068);
      const rvTop = new THREE.Mesh(bracketRivetGeo, mats.antiqueBrass);
      rvTop.position.set(bx, -0.07, -0.006);
      const rvBot = new THREE.Mesh(bracketRivetGeo, mats.antiqueBrass);
      rvBot.position.set(bx, -0.245, -0.04);
      pg.add(post, foot, rvTop, rvBot);
    });
    // 背部横连锻铁筋条
    const crossBar = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.56, 0.032, 0.022)),
      mats.wroughtIron
    );
    crossBar.position.set(0, -0.16, -0.026);
    pg.add(crossBar);

    group.add(pg);
  });

  // 4d. P1-2 修复：随机顶点扰动棱角多面体粗岩碎石（彻底取代压扁光滑球体假石子）
  function buildAngularRockGeo(seed) {
    const raw = new THREE.IcosahedronGeometry(0.082, 0);
    const geo = raw.index ? raw.toNonIndexed() : raw;
    if (geo !== raw) raw.dispose();
    const pos = geo.attributes.position;
    const hash3 = (x, y, z, ch) => {
      const qx = Math.round(x * 1000);
      const qy = Math.round(y * 1000);
      const qz = Math.round(z * 1000);
      let h = (Math.imul(qx, 374761393) ^ Math.imul(qy, 668265263) ^ Math.imul(qz, 2147483647) ^ Math.imul(seed + ch * 97, 1274126177)) >>> 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    const sx = 0.92 + hash3(1, 2, 3, 1) * 0.48;
    const sy = 0.52 + hash3(4, 5, 6, 2) * 0.30;
    const sz = 0.80 + hash3(7, 8, 9, 3) * 0.45;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      // 按共享顶点量化坐标施加一致扰动（保水密无裂缝）+ 强棱角切面偏移
      const rScale = 0.72 + hash3(vx, vy, vz, 0) * 0.58;
      const nx = vx * rScale * sx + (hash3(vx, vy, vz, 4) - 0.5) * 0.018;
      let ny = vy * rScale * sy + (hash3(vx, vy, vz, 5) - 0.5) * 0.014;
      const nz = vz * rScale * sz + (hash3(vx, vy, vz, 6) - 0.5) * 0.018;
      // 底部微平切自然嵌地，防止圆滚滚悬浮感
      if (ny < -0.022) ny = -0.022 + (ny + 0.022) * 0.25;
      pos.setXYZ(i, nx, ny, nz);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  const angularRockGeos = [
    buildAngularRockGeo(173),
    buildAngularRockGeo(389),
    buildAngularRockGeo(619),
  ];
  const angularRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    bumpMap: cobbleBump,
    bumpScale: 0.036,
    roughnessMap: cobbleRough,
    roughness: 0.93,
    metalness: 0.04,
    envMapIntensity: 0.42,
    flatShading: true,
  }));

  // P2：柔和径向渐隐小物件底影贴图（供全部碎石与地面散落软木塞单批次 InstancedMesh 加厚接地底影）
  function createSmallPropAoAlphaTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 128;
    const c = document.createElement('canvas');
    c.width = sz; c.height = sz;
    const g = c.getContext('2d');
    if (!g) return null;
    g.fillStyle = '#000000';
    g.fillRect(0, 0, sz, sz);
    const rg = g.createRadialGradient(sz * 0.5, sz * 0.5, 2, sz * 0.5, sz * 0.5, sz * 0.48);
    rg.addColorStop(0.0, 'rgb(236,236,236)');
    rg.addColorStop(0.45, 'rgb(138,138,138)');
    rg.addColorStop(0.78, 'rgb(34,34,34)');
    rg.addColorStop(1.0, 'rgb(0,0,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, sz, sz);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const smallPropAoGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
  smallPropAoGeo.rotateX(-Math.PI * 0.5);
  const smallPropAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x09101c,
    alphaMap: createSmallPropAoAlphaTex(),
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));

  const pebbleZones = [
    { x: -13.2, z: -0.6, w: 2.2, d: 2.4, count: 14, seed: 101 },
    { x: -5.4, z: -2.2, w: 2.6, d: 1.2, count: 12, seed: 113 },
    { x: 4.1, z: -2.2, w: 2.4, d: 1.2, count: 12, seed: 127 },
    { x: 11.8, z: -1.1, w: 2.2, d: 2.2, count: 16, seed: 139 },
  ];
  // P2：压暗地面碎石明度，融入潮湿玄武岩地窖青石板
  const rockTonePalette = [0x323b49, 0x3d4757, 0x2b3340, 0x444f5f, 0x353f4d];
  const rockBuckets = [[], [], []];
  const rockColors = [[], [], []];
  const rockShadowMatrices = [];
  const rockDummy = new THREE.Object3D();
  const shadowDummy = new THREE.Object3D();
  const tmpRockCol = new THREE.Color();

  for (let zi = 0; zi < pebbleZones.length; zi++) {
    const pz = pebbleZones[zi];
    let rSeed = (pz.seed * 7919 + 104729) >>> 0;
    const zRand = () => {
      rSeed = (rSeed * 1664525 + 1013904223) >>> 0;
      return rSeed / 4294967296;
    };
    for (let k = 0; k < pz.count; k++) {
      const bIdx = k % angularRockGeos.length;
      const rx = pz.x + (zRand() - 0.5) * pz.w;
      const rz = pz.z + (zRand() - 0.5) * pz.d;
      const scBase = 0.42 + zRand() * 0.52;
      const scX = scBase * (0.78 + zRand() * 0.48);
      const scY = scBase * (0.68 + zRand() * 0.42);
      const scZ = scBase * (0.78 + zRand() * 0.46);
      const ry = zRand() * Math.PI * 2;
      rockDummy.position.set(rx, 0.015 * scY, rz);
      rockDummy.rotation.set(
        (zRand() - 0.5) * 0.35,
        ry,
        (zRand() - 0.5) * 0.35
      );
      rockDummy.scale.set(scX, scY, scZ);
      rockDummy.updateMatrix();
      rockBuckets[bIdx].push(rockDummy.matrix.clone());
      tmpRockCol.setHex(rockTonePalette[Math.floor(zRand() * rockTonePalette.length)]);
      rockColors[bIdx].push(tmpRockCol.clone());

      shadowDummy.position.set(rx, 0.005, rz);
      shadowDummy.rotation.set(0, ry, 0);
      shadowDummy.scale.set(scX * 0.24, 1, scZ * 0.22);
      shadowDummy.updateMatrix();
      rockShadowMatrices.push(shadowDummy.matrix.clone());
    }
  }
  for (let bi = 0; bi < angularRockGeos.length; bi++) {
    const matsList = rockBuckets[bi];
    if (matsList.length === 0) continue;
    const im = new THREE.InstancedMesh(angularRockGeos[bi], angularRockMat, matsList.length);
    im.name = `cellar_angular_rocks_${bi}`;
    im.receiveShadow = true;
    for (let i = 0; i < matsList.length; i++) {
      im.setMatrixAt(i, matsList[i]);
      im.setColorAt(i, rockColors[bi][i]);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    group.add(im);
  }
  if (rockShadowMatrices.length > 0) {
    const rockShadowIm = new THREE.InstancedMesh(smallPropAoGeo, smallPropAoMat, rockShadowMatrices.length);
    rockShadowIm.name = 'cellar_angular_rock_shadows';
    rockShadowIm.renderOrder = 1;
    for (let i = 0; i < rockShadowMatrices.length; i++) {
      rockShadowIm.setMatrixAt(i, rockShadowMatrices[i]);
    }
    rockShadowIm.instanceMatrix.needsUpdate = true;
    group.add(rockShadowIm);
  }

  // P2：品酒台与核心橡木桶旁散落浸酒暗软木塞 + 单批次柔和底影贴片（压暗明度且扎实接地）
  {
    const spots = [
      [-3.55, 2.55], [-3.22, 2.48], [-2.42, 2.52], [-2.14, 2.62], [-2.75, 3.36],
      [-5.35, -2.05], [-4.42, -2.18], [-4.95, -2.42], [-4.25, -2.55],
      [0.82, -2.24], [1.46, -2.35], [1.28, -2.18],
      [6.55, -2.15], [7.42, -2.18], [-8.25, -2.12], [-9.22, -2.24],
      [-3.88, 2.56], [-1.98, 2.44],
    ];
    const scatterCorks = new THREE.InstancedMesh(corkGeo, mats.agedFloorCork, spots.length);
    scatterCorks.name = 'cellar_floor_corks';
    const corkShadows = new THREE.InstancedMesh(smallPropAoGeo, smallPropAoMat, spots.length);
    corkShadows.name = 'cellar_floor_cork_shadows';
    corkShadows.renderOrder = 1;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < spots.length; i++) {
      const sc = 0.85 + (i % 4) * 0.14;
      const rotY = i * 1.17;
      dummy.position.set(spots[i][0], 0.015, spots[i][1]);
      dummy.rotation.set(Math.PI * 0.5, rotY, (i % 3) * 0.4);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      scatterCorks.setMatrixAt(i, dummy.matrix);

      shadowDummy.position.set(spots[i][0], 0.005, spots[i][1]);
      shadowDummy.rotation.set(0, rotY, 0);
      shadowDummy.scale.set(0.088 * sc, 1, 0.062 * sc);
      shadowDummy.updateMatrix();
      corkShadows.setMatrixAt(i, shadowDummy.matrix);
    }
    scatterCorks.instanceMatrix.needsUpdate = true;
    corkShadows.instanceMatrix.needsUpdate = true;
    group.add(scatterCorks, corkShadows);
  }

  // =========================================================================
  // 5. R7 地窖柔和微尘（P2 收敛颗粒尺寸，中央尘盒退后避让主角前景镜头）
  // =========================================================================
  const moteDensity = isSoftware ? 0.55 : 0.85;
  const dustSpecs = [
    { x: -2.85, y: 1.75, z: 2.05, w: 2.4, h: 2.4, d: 1.6, count: 20, colors: [0xffe4b5, 0xf5deb3, 0xe2e8f0], seed: 809 },
    { x: 5.85, y: 2.15, z: -2.55, w: 3.0, h: 3.0, d: 2.0, count: 24, colors: [0xf5deb3, 0xcbd5e1, 0xbae6fd], seed: 827 },
    { x: 0.10, y: 1.85, z: -0.95, w: 3.6, h: 2.4, d: 2.0, count: 20, colors: [0xe2e8f0, 0xcbd5e1, 0xf5deb3], seed: 853 },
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
      size: 7.5,
      opacity: 0.24,
      speed: 0.16,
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

    // 7a. 柔羽火把焰实时同步 cellar.js 火把点光强弱（P1-2：原火把 halo 已隐藏，warmHalo 收敛于 0.30..0.44 零过曝）
    for (let i = 0; i < softFlameEntries.length; i++) {
      const sf = softFlameEntries[i];
      const power = sf.light ? THREE.MathUtils.clamp(sf.light.intensity / 3.25, 0, 1.45) : 0.9;
      sf.group.visible = power > 0.04;
      if (sf.group.visible) {
        sf.mat.uniforms.uTime.value = elapsed;
        sf.mat.uniforms.uPower.value = power;
        const pulse = 0.92 + 0.08 * Math.sin(elapsed * 8.6 + sf.phase);
        const normP = THREE.MathUtils.clamp((power - 0.15) / 1.15, 0, 1);
        const baseOp = power < 0.25
          ? THREE.MathUtils.lerp(0.08, 0.30, power / 0.25)
          : THREE.MathUtils.lerp(0.30, 0.44, normP);
        sf.haloMat.opacity = THREE.MathUtils.clamp(baseOp * pulse, 0.0, 0.44);
        const hs = 1.12 + 0.24 * Math.min(1.15, power) * pulse;
        sf.halo.scale.set(hs, hs * 1.12, 1);
      }
    }

    // 7b. 石墩锻铁壁灯与桌面黄铜防风油灯微光呼吸（P2 收敛壁灯光晕防最中心死白）
    for (let i = 0; i < wallSconces.length; i++) {
      const ws = wallSconces[i];
      const flicker = 0.92 + 0.08 * Math.sin(elapsed * 6.4 + ws.phase) + 0.04 * Math.cos(elapsed * 11.2 + ws.phase);
      ws.lanternG.rotation.z = Math.sin(elapsed * 0.9 + ws.phase) * 0.014;
      ws.glowMat.opacity = 0.19 * flicker;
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
      if (dist > 1.85) {
        if (im.ringMesh) {
          im.ringMesh.visible = false;
          im.ringMesh.material.uniforms.uOpacity.value = 0;
        }
      } else {
        im.mk.update(elapsed + i * 0.9);
        if (im.ringMesh) {
          const fade = THREE.MathUtils.smoothstep(1.85 - dist, 0.0, 1.0);
          im.ringMesh.visible = fade > 0.01;
          im.ringMesh.material.uniforms.uOpacity.value *= fade * 0.45;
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
