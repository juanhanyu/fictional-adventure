(function(global){
'use strict';
/**
 * chenglan_guild.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 区域 8 · 澄岚镇与北境旅途 · 澄岚镇冒险者公会大厅 (Ultra-Detailed HD-2D 3D Scene)
 *
 * 严格遵循 5 阶段只增不减打磨法：
 *   Pass 1 · 精制（Architecture & Spatial Composition）
 *   Pass 2 · 再精细化（Artisan Props & Storytelling Micro-Details）
 *   Pass 3 · 高质量化（Cinema Lighting, Volumetric Shaders & Live Atmosphere）
 *   Pass 4 · 创意化（Signature Innovations & Rich Micro-Interactions）
 *   Pass 5 · 检查（Audit, Syntax & Zero-Leak Verification）
 */

const SCENE_META = Object.freeze({
  id: 'chenglan_guild',
  name: '澄岚镇 · 冒险者公会大厅',
  subtitle: '木石梁柱大厅、委托悬赏板、魔兽徽饰与玛莎前台',
  region: 'journey',
  squad: 8,
  isInterior: true,
  defaultTime: 'dawn',
  defaultWeather: 'clear',
  leafType: null,
  walkBounds: { minX: -16, maxX: 16, minZ: -2.4, maxZ: 2.8 },
  camera: { height: 4.8, dist: 14.0, fov: 37, lookY: 2.2, minX: -10.8, maxX: 10.8 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['悬赏委托公告板·接单翻牌飞卷特效', '玛莎黄铜魔晶鉴定秤·冰核晶光估值'],
});

function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();
  root.name = 'scene_chenglan_guild';

  // 安全克隆共享纹理以定制 repeat（严禁将 worldTex 原对象直接传给 tracker.tex）
  function cloneSharedTex(baseTex, rx = 1, ry = 1) {
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全可选链纹理克隆（PBR 法线/粗糙度通道缺失时优雅返回 null，绝不报错）
  function cloneOptTex(baseTex, rx = 1, ry = 1) {
    if (!baseTex || typeof baseTex.clone !== 'function') return null;
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全组装挂接 PBR 法线/粗糙度通道的 MeshStandardMaterial（全可选链防护）
  function makePbrMat(opts, pbrKind, rx = 1, ry = 1, normalStrength = 0.55) {
    const cfg = Object.assign({}, opts);
    if (pbrKind && !cfg.normalMap) {
      const nTex = cloneOptTex(worldTex?.normals?.[pbrKind], rx, ry);
      if (nTex) {
        cfg.normalMap = nTex;
        cfg.normalScale = new THREE.Vector2(normalStrength, normalStrength);
      }
    }
    if (pbrKind && !cfg.roughnessMap) {
      const rTex = cloneOptTex(worldTex?.roughness?.[pbrKind], rx, ry);
      if (rTex) cfg.roughnessMap = rTex;
    }
    return tracker.mat(new THREE.MeshStandardMaterial(cfg));
  }

  // 自建专属程序化 CanvasTexture（全部登记至 tracker.tex，确保 dispose 零泄漏）
  function makeCanvasTex(w, h, drawFn, { repeat = false, rx = 1, ry = 1 } = {}) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const c = cv.getContext('2d');
    drawFn(c, w, h);
    const tex = new THREE.CanvasTexture(cv);
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx, ry);
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 共享老橡木与暖灰凿石程序化贴图（全部托管 tracker.tex，彻底告别塑料纯色护墙与纯白泡沫砖！）
  const oakDarkTex = cloneSharedTex(worldTex.woodPlanks('dark').map, 1.8, 1.8);
  const oakWarmTex = cloneSharedTex(worldTex.woodPlanks('warm').map, 1.8, 1.8);
  const oakMidTex = cloneSharedTex(worldTex.woodPlanks('warm').map, 2.0, 2.0);

  // 精雕护墙/柜台镶板专属橡木直纹 + 四周柔和凹槽 AO 贴图（512×512）
  const carvedPanelOakTex = makeCanvasTex(512, 512, (c, w, h) => {
    const base = c.createLinearGradient(0, 0, w, 0);
    base.addColorStop(0.0, '#724b2c');
    base.addColorStop(0.25, '#865b38');
    base.addColorStop(0.52, '#795030');
    base.addColorStop(0.78, '#8a5f3b');
    base.addColorStop(1.0, '#6c4629');
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    // 清晰垂直橡木年轮与纤维纹理
    for (let x = 0; x < w; x += 3) {
      const wave = Math.sin(x * 0.085) * 0.5 + 0.5;
      const dark = (x % 9 === 0) ? 0.14 : (0.04 + wave * 0.06);
      c.fillStyle = x % 6 === 0 ? `rgba(28,15,7,${dark})` : `rgba(235,190,132,${0.03 + wave * 0.04})`;
      c.fillRect(x, 0, 2, h);
    }
    // 柔和木节与纵向细微拉丝
    c.strokeStyle = 'rgba(34,18,8,0.16)';
    c.lineWidth = 1.6;
    for (let k = 0; k < 14; k++) {
      const kx = 28 + ((k * 97) % (w - 56));
      c.beginPath();
      c.moveTo(kx, 0);
      c.bezierCurveTo(kx + (k % 2 ? 12 : -12), h * 0.33, kx - (k % 2 ? 10 : -10), h * 0.66, kx, h);
      c.stroke();
    }
    // 四周深槽环境光遮蔽（AO 压暗内框）+ 顶部微暖斜坡高光
    const topAo = c.createLinearGradient(0, 0, 0, 68);
    topAo.addColorStop(0, 'rgba(18,10,5,0.42)');
    topAo.addColorStop(1, 'rgba(18,10,5,0.0)');
    c.fillStyle = topAo;
    c.fillRect(0, 0, w, 68);
    const botAo = c.createLinearGradient(0, h - 78, 0, h);
    botAo.addColorStop(0, 'rgba(18,10,5,0.0)');
    botAo.addColorStop(1, 'rgba(18,10,5,0.48)');
    c.fillStyle = botAo;
    c.fillRect(0, h - 78, w, 78);
    const leftAo = c.createLinearGradient(0, 0, 56, 0);
    leftAo.addColorStop(0, 'rgba(18,10,5,0.34)');
    leftAo.addColorStop(1, 'rgba(18,10,5,0.0)');
    c.fillStyle = leftAo;
    c.fillRect(0, 0, 56, h);
    const rightAo = c.createLinearGradient(w - 56, 0, w, 0);
    rightAo.addColorStop(0, 'rgba(18,10,5,0.0)');
    rightAo.addColorStop(1, 'rgba(18,10,5,0.34)');
    c.fillStyle = rightAo;
    c.fillRect(w - 56, 0, 56, h);
    // 内倒角浅金木缘高光与暗槽双线
    c.strokeStyle = 'rgba(240,204,148,0.22)';
    c.lineWidth = 4;
    c.strokeRect(24, 24, w - 48, h - 48);
    c.strokeStyle = 'rgba(22,12,6,0.36)';
    c.lineWidth = 6;
    c.strokeRect(10, 10, w - 20, h - 20);
  });

  // 细腻暖灰浮雕凿石纹（256×256，供全厅石柱础、石线脚与壁炉石作共用，彻底告别惨白泡沫砖与斑马砖！）
  const warmAshlarStoneTex = makeCanvasTex(256, 256, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#9a8e7f');
    bg.addColorStop(0.5, '#8f8375');
    bg.addColorStop(1, '#827668');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    // 柔润暖褐风化云斑
    for (let i = 0; i < 42; i++) {
      const rx = (i * 73 + 19) % w;
      const ry = (i * 59 + 31) % h;
      const rr = 14 + (i % 5) * 9;
      const g = c.createRadialGradient(rx, ry, 2, rx, ry, rr);
      g.addColorStop(0, i % 2 === 0 ? 'rgba(66,56,46,0.16)' : 'rgba(196,184,166,0.13)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(rx, ry, rr, 0, Math.PI * 2); c.fill();
    }
    // 细密手工凿痕与矿石微粒
    for (let i = 0; i < 620; i++) {
      const px = (i * 137 + 11) % w;
      const py = (i * 89 + 23) % h;
      c.fillStyle = i % 3 === 0 ? 'rgba(42,35,28,0.18)' : 'rgba(218,208,192,0.14)';
      c.fillRect(px, py, (i % 4) + 1, 2);
    }
    // 底部与边缘微风化暗影（增强石块厚重接地感）
    const edgeGrad = c.createLinearGradient(0, h - 42, 0, h);
    edgeGrad.addColorStop(0, 'rgba(35,28,22,0)');
    edgeGrad.addColorStop(1, 'rgba(35,28,22,0.22)');
    c.fillStyle = edgeGrad;
    c.fillRect(0, h - 42, w, 42);
  }, { repeat: true, rx: 1.5, ry: 1.5 });

  // 共享基础材质库（全部经由 tracker.mat 追踪，全面挂接清晰木纹/暖石纹 map 与安全 PBR 法线）
  const oakDarkMat = makePbrMat({ color: 0x72523a, map: oakDarkTex, roughness: 0.74, metalness: 0.06 }, 'walnut', 2, 2, 0.56);
  const oakMidMat = makePbrMat({ color: 0x9b704b, map: oakMidTex, roughness: 0.70, metalness: 0.05 }, 'walnut', 2, 2, 0.52);
  const oakWarmMat = makePbrMat({ color: 0xc29368, map: oakWarmTex, roughness: 0.64, metalness: 0.05 }, 'walnut', 2, 1.5, 0.48);
  const oakPanelInsetMat = makePbrMat({ color: 0x543824, map: oakDarkTex, roughness: 0.80, metalness: 0.04 }, 'walnut', 2, 2, 0.50);
  // 护墙板与柜台精雕镶板专用三层橡木 AO 材质（清晰直纹 + 边缘凹隙 AO）
  const carvedPanelOuterMat = makePbrMat({
    color: 0x8d6342, map: carvedPanelOakTex, roughness: 0.70, metalness: 0.05, vertexColors: true,
  }, 'walnut', 1.4, 1.4, 0.56);
  const carvedPanelInsetMat = makePbrMat({
    color: 0x4d311e, map: carvedPanelOakTex, roughness: 0.80, metalness: 0.04, vertexColors: true,
  }, 'walnut', 1.4, 1.4, 0.58);
  const carvedPanelBossMat = makePbrMat({
    color: 0xb98a5f, map: carvedPanelOakTex, roughness: 0.62, metalness: 0.06, vertexColors: true,
  }, 'walnut', 1.2, 1.2, 0.54);
  // 暖灰压暗石材体系（挂细腻凿石贴图，告别惨白泡沫砖）
  const stoneTrimMat = makePbrMat({ color: 0x867a6c, map: warmAshlarStoneTex, roughness: 0.84, metalness: 0.04 }, 'ashlar', 2.0, 1.8, 0.62);
  const stoneCarvedMat = makePbrMat({ color: 0x948778, map: warmAshlarStoneTex, roughness: 0.80, metalness: 0.04 }, 'ashlar', 1.8, 1.8, 0.58);
  const stoneDarkMat = makePbrMat({ color: 0x675d52, map: warmAshlarStoneTex, roughness: 0.88, metalness: 0.04 }, 'ashlar', 2.0, 1.8, 0.66);
  const stonePlinthCarvedMat = makePbrMat({ color: 0x908374, map: warmAshlarStoneTex, roughness: 0.82, metalness: 0.04, vertexColors: true }, 'ashlar', 1.6, 1.6, 0.60);
  const stonePlinthDarkMat = makePbrMat({ color: 0x655b50, map: warmAshlarStoneTex, roughness: 0.88, metalness: 0.04, vertexColors: true }, 'ashlar', 1.8, 1.6, 0.66);
  const stonePlinthTrimMat = makePbrMat({ color: 0x817567, map: warmAshlarStoneTex, roughness: 0.84, metalness: 0.04, vertexColors: true }, 'ashlar', 1.8, 1.6, 0.62);
  const ironMat = makePbrMat({ color: 0x22262e, roughness: 0.40, metalness: 0.86 }, 'iron', 2, 2, 0.46);
  const brassMat = makePbrMat({ color: 0xd9ad52, roughness: 0.26, metalness: 0.88 }, 'iron', 2, 2, 0.24);
  const copperMat = makePbrMat({ color: 0xbd6e3d, roughness: 0.32, metalness: 0.84 }, 'iron', 2, 2, 0.30);
  const steelMat = makePbrMat({ color: 0xcbd5e1, roughness: 0.24, metalness: 0.90 }, 'iron', 2, 2, 0.22);
  const crimsonClothMat = makePbrMat({ color: 0x7c1d26, roughness: 0.84, metalness: 0.02 }, 'tapestry', 2, 2, 0.44);
  const ivoryMat = makePbrMat({ color: 0xe7dfd1, roughness: 0.52, metalness: 0.04 }, 'plaster', 1.5, 1.5, 0.25);
  const waxCrimsonMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9f1224, roughness: 0.32, metalness: 0.08 }));
  const waxEmeraldMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.34, metalness: 0.08 }));
  const waxAmberMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.32, metalness: 0.10 }));
  const barrelOakMat = makePbrMat({
    map: cloneSharedTex(worldTex.woodPlanks('warm').map, 2.4, 1.2),
    color: 0xb88c62,
    roughness: 0.68,
    metalness: 0.05,
  }, 'walnut', 2.4, 1.2, 0.62);

  // 倒角切角石柱础几何构建器（烘焙垂直凹隙 AO，彻底消除生硬直角泡沫砖块！）
  function buildBeveledPlinthGeo(w, h, d, bevel = 0.024) {
    const ch = Math.min(bevel * 1.45, w * 0.14, d * 0.14);
    const hw = w * 0.5;
    const hd = d * 0.5;
    const sh = new THREE.Shape();
    sh.moveTo(-hw + ch, -hd);
    sh.lineTo(hw - ch, -hd);
    sh.lineTo(hw, -hd + ch);
    sh.lineTo(hw, hd - ch);
    sh.lineTo(hw - ch, hd);
    sh.lineTo(-hw + ch, hd);
    sh.lineTo(-hw, hd - ch);
    sh.lineTo(-hw, -hd + ch);
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.02, h - bevel * 2),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    }));
    g.rotateX(-Math.PI * 0.5);
    g.translate(0, -(h * 0.5 - bevel), 0);
    g.computeVertexNormals();
    if (typeof H.applyVerticalCavityAO === 'function') {
      H.applyVerticalCavityAO(g, {
        shadowColor: 0x2a231c,
        minY: -h * 0.5,
        maxY: h * 0.5,
        bottomBand: 0.28,
        bottomStrength: 0.26,
        topBand: 0.16,
        topStrength: 0.10,
        downwardStrength: 0.18,
        maxDarken: 0.34,
      });
    }
    return g;
  }

  // ===========================================================================
  // PASS 1 · 精制（Architecture & Spatial Composition）
  // ===========================================================================
  const archGroup = new THREE.Group();
  root.add(archGroup);

  // 1.1 磨损深橡木长木板地面（宽裕包裹相机视野，挂安全 PBR 胡桃木法线与粗糙度）
  const floorTex = cloneSharedTex(worldTex.woodPlanks('dark').map, 10, 6);
  const floorMat = makePbrMat({
    map: floorTex,
    color: 0xcfbba6,
    roughness: 0.74,
    metalness: 0.06,
  }, 'walnut', 10, 6, 0.52);
  const floor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(40, 26)), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, 4.5);
  floor.receiveShadow = true;
  archGroup.add(floor);

  // 中央无缝粗织绯红迎宾长毯（连续长边金饰、彻底消除旧平铺中缝！）+ 两端金穗与压毯铜杆
  const carpetTex = makeCanvasTex(1024, 512, (c, w, h) => {
    // 深绯红绒面底色与纵向织纹
    c.fillStyle = '#6c1b23';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      c.fillStyle = y % 6 === 0 ? 'rgba(255,238,210,0.035)' : 'rgba(20,5,7,0.065)';
      c.fillRect(0, y, w, 1.5);
    }
    // 南北两侧连续深酒红边带 + 香槟金双道绣边（绝不在左右端画竖向封边，确保横向无缝拼接！）
    const edgeBandH = 44;
    c.fillStyle = '#471016';
    c.fillRect(0, 0, w, edgeBandH);
    c.fillRect(0, h - edgeBandH, w, edgeBandH);
    c.fillStyle = '#d4a64a';
    c.fillRect(0, 14, w, 9);
    c.fillRect(0, h - 23, w, 9);
    c.fillStyle = '#f0cf82';
    c.fillRect(0, 32, w, 4);
    c.fillRect(0, h - 36, w, 4);
    // 边带连续回纹与菱形金线刺绣
    c.strokeStyle = 'rgba(228,186,98,0.55)';
    c.lineWidth = 2;
    for (let x = 16; x < w; x += 32) {
      c.beginPath();
      c.moveTo(x - 8, 25); c.lineTo(x, 19); c.lineTo(x + 8, 25);
      c.moveTo(x - 8, h - 25); c.lineTo(x, h - 19); c.lineTo(x + 8, h - 25);
      c.stroke();
    }
    // 内区连续巴洛克菱格暗纹 + 澄岚雪星织花（无缝周期步长 128px）
    c.strokeStyle = 'rgba(235,200,126,0.24)';
    c.lineWidth = 2.2;
    for (let x = 0; x <= w; x += 128) {
      for (let y = 92; y <= h - 92; y += 82) {
        c.beginPath();
        c.moveTo(x, y - 28);
        c.quadraticCurveTo(x + 14, y - 10, x + 36, y);
        c.quadraticCurveTo(x + 14, y + 10, x, y + 28);
        c.quadraticCurveTo(x - 14, y + 10, x - 36, y);
        c.quadraticCurveTo(x - 14, y - 10, x, y - 28);
        c.closePath();
        c.stroke();
        // 织花中心微金菱点
        c.fillStyle = 'rgba(240,208,136,0.28)';
        c.beginPath();
        c.moveTo(x, y - 7); c.lineTo(x + 7, y); c.lineTo(x, y + 7); c.lineTo(x - 7, y);
        c.closePath();
        c.fill();
      }
    }
    // 中轴淡金藤蔓虚线暗纹
    c.strokeStyle = 'rgba(232,196,118,0.18)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, h * 0.5);
    c.lineTo(w, h * 0.5);
    c.stroke();
  }, { repeat: true, rx: 4, ry: 1 });
  const carpetMat = makePbrMat({
    map: carpetTex,
    roughness: 0.90,
    metalness: 0.02,
  }, 'tapestry', 7, 1.4, 0.44);
  // 厚度收至 0.012m（顶面 y = 0.012），既保持扎实毯缘，又避免与角色/家具接触阴影产生高度竞争
  const carpet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(28.4, 0.012, 3.0)), carpetMat);
  carpet.position.set(0, 0.006, 0.45);
  carpet.receiveShadow = true;
  archGroup.add(carpet);
  [-14.2, 14.2].forEach((cx) => {
    const endTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.014, 3.0)), brassMat);
    endTrim.position.set(cx + (cx < 0 ? -0.04 : 0.04), 0.007, 0.45);
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 3.16, 10)), brassMat);
    rod.rotation.x = Math.PI * 0.5;
    rod.position.set(cx, 0.028, 0.45);
    archGroup.add(endTrim, rod);
  });

  // 1.2 完整包裹墙体：下层粗砌暖灰石座墙 + 精雕凹框橡木护墙板 + 上层边陲半木白灰墙（全挂安全 PBR 法线）
  const stoneDadoTexBack = cloneSharedTex(worldTex.stoneWall('warm'), 10, 1.5);
  const stoneDadoMatBack = makePbrMat({
    map: stoneDadoTexBack,
    color: 0xb7aca0,
    roughness: 0.86,
    metalness: 0.04,
  }, 'ashlar', 10, 1.5, 0.74);
  const plasterTexBack = cloneSharedTex(worldTex.halfTimberWall('#e2d6be', '#3e291c'), 7, 2.1);
  const plasterMatBack = makePbrMat({
    map: plasterTexBack,
    roughness: 0.82,
    metalness: 0.03,
  }, 'plaster', 7, 2.1, 0.48);

  const backLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 2.75, 0.45)), stoneDadoMatBack);
  backLower.position.set(0, 1.375, -6.15);
  backLower.receiveShadow = true;
  // 严格保留 backUpper 的尺寸 (36.4, 8.2, 0.4) 与坐标 (0, 6.85, -6.18)，与 far.js 窗洞开窗机制 100% 同步
  const backUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 8.2, 0.4)), plasterMatBack);
  backUpper.position.set(0, 6.85, -6.18);
  // 贴墙精雕橡木护墙顶檐线脚（分段精准衔接壁炉、玛莎拱门外缘 [3.30, 6.30] 与无柱开间的北林地图墙 [10.85, 14.95]）
  const dadoSegments = [
    [-18.2, -8.0],
    [-4.8, 3.30],
    [6.30, 10.85],
    [14.95, 18.2],
  ];
  dadoSegments.forEach(([x0, x1]) => {
    const segW = x1 - x0;
    const midX = (x0 + x1) * 0.5;
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segW, 0.16, 0.14)), oakDarkMat);
    rail.position.set(midX, 2.70, -5.92);
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segW, 0.06, 0.18)), oakWarmMat);
    cap.position.set(midX, 2.81, -5.90);
    archGroup.add(rail, cap);
  });
  const baseSkirtBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 0.24, 0.20)), oakDarkMat);
  baseSkirtBack.position.set(0, 0.12, -5.94);
  archGroup.add(backLower, backUpper, baseSkirtBack);

  // 精雕凹框橡木护墙板阵列（挂清晰橡木纹理 map + 凹隙 AO；严格避开移至 x=6.8 的立柱与北林地图墙 [10.9, 15.0]）
  const wainscotBays = [
    [-15.0, -10.8], [-9.9, -8.3], [-4.5, -0.3], [0.7, 3.2], [7.25, 9.9],
  ];
  const wainscotFrames = [];
  const wainscotDentils = [];
  wainscotBays.forEach(([x0, x1]) => {
    const span = x1 - x0;
    const count = Math.max(2, Math.round(span / 1.15));
    const pw = (span - 0.16) / count;
    for (let i = 0; i < count; i++) {
      const cx = x0 + 0.08 + (i + 0.5) * pw;
      wainscotFrames.push({ x: cx, y: 1.48, z: -5.91, w: pw - 0.12, h: 2.10 });
    }
    const dCount = Math.max(4, Math.floor(span / 0.36));
    for (let d = 0; d < dCount; d++) {
      wainscotDentils.push({ x: x0 + 0.18 + d * 0.36, y: 2.60, z: -5.86 });
    }
  });
  const tmpArchObj = new THREE.Object3D();
  if (wainscotFrames.length > 0) {
    const wOuterGeo = tracker.geo(new THREE.BoxGeometry(1, 1, 0.07));
    const wInsetGeo = tracker.geo(new THREE.BoxGeometry(1, 1, 0.04));
    const wBossGeo = tracker.geo(new THREE.BoxGeometry(1, 1, 0.05));
    if (typeof H.applyVerticalCavityAO === 'function') {
      H.applyVerticalCavityAO(wOuterGeo, { shadowColor: 0x1e1108, minY: -0.5, maxY: 0.5, bottomBand: 0.24, bottomStrength: 0.24, topBand: 0.20, topStrength: 0.20, downwardStrength: 0.14 });
      H.applyVerticalCavityAO(wInsetGeo, { shadowColor: 0x170c06, minY: -0.5, maxY: 0.5, bottomBand: 0.26, bottomStrength: 0.26, topBand: 0.24, topStrength: 0.24, downwardStrength: 0.16 });
      H.applyVerticalCavityAO(wBossGeo, { shadowColor: 0x26150a, minY: -0.5, maxY: 0.5, bottomBand: 0.22, bottomStrength: 0.20, topBand: 0.14, topStrength: 0.12, downwardStrength: 0.14 });
    }
    const wOuterInst = new THREE.InstancedMesh(wOuterGeo, carvedPanelOuterMat, wainscotFrames.length);
    const wInsetInst = new THREE.InstancedMesh(wInsetGeo, carvedPanelInsetMat, wainscotFrames.length);
    const wBossInst = new THREE.InstancedMesh(wBossGeo, carvedPanelBossMat, wainscotFrames.length);
    wainscotFrames.forEach((wf, idx) => {
      tmpArchObj.position.set(wf.x, wf.y, wf.z);
      tmpArchObj.rotation.set(0, 0, 0);
      tmpArchObj.scale.set(wf.w, wf.h, 1);
      tmpArchObj.updateMatrix();
      wOuterInst.setMatrixAt(idx, tmpArchObj.matrix);

      tmpArchObj.position.set(wf.x, wf.y, wf.z + 0.032);
      tmpArchObj.scale.set(wf.w - 0.16, wf.h - 0.22, 1);
      tmpArchObj.updateMatrix();
      wInsetInst.setMatrixAt(idx, tmpArchObj.matrix);

      tmpArchObj.position.set(wf.x, wf.y, wf.z + 0.045);
      tmpArchObj.scale.set(wf.w - 0.30, wf.h - 0.42, 1);
      tmpArchObj.updateMatrix();
      wBossInst.setMatrixAt(idx, tmpArchObj.matrix);
    });
    wOuterInst.instanceMatrix.needsUpdate = true;
    wInsetInst.instanceMatrix.needsUpdate = true;
    wBossInst.instanceMatrix.needsUpdate = true;
    archGroup.add(wOuterInst, wInsetInst, wBossInst);
  }
  if (wainscotDentils.length > 0) {
    const dentInst = new THREE.InstancedMesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.11, 0.11)), oakWarmMat, wainscotDentils.length);
    wainscotDentils.forEach((dt, idx) => {
      tmpArchObj.position.set(dt.x, dt.y, dt.z);
      tmpArchObj.rotation.set(0, 0, 0);
      tmpArchObj.scale.set(1, 1, 1);
      tmpArchObj.updateMatrix();
      dentInst.setMatrixAt(idx, tmpArchObj.matrix);
    });
    dentInst.instanceMatrix.needsUpdate = true;
    archGroup.add(dentInst);
  }

  // 左右封闭端墙 + 精雕护墙线脚与侧壁柱（防止宽屏或左右平移露空）
  const stoneDadoTexSide = cloneSharedTex(worldTex.stoneWall('warm'), 6, 1.5);
  const stoneDadoMatSide = makePbrMat({
    map: stoneDadoTexSide,
    color: 0xa4998c,
    roughness: 0.86,
    metalness: 0.04,
  }, 'ashlar', 6, 1.5, 0.72);
  const plasterTexSide = cloneSharedTex(worldTex.halfTimberWall('#dfd2b8', '#3c271a'), 5, 2.2);
  const plasterMatSide = makePbrMat({
    map: plasterTexSide,
    roughness: 0.82,
    metalness: 0.03,
  }, 'plaster', 5, 2.2, 0.46);

  const sidePlinthGeo = buildBeveledPlinthGeo(0.52, 0.68, 0.64, 0.024);
  [-17.4, 17.4].forEach((sx) => {
    const inward = sx < 0 ? 1 : -1;
    const sLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.45, 2.75, 24.5)), stoneDadoMatSide);
    sLow.position.set(sx, 1.375, 5.8);
    const sUp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 11.4, 24.5)), plasterMatSide);
    sUp.position.set(sx, 8.45, 5.8);
    const sRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.24, 24.5)), oakDarkMat);
    sRail.position.set(sx, 2.78, 5.8);
    const sSkirt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.24, 24.5)), oakDarkMat);
    sSkirt.position.set(sx, 0.12, 5.8);
    archGroup.add(sLow, sUp, sRail, sSkirt);
    // 侧墙对称雕花橡木壁柱（倒角暖灰石础，避开门洞）
    [-4.3, 3.6, 8.2].forEach((sz) => {
      const sPlinth = new THREE.Mesh(sidePlinthGeo, stonePlinthCarvedMat);
      sPlinth.position.set(sx + inward * 0.26, 0.34, sz);
      const sCol = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 10.6, 0.42)), oakDarkMat);
      sCol.position.set(sx + inward * 0.24, 5.65, sz);
      const sCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.36, 0.56)), oakMidMat);
      sCap.position.set(sx + inward * 0.28, 9.65, sz);
      archGroup.add(sPlinth, sCol, sCap);
    });
  });

  // 1.3 宏伟奇幻冒险者木构穹顶天花：重型橡木锤梁屋架 + 实体斜撑拱肋 + 纵向檩条与剪力拱肋
  const roofPlankTex = cloneSharedTex(worldTex.woodPlanks('dark').map, 10, 4);
  const roofPlankMat = makePbrMat({
    map: roofPlankTex,
    color: 0x74563f,
    roughness: 0.82,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }, 'walnut', 10, 4, 0.56);
  const backSlope = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(37.6, 12.8)), roofPlankMat);
  backSlope.position.set(0, 12.15, -1.0);
  backSlope.rotation.x = 1.28;
  const frontSlope = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(37.6, 13.6)), roofPlankMat);
  frontSlope.position.set(0, 12.0, 10.6);
  frontSlope.rotation.x = Math.PI - 1.28;
  const ridgeBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(37.2, 0.56, 0.48)), oakDarkMat);
  ridgeBeam.position.set(0, 13.8, 4.5);
  archGroup.add(backSlope, frontSlope, ridgeBeam);

  // 纵向重型屋面檩条（purlins）沿 X 贯通全厅，赋予穹顶屋面丰厚木构骨架
  [
    { y: 10.85, z: -3.75 }, { y: 12.32, z: -0.45 }, { y: 13.25, z: 2.05 },
    { y: 13.20, z: 7.05 }, { y: 12.22, z: 9.65 }, { y: 10.85, z: 12.75 },
  ].forEach((pl) => {
    const purlin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.8, 0.28, 0.28)), oakDarkMat);
    purlin.position.set(0, pl.y, pl.z);
    archGroup.add(purlin);
  });

  // 工具函数：在 YZ 平面构造实体倒角橡木斜撑拱肋（rotateY(-PI/2) 使 shapeX -> +Z, shapeY -> +Y）
  function buildArchRibMesh(z0, y0, zCtrl, yCtrl, z1, y1, ribThick = 0.28, ribDepth = 0.30, mat = oakMidMat) {
    const segs = 14;
    const outerPts = [];
    const innerPts = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const omt = 1 - t;
      const pz = omt * omt * z0 + 2 * omt * t * zCtrl + t * t * z1;
      const py = omt * omt * y0 + 2 * omt * t * yCtrl + t * t * y1;
      // 切线与法线
      const dz = 2 * omt * (zCtrl - z0) + 2 * t * (z1 - zCtrl);
      const dy = 2 * omt * (yCtrl - y0) + 2 * t * (y1 - yCtrl);
      const len = Math.hypot(dz, dy);
      const inv = len > 1e-6 ? 1 / len : 1;
      const nz = -dy * inv;
      const ny = dz * inv;
      outerPts.push([pz + nz * ribDepth * 0.5, py + ny * ribDepth * 0.5]);
      innerPts.push([pz - nz * ribDepth * 0.5, py - ny * ribDepth * 0.5]);
    }
    const shp = new THREE.Shape();
    shp.moveTo(outerPts[0][0], outerPts[0][1]);
    for (let i = 1; i <= segs; i++) shp.lineTo(outerPts[i][0], outerPts[i][1]);
    for (let i = segs; i >= 0; i--) shp.lineTo(innerPts[i][0], innerPts[i][1]);
    shp.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(shp, {
      depth: ribThick,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.020,
      bevelSegments: 2,
    }));
    g.rotateY(-Math.PI * 0.5);
    g.translate(ribThick * 0.5, 0, 0);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.castShadow = true;
    return m;
  }

  // 预建共用锤梁弧形拱肋几何（后下斜撑拱肋、前下斜撑拱肋、主穹顶左右对称斜撑大拱肋）
  const rearLowerBraceProto = buildArchRibMesh(-5.48, 7.25, -5.25, 9.25, -2.05, 9.50, 0.26, 0.28, oakMidMat);
  const frontLowerBraceProto = buildArchRibMesh(11.35, 7.25, 11.05, 9.25, 7.95, 9.50, 0.26, 0.28, oakMidMat);
  const rearVaultArchProto = buildArchRibMesh(-2.15, 9.55, -0.85, 11.78, 3.0, 12.18, 0.30, 0.34, oakMidMat);
  const frontVaultArchProto = buildArchRibMesh(8.05, 9.55, 6.75, 11.78, 3.0, 12.18, 0.30, 0.34, oakMidMat);

  // 7 榀精雕立柱 + 重型橡木锤梁屋架 + 斜撑拱肋 + 锻铁联结箍件
  // trussXs[4] 由 5.4 右移至 6.8，在 [0.2..6.8] 形成无柱净空开间，彻底让开玛莎哥特拱门与 GPT 主徽（净空 >= 0.28m）！
  const trussXs = [-15.4, -10.4, -5.0, 0.2, 6.8, 10.4, 15.4];
  const colPlinthBotGeo = buildBeveledPlinthGeo(0.78, 0.22, 0.80, 0.026);
  const colPlinthMidGeo = buildBeveledPlinthGeo(0.68, 0.44, 0.70, 0.024);
  const colPlinthCapGeo = buildBeveledPlinthGeo(0.58, 0.14, 0.60, 0.018);
  trussXs.forEach((tx, tIdx) => {
    const bayGroup = new THREE.Group();
    bayGroup.position.x = tx;

    // (a) 暖灰倒角三级阶梯石柱础 + 倒角凹槽橡木主立柱 + 雕花斗拱柱头（彻底告别惨白直角泡沫砖！）
    const plinthBot = new THREE.Mesh(colPlinthBotGeo, stonePlinthDarkMat);
    plinthBot.position.set(0, 0.11, -5.65);
    const plinthMid = new THREE.Mesh(colPlinthMidGeo, stonePlinthCarvedMat);
    plinthMid.position.set(0, 0.44, -5.65);
    const plinthCap = new THREE.Mesh(colPlinthCapGeo, stonePlinthTrimMat);
    plinthCap.position.set(0, 0.73, -5.65);

    const colCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 9.9, 0.48)), oakDarkMat);
    colCore.position.set(0, 5.75, -5.65);
    colCore.castShadow = true;
    colCore.receiveShadow = true;
    // 立柱四面雕花凸棱与装饰凹槽
    [-0.17, 0.17].forEach((fx) => {
      const flute = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 8.8, 0.54)), oakMidMat);
      flute.position.set(fx, 5.55, -5.65);
      bayGroup.add(flute);
    });
    // 雕花斗拱石木承重牛腿与柱头（托起锤梁下拱肋）
    const stoneCorbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.54, 0.68)), stoneCarvedMat);
    stoneCorbel.position.set(0, 7.12, -5.45);
    const capStep1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.24, 0.64)), oakMidMat);
    capStep1.position.set(0, 9.32, -5.58);
    const capStep2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.22, 0.78)), oakWarmMat);
    capStep2.position.set(0, 9.55, -5.55);
    const capBrassTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.055, 0.68)), brassMat);
    capBrassTrim.position.set(0, 9.43, -5.56);
    bayGroup.add(plinthBot, plinthMid, plinthCap, colCore, stoneCorbel, capStep1, capStep2, capBrassTrim);

    // (b) 前后重型悬挑橡木锤梁（hammer-beams）+ 雕饰锤头滴珠 + 锻铁箍带
    const rearHammer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.44, 4.15)), oakDarkMat);
    rearHammer.position.set(0, 9.68, -3.72);
    const rearDrop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.07, 0.52, 8)), oakWarmMat);
    rearDrop.position.set(0, 9.28, -1.78);
    const rearBossRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.19, 0.032, 6, 12)), brassMat);
    rearBossRing.rotation.x = Math.PI * 0.5;
    rearBossRing.position.set(0, 9.44, -1.78);
    const frontHammer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.44, 4.15)), oakDarkMat);
    frontHammer.position.set(0, 9.68, 9.65);
    const frontDrop = rearDrop.clone();
    frontDrop.position.set(0, 9.28, 7.72);
    bayGroup.add(rearHammer, rearDrop, rearBossRing, frontHammer, frontDrop);

    // (c) 实体斜撑拱肋（后下拱肋 + 前下拱肋 + 主穹顶双侧大拱肋）
    bayGroup.add(
      rearLowerBraceProto.clone(),
      frontLowerBraceProto.clone(),
      rearVaultArchProto.clone(),
      frontVaultArchProto.clone()
    );

    // 拱肩镂空哥特木花格竖棂（连接下拱肋与锤梁底面）
    [-4.35, -3.55, -2.80].forEach((sz, si) => {
      const hStrut = 1.45 - si * 0.44;
      const mull = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, hStrut, 0.11)), oakWarmMat);
      mull.position.set(0, 9.50 - hStrut * 0.5, sz);
      bayGroup.add(mull);
    });

    // (d) 锤柱（hammer-posts）、上系梁（collar beam）、主屋架斜梁（principal rafters）、雕花中柱与对称斜撑
    const rearPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 2.55, 0.34)), oakDarkMat);
    rearPost.position.set(0, 10.95, -2.05);
    const frontPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 2.55, 0.34)), oakDarkMat);
    frontPost.position.set(0, 10.95, 7.95);
    const collarBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.40, 11.4)), oakDarkMat);
    collarBeam.position.set(0, 12.18, 2.95);
    const collarIron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.18, 0.72)), ironMat);
    collarIron.position.set(0, 12.18, 2.95);
    // 穹顶中心锻铁鎏金纹章拱心饰件
    const crownBoss = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.24, 0.16, 8)), brassMat);
    crownBoss.position.set(0, 11.92, 2.95);
    const crownRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.30, 0.04, 6, 12)), ironMat);
    crownRim.rotation.x = Math.PI * 0.5;
    crownRim.position.set(0, 11.88, 2.95);

    const rafterB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.38, 12.4)), oakDarkMat);
    rafterB.position.set(0, 11.98, -1.0);
    rafterB.rotation.x = -0.291;
    const rafterF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.38, 12.8)), oakDarkMat);
    rafterF.position.set(0, 11.92, 10.2);
    rafterF.rotation.x = 0.291;
    const kingPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 2.05, 0.30)), oakMidMat);
    kingPost.position.set(0, 12.95, 4.5);
    // 中柱两侧 V 型斜撑
    [-1, 1].forEach((sd) => {
      const qStrut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 1.95, 0.20)), oakWarmMat);
      qStrut.position.set(0, 12.78, 4.5 + sd * 1.15);
      qStrut.rotation.x = sd * 0.68;
      bayGroup.add(qStrut);
    });
    // 锤梁-锤柱节点锻铁铆钉包角铁板
    [-2.05, 7.95].forEach((jz) => {
      const gusset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.48, 0.44)), ironMat);
      gusset.position.set(0, 9.72, jz);
      bayGroup.add(gusset);
    });

    bayGroup.add(rearPost, frontPost, collarBeam, collarIron, crownBoss, crownRim, rafterB, rafterF, kingPost);
    archGroup.add(bayGroup);

    // (e) 榀间纵向剪力拱肋（沿 X 串联相邻锤梁屋架，形成完整木构交叉穹顶感）
    if (tIdx < trussXs.length - 1) {
      const nx = trussXs[tIdx + 1];
      const baySpan = nx - tx;
      const midX = (tx + nx) * 0.5;
      [-2.05, 2.95].forEach((wz, wi) => {
        const wy = wi === 0 ? 10.2 : 12.18;
        const wArch = new THREE.Mesh(
          tracker.geo(new THREE.TorusGeometry(baySpan * 0.48, 0.11, 6, 16, Math.PI)),
          oakMidMat
        );
        wArch.position.set(midX, wy - baySpan * 0.22, wz);
        wArch.scale.set(1, 0.48, 1);
        archGroup.add(wArch);
      });
    }
  });

  // 1.4 二层挑空木廊道与精雕车木栏杆（分段严密绕开壁炉烟囱；精雕弧形卷草牛腿厚 0.12m 严避玛莎档案拱与勋牌区！）
  const mezzCorbelShape = new THREE.Shape();
  mezzCorbelShape.moveTo(0, 0);
  mezzCorbelShape.lineTo(0.68, 0);
  mezzCorbelShape.quadraticCurveTo(0.54, -0.08, 0.36, -0.14);
  mezzCorbelShape.bezierCurveTo(0.22, -0.20, 0.18, -0.34, 0.05, -0.40);
  mezzCorbelShape.lineTo(0, -0.40);
  mezzCorbelShape.closePath();
  const mezzCorbelGeo = tracker.geo(new THREE.ExtrudeGeometry(mezzCorbelShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 2,
  }));
  // 旋转使 shapeX -> +Z（从后墙向前伸出 0.68m 托住廊板底面），shapeY -> +Y（厚仅 0.13m <= 0.14m）
  mezzCorbelGeo.rotateY(-Math.PI * 0.5);
  mezzCorbelGeo.translate(0.055, 0, 0);
  mezzCorbelGeo.computeVertexNormals();

  const mezzSegments = [
    { x: -12.6, w: 9.2 },
    { x: 6.1, w: 22.0 },
  ];
  mezzSegments.forEach(({ x, w }) => {
    const deck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.30, 1.88)), oakDarkMat);
    deck.position.set(x, 5.05, -5.05);
    const fascia = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.14, 0.12)), oakWarmMat);
    fascia.position.set(x, 4.98, -4.08);
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.14, 0.18)), oakMidMat);
    railTop.position.set(x, 5.96, -4.18);
    const railBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.11, 0.14)), oakMidMat);
    railBot.position.set(x, 5.25, -4.18);
    archGroup.add(deck, fascia, railTop, railBot);

    const posts = Math.max(3, Math.floor(w / 0.85));
    for (let i = 0; i <= posts; i++) {
      const px = x - w * 0.5 + (i / posts) * w;
      const isMajor = i % 3 === 0;
      if (isMajor) {
        const newel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 0.98, 0.15)), oakDarkMat);
        newel.position.set(px, 5.62, -4.18);
        const capBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.08, 8, 8)), brassMat);
        capBall.position.set(px, 6.16, -4.18);
        archGroup.add(newel, capBall);
        // 严避玛莎档案拱 [2.85, 6.75]、冒险者等级勋牌 [6.50, 9.35] 与悬赏板蓝盾 [-3.10, -1.30]
        const clearForCorbel =
          !(px >= 2.85 && px <= 9.35) &&
          !(px >= -3.10 && px <= -1.30);
        if (clearForCorbel) {
          const corbel = new THREE.Mesh(mezzCorbelGeo, oakMidMat);
          corbel.position.set(px, 4.91, -5.92);
          archGroup.add(corbel);
        }
      } else {
        const spindle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.044, 0.70, 7)), oakWarmMat);
        spindle.position.set(px, 5.60, -4.18);
        archGroup.add(spindle);
      }
    }
  });

  // 1.5 后墙高处 3 扇高拱格子窗 + 克制丁达尔体积光柱（精准居中于立柱开间之间，严控高光曝光不炸白）
  const winPaneTex = worldTex.windowPanes(true); // 共享纹理，绝不入 tracker.tex
  const highWindows = [];
  [-12.9, -2.4, 7.9].forEach((wx, idx) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 7.65, -5.92);

    const paneMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: winPaneTex,
      emissiveMap: winPaneTex,
      emissive: new THREE.Color(0xf7e3be),
      emissiveIntensity: 0.18,
      roughness: 0.18,
    }));
    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.35, 2.75)), paneMat);
    const frameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 2.95, 0.32)), oakDarkMat);
    frameL.position.set(-1.26, 0, 0.08);
    const frameR = frameL.clone();
    frameR.position.x = 1.26;
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.9, 0.24, 0.48)), stoneTrimMat);
    sill.position.set(0, -1.46, 0.14);
    const arch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.22, 0.14, 10, 20, Math.PI)), oakDarkMat);
    arch.position.set(0, 1.34, 0.08);
    const archGlass = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.16, 20, 0, Math.PI)), paneMat);
    archGlass.position.set(0, 1.34, -0.01);
    wg.add(pane, archGlass, frameL, frameR, sill, arch);

    const shaft = H.createVolumetricShaft(tracker, {
      topR: 0.96,
      botR: 2.35,
      height: 11.4,
      color: 0xf7e0b6,
      opacity: 0.06,
    });
    shaft.mesh.position.set(idx === 0 ? 1.1 : idx === 2 ? -0.9 : 0.4, -3.5, 4.4);
    shaft.mesh.rotation.set(0.58, 0, idx === 2 ? 0.12 : -0.14);
    wg.add(shaft.mesh);

    archGroup.add(wg);
    highWindows.push({ paneMat, shaft });
  });

  // 1.6 三处真实 3D 出口木门建筑（与 3 个传送门精准呼应）
  function buildGuildDoor({ x, z, rotY, width, height, title, sub, lanternColor }) {
    const dg = new THREE.Group();
    dg.position.set(x, 0, z);
    dg.rotation.y = rotY;

    // 粗石拱门框 + 厚重橡木双扇门板
    const jambL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, height + 0.35, 0.52)), stoneTrimMat);
    jambL.position.set(-width * 0.5 - 0.16, (height + 0.35) * 0.5, 0);
    const jambR = jambL.clone();
    jambR.position.x = width * 0.5 + 0.16;
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.9, 0.42, 0.64)), oakDarkMat);
    lintel.position.set(0, height + 0.22, 0.04);

    const doorPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, height, 0.18)), oakMidMat);
    doorPanel.position.set(0, height * 0.5, -0.05);
    const midSeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, height, 0.22)), oakDarkMat);
    midSeam.position.set(0, height * 0.5, -0.03);
    dg.add(jambL, jambR, lintel, doorPanel, midSeam);

    // 包铁横带与黄铜门环
    [0.55, height * 0.5, height - 0.55].forEach((hy) => {
      const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.12, 0.12, 0.22)), ironMat);
      strap.position.set(0, hy, -0.02);
      dg.add(strap);
    });
    [-0.3, 0.3].forEach((kx) => {
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.024, 8, 16)), brassMat);
      ring.position.set(kx, height * 0.46, 0.12);
      dg.add(ring);
    });

    // 门楣木牌匾
    const signTex = makeCanvasTex(512, 128, (c, w, h) => {
      c.fillStyle = '#332014';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#d4a64a';
      c.lineWidth = 8;
      c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = '#fde68a';
      c.font = 'bold 42px Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(title, w * 0.5, h * 0.42);
      c.fillStyle = '#e2d6be';
      c.font = '24px sans-serif';
      c.fillText(sub, w * 0.5, h * 0.78);
    });
    const signMat = tracker.mat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 }));
    const signBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.3, 0.64, 0.1)), signMat);
    signBoard.position.set(0, height + 0.76, 0.14);
    dg.add(signBoard);

    // 门侧铁艺壁灯
    const glowMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: new THREE.Color(lanternColor),
      emissiveIntensity: 2.1,
      roughness: 0.2,
    }));
    const lBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.1, 0.34, 6)), glowMat);
    lBody.position.set(width * 0.5 + 0.38, height * 0.78, 0.35);
    const lCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.18, 0.16, 6)), ironMat);
    lCap.position.set(width * 0.5 + 0.38, height * 0.78 + 0.24, 0.35);
    const lArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, 0.08, 0.36)), ironMat);
    lArm.position.set(width * 0.5 + 0.38, height * 0.78 + 0.14, 0.18);
    dg.add(lBody, lCap, lArm);

    root.add(dg);
    return glowMat;
  }

  const doorGlowMats = [
    buildGuildDoor({ x: -17.12, z: 0.9, rotY: Math.PI * 0.5, width: 2.35, height: 3.3, title: '澄岚镇 · 冒险者公会', sub: '← 步出正门 · 澄岚水街', lanternColor: 0xffc66d }),
    buildGuildDoor({ x: -17.12, z: -2.05, rotY: Math.PI * 0.5, width: 1.55, height: 2.75, title: '南廊偏门', sub: '← 通往霁馆歇脚', lanternColor: 0x7dd3fc }),
    buildGuildDoor({ x: 17.12, z: 0.3, rotY: -Math.PI * 0.5, width: 2.1, height: 3.1, title: '北林出击门', sub: '整备出发 · 前往澄岚北林 →', lanternColor: 0x34d399 }),
  ];

  // 1.7 大厅核心景观① · 宏伟精雕顶檐木框「悬赏委托公告板」（x: -2.2, z: -4.4，错落牛皮纸悬赏令 + 3D 火漆蜡封丝带）
  const bountyGroup = new THREE.Group();
  bountyGroup.position.set(-2.2, 0, -4.4);
  root.add(bountyGroup);

  // 暖灰倒角石柱础、锻铁箍立柱、弧形斜撑与双坡顶檐木框
  const bountyPlinthGeo = buildBeveledPlinthGeo(0.44, 0.26, 0.92, 0.022);
  [-2.02, 2.02].forEach((bx) => {
    const stonePlinth = new THREE.Mesh(bountyPlinthGeo, stonePlinthCarvedMat);
    stonePlinth.position.set(bx, 0.13, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 3.60, 0.26)), oakDarkMat);
    post.position.set(bx, 2.02, 0);
    post.castShadow = true;
    const ironCollarLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.12, 0.30)), ironMat);
    ironCollarLow.position.set(bx, 0.44, 0);
    const ironCollarHi = ironCollarLow.clone();
    ironCollarHi.position.y = 3.44;
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.18, 0.36)), oakWarmMat);
    cap.position.set(bx, 3.68, 0);
    // 弧形雕花斜撑托起顶檐
    const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.68, 0.14)), oakMidMat);
    brace.position.set(bx + (bx < 0 ? 0.26 : -0.26), 3.36, 0.08);
    brace.rotation.z = bx < 0 ? -0.62 : 0.62;
    bountyGroup.add(stonePlinth, post, ironCollarLow, ironCollarHi, cap, brace);
  });

  const boardBackingTex = makeCanvasTex(768, 512, (c, w, h) => {
    c.fillStyle = '#533520';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 34) {
      c.fillStyle = y % 68 === 0 ? 'rgba(26,14,6,0.24)' : 'rgba(255,220,170,0.06)';
      c.fillRect(0, y, w, 32);
    }
    // 细密软木/老橡木钉板纹理
    for (let i = 0; i < 650; i++) {
      const rx = (i * 97) % w;
      const ry = (i * 53) % h;
      c.fillStyle = i % 2 === 0 ? 'rgba(20,10,4,0.12)' : 'rgba(245,215,175,0.06)';
      c.fillRect(rx, ry, 4, 2);
    }
    c.strokeStyle = '#2d1a0d';
    c.lineWidth = 14;
    c.strokeRect(7, 7, w - 14, h - 14);
    c.fillStyle = '#f5e1b8';
    c.font = 'bold 34px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('✦ 澄 岚 镇 冒 险 者 委 托 悬 赏 榜 ✦', w * 0.5, 48);
    c.strokeStyle = 'rgba(245,225,184,0.45)';
    c.lineWidth = 2;
    c.beginPath(); c.moveTo(64, 68); c.lineTo(w - 64, 68); c.stroke();
  });
  const boardBack = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(3.86, 2.58, 0.14)),
    makePbrMat({ map: boardBackingTex, roughness: 0.84, metalness: 0.03 }, 'walnut', 2, 1.5, 0.42)
  );
  boardBack.position.set(0, 2.25, 0);
  // 多层立体外框（上下左右浮雕木线脚 + 黄铜护角钉 + 底部卷轴搁架）
  const frameTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.12, 0.18, 0.26)), oakDarkMat);
  frameTop.position.set(0, 3.56, 0.05);
  const frameBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.18, 0.16, 0.34)), oakWarmMat);
  frameBot.position.set(0, 0.94, 0.10);
  const boardHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.48, 0.22, 0.54)), oakDarkMat);
  boardHeader.position.set(0, 3.74, 0.08);
  // 精雕双坡人字顶檐（前后瓦檐 + 山墙三角封板 + 暴露迷你椽头 + 铜脊条）
  const eaveF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.68, 0.11, 0.64)), oakMidMat);
  eaveF.position.set(0, 3.98, 0.28);
  eaveF.rotation.x = 0.40;
  const eaveB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.68, 0.11, 0.56)), oakMidMat);
  eaveB.position.set(0, 3.98, -0.18);
  eaveB.rotation.x = -0.40;
  const eaveRidge = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.06, 4.74, 8)), copperMat);
  eaveRidge.rotation.z = Math.PI * 0.5;
  eaveRidge.position.set(0, 4.14, 0.06);
  for (let ri = -5; ri <= 5; ri++) {
    const raf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, 0.09, 0.52)), oakWarmMat);
    raf.position.set(ri * 0.42, 3.86, 0.24);
    raf.rotation.x = 0.40;
    bountyGroup.add(raf);
  }
  // 顶檐两端悬垂暖光小铁灯（映亮牛皮纸悬赏令）
  [-2.08, 2.08].forEach((lx) => {
    const lHook = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.05, 0.34)), ironMat);
    lHook.position.set(lx, 3.70, 0.30);
    const lGlow = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.08, 0.065, 0.22, 6)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xffb84d, emissiveIntensity: 1.45, roughness: 0.25 }))
    );
    lGlow.position.set(lx, 3.52, 0.44);
    const lHat = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.10, 6)), ironMat);
    lHat.position.set(lx, 3.66, 0.44);
    bountyGroup.add(lHook, lGlow, lHat);
  });
  // 四角黄铜雕花护角片
  [[-1.88, 3.48], [1.88, 3.48], [-1.88, 1.02], [1.88, 1.02]].forEach(([cx, cy]) => {
    const br = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.18, 0.04)), brassMat);
    br.position.set(cx, cy, 0.15);
    bountyGroup.add(br);
  });
  // 底部卷轴搁架上摆放空白牛皮纸卷与火漆封蜡盒
  [-1.35, -1.16].forEach((rx, ri) => {
    const roll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.44, 8)), ivoryMat);
    roll.rotation.z = Math.PI * 0.5 + (ri === 0 ? 0.08 : -0.06);
    roll.position.set(rx, 1.06, 0.18);
    bountyGroup.add(roll);
  });
  bountyGroup.add(boardBack, frameTop, frameBot, boardHeader, eaveF, eaveB, eaveRidge);

  // 锻打拉丝精钢刃材（256×256 拉丝/锻锤/刃口开锋高光 CanvasTexture，metalness=0.48, roughness=0.34，告别灰纸板黑锯齿！）
  const forgedAxeSteelTex = makeCanvasTex(256, 256, (c, w, h) => {
    const base = c.createLinearGradient(0, 0, w, 0);
    base.addColorStop(0.0, '#4d5662');
    base.addColorStop(0.32, '#798595');
    base.addColorStop(0.68, '#a6b2c2');
    base.addColorStop(0.86, '#d9e3ef');
    base.addColorStop(1.0, '#f3f7fc');
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    // 细密横向金属拉丝磨痕
    for (let y = 0; y < h; y += 2) {
      const v = Math.sin(y * 0.45) * 0.5 + 0.5;
      c.fillStyle = y % 4 === 0
        ? `rgba(255,255,255,${0.05 + v * 0.09})`
        : `rgba(24,30,40,${0.05 + (1 - v) * 0.08})`;
      c.fillRect(0, y, w, 1.5);
    }
    // 斧颈内侧手工锻打浅锤印
    for (let i = 0; i < 36; i++) {
      const hx = 14 + ((i * 37) % Math.floor(w * 0.55));
      const hy = 12 + ((i * 61) % (h - 24));
      const hr = 8 + (i % 4) * 4;
      const g = c.createRadialGradient(hx - 2, hy - 2, 1, hx, hy, hr);
      g.addColorStop(0, 'rgba(225,235,248,0.16)');
      g.addColorStop(0.65, 'rgba(38,44,54,0.14)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(hx, hy, hr, 0, Math.PI * 2); c.fill();
    }
    // 刃口开锋斜切冷银亮带
    const bevel = c.createLinearGradient(w * 0.78, 0, w, 0);
    bevel.addColorStop(0, 'rgba(255,255,255,0)');
    bevel.addColorStop(0.45, 'rgba(245,250,255,0.45)');
    bevel.addColorStop(1, 'rgba(255,255,255,0.75)');
    c.fillStyle = bevel;
    c.fillRect(w * 0.78, 0, w * 0.22, h);
  });
  const forgedAxeSteelMat = makePbrMat({
    color: 0xdce4ee,
    map: forgedAxeSteelTex,
    metalness: 0.48,
    roughness: 0.34,
  }, 'iron', 1.4, 1.4, 0.28);

  // 共享辅助：精雕弧刃锻打精钢双战斧（平滑 curveSegments=24 弯月弧刃 + 铜箍 + 车削橡木柄 + 配重尾锥）
  function buildCurvedBattleAxe(side, { haftLen = 1.48, bladeScale = 1.0 } = {}) {
    const axe = new THREE.Group();
    const haft = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.024 * bladeScale, 0.029 * bladeScale, haftLen, 12)),
      oakDarkMat
    );
    const gripBand = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.032 * bladeScale, 0.032 * bladeScale, haftLen * 0.24, 12)),
      crimsonClothMat
    );
    gripBand.position.y = -haftLen * 0.26;
    const headSocket = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.042 * bladeScale, 0.040 * bladeScale, 0.19 * bladeScale, 12)),
      brassMat
    );
    headSocket.position.y = haftLen * 0.31;
    const topFinial = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(0.034 * bladeScale, 0.18 * bladeScale, 8)),
      forgedAxeSteelMat
    );
    topFinial.position.y = haftLen * 0.5 + 0.07 * bladeScale;
    const pommel = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.044 * bladeScale, 10, 8)),
      brassMat
    );
    pommel.position.y = -haftLen * 0.5 - 0.02;

    // 弯月形弧刃斧头（外刃弧曲、内颈收腰，平滑高段数倒角锻钢锋，归一化刃面 UV！）
    const s = bladeScale;
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0.02 * s, 0.08 * s);
    bladeShape.quadraticCurveTo(0.16 * s, 0.14 * s, 0.34 * s, 0.26 * s);
    bladeShape.quadraticCurveTo(0.45 * s, 0.0, 0.34 * s, -0.26 * s);
    bladeShape.quadraticCurveTo(0.16 * s, -0.14 * s, 0.02 * s, -0.08 * s);
    bladeShape.closePath();
    const bladeGeo = tracker.geo(new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.022 * s,
      bevelEnabled: true,
      bevelThickness: 0.010 * s,
      bevelSize: 0.009 * s,
      bevelSegments: 3,
      curveSegments: 24,
    }));
    bladeGeo.translate(0, 0, -0.011 * s);
    // 归一化斧刃 UV：使 u 从斧颈 (0) 过渡到开锋亮刃口 (1)
    const bPos = bladeGeo.attributes.position;
    const bUv = bladeGeo.attributes.uv;
    if (bPos && bUv) {
      const spanX = Math.max(0.001, 0.44 * s);
      const spanY = Math.max(0.001, 0.56 * s);
      for (let i = 0; i < bPos.count; i++) {
        const px = bPos.getX(i);
        const py = bPos.getY(i);
        bUv.setXY(i, THREE.MathUtils.clamp((px - 0.01 * s) / spanX, 0, 1), THREE.MathUtils.clamp((py + 0.28 * s) / spanY, 0, 1));
      }
      bUv.needsUpdate = true;
    }
    if (side < 0) bladeGeo.scale(-1, 1, 1);
    bladeGeo.computeVertexNormals();
    const blade = new THREE.Mesh(bladeGeo, forgedAxeSteelMat);
    blade.position.y = haftLen * 0.31;

    // 斧背破甲尖刺
    const backSpike = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.034 * s, 0.17 * s, 6)), forgedAxeSteelMat);
    backSpike.rotation.z = side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    backSpike.position.set(-side * 0.11 * s, haftLen * 0.31, 0);

    axe.add(haft, gripBand, headSocket, topFinial, pommel, blade, backSpike);
    return axe;
  }

  // 皇家蓝珐琅金属釉材质（供北林整备武器架澄岚圆盾复用）
  const royalCrestBlueMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1648b8,
    roughness: 0.22,
    metalness: 0.38,
    clearcoat: 0.88,
    clearcoatRoughness: 0.14,
  }));

  // 鸢形哥特盾几何辅助（壁炉上方冰鹿首胸像盾牌复用）
  function buildGothicKiteShape(w, h) {
    const sh = new THREE.Shape();
    sh.moveTo(-w * 0.5, h * 0.46);
    sh.quadraticCurveTo(0, h * 0.54, w * 0.5, h * 0.46);
    sh.lineTo(w * 0.48, h * 0.06);
    sh.bezierCurveTo(w * 0.44, -h * 0.22, w * 0.20, -h * 0.40, 0, -h * 0.54);
    sh.bezierCurveTo(-w * 0.20, -h * 0.40, -w * 0.44, -h * 0.22, -w * 0.48, h * 0.06);
    sh.closePath();
    return sh;
  }

  // 顶部冒险者公会核心主徽：GPT 唯一稳定高精浮雕纹章（crest_adventurer_guild）+ 倒角鎏金浮雕框（烘焙 H.applyVerticalCavityAO）+ 背后外展弧刃双战斧
  // 精准落位于 y = 4.42, z = 0.34（总高 0.88m 占 [3.98, 4.86]：坐实顶檐、严避二层木廊底缘 y = 4.91、绝不挡下方悬赏榜字牌！）
  const crestGroup = new THREE.Group();
  crestGroup.position.set(0, 4.42, 0.34);

  const guildCrestTex = worldTex && typeof worldTex.heraldryTexture === 'function'
    ? worldTex.heraldryTexture('crest_adventurer_guild')
    : null;
  if (guildCrestTex) {
    guildCrestTex.wrapS = THREE.ClampToEdgeWrapping;
    guildCrestTex.wrapT = THREE.ClampToEdgeWrapping;
  }

  const crestFrameGoldMat = makePbrMat({
    color: 0xd9ad52,
    roughness: 0.32,
    metalness: 0.86,
    vertexColors: true,
  }, 'iron', 1.5, 1.5, 0.26);
  const crestBackingOakMat = makePbrMat({
    color: 0x3b2618,
    roughness: 0.72,
    metalness: 0.06,
    vertexColors: true,
  }, 'walnut', 1.5, 1.5, 0.48);

  // 切角巴洛克浮雕外框（0.88×0.88，内窗 0.72×0.72，全量烘焙垂直凹隙 AO）
  const cHw = 0.44, cHh = 0.44, cCh = 0.055, cIw = 0.36, cIh = 0.36;
  const crestFrameShape = new THREE.Shape();
  crestFrameShape.moveTo(-cHw + cCh, -cHh);
  crestFrameShape.lineTo(cHw - cCh, -cHh);
  crestFrameShape.lineTo(cHw, -cHh + cCh);
  crestFrameShape.lineTo(cHw, cHh - cCh);
  crestFrameShape.lineTo(cHw - cCh, cHh);
  crestFrameShape.lineTo(-cHw + cCh, cHh);
  crestFrameShape.lineTo(-cHw, cHh - cCh);
  crestFrameShape.lineTo(-cHw, -cHh + cCh);
  crestFrameShape.closePath();
  const crestHole = new THREE.Path();
  crestHole.moveTo(-cIw, -cIh);
  crestHole.lineTo(cIw, -cIh);
  crestHole.lineTo(cIw, cIh);
  crestHole.lineTo(-cIw, cIh);
  crestHole.closePath();
  crestFrameShape.holes.push(crestHole);

  const crestFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(crestFrameShape, {
    depth: 0.070,
    bevelEnabled: true,
    bevelThickness: 0.020,
    bevelSize: 0.018,
    bevelSegments: 2,
  }));
  crestFrameGeo.translate(0, 0, -0.035);
  if (typeof H.applyVerticalCavityAO === 'function') {
    H.applyVerticalCavityAO(crestFrameGeo, {
      shadowColor: 0x453016,
      bottomBand: 0.20,
      bottomStrength: 0.18,
      topBand: 0.14,
      topStrength: 0.10,
      downwardStrength: 0.22,
    });
  }
  const crestFrameMesh = new THREE.Mesh(crestFrameGeo, crestFrameGoldMat);
  crestFrameMesh.castShadow = true;

  const crestBackGeo = tracker.geo(new THREE.BoxGeometry(0.82, 0.82, 0.055));
  if (typeof H.applyVerticalCavityAO === 'function') {
    H.applyVerticalCavityAO(crestBackGeo, { shadowColor: 0x24150c, bottomStrength: 0.16, downwardStrength: 0.18 });
  }
  const crestBackMesh = new THREE.Mesh(crestBackGeo, crestBackingOakMat);
  crestBackMesh.position.z = -0.014;

  // 底部暗橡木承托座（严密锚接悬赏榜人字屋檐前坡）
  const crestPlinthGeo = tracker.geo(new THREE.BoxGeometry(0.64, 0.075, 0.12));
  if (typeof H.applyVerticalCavityAO === 'function') {
    H.applyVerticalCavityAO(crestPlinthGeo, { shadowColor: 0x20130a, bottomStrength: 0.22, downwardStrength: 0.20 });
  }
  const crestPlinth = new THREE.Mesh(crestPlinthGeo, crestBackingOakMat);
  crestPlinth.position.set(0, -0.44, -0.02);

  // 四角锻造黄铜菱形铆钉花饰
  const crestStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.026, 0));
  crestStudGeo.scale(1.0, 1.0, 0.45);
  if (typeof H.applyVerticalCavityAO === 'function') {
    H.applyVerticalCavityAO(crestStudGeo, { shadowColor: 0x453016, bottomStrength: 0.12, downwardStrength: 0.16 });
  }
  [[-0.395, -0.395], [0.395, -0.395], [-0.395, 0.395], [0.395, 0.395]].forEach(([sx, sy]) => {
    const stud = new THREE.Mesh(crestStudGeo, crestFrameGoldMat);
    stud.position.set(sx, sy, 0.054);
    crestGroup.add(stud);
  });

  // 高精浮雕质感 GPT 冒险者公会主徽板面（共享纹理严禁入 tracker.tex）
  const crestPlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: guildCrestTex,
    normalMap: (guildCrestTex && guildCrestTex.userData && guildCrestTex.userData.normalMap) || null,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: (guildCrestTex && guildCrestTex.userData && guildCrestTex.userData.roughnessMap) || null,
    roughness: 0.44,
    metalness: 0.18,
  }));
  const crestPlate = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.74, 0.74)), crestPlateMat);
  crestPlate.position.set(0, 0, 0.022);
  crestPlate.receiveShadow = true;

  // 切角金框 GPT 冒险者公会核心主徽干净居中呈现（彻底移除多余背后双战斧）
  crestGroup.add(crestFrameMesh, crestBackMesh, crestPlinth, crestPlate);
  bountyGroup.add(crestGroup);

  // 10 套独立高精 512×640 铜版画羊皮纸悬赏单（差异化底色、折角、边框、蜡封与铜版线刻插图，彻底废除简笔画！）
  const POSTER_CATALOG = [
    { key: 'wolf_pack', cat: 0, bg0: '#f2e1bc', bg1: '#cfa96e', band: '#7f1d1d', rank: 'A', title: '北林霜狼清剿', sub: '目标：霜狼群 · 溪口北坡', reward: '赏金 18 枚银币', seal: '#9f1224', fold: 'tr', art: 'wolf' },
    { key: 'snow_stag', cat: 0, bg0: '#efe3c6', bg1: '#c7a978', band: '#6c1e2a', rank: 'A', title: '寒角雪鹿追踪', sub: '目标：成群雪角鹿 · 交鹿角', reward: '赏金 22 枚银币', seal: '#881337', fold: 'bl', art: 'stag' },
    { key: 'ice_bear', cat: 0, bg0: '#edd9b4', bg1: '#c19660', band: '#881b1b', rank: 'S', title: '冰熊寒巢警戒', sub: '目标：霜鬃冰熊 · 限银级以上', reward: '赏金 35 枚银币', seal: '#b91c1c', fold: 'br', art: 'bear' },
    { key: 'frost_herb', cat: 1, bg0: '#edf0d5', bg1: '#c6c697', band: '#1b5e36', rank: 'B', title: '寒雾冰蓝草采摘', sub: '交付：澄岚药师铺 · 需带露', reward: '赏金 12 枚银币', seal: '#15803d', fold: 'tr', art: 'bellflower' },
    { key: 'snow_lotus', cat: 1, bg0: '#f3eed8', bg1: '#cfc59d', band: '#1f5741', rank: 'B', title: '霜溪雪莲药引', sub: '采集：寒雾溪上游冰崖三株', reward: '赏金 15 枚银币', seal: '#166534', fold: 'tl', art: 'lotus' },
    { key: 'pine_fungi', cat: 1, bg0: '#e8e5c7', bg1: '#bcb78b', band: '#3f5a2a', rank: 'C', title: '松林萤菇采集', sub: '采集：古松林隙湿苔两篮', reward: '赏金 9 枚银币', seal: '#365314', fold: 'bl', art: 'fungi' },
    { key: 'caravan_cedar', cat: 2, bg0: '#f5e4be', bg1: '#d2ae72', band: '#92400e', rank: 'S', title: '雪松驿商队护送', sub: '拂晓启程 · 附热麦酒补给', reward: '赏金 25 枚银币', seal: '#b45309', fold: 'br', art: 'wagon' },
    { key: 'bridge_patrol', cat: 2, bg0: '#ece5d0', bg1: '#c3b899', band: '#1d4587', rank: 'B', title: '东水桥夜巡护卫', sub: '协助澄岚卫兵巡查河道货栈', reward: '赏金 14 枚银币', seal: '#1e40af', fold: 'tr', art: 'bridge' },
    { key: 'lost_satchel', cat: -1, bg0: '#ead6af', bg1: '#c29f6d', band: '#573b24', rank: 'C', title: '寻回失落旅囊', sub: '特征：蓝布铜扣 · 遗于西道', reward: '赏金 6 枚银币', seal: '#7c2d12', fold: 'tl', art: 'satchel' },
    { key: 'timber_clear', cat: -1, bg0: '#e4d5b6', bg1: '#baa37a', band: '#47362b', rank: 'D', title: '西伐木场清道', sub: '清理倒伏枯松并修整车辙', reward: '赏金 8 枚银币', seal: '#6b3a1d', fold: 'bl', art: 'hatchet' },
  ];

  function drawCopperplateArt(c, art, x, y, w, h, inkCol) {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();

    // 铜版画暗金米色底框 + 水平雕版排线背景
    c.fillStyle = 'rgba(72,46,24,0.08)';
    c.fillRect(x, y, w, h);
    c.strokeStyle = 'rgba(66,42,22,0.14)';
    c.lineWidth = 1;
    for (let hy = y + 8; hy < y + h; hy += 7) {
      c.beginPath(); c.moveTo(x + 8, hy); c.lineTo(x + w - 8, hy); c.stroke();
    }

    const cx = x + w * 0.5;
    const cy = y + h * 0.54;
    c.strokeStyle = '#2d1a0d';
    c.fillStyle = '#3c2515';
    c.lineCap = 'round';
    c.lineJoin = 'round';

    if (art === 'wolf') {
      // 远山与残月版画底景
      c.strokeStyle = 'rgba(55,34,18,0.45)';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x + 12, y + h - 22); c.lineTo(x + 86, y + 66); c.lineTo(x + 150, y + h - 22);
      c.moveTo(x + w - 130, y + h - 22); c.lineTo(x + w - 58, y + 78); c.lineTo(x + w - 12, y + h - 22);
      c.stroke();
      c.beginPath(); c.arc(x + w - 54, y + 40, 18, 0.4, Math.PI * 1.75); c.stroke();
      // 仰天霜狼侧面雕版剪影 + 颈毛排线
      c.fillStyle = '#332013';
      c.beginPath();
      c.moveTo(cx - 72, y + h - 10);
      c.quadraticCurveTo(cx - 64, cy + 8, cx - 44, cy - 28);
      c.lineTo(cx - 32, cy - 68); c.lineTo(cx - 10, cy - 38);
      c.lineTo(cx + 12, cy - 66); c.lineTo(cx + 22, cy - 30);
      c.lineTo(cx + 76, cy - 16); c.lineTo(cx + 68, cy + 2);
      c.lineTo(cx + 38, cy + 8); c.lineTo(cx + 62, cy + 22);
      c.lineTo(cx + 30, cy + 32); c.quadraticCurveTo(cx + 46, cy + 56, cx + 62, y + h - 10);
      c.closePath();
      c.fill();
      c.strokeStyle = '#f2e1bc';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(cx + 12, cy - 18); c.lineTo(cx + 28, cy - 16); // 利眼
      c.moveTo(cx - 36, cy + 12); c.lineTo(cx - 12, cy + 26);
      c.moveTo(cx - 26, cy + 28); c.lineTo(cx + 2, cy + 44);
      c.moveTo(cx - 48, cy + 36); c.lineTo(cx - 18, cy + 54);
      c.stroke();
    } else if (art === 'stag') {
      // 寒角雪鹿铜版胸像与对称分叉鹿角
      c.fillStyle = '#382316';
      c.beginPath();
      c.moveTo(cx - 42, y + h - 8);
      c.quadraticCurveTo(cx - 36, cy + 20, cx - 22, cy - 6);
      c.lineTo(cx - 44, cy - 24); c.lineTo(cx - 16, cy - 22);
      c.lineTo(cx, cy - 34); c.lineTo(cx + 16, cy - 22);
      c.lineTo(cx + 44, cy - 24); c.lineTo(cx + 22, cy - 6);
      c.quadraticCurveTo(cx + 36, cy + 20, cx + 42, y + h - 8);
      c.closePath();
      c.fill();
      c.strokeStyle = '#2b180d';
      c.lineWidth = 5;
      [-1, 1].forEach((sd) => {
        c.beginPath();
        c.moveTo(cx + sd * 12, cy - 24);
        c.bezierCurveTo(cx + sd * 38, cy - 46, cx + sd * 72, cy - 58, cx + sd * 102, cy - 84);
        c.moveTo(cx + sd * 40, cy - 42); c.lineTo(cx + sd * 36, cy - 82);
        c.moveTo(cx + sd * 68, cy - 58); c.lineTo(cx + sd * 66, cy - 92);
        c.moveTo(cx + sd * 84, cy - 70); c.lineTo(cx + sd * 116, cy - 64);
        c.stroke();
      });
      c.strokeStyle = '#efe3c6';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(cx, cy - 18); c.lineTo(cx, cy + 24);
      c.moveTo(cx - 14, cy + 34); c.lineTo(cx, cy + 48); c.lineTo(cx + 14, cy + 34);
      c.stroke();
    } else if (art === 'bear') {
      // 冰熊熊掌印与雪崖版画
      c.fillStyle = '#331f13';
      c.beginPath();
      c.ellipse(cx, cy + 22, 46, 36, 0, 0, Math.PI * 2);
      c.fill();
      [[-52, -26, -0.35], [-18, -44, -0.1], [18, -44, 0.1], [52, -26, 0.35]].forEach(([ox, oy, rot]) => {
        c.save();
        c.translate(cx + ox, cy + oy);
        c.rotate(rot);
        c.beginPath(); c.ellipse(0, 0, 15, 22, 0, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.moveTo(-5, -22); c.lineTo(0, -40); c.lineTo(5, -22); c.closePath(); c.fill();
        c.restore();
      });
      c.strokeStyle = '#edd9b4';
      c.lineWidth = 2;
      for (let i = -24; i <= 24; i += 10) {
        c.beginPath(); c.moveTo(cx + i, cy + 2); c.lineTo(cx + i - 6, cy + 44); c.stroke();
      }
    } else if (art === 'bellflower') {
      // 植物铜版画：寒雾冰蓝草花茎、锯齿叶与垂铃花苞
      c.strokeStyle = '#1f452c';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(cx - 8, y + h - 14);
      c.bezierCurveTo(cx - 14, cy + 20, cx - 2, cy - 36, cx + 26, y + 30);
      c.stroke();
      // 锯齿基生叶
      c.fillStyle = '#295637';
      [[-1, -0.6], [1, 0.55], [-0.7, -0.25]].forEach(([sd, rot], li) => {
        c.save();
        c.translate(cx - 6, y + h - 22 - li * 16);
        c.rotate(rot);
        c.beginPath();
        c.moveTo(0, 0); c.quadraticCurveTo(sd * 38, -24, sd * 72, -6);
        c.quadraticCurveTo(sd * 38, 16, 0, 0);
        c.fill();
        c.restore();
      });
      // 三朵悬垂冰蓝铃铛花
      [[cx - 28, cy - 20], [cx + 2, cy - 52], [cx + 38, cy - 32]].forEach(([bx, by]) => {
        c.fillStyle = '#245285';
        c.beginPath();
        c.moveTo(bx, by - 16);
        c.quadraticCurveTo(bx - 22, by + 6, bx - 16, by + 22);
        c.lineTo(bx, by + 14); c.lineTo(bx + 16, by + 22);
        c.quadraticCurveTo(bx + 22, by + 6, bx, by - 16);
        c.fill();
        c.strokeStyle = '#edf0d5'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(bx, by - 8); c.lineTo(bx, by + 12); c.stroke();
      });
    } else if (art === 'lotus') {
      // 霜溪雪莲植物铜版画
      c.strokeStyle = '#214d3b';
      c.lineWidth = 2.4;
      for (let i = -3; i <= 3; i++) {
        c.save();
        c.translate(cx, cy + 28);
        c.rotate(i * 0.32);
        c.fillStyle = i % 2 === 0 ? 'rgba(34,82,66,0.22)' : 'rgba(34,82,66,0.40)';
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(-22, -44, 0, -92 + Math.abs(i) * 10);
        c.quadraticCurveTo(22, -44, 0, 0);
        c.fill();
        c.stroke();
        c.restore();
      }
      // 溪水波纹
      for (let r = 0; r < 3; r++) {
        c.beginPath();
        c.moveTo(x + 34 + r * 20, y + h - 22 + r * 7);
        c.quadraticCurveTo(cx, y + h - 30 + r * 7, x + w - 34 - r * 20, y + h - 22 + r * 7);
        c.stroke();
      }
    } else if (art === 'fungi') {
      // 松林萤菇群落版画
      [[cx - 46, cy + 16, 0.82], [cx + 4, cy - 8, 1.15], [cx + 56, cy + 22, 0.78]].forEach(([mx, my, sc]) => {
        c.fillStyle = '#4a3723';
        c.fillRect(mx - 10 * sc, my, 20 * sc, 54 * sc);
        c.fillStyle = '#3b4e29';
        c.beginPath();
        c.ellipse(mx, my, 42 * sc, 24 * sc, 0, Math.PI, Math.PI * 2);
        c.closePath();
        c.fill();
        c.strokeStyle = '#24170c'; c.lineWidth = 2.5; c.stroke();
        c.fillStyle = '#e8e5c7';
        [-18, 0, 18].forEach((dx) => {
          c.beginPath(); c.arc(mx + dx * sc, my - 10 * sc, 4 * sc, 0, Math.PI * 2); c.fill();
        });
      });
    } else if (art === 'wagon') {
      // 北境蓬车商队铜版画
      c.fillStyle = '#4f321c';
      c.fillRect(cx - 72, cy - 10, 144, 42);
      c.strokeStyle = '#2c190d'; c.lineWidth = 3;
      c.beginPath();
      c.arc(cx, cy - 10, 72, Math.PI, 0);
      c.stroke();
      c.fillStyle = 'rgba(245,228,190,0.65)';
      c.fill();
      for (let rx = -46; rx <= 46; rx += 23) {
        c.beginPath(); c.moveTo(cx + rx, cy - 10); c.lineTo(cx + rx * 0.88, cy - 72 + Math.abs(rx) * 0.35); c.stroke();
      }
      // 辐条大木轮
      [cx - 46, cx + 46].forEach((wx) => {
        c.fillStyle = '#f5e4be';
        c.beginPath(); c.arc(wx, cy + 44, 28, 0, Math.PI * 2); c.fill();
        c.lineWidth = 5; c.stroke();
        c.lineWidth = 2;
        for (let a = 0; a < 8; a++) {
          const ang = (a / 8) * Math.PI * 2;
          c.beginPath(); c.moveTo(wx, cy + 44); c.lineTo(wx + Math.cos(ang) * 26, cy + 44 + Math.sin(ang) * 26); c.stroke();
        }
      });
    } else if (art === 'bridge') {
      // 东水桥石拱与夜巡灯笼版画
      c.fillStyle = '#2d3f5e';
      c.beginPath();
      c.moveTo(x + 14, y + h - 18);
      c.lineTo(x + 14, cy - 14);
      c.quadraticCurveTo(cx, cy - 52, x + w - 14, cy - 14);
      c.lineTo(x + w - 14, y + h - 18);
      c.lineTo(cx + 58, y + h - 18);
      c.arc(cx, y + h - 18, 58, 0, Math.PI, true);
      c.closePath();
      c.fill();
      // 桥头悬灯与星芒
      c.strokeStyle = '#1e2c45'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(cx, cy - 36); c.lineTo(cx, cy - 82); c.lineTo(cx + 22, cy - 82); c.stroke();
      c.fillStyle = '#d97706';
      c.beginPath(); c.arc(cx + 22, cy - 68, 10, 0, Math.PI * 2); c.fill();
    } else if (art === 'satchel') {
      // 旅人皮囊与黄铜扣件版画
      c.fillStyle = '#52341e';
      c.fillRect(cx - 64, cy - 28, 128, 86);
      c.fillStyle = '#3a2212';
      c.beginPath();
      c.moveTo(cx - 68, cy - 30); c.lineTo(cx + 68, cy - 30);
      c.lineTo(cx + 58, cy + 16); c.quadraticCurveTo(cx, cy + 30, cx - 58, cy + 16);
      c.closePath(); c.fill();
      c.strokeStyle = '#c89b44'; c.lineWidth = 4;
      [-32, 32].forEach((sx) => {
        c.strokeRect(cx + sx - 10, cy + 8, 20, 22);
      });
      c.beginPath(); c.arc(cx, cy - 30, 34, Math.PI, 0); c.stroke();
    } else {
      // 伐木交叉手斧与松木柴堆版画
      c.strokeStyle = '#3b2414'; c.lineWidth = 7;
      c.beginPath();
      c.moveTo(cx - 56, cy + 48); c.lineTo(cx + 52, cy - 52);
      c.moveTo(cx + 56, cy + 48); c.lineTo(cx - 52, cy - 52);
      c.stroke();
      c.fillStyle = '#475569';
      c.beginPath(); c.moveTo(cx + 28, cy - 42); c.lineTo(cx + 66, cy - 64); c.lineTo(cx + 58, cy - 22); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(cx - 28, cy - 42); c.lineTo(cx - 66, cy - 64); c.lineTo(cx - 58, cy - 22); c.closePath(); c.fill();
    }

    // 铜版画交叉暗部排线影调 + 外双框线与四角花饰
    c.strokeStyle = 'rgba(45,26,13,0.16)';
    c.lineWidth = 1.2;
    for (let hx = x + 12; hx < x + w - 12; hx += 16) {
      c.beginPath(); c.moveTo(hx, y + h - 32); c.lineTo(hx + 14, y + h - 8); c.stroke();
    }
    c.strokeStyle = inkCol;
    c.lineWidth = 3;
    c.strokeRect(x + 2, y + 2, w - 4, h - 4);
    c.strokeStyle = 'rgba(55,34,18,0.52)';
    c.lineWidth = 1.6;
    c.strokeRect(x + 8, y + 8, w - 16, h - 16);
    [[x + 12, y + 12], [x + w - 12, y + 12], [x + 12, y + h - 12], [x + w - 12, y + h - 12]].forEach(([fx, fy]) => {
      c.fillStyle = inkCol;
      c.beginPath(); c.arc(fx, fy, 3.2, 0, Math.PI * 2); c.fill();
    });
    c.restore();
  }

  function createPosterTex(cfg) {
    return makeCanvasTex(512, 640, (c, w, h) => {
      const pg = c.createRadialGradient(w * 0.46, h * 0.44, 48, w * 0.5, h * 0.5, w * 0.85);
      pg.addColorStop(0, cfg.bg0);
      pg.addColorStop(1, cfg.bg1);
      c.fillStyle = pg;
      c.fillRect(0, 0, w, h);

      // 细腻羊皮纸纤维、茶渍与边缘做旧暗角
      for (let i = 0; i < 620; i++) {
        const px = (i * 97 + cfg.key.length * 41) % w;
        const py = (i * 131 + cfg.rank.charCodeAt(0) * 19) % h;
        c.fillStyle = i % 3 === 0 ? 'rgba(84,52,24,0.08)' : 'rgba(255,250,235,0.08)';
        c.fillRect(px, py, 8, 2);
      }
      c.strokeStyle = '#5c3f24';
      c.lineWidth = 8;
      c.strokeRect(14, 14, w - 28, h - 28);
      c.lineWidth = 2;
      c.strokeRect(24, 24, w - 48, h - 48);

      // 折角卷边细节（差异化折角，增加真实纸张质感）
      const fs = 42;
      c.save();
      c.fillStyle = 'rgba(72,46,24,0.22)';
      c.beginPath();
      if (cfg.fold === 'tr') {
        c.moveTo(w - fs, 0); c.lineTo(w, fs); c.lineTo(w - fs, fs);
      } else if (cfg.fold === 'br') {
        c.moveTo(w - fs, h); c.lineTo(w, h - fs); c.lineTo(w - fs, h - fs);
      } else if (cfg.fold === 'bl') {
        c.moveTo(0, h - fs); c.lineTo(fs, h); c.lineTo(fs, h - fs);
      } else {
        c.moveTo(0, fs); c.lineTo(fs, 0); c.lineTo(fs, fs);
      }
      c.closePath();
      c.fill();
      c.restore();

      // 顶部标题缎带与清晰宋体/黑体字
      c.fillStyle = cfg.band;
      c.fillRect(32, 36, w - 64, 78);
      c.strokeStyle = 'rgba(253,230,138,0.65)';
      c.lineWidth = 2;
      c.strokeRect(38, 42, w - 76, 66);
      c.fillStyle = '#fffbeb';
      c.font = 'bold 42px "Noto Serif SC", "Microsoft YaHei", Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(cfg.title, w * 0.5, 76);

      // 右上角公会等级圆章
      c.fillStyle = cfg.bg0;
      c.beginPath(); c.arc(w - 66, 152, 30, 0, Math.PI * 2); c.fill();
      c.strokeStyle = cfg.band;
      c.lineWidth = 5;
      c.stroke();
      c.fillStyle = cfg.band;
      c.font = 'bold 34px Georgia, serif';
      c.fillText(cfg.rank, w - 66, 155);

      // 中央精致铜版画插图
      drawCopperplateArt(c, cfg.art, 40, 134, w - 144, 212, cfg.band);

      // 副标题条款与手写羊皮委托细行
      c.fillStyle = '#29170b';
      c.font = 'bold 28px "Microsoft YaHei", sans-serif';
      c.textAlign = 'center';
      c.fillText(cfg.sub, w * 0.5, 392);

      c.fillStyle = 'rgba(54,32,16,0.48)';
      c.fillRect(48, 426, w - 96, 4);
      c.fillRect(48, 444, w - 138, 4);
      c.fillRect(48, 462, w - 168, 4);

      // 底部醒目赏金栏 + 火漆底印
      c.fillStyle = cfg.band;
      c.font = 'bold 38px "Noto Serif SC", Georgia, serif';
      c.textAlign = 'left';
      c.fillText(cfg.reward, 46, 536);

      c.fillStyle = 'rgba(54,32,16,0.65)';
      c.font = '22px "Microsoft YaHei", serif';
      c.fillText('澄岚支部 · 玛莎核准', 46, 582);

      // 右下角仅留微妙纸面压印软影（由 3D 立体火漆蜡封实体承接，绝无双圈重影！）
      const sx = w * 0.78;
      const sy = h * 0.83;
      const sealDrop = c.createRadialGradient(sx + 3, sy + 4, 4, sx + 2, sy + 3, 34);
      sealDrop.addColorStop(0.0, 'rgba(38, 22, 10, 0.30)');
      sealDrop.addColorStop(0.7, 'rgba(38, 22, 10, 0.12)');
      sealDrop.addColorStop(1.0, 'rgba(38, 22, 10, 0.0)');
      c.fillStyle = sealDrop;
      c.beginPath(); c.arc(sx + 2, sy + 3, 34, 0, Math.PI * 2); c.fill();
    });
  }

  const posterTexMap = {};
  POSTER_CATALOG.forEach((cfg) => {
    posterTexMap[cfg.key] = createPosterTex(cfg);
  });

  // 板面错落钉满 10 张独立高精铜版画牛皮纸悬赏令（严格收于 y ∈ [1.48, 2.86]，100% 避开顶标题与底搁架绝不切底排！）
  const posterSpecs = [
    // 上排 5 张（y ≈ 2.66..2.76，高度 0.72 -> 上沿 <= 3.12 严避顶标题，下沿 >= 2.30）
    { key: 'wolf_pack', cat: 0, x: -1.42, y: 2.72, w: 0.60, h: 0.74, rot: -0.07, tiltX: -0.04, seal: 'red' },
    { key: 'snow_stag', cat: 0, x: -0.72, y: 2.68, w: 0.58, h: 0.72, rot: 0.05, tiltX: -0.03, seal: 'red' },
    { key: 'frost_herb', cat: 1, x: 0.00, y: 2.74, w: 0.60, h: 0.74, rot: -0.04, tiltX: -0.04, seal: 'green' },
    { key: 'caravan_cedar', cat: 2, x: 0.72, y: 2.70, w: 0.60, h: 0.74, rot: 0.06, tiltX: -0.05, seal: 'gold' },
    { key: 'bridge_patrol', cat: 2, x: 1.42, y: 2.66, w: 0.58, h: 0.72, rot: -0.08, tiltX: -0.04, seal: 'blue' },
    // 下排 5 张（y ≈ 1.62..1.72，高度 0.72 -> 下沿 >= 1.24 严格高于底搁架 1.02，绝不截断！）
    { key: 'ice_bear', cat: 0, x: -1.36, y: 1.66, w: 0.58, h: 0.72, rot: 0.08, tiltX: -0.05, seal: 'red' },
    { key: 'snow_lotus', cat: 1, x: -0.66, y: 1.62, w: 0.58, h: 0.72, rot: -0.06, tiltX: -0.04, seal: 'green' },
    { key: 'pine_fungi', cat: 1, x: 0.04, y: 1.68, w: 0.56, h: 0.70, rot: 0.05, tiltX: -0.04, seal: 'green' },
    { key: 'lost_satchel', cat: -1, x: 0.74, y: 1.62, w: 0.58, h: 0.72, rot: -0.07, tiltX: -0.05, seal: 'gold' },
    { key: 'timber_clear', cat: -1, x: 1.40, y: 1.68, w: 0.56, h: 0.70, rot: 0.09, tiltX: -0.04, seal: 'red' },
  ];

  const waxBlueMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.34, metalness: 0.10 }));
  const waxDiscGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.054, 0.020, 12));
  waxDiscGeo.rotateX(Math.PI * 0.5);
  const waxRimGeo = tracker.geo(new THREE.TorusGeometry(0.042, 0.012, 6, 12));
  const waxRibbonGeo = tracker.geo(new THREE.PlaneGeometry(0.028, 0.12));
  const tackPinGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.016, 0.026, 8));
  tackPinGeo.rotateX(Math.PI * 0.5);

  const bountyPosters = posterSpecs.map((sp, idx) => {
    const pMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: posterTexMap[sp.key],
      color: 0xffffff,
      emissive: new THREE.Color(0xfbbf24),
      emissiveIntensity: 0.0,
      roughness: 0.84,
      side: THREE.DoubleSide,
    }));
    const posterUnit = new THREE.Group();
    const baseZ = 0.092 + (idx % 3) * 0.012;
    posterUnit.position.set(sp.x, sp.y, baseZ);
    posterUnit.rotation.set(sp.tiltX || -0.04, 0, sp.rot);

    // 轻微曲翘的 3D 羊皮纸网格
    const sheetGeo = tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h, 3, 3));
    const sPos = sheetGeo.attributes.position;
    for (let vi = 0; vi < sPos.count; vi++) {
      const vx = sPos.getX(vi), vy = sPos.getY(vi);
      if (vy < -sp.h * 0.25) {
        sPos.setZ(vi, 0.016 * Math.pow((-vy - sp.h * 0.25) / (sp.h * 0.25), 2) + Math.abs(vx) * 0.015);
      }
    }
    sPos.needsUpdate = true;
    sheetGeo.computeVertexNormals();
    const sheetMesh = new THREE.Mesh(sheetGeo, pMat);
    posterUnit.add(sheetMesh);

    // 顶部锻铁/黄铜图钉
    const tack = new THREE.Mesh(tackPinGeo, sp.cat >= 0 ? brassMat : ironMat);
    tack.position.set(0, sp.h * 0.43, 0.014);
    posterUnit.add(tack);

    // 右下角 3D 实体红/绿/金/蓝火漆蜡封 + 双叉丝带
    const wMat = sp.seal === 'red' ? waxCrimsonMat
      : sp.seal === 'green' ? waxEmeraldMat
        : sp.seal === 'blue' ? waxBlueMat
          : waxAmberMat;
    const wx = sp.w * 0.28;
    const wy = -sp.h * 0.33;
    const sealDisc = new THREE.Mesh(waxDiscGeo, wMat);
    sealDisc.position.set(wx, wy, 0.022);
    const sealRim = new THREE.Mesh(waxRimGeo, wMat);
    sealRim.position.set(wx, wy, 0.030);
    const ribL = new THREE.Mesh(waxRibbonGeo, wMat);
    ribL.position.set(wx - 0.018, wy - 0.070, 0.016);
    ribL.rotation.z = -0.24;
    const ribR = new THREE.Mesh(waxRibbonGeo, wMat);
    ribR.position.set(wx + 0.018, wy - 0.070, 0.016);
    ribR.rotation.z = 0.24;
    posterUnit.add(sealDisc, sealRim, ribL, ribR);

    bountyGroup.add(posterUnit);
    return { mesh: posterUnit, mat: pMat, cat: sp.cat, baseZ, baseRotZ: sp.rot, flipTimer: 0 };
  });

  // 共享辅助：为木雕接待吧台与酒桶吧台构建凹框镶板 + 雕花壁柱 + 黄铜脚踏轨支架
  function addCarvedCounterFront(parent, width, height, depth, panelCount, zCenter = 0) {
    const frontZ = zCenter + depth * 0.5;
    // 厚重雕木踢脚底座 + 台下雕花托檐
    const kick = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.08, 0.16, depth + 0.06)), oakDarkMat);
    kick.position.set(0, 0.08, zCenter);
    const underMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.16, 0.10, depth + 0.14)), oakDarkMat);
    underMolding.position.set(0, height - 0.05, zCenter);
    parent.add(kick, underMolding);

    // 前立面多格深凹框镶板（清晰橡木木纹 map + 凹隙 AO）+ 竖向浮雕壁柱 + 卷草托木
    const pw = (width - 0.24) / panelCount;
    const outerGeo = tracker.geo(new THREE.BoxGeometry(pw - 0.10, height - 0.30, 0.05));
    const insetGeo = tracker.geo(new THREE.BoxGeometry(pw - 0.22, height - 0.42, 0.03));
    const raisedGeo = tracker.geo(new THREE.BoxGeometry(pw - 0.32, height - 0.54, 0.045));
    if (typeof H.applyVerticalCavityAO === 'function') {
      H.applyVerticalCavityAO(outerGeo, { shadowColor: 0x1e1108, bottomBand: 0.22, bottomStrength: 0.22, topBand: 0.18, topStrength: 0.18, downwardStrength: 0.14 });
      H.applyVerticalCavityAO(insetGeo, { shadowColor: 0x160c06, bottomBand: 0.24, bottomStrength: 0.24, topBand: 0.22, topStrength: 0.22, downwardStrength: 0.16 });
      H.applyVerticalCavityAO(raisedGeo, { shadowColor: 0x26150a, bottomBand: 0.20, bottomStrength: 0.18, topBand: 0.14, topStrength: 0.10, downwardStrength: 0.14 });
    }
    for (let i = 0; i < panelCount; i++) {
      const px = -width * 0.5 + 0.12 + (i + 0.5) * pw;
      const outerBox = new THREE.Mesh(outerGeo, carvedPanelOuterMat);
      outerBox.position.set(px, height * 0.5 + 0.03, frontZ + 0.015);
      const insetRecess = new THREE.Mesh(insetGeo, carvedPanelInsetMat);
      insetRecess.position.set(px, height * 0.5 + 0.03, frontZ + 0.038);
      const raisedPlaque = new THREE.Mesh(raisedGeo, carvedPanelBossMat);
      raisedPlaque.position.set(px, height * 0.5 + 0.03, frontZ + 0.048);
      const brassStud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 6, 6)), brassMat);
      brassStud.position.set(px, height * 0.5 + 0.03, frontZ + 0.075);
      parent.add(outerBox, insetRecess, raisedPlaque, brassStud);
    }
    for (let i = 0; i <= panelCount; i++) {
      const px = -width * 0.5 + 0.12 + i * pw;
      const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, height - 0.18, 0.09)), oakDarkMat);
      pil.position.set(px, height * 0.5 + 0.02, frontZ + 0.035);
      const corb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.22, 0.16)), oakWarmMat);
      corb.position.set(px, height - 0.14, frontZ + 0.08);
      parent.add(pil, corb);
    }

    // 亮泽黄铜脚踏轨 + 弧形黄铜支架与地面法兰盘
    const railZ = frontZ + 0.19;
    const railY = 0.21;
    const rail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.034, width + 0.04, 12)), brassMat);
    rail.rotation.z = Math.PI * 0.5;
    rail.position.set(0, railY, railZ);
    parent.add(rail);
    const stCount = Math.max(3, panelCount + 1);
    for (let si = 0; si < stCount; si++) {
      const sx = -width * 0.45 + (si / (stCount - 1)) * (width * 0.90);
      const armH = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.20, 8)), brassMat);
      armH.rotation.x = Math.PI * 0.5;
      armH.position.set(sx, railY, frontZ + 0.09);
      const armV = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.026, railY, 8)), brassMat);
      armV.position.set(sx, railY * 0.5, railZ);
      const flange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.062, 0.025, 10)), brassMat);
      flange.position.set(sx, 0.012, railZ);
      parent.add(armH, armV, flange);
    }
  }

  // 共享辅助：实木桶箍鼓腹啤酒桶（LatheGeometry 真实弧腹橡木桶身 + 四道铆铁箍 + 铜龙头）
  function createCooperedKeg(radius = 0.50, length = 1.16, { withTap = true, withBung = true } = {}) {
    const kg = new THREE.Group();
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const y = (t - 0.5) * length;
      const bulge = 1.0 - 0.16 * Math.pow(2 * t - 1, 2);
      pts.push(new THREE.Vector2(radius * bulge, y));
    }
    const bodyGeo = tracker.geo(new THREE.LatheGeometry(pts, 18));
    bodyGeo.rotateX(Math.PI * 0.5);
    const body = new THREE.Mesh(bodyGeo, barrelOakMat);
    body.castShadow = true;
    body.receiveShadow = true;
    kg.add(body);
    // 前后微凹橡木桶底板
    [-1, 1].forEach((s) => {
      const head = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 0.80, radius * 0.80, 0.04, 16)), oakDarkMat);
      head.rotation.x = Math.PI * 0.5;
      head.position.z = s * (length * 0.47);
      kg.add(head);
    });
    // 四道贴合鼓腹弧度的锻铁桶箍
    [-0.42, -0.17, 0.17, 0.42].forEach((hf) => {
      const rHoop = radius * (1.0 - 0.16 * Math.pow(hf * 2, 2)) + 0.012;
      const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rHoop, 0.022, 6, 22)), ironMat);
      hoop.position.z = hf * length;
      kg.add(hoop);
    });
    if (withTap) {
      const spigot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.036, 0.24, 8)), copperMat);
      spigot.rotation.x = Math.PI * 0.5;
      spigot.position.set(0, -radius * 0.34, length * 0.56);
      const spout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.016, 0.14, 8)), brassMat);
      spout.position.set(0, -radius * 0.34 - 0.06, length * 0.66);
      const handle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.026, 0.026)), brassMat);
      handle.position.set(0, -radius * 0.34 + 0.08, length * 0.62);
      kg.add(spigot, spout, handle);
    }
    if (withBung) {
      const bung = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.035, 0.06, 8)), oakDarkMat);
      bung.position.set(0, radius + 0.01, 0);
      kg.add(bung);
    }
    return kg;
  }

  // 1.8 大厅核心景观② · 玛莎精雕弧形橡木接待吧台 & 黄铜魔晶鉴定秤（x: 4.8, z: -4.2）
  const counterGroup = new THREE.Group();
  counterGroup.position.set(4.8, 0, -4.2);
  root.add(counterGroup);

  // 凹框镶板精雕橡木主柜台 + 厚重牛鼻台面 + 亮泽黄铜脚踏轨与支架
  const counterBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.2, 1.08, 1.1)), oakMidMat);
  counterBody.position.set(0, 0.54, 0);
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  const counterTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.54, 0.11, 1.40)), oakWarmMat);
  counterTop.position.set(0, 1.12, 0.05);
  const counterBrassEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.56, 0.03, 0.03)), brassMat);
  counterBrassEdge.position.set(0, 1.12, 0.75);
  counterGroup.add(counterBody, counterTop, counterBrassEdge);
  addCarvedCounterFront(counterGroup, 4.2, 1.08, 1.1, 4, 0);

  [-1, 1].forEach((side) => {
    const wingGrp = new THREE.Group();
    wingGrp.position.set(side * 2.28, 0, -0.35);
    wingGrp.rotation.y = side * -0.45;
    const wing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 1.08, 1.0)), oakMidMat);
    wing.position.y = 0.54;
    const wingTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.10, 0.11, 1.24)), oakWarmMat);
    wingTop.position.y = 1.12;
    const wingPanelGeo = tracker.geo(new THREE.BoxGeometry(0.74, 0.70, 0.04));
    const wingBossGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.54, 0.04));
    if (typeof H.applyVerticalCavityAO === 'function') {
      H.applyVerticalCavityAO(wingPanelGeo, { shadowColor: 0x160c06, bottomStrength: 0.22, topStrength: 0.20, downwardStrength: 0.14 });
      H.applyVerticalCavityAO(wingBossGeo, { shadowColor: 0x26150a, bottomStrength: 0.18, topStrength: 0.12, downwardStrength: 0.14 });
    }
    const wingPanel = new THREE.Mesh(wingPanelGeo, carvedPanelInsetMat);
    wingPanel.position.set(0, 0.56, 0.50);
    const wingBoss = new THREE.Mesh(wingBossGeo, carvedPanelBossMat);
    wingBoss.position.set(0, 0.56, 0.52);
    wingGrp.add(wing, wingTop, wingPanel, wingBoss);
    counterGroup.add(wingGrp);

    // 前台两侧雕花立柱 + 锻铁卷花托架（内净距 = (2.02 - 0.08) * 2 = 3.88m）
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 1.66, 0.16)), oakDarkMat);
    post.position.set(side * 2.02, 1.95, 0.55);
    const postCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.12, 0.24)), oakWarmMat);
    postCap.position.set(side * 2.02, 2.74, 0.55);
    const postRing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.06, 0.20)), brassMat);
    postRing.position.set(side * 2.02, 1.32, 0.55);
    const ironScroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.018, 6, 12, Math.PI * 0.75)), ironMat);
    ironScroll.position.set(side * 1.82, 2.44, 0.55);
    ironScroll.rotation.z = side > 0 ? Math.PI * 0.2 : Math.PI * 0.8;
    counterGroup.add(post, postCap, postRing, ironScroll);
  });
  const topHeaderBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.36, 0.14, 0.20)), oakDarkMat);
  topHeaderBar.position.set(0, 2.60, 0.54);
  const topCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.56, 0.09, 0.28)), oakWarmMat);
  topCornice.position.set(0, 3.30, 0.58);
  counterGroup.add(topHeaderBar, topCornice);

  // 玛莎前台招牌牌匾（1024×192 超清牌匾，字号 46px，左右安全留白 >= 12.5%，黄铜卷边双内框，宽 3.24m <= 86% 内净距且前移 z=0.66 绝不撞柱截字！）
  const marthaSignTex = makeCanvasTex(1024, 192, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#362115');
    bg.addColorStop(0.5, '#2a180f');
    bg.addColorStop(1, '#20110a');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    // 细密深胡桃木纹
    for (let y = 0; y < h; y += 6) {
      c.fillStyle = y % 12 === 0 ? 'rgba(255,220,165,0.03)' : 'rgba(0,0,0,0.08)';
      c.fillRect(0, y, w, 3);
    }
    // 外层烫金框 + 黄铜卷边内框
    c.strokeStyle = '#d6a84f';
    c.lineWidth = 8;
    c.strokeRect(10, 10, w - 20, h - 20);
    c.strokeStyle = 'rgba(245,212,130,0.72)';
    c.lineWidth = 2.5;
    c.strokeRect(24, 24, w - 48, h - 48);
    // 四角黄铜卷草菱饰（严格置于左右 12% 留白区外缘）
    [[44, 44], [w - 44, 44], [44, h - 44], [w - 44, h - 44]].forEach(([cx, cy]) => {
      c.fillStyle = '#e5be69';
      c.beginPath();
      c.moveTo(cx, cy - 11); c.lineTo(cx + 11, cy); c.lineTo(cx, cy + 11); c.lineTo(cx - 11, cy);
      c.closePath();
      c.fill();
    });
    // 两侧小星徽点缀
    [82, w - 82].forEach((sx) => {
      c.fillStyle = '#d6a84f';
      c.beginPath();
      c.moveTo(sx, h * 0.5 - 12); c.lineTo(sx + 8, h * 0.5); c.lineTo(sx, h * 0.5 + 12); c.lineTo(sx - 8, h * 0.5);
      c.closePath();
      c.fill();
    });

    const labelText = '玛莎接待前台 · 委托结算与魔晶鉴定';
    let fontSize = 46;
    const maxTextW = w * 0.74; // 保证左右各留 >= 13% 安全留白
    c.font = `bold ${fontSize}px "Noto Serif SC", "Microsoft YaHei", Georgia, serif`;
    const measured = c.measureText(labelText).width;
    if (measured > maxTextW && measured > 0) {
      fontSize = Math.max(40, Math.floor(fontSize * (maxTextW / measured)));
      c.font = `bold ${fontSize}px "Noto Serif SC", "Microsoft YaHei", Georgia, serif`;
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = 'rgba(12,6,2,0.75)';
    c.fillText(labelText, w * 0.5 + 2, h * 0.52 + 2);
    c.fillStyle = '#fef3c7';
    c.fillText(labelText, w * 0.5, h * 0.52);
  });
  const marthaSignFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.32, 0.62, 0.06)), brassMat);
  marthaSignFrame.position.set(0, 2.96, 0.64);
  const marthaSign = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(3.24, 0.56, 0.06)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: marthaSignTex, roughness: 0.48, metalness: 0.08 }))
  );
  marthaSign.position.set(0, 2.96, 0.67);
  counterGroup.add(marthaSignFrame, marthaSign);

  // 共用精工弯杆曲面羽片鹅毛笔构建器（玛莎前台 + 前景右中桌共享，彻底告别圆锥白萝卜！）
  const quillVaneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf1e8d6,
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const quillCurvePts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.008, 0.095, 0.006),
    new THREE.Vector3(0.026, 0.20, 0.014),
    new THREE.Vector3(0.056, 0.30, 0.020),
  ];
  const quillShaftGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(quillCurvePts), 12, 0.0048, 6, false));
  const quillVaneLShape = new THREE.Shape();
  quillVaneLShape.moveTo(0, 0.088);
  quillVaneLShape.quadraticCurveTo(-0.032, 0.15, -0.024, 0.202);
  quillVaneLShape.lineTo(-0.011, 0.210);
  quillVaneLShape.lineTo(-0.028, 0.226);
  quillVaneLShape.quadraticCurveTo(-0.025, 0.274, 0.003, 0.310);
  quillVaneLShape.lineTo(0, 0.088);
  const quillVaneRShape = new THREE.Shape();
  quillVaneRShape.moveTo(0, 0.098);
  quillVaneRShape.quadraticCurveTo(0.045, 0.162, 0.038, 0.228);
  quillVaneRShape.lineTo(0.016, 0.236);
  quillVaneRShape.lineTo(0.033, 0.252);
  quillVaneRShape.quadraticCurveTo(0.024, 0.288, 0.003, 0.310);
  quillVaneRShape.lineTo(0, 0.098);
  const quillVaneLGeo = tracker.geo(new THREE.ShapeGeometry(quillVaneLShape, 8));
  const quillVaneRGeo = tracker.geo(new THREE.ShapeGeometry(quillVaneRShape, 8));
  function buildArtisanQuill(scale = 1.0) {
    const qg = new THREE.Group();
    qg.scale.setScalar(scale);
    const shaft = new THREE.Mesh(quillShaftGeo, ivoryMat);
    const nib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0056, 0.0018, 0.038, 6)), brassMat);
    nib.position.y = 0.018;
    const vaneWrap = new THREE.Group();
    vaneWrap.position.set(0.010, 0.002, 0.005);
    vaneWrap.rotation.z = -0.14;
    const vL = new THREE.Mesh(quillVaneLGeo, quillVaneMat);
    vL.rotation.y = 0.28;
    const vR = new THREE.Mesh(quillVaneRGeo, quillVaneMat);
    vR.rotation.y = -0.26;
    vaneWrap.add(vL, vR);
    qg.add(shaft, nib, vaneWrap);
    return qg;
  }

  // 共用精工弯柄双箍麦酒杯构建器（吧台与三张橡木长桌共享，彻底消灭无把蘑菇酒杯！）
  const foamMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfaf2de, roughness: 0.74 }));
  const guildTankardPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.064, 0.0),
    new THREE.Vector2(0.060, 0.022),
    new THREE.Vector2(0.056, 0.145),
    new THREE.Vector2(0.050, 0.178),
    new THREE.Vector2(0.054, 0.184),
    new THREE.Vector2(0.046, 0.184),
    new THREE.Vector2(0.048, 0.028),
  ];
  const guildTankardGeo = tracker.geo(new THREE.LatheGeometry(guildTankardPts, 14));
  const guildTankardHandleGeo = tracker.geo(new THREE.TorusGeometry(0.046, 0.010, 6, 14, Math.PI * 1.18));
  const aleLiquidMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc26e1a,
    emissive: 0x4f2304,
    emissiveIntensity: 0.22,
    roughness: 0.14,
    clearcoat: 0.92,
  }));
  function buildGuildTankard({ pewter = false, twinHandle = false, foam = true } = {}) {
    const mg = new THREE.Group();
    const bodyMat = pewter ? steelMat : barrelOakMat;
    const body = new THREE.Mesh(guildTankardGeo, bodyMat);
    const hoopLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.060, 0.0055, 6, 16)), brassMat);
    hoopLow.rotation.x = Math.PI * 0.5;
    hoopLow.position.y = 0.036;
    const hoopHi = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.055, 0.0055, 6, 16)), brassMat);
    hoopHi.rotation.x = Math.PI * 0.5;
    hoopHi.position.y = 0.135;
    mg.add(body, hoopLow, hoopHi);
    const handleSides = twinHandle ? [-1, 1] : [1];
    handleSides.forEach((hs) => {
      const h = new THREE.Mesh(guildTankardHandleGeo, pewter ? steelMat : ironMat);
      h.position.set(hs * 0.054, 0.095, 0);
      h.rotation.z = hs > 0 ? -Math.PI * 0.55 : Math.PI * 0.45;
      mg.add(h);
    });
    const ale = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.046, 0.14, 12)), aleLiquidMat);
    ale.position.y = 0.095;
    mg.add(ale);
    if (foam) {
      [[0, 0.180, 0, 0.044], [0.020, 0.183, 0.014, 0.026], [-0.018, 0.182, -0.012, 0.025]].forEach(([fx, fy, fz, fr]) => {
        const pf = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(fr, 8, 6)), foamMat);
        pf.scale.set(1.0, 0.52, 1.0);
        pf.position.set(fx, fy, fz);
        mg.add(pf);
      });
    }
    return mg;
  }

  // 台面道具：做旧羊皮手写账簿（压暗纸白 + 深棕墨水手写账目与印章）、黄铜口墨水瓶与弯杆鹅毛笔、印章盒
  const ledgerTex = makeCanvasTex(512, 384, (c, w, h) => {
    const pg = c.createLinearGradient(0, 0, w, 0);
    pg.addColorStop(0.0, '#c6ae84');
    pg.addColorStop(0.14, '#dccaa4');
    pg.addColorStop(0.46, '#d7c39a');
    pg.addColorStop(0.50, '#8b6f47');
    pg.addColorStop(0.54, '#d7c39a');
    pg.addColorStop(0.86, '#dac7a0');
    pg.addColorStop(1.0, '#c2a97e');
    c.fillStyle = pg;
    c.fillRect(0, 0, w, h);
    // 书脊暗缝与边缘翻旧压暗
    c.fillStyle = '#3d2415';
    c.fillRect(w * 0.5 - 4, 0, 8, h);
    c.strokeStyle = 'rgba(72, 46, 24, 0.45)';
    c.lineWidth = 3;
    c.strokeRect(12, 12, w * 0.5 - 24, h - 24);
    c.strokeRect(w * 0.5 + 12, 12, w * 0.5 - 24, h - 24);
    // 抬头账目栏横线
    c.strokeStyle = 'rgba(110, 32, 36, 0.62)';
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(22, 48); c.lineTo(w * 0.5 - 22, 48);
    c.moveTo(w * 0.5 + 22, 48); c.lineTo(w - 22, 48);
    c.stroke();
    // 清晰深棕鹅毛笔手写账目行与流水波形笔迹
    c.fillStyle = '#2b1a0e';
    c.font = 'bold 18px Georgia, serif';
    c.fillText('Chenglan Guild · Ledger', 26, 38);
    c.fillText('Bounty & Crystal Tally', w * 0.5 + 26, 38);
    c.strokeStyle = '#2f1d10';
    c.lineWidth = 2.2;
    for (let row = 0; row < 10; row++) {
      const y = 76 + row * 26;
      // 左页账目手写曲线 + 金额短划
      c.beginPath();
      c.moveTo(26, y);
      for (let seg = 0; seg < 10; seg++) {
        const nx = 34 + seg * 15;
        const ny = y + Math.sin(row * 2.1 + seg * 1.4) * 3.5;
        c.lineTo(nx, ny);
      }
      c.stroke();
      c.fillRect(w * 0.5 - 52, y - 4, 24, 5);
      // 右页核销流水手写曲线
      if (row < 8) {
        c.beginPath();
        c.moveTo(w * 0.5 + 26, y);
        for (let seg = 0; seg < 9; seg++) {
          const nx = w * 0.5 + 34 + seg * 16;
          const ny = y + Math.cos(row * 1.7 + seg * 1.6) * 3.2;
          c.lineTo(nx, ny);
        }
        c.stroke();
      }
    }
    // 右页底部潦草签名与暗朱红验讫章
    c.strokeStyle = '#24140a';
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(w * 0.5 + 36, h - 62);
    c.bezierCurveTo(w * 0.5 + 78, h - 84, w * 0.5 + 108, h - 38, w * 0.5 + 148, h - 64);
    c.stroke();
    c.strokeStyle = 'rgba(138, 28, 36, 0.85)';
    c.lineWidth = 3.5;
    c.beginPath(); c.arc(w - 64, h - 62, 24, 0, Math.PI * 2); c.stroke();
    c.fillStyle = 'rgba(138, 28, 36, 0.82)';
    c.font = 'bold 16px serif';
    c.textAlign = 'center';
    c.fillText('验讫', w - 64, h - 56);
  });
  const ledger = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.68, 0.05, 0.46)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: ledgerTex, roughness: 0.84 }))
  );
  ledger.position.set(-1.25, 1.2, 0.24);
  ledger.rotation.y = 0.14;
  const inkwell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.068, 0.11, 10)), ironMat);
  inkwell.position.set(-0.78, 1.23, 0.18);
  const inkwellLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.008, 6, 12)), brassMat);
  inkwellLip.rotation.x = Math.PI * 0.5;
  inkwellLip.position.set(-0.78, 1.284, 0.18);
  const quill = buildArtisanQuill(1.12);
  quill.position.set(-0.775, 1.255, 0.18);
  quill.rotation.set(0.08, 0.30, -0.36);
  counterGroup.add(inkwellLip);

  // 精雕深胡桃印章盒（带微掀盒盖、黄铜包角锁扣、朱红印泥垫、两枚车木铜底公会印章与火漆蜡条）
  const stampGroup = new THREE.Group();
  stampGroup.position.set(1.36, 1.18, 0.22);
  stampGroup.rotation.y = -0.18;
  const stampBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.10, 0.28)), oakDarkMat);
  stampBase.position.y = 0.05;
  const stampPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.025, 0.32)), oakMidMat);
  stampPlinth.position.y = 0.012;
  const stampClasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, 0.05, 0.02)), brassMat);
  stampClasp.position.set(0, 0.07, 0.146);
  [[-0.205, -0.135], [0.205, -0.135], [-0.205, 0.135], [0.205, 0.135]].forEach(([cx, cz]) => {
    const corner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.105, 0.04)), brassMat);
    corner.position.set(cx, 0.052, cz);
    stampGroup.add(corner);
  });
  const stampLidPivot = new THREE.Group();
  stampLidPivot.position.set(0, 0.10, -0.14);
  stampLidPivot.rotation.x = -0.42;
  const stampLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.43, 0.032, 0.29)), oakDarkMat);
  stampLid.position.set(0, 0.016, 0.14);
  const lidTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.012, 0.18)), brassMat);
  lidTrim.position.set(0, 0.034, 0.14);
  stampLidPivot.add(stampLid, lidTrim);
  const inkPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.032, 0.16)), crimsonClothMat);
  inkPad.position.set(-0.08, 0.108, 0.01);
  // 两枚车床胡桃木手柄公会印章
  [[0.10, 0.04], [0.26, 0.12]].forEach(([sx, sz], si) => {
    const stBrass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.025, 10)), brassMat);
    stBrass.position.set(sx, si === 0 ? 0.112 : 0.014, sz);
    const stKnob = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.026, 0.085, 10)), oakWarmMat);
    stKnob.position.set(sx, (si === 0 ? 0.112 : 0.014) + 0.05, sz);
    const stTop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 8, 8)), oakDarkMat);
    stTop.position.set(sx, (si === 0 ? 0.112 : 0.014) + 0.095, sz);
    stampGroup.add(stBrass, stKnob, stTop);
  });
  const waxStick = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.018, 0.024)), waxCrimsonMat);
  waxStick.position.set(0.04, 0.010, 0.21);
  waxStick.rotation.y = 0.24;
  stampGroup.add(stampBase, stampPlinth, stampClasp, stampLidPivot, inkPad, waxStick);
  counterGroup.add(ledger, inkwell, quill, stampGroup);

  // ★ 招牌核心道具：精雕黄铜魔晶鉴定天平秤（车削阶梯黄铜底座 + 对称刻度弧盘 + 半透发光多晶簇北林冰魔核）
  const scaleGroup = new THREE.Group();
  scaleGroup.position.set(0.18, 1.18, 0.18);
  counterGroup.add(scaleGroup);

  // 车削阶梯黄铜底座与深胡桃木嵌底
  const scaleWoodPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.35, 0.39, 0.05, 12)), oakDarkMat);
  scaleWoodPlinth.position.y = 0.025;
  const scaleBasePts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.30, 0.045),
    new THREE.Vector2(0.22, 0.08),
    new THREE.Vector2(0.24, 0.115),
    new THREE.Vector2(0.14, 0.15),
    new THREE.Vector2(0.09, 0.18),
    new THREE.Vector2(0.002, 0.18),
  ];
  const scaleBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(scaleBasePts, 16)), brassMat);
  scaleBase.position.y = 0.048;
  const socketMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.95,
    roughness: 0.14,
  }));
  const crystalSocket = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.175, 0.022, 8, 24)), socketMat);
  crystalSocket.rotation.x = Math.PI * 0.5;
  crystalSocket.position.y = 0.155;
  // 车削雕花主立柱
  const pillarPts = [
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.056, 0.14),
    new THREE.Vector2(0.078, 0.24),
    new THREE.Vector2(0.044, 0.38),
    new THREE.Vector2(0.042, 0.62),
    new THREE.Vector2(0.068, 0.72),
    new THREE.Vector2(0.030, 0.80),
    new THREE.Vector2(0.002, 0.84),
  ];
  const scalePillar = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pillarPts, 14)), brassMat);
  scalePillar.position.y = 0.17;

  // 对称刻度黄铜弧盘（512×256 精绘对称刻度与魔晶纯度阶标）
  const dialTex = makeCanvasTex(512, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const cx = w * 0.5, cy = h - 18, rOut = 224, rIn = 148;
    const grad = c.createRadialGradient(cx, cy, rIn, cx, cy, rOut);
    grad.addColorStop(0, '#f3e5c0');
    grad.addColorStop(1, '#d7b46a');
    c.fillStyle = grad;
    c.beginPath();
    c.arc(cx, cy, rOut, Math.PI, 0, false);
    c.arc(cx, cy, rIn, 0, Math.PI, true);
    c.closePath();
    c.fill();
    c.strokeStyle = '#5c3c18';
    c.lineWidth = 6;
    c.stroke();
    // 对称精细刻度线
    for (let i = 0; i <= 20; i++) {
      const a = Math.PI + (i / 20) * Math.PI;
      const major = i % 5 === 0;
      const r0 = major ? rIn + 10 : rIn + 28;
      const r1 = rOut - 10;
      c.strokeStyle = major ? '#3b1f0c' : 'rgba(59,31,12,0.58)';
      c.lineWidth = major ? 5 : 2.5;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      c.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      c.stroke();
    }
    const labels = ['I', 'II', 'III', 'IV', 'V'];
    c.fillStyle = '#3b1f0c';
    c.font = 'bold 26px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    labels.forEach((lb, i) => {
      const a = Math.PI + ((i + 0.5) / 5) * Math.PI;
      c.fillText(lb, cx + Math.cos(a) * 184, cy + Math.sin(a) * 184);
    });
  });
  const dialFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.56, 0.28)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: dialTex, transparent: true, alphaTest: 0.15, roughness: 0.34, metalness: 0.42 }))
  );
  dialFace.position.set(0, 0.78, 0.048);
  const dialArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.255, 0.018, 8, 28, Math.PI)), brassMat);
  dialArc.position.set(0, 0.66, 0.050);
  const dialInnerArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.012, 8, 24, Math.PI)), brassMat);
  dialInnerArc.position.set(0, 0.66, 0.050);
  scaleGroup.add(scaleWoodPlinth, scaleBase, crystalSocket, scalePillar, dialFace, dialArc, dialInnerArc);

  // 精雕刻度指针（交互时猛然飙升）
  const pointerPivot = new THREE.Group();
  pointerPivot.position.set(0, 0.66, 0.068);
  const pointerCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.025, 10)), brassMat);
  pointerCap.rotation.x = Math.PI * 0.5;
  const pointerNeedle = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.014, 0.23, 6)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0xbe123c, emissiveIntensity: 0.65, roughness: 0.25 }))
  );
  pointerNeedle.position.y = 0.12;
  pointerPivot.add(pointerCap, pointerNeedle);
  scaleGroup.add(pointerPivot);

  // 可真实倾斜摆动的雕花天平横梁 + 双悬黄铜盘
  const scaleBeamPivot = new THREE.Group();
  scaleBeamPivot.position.set(0, 0.92, 0);
  const beamBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.042, 0.044)), brassMat);
  const beamCrown = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.052, 0)), brassMat);
  beamCrown.position.y = 0.045;
  [-0.53, 0.53].forEach((ex) => {
    const endFin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.034, 8, 8)), brassMat);
    endFin.position.x = ex;
    scaleBeamPivot.add(endFin);
  });
  scaleBeamPivot.add(beamBar, beamCrown);

  const panProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.21, 0.032),
    new THREE.Vector2(0.23, 0.052),
    new THREE.Vector2(0.215, 0.055),
    new THREE.Vector2(0.14, 0.018),
    new THREE.Vector2(0.002, 0.016),
  ];
  const panGeo = tracker.geo(new THREE.LatheGeometry(panProfile, 20));
  function makeScalePan(px) {
    const pg = new THREE.Group();
    pg.position.set(px, 0, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.46, 5)), brassMat);
      chain.position.set(Math.cos(a) * 0.09, -0.23, Math.sin(a) * 0.09);
      chain.rotation.z = Math.cos(a) * 0.36;
      chain.rotation.x = -Math.sin(a) * 0.36;
      pg.add(chain);
    }
    const dish = new THREE.Mesh(panGeo, brassMat);
    dish.position.y = -0.47;
    pg.add(dish);
    return pg;
  }
  const panLeft = makeScalePan(-0.48);
  const panRight = makeScalePan(0.48);
  // 左盘放置 3 枚车削黄铜标准砝码（带提纽）
  [[-0.06, 0.095, 0.044], [0.05, 0.072, 0.036], [0.0, 0.052, 0.028]].forEach(([wx, wh, wr], wi) => {
    const wz = wi === 2 ? 0.065 : -0.02;
    const wt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(wr * 0.82, wr, wh, 12)), wi === 0 ? brassMat : copperMat);
    wt.position.set(wx, -0.45 + wh * 0.5, wz);
    const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(wr * 0.42, 8, 8)), brassMat);
    knob.position.set(wx, -0.45 + wh + wr * 0.32, wz);
    panLeft.add(wt, knob);
  });

  // 右盘安放：半透发光多晶簇北林冰魔核（外层清透冰晶簇 + 高亮发光内晶核 + 柔光微晕）
  const iceCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8f3ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 1.25,
    roughness: 0.06,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.68,
  }));
  const iceInnerCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f7ff,
    transparent: true,
    opacity: 0.92,
  }));
  const iceCore = new THREE.Group();
  iceCore.position.y = -0.29;
  const mainPrism = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.15, 0)), iceCoreMat);
  mainPrism.scale.set(0.76, 1.55, 0.76);
  const innerHeart = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.075, 0)), iceInnerCoreMat);
  innerHeart.scale.set(0.72, 1.42, 0.72);
  iceCore.add(mainPrism, innerHeart);
  // 3 枚环绕斜生半透副冰晶柱
  [0, 2.1, 4.2].forEach((ang, si) => {
    const shard = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), iceCoreMat);
    shard.scale.set(0.58, 1.45 - si * 0.14, 0.58);
    shard.position.set(Math.cos(ang) * 0.085, -0.05, Math.sin(ang) * 0.085);
    shard.rotation.set(Math.sin(ang) * 0.34, ang, -Math.cos(ang) * 0.34);
    iceCore.add(shard);
  });
  const iceGlowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  if (iceGlowTex) {
    const iceHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: iceGlowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.54,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    iceHalo.scale.set(0.68, 0.68, 1);
    iceCore.add(iceHalo);
  }
  panRight.add(iceCore);

  scaleBeamPivot.add(panLeft, panRight);
  scaleGroup.add(scaleBeamPivot);

  // 1.9 大厅核心景观③ · 精雕木构「大酒桶吧台」（凹框镶板 + 黄铜脚踏轨 + 背后三层酒架 + 悬吊啤酒桶 + 请客铜钟）
  const barGroup = new THREE.Group();
  barGroup.position.set(-10.0, 0, -4.8);
  root.add(barGroup);

  const barCounter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.12, 1.06, 0.98)), oakMidMat);
  barCounter.position.set(0, 0.53, 0.95);
  barCounter.castShadow = true;
  barCounter.receiveShadow = true;
  const barTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.42, 0.11, 1.26)), oakWarmMat);
  barTop.position.set(0, 1.11, 0.98);
  const barBrassLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.44, 0.03, 0.03)), brassMat);
  barBrassLip.position.set(0, 1.11, 1.61);
  barGroup.add(barCounter, barTop, barBrassLip);
  addCarvedCounterFront(barGroup, 4.12, 1.06, 0.98, 4, 0.95);

  // 三只并排鼓腹橡木主酒桶 + 雕花木托架 + 接酒铜盘
  [-1.28, 0, 1.28].forEach((bx) => {
    const keg = createCooperedKeg(0.50, 1.16, { withTap: true, withBung: true });
    keg.position.set(bx, 1.38, -0.35);
    const rack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.88, 0.94)), oakDarkMat);
    rack.position.set(bx, 0.44, -0.35);
    const dripTray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.14, 0.06, 12)), copperMat);
    dripTray.position.set(bx, 0.91, 0.30);
    barGroup.add(keg, rack, dripTray);
  });

  // 吧台背后宏伟三层雕木酒柜架（侧壁柱 + 拱形檐冠 + 铜防滑栏 + 27 支各色酒瓶/锡杯/铜壶）
  const backRack = new THREE.Group();
  backRack.position.set(0, 0, -1.04);
  const rackBackboard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.06, 2.55, 0.08)), oakPanelInsetMat);
  rackBackboard.position.set(0, 3.35, -0.06);
  backRack.add(rackBackboard);
  [-1.98, -0.66, 0.66, 1.98].forEach((px, pi) => {
    const col = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pi === 0 || pi === 3 ? 0.16 : 0.10, 2.62, 0.34)), oakDarkMat);
    col.position.set(px, 3.38, 0.08);
    backRack.add(col);
  });
  // 顶部雕花檐冠（移除穿进二层楼板的半截金环 rackEmblem，顶缘 y=4.86 严密齐平于二层楼板 4.90 之下！）
  const rackCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.36, 0.16, 0.44)), oakDarkMat);
  rackCrown.position.set(0, 4.70, 0.12);
  const rackTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.46, 0.08, 0.48)), oakWarmMat);
  rackTrim.position.set(0, 4.82, 0.14);
  backRack.add(rackCrown, rackTrim);

  // 低饱和半透玻璃酒瓶材质（琥珀 / 深苔绿 / 烟slate蓝 / 陈年暗褐，彻底告别彩虹塑料保龄球瓶！）
  const glassBottleMats = [
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x8a5827, roughness: 0.10, metalness: 0.04, clearcoat: 1.0, clearcoatRoughness: 0.08, transparent: true, opacity: 0.78 })),
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x26442e, roughness: 0.12, metalness: 0.04, clearcoat: 1.0, clearcoatRoughness: 0.08, transparent: true, opacity: 0.80 })),
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x354f68, roughness: 0.10, metalness: 0.05, clearcoat: 1.0, clearcoatRoughness: 0.08, transparent: true, opacity: 0.76 })),
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x4b3828, roughness: 0.12, metalness: 0.04, clearcoat: 1.0, clearcoatRoughness: 0.10, transparent: true, opacity: 0.82 })),
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x5c3631, roughness: 0.12, metalness: 0.04, clearcoat: 1.0, clearcoatRoughness: 0.10, transparent: true, opacity: 0.78 })),
  ];
  const corkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9c7b52, roughness: 0.90, metalness: 0.02 }));
  const bottleLabelMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6d6b5, roughness: 0.86, metalness: 0.02 }));
  // 3 种真实车床玻璃瓶廓形（波尔多细颈酒瓶 / 鼓腹药酒瓶 / 矮肩麦酒瓶）
  const bottleGeos = [
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0), new THREE.Vector2(0.054, 0.0), new THREE.Vector2(0.056, 0.20),
      new THREE.Vector2(0.048, 0.25), new THREE.Vector2(0.020, 0.29), new THREE.Vector2(0.019, 0.37),
      new THREE.Vector2(0.023, 0.385), new THREE.Vector2(0.016, 0.385),
    ], 12)),
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0), new THREE.Vector2(0.056, 0.0), new THREE.Vector2(0.072, 0.11),
      new THREE.Vector2(0.064, 0.19), new THREE.Vector2(0.022, 0.24), new THREE.Vector2(0.021, 0.31),
      new THREE.Vector2(0.026, 0.325), new THREE.Vector2(0.017, 0.325),
    ], 12)),
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0), new THREE.Vector2(0.058, 0.0), new THREE.Vector2(0.060, 0.16),
      new THREE.Vector2(0.036, 0.21), new THREE.Vector2(0.021, 0.28), new THREE.Vector2(0.024, 0.295),
      new THREE.Vector2(0.016, 0.295),
    ], 12)),
  ];
  const bottleCorkHeights = [0.39, 0.33, 0.30];
  const shelfYs = [2.25, 3.02, 3.78];
  shelfYs.forEach((sy, tier) => {
    const plank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.08, 0.10, 0.36)), oakWarmMat);
    plank.position.set(0, sy, 0.10);
    const guardBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 3.96, 6)), brassMat);
    guardBar.rotation.z = Math.PI * 0.5;
    guardBar.position.set(0, sy + 0.11, 0.26);
    backRack.add(plank, guardBar);

    for (let i = 0; i < 9; i++) {
      const bx = -1.62 + i * 0.405;
      if (tier === 0 && i % 3 === 1) {
        const pitcher = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.088, 0.27, 12)), i % 2 === 0 ? copperMat : steelMat);
        pitcher.position.set(bx, sy + 0.185, 0.10);
        const pHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.010, 6, 12, Math.PI * 1.1)), i % 2 === 0 ? copperMat : steelMat);
        pHandle.position.set(bx + 0.072, sy + 0.20, 0.10);
        pHandle.rotation.z = -Math.PI * 0.55;
        backRack.add(pitcher, pHandle);
      } else {
        const bShape = (i + tier) % 3;
        const bMat = glassBottleMats[(i + tier * 2) % glassBottleMats.length];
        const bottle = new THREE.Mesh(bottleGeos[bShape], bMat);
        bottle.position.set(bx, sy + 0.05, 0.10 + ((i % 2) * 0.02 - 0.01));
        const cork = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.014, 0.044, 8)), corkMat);
        cork.position.set(bx, sy + 0.05 + bottleCorkHeights[bShape], bottle.position.z);
        const label = new THREE.Mesh(
          tracker.geo(new THREE.CylinderGeometry(bShape === 1 ? 0.068 : 0.059, bShape === 1 ? 0.068 : 0.059, 0.085, 10, 1, true, -0.8, 1.6)),
          bottleLabelMat
        );
        label.position.set(bx, sy + 0.15, bottle.position.z);
        backRack.add(bottle, cork, label);
      }
    }
  });
  barGroup.add(backRack);

  // ★ 吧台上方悬吊橡木啤酒桶阵列（3 只鼓腹精雕啤酒桶 + 锻铁悬吊箍架 + 悬链直连二层廊架梁）
  const gantryBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.2, 0.18, 0.20)), oakDarkMat);
  gantryBeam.position.set(0, 4.92, 0.42);
  barGroup.add(gantryBeam);
  [-1.22, 0, 1.22].forEach((hx, hi) => {
    const hangKeg = createCooperedKeg(0.32, 0.78, { withTap: true, withBung: false });
    hangKeg.position.set(hx, 3.88, 0.44);
    hangKeg.rotation.x = 0.08;
    barGroup.add(hangKeg);
    // 前后锻铁悬吊抱箍与铁链
    [-0.22, 0.22].forEach((cz) => {
      const strap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.335, 0.020, 6, 18)), ironMat);
      strap.position.set(hx, 3.88, 0.44 + cz);
      const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.76, 6)), ironMat);
      chain.position.set(hx, 4.52, 0.44 + cz);
      barGroup.add(strap, chain);
    });
    if (hi === 1) {
      // 中央悬桶吊挂铁牌
      const tag = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.18, 0.03)), oakDarkMat);
      tag.position.set(hx, 3.44, 0.68);
      barGroup.add(tag);
    }
  });

  // 吧台一排精工弯柄双箍泡沫麦酒杯（彻底替换无把蘑菇杯，敲钟时涌起欢腾金泡！）
  const mugPositions = [-1.45, -0.92, -0.35, 0.25, 0.78];
  mugPositions.forEach((mx, mi) => {
    const tankard = buildGuildTankard({ pewter: mi % 2 === 1, twinHandle: false, foam: true });
    tankard.position.set(mx, 1.165, 1.04 + (mi % 2 === 0 ? 0.04 : -0.02));
    tankard.rotation.y = (mi - 2) * 0.42 + 0.35;
    barGroup.add(tankard);
  });

  // 吧台右角高悬「请客铜钟」（升级古典 LatheGeometry 喇叭弧钟体 + 锻铁卷草铁架 + 绯红流苏拉绳！）
  const bellBracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 1.18, 0.12)), oakDarkMat);
  bellBracket.position.set(1.62, 1.74, 1.05);
  const bellPostFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.072, 10, 8)), brassMat);
  bellPostFinial.position.set(1.62, 2.38, 1.05);
  const bellArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.075, 0.075)), ironMat);
  bellArm.position.set(1.40, 2.26, 1.05);
  const bellArmTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 8, 8)), brassMat);
  bellArmTip.position.set(1.10, 2.26, 1.05);
  // 锻铁 S 形卷草斜撑托架
  const bellScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.56, 1.82, 1.05),
    new THREE.Vector3(1.47, 1.98, 1.05),
    new THREE.Vector3(1.38, 2.10, 1.05),
    new THREE.Vector3(1.24, 2.23, 1.05),
  ]);
  const bellScrollBrace = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bellScrollCurve, 12, 0.016, 6, false)), ironMat);
  const bellScrollVolute = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.013, 6, 14, Math.PI * 1.4)), ironMat);
  bellScrollVolute.position.set(1.42, 2.04, 1.05);
  barGroup.add(bellBracket, bellPostFinial, bellArm, bellArmTip, bellScrollBrace, bellScrollVolute);

  const bellPivot = new THREE.Group();
  bellPivot.position.set(1.22, 2.22, 1.05);
  const bellLathePts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.055, -0.02),
    new THREE.Vector2(0.088, -0.06),
    new THREE.Vector2(0.112, -0.15),
    new THREE.Vector2(0.152, -0.25),
    new THREE.Vector2(0.215, -0.33),
    new THREE.Vector2(0.228, -0.355),
    new THREE.Vector2(0.205, -0.362),
    new THREE.Vector2(0.178, -0.32),
  ];
  const bellBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bellLathePts, 20)), brassMat);
  const bellCrownLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.012, 6, 12)), ironMat);
  bellCrownLoop.position.y = 0.015;
  const bellBand1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.115, 0.010, 6, 20)), copperMat);
  bellBand1.rotation.x = Math.PI * 0.5;
  bellBand1.position.y = -0.15;
  const bellBand2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.190, 0.012, 6, 22)), copperMat);
  bellBand2.rotation.x = Math.PI * 0.5;
  bellBand2.position.y = -0.30;
  const bellClapper = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 10, 8)), copperMat);
  bellClapper.position.y = -0.36;
  const pullRope = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.40, 6)), crimsonClothMat);
  pullRope.position.y = -0.57;
  const ropeTassel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.036, 0.09, 8)), crimsonClothMat);
  ropeTassel.position.y = -0.78;
  bellPivot.add(bellBody, bellCrownLoop, bellBand1, bellBand2, bellClapper, pullRope, ropeTassel);
  barGroup.add(bellPivot);

  // 1.10 大厅核心景观④ · 全面精雕粗石大壁炉（统一拱心石与倒角楔石过梁、零“猫胡须”金线、哑光铸铁吊锅热气、雪瓷银冰鹿浮雕胸像 + 渐细鹿角与弧刃双战斧）
  function buildGuildStoneFireplace() {
    const fg = new THREE.Group();
    const firebrickMat = makePbrMat({ color: 0x261a16, roughness: 0.94, metalness: 0.02 }, 'ashlar', 2.4, 2.0, 0.78);
    const emberBedMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b1208,
      emissive: 0xff4c12,
      emissiveIntensity: 1.55,
      roughness: 0.88,
    }));
    const splitLogMat = makePbrMat({
      color: 0x442818,
      emissive: 0x8f2d10,
      emissiveIntensity: 0.48,
      roughness: 0.92,
    }, 'walnut', 1.5, 1.5, 0.65);

    // 深度耐火砖炉膛（后壁、斜切侧壁、烟喉斜板与铸铁背火板）
    const backFire = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.12, 1.92, 0.22)), firebrickMat);
    backFire.position.set(0, 1.08, -0.44);
    const floorFire = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.12, 0.08, 0.88)), firebrickMat);
    floorFire.position.set(0, 0.20, -0.02);
    const hoodFire = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.16, 0.18, 0.84)), firebrickMat);
    hoodFire.position.set(0, 2.06, -0.04);
    hoodFire.rotation.x = 0.24;
    const sootBackplateMat = makePbrMat({ color: 0x181615, roughness: 0.92, metalness: 0.20 }, 'iron', 2, 2, 0.40);
    const ironBackplate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 1.38, 0.05)), sootBackplateMat);
    ironBackplate.position.set(0, 0.92, -0.31);
    fg.add(backFire, floorFire, hoodFire, ironBackplate);
    [-1, 1].forEach((side) => {
      const cheek = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 1.88, 0.86)), firebrickMat);
      cheek.position.set(side * 1.02, 1.08, -0.05);
      cheek.rotation.y = side * 0.14;
      fg.add(cheek);
    });

    // 锻铁炉箅 + 炽热余烬炭床 + 交错松木薪柴（柔性火焰由 props.js Shader 火苗层承接，零菱形火花！）
    for (let i = 0; i < 6; i++) {
      const gx = (i / 5 - 0.5) * 1.24;
      const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.028, 0.52)), ironMat);
      bar.position.set(gx, 0.28, 0.02);
      fg.add(bar);
    }
    const grateFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.32, 0.04, 0.04)), ironMat);
    grateFront.position.set(0, 0.34, 0.27);
    const emberBed = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.38, 1)), emberBedMat);
    emberBed.scale.set(1.55, 0.28, 0.85);
    emberBed.position.set(0, 0.29, 0.03);
    fg.add(grateFront, emberBed);

    [
      [-0.18, 0.38, 0.08, 0.095, 0.92, 0.16, 0.16],
      [0.16, 0.39, -0.02, 0.090, 0.90, -0.12, -0.20],
      [0.0, 0.47, 0.05, 0.078, 0.80, 0.22, 0.10],
    ].forEach(([lx, ly, lz, lr, ll, ry, rz]) => {
      const lg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(lr * 0.86, lr, ll, 8)), splitLogMat);
      lg.position.set(lx, ly, lz);
      lg.rotation.set(0, ry, Math.PI * 0.5 + rz);
      fg.add(lg);
    });

    const fLight = new THREE.PointLight(0xff8c38, 3.6, 15, 1.5);
    fLight.position.set(0, 0.95, 0.85);
    fg.add(fLight);

    let stoked = 1.0;
    return {
      group: fg,
      stoke(mult = 1.7) { stoked = mult; },
      update(elapsed) {
        const t = elapsed || 0;
        stoked += (1.0 - stoked) * 0.015;
        emberBedMat.emissiveIntensity = (1.32 + 0.34 * Math.sin(t * 5.2)) * stoked;
        fLight.intensity = (3.4 + Math.sin(t * 13.3) * 0.52) * stoked;
      },
    };
  }
  const fireplace = buildGuildStoneFireplace();
  fireplace.group.position.set(-6.4, 0, -5.4);
  root.add(fireplace.group);

  // 粗石高烟囱胸墙（分层收分 + 石腰线 + PBR Ashlar 法线）
  const chimneyTex = cloneSharedTex(worldTex.stoneWall('warm'), 2.2, 4.5);
  const chimneyMat = makePbrMat({
    map: chimneyTex,
    color: 0xa69d91,
    roughness: 0.88,
    metalness: 0.04,
  }, 'ashlar', 2.2, 4.5, 0.80);
  const chimneyBreast = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.68, 3.2, 0.98)), chimneyMat);
  chimneyBreast.position.set(-6.4, 4.25, -5.58);
  const chimneyMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 3.6, 0.90)), chimneyMat);
  chimneyMid.position.set(-6.4, 7.65, -5.62);
  const chimneyTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.12, 2.8, 0.84)), chimneyMat);
  chimneyTop.position.set(-6.4, 10.85, -5.66);
  const chimBelt1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.86, 0.18, 1.12)), stoneCarvedMat);
  chimBelt1.position.set(-6.4, 5.88, -5.56);
  const chimBelt2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.56, 0.16, 1.04)), stoneCarvedMat);
  chimBelt2.position.set(-6.4, 9.48, -5.60);

  // 双层倒角石砌壁炉台 + 阶梯石颊柱 + 统一倒角楔形过梁拱券石与立体拱心石（彻底告别滑稽“猫胡须”金线！）
  const hearthPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.06, 0.14, 1.82)), stoneCarvedMat);
  hearthPad.position.set(-6.4, 0.07, -4.92);
  hearthPad.receiveShadow = true;
  const hearthInnerPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.48, 0.08, 1.32)), stoneDarkMat);
  hearthInnerPad.position.set(-6.4, 0.17, -5.06);
  [-1, 1].forEach((side) => {
    const pierBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.42, 0.84)), stoneDarkMat);
    pierBase.position.set(-6.4 + side * 1.40, 0.36, -5.18);
    const pierShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 1.72, 0.74)), stoneCarvedMat);
    pierShaft.position.set(-6.4 + side * 1.40, 1.42, -5.18);
    const pierCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.20, 0.84)), stoneTrimMat);
    pierCap.position.set(-6.4 + side * 1.40, 2.34, -5.15);
    const curb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.14, 1.24)), stoneTrimMat);
    curb.position.set(-6.4 + side * 1.88, 0.21, -4.78);
    const dogBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.08, 0.76)), ironMat);
    dogBar.position.set(-6.4 + side * 0.62, 0.28, -5.22);
    const dogPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.048, 0.56, 8)), ironMat);
    dogPost.position.set(-6.4 + side * 0.62, 0.50, -4.88);
    const dogFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.065, 8, 8)), brassMat);
    dogFinial.position.set(-6.4 + side * 0.62, 0.80, -4.88);
    root.add(pierBase, pierShaft, pierCap, curb, dogBar, dogPost, dogFinial);
  });

  // 统一实体石过梁底板 + 7 块倒角楔形拱石 + 居中雕刻拱心石（纯石工艺，零杂乱重叠金线）
  const lintelCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.26, 0.44, 0.72)), stoneDarkMat);
  lintelCore.position.set(-6.4, 2.28, -5.22);
  root.add(lintelCore);

  function buildBeveledVoussoir(topW, botW, h, depth) {
    const sh = new THREE.Shape();
    sh.moveTo(-botW * 0.5, -h * 0.5);
    sh.lineTo(botW * 0.5, -h * 0.5);
    sh.lineTo(topW * 0.5, h * 0.5);
    sh.lineTo(-topW * 0.5, h * 0.5);
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.020,
      bevelSegments: 2,
    }));
    g.translate(0, 0, -depth * 0.5);
    return g;
  }
  // 统一暖灰浮雕石拱材质（收窄明暗反差 < 6%，彻底告别乐高斑马块！）
  const hearthArchMainMat = makePbrMat({
    color: 0x8e8375, map: warmAshlarStoneTex, roughness: 0.82, metalness: 0.04,
  }, 'ashlar', 1.6, 1.6, 0.56);
  const hearthArchSubMat = makePbrMat({
    color: 0x857a6d, map: warmAshlarStoneTex, roughness: 0.84, metalness: 0.04,
  }, 'ashlar', 1.8, 1.6, 0.58);
  const hearthKeystoneMat = makePbrMat({
    color: 0x978c7d, map: warmAshlarStoneTex, roughness: 0.78, metalness: 0.05,
  }, 'ashlar', 1.4, 1.4, 0.54);

  const voussoirGeo = buildBeveledVoussoir(0.355, 0.305, 0.39, 0.17);
  const keystoneGeo = buildBeveledVoussoir(0.44, 0.33, 0.49, 0.22);
  // 9 块严密无缝咬合暖灰楔形拱石沿浅弧排列（微差暖灰统一质感，零斑马跳色）
  const archR = 3.25;
  const archCenterY = 2.28 - archR;
  for (let vi = -4; vi <= 4; vi++) {
    const isKey = vi === 0;
    const ang = vi * 0.098;
    const vMesh = new THREE.Mesh(
      isKey ? keystoneGeo : voussoirGeo,
      isKey ? hearthKeystoneMat : (Math.abs(vi) % 2 === 1 ? hearthArchMainMat : hearthArchSubMat)
    );
    vMesh.position.set(
      -6.4 + Math.sin(ang) * archR,
      archCenterY + Math.cos(ang) * archR + (isKey ? 0.022 : 0),
      -4.90 + (isKey ? 0.032 : 0)
    );
    vMesh.rotation.z = -ang;
    root.add(vMesh);
  }
  // 拱心石正面精雕暖石菱形浅浮雕
  const keyRelief = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.088, 0)), hearthKeystoneMat);
  keyRelief.scale.set(0.85, 1.25, 0.28);
  keyRelief.position.set(-6.4, archCenterY + archR + 0.025, -4.755);
  root.add(keyRelief);

  // 连续弧形石线脚压条（严密包裹拱券外弧 extrados 与内弧 intrados，3A 完整石作收边！）
  function buildArchMoldingGeo(rIn, rOut, halfAng, depth, bevel = 0.014) {
    const sh = new THREE.Shape();
    const aStart = Math.PI * 0.5 + halfAng;
    const aEnd = Math.PI * 0.5 - halfAng;
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const a = aStart + (aEnd - aStart) * (i / steps);
      const px = Math.cos(a) * rOut;
      const py = Math.sin(a) * rOut;
      if (i === 0) sh.moveTo(px, py);
      else sh.lineTo(px, py);
    }
    for (let i = steps; i >= 0; i--) {
      const a = aStart + (aEnd - aStart) * (i / steps);
      sh.lineTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
    }
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.85,
      bevelSegments: 2,
      curveSegments: 24,
    }));
    g.translate(0, 0, -depth * 0.5);
    g.computeVertexNormals();
    return g;
  }
  const outerArchMold = new THREE.Mesh(
    buildArchMoldingGeo(archR + 0.195, archR + 0.275, 0.458, 0.22, 0.015),
    hearthKeystoneMat
  );
  outerArchMold.position.set(-6.4, archCenterY, -4.90);
  const innerArchMold = new THREE.Mesh(
    buildArchMoldingGeo(archR - 0.255, archR - 0.190, 0.455, 0.20, 0.013),
    hearthArchSubMat
  );
  innerArchMold.position.set(-6.4, archCenterY, -4.90);
  root.add(outerArchMold, innerArchMold);

  // 左右两侧对称单组精雕暖灰石牛腿托架（精准坐落于石颊柱正上方）
  [-1.40, 1.40].forEach((cx) => {
    const corb = new THREE.Mesh(buildBeveledPlinthGeo(0.28, 0.24, 0.38, 0.018), stonePlinthCarvedMat);
    corb.position.set(-6.4 + cx, 2.48, -4.96);
    root.add(corb);
  });

  // 悬锅锻铁转臂 + 哑光铸铁铆钉耳环炖锅 + 锅口氤氲热气
  const castIronMat = makePbrMat({ color: 0x1b1d21, roughness: 0.78, metalness: 0.56 }, 'iron', 2, 2, 0.58);
  const cranePivot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 1.18, 8)), castIronMat);
  cranePivot.position.set(-7.32, 1.06, -5.24);
  const craneArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.045, 0.045)), castIronMat);
  craneArm.position.set(-6.86, 1.58, -5.24);
  const potChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.38, 6)), castIronMat);
  potChain.position.set(-6.4, 1.39, -5.22);

  const cauldronGroup = new THREE.Group();
  cauldronGroup.position.set(-6.4, 0.74, -5.22);
  const cauldronPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.16, 0.01),
    new THREE.Vector2(0.26, 0.09),
    new THREE.Vector2(0.30, 0.20),
    new THREE.Vector2(0.27, 0.31),
    new THREE.Vector2(0.24, 0.36),
    new THREE.Vector2(0.28, 0.39),
    new THREE.Vector2(0.23, 0.39),
    new THREE.Vector2(0.22, 0.32),
  ];
  const stewPot = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(cauldronPts, 18)), castIronMat);
  const potBellyBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.298, 0.014, 6, 20)), castIronMat);
  potBellyBand.rotation.x = Math.PI * 0.5;
  potBellyBand.position.y = 0.20;
  // 锅侧双铆钉铁耳环 + 弧形锻铁提梁
  [-1, 1].forEach((side) => {
    const lugPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.085, 0.065)), castIronMat);
    lugPlate.position.set(side * 0.265, 0.33, 0);
    const rivet = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.015, 6, 6)), brassMat);
    rivet.position.set(side * 0.29, 0.33, 0.025);
    const earRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.011, 6, 12)), castIronMat);
    earRing.position.set(side * 0.295, 0.34, 0);
    cauldronGroup.add(lugPlate, rivet, earRing);
  });
  const potBail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.285, 0.012, 6, 18, Math.PI)), castIronMat);
  potBail.position.y = 0.36;
  const stewBroth = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.225, 16)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6b3216, emissive: 0x3b1506, emissiveIntensity: 0.35, roughness: 0.22 }))
  );
  stewBroth.rotation.x = -Math.PI * 0.5;
  stewBroth.position.y = 0.34;
  cauldronGroup.add(stewPot, potBellyBand, potBail, stewBroth);

  // 锅口升腾暖白细热气（ShaderMaterial，柔和上升飘散）
  const potSteamMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float w1 = sin(vUv.y * 9.0 - uTime * 2.4) * 0.14;
        float w2 = cos(vUv.y * 6.0 - uTime * 1.7 + 1.4) * 0.11;
        float c1 = exp(-pow((vUv.x - 0.42 + w1) * 4.5, 2.0));
        float c2 = exp(-pow((vUv.x - 0.58 + w2) * 4.8, 2.0));
        float vMask = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
        float a = clamp((c1 + c2 * 0.85) * vMask * 0.34, 0.0, 0.42);
        if (a < 0.01) discard;
        gl_FragColor = vec4(0.98, 0.95, 0.88, a);
      }
    `,
  }));
  const potSteam = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.56, 0.72)), potSteamMat);
  potSteam.position.set(0, 0.72, 0.04);
  cauldronGroup.add(potSteam);

  root.add(chimneyBreast, chimneyMid, chimneyTop, chimBelt1, chimBelt2, hearthPad, hearthInnerPad, cranePivot, craneArm, potChain, cauldronGroup);

  // 壁炉正上方：高精古铜浮雕澄岚白鹿盾徽 + 有机渐细对称冰鹿角冠饰 + 锻打拉丝精钢双战斧（彻底废除方块鼻拼装鹿头！）
  const trophyGroup = new THREE.Group();
  trophyGroup.position.set(-6.4, 3.84, -4.98);
  root.add(trophyGroup);

  // 雕花胡桃木鸢形哥特盾背板 + 鎏金古铜倒角外框（烘焙垂直凹隙 AO）
  const trophyShieldBackGeo = tracker.geo(new THREE.ExtrudeGeometry(buildGothicKiteShape(1.22, 1.42), {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.026,
    bevelSegments: 3,
    curveSegments: 24,
  }));
  trophyShieldBackGeo.translate(0, 0, -0.06);
  const plaque = new THREE.Mesh(trophyShieldBackGeo, oakDarkMat);
  const trophyBorderGeo = tracker.geo(new THREE.ExtrudeGeometry(buildGothicKiteShape(1.12, 1.30), {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.010,
    bevelSegments: 2,
    curveSegments: 24,
  }));
  const plaqueBorderRing = new THREE.Mesh(trophyBorderGeo, brassMat);
  plaqueBorderRing.position.z = 0.020;

  // 高精 512×640 古铜浮雕澄岚白鹿盾徽贴图 + 配套压印凹凸贴图
  function drawBronzeStagShield(c, w, h, isBump) {
    if (isBump) {
      c.fillStyle = '#383838';
      c.fillRect(0, 0, w, h);
    } else {
      // 深古铜拉丝径向光泽底
      const bg = c.createRadialGradient(w * 0.46, h * 0.38, 20, w * 0.5, h * 0.48, w * 0.72);
      bg.addColorStop(0.0, '#785a36');
      bg.addColorStop(0.45, '#543c22');
      bg.addColorStop(0.82, '#342313');
      bg.addColorStop(1.0, '#23160b');
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      // 细腻古铜横向拉丝与做旧铜绿微韵
      for (let y = 0; y < h; y += 3) {
        c.fillStyle = y % 6 === 0 ? 'rgba(255,226,172,0.045)' : 'rgba(14,8,4,0.08)';
        c.fillRect(0, y, w, 1.5);
      }
      // 柔和古铜圣光射线背纹
      c.save();
      c.translate(w * 0.5, h * 0.44);
      for (let r = 0; r < 16; r++) {
        c.rotate((Math.PI * 2) / 16);
        c.fillStyle = r % 2 === 0 ? 'rgba(232,196,126,0.06)' : 'rgba(24,14,6,0.04)';
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(-14, -220);
        c.lineTo(14, -220);
        c.closePath();
        c.fill();
      }
      c.restore();
    }

    // 鸢形内框巴洛克双边浮雕线条
    function traceKite(inset) {
      const iw = w - inset * 2;
      const ih = h - inset * 2;
      const cx = w * 0.5;
      const cy = h * 0.5;
      c.beginPath();
      c.moveTo(cx - iw * 0.46, cy - ih * 0.42);
      c.quadraticCurveTo(cx, cy - ih * 0.48, cx + iw * 0.46, cy - ih * 0.42);
      c.lineTo(cx + iw * 0.44, cy - ih * 0.04);
      c.bezierCurveTo(cx + iw * 0.40, cy + ih * 0.22, cx + iw * 0.18, cy + ih * 0.38, cx, cy + ih * 0.48);
      c.bezierCurveTo(cx - iw * 0.18, cy + ih * 0.38, cx - iw * 0.40, cy + ih * 0.22, cx - iw * 0.44, cy - ih * 0.04);
      c.closePath();
    }
    traceKite(22);
    c.strokeStyle = isBump ? '#b8b8b8' : '#d8ad56';
    c.lineWidth = 10;
    c.stroke();
    traceKite(38);
    c.strokeStyle = isBump ? '#888888' : 'rgba(225,186,108,0.62)';
    c.lineWidth = 3.5;
    c.stroke();

    // 顶部星霜六芒雪晶浮雕徽记
    const scx = w * 0.5, scy = 108;
    c.save();
    c.translate(scx, scy);
    c.strokeStyle = isBump ? '#d4d4d4' : '#e9cf92';
    c.lineWidth = 4.5;
    for (let k = 0; k < 6; k++) {
      c.rotate(Math.PI / 3);
      c.beginPath(); c.moveTo(0, -34); c.lineTo(0, 34); c.stroke();
      c.beginPath(); c.moveTo(-8, -22); c.lineTo(0, -14); c.lineTo(8, -22); c.stroke();
    }
    c.fillStyle = isBump ? '#ffffff' : '#f4e3b8';
    c.beginPath(); c.arc(0, 0, 9, 0, Math.PI * 2); c.fill();
    c.restore();

    // 中央浮雕：昂首优雅澄岚冰角白鹿（精致平滑贝塞尔剪影 + 多层古铜浮雕明暗体面）
    c.save();
    c.translate(w * 0.5, h * 0.50);

    // 浮雕底阴影（向右下方偏移制造扎实 3D 凸起感）
    function traceStagSilhouette(ox, oy) {
      c.beginPath();
      // 胸肩与昂扬修长鹿颈
      c.moveTo(-98 + ox, 146 + oy);
      c.bezierCurveTo(-112 + ox, 98 + oy, -72 + ox, 54 + oy, -44 + ox, 16 + oy);
      c.bezierCurveTo(-32 + ox, -24 + oy, -38 + ox, -76 + oy, -26 + ox, -112 + oy);
      // 秀美左耳
      c.bezierCurveTo(-56 + ox, -122 + oy, -86 + ox, -138 + oy, -96 + ox, -158 + oy);
      c.bezierCurveTo(-72 + ox, -158 + oy, -44 + ox, -144 + oy, -22 + ox, -128 + oy);
      // 额顶与双角座
      c.quadraticCurveTo(0 + ox, -146 + oy, 22 + ox, -128 + oy);
      // 秀美右耳
      c.bezierCurveTo(44 + ox, -144 + oy, 72 + ox, -158 + oy, 96 + ox, -158 + oy);
      c.bezierCurveTo(86 + ox, -138 + oy, 56 + ox, -122 + oy, 26 + ox, -112 + oy);
      // 右颈与胸肩收束
      c.bezierCurveTo(38 + ox, -76 + oy, 32 + ox, -24 + oy, 44 + ox, 16 + oy);
      c.bezierCurveTo(72 + ox, 54 + oy, 112 + ox, 98 + oy, 98 + ox, 146 + oy);
      // 底部巴洛克胸甲卷边
      c.bezierCurveTo(64 + ox, 168 + oy, 24 + ox, 184 + oy, 0 + ox, 198 + oy);
      c.bezierCurveTo(-24 + ox, 184 + oy, -64 + ox, 168 + oy, -98 + ox, 146 + oy);
      c.closePath();
    }

    if (!isBump) {
      traceStagSilhouette(6, 9);
      c.fillStyle = 'rgba(12,6,2,0.58)';
      c.fill();
    }

    traceStagSilhouette(0, 0);
    if (isBump) {
      const bGrad = c.createLinearGradient(-90, -150, 90, 190);
      bGrad.addColorStop(0, '#f0f0f0');
      bGrad.addColorStop(0.5, '#c6c6c6');
      bGrad.addColorStop(1, '#929292');
      c.fillStyle = bGrad;
    } else {
      const sGrad = c.createLinearGradient(-95, -140, 105, 190);
      sGrad.addColorStop(0.0, '#f2dfb2');
      sGrad.addColorStop(0.32, '#d4af64');
      sGrad.addColorStop(0.68, '#a4793c');
      sGrad.addColorStop(1.0, '#6e4c23');
      c.fillStyle = sGrad;
    }
    c.fill();
    c.strokeStyle = isBump ? '#ffffff' : '#f6e6be';
    c.lineWidth = 3.2;
    c.stroke();

    // 精致雕刻白鹿面部正视轮廓（高耸额骨、修长鼻梁、秀气鼻吻、温和眼眸与毛簇浮雕线）
    c.beginPath();
    c.moveTo(0, -132);
    c.bezierCurveTo(36, -126, 46, -92, 34, -52);
    c.bezierCurveTo(26, -24, 18, 4, 15, 22);
    c.quadraticCurveTo(0, 34, -15, 22);
    c.bezierCurveTo(-18, 4, -26, -24, -34, -52);
    c.bezierCurveTo(-46, -92, -36, -126, 0, -132);
    c.closePath();
    if (isBump) {
      c.fillStyle = '#fafafa';
    } else {
      const fGrad = c.createLinearGradient(0, -130, 0, 34);
      fGrad.addColorStop(0.0, '#fbf1d4');
      fGrad.addColorStop(0.55, '#dfc07c');
      fGrad.addColorStop(1.0, '#9c743a');
      c.fillStyle = fGrad;
    }
    c.fill();
    c.strokeStyle = isBump ? '#808080' : 'rgba(68,42,16,0.68)';
    c.lineWidth = 2.6;
    c.stroke();

    // 鼻梁高光线、优雅眉脊与双眼、胸前卷草鬃毛刻线
    c.strokeStyle = isBump ? '#ffffff' : 'rgba(255,248,224,0.85)';
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(0, -118); c.lineTo(0, 6);
    c.stroke();
    // 眉眼与鼻吻刻痕
    c.fillStyle = isBump ? '#4a4a4a' : '#3a2310';
    c.beginPath(); c.ellipse(-20, -76, 7.5, 4.2, -0.22, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(20, -76, 7.5, 4.2, 0.22, 0, Math.PI * 2); c.fill();
    c.beginPath();
    c.moveTo(-10, 14); c.quadraticCurveTo(0, 22, 10, 14);
    c.quadraticCurveTo(0, 28, -10, 14);
    c.fill();
    // 颈部毛簇浮雕对称弧纹
    c.strokeStyle = isBump ? '#989898' : 'rgba(72,44,18,0.52)';
    c.lineWidth = 2.4;
    for (let k = 0; k < 4; k++) {
      const yy = 48 + k * 28;
      const spread = 32 + k * 14;
      c.beginPath();
      c.moveTo(-spread, yy);
      c.quadraticCurveTo(0, yy + 22, spread, yy);
      c.stroke();
    }
    // 盾面细枝浮雕鹿角暗纹（与实体 3D 冰鹿角冠饰上下呼应）
    c.strokeStyle = isBump ? '#d8d8d8' : 'rgba(242,226,184,0.72)';
    c.lineWidth = 5;
    c.lineCap = 'round';
    [-1, 1].forEach((sd) => {
      c.beginPath();
      c.moveTo(sd * 14, -126);
      c.bezierCurveTo(sd * 48, -158, sd * 92, -172, sd * 124, -214);
      c.stroke();
      c.beginPath();
      c.moveTo(sd * 58, -154);
      c.quadraticCurveTo(sd * 66, -188, sd * 54, -212);
      c.stroke();
      c.beginPath();
      c.moveTo(sd * 92, -176);
      c.quadraticCurveTo(sd * 116, -182, sd * 136, -172);
      c.stroke();
    });

    // 底部铭文飘带弧饰
    c.strokeStyle = isBump ? '#c8c8c8' : '#e2be6e';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-88, 212);
    c.quadraticCurveTo(0, 244, 88, 212);
    c.stroke();
    c.restore();
  }

  const stagReliefTex = makeCanvasTex(512, 640, (c, w, h) => drawBronzeStagShield(c, w, h, false));
  const stagReliefBumpTex = makeCanvasTex(512, 640, (c, w, h) => drawBronzeStagShield(c, w, h, true));
  const stagReliefFaceGeo = tracker.geo(new THREE.ShapeGeometry(buildGothicKiteShape(1.02, 1.18), 24));
  // 归一化鸢形盾面 UV 到 [0,1]×[0,1]，让 512×640 古铜浮雕白鹿 100% 精准居中铺满！
  const srPos = stagReliefFaceGeo.attributes.position;
  const srUv = stagReliefFaceGeo.attributes.uv;
  if (srPos && srUv) {
    for (let i = 0; i < srPos.count; i++) {
      const px = srPos.getX(i);
      const py = srPos.getY(i);
      srUv.setXY(
        i,
        THREE.MathUtils.clamp(px / 1.02 + 0.5, 0, 1),
        THREE.MathUtils.clamp((py + 0.54 * 1.18) / (1.08 * 1.18), 0, 1)
      );
    }
    srUv.needsUpdate = true;
  }
  const stagReliefMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4e8d2,
    map: stagReliefTex,
    bumpMap: stagReliefBumpTex,
    bumpScale: 0.018,
    roughness: 0.36,
    metalness: 0.44,
  }));
  const stagReliefFace = new THREE.Mesh(stagReliefFaceGeo, stagReliefMat);
  stagReliefFace.position.z = 0.062;
  trophyGroup.add(plaque, plaqueBorderRing, stagReliefFace);

  // 盾缘 8 枚立体古铜铆钉 + 盾顶古铜星霜角冠座（承接上方对称 3D 冰鹿角冠饰）
  const shieldRivetGeo = tracker.geo(new THREE.SphereGeometry(0.022, 8, 6));
  shieldRivetGeo.scale(1, 1, 0.52);
  [[-0.46, 0.52], [0.46, 0.52], [-0.47, 0.12], [0.47, 0.12], [-0.36, -0.24], [0.36, -0.24], [-0.18, -0.48], [0.18, -0.48]].forEach(([rx, ry]) => {
    const rv = new THREE.Mesh(shieldRivetGeo, brassMat);
    rv.position.set(rx, ry, 0.064);
    trophyGroup.add(rv);
  });
  const crownMount = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.095, 0)), brassMat);
  crownMount.scale.set(1.25, 0.78, 0.48);
  crownMount.position.set(0, 0.56, 0.085);
  trophyGroup.add(crownMount);

  // 供添柴交互微亮呼应的鹿角霜晶微光材质（低调克制，无发光白环）
  const trophyFrostMat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.08,
    roughness: 0.48,
    metalness: 0.16,
  }));

  // 构建真实渐细、古铜棕→冰银霜白顶点色渐变的有机分叉冰鹿角冠饰几何
  function createTaperedAntlerGeo(curve, segs, rStart, rEnd, radialSegs = 10) {
    const frames = curve.computeFrenetFrames(segs, false);
    const positions = [];
    const colors = [];
    const indices = [];
    const colBase = new THREE.Color(0x7c6244);  // 古铜暖棕角根
    const colMid = new THREE.Color(0xc2beb6);   // 温润冰骨中段
    const colTip = new THREE.Color(0xeef6fc);   // 霜白银亮角尖
    const tmpC = new THREE.Color();
    const p = new THREE.Vector3();
    const v = new THREE.Vector3();

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      curve.getPointAt(t, p);
      // 平滑收尖半径（保留末梢优雅细尖）
      const radius = rStart * Math.pow(1 - t, 0.74) + rEnd * t;
      if (t < 0.52) tmpC.copy(colBase).lerp(colMid, t / 0.52);
      else tmpC.copy(colMid).lerp(colTip, (t - 0.52) / 0.48);

      const N = frames.normals[i];
      const B = frames.binormals[i];
      for (let j = 0; j <= radialSegs; j++) {
        const theta = (j / radialSegs) * Math.PI * 2;
        const sin = Math.sin(theta);
        const cos = -Math.cos(theta);
        v.x = p.x + radius * (cos * N.x + sin * B.x);
        v.y = p.y + radius * (cos * N.y + sin * B.y);
        v.z = p.z + radius * (cos * N.z + sin * B.z);
        positions.push(v.x, v.y, v.z);
        colors.push(tmpC.r, tmpC.g, tmpC.b);
      }
    }
    const stride = radialSegs + 1;
    for (let i = 0; i < segs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  // 对称自然渐细分叉冰鹿角冠饰（从古铜盾顶冠座优雅舒展，严控 |x|<=0.95 不碰石框、不挡古铜白鹿盾面）+ 锻打精钢双战斧
  [-1, 1].forEach((side) => {
    const burr = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.015, 8, 12)), brassMat);
    burr.position.set(side * 0.11, 0.54, 0.11);
    burr.rotation.set(Math.PI * 0.36, side * 0.38, 0);
    trophyGroup.add(burr);

    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.11, 0.54, 0.11),
      new THREE.Vector3(side * 0.38, 0.68, 0.18),
      new THREE.Vector3(side * 0.70, 0.88, 0.19),
      new THREE.Vector3(side * 0.92, 1.14, 0.15),
    ]);
    const tineCurve1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.24, 0.60, 0.15),
      new THREE.Vector3(side * 0.30, 0.80, 0.24),
      new THREE.Vector3(side * 0.24, 0.98, 0.22),
    ]);
    const tineCurve2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.54, 0.78, 0.19),
      new THREE.Vector3(side * 0.62, 1.00, 0.22),
      new THREE.Vector3(side * 0.56, 1.18, 0.19),
    ]);
    const tineCurve3 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.75, 0.94, 0.17),
      new THREE.Vector3(side * 0.90, 0.96, 0.15),
      new THREE.Vector3(side * 0.95, 0.88, 0.12),
    ]);
    trophyGroup.add(
      new THREE.Mesh(createTaperedAntlerGeo(mainCurve, 20, 0.038, 0.006, 10), trophyFrostMat),
      new THREE.Mesh(createTaperedAntlerGeo(tineCurve1, 14, 0.023, 0.004, 8), trophyFrostMat),
      new THREE.Mesh(createTaperedAntlerGeo(tineCurve2, 14, 0.021, 0.004, 8), trophyFrostMat),
      new THREE.Mesh(createTaperedAntlerGeo(tineCurve3, 12, 0.019, 0.004, 8), trophyFrostMat)
    );

    // 盾后外展弧刃锻打拉丝精钢双战斧（金属高光拉丝质感，优雅探出盾牌左右两侧）
    const battleAxe = buildCurvedBattleAxe(side, { haftLen: 2.24, bladeScale: 1.06 });
    battleAxe.rotation.z = -side * 0.86;
    battleAxe.position.set(0, -0.04, -0.055);
    trophyGroup.add(battleAxe);
  });

  // 1.11 大厅核心景观⑤ · 巨幅手绘羊皮卷「澄岚北林作战地图墙」（居中迁入无柱净空开间 x=12.90, 宽 3.60m 占 [11.10, 14.70]）
  const mapWallGroup = new THREE.Group();
  mapWallGroup.position.set(12.90, 2.34, -5.78);
  root.add(mapWallGroup);

  const northMapTex = makeCanvasTex(1024, 640, (c, w, h) => {
    // 复古手绘羊皮纸底色、边缘烘焦与温润水彩纸斑
    const bg = c.createRadialGradient(w * 0.5, h * 0.5, 54, w * 0.5, h * 0.5, w * 0.62);
    bg.addColorStop(0.0, '#f3e4c2');
    bg.addColorStop(0.68, '#e3ca98');
    bg.addColorStop(0.92, '#c8a36c');
    bg.addColorStop(1.0, '#a67f4d');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 多层水彩晕染：茶渍旧斑、北林苔绿水彩、寒雾溪谷淡蓝水彩、冰熊雪原霜青水彩
    const washes = [
      { x: 280, y: 200, r: 175, col: 'rgba(128,110,72,0.18)' },   // 霜狼岭暖褐山影水彩
      { x: 690, y: 195, r: 190, col: 'rgba(130,155,176,0.18)' },  // 冰熊寒巢雪青水彩
      { x: 760, y: 420, r: 170, col: 'rgba(72,118,82,0.19)' },    // 古松林隙松绿水彩
      { x: 430, y: 315, r: 165, col: 'rgba(84,126,90,0.14)' },    // 中部林原苔绿水彩
      { x: 520, y: 285, r: 150, col: 'rgba(86,144,186,0.15)' },   // 寒雾溪谷淡蓝水彩
      { x: 180, y: 520, r: 145, col: 'rgba(164,122,68,0.16)' },   // 澄岚镇暖金茶渍
      { x: 860, y: 160, r: 130, col: 'rgba(138,100,56,0.14)' },   // 边缘做旧茶晕
    ];
    washes.forEach((ws) => {
      const wg = c.createRadialGradient(ws.x, ws.y, 12, ws.x, ws.y, ws.r);
      wg.addColorStop(0, ws.col);
      wg.addColorStop(0.65, ws.col.replace(/0\.\d+\)/, '0.07)'));
      wg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = wg;
      c.beginPath(); c.arc(ws.x, ws.y, ws.r, 0, Math.PI * 2); c.fill();
    });

    // 羊皮纸天然纤维点与十字旧折痕
    for (let i = 0; i < 480; i++) {
      const fx = (i * 197 + 23) % w;
      const fy = (i * 113 + 41) % h;
      c.fillStyle = i % 2 === 0 ? 'rgba(105,72,38,0.08)' : 'rgba(255,244,218,0.12)';
      c.fillRect(fx, fy, 4 + (i % 5), 2);
    }
    c.strokeStyle = 'rgba(92,58,28,0.12)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(w * 0.5, 22); c.lineTo(w * 0.5, h - 22);
    c.moveTo(22, h * 0.5); c.lineTo(w - 22, h * 0.5);
    c.stroke();

    // 经纬航线网
    c.strokeStyle = 'rgba(92,60,32,0.15)';
    c.lineWidth = 1.4;
    for (let x = 64; x < w; x += 88) { c.beginPath(); c.moveTo(x, 24); c.lineTo(x, h - 24); c.stroke(); }
    for (let y = 64; y < h; y += 84) { c.beginPath(); c.moveTo(24, y); c.lineTo(w - 24, y); c.stroke(); }

    // 蜿蜒澄岚寒雾溪流（水彩河岸晕染 + 深蓝主水系 + 浅蓝波光）
    c.strokeStyle = 'rgba(59,130,196,0.22)';
    c.lineWidth = 28;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(88, h - 78);
    c.bezierCurveTo(260, h - 180, 380, 290, 560, 250);
    c.bezierCurveTo(720, 210, 820, 120, 940, 86);
    c.stroke();
    c.strokeStyle = '#336ba8';
    c.lineWidth = 11;
    c.stroke();
    c.strokeStyle = '#9ac4e8';
    c.lineWidth = 3.5;
    c.stroke();

    // 古商道虚线（澄岚镇 → 寒雾溪渡口 → 雪松驿方向）
    c.save();
    c.setLineDash([10, 8]);
    c.strokeStyle = 'rgba(122,52,24,0.62)';
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(156, h - 76);
    c.quadraticCurveTo(340, 440, 504, 294);
    c.quadraticCurveTo(676, 260, 888, 286);
    c.stroke();
    c.restore();

    // 等高线山脊与地形晕线
    c.strokeStyle = 'rgba(110,72,38,0.36)';
    c.lineWidth = 2.0;
    [[310, 210, 130, 85], [680, 230, 165, 110], [790, 440, 145, 90]].forEach(([cx, cy, rx, ry]) => {
      for (let k = 1; k <= 3; k++) {
        c.beginPath();
        c.ellipse(cx, cy, rx * (k / 3), ry * (k / 3), 0.25, 0, Math.PI * 2);
        c.stroke();
      }
    });
    // 手绘山峰三角（暖褐岩影 + 霜雪峰顶）
    [[260, 165], [320, 145], [640, 160], [720, 135], [780, 175]].forEach(([mx, my]) => {
      c.fillStyle = '#6f5138';
      c.beginPath(); c.moveTo(mx, my - 36); c.lineTo(mx + 32, my + 18); c.lineTo(mx - 32, my + 18); c.closePath(); c.fill();
      c.fillStyle = 'rgba(46,30,18,0.35)';
      c.beginPath(); c.moveTo(mx, my - 36); c.lineTo(mx + 32, my + 18); c.lineTo(mx + 4, my + 18); c.closePath(); c.fill();
      c.fillStyle = '#f2ede0';
      c.beginPath(); c.moveTo(mx, my - 36); c.lineTo(mx + 11, my - 16); c.lineTo(mx - 11, my - 16); c.closePath(); c.fill();
    });
    // 森林小松树水彩印记
    for (let i = 0; i < 44; i++) {
      const tx = 170 + ((i * 173) % 720);
      const ty = 130 + ((i * 131) % 360);
      c.fillStyle = i % 2 === 0 ? 'rgba(42,84,54,0.82)' : 'rgba(60,104,68,0.72)';
      c.beginPath(); c.moveTo(tx, ty - 14); c.lineTo(tx + 9, ty + 6); c.lineTo(tx - 9, ty + 6); c.closePath(); c.fill();
    }

    // 古典双线边框、四角卷花、标题、地标标注与罗盘玫瑰
    c.strokeStyle = '#4a2c16';
    c.lineWidth = 9;
    c.strokeRect(18, 18, w - 36, h - 36);
    c.strokeStyle = 'rgba(92,56,28,0.55)';
    c.lineWidth = 2.5;
    c.strokeRect(30, 30, w - 60, h - 60);
    c.fillStyle = '#3b1f0f';
    c.font = 'bold 38px Georgia, serif';
    c.textAlign = 'left';
    c.fillText('澄岚镇 · 北林魔兽情势作战图', 48, 70);
    c.font = 'bold 26px sans-serif';
    c.fillText('◆ 澄岚镇', 88, h - 52);
    c.fillText('▲ 霜狼岭', 238, 224);
    c.fillText('▲ 冰熊寒巢', 658, 218);
    c.fillText('≈ 寒雾溪渡口', 462, 310);
    c.fillText('✦ 古松林隙', 748, 466);

    // 右下角罗盘玫瑰
    const rcx = w - 102, rcy = h - 98;
    c.strokeStyle = '#7c2d12';
    c.lineWidth = 3;
    c.beginPath(); c.arc(rcx, rcy, 44, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(rcx, rcy, 36, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#8b261c';
    c.beginPath(); c.moveTo(rcx, rcy - 42); c.lineTo(rcx + 10, rcy); c.lineTo(rcx, rcy + 42); c.lineTo(rcx - 10, rcy); c.closePath(); c.fill();
    c.font = 'bold 20px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('N', rcx, rcy - 50);
  });

  const mapFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.60, 2.38, 0.16)), oakDarkMat);
  const mapFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(3.36, 2.14)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: northMapTex, roughness: 0.78 }))
  );
  mapFace.position.z = 0.09;
  mapWallGroup.add(mapFrame, mapFace);

  // 地图上 6 枚精致暗铜漆帽图钉（半径缩半至 0.034，坐标全部避开地标文字！）+ 警戒连线
  const mapPinSpecs = [
    { x: -0.92, y: 0.56, name: '霜狼岭北坡' },
    { x: -0.36, y: 0.54, name: '旧伐木哨所' },
    { x: -0.22, y: -0.14, name: '寒雾溪渡口' },
    { x: 0.68, y: 0.60, name: '冰熊寒巢外围' },
    { x: 1.12, y: 0.16, name: '雪松断崖' },
    { x: 0.76, y: -0.26, name: '古松林隙' },
  ];
  const pinCapGeo = tracker.geo(new THREE.SphereGeometry(0.034, 12, 10));
  pinCapGeo.scale(1.0, 1.0, 0.56);
  const pinBezelGeo = tracker.geo(new THREE.TorusGeometry(0.033, 0.0045, 6, 14));
  const pinNeedleGeo = tracker.geo(new THREE.CylinderGeometry(0.0055, 0.0055, 0.068, 6));
  pinNeedleGeo.rotateX(Math.PI * 0.5);
  const mapPins = mapPinSpecs.map((p) => {
    const headMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8b2e22,
      emissive: new THREE.Color(0x5c1812),
      emissiveIntensity: 0.14,
      roughness: 0.30,
      metalness: 0.44,
    }));
    const pinHead = new THREE.Mesh(pinCapGeo, headMat);
    pinHead.position.set(p.x, p.y, 0.132);
    const pinBezel = new THREE.Mesh(pinBezelGeo, brassMat);
    pinBezel.position.set(p.x, p.y, 0.124);
    const needle = new THREE.Mesh(pinNeedleGeo, steelMat);
    needle.position.set(p.x, p.y, 0.104);
    const ringMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xf87171,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const ring = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.044, 0.078, 20)), ringMat);
    ring.position.set(p.x, p.y, 0.098);
    mapWallGroup.add(pinHead, pinBezel, needle, ring);
    return { head: pinHead, headMat, ring, ringMat, active: false, pulsePhase: 0, name: p.name };
  });

  // 警戒连线（精细丝线连接相邻魔兽出没点）
  const mapLinks = [];
  for (let i = 0; i < mapPinSpecs.length - 1; i++) {
    const a = mapPinSpecs[i], b = mapPinSpecs[i + 1];
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const lMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xf87171,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const lineMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(len, 0.014)), lMat);
    lineMesh.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, 0.096);
    lineMesh.rotation.z = Math.atan2(dy, dx);
    mapWallGroup.add(lineMesh);
    mapLinks.push({ mat: lMat, active: false });
  }

  // 1.12 三套拼缝倒角橡木长桌与长条凳（铆钉铁包角、弯柄箍环酒杯、黄铜碟烛台、彻底删除“黑八台球”钱袋，三桌 100% 差异化道具！）
  const tableCandleFlames = [];
  const tableCoords = [
    { x: -6.3, z: -3.25, rotY: 0.04, scale: 0.92 }, // 桌 0：壁炉暖角桌（行军地图 + 指南针 + 酒壶）
    { x: -3.6, z: 4.35, rotY: -0.05, scale: 1.0 },  // 桌 1：前景左中桌（炖肉木碗 + 黑麦面包 + 双柄酒杯）
    { x: 6.4, z: 4.35, rotY: 0.06, scale: 1.0 },    // 桌 2：前景右中桌（委托账簿 + 黄铜烛台 + 木骰盒）
  ];

  // buildGuildTankard 已上移至接待柜台区共享给吧台与长桌，此处直接复用！

  // 共用黄铜小碟烛台 + 烛泪 + 柔和火苗锚点
  function buildBrassSaucerCandle(tidx, tall = false) {
    const cg = new THREE.Group();
    const dish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.075, 0.024, 14)), brassMat);
    dish.position.y = 0.012;
    const dishRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.009, 6, 16)), brassMat);
    dishRim.rotation.x = Math.PI * 0.5;
    dishRim.position.y = 0.024;
    const fingerLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.007, 6, 12)), brassMat);
    fingerLoop.position.set(0.125, 0.028, 0);
    cg.add(dish, dishRim, fingerLoop);
    let waxBaseY = 0.024;
    if (tall) {
      const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.036, 0.16, 10)), brassMat);
      stem.position.y = 0.10;
      const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.028, 0.036, 10)), brassMat);
      cup.position.y = 0.19;
      cg.add(stem, cup);
      waxBaseY = 0.205;
    } else {
      const socket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.052, 0.032, 10)), brassMat);
      socket.position.y = 0.036;
      cg.add(socket);
      waxBaseY = 0.046;
    }
    const waxH = tall ? 0.19 : 0.17;
    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.040, waxH, 10)), ivoryMat);
    wax.position.y = waxBaseY + waxH * 0.5;
    // 垂落烛泪滴珠
    [[0.034, 0.06, 0.010, 0.08], [-0.026, 0.09, 0.024, 0.06], [0.012, 0.04, -0.032, 0.05]].forEach(([dx, dy, dz, dh]) => {
      const drip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.005, dh, 6)), ivoryMat);
      drip.position.set(dx, waxBaseY + waxH - dy, dz);
      cg.add(drip);
    });
    const flame = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(0.028, 0.10, 6)),
      tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf7a }))
    );
    flame.position.y = waxBaseY + waxH + 0.055;
    tableCandleFlames.push({ mesh: flame, phase: tidx * 2.1 });
    cg.add(wax, flame);
    return cg;
  }

  // 桌 0 专属：摊开北境行军地图纹理
  const marchingMapTex = makeCanvasTex(512, 384, (c, w, h) => {
    const bg = c.createRadialGradient(w * 0.5, h * 0.5, 24, w * 0.5, h * 0.5, w * 0.65);
    bg.addColorStop(0, '#f4e6c4');
    bg.addColorStop(1, '#c8a670');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#5c3c20';
    c.lineWidth = 6;
    c.strokeRect(12, 12, w - 24, h - 24);
    c.strokeStyle = 'rgba(84,54,28,0.30)';
    c.lineWidth = 1.5;
    for (let x = 64; x < w; x += 64) { c.beginPath(); c.moveTo(x, 16); c.lineTo(x, h - 16); c.stroke(); }
    for (let y = 64; y < h; y += 64) { c.beginPath(); c.moveTo(16, y); c.lineTo(w - 16, y); c.stroke(); }
    // 行军虚线路径与山峰标注
    c.strokeStyle = '#9f1224';
    c.lineWidth = 4;
    c.setLineDash([12, 8]);
    c.beginPath();
    c.moveTo(64, h - 76);
    c.bezierCurveTo(180, h - 140, 270, 120, w - 76, 84);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#4c321c';
    [[140, 140], [210, 118], [340, 220], [390, 195]].forEach(([mx, my]) => {
      c.beginPath(); c.moveTo(mx, my - 24); c.lineTo(mx + 22, my + 12); c.lineTo(mx - 22, my + 12); c.closePath(); c.fill();
    });
    c.strokeStyle = '#7c2d12'; c.lineWidth = 2.5;
    c.beginPath(); c.arc(w - 64, h - 64, 28, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#991b1b';
    c.beginPath(); c.moveTo(w - 64, h - 90); c.lineTo(w - 57, h - 64); c.lineTo(w - 64, h - 38); c.lineTo(w - 71, h - 64); c.closePath(); c.fill();
  });

  // 3A 炖肉浓汤（256×256 油润深琥珀渐层+香草+炖肉高光）与黑麦欧包烤皮/割包/多孔面包芯贴图材质
  const stewSurfTex = makeCanvasTex(256, 256, (c, w, h) => {
    const cx = w * 0.5, cy = h * 0.5;
    // 油润深琥珀浓汤径向渐层
    const bg = c.createRadialGradient(cx - 14, cy - 16, 12, cx, cy, w * 0.52);
    bg.addColorStop(0.0, '#8d3f18');
    bg.addColorStop(0.45, '#6e2c10');
    bg.addColorStop(0.82, '#4c1c09');
    bg.addColorStop(1.0, '#2e1005');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    // 锅边油润琥珀汤汁漩涡与浮动亮金油花
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + 0.2;
      const rr = 34 + (i % 5) * 18;
      const ox = cx + Math.cos(a) * rr;
      const oy = cy + Math.sin(a) * rr;
      const orad = 5 + (i % 4) * 3.2;
      const og = c.createRadialGradient(ox - 1.5, oy - 1.5, 1, ox, oy, orad);
      og.addColorStop(0.0, 'rgba(255,214,126,0.58)');
      og.addColorStop(0.65, 'rgba(218,128,36,0.34)');
      og.addColorStop(1.0, 'rgba(130,52,14,0)');
      c.fillStyle = og;
      c.beginPath(); c.arc(ox, oy, orad, 0, Math.PI * 2); c.fill();
    }
    // 半沉焦香炖牛肉块（自然圆润轮廓 + 油亮炖汁高光，告别十二面体彩泥块！）
    [[96, 102, 24, 17, 0.3], [156, 142, 22, 16, -0.4], [118, 166, 19, 14, 0.15], [164, 96, 17, 13, 0.6]].forEach(([mx, my, rx, ry, rot]) => {
      c.save();
      c.translate(mx, my);
      c.rotate(rot);
      const mg = c.createRadialGradient(-rx * 0.25, -ry * 0.25, 2, 0, 0, rx);
      mg.addColorStop(0, '#783619');
      mg.addColorStop(0.55, '#4c1f0d');
      mg.addColorStop(1, '#2b1006');
      c.fillStyle = mg;
      c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,222,160,0.34)';
      c.beginPath(); c.ellipse(-rx * 0.28, -ry * 0.28, rx * 0.36, ry * 0.22, -0.2, 0, Math.PI * 2); c.fill();
      c.restore();
    });
    // 炖软胡萝卜圆片与奶黄土豆小块
    [[144, 114, 11], [86, 148, 10], [134, 184, 9]].forEach(([hx, hy, hr]) => {
      const cg = c.createRadialGradient(hx - 2, hy - 2, 1, hx, hy, hr);
      cg.addColorStop(0, '#ea8a3c');
      cg.addColorStop(0.75, '#b84c14');
      cg.addColorStop(1, 'rgba(90,32,8,0.4)');
      c.fillStyle = cg;
      c.beginPath(); c.arc(hx, hy, hr, 0, Math.PI * 2); c.fill();
    });
    [[116, 128, 12, 9], [168, 164, 11, 8]].forEach(([px, py, rx, ry]) => {
      const pg = c.createRadialGradient(px - 2, py - 2, 1, px, py, rx);
      pg.addColorStop(0, '#e6c98e');
      pg.addColorStop(0.75, '#b68948');
      pg.addColorStop(1, 'rgba(110,60,22,0.3)');
      c.fillStyle = pg;
      c.beginPath(); c.ellipse(px, py, rx, ry, 0.4, 0, Math.PI * 2); c.fill();
    });
    // 飘浮翠绿香草碎叶（迷迭香 / 欧芹）与细磨黑胡椒
    for (let i = 0; i < 18; i++) {
      const a = i * 1.37 + 0.5;
      const dist = 14 + (i * 19) % 78;
      const hx = cx + Math.cos(a) * dist;
      const hy = cy + Math.sin(a) * dist;
      c.save();
      c.translate(hx, hy);
      c.rotate(a * 1.7);
      c.fillStyle = i % 2 === 0 ? '#4d7c2c' : '#36581c';
      c.beginPath(); c.ellipse(0, 0, 6.5, 2.6, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    // 汤面柔和环境反光弧
    const sheen = c.createRadialGradient(cx - 34, cy - 36, 4, cx - 34, cy - 36, 62);
    sheen.addColorStop(0, 'rgba(255,240,206,0.34)');
    sheen.addColorStop(1, 'rgba(255,240,206,0)');
    c.fillStyle = sheen;
    c.beginPath(); c.arc(cx - 34, cy - 36, 62, 0, Math.PI * 2); c.fill();
  });
  const stewHeartyMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: stewSurfTex,
    roughness: 0.18,
    metalness: 0.04,
    clearcoat: 0.86,
    clearcoatRoughness: 0.14,
  }));

  // 黑麦欧包烤色面粉与自然斜向割包裂纹贴图 + 微凹凸贴图（512×256，彻底替代白火柴棍！）
  function drawRyeLoafCrust(c, w, h, isBump) {
    if (isBump) {
      c.fillStyle = '#888888';
      c.fillRect(0, 0, w, h);
    } else {
      // 由底焦糖深褐过渡至顶面金褐烘烤色
      const bg = c.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0.0, '#9a5a26');
      bg.addColorStop(0.28, '#874b1e');
      bg.addColorStop(0.62, '#693714');
      bg.addColorStop(1.0, '#44220b');
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
    }
    // 烘烤麦壳细密气泡微粒
    for (let i = 0; i < 900; i++) {
      const px = (i * 151 + 17) % w;
      const py = (i * 89 + 29) % h;
      const r = 1.2 + (i % 3) * 0.9;
      if (isBump) {
        c.fillStyle = i % 2 === 0 ? 'rgba(210,210,210,0.28)' : 'rgba(55,55,55,0.28)';
      } else {
        c.fillStyle = i % 3 === 0 ? 'rgba(46,21,8,0.22)' : 'rgba(218,162,98,0.12)';
      }
      c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.fill();
    }
    // 顶部柔和薄撒黑麦面粉柔雾（绝不生硬发白）
    if (!isBump) {
      const flour = c.createRadialGradient(w * 0.5, h * 0.24, 18, w * 0.5, h * 0.24, w * 0.44);
      flour.addColorStop(0.0, 'rgba(238,224,196,0.34)');
      flour.addColorStop(0.55, 'rgba(225,204,168,0.16)');
      flour.addColorStop(1.0, 'rgba(225,204,168,0)');
      c.fillStyle = flour;
      c.fillRect(0, 0, w, h * 0.65);
    }
    // 3 道自然斜向烘焙割包绽口裂纹（焦香暗边唇 + 暖金面芯微绽，紧贴面包顶弧）
    [w * 0.30, w * 0.50, w * 0.70].forEach((sx) => {
      c.save();
      c.translate(sx, h * 0.28);
      c.rotate(-0.46);
      // 焦边阴影
      c.fillStyle = isBump ? '#202020' : '#3a1a08';
      c.beginPath(); c.ellipse(0, 0, 14, 48, 0, 0, Math.PI * 2); c.fill();
      // 绽口暖麦芯
      c.fillStyle = isBump ? '#4c4c4c' : '#d7b278';
      c.beginPath(); c.ellipse(1.5, 0, 8.5, 38, 0, 0, Math.PI * 2); c.fill();
      // 烤裂焦翘耳边高光
      c.strokeStyle = isBump ? '#e8e8e8' : '#52260c';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(-7, -34); c.quadraticCurveTo(-13, 0, -7, 34);
      c.stroke();
      c.restore();
    });
  }
  const ryeCrustTex = makeCanvasTex(512, 256, (c, w, h) => drawRyeLoafCrust(c, w, h, false));
  const ryeCrustBumpTex = makeCanvasTex(512, 256, (c, w, h) => drawRyeLoafCrust(c, w, h, true));
  const ryeCrustMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: ryeCrustTex,
    bumpMap: ryeCrustBumpTex,
    bumpScale: 0.014,
    roughness: 0.84,
    metalness: 0.02,
  }));

  // 切片截面多孔麦香面包芯贴图（256×256 暖麦黄蜂窝气孔 + 全麦麸点 + 边缘焦皮过渡）
  const ryeCrumbTex = makeCanvasTex(256, 256, (c, w, h) => {
    const bg = c.createRadialGradient(w * 0.5, h * 0.54, 18, w * 0.5, h * 0.52, w * 0.56);
    bg.addColorStop(0.0, '#e3ca9b');
    bg.addColorStop(0.76, '#cfa974');
    bg.addColorStop(0.92, '#9e6c3b');
    bg.addColorStop(1.0, '#6c3c18');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    // 多孔天然发酵蜂窝气孔
    for (let i = 0; i < 86; i++) {
      const px = 22 + ((i * 113 + 37) % (w - 44));
      const py = 24 + ((i * 79 + 19) % (h - 46));
      const rx = 2.2 + (i % 5) * 1.65;
      const ry = 1.8 + ((i * 3) % 4) * 1.4;
      const ang = (i % 7) * 0.45;
      c.save();
      c.translate(px, py);
      c.rotate(ang);
      c.fillStyle = 'rgba(116,78,38,0.42)';
      c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(84,52,22,0.34)';
      c.beginPath(); c.ellipse(rx * 0.16, ry * 0.16, rx * 0.68, ry * 0.65, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    // 细腻黑麦麸皮微点
    for (let i = 0; i < 240; i++) {
      const bx = (i * 173 + 11) % w;
      const by = (i * 97 + 23) % h;
      c.fillStyle = i % 2 === 0 ? 'rgba(98,62,28,0.32)' : 'rgba(250,236,204,0.26)';
      c.fillRect(bx, by, 2, 2);
    }
  });
  const ryeCrumbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: ryeCrumbTex,
    roughness: 0.90,
    metalness: 0.01,
  }));
  const feltGreenMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e4d34, roughness: 0.94 }));

  // 构建 4 块拼缝倒角橡木桌板几何（共用）
  function buildBeveledPlankGeo(len, thick, width) {
    const sh = new THREE.Shape();
    const hw = width * 0.5;
    const hh = thick * 0.5;
    const ch = 0.012;
    sh.moveTo(-hw + ch, -hh);
    sh.lineTo(hw - ch, -hh);
    sh.lineTo(hw, -hh + ch);
    sh.lineTo(hw, hh - ch);
    sh.lineTo(hw - ch, hh);
    sh.lineTo(-hw + ch, hh);
    sh.lineTo(-hw, hh - ch);
    sh.lineTo(-hw, -hh + ch);
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: true, bevelThickness: 0.010, bevelSize: 0.008, bevelSegments: 1 }));
    g.rotateY(Math.PI * 0.5);
    g.translate(-len * 0.5, 0, 0);
    return g;
  }
  const tablePlankGeo = buildBeveledPlankGeo(2.86, 0.092, 0.252);
  const benchPlankGeo = buildBeveledPlankGeo(2.56, 0.068, 0.172);

  tableCoords.forEach((tc, tidx) => {
    const tg = new THREE.Group();
    tg.position.set(tc.x, 0, tc.z);
    tg.rotation.y = tc.rotY;
    tg.scale.setScalar(tc.scale);

    // 多块拼缝倒角橡木桌面（4 块明暗微差橡木板 + 深缝暗槽 + 台下围板与榫卯支脚）
    const plankZs = [-0.405, -0.135, 0.135, 0.405];
    plankZs.forEach((pz, pi) => {
      const pMesh = new THREE.Mesh(tablePlankGeo, pi % 2 === 0 ? oakWarmMat : oakMidMat);
      pMesh.position.set(0, 0.785, pz);
      pMesh.castShadow = true;
      pMesh.receiveShadow = true;
      tg.add(pMesh);
    });
    const underDeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.05, 0.96)), oakDarkMat);
    underDeck.position.y = 0.725;
    const apronL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.26, 0.11, 0.06)), oakDarkMat);
    apronL.position.set(0, 0.67, 0.36);
    const apronR = apronL.clone();
    apronR.position.z = -0.36;
    tg.add(underDeck, apronL, apronR);

    // 四角贴合铆钉锻铁 L 包角片（彻底取代悬突正方体！）
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const capX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.10, 0.018)), ironMat);
      capX.position.set(sx * 1.35, 0.785, sz * 0.542);
      const capZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.10, 0.18)), ironMat);
      capZ.position.set(sx * 1.442, 0.785, sz * 0.45);
      const capTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.17, 0.012, 0.17)), ironMat);
      capTop.position.set(sx * 1.355, 0.834, sz * 0.455);
      const riv1 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.011, 6, 6)), brassMat);
      riv1.position.set(sx * 1.30, 0.842, sz * 0.49);
      const riv2 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.011, 6, 6)), brassMat);
      riv2.position.set(sx * 1.39, 0.842, sz * 0.40);
      tg.add(capX, capZ, capTop, riv1, riv2);
    });

    // 厚重榫卯橡木桌脚、横撑与木楔
    [-1.12, 1.12].forEach((lx) => {
      const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.72, 0.82)), oakDarkMat);
      leg.position.set(lx, 0.36, 0);
      const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.08, 0.94)), oakDarkMat);
      foot.position.set(lx, 0.04, 0);
      tg.add(leg, foot);
    });
    const stretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.44, 0.10, 0.14)), oakDarkMat);
    stretcher.position.y = 0.24;
    tg.add(stretcher);

    // 两侧双板拼缝长条木凳
    [-0.86, 0.86].forEach((bz) => {
      [-0.09, 0.09].forEach((oz, bi) => {
        const seatPlank = new THREE.Mesh(benchPlankGeo, bi === 0 ? oakMidMat : oakWarmMat);
        seatPlank.position.set(0, 0.445, bz + oz);
        tg.add(seatPlank);
      });
      [-0.95, 0.95].forEach((bx) => {
        const bleg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.42, 0.32)), oakDarkMat);
        bleg.position.set(bx, 0.21, bz);
        tg.add(bleg);
      });
      const bTie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.92, 0.06, 0.08)), oakDarkMat);
      bTie.position.set(0, 0.16, bz);
      tg.add(bTie);
    });

    const surfY = 0.836;

    if (tidx === 0) {
      // 【桌 1 · 壁炉暖角桌】：摊开行军地图 + 黄铜指南针 + 橡木箍铜酒壶 + 弯柄麦酒杯 + 黄铜碟烛台
      const mapGeo = tracker.geo(new THREE.PlaneGeometry(0.86, 0.58, 4, 3));
      mapGeo.rotateX(-Math.PI * 0.5);
      const mPos = mapGeo.attributes.position;
      for (let i = 0; i < mPos.count; i++) {
        const mx = mPos.getX(i);
        mPos.setY(i, Math.pow(mx / 0.43, 4) * 0.025);
      }
      mPos.needsUpdate = true;
      mapGeo.computeVertexNormals();
      const mapSheet = new THREE.Mesh(mapGeo, tracker.mat(new THREE.MeshStandardMaterial({ map: marchingMapTex, roughness: 0.84, side: THREE.DoubleSide })));
      mapSheet.position.set(-0.22, surfY + 0.004, 0.06);
      mapSheet.rotation.y = 0.09;
      // 压角铜镇纸与开盖黄铜指南针
      const compassCase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.072, 0.028, 16)), brassMat);
      compassCase.position.set(0.16, surfY + 0.016, 0.24);
      const compassDial = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.056, 16)), ivoryMat);
      compassDial.rotation.x = -Math.PI * 0.5;
      compassDial.position.set(0.16, surfY + 0.032, 0.24);
      const compassNeedle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.012, 0.006, 0.086)), waxCrimsonMat);
      compassNeedle.position.set(0.16, surfY + 0.036, 0.24);
      compassNeedle.rotation.y = 0.52;
      const compassLid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.066, 0.066, 0.012, 16)), brassMat);
      compassLid.position.set(0.16, surfY + 0.068, 0.175);
      compassLid.rotation.x = 1.15;
      // 橡木箍铜酒壶（LatheGeometry）
      const flagonPts = [
        new THREE.Vector2(0.002, 0.0), new THREE.Vector2(0.075, 0.0), new THREE.Vector2(0.095, 0.09),
        new THREE.Vector2(0.084, 0.18), new THREE.Vector2(0.056, 0.25), new THREE.Vector2(0.066, 0.285),
        new THREE.Vector2(0.052, 0.285),
      ];
      const flagon = new THREE.Group();
      flagon.position.set(-0.96, surfY, -0.14);
      flagon.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(flagonPts, 14)), barrelOakMat));
      const fHoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.093, 0.007, 6, 16)), brassMat);
      fHoop.rotation.x = Math.PI * 0.5; fHoop.position.y = 0.095;
      const fHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.062, 0.011, 6, 12, Math.PI * 1.1)), brassMat);
      fHandle.position.set(0.082, 0.15, 0); fHandle.rotation.z = -Math.PI * 0.55;
      flagon.add(fHoop, fHandle);
      const mugA = buildGuildTankard({ pewter: false, twinHandle: false, foam: true });
      mugA.position.set(-0.74, surfY, 0.20);
      mugA.rotation.y = 0.65;
      const candle0 = buildBrassSaucerCandle(0, false);
      candle0.position.set(0.76, surfY, -0.12);
      tg.add(mapSheet, compassCase, compassDial, compassNeedle, compassLid, flagon, mugA, candle0);
    } else if (tidx === 1) {
      // 【桌 2 · 前景左中桌】：3A 炖肉浓汤木碗（高精油润汤面 + 弧柄凹面木勺）+ 烤色割包黑麦欧包与多孔切片 + 双柄麦酒杯
      const bowlPts = [
        new THREE.Vector2(0.002, 0.0), new THREE.Vector2(0.11, 0.0), new THREE.Vector2(0.16, 0.045),
        new THREE.Vector2(0.185, 0.105), new THREE.Vector2(0.172, 0.115), new THREE.Vector2(0.155, 0.092),
        new THREE.Vector2(0.10, 0.028), new THREE.Vector2(0.002, 0.025),
      ];
      const stewBowl = new THREE.Group();
      stewBowl.position.set(-0.48, surfY, 0.12);
      stewBowl.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bowlPts, 20)), oakMidMat));
      const stewSurf = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.158, 24)), stewHeartyMat);
      stewSurf.rotation.x = -Math.PI * 0.5;
      stewSurf.position.y = 0.086;

      // 精工弧柄 + 凹面椭球勺兜木勺（自然搭靠木碗边沿、勺兜微浸浓汤）
      const spoonGroup = new THREE.Group();
      const spoonCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.055, 0.082, 0.015),
        new THREE.Vector3(0.115, 0.098, -0.005),
        new THREE.Vector3(0.175, 0.118, -0.026),
        new THREE.Vector3(0.242, 0.130, -0.048),
      ]);
      const spoonHandleGeo = tracker.geo(new THREE.TubeGeometry(spoonCurve, 14, 0.0072, 8, false));
      spoonHandleGeo.scale(1.0, 0.72, 1.12);
      const spoonHandle = new THREE.Mesh(spoonHandleGeo, oakWarmMat);
      const spoonTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.010, 8, 8)), oakWarmMat);
      spoonTip.scale.set(1.2, 0.58, 1.0);
      spoonTip.position.set(0.244, 0.094, -0.054);
      const spoonBowlMat = makePbrMat({
        color: 0xc29368, map: oakWarmTex, roughness: 0.52, metalness: 0.04, side: THREE.DoubleSide,
      }, 'walnut', 1.2, 1.2, 0.36);
      const spoonScoopGeo = tracker.geo(new THREE.SphereGeometry(0.036, 14, 10, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48));
      const spoonScoop = new THREE.Mesh(spoonScoopGeo, spoonBowlMat);
      spoonScoop.scale.set(1.26, 0.58, 0.84);
      spoonScoop.position.set(0.026, 0.092, 0.024);
      spoonScoop.rotation.set(0.08, -0.34, 0.24);
      spoonGroup.add(spoonHandle, spoonTip, spoonScoop);
      stewBowl.add(stewSurf, spoonGroup);

      // 木砧板 + 平底圆拱烤色割包黑麦欧包（彻底删除浮在顶上的 3 根白火柴棍！）+ 多孔麦香面包切片 + 餐刀
      const breadBoard = new THREE.Group();
      breadBoard.position.set(0.32, surfY, 0.14);
      breadBoard.rotation.y = -0.14;
      const boardSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.026, 0.34)), oakWarmMat);
      boardSlab.position.y = 0.013;

      // 平底圆拱手工烘焙欧包几何（底面坐实砧板 y=0.026，顶部自然柔和起伏，UV 精准映射割包裂纹）
      const loafGeo = tracker.geo(new THREE.SphereGeometry(0.14, 24, 16));
      const lPos = loafGeo.attributes.position;
      for (let i = 0; i < lPos.count; i++) {
        let lx = lPos.getX(i) * 1.44;
        let ly = lPos.getY(i);
        let lz = lPos.getZ(i) * 0.94;
        if (ly < -0.02) {
          ly = -0.02 + (ly + 0.02) * 0.22; // 烘烤压平底面稳稳贴合砧板
        } else {
          ly = -0.02 + (ly + 0.02) * 0.78;
          ly += Math.sin(lx * 14.0) * Math.cos(lz * 12.0) * 0.0035;
        }
        lPos.setXYZ(i, lx, ly, lz);
      }
      lPos.needsUpdate = true;
      loafGeo.computeVertexNormals();
      const loaf = new THREE.Mesh(loafGeo, ryeCrustMat);
      loaf.position.set(-0.075, 0.072, -0.018);
      loaf.castShadow = true;
      loaf.receiveShadow = true;
      breadBoard.add(boardSlab, loaf);

      // 拱形欧包切片几何（外圈烤色面包皮 + 归一化 UV 多孔麦香面包芯截面！）
      const archSliceOuter = new THREE.Shape();
      archSliceOuter.moveTo(-0.082, 0);
      archSliceOuter.lineTo(0.082, 0);
      archSliceOuter.lineTo(0.082, 0.044);
      archSliceOuter.quadraticCurveTo(0.080, 0.106, 0, 0.112);
      archSliceOuter.quadraticCurveTo(-0.080, 0.106, -0.082, 0.044);
      archSliceOuter.closePath();
      const sliceCrustGeo = tracker.geo(new THREE.ExtrudeGeometry(archSliceOuter, {
        depth: 0.024, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 16,
      }));
      sliceCrustGeo.rotateY(Math.PI * 0.5);
      sliceCrustGeo.translate(-0.012, 0, 0);
      const archSliceInner = new THREE.Shape();
      archSliceInner.moveTo(-0.072, 0.008);
      archSliceInner.lineTo(0.072, 0.008);
      archSliceInner.lineTo(0.072, 0.042);
      archSliceInner.quadraticCurveTo(0.068, 0.094, 0, 0.098);
      archSliceInner.quadraticCurveTo(-0.068, 0.094, -0.072, 0.042);
      archSliceInner.closePath();
      const sliceCrumbGeo = tracker.geo(new THREE.ExtrudeGeometry(archSliceInner, { depth: 0.028, bevelEnabled: false, curveSegments: 16 }));
      sliceCrumbGeo.rotateY(Math.PI * 0.5);
      sliceCrumbGeo.translate(-0.014, 0, 0);
      // 归一化面包切片截面 UV，确保 256×256 多孔麦香面包芯清晰展现
      const scPos = sliceCrumbGeo.attributes.position;
      const scUv = sliceCrumbGeo.attributes.uv;
      if (scPos && scUv) {
        for (let i = 0; i < scPos.count; i++) {
          const pz = scPos.getZ(i);
          const py = scPos.getY(i);
          scUv.setXY(
            i,
            THREE.MathUtils.clamp((pz + 0.074) / 0.148, 0, 1),
            THREE.MathUtils.clamp((py - 0.006) / 0.096, 0, 1)
          );
        }
        scUv.needsUpdate = true;
      }
      [0.145, 0.205].forEach((sx, si) => {
        const slGrp = new THREE.Group();
        slGrp.position.set(sx, 0.026, 0.01 + si * 0.016);
        slGrp.rotation.z = -0.22 - si * 0.14;
        slGrp.add(new THREE.Mesh(sliceCrustGeo, ryeCrustMat), new THREE.Mesh(sliceCrumbGeo, ryeCrumbMat));
        breadBoard.add(slGrp);
      });
      // 餐刀（锻钢刃 + 胡桃木柄 + 黄铜铆钉）
      const knifeGrp = new THREE.Group();
      knifeGrp.position.set(0.04, 0.032, 0.115);
      knifeGrp.rotation.y = 0.22;
      const knifeBlade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.145, 0.006, 0.024)), forgedAxeSteelMat);
      knifeBlade.position.x = -0.035;
      const knifeHandle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.088, 0.014, 0.022)), oakDarkMat);
      knifeHandle.position.x = 0.078;
      const knifeRivet = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.016, 6)), brassMat);
      knifeRivet.position.set(0.068, 0, 0);
      knifeGrp.add(knifeBlade, knifeHandle, knifeRivet);
      breadBoard.add(knifeGrp);

      // 双柄麦酒大杯 + 橡木弯柄麦酒杯 + 黄铜碟烛台
      const mugTwin = buildGuildTankard({ pewter: true, twinHandle: true, foam: true });
      mugTwin.position.set(-0.98, surfY, -0.14);
      mugTwin.rotation.y = 0.42;
      const mugWood = buildGuildTankard({ pewter: false, twinHandle: false, foam: true });
      mugWood.position.set(0.92, surfY, -0.10);
      mugWood.rotation.y = -0.68;
      const candle1 = buildBrassSaucerCandle(1, false);
      candle1.position.set(-0.04, surfY, -0.22);
      tg.add(stewBowl, breadBoard, mugTwin, mugWood, candle1);
    } else {
      // 【桌 3 · 前景右中桌】：摊开精装委托账簿 + 高脚黄铜烛台 + 敞口绒底木骰盒与象牙骨骰 + 弯柄锡杯
      const openBook = new THREE.Group();
      openBook.position.set(-0.46, surfY, 0.08);
      openBook.rotation.y = 0.16;
      const bookCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.022, 0.44)), oakDarkMat);
      bookCover.position.y = 0.011;
      const pageBlockL = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.30, 0.038, 0.40)),
        tracker.mat(new THREE.MeshStandardMaterial({ map: ledgerTex, roughness: 0.80 }))
      );
      pageBlockL.position.set(-0.155, 0.038, 0);
      pageBlockL.rotation.z = -0.05;
      const pageBlockR = pageBlockL.clone();
      pageBlockR.position.x = 0.155;
      pageBlockR.rotation.z = 0.05;
      const ribbonMark = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 0.008, 0.26)), crimsonClothMat);
      ribbonMark.position.set(0.04, 0.060, 0.14);
      ribbonMark.rotation.y = 0.25;
      openBook.add(bookCover, pageBlockL, pageBlockR, ribbonMark);

      const tInk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.044, 0.075, 10)), ironMat);
      tInk.position.set(-0.02, surfY + 0.038, -0.18);
      const tInkLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.006, 6, 12)), brassMat);
      tInkLip.rotation.x = Math.PI * 0.5;
      tInkLip.position.set(-0.02, surfY + 0.075, -0.18);
      const tQuill = buildArtisanQuill(0.92);
      tQuill.position.set(-0.018, surfY + 0.056, -0.18);
      tQuill.rotation.set(0.08, 0.25, -0.34);
      tg.add(tInkLip);

      // 高脚精雕黄铜烛台
      const candle2 = buildBrassSaucerCandle(2, true);
      candle2.position.set(0.18, surfY, -0.18);

      // 敞口雕花胡桃木骰盒（墨绿毡垫 + 3 枚象牙六面骨骰 + 整齐黄铜币叠，绝无黑八台球！）
      const diceBox = new THREE.Group();
      diceBox.position.set(0.58, surfY, 0.14);
      diceBox.rotation.y = -0.28;
      const dbBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.024, 0.24)), oakDarkMat);
      dbBase.position.y = 0.012;
      const dbFelt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.008, 0.18)), feltGreenMat);
      dbFelt.position.y = 0.026;
      const wallF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.068, 0.026)), oakMidMat);
      wallF.position.set(0, 0.036, 0.107);
      const wallB = wallF.clone(); wallB.position.z = -0.107;
      const wallL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.068, 0.20)), oakMidMat);
      wallL.position.set(-0.157, 0.036, 0);
      const wallR = wallL.clone(); wallR.position.x = 0.157;
      const clasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.028, 0.016)), brassMat);
      clasp.position.set(0, 0.045, 0.125);
      diceBox.add(dbBase, dbFelt, wallF, wallB, wallL, wallR, clasp);
      // 3 枚象牙骨骰（带点数凹点）
      [[-0.06, 0.02, 0.3], [0.05, -0.02, 1.1], [0.01, 0.05, -0.5]].forEach(([dx, dz, rot]) => {
        const die = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, 0.044, 0.044)), ivoryMat);
        die.position.set(dx, 0.052, dz);
        die.rotation.y = rot;
        const pip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.007, 6, 6)), ironMat);
        pip.position.set(dx, 0.075, dz);
        diceBox.add(die, pip);
      });
      // 骰盒旁整齐黄铜银币叠
      [0, 1, 2, 3].forEach((ci) => {
        const coin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.007, 10)), ci < 2 ? brassMat : steelMat);
        coin.position.set(0.24 + (ci % 2) * 0.004, 0.005 + ci * 0.008, -0.04);
        diceBox.add(coin);
      });

      const mugPewter = buildGuildTankard({ pewter: true, twinHandle: false, foam: false });
      mugPewter.position.set(-1.02, surfY, -0.14);
      mugPewter.rotation.y = 0.35;
      tg.add(openBook, tInk, tQuill, candle2, diceBox, mugPewter);
    }

    root.add(tg);
  });

  // 统一系列公会天花吊灯：「锻铁轮毂 + 暖金雕花卷纹 + 车床锻铁黄铜垂饰尖」（与 props.js 中央主吊灯 100% 统一，彻底告别哑灰八面体！）
  const sideFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, -0.38),
    new THREE.Vector2(0.014, -0.31),
    new THREE.Vector2(0.011, -0.26),
    new THREE.Vector2(0.048, -0.18),
    new THREE.Vector2(0.064, -0.11),
    new THREE.Vector2(0.038, -0.05),
    new THREE.Vector2(0.058, 0.0),
    new THREE.Vector2(0.002, 0.02),
  ], 14));
  const sideDropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, -0.072),
    new THREE.Vector2(0.011, -0.052),
    new THREE.Vector2(0.022, -0.022),
    new THREE.Vector2(0.013, 0.016),
    new THREE.Vector2(0.001, 0.028),
  ], 10));
  function createGuildSideChandelier({ radius = 1.18, candles = 8, withLight = true } = {}) {
    const cg = new THREE.Group();
    const R = radius;
    // 锻铁主轴与精雕车床锻铁/黄铜垂饰尖
    const hub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.125, 0.42, 12)), ironMat);
    hub.position.y = 0.06;
    const hubRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.135, 0.022, 8, 16)), brassMat);
    hubRing.rotation.x = Math.PI * 0.5;
    hubRing.position.y = 0.02;
    const centerFinial = new THREE.Mesh(sideFinialGeo, ironMat);
    centerFinial.position.y = -0.15;
    const fCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.064, 0.010, 6, 14)), brassMat);
    fCollar.rotation.x = Math.PI * 0.5;
    fCollar.position.y = -0.26;
    const fTipBead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.019, 8, 8)), brassMat);
    fTipBead.position.y = -0.535;
    cg.add(hub, hubRing, centerFinial, fCollar, fTipBead);

    // 锻铁大轮毂 + 双道暖金雕花边线
    const wheel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(R, 0.048, 10, 32)), ironMat);
    wheel.rotation.x = Math.PI * 0.5;
    const goldTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(R + 0.036, 0.014, 6, 32)), brassMat);
    goldTop.rotation.x = Math.PI * 0.5; goldTop.position.y = 0.034;
    const goldBot = goldTop.clone(); goldBot.position.y = -0.034;
    cg.add(wheel, goldTop, goldBot);

    // 放射锻铁辐条、暖金雕花卷纹与斜吊拉索
    const spokeCount = 4;
    for (let s = 0; s < spokeCount; s++) {
      const a = (s / spokeCount) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const sp = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, R, 6)), ironMat);
      sp.rotation.z = Math.PI * 0.5;
      sp.rotation.y = -a;
      sp.position.set(ca * R * 0.5, 0, sa * R * 0.5);
      const scrollCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.14, 0.08, sa * 0.14),
        new THREE.Vector3(ca * R * 0.45, 0.22, sa * R * 0.45),
        new THREE.Vector3(ca * R * 0.85, 0.05, sa * R * 0.85),
      ]);
      const scroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 10, 0.013, 6, false)), brassMat);
      const guyCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.06, 0.88, sa * 0.06),
        new THREE.Vector3(ca * R * 0.96, 0.04, sa * R * 0.96),
      ]);
      const guy = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(guyCurve, 4, 0.011, 5, false)), ironMat);
      cg.add(sp, scroll, guy);
    }

    // 暖金烛盘 + 白蜡烛 + 烛火锚点 + 烛盘下方黄铜车床垂珠
    const flameMeshes = [];
    const saucerGeo = tracker.geo(new THREE.CylinderGeometry(0.085, 0.052, 0.028, 10));
    const stickGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.22, 8));
    const flGeo = tracker.geo(new THREE.ConeGeometry(0.028, 0.10, 6));
    const flMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe49c }));
    for (let i = 0; i < candles; i++) {
      const a = (i / candles) * Math.PI * 2;
      const cx = Math.cos(a) * R, cz = Math.sin(a) * R;
      const saucer = new THREE.Mesh(saucerGeo, brassMat);
      saucer.position.set(cx, 0.052, cz);
      const stick = new THREE.Mesh(stickGeo, ivoryMat);
      stick.position.set(cx, 0.175, cz);
      const fl = new THREE.Mesh(flGeo, flMat);
      fl.position.set(cx, 0.335, cz);
      const drop = new THREE.Mesh(sideDropGeo, brassMat);
      drop.position.set(cx, -0.075, cz);
      cg.add(saucer, stick, fl, drop);
      flameMeshes.push(fl);
    }

    let ptLight = null;
    if (withLight) {
      ptLight = new THREE.PointLight(0xffcf78, 2.75, 17, 1.6);
      ptLight.position.y = -0.35;
      cg.add(ptLight);
    }

    let boost = 1.0;
    return {
      group: cg,
      setBoost(v) { boost = v; },
      update(elapsed) {
        const t = elapsed || 0;
        const s = 0.93 + 0.07 * Math.sin(t * 8.2);
        for (let i = 0; i < flameMeshes.length; i++) {
          flameMeshes[i].scale.set(0.94 + 0.08 * Math.cos(t * 10.6 + i), (0.88 + 0.20 * Math.sin(t * 9.2 + i * 1.4)) * boost, 1);
        }
        cg.rotation.y = Math.sin(t * 0.32) * 0.035;
        if (ptLight) ptLight.intensity = 2.65 * s * boost;
      },
    };
  }

  const chandeliers = [
    createGuildSideChandelier({ radius: 1.18, candles: 8, withLight: true }),
    createGuildSideChandelier({ radius: 1.18, candles: 8, withLight: true }),
  ];
  // 精准落位于 y = 5.45 / 5.32（顶焰 <= 5.79m，彻底避开 1080p 顶边裁切与右上角 HUD 按钮压字！）
  chandeliers[0].group.position.set(-5.15, 5.45, -0.65);
  chandeliers[1].group.position.set(4.55, 5.32, -0.65);
  chandeliers.forEach((ch) => {
    const chainBottomY = ch.group.position.y + 0.88;
    const chainTopY = 12.18;
    const chainH = chainTopY - chainBottomY;
    const suspChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, chainH, 6)), ironMat);
    suspChain.position.set(ch.group.position.x, chainBottomY + chainH * 0.5, ch.group.position.z);
    const ceilingRose = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.20, 0.14, 0.12, 10)), brassMat);
    ceilingRose.position.set(ch.group.position.x, chainTopY, ch.group.position.z);
    archGroup.add(suspChain, ceilingRose);
    root.add(ch.group);
  });

  // ===========================================================================
  // PASS 2 · 再精细化（Artisan Props & Storytelling Micro-Details）
  // ===========================================================================
  const propsGroup = new THREE.Group();
  root.add(propsGroup);

  // 2.1 玛莎前台后方嵌入式分类档案书架（宽精收 W=2.36 严密嵌入新哥特拱门内宽 2.46 零缝隙零卡柱，高 3.00m 齐平起拱线以下！）
  const archiveShelf = new THREE.Group();
  archiveShelf.position.set(4.8, 0, -5.80);
  {
    const W = 2.36, H = 3.00, D = 0.44;
    const backBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(W - 0.04, H - 0.04, 0.04)), oakPanelInsetMat);
    backBoard.position.set(0, H * 0.5, -D * 0.5 + 0.02);
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(W + 0.06, 0.18, D + 0.04)), oakDarkMat);
    plinth.position.set(0, 0.09, 0.01);
    const topShelfCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(W + 0.06, 0.10, D + 0.06)), oakDarkMat);
    topShelfCap.position.set(0, H + 0.02, 0.02);
    archiveShelf.add(backBoard, plinth, topShelfCap);
    [-1, 1].forEach((sd) => {
      const stile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, H, D)), oakDarkMat);
      stile.position.set(sd * (W * 0.5 - 0.05), H * 0.5, 0);
      archiveShelf.add(stile);
    });
    const shelfCount = 4;
    const innerW = W - 0.22;
    const bayH = (H - 0.24) / shelfCount;
    // 低饱和复古做旧皮革书脊色板（绝无高饱和塑料艳色！）
    const mutedSpinePalette = [
      0x5d3d29, 0x6a3538, 0x334459, 0x3f4e3e, 0x7c6546,
      0x4e3b2e, 0x8d7c63, 0x454a52, 0x654c37, 0x543c44,
    ];
    const spineMats = mutedSpinePalette.map((hex) => tracker.mat(new THREE.MeshStandardMaterial({
      color: hex,
      roughness: 0.78,
      metalness: 0.04,
    })));
    const scrollParchMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdfd1b4, roughness: 0.86 }));
    let bSeed = 4127;
    const nextB = () => { bSeed = (bSeed * 16807) % 2147483647; return (bSeed - 1) / 2147483646; };

    for (let s = 0; s < shelfCount; s++) {
      const sy = 0.18 + s * bayH;
      if (s > 0) {
        const plank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(innerW + 0.02, 0.036, D - 0.04)), oakMidMat);
        plank.position.set(0, sy, 0);
        archiveShelf.add(plank);
      }
      const floorY = sy + (s === 0 ? 0.0 : 0.018);
      const maxH = bayH - 0.07;
      let cx = -innerW * 0.5 + 0.04;
      const endX = innerW * 0.5 - 0.04;
      let didAccent = false;

      while (cx < endX - 0.08) {
        // 每层安插一处手工细节区：扎带羊皮卷轴束 / 斜靠厚典籍 / 叠放旧册
        if (!didAccent && cx > -0.45 + s * 0.26 && cx < endX - 0.36) {
          didAccent = true;
          if (s % 2 === 0) {
            // 扎带羊皮卷轴束（6 卷错落堆叠）
            const scBaseX = cx + 0.14;
            [[0, 0.028], [0.062, 0.028], [0.124, 0.028], [0.031, 0.080], [0.093, 0.080], [0.062, 0.132]].forEach(([ox, oy], ri) => {
              const sc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.027, 0.027, 0.32, 8)), scrollParchMat);
              sc.rotation.x = Math.PI * 0.5;
              sc.position.set(scBaseX + ox, floorY + oy, 0.02 + (ri % 2) * 0.015);
              const tie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.029, 0.005, 5, 10)), ri % 2 === 0 ? crimsonClothMat : brassMat);
              tie.position.set(scBaseX + ox, floorY + oy, 0.11);
              archiveShelf.add(sc, tie);
            });
            cx += 0.34;
            continue;
          } else {
            // 2 本自然斜靠典籍 + 矮黄铜书档
            const lh = maxH * 0.78;
            const lw = 0.046;
            const lBook = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(lw, lh, 0.28)), spineMats[(s * 3 + 1) % spineMats.length]);
            lBook.position.set(cx + 0.11, floorY + lh * 0.46, 0.03);
            lBook.rotation.z = -0.30;
            const lBook2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, lh * 0.88, 0.26)), spineMats[(s * 3 + 4) % spineMats.length]);
            lBook2.position.set(cx + 0.18, floorY + lh * 0.42, 0.03);
            lBook2.rotation.z = -0.34;
            archiveShelf.add(lBook, lBook2);
            cx += 0.30;
            continue;
          }
        }
        const bw = 0.038 + nextB() * 0.028;
        if (cx + bw > endX) break;
        const bh = maxH * (0.64 + nextB() * 0.24);
        const bd = 0.24 + nextB() * 0.07;
        const mat = spineMats[Math.floor(nextB() * spineMats.length)];
        const bk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw * 0.92, bh, bd)), mat);
        bk.position.set(cx + bw * 0.5, floorY + bh * 0.5, D * 0.5 - bd * 0.5 - 0.04 - nextB() * 0.03);
        archiveShelf.add(bk);
        if (nextB() < 0.55) {
          const rib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw * 0.84, 0.012, 0.008)), brassMat);
          rib.position.set(bk.position.x, floorY + bh * 0.78, bk.position.z + bd * 0.5 + 0.002);
          archiveShelf.add(rib);
        }
        cx += bw + 0.006;
      }
    }
  }
  propsGroup.add(archiveShelf);

  // 冒险者等级勋牌（1024×512 3A 金属压印工艺 + 压印凹凸贴图，居中移至 [6.8, 10.4] 无柱净空开间 x=8.60，左右净空各 0.42m！）
  function drawRankPlaque(c, w, h, isBump) {
    if (isBump) {
      c.fillStyle = '#404040';
      c.fillRect(0, 0, w, h);
    } else {
      const bg = c.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0.0, '#362215');
      bg.addColorStop(0.5, '#29190f');
      bg.addColorStop(1.0, '#1e120a');
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      // 细密深胡桃木直纹底板
      for (let y = 0; y < h; y += 5) {
        c.fillStyle = y % 10 === 0 ? 'rgba(255,220,165,0.035)' : 'rgba(0,0,0,0.09)';
        c.fillRect(0, y, w, 2.5);
      }
    }
    // 双层鎏金浮雕外框 + 四角角花
    c.strokeStyle = isBump ? '#c8c8c8' : '#d4a64a';
    c.lineWidth = 14;
    c.strokeRect(16, 16, w - 32, h - 32);
    c.strokeStyle = isBump ? '#9a9a9a' : 'rgba(245,215,138,0.68)';
    c.lineWidth = 3;
    c.strokeRect(34, 34, w - 68, h - 68);
    [[48, 48], [w - 48, 48], [48, h - 48], [w - 48, h - 48]].forEach(([rx, ry]) => {
      c.fillStyle = isBump ? '#e0e0e0' : '#e6bf68';
      c.beginPath(); c.arc(rx, ry, 9, 0, Math.PI * 2); c.fill();
    });

    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold 52px "Noto Serif SC", "Microsoft YaHei", Georgia, serif';
    if (!isBump) {
      c.fillStyle = 'rgba(10,5,2,0.72)';
      c.fillText('✦ 冒 险 者 等 级 勋 牌 ✦', w * 0.5 + 3, 95 + 3);
    }
    c.fillStyle = isBump ? '#dcdcdc' : '#f8df9c';
    c.fillText('✦ 冒 险 者 等 级 勋 牌 ✦', w * 0.5, 95);

    const tiers = [
      { label: '铜', sub: 'BRONZE',   cHi: '#e3a15d', cMid: '#ad6529', cLo: '#6b3712', rimHi: '#fcd59f', rimLo: '#5a2b0d', ink: '#3b1c08', hiInk: 'rgba(255,222,175,0.58)' },
      { label: '银', sub: 'SILVER',   cHi: '#edf2f7', cMid: '#9aa7b8', cLo: '#5b6878', rimHi: '#ffffff', rimLo: '#3e4958', ink: '#252e3a', hiInk: 'rgba(255,255,255,0.72)' },
      { label: '金', sub: 'GOLD',     cHi: '#fde073', cMid: '#d5931a', cLo: '#855106', rimHi: '#fff6b8', rimLo: '#5e3703', ink: '#3d2204', hiInk: 'rgba(255,246,195,0.68)' },
      { label: '白金', sub: 'PLATINUM', cHi: '#e2f4ff', cMid: '#7cb8e8', cLo: '#3267a6', rimHi: '#ffffff', rimLo: '#1e3f6e', ink: '#142c4c', hiInk: 'rgba(232,248,255,0.76)' },
    ];
    tiers.forEach((t, i) => {
      const cx = 166 + i * 230;
      const cy = 282;

      function traceShield(scale = 1.0, ox = 0, oy = 0) {
        c.beginPath();
        c.moveTo(cx + ox, cy - 92 * scale + oy);
        c.lineTo(cx + 76 * scale + ox, cy - 52 * scale + oy);
        c.lineTo(cx + 64 * scale + ox, cy + 56 * scale + oy);
        c.lineTo(cx + ox, cy + 100 * scale + oy);
        c.lineTo(cx - 64 * scale + ox, cy + 56 * scale + oy);
        c.lineTo(cx - 76 * scale + ox, cy - 52 * scale + oy);
        c.closePath();
      }

      // 木槽深嵌底影
      if (!isBump) {
        traceShield(1.06, 4, 7);
        c.fillStyle = 'rgba(8,4,2,0.62)';
        c.fill();
      }

      // 金属外倒角斜坡底盾
      traceShield(1.0, 0, 0);
      if (isBump) {
        c.fillStyle = '#d4d4d4';
      } else {
        const outerG = c.createLinearGradient(cx - 76, cy - 92, cx + 76, cy + 100);
        outerG.addColorStop(0.0, t.rimHi);
        outerG.addColorStop(0.45, t.cMid);
        outerG.addColorStop(1.0, t.rimLo);
        c.fillStyle = outerG;
      }
      c.fill();

      // 内凹拉丝压印盾心
      traceShield(0.84, 0, 0);
      if (isBump) {
        c.fillStyle = '#9c9c9c';
      } else {
        const innerG = c.createLinearGradient(cx - 60, cy - 76, cx + 62, cy + 84);
        innerG.addColorStop(0.0, t.cHi);
        innerG.addColorStop(0.42, t.cMid);
        innerG.addColorStop(0.78, t.cLo);
        innerG.addColorStop(1.0, t.cMid);
        c.fillStyle = innerG;
      }
      c.fill();

      if (!isBump) {
        // 斜向各向异性金属拉丝镜面高光带
        c.save();
        traceShield(0.84, 0, 0);
        c.clip();
        const sheen = c.createLinearGradient(cx - 80, cy - 90, cx + 80, cy + 90);
        sheen.addColorStop(0.0, 'rgba(255,255,255,0)');
        sheen.addColorStop(0.32, 'rgba(255,255,255,0.28)');
        sheen.addColorStop(0.46, 'rgba(255,255,255,0.04)');
        sheen.addColorStop(0.72, 'rgba(255,255,255,0.16)');
        sheen.addColorStop(1.0, 'rgba(0,0,0,0.12)');
        c.fillStyle = sheen;
        c.fillRect(cx - 84, cy - 98, 168, 206);
        for (let ly = cy - 90; ly < cy + 96; ly += 4) {
          c.fillStyle = ly % 8 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
          c.fillRect(cx - 80, ly, 160, 1.5);
        }
        // 盾心剑星压印暗纹
        c.strokeStyle = 'rgba(255,255,255,0.18)';
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(cx, cy - 66); c.lineTo(cx, cy + 68);
        c.moveTo(cx - 42, cy); c.lineTo(cx + 42, cy);
        c.stroke();
        c.restore();
      }

      // 盾心内折脊亮线与暗线
      traceShield(0.84, 0, 0);
      c.strokeStyle = isBump ? '#e6e6e6' : t.rimHi;
      c.lineWidth = 2.8;
      c.stroke();

      // 立体金属压印中文等级字（上亮倒角边 + 下暗槽凹印，绝非死黑贴字！）
      c.font = `bold ${t.label.length > 1 ? 40 : 50}px "Noto Serif SC", "Microsoft YaHei", sans-serif`;
      if (isBump) {
        c.fillStyle = '#303030';
        c.fillText(t.label, cx, cy + 5);
      } else {
        c.fillStyle = t.hiInk;
        c.fillText(t.label, cx + 1.5, cy + 6.5);
        c.fillStyle = t.ink;
        c.fillText(t.label, cx, cy + 4);
      }

      // 下方暗铜烫金名牌槽
      c.fillStyle = isBump ? '#787878' : '#26170e';
      c.fillRect(cx - 72, cy + 116, 144, 34);
      c.strokeStyle = isBump ? '#b8b8b8' : '#c99b44';
      c.lineWidth = 2.5;
      c.strokeRect(cx - 72, cy + 116, 144, 34);
      c.fillStyle = isBump ? '#d4d4d4' : '#f1d698';
      c.font = 'bold 20px Georgia, serif';
      c.fillText(t.sub, cx, cy + 134);
    });
  }
  const rankPlaqueTex = makeCanvasTex(1024, 512, (c, w, h) => drawRankPlaque(c, w, h, false));
  const rankPlaqueBumpTex = makeCanvasTex(1024, 512, (c, w, h) => drawRankPlaque(c, w, h, true));
  const rankPlaqueGroup = new THREE.Group();
  rankPlaqueGroup.position.set(8.60, 3.68, -5.80);
  const rankBackFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.28, 1.20, 0.08)), oakDarkMat);
  const rankBrassBorder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.20, 1.12, 0.095)), brassMat);
  const rankPlaque = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(2.12, 1.04, 0.11)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: rankPlaqueTex,
      bumpMap: rankPlaqueBumpTex,
      bumpScale: 0.016,
      roughness: 0.34,
      metalness: 0.42,
    }))
  );
  rankPlaqueGroup.add(rankBackFrame, rankBrassBorder, rankPlaque);
  propsGroup.add(rankPlaqueGroup);

  // 2.2 无窗墙垛正中垂悬 GPT 刺绣天鹅绒官方挂旗（完整压入 1080p 视口顶边 y<=7.42 零裁顶；方形主徽旗 foldDepth=0.012 防折皱；紧凑横杆 width+0.14！）
  const highBannerSpecs = [
    { x: -16.35, y: 7.42, key: 'banner_chenglan_town',   w: 0.74, h: 1.42, foldDepth: 0.044, phase: 0.0 },
    { x: -9.15,  y: 7.36, key: 'crest_adventurer_guild', w: 0.94, h: 0.98, foldDepth: 0.012, phase: 1.3 },
    { x: 2.80,   y: 7.42, key: 'banner_chenglan_town',   w: 0.72, h: 1.38, foldDepth: 0.042, phase: 2.6 },
    { x: 12.90,  y: 7.36, key: 'crest_adventurer_guild', w: 0.94, h: 0.98, foldDepth: 0.012, phase: 3.9 },
    { x: 16.35,  y: 7.42, key: 'banner_chenglan_town',   w: 0.74, h: 1.42, foldDepth: 0.044, phase: 5.2 },
  ];
  const banners = [];
  const bannerDraftEnv = { windStrength: 0.22 };
  const wallPlateGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.22, 0.04));
  const wallArmGeo = tracker.geo(new THREE.BoxGeometry(0.042, 0.042, 0.42));
  const highFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.020),
    new THREE.Vector2(0.022, 0.048),
    new THREE.Vector2(0.030, 0.068),
    new THREE.Vector2(0.009, 0.106),
    new THREE.Vector2(0.002, 0.120),
  ], 10));
  const highRingGeo = tracker.geo(new THREE.TorusGeometry(0.028, 0.006, 6, 10));
  highRingGeo.rotateY(Math.PI * 0.5);

  highBannerSpecs.forEach((bs) => {
    const isSquare = bs.key === 'crest_adventurer_guild';
    const bg = new THREE.Group();
    bg.position.set(bs.x, bs.y, -5.56);
    // 贴墙锻铁前伸双挂臂支架（从后墙 z=-5.98 稳固前伸 0.42m 至横杆高度 y=+0.032）
    const armHalf = bs.w * 0.42;
    [-armHalf, armHalf].forEach((ox) => {
      const wallPlate = new THREE.Mesh(wallPlateGeo, ironMat);
      wallPlate.position.set(ox, 0.032, -0.40);
      const wallArm = new THREE.Mesh(wallArmGeo, ironMat);
      wallArm.position.set(ox, 0.032, -0.20);
      bg.add(wallPlate, wallArm);
    });
    // 紧凑香槟金横杆（width + 0.14）与精致挂环/枪头
    const rodLen = bs.w + 0.14;
    const rodMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, rodLen, 10)), brassMat);
    rodMesh.rotation.z = Math.PI * 0.5;
    rodMesh.position.y = 0.032;
    bg.add(rodMesh);
    [-1, 1].forEach((side) => {
      const fin = new THREE.Mesh(highFinialGeo, brassMat);
      fin.rotation.z = -side * Math.PI * 0.5;
      fin.position.set(side * (rodLen * 0.5), 0.032, 0);
      bg.add(fin);
    });
    const rCnt = Math.max(4, Math.min(8, Math.round(bs.w * 4.5)));
    for (let r = 0; r < rCnt; r++) {
      const ring = new THREE.Mesh(highRingGeo, brassMat);
      ring.position.set(((r + 0.5) / rCnt - 0.5) * bs.w * 0.90, 0.026, 0);
      bg.add(ring);
    }

    const bannerMesh = H.createHeraldicBannerMesh(tracker, {
      textureKey: bs.key,
      width: bs.w,
      height: bs.h,
      hemStyle: 'straight',
      pleats: isSquare ? 2 : 3,
      foldDepth: bs.foldDepth,
      withRod: false,
      withFringe: true,
      withBrackets: false,
      goldColor: 0xd9ad52,
      anchor: 'top',
    });
    bg.add(bannerMesh);
    propsGroup.add(bg);
    banners.push({ group: bg, mesh: bannerMesh, phase: bs.phase, isSquare });
  });

  // 2.3 旧披风衣帽架（正门旁）+ 冒险者整备武器架（北林后门旁）
  const coatRack = new THREE.Group();
  coatRack.position.set(-14.6, 0, -3.55);
  const rackPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.06, 2.05, 8)), oakDarkMat);
  rackPole.position.y = 1.02;
  const rackBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.34, 0.14, 8)), oakDarkMat);
  rackBase.position.y = 0.07;
  const cloakMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.92 }));
  const cloak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.32, 1.25, 10)), cloakMat);
  cloak.position.set(0.12, 1.25, 0.06);
  const rangerHat = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24, 0.22, 10)), oakMidMat);
  rangerHat.position.set(-0.08, 2.08, 0);
  coatRack.add(rackPole, rackBase, cloak, rangerHat);
  propsGroup.add(coatRack);

  // 北林整备武器架（柳叶钢矛、澄岚铁箍圆盾、倒角双刃精钢长剑）
  const armoryRack = new THREE.Group();
  armoryRack.position.set(14.85, 0, -3.55);
  armoryRack.rotation.y = -0.35;
  const rFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 1.95, 0.45)), oakDarkMat);
  rFrameL.position.set(-0.95, 0.975, 0);
  const rFrameR = rFrameL.clone(); rFrameR.position.x = 0.95;
  const rBar1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.0, 0.1, 0.14)), oakMidMat);
  rBar1.position.set(0, 1.45, 0);
  const rBar2 = rBar1.clone(); rBar2.position.y = 0.55;
  armoryRack.add(rFrameL, rFrameR, rBar1, rBar2);
  for (let i = 0; i < 3; i++) {
    const sx = -0.68 + i * 0.28;
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 2.28, 8)), oakWarmMat);
    shaft.position.set(sx, 1.14, 0.06);
    const ferrule = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.022, 0.12, 8)), brassMat);
    ferrule.position.set(sx, 2.24, 0.06);
    const tip = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.062, 0)), steelMat);
    tip.scale.set(0.75, 2.6, 0.35);
    tip.position.set(sx, 2.44, 0.06);
    armoryRack.add(shaft, ferrule, tip);
  }
  // 武器架精钢长剑（渐细双刃 + 血槽 + 弧形护手）
  const armSw = new THREE.Group();
  armSw.position.set(0.14, 1.08, 0.08);
  armSw.rotation.z = -0.06;
  const swShape = new THREE.Shape();
  swShape.moveTo(-0.028, 0); swShape.lineTo(0.028, 0);
  swShape.lineTo(0.020, 0.82); swShape.lineTo(0, 0.98); swShape.lineTo(-0.020, 0.82);
  swShape.closePath();
  const armSwBlade = new THREE.Mesh(tracker.geo(new THREE.ExtrudeGeometry(swShape, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 1 })), steelMat);
  armSwBlade.position.set(0, -0.45, -0.004);
  const armSwGuard = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.015, 6, 12, Math.PI * 0.72)), brassMat);
  armSwGuard.position.set(0, -0.35, 0);
  armSwGuard.rotation.z = -Math.PI * 0.86;
  const armSwGrip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.019, 0.22, 8)), oakDarkMat);
  armSwGrip.position.y = -0.58;
  const armSwPom = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.032, 0)), brassMat);
  armSwPom.position.y = -0.71;
  armSw.add(armSwBlade, armSwGuard, armSwGrip, armSwPom);
  armoryRack.add(armSw);

  const roundShield = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 20)), royalCrestBlueMat);
  roundShield.rotation.x = Math.PI * 0.5 - 0.18;
  roundShield.position.set(0.56, 0.72, 0.22);
  const shieldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42, 0.025, 8, 24)), ironMat);
  shieldRim.rotation.x = -0.18;
  shieldRim.position.set(0.56, 0.72, 0.22);
  const shieldBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.10, 12, 8)), brassMat);
  shieldBoss.scale.set(1, 1, 0.55);
  shieldBoss.position.set(0.56, 0.73, 0.25);
  armoryRack.add(roundShield, shieldRim, shieldBoss);
  propsGroup.add(armoryRack);

  // 补给木箱与麻袋堆（左右边角丰富叙事层次）
  const burlapMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb79b73, roughness: 0.94 }));
  const supplySpots = [
    { x: -13.2, z: -4.85, s: 1.0 },
    { x: 16.05, z: -4.75, s: 0.88 },
    { x: 14.3, z: 3.45, s: 0.85 },
    { x: -13.6, z: 3.65, s: 0.9 },
  ];
  supplySpots.forEach((sp, idx) => {
    const cg = new THREE.Group();
    cg.position.set(sp.x, 0, sp.z);
    cg.scale.setScalar(sp.s);
    const crate1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.76, 0.82)), oakMidMat);
    crate1.position.set(0, 0.38, 0);
    crate1.rotation.y = idx * 0.25;
    const sack1 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.36, 10, 8)), burlapMat);
    sack1.scale.set(1.15, 0.85, 0.95);
    sack1.position.set(0.68, 0.3, 0.16);
    const sack2 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.32, 10, 8)), burlapMat);
    sack2.scale.set(1.05, 0.8, 0.92);
    sack2.position.set(0.18, 0.98, -0.06);
    cg.add(crate1, sack1, sack2);
    propsGroup.add(cg);
  });

  // 2.4 InstancedMesh 高密度微细节（木梁铁铆钉 / 壁炉旁柴火堆 / 补给箱贴合铁包角；彻底清除 150 块杂乱地面创可贴碎屑！）
  const dummy = new THREE.Object3D();

  // (a) 木梁铁铆钉 (112 枚)
  const rivetGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.05, 6));
  const rivetInst = new THREE.InstancedMesh(rivetGeo, ironMat, trussXs.length * 16);
  let rIdx = 0;
  trussXs.forEach((tx) => {
    for (let j = 0; j < 16; j++) {
      const y = 1.2 + (j % 8) * 1.1;
      const side = j < 8 ? -0.24 : 0.24;
      dummy.position.set(tx + side, y, -5.42);
      dummy.rotation.set(Math.PI * 0.5, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      rivetInst.setMatrixAt(rIdx++, dummy.matrix);
    }
  });
  rivetInst.instanceMatrix.needsUpdate = true;
  propsGroup.add(rivetInst);

  // (b) 壁炉旁整齐堆放柴火 (36 根)
  const logGeo = tracker.geo(new THREE.CylinderGeometry(0.065, 0.072, 0.68, 7));
  const logMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5b3b24, roughness: 0.9 }));
  const logInst = new THREE.InstancedMesh(logGeo, logMat, 36);
  let lIdx = 0;
  for (let row = 0; row < 4; row++) {
    const cols = 9 - row;
    for (let col = 0; col < cols && lIdx < 36; col++) {
      dummy.position.set(-8.65 + col * 0.145 + row * 0.07, 0.08 + row * 0.125, -5.18 + ((lIdx % 3) - 1) * 0.025);
      dummy.rotation.set(Math.PI * 0.5, 0, ((lIdx % 5) - 2) * 0.03);
      dummy.scale.setScalar(0.95 + (lIdx % 3) * 0.05);
      dummy.updateMatrix();
      logInst.setMatrixAt(lIdx++, dummy.matrix);
    }
  }
  logInst.count = lIdx;
  logInst.instanceMatrix.needsUpdate = true;
  propsGroup.add(logInst);

  // (c) 补给箱精致贴合铁包角 (16 处)
  const cornerGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.11, 0.11));
  const cornerInst = new THREE.InstancedMesh(cornerGeo, ironMat, 16);
  let cIdx = 0;
  supplySpots.forEach((sp, idx) => {
    const ang = idx * 0.25;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    [[-0.41, -0.38], [0.41, -0.38], [-0.41, 0.38], [0.41, 0.38]].forEach(([ox, oz]) => {
      const rx = (ox * ca + oz * sa) * sp.s;
      const rz = (-ox * sa + oz * ca) * sp.s;
      dummy.position.set(sp.x + rx, 0.72 * sp.s, sp.z + rz);
      dummy.rotation.set(0, ang, 0);
      dummy.scale.setScalar(0.85 * sp.s);
      dummy.updateMatrix();
      cornerInst.setMatrixAt(cIdx++, dummy.matrix);
    });
  });
  cornerInst.count = cIdx;
  cornerInst.instanceMatrix.needsUpdate = true;
  propsGroup.add(cornerInst);

  // ===========================================================================
  // PASS 3 · 高质量化（Cinema Lighting, Volumetric Shaders & Live Atmosphere）
  // ===========================================================================
  // 3.1 暖冷对比补光系统
  const hearthBounceLight = new THREE.PointLight(0xff8e3c, 2.8, 13, 1.6);
  hearthBounceLight.position.set(-6.4, 2.2, -3.4);
  const bountyWarmLight = new THREE.PointLight(0xffd27d, 2.1, 10, 1.5);
  bountyWarmLight.position.set(-2.2, 3.6, -2.9);
  // 收敛魔晶冷光照射半径至 3.4m（贴近冰魔核本身，绝不污染中央红毯与前景暖木地板！）
  const crystalCoolLight = new THREE.PointLight(0x67d6fb, 1.15, 3.4, 2.2);
  crystalCoolLight.position.set(5.28, 1.85, -4.02);
  const mapAccentLight = new THREE.PointLight(0xffcb82, 1.8, 9.5, 1.6);
  mapAccentLight.position.set(12.9, 3.6, -3.8);
  root.add(hearthBounceLight, bountyWarmLight, crystalCoolLight, mapAccentLight);

  // 3.2 自定义 GLSL Shader ①：壁炉暖烟与升腾热流薄幕
  const smokeMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.45 },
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
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        float xWave = sin(vUv.y * 8.0 - uTime * 2.2) * 0.12;
        float cx = abs(vUv.x - 0.5 + xWave);
        float wisp = exp(-cx * cx * 22.0) * smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.35, vUv.y);
        float sparks = pow(max(0.0, sin(vUv.y * 28.0 - uTime * 4.8 + vUv.x * 16.0) * cos(vUv.x * 24.0 + uTime * 2.0)), 8.0);
        vec3 col = mix(vec3(1.0, 0.52, 0.18), vec3(1.0, 0.88, 0.52), sparks);
        float alpha = (wisp * 0.24 + sparks * wisp * 0.9) * uIntensity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const hearthSmoke = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.1, 2.2)), smokeMat);
  hearthSmoke.position.set(-6.4, 1.45, -4.95);
  root.add(hearthSmoke);

  // 3.3 自定义 GLSL Shader ②：玛莎黄铜魔晶鉴定秤·璀璨蓝紫棱晶估值光柱
  const appraisalBeamMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uPower: { value: 0.0 },
      uColorA: { value: new THREE.Color(0x38bdf8) },
      uColorB: { value: new THREE.Color(0xa855f7) },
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
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        float spiral = 0.5 + 0.5 * sin(vUv.x * 25.1327 + vUv.y * 14.0 - uTime * 7.5);
        float vFade = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        vec3 col = mix(uColorA, uColorB, spiral * 0.65 + vUv.y * 0.35);
        float alpha = vFade * (0.38 + 0.62 * spiral) * uPower;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const appraisalBeam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.42, 4.4, 16, 1, true)), appraisalBeamMat);
  appraisalBeam.position.set(5.44, 3.65, -4.02);
  appraisalBeam.visible = false;
  root.add(appraisalBeam);

  // ===========================================================================
  // PASS 4 · 创意化（Signature Innovations & Rich Micro-Interactions）
  // ===========================================================================
  // 4.1 权威传送门绑定（100% 同步 world-map-registry.js 3 个出口）
  const portalOverrides = {
    chenglan_town: { x: -14.8, z: 0.9, spawnX: -12.6, spawnZ: 0.8, color: 0xf59e0b },
    jikan: { x: -14.4, z: -1.6, spawnX: -12.4, spawnZ: -0.9, color: 0x7dd3fc },
    northforest: { x: 14.8, z: 0.3, spawnX: 12.6, spawnZ: 0.3, color: 0x34d399 },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(tracker, root, meta, portalOverrides, SCENE_META.walkBounds);
  spawns.default = [0.4, 0.7];

  // 4.2 创意特效粒子池准备
  // [特效①] 悬赏公告板·24 张发光飞舞羊皮纸片
  const flyingPapers = [];
  const flyPaperGeo = tracker.geo(new THREE.PlaneGeometry(0.26, 0.34));
  for (let i = 0; i < 24; i++) {
    const fMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: i % 3 === 0 ? 0xfef08a : 0xfde68a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const m = new THREE.Mesh(flyPaperGeo, fMat);
    m.visible = false;
    root.add(m);
    flyingPapers.push({ mesh: m, mat: fMat, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, life: 0, maxLife: 2.2 });
  }

  // [特效②] 玛莎魔晶秤·28 颗旋转晶尘棱晶粒子
  const crystalMotes = [];
  const moteGeo = tracker.geo(new THREE.OctahedronGeometry(0.065, 0));
  for (let i = 0; i < 28; i++) {
    const mMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0x7dd3fc : 0xc084fc,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const m = new THREE.Mesh(moteGeo, mMat);
    m.visible = false;
    root.add(m);
    crystalMotes.push({ mesh: m, mat: mMat, angle: (i / 28) * Math.PI * 2, rad: 0.3 + (i % 5) * 0.18, yOff: (i % 7) * 0.22, life: 0 });
  }

  // [特效③] 吧台请客铜钟·3 道金色声波扩散光环 + 24 颗麦酒欢腾金泡
  const bellRings = [];
  for (let i = 0; i < 3; i++) {
    const rMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const ring = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.24, 0.34, 32)), rMat);
    ring.position.set(-8.78, 1.98, -3.75);
    ring.visible = false;
    root.add(ring);
    bellRings.push({ mesh: ring, mat: rMat, delay: i * 0.24, t: -1 });
  }
  const aleBubbles = [];
  const bubGeo = tracker.geo(new THREE.SphereGeometry(0.042, 8, 8));
  for (let i = 0; i < 24; i++) {
    const bMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const m = new THREE.Mesh(bubGeo, bMat);
    m.visible = false;
    root.add(m);
    aleBubbles.push({ mesh: m, mat: bMat, bx: -10.0 + mugPositions[i % mugPositions.length], bz: -3.75, vy: 0, life: 0 });
  }

  // 交互动态状态机
  let bountyCatIdx = -1;
  let appraisalStep = 0;
  let appraisalTimer = 0;
  let scaleTiltVel = 0;
  let scaleTiltAngle = 0;
  let bellSwingAmp = 0;
  let mapPinLitCount = 0;
  let trophyGlowBoost = 0;

  // 地面微交互与传送门光印：默认全部隐藏（零裸露 Debug 细圆圈 & 永久禁用空中硬边悬浮八面体地标！），仅玩家靠近交互半径内柔和淡入地面星环
  const proxMarkers = [];
  const softGlowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  function registerProximityMarker(mk, x, z, radius, isPortal, glowColor) {
    let ringMat = null;
    const hiddenGems = [];
    mk.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.material) return;
      if (obj.material.uniforms && obj.material.uniforms.uOpacity) ringMat = obj.material;
      else if ((obj.geometry && obj.geometry.type === 'OctahedronGeometry') || obj.position.y > 0.3) {
        obj.visible = false;
        obj.scale.setScalar(0.0001);
        hiddenGems.push(obj);
      }
    });
    let softDotMat = null;
    if (softGlowTex) {
      softDotMat = tracker.mat(new THREE.SpriteMaterial({
        map: softGlowTex,
        color: glowColor || 0xfde68a,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const dot = new THREE.Sprite(softDotMat);
      dot.position.set(0, isPortal ? 1.15 : 0.92, 0);
      dot.scale.set(0.38, 0.38, 1);
      mk.group.add(dot);
    }
    if (ringMat) ringMat.uniforms.uOpacity.value = 0;
    mk.group.visible = false;
    proxMarkers.push({ mk, x, z, radius, isPortal, ringMat, hiddenGems, softDotMat });
  }

  // 接管 buildPortalsFromMeta 创建的 3 处传送门光印（同样近距淡入、远距隐藏）
  for (let pi = 0; pi < markers.length; pi++) {
    const pDef = portals[pi];
    if (pDef) registerProximityMarker(markers[pi], pDef.x, pDef.z, pDef.radius || 2.15, true, 0x93d5fd);
  }

  const interMarkerDefs = [
    { x: -2.2, z: -1.8, radius: 2.2, color: 0xfbbf24 },
    { x: 4.8, z: -1.7, radius: 2.2, color: 0x38bdf8 },
    { x: -9.8, z: -1.8, radius: 2.2, color: 0xf59e0b },
    { x: 12.9, z: -1.8, radius: 2.2, color: 0xf87171 },
    { x: -6.4, z: -1.9, radius: 1.9, color: 0xff8c38 },
  ];
  interMarkerDefs.forEach((im) => {
    const mk = H.createFloorMarker(tracker, { color: im.color, radius: 0.68, isPortal: false });
    mk.group.position.set(im.x, 0, im.z);
    root.add(mk.group);
    registerProximityMarker(mk, im.x, im.z, im.radius, false, im.color);
  });

  const BOUNTY_DIALOGS = [
    '【北林清野 · 霜狼讨伐】公告板金光一闪，三张赤红通缉令齐齐翻起！赏金 18 枚银币——“北林霜狼近来成群逼近溪口，擅长冰水魔法者优先录用！”',
    '【寒雾药草采集】翠绿火漆委托单旋舞飘起！赏金 12 枚银币——“澄岚药师铺急需晨露时分采摘的寒雾冰蓝草，保持冰晶霜纹完整额外加赏！”',
    '【护送北境商队】琥珀色长途悬赏卷跃出板面！赏金 25 枚银币——“明日拂晓启程前往雪松驿站，附赠澄岚吧台热麦酒与烤肉饼补给券！”',
  ];

  const APPRAISAL_DIALOGS = [
    '玛莎推了推黄铜眼镜，蓝紫晶光冲天而起：“哟，纯度高达九成的北林冰魔核！这成色可不多见——公会出价 42 枚银币，要现在结算吗，小姑娘？”',
    '天平指针猛地弹向满格！玛莎惊叹一声：“居然带着霜狼首领的寒潮共鸣纹？这颗冰核能直接作法杖核心，算你 68 枚银币外加一枚银级功勋章！”',
    '黄铜秤底座水晶槽齐鸣震颤，玛莎笑着拍板：“了不得，这是极北寒流里才凝得出的极品冰晶核——澄岚公会特批 1 枚金币收购，旅费够你悠闲过冬啦！”',
  ];

  // 5 组深度微交互清单（均位于 walkBounds 可达区间）
  const interactables = [
    {
      id: 'guild_bounty_board',
      label: '翻阅悬赏委托公告板',
      prompt: '按 [E] 翻阅悬赏公告板·接单翻牌',
      x: -2.2,
      z: -1.8,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        bountyCatIdx = (bountyCatIdx + 1) % 3;
        bountyPosters.forEach((p) => {
          if (p.cat === bountyCatIdx) p.flipTimer = 1.65;
        });
        // 爆发 24 张发光羊皮卷纸片漫空旋舞
        flyingPapers.forEach((fp, i) => {
          const ang = (i / flyingPapers.length) * Math.PI * 2 + Math.random() * 0.4;
          fp.mesh.position.set(-2.2 + (Math.random() - 0.5) * 2.8, 1.8 + Math.random() * 1.4, -4.15);
          fp.vx = Math.cos(ang) * (1.2 + Math.random() * 1.8);
          fp.vy = 1.6 + Math.random() * 2.2;
          fp.vz = 1.0 + Math.random() * 1.9;
          fp.rx = (Math.random() - 0.5) * 8;
          fp.ry = (Math.random() - 0.5) * 9;
          fp.life = 1.9 + Math.random() * 0.9;
          fp.maxLife = fp.life;
          fp.mesh.visible = true;
        });
        playSfx('paper');
        triggerAtmospherePulse({ color: 0xfbbf24, intensity: 6.2, x: -2.2, y: 3.4, z: -3.2 });
        notify(BOUNTY_DIALOGS[bountyCatIdx], 4400);
      },
    },
    {
      id: 'martha_appraisal_scale',
      label: '玛莎魔晶战利品鉴定台',
      prompt: '按 [E] 放入北林冰魔核·启动黄铜鉴定秤',
      x: 4.8,
      z: -1.7,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        const msg = APPRAISAL_DIALOGS[appraisalStep % APPRAISAL_DIALOGS.length];
        appraisalStep++;
        appraisalTimer = 3.4;
        scaleTiltVel = -4.2;
        appraisalBeam.visible = true;
        crystalMotes.forEach((cm, i) => {
          cm.life = 2.6 + (i % 5) * 0.2;
          cm.yOff = (i % 8) * 0.14;
          cm.mesh.visible = true;
        });
        playSfx('crystal');
        triggerAtmospherePulse({ color: 0x38bdf8, intensity: 7.2, x: 5.0, y: 2.8, z: -3.6 });
        notify(msg, 4600);
      },
    },
    {
      id: 'tavern_treat_bell',
      label: '敲响吧台请客铜钟',
      prompt: '按 [E] 敲响请客铜钟·请全场喝热麦酒',
      x: -9.8,
      z: -1.8,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        bellSwingAmp = 0.88;
        bellRings.forEach((r) => { r.t = -r.delay; r.mesh.visible = true; });
        aleBubbles.forEach((ab, i) => {
          ab.mesh.position.set(ab.bx + (Math.random() - 0.5) * 0.25, 1.38, ab.bz + (Math.random() - 0.5) * 0.2);
          ab.vy = 0.9 + Math.random() * 1.1;
          ab.life = 1.6 + (i % 5) * 0.22;
          ab.mesh.visible = true;
        });
        fireplace.stoke(1.9);
        playSfx('bell');
        triggerAtmospherePulse({ color: 0xf59e0b, intensity: 5.8, x: -9.2, y: 2.5, z: -3.6 });
        notify('“铛——铛——！”清脆铜钟响彻公会大厅，全场冒险者高举泡沫翻涌的热麦酒齐声欢呼，连壁炉里的松木火苗都欢快地窜高了一截！', 4300);
      },
    },
    {
      id: 'northforest_map_wall',
      label: '北林作战地图墙标记',
      prompt: '按 [E] 在北林地图墙标记魔兽出没点',
      x: 12.9,
      z: -1.8,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        if (mapPinLitCount < mapPins.length) {
          mapPins[mapPinLitCount].active = true;
          mapPins[mapPinLitCount].pulsePhase = 1.0;
          if (mapPinLitCount > 0) mapLinks[mapPinLitCount - 1].active = true;
          const pinName = mapPins[mapPinLitCount].name;
          mapPinLitCount++;
          notify(`在北林作战图上钉下赤红警戒标记【${pinName}】（已标定 ${mapPinLitCount}/${mapPins.length} 处）：斥候回报该带发现霜狼足迹与寒霜魔力残留。`, 4200);
        } else {
          mapPins.forEach((p) => { p.pulsePhase = 1.4; });
          notify('北林 6 处魔兽出没警戒线全部联通闪烁！从霜狼岭到冰熊寒巢的巡逻路线已完整绘出，随时可经右侧后门出击北林！', 4400);
        }
        playSfx('magic');
        triggerAtmospherePulse({ color: 0xf87171, intensity: 5.0, x: 12.9, y: 2.8, z: -4.4 });
      },
    },
    {
      id: 'guild_hearth_trophy',
      label: '添柴暖炉·瞻仰冰角魔兽饰',
      prompt: '按 [E] 添松木柴火·倾听冰角鹿传说',
      x: -6.4,
      z: -1.9,
      radius: 1.9,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fireplace.stoke(2.15);
        trophyGlowBoost = 2.6;
        playSfx('fire');
        triggerAtmospherePulse({ color: 0xff8c38, intensity: 5.4, x: -6.4, y: 2.4, z: -4.5 });
        notify('松木新柴投入粗石壁炉，噼啪火星扶摇而上，映亮上方巨型冰角鹿饰与双斧徽章——那是十年前澄岚老猎团抵御北林兽潮的荣耀见证。', 4200);
      },
    },
  ];

  // ===========================================================================
  // PASS 3/4 实时动画驱动循环 update(dt, elapsed, env)
  // ===========================================================================
  function update(dt, elapsed, env) {
    const d = Math.min(dt, 0.08);

    // 1. 高窗玻璃与丁达尔体积光柱随昼夜/风暴动态响应（严格控曝不炸白，释放窗外高清画幅）
    const winCol = env.duskFactor > 0.45 ? 0xf6ba7a : env.nightFactor > 0.5 ? 0x7dd3fc : 0xf7e3be;
    const shaftOp = 0.04 + env.sunFactor * 0.045 + env.duskFactor * 0.05 + env.nightFactor * 0.03 + env.lightningFlash * 0.12;
    highWindows.forEach(({ paneMat, shaft }) => {
      paneMat.emissive.setHex(winCol);
      paneMat.emissiveIntensity = 0.12 + env.sunFactor * 0.10 + env.duskFactor * 0.10 + env.lightningFlash * 0.45;
      shaft.setState(winCol, shaftOp, elapsed);
    });

    // 2. 壁炉、铸铁锅热气、吊灯、门灯与桌烛摇曳
    fireplace.update(elapsed);
    potSteamMat.uniforms.uTime.value = elapsed;
    smokeMat.uniforms.uTime.value = elapsed;
    smokeMat.uniforms.uIntensity.value = 0.42 + env.nightFactor * 0.25 + trophyGlowBoost * 0.18;
    hearthBounceLight.intensity = 2.4 + Math.sin(elapsed * 11.4) * 0.45 + env.nightFactor * 0.9 + trophyGlowBoost * 0.7;

    chandeliers.forEach((ch, idx) => {
      ch.setBoost(0.95 + env.nightFactor * 0.35 + env.duskFactor * 0.2);
      ch.update(elapsed + idx * 1.4);
      ch.group.rotation.z = Math.sin(elapsed * 0.85 + idx * 2.0) * (0.014 + (env.windStrength || 0.2) * 0.012);
    });
    doorGlowMats.forEach((gm, i) => {
      gm.emissiveIntensity = (1.6 + env.nightFactor * 0.9 + env.duskFactor * 0.5) * (0.94 + 0.06 * Math.sin(elapsed * 6.8 + i));
    });
    tableCandleFlames.forEach((cf) => {
      cf.mesh.scale.y = 0.85 + 0.26 * Math.sin(elapsed * 12.5 + cf.phase);
      cf.mesh.scale.x = 0.9 + 0.14 * Math.cos(elapsed * 9.8 + cf.phase);
    });

    // 3. 高墙官方徽旗与公会主徽挂旗微风天鹅绒涟漪（方形主徽旗降幅防纹章变形，贴墙支架稳固不动）
    const baseBannerWind = 0.14 + (env.windStrength || 0.22) * 0.34;
    for (let bi = 0; bi < banners.length; bi++) {
      const b = banners[bi];
      if (b.mesh && typeof b.mesh.update === 'function') {
        bannerDraftEnv.windStrength = b.isSquare ? baseBannerWind * 0.36 : baseBannerWind;
        b.mesh.update(elapsed + b.phase, bannerDraftEnv);
      }
    }

    // 4. 冰鹿角霜晶末梢微辉与添柴余辉（克制柔和，零马桶圈强白光）
    trophyGlowBoost = Math.max(0, trophyGlowBoost - d * 1.1);
    trophyFrostMat.emissiveIntensity = 0.06 + 0.04 * Math.sin(elapsed * 2.2) + trophyGlowBoost * 0.24;

    // 5. 【创意亮点①】悬赏公告板委托单翻牌发光 + 飞卷纸片旋舞
    bountyPosters.forEach((p) => {
      const isSelected = p.cat === bountyCatIdx && bountyCatIdx >= 0;
      if (p.flipTimer > 0) {
        p.flipTimer = Math.max(0, p.flipTimer - d);
        const prog = 1.0 - p.flipTimer / 1.65;
        p.mesh.position.z = p.baseZ + Math.sin(prog * Math.PI) * 0.36;
        p.mesh.rotation.y = Math.sin(prog * Math.PI * 2) * 1.25;
      } else {
        p.mesh.position.z = p.baseZ + (isSelected ? 0.04 : 0);
        p.mesh.rotation.y = 0;
      }
      p.mat.emissiveIntensity = isSelected
        ? 0.35 + 0.25 * Math.sin(elapsed * 5.2) + (p.flipTimer > 0 ? 0.65 : 0)
        : 0.0;
    });
    flyingPapers.forEach((fp) => {
      if (fp.life <= 0) return;
      fp.life -= d;
      if (fp.life <= 0) { fp.mesh.visible = false; return; }
      fp.vy -= 1.65 * d;
      fp.mesh.position.x += fp.vx * d + Math.sin(elapsed * 5.5 + fp.rx) * 0.55 * d;
      fp.mesh.position.y += fp.vy * d;
      fp.mesh.position.z += fp.vz * d;
      fp.mesh.rotation.x += fp.rx * d;
      fp.mesh.rotation.y += fp.ry * d;
      fp.mat.opacity = Math.min(0.95, (fp.life / fp.maxLife) * 1.35);
    });

    // 6. 【创意亮点②】玛莎黄铜魔晶鉴定秤·天平摆动、指针飙升、冰核自转与晶光柱
    iceCore.rotation.y = elapsed * (appraisalTimer > 0 ? 5.6 : 1.3);
    iceCore.position.y = -0.24 + Math.sin(elapsed * 3.1) * 0.035 + (appraisalTimer > 0 ? 0.08 : 0);
    // 弹簧阻尼天平倾角模拟
    const targetTilt = appraisalTimer > 0 ? -0.22 + Math.sin(elapsed * 9.5) * 0.08 : Math.sin(elapsed * 1.1) * 0.025;
    scaleTiltVel += (targetTilt - scaleTiltAngle) * 18.0 * d;
    scaleTiltVel *= Math.exp(-3.4 * d);
    scaleTiltAngle += scaleTiltVel * d;
    scaleBeamPivot.rotation.z = scaleTiltAngle;
    panLeft.rotation.z = -scaleTiltAngle;
    panRight.rotation.z = -scaleTiltAngle;
    // 刻度指针飙升
    const targetNeedle = appraisalTimer > 0 ? -1.18 + Math.sin(elapsed * 16.0) * 0.14 : -0.18 + Math.sin(elapsed * 1.4) * 0.06;
    pointerPivot.rotation.z += (targetNeedle - pointerPivot.rotation.z) * Math.min(1, d * 9.5);

    if (appraisalTimer > 0) {
      appraisalTimer = Math.max(0, appraisalTimer - d);
      const beamAlpha = Math.min(1, appraisalTimer / 0.8) * 0.82;
      appraisalBeamMat.uniforms.uTime.value = elapsed;
      appraisalBeamMat.uniforms.uPower.value = beamAlpha;
      iceCoreMat.emissiveIntensity = 2.6 + Math.sin(elapsed * 14.0) * 0.4;
      socketMat.emissiveIntensity = 2.4;
      crystalCoolLight.intensity = 3.2 + Math.sin(elapsed * 12.0) * 0.5;
      if (appraisalTimer <= 0) appraisalBeam.visible = false;
    } else {
      iceCoreMat.emissiveIntensity = 1.2 + Math.sin(elapsed * 2.8) * 0.25;
      socketMat.emissiveIntensity = 0.95;
      crystalCoolLight.intensity = 1.15 + env.nightFactor * 0.25;
    }
    crystalMotes.forEach((cm) => {
      if (cm.life <= 0) return;
      cm.life -= d;
      if (cm.life <= 0) { cm.mesh.visible = false; return; }
      cm.angle += d * 2.8;
      cm.yOff += d * 1.35;
      cm.mesh.position.set(
        5.44 + Math.cos(cm.angle) * cm.rad,
        1.55 + cm.yOff,
        -4.02 + Math.sin(cm.angle) * cm.rad
      );
      cm.mesh.rotation.set(elapsed * 3.0, cm.angle, 0);
      cm.mat.opacity = Math.min(0.95, cm.life * 0.7);
    });

    // 7. 吧台请客铜钟摇摆 + 金色声波光环 + 麦酒欢腾泡
    if (bellSwingAmp > 0.004) {
      bellSwingAmp *= Math.exp(-1.6 * d);
      bellPivot.rotation.z = Math.sin(elapsed * 13.5) * bellSwingAmp;
    } else {
      bellPivot.rotation.z = Math.sin(elapsed * 1.4) * 0.015;
    }
    bellRings.forEach((r) => {
      if (!r.mesh.visible) return;
      r.t += d;
      if (r.t < 0) { r.mat.opacity = 0; return; }
      if (r.t > 1.35) { r.mesh.visible = false; return; }
      const p = r.t / 1.35;
      r.mesh.scale.setScalar(1.0 + p * 11.5);
      r.mat.opacity = (1.0 - p) * 0.72;
    });
    aleBubbles.forEach((ab) => {
      if (ab.life <= 0) return;
      ab.life -= d;
      if (ab.life <= 0) { ab.mesh.visible = false; return; }
      ab.mesh.position.y += ab.vy * d;
      ab.mesh.position.x += Math.sin(elapsed * 7.0 + ab.bx) * 0.18 * d;
      ab.mat.opacity = Math.min(0.88, ab.life * 0.9);
    });

    // 8. 北林作战地图墙赤红图钉与警戒连线脉冲
    mapPins.forEach((mp, idx) => {
      if (!mp.active) return;
      mp.pulsePhase = Math.max(0, mp.pulsePhase - d * 0.9);
      const beat = 0.5 + 0.5 * Math.sin(elapsed * 4.5 + idx * 0.9);
      mp.headMat.emissiveIntensity = 1.15 + beat * 0.75 + mp.pulsePhase * 1.5;
      mp.ringMat.opacity = 0.25 + beat * 0.45 + mp.pulsePhase * 0.3;
      mp.ring.scale.setScalar(1.0 + beat * 0.85 + mp.pulsePhase * 0.9);
    });
    mapLinks.forEach((ml, idx) => {
      if (!ml.active) return;
      ml.mat.opacity = 0.45 + 0.3 * Math.sin(elapsed * 4.2 + idx * 0.8);
    });

    // 9. 地面传送门与微交互光印近距柔和淡入（远距彻底隐藏，永久压制悬浮八面体地标）
    const px = typeof env.playerX === 'number' ? env.playerX : 0.4;
    const pz = typeof env.playerZ === 'number' ? env.playerZ : 0.7;
    for (let i = 0; i < proxMarkers.length; i++) {
      const pm = proxMarkers[i];
      const dist = Math.hypot(px - pm.x, pz - pm.z);
      const fadeStart = pm.radius;
      if (dist >= fadeStart) {
        pm.mk.group.visible = false;
        continue;
      }
      const rawT = THREE.MathUtils.clamp((fadeStart - dist) / 0.80, 0, 1);
      const prox = rawT * rawT * (3 - 2 * rawT);
      pm.mk.group.visible = true;
      pm.mk.update(elapsed);
      for (let g = 0; g < pm.hiddenGems.length; g++) pm.hiddenGems[g].visible = false;
      if (pm.ringMat) pm.ringMat.uniforms.uOpacity.value = prox * (pm.isPortal ? 0.22 : 0.18);
      if (pm.softDotMat) pm.softDotMat.opacity = prox * (0.20 + 0.05 * Math.sin(elapsed * 2.6 + i));
    }
  }

  // ===========================================================================
  // PASS 5 · 检查（Audit, Syntax & Zero-Leak Verification）
  // 完整释放本场景全部 Geometry / Material / 克隆与自建 CanvasTexture，绝不误删 worldTex 原纹理
  // ===========================================================================
  function dispose() {
    tracker.dispose();
  }

  return {
    group: root,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose,
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["chenglan_guild"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["chenglan_guild"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/chenglan_guild/far.js
 * 区域 8 · 澄岚镇冒险者公会大厅（chenglan_guild）远景与透窗深景层
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R1 + R7）：
 * 1. 无损可逆高窗透景改造：隐藏被实心后墙遮挡的 backUpper 盒体，替换为带 3 扇精确半圆拱窗洞的
 *    同 UV 半木白灰墙面 + 0.48m 深石木窗洞内衬、拱券筒壁与双层外窗格，并将假窗面转为清透半透窗璃
 *    （dispose() 100% 恢复原后墙可见性与原窗璃材质属性）。
 * 2. 窗外全景微弧画幅 assets/world3d/backdrops/chenglan_guild_far.webp（严守全弧 z < -10.2，
 *    远离后墙 z = -6.38 绝不穿墙），联动澄岚江南水巷温润粉墙黛瓦与远山晨暮光影。
 * 3. 窗外中远景 3D 澄岚水巷飞檐黛瓦、暖灯河街木阁与苍翠冷松剪影（z ∈ [-9.6, -7.6]），赋予横移真实视差。
 * 4. 沿 3 扇高拱窗斜射入厅的丁达尔微尘光束（H.createSunbeamDustMotes）、高窗冷暖折射晕光与窗外轻盈飘尘
 *    （零新增 PointLight，零每帧 GC）。
 */

const BACK_WALL_FRONT_Z = -5.98;
const BACK_WALL_CENTER_Z = -6.18;

// 与 chenglan_guild.js 3 扇高拱格子窗完全对齐（wx: -12.9, -2.4, +7.9; y: 7.65）
const HIGH_ARCH_WINDOWS = [
  { x: -12.9, y: 7.65, halfW: 1.13, bottomY: 6.31, springY: 8.99, az: -0.14, shiftX: 1.05 },
  { x: -2.4, y: 7.65, halfW: 1.13, bottomY: 6.31, springY: 8.99, az: -0.05, shiftX: 0.38 },
  { x: 7.9, y: 7.65, halfW: 1.13, bottomY: 6.31, springY: 8.99, az: 0.12, shiftX: -0.85 },
];

function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const sceneMeta = (ctx && (ctx.sceneMeta || ctx.meta)) || {};
  const camMeta = sceneMeta.camera || { minX: -10.8, maxX: 10.8 };
  const isSoftware = !!(ctx && ctx.isSoftware);

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chenglan_guild_layer_far';

  // dispose() 100% 恢复 chenglan_guild.js 原墙体可见性与原窗璃材质
  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  // ---------------------------------------------------------------------------
  // 1. 探测后墙上段 backUpper 与 3 扇高拱窗玻璃，执行无损可逆开孔与半透琉璃化
  // ---------------------------------------------------------------------------
  const found = {
    backUpper: null,
    windowMats: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();
    const seenMats = new Set();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 定位后墙上段 half-timber 白灰墙 BoxGeometry(36.4, 8.2, 0.4) @ (0, 6.85, -6.18)
      if (
        !found.backUpper &&
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 36.4) < 0.2 &&
        Math.abs((params.height || 0) - 8.2) < 0.2 &&
        Math.abs(tmpWorld.y - 6.85) < 0.2 &&
        Math.abs(tmpWorld.z - BACK_WALL_CENTER_Z) < 0.2
      ) {
        found.backUpper = obj;
        return;
      }

      // 定位 3 扇高拱窗的矩形主窗面与半圆拱玻璃面（共享每窗的 paneMat）
      if (
        (gType === 'PlaneGeometry' || gType === 'CircleGeometry') &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        obj.material.emissiveMap &&
        tmpWorld.y > 6.5 &&
        Math.abs(tmpWorld.z - (-5.92)) < 0.28
      ) {
        if (!seenMats.has(obj.material)) {
          seenMats.add(obj.material);
          found.windowMats.push(obj.material);
        }
      }
    });
  }

  // PBR 窗洞内衬石木材质（共享 bumps/roughness 不入 tracker.tex）
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const plasterBump = worldTex && worldTex.bumps ? worldTex.bumps.plaster : null;
  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;

  const revealPlasterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9cbb5,
    bumpMap: plasterBump || ashlarBump,
    bumpScale: 0.024,
    roughness: 0.84,
    metalness: 0.03,
    side: THREE.DoubleSide,
  }));
  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9c9286,
    bumpMap: ashlarBump,
    bumpScale: 0.032,
    roughnessMap: ashlarRough,
    roughness: 0.84,
    metalness: 0.05,
  }));
  const outerTimberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2517,
    bumpMap: walnutBump,
    bumpScale: 0.018,
    roughness: 0.72,
    metalness: 0.06,
  }));
  const outerIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x22262e,
    roughness: 0.44,
    metalness: 0.82,
  }));
  const glassSheenMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f9ff,
    emissive: new THREE.Color(0xffe0aa),
    emissiveIntensity: 0.04,
    roughness: 0.12,
    metalness: 0.04,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
  }));

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // 1a. 重建带 3 扇精确半圆拱窗洞的 backUpper 墙面（1:1 保留半木白灰墙材质与 UV）
  if (found.backUpper) {
    hideTemporarily(found.backUpper);

    const wallMinX = -18.2;
    const wallWidth = 36.4;
    const wallMinY = 2.75;
    const wallHeight = 8.2;

    const wallShape = new THREE.Shape();
    wallShape.moveTo(wallMinX, wallMinY);
    wallShape.lineTo(wallMinX + wallWidth, wallMinY);
    wallShape.lineTo(wallMinX + wallWidth, wallMinY + wallHeight);
    wallShape.lineTo(wallMinX, wallMinY + wallHeight);
    wallShape.closePath();

    const revealDepth = 0.50;
    const revealCenterZ = BACK_WALL_CENTER_Z - 0.01;
    const revealThick = 0.10;

    for (let i = 0; i < HIGH_ARCH_WINDOWS.length; i++) {
      const ws = HIGH_ARCH_WINDOWS[i];
      const hw = ws.halfW;
      const hole = new THREE.Path();
      hole.moveTo(ws.x - hw, ws.bottomY);
      hole.lineTo(ws.x - hw, ws.springY);
      hole.absarc(ws.x, ws.springY, hw, Math.PI, 0, true);
      hole.lineTo(ws.x + hw, ws.bottomY);
      hole.closePath();
      wallShape.holes.push(hole);

      // 厚实 0.50m 深石木窗洞内衬（两侧竖壁 + 底部石窗台板 + 上方半圆拱券筒壁）
      const rectH = ws.springY - ws.bottomY;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, rectH + 0.06, revealDepth));
      const leftRev = new THREE.Mesh(sideGeo, revealPlasterMat);
      leftRev.position.set(ws.x - hw - revealThick * 0.45, ws.bottomY + rectH * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealPlasterMat);
      rightRev.position.set(ws.x + hw + revealThick * 0.45, ws.bottomY + rectH * 0.5, revealCenterZ);

      const botRev = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2 + 0.26, 0.12, revealDepth + 0.12)),
        revealStoneMat
      );
      botRev.position.set(ws.x, ws.bottomY - 0.05, revealCenterZ + 0.02);

      // 半圆拱券内衬筒壁（rotateX(-PI/2) 使弧顶精确朝向 +Y）
      const soffitGeo = tracker.geo(
        new THREE.CylinderGeometry(hw + 0.015, hw + 0.015, revealDepth, 24, 1, true, -Math.PI * 0.5, Math.PI)
      );
      soffitGeo.rotateX(-Math.PI * 0.5);
      const soffit = new THREE.Mesh(soffitGeo, revealPlasterMat);
      soffit.position.set(ws.x, ws.springY, revealCenterZ);

      // 外深层橡木与锻铁十字/放射扇窗棂（位于 z = -6.30，营造深窗洞前后视差层次）
      const outerZ = BACK_WALL_CENTER_Z - 0.14;
      const mullionV = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.065, rectH + hw, 0.07)),
        outerTimberMat
      );
      mullionV.position.set(ws.x, ws.bottomY + (rectH + hw) * 0.5, outerZ);

      const transomTop = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2.02, 0.075, 0.085)),
        outerTimberMat
      );
      transomTop.position.set(ws.x, ws.springY, outerZ);

      const transomMid = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2.0, 0.055, 0.065)),
        outerTimberMat
      );
      transomMid.position.set(ws.x, ws.bottomY + rectH * 0.52, outerZ);

      // 拱顶三道铁艺放射细棂
      const spokeGeo = tracker.geo(new THREE.BoxGeometry(0.032, hw * 0.96, 0.045));
      for (let s = -1; s <= 1; s++) {
        if (s === 0) continue;
        const ang = s * 0.62;
        const spoke = new THREE.Mesh(spokeGeo, outerIronMat);
        spoke.position.set(ws.x + Math.sin(ang) * hw * 0.48, ws.springY + Math.cos(ang) * hw * 0.48, outerZ);
        spoke.rotation.z = -ang;
        group.add(spoke);
      }

      // 极清透外层温润玻璃反光薄片（绝不遮挡窗外水巷远景）
      const sheen = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(hw * 1.96, rectH + hw * 0.92)),
        glassSheenMat
      );
      sheen.position.set(ws.x, ws.bottomY + (rectH + hw * 0.92) * 0.5, BACK_WALL_CENTER_Z - 0.06);

      group.add(leftRev, rightRev, botRev, soffit, mullionV, transomTop, transomMid, sheen);
    }

    const cutoutGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 20));
    remapWallUv(cutoutGeo, wallMinX, wallWidth, wallMinY, wallHeight);
    // 复用原 backUpper.material（绝不交由 tracker.mat 托管，防止 dispose 损坏原场景材质）
    const cutoutMesh = new THREE.Mesh(cutoutGeo, found.backUpper.material);
    cutoutMesh.position.set(0, 0, BACK_WALL_FRONT_Z);
    group.add(cutoutMesh);
  }

  // 1b. 将原 3 扇不透明窗玻璃转为清透半透窗璃，完整透出窗外澄岚水巷远景与晨暮光影
  for (let i = 0; i < found.windowMats.length; i++) {
    const mat = found.windowMats[i];
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
      roughness: mat.roughness,
    };
    mat.transparent = true;
    mat.opacity = 0.15;
    mat.depthWrite = false;
    mat.roughness = 0.14;
    mat.needsUpdate = true;
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.roughness = prev.roughness;
      mat.needsUpdate = true;
    });
  }

  // ---------------------------------------------------------------------------
  // 2. 窗外全景微弧画幅（chenglan_guild_far.webp）
  //    几何校核：width=64, curveRadius=112 => thetaMax=0.2857 rad =>
  //    弧端前凸 deltaZ = (1 - cos(0.2857)) * 112 = 4.54m；中心放 z = -14.8 =>
  //    全幅最前端 z = -10.26 < backWallOut(-6.38) - 3.88m，绝不穿墙、零漏边！
  // ---------------------------------------------------------------------------
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/chenglan_guild_far.webp',
    fallbackType: 'manor',
    width: 64,
    height: 22,
    curveRadius: 112,
    fog: true,
    opacity: 1.0,
    tint: 0xf7efe2,
    edgeFade: false,
    emissiveIntensity: 0.24,
    parallax: 0.12,
    segsX: 40,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 8.75, -14.8);
  group.add(backdrop.group);

  // ---------------------------------------------------------------------------
  // 3. 窗外高清手绘远景净空保护（R3：彻底移除遮挡 chenglan_guild_far.webp 的无纹理低模屋顶与圆锥假树）
  // ---------------------------------------------------------------------------
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 3b. 窗外澄岚水巷极柔薄雾光幕（仅轻抚窗台下缘，窗上缘 100% 透明杜绝死白过曝；严格在后墙外侧 z = -6.88）
  const extMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0xf6e6ce) },
      uOpacity: { value: 0.06 },
      uLightning: { value: 0 },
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
      uniform vec3 uMistColor;
      uniform float uOpacity;
      uniform float uLightning;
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
        float n = noise(vec2(vUv.x * 5.2 + uTime * 0.07, vUv.y * 2.6));
        float band = smoothstep(0.66, 0.06, vUv.y) * smoothstep(0.0, 0.14, vUv.y) * (0.62 + 0.38 * n);
        vec3 col = uMistColor + vec3(0.65, 0.80, 0.96) * uLightning * 0.45;
        float a = clamp(band * uOpacity + uLightning * 0.10, 0.0, 0.42);
        gl_FragColor = vec4(col, a);
      }
    `,
  }));
  const extMistPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(38, 8.8)),
    extMistMat
  );
  extMistPlane.position.set(0, 7.6, -6.88);
  group.add(extMistPlane);

  // ---------------------------------------------------------------------------
  // 4. R1 + R7：高窗斜射柔边径向暖金光点（Additive 柔光）、拱顶柔光微尘与控曝折射晕光（零 PointLight）
  // ---------------------------------------------------------------------------
  // 自建柔边径向暖金光点贴图（确保全部粒子均为柔边径向 Additive 光点，彻底杜绝硬边灰菱形脏点！）
  let softGoldMoteTex = glowDiscTex || null;
  if (typeof document !== 'undefined' && document.createElement) {
    const mc = document.createElement('canvas');
    mc.width = 64;
    mc.height = 64;
    const mg = mc.getContext('2d');
    if (mg) {
      const rg = mg.createRadialGradient(32, 32, 0, 32, 32, 31);
      rg.addColorStop(0.0, 'rgba(255, 250, 224, 0.96)');
      rg.addColorStop(0.28, 'rgba(255, 224, 146, 0.56)');
      rg.addColorStop(0.62, 'rgba(255, 198, 98, 0.16)');
      rg.addColorStop(1.0, 'rgba(255, 180, 72, 0.0)');
      mg.fillStyle = rg;
      mg.fillRect(0, 0, 64, 64);
      const t = new THREE.CanvasTexture(mc);
      if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      softGoldMoteTex = tracker.tex(t);
    }
  }

  const moteDensity = isSoftware ? 0.68 : 1.0;
  const moteHandles = [];

  for (let i = 0; i < HIGH_ARCH_WINDOWS.length; i++) {
    const ws = HIGH_ARCH_WINDOWS[i];
    const shaftMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round((i === 1 ? 38 : 28) * moteDensity),
      width: 2.45,
      height: 5.5,
      depth: 2.9,
      colors: [0xf5ebd2, 0xfff8ea, 0xe8d7b4, 0xe4edf6],
      size: i === 1 ? 9 : 8,
      opacity: 0.24,
      speed: 0.20,
      seed: 811 + i * 37,
    });
    shaftMotes.group.position.set(ws.x + ws.shiftX * 0.55, ws.y - 2.45, -2.55);
    shaftMotes.group.rotation.set(0.52, 0, ws.az);
    group.add(shaftMotes.group);
    moteHandles.push({ handle: shaftMotes, baseOpacity: 0.24, kind: 'beam' });
  }

  // 挑高木梁大厅上空漂浮的细碎低饱和暖白微尘（细腻空灵，杜绝悬浮橙色脏光斑！）
  const hallLoftMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(48 * moteDensity),
    width: 24.0,
    height: 4.8,
    depth: 6.2,
    colors: [0xf3e8cf, 0xfff7e6, 0xe6d4b2],
    size: 7.5,
    opacity: 0.20,
    speed: 0.15,
    seed: 941,
  });
  hallLoftMotes.group.position.set(0, 5.8, -1.1);
  group.add(hallLoftMotes.group);
  moteHandles.push({ handle: hallLoftMotes, baseOpacity: 0.20, kind: 'loft' });

  // 高窗内口极柔和控曝柔光晕 + 深景木梁拱顶环境柔光精灵（杜绝窗上缘死白过曝）
  const winGlowSprites = [];
  const loftGlowSprites = [];
  if (glowDiscTex) {
    for (let i = 0; i < HIGH_ARCH_WINDOWS.length; i++) {
      const ws = HIGH_ARCH_WINDOWS[i];
      const spMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: 0xf7e3be,
        transparent: true,
        opacity: 0.045,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(spMat);
      sp.position.set(ws.x, ws.y + 0.10, -5.80);
      sp.scale.set(2.9, 3.1, 1);
      group.add(sp);
      winGlowSprites.push({ mat: spMat, phase: i * 1.6 });
    }

    const loftSpecs = [
      { x: -6.4, y: 9.2, z: -1.8, sx: 9.2, sy: 5.6, col: 0xf4d4a2 },
      { x: 6.2, y: 9.2, z: -1.8, sx: 9.2, sy: 5.6, col: 0xf7deb6 },
    ];
    for (let i = 0; i < loftSpecs.length; i++) {
      const ls = loftSpecs[i];
      const lm = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: ls.col,
        transparent: true,
        opacity: 0.09,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(lm);
      sp.position.set(ls.x, ls.y, ls.z);
      sp.scale.set(ls.sx, ls.sy, 1);
      group.add(sp);
      loftGlowSprites.push({ mat: lm, phase: i * 2.2 });
    }
  }

  // 窗外澄岚水巷轻盈暖金柔光微尘（严格位于 z ∈ [-9.4, -7.1]，零每帧 GC）
  const extCount = Math.round(96 * moteDensity);
  const extPos = new Float32Array(extCount * 3);
  const extVel = new Float32Array(extCount * 3);
  const extPhase = new Float32Array(extCount);
  let rngState = 27451;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let i = 0; i < extCount; i++) {
    const i3 = i * 3;
    extPos[i3] = (nextRand() - 0.5) * 34;
    extPos[i3 + 1] = 5.4 + nextRand() * 6.0;
    extPos[i3 + 2] = -7.1 - nextRand() * 2.4;
    extVel[i3] = 0.18 + nextRand() * 0.24;
    extVel[i3 + 1] = -0.14 - nextRand() * 0.22;
    extVel[i3 + 2] = (nextRand() - 0.5) * 0.06;
    extPhase[i] = nextRand() * Math.PI * 2;
  }
  const extPointsGeo = tracker.geo(new THREE.BufferGeometry());
  extPointsGeo.setAttribute('position', new THREE.BufferAttribute(extPos, 3));
  const extPointsMat = tracker.mat(new THREE.PointsMaterial({
    map: softGoldMoteTex,
    color: 0xf7f0e2,
    size: 0.085,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const extPoints = new THREE.Points(extPointsGeo, extPointsMat);
  group.add(extPoints);

  // ---------------------------------------------------------------------------
  // 5. 零 GC 预分配颜色 scratch 与动态帧更新
  // ---------------------------------------------------------------------------
  const colDawnMist = new THREE.Color(0xffe9c8);
  const colDuskMist = new THREE.Color(0xf6b888);
  const colNightMist = new THREE.Color(0x567ab8);

  const colWinDawn = new THREE.Color(0xfff0cc);
  const colWinDusk = new THREE.Color(0xffbd7a);
  const colWinNight = new THREE.Color(0x8ec8f8);

  const colFlurryDay = new THREE.Color(0xfff4dd);
  const colFlurryNight = new THREE.Color(0xcce8ff);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.25;
    const lightning = e.lightningFlash || 0;

    // 5a. 更新窗外全景微弧画幅（平滑响应镜头 X 视差与昼夜冷暖）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -10.8, camMeta.maxX ?? 10.8);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      backdrop.material.emissiveIntensity =
        0.20 + sun * 0.10 + dusk * 0.09 + night * 0.07 + lightning * 0.30;
    }

    // 5b. 保持半透高窗清透度（控曝不炸白，完整呈现高清手绘 chenglan_guild_far.webp 远景）
    const glassOp = 0.09 + night * 0.05 + dusk * 0.02;
    for (let i = 0; i < found.windowMats.length; i++) {
      found.windowMats[i].opacity = glassOp;
    }

    // 5c. 窗外水巷极柔薄雾
    tmpCol.copy(colDawnMist);
    if (dusk > 0.01) tmpCol.lerp(colDuskMist, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colNightMist, night * 0.84);
    extMistMat.uniforms.uTime.value = elapsed;
    extMistMat.uniforms.uMistColor.value.copy(tmpCol);
    extMistMat.uniforms.uOpacity.value = 0.04 + (e.fogDensity || 0) * 0.10 + dusk * 0.03 + night * 0.04;
    extMistMat.uniforms.uLightning.value = lightning;

    // 5d. 高窗体积光尘与高空漂浮微尘
    for (let i = 0; i < moteHandles.length; i++) {
      moteHandles[i].handle.update(safeDt, elapsed, e);
    }

    // 5e. 窗外轻盈飘尘（零每帧 GC）
    tmpCol.copy(colFlurryDay).lerp(colFlurryNight, night * 0.75);
    extPointsMat.color.copy(tmpCol);
    extPointsMat.opacity = 0.20 + sun * 0.07 + dusk * 0.06 + night * 0.05;
    const posAttr = extPointsGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.7 + wind * 1.25;
    for (let i = 0; i < extCount; i++) {
      const i3 = i * 3;
      const ph = extPhase[i];
      let x = arr[i3] + (extVel[i3] * gust + Math.sin(elapsed * 0.85 + ph) * 0.22) * safeDt;
      let y = arr[i3 + 1] + (extVel[i3 + 1] + Math.cos(elapsed * 0.7 + ph) * 0.08) * safeDt;
      let z = arr[i3 + 2] + extVel[i3 + 2] * safeDt;
      if (x > 17.2) x = -17.2;
      else if (x < -17.2) x = 17.2;
      if (y < 5.3) y = 11.4;
      else if (y > 11.5) y = 5.4;
      if (z < -9.55) z = -7.1;
      else if (z > -7.05) z = -9.5;
      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 5f. 高窗控曝折射晕光与木梁拱顶余光呼吸
    tmpCol.copy(colWinDawn);
    if (dusk > 0.01) tmpCol.lerp(colWinDusk, dusk * 0.76);
    if (night > 0.01) tmpCol.lerp(colWinNight, night * 0.80);
    const winGlowBase = 0.032 + sun * 0.028 + dusk * 0.032 + night * 0.028 + lightning * 0.14;
    for (let i = 0; i < winGlowSprites.length; i++) {
      const wg = winGlowSprites[i];
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.18, winGlowBase * (0.91 + 0.09 * Math.sin(elapsed * 2.0 + wg.phase)));
    }
    for (let i = 0; i < loftGlowSprites.length; i++) {
      const lg = loftGlowSprites[i];
      lg.mat.opacity = (0.075 + dusk * 0.04 + night * 0.07) * (0.90 + 0.10 * Math.sin(elapsed * 1.4 + lg.phase));
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}

return { "enhanceFar": enhanceFar };
  })(),
  near: (function(){
'use strict';
/**
 * js/world3d/layers/chenglan_guild/near.js
 * 区域 8 · 澄岚镇冒险者公会大厅（chenglan_guild）前景框景、中景建筑解积木化与接触光影层
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R2 + R3 + R4 + R7）：
 * 1. R2 电影级 HD-2D 前景框景（z = 5.85 > walkBounds.maxZ + 0.6，严避现有两张前景长桌与四机位中央视锥）：
 *    五跨厚重雕花深橡木锻铁镶金哥特拱廊（H.createExtrudedGothicArch）+ 石砌柱础斜撑托架 +
 *    左右高悬澄岚水镇官方徽旗（H.createHeraldicBannerMesh · banner_chenglan_town）+ 上缘木梁斜角框。
 * 2. R3 中景木梁立面、高窗、玛莎柜台后拱门与壁炉烟囱解积木化：
 *    结合 worldTex.bumps / roughness（ashlar / walnut / iron）打造厚重斜角石木拱框、锻铁铆钉饰带、
 *    柜台后壁核心冒险者公会主徽浮雕牌（H.createHeraldicPlaqueMesh · crest_adventurer_guild）、
 *    二层木栏及东西侧壁官方徽旗/公会主徽交错垂旗（H.createHeraldicBannerMesh）与厚重高窗帷幕。
 * 3. R4 橡木地板微湿反光与全场景接触阴影扎根：
 *    3 处克制低透地板抛光/微湿酒水与雨雪鞋印薄镜（H.createWetPuddleMirror，严避出口与中心走道）；
 *    为 7 根主立柱、壁炉石台、委托公告板、玛莎柜台与档案架、吧台与酒桶、全部现有长桌长凳、衣帽架、
 *    武器架、补给箱堆、地毯边缘及前景拱柱脚下逐一铺设 H.createContactShadowDecal，彻底去悬浮。
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, texLib, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chenglan_guild_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -16,
    maxX: 16,
    minZ: -2.4,
    maxZ: 2.8,
  };
  // 严格置于 walkBounds.maxZ + 0.6 (3.4) 之外，并清越前景长桌外沿 (z = 5.39)
  const frontArchZ = Math.max((walkBounds.maxZ || 2.8) + 3.05, 5.85);

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const t = tex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  const safeTex = (fn) => {
    try { return fn(); } catch (_) { return null; }
  };

  // 共享纯净整石 carvedMarble / marble PBR 与胡桃木/锻铁贴图（严禁 stoneWall 砖缝与 ashlar 斑马纹理）
  const carvedMarbleRaw = worldTex && typeof worldTex.carvedMarble === 'function' ? safeTex(() => worldTex.carvedMarble()) : null;
  const marblePbr = worldTex && typeof worldTex.pbrMaps === 'function' ? safeTex(() => worldTex.pbrMaps('marble')) : null;
  const marbleLib = texLib && texLib.marble ? texLib.marble : null;
  const carvedMarbleMap = (carvedMarbleRaw && (carvedMarbleRaw.isTexture ? carvedMarbleRaw : carvedMarbleRaw.map))
    || (marbleLib && marbleLib.map) || null;
  const marbleNormal = (carvedMarbleRaw && (carvedMarbleRaw.normalMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.normalMap)))
    || (marblePbr && marblePbr.normalMap) || (marbleLib && marbleLib.normalMap) || null;
  const marbleBump = (carvedMarbleRaw && (carvedMarbleRaw.bumpMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.bumpMap)))
    || (marblePbr && marblePbr.bumpMap) || (worldTex && worldTex.bumps ? worldTex.bumps.marble : null) || null;
  const marbleRough = (carvedMarbleRaw && (carvedMarbleRaw.roughnessMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.roughnessMap)))
    || (marblePbr && marblePbr.roughnessMap) || (worldTex && worldTex.roughness ? worldTex.roughness.marble : null) || (marbleLib && marbleLib.roughnessMap) || null;
  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;

  const oakPlankBase = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneRepeatMap(worldTex.woodPlanks('dark').map, 2, 4)
    : null;

  function upgradeArchSurface(archGroup, mode = 'marble') {
    if (!archGroup || typeof archGroup.traverse !== 'function') return archGroup;
    archGroup.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.material) return;
      const mat = obj.material;
      if (mat.transparent || mat.metalness >= 0.5) return;
      if (mode === 'wood') {
        if (walnutBump) {
          mat.bumpMap = walnutBump;
          mat.bumpScale = 0.020;
        }
        if (walnutRough) mat.roughnessMap = walnutRough;
        mat.roughness = 0.68;
      } else {
        if (carvedMarbleMap && !mat.map) mat.map = carvedMarbleMap;
        if (marbleNormal) {
          mat.normalMap = marbleNormal;
          if (mat.normalScale && typeof mat.normalScale.set === 'function') mat.normalScale.set(0.42, 0.42);
          mat.bumpMap = null;
        } else if (marbleBump) {
          mat.bumpMap = marbleBump;
          mat.bumpScale = 0.020;
        }
        if (marbleRough) mat.roughnessMap = marbleRough;
        mat.roughness = 0.56;
      }
      mat.needsUpdate = true;
    });
    return archGroup;
  }

  // =========================================================================
  // 共享 PBR 温润江南-北境公会材质库（全部托管于 tracker.mat）
  // =========================================================================
  const mats = {
    agedOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2f1d,
      map: oakPlankBase,
      bumpMap: walnutBump,
      bumpScale: 0.022,
      roughnessMap: walnutRough,
      roughness: 0.70,
      metalness: 0.06,
    })),
    warmOakTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6b4528,
      bumpMap: walnutBump,
      bumpScale: 0.018,
      roughnessMap: walnutRough,
      roughness: 0.64,
      metalness: 0.06,
    })),
    ashlarStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8a7e70,
      ...(carvedMarbleMap ? { map: carvedMarbleMap } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.45, 0.45) } : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.022 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.68,
      metalness: 0.05,
    })),
    ashlarDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6f6458,
      ...(carvedMarbleMap ? { map: carvedMarbleMap } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.48, 0.48) } : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.024 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.72,
      metalness: 0.05,
    })),
    forgedIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x22262f,
      bumpMap: ironBump,
      bumpScale: 0.018,
      roughnessMap: ironRough,
      roughness: 0.42,
      metalness: 0.86,
    })),
    agedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8ad56,
      roughness: 0.28,
      metalness: 0.88,
    })),
  };

  // 紧凑精工旗帜横杆构建器（精确控宽 width + 0.14，告别超长矛杆穿柱，适配独立挂臂净空）
  const compactFinialPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.020),
    new THREE.Vector2(0.022, 0.048),
    new THREE.Vector2(0.030, 0.068),
    new THREE.Vector2(0.009, 0.106),
    new THREE.Vector2(0.002, 0.120),
  ];
  const compactFinialProto = tracker.geo(new THREE.LatheGeometry(compactFinialPts, 10));
  function addCompactBannerRod(targetGroup, {
    width,
    height,
    anchor = 'center',
    bracketDepth = 0,
    bracketMat = mats.forgedIron,
  }) {
    const rodLen = width + 0.14;
    const rodY = anchor === 'top' ? 0.032 : (height * 0.5 + 0.032);
    const rodGrp = new THREE.Group();
    const bar = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, rodLen, 10)),
      mats.agedBrass
    );
    bar.rotation.z = Math.PI * 0.5;
    bar.position.y = rodY;
    rodGrp.add(bar);

    [-1, 1].forEach((side) => {
      const fin = new THREE.Mesh(compactFinialProto, mats.agedBrass);
      fin.rotation.z = -side * Math.PI * 0.5;
      fin.position.set(side * (rodLen * 0.5), rodY, 0);
      rodGrp.add(fin);
    });

    const ringCount = Math.max(4, Math.min(8, Math.round(width * 4.5)));
    const ringGeo = tracker.geo(new THREE.TorusGeometry(0.028, 0.006, 6, 10));
    ringGeo.rotateY(Math.PI * 0.5);
    for (let r = 0; r < ringCount; r++) {
      const u = (r + 0.5) / ringCount;
      const ring = new THREE.Mesh(ringGeo, mats.agedBrass);
      ring.position.set((u - 0.5) * width * 0.90, rodY - 0.006, 0);
      rodGrp.add(ring);
    }

    if (bracketDepth > 0.01) {
      const armGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, bracketDepth, 8));
      armGeo.rotateX(Math.PI * 0.5);
      const wallPlateGeo = tracker.geo(new THREE.BoxGeometry(0.06, 0.11, 0.026));
      [-1, 1].forEach((side) => {
        const bx = side * (width * 0.42);
        const arm = new THREE.Mesh(armGeo, bracketMat);
        arm.position.set(bx, rodY, -bracketDepth * 0.5);
        const plate = new THREE.Mesh(wallPlateGeo, bracketMat);
        plate.position.set(bx, rodY, -bracketDepth);
        rodGrp.add(arm, plate);
      });
    }
    targetGroup.add(rodGrp);
    return rodGrp;
  }

  // 倒角暖灰石柱础几何辅助（告别锋利纯白泡沫砖）
  function buildBeveledStoneBoxGeo(w, h, d, bevel = 0.028) {
    const ch = Math.min(bevel * 1.4, w * 0.12, d * 0.12);
    const hw = w * 0.5;
    const hd = d * 0.5;
    const sh = new THREE.Shape();
    sh.moveTo(-hw + ch, -hd);
    sh.lineTo(hw - ch, -hd);
    sh.lineTo(hw, -hd + ch);
    sh.lineTo(hw, hd - ch);
    sh.lineTo(hw - ch, hd);
    sh.lineTo(-hw + ch, hd);
    sh.lineTo(-hw, hd - ch);
    sh.lineTo(-hw, -hd + ch);
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.02, h - bevel * 2),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    }));
    g.rotateX(-Math.PI * 0.5);
    g.translate(0, -(h * 0.5 - bevel), 0);
    g.computeVertexNormals();
    return g;
  }

  const swayingFabrics = [];
  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.40, { shape = 'oval', y = 0.009, rotY = 0, color = 0x160e08 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 电影级 HD-2D 前景框景：大跨度雕花橡木拱廊 + 斜撑托架 + 外移收窄皇家蓝金长旗
  //    中央主跨拓宽至 12.60m（内缘 x ∈ [-5.90, +6.70]，两翼蓝旗外移收窄至 ±5.88/+6.68）：
  //    100% 完整释放最右侧「澄岚镇北林地图板」，中央主视线 100% 畅通！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'chenglan_guild_near_foreground';
  group.add(fgGroup);

  const frontBays = [
    { x: -15.30, width: 4.80 },
    { x: -9.42, width: 5.75 },
    { x: 0.40, width: 12.60 }, // 中央超大跨度通透视窗（完整释放右侧北林地图板！）
    { x: 10.22, width: 5.75 },
    { x: 15.80, width: 4.10 },
  ];

  for (let i = 0; i < frontBays.length; i++) {
    const bay = frontBays[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: bay.width,
      height: 9.0,
      frameWidth: 0.52,
      depth: 0.56,
      springRatio: 0.68,
      color: 0x4b2f1d,
      accentColor: 0xd8ad56,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    upgradeArchSurface(arch, 'wood');
    arch.position.set(bay.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 拱跨双联主柱加强：倒角暖灰石础 + 橡木柱心 + 锻铁抱箍 + 45° 斜撑木托架 + 黄铜铆钉
  const fgPierXs = [-12.60, -6.25, 7.05, 13.40];
  const pierStoneBaseBotGeo = buildBeveledStoneBoxGeo(1.42, 0.24, 0.92, 0.028);
  const pierStoneBaseTopGeo = buildBeveledStoneBoxGeo(1.26, 0.48, 0.80, 0.026);
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(1.46, 0.24, 0.94));
  const pierIronStrapGeo = tracker.geo(new THREE.BoxGeometry(1.30, 0.14, 0.82));
  const pierBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.15, 0));
  const kneeBraceGeo = tracker.geo(new THREE.BoxGeometry(0.24, 1.55, 0.34));

  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const plinthBot = new THREE.Mesh(pierStoneBaseBotGeo, mats.ashlarDark);
    plinthBot.position.set(px, 0.12, frontArchZ);
    const plinthTop = new THREE.Mesh(pierStoneBaseTopGeo, mats.ashlarStone);
    plinthTop.position.set(px, 0.48, frontArchZ);
    const cap = new THREE.Mesh(pierCapGeo, mats.warmOakTrim);
    cap.position.set(px, 6.18, frontArchZ);
    const lowStrap = new THREE.Mesh(pierIronStrapGeo, mats.forgedIron);
    lowStrap.position.set(px, 1.38, frontArchZ);
    const midStrap = new THREE.Mesh(pierIronStrapGeo, mats.forgedIron);
    midStrap.position.set(px, 4.15, frontArchZ);
    const boss = new THREE.Mesh(pierBossGeo, mats.agedBrass);
    boss.position.set(px, 6.18, frontArchZ + 0.48);
    boss.scale.set(0.95, 1.3, 0.42);
    fgGroup.add(plinthBot, plinthTop, cap, lowStrap, midStrap, boss);

    // 面向大厅内侧的斜撑木托架（仅位于 y > 5.8 高处，绝不侵入中下视野）
    const isLeftMain = px === -6.25;
    const isRightMain = px === 7.05;
    if (isLeftMain || isRightMain) {
      const dir = isLeftMain ? 1 : -1;
      const brace = new THREE.Mesh(kneeBraceGeo, mats.agedOak);
      brace.position.set(px + dir * 0.62, 6.62, frontArchZ - 0.12);
      brace.rotation.z = -dir * 0.72;
      fgGroup.add(brace);
    }

    // 前景石柱脚接触阴影
    addContactShadow(px, frontArchZ, 1.92, 1.34, 0.46, { shape: 'rect', y: 0.009 });
  }

  // 上沿横向前景厚木梁（y = 9.25，衔接屋面斜坡并形成自然上缘框景）
  const fgTopBeam = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(36.2, 0.78, 0.76)),
    mats.agedOak
  );
  fgTopBeam.position.set(0, 9.24, frontArchZ);
  const fgIronBand = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(36.3, 0.09, 0.82)),
    mats.forgedIron
  );
  fgIronBand.position.set(0, 8.88, frontArchZ);
  fgGroup.add(fgTopBeam, fgIronBand);

  // 左右前景外移收窄「澄岚水镇官方徽旗」（H.createHeraldicBannerMesh · banner_chenglan_town，紧贴外侧主柱边、1:2 黄金比例零拉伸，100% 释放右侧北林地图板！）
  const fgBannerSpecs = [
    { x: -12.14, y: 4.72, phase: 0.4 },
    { x: -5.94,  y: 4.72, phase: 1.5 }, // 外移收窄左前景水镇官方徽旗（内缘 -5.60，与原主跨畅通度一致）
    { x: 6.74,   y: 4.72, phase: 2.7 }, // 外移收窄右前景水镇官方徽旗（内缘 +6.40，完全避让北林地图板！）
    { x: 12.94,  y: 4.72, phase: 3.9 },
  ];
  for (let i = 0; i < fgBannerSpecs.length; i++) {
    const bs = fgBannerSpecs[i];
    const banner = H.createHeraldicBannerMesh(tracker, {
      textureKey: 'banner_chenglan_town',
      width: 0.68,
      height: 1.42,
      hemStyle: 'straight',
      pleats: 3,
      foldDepth: 0.046,
      withRod: false,
      withFringe: true,
      withBrackets: false,
      goldColor: 0xd8ad56,
      anchor: 'center',
    });
    addCompactBannerRod(banner, { width: 0.68, height: 1.42, anchor: 'center', bracketDepth: 0 });
    banner.position.set(bs.x, bs.y, frontArchZ - 0.46);
    fgGroup.add(banner);
    registerFabric(banner, bs.phase, 0.56);
  }

  // =========================================================================
  // 2. R3 中景木梁立面、高窗、玛莎柜台后拱门与壁炉烟囱解积木化
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'chenglan_guild_mid_architecture';
  group.add(midGroup);

  // 2a. 3 扇高拱窗增补斜角石木哥特拱框、阶梯石窗台与锻铁拱心石（wx = -12.9, -2.4, +7.9）
  const highWinXs = [-12.9, -2.4, 7.9];
  const winKeystoneGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.38, 0.28));
  for (let i = 0; i < highWinXs.length; i++) {
    const wx = highWinXs[i];
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 2.38,
      height: 3.96,
      frameWidth: 0.22,
      depth: 0.20,
      springRatio: 0.68,
      color: 0x6e513a,
      accentColor: 0xd8ad56,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    upgradeArchSurface(winArch, 'wood');
    winArch.position.set(wx, 6.22, -5.78);
    midGroup.add(winArch);

    // 雕石挑檐窗台与底部双石托架（第 3 扇窗 wx=7.9 左托架避让迁至 x=6.8 的主立柱）
    if (i !== 2) {
      const sillCorbelL = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.24, 0.34, 0.42)),
        mats.ashlarStone
      );
      sillCorbelL.position.set(wx - 1.15, 6.02, -5.80);
      midGroup.add(sillCorbelL);
    }
    const sillCorbelR = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.24, 0.34, 0.42)),
      mats.ashlarStone
    );
    sillCorbelR.position.set(wx + 1.15, 6.02, -5.80);
    const keystone = new THREE.Mesh(winKeystoneGeo, mats.forgedIron);
    keystone.position.set(wx, 10.12, -5.72);
    midGroup.add(sillCorbelR, keystone);

    // 高窗两侧厚重皇家蓝暖金束腰窗帷（第 3 扇窗左侧收窄贴靠立柱右缘 x=7.26，彻底零穿柱！）
    for (let side = -1; side <= 1; side += 2) {
      const isRightWinLeftSide = (i === 2 && side === -1);
      const drapeW = isRightWinLeftSide ? 0.38 : 0.52;
      const drape = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: drapeW,
        height: 2.86,
        primaryColor: '#1b3e7e',
        accentColor: '#d9a94e',
        emblem: 'none',
        pleats: isRightWinLeftSide ? 3 : 4,
        foldDepth: 0.075,
        tieBack: true,
        fringe: true,
        withRod: true,
        anchor: 'center',
      });
      const drapeX = isRightWinLeftSide ? 7.26 : (wx + side * 1.48);
      drape.position.set(drapeX, 7.66, -5.66);
      midGroup.add(drape);
      registerFabric(drape, i * 1.7 + (side > 0 ? 0.6 : 0), 0.36);
    }
  }

  // 2b. 玛莎柜台后档案壁龛：雕花深橡木镶金哥特拱门框（x=4.8, width=2.46, frameWidth=0.21 => 外缘 6.278m，距 trussXs[4]=6.8 立柱左缘 6.56 净空 >= 0.28m！）
  const counterArchW = 2.46;
  const counterArchH = 4.66;
  const counterArchFW = 0.21;
  const counterArchSpring = 0.72;
  const counterBackArch = H.createExtrudedGothicArch(tracker, {
    width: counterArchW,
    height: counterArchH,
    frameWidth: counterArchFW,
    depth: 0.28,
    springRatio: counterArchSpring,
    color: 0x523420,
    accentColor: 0xd8ad56,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  upgradeArchSurface(counterBackArch, 'wood');
  counterBackArch.position.set(4.8, 0, -5.62);

  // 拱顶内侧暖木雕花半月拱心饰板：外轮廓相对内拱精确外扩 0.075m 且以 0.22m 实体厚板严密埋入拱框内壁，100% 封死青蓝透光缝！
  const cInnerHalfW = counterArchW * 0.5;
  const cSpringY = counterArchH * counterArchSpring;
  const cInnerApexY = counterArchH - counterArchFW * 1.15;
  const tympExpand = 0.075;
  const tympHalfW = cInnerHalfW + tympExpand; // 1.305 < outerHalfW (1.44)，完全埋入实心拱框内
  const tympApexY = cInnerApexY + tympExpand; // 4.494 < outerApexY (4.66)
  const tympRise = tympApexY - cSpringY;
  const tympShape = new THREE.Shape();
  tympShape.moveTo(-tympHalfW, 2.94);
  tympShape.lineTo(-tympHalfW, cSpringY);
  tympShape.quadraticCurveTo(-tympHalfW, cSpringY + tympRise * 0.62, 0, tympApexY);
  tympShape.quadraticCurveTo(tympHalfW, cSpringY + tympRise * 0.62, tympHalfW, cSpringY);
  tympShape.lineTo(tympHalfW, 2.94);
  tympShape.closePath();
  const tympGeo = tracker.geo(new THREE.ExtrudeGeometry(tympShape, {
    depth: 0.22,
    bevelEnabled: false,
    curveSegments: 24,
  }));
  if (typeof H.applyVerticalCavityAO === 'function') {
    H.applyVerticalCavityAO(tympGeo, {
      shadowColor: 0x201109,
      minY: 2.94,
      maxY: tympApexY,
      bottomBand: 0.16,
      bottomStrength: 0.20,
      topBand: 0.30,
      topStrength: 0.28,
      downwardStrength: 0.12,
      maxDarken: 0.36,
    });
  }
  const tympOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b2f1d,
    map: oakPlankBase,
    bumpMap: walnutBump,
    bumpScale: 0.022,
    roughnessMap: walnutRough,
    roughness: 0.72,
    metalness: 0.06,
    vertexColors: true,
  }));
  const tympanumMesh = new THREE.Mesh(tympGeo, tympOakMat);
  // 后端贴紧后墙 z = -5.92，前端 z = -5.70 严密埋入拱门纵深 [-5.76, -5.48] 内部，任何角度零缝隙
  tympanumMesh.position.set(4.8, 0, -5.92);

  // 柜台后壁核心冒险者公会主徽浮雕牌（0.88×0.88 精准坐实于拱心饰板正中）
  const counterGuildCrest = H.createHeraldicPlaqueMesh(tracker, {
    textureKey: 'crest_adventurer_guild',
    width: 0.88,
    height: 0.88,
    depth: 0.065,
    frameStyle: 'gold',
    frameColor: 0xd8ad56,
    mounting: 'wall',
    title: '',
    subtitle: '',
  });
  counterGuildCrest.position.set(4.8, 3.66, -5.66);

  // 废除茶杯细铁丝耳：改为紧贴牌匾左右两侧的厚重对称巴洛克浮雕木/金托座（零悬空、饱满浮雕体量）
  const baroqueWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4a2d1b,
    map: oakPlankBase,
    bumpMap: walnutBump,
    bumpScale: 0.020,
    roughnessMap: walnutRough,
    roughness: 0.66,
    metalness: 0.08,
    vertexColors: true,
  }));
  const baroqueGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8ad56,
    roughness: 0.30,
    metalness: 0.86,
    vertexColors: true,
  }));
  function buildBaroqueCorbelGeo(side) {
    const sh = new THREE.Shape();
    // 紧贴主徽边缘 x=0 向外优雅舒展 0.21m 的厚重巴洛克卷肩轮廓
    sh.moveTo(0, 0.30);
    sh.lineTo(side * 0.075, 0.30);
    sh.bezierCurveTo(side * 0.145, 0.28, side * 0.205, 0.21, side * 0.195, 0.11);
    sh.bezierCurveTo(side * 0.185, 0.03, side * 0.225, -0.02, side * 0.205, -0.10);
    sh.bezierCurveTo(side * 0.180, -0.20, side * 0.115, -0.27, side * 0.055, -0.30);
    sh.lineTo(0, -0.30);
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: 0.064,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 16,
    }));
    g.translate(0, 0, -0.032);
    if (typeof H.applyVerticalCavityAO === 'function') {
      H.applyVerticalCavityAO(g, {
        shadowColor: 0x22130a,
        bottomStrength: 0.20,
        downwardStrength: 0.22,
      });
    }
    return g;
  }
  const baroqueAccentGeo = tracker.geo(new THREE.OctahedronGeometry(0.058, 0));
  baroqueAccentGeo.scale(0.68, 1.38, 0.40);
  if (typeof H.applyVerticalCavityAO === 'function') {
    H.applyVerticalCavityAO(baroqueAccentGeo, { shadowColor: 0x4b3518, bottomStrength: 0.14, downwardStrength: 0.18 });
  }
  const baroqueStudGeo = tracker.geo(new THREE.SphereGeometry(0.026, 8, 8));
  [-1, 1].forEach((side) => {
    const corbelGrp = new THREE.Group();
    corbelGrp.position.set(4.8 + side * 0.432, 3.66, -5.685);
    const woodBracket = new THREE.Mesh(buildBaroqueCorbelGeo(side), baroqueWoodMat);
    const goldInlay = new THREE.Mesh(baroqueAccentGeo, baroqueGoldMat);
    goldInlay.position.set(side * 0.092, 0.01, 0.044);
    const goldBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.030, 0.56, 0.072)), baroqueGoldMat);
    goldBar.position.set(side * 0.016, 0, 0.008);
    const topStud = new THREE.Mesh(baroqueStudGeo, baroqueGoldMat);
    topStud.position.set(side * 0.095, 0.20, 0.040);
    const botStud = new THREE.Mesh(baroqueStudGeo, baroqueGoldMat);
    botStud.position.set(side * 0.088, -0.19, 0.040);
    corbelGrp.add(woodBracket, goldInlay, goldBar, topStud, botStud);
    midGroup.add(corbelGrp);
  });
  midGroup.add(counterBackArch, tympanumMesh, counterGuildCrest);

  // 2c. 粗石大壁炉烟囱立面解积木化（x = -6.4；彻底移除引发白线 Z-fighting 的大理石盲拱与杂乱金细条，改用严密贴合的暖石壁柱框与厚橡木炉台梁！）
  const mantelBeam = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(3.72, 0.22, 0.48)),
    mats.agedOak
  );
  mantelBeam.position.set(-6.4, 2.66, -4.96);
  const mantelCap = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(3.86, 0.08, 0.56)),
    mats.warmOakTrim
  );
  mantelCap.position.set(-6.4, 2.80, -4.94);
  midGroup.add(mantelBeam, mantelCap);

  // 烟囱胸墙暖灰粗石框（严格前置于烟囱面 z = -5.09 之外，零共面白线 Z-fighting！）
  const hoodZ = -5.04;
  [-1.16, 1.16].forEach((ox) => {
    const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 2.74, 0.08)), mats.ashlarDark);
    pil.position.set(-6.4 + ox, 4.22, hoodZ);
    midGroup.add(pil);
  });
  const hoodTopMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.50, 0.16, 0.10)), mats.ashlarStone);
  hoodTopMold.position.set(-6.4, 5.56, hoodZ + 0.01);
  midGroup.add(hoodTopMold);

  // 烟囱两侧粗石角隅隅石与直达屋顶的锻铁竖向束带
  const quoinGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.36, 0.24));
  const chimStrapGeo = tracker.geo(new THREE.BoxGeometry(0.11, 5.8, 0.06));
  const chimBandGeo = tracker.geo(new THREE.BoxGeometry(2.74, 0.12, 0.08));
  for (let side = -1; side <= 1; side += 2) {
    const strap = new THREE.Mesh(chimStrapGeo, mats.forgedIron);
    strap.position.set(-6.4 + side * 1.06, 8.2, -5.06);
    midGroup.add(strap);
    for (let q = 0; q < 8; q++) {
      const quoin = new THREE.Mesh(quoinGeo, q % 2 === 0 ? mats.ashlarStone : mats.ashlarDark);
      quoin.position.set(-6.4 + side * 1.28, 3.05 + q * 0.92, -5.12);
      midGroup.add(quoin);
    }
  }
  [5.35, 7.65, 9.65].forEach((by) => {
    const band = new THREE.Mesh(chimBandGeo, mats.forgedIron);
    band.position.set(-6.4, by, -5.05);
    midGroup.add(band);
  });

  // 2d. 后墙 7 根主立柱锻铁铆钉铁箍 + 下层石护墙壁柱浮雕（trussXs[4] 同步右移至 6.8，彻底让开玛莎档案拱门与主徽！）
  const trussXs = [-15.4, -10.4, -5.0, 0.2, 6.8, 10.4, 15.4];
  const dummy = new THREE.Object3D();

  const colStrapGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.13, 0.56));
  const colStrapInst = new THREE.InstancedMesh(colStrapGeo, mats.forgedIron, trussXs.length * 4);
  let csIdx = 0;
  const strapYs = [0.74, 2.82, 5.12, 9.45];
  for (let i = 0; i < trussXs.length; i++) {
    for (let j = 0; j < strapYs.length; j++) {
      dummy.position.set(trussXs[i], strapYs[j], -5.65);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      colStrapInst.setMatrixAt(csIdx++, dummy.matrix);
    }
  }
  colStrapInst.instanceMatrix.needsUpdate = true;
  midGroup.add(colStrapInst);

  // 后墙左右端净空护墙深橡木壁柱（仅贴合两侧端角，彻底清除横插地图/护墙板/吧台的惨白石条）
  const oakPilasterXs = [-16.6, 16.6];
  const dadoPilGeo = tracker.geo(new THREE.BoxGeometry(0.22, 2.52, 0.08));
  const dadoPilInst = new THREE.InstancedMesh(dadoPilGeo, mats.agedOak, oakPilasterXs.length);
  for (let i = 0; i < oakPilasterXs.length; i++) {
    dummy.position.set(oakPilasterXs[i], 1.38, -5.92);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dadoPilInst.setMatrixAt(i, dummy.matrix);
  }
  dadoPilInst.instanceMatrix.needsUpdate = true;
  midGroup.add(dadoPilInst);

  // 2e. 二层木栏前垂悬官方刺绣挂旗（全员前移 z=-3.86 距 fascia -4.02 留 0.16m 挂臂净空，顶杆严格 y_top<=4.84<=4.86；
  //     中央水镇官旗东移 x=0.66、旗高收至 1.18m，流苏底 y=3.46 彻底高于悬赏板/急件板屋檐并避开中央吊灯底尖；方形主徽旗 fold<=0.012 防圆形纹章折皱！）
  const mezzBannerSpecs = [
    { x: -15.4, y: 4.08, z: -3.86, key: 'banner_chenglan_town',   w: 0.70, h: 1.40, fold: 0.044, phase: 0.7 },
    { x: -10.4, y: 4.36, z: -3.86, key: 'crest_adventurer_guild', w: 0.80, h: 0.84, fold: 0.012, phase: 1.8 },
    { x: 0.66,  y: 4.19, z: -3.86, key: 'banner_chenglan_town',   w: 0.62, h: 1.18, fold: 0.042, phase: 2.9 },
    { x: 10.4,  y: 4.36, z: -3.86, key: 'crest_adventurer_guild', w: 0.80, h: 0.84, fold: 0.012, phase: 4.0 },
    { x: 15.4,  y: 4.08, z: -3.86, key: 'banner_chenglan_town',   w: 0.70, h: 1.40, fold: 0.044, phase: 5.1 },
  ];
  for (let i = 0; i < mezzBannerSpecs.length; i++) {
    const mb = mezzBannerSpecs[i];
    const isCrestSquare = mb.key === 'crest_adventurer_guild';
    const ban = H.createHeraldicBannerMesh(tracker, {
      textureKey: mb.key,
      width: mb.w,
      height: mb.h,
      hemStyle: 'straight',
      pleats: isCrestSquare ? 2 : 3,
      foldDepth: mb.fold,
      withRod: false,
      withFringe: true,
      withBrackets: false,
      goldColor: 0xd8ad56,
      anchor: 'center',
    });
    // 独立前伸挂臂 0.17m（从 z=-3.86 稳固衔接至二层额板下挂托 z=-4.03），横杆宽度收至 width+0.14
    addCompactBannerRod(ban, {
      width: mb.w,
      height: mb.h,
      anchor: 'center',
      bracketDepth: 0.17,
      bracketMat: mats.forgedIron,
    });
    ban.position.set(mb.x, mb.y, mb.z);
    midGroup.add(ban);
    registerFabric(ban, mb.phase, isCrestSquare ? 0.16 : 0.40);
  }

  // 2f. 大厅东西两侧端墙官方挂旗（方形公会主徽旗 foldDepth=0.012 防折皱，全员紧凑横杆 width+0.14！）
  const sideWallBannerSpecs = [
    // 西侧端墙（x = -17.04，面朝厅内 +X，支架深 0.14m 稳固锚入西墙 -17.175）
    { x: -17.04, y: 6.72, z: 0.90,  rotY: Math.PI * 0.5,  key: 'crest_adventurer_guild', w: 0.96, h: 1.00, fold: 0.012, phase: 0.9 },
    { x: -17.04, y: 5.10, z: 4.72,  rotY: Math.PI * 0.5,  key: 'banner_chenglan_town',   w: 0.78, h: 1.56, fold: 0.046, phase: 2.1 },
    // 东侧端墙（x = +17.04，面朝厅内 -X，支架深 0.14m 稳固锚入东墙 +17.175）
    { x: 17.04,  y: 6.72, z: 0.30,  rotY: -Math.PI * 0.5, key: 'crest_adventurer_guild', w: 0.96, h: 1.00, fold: 0.012, phase: 3.3 },
    { x: 17.04,  y: 4.92, z: -2.55, rotY: -Math.PI * 0.5, key: 'banner_chenglan_town',   w: 0.82, h: 1.64, fold: 0.046, phase: 4.5 },
    { x: 17.04,  y: 5.10, z: 4.72,  rotY: -Math.PI * 0.5, key: 'banner_chenglan_town',   w: 0.78, h: 1.56, fold: 0.046, phase: 5.7 },
  ];
  for (let i = 0; i < sideWallBannerSpecs.length; i++) {
    const sb = sideWallBannerSpecs[i];
    const isCrestSquare = sb.key === 'crest_adventurer_guild';
    const sideBan = H.createHeraldicBannerMesh(tracker, {
      textureKey: sb.key,
      width: sb.w,
      height: sb.h,
      hemStyle: 'straight',
      pleats: isCrestSquare ? 2 : 3,
      foldDepth: sb.fold,
      withRod: false,
      withFringe: true,
      withBrackets: false,
      goldColor: 0xd8ad56,
      anchor: 'center',
    });
    addCompactBannerRod(sideBan, {
      width: sb.w,
      height: sb.h,
      anchor: 'center',
      bracketDepth: 0.14,
      bracketMat: mats.forgedIron,
    });
    sideBan.position.set(sb.x, sb.y, sb.z);
    sideBan.rotation.y = sb.rotY;
    midGroup.add(sideBan);
    registerFabric(sideBan, sb.phase, isCrestSquare ? 0.16 : 0.38);
  }

  // =========================================================================
  // 3. R4 橡木地板极柔深琥珀抛光薄泽（opacity <= 0.09，彻底杜绝水泥反光斑！）
  // =========================================================================
  const wetMirrors = [];
  const mirrorSpecs = [
    // 正门内侧极克制深琥珀擦蜡光泽
    { x: -13.25, z: 2.26, rx: 0.72, rz: 0.36, color: 0x6b4724, opacity: 0.08, seed: 21 },
    // 吧台前极柔和深琥珀麦酒微泽
    { x: -10.15, z: -2.86, rx: 0.80, rz: 0.38, color: 0x764f27, opacity: 0.09, seed: 37 },
    // 东侧休憩桌旁柔和暖木打蜡薄泽
    { x: 5.55, z: 2.48, rx: 0.70, rz: 0.34, color: 0x6c4a26, opacity: 0.07, seed: 53 },
  ];
  for (let i = 0; i < mirrorSpecs.length; i++) {
    const ms = mirrorSpecs[i];
    const m = H.createWetPuddleMirror(tracker, {
      radiusX: ms.rx,
      radiusZ: ms.rz,
      color: ms.color,
      opacity: ms.opacity,
      seed: ms.seed,
      ripples: false,
      alwaysRipple: false,
      y: 0.011,
    });
    m.position.set(ms.x, 0, ms.z);
    group.add(m);
    wetMirrors.push(m);
  }

  // =========================================================================
  // 4. R4 全场景建筑与既有家具底部接触阴影扎根（H.createContactShadowDecal）
  // =========================================================================

  // 4a. 7 根后墙巨型原木立柱石础
  for (let i = 0; i < trussXs.length; i++) {
    addContactShadow(trussXs[i], -5.58, 1.24, 1.18, 0.44, { shape: 'rect' });
  }

  // 4b. 粗石大壁炉石台与柴火堆
  addContactShadow(-6.4, -4.92, 4.35, 2.08, 0.48, { shape: 'rect' });
  addContactShadow(-8.05, -5.18, 1.65, 1.05, 0.40, { shape: 'rect' });

  // 4c. 悬赏委托公告板（主体底座 + 左右立柱脚撑）
  addContactShadow(-2.2, -4.4, 4.52, 1.32, 0.44, { shape: 'rect' });
  addContactShadow(-4.15, -4.4, 0.82, 1.22, 0.38, { shape: 'oval', y: 0.011 });
  addContactShadow(-0.25, -4.4, 0.82, 1.22, 0.38, { shape: 'oval', y: 0.011 });

  // 4d. 玛莎弧形橡木前台（主柜 + 左右折翼）+ 后方分类档案书架
  addContactShadow(4.8, -4.2, 4.88, 1.68, 0.48, { shape: 'rect' });
  addContactShadow(2.52, -4.55, 1.48, 1.42, 0.42, { shape: 'rect', rotY: 0.45 });
  addContactShadow(7.08, -4.55, 1.48, 1.42, 0.42, { shape: 'rect', rotY: -0.45 });
  addContactShadow(4.8, -5.65, 3.25, 0.98, 0.44, { shape: 'rect' });

  // 4e. 大酒桶吧台柜体 + 三只巨型酒桶木架
  addContactShadow(-10.0, -3.85, 4.58, 1.48, 0.46, { shape: 'rect' });
  [-11.28, -10.0, -8.72].forEach((kx) => {
    addContactShadow(kx, -5.15, 1.24, 1.32, 0.44, { shape: 'rect' });
  });

  // 4f. 3 套既有粗木长桌与 6 条长条凳
  const existingTables = [
    { x: -6.3, z: -3.25, rotY: 0.04, scale: 0.92 },
    { x: -3.6, z: 4.35, rotY: -0.05, scale: 1.0 },
    { x: 6.4, z: 4.35, rotY: 0.06, scale: 1.0 },
  ];
  for (let i = 0; i < existingTables.length; i++) {
    const tc = existingTables[i];
    const s = tc.scale;
    const c = Math.cos(tc.rotY);
    const sn = Math.sin(tc.rotY);
    addContactShadow(tc.x, tc.z, 3.25 * s, 1.48 * s, 0.46, { shape: 'rect', rotY: tc.rotY });
    [-0.86 * s, 0.86 * s].forEach((dz) => {
      addContactShadow(tc.x + sn * dz, tc.z + c * dz, 2.85 * s, 0.62 * s, 0.36, {
        shape: 'rect',
        rotY: tc.rotY,
      });
    });
  }

  // 4g. 衣帽架、北林武器架、4 处补给木箱麻袋堆
  addContactShadow(-14.6, -3.55, 0.96, 0.96, 0.42, { shape: 'oval' });
  addContactShadow(14.85, -3.55, 2.48, 0.92, 0.44, { shape: 'rect', rotY: -0.35 });
  const existingSupplies = [
    { x: -13.0, z: -4.82, s: 1.0 },
    { x: 16.05, z: -4.75, s: 0.88 },
    { x: 14.5, z: 3.48, s: 0.85 },
    { x: -13.4, z: 3.68, s: 0.9 },
  ];
  for (let i = 0; i < existingSupplies.length; i++) {
    const sp = existingSupplies[i];
    addContactShadow(sp.x, sp.z, 2.1 * sp.s, 1.45 * sp.s, 0.44, { shape: 'oval' });
  }

  // 4h. 中央绯红迎宾长毯（x ∈ [-14.2, 14.2], z ∈ [-1.05, 1.95]）南北两侧柔和接地影带
  for (let i = 0; i < 5; i++) {
    const segX = -11.36 + i * 5.68;
    addContactShadow(segX, -1.12, 5.95, 0.36, 0.28, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, 2.02, 5.95, 0.36, 0.28, { shape: 'rect', y: 0.007 });
  }
  addContactShadow(-14.32, 0.45, 0.48, 3.16, 0.26, { shape: 'rect', y: 0.007 });
  addContactShadow(14.32, 0.45, 0.48, 3.16, 0.26, { shape: 'rect', y: 0.007 });

  // 4i. 主角希尔维亚双靴柔和双层强接地阴影（与地面橡木圆茶桌同源暖褐光照阴影体系，严格高于 0.012m 红毯面绝不穿透/发虚！）
  const playerShadowGroup = new THREE.Group();
  playerShadowGroup.name = 'sylvia_dual_layer_ground_shadow';
  playerShadowGroup.position.set(0.4, 0, 0.7);
  // 外层柔和环境投影（微偏暖光投射方向，匹配茶桌接触阴影色温 0x160e08）
  const pPenumbra = H.createContactShadowDecal(tracker, {
    w: 1.68,
    d: 0.88,
    opacity: 0.46,
    y: 0.021,
    shape: 'oval',
    color: 0x160e08,
  });
  pPenumbra.position.set(0.08, 0.021, -0.05);
  pPenumbra.renderOrder = 2;
  // 内层紧实靴底接触 AO 核心 + 左右双靴独立接触暗核
  const pCore = H.createContactShadowDecal(tracker, {
    w: 0.98,
    d: 0.44,
    opacity: 0.58,
    y: 0.023,
    shape: 'oval',
    color: 0x120a05,
  });
  pCore.position.set(0, 0.023, 0.0);
  pCore.renderOrder = 2;
  const pBootL = H.createContactShadowDecal(tracker, {
    w: 0.42,
    d: 0.26,
    opacity: 0.54,
    y: 0.024,
    shape: 'oval',
    color: 0x0f0804,
  });
  pBootL.position.set(-0.17, 0.024, 0.02);
  pBootL.renderOrder = 2;
  const pBootR = H.createContactShadowDecal(tracker, {
    w: 0.42,
    d: 0.26,
    opacity: 0.54,
    y: 0.024,
    shape: 'oval',
    color: 0x0f0804,
  });
  pBootR.position.set(0.17, 0.024, -0.01);
  pBootR.renderOrder = 2;
  playerShadowGroup.add(pPenumbra, pCore, pBootL, pBootR);
  group.add(playerShadowGroup);

  // =========================================================================
  // 5. R7 零 GC 动态帧更新（室内气流轻拂公会垂旗与窗帷 + 湿润地板随昼夜微调 + 同步主角双靴强接地影）
  // =========================================================================
  const draftEnv = { windStrength: 0.22 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.32;
    const n = swayingFabrics.length;
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;

    for (let i = start; i < n; i += stride) {
      const item = swayingFabrics[i];
      draftEnv.windStrength = baseDraft * item.draftScale;
      item.handle.update(elapsed + item.phase, draftEnv);
    }

    for (let i = 0; i < wetMirrors.length; i++) {
      wetMirrors[i].update(elapsed, env);
    }

    // 精准同步主角脚底双层接地阴影（支持自由探索移动）
    if (env && typeof env.playerX === 'number' && typeof env.playerZ === 'number') {
      playerShadowGroup.position.set(env.playerX, 0, env.playerZ);
    }

    frameTick++;
  }

  function dispose() {
    swayingFabrics.length = 0;
    wetMirrors.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}

return { "enhanceNear": enhanceNear };
  })(),
  props: (function(){
'use strict';
/**
 * js/world3d/layers/chenglan_guild/props.js
 * 区域 8 · 澄岚镇冒险者公会大厅（chenglan_guild）英雄级器物、壁炉柔和火焰与原著微交互层
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R4 + R5 + R6 + R7 + R8 + 1080p 实机纠偏）：
 * 1. 无损可逆替换粗糙硬圆锥火焰：精准定位 chenglan_guild.js 中壁炉硬圆锥火焰、餐桌与双吊灯硬圆锥烛火，
 *    临时隐藏（dispose 100% 复原），原位替换为多层次柔和体积壁炉火苗、炽热炭床、72 粒升腾火星（Points）
 *    与车床泪滴状柔和烛焰 + 暖琥珀光晕。
 * 2. R5 英雄级招牌物 ①：高悬铁艺双层大吊灯增强组（LatheGeometry 链环+双层锻铁轮毂+20 支滴蜡白烛与暖焰，
 *    零新增 PointLight！高悬中央拱顶不挡四机位视线，投下地面柔和暖光池）。
 * 3. R5 英雄级招牌物 ②：精雕委托任务木板强化架（高精火漆羊皮委托单 CanvasTexture + 悬垂铜铃 + 旁侧挂剑架
 *    + 魔兽舆图/荣誉徽章巴洛克画框 H.createOrnateFramePainting，withPointLight: false）。
 * 4. R5 英雄级招牌物 ③：酒杯账本橡木圆桌组（车床橡木桌凳 + LatheGeometry 锡制麦酒杯与琥珀泡沫酒液/酒壶
 *    + H.createDetailedBookstack 公会出纳账本与羽毛笔墨水瓶 + H.createTeaServiceSet 玛莎待客热茶点心盘）。
 * 5. R5 辅助灯具：2 盏雕花落地锻铁烛台（H.createCarvedLanternPost，withLight: false）。
 * 6. R6 次级烟火气：墙角橡木酒桶组 + 二层木栏与墙角绿植/干花槽（H.createLayeredFoliageCluster）+
 *    自然地面散落（H.createGroundScatterCluster：过期委托单/炭灰碎石/澄岚落叶）。
 * 7. R8 原著剧情 [E] 微交互（2 处，间距 >= 3.1m 避开所有既有 5 交互与 3 出口，零 AI 腔轻小说口吻）。
 */

const QUEST_RACK_LINES = [
  '霜狼与雪鹿两张委托单钉在一块，右下角还盖着玛莎大姐那枚略微歪斜的橡木章——“三天内交差，过期作废”。她连最后那句“死了自负”都念得像报菜名一样顺口。',
  '角落压着一张新贴的寒雾冰蓝草采摘单，赏金标得比上周高了三成。药师铺大概又被北林深处的寒流冻坏了存货，明天练完剑顺路去溪口摘一捆好了。',
  '护送商队去雪松驿的羊皮单边角已经卷了起来，旁边用炭笔添了一行小字：“近日林中常有独行剑士清野，外围已无狼患，护卫费酌情减半。”……看来“北林哑巴幽灵”的传闻，连商队都听说了。',
  '最底下压着一张寻回遗失行囊的旧委托，红火漆印早裂开了细纹。铜级铭牌虽然接不了金级大单，不过胜在清静省心，也不必和人凑什么小队。',
];

const LEDGER_TABLE_LINES = [
  '摊开的旧账本里密密麻麻记着近半年的赏金流水，墨迹在“霜脊影豺耳尖”那一行顿了一笔，旁边括注着“铜级·渔·单人交割”。玛莎大姐记账倒是真仔细。',
  '旁边的锡制麦酒杯还剩小半杯琥珀色的酒液，泡沫早散得差不多了。大概是哪支刚从北林回来的小队急着去柜台领赏，连杯子都忘在桌沿。',
  '桌角摆着玛莎顺手搁下的热红茶和两块蜂蜜麦饼，壶嘴正冒着细细的白气。比起大厅里喧闹的麦酒味，还是安安静静喝口热茶更合心意。',
  '账本夹页里夹着一张皱巴巴的北境风雪日程表，末尾标注着赫兰方向的商路近来少了半数车队。……等在澄岚再把步法练稳些，迟早也得往更北边去看看吧。',
];

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// 共享急件卡片元数据（2D 贴图与 3D 火漆蜡封 100% 同源 UV 换算，绝不错位重影！）
const QUEST_RACK_CARDS = [
  {
    x: 274, y: 366, w: 416, h: 360, rot: -0.035,
    bg: '#f5e7c9', band: '#8c1d24', title: '北林魔兽清剿',
    lines: ['目标：霜狼群 / 雪角鹿', '交割：狼耳与冰鹿角', '赏金：18 枚银币'],
    stamp: '三日内交差', sealKey: 'waxRed',
  },
  {
    x: 748, y: 374, w: 416, h: 356, rot: 0.03,
    bg: '#eef2dc', band: '#1b5e36', title: '寒雾药草采集',
    lines: ['目标：冰蓝草五束', '要求：带晨露霜纹', '赏金：12 枚银币'],
    stamp: '急需鲜株', sealKey: 'waxGreen',
  },
  {
    x: 280, y: 766, w: 420, h: 354, rot: 0.025,
    bg: '#f6ebd4', band: '#9a4a0c', title: '北境商队护卫',
    lines: ['路线：澄岚 → 雪松驿', '备注：外围狼患已清', '赏金：25 银附热酒'],
    stamp: '拂晓启程', sealKey: 'waxAmber',
  },
  {
    x: 746, y: 770, w: 414, h: 348, rot: -0.04,
    bg: '#ece1c6', band: '#244780', title: '寻回遗失行李',
    lines: ['失主：东水桥货郎', '特征：蓝布铜扣旅囊', '赏金：6 枚银币'],
    stamp: '铜级可接', sealKey: 'waxBlue',
  },
];

/** 1024×1024 超清急件与散工悬赏小黑板/木架贴图（高辨识度粗体字、火漆压纸微影与玛莎红章） */
function createQuestRackBoardTex(THREE, tracker) {
  const c = makeSafeCanvas(1024, 1024);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  // 深色岁橡木背板与暗石板底
  const bg = g.createLinearGradient(0, 0, 0, 1024);
  bg.addColorStop(0, '#3d2618');
  bg.addColorStop(0.5, '#2e1d13');
  bg.addColorStop(1, '#23150d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 1024, 1024);

  // 细木拼缝与深青石板内嵌
  g.fillStyle = '#1e242b';
  g.fillRect(36, 134, 952, 854);
  g.strokeStyle = 'rgba(214, 174, 88, 0.35)';
  g.lineWidth = 3;
  g.strokeRect(42, 140, 940, 842);

  g.strokeStyle = '#d4a64a';
  g.lineWidth = 12;
  g.strokeRect(18, 18, 988, 988);

  // 顶栏木刻铭文
  g.fillStyle = '#20120a';
  g.fillRect(42, 34, 940, 88);
  g.strokeStyle = '#d8ad56';
  g.lineWidth = 4;
  g.strokeRect(42, 34, 940, 88);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fef08a';
  g.font = 'bold 46px "Noto Serif SC", "Microsoft YaHei", Georgia, serif';
  g.fillText('✦ 澄岚支部 · 今日急件与散工榜 ✦', 512, 78);

  for (let i = 0; i < QUEST_RACK_CARDS.length; i++) {
    const cd = QUEST_RACK_CARDS[i];
    g.save();
    g.translate(cd.x, cd.y);
    g.rotate(cd.rot);
    g.shadowColor = 'rgba(8, 4, 2, 0.52)';
    g.shadowBlur = 18;
    g.fillStyle = cd.bg;
    g.fillRect(-cd.w * 0.5, -cd.h * 0.5, cd.w, cd.h);
    g.shadowBlur = 0;

    g.strokeStyle = '#7c5d38';
    g.lineWidth = 4;
    g.strokeRect(-cd.w * 0.5 + 8, -cd.h * 0.5 + 8, cd.w - 16, cd.h - 16);

    // 标题色带
    g.fillStyle = cd.band;
    g.fillRect(-cd.w * 0.5 + 18, -cd.h * 0.5 + 24, cd.w - 36, 62);
    g.fillStyle = '#fffbeb';
    g.textAlign = 'center';
    g.font = 'bold 38px "Noto Serif SC", "Microsoft YaHei", Georgia, serif';
    g.fillText(cd.title, 0, -cd.h * 0.5 + 56);

    // 清晰大号正文条款
    g.fillStyle = '#24140a';
    g.textAlign = 'left';
    g.font = 'bold 30px "Microsoft YaHei", sans-serif';
    for (let l = 0; l < cd.lines.length; l++) {
      g.fillText(cd.lines[l], -cd.w * 0.5 + 28, -46 + l * 50);
    }

    // 玛莎斜盖木章
    g.save();
    g.translate(-52, cd.h * 0.5 - 52);
    g.rotate(-0.10);
    g.strokeStyle = 'rgba(153, 27, 27, 0.80)';
    g.lineWidth = 3.5;
    g.strokeRect(-90, -24, 180, 48);
    g.fillStyle = 'rgba(153, 27, 27, 0.88)';
    g.textAlign = 'center';
    g.font = 'bold 26px "Microsoft YaHei", serif';
    g.fillText(cd.stamp, 0, 2);
    g.restore();

    // 右下角仅留极微妙的 3D 火漆压纸软影（彻底去除 2D 实心彩圆，告别双糖豆重影！）
    const sx = cd.w * 0.5 - 58;
    const sy = cd.h * 0.5 - 52;
    const sealShadow = g.createRadialGradient(sx + 3, sy + 4, 4, sx + 2, sy + 3, 34);
    sealShadow.addColorStop(0.0, 'rgba(36, 20, 10, 0.34)');
    sealShadow.addColorStop(0.65, 'rgba(36, 20, 10, 0.14)');
    sealShadow.addColorStop(1.0, 'rgba(36, 20, 10, 0.0)');
    g.fillStyle = sealShadow;
    g.beginPath();
    g.arc(sx + 2, sy + 3, 34, 0, Math.PI * 2);
    g.fill();

    // 顶部黄铜图钉
    g.fillStyle = '#d8ad56';
    g.beginPath();
    g.arc(0, -cd.h * 0.5 + 18, 10, 0, Math.PI * 2);
    g.fill();

    g.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chenglan_guild_layer_props';

  const restorers = [];
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  function cloneTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const darkOakMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('dark').map, 1.4, 1.4)
    : null;
  const warmOakMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('warm').map, 1.5, 1.5)
    : null;

  const mats = {
    darkOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x472d1c,
      map: darkOakMap,
      bumpMap: walnutBump,
      bumpScale: 0.016,
      roughnessMap: walnutRough,
      roughness: 0.68,
      metalness: 0.05,
    })),
    warmOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x764d2f,
      map: warmOakMap,
      bumpMap: walnutBump,
      bumpScale: 0.014,
      roughnessMap: walnutRough,
      roughness: 0.62,
      metalness: 0.05,
    })),
    barrelOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x623d23,
      bumpMap: walnutBump,
      bumpScale: 0.022,
      roughness: 0.74,
      metalness: 0.04,
    })),
    stoneBase: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7a6f62,
      bumpMap: ashlarBump,
      bumpScale: 0.028,
      roughness: 0.86,
      metalness: 0.04,
    })),
    forgedIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x20252f,
      bumpMap: ironBump,
      bumpScale: 0.018,
      roughnessMap: ironRough,
      roughness: 0.40,
      metalness: 0.86,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8ad56,
      roughness: 0.27,
      metalness: 0.88,
    })),
    copper: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb96c3c,
      roughness: 0.34,
      metalness: 0.84,
    })),
    pewter: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xaab4c0,
      roughness: 0.30,
      metalness: 0.86,
    })),
    steel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd2dce8,
      roughness: 0.22,
      metalness: 0.92,
    })),
    leather: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2a19,
      roughness: 0.80,
      metalness: 0.04,
    })),
    waxIvory: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfbf2da,
      roughness: 0.56,
      metalness: 0.02,
    })),
    aleAmber: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc26e1a,
      emissive: new THREE.Color(0x5c2b06),
      emissiveIntensity: 0.24,
      roughness: 0.12,
      clearcoat: 0.95,
      transparent: true,
      opacity: 0.90,
    })),
    aleFoam: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8e7,
      roughness: 0.72,
    })),
    waxRed: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa61d24,
      roughness: 0.38,
      metalness: 0.08,
    })),
    waxGreen: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x166534,
      roughness: 0.40,
      metalness: 0.08,
    })),
    waxAmber: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.38,
      metalness: 0.10,
    })),
    waxBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e40af,
      roughness: 0.40,
      metalness: 0.10,
    })),
    flameCore: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfff3c4,
      transparent: true,
      opacity: 0.96,
    })),
    flameOuter: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffa638,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  };

  // 柔和泪滴状烛焰车床几何（取代硬圆锥烛火）
  const teardropPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.020, 0.016),
    new THREE.Vector2(0.028, 0.044),
    new THREE.Vector2(0.022, 0.082),
    new THREE.Vector2(0.010, 0.118),
    new THREE.Vector2(0.001, 0.145),
  ];
  const teardropGeo = tracker.geo(new THREE.LatheGeometry(teardropPts, 10));
  const softCandleHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex || null,
    color: 0xffc864,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const animatedFlames = [];
  function createSoftCandleFlame(scale = 1.0, phase = 0) {
    const fg = new THREE.Group();
    const core = new THREE.Mesh(teardropGeo, mats.flameCore);
    core.scale.setScalar(0.68 * scale);
    const outer = new THREE.Mesh(teardropGeo, mats.flameOuter);
    outer.scale.set(1.05 * scale, 1.12 * scale, 1.05 * scale);
    outer.position.y = -0.006 * scale;
    fg.add(core, outer);
    if (glowDiscTex) {
      const sp = new THREE.Sprite(softCandleHaloMat);
      sp.position.y = 0.065 * scale;
      sp.scale.set(0.42 * scale, 0.42 * scale, 1);
      fg.add(sp);
    }
    animatedFlames.push({ group: fg, core, outer, phase, baseScale: scale });
    return fg;
  }

  // =========================================================================
  // 1. 1080p 审图纠偏：无损可逆替换壁炉硬圆锥火焰 & 吊灯/餐桌硬圆锥烛火
  //    dispose() 100% 卸除替换体并恢复 chenglan_guild.js 原始网格可见性
  // =========================================================================
  const hearthFirePos = new THREE.Vector3(-6.4, 0, -5.32);

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    let flameIdx = 0;

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry || !obj.material) return;
      if (obj.geometry.type !== 'ConeGeometry' || !obj.material.isMeshBasicMaterial) return;
      obj.getWorldPosition(tmpW);

      // (a) 粗石大壁炉内部 3 个硬圆锥火焰 (-6.4, ~0.52, ~-5.32)
      if (
        Math.abs(tmpW.x - (-6.4)) < 0.65 &&
        tmpW.y > 0.1 && tmpW.y < 1.15 &&
        Math.abs(tmpW.z - (-5.30)) < 0.65
      ) {
        const prevVis = obj.visible;
        obj.visible = false;
        restorers.push(() => { obj.visible = prevVis; });
        return;
      }

      // (b) 3 处木桌蜡烛 & 2 盏统一系列侧吊灯的硬圆锥烛火 → 原位替换为柔和泪滴烛焰 + 暖光晕
      const isTableCandle = tmpW.y > 0.85 && tmpW.y < 1.55;
      const isChandelierCandle = tmpW.y > 5.0 && tmpW.y < 7.0;
      if ((isTableCandle || isChandelierCandle) && obj.parent) {
        const prevVis = obj.visible;
        obj.visible = false;
        const replacement = createSoftCandleFlame(isChandelierCandle ? 0.98 : 0.86, flameIdx * 1.17);
        replacement.position.copy(obj.position);
        replacement.position.y -= isChandelierCandle ? 0.055 : 0.048;
        obj.parent.add(replacement);
        restorers.push(() => {
          if (replacement.parent) replacement.parent.remove(replacement);
          obj.visible = prevVis;
        });
        flameIdx++;
      }
    });
  }

  // 多层次柔和壁炉火焰 + 炽热余烬炭床 + 升腾暖金火星微粒（R7，零新增 PointLight）
  const hearthFireGroup = new THREE.Group();
  hearthFireGroup.position.copy(hearthFirePos);
  group.add(hearthFireGroup);

  const hearthFireShaderMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uHeat: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = sin(uTime * 5.8 + p.y * 4.5 + p.x * 3.0) * 0.08 * uv.y;
        p.x += sway;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uHeat;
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
        float dx = (uv.x - 0.5) * 2.0;
        float n1 = noise(vec2(uv.x * 4.2, uv.y * 3.6 - uTime * 3.2));
        float n2 = noise(vec2(uv.x * 8.6 + 2.1, uv.y * 7.2 - uTime * 5.4));
        float turb = (n1 * 0.62 + n2 * 0.38) - 0.45;
        float widthMask = 1.0 - smoothstep(0.08, 0.92 - uv.y * 0.58, abs(dx + turb * 0.46));
        float heightMask = smoothstep(0.0, 0.16, uv.y) * smoothstep(1.0, 0.22, uv.y + turb * 0.28);
        float core = widthMask * heightMask;
        vec3 deepCol = vec3(0.95, 0.26, 0.05);
        vec3 midCol = vec3(1.0, 0.58, 0.14);
        vec3 hotCol = vec3(1.0, 0.94, 0.68);
        vec3 col = mix(deepCol, midCol, smoothstep(0.15, 0.65, core));
        col = mix(col, hotCol, smoothstep(0.58, 0.95, core * (1.1 - uv.y * 0.55)));
        float alpha = clamp(core * 0.92 * uHeat, 0.0, 0.95);
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  // 3 层交叉柔和火舌片（正面与双斜角，任意镜头均蓬松立体）
  const flameRibbonSpecs = [
    { x: 0, y: 0.64, z: 0.05, w: 1.28, h: 1.18, ry: 0 },
    { x: -0.18, y: 0.56, z: 0.0, w: 0.92, h: 0.96, ry: 0.48 },
    { x: 0.18, y: 0.56, z: 0.0, w: 0.92, h: 0.96, ry: -0.48 },
  ];
  for (let i = 0; i < flameRibbonSpecs.length; i++) {
    const fr = flameRibbonSpecs[i];
    const m = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(fr.w, fr.h, 4, 8)), hearthFireShaderMat);
    m.position.set(fr.x, fr.y, fr.z);
    m.rotation.y = fr.ry;
    hearthFireGroup.add(m);
  }

  // 炽热木炭余烬床（8 颗发光炭块 + 柔软底火晕光）
  const emberCoalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2b140a,
    emissive: new THREE.Color(0xff5a18),
    emissiveIntensity: 1.55,
    roughness: 0.88,
  }));
  const coalGeo = tracker.geo(new THREE.DodecahedronGeometry(0.11, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = 0.14 + (i % 3) * 0.14;
    const coal = new THREE.Mesh(coalGeo, emberCoalMat);
    coal.position.set(Math.cos(a) * r, 0.12 + (i % 2) * 0.04, Math.sin(a) * r * 0.55);
    coal.scale.set(1.25, 0.65, 1.0);
    hearthFireGroup.add(coal);
  }

  let hearthCoreSpriteMat = null;
  if (glowDiscTex) {
    hearthCoreSpriteMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffa43c,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const hearthGlow = new THREE.Sprite(hearthCoreSpriteMat);
    hearthGlow.position.set(0, 0.68, 0.18);
    hearthGlow.scale.set(2.3, 1.8, 1);
    hearthFireGroup.add(hearthGlow);
  }

  // R7 壁炉口升腾细碎暖金火星微粒系统（THREE.Points，零每帧 GC）
  const sparkCount = isSoftware ? 46 : 72;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkVel = new Float32Array(sparkCount * 3);
  const sparkLife = new Float32Array(sparkCount);
  const sparkPhase = new Float32Array(sparkCount);
  let sparkSeed = 61903;
  const nextSparkRng = () => {
    sparkSeed = (sparkSeed * 1664525 + 1013904223) >>> 0;
    return sparkSeed / 4294967296;
  };
  function resetSpark(i, randomY) {
    const i3 = i * 3;
    sparkPos[i3] = (nextSparkRng() - 0.5) * 1.15;
    sparkPos[i3 + 1] = randomY ? 0.25 + nextSparkRng() * 2.6 : 0.22 + nextSparkRng() * 0.28;
    sparkPos[i3 + 2] = (nextSparkRng() - 0.5) * 0.42 + 0.12;
    sparkVel[i3] = (nextSparkRng() - 0.5) * 0.22;
    sparkVel[i3 + 1] = 0.55 + nextSparkRng() * 0.85;
    sparkVel[i3 + 2] = 0.08 + nextSparkRng() * 0.18;
    sparkLife[i] = randomY ? nextSparkRng() * 2.2 : 1.6 + nextSparkRng() * 1.4;
    sparkPhase[i] = nextSparkRng() * Math.PI * 2;
  }
  for (let i = 0; i < sparkCount; i++) resetSpark(i, true);

  const sparkGeo = tracker.geo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  let sparkSoftTex = glowDiscTex || null;
  const scCv = makeSafeCanvas(64, 64);
  if (scCv) {
    const scG = scCv.getContext('2d');
    if (scG) {
      const rg = scG.createRadialGradient(32, 32, 0, 32, 32, 31);
      rg.addColorStop(0.0, 'rgba(255,248,210,1)');
      rg.addColorStop(0.35, 'rgba(255,204,98,0.62)');
      rg.addColorStop(1.0, 'rgba(255,140,40,0)');
      scG.fillStyle = rg;
      scG.fillRect(0, 0, 64, 64);
      const t = new THREE.CanvasTexture(scCv);
      if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      sparkSoftTex = tracker.tex(t);
    }
  }
  const sparkMat = tracker.mat(new THREE.PointsMaterial({
    map: sparkSoftTex,
    color: 0xffe2a4,
    size: 0.055,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  hearthFireGroup.add(sparkPoints);

  // =========================================================================
  // 2. R5 英雄级招牌物 ①：同系列「锻铁 + 暖金雕花 + 车床垂饰尖」中央双层主吊灯（零新增 PointLight！）
  //    与 chenglan_guild.js 左右吊灯 100% 同风格同系，彻底替换低模灰八面体！
  // =========================================================================
  const grandChandelier = new THREE.Group();
  grandChandelier.name = 'guild_hero_double_tier_chandelier';
  grandChandelier.position.set(-0.15, 5.38, -0.65);
  group.add(grandChandelier);

  // 车床锻铁主轴 + 精雕锻铁/黄铜车床垂饰尖 + 垂吊铁链环直抵屋脊横梁
  const stemPts = [
    new THREE.Vector2(0.002, -0.34),
    new THREE.Vector2(0.060, -0.24),
    new THREE.Vector2(0.036, -0.14),
    new THREE.Vector2(0.135, -0.02),
    new THREE.Vector2(0.110, 0.14),
    new THREE.Vector2(0.062, 0.32),
    new THREE.Vector2(0.108, 0.52),
    new THREE.Vector2(0.066, 0.74),
    new THREE.Vector2(0.044, 1.08),
    new THREE.Vector2(0.002, 1.16),
  ];
  const stemMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stemPts, 16)), mats.forgedIron);
  const crownCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.135, 0.022, 8, 18)), mats.brass);
  crownCollar.rotation.x = Math.PI * 0.5;
  crownCollar.position.y = 0.04;
  // 精雕车床宝葫芦垂饰尖（彻底替代哑灰八面体！）
  const finialPts = [
    new THREE.Vector2(0.001, -0.44),
    new THREE.Vector2(0.016, -0.36),
    new THREE.Vector2(0.012, -0.31),
    new THREE.Vector2(0.056, -0.22),
    new THREE.Vector2(0.072, -0.14),
    new THREE.Vector2(0.042, -0.06),
    new THREE.Vector2(0.064, 0.0),
    new THREE.Vector2(0.002, 0.02),
  ];
  const centerFinial = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(finialPts, 16)), mats.forgedIron);
  centerFinial.position.y = -0.32;
  const finialRingTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.064, 0.012, 6, 16)), mats.brass);
  finialRingTop.rotation.x = Math.PI * 0.5;
  finialRingTop.position.y = -0.32;
  const finialRingMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.073, 0.010, 6, 16)), mats.brass);
  finialRingMid.rotation.x = Math.PI * 0.5;
  finialRingMid.position.y = -0.46;
  const finialTipBead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 10, 8)), mats.brass);
  finialTipBead.position.y = -0.77;
  grandChandelier.add(stemMesh, crownCollar, centerFinial, finialRingTop, finialRingMid, finialTipBead);

  // 铁链环直达屋脊 (y_local = 1.2..8.2 => world y = 6.58..13.58)
  const linkGeo = tracker.geo(new THREE.TorusGeometry(0.062, 0.016, 6, 12));
  const linkCount = 30;
  const linkInst = new THREE.InstancedMesh(linkGeo, mats.forgedIron, linkCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < linkCount; i++) {
    dummy.position.set(0, 1.22 + i * 0.23, 0);
    dummy.rotation.set(0, (i % 2) * (Math.PI * 0.5), 0);
    dummy.scale.set(0.82, 1.35, 0.82);
    dummy.updateMatrix();
    linkInst.setMatrixAt(i, dummy.matrix);
  }
  linkInst.instanceMatrix.needsUpdate = true;
  grandChandelier.add(linkInst);

  // 双层锻铁暖金雕花轮毂 + 黄铜车床垂饰小坠（下层 R=1.24 含 10 支滴蜡白烛，上层 R=0.74 含 6 支滴蜡白烛）
  const saucerGeo = tracker.geo(new THREE.CylinderGeometry(0.088, 0.056, 0.026, 10));
  const candleStickGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.22, 8));
  const waxDripGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.005, 0.09, 6));
  const rivetKnobGeo = tracker.geo(new THREE.SphereGeometry(0.022, 6, 6));
  const smallDropPts = [
    new THREE.Vector2(0.001, -0.075),
    new THREE.Vector2(0.012, -0.055),
    new THREE.Vector2(0.024, -0.024),
    new THREE.Vector2(0.014, 0.018),
    new THREE.Vector2(0.001, 0.032),
  ];
  const brassDropGeo = tracker.geo(new THREE.LatheGeometry(smallDropPts, 10));

  function buildChandelierTier(radius, yPos, candleCount, spokeCount, phaseOffset) {
    const rim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius, 0.048, 10, 32)),
      mats.forgedIron
    );
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = yPos;
    const brassFilletTop = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius + 0.038, 0.014, 6, 32)),
      mats.brass
    );
    brassFilletTop.rotation.x = Math.PI * 0.5;
    brassFilletTop.position.y = yPos + 0.032;
    const brassFilletBot = brassFilletTop.clone();
    brassFilletBot.position.y = yPos - 0.032;
    grandChandelier.add(rim, brassFilletTop, brassFilletBot);

    // 放射辐条、暖金卷纹雕花与斜吊铁索
    const spokeGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.020, radius, 6));
    spokeGeo.rotateZ(Math.PI * 0.5);
    const guyLen = Math.hypot(radius * 0.94, 1.04 - yPos);
    const guyGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, guyLen, 6));
    for (let s = 0; s < spokeCount; s++) {
      const a = (s / spokeCount) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const sp = new THREE.Mesh(spokeGeo, mats.forgedIron);
      sp.position.set(ca * radius * 0.5, yPos, sa * radius * 0.5);
      sp.rotation.y = -a;
      const scrollCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.14, yPos + 0.06, sa * 0.14),
        new THREE.Vector3(ca * radius * 0.48, yPos + 0.20, sa * radius * 0.48),
        new THREE.Vector3(ca * radius * 0.86, yPos + 0.04, sa * radius * 0.86),
      ]);
      const scroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 10, 0.012, 6, false)), mats.brass);
      grandChandelier.add(sp, scroll);

      const guy = new THREE.Mesh(guyGeo, mats.forgedIron);
      guy.position.set(ca * radius * 0.47, (yPos + 1.04) * 0.5, sa * radius * 0.47);
      const dx = -ca * radius * 0.94;
      const dy = 1.04 - yPos;
      const dz = -sa * radius * 0.94;
      guy.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(dx, dy, dz).normalize()
      );
      grandChandelier.add(guy);
    }

    // 滴蜡白烛 + 黄铜烛盘 + 柔和跃动暖焰精灵 + 烛盘下方淡冰晶小坠
    for (let c = 0; c < candleCount; c++) {
      const a = (c / candleCount) * Math.PI * 2;
      const cx = Math.cos(a) * radius;
      const cz = Math.sin(a) * radius;

      const saucer = new THREE.Mesh(saucerGeo, mats.brass);
      saucer.position.set(cx, yPos + 0.055, cz);
      const stick = new THREE.Mesh(candleStickGeo, mats.waxIvory);
      const hScale = 0.88 + (c % 3) * 0.12;
      stick.scale.set(1, hScale, 1);
      stick.position.set(cx, yPos + 0.065 + 0.11 * hScale, cz);
      const drip = new THREE.Mesh(waxDripGeo, mats.waxIvory);
      drip.position.set(cx + Math.cos(a) * 0.034, yPos + 0.14, cz + Math.sin(a) * 0.034);
      const rivet = new THREE.Mesh(rivetKnobGeo, mats.brass);
      rivet.position.set(Math.cos(a) * (radius + 0.048), yPos, Math.sin(a) * (radius + 0.048));
      const brassDrop = new THREE.Mesh(brassDropGeo, mats.brass);
      brassDrop.position.set(cx, yPos - 0.075, cz);

      const flame = createSoftCandleFlame(0.90, phaseOffset + c * 0.82);
      flame.position.set(cx, yPos + 0.065 + 0.22 * hScale, cz);
      grandChandelier.add(saucer, stick, drip, rivet, brassDrop, flame);
    }
  }

  buildChandelierTier(1.24, 0.0, 10, 5, 0.5);
  buildChandelierTier(0.74, 0.50, 6, 4, 2.3);

  // 3 处吊灯投射于中央绯红迎宾长毯上的克制柔和暖光池（置于 y = 0.015，renderOrder = 0，绝不冲淡主角脚底双层接地影！）
  const floorWarmPools = [];
  if (glowDiscTex) {
    const poolGeo = tracker.geo(new THREE.CircleGeometry(2.65, 28));
    poolGeo.rotateX(-Math.PI * 0.5);
    const poolCoords = [
      { x: -5.15, z: -0.65, scale: 0.90, baseOp: 0.11, phase: 0.4 },
      { x: -0.15, z: -0.65, scale: 1.05, baseOp: 0.12, phase: 1.7 },
      { x: 4.55, z: -0.65, scale: 0.90, baseOp: 0.11, phase: 3.1 },
    ];
    for (let i = 0; i < poolCoords.length; i++) {
      const pc = poolCoords[i];
      const pMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: glowDiscTex,
        color: 0xffcf78,
        transparent: true,
        opacity: pc.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const pMesh = new THREE.Mesh(poolGeo, pMat);
      pMesh.position.set(pc.x, 0.015, pc.z);
      pMesh.scale.setScalar(pc.scale);
      pMesh.renderOrder = 0;
      group.add(pMesh);
      floorWarmPools.push({ mat: pMat, baseOp: pc.baseOp, phase: pc.phase });
    }
  }

  // =========================================================================
  // 3. R5 英雄级招牌物 ②：1024×1024 超清急件小黑板委托架 + 悬垂铜铃 + 精工双刃挂剑架 + 荣誉画框
  //    右移并抬高板面至 (1.44, y=1.98, -3.82)，完全避开主角站位遮挡、字迹清晰锐利！
  // =========================================================================
  const questRackGroup = new THREE.Group();
  questRackGroup.name = 'guild_hero_quest_rack';
  questRackGroup.position.set(1.44, 0, -3.82);
  questRackGroup.rotation.y = -0.10;
  group.add(questRackGroup);

  questRackGroup.add(H.createContactShadowDecal(tracker, {
    w: 2.15,
    d: 1.08,
    opacity: 0.46,
    shape: 'rect',
    y: 0.009,
  }));

  // 雕花立柱、暖灰阶梯石柱础与铜边小雨檐（配合抬高后的急件板高度 y = 1.98）
  [-0.78, 0.78].forEach((px) => {
    const stoneFootBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.12, 0.66)), mats.stoneBase);
    stoneFootBot.position.set(px, 0.06, 0);
    const stoneFootTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.12, 0.56)), mats.stoneBase);
    stoneFootTop.position.set(px, 0.17, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 2.86, 0.14)), mats.darkOak);
    post.position.set(px, 1.54, 0);
    post.castShadow = true;
    const ironCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.10, 0.18)), mats.forgedIron);
    ironCollar.position.set(px, 0.44, 0);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.065, 10, 8)), mats.brass);
    finial.position.set(px, 3.04, 0);
    questRackGroup.add(stoneFootBot, stoneFootTop, post, ironCollar, finial);
  });

  const rackBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 1.72, 0.10)), mats.darkOak);
  rackBack.position.set(0, 1.98, 0);
  rackBack.castShadow = true;
  const rackLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.09, 0.28)), mats.warmOak);
  rackLedge.position.set(0, 1.10, 0.07);
  const rackHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.14, 0.34)), mats.darkOak);
  rackHeader.position.set(0, 2.92, 0.04);
  const rackEave = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.96, 0.07, 0.46)), mats.copper);
  rackEave.position.set(0, 3.06, 0.10);
  rackEave.rotation.x = 0.24;
  questRackGroup.add(rackBack, rackLedge, rackHeader, rackEave);

  // 下方雕花胡桃木三格凹框护裙镶板（移除贴地重复的公会徽印 rackGuildSeal，与大厅护墙/柜台工艺浑然一体！）
  const rackApronGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.72, 0.08));
  if (typeof H.applyVerticalCavityAO === 'function') {
    H.applyVerticalCavityAO(rackApronGeo, {
      shadowColor: 0x20120a,
      bottomBand: 0.22,
      bottomStrength: 0.22,
      topBand: 0.20,
      topStrength: 0.22,
      downwardStrength: 0.16,
    });
  }
  const rackApronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x452b1a,
    map: darkOakMap,
    bumpMap: walnutBump,
    bumpScale: 0.018,
    roughnessMap: walnutRough,
    roughness: 0.70,
    metalness: 0.05,
    vertexColors: true,
  }));
  const rackPanelInsetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2b1a10,
    map: darkOakMap,
    bumpMap: walnutBump,
    bumpScale: 0.018,
    roughnessMap: walnutRough,
    roughness: 0.78,
    metalness: 0.04,
  }));
  const rackApron = new THREE.Mesh(rackApronGeo, rackApronMat);
  rackApron.position.set(0, 0.64, 0);
  rackApron.castShadow = true;
  rackApron.receiveShadow = true;
  const rackApronRailTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.46, 0.065, 0.115)), mats.warmOak);
  rackApronRailTop.position.set(0, 1.00, 0.012);
  const rackApronRailBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.46, 0.075, 0.125)), mats.warmOak);
  rackApronRailBot.position.set(0, 0.27, 0.012);
  questRackGroup.add(rackApron, rackApronRailTop, rackApronRailBot);

  // 三格对称凹框雕花胡桃木镶板 + 竖向分隔棂条 + 精致古铜饰钉
  const panelCellXs = [-0.44, 0.0, 0.44];
  const cellRecessGeo = tracker.geo(new THREE.BoxGeometry(0.36, 0.50, 0.024));
  const cellBossGeo = tracker.geo(new THREE.BoxGeometry(0.26, 0.38, 0.028));
  const cellStudGeo = tracker.geo(new THREE.SphereGeometry(0.015, 8, 6));
  const cellStileGeo = tracker.geo(new THREE.BoxGeometry(0.052, 0.64, 0.040));
  for (let i = 0; i < panelCellXs.length; i++) {
    const cx = panelCellXs[i];
    const recess = new THREE.Mesh(cellRecessGeo, rackPanelInsetMat);
    recess.position.set(cx, 0.64, 0.040);
    const boss = new THREE.Mesh(cellBossGeo, mats.warmOak);
    boss.position.set(cx, 0.64, 0.050);
    const stud = new THREE.Mesh(cellStudGeo, mats.brass);
    stud.position.set(cx, 0.64, 0.066);
    questRackGroup.add(recess, boss, stud);
  }
  [-0.22, 0.22].forEach((sx) => {
    const stile = new THREE.Mesh(cellStileGeo, mats.darkOak);
    stile.position.set(sx, 0.64, 0.044);
    questRackGroup.add(stile);
  });

  // 1024×1024 超清急件委托单板面
  const questRackTex = createQuestRackBoardTex(THREE, tracker);
  const questRackFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.38, 1.60)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: questRackTex, roughness: 0.70 }))
  );
  questRackFace.position.set(0, 1.98, 0.058);
  questRackGroup.add(questRackFace);

  // 4 枚 3D 立体火漆蜡封：严格按 questRackFace (1.38×1.60, center y=1.98) UV 精确换算并匹配红/绿/橙/蓝四色！
  const sealGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.040, 0.016, 14));
  sealGeo.rotateX(Math.PI * 0.5);
  const sealRimGeo = tracker.geo(new THREE.TorusGeometry(0.034, 0.007, 6, 14));
  const sealStampGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.006, 8));
  sealStampGeo.rotateX(Math.PI * 0.5);
  for (let i = 0; i < QUEST_RACK_CARDS.length; i++) {
    const cd = QUEST_RACK_CARDS[i];
    const lx = cd.w * 0.5 - 58;
    const ly = cd.h * 0.5 - 52;
    const cosR = Math.cos(cd.rot);
    const sinR = Math.sin(cd.rot);
    const px = cd.x + lx * cosR - ly * sinR;
    const py = cd.y + lx * sinR + ly * cosR;
    const sx = (px / 1024 - 0.5) * 1.38;
    const sy = 1.98 + (0.5 - py / 1024) * 1.60;
    const wMat = mats[cd.sealKey] || mats.waxRed;
    const sealDisc = new THREE.Mesh(sealGeo, wMat);
    sealDisc.position.set(sx, sy, 0.066);
    const sealRim = new THREE.Mesh(sealRimGeo, wMat);
    sealRim.position.set(sx, sy, 0.074);
    const sealStamp = new THREE.Mesh(sealStampGeo, mats.brass);
    sealStamp.position.set(sx, sy, 0.075);
    questRackGroup.add(sealDisc, sealRim, sealStamp);
  }

  // 右上角悬垂锻铁钩与接单小铜铃（[E] 交互时轻晃鸣响）
  const rackHook = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.04, 0.04)), mats.forgedIron);
  rackHook.position.set(0.96, 2.72, 0.06);
  const rackBellPivot = new THREE.Group();
  rackBellPivot.position.set(1.08, 2.70, 0.06);
  const smallBellPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.035, -0.02),
    new THREE.Vector2(0.052, -0.09),
    new THREE.Vector2(0.088, -0.17),
    new THREE.Vector2(0.098, -0.19),
    new THREE.Vector2(0.078, -0.19),
  ];
  const smallBell = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(smallBellPts, 14)), mats.brass);
  const smallClapper = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 8, 8)), mats.copper);
  smallClapper.position.y = -0.20;
  rackBellPivot.add(smallBell, smallClapper);
  questRackGroup.add(rackHook, rackBellPivot);

  // 委托架互动暖金脉冲光晕
  const questAuraMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex || null,
    color: 0xffd98a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const questAura = new THREE.Sprite(questAuraMat);
  questAura.position.set(0, 1.98, 0.25);
  questAura.scale.set(2.1, 2.1, 1);
  questRackGroup.add(questAura);

  // 精工挂剑架迁往东侧北林出击整备带 (10.62, 0, -3.86)，彻底释放急件架与玛莎前台间的舒展呼吸空间！
  const swordRack = new THREE.Group();
  swordRack.position.set(10.62, 0, -3.86);
  swordRack.rotation.y = -0.22;
  swordRack.add(H.createContactShadowDecal(tracker, { w: 1.02, d: 0.64, opacity: 0.42, shape: 'rect', y: 0.009 }));
  [-0.34, 0.34].forEach((sx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 1.22, 0.26)), mats.darkOak);
    leg.position.set(sx, 0.61, 0);
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.08, 0.44)), mats.forgedIron);
    foot.position.set(sx, 0.04, 0);
    const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 8, 8)), mats.brass);
    cap.position.set(sx, 1.24, 0);
    swordRack.add(leg, foot, cap);
  });
  const srBarTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.80, 0.065, 0.085)), mats.warmOak);
  srBarTop.position.set(0, 0.98, 0);
  const srBarBot = srBarTop.clone();
  srBarBot.position.y = 0.28;
  swordRack.add(srBarTop, srBarBot);

  // 渐细双刃倒角长剑几何（带剑尖与血槽）
  const longBladeShape = new THREE.Shape();
  longBladeShape.moveTo(-0.032, 0.0);
  longBladeShape.lineTo(0.032, 0.0);
  longBladeShape.lineTo(0.022, 0.86);
  longBladeShape.lineTo(0.0, 1.04);
  longBladeShape.lineTo(-0.022, 0.86);
  longBladeShape.closePath();
  const longBladeGeo = tracker.geo(new THREE.ExtrudeGeometry(longBladeShape, {
    depth: 0.010,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  }));
  longBladeGeo.translate(0, -1.04, -0.005);

  [-0.16, 0.16].forEach((swx, idx) => {
    const sw = new THREE.Group();
    sw.position.set(swx, 1.02, 0.08);
    sw.rotation.x = -0.14;
    sw.rotation.z = idx === 0 ? 0.06 : -0.06;
    const blade = new THREE.Mesh(longBladeGeo, mats.steel);
    const fuller = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.012, 0.68, 0.022)), mats.forgedIron);
    fuller.position.y = -0.44;
    // 弧形黄铜护手（双翼微弯）+ 缠革棱纹剑柄 + 切面配重球
    const guardArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.15, 0.016, 6, 14, Math.PI * 0.72)), mats.brass);
    guardArc.position.y = 0.10;
    guardArc.rotation.z = -Math.PI * 0.86;
    const guardCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 0.042, 0.036)), mats.brass);
    guardCollar.position.y = 0.0;
    const grip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.021, 0.24, 10)), mats.leather);
    grip.position.y = 0.14;
    const gripRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.021, 0.0045, 5, 10)), mats.brass);
    gripRing.rotation.x = Math.PI * 0.5;
    gripRing.position.y = 0.14;
    const pommel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.038, 0)), mats.brass);
    pommel.scale.set(1.0, 1.15, 0.72);
    pommel.position.y = 0.285;
    sw.add(blade, fuller, guardArc, guardCollar, grip, gripRing, pommel);
    swordRack.add(sw);

    // 剑架旁斜靠深棕革鞘（带黄铜鞘口与鞘尾箍）
    if (idx === 1) {
      const scabbard = new THREE.Group();
      scabbard.position.set(0.32, 0.52, 0.10);
      scabbard.rotation.set(-0.18, 0, -0.14);
      const scBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 0.88, 0.026)), mats.leather);
      const scLocket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.064, 0.08, 0.032)), mats.brass);
      scLocket.position.y = 0.41;
      const scChape = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.032, 0.12, 4)), mats.brass);
      scChape.rotation.z = Math.PI;
      scChape.position.y = -0.49;
      scabbard.add(scBody, scLocket, scChape);
      swordRack.add(scabbard);
    }
  });
  group.add(swordRack);

  // 2 幅巴洛克描金框公会荣誉画作/北境山林舆图（上移至 y = 3.64 护墙线以上，绝不被腰线穿模！）
  const ornatePaintings = [];
  const wallFrameSpecs = [
    { x: -14.2, y: 3.64, z: -5.80, w: 1.28, h: 1.04, subject: 'alpine', seed: 11 },
    { x: 1.72, y: 3.68, z: -5.80, w: 1.28, h: 1.04, subject: 'estate', seed: 19 },
  ];
  for (let i = 0; i < wallFrameSpecs.length; i++) {
    const wf = wallFrameSpecs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: wf.w,
      height: wf.h,
      frameWidth: 0.10,
      subject: wf.subject,
      seed: wf.seed,
      frameColor: 0xd8ad56,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(wf.x, wf.y, wf.z);
    group.add(p);
    ornatePaintings.push(p);
  }

  // =========================================================================
  // 4. R5 英雄级招牌物 ③：酒杯账本橡木圆桌组（(1.85, 0, 2.75)，hero/props 黄金焦位）
  //    车床厚橡木圆桌 + 锡制麦酒杯与琥珀泡沫酒液/酒壶 + 公会出纳账本与羽毛笔 + 玛莎热茶点心盘
  // =========================================================================
  const heroTableGroup = new THREE.Group();
  heroTableGroup.name = 'guild_hero_ledger_round_table';
  heroTableGroup.position.set(1.85, 0, 2.75);
  group.add(heroTableGroup);

  heroTableGroup.add(H.createContactShadowDecal(tracker, {
    w: 1.66,
    d: 1.66,
    opacity: 0.48,
    y: 0.009,
  }));

  // 车床旋削粗橡木桌腿 + 四岔脚撑 + 黄铜踏脚环 + 厚橡木包铁圆桌面 (top y = 0.785)
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.20, 0.06),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.082, 0.28),
    new THREE.Vector2(0.125, 0.42),
    new THREE.Vector2(0.088, 0.58),
    new THREE.Vector2(0.18, 0.72),
    new THREE.Vector2(0.002, 0.74),
  ];
  const pedMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 18)), mats.darkOak);
  pedMesh.castShadow = true;
  heroTableGroup.add(pedMesh);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.07, 0.09)), mats.darkOak);
    foot.position.set(Math.cos(a) * 0.21, 0.036, Math.sin(a) * 0.21);
    foot.rotation.y = -a;
    heroTableGroup.add(foot);
  }
  const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.014, 8, 22)), mats.brass);
  footRing.rotation.x = Math.PI * 0.5;
  footRing.position.y = 0.18;
  // 中央木柱黄铜束箍环 + 4 根水平放射拉杆 + 4 根四岔脚斜撑托杆精准铆接（100% 消灭悬浮呼啦圈！）
  const pedCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.104, 0.013, 6, 18)), mats.brass);
  pedCollar.rotation.x = Math.PI * 0.5;
  pedCollar.position.y = 0.18;
  const spokeRadGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.19, 8));
  spokeRadGeo.rotateZ(Math.PI * 0.5);
  const diagLen = Math.hypot(0.055, 0.114);
  const diagBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.012, diagLen, 8));
  const rivetJointGeo = tracker.geo(new THREE.SphereGeometry(0.019, 8, 6));
  const footAnchorGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.016, 8));
  const upVec = new THREE.Vector3(0, 1, 0);
  const braceDir = new THREE.Vector3();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a), sa = Math.sin(a);
    const radSpoke = new THREE.Mesh(spokeRadGeo, mats.brass);
    radSpoke.position.set(ca * 0.185, 0.18, sa * 0.185);
    radSpoke.rotation.y = -a;
    const joint = new THREE.Mesh(rivetJointGeo, mats.brass);
    joint.position.set(ca * 0.28, 0.18, sa * 0.28);
    const dBrace = new THREE.Mesh(diagBraceGeo, mats.forgedIron);
    dBrace.position.set(ca * 0.308, 0.123, sa * 0.308);
    braceDir.set(-ca * 0.055, 0.114, -sa * 0.055).normalize();
    dBrace.quaternion.setFromUnitVectors(upVec, braceDir);
    const anchor = new THREE.Mesh(footAnchorGeo, mats.forgedIron);
    anchor.position.set(ca * 0.335, 0.072, sa * 0.335);
    heroTableGroup.add(radSpoke, joint, dBrace, anchor);
  }

  const tabletop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.60, 0.58, 0.065, 28)), mats.warmOak);
  tabletop.position.y = 0.752;
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  const tableRimIron = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.602, 0.015, 8, 32)), mats.forgedIron);
  tableRimIron.rotation.x = Math.PI * 0.5;
  tableRimIron.position.y = 0.756;
  heroTableGroup.add(footRing, pedCollar, tabletop, tableRimIron);

  const tableSurfaceY = 0.785;

  // 两侧车床木腿圆凳（榫卯木横档精准铆接四条斜腿 + 踏脚铁环 + 倒角木座，零悬空浮环！）
  const stoolLegGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, 0.45, 8));
  const stoolSeatGeo = tracker.geo(new THREE.CylinderGeometry(0.215, 0.195, 0.052, 18));
  const stoolRungGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.295, 8));
  const stoolRingGeo = tracker.geo(new THREE.TorusGeometry(0.142, 0.009, 6, 18));
  stoolRingGeo.rotateX(Math.PI * 0.5);

  function buildOakStool(lx, lz) {
    const sg = new THREE.Group();
    sg.position.set(lx, 0, lz);
    sg.add(H.createContactShadowDecal(tracker, { w: 0.62, d: 0.62, opacity: 0.38, y: 0.009 }));
    const legAngs = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
    for (let i = 0; i < 4; i++) {
      const a = legAngs[i];
      const leg = new THREE.Mesh(stoolLegGeo, mats.darkOak);
      leg.position.set(Math.cos(a) * 0.135, 0.222, Math.sin(a) * 0.135);
      leg.rotation.z = Math.cos(a) * 0.095;
      leg.rotation.x = -Math.sin(a) * 0.095;
      sg.add(leg);
    }
    // 4 根精准榫接木横档（南北低档 y=0.145，东西高档 y=0.205，严密穿接相邻两腿！）
    [-0.102, 0.102].forEach((oz) => {
      const rungX = new THREE.Mesh(stoolRungGeo, mats.warmOak);
      rungX.rotation.z = Math.PI * 0.5;
      rungX.scale.y = 0.76;
      rungX.position.set(0, 0.145, oz);
      sg.add(rungX);
    });
    [-0.098, 0.098].forEach((ox) => {
      const rungZ = new THREE.Mesh(stoolRungGeo, mats.warmOak);
      rungZ.rotation.x = Math.PI * 0.5;
      rungZ.scale.y = 0.74;
      rungZ.position.set(ox, 0.205, 0);
      sg.add(rungZ);
    });
    const seat = new THREE.Mesh(stoolSeatGeo, mats.warmOak);
    seat.position.y = 0.456;
    seat.castShadow = true;
    const seatTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.206, 0.008, 6, 20)), mats.darkOak);
    seatTrim.rotation.x = Math.PI * 0.5;
    seatTrim.position.y = 0.434;
    const rung = new THREE.Mesh(stoolRingGeo, mats.forgedIron);
    rung.position.y = 0.175;
    sg.add(seat, seatTrim, rung);
    return sg;
  }
  heroTableGroup.add(buildOakStool(-0.80, -0.02), buildOakStool(0.80, 0.04));

  // 定制 LatheGeometry 锡制麦酒杯（2 只：一只满泡，一只留半杯琥珀酒液呼应剧情）+ 橡木包铜酒壶
  const tankardPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.062, 0.0),
    new THREE.Vector2(0.056, 0.025),
    new THREE.Vector2(0.052, 0.135),
    new THREE.Vector2(0.046, 0.168),
    new THREE.Vector2(0.050, 0.175),
    new THREE.Vector2(0.042, 0.175),
    new THREE.Vector2(0.044, 0.028),
  ];
  const tankardGeo = tracker.geo(new THREE.LatheGeometry(tankardPts, 16));
  const tankardHandleGeo = tracker.geo(new THREE.TorusGeometry(0.044, 0.009, 6, 14, Math.PI * 1.15));

  function buildPewterTankard(x, z, ry, fullFoam) {
    const mg = new THREE.Group();
    mg.position.set(x, tableSurfaceY, z);
    mg.rotation.y = ry;
    const body = new THREE.Mesh(tankardGeo, mats.pewter);
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.053, 0.005, 6, 16)), mats.brass);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.085;
    const handle = new THREE.Mesh(tankardHandleGeo, mats.pewter);
    handle.position.set(0.052, 0.095, 0);
    handle.rotation.z = -Math.PI * 0.55;
    const aleH = fullFoam ? 0.155 : 0.095;
    const ale = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.043, aleH, 12)), mats.aleAmber);
    ale.position.y = 0.02 + aleH * 0.5;
    mg.add(body, band, handle, ale);
    if (fullFoam) {
      const foam = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.047, 10, 8)), mats.aleFoam);
      foam.scale.set(1.0, 0.55, 1.0);
      foam.position.y = 0.176;
      mg.add(foam);
    }
    return mg;
  }
  heroTableGroup.add(
    buildPewterTankard(-0.34, 0.18, 0.45, false),
    buildPewterTankard(-0.20, 0.30, -0.30, true)
  );

  // 橡木包铜大酒壶（LatheGeometry）
  const pitcherPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.092, 0.09),
    new THREE.Vector2(0.084, 0.18),
    new THREE.Vector2(0.058, 0.25),
    new THREE.Vector2(0.068, 0.285),
    new THREE.Vector2(0.056, 0.288),
  ];
  const pitcher = new THREE.Group();
  pitcher.position.set(-0.36, tableSurfaceY, -0.06);
  const pBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pitcherPts, 16)), mats.barrelOak);
  const pHoop1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.091, 0.006, 6, 18)), mats.brass);
  pHoop1.rotation.x = Math.PI * 0.5;
  pHoop1.position.y = 0.09;
  const pHoop2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.081, 0.006, 6, 18)), mats.brass);
  pHoop2.rotation.x = Math.PI * 0.5;
  pHoop2.position.y = 0.185;
  const pHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.062, 0.01, 6, 14, Math.PI * 1.1)), mats.brass);
  pHandle.position.set(0.08, 0.15, 0);
  pHandle.rotation.z = -Math.PI * 0.55;
  pitcher.add(pBody, pHoop1, pHoop2, pHandle);
  heroTableGroup.add(pitcher);

  // 公会出纳账本与摊开的冒险者登记册（H.createDetailedBookstack）+ 墨水瓶羽毛笔
  const guildLedger = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.62,
    seed: 29,
    withShadow: true,
  });
  guildLedger.position.set(-0.02, tableSurfaceY, -0.14);
  guildLedger.rotation.y = 0.16;
  heroTableGroup.add(guildLedger);

  const inkBottle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.036, 0.065, 10)), mats.forgedIron);
  inkBottle.position.set(0.24, tableSurfaceY + 0.033, -0.26);
  const inkLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.024, 0.005, 6, 12)), mats.brass);
  inkLip.rotation.x = Math.PI * 0.5;
  inkLip.position.set(0.24, tableSurfaceY + 0.065, -0.26);
  // 精工弯杆曲面羽片鹅毛笔（彻底告别倒插白萝卜圆锥！）
  const heroQuillGroup = new THREE.Group();
  heroQuillGroup.position.set(0.242, tableSurfaceY + 0.048, -0.26);
  heroQuillGroup.rotation.set(0.10, 0.35, -0.34);
  const qCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.006, 0.08, 0.005),
    new THREE.Vector3(0.022, 0.17, 0.012),
    new THREE.Vector3(0.048, 0.25, 0.018),
  ]);
  const qShaft = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(qCurve, 12, 0.0042, 6, false)), mats.waxIvory);
  const qNib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.005, 0.0015, 0.032, 6)), mats.brass);
  qNib.position.y = 0.014;
  const vaneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4ecdc,
    roughness: 0.76,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const vaneShapeL = new THREE.Shape();
  vaneShapeL.moveTo(0, 0.075);
  vaneShapeL.quadraticCurveTo(-0.026, 0.125, -0.020, 0.168);
  vaneShapeL.lineTo(-0.009, 0.175);
  vaneShapeL.lineTo(-0.024, 0.188);
  vaneShapeL.quadraticCurveTo(-0.022, 0.228, 0.002, 0.258);
  vaneShapeL.lineTo(0, 0.075);
  const vaneShapeR = new THREE.Shape();
  vaneShapeR.moveTo(0, 0.085);
  vaneShapeR.quadraticCurveTo(0.038, 0.135, 0.032, 0.192);
  vaneShapeR.lineTo(0.014, 0.198);
  vaneShapeR.lineTo(0.028, 0.212);
  vaneShapeR.quadraticCurveTo(0.020, 0.242, 0.002, 0.258);
  vaneShapeR.lineTo(0, 0.085);
  const vaneGeoL = tracker.geo(new THREE.ShapeGeometry(vaneShapeL, 8));
  const vaneGeoR = tracker.geo(new THREE.ShapeGeometry(vaneShapeR, 8));
  const vanePivot = new THREE.Group();
  vanePivot.position.set(0.008, 0.002, 0.004);
  vanePivot.rotation.z = -0.14;
  const vaneL = new THREE.Mesh(vaneGeoL, vaneMat);
  vaneL.rotation.y = 0.28;
  const vaneR = new THREE.Mesh(vaneGeoR, vaneMat);
  vaneR.rotation.y = -0.26;
  vanePivot.add(vaneL, vaneR);
  heroQuillGroup.add(qShaft, qNib, vanePivot);
  heroTableGroup.add(inkBottle, inkLip, heroQuillGroup);

  // 玛莎待客热茶点心盘（H.createTeaServiceSet，暖瓷琥珀金配色）
  const marthaTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.54,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xfbf6ec,
    goldColor: 0xd8ad56,
    accentBlue: 0x1b4798,
  });
  marthaTeaSet.position.set(0.22, tableSurfaceY, 0.16);
  marthaTeaSet.rotation.y = -0.32;
  heroTableGroup.add(marthaTeaSet);

  // 翻阅账本互动暖光精灵
  const ledgerGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex || null,
    color: 0xffdf96,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ledgerGlow = new THREE.Sprite(ledgerGlowMat);
  ledgerGlow.position.set(0.02, tableSurfaceY + 0.34, 0.02);
  ledgerGlow.scale.set(1.4, 1.15, 1);
  heroTableGroup.add(ledgerGlow);

  // =========================================================================
  // 5. R5 室内暖琥珀灯具：彻底拆除两根挡视线的 2.38m 黑公园户外路灯！
  //    改用 5 盏贴柱锻铁雕花暖琥珀壁灯 + 2 盏靠柱边矮型黄铜落地烛台（零 PointLight，100% 释放主视线！）
  // =========================================================================
  const sconceGlowMats = [];
  const sconceGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xffe4ad,
    emissive: new THREE.Color(0xffb44c),
    emissiveIntensity: 1.05,
    roughness: 0.24,
    transparent: true,
    opacity: 0.78,
  }));

  // 5 盏贴壁锻铁雕花暖琥珀壁灯（移除卡死在玛莎顶檐与拱门夹角的 x=5.4，补位东端主柱 x=15.4！）
  const sconceXs = [-10.4, -5.0, 0.2, 10.4, 15.4];
  for (let i = 0; i < sconceXs.length; i++) {
    const sx = sconceXs[i];
    const sg = new THREE.Group();
    sg.position.set(sx, 3.28, -5.38);

    const backPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.46, 0.04)), mats.forgedIron);
    const scrollArm = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.14, 0.016, 6, 12, Math.PI * 0.85)),
      mats.forgedIron
    );
    scrollArm.rotation.y = Math.PI * 0.5;
    scrollArm.position.set(0, -0.04, 0.14);
    const cupDish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.055, 0.032, 10)), mats.brass);
    cupDish.position.set(0, 0.04, 0.26);
    const glassChimney = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.062, 0.26, 10)), sconceGlassMat);
    glassChimney.position.set(0, 0.18, 0.26);
    const capHood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.11, 8)), mats.forgedIron);
    capHood.position.set(0, 0.35, 0.26);
    const flame = createSoftCandleFlame(0.76, i * 1.45);
    flame.position.set(0, 0.16, 0.26);
    sg.add(backPlate, scrollArm, cupDish, glassChimney, capHood, flame);

    if (glowDiscTex) {
      const hMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: 0xffc872,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(hMat);
      halo.position.set(0, 0.20, 0.32);
      halo.scale.set(1.25, 1.25, 1);
      sg.add(halo);
      sconceGlowMats.push({ mat: hMat, baseOp: 0.32, phase: i * 1.3 });
    }
    group.add(sg);
  }

  // 2 盏矮型复古黄铜三头落地烛台（总高仅 1.02m，静置边柱角落完全不挡任何主视线！）
  const candStemPts = [
    new THREE.Vector2(0.002, 0.0), new THREE.Vector2(0.19, 0.0), new THREE.Vector2(0.16, 0.045),
    new THREE.Vector2(0.065, 0.11), new THREE.Vector2(0.036, 0.34), new THREE.Vector2(0.054, 0.48),
    new THREE.Vector2(0.028, 0.72), new THREE.Vector2(0.056, 0.84), new THREE.Vector2(0.002, 0.86),
  ];
  const candStemGeo = tracker.geo(new THREE.LatheGeometry(candStemPts, 14));
  const lowCandelabraSpots = [
    // 左烛台置于壁炉右前与公告板左前开阔区（彻底避开柴火堆与吧台夹缝！）
    { x: -4.32, z: -3.22, ry: 0.28 },
    // 右烛台置于玛莎前台右翼外侧开阔区（距所有橡木酒桶净空 >= 0.95m！）
    { x: 7.75, z: -4.28, ry: -0.26 },
  ];
  for (let i = 0; i < lowCandelabraSpots.length; i++) {
    const cs = lowCandelabraSpots[i];
    const cg = new THREE.Group();
    cg.position.set(cs.x, 0, cs.z);
    cg.rotation.y = cs.ry;
    cg.add(H.createContactShadowDecal(tracker, { w: 0.64, d: 0.64, opacity: 0.42, y: 0.009 }));
    cg.add(new THREE.Mesh(candStemGeo, mats.brass));
    // 三支精致微弧分支烛盘
    [-0.14, 0, 0.14].forEach((ox, bi) => {
      const cy = bi === 1 ? 0.86 : 0.81;
      if (ox !== 0) {
        const arm = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.009, 6, 10, Math.PI)), mats.brass);
        arm.rotation.z = Math.PI;
        arm.position.set(ox * 0.5, 0.80, 0);
        cg.add(arm);
      }
      const pan = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.030, 0.018, 10)), mats.brass);
      pan.position.set(ox, cy, 0);
      const taper = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.14, 8)), mats.waxIvory);
      taper.position.set(ox, cy + 0.075, 0);
      const fl = createSoftCandleFlame(0.68, 4.2 + i * 2.1 + bi * 0.9);
      fl.position.set(ox, cy + 0.145, 0);
      cg.add(pan, taper, fl);
    });
    group.add(cg);
  }

  // =========================================================================
  // 6. R6 次级微细节与公会烟火气：墙角橡木酒桶 + 壁挂/墙角绿植花槽 + 地面散落物
  // =========================================================================
  const barrelProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.30, 0.0),
    new THREE.Vector2(0.35, 0.24),
    new THREE.Vector2(0.37, 0.48),
    new THREE.Vector2(0.35, 0.72),
    new THREE.Vector2(0.30, 0.94),
    new THREE.Vector2(0.28, 0.94),
    new THREE.Vector2(0.28, 0.90),
    new THREE.Vector2(0.002, 0.90),
  ];
  const barrelGeo = tracker.geo(new THREE.LatheGeometry(barrelProfile, 16));
  const hoopBigGeo = tracker.geo(new THREE.TorusGeometry(0.355, 0.015, 6, 20));
  hoopBigGeo.rotateX(Math.PI * 0.5);
  const hoopEndGeo = tracker.geo(new THREE.TorusGeometry(0.312, 0.014, 6, 20));
  hoopEndGeo.rotateX(Math.PI * 0.5);

  function buildOakBarrel(x, z, scale = 1.0, { addShadow = true, y = 0 } = {}) {
    const bg = new THREE.Group();
    bg.position.set(x, y, z);
    bg.scale.setScalar(scale);
    const body = new THREE.Mesh(barrelGeo, mats.barrelOak);
    body.castShadow = true;
    const h1 = new THREE.Mesh(hoopEndGeo, mats.forgedIron); h1.position.y = 0.09;
    const h2 = new THREE.Mesh(hoopBigGeo, mats.forgedIron); h2.position.y = 0.30;
    const h3 = new THREE.Mesh(hoopBigGeo, mats.forgedIron); h3.position.y = 0.64;
    const h4 = new THREE.Mesh(hoopEndGeo, mats.forgedIron); h4.position.y = 0.85;
    const bung = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 8)), mats.brass);
    bung.position.set(0.12, 0.92, 0.05);
    bg.add(body, h1, h2, h3, h4, bung);
    if (addShadow) {
      bg.add(H.createContactShadowDecal(tracker, { w: 0.96, d: 0.96, opacity: 0.44, y: 0.009 }));
    }
    return bg;
  }

  // 墙角橡木酒桶组（吧台旁、东墙角、西南休憩角；与右烛台保持 >= 0.95m 净空！）
  group.add(
    buildOakBarrel(-12.45, -3.72, 1.0),
    buildOakBarrel(-11.72, -3.98, 0.92),
    buildOakBarrel(-12.12, -3.86, 0.62, { addShadow: false, y: 0.92 }),
    buildOakBarrel(9.58, -4.86, 0.98),
    buildOakBarrel(8.90, -5.18, 0.86),
    buildOakBarrel(-8.55, 3.18, 0.96)
  );
  // 西南角橡木桶顶放一只锡杯作烟火点缀
  const cornerMug = buildPewterTankard(-8.55, 3.18, 0.8, false);
  cornerMug.position.y = 0.90 * 0.96;
  group.add(cornerMug);

  // 二层木栏端正铁艺托架木花箱 + 立体交错 3D 叶簇与自然垂藤（精准居中于开间避让全部二层蓝旗，彻底消除斜浮平面卡片与穿模！）
  const foliageItems = [];
  const vineSwayers = [];
  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x332216, roughness: 0.96 }));
  const vineStemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2d4a26, roughness: 0.86 }));
  const leafMats3D = [
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2f5e34, roughness: 0.78, side: THREE.DoubleSide })),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3f733e, roughness: 0.76, side: THREE.DoubleSide })),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x25492c, roughness: 0.82, side: THREE.DoubleSide })),
  ];
  const blossomBudMatBlue = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb9e2ff, roughness: 0.56 }));
  const blossomBudMatWarm = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7e3c4, roughness: 0.58 }));

  // 立体心形/常春藤弯折 3D 叶片几何
  const ivyLeafShape = new THREE.Shape();
  ivyLeafShape.moveTo(0, 0);
  ivyLeafShape.bezierCurveTo(0.055, 0.025, 0.068, 0.085, 0, 0.135);
  ivyLeafShape.bezierCurveTo(-0.068, 0.085, -0.055, 0.025, 0, 0);
  const ivyLeafGeo = tracker.geo(new THREE.ShapeGeometry(ivyLeafShape, 6));
  const budGeo = tracker.geo(new THREE.DodecahedronGeometry(0.030, 0));

  // 严格移除遮挡公会蓝盾正脸的 x=-2.4 与遮挡等级勋牌的 x=7.6，仅在开阔无遮挡开间保留 3 处端正花箱！
  const planterXs = [-12.9, 2.2, 12.9];
  let vSeed = 3191;
  const nextVRng = () => { vSeed = (vSeed * 16807) % 2147483647; return (vSeed - 1) / 2147483646; };

  for (let i = 0; i < planterXs.length; i++) {
    const px = planterXs[i];
    const pg = new THREE.Group();
    pg.position.set(px, 5.16, -4.00);

    // 端正榫卯深橡木花箱（带顶沿翻边、锻铁束带与双道弯弧墙托架，严密坐实于二层木栏缘！）
    const boxBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 0.24, 0.30)), mats.darkOak);
    const boxRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.055, 0.36)), mats.warmOak);
    boxRim.position.y = 0.125;
    const boxSoil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.04, 0.24)), soilMat);
    boxSoil.position.y = 0.105;
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.08, 0.045, 0.33)), mats.forgedIron);
    strap.position.y = -0.04;
    pg.add(boxBody, boxRim, boxSoil, strap);
    [-0.38, 0.38].forEach((bx) => {
      const brkV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.26, 0.05)), mats.forgedIron);
      brkV.position.set(bx, -0.18, -0.13);
      const brkDiag = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.30, 0.045)), mats.forgedIron);
      brkDiag.position.set(bx, -0.19, -0.02);
      brkDiag.rotation.x = 0.72;
      pg.add(brkV, brkDiag);
    });

    // 花箱顶部丰满立体交错 3D 叶簇（多角度叶丛 + 淡蓝/暖白花苞）
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 0.14, 0.02);
    for (let li = 0; li < 24; li++) {
      const lx = (nextVRng() - 0.5) * 0.88;
      const lz = (nextVRng() - 0.5) * 0.20;
      const ly = nextVRng() * 0.14;
      const leaf = new THREE.Mesh(ivyLeafGeo, leafMats3D[(li + i) % leafMats3D.length]);
      leaf.position.set(lx, ly, lz);
      leaf.rotation.set(0.35 + (nextVRng() - 0.5) * 0.9, (nextVRng() - 0.5) * Math.PI * 2, (nextVRng() - 0.5) * 0.6);
      leaf.scale.setScalar(0.85 + nextVRng() * 0.65);
      crownGroup.add(leaf);
    }
    const budMat = i % 2 === 0 ? blossomBudMatBlue : blossomBudMatWarm;
    for (let bi = 0; bi < 6; bi++) {
      const bud = new THREE.Mesh(budGeo, budMat);
      bud.position.set(-0.36 + bi * 0.145 + (nextVRng() - 0.5) * 0.04, 0.14 + nextVRng() * 0.12, (nextVRng() - 0.5) * 0.14);
      crownGroup.add(bud);
    }
    pg.add(crownGroup);

    // 5 束自然垂坠 3D 常春藤枝条（CatmullRomCurve3 实体细茎 + 交错 3D 心形叶片，零平板穿模！）
    const strandPivot = new THREE.Group();
    strandPivot.position.set(0, 0.11, 0.16);
    for (let s = 0; s < 5; s++) {
      const sx = -0.38 + s * 0.19 + (nextVRng() - 0.5) * 0.05;
      const len = 0.34 + nextVRng() * 0.24;
      const driftX = (nextVRng() - 0.5) * 0.10;
      const vineCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 0.02, -0.02),
        new THREE.Vector3(sx + driftX * 0.3, -len * 0.30, 0.07),
        new THREE.Vector3(sx - driftX * 0.4, -len * 0.68, 0.05),
        new THREE.Vector3(sx + driftX * 0.5, -len, 0.03),
      ]);
      const stem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(vineCurve, 8, 0.009, 5, false)), vineStemMat);
      strandPivot.add(stem);
      const leafNodes = 6;
      for (let k = 1; k <= leafNodes; k++) {
        const t = k / (leafNodes + 0.5);
        const pt = vineCurve.getPointAt(t);
        const sideSign = k % 2 === 0 ? 1 : -1;
        const lf = new THREE.Mesh(ivyLeafGeo, leafMats3D[(s + k) % leafMats3D.length]);
        lf.position.copy(pt);
        lf.rotation.set(0.3 + nextVRng() * 0.5, sideSign * (0.45 + nextVRng() * 0.45), sideSign * (1.8 + nextVRng() * 0.5));
        lf.scale.setScalar((1.05 - t * 0.35) * (0.78 + nextVRng() * 0.30));
        strandPivot.add(lf);
      }
    }
    pg.add(strandPivot);
    vineSwayers.push({ pivot: strandPivot, phase: i * 1.4 });
    group.add(pg);
  }

  // 东西墙边雕花橡木绿植桶（严避 3 处传送门与行进通道）
  const tubSpots = [
    { x: -15.55, z: -0.62, seed: 307 },
    { x: 15.55, z: -2.08, seed: 331 },
  ];
  for (let i = 0; i < tubSpots.length; i++) {
    const ts = tubSpots[i];
    const tg = new THREE.Group();
    tg.position.set(ts.x, 0, ts.z);
    const tub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.26, 0.56, 12)), mats.barrelOak);
    tub.position.y = 0.28;
    const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.30, 0.015, 6, 16)), mats.forgedIron);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.y = 0.42;
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'ivy',
      width: 0.96,
      height: 0.92,
      depth: 0.88,
      layers: 7,
      seed: ts.seed,
      swayAmp: 0.026,
      withShadow: false,
    });
    bush.position.y = 0.50;
    tg.add(
      tub,
      hoop,
      bush,
      H.createContactShadowDecal(tracker, { w: 0.92, d: 0.92, opacity: 0.42, y: 0.009 })
    );
    group.add(tg);
    foliageItems.push(bush);
  }

  // 自然地面散落细节（彻底清除主角脚后杂乱“白色创可贴”纸片/信封，仅保留壁炉石缘炭灰小石与门隅微落叶！）
  const scatterClusters = [];
  const scatterSpecs = [
    // 粗石壁炉石台前沿克制炭灰碎石
    { x: -6.4, z: -4.10, opts: { type: 'stones', count: 8, width: 2.6, depth: 0.46, scale: 0.50, color: 0x4e4842, y: 0.012, seed: 419 } },
    // 东西外门隅极克制落叶（远离中央视区与红毯）
    { x: -15.1, z: 2.20, opts: { type: 'leaves', count: 10, width: 1.8, depth: 0.72, scale: 0.74, seed: 431 } },
    { x: 15.1, z: -1.40, opts: { type: 'leaves', count: 9, width: 1.8, depth: 0.72, scale: 0.74, seed: 443 } },
  ];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  // =========================================================================
  // 7. R8 新增 2 处原著氛围 [E] 微交互（位于 walkBounds 内，与所有既有交互/出口间距 >= 3.1m）
  //    ① chenglan_quest_rack_sealed @ (1.25, -1.45)  r=1.50
  //    ② chenglan_oak_ledger_table  @ (1.85,  1.65)  r=1.50
  // =========================================================================
  const fxState = {
    questIdx: 0,
    questPulse: 0,
    bellSwing: 0,
    ledgerIdx: 0,
    ledgerPulse: 0,
  };

  const interactDefs = [
    {
      id: 'chenglan_quest_rack_sealed',
      label: '细看火漆封口的北林委托单',
      prompt: '按 [E] 细看委托木架 · 翻阅红火漆封口的北林悬赏',
      x: 1.25,
      z: -1.45,
      radius: 1.50,
      markerColor: 0xe5b856,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        const msg = QUEST_RACK_LINES[fxState.questIdx % QUEST_RACK_LINES.length];
        fxState.questIdx++;
        fxState.questPulse = 1.0;
        fxState.bellSwing = 0.62;
        if (typeof playSfx === 'function') {
          playSfx('paper');
          scheduleEvent(0.22, () => playSfx('bell'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xf6c96e, intensity: 4.0, x: 1.05, y: 2.1, z: -3.45 });
        }
        if (typeof notify === 'function') notify(msg, 4800);
      },
    },
    {
      id: 'chenglan_oak_ledger_table',
      label: '翻看橡木桌上的公会旧账本与麦酒杯',
      prompt: '按 [E] 翻看公会旧账本 · 嗅一嗅尚温的麦酒与热茶',
      x: 1.85,
      z: 1.65,
      radius: 1.50,
      markerColor: 0x7dd3fc,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        const msg = LEDGER_TABLE_LINES[fxState.ledgerIdx % LEDGER_TABLE_LINES.length];
        fxState.ledgerIdx++;
        fxState.ledgerPulse = 1.0;
        if (typeof playSfx === 'function') {
          playSfx('paper');
          scheduleEvent(0.25, () => playSfx('chime'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xffd584, intensity: 3.8, x: 1.85, y: 1.25, z: 2.75 });
        }
        if (typeof notify === 'function') notify(msg, 4800);
      },
    },
  ];

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.54,
      isPortal: false,
    });
    mk.group.position.set(d.x, 0, d.z);
    let ringMat = null;
    const hiddenGems = [];
    mk.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.material) return;
      if (obj.material.uniforms && obj.material.uniforms.uOpacity) ringMat = obj.material;
      else if ((obj.geometry && obj.geometry.type === 'OctahedronGeometry') || obj.position.y > 0.3) {
        obj.visible = false;
        obj.scale.setScalar(0.0001);
        hiddenGems.push(obj);
      }
    });
    if (ringMat) ringMat.uniforms.uOpacity.value = 0;
    mk.group.visible = false;
    group.add(mk.group);
    interactMarkers.push({ mk, x: d.x, z: d.z, radius: d.radius, ringMat, hiddenGems });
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
  // 8. R7 零每帧 GC 动态驱动循环 update(dt, elapsed, env)
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.5,
    duskFactor: 0.35,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.18,
  };
  let teaSteamClock = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || indoorEnv;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.18;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(dusk, 0.36);
    indoorEnv.nightFactor = night;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = wind;

    // 8a. 延迟音效队列（零 setTimeout 泄漏）
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 8b. 柔和壁炉火焰 + 炭床余烬脉动 + 升腾暖金火星微粒（零 GC）
    hearthFireShaderMat.uniforms.uTime.value = elapsed;
    hearthFireShaderMat.uniforms.uHeat.value = 0.94 + night * 0.24 + dusk * 0.14;
    emberCoalMat.emissiveIntensity = 1.35 + Math.sin(elapsed * 7.2) * 0.32 + night * 0.4;
    if (hearthCoreSpriteMat) {
      hearthCoreSpriteMat.opacity = 0.44 + night * 0.18 + Math.sin(elapsed * 9.4) * 0.07;
    }

    const sAttr = sparkGeo.attributes.position;
    const sArr = sAttr.array;
    for (let i = 0; i < sparkCount; i++) {
      sparkLife[i] -= safeDt;
      const i3 = i * 3;
      if (sparkLife[i] <= 0 || sArr[i3 + 1] > 2.35) {
        resetSpark(i, false);
        continue;
      }
      const ph = sparkPhase[i];
      sArr[i3] += (sparkVel[i3] + Math.sin(elapsed * 3.8 + ph) * 0.22) * safeDt;
      sArr[i3 + 1] += sparkVel[i3 + 1] * safeDt;
      sArr[i3 + 2] += (sparkVel[i3 + 2] + Math.cos(elapsed * 2.9 + ph) * 0.10) * safeDt;
    }
    sAttr.needsUpdate = true;

    // 8c. 中央双层大吊灯舒缓微晃 + 全部柔和泪滴烛焰微颤 + 地面暖光池呼吸
    grandChandelier.rotation.z = Math.sin(elapsed * 0.78 + 0.9) * (0.011 + wind * 0.008);
    grandChandelier.rotation.y = Math.sin(elapsed * 0.32) * 0.03;

    const candleBoost = 0.94 + dusk * 0.14 + night * 0.24;
    for (let i = 0; i < animatedFlames.length; i++) {
      const af = animatedFlames[i];
      const f1 = Math.sin(elapsed * 11.2 + af.phase);
      const f2 = Math.cos(elapsed * 8.4 + af.phase * 1.3);
      af.outer.scale.set(
        af.baseScale * (1.02 + f2 * 0.08),
        af.baseScale * (1.08 + f1 * 0.18) * candleBoost,
        af.baseScale * (1.02 - f2 * 0.08)
      );
      af.core.scale.y = af.baseScale * (0.68 + f1 * 0.12) * candleBoost;
    }

    for (let i = 0; i < floorWarmPools.length; i++) {
      const fp = floorWarmPools[i];
      const flk = 0.91 + 0.09 * Math.sin(elapsed * 5.8 + fp.phase);
      fp.mat.opacity = Math.min(0.42, (fp.baseOp + dusk * 0.07 + night * 0.11) * flk);
    }

    // 8d. 贴柱暖琥珀壁灯、巴洛克荣誉画框、茶具热气与账本书签更新
    const sconceBoost = 0.90 + dusk * 0.18 + night * 0.26;
    for (let i = 0; i < sconceGlowMats.length; i++) {
      const sc = sconceGlowMats[i];
      const flk = 0.92 + 0.08 * Math.sin(elapsed * 6.2 + sc.phase);
      sc.mat.opacity = Math.min(0.48, sc.baseOp * sconceBoost * flk);
    }

    for (let i = 0; i < ornatePaintings.length; i++) {
      ornatePaintings[i].update(elapsed + i * 0.6, indoorEnv);
    }

    teaSteamClock += safeDt * (1.0 + fxState.ledgerPulse * 0.9);
    marthaTeaSet.update(teaSteamClock);
    guildLedger.update(elapsed);

    // 8e. 3D 垂藤微摆、绿植桶、地面散落物与近距柔和淡入交互光印（远距隐藏零 Debug 圆圈！）
    const vineDraft = 0.024 + wind * 0.036;
    for (let i = 0; i < vineSwayers.length; i++) {
      const vs = vineSwayers[i];
      vs.pivot.rotation.x = Math.sin(elapsed * 1.45 + vs.phase) * vineDraft;
      vs.pivot.rotation.z = Math.cos(elapsed * 1.15 + vs.phase * 1.3) * vineDraft * 0.65;
    }
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, indoorEnv);
    }
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, indoorEnv);
    }
    const px = typeof e.playerX === 'number' ? e.playerX : 0.4;
    const pz = typeof e.playerZ === 'number' ? e.playerZ : 0.7;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      const dist = Math.hypot(px - im.x, pz - im.z);
      const fadeStart = im.radius;
      if (dist >= fadeStart) {
        im.mk.group.visible = false;
        continue;
      }
      const rawT = THREE.MathUtils.clamp((fadeStart - dist) / 0.72, 0, 1);
      const prox = rawT * rawT * (3 - 2 * rawT);
      im.mk.group.visible = true;
      im.mk.update(elapsed + i * 0.9);
      for (let g = 0; g < im.hiddenGems.length; g++) im.hiddenGems[g].visible = false;
      if (im.ringMat) im.ringMat.uniforms.uOpacity.value = prox * 0.18;
    }

    // 8f. 两处 [E] 微交互动态反馈（委托架铜铃微晃与暖光脉冲 / 账本暖光呼吸）
    if (fxState.bellSwing > 0.004) {
      fxState.bellSwing *= Math.exp(-2.2 * safeDt);
      rackBellPivot.rotation.z = Math.sin(elapsed * 14.5) * fxState.bellSwing;
    } else {
      rackBellPivot.rotation.z = Math.sin(elapsed * 1.6) * 0.012;
    }

    if (fxState.questPulse > 0.001) {
      fxState.questPulse = Math.max(0, fxState.questPulse - safeDt * 0.65);
      questAuraMat.opacity = Math.sin(fxState.questPulse * Math.PI) * 0.44;
    } else if (questAuraMat.opacity > 0) {
      questAuraMat.opacity = 0;
    }

    if (fxState.ledgerPulse > 0.001) {
      fxState.ledgerPulse = Math.max(0, fxState.ledgerPulse - safeDt * 0.68);
      const p = Math.sin(fxState.ledgerPulse * Math.PI);
      ledgerGlowMat.opacity = p * 0.46;
      const sc = 1.25 + (1 - fxState.ledgerPulse) * 0.35;
      ledgerGlow.scale.set(sc, sc * 0.85, 1);
    } else if (ledgerGlowMat.opacity > 0) {
      ledgerGlowMat.opacity = 0;
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    animatedFlames.length = 0;
    floorWarmPools.length = 0;
    sconceGlowMats.length = 0;
    vineSwayers.length = 0;
    ornatePaintings.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}

return { "enhanceProps": enhanceProps };
  })()
};
})(window);
