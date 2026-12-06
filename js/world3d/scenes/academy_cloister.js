/**
 * academy_cloister.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉魔法大学 核心场景 #2：圣阿斯拉 · 哥特教学回廊（七通枢纽）
 *
 * 严格遵循五阶段只增不减 HD-2D 3D 场景精工工艺：
 * - 【阶段 1：精制】56 单位雪白哥特石拱连廊骨架、三层景深中庭雪景、5 扇风格迥异雕花拱门、2 座东西端廊拱、7 处精准传送门
 * - 【阶段 2：再精细化】复合束柱柱础柱头、交叉肋架拱顶、4 张定制程序化 CanvasTexture、8 面蓝银院旗、8 座冬青霜蓝风铃草花箱、8 盏魔导水银壁灯、长凳书卷与 NPC 夏洛特
 * - 【阶段 3：高质量化】9 道平行斜切丁达尔光束与地面发光阳光斑、昼夜天气实时色温联动、暖琥珀壁灯与冰蓝窗光冷暖对比、光尘与中庭飘雪微粒系统、零泄漏 dispose()
 * - 【阶段 4：创意化】4 处原著微交互 + 2 大独创核心亮点（夏洛特赌约公告栏·冰火对决印记双色魔纹阵对撞；光影柱廊风琴步调·全廊脚步联动+连锁华彩乐章）
 * - 【阶段 5：检查】node --check 零语法错误、全资源 tracker 追踪、贴图克隆隔离、导出契约与坐标防冲突自检
 */

export const SCENE_META = {
  id: 'academy_cloister',
  walkBounds: { minX: -24, maxX: 24, minZ: -2.4, maxZ: 2.6 },
  camera: { height: 4.8, dist: 14.8, fov: 36, lookY: 2.3, minX: -18, maxX: 18 },
  leafType: 'snow',
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['夏洛特赌约公告栏·冰火对决印记', '光影柱廊风琴步调'],
};

// 8 根对称主石柱 X 坐标（跨距严格 6.5 单位，避开全部 5 扇后壁拱门与 4 个微交互，完美构成八度风琴柱廊）
const PILLAR_XS = [-22.75, -16.25, -9.75, -3.25, 3.25, 9.75, 16.25, 22.75];
const ALL_PILLAR_XS = [-27.6, ...PILLAR_XS, 27.6];
// 9 个窗跨中线（保证整条 56 单位长廊明暗交替的丁达尔光影节奏首尾贯通且严格对称）
const SUN_BAY_XS = [-25.1, -19.5, -13.0, -6.5, 0.0, 6.5, 13.0, 19.5, 25.1];

/** 安全创建离屏 Canvas（兼容无 DOM 校验环境） */
function createSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 确定性伪随机数生成器（保证程序化纹理每次渲染一致） */
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 将自绘 Canvas 安全封装为受 tracker 追踪的 sRGB CanvasTexture */
function canvasToTrackedTex(THREE, tracker, canvas, { repeat = false, rx = 1, ry = 1 } = {}) {
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 严格克隆共享纹理并配置独立 repeat（遵守贴图克隆铁律） */
function cloneTrackedTex(tracker, origTex, rx, ry) {
  const src = origTex && typeof origTex.clone === 'function' ? origTex : origTex?.map;
  if (!src || typeof src.clone !== 'function') return null;
  const t = src.clone();
  t.wrapS = src.wrapS;
  t.wrapT = src.wrapT;
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return tracker.tex(t);
}

/** 按墙段物理尺寸归一化 BoxGeometry UV，保证宽墙与窄中段共享一致的法式大块切石比例 */
function scaleBoxUVForWall(geo, w, h, d, refW = 23.8, refH = 8.6) {
  const uv = geo?.attributes?.uv;
  const norm = geo?.attributes?.normal;
  if (!uv || !norm) return geo;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    let su = 1;
    let sv = 1;
    if (ny > 0.5) {
      su = w / refW;
      sv = d / refH;
    } else if (nx > 0.5) {
      su = d / refW;
      sv = h / refH;
    } else {
      su = w / refW;
      sv = h / refH;
    }
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  uv.needsUpdate = true;
  return geo;
}

/** 安全可选链挂接 PBR 法线/粗糙度/凹凸通道（绝不污染共享 worldTex，零 NaN） */
function buildPbrChannels(THREE, tracker, worldTex, kind, rx = 1, ry = 1, { normalScale = 0.65, bumpScale = 0.025 } = {}) {
  const out = {};
  const nSrc = worldTex?.normals?.[kind];
  const bSrc = worldTex?.bumps?.[kind];
  const rSrc = worldTex?.roughness?.[kind];
  const cloneChannel = (src) => {
    if (!src || typeof src.clone !== 'function') return null;
    const t = src.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  };
  if (nSrc) {
    const nt = cloneChannel(nSrc);
    if (nt) {
      out.normalMap = nt;
      out.normalScale = new THREE.Vector2(normalScale, normalScale);
    }
  } else if (bSrc) {
    const bt = cloneChannel(bSrc);
    if (bt) {
      out.bumpMap = bt;
      out.bumpScale = bumpScale;
    }
  }
  if (rSrc) {
    const rt = cloneChannel(rSrc);
    if (rt) out.roughnessMap = rt;
  }
  return out;
}

/** 构造精确双弧哥特尖拱外轮廓管状肋线（左/右两段三次 Bézier 汇聚于尖拱顶，零 NaN） */
function buildPointedArchHalfCurves(THREE, halfW, rise, zOff = 0) {
  const w = Math.max(0.15, halfW);
  const r = Math.max(0.18, rise);
  const leftCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-w, 0, zOff),
    new THREE.Vector3(-w, r * 0.56, zOff),
    new THREE.Vector3(-w * 0.42, r * 0.92, zOff),
    new THREE.Vector3(0, r, zOff)
  );
  const rightCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(w, 0, zOff),
    new THREE.Vector3(w, r * 0.56, zOff),
    new THREE.Vector3(w * 0.42, r * 0.92, zOff),
    new THREE.Vector3(0, r, zOff)
  );
  return { leftCurve, rightCurve };
}

/** 创建 3D 雕刻四叶花格（Quatrefoil Tracery）：外石环 + 真四瓣内尖饰花叶 + 中心镀金花结 */
function buildQuatrefoilUnit(THREE, tracker, radius, tubeR, matStone, matTrim, matAccent) {
  const qg = new THREE.Group();
  const r = Math.max(0.08, radius);
  const tr = Math.max(0.012, tubeR);

  const outerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r, tr * 1.15, 10, 36)), matStone);
  qg.add(outerRing);

  const foilGeo = tracker.geo(new THREE.TorusGeometry(r * 0.34, tr * 0.66, 8, 22));
  const cuspGeo = tracker.geo(new THREE.OctahedronGeometry(tr * 0.92, 0));
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
    const foil = new THREE.Mesh(foilGeo, matTrim);
    foil.position.set(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, 0);
    qg.add(foil);

    const aCusp = (k / 4) * Math.PI * 2;
    const cusp = new THREE.Mesh(cuspGeo, matAccent);
    cusp.position.set(Math.cos(aCusp) * r * 0.26, Math.sin(aCusp) * r * 0.26, tr * 0.32);
    qg.add(cusp);
  }

  const centerBoss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(tr * 1.25, 0)), matAccent);
  centerBoss.position.z = tr * 0.42;
  qg.add(centerBoss);
  return qg;
}

/** 构造真·镂空哥特四叶花窗石栏格 ExtrudeGeometry（真正穿孔四叶草 + 纯净实心翼角 + 精致倒角） */
function buildTrueQuatrefoilPanelGeo(THREE, tracker, panelW, panelH, depth = 0.16) {
  const hw = panelW * 0.5;
  const hh = panelH * 0.5;
  const outer = new THREE.Shape();
  outer.moveTo(-hw, -hh);
  outer.lineTo(hw, -hh);
  outer.lineTo(hw, hh);
  outer.lineTo(-hw, hh);
  outer.closePath();

  // 中央真正穿透的哥特四叶草镂空洞（4 瓣清晰内收尖角 Cusp）
  const rMax = Math.min(hw, hh) * 0.72;
  const lobeR = rMax * 0.50;
  const lobeD = rMax * 0.44;
  const cuspR = rMax * 0.46;
  const qHole = new THREE.Path();
  const lobes = 4;
  const segsPerLobe = 10;
  let started = false;
  for (let k = 0; k < lobes; k++) {
    const baseA = (k / lobes) * Math.PI * 2;
    const nextA = ((k + 1) / lobes) * Math.PI * 2;
    const midA = baseA + Math.PI * 0.25;
    const cx = Math.cos(baseA) * lobeD;
    const cy = Math.sin(baseA) * lobeD;
    // 每个花瓣圆弧从上一个尖角扫到下一个尖角
    const startAng = baseA - Math.PI * 0.62;
    const endAng = baseA + Math.PI * 0.62;
    for (let s = 0; s <= segsPerLobe; s++) {
      const a = startAng + (s / segsPerLobe) * (endAng - startAng);
      const px = cx + Math.cos(a) * lobeR;
      const py = cy + Math.sin(a) * lobeR;
      if (!started) {
        qHole.moveTo(px, py);
        started = true;
      } else {
        qHole.lineTo(px, py);
      }
    }
    // 尖锐内指的哥特尖饰角（Cusp）
    qHole.lineTo(Math.cos(midA) * cuspR, Math.sin(midA) * cuspR);
    if (k === lobes - 1) {
      void nextA;
    }
  }
  qHole.closePath();
  outer.holes.push(qHole);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.translate(0, 0, -depth * 0.5);
  return tracker.geo(geo);
}

/** 安全为几何体烘焙垂直/凹槽环境光遮蔽（反塑料石雕核心工艺，零副作用） */
function applyStoneCavityAO(H, geo, opts = {}) {
  if (H && typeof H.applyVerticalCavityAO === 'function' && geo) {
    H.applyVerticalCavityAO(geo, {
      shadowColor: 0x586f96,
      maxDarken: 0.32,
      ...opts,
    });
  }
  return geo;
}

/** 构造三阶递进雪瓷大理石哥特尖拱门框（圆弧 40 段高精度 + 拱腹凹槽 AO，零浮空细黄丝） */
function buildSteppedGothicDoorArch(THREE, tracker, H, innerW, springY, rise, depth, matOuter, matInner, matKeystone) {
  const ag = new THREE.Group();
  const halfIn = innerW * 0.5;

  function makeArchRingGeo(inHalf, outHalf, inRise, outRise, extDepth, bevelSz = 0.024) {
    const s = new THREE.Shape();
    s.moveTo(-outHalf, 0);
    s.lineTo(-outHalf, springY);
    s.bezierCurveTo(-outHalf, springY + outRise * 0.56, -outHalf * 0.42, springY + outRise * 0.92, 0, springY + outRise);
    s.bezierCurveTo(outHalf * 0.42, springY + outRise * 0.92, outHalf, springY + outRise * 0.56, outHalf, springY);
    s.lineTo(outHalf, 0);
    s.lineTo(inHalf, 0);
    s.lineTo(inHalf, springY);
    s.bezierCurveTo(inHalf, springY + inRise * 0.56, inHalf * 0.42, springY + inRise * 0.92, 0, springY + inRise);
    s.bezierCurveTo(-inHalf * 0.42, springY + inRise * 0.92, -inHalf, springY + inRise * 0.56, -inHalf, springY);
    s.lineTo(-inHalf, 0);
    s.closePath();

    const g = new THREE.ExtrudeGeometry(s, {
      depth: extDepth,
      bevelEnabled: true,
      bevelThickness: bevelSz,
      bevelSize: bevelSz * 0.85,
      bevelSegments: 3,
      curveSegments: 40,
    });
    g.translate(0, 0, -extDepth * 0.5);
    applyStoneCavityAO(H, g, {
      bottomBand: 0.14,
      bottomStrength: 0.22,
      topBand: 0.10,
      topStrength: 0.10,
      downwardStrength: 0.24,
      intradosArch: { innerHalfW: inHalf, springY, rise: inRise, band: 0.24, strength: 0.22 },
    });
    return tracker.geo(g);
  }

  // 第一阶：外层宏伟哥特石券（最宽最浅浮雕）
  const tier1 = new THREE.Mesh(
    makeArchRingGeo(halfIn + 0.14, halfIn + 0.34, rise + 0.12, rise + 0.34, depth * 0.86, 0.028),
    matOuter
  );
  tier1.position.z = 0.04;
  tier1.receiveShadow = true;

  // 第二阶：中层凸起凹槽线脚（立体阶梯阴影）
  const tier2 = new THREE.Mesh(
    makeArchRingGeo(halfIn + 0.04, halfIn + 0.18, rise + 0.02, rise + 0.17, depth * 1.04, 0.022),
    matInner
  );
  tier2.position.z = 0.08;

  // 第三阶：内侧细收门框石线脚
  const tier3 = new THREE.Mesh(
    makeArchRingGeo(halfIn - 0.02, halfIn + 0.07, rise - 0.04, rise + 0.06, depth * 1.12, 0.015),
    matOuter
  );
  tier3.position.z = 0.03;

  // 门两侧柱础基座 + 起拱线雕花石柱头
  const baseGeo = applyStoneCavityAO(H, tracker.geo(new THREE.BoxGeometry(0.42, 0.24, depth * 1.24)), {
    bottomBand: 0.32, bottomStrength: 0.24, downwardStrength: 0.18,
  });
  const capGeo = applyStoneCavityAO(H, tracker.geo(new THREE.BoxGeometry(0.44, 0.14, depth * 1.26)), {
    bottomBand: 0.35, bottomStrength: 0.24, downwardStrength: 0.26,
  });
  const capTrimGeo = applyStoneCavityAO(H, tracker.geo(new THREE.BoxGeometry(0.48, 0.05, depth * 1.32)), {
    bottomBand: 0.40, bottomStrength: 0.18, downwardStrength: 0.22,
  });
  [-1, 1].forEach((side) => {
    const sx = side * (halfIn + 0.18);
    const b = new THREE.Mesh(baseGeo, matInner);
    b.position.set(sx, 0.12, 0.08);
    const c = new THREE.Mesh(capGeo, matOuter);
    c.position.set(sx, springY - 0.04, 0.08);
    const ct = new THREE.Mesh(capTrimGeo, matInner);
    ct.position.set(sx, springY + 0.05, 0.09);
    ag.add(b, c, ct);
  });

  // 拱心石（实体尖顶双阶雪瓷雕刻楔石，严格严密闭合外券尖顶与墙面，彻底消除拱顶微小楔形缝隙！）
  const keyBackShape = new THREE.Shape();
  keyBackShape.moveTo(-0.105, -0.21);
  keyBackShape.lineTo(0.105, -0.21);
  keyBackShape.lineTo(0.185, 0.125);
  keyBackShape.lineTo(0, 0.215);
  keyBackShape.lineTo(-0.185, 0.125);
  keyBackShape.closePath();
  const keyBackDepth = Math.max(0.38, depth * 1.12);
  const keyBackGeo = new THREE.ExtrudeGeometry(keyBackShape, {
    depth: keyBackDepth,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  keyBackGeo.translate(0, 0, -keyBackDepth * 0.5);
  applyStoneCavityAO(H, tracker.geo(keyBackGeo), {
    bottomBand: 0.34, bottomStrength: 0.26, topBand: 0.14, topStrength: 0.12, downwardStrength: 0.26,
  });
  const keyBackWedge = new THREE.Mesh(keyBackGeo, matInner);
  keyBackWedge.position.set(0, springY + rise + 0.165, 0.135);

  const keyFrontShape = new THREE.Shape();
  keyFrontShape.moveTo(-0.072, -0.155);
  keyFrontShape.lineTo(0.072, -0.155);
  keyFrontShape.lineTo(0.125, 0.088);
  keyFrontShape.lineTo(0, 0.152);
  keyFrontShape.lineTo(-0.125, 0.088);
  keyFrontShape.closePath();
  const keyFrontGeo = new THREE.ExtrudeGeometry(keyFrontShape, {
    depth: 0.072,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  keyFrontGeo.translate(0, 0, -0.036);
  applyStoneCavityAO(H, tracker.geo(keyFrontGeo), {
    bottomBand: 0.30, bottomStrength: 0.22, downwardStrength: 0.22,
  });
  const keyFrontShield = new THREE.Mesh(keyFrontGeo, matOuter);
  keyFrontShield.position.set(0, springY + rise + 0.165, 0.335);

  const keyGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.050, 0)), matKeystone);
  keyGem.position.set(0, springY + rise + 0.160, 0.392);
  keyGem.scale.set(0.78, 1.15, 0.36);

  ag.add(tier1, tier2, tier3, keyBackWedge, keyFrontShield, keyGem);
  return ag;
}

/** 程序化晶莹通透斜棱铅条淡冰蓝玻璃纹理（纤细轻盈铅条，令窗外手绘哥特钟塔与雪庭喷泉通透清晰！） */
function buildLeadedGlassTex(THREE, tracker, { tintHex = 'rgba(186, 230, 253, 0.12)', leadHex = 'rgba(120, 155, 205, 0.22)' } = {}) {
  const c = createSafeCanvas(256, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 256, 512);

  // 晶莹清透淡冰蓝微反光天光膜
  const g = ctx.createLinearGradient(0, 0, 256, 512);
  g.addColorStop(0.0, 'rgba(224, 244, 255, 0.14)');
  g.addColorStop(0.35, tintHex);
  g.addColorStop(0.70, 'rgba(165, 216, 252, 0.06)');
  g.addColorStop(1.0, 'rgba(219, 238, 255, 0.11)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);

  // 轻柔斜向水晶反光丝带
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.beginPath();
  ctx.moveTo(0, 96);
  ctx.lineTo(256, 28);
  ctx.lineTo(256, 72);
  ctx.lineTo(0, 140);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, 314);
  ctx.lineTo(256, 248);
  ctx.lineTo(256, 270);
  ctx.lineTo(0, 336);
  ctx.closePath();
  ctx.fill();

  // 轻盈疏朗哥特斜棱铅条网格（Diamond Quarries：step = 48, lineWidth = 1.1）
  ctx.strokeStyle = leadHex;
  ctx.lineWidth = 1.1;
  const step = 48;
  for (let i = -512; i <= 768; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, 512);
    ctx.lineTo(i + 256, 0);
    ctx.stroke();
  }
  // 极细冰晶高光伴边
  ctx.strokeStyle = 'rgba(232, 246, 255, 0.14)';
  ctx.lineWidth = 0.6;
  for (let i = -512; i <= 768; i += step) {
    ctx.beginPath();
    ctx.moveTo(i + 1.0, 0);
    ctx.lineTo(i + 257.0, 512);
    ctx.stroke();
  }

  return canvasToTrackedTex(THREE, tracker, c, { repeat: false });
}

/** 程序化大门尖拱定制彩绘气窗玻璃贴图（宿舍暖霜菱格 / 水系碧波穹弧 / 冰系雪晶棱阵，一门一韵绝不雷同！） */
function buildDoorTransomGlassTex(THREE, tracker, { style = 'water' } = {}) {
  const w = 512;
  const h = 256;
  const c = createSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const cx = w * 0.5;
  const cy = h * 0.56;

  if (style === 'dorm') {
    // 东区宿舍 312：温馨暖琥珀磨砂菱格气窗（室内炉火暖光感 + 复古黄铜斜棱铅格）
    const warmGrad = ctx.createRadialGradient(cx, h * 0.72, 16, cx, h * 0.65, 290);
    warmGrad.addColorStop(0.0, '#fff9e6');
    warmGrad.addColorStop(0.40, '#f7dca4');
    warmGrad.addColorStop(0.78, '#d49d57');
    warmGrad.addColorStop(1.0, '#825128');
    ctx.fillStyle = warmGrad;
    ctx.fillRect(0, 0, w, h);

    // 细腻暖磨砂菱形铅条格（Diamond Quarries）
    const step = 36;
    ctx.strokeStyle = 'rgba(92, 58, 28, 0.68)';
    ctx.lineWidth = 2.4;
    for (let i = -h; i <= w + h; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i, h);
      ctx.lineTo(i + h, 0);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 242, 206, 0.45)';
    ctx.lineWidth = 1.0;
    for (let i = -h; i <= w + h; i += step) {
      ctx.beginPath();
      ctx.moveTo(i + 1.5, 0);
      ctx.lineTo(i + h + 1.5, h);
      ctx.stroke();
    }
    // 中央暖金菱花饰徽
    ctx.strokeStyle = '#e8c16b';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 54);
    ctx.lineTo(cx + 54, cy);
    ctx.lineTo(cx, cy + 54);
    ctx.lineTo(cx - 54, cy);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 250, 232, 0.42)';
    ctx.fill();
    return canvasToTrackedTex(THREE, tracker, c, { repeat: false });
  }

  if (style === 'water') {
    // 水系魔导教室：皇家海蓝→澄青层叠波涛彩绘尖拱气窗 + 香槟金水纹铅线
    const seaGrad = ctx.createLinearGradient(0, h, 0, 0);
    seaGrad.addColorStop(0.0, '#10357c');
    seaGrad.addColorStop(0.38, '#1b67cc');
    seaGrad.addColorStop(0.72, '#4cc9f0');
    seaGrad.addColorStop(1.0, '#dcf8ff');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 0, w, h);

    // 5 层流动碧青波浪彩玻带
    const waveLayers = [
      { baseY: 224, amp: 14, freq: 0.028, ph: 0.2, fill: 'rgba(14, 48, 118, 0.56)', stroke: '#e8c670' },
      { baseY: 184, amp: 16, freq: 0.032, ph: 1.4, fill: 'rgba(26, 102, 204, 0.52)', stroke: '#f0d484' },
      { baseY: 142, amp: 15, freq: 0.026, ph: 2.5, fill: 'rgba(56, 189, 248, 0.44)', stroke: '#e8f9ff' },
      { baseY: 100, amp: 12, freq: 0.034, ph: 0.8, fill: 'rgba(125, 226, 255, 0.36)', stroke: '#f6d98a' },
    ];
    waveLayers.forEach((wl) => {
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) {
        const y = wl.baseY + Math.sin(x * wl.freq + wl.ph) * wl.amp + Math.cos(x * wl.freq * 0.5) * (wl.amp * 0.35);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = wl.fill;
      ctx.fill();
      ctx.strokeStyle = wl.stroke;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const y = wl.baseY + Math.sin(x * wl.freq + wl.ph) * wl.amp + Math.cos(x * wl.freq * 0.5) * (wl.amp * 0.35);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });

    // 拱心澄清水滴圣环与香槟金同心弧线
    ctx.strokeStyle = 'rgba(236, 204, 122, 0.86)';
    ctx.lineWidth = 2.6;
    [76, 138, 198].forEach((r) => {
      ctx.beginPath();
      ctx.arc(cx, h * 0.96, r, Math.PI, 0);
      ctx.stroke();
    });
    const orb = ctx.createRadialGradient(cx, cy - 8, 6, cx, cy - 8, 68);
    orb.addColorStop(0.0, 'rgba(255, 255, 255, 0.88)');
    orb.addColorStop(0.45, 'rgba(125, 232, 255, 0.42)');
    orb.addColorStop(1.0, 'rgba(56, 189, 248, 0.0)');
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, w, h);
    return canvasToTrackedTex(THREE, tracker, c, { repeat: false });
  }

  if (style === 'ice') {
    // 冰系八座静室：冰晶切面六芒雪花彩玻气窗 + 铂银结晶棱线
    const iceGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 280);
    iceGrad.addColorStop(0.0, '#f7feff');
    iceGrad.addColorStop(0.36, '#c2f0ff');
    iceGrad.addColorStop(0.72, '#5cb8e6');
    iceGrad.addColorStop(1.0, '#1a4f84');
    ctx.fillStyle = iceGrad;
    ctx.fillRect(0, 0, w, h);

    // 冰晶折面三角形高光带
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.24)' : 'rgba(165, 234, 255, 0.18)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-26, -240);
      ctx.lineTo(26, -240);
      ctx.closePath();
      ctx.fill();
    }
    // 中心六芒冰晶雪花铂银铅线
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.92)';
    ctx.lineWidth = 3.0;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(dx * 116, dy * 116);
      ctx.stroke();
      [48, 82].forEach((r) => {
        const px = dx * r;
        const py = dy * r;
        const a1 = a + Math.PI * 0.28;
        const a2 = a - Math.PI * 0.28;
        ctx.beginPath();
        ctx.moveTo(px + Math.cos(a1) * 20, py + Math.sin(a1) * 20);
        ctx.lineTo(px, py);
        ctx.lineTo(px + Math.cos(a2) * 20, py + Math.sin(a2) * 20);
        ctx.stroke();
      });
    }
    ctx.strokeStyle = 'rgba(202, 224, 244, 0.85)';
    ctx.lineWidth = 2.2;
    [54, 108, 168].forEach((r) => {
      ctx.beginPath();
      for (let k = 0; k <= 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    });
    ctx.restore();
    return canvasToTrackedTex(THREE, tracker, c, { repeat: false });
  }

  const palettes = {
    ceremonial: { core: '#fffdf2', mid: '#f8e2a8', edge: '#6d4b26', rim: '#f4d57c' },
    library:    { core: '#faf7ff', mid: '#c8b8f5', edge: '#3d2c7a', rim: '#e5c16b' },
  };
  const pal = palettes[style] || palettes.ceremonial;

  // 柔和径向圣徽光晕底色（中心乳白冰光 -> 外沿雅致金辉/星紫）
  const rad = ctx.createRadialGradient(cx, cy, 14, cx, cy, 275);
  rad.addColorStop(0.0, pal.core);
  rad.addColorStop(0.32, '#e6f5ff');
  rad.addColorStop(0.68, pal.mid);
  rad.addColorStop(1.0, pal.edge);
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, w, h);

  // 中心十六芒圣徽柔和光瓣
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 16; i++) {
    ctx.rotate(Math.PI / 8);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.24)' : 'rgba(235, 205, 128, 0.14)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-10, -240);
    ctx.lineTo(10, -240);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 精细哥特同心弧形彩玻分格与淡金铅线
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = 2.6;
  [74, 126, 178, 226].forEach((r, idx) => {
    ctx.globalAlpha = idx === 0 ? 0.90 : 0.68;
    ctx.beginPath();
    ctx.arc(cx, h * 0.98, r, Math.PI, 0);
    ctx.stroke();
  });

  // 优雅扇形辐射金铅线（12 根精确发散，无杂乱斜格布）
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 2.2;
  for (let i = 1; i < 12; i++) {
    const a = Math.PI + (i / 12) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 66, h * 0.98 + Math.sin(a) * 66);
    ctx.lineTo(cx + Math.cos(a) * 265, h * 0.98 + Math.sin(a) * 265);
    ctx.stroke();
  }

  // 外缘精致花瓣扇贝金丝带
  ctx.globalAlpha = 0.80;
  ctx.lineWidth = 2.0;
  for (let i = 0; i < 12; i++) {
    const a = Math.PI + ((i + 0.5) / 12) * Math.PI;
    const bx = cx + Math.cos(a) * 152;
    const by = h * 0.98 + Math.sin(a) * 152;
    ctx.beginPath();
    ctx.arc(bx, by, 13, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 中心柔和白金圣辉叠光
  ctx.globalAlpha = 1.0;
  const centerGlow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 86);
  centerGlow.addColorStop(0.0, 'rgba(255, 255, 255, 0.72)');
  centerGlow.addColorStop(0.55, 'rgba(224, 244, 255, 0.24)');
  centerGlow.addColorStop(1.0, 'rgba(224, 244, 255, 0)');
  ctx.fillStyle = centerGlow;
  ctx.fillRect(0, 0, w, h);

  return canvasToTrackedTex(THREE, tracker, c, { repeat: false });
}

/** 东区宿舍大门专属：暖琥珀磨砂菱格窗贴图 */
function buildDormDiamondWindowTex(THREE, tracker) {
  const w = 256;
  const h = 384;
  const c = createSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const g = ctx.createRadialGradient(w * 0.5, h * 0.52, 12, w * 0.5, h * 0.52, 220);
  g.addColorStop(0.0, '#fff9e4');
  g.addColorStop(0.45, '#f6d89c');
  g.addColorStop(0.82, '#cb934d');
  g.addColorStop(1.0, '#8d5a2b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 暖光斜向磨砂高光
  ctx.fillStyle = 'rgba(255, 252, 240, 0.20)';
  ctx.beginPath();
  ctx.moveTo(0, 72);
  ctx.lineTo(w, 16);
  ctx.lineTo(w, 68);
  ctx.lineTo(0, 124);
  ctx.closePath();
  ctx.fill();

  const step = 36;
  ctx.strokeStyle = 'rgba(84, 52, 26, 0.66)';
  ctx.lineWidth = 2.6;
  for (let i = -h; i <= w + h; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + h, h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, h);
    ctx.lineTo(i + h, 0);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 242, 210, 0.42)';
  ctx.lineWidth = 1.0;
  for (let i = -h; i <= w + h; i += step) {
    ctx.beginPath();
    ctx.moveTo(i + 1.5, 0);
    ctx.lineTo(i + h + 1.5, h);
    ctx.stroke();
  }

  return canvasToTrackedTex(THREE, tracker, c, { repeat: false });
}

/** 东区宿舍大门专属：锐利黄铜雕刻 312 房号铭牌贴图 */
function buildDormRoomNumberTex(THREE, tracker, roomNo = '312') {
  const w = 512;
  const h = 256;
  const c = createSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0.0, '#edd086');
  bg.addColorStop(0.45, '#d6ac55');
  bg.addColorStop(1.0, '#a87d32');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 拉丝黄铜高光与双线雕刻暗框
  ctx.strokeStyle = '#5c3c14';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = '#fff1c2';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // 四角复古黄铜螺钉
  [[38, 38], [w - 38, 38], [38, h - 38], [w - 38, h - 38]].forEach(([sx, sy]) => {
    ctx.fillStyle = '#6c4918';
    ctx.beginPath();
    ctx.arc(sx, sy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f9e3a8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(sx - 5, sy);
    ctx.lineTo(sx + 5, sy);
    ctx.stroke();
  });

  // 居中深褐阴刻衬线房号「312」
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 132px "Cinzel", Georgia, "Times New Roman", serif';
  ctx.fillStyle = 'rgba(255, 244, 206, 0.55)';
  ctx.fillText(roomNo, w * 0.5 + 2, h * 0.54 + 3);
  ctx.fillStyle = '#2d1a09';
  ctx.fillText(roomNo, w * 0.5, h * 0.54);

  return canvasToTrackedTex(THREE, tracker, c, { repeat: false });
}

/** 冰系八座静室大门专属：冰蓝晶格尖拱彩玻贴图 */
function buildIceCrystalGlassTex(THREE, tracker) {
  const w = 256;
  const h = 512;
  const c = createSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0.0, '#eefcff');
  g.addColorStop(0.32, '#a7e6fd');
  g.addColorStop(0.72, '#4ba8e0');
  g.addColorStop(1.0, '#1e5b98');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 冰晶折面斜切反光带
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.beginPath();
  ctx.moveTo(0, 80);
  ctx.lineTo(w, 12);
  ctx.lineTo(w, 96);
  ctx.lineTo(0, 164);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(224, 248, 255, 0.18)';
  ctx.beginPath();
  ctx.moveTo(0, 290);
  ctx.lineTo(w, 210);
  ctx.lineTo(w, 260);
  ctx.lineTo(0, 340);
  ctx.closePath();
  ctx.fill();

  // 冰晶菱格铂银铅线
  const step = 44;
  ctx.strokeStyle = 'rgba(218, 240, 255, 0.72)';
  ctx.lineWidth = 2.0;
  for (let i = -h; i <= w + h; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + h * 0.55, h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, h);
    ctx.lineTo(i + h * 0.55, 0);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(28, 78, 128, 0.36)';
  ctx.lineWidth = 1.2;
  for (let i = -h; i <= w + h; i += step) {
    ctx.beginPath();
    ctx.moveTo(i + 2, 0);
    ctx.lineTo(i + h * 0.55 + 2, h);
    ctx.stroke();
  }

  return canvasToTrackedTex(THREE, tracker, c, { repeat: false });
}

/* ============================================================================
 * 定制程序化高清 CanvasTexture 工坊（共 4 张，均经 tracker.tex 追踪）
 * ============================================================================ */

/** 贴图 1：走廊大理石皇家蓝金几何拼花地砖（1024×1024，温润控曝雪灰大理石 + 清晰冰蓝/皇家蓝星芒嵌花） */
function buildCloisterFloorTex(THREE, tracker) {
  const S = 1024;
  const c = createSafeCanvas(S, S);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const rng = makeRng(2026041);

  // 温润控曝雪灰大理石基底（告别死白 #FFFFFF 过曝）
  ctx.fillStyle = '#c8d5e7';
  ctx.fillRect(0, 0, S, S);

  // 主体规整大块大理石石砖格（柔和冷暖交错 + 细腻嵌缝）
  const tile = 128;
  for (let gy = 0; gy < 8; gy++) {
    for (let gx = 0; gx < 8; gx++) {
      const px = gx * tile;
      const py = gy * tile;
      const alt = (gx + gy) % 2 === 0;
      ctx.fillStyle = alt ? '#d5e0ef' : '#bfd0e5';
      ctx.fillRect(px + 2, py + 2, tile - 4, tile - 4);
      // 砖块内斜向微妙石纹明暗
      const tg = ctx.createLinearGradient(px, py, px + tile, py + tile);
      tg.addColorStop(0, 'rgba(245, 250, 255, 0.22)');
      tg.addColorStop(1, 'rgba(110, 134, 168, 0.14)');
      ctx.fillStyle = tg;
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      // 清晰柔和石缝
      ctx.strokeStyle = 'rgba(84, 108, 146, 0.46)';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(px + 1, py + 1, tile - 2, tile - 2);
      // 交汇处皇家蓝+冰青嵌石菱格
      ctx.fillStyle = '#1b3b75';
      ctx.beginPath();
      ctx.moveTo(px, py - 12);
      ctx.lineTo(px + 12, py);
      ctx.lineTo(px, py + 12);
      ctx.lineTo(px - 12, py);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7bb4e8';
      ctx.beginPath();
      ctx.moveTo(px, py - 5);
      ctx.lineTo(px + 5, py);
      ctx.lineTo(px, py + 5);
      ctx.lineTo(px - 5, py);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 天然细腻大理石冰蓝灰脉纹
  for (let i = 0; i < 64; i++) {
    ctx.strokeStyle = `rgba(98, 124, 162, ${0.09 + rng() * 0.11})`;
    ctx.lineWidth = 1.2 + rng() * 2.6;
    ctx.beginPath();
    let x = rng() * S;
    let y = rng() * S;
    ctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += (rng() - 0.5) * 165;
      y += (rng() - 0.5) * 140;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // 走廊上下皇家蓝金几何嵌花滚边带
  const drawBorderBand = (yTop, bandH) => {
    ctx.fillStyle = '#173061';
    ctx.fillRect(0, yTop, S, bandH);
    ctx.fillStyle = '#254c92';
    ctx.fillRect(0, yTop + 10, S, bandH - 20);
    // 内外香槟金双细嵌线
    ctx.fillStyle = '#cfa956';
    ctx.fillRect(0, yTop + 5, S, 4);
    ctx.fillRect(0, yTop + bandH - 9, S, 4);
    // 清晰冰蓝+淡金几何菱格嵌花连纹
    for (let x = 32; x < S; x += 64) {
      const cy = yTop + bandH * 0.5;
      ctx.fillStyle = 'rgba(135, 194, 245, 0.32)';
      ctx.beginPath();
      ctx.moveTo(x, cy - 16);
      ctx.lineTo(x + 20, cy);
      ctx.lineTo(x, cy + 16);
      ctx.lineTo(x - 20, cy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(235, 205, 128, 0.85)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = '#dceeff';
      ctx.beginPath();
      ctx.arc(x, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawBorderBand(70, 68);
  drawBorderBand(886, 68);

  // 中央主步行道：清晰典雅大理石冰蓝几何嵌花星阵带
  ctx.fillStyle = 'rgba(205, 221, 241, 0.65)';
  ctx.fillRect(0, 412, S, 200);
  ctx.fillStyle = '#1c3e7a';
  ctx.fillRect(0, 412, S, 10);
  ctx.fillRect(0, 602, S, 10);
  ctx.fillStyle = '#cfa858';
  ctx.fillRect(0, 426, S, 4);
  ctx.fillRect(0, 594, S, 4);

  for (let x = 128; x < S; x += 256) {
    // 冰蓝八角几何嵌花底框
    ctx.fillStyle = '#2d589f';
    ctx.beginPath();
    ctx.moveTo(x, 444);
    ctx.lineTo(x + 68, 512);
    ctx.lineTo(x, 580);
    ctx.lineTo(x - 68, 512);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d8b460';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // 内层冰青交叉四芒星
    ctx.fillStyle = '#8ec5f2';
    ctx.beginPath();
    ctx.moveTo(x, 466);
    ctx.lineTo(x + 14, 498);
    ctx.lineTo(x + 46, 512);
    ctx.lineTo(x + 14, 526);
    ctx.lineTo(x, 558);
    ctx.lineTo(x - 14, 526);
    ctx.lineTo(x - 46, 512);
    ctx.lineTo(x - 14, 498);
    ctx.closePath();
    ctx.fill();

    // 中心香槟金菱晶
    ctx.fillStyle = '#edd28e';
    ctx.beginPath();
    ctx.arc(x, 512, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  return canvasToTrackedTex(THREE, tracker, c, { repeat: true, rx: 11, ry: 1 });
}

/** 4 块 GPT 精雕 RGBA 剪影门牌中央釉面写字槽精准 UV 布局表（严格对齐 1024×512 原图，绝不压雕花） */
const SCULPTED_PLAQUE_TEXT_LAYOUT = {
  plaque_asra_water:   { titleY: 0.525, subY: 0.720, maxW: 0.68, titlePx: 84, subPx: 33 },
  plaque_asra_ice:     { titleY: 0.520, subY: 0.658, maxW: 0.76, titlePx: 76, subPx: 30 },
  plaque_asra_library: { titleY: 0.608, subY: 0.774, maxW: 0.74, titlePx: 78, subPx: 31 },
  plaque_asra_alchemy: { titleY: 0.535, subY: 0.686, maxW: 0.66, titlePx: 78, subPx: 30 },
};

/** 生成居中锐利中文金字/冰银字透明文字覆盖贴图（1024×512，精准落入 GPT 剪影门牌深蓝/深紫釉面槽，增强抗景深对比度） */
function buildSculptedPlaqueTextTex(THREE, tracker, {
  textureKey = 'plaque_asra_water',
  title = '',
  subtitle = '',
  titleColor = '#fff4cf',
  subtitleColor = '#bae6fd',
} = {}) {
  const w = 1024;
  const h = 512;
  const c = createSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const layout = SCULPTED_PLAQUE_TEXT_LAYOUT[textureKey] || SCULPTED_PLAQUE_TEXT_LAYOUT.plaque_asra_water;
  const cx = w * 0.5;
  const maxTextW = w * layout.maxW;
  const midY = h * ((layout.titleY + layout.subY) * 0.5);

  // 柔和深釉椭圆微暗衬底（严控在中央写字槽内不触雕花，显著增强高处匾额抗景深文字锐度与对比）
  ctx.save();
  ctx.translate(cx, midY);
  ctx.scale(maxTextW * 0.54, h * 0.22);
  const backplateGrad = ctx.createRadialGradient(0, 0, 0.15, 0, 0, 1.0);
  backplateGrad.addColorStop(0.0, 'rgba(5, 13, 34, 0.52)');
  backplateGrad.addColorStop(0.68, 'rgba(6, 15, 38, 0.28)');
  backplateGrad.addColorStop(1.0, 'rgba(6, 15, 38, 0.0)');
  ctx.fillStyle = backplateGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (title) {
    const ty = h * (subtitle ? layout.titleY : (layout.titleY + layout.subY) * 0.5);
    ctx.font = `700 ${layout.titlePx}px "Noto Serif SC", "Songti SC", "Microsoft YaHei", Georgia, serif`;
    // 高对比深蓝黑双层雕塑轮廓描边 + 柔投影，对抗屏幕顶部景深模糊仍保持字迹清晰可读
    ctx.save();
    ctx.shadowColor = 'rgba(3, 8, 22, 0.96)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 4;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6.5;
    ctx.strokeStyle = 'rgba(4, 10, 28, 0.94)';
    ctx.strokeText(title, cx, ty, maxTextW);
    ctx.fillStyle = titleColor;
    ctx.fillText(title, cx, ty, maxTextW);
    ctx.restore();
  }

  if (subtitle) {
    const sy = h * layout.subY;
    ctx.font = `700 ${layout.subPx}px "Cinzel", Georgia, "Microsoft YaHei", serif`;
    ctx.save();
    ctx.shadowColor = 'rgba(3, 8, 22, 0.94)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 2;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.8;
    ctx.strokeStyle = 'rgba(4, 10, 28, 0.88)';
    ctx.strokeText(subtitle, cx, sy, maxTextW * 0.94);
    ctx.fillStyle = subtitleColor;
    ctx.fillText(subtitle, cx, sy, maxTextW * 0.94);
    ctx.restore();
  }

  return canvasToTrackedTex(THREE, tracker, c, { repeat: false });
}

/**
 * 构建 GPT 精雕 RGBA 透明轮廓剪影教室门牌（底层调用 H.createHeraldicPlaqueMesh）
 * 彻底释放猫头鹰山花、巴洛克水滴卷草、哥特冰棱八角星、新艺术星月烧瓶异形剪影，
 * 零矩形框套框，自带贴墙剪影柔影与居中锐利中文金字/冰银字！
 */
function createSculptedDoorPlaque(THREE, tracker, H, {
  textureKey = 'plaque_asra_water',
  width = 1.98,
  height = 0.99,
  title = '',
  subtitle = '',
  titleColor = '#fff4cf',
  subtitleColor = '#bae6fd',
  tint = 0xffffff,
  emissiveHex = 0x2563eb,
} = {}) {
  const safeW = Math.max(0.6, Number(width) || 1.98);
  const safeH = Math.max(0.3, Number(height) || 0.99);
  const plaque = H.createHeraldicPlaqueMesh(tracker, {
    textureKey,
    width: safeW,
    height: safeH,
    depth: 0.04,
    title: '',
    subtitle: '',
    labelPlate: false,
    frameStyle: 'gold',
    mounting: 'wall',
  });

  // 隐藏外置死板矩形方框/背板/铆钉，100% 呈现 GPT 精雕透明轮廓异形剪影（严禁框套框！）
  for (let i = 0; i < plaque.children.length; i++) {
    const ch = plaque.children[i];
    if (ch && ch !== plaque.plateMesh) {
      ch.visible = false;
    }
  }

  const plateMesh = plaque.plateMesh;
  if (plateMesh) {
    const fw = Math.min(safeW, safeH) * 0.095;
    const iw = Math.max(0.10, safeW * 0.5 - fw);
    const ih = Math.max(0.08, safeH * 0.5 - fw);
    const scaleX = safeW / (iw * 2.02);
    const scaleY = safeH / (ih * 2.02);
    plateMesh.scale.set(scaleX, scaleY, 1);
    plateMesh.position.set(0, 0, 0.036);
    plateMesh.castShadow = false;
    plateMesh.receiveShadow = true;

    const artMat = plateMesh.material;
    if (artMat) {
      artMat.color.setHex(tint);
      artMat.transparent = true;
      artMat.alphaTest = 0.16;
      artMat.depthWrite = true;
      artMat.roughness = 0.62;
      artMat.metalness = 0.14;
      artMat.emissive = new THREE.Color(emissiveHex);
      if (artMat.map) artMat.emissiveMap = artMat.map;
      artMat.emissiveIntensity = 0.14;
      artMat.needsUpdate = true;
    }

    // 紧贴石墙的同剪影柔影浮雕投影层（随 WebP 异步加载自动同步异形轮廓，零方形脏边！）
    if (artMat && artMat.map) {
      const shadowMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: artMat.map,
        color: 0x000000,
        transparent: true,
        opacity: 0.28,
        alphaTest: 0.16,
        depthWrite: false,
      }));
      const shadowMesh = new THREE.Mesh(plateMesh.geometry, shadowMat);
      shadowMesh.scale.copy(plateMesh.scale);
      shadowMesh.position.set(0.022, -0.028, 0.008);
      shadowMesh.renderOrder = 1;
      plaque.add(shadowMesh);
    }
  }

  // 居中锐利中文金字/冰银字独立覆盖层（不受 WebP 异步升级影响，永不偏移、永不糊字！）
  const textTex = buildSculptedPlaqueTextTex(THREE, tracker, {
    textureKey,
    title,
    subtitle,
    titleColor,
    subtitleColor,
  });
  if (textTex) {
    const textMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: textTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const textPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(safeW, safeH)), textMat);
    textPlane.position.set(0, 0, 0.052);
    textPlane.renderOrder = 4;
    plaque.add(textPlane);
  }

  return plaque;
}

/** 贴图 3：「夏洛特赌约公告栏」木框布告板（512×384，羊皮纸、冰火赌约火漆印、通知与社团海报） */
function buildBulletinBoardTex(THREE, tracker) {
  const c = createSafeCanvas(512, 384);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const rng = makeRng(88421);

  // 暖棕软木/深绿绒布底板
  ctx.fillStyle = '#473426';
  ctx.fillRect(0, 0, 512, 384);
  ctx.fillStyle = '#5c4331';
  ctx.fillRect(14, 14, 484, 356);

  // 软木颗粒纹理
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,235,205,0.06)' : 'rgba(25,14,8,0.11)';
    ctx.fillRect(16 + rng() * 480, 16 + rng() * 352, 2 + rng() * 4, 2 + rng() * 3);
  }

  // 顶部学院黄铜标题牌
  ctx.fillStyle = '#1e3a6e';
  ctx.fillRect(148, 22, 216, 30);
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(148, 22, 216, 30);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('圣阿斯拉 · 学院公告栏', 256, 42);

  // 左侧羊皮纸：课程时间与演武通知
  const drawNote = (x, y, w, h, rot, bgHex, headerHex, title, lines) => {
    ctx.save();
    ctx.translate(x + w * 0.5, y + h * 0.5);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(15, 10, 6, 0.35)';
    ctx.fillRect(-w * 0.5 + 4, -h * 0.5 + 5, w, h);
    ctx.fillStyle = bgHex;
    ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
    ctx.strokeStyle = 'rgba(120, 88, 52, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-w * 0.5, -h * 0.5, w, h);
    ctx.fillStyle = headerHex;
    ctx.fillRect(-w * 0.5, -h * 0.5, w, 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 0, -h * 0.5 + 14);
    ctx.fillStyle = '#3b2c20';
    ctx.font = '10px serif';
    ctx.textAlign = 'left';
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, -w * 0.5 + 8, -h * 0.5 + 36 + idx * 16);
    });
    // 图钉
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(0, -h * 0.5 + 5, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawNote(28, 66, 128, 134, -0.05, '#f6ebd2', '#1d4ed8', '水/冰系课表', [
    '晨课：水系魔导',
    '  安娜·贝尔导师',
    '午课：冰系静室',
    '  艾诺导师(八座)',
    '地点：中央教学廊',
    '切勿迟到！',
  ]);

  drawNote(34, 218, 122, 124, 0.04, '#eef6ff', '#0284c7', '寻猫启事', [
    '特征：蓬松橘猫',
    '常于钟塔晒太阳',
    '爱吃焦糖布丁',
    '线索请交图书馆',
    '悬赏：红茶一壶',
  ]);

  // 右侧：星辰祭社团海报 + 甜品特供单
  drawNote(358, 64, 126, 142, 0.045, '#f3ecff', '#4f46e5', '星穹社招新', [
    '✦ 星辰观测会 ✦',
    '每周五夜 顶层',
    '共赏极光与月相',
    '附赠热红茶点心',
    '欢迎新生报名',
  ]);

  drawNote(354, 224, 130, 118, -0.035, '#fff4e0', '#b45309', '食堂今日限定', [
    '★ 焦糖布丁圣地',
    '双倍焦糖脆壳',
    '巴依香料炖锅',
    '出炉：黄昏五时',
  ]);

  // 正中央视觉焦点：《夏洛特冰火切磋赌约书》大羊皮纸 + 冰火双徽 + 鲜红火漆蜡印
  ctx.save();
  ctx.translate(256, 206);
  ctx.rotate(-0.018);
  ctx.fillStyle = 'rgba(10, 6, 4, 0.45)';
  ctx.fillRect(-86, -124, 178, 256);

  const pg = ctx.createLinearGradient(-88, -128, 88, 128);
  pg.addColorStop(0, '#fbf0d4');
  pg.addColorStop(0.55, '#f3dfa8');
  pg.addColorStop(1, '#e5c682');
  ctx.fillStyle = pg;
  ctx.fillRect(-88, -128, 176, 252);

  // 羊皮纸烧灼金红花边
  ctx.strokeStyle = '#9a3412';
  ctx.lineWidth = 3;
  ctx.strokeRect(-81, -121, 162, 238);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-76, -116, 152, 228);

  // 赌约标题
  ctx.fillStyle = '#7f1d1d';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('冰火切磋赌约书', 0, -90);

  // 左右冰火对决微型双徽
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(-44, -46, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('❄', -44, -39);

  ctx.strokeStyle = '#ea580c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(44, -46, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f97316';
  ctx.fillText('✦', 44, -39);

  ctx.fillStyle = '#991b1b';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('VS', 0, -41);

  // 赌约正文横线与手写笔迹
  ctx.fillStyle = '#3f2718';
  ctx.font = '11px serif';
  ctx.fillText('立约人：夏洛特 × 希尔维亚', 0, -6);
  ctx.fillText('场地：结界演武训练场', 0, 14);
  ctx.fillText('赌注：一月食堂焦糖布丁', 0, 34);
  ctx.fillText('「赤焰绝不输于寒冰！」', 0, 56);

  // 鲜红火漆印章（立体高光 + 缎带）
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.moveTo(-10, 92);
  ctx.lineTo(-22, 118);
  ctx.lineTo(-4, 112);
  ctx.lineTo(6, 120);
  ctx.lineTo(14, 92);
  ctx.closePath();
  ctx.fill();

  const sealGrad = ctx.createRadialGradient(-4, 84, 3, 0, 88, 22);
  sealGrad.addColorStop(0, '#f87171');
  sealGrad.addColorStop(0.55, '#dc2626');
  sealGrad.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = sealGrad;
  ctx.beginPath();
  ctx.arc(0, 88, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('C', 0, 93);

  // 顶部双红金图钉
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(-62, -118, 5, 0, Math.PI * 2);
  ctx.arc(62, -118, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 内框木雕金钉边
  ctx.strokeStyle = '#c8a156';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 488, 360);

  return canvasToTrackedTex(THREE, tracker, c, { repeat: false });
}

/** 贴图 4：斜切阳光地面光斑柔边贴图（256×256，温和控曝打造通透光影带而非死白） */
function buildSunPatchTex(THREE, tracker) {
  const c = createSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  // 平行四边形哥特窗格光斑（带清晰窗棂暗格投影，峰值克制在 0.58 防止地面烧死白）
  ctx.save();
  ctx.translate(128, 128);
  const gr = ctx.createRadialGradient(0, 0, 12, 0, 0, 118);
  gr.addColorStop(0, 'rgba(255,248,230,0.58)');
  gr.addColorStop(0.58, 'rgba(255,244,218,0.34)');
  gr.addColorStop(0.86, 'rgba(255,238,200,0.10)');
  gr.addColorStop(1, 'rgba(255,238,200,0)');
  ctx.fillStyle = gr;

  // 哥特尖拱斜影外形
  ctx.beginPath();
  ctx.moveTo(-74, 102);
  ctx.lineTo(-42, -56);
  ctx.quadraticCurveTo(-18, -104, 24, -110);
  ctx.quadraticCurveTo(64, -92, 76, -48);
  ctx.lineTo(44, 102);
  ctx.closePath();
  ctx.fill();

  // 精致哥特窗棂斜格暗影
  ctx.globalCompositeOperation = 'destination-out';
  ctx.strokeStyle = 'rgba(0,0,0,0.48)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-16, 105);
  ctx.lineTo(18, -110);
  ctx.moveTo(-64, 34);
  ctx.lineTo(66, 34);
  ctx.moveTo(-54, -28);
  ctx.lineTo(74, -28);
  ctx.stroke();
  ctx.restore();

  return canvasToTrackedTex(THREE, tracker, c, { repeat: false });
}

// 旧版平庸 PPT 蓝方块门牌函数 buildDoorCrestTex 已彻底淘汰，全廊门牌统一升级为 createSculptedDoorPlaque (H.createHeraldicPlaqueMesh + GPT RGBA 剪影)

/* ============================================================================
 * 主场景构建函数 buildScene(THREE, ctx)
 * ============================================================================ */
export function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'scene_academy_cloister';

  // 动态对象与更新句柄集合
  const animFlags = [];
  const wallLamps = [];
  const organRings = [];
  const sunShafts = [];
  const sunPatchMats = [];
  const chandeliers = [];
  const exteriorTrees = [];
  const foliageClusters = [];
  const interactMarkers = [];

  // ==========================================================================
  // 【阶段 1：精制】空间比例、三层景深构图、8 跨哥特石拱连廊骨架与 7 处出口地标
  // ==========================================================================

  // 1.1 共享基础 PBR 材质库（背景浅缝大块切石灰岩 + 柱廊/拱券/穹顶纯净雪瓷大理石，绝不混绑砖缝！）
  const porcelainWallTex = cloneTrackedTex(tracker, worldTex?.stoneWall?.('porcelain'), 5.5, 2.0);
  const carvedMarbleTex = cloneTrackedTex(tracker, worldTex?.carvedMarble?.('porcelain'), 1, 1);
  const darkStoneTex = cloneTrackedTex(tracker, worldTex?.stoneWall?.('dark'), 4.5, 1.2);
  const floorTex = buildCloisterFloorTex(THREE, tracker);
  const bulletinTex = buildBulletinBoardTex(THREE, tracker);
  const sunPatchTex = buildSunPatchTex(THREE, tracker);
  const woodDarkTex = cloneTrackedTex(tracker, worldTex?.woodPlanks?.('dark')?.map, 1, 2);
  const woodWarmTex = cloneTrackedTex(tracker, worldTex?.woodPlanks?.('warm')?.map, 1, 2);

  // 法国高哥特浅缝大块切石灰岩墙面（仅用于后壁平直石墙段，自然 5.5 × 2.0 大块切石比例 + 柔和法线 0.45）
  const matPorcelainWall = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf2f6fc,
    ...(porcelainWallTex ? { map: porcelainWallTex } : {}),
    ...buildPbrChannels(THREE, tracker, worldTex, 'ashlar', 5.5, 2.0, { normalScale: 0.45 }),
    roughness: 0.78,
    metalness: 0.04,
  }));
  // 纯净雪瓷大理石（专属 20 根簇柱、哥特尖拱门框、四分/扇形穹顶肋拱与四叶花格石栏，严禁碰 stoneWall/ashlar！）
  const pureMarblePbr = buildPbrChannels(THREE, tracker, worldTex, 'marble', 1, 1, { normalScale: 0.28 });
  const matPureMarble = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf3f7fe,
    ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
    ...pureMarblePbr,
    roughness: pureMarblePbr.roughnessMap ? 0.88 : 0.44,
    metalness: 0.05,
  }));
  // 反塑料石雕专属雪瓷大理石材质（开启 vertexColors 配合 H.applyVerticalCavityAO 凹槽冷灰阴影！）
  const matPureMarbleAO = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf2f6fd,
    ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
    ...pureMarblePbr,
    roughness: pureMarblePbr.roughnessMap ? 0.90 : 0.50,
    metalness: 0.05,
    vertexColors: true,
  }));
  // 雕刻雪瓷石饰（采用纯净大理石微纹理，零 ashlar 砖缝）
  const carvedMarblePbr = buildPbrChannels(THREE, tracker, worldTex, 'marble', 1, 1, { normalScale: 0.30 });
  const matCarvedStone = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xecf3fc,
    ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
    ...carvedMarblePbr,
    roughness: carvedMarblePbr.roughnessMap ? 0.90 : 0.46,
    metalness: 0.05,
  }));
  // 淡冰灰雪瓷线脚（采用纯净大理石微颗粒，零 ashlar 砖缝）
  const trimMarblePbr = buildPbrChannels(THREE, tracker, worldTex, 'marble', 1, 1, { normalScale: 0.26 });
  const matTrimStone = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9e4f3,
    ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
    ...trimMarblePbr,
    roughness: trimMarblePbr.roughnessMap ? 0.92 : 0.52,
    metalness: 0.06,
  }));
  const matTrimStoneAO = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce6f4,
    ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
    ...trimMarblePbr,
    roughness: trimMarblePbr.roughnessMap ? 0.94 : 0.56,
    metalness: 0.06,
    vertexColors: true,
  }));
  const matRoyalSlate = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x22365d,
    ...(darkStoneTex ? { map: darkStoneTex } : {}),
    ...buildPbrChannels(THREE, tracker, worldTex, 'marble', 4.5, 1.2, { normalScale: 0.34 }),
    roughness: 0.62,
    metalness: 0.14,
  }));
  const goldIronPbr = buildPbrChannels(THREE, tracker, worldTex, 'iron', 2, 2, { normalScale: 0.34 });
  const matGold = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8b15a,
    ...goldIronPbr,
    roughness: goldIronPbr.roughnessMap ? 0.42 : 0.32,
    metalness: 0.88,
    envMapIntensity: 1.32,
  }));
  const matIron = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x242c3b,
    ...buildPbrChannels(THREE, tracker, worldTex, 'iron', 2, 2, { normalScale: 0.55 }),
    roughness: 0.44,
    metalness: 0.8,
  }));
  const matSnow = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf1f7ff,
    ...buildPbrChannels(THREE, tracker, worldTex, 'plaster', 8, 4, { normalScale: 0.28 }),
    roughness: 0.72,
    metalness: 0.03,
  }));
  const matVaultCeiling = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce6f4,
    ...buildPbrChannels(THREE, tracker, worldTex, 'plaster', 10, 3, { normalScale: 0.48 }),
    roughness: 0.7,
    metalness: 0.05,
  }));

  // 1.2 长廊大理石拼花地面（58 × 9.2，适度压暗非受光面 12% 衬托蓝紫彩玻地斑绚丽层次！）
  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbfc9d6,
    ...(floorTex ? { map: floorTex } : {}),
    ...buildPbrChannels(THREE, tracker, worldTex, 'marble', 11, 2.0, { normalScale: 0.36 }),
    roughness: 0.56,
    metalness: 0.06,
  }));
  const floorMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(58, 9.2)), floorMat);
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.set(0, 0, 0.2);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // 后壁实墙区间（严格避开全部 5 扇教室大门洞口，零任何腰线/护墙/踢脚横穿木门！）
  // 5 扇门洞区间：[-19.86,-16.54], [-8.86,-6.14], [-1.42,+1.42], [+6.14,+8.86], [+16.54,+19.86]
  const solidBackDadoRanges = [
    [-28.6, -19.86],
    [-16.54, -8.86],
    [-6.14, -1.42],
    [1.42, 6.14],
    [8.86, 16.54],
    [19.86, 28.6],
  ];

  // 后壁分段踢脚台沿（严格在每扇门两侧收口，零穿门！）
  solidBackDadoRanges.forEach(([x0, x1]) => {
    const w = x1 - x0;
    const cx = (x0 + x1) * 0.5;
    const curbB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.16, 0.44)), matTrimStone);
    curbB.position.set(cx, 0.08, -3.60);
    curbB.receiveShadow = true;
    group.add(curbB);
  });

  // 前排分段踢脚矮台（严格在每根簇柱独立方形高台墩侧面收口，零咬穿簇柱基座！）
  for (let i = 0; i < ALL_PILLAR_XS.length - 1; i++) {
    const x0 = ALL_PILLAR_XS[i] + 0.54;
    const x1 = ALL_PILLAR_XS[i + 1] - 0.54;
    const w = x1 - x0;
    if (w > 0.2) {
      const curbF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.14, 0.46)), matTrimStone);
      curbF.position.set((x0 + x1) * 0.5, 0.07, 3.55);
      curbF.receiveShadow = true;
      group.add(curbF);
    }
  }

  // 1.3 后壁主体（z = -4.05，56 单位修长雪瓷白灰岩哥特拱墙，分段留出两扇真透景落地中庭尖拱窗洞！）
  const backWallSegments = [
    [-28.8, -5.0],  // 西段（涵括礼堂门、赌约公告栏、东区宿舍门）
    [-2.9, 2.9],    // 中央段（涵括水系魔导教室门）
    [5.0, 28.8],    // 东段（涵括冰系静室门、古典课程钟、星穹图书馆门）
  ];
  backWallSegments.forEach(([x0, x1]) => {
    const segW = x1 - x0;
    const segGeo = scaleBoxUVForWall(tracker.geo(new THREE.BoxGeometry(segW, 8.6, 0.52)), segW, 8.6, 0.52);
    const segM = new THREE.Mesh(segGeo, matPorcelainWall);
    segM.position.set((x0 + x1) * 0.5, 4.3, -4.05);
    segM.receiveShadow = true;
    group.add(segM);
  });

  // 两扇真透景哥特落地中庭尖拱花窗（圆弧细分 40 段 + 上部二联尖拱 + 真镂空四叶石窗花 + 微反光淡冰蓝斜棱铅条玻璃）
  const leadedGlassTex = buildLeadedGlassTex(THREE, tracker);
  const lancetOuterCurves = buildPointedArchHalfCurves(THREE, 1.07, 1.48, 0);
  const lancetHoodLGeo = tracker.geo(new THREE.TubeGeometry(lancetOuterCurves.leftCurve, 40, 0.135, 10, false));
  const lancetHoodRGeo = tracker.geo(new THREE.TubeGeometry(lancetOuterCurves.rightCurve, 40, 0.135, 10, false));
  const lancetInnerCurves = buildPointedArchHalfCurves(THREE, 0.94, 1.32, 0.04);
  const lancetInnerLGeo = tracker.geo(new THREE.TubeGeometry(lancetInnerCurves.leftCurve, 36, 0.058, 8, false));
  const lancetInnerRGeo = tracker.geo(new THREE.TubeGeometry(lancetInnerCurves.rightCurve, 36, 0.058, 8, false));
  const lancetSubCurves = buildPointedArchHalfCurves(THREE, 0.455, 0.68, 0);
  const lancetSubLGeo = tracker.geo(new THREE.TubeGeometry(lancetSubCurves.leftCurve, 28, 0.044, 8, false));
  const lancetSubRGeo = tracker.geo(new THREE.TubeGeometry(lancetSubCurves.rightCurve, 28, 0.044, 8, false));
  const lancetMullionGeo = tracker.geo(new THREE.CylinderGeometry(0.046, 0.050, 4.66, 10));
  const lancetMullionCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.042, 0),
    new THREE.Vector2(0.072, 0.07),
    new THREE.Vector2(0.088, 0.14),
    new THREE.Vector2(0.055, 0.18),
  ], 10));

  // 落地拱窗精确尖拱外形淡冰蓝斜棱铅条玻璃几何体
  const lancetGlassShape = new THREE.Shape();
  lancetGlassShape.moveTo(-1.02, 1.24);
  lancetGlassShape.lineTo(-1.02, 5.82);
  lancetGlassShape.bezierCurveTo(-1.02, 5.82 + 1.42 * 0.56, -1.02 * 0.42, 5.82 + 1.42 * 0.92, 0, 5.82 + 1.42);
  lancetGlassShape.bezierCurveTo(1.02 * 0.42, 5.82 + 1.42 * 0.92, 1.02, 5.82 + 1.42 * 0.56, 1.02, 5.82);
  lancetGlassShape.lineTo(1.02, 1.24);
  lancetGlassShape.closePath();
  const lancetGlassGeo = tracker.geo(new THREE.ShapeGeometry(lancetGlassShape, 36));
  {
    const gPos = lancetGlassGeo.attributes.position;
    const gUv = lancetGlassGeo.attributes.uv;
    for (let i = 0; i < gPos.count; i++) {
      gUv.setXY(i, (gPos.getX(i) + 1.02) / 2.04, (gPos.getY(i) - 1.24) / 6.0);
    }
    gUv.needsUpdate = true;
  }
  const lancetGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff4ff,
    ...(leadedGlassTex ? { map: leadedGlassTex } : {}),
    roughness: 0.10,
    metalness: 0.06,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  }));

  [-3.95, 3.95].forEach((wx) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0, -3.96);

    const winTopGeo = scaleBoxUVForWall(tracker.geo(new THREE.BoxGeometry(2.14, 1.42, 0.52)), 2.14, 1.42, 0.52);
    const winTop = new THREE.Mesh(winTopGeo, matPorcelainWall);
    winTop.position.set(0, 7.89, -0.09);
    const winBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 1.15, 0.56)), matPureMarble);
    winBot.position.set(0, 0.58, -0.06);
    const winSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.46, 0.16, 0.68)), matPureMarble);
    winSill.position.set(0, 1.22, 0.06);
    const sillMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.06, 0.60)), matGold);
    sillMolding.position.set(0, 1.12, 0.09);
    wg.add(winTop, winBot, winSill, sillMolding);

    // 左右斜角窗侧阶梯柱墩与附柱
    [-1.05, 1.05].forEach((jx) => {
      const jamb = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.098, 4.65, 14)), matPureMarble);
      jamb.position.set(jx, 3.56, 0.12);
      const jambOuter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 4.70, 0.42)), matTrimStone);
      jambOuter.position.set(jx + (jx > 0 ? 0.08 : -0.08), 3.58, 0.02);
      const jCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.12, 0.44)), matPureMarble);
      jCap.position.set(jx, 5.82, 0.08);
      wg.add(jamb, jambOuter, jCap);
    });

    // 高细分双弧尖拱主券 + 内凹尖拱线脚 + 拱顶雕刻楔石
    const archSpringY = 5.82;
    const hoodL = new THREE.Mesh(lancetHoodLGeo, matPureMarble);
    const hoodR = new THREE.Mesh(lancetHoodRGeo, matPureMarble);
    hoodL.position.set(0, archSpringY, 0.10);
    hoodR.position.set(0, archSpringY, 0.10);
    const inL = new THREE.Mesh(lancetInnerLGeo, matTrimStone);
    const inR = new THREE.Mesh(lancetInnerRGeo, matTrimStone);
    inL.position.set(0, archSpringY, 0.10);
    inR.position.set(0, archSpringY, 0.10);
    const apexFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.10, 0)), matGold);
    apexFinial.position.set(0, archSpringY + 1.48, 0.18);
    wg.add(hoodL, hoodR, inL, inR, apexFinial);

    // 3D 雕刻石中挺（中央主中挺 + 柱头 + 优雅细横棂，保留大片通透视野眺望钟塔）
    const centerMullion = new THREE.Mesh(lancetMullionGeo, matPureMarble);
    centerMullion.position.set(0, 3.55, 0.04);
    const mulCap = new THREE.Mesh(lancetMullionCapGeo, matPureMarble);
    mulCap.position.set(0, 5.78, 0.04);
    const mullionH1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.06, 0.075, 0.16)), matPureMarble);
    mullionH1.position.set(0, 3.22, 0.04);
    const mullionH2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.06, 0.085, 0.18)), matPureMarble);
    mullionH2.position.set(0, 5.78, 0.04);
    wg.add(centerMullion, mulCap, mullionH1, mullionH2);

    // 上部二联尖拱子券（左右各一，精准撑起顶部四叶花窗石格）
    [-0.495, 0.495].forEach((sx) => {
      const subL = new THREE.Mesh(lancetSubLGeo, matPureMarble);
      const subR = new THREE.Mesh(lancetSubRGeo, matPureMarble);
      subL.position.set(sx, 5.80, 0.06);
      subR.position.set(sx, 5.80, 0.06);
      wg.add(subL, subR);
    });

    // 顶部精雕哥特四叶石窗花（Quatrefoil Tracery）
    const quatrefoil = buildQuatrefoilUnit(THREE, tracker, 0.31, 0.038, matPureMarble, matTrimStone, matGold);
    quatrefoil.position.set(0, 6.66, 0.07);
    wg.add(quatrefoil);

    // 微反光淡冰蓝斜棱铅条玻璃（通透可见窗外柔叶树冠与圣阿斯拉雪顶钟塔）
    const glassSheen = new THREE.Mesh(lancetGlassGeo, lancetGlassMat);
    glassSheen.position.set(0, 0, -0.04);
    wg.add(glassSheen);
    group.add(wg);
  });

  // 后壁护墙石板与皇家深蓝嵌石腰线：严格按 6 段实墙区间分段生成，门洞两侧利落收口，零穿门！
  solidBackDadoRanges.forEach(([x0, x1]) => {
    const w = x1 - x0;
    const cx = (x0 + x1) * 0.5;
    const dadoSeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 1.06, 0.14)), matTrimStone);
    dadoSeg.position.set(cx, 0.53, -3.72);
    const slateSeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.16, 0.18)), matRoyalSlate);
    slateSeg.position.set(cx, 1.12, -3.70);
    const waistSeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.04, 0.11, 0.22)), matCarvedStone);
    waistSeg.position.set(cx, 1.25, -3.68);
    group.add(dadoSeg, slateSeg, waistSeg);
  });

  // 后壁顶檐与哥特檐口收口（完整贯穿上部墙顶，无穿门问题）
  const upperCorniceBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(57.6, 0.34, 0.48)), matCarvedStone);
  upperCorniceBack.position.set(0, 7.88, -3.62);
  const upperCrownLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(57.6, 0.18, 0.62)), matPureMarble);
  upperCrownLip.position.set(0, 8.12, -3.55);
  const goldFriezeBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(57.2, 0.075, 0.34)), matGold);
  goldFriezeBack.position.set(0, 7.66, -3.56);
  group.add(upperCorniceBack, upperCrownLip, goldFriezeBack);

  // 1.4 远景雪庭中庭（仅留墙根外缘低矮浅雪裙，严避全四机位窗台底射线，彻底释放透景大窗给 academy_cloister_far.webp 手绘雪庭喷泉！）
  const courtyardGroup = new THREE.Group();
  const snowGround = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(82, 1.4)), matSnow);
  snowGround.rotation.x = -Math.PI * 0.5;
  snowGround.position.set(0, -0.32, -4.75);
  courtyardGroup.add(snowGround);

  // 远景中庭白石回廊剪影墙（far.js 可按尺寸无损替换为圣阿斯拉钟塔全景与 3D 塔群）
  const farCloisterWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(68, 7.2, 0.8)), matTrimStone);
  farCloisterWall.position.set(0, 3.6, -22.5);
  courtyardGroup.add(farCloisterWall);

  // 窗外远侧柔和吉卜力簇叶林（仅留远两侧，彻底清除窗心附近漏入无干蓝霉团与锯齿紫叶的 3 棵错位树；
  // 落地窗近中景真枝干冬青雪松树由 far.js 精准扎根呈现！）
  const courtyardTreeSpecs = [
    [-30.8, -1.8, 1.15, 'snowPine', 11],
    [-29.2,  4.2, 0.94, 'oak',      17],
    [-19.5, -10.8, 1.18, 'snowPine', 23],
    [-14.2, -12.0, 1.08, 'oak',      29],
    [16.8,  -11.8, 1.05, 'oak',      51],
    [22.4,  -10.5, 1.08, 'snowPine', 57],
  ];
  courtyardTreeSpecs.forEach(([px, pz, sc, style, seed]) => {
    const tree = H.createStylizedTree(tracker, { style, scale: sc, seed });
    tree.group.position.set(px, -0.08, pz);
    courtyardGroup.add(tree.group);
    exteriorTrees.push(tree);
  });

  // 庭院低矮柔和冬青/冰霜灌木（严格外推远离双透景大窗视锥，零挡手绘雪庭喷泉！）
  if (typeof H.createLayeredFoliageCluster === 'function') {
    const courtyardShrubSpecs = [
      { x: -13.5, z: -7.6, w: 2.1, h: 1.05, d: 1.4, style: 'mapleBlue', seed: 101 },
      { x: -8.8,  z: -7.6, w: 1.8, h: 0.92, d: 1.2, style: 'frostBloom', seed: 103 },
      { x: -1.4,  z: -7.6, w: 1.6, h: 0.90, d: 1.2, style: 'oak', seed: 107 },
      { x: 1.4,   z: -7.6, w: 1.6, h: 0.90, d: 1.2, style: 'frostBloom', seed: 109 },
      { x: 8.8,   z: -7.6, w: 1.8, h: 0.96, d: 1.2, style: 'mapleBlue', seed: 113 },
      { x: 13.8,  z: -7.6, w: 2.1, h: 1.05, d: 1.4, style: 'oak', seed: 127 },
      { x: -28.8, z: -4.2, w: 2.2, h: 1.25, d: 1.5, style: 'mapleBlue', seed: 131 },
    ];
    courtyardShrubSpecs.forEach((sp) => {
      const bush = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: sp.style,
        width: sp.w,
        height: sp.h,
        depth: sp.d,
        layers: 7,
        seed: sp.seed,
        color: sp.style === 'oak' ? 0xdbeee4 : 0xe4f3ff,
        withShadow: false,
      });
      bush.position.set(sp.x, -0.06, sp.z);
      courtyardGroup.add(bush);
      foliageClusters.push(bush);
    });
  }

  // 远景中庭石栏占位（far.js 可按尺寸无损替换为真镂空哥特四叶石栏）
  const farRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58, 1.1, 0.4)), matCarvedStone);
  farRail.position.set(0, 0.5, -8.5);
  courtyardGroup.add(farRail);
  group.add(courtyardGroup);

  // 1.5 西端与东端宏伟哥特端拱门（36 段高精度双弧尖拱 + 多层阶梯石线脚，零浮空细黄丝）
  const endArchOuterCurves = buildPointedArchHalfCurves(THREE, 2.38, 2.85, 0);
  const endArchOuterLGeo = tracker.geo(new THREE.TubeGeometry(endArchOuterCurves.leftCurve, 36, 0.22, 10, false));
  const endArchOuterRGeo = tracker.geo(new THREE.TubeGeometry(endArchOuterCurves.rightCurve, 36, 0.22, 10, false));
  const endArchInnerCurves = buildPointedArchHalfCurves(THREE, 2.18, 2.62, 0.04);
  const endArchInnerLGeo = tracker.geo(new THREE.TubeGeometry(endArchInnerCurves.leftCurve, 36, 0.095, 8, false));
  const endArchInnerRGeo = tracker.geo(new THREE.TubeGeometry(endArchInnerCurves.rightCurve, 36, 0.095, 8, false));

  function buildEndPortalArch(xPos, facingDir, { glowColor, glowOpacity, badgeTitle, badgeSub, plaqueKey, titleColor, subtitleColor, plaqueTint = 0xffffff }) {
    const g = new THREE.Group();
    g.position.set(xPos, 0, 0);

    // 两侧厚重端拱雪瓷石墩（纯净雪瓷大理石，杜绝窄面砖纹压缩）
    const pierGeo = applyStoneCavityAO(H, tracker.geo(new THREE.BoxGeometry(1.15, 8.2, 2.2)), {
      bottomBand: 0.16, bottomStrength: 0.22, topBand: 0.12, topStrength: 0.12, downwardStrength: 0.18,
    });
    const pierBack = new THREE.Mesh(pierGeo, matPureMarbleAO);
    pierBack.position.set(0, 4.1, -3.25);
    const pierFront = new THREE.Mesh(pierGeo, matPureMarbleAO);
    pierFront.position.set(0, 4.1, 3.25);
    g.add(pierBack, pierFront);

    // 端拱上方雪瓷横梁与双弧哥特尖拱主券
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.2, 2.5, 8.6)), matPureMarble);
    lintel.position.set(0, 7.35, 0);
    g.add(lintel);

    const archGroup = new THREE.Group();
    archGroup.position.set(facingDir * 0.45, 4.85, 0);
    archGroup.rotation.y = Math.PI * 0.5;
    const archL = new THREE.Mesh(endArchOuterLGeo, matPureMarble);
    const archR = new THREE.Mesh(endArchOuterRGeo, matPureMarble);
    const innerL = new THREE.Mesh(endArchInnerLGeo, matTrimStone);
    const innerR = new THREE.Mesh(endArchInnerRGeo, matTrimStone);
    const endBoss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 0)), matGold);
    endBoss.position.set(0, 2.85, 0.08);
    archGroup.add(archL, archR, innerL, innerR, endBoss);
    g.add(archGroup);

    // 拱门外溢出氛围柔光幕（西端冷蓝雪庭光 / 东端焦糖布丁琥珀暖香光）
    const veilMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: glowOpacity,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const veil = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.2, 6.2)), veilMat);
    veil.rotation.y = Math.PI * 0.5;
    veil.position.set(-facingDir * 1.15, 3.1, 0);
    g.add(veil);

    // 拱顶内侧 GPT 精雕 RGBA 剪影指向牌（取代旧 PPT 方块牌）
    const endPlaque = createSculptedDoorPlaque(THREE, tracker, H, {
      textureKey: plaqueKey || 'plaque_asra_ice',
      width: 2.32,
      height: 1.16,
      title: badgeTitle,
      subtitle: badgeSub,
      titleColor: titleColor || '#f2fbff',
      subtitleColor: subtitleColor || '#bae6fd',
      tint: plaqueTint,
      emissiveHex: glowColor,
    });
    endPlaque.rotation.y = facingDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    endPlaque.position.set(facingDir * 0.62, 6.55, 0);
    g.add(endPlaque);

    group.add(g);
    return veilMat;
  }

  const westVeilMat = buildEndPortalArch(-26.8, 1, {
    glowColor: 0x7dd3fc,
    glowOpacity: 0.2,
    badgeTitle: '学院正门雪庭',
    badgeSub: 'ACADEMY GATE',
    plaqueKey: 'plaque_asra_ice',
    titleColor: '#f2fbff',
    subtitleColor: '#93e5ff',
  });
  const eastVeilMat = buildEndPortalArch(26.8, -1, {
    glowColor: 0xfbbf24,
    glowOpacity: 0.24,
    badgeTitle: '长厅食堂',
    badgeSub: 'CAFETERIA · PUDDING',
    plaqueKey: 'plaque_asra_water',
    titleColor: '#fff6d6',
    subtitleColor: '#fde68a',
    plaqueTint: 0xfff4e0,
  });

  // 1.6 后壁 5 扇重塑哥特学院定制实木/髹漆/冰霜大门（三扇核心主门各具独立材质/玻璃/拉手/工艺，绝零复制粘贴！）
  const doorSpecs = [
    {
      x: -18.2,
      width: 2.68,
      height: 4.18,
      archRise: 1.18,
      crestY: 6.38,
      plaqueW: 2.22,
      plaqueH: 1.11,
      plaqueKey: 'plaque_asra_library',
      plaqueTint: 0xfff5e4,
      titleColor: '#fff4cf',
      subtitleColor: '#fde68a',
      doubleLeaf: true,
      woodColor: 0x8a5842,
      moldingColor: 0xa67456,
      recessColor: 0x5c3727,
      woodTex: woodWarmTex,
      accent: 0xfde68a,
      emissive: 0xd97706,
      transomColor: 0xffffff,
      title: '皇家星穹礼堂',
      sub: 'AUDITORIUM',
      style: 'ceremonial',
    },
    {
      x: -7.5,
      width: 2.12,
      height: 3.74,
      archRise: 1.02,
      crestY: 5.74,
      plaqueW: 1.92,
      plaqueH: 0.96,
      plaqueKey: 'plaque_asra_library',
      plaqueTint: 0xfff2dc,
      titleColor: '#fef3c7',
      subtitleColor: '#fde68a',
      doubleLeaf: true,
      woodColor: 0x8d5a3b,
      moldingColor: 0xb07750,
      recessColor: 0x55331f,
      woodTex: woodWarmTex,
      accent: 0xfde68a,
      emissive: 0xd97706,
      transomColor: 0xffffff,
      title: '东区宿舍 312',
      sub: 'EAST DORM',
      style: 'dorm',
    },
    {
      x: 0.0,
      width: 2.24,
      height: 3.82,
      archRise: 1.06,
      crestY: 5.84,
      plaqueW: 2.00,
      plaqueH: 1.00,
      plaqueKey: 'plaque_asra_water',
      plaqueTint: 0xffffff,
      titleColor: '#fff6d6',
      subtitleColor: '#bae6fd',
      doubleLeaf: true,
      woodColor: 0x1f52a8,
      moldingColor: 0x3474cc,
      recessColor: 0x123470,
      woodTex: null,
      roughness: 0.30,
      metalness: 0.14,
      accent: 0x7dd3fc,
      emissive: 0x1d70db,
      transomColor: 0xffffff,
      title: '水系魔导教室',
      sub: 'WATER MAGIC',
      style: 'water',
    },
    {
      x: 7.5,
      width: 2.12,
      height: 3.74,
      archRise: 1.02,
      crestY: 5.74,
      plaqueW: 1.92,
      plaqueH: 0.96,
      plaqueKey: 'plaque_asra_ice',
      plaqueTint: 0xffffff,
      titleColor: '#f2fbff',
      subtitleColor: '#93e5ff',
      doubleLeaf: true,
      woodColor: 0xcde0f2,
      moldingColor: 0xe6f2fc,
      recessColor: 0x9ab8d6,
      woodTex: null,
      roughness: 0.38,
      metalness: 0.12,
      accent: 0xa5f3fc,
      emissive: 0x0ea5e9,
      transomColor: 0xffffff,
      title: '冰系八座静室',
      sub: 'ICE SANCTUM',
      style: 'ice',
    },
    {
      x: 18.2,
      width: 2.68,
      height: 4.18,
      archRise: 1.18,
      crestY: 6.38,
      plaqueW: 2.22,
      plaqueH: 1.11,
      plaqueKey: 'plaque_asra_library',
      plaqueTint: 0xffffff,
      titleColor: '#fff4cf',
      subtitleColor: '#ddd6fe',
      doubleLeaf: true,
      woodColor: 0x7e545e,
      moldingColor: 0x9b6e78,
      recessColor: 0x52343d,
      woodTex: woodWarmTex,
      accent: 0xc4b5fd,
      emissive: 0x7c3aed,
      transomColor: 0xffffff,
      title: '星穹藏书馆',
      sub: 'STAR LIBRARY',
      style: 'library',
    },
  ];

  const matForgedBronze = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa68148,
    ...buildPbrChannels(THREE, tracker, worldTex, 'iron', 2, 2, { normalScale: 0.36 }),
    roughness: 0.30,
    metalness: 0.84,
  }));
  const matPlatinum = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce8f5,
    ...buildPbrChannels(THREE, tracker, worldTex, 'iron', 2, 2, { normalScale: 0.28 }),
    roughness: 0.24,
    metalness: 0.90,
    envMapIntensity: 1.42,
  }));
  const dormWindowTex = buildDormDiamondWindowTex(THREE, tracker);
  const dormRoomNumberTex = buildDormRoomNumberTex(THREE, tracker, '312');
  const iceCrystalGlassTex = buildIceCrystalGlassTex(THREE, tracker);
  const doorGlowMats = [];
  const woodDoorPbr = buildPbrChannels(THREE, tracker, worldTex, 'wood', 1, 2, { normalScale: 0.35 });

  doorSpecs.forEach((d) => {
    const dg = new THREE.Group();
    dg.position.set(d.x, 0, -3.72);

    const isDorm = d.style === 'dorm';
    const isWater = d.style === 'water';
    const isIce = d.style === 'ice';
    const hardwareTrimMat = isIce ? matPlatinum : (isWater ? matGold : matForgedBronze);

    // 1. 门阶雪白大理石踏步（带前缘阶梯收口与专属金属压线）
    const stepBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(d.width + 0.72, 0.12, 0.58)), matPureMarble);
    stepBase.position.set(0, 0.06, 0.24);
    stepBase.receiveShadow = true;
    const stepTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(d.width + 0.64, 0.022, 0.045)), hardwareTrimMat);
    stepTrim.position.set(0, 0.125, 0.51);
    dg.add(stepBase, stepTrim);

    // 2. 40 段高精度三阶递进雪瓷大理石哥特尖拱门框（带拱腹垂直凹槽 AO + 零缝隙尖顶拱心石！）
    const steppedArch = buildSteppedGothicDoorArch(
      THREE, tracker, H, d.width, d.height, d.archRise, 0.38, matPureMarbleAO, matTrimStoneAO, isIce ? matPlatinum : matGold
    );
    steppedArch.position.set(0, 0.10, 0.08);
    dg.add(steppedArch);

    // 3. 专属门扇材质（暖胡桃木 / 皇家海蓝髹漆 / 霜银浅梣木）
    const leafRough = d.roughness ?? 0.46;
    const leafMetal = d.metalness ?? 0.08;
    const leafMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: d.woodColor,
      ...(d.woodTex ? { map: d.woodTex } : {}),
      ...woodDoorPbr,
      roughness: leafRough,
      metalness: leafMetal,
    }));
    const moldMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: d.moldingColor,
      ...(d.woodTex ? { map: d.woodTex } : {}),
      ...woodDoorPbr,
      roughness: Math.max(0.24, leafRough - 0.06),
      metalness: Math.min(0.24, leafMetal + 0.02),
    }));
    const recessMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: d.recessColor,
      ...(d.woodTex ? { map: d.woodTex } : {}),
      ...woodDoorPbr,
      roughness: Math.min(0.68, leafRough + 0.10),
      metalness: Math.max(0.04, leafMetal - 0.03),
    }));

    const leafH = d.height - 0.04;
    const leafBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(d.width + 0.02, leafH, 0.14)), leafMat);
    leafBody.position.set(0, 0.12 + leafH * 0.5, 0.01);
    leafBody.receiveShadow = true;
    dg.add(leafBody);

    // 中缝立体门挺（Astragal）+ 横向腰线与踢脚横档
    const astragal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, leafH, 0.19)), moldMat);
    astragal.position.set(0, 0.12 + leafH * 0.5, 0.042);
    const lockRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(d.width, 0.16, 0.185)), moldMat);
    lockRail.position.set(0, 0.12 + leafH * (isIce ? 0.34 : 0.43), 0.036);
    const lockTrimFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(d.width - 0.16, 0.024, 0.195)), hardwareTrimMat);
    lockTrimFillet.position.set(0, 0.12 + leafH * (isIce ? 0.34 : 0.43), 0.040);
    const kickRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(d.width, 0.24, 0.175)), moldMat);
    kickRail.position.set(0, 0.24, 0.032);
    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(d.width, 0.18, 0.175)), moldMat);
    topRail.position.set(0, 0.12 + leafH - 0.09, 0.032);
    dg.add(astragal, lockRail, lockTrimFillet, kickRail, topRail);

    const halfLeafW = d.width * 0.5;
    const frameW = halfLeafW * 0.68;
    const barT = 0.052;

    if (isDorm) {
      // 【左门·东区宿舍 312】：暖胡桃实木 + 上段暖光磨砂菱格双窗 + 锐利黄铜「312」房号铭牌 + 经典黄铜执手
      const dormGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xfff7e2,
        ...(dormWindowTex ? { map: dormWindowTex, emissiveMap: dormWindowTex } : {}),
        emissive: new THREE.Color(0xd98a2b),
        emissiveIntensity: 0.34,
        roughness: 0.24,
        metalness: 0.06,
      }));
      doorGlowMats.push(dormGlassMat);

      const midRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(d.width, 0.13, 0.175)), moldMat);
      midRail.position.set(0, 0.12 + leafH * 0.52, 0.032);
      dg.add(midRail);

      [-halfLeafW * 0.5, halfLeafW * 0.5].forEach((lx) => {
        // 上段暖光磨砂菱格观察窗
        const winCy = 0.12 + leafH * 0.74;
        const winPh = leafH * 0.34;
        const winPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(frameW - barT * 1.4, winPh - barT * 1.4)), dormGlassMat);
        winPane.position.set(lx, winCy, 0.094);
        const topB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW, barT, 0.044)), moldMat);
        topB.position.set(lx, winCy + winPh * 0.5 - barT * 0.5, 0.096);
        const botB = topB.clone();
        botB.position.y = winCy - winPh * 0.5 + barT * 0.5;
        const lftB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(barT, winPh, 0.044)), moldMat);
        lftB.position.set(lx - frameW * 0.5 + barT * 0.5, winCy, 0.096);
        const rgtB = lftB.clone();
        rgtB.position.x = lx + frameW * 0.5 - barT * 0.5;
        // 窗内 3D 黄铜菱形中棂十字与斜格
        const mVert = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, winPh - barT * 1.6, 0.020)), matForgedBronze);
        mVert.position.set(lx, winCy, 0.104);
        const mHorz = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW - barT * 1.6, 0.022, 0.020)), matForgedBronze);
        mHorz.position.set(lx, winCy, 0.104);
        const diagLen = Math.hypot(frameW - barT * 2.0, (winPh - barT * 2.0) * 0.52);
        const diagAng = Math.atan2((winPh - barT * 2.0) * 0.52, frameW - barT * 2.0);
        [-1, 1].forEach((sgn) => {
          const dBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(diagLen, 0.014, 0.016)), matGold);
          dBar.position.set(lx, winCy, 0.105);
          dBar.rotation.z = sgn * diagAng;
          dg.add(dBar);
        });
        dg.add(winPane, topB, botB, lftB, rgtB, mVert, mHorz);

        // 下段经典暖胡桃木双阶裙板
        const lowCy = 0.12 + leafH * 0.24;
        const lowPh = leafH * 0.28;
        const recess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW - barT * 1.2, lowPh - barT * 1.2, 0.022)), recessMat);
        recess.position.set(lx, lowCy, 0.088);
        const raisedCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW - barT * 2.4, lowPh - barT * 2.4, 0.026)), leafMat);
        raisedCore.position.set(lx, lowCy, 0.100);
        const lTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW, barT, 0.044)), moldMat);
        lTop.position.set(lx, lowCy + lowPh * 0.5 - barT * 0.5, 0.102);
        const lBot = lTop.clone();
        lBot.position.y = lowCy - lowPh * 0.5 + barT * 0.5;
        const lLft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(barT, lowPh, 0.044)), moldMat);
        lLft.position.set(lx - frameW * 0.5 + barT * 0.5, lowCy, 0.102);
        const lRgt = lLft.clone();
        lRgt.position.x = lx + frameW * 0.5 - barT * 0.5;
        dg.add(recess, raisedCore, lTop, lBot, lLft, lRgt);

        // 宿舍 312 左右双开门对称香槟金/古铜复古弓形门把手 + 雕花长护板 + 复古锁孔饰片（对齐水门/冰门品质且独立造型！）
        const side = lx < 0 ? -1 : 1;
        const hx = side * 0.175;
        const hy = 1.88;
        // 双层雕花长护板（古铜外底板 + 香槟金亮边嵌框 + 上下圆拱端冠）
        const escOuter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.078, 0.50, 0.018)), matForgedBronze);
        escOuter.position.set(hx, hy, 0.136);
        const escInner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.058, 0.44, 0.020)), matGold);
        escInner.position.set(hx, hy, 0.140);
        [-0.25, 0.25].forEach((ey) => {
          const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.039, 0.039, 0.018, 12)), matForgedBronze);
          cap.rotation.x = Math.PI * 0.5;
          cap.position.set(hx, hy + ey, 0.136);
          const stud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.013, 8, 6)), matGold);
          stud.scale.set(1, 1, 0.55);
          stud.position.set(hx, hy + ey, 0.148);
          dg.add(cap, stud);
        });
        // 优雅复古香槟金弧弓拉手（CatmullRomCurve3 实体弧形握柄 + 双锻金支座 + 端饰球）
        const bowCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(hx, hy + 0.145, 0.150),
          new THREE.Vector3(hx, hy + 0.120, 0.210),
          new THREE.Vector3(hx, hy + 0.025, 0.222),
          new THREE.Vector3(hx, hy - 0.070, 0.210),
          new THREE.Vector3(hx, hy - 0.095, 0.150),
        ]);
        const bowHandle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bowCurve, 16, 0.0165, 10, false)), matGold);
        [0.145, -0.095].forEach((py) => {
          const collar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.022, 10)), matForgedBronze);
          collar.rotation.x = Math.PI * 0.5;
          collar.position.set(hx, hy + py, 0.152);
          const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 8, 6)), matGold);
          finial.position.set(hx, hy + py + (py > 0 ? 0.022 : -0.022), 0.160);
          dg.add(collar, finial);
        });
        // 复古钥匙孔饰片（香槟金护圈 + 深暗锁孔槽，位于拉手正下方护板上）
        const keyEsc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.023, 0.025, 0.014, 12)), matForgedBronze);
        keyEsc.rotation.x = Math.PI * 0.5;
        keyEsc.position.set(hx, hy - 0.175, 0.148);
        const keyRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.022, 0.0045, 6, 14)), matGold);
        keyRim.position.set(hx, hy - 0.175, 0.155);
        const keySlotHole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 8)), matIron);
        keySlotHole.rotation.x = Math.PI * 0.5;
        keySlotHole.position.set(hx, hy - 0.169, 0.155);
        const keySlotTail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.008, 0.018, 0.008)), matIron);
        keySlotTail.position.set(hx, hy - 0.181, 0.155);
        dg.add(escOuter, escInner, bowHandle, keyEsc, keyRim, keySlotHole, keySlotTail);
      });

      // 锐利黄铜「312」房号铭牌上移至门框正中过梁（门楣石横梁 transomBeam 正中 y = d.height + 0.14），彻底离开双开门中缝与门扇顶！
      const plaqueBeamY = d.height + 0.14;
      const numRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.205, 0.018)), matGold);
      numRim.position.set(0, plaqueBeamY, 0.296);
      const numBacking = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.445, 0.180, 0.022)), matForgedBronze);
      numBacking.position.set(0, plaqueBeamY, 0.305);
      const numFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xffffff,
        ...(dormRoomNumberTex ? { map: dormRoomNumberTex, emissiveMap: dormRoomNumberTex } : {}),
        emissive: new THREE.Color(0xd9a84e),
        emissiveIntensity: 0.16,
        roughness: 0.30,
        metalness: 0.56,
      }));
      const numFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.42, 0.165)), numFaceMat);
      numFace.position.set(0, plaqueBeamY, 0.318);
      dg.add(numRim, numBacking, numFace);
    } else if (isWater) {
      // 【中门·水系魔导教室】：深邃皇家海蓝髹漆门板 + 香槟金双线镶边 + 抬升至 y≈2.0m 的竖向修长黄铜拉手（零双环压头！）
      const upperRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(d.width, 0.14, 0.175)), moldMat);
      upperRail.position.set(0, 0.12 + leafH * 0.67, 0.032);
      const upperGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(d.width - 0.16, 0.022, 0.192)), matGold);
      upperGoldFillet.position.set(0, 0.12 + leafH * 0.67, 0.038);
      const astragalGoldStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, leafH - 0.22, 0.198)), matGold);
      astragalGoldStrip.position.set(0, 0.12 + leafH * 0.5, 0.044);
      dg.add(upperRail, upperGoldFillet, astragalGoldStrip);

      const panelSpecs = [
        { cy: 0.12 + leafH * 0.82, ph: leafH * 0.23, medallion: true },
        { cy: 0.12 + leafH * 0.55, ph: leafH * 0.18, medallion: false },
        { cy: 0.12 + leafH * 0.23, ph: leafH * 0.28, medallion: false },
      ];
      [-halfLeafW * 0.5, halfLeafW * 0.5].forEach((lx) => {
        panelSpecs.forEach(({ cy, ph, medallion }) => {
          const recess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW - barT * 1.2, ph - barT * 1.2, 0.022)), recessMat);
          recess.position.set(lx, cy, 0.088);
          const raisedCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW - barT * 2.5, ph - barT * 2.5, 0.026)), leafMat);
          raisedCore.position.set(lx, cy, 0.100);
          // 皇家蓝外框 + 香槟金细镶线
          const topB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW, barT, 0.044)), moldMat);
          topB.position.set(lx, cy + ph * 0.5 - barT * 0.5, 0.102);
          const botB = topB.clone();
          botB.position.y = cy - ph * 0.5 + barT * 0.5;
          const lftB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(barT, ph, 0.044)), moldMat);
          lftB.position.set(lx - frameW * 0.5 + barT * 0.5, cy, 0.102);
          const rgtB = lftB.clone();
          rgtB.position.x = lx + frameW * 0.5 - barT * 0.5;

          const gW = frameW - barT * 1.65;
          const gH = ph - barT * 1.65;
          const gTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(gW, 0.016, 0.018)), matGold);
          gTop.position.set(lx, cy + gH * 0.5, 0.114);
          const gBot = gTop.clone();
          gBot.position.y = cy - gH * 0.5;
          const gLft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.016, gH, 0.018)), matGold);
          gLft.position.set(lx - gW * 0.5, cy, 0.114);
          const gRgt = gLft.clone();
          gRgt.position.x = lx + gW * 0.5;
          dg.add(recess, raisedCore, topB, botB, lftB, rgtB, gTop, gBot, gLft, gRgt);

          if (medallion) {
            // 上门芯香槟金水波同心徽环
            const mOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.012, 8, 24)), matGold);
            mOuter.position.set(lx, cy, 0.118);
            const mInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.082, 0.009, 8, 20)), matGold);
            mInner.position.set(lx, cy, 0.120);
            const mGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.034, 0)), matGold);
            mGem.scale.set(0.8, 1.25, 0.42);
            mGem.position.set(lx, cy, 0.124);
            dg.add(mOuter, mInner, mGem);
          }
        });

        // 竖向修长香槟黄铜拉手（抬高至 y = 2.02m，彻底消除希尔维亚头后圆环抢镜！）
        const side = lx < 0 ? -1 : 1;
        const hx = side * 0.165;
        const hy = 2.02;
        const backPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 0.58, 0.016)), matForgedBronze);
        backPlate.position.set(hx, hy, 0.138);
        const plateBevel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.54, 0.018)), matGold);
        plateBevel.position.set(hx, hy, 0.141);
        [-0.19, 0.19].forEach((dy) => {
          const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.018, 0.068, 10)), matGold);
          post.rotation.x = Math.PI * 0.5;
          post.position.set(hx, hy + dy, 0.174);
          dg.add(post);
        });
        const gripBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.44, 12)), matGold);
        gripBar.position.set(hx, hy, 0.206);
        [-0.235, 0.235].forEach((fy) => {
          const fin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 10, 8)), matGold);
          fin.scale.set(1.0, 1.35, 1.0);
          fin.position.set(hx, hy + fy, 0.206);
          dg.add(fin);
        });
        dg.add(backPlate, plateBevel, gripBar);
      });
    } else if (isIce) {
      // 【右门·冰系八座静室】：霜银浅梣木 + 冰蓝晶格尖拱玻璃 + 3D 锻造铂银雪花铁艺格栅 + 竖向修长铂银拉手
      const iceGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xeafaff,
        ...(iceCrystalGlassTex ? { map: iceCrystalGlassTex, emissiveMap: iceCrystalGlassTex } : {}),
        emissive: new THREE.Color(0x38bdf8),
        emissiveIntensity: 0.28,
        roughness: 0.18,
        metalness: 0.12,
      }));
      doorGlowMats.push(iceGlassMat);

      const astragalPlatStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.020, leafH - 0.22, 0.198)), matPlatinum);
      astragalPlatStrip.position.set(0, 0.12 + leafH * 0.5, 0.044);
      dg.add(astragalPlatStrip);

      // 每扇门上段哥特尖拱冰蓝晶格窗几何体
      const lancetW = frameW - barT * 1.4;
      const lancetH = leafH * 0.48;
      const lancetRise = 0.28;
      const lancetBodyH = lancetH - lancetRise;
      const lHalf = lancetW * 0.5;
      const lShape = new THREE.Shape();
      lShape.moveTo(-lHalf, 0);
      lShape.lineTo(-lHalf, lancetBodyH);
      lShape.bezierCurveTo(-lHalf, lancetBodyH + lancetRise * 0.58, -lHalf * 0.40, lancetBodyH + lancetRise * 0.94, 0, lancetH);
      lShape.bezierCurveTo(lHalf * 0.40, lancetBodyH + lancetRise * 0.94, lHalf, lancetBodyH + lancetRise * 0.58, lHalf, lancetBodyH);
      lShape.lineTo(lHalf, 0);
      lShape.closePath();
      const iceLancetGeo = tracker.geo(new THREE.ShapeGeometry(lShape, 24));
      {
        const lp = iceLancetGeo.attributes.position;
        const lu = iceLancetGeo.attributes.uv;
        for (let i = 0; i < lp.count; i++) {
          lu.setXY(i, (lp.getX(i) + lHalf) / lancetW, lp.getY(i) / lancetH);
        }
        lu.needsUpdate = true;
      }

      [-halfLeafW * 0.5, halfLeafW * 0.5].forEach((lx) => {
        const winBotY = 0.12 + leafH * 0.41;
        const winCy = winBotY + lancetH * 0.5;
        // 外木框与尖拱冰蓝晶格玻璃
        const outerFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW, lancetH + 0.08, 0.036)), moldMat);
        outerFrame.position.set(lx, winCy, 0.088);
        const icePane = new THREE.Mesh(iceLancetGeo, iceGlassMat);
        icePane.position.set(lx, winBotY, 0.110);
        dg.add(outerFrame, icePane);

        // 3D 铂银雪花铁艺格栅（竖向细棱 + 菱形冰网 + 中央六芒锻造铂银雪花徽）
        const grilleZ = 0.120;
        [-lHalf * 0.48, 0, lHalf * 0.48].forEach((gx) => {
          const barH = gx === 0 ? lancetH - 0.06 : lancetBodyH + lancetRise * 0.36;
          const vBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.013, barH, 0.014)), matPlatinum);
          vBar.position.set(lx + gx, winBotY + barH * 0.5 + 0.02, grilleZ);
          dg.add(vBar);
        });
        [0.24, 0.52, 0.78].forEach((t) => {
          const hBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(lancetW - 0.04, 0.013, 0.014)), matPlatinum);
          hBar.position.set(lx, winBotY + lancetBodyH * t, grilleZ);
          dg.add(hBar);
        });
        // 中央精雕六芒铂银雪花铁艺花结
        const sfY = winBotY + lancetH * 0.54;
        const sfRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.115, 0.010, 6, 6)), matPlatinum);
        sfRing.position.set(lx, sfY, grilleZ + 0.005);
        const sfCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.032, 0)), matPlatinum);
        sfCore.scale.set(1.0, 1.0, 0.45);
        sfCore.position.set(lx, sfY, grilleZ + 0.008);
        dg.add(sfRing, sfCore);
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const spoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.012, 0.42, 0.012)), matPlatinum);
          spoke.position.set(lx, sfY, grilleZ + 0.004);
          spoke.rotation.z = a;
          dg.add(spoke);
          // 雪花末端双叉冰枝
          const bx = lx + Math.cos(a + Math.PI * 0.5) * 0.145;
          const by = sfY + Math.sin(a + Math.PI * 0.5) * 0.145;
          [-0.55, 0.55].forEach((angOff) => {
            const twig = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.009, 0.075, 0.010)), matPlatinum);
            twig.position.set(bx, by, grilleZ + 0.004);
            twig.rotation.z = a + angOff;
            dg.add(twig);
          });
        }

        // 下段霜银梣木凹框裙板 + 铂银细线
        const lowCy = 0.12 + leafH * 0.19;
        const lowPh = leafH * 0.21;
        const recess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW - barT * 1.2, lowPh - barT * 1.2, 0.022)), recessMat);
        recess.position.set(lx, lowCy, 0.088);
        const raisedCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW - barT * 2.4, lowPh - barT * 2.4, 0.026)), leafMat);
        raisedCore.position.set(lx, lowCy, 0.100);
        const pLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW - barT * 1.8, 0.014, 0.016)), matPlatinum);
        pLine.position.set(lx, lowCy + lowPh * 0.36, 0.114);
        const pLineB = pLine.clone();
        pLineB.position.y = lowCy - lowPh * 0.36;
        dg.add(recess, raisedCore, pLine, pLineB);

        // 竖向修长铂银拉手（配多面冰晶端饰，与水系拉手材质及轮廓鲜明呼应）
        const side = lx < 0 ? -1 : 1;
        const hx = side * 0.160;
        const hy = 1.98;
        const backPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 0.54, 0.016)), matPlatinum);
        backPlate.position.set(hx, hy, 0.138);
        [-0.18, 0.18].forEach((dy) => {
          const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.015, 0.064, 6)), matPlatinum);
          post.rotation.x = Math.PI * 0.5;
          post.position.set(hx, hy + dy, 0.172);
          dg.add(post);
        });
        const gripBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.44, 6)), matPlatinum);
        gripBar.position.set(hx, hy, 0.204);
        [-0.235, 0.235].forEach((fy) => {
          const crystalFin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.024, 0)), matPlatinum);
          crystalFin.scale.set(0.85, 1.45, 0.85);
          crystalFin.position.set(hx, hy + fy, 0.204);
          dg.add(crystalFin);
        });
        dg.add(backPlate, gripBar);
      });
    } else {
      // 【礼堂与星穹藏书馆宏伟端门】：三段式古典雕花双开门 + 锻铜长合页 + 雕花门环
      const upperRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(d.width, 0.15, 0.175)), moldMat);
      upperRail.position.set(0, 0.12 + leafH * 0.67, 0.032);
      dg.add(upperRail);

      const panelSpecs = [
        { cy: 0.12 + leafH * 0.82, ph: leafH * 0.23 },
        { cy: 0.12 + leafH * 0.55, ph: leafH * 0.18 },
        { cy: 0.12 + leafH * 0.23, ph: leafH * 0.28 },
      ];
      [-halfLeafW * 0.5, halfLeafW * 0.5].forEach((lx) => {
        panelSpecs.forEach(({ cy, ph }) => {
          const recess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW - barT * 1.2, ph - barT * 1.2, 0.022)), recessMat);
          recess.position.set(lx, cy, 0.078);
          const raisedCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW - barT * 2.5, ph - barT * 2.5, 0.026)), leafMat);
          raisedCore.position.set(lx, cy, 0.092);
          const topB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW, barT, 0.044)), moldMat);
          topB.position.set(lx, cy + ph * 0.5 - barT * 0.5, 0.094);
          const botB = topB.clone();
          botB.position.y = cy - ph * 0.5 + barT * 0.5;
          const lftB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(barT, ph, 0.044)), moldMat);
          lftB.position.set(lx - frameW * 0.5 + barT * 0.5, cy, 0.094);
          const rgtB = lftB.clone();
          rgtB.position.x = lx + frameW * 0.5 - barT * 0.5;
          dg.add(recess, raisedCore, topB, botB, lftB, rgtB);
        });

        const outerSide = lx < 0 ? -1 : 1;
        [0.12 + leafH * 0.82, 0.12 + leafH * 0.20].forEach((hy) => {
          const strapW = halfLeafW * 0.44;
          const strapX = outerSide * (halfLeafW - strapW * 0.5 - 0.02);
          const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(strapW, 0.058, 0.018)), matForgedBronze);
          strap.position.set(strapX, hy, 0.102);
          const tipX = outerSide * (halfLeafW - strapW - 0.04);
          const tipDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.016, 8)), matForgedBronze);
          tipDisc.rotation.x = Math.PI * 0.5;
          tipDisc.position.set(tipX, hy, 0.103);
          dg.add(strap, tipDisc);
          for (let r = 0; r < 3; r++) {
            const rx = outerSide * (halfLeafW - 0.09 - r * (strapW * 0.34));
            const rivet = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.014, 8, 6)), matGold);
            rivet.scale.set(1.0, 1.0, 0.45);
            rivet.position.set(rx, hy, 0.112);
            dg.add(rivet);
          }
        });

        const ringX = (lx < 0 ? -1 : 1) * 0.18;
        const plate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.095, 0.026, 8)), matForgedBronze);
        plate.rotation.x = Math.PI * 0.5;
        plate.position.set(ringX, 0.12 + leafH * 0.43, 0.122);
        const boss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.038, 10, 8)), matGold);
        boss.position.set(ringX, 0.12 + leafH * 0.43, 0.142);
        const handleRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.020, 8, 20)), matGold);
        handleRing.position.set(ringX, 0.12 + leafH * 0.38, 0.156);
        dg.add(plate, boss, handleRing);
      });
    }

    // 6. 门楣石横梁 + 精细冰蓝圣辉彩绘气窗 + 0 断棍精确连接哥特辐射石棂（Tracery）
    const transomBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(d.width + 0.12, 0.14, 0.34)), matPureMarble);
    transomBeam.position.set(0, d.height + 0.08, 0.12);
    dg.add(transomBeam);

    const tHalf = d.width * 0.49;
    const tRise = d.archRise - 0.04;
    const tympShape = new THREE.Shape();
    tympShape.moveTo(-tHalf, 0);
    tympShape.bezierCurveTo(-tHalf, tRise * 0.56, -tHalf * 0.42, tRise * 0.92, 0, tRise);
    tympShape.bezierCurveTo(tHalf * 0.42, tRise * 0.92, tHalf, tRise * 0.56, tHalf, 0);
    tympShape.closePath();
    const tympGeo = tracker.geo(new THREE.ShapeGeometry(tympShape, 36));
    {
      const tp = tympGeo.attributes.position;
      const tu = tympGeo.attributes.uv;
      for (let i = 0; i < tp.count; i++) {
        tu.setXY(i, (tp.getX(i) + tHalf) / (tHalf * 2), tp.getY(i) / Math.max(0.1, tRise));
      }
      tu.needsUpdate = true;
    }
    const transomGlassTex = buildDoorTransomGlassTex(THREE, tracker, { style: d.style });
    const tympMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: d.transomColor,
      ...(transomGlassTex ? { map: transomGlassTex, emissiveMap: transomGlassTex } : {}),
      emissive: new THREE.Color(d.emissive),
      emissiveIntensity: 0.28,
      roughness: 0.22,
      metalness: 0.10,
    }));
    doorGlowMats.push(tympMat);
    const tympPane = new THREE.Mesh(tympGeo, tympMat);
    tympPane.position.set(0, d.height + 0.10, 0.05);
    dg.add(tympPane);

    // 气窗内部 3D 完整哥特辐射石棂（每根石肋起点与终点严密卯接中心四叶环、横梁与外尖拱圈，彻底 0 半空断棍！）
    const tympBaseY = d.height + 0.10;
    const qfR = Math.min(0.28, tRise * 0.28);
    const qfRelY = tRise * 0.48;
    const tympQf = buildQuatrefoilUnit(THREE, tracker, qfR, 0.032, matPureMarble, matTrimStone, matGold);
    tympQf.position.set(0, tympBaseY + qfRelY, 0.11);
    dg.add(tympQf);

    const archOuter = buildPointedArchHalfCurves(THREE, tHalf + 0.02, tRise + 0.02, 0);
    const addConnectedStoneRib = (ax, ay, bx, by, r = 0.022) => {
      const curve = new THREE.LineCurve3(
        new THREE.Vector3(ax, tympBaseY + ay, 0.105),
        new THREE.Vector3(bx, tympBaseY + by, 0.105)
      );
      dg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 4, r, 8, false)), matPureMarble));
    };

    // 1) 中央上下竖向主石棂：横梁 (0, 0) <-> 四叶环底，四叶环顶 <-> 拱顶尖点 (0, tRise)
    addConnectedStoneRib(0, -0.02, 0, qfRelY - qfR + 0.01, 0.024);
    addConnectedStoneRib(0, qfRelY + qfR - 0.01, 0, tRise + 0.02, 0.024);

    // 2) 左右两侧斜向辐射石棂：从中心四叶环精确贯穿延伸至外尖拱圈与门楣横梁（零悬空断棍！）
    [-1, 1].forEach((side) => {
      const outerCurve = side < 0 ? archOuter.leftCurve : archOuter.rightCurve;
      // 下斜辐射肋：从横梁外侧直连四叶环下侧缘，并继续延展为小尖拱侧翼
      const pOuterLow = outerCurve.getPoint(0.28);
      const angLow = Math.atan2(pOuterLow.y - qfRelY, pOuterLow.x);
      addConnectedStoneRib(
        Math.cos(angLow) * (qfR - 0.01),
        qfRelY + Math.sin(angLow) * (qfR - 0.01),
        pOuterLow.x,
        pOuterLow.y,
        0.022
      );
      // 上斜辐射肋：从四叶环上侧缘直达外尖拱圈中上段
      const pOuterHigh = outerCurve.getPoint(0.60);
      const angHigh = Math.atan2(pOuterHigh.y - qfRelY, pOuterHigh.x);
      addConnectedStoneRib(
        Math.cos(angHigh) * (qfR - 0.01),
        qfRelY + Math.sin(angHigh) * (qfR - 0.01),
        pOuterHigh.x,
        pOuterHigh.y,
        0.022
      );
      // 左右二联优雅小弧拱肋：从横梁中侧 (side*tHalf*0.52, 0) 流畅拱起贴合四叶环与外拱圈交汇点
      const subArcCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(side * tHalf * 0.56, tympBaseY - 0.01, 0.105),
        new THREE.Vector3(side * tHalf * 0.54, tympBaseY + qfRelY * 0.82, 0.105),
        new THREE.Vector3(Math.cos(angLow) * (qfR - 0.01), tympBaseY + qfRelY + Math.sin(angLow) * (qfR - 0.01), 0.105)
      );
      dg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(subArcCurve, 14, 0.022, 8, false)), matPureMarble));
    });

    // 7. 门楣专属 GPT 精雕 RGBA 透明剪影教室门牌（H.createHeraldicPlaqueMesh，零 PPT 方块、零挡拱顶/吊灯！）
    const sculptedPlaque = createSculptedDoorPlaque(THREE, tracker, H, {
      textureKey: d.plaqueKey,
      width: d.plaqueW,
      height: d.plaqueH,
      title: d.title,
      subtitle: d.sub,
      titleColor: d.titleColor,
      subtitleColor: d.subtitleColor,
      tint: d.plaqueTint ?? 0xffffff,
      emissiveHex: d.emissive,
    });
    sculptedPlaque.position.set(0, d.crestY, 0.15);
    if (sculptedPlaque.plateMesh && sculptedPlaque.plateMesh.material) {
      doorGlowMats.push(sculptedPlaque.plateMesh.material);
    }
    dg.add(sculptedPlaque);

    // 礼堂与藏书馆门侧保留典雅双金壁烛台（退贴后实墙 z=-3.79 并补实心锻铁壁挂背板与双托臂，彻底消除 26cm 浮空！）
    if (d.style === 'ceremonial' || d.style === 'library') {
      const wallPlateGeo = tracker.geo(new THREE.BoxGeometry(0.12, 0.56, 0.04));
      const bracketArmGeo = tracker.geo(new THREE.BoxGeometry(0.04, 0.04, 0.16));
      const cradleCupGeo = tracker.geo(new THREE.CylinderGeometry(0.10, 0.04, 0.08, 10));
      const orbRingGeo = tracker.geo(new THREE.TorusGeometry(0.075, 0.014, 8, 14));
      const orbMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: d.accent,
        emissive: new THREE.Color(d.accent),
        emissiveIntensity: 0.72,
        roughness: 0.26,
        metalness: 0.08,
      }));
      [-d.width * 0.5 - 0.42, d.width * 0.5 + 0.42].forEach((sx) => {
        const backPlate = new THREE.Mesh(wallPlateGeo, matIron);
        backPlate.position.set(sx, 2.85, -0.06);
        const topArm = new THREE.Mesh(bracketArmGeo, matIron);
        topArm.position.set(sx, 3.02, 0.01);
        const botArm = new THREE.Mesh(bracketArmGeo, matIron);
        botArm.position.set(sx, 2.68, 0.01);
        const cradleCup = new THREE.Mesh(cradleCupGeo, matGold);
        cradleCup.position.set(sx, 2.57, 0.08);
        const sconce = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.09, 0.52, 10)), matGold);
        sconce.position.set(sx, 2.85, 0.08);
        const orbRing = new THREE.Mesh(orbRingGeo, matGold);
        orbRing.rotation.x = Math.PI * 0.5;
        orbRing.position.set(sx, 3.12, 0.08);
        const orb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.10, 12, 10)), orbMat);
        orb.position.set(sx, 3.20, 0.08);
        dg.add(backPlate, topArm, botArm, cradleCup, sconce, orbRing, orb);
      });
    }

    group.add(dg);
  });

  // 1.7 7 个精确出口传送门（严格遵循 positionOverrides 坐标与颜色，绝不重叠）
  const portalOverrides = {
    academy_gate: { x: -22.6, z: 0.8, spawnX: -20.2, spawnZ: 0.8, color: 0x38bdf8 },
    auditorium: { x: -18.2, z: -1.8, spawnX: -18.2, spawnZ: 0.2, color: 0xfde68a },
    dorm: { x: -7.5, z: -1.8, spawnX: -7.5, spawnZ: 0.2, color: 0x93c5fd },
    water_class: { x: 0.0, z: -1.8, spawnX: 0.0, spawnZ: 0.2, color: 0x60a5fa },
    ice_class: { x: 7.5, z: -1.8, spawnX: 7.5, spawnZ: 0.2, color: 0xa5f3fc },
    library: { x: 18.2, z: -1.8, spawnX: 18.2, spawnZ: 0.2, color: 0xc4b5fd },
    cafeteria: { x: 22.6, z: 0.8, spawnX: 20.2, spawnZ: 0.8, color: 0xfbbf24 },
  };
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );
  // 将全部传送门浮空大菱形缩小 65% 改为柔和冰蓝微光雪尘（彻底消灭门前灰白大菱形！）
  portalMarkers.forEach((mk) => {
    if (!mk || !mk.group) return;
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
  });
  // 黄金开场落脚点：正中向中门方向微撤至 z = 0.05，双靴 100% 稳落洁净大理石瓷砖，
  // 距前景石栏与移至左前柱间的阅读石凳均留出充裕清晰地面留白，绝不踩书、绝不截脚！
  spawns.default = [0.0, 0.05];

  // ==========================================================================
  // 【阶段 2：再精细化】哥特复合束柱、交叉肋架拱顶、院旗、花箱、壁灯、长凳与 NPC
  // ==========================================================================

  // 2.1 格洛斯特大教堂级·哥特簇柱（严密包络半径数学解耦，彻底消灭柱身/柱础/柱头锯齿 z-clipping，深化竖向凹槽与柱头 AO！）
  // 轴簇包络：主柱核 coreR=0.245；4 正交附柱 subOff=0.218, r=0.096 (外包络 R_orth=0.314)；
  //          4 对角附柱 dOff=0.166 (r_c=0.2348), r=0.060 (外包络 R_diag=0.295，与正交附柱净距 1.8cm 零咬合！)
  // 八角柱础顶边心距 0.375*cos(PI/8)=0.3465 > 0.342(附柱座外沿)；柱头颈边心距 0.382*cos(PI/8)=0.353 > 0.350(附柱头外沿)
  const pierPlinthProfile = [
    new THREE.Vector2(0.50, 0.0),
    new THREE.Vector2(0.50, 0.09),
    new THREE.Vector2(0.46, 0.15),
    new THREE.Vector2(0.44, 0.23),
    new THREE.Vector2(0.40, 0.30),
    new THREE.Vector2(0.42, 0.36),
    new THREE.Vector2(0.385, 0.44),
    new THREE.Vector2(0.375, 0.50),
    new THREE.Vector2(0.24, 0.50),
  ];
  const pierBaseLatheGeo = applyStoneCavityAO(H, tracker.geo(new THREE.LatheGeometry(pierPlinthProfile, 8)), {
    bottomBand: 0.30, bottomStrength: 0.28, topBand: 0.16, topStrength: 0.16, downwardStrength: 0.26,
    cavityBands: [{ y: 0.30, halfSpan: 0.075, strength: 0.22 }],
    maxDarken: 0.38,
  });
  pierBaseLatheGeo.rotateY(Math.PI / 8);

  const pierCapProfile = [
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.382, 0.0),
    new THREE.Vector2(0.405, 0.05),
    new THREE.Vector2(0.365, 0.11),
    new THREE.Vector2(0.425, 0.25),
    new THREE.Vector2(0.495, 0.44),
    new THREE.Vector2(0.555, 0.55),
    new THREE.Vector2(0.525, 0.61),
    new THREE.Vector2(0.585, 0.69),
    new THREE.Vector2(0.585, 0.77),
    new THREE.Vector2(0.44, 0.78),
  ];
  const pierCapLatheGeo = applyStoneCavityAO(H, tracker.geo(new THREE.LatheGeometry(pierCapProfile, 8)), {
    bottomBand: 0.28, bottomStrength: 0.30, topBand: 0.18, topStrength: 0.18, downwardStrength: 0.34,
    cavityBands: [{ y: 0.11, halfSpan: 0.09, strength: 0.28 }, { y: 0.61, halfSpan: 0.08, strength: 0.26 }],
    maxDarken: 0.40,
  });
  pierCapLatheGeo.rotateY(Math.PI / 8);

  const colonnetteBaseGeo = applyStoneCavityAO(H, tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.124, 0.0),
    new THREE.Vector2(0.124, 0.065),
    new THREE.Vector2(0.106, 0.125),
    new THREE.Vector2(0.114, 0.175),
    new THREE.Vector2(0.096, 0.24),
  ], 12)), { bottomBand: 0.34, bottomStrength: 0.26, downwardStrength: 0.24, maxDarken: 0.36 });
  const colonnetteCapGeo = applyStoneCavityAO(H, tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.096, 0.0),
    new THREE.Vector2(0.108, 0.06),
    new THREE.Vector2(0.124, 0.17),
    new THREE.Vector2(0.132, 0.24),
    new THREE.Vector2(0.120, 0.26),
  ], 12)), { bottomBand: 0.30, bottomStrength: 0.26, topBand: 0.20, topStrength: 0.22, downwardStrength: 0.28, maxDarken: 0.38 });

  // 独立多层阶梯方形高台墩几何体（Plinth Pier：y = 0..0.78，注入反塑料凹槽 AO！）
  const pierFootGeo = applyStoneCavityAO(H, tracker.geo(new THREE.BoxGeometry(1.14, 0.14, 1.14)), {
    bottomBand: 0.45, bottomStrength: 0.26, downwardStrength: 0.18,
  });
  const pierDieGeo = applyStoneCavityAO(H, tracker.geo(new THREE.BoxGeometry(1.02, 0.54, 1.02)), {
    bottomBand: 0.22, bottomStrength: 0.20, topBand: 0.20, topStrength: 0.18, downwardStrength: 0.18,
  });
  const pierDieInsetGeo = applyStoneCavityAO(H, tracker.geo(new THREE.BoxGeometry(0.76, 0.36, 1.045)), {
    bottomBand: 0.26, bottomStrength: 0.22, topBand: 0.26, topStrength: 0.22,
  });
  const pierDieInsetSideGeo = applyStoneCavityAO(H, tracker.geo(new THREE.BoxGeometry(1.045, 0.36, 0.76)), {
    bottomBand: 0.26, bottomStrength: 0.22, topBand: 0.26, topStrength: 0.22,
  });
  const pierCapSlabGeo = applyStoneCavityAO(H, tracker.geo(new THREE.BoxGeometry(1.10, 0.09, 1.10)), {
    bottomBand: 0.40, bottomStrength: 0.24, downwardStrength: 0.26,
  });
  const pierCapLipGeo = applyStoneCavityAO(H, tracker.geo(new THREE.BoxGeometry(1.04, 0.035, 1.04)), {
    bottomBand: 0.45, bottomStrength: 0.20, downwardStrength: 0.20,
  });
  const pierAbacusGeo = applyStoneCavityAO(H, tracker.geo(new THREE.BoxGeometry(1.12, 0.12, 1.12)), {
    bottomBand: 0.40, bottomStrength: 0.30, downwardStrength: 0.30, maxDarken: 0.38,
  });

  // 实心主柱核半径 coreR=0.245（24 段顺滑圆核，深化竖向凹槽冷灰阴影反衬明亮附柱！）
  const coreR = 0.245;
  const mainShaftGeo = applyStoneCavityAO(H, tracker.geo(new THREE.CylinderGeometry(coreR, coreR, 4.90, 24)), {
    baseColor: 0xeaf1fb,
    bottomBand: 0.15, bottomStrength: 0.26, topBand: 0.15, topStrength: 0.28,
    cavityBands: [{ y: -1.18, halfSpan: 0.24, strength: 0.22 }, { y: 0.95, halfSpan: 0.24, strength: 0.22 }],
    maxDarken: 0.38,
  });
  const subShaftGeo = applyStoneCavityAO(H, tracker.geo(new THREE.CylinderGeometry(0.096, 0.096, 4.90, 16)), {
    bottomBand: 0.14, bottomStrength: 0.24, topBand: 0.14, topStrength: 0.26,
    cavityBands: [
      { y: -1.18, halfSpan: 0.20, strength: 0.18 },
      { y: -0.05, halfSpan: 0.16, strength: 0.16 },
      { y: 0.95, halfSpan: 0.20, strength: 0.18 },
    ],
    maxDarken: 0.36,
  });
  const diagFilletGeo = applyStoneCavityAO(H, tracker.geo(new THREE.CylinderGeometry(0.060, 0.060, 4.90, 14)), {
    bottomBand: 0.16, bottomStrength: 0.26, topBand: 0.16, topStrength: 0.26,
    cavityBands: [{ y: -1.18, halfSpan: 0.22, strength: 0.20 }, { y: 0.95, halfSpan: 0.22, strength: 0.20 }],
    radialCrevice: 0.24,
    maxDarken: 0.38,
  });
  const annuletBandGeo = applyStoneCavityAO(H, tracker.geo(new THREE.TorusGeometry(0.318, 0.036, 10, 28)), {
    bottomBand: 0.38, bottomStrength: 0.26, downwardStrength: 0.28, maxDarken: 0.36,
  });
  const capGoldBandGeo = tracker.geo(new THREE.TorusGeometry(0.388, 0.028, 10, 28));
  const subAnnuletGeo = applyStoneCavityAO(H, tracker.geo(new THREE.TorusGeometry(0.100, 0.013, 8, 16)), {
    bottomBand: 0.35, bottomStrength: 0.22, downwardStrength: 0.24,
  });

  function createGothicClusterPillar(x, z, isFront = false) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);

    // 1. 独立阶梯方形高台墩（Plinth Pier，y = 0..0.78，全量绑定反塑料石雕 AO 材质！）
    const pFoot = new THREE.Mesh(pierFootGeo, matTrimStoneAO);
    pFoot.position.y = 0.07;
    pFoot.receiveShadow = true;
    const pDie = new THREE.Mesh(pierDieGeo, matPureMarbleAO);
    pDie.position.y = 0.41;
    pDie.receiveShadow = true;
    const pInsetFB = new THREE.Mesh(pierDieInsetGeo, matTrimStoneAO);
    pInsetFB.position.y = 0.41;
    const pInsetLR = new THREE.Mesh(pierDieInsetSideGeo, matTrimStoneAO);
    pInsetLR.position.y = 0.41;
    const pCapSlab = new THREE.Mesh(pierCapSlabGeo, matPureMarbleAO);
    pCapSlab.position.y = 0.725;
    pCapSlab.receiveShadow = true;
    const pCapLip = new THREE.Mesh(pierCapLipGeo, matTrimStoneAO);
    pCapLip.position.y = 0.785;
    pg.add(pFoot, pDie, pInsetFB, pInsetLR, pCapSlab, pCapLip);

    // 2. 雕刻八角形车旋柱础稳坐于高台墩顶面（y = 0.80..1.30）+ 实心雪瓷大理石主柱核（y = 1.28..6.18）
    const baseLathe = new THREE.Mesh(pierBaseLatheGeo, matPureMarbleAO);
    baseLathe.position.y = 0.80;
    baseLathe.receiveShadow = true;
    const shaft = new THREE.Mesh(mainShaftGeo, matPureMarbleAO);
    shaft.position.y = 3.73;
    shaft.castShadow = !isFront;
    shaft.receiveShadow = true;
    pg.add(baseLathe, shaft);

    // 4 根正交主附柱（严格坐落于八角柱础顶面 y=1.30 与柱头底面 y=6.16 之间，零侧面穿模！）
    const subOff = 0.218;
    [[subOff, 0], [-subOff, 0], [0, subOff], [0, -subOff]].forEach(([ox, oz]) => {
      const ss = new THREE.Mesh(subShaftGeo, matPureMarbleAO);
      ss.position.set(ox, 3.73, oz);
      const sb = new THREE.Mesh(colonnetteBaseGeo, matPureMarbleAO);
      sb.position.set(ox, 1.30, oz);
      const sc = new THREE.Mesh(colonnetteCapGeo, matPureMarbleAO);
      sc.position.set(ox, 5.92, oz);
      const sr = new THREE.Mesh(subAnnuletGeo, matPureMarbleAO);
      sr.rotation.x = Math.PI * 0.5;
      sr.position.set(ox, 3.68, oz);
      pg.add(ss, sb, sc, sr);
    });

    // 4 根对角细肋附柱（与正交附柱保持 1.8cm 清晰凹槽沟谷，大倾角直切主核零波纹锯齿！）
    const dOff = 0.166;
    [[dOff, dOff], [-dOff, dOff], [dOff, -dOff], [-dOff, -dOff]].forEach(([ox, oz]) => {
      const df = new THREE.Mesh(diagFilletGeo, matTrimStoneAO);
      df.position.set(ox, 3.73, oz);
      pg.add(df);
    });

    // 柱身两道经典哥特簇柱石束环（Annulet Shaft-Rings）
    [2.55, 4.68].forEach((ry) => {
      const ring = new THREE.Mesh(annuletBandGeo, matPureMarbleAO);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = ry;
      pg.add(ring);
    });

    // Lathe 车旋钟形雕叶柱头（y = 6.16..6.94）+ 锻金颈环 + 顶部承拱方冠石板（Abacus）
    const capLathe = new THREE.Mesh(pierCapLatheGeo, matPureMarbleAO);
    capLathe.position.y = 6.16;
    const goldBand = new THREE.Mesh(capGoldBandGeo, matGold);
    goldBand.rotation.x = Math.PI * 0.5;
    goldBand.position.y = 6.27;
    const abacus = new THREE.Mesh(pierAbacusGeo, matPureMarbleAO);
    abacus.position.y = 6.96;
    pg.add(capLathe, goldBand, abacus);

    group.add(pg);
    return pg;
  }

  ALL_PILLAR_XS.forEach((px) => {
    createGothicClusterPillar(px, -3.45, false);
    createGothicClusterPillar(px, 3.55, true);
  });

  // 2.2 格洛斯特大教堂级·天花交错 Bézier TubeGeometry 扇形/四分肋拱 + 镀金拱顶结 + 双弧尖拱花格连廊
  const ceilingSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58, 0.36, 8.8)), matVaultCeiling);
  ceilingSlab.position.set(0, 8.88, 0.05);
  group.add(ceilingSlab);

  // 镀金拱顶结复合构建器（石雕八瓣底座 + 鎏金花环 + 立体星芒拱心石）
  const bossBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.32, 0.24, 0.14, 8));
  const bossWreathGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.048, 7, 16));
  const bossStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.18, 0));
  const subBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.115, 0));

  function createGildedVaultBoss(x, y, z, scale = 1.0) {
    const bg = new THREE.Group();
    bg.position.set(x, y, z);
    const bBase = new THREE.Mesh(bossBaseGeo, matPureMarble);
    const bWreath = new THREE.Mesh(bossWreathGeo, matGold);
    bWreath.rotation.x = Math.PI * 0.5;
    bWreath.position.y = -0.05;
    const bStar = new THREE.Mesh(bossStarGeo, matGold);
    bStar.position.y = -0.10;
    bg.add(bBase, bWreath, bStar);
    if (scale !== 1.0) bg.scale.setScalar(scale);
    return bg;
  }

  // 构建平滑三次 Bézier 肋拱几何体（从柱头垂直升起并优雅汇聚至拱顶，零 NaN）
  function makeBezierVaultRibGeo(p0, p1, archLift, radius, tubSegs = 14) {
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const dz = p1.z - p0.z;
    const c1 = new THREE.Vector3(
      p0.x + dx * 0.14,
      p0.y + dy * 0.78 + archLift,
      p0.z + dz * 0.14
    );
    const c2 = new THREE.Vector3(
      p0.x + dx * 0.60,
      p1.y + archLift * 0.24,
      p0.z + dz * 0.60
    );
    const curve = new THREE.CubicBezierCurve3(p0, c1, c2, p1);
    return tracker.geo(new THREE.TubeGeometry(curve, tubSegs, radius, 6, false));
  }

  const vaultSpringY = 6.86;
  const vaultCrownY = 8.66;
  const zBackPier = -3.45;
  const zFrontPier = 3.55;
  const zVaultMid = 0.05;

  // 共享横向双弧尖拱主肋（每对簇柱跨廊对拱，中央配镀金拱顶结）
  const transHalfBGeo = makeBezierVaultRibGeo(
    new THREE.Vector3(0, vaultSpringY, zBackPier),
    new THREE.Vector3(0, vaultCrownY - 0.06, zVaultMid),
    0.42, 0.115, 14
  );
  const transHalfFGeo = makeBezierVaultRibGeo(
    new THREE.Vector3(0, vaultSpringY, zFrontPier),
    new THREE.Vector3(0, vaultCrownY - 0.06, zVaultMid),
    0.42, 0.115, 14
  );
  // 扇形拱顶喇叭口双道联肋圈（Gloucester Fan Conoid Concentric Ring Arcs）
  function makeFanConoidArcGeo(radius, yHeight, zSign) {
    const pts = [];
    const segs = 10;
    for (let s = 0; s <= segs; s++) {
      const a = -Math.PI * 0.46 + (s / segs) * Math.PI * 0.92;
      pts.push(new THREE.Vector3(
        Math.sin(a) * radius,
        yHeight,
        Math.cos(a) * radius * zSign
      ));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return tracker.geo(new THREE.TubeGeometry(curve, 14, 0.048, 6, false));
  }
  const fanArcInnerBGeo = makeFanConoidArcGeo(1.42, 7.82, 1);
  const fanArcOuterBGeo = makeFanConoidArcGeo(2.38, 8.34, 1);
  const fanArcInnerFGeo = makeFanConoidArcGeo(1.42, 7.82, -1);
  const fanArcOuterFGeo = makeFanConoidArcGeo(2.38, 8.34, -1);

  ALL_PILLAR_XS.forEach((px, pIdx) => {
    const tRibB = new THREE.Mesh(transHalfBGeo, matPureMarble);
    tRibB.position.x = px;
    const tRibF = new THREE.Mesh(transHalfFGeo, matPureMarble);
    tRibF.position.x = px;
    group.add(tRibB, tRibF, createGildedVaultBoss(px, vaultCrownY - 0.05, zVaultMid, 0.82));

    // 内部簇柱加装格洛斯特标志性双圈扇形拱联肋（端柱省略外伸半圈防穿端墙）
    if (pIdx > 0 && pIdx < ALL_PILLAR_XS.length - 1) {
      const arcInB = new THREE.Mesh(fanArcInnerBGeo, matPureMarble);
      arcInB.position.set(px, 0, zBackPier);
      const arcOutB = new THREE.Mesh(fanArcOuterBGeo, matPureMarble);
      arcOutB.position.set(px, 0, zBackPier);
      const arcInF = new THREE.Mesh(fanArcInnerFGeo, matPureMarble);
      arcInF.position.set(px, 0, zFrontPier);
      const arcOutF = new THREE.Mesh(fanArcOuterFGeo, matPureMarble);
      arcOutF.position.set(px, 0, zFrontPier);
      group.add(arcInB, arcOutB, arcInF, arcOutF);
    }
  });

  // 纵贯全廊中央主脊肋（带鎏金脊线）
  const ridgeRib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.082, 55.6, 8)), matPureMarble);
  ridgeRib.rotation.z = Math.PI * 0.5;
  ridgeRib.position.set(0, vaultCrownY - 0.02, zVaultMid);
  const ridgeGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(55.4, 0.04, 0.05)), matGold);
  ridgeGoldLine.position.set(0, vaultCrownY - 0.10, zVaultMid);
  group.add(ridgeRib, ridgeGoldLine);

  // 按跨距缓存每跨（6.5m 标准跨 / 4.85m 端跨）的四分对角肋、扇形分支肋（Tierceron）与双弧尖拱花格几何体
  const bayGeoCache = Object.create(null);
  function getBayArchAndVaultGeos(span) {
    const key = span.toFixed(2);
    if (bayGeoCache[key]) return bayGeoCache[key];
    const half = span * 0.5;
    const zHalf = (zFrontPier - zBackPier) * 0.5; // 3.5

    // 4 根四分对角交叉主肋（从 4 角柱头至跨心拱顶）
    const diagGeos = [
      makeBezierVaultRibGeo(new THREE.Vector3(-half, vaultSpringY, -zHalf), new THREE.Vector3(0, vaultCrownY, 0), 0.34, 0.092, 14),
      makeBezierVaultRibGeo(new THREE.Vector3(half, vaultSpringY, -zHalf), new THREE.Vector3(0, vaultCrownY, 0), 0.34, 0.092, 14),
      makeBezierVaultRibGeo(new THREE.Vector3(-half, vaultSpringY, zHalf), new THREE.Vector3(0, vaultCrownY, 0), 0.34, 0.092, 14),
      makeBezierVaultRibGeo(new THREE.Vector3(half, vaultSpringY, zHalf), new THREE.Vector3(0, vaultCrownY, 0), 0.34, 0.092, 14),
    ];

    // 8 根格洛斯特扇形分支肋（Tierceron Ribs：从 4 角柱头呈扇面放射至纵横副拱顶结）
    const tierGeos = [
      makeBezierVaultRibGeo(new THREE.Vector3(-half, vaultSpringY, -zHalf), new THREE.Vector3(-half * 0.48, vaultCrownY - 0.02, 0), 0.38, 0.064, 12),
      makeBezierVaultRibGeo(new THREE.Vector3(half, vaultSpringY, -zHalf), new THREE.Vector3(half * 0.48, vaultCrownY - 0.02, 0), 0.38, 0.064, 12),
      makeBezierVaultRibGeo(new THREE.Vector3(-half, vaultSpringY, zHalf), new THREE.Vector3(-half * 0.48, vaultCrownY - 0.02, 0), 0.38, 0.064, 12),
      makeBezierVaultRibGeo(new THREE.Vector3(half, vaultSpringY, zHalf), new THREE.Vector3(half * 0.48, vaultCrownY - 0.02, 0), 0.38, 0.064, 12),
      makeBezierVaultRibGeo(new THREE.Vector3(-half, vaultSpringY, -zHalf), new THREE.Vector3(0, vaultCrownY - 0.05, -zHalf * 0.56), 0.38, 0.064, 12),
      makeBezierVaultRibGeo(new THREE.Vector3(half, vaultSpringY, -zHalf), new THREE.Vector3(0, vaultCrownY - 0.05, -zHalf * 0.56), 0.38, 0.064, 12),
      makeBezierVaultRibGeo(new THREE.Vector3(-half, vaultSpringY, zHalf), new THREE.Vector3(0, vaultCrownY - 0.05, zHalf * 0.56), 0.38, 0.064, 12),
      makeBezierVaultRibGeo(new THREE.Vector3(half, vaultSpringY, zHalf), new THREE.Vector3(0, vaultCrownY - 0.05, zHalf * 0.56), 0.38, 0.064, 12),
    ];

    // 4 根星形联肋（Lierne Ribs：连接 4 个副拱顶结形成八角星菱形天花网！）
    const liernePts = [
      [new THREE.Vector3(-half * 0.48, vaultCrownY - 0.02, 0), new THREE.Vector3(0, vaultCrownY - 0.05, -zHalf * 0.56)],
      [new THREE.Vector3(0, vaultCrownY - 0.05, -zHalf * 0.56), new THREE.Vector3(half * 0.48, vaultCrownY - 0.02, 0)],
      [new THREE.Vector3(half * 0.48, vaultCrownY - 0.02, 0), new THREE.Vector3(0, vaultCrownY - 0.05, zHalf * 0.56)],
      [new THREE.Vector3(0, vaultCrownY - 0.05, zHalf * 0.56), new THREE.Vector3(-half * 0.48, vaultCrownY - 0.02, 0)],
    ];
    const lierneGeos = liernePts.map(([a, b]) =>
      tracker.geo(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 4, 0.052, 6, false))
    );

    // 前景双弧尖拱连廊主券（36 段高细分平滑圆弧，全位于 y = 6.56..8.56）
    const archHalfSpan = Math.max(1.2, half - 0.24);
    const archRise = 1.88;
    const outerCurves = buildPointedArchHalfCurves(THREE, archHalfSpan, archRise, 0);
    const outerLGeo = tracker.geo(new THREE.TubeGeometry(outerCurves.leftCurve, 36, 0.145, 10, false));
    const outerRGeo = tracker.geo(new THREE.TubeGeometry(outerCurves.rightCurve, 36, 0.145, 10, false));

    const innerCurves = buildPointedArchHalfCurves(THREE, archHalfSpan * 0.94, archRise * 0.91, 0.06);
    const innerLGeo = tracker.geo(new THREE.TubeGeometry(innerCurves.leftCurve, 36, 0.062, 8, false));
    const innerRGeo = tracker.geo(new THREE.TubeGeometry(innerCurves.rightCurve, 36, 0.062, 8, false));

    const subHalf = archHalfSpan * 0.48;
    const subCurves = buildPointedArchHalfCurves(THREE, subHalf, 0.86, 0);
    const subLGeo = tracker.geo(new THREE.TubeGeometry(subCurves.leftCurve, 24, 0.062, 8, false));
    const subRGeo = tracker.geo(new THREE.TubeGeometry(subCurves.rightCurve, 24, 0.062, 8, false));

    const transomGeo = tracker.geo(new THREE.BoxGeometry(span - 0.48, 0.13, 0.28));
    const upperMullionGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.052, 1.05, 10));
    const sideMullionGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.04, 0.72, 8));

    // 真·镂空哥特四叶花窗石栏按本跨净宽 railSpan = span - 1.02 精准卯接两侧方墩，注入反塑料凹槽 AO！
    const railSpan = Math.max(1.2, span - 1.02);
    const panelCount = Math.max(4, Math.round(railSpan / 0.78));
    const cellW = railSpan / panelCount;
    const piercedPanelGeo = applyStoneCavityAO(H, buildTrueQuatrefoilPanelGeo(THREE, tracker, cellW - 0.11, 0.44, 0.15), {
      bottomBand: 0.24, bottomStrength: 0.24, topBand: 0.18, topStrength: 0.14, downwardStrength: 0.26,
    });
    const railPlinthBotGeo = applyStoneCavityAO(H, tracker.geo(new THREE.BoxGeometry(railSpan, 0.08, 0.36)), {
      bottomBand: 0.50, bottomStrength: 0.24, downwardStrength: 0.18,
    });
    const railPlinthTopGeo = applyStoneCavityAO(H, tracker.geo(new THREE.BoxGeometry(railSpan, 0.055, 0.28)), {
      bottomBand: 0.35, bottomStrength: 0.18, topBand: 0.30, topStrength: 0.14,
    });
    const railSubCapGeo = applyStoneCavityAO(H, tracker.geo(new THREE.BoxGeometry(railSpan, 0.055, 0.34)), {
      bottomBand: 0.45, bottomStrength: 0.24, downwardStrength: 0.26,
    });
    const railBlueGrooveGeo = tracker.geo(new THREE.BoxGeometry(railSpan, 0.024, 0.31));
    const railCopingGeo = applyStoneCavityAO(H, tracker.geo(new THREE.BoxGeometry(railSpan, 0.072, 0.44)), {
      bottomBand: 0.40, bottomStrength: 0.22, downwardStrength: 0.26,
    });
    const railCopingCrownGeo = applyStoneCavityAO(H, tracker.geo(new THREE.BoxGeometry(railSpan, 0.030, 0.34)), {
      bottomBand: 0.40, bottomStrength: 0.16, downwardStrength: 0.18,
    });

    bayGeoCache[key] = {
      half, zHalf, diagGeos, tierGeos, lierneGeos,
      outerLGeo, outerRGeo, innerLGeo, innerRGeo, subLGeo, subRGeo,
      transomGeo, upperMullionGeo, sideMullionGeo, archHalfSpan, archRise, subHalf,
      railSpan, panelCount, cellW, piercedPanelGeo,
      railPlinthBotGeo, railPlinthTopGeo, railSubCapGeo, railBlueGrooveGeo, railCopingGeo, railCopingCrownGeo,
    };
    return bayGeoCache[key];
  }

  // 石栏格间雕花小立柱（带底座与线脚柱头 + 凹槽 AO）与小方墩
  const balusterShaftGeo = applyStoneCavityAO(H, tracker.geo(new THREE.CylinderGeometry(0.042, 0.048, 0.44, 8)), {
    bottomBand: 0.24, bottomStrength: 0.22, topBand: 0.24, topStrength: 0.22,
  });
  const balusterCapGeo = applyStoneCavityAO(H, tracker.geo(new THREE.BoxGeometry(0.11, 0.055, 0.22)), {
    bottomBand: 0.45, bottomStrength: 0.22, downwardStrength: 0.22,
  });
  const balusterPierGeo = applyStoneCavityAO(H, tracker.geo(new THREE.BoxGeometry(0.16, 0.48, 0.28)), {
    bottomBand: 0.22, bottomStrength: 0.22, topBand: 0.22, topStrength: 0.18,
  });
  const parapetFrameRingGeo = tracker.geo(new THREE.TorusGeometry(0.12, 0.022, 8, 20));

  for (let i = 0; i < ALL_PILLAR_XS.length - 1; i++) {
    const x0 = ALL_PILLAR_XS[i];
    const x1 = ALL_PILLAR_XS[i + 1];
    const span = x1 - x0;
    const midX = (x0 + x1) * 0.5;
    const bg = getBayArchAndVaultGeos(span);

    // A. 本跨格洛斯特扇形/四分肋拱组 + 镀金主副拱顶结（全量纯净雪瓷大理石）
    const vaultBay = new THREE.Group();
    vaultBay.position.set(midX, 0, zVaultMid);
    bg.diagGeos.forEach((dg) => vaultBay.add(new THREE.Mesh(dg, matPureMarble)));
    bg.tierGeos.forEach((tg) => vaultBay.add(new THREE.Mesh(tg, matPureMarble)));
    bg.lierneGeos.forEach((lg) => vaultBay.add(new THREE.Mesh(lg, matPureMarble)));

    // 中央大型镀金玫瑰拱顶结 + 4 枚副拱顶金结
    vaultBay.add(createGildedVaultBoss(0, vaultCrownY - 0.02, 0, 1.08));
    [
      [-bg.half * 0.48, vaultCrownY - 0.04, 0],
      [bg.half * 0.48, vaultCrownY - 0.04, 0],
      [0, vaultCrownY - 0.06, -bg.zHalf * 0.56],
      [0, vaultCrownY - 0.06, bg.zHalf * 0.56],
    ].forEach(([bx, by, bz]) => {
      const sb = new THREE.Mesh(subBossGeo, matGold);
      sb.position.set(bx, by, bz);
      vaultBay.add(sb);
    });
    group.add(vaultBay);

    // B. 前景双弧哥特尖拱连廊 + 3D 石雕中挺 + 顶部四叶花格（高悬 y = 6.56..8.56）
    const arcadeHead = new THREE.Group();
    arcadeHead.position.set(midX, 6.58, zFrontPier);
    arcadeHead.add(
      new THREE.Mesh(bg.outerLGeo, matPureMarble),
      new THREE.Mesh(bg.outerRGeo, matPureMarble),
      new THREE.Mesh(bg.innerLGeo, matTrimStone),
      new THREE.Mesh(bg.innerRGeo, matTrimStone)
    );
    const transBar = new THREE.Mesh(bg.transomGeo, matPureMarble);
    transBar.position.y = 0.02;
    arcadeHead.add(transBar);

    [-bg.subHalf, bg.subHalf].forEach((sx) => {
      const sL = new THREE.Mesh(bg.subLGeo, matPureMarble);
      const sR = new THREE.Mesh(bg.subRGeo, matPureMarble);
      sL.position.set(sx, 0.04, 0);
      sR.position.set(sx, 0.04, 0);
      const sideM = new THREE.Mesh(bg.sideMullionGeo, matPureMarble);
      sideM.position.set(sx, 0.42, 0);
      arcadeHead.add(sL, sR, sideM);
    });
    const centerM = new THREE.Mesh(bg.upperMullionGeo, matPureMarble);
    centerM.position.set(0, 0.55, 0);
    const apexFin = new THREE.Mesh(subBossGeo, matGold);
    apexFin.position.set(0, bg.archRise, 0.08);
    arcadeHead.add(centerM, apexFin);

    const mainQf = buildQuatrefoilUnit(THREE, tracker, 0.34, 0.042, matPureMarble, matTrimStone, matGold);
    mainQf.position.set(0, 1.18, 0.02);
    arcadeHead.add(mainQf);
    if (span > 5.5) {
      [-1.12, 1.12].forEach((qx) => {
        const sideQf = buildQuatrefoilUnit(THREE, tracker, 0.20, 0.03, matPureMarble, matTrimStone, matGold);
        sideQf.position.set(qx, 0.72, 0.02);
        arcadeHead.add(sideQf);
      });
    }
    group.add(arcadeHead);

    // C. 重建真·哥特镂空四叶花窗石栏（高度 0.78，精准分段卯接于高台墩侧面，零咬缺、零救生圈！）
    const railGrp = new THREE.Group();
    railGrp.position.set(midX, 0, zFrontPier);

    // 阶梯踢脚基座 + 多层倒角凹槽顶扶手（绑定反塑料石雕 AO 材质，关闭低分阴影接收消脏锯齿！）
    const rBot = new THREE.Mesh(bg.railPlinthBotGeo, matTrimStoneAO);
    rBot.position.y = 0.16;
    rBot.receiveShadow = false;
    const rBotTop = new THREE.Mesh(bg.railPlinthTopGeo, matPureMarbleAO);
    rBotTop.position.y = 0.22;
    const rSubCap = new THREE.Mesh(bg.railSubCapGeo, matTrimStoneAO);
    rSubCap.position.y = 0.685;
    const rBlueLine = new THREE.Mesh(bg.railBlueGrooveGeo, matRoyalSlate);
    rBlueLine.position.y = 0.722;
    const rCoping = new THREE.Mesh(bg.railCopingGeo, matPureMarbleAO);
    rCoping.position.y = 0.758;
    rCoping.receiveShadow = false;
    const rCopingCrown = new THREE.Mesh(bg.railCopingCrownGeo, matPureMarbleAO);
    rCopingCrown.position.y = 0.802;
    railGrp.add(rBot, rBotTop, rSubCap, rBlueLine, rCoping, rCopingCrown);

    // 逐格放置真镂空四叶花窗石板 + 格间雕花小立柱/小方墩（全部反塑料石雕 AO 材质！）
    const startX = -bg.railSpan * 0.5;
    for (let b = 0; b < bg.panelCount; b++) {
      const cx = startX + (b + 0.5) * bg.cellW;
      const piercedPan = new THREE.Mesh(bg.piercedPanelGeo, matPureMarbleAO);
      piercedPan.position.set(cx, 0.455, 0);
      piercedPan.castShadow = false;
      piercedPan.receiveShadow = false;
      railGrp.add(piercedPan);

      // 格与格之间的雕花分隔小立柱（每隔一格立雕花小方墩，增强哥特韵律）
      if (b < bg.panelCount - 1) {
        const divX = startX + (b + 1) * bg.cellW;
        if (b === Math.floor(bg.panelCount * 0.5) - 1) {
          const midPier = new THREE.Mesh(balusterPierGeo, matTrimStoneAO);
          midPier.position.set(divX, 0.455, 0);
          railGrp.add(midPier);
        } else {
          const post = new THREE.Mesh(balusterShaftGeo, matPureMarbleAO);
          post.position.set(divX, 0.455, 0);
          const pCap = new THREE.Mesh(balusterCapGeo, matTrimStoneAO);
          pCap.position.set(divX, 0.66, 0);
          const pFoot = new THREE.Mesh(balusterCapGeo, matTrimStoneAO);
          pFoot.position.set(divX, 0.25, 0);
          railGrp.add(post, pCap, pFoot);
        }
      }
    }
    group.add(railGrp);
  }

  // 前景顶部连续挑檐与哥特肋架檐口收口（多层阶梯收口，消除顶部生硬截断）
  const frontCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58, 0.42, 0.72)), matPureMarble);
  frontCornice.position.set(0, 8.64, 3.60);
  const frontUnderCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58, 0.16, 0.54)), matTrimStone);
  frontUnderCornice.position.set(0, 8.36, 3.56);
  const frontGoldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58, 0.065, 0.58)), matGold);
  frontGoldBand.position.set(0, 8.26, 3.55);
  group.add(frontCornice, frontUnderCornice, frontGoldBand);

  // 2.3 后壁高处彩绘中庭透景哥特花窗（位于公告栏与课程钟上方高段，避开真透景落地拱窗，增强殿堂纵深感）
  const highWindowXs = [-13.0, 13.0];
  const highWindows = [];
  highWindowXs.forEach((wx, idx) => {
    const gw = H.createGothicWindow(tracker, {
      width: 1.9,
      height: 2.2,
      theme: idx === 0 ? 'frost' : 'cobalt',
      shaft: false,
      frameColor: 0xdbe6f4,
    });
    gw.group.position.set(wx, 5.75, -3.7);
    group.add(gw.group);
    highWindows.push(gw);
  });

  // 2.4 8 面圣阿斯拉统一校徽分支 GPT 织锦挂旗（按后排簇柱真实前缘 z=-3.136 前移至 z=-2.94，
  //     抱柱双环直扣柱心 z_local=-0.51，背脊与斜撑严密贴靠附柱外缘绝不埋穿细柱！）
  const flagRingGeo = tracker.geo(new THREE.TorusGeometry(0.042, 0.011, 6, 14));
  const bannerTopCollarGeo = tracker.geo(new THREE.TorusGeometry(0.392, 0.024, 10, 28));
  const bannerTopCollarGoldGeo = tracker.geo(new THREE.TorusGeometry(0.402, 0.010, 8, 28));
  const bannerBotCollarGeo = tracker.geo(new THREE.TorusGeometry(0.326, 0.022, 10, 28));
  const bannerSpineGeo = tracker.geo(new THREE.BoxGeometry(0.076, 0.43, 0.044));
  const bannerStemGeo = tracker.geo(new THREE.BoxGeometry(0.056, 0.050, 0.14));
  const bannerHubGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.048, 0.068, 8));
  const bannerBraceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.36, -0.184),
    new THREE.Vector3(0, -0.22, -0.125),
    new THREE.Vector3(0, -0.06, -0.072),
    new THREE.Vector3(0, 0.025, -0.020),
  ]);
  const bannerBraceGeo = tracker.geo(new THREE.TubeGeometry(bannerBraceCurve, 14, 0.017, 8, false));

  const PILLAR_BANNER_PLAN = [
    { key: 'banner_asra_grand',  w: 0.66, h: 1.18, y: 6.18, fringe: true  }, // -22.75 西端礼堂仪典主挂毯
    { key: 'banner_asra_combat', w: 0.50, h: 1.16, y: 6.12, fringe: true  }, // -16.25 公告栏/演武预告·双剑风翼
    { key: 'banner_asra_water',  w: 0.50, h: 1.16, y: 6.12, fringe: true  }, //  -9.75 宿舍外翼·水波圣杯
    { key: 'banner_asra_dorm',   w: 0.46, h: 1.12, y: 6.08, fringe: false }, //  -3.25 东区宿舍过渡（严让左透景大窗四叶花格！）
    { key: 'banner_asra_ice',    w: 0.46, h: 1.12, y: 6.08, fringe: true  }, //  +3.25 冰系八座静室引旗（严让右透景大窗四叶花格！）
    { key: 'banner_asra_combat', w: 0.50, h: 1.16, y: 6.12, fringe: true  }, //  +9.75 冰系/演武东翼·双剑风翼
    { key: 'banner_asra_dorm',   w: 0.50, h: 1.16, y: 6.12, fringe: false }, // +16.25 星穹藏书馆夜读·银月暖灯
    { key: 'banner_asra_grand',  w: 0.66, h: 1.18, y: 6.18, fringe: true  }, // +22.75 东端长廊·圣阿斯拉核心主挂毯
  ];

  const compactFinialBallGeo = tracker.geo(new THREE.SphereGeometry(0.028, 8, 6));
  const compactFinialTipGeo = tracker.geo(new THREE.ConeGeometry(0.018, 0.044, 8));

  PILLAR_XS.forEach((px, idx) => {
    const plan = PILLAR_BANNER_PLAN[idx] || PILLAR_BANNER_PLAN[0];
    const fg = new THREE.Group();
    // 后排石柱中心在 z = -3.45，正前方附柱外缘 z = -3.136；挂旗前移至 z = -2.94 彻底脱离细柱与柱头！
    fg.position.set(px, plan.y, -2.94);

    // 实心锻铁+黄铜双抱柱箍环（直扣后排石柱中心 z_local = -0.51）+ 附柱前缘外贴背脊与短托臂（0 埋穿细柱！）
    const topCollar = new THREE.Mesh(bannerTopCollarGeo, matIron);
    topCollar.rotation.x = Math.PI * 0.5;
    topCollar.position.set(0, 0.032, -0.51);
    const topCollarGold = new THREE.Mesh(bannerTopCollarGoldGeo, matGold);
    topCollarGold.rotation.x = Math.PI * 0.5;
    topCollarGold.position.set(0, 0.052, -0.51);
    const botCollar = new THREE.Mesh(bannerBotCollarGeo, matIron);
    botCollar.rotation.x = Math.PI * 0.5;
    botCollar.position.set(0, -0.36, -0.51);
    const spine = new THREE.Mesh(bannerSpineGeo, matIron);
    spine.position.set(0, -0.16, -0.168);
    const stem = new THREE.Mesh(bannerStemGeo, matIron);
    stem.position.set(0, 0.032, -0.105);
    const hub = new THREE.Mesh(bannerHubGeo, matForgedBronze);
    hub.position.set(0, 0.032, -0.055);
    const brace = new THREE.Mesh(bannerBraceGeo, matForgedBronze);
    fg.add(topCollar, topCollarGold, botCollar, spine, stem, hub, brace);

    // 自定义精短锻金横杆（总半宽 = plan.w * 0.5 + 0.07 <= 0.30m，彻底杜绝默认长矛横杆捅穿 ±3.95 四叶石窗！）
    const compactRodLen = plan.w + 0.06;
    const compactRod = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, compactRodLen, 10)),
      matGold
    );
    compactRod.rotation.z = Math.PI * 0.5;
    compactRod.position.set(0, 0.032, 0);
    fg.add(compactRod);
    [-1, 1].forEach((side) => {
      const fBall = new THREE.Mesh(compactFinialBallGeo, matGold);
      fBall.position.set(side * (compactRodLen * 0.5 + 0.012), 0.032, 0);
      const fTip = new THREE.Mesh(compactFinialTipGeo, matGold);
      fTip.rotation.z = -side * Math.PI * 0.5;
      fTip.position.set(side * (compactRodLen * 0.5 + 0.044), 0.032, 0);
      fg.add(fBall, fTip);
    });

    const hxOff = plan.w * 0.34;
    [-hxOff, hxOff].forEach((hx) => {
      const armCurve = new THREE.LineCurve3(
        new THREE.Vector3(0, 0.032, -0.055),
        new THREE.Vector3(hx, 0.032, 0.0)
      );
      const armBar = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 4, 0.016, 8, false)), matIron);
      const hRing = new THREE.Mesh(flagRingGeo, matGold);
      hRing.rotation.y = Math.PI * 0.5;
      hRing.position.set(hx, 0.032, 0);
      const cuff = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.040, 8)), matGold);
      cuff.rotation.x = Math.PI * 0.5;
      cuff.position.set(hx * 0.52, 0.032, -0.028);
      fg.add(armBar, hRing, cuff);
    });

    const banner = H.createHeraldicBannerMesh(tracker, {
      textureKey: plan.key,
      width: plan.w,
      height: plan.h,
      hemStyle: 'straight',
      pleats: 3,
      foldDepth: 0.048,
      withRod: false,
      withFringe: plan.fringe,
      withBrackets: false,
      goldColor: 0xd8b15a,
      anchor: 'top',
    });
    fg.add(banner);
    group.add(fg);
    animFlags.push({ banner, phase: idx * 0.85 });
  });

  // 2.5 8 盏锻造古铜六角哥特壁灯（彻底告别蓝锥斗笠灯帽！六棱金属灯框 + 尖顶六角铜冠 + 零新增 PointLight！）
  const matLanternBrass = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9e773e,
    ...goldIronPbr,
    roughness: 0.30,
    metalness: 0.88,
    envMapIntensity: 1.36,
  }));
  const collarWrapGeo = tracker.geo(new THREE.TorusGeometry(0.316, 0.024, 10, 28));
  const collarGoldTrimGeo = tracker.geo(new THREE.TorusGeometry(0.324, 0.011, 8, 28));
  const sconceMountPlateGeo = tracker.geo(new THREE.BoxGeometry(0.080, 0.30, 0.038));
  const lampArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.02, -0.22),
    new THREE.Vector3(0, -0.08, -0.04),
    new THREE.Vector3(0, -0.03, 0.14),
    new THREE.Vector3(0, 0.06, 0.22),
  ]);
  const lampArmGeo = tracker.geo(new THREE.TubeGeometry(lampArmCurve, 18, 0.020, 8, false));
  const lampScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.20, -0.22),
    new THREE.Vector3(0, -0.17, -0.02),
    new THREE.Vector3(0, -0.06, 0.10),
  ]);
  const lampScrollGeo = tracker.geo(new THREE.TubeGeometry(lampScrollCurve, 14, 0.013, 6, false));
  const lampCradleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, -0.065),
    new THREE.Vector2(0.028, -0.02),
    new THREE.Vector2(0.065, 0.025),
    new THREE.Vector2(0.118, 0.075),
    new THREE.Vector2(0.125, 0.095),
  ], 6));
  const lampBotHexRimGeo = tracker.geo(new THREE.TorusGeometry(0.114, 0.013, 6, 6));
  const lampTopHexRimGeo = tracker.geo(new THREE.TorusGeometry(0.156, 0.015, 6, 6));
  const lampShadeGeo = tracker.geo(new THREE.CylinderGeometry(0.145, 0.106, 0.32, 6));
  const lampRoofGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.168, 0.125, 6));
  const lampCupolaGeo = tracker.geo(new THREE.CylinderGeometry(0.046, 0.050, 0.052, 6));
  const lampCapFinialGeo = tracker.geo(new THREE.ConeGeometry(0.024, 0.082, 6));
  const lampRibGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.335, 6));
  const lampCoreGeo = tracker.geo(new THREE.OctahedronGeometry(0.078, 1));
  const organRingGeo = tracker.geo(new THREE.RingGeometry(0.55, 0.92, 28));

  PILLAR_XS.forEach((px, idx) => {
    const isNoticeFlank = Math.abs(Math.abs(px) - 9.75) < 0.2;
    const lg = new THREE.Group();
    // ±9.75 外侧柱壁灯置于 y = 4.02（上避下移后的院旗底缘、下避公告栏/荣誉榜标题，零重叠！）
    lg.position.set(px, isNoticeFlank ? 4.02 : 3.20, -3.45);

    // 紧贴新簇柱柱身（外包络 0.314m）的上下双道抱柱锻铜箍环（零穿模、零浮缝！）
    [-0.12, 0.06].forEach((cy) => {
      const wrap = new THREE.Mesh(collarWrapGeo, matForgedBronze);
      wrap.rotation.x = Math.PI * 0.5;
      wrap.position.set(0, cy, 0);
      const trim = new THREE.Mesh(collarGoldTrimGeo, matGold);
      trim.rotation.x = Math.PI * 0.5;
      trim.position.set(0, cy + 0.020, 0);
      lg.add(wrap, trim);
    });

    // 可微倾灯臂子组（±9.75 外侧微微内收，与公告栏彻底零重叠）
    const armRig = new THREE.Group();
    if (isNoticeFlank) {
      armRig.rotation.y = px > 0 ? -0.22 : 0.22;
    }
    const mountPlate = new THREE.Mesh(sconceMountPlateGeo, matForgedBronze);
    mountPlate.position.set(0, -0.04, 0.322);
    const armGroup = new THREE.Group();
    armGroup.position.set(0, 0, 0.55);

    const arm = new THREE.Mesh(lampArmGeo, matForgedBronze);
    const scroll = new THREE.Mesh(lampScrollGeo, matGold);
    const cradle = new THREE.Mesh(lampCradleGeo, matLanternBrass);
    cradle.position.set(0, 0.015, 0.22);
    const botRim = new THREE.Mesh(lampBotHexRimGeo, matGold);
    botRim.rotation.x = Math.PI * 0.5;
    botRim.rotation.z = Math.PI / 6;
    botRim.position.set(0, 0.108, 0.22);
    const topRim = new THREE.Mesh(lampTopHexRimGeo, matGold);
    topRim.rotation.x = Math.PI * 0.5;
    topRim.rotation.z = Math.PI / 6;
    topRim.position.set(0, 0.422, 0.22);

    // 六角锻造黄铜直棱骨架（6 根棱柱精确贴合六棱灯体）
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
      const midR = 0.132;
      const rib = new THREE.Mesh(lampRibGeo, matLanternBrass);
      rib.position.set(Math.cos(a) * midR, 0.265, 0.22 + Math.sin(a) * midR);
      rib.rotation.order = 'YXZ';
      rib.rotation.y = -a;
      rib.rotation.z = -0.118;
      armGroup.add(rib);
    }

    // 紧凑锐利六角哥特黄铜尖顶灯冠 + 镂空小顶楼 + 尖塔顶饰（零大蓝帽！）
    const roof = new THREE.Mesh(lampRoofGeo, matLanternBrass);
    roof.position.set(0, 0.485, 0.22);
    const cupola = new THREE.Mesh(lampCupolaGeo, matGold);
    cupola.position.set(0, 0.562, 0.22);
    const capFinial = new THREE.Mesh(lampCapFinialGeo, matGold);
    capFinial.position.set(0, 0.625, 0.22);

    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff4d6,
      emissive: new THREE.Color(0xffc971),
      emissiveIntensity: 1.05,
      transparent: true,
      opacity: 0.88,
      roughness: 0.16,
    }));
    const shade = new THREE.Mesh(lampShadeGeo, glassMat);
    shade.position.set(0, 0.265, 0.22);

    const coreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff8e1 }));
    const core = new THREE.Mesh(lampCoreGeo, coreMat);
    core.position.set(0, 0.255, 0.22);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffcf7d,
      transparent: true,
      opacity: 0.40,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.28, 0.26);
    halo.scale.set(1.85, 1.85, 1);

    armGroup.add(arm, scroll, cradle, botRim, topRim, roof, cupola, capFinial, shade, core, halo);
    armRig.add(mountPlate, armGroup);
    lg.add(armRig);
    group.add(lg);

    wallLamps.push({
      index: idx,
      x: px,
      group: lg,
      glassMat,
      coreMat,
      haloMat,
      halo,
      core,
      resonance: 0,
    });

    // 对应柱脚地面的风琴共鸣音符魔法环（平常几乎隐形不留灰斑，踏步或乐章模式时璀璨扩散！）
    const oRingMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.015,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const oRing = new THREE.Mesh(organRingGeo, oRingMat);
    oRing.rotation.x = -Math.PI * 0.5;
    oRing.position.set(px, 0.024, -1.05);
    group.add(oRing);

    const innerStarMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.012,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const innerStar = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.24, 0.34, 6)), innerStarMat);
    innerStar.rotation.x = -Math.PI * 0.5;
    innerStar.position.set(px, 0.026, -1.05);
    group.add(innerStar);

    organRings.push({
      x: px,
      ring: oRing,
      ringMat: oRingMat,
      star: innerStar,
      starMat: innerStarMat,
    });
  });

  // 2.6 8 座左右严格对称的哥特雕花雪瓷冬阳石花箱（彻底消除倒扣蓝塑料交通锥与粗糙锯齿叶片！
  //     花箱本体精雕哥特线脚与蓝金腰饰，柔和铃兰与叶丛由 props.js 统一精雕呈现，零重叠！）
  const planterBoxGeo = tracker.geo(new THREE.BoxGeometry(1.62, 0.48, 0.54));
  const planterPlinthGeo = tracker.geo(new THREE.BoxGeometry(1.74, 0.10, 0.64));
  const planterRimGeo = tracker.geo(new THREE.BoxGeometry(1.78, 0.09, 0.66));
  const planterBlueBandGeo = tracker.geo(new THREE.BoxGeometry(1.65, 0.045, 0.565));
  const soilGeo = tracker.geo(new THREE.BoxGeometry(1.56, 0.10, 0.48));
  const mossBedGeo = tracker.geo(new THREE.BoxGeometry(1.54, 0.045, 0.46));
  const planterInsetGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.28, 0.56));
  const matSoil = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6b5645, roughness: 0.88 }));
  const matFrostMoss = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9fc2b6,
    emissive: new THREE.Color(0x3a645a),
    emissiveIntensity: 0.14,
    roughness: 0.86,
  }));

  function createWindowPlanter(x, z) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);

    const plinth = new THREE.Mesh(planterPlinthGeo, matTrimStone);
    plinth.position.y = 0.05;
    const box = new THREE.Mesh(planterBoxGeo, matPureMarble);
    box.position.y = 0.31;
    box.receiveShadow = true;
    const blueBand = new THREE.Mesh(planterBlueBandGeo, matRoyalSlate);
    blueBand.position.y = 0.49;
    const rim = new THREE.Mesh(planterRimGeo, matPureMarble);
    rim.position.y = 0.56;
    const soil = new THREE.Mesh(soilGeo, matSoil);
    soil.position.y = 0.57;
    const mossBed = new THREE.Mesh(mossBedGeo, matFrostMoss);
    mossBed.position.y = 0.612;
    // 花箱正背面精雕三联凹槽浮雕板（告别贴救生圈）
    [-0.48, 0, 0.48].forEach((px) => {
      const inset = new THREE.Mesh(planterInsetGeo, matTrimStone);
      inset.position.set(px, 0.30, 0);
      const qDec = new THREE.Mesh(parapetFrameRingGeo, matPureMarble);
      qDec.position.set(px, 0.30, -0.285);
      qDec.scale.setScalar(0.75);
      const qDecF = qDec.clone();
      qDecF.position.z = 0.285;
      pg.add(inset, qDec, qDecF);
    });
    // 窗台薄霜雪沿
    const frostStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.60, 0.04, 0.14)), matSnow);
    frostStrip.position.set(0, 0.625, 0.21);
    pg.add(plinth, box, blueBand, rim, soil, mossBed, frostStrip);

    group.add(pg);
    return pg;
  }

  // 严格对称排布 8 座冬阳花箱（x = -5.18 为微交互③特写花箱，对称于 +5.18，彻底避开 ±3.25 簇柱方墩与 ±3.92 灯柱！）
  const planterCoords = [
    [-19.5, 3.02, 1],
    [-13.0, 3.02, 2],
    [-7.65, 3.02, 3],
    [-5.18, 2.92, 4], // 微交互③特写窗台花箱（与右侧 +5.18 对称！）
    [5.18,  2.92, 5],
    [7.65,  3.02, 6],
    [13.0,  3.02, 7],
    [19.5,  3.02, 8],
  ];
  const heroPlanter = planterCoords.map(([x, z]) => createWindowPlanter(x, z))[3];

  // 2.7 4 张古典雕花铸铁扶手木长凳（左窗长凳 x=-4.90 与右窗长凳 x=4.82 均精炼尺寸，严保左右柱墩与冰晶石盆净距 >= 0.25m！）+ 4 盏黄金空隙水晶吊灯
  const benchXs = [-14.8, -4.90, 4.82, 14.8];
  const cushionVelvetBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1b3f86,
    roughness: 0.82,
    metalness: 0.06,
  }));
  const cushionVelvetWineMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6e2438,
    roughness: 0.82,
    metalness: 0.06,
  }));
  const cushionPipeGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.014, 0.42));
  const cushionPadGeo = tracker.geo(new THREE.CylinderGeometry(0.19, 0.20, 1.38, 12));
  cushionPadGeo.rotateZ(Math.PI * 0.5);
  const cushionBtnGeo = tracker.geo(new THREE.SphereGeometry(0.016, 8, 6));

  benchXs.forEach((bx, idx) => {
    const isLeftWindowBench = idx === 1;
    const isRightWindowBench = idx === 2;
    const bScale = (isLeftWindowBench || isRightWindowBench) ? 0.84 : 0.96;
    const bench = H.createWoodenBench(tracker, { scale: bScale });
    // 右侧长椅（idx===2）横向长度精准缩减约 23%（1.862m → 1.436m）并向左平移 0.38m 至 x=4.82，彻底根除与冰晶石盆穿模！
    if (isRightWindowBench) {
      bench.scale.set(0.74, 0.84, 0.84);
      bench.position.set(bx, 0, -2.74);
    } else {
      bench.position.set(bx, 0, isLeftWindowBench ? -2.76 : -2.72);
    }
    // 弧形铸铁卷涡扶手顶端补古金亮边，凸显古典锻铁曲线
    const armX = isRightWindowBench ? 0.76 : (isLeftWindowBench ? 0.64 : 0.73);
    const armY = isRightWindowBench ? 0.60 : (isLeftWindowBench ? 0.515 : 0.59);
    const armZ = isRightWindowBench ? 0.27 : (isLeftWindowBench ? 0.215 : 0.25);
    [-armX, armX].forEach((ax) => {
      const armCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 8, 6)), matGold);
      armCap.position.set(ax, armY, armZ);
      bench.add(armCap);
    });
    group.add(bench);

    // 柔软蓬松滚金边丝绒长软垫（替代原纯色硬块！）
    const cGrp = new THREE.Group();
    if (isRightWindowBench) {
      cGrp.position.set(bx, 0.422, -2.73);
      cGrp.scale.set(0.75, 0.92, 0.90);
    } else {
      cGrp.position.set(bx, isLeftWindowBench ? 0.422 : 0.48, isLeftWindowBench ? -2.75 : -2.71);
      if (isLeftWindowBench) cGrp.scale.set(0.875, 0.92, 0.90);
    }
    const pad = new THREE.Mesh(cushionPadGeo, idx % 2 === 1 ? cushionVelvetBlueMat : cushionVelvetWineMat);
    pad.scale.set(1.0, 0.24, 1.02);
    const piping = new THREE.Mesh(cushionPipeGeo, matGold);
    piping.position.y = -0.022;
    cGrp.add(pad, piping);
    [-0.46, 0, 0.46].forEach((tx) => {
      const tuft = new THREE.Mesh(cushionBtnGeo, matGold);
      tuft.scale.set(1, 0.45, 1);
      tuft.position.set(tx, 0.044, 0);
      cGrp.add(tuft);
    });
    group.add(cGrp);
  });

  // 4 盏拱顶垂坠古法锻金水晶吊灯（整体上提 +0.36m 至 y = 5.78 并精炼底部冰晶垂坠 30%，
  //   在 hero 视角下水晶最下尖端高于壁龛纹章挂旗顶杆留出清晰雪白墙面透气缝，同时避开前柱、门牌与顶部 HUD！）
  const tmpChMat = new THREE.Matrix4();
  const tmpChPos = new THREE.Vector3();
  const tmpChQuat = new THREE.Quaternion();
  const tmpChScale = new THREE.Vector3();
  [-13.0, -1.56, 1.56, 13.0].forEach((cx) => {
    const ch = H.createChandelier(tracker, { radius: 0.68, candles: 6, withLight: false });
    ch.group.position.set(cx, 5.78, 0.05);
    ch.group.scale.setScalar(0.76);
    // 为金属环架与链条注入古法锻金微粗糙高金属度质感，并将底部中央冰晶垂坠缩短 30% 防叠压壁龛挂旗顶杆
    ch.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.material) return;
      if (obj.isInstancedMesh && obj.count > 10 && obj.material === ch.crystalMat) {
        for (let idx = 0; idx < obj.count; idx++) {
          obj.getMatrixAt(idx, tmpChMat);
          tmpChMat.decompose(tmpChPos, tmpChQuat, tmpChScale);
          if (tmpChPos.y < -0.60 && Math.hypot(tmpChPos.x, tmpChPos.z) < 0.05) {
            tmpChPos.y = -0.65;
            tmpChScale.set(tmpChScale.x * 0.86, tmpChScale.y * 0.68, tmpChScale.z * 0.86);
            tmpChMat.compose(tmpChPos, tmpChQuat, tmpChScale);
            obj.setMatrixAt(idx, tmpChMat);
          }
        }
        obj.instanceMatrix.needsUpdate = true;
      }
      const m = obj.material;
      if (m.isMeshStandardMaterial && (m.metalness || 0) >= 0.5) {
        m.color.setHex(0xd6ad55);
        m.roughness = 0.34;
        m.metalness = 0.90;
        m.envMapIntensity = 1.38;
        if (goldIronPbr.normalMap && !m.normalMap) {
          m.normalMap = goldIronPbr.normalMap;
          m.normalScale = new THREE.Vector2(0.32, 0.32);
        }
        if (goldIronPbr.roughnessMap && !m.roughnessMap) {
          m.roughnessMap = goldIronPbr.roughnessMap;
        }
        m.needsUpdate = true;
      }
    });
    group.add(ch.group);
    chandeliers.push(ch);
  });

  // 2.8 定制道具①：夏洛特赌约公告栏（挂于后壁 x = -11.4, z = -3.62）
  const bulletinGroup = new THREE.Group();
  bulletinGroup.position.set(-11.4, 2.35, -3.62);
  const oakFrameMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b2e1b, roughness: 0.65 }));
  const boardBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.68, 2.02, 0.16)), oakFrameMat);
  const boardFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bulletinTex,
    roughness: 0.68,
    metalness: 0.05,
  }));
  const boardFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.44, 1.8)), boardFaceMat);
  boardFace.position.z = 0.09;
  // 公告栏顶部哥特木雕檐帽与双小灯
  const boardCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.88, 0.16, 0.28)), oakFrameMat);
  boardCrown.position.y = 1.06;
  const boardLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.76, 0.12, 0.24)), oakFrameMat);
  boardLedge.position.y = -1.04;
  // 立体鲜红火漆印章凸点（增强近景立体细节）
  const waxSeal = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.11, 0.12, 0.05, 14)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.3, roughness: 0.32 }))
  );
  waxSeal.rotation.x = Math.PI * 0.5;
  waxSeal.position.set(0.0, -0.34, 0.11);
  bulletinGroup.add(boardBack, boardFace, boardCrown, boardLedge, waxSeal);
  group.add(bulletinGroup);

  // 2.9 定制道具②：回廊古典课程钟（挂于后壁 x = 12.6, y = 2.87, z = -3.55；钟冠顶严格收口于 y = 4.29m < 东侧高窗窗台 4.49m！）
  const clockGroup = new THREE.Group();
  clockGroup.position.set(12.6, 2.87, -3.55);
  const clockBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 2.55, 0.32)), oakFrameMat);
  clockBody.position.y = -0.38;
  const clockCrown = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.92, 0.56, 4)), oakFrameMat);
  clockCrown.rotation.y = Math.PI * 0.25;
  clockCrown.position.y = 1.14;
  const clockDialRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.68, 0.08, 10, 28)), matGold);
  clockDialRim.position.set(0, 0.22, 0.17);
  const clockDialMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.clockFace(),
    emissiveMap: worldTex.clockFace(),
    emissive: new THREE.Color(0xfff3d1),
    emissiveIntensity: 0.22,
    roughness: 0.3,
  }));
  const clockDial = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.66, 28)), clockDialMat);
  clockDial.position.set(0, 0.22, 0.17);

  // 3D 立体表针（时针与分针）
  const hourHandPivot = new THREE.Group();
  hourHandPivot.position.set(0, 0.22, 0.2);
  const hourHand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.36, 0.02)), matIron);
  hourHand.position.y = 0.15;
  hourHandPivot.add(hourHand);

  const minHandPivot = new THREE.Group();
  minHandPivot.position.set(0, 0.22, 0.215);
  const minHand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.5, 0.02)), matIron);
  minHand.position.y = 0.22;
  minHandPivot.add(minHand);

  // 下方雕花玻璃柜与实时摆动的黄铜大钟摆
  const pendBox = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.92, 1.08, 0.12)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e1612, roughness: 0.85 }))
  );
  pendBox.position.set(0, -1.04, 0.14);

  const pendulumPivot = new THREE.Group();
  pendulumPivot.position.set(0, -0.54, 0.22);
  const pendRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.86, 6)), matGold);
  pendRod.position.y = -0.43;
  const pendDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 16)), matGold);
  pendDisc.rotation.x = Math.PI * 0.5;
  pendDisc.position.y = -0.86;
  pendulumPivot.add(pendRod, pendDisc);

  // 钟面声波扩散金环（3 道，触发课程钟交互时由内向外绽放）
  const bellRings = [];
  for (let i = 0; i < 3; i++) {
    const bMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const bMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.68, 0.82, 32)), bMat);
    bMesh.position.set(0, 0.22, 0.26 + i * 0.02);
    clockGroup.add(bMesh);
    bellRings.push({ mesh: bMesh, mat: bMat, delay: i * 0.22 });
  }

  clockGroup.add(clockBody, clockCrown, clockDialRim, clockDial, hourHandPivot, minHandPivot, pendBox, pendulumPivot);
  group.add(clockGroup);

  // 2.10 定制道具③：风琴柱廊魔导音叉共鸣台（置于 x = 3.8, z = 1.85 靠窗侧旁，留出宽敞走廊中央通道）
  const organStandGroup = new THREE.Group();
  organStandGroup.position.set(3.8, 0, 1.85); // 台座紧邻交互点(3.8, 0.9)南侧，零挡路且伸手可触
  const standBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.44, 0.26, 8)), matCarvedStone);
  standBase.position.y = 0.13;
  const standCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.15, 0.2, 0.88, 8)), matCarvedStone);
  standCol.position.y = 0.68;
  const standPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.26, 0.14, 8)), matGold);
  standPlate.position.y = 1.15;

  const organCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.75,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.9,
  }));
  const organCrystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), organCrystalMat);
  organCrystal.position.y = 1.58;
  const organOrbitRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.022, 8, 24)), matGold);
  organOrbitRing.position.y = 1.58;

  const organHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const organHalo = new THREE.Sprite(organHaloMat);
  organHalo.position.y = 1.58;
  organHalo.scale.set(1.5, 1.5, 1);

  organStandGroup.add(standBase, standCol, standPlate, organCrystal, organOrbitRing, organHalo);
  group.add(organStandGroup);

  // ==========================================================================
  // 【阶段 3：高质量化】电影级 PBR 光影、平行丁达尔光柱、昼夜天气联动与微粒系统
  // ==========================================================================

  // 3.1 9 道平行斜切丁达尔体积光束 + 9 块发光平行四边形地面阳光斑（温和控曝，绝不烧白中门牌上方墙面！）
  const sunPatchGeo = tracker.geo(new THREE.PlaneGeometry(3.85, 5.4));
  SUN_BAY_XS.forEach((sx, idx) => {
    const shaft = H.createVolumetricShaft(tracker, {
      topR: 0.72,
      botR: 2.15,
      height: 11.4,
      color: 0xeaf4ff,
      opacity: 0.13,
    });
    // 从南侧高挑尖拱窗斜切射向走廊地面与后壁下段
    shaft.mesh.position.set(sx + 0.35, 3.85, 1.35);
    shaft.mesh.rotation.set(-0.46, 0, 0.24);
    group.add(shaft.mesh);
    sunShafts.push({ shaft, baseX: sx, phase: idx * 0.6 });

    const pMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: sunPatchTex,
      color: 0xf0f6ff,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const patch = new THREE.Mesh(sunPatchGeo, pMat);
    patch.rotation.x = -Math.PI * 0.5;
    patch.rotation.z = -0.14;
    patch.position.set(sx - 0.25, 0.020, 0.15);
    group.add(patch);
    sunPatchMats.push({ mat: pMat, mesh: patch, baseX: sx });
  });

  // 3.2 克制优雅的 6 盏分层动态 PointLight（清澄冷蓝补光平衡 + 压低中门牌正上方过曝点光！）
  const westWarmLight = new THREE.PointLight(0xeaf3ff, 1.55, 22, 1.5);
  westWarmLight.position.set(-11.8, 4.2, 0.6);

  const eastWarmLight = new THREE.PointLight(0xeaf3ff, 1.55, 22, 1.5);
  eastWarmLight.position.set(11.8, 4.2, 0.6);

  const centerSkyLight = new THREE.PointLight(0xdbeafe, 1.15, 22, 1.4);
  centerSkyLight.position.set(0.0, 3.55, 1.85);

  const cafeteriaWarmLight = new THREE.PointLight(0xf59e0b, 2.5, 16, 1.6);
  cafeteriaWarmLight.position.set(24.4, 3.3, 0.5);

  // 交互专属动态光 1：公告栏冰火对决印记动态光源
  const duelLight = new THREE.PointLight(0xf97316, 0.4, 13, 1.6);
  duelLight.position.set(-11.4, 2.5, -2.0);

  // 交互专属动态光 2：风琴步调追随共振光
  const organPulseLight = new THREE.PointLight(0x38bdf8, 0.35, 12, 1.6);
  organPulseLight.position.set(3.8, 2.6, 0.4);

  group.add(westWarmLight, eastWarmLight, centerSkyLight, cafeteriaWarmLight, duelLight, organPulseLight);

  // 3.3 环境微粒系统 A：柔和冰蓝微光雪尘（大幅缩小 60%，排除中门「WATER MAGIC」门牌前清净视野盒，杜绝白点落字！）
  const dustCount = 160;
  const dustPos = new Float32Array(dustCount * 3);
  const dustMeta = [];
  const dustRng = makeRng(91207);
  for (let i = 0; i < dustCount; i++) {
    let bx = (dustRng() - 0.5) * 50;
    let by = 0.4 + dustRng() * 6.8;
    let bz = -2.8 + dustRng() * 6.0;
    // 排除中门「WATER MAGIC」门牌正前方与相机视线走廊（含 ±0.55/±0.32/±0.35 漂移安全余量）
    for (let retry = 0; retry < 8 && Math.abs(bx) < 2.25 && by > 4.55 && bz < 1.8; retry++) {
      bx = (dustRng() - 0.5) * 50;
      by = 0.4 + dustRng() * 6.8;
      bz = -2.8 + dustRng() * 6.0;
    }
    if (Math.abs(bx) < 2.25 && by > 4.55 && bz < 1.8) {
      bx = bx >= 0 ? 2.6 + dustRng() * 1.4 : -2.6 - dustRng() * 1.4;
    }
    dustPos[i * 3] = bx;
    dustPos[i * 3 + 1] = by;
    dustPos[i * 3 + 2] = bz;
    dustMeta.push({ bx, by, bz, spd: 0.25 + dustRng() * 0.55, ph: dustRng() * Math.PI * 2 });
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xdff2ff,
    size: 0.095,
    transparent: true,
    opacity: 0.40,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  // 3.4 环境微粒系统 B：窗外中庭缓降细雪（缩小 62%，柔和冰蓝轻雪尘）
  const snowCount = 110;
  const snowPos = new Float32Array(snowCount * 3);
  const snowSpeeds = new Float32Array(snowCount);
  const snowRng = makeRng(44199);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (snowRng() - 0.5) * 64;
    snowPos[i * 3 + 1] = snowRng() * 11;
    snowPos[i * 3 + 2] = -5.5 - snowRng() * 11;
    snowSpeeds[i] = 0.7 + snowRng() * 0.9;
  }
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('snow'),
    color: 0xbae6fd,
    size: 0.13,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(snowPoints);

  // ==========================================================================
  // 【阶段 4：创意化】4 处原著剧情微交互 + 2 大独创核心 3D 动态视觉亮点
  // ==========================================================================

  // --------------------------------------------------------------------------
  // 创意亮点① 3D 装置：夏洛特赌约公告栏 · 冰火对决双色魔纹阵与对撞粒子流
  // --------------------------------------------------------------------------
  const duelFxGroup = new THREE.Group();
  duelFxGroup.position.set(-11.4, 2.48, -2.55);
  duelFxGroup.visible = false;
  group.add(duelFxGroup);

  // 左侧寒冰六芒晶环（#38bdf8）
  const iceRingGroup = new THREE.Group();
  iceRingGroup.position.set(-0.78, 0, 0.05);
  const iceRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const iceOuterRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.62, 0.74, 32)), iceRingMat);
  const iceHex1 = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.36, 0.43, 3)), iceRingMat);
  const iceHex2 = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.36, 0.43, 3)), iceRingMat);
  iceHex2.rotation.z = Math.PI;
  const iceCoreCrystal = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.18, 0)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.95 }))
  );
  iceRingGroup.add(iceOuterRing, iceHex1, iceHex2, iceCoreCrystal);
  duelFxGroup.add(iceRingGroup);

  // 右侧赤焰烈阳魔环（#f97316）
  const fireRingGroup = new THREE.Group();
  fireRingGroup.position.set(0.78, 0, 0.05);
  const fireRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const fireOuterRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.62, 0.74, 32)), fireRingMat);
  const fireOct1 = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.35, 0.44, 4)), fireRingMat);
  const fireOct2 = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.35, 0.44, 4)), fireRingMat);
  fireOct2.rotation.z = Math.PI * 0.25;
  const fireCoreSun = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.18, 1)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.95 }))
  );
  fireRingGroup.add(fireOuterRing, fireOct1, fireOct2, fireCoreSun);
  duelFxGroup.add(fireRingGroup);

  // 中央冰火对撞交锋白金耀斑
  const clashHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const clashHalo = new THREE.Sprite(clashHaloMat);
  clashHalo.scale.set(2.4, 2.4, 1);
  duelFxGroup.add(clashHalo);

  // 冰晶与火星双色对撞粒子流（80 颗顶点着色）
  const duelPartCount = 80;
  const duelPartPos = new Float32Array(duelPartCount * 3);
  const duelPartCol = new Float32Array(duelPartCount * 3);
  const duelPartVel = [];
  const colIce = new THREE.Color(0x38bdf8);
  const colFire = new THREE.Color(0xf97316);
  const duelRng = makeRng(5521);

  function resetDuelParticle(i) {
    const isIce = i < duelPartCount * 0.5;
    const c = isIce ? colIce : colFire;
    duelPartCol[i * 3] = c.r;
    duelPartCol[i * 3 + 1] = c.g;
    duelPartCol[i * 3 + 2] = c.b;
    const startX = isIce ? -0.78 + (duelRng() - 0.5) * 0.25 : 0.78 + (duelRng() - 0.5) * 0.25;
    duelPartPos[i * 3] = startX;
    duelPartPos[i * 3 + 1] = (duelRng() - 0.5) * 0.65;
    duelPartPos[i * 3 + 2] = (duelRng() - 0.5) * 0.22;
    duelPartVel[i] = {
      vx: (isIce ? 1 : -1) * (1.2 + duelRng() * 1.9),
      vy: (duelRng() - 0.5) * 1.6,
      vz: (duelRng() - 0.5) * 0.9,
      life: duelRng() * 0.9,
      maxLife: 0.65 + duelRng() * 0.75,
    };
  }
  for (let i = 0; i < duelPartCount; i++) resetDuelParticle(i);

  const duelPartGeo = tracker.geo(new THREE.BufferGeometry());
  duelPartGeo.setAttribute('position', new THREE.BufferAttribute(duelPartPos, 3));
  duelPartGeo.setAttribute('color', new THREE.BufferAttribute(duelPartCol, 3));
  const duelPartMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    size: 0.28,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const duelParticles = new THREE.Points(duelPartGeo, duelPartMat);
  duelFxGroup.add(duelParticles);

  let duelActiveTimer = 0;
  let duelInspectCount = 0;

  // --------------------------------------------------------------------------
  // 创意亮点② 3D 装置：光影柱廊风琴步调（全廊脚步联动 + 光羽上升粒子池 + 连锁乐章波）
  // --------------------------------------------------------------------------
  const featherCount = 72;
  const featherPos = new Float32Array(featherCount * 3);
  const featherData = [];
  for (let i = 0; i < featherCount; i++) {
    featherPos[i * 3] = 0;
    featherPos[i * 3 + 1] = -20; // 休眠隐藏在地下
    featherPos[i * 3 + 2] = 0;
    featherData.push({ active: false, x: 0, y: -20, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1.4 });
  }
  const featherGeo = tracker.geo(new THREE.BufferGeometry());
  featherGeo.setAttribute('position', new THREE.BufferAttribute(featherPos, 3));
  const featherMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('crystal'),
    color: 0xbae6fd,
    size: 0.36,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const featherPoints = new THREE.Points(featherGeo, featherMat);
  group.add(featherPoints);

  let featherCursor = 0;
  function spawnOrganFeathers(pillarX, burst = 9) {
    for (let k = 0; k < burst; k++) {
      const fd = featherData[featherCursor];
      featherCursor = (featherCursor + 1) % featherCount;
      const ang = (k / burst) * Math.PI * 2 + Math.random() * 0.5;
      const rad = 0.25 + Math.random() * 0.65;
      fd.active = true;
      fd.x = pillarX + Math.cos(ang) * rad;
      fd.y = 0.2 + Math.random() * 0.4;
      fd.z = -1.05 + Math.sin(ang) * rad;
      fd.vx = Math.cos(ang) * 0.25;
      fd.vy = 1.65 + Math.random() * 1.4;
      fd.vz = Math.sin(ang) * 0.25;
      fd.life = 0;
      fd.maxLife = 1.15 + Math.random() * 0.75;
    }
  }

  let organMode = false;
  let organWaveTimer = -1; // >=0 时执行从左到右 8 跨逐一点亮连锁波
  let organWaveStep = 0;
  let lastFootPillarIdx = -1;
  let lastChimeTime = -10;
  let organTargetLightX = 3.8;

  // --------------------------------------------------------------------------
  // 微交互③ 3D 装置：寒冬窗台盆栽 · 温水绽放 3D 冰蓝霜花 + 水汽星尘
  // （已彻底移除左花箱边缘违和的白馒头半球，7 朵交互冰蓝霜花升级为柔和曲面水晶雪莲花瓣！）
  // --------------------------------------------------------------------------
  const frostBlooms = [];
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.quadraticCurveTo(0.048, 0.05, 0.032, 0.13);
  petalShape.quadraticCurveTo(0, 0.175, 0, 0.185);
  petalShape.quadraticCurveTo(0, 0.175, -0.032, 0.13);
  petalShape.quadraticCurveTo(-0.048, 0.05, 0, 0);
  const petalGeo = tracker.geo(new THREE.ShapeGeometry(petalShape, 8));
  petalGeo.rotateX(-Math.PI * 0.34);
  const petalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f6ff,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.90,
    side: THREE.DoubleSide,
  }));
  const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.032, 10, 8));
  const stamenMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));

  const bloomSpots = [
    [-0.56, 0.90, 0.05],
    [-0.38, 0.96, -0.06],
    [-0.18, 0.92, 0.08],
    [0.02,  0.98, -0.04],
    [0.22,  0.93, 0.07],
    [0.40,  0.96, -0.05],
    [0.56,  0.90, 0.04],
  ];
  bloomSpots.forEach(([bx, by, bz], idx) => {
    const fl = new THREE.Group();
    fl.position.set(bx, by, bz);
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      const pet = new THREE.Mesh(petalGeo, petalMat);
      pet.rotation.y = a;
      fl.add(pet);
    }
    const core = new THREE.Mesh(stamenGeo, stamenMat);
    core.position.y = 0.028;
    fl.add(core);
    fl.scale.setScalar(0.10); // 常态轻隐于铃兰叶丛间，温水浇灌时晶莹绽放
    heroPlanter.add(fl);
    frostBlooms.push({ group: fl, baseY: by, phase: idx * 0.7 });
  });

  // 浇水蒸汽与淡蓝花瓣星尘粒子（48 颗，精准对准 x = -5.18, z = 2.92 特写花箱）
  const steamCount = 48;
  const steamPos = new Float32Array(steamCount * 3);
  const steamMeta = [];
  for (let i = 0; i < steamCount; i++) {
    steamPos[i * 3] = -5.18;
    steamPos[i * 3 + 1] = -15;
    steamPos[i * 3 + 2] = 2.92;
    steamMeta.push({ x: -5.18, y: -15, z: 2.92, vx: 0, vy: 0, vz: 0, life: 99, maxLife: 1.8 });
  }
  const steamGeo = tracker.geo(new THREE.BufferGeometry());
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
  const steamMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('crystal'),
    color: 0xdbeafe,
    size: 0.30,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const steamPoints = new THREE.Points(steamGeo, steamMat);
  group.add(steamPoints);

  let bloomProgress = 0;
  let bloomHoldTimer = 0;
  let waterCount = 0;

  function triggerPlanterBloom() {
    bloomHoldTimer = 10.0;
    for (let i = 0; i < steamCount; i++) {
      const sm = steamMeta[i];
      sm.x = -5.18 + (Math.random() - 0.5) * 1.45;
      sm.y = 0.82 + Math.random() * 0.25;
      sm.z = 2.92 + (Math.random() - 0.5) * 0.42;
      sm.vx = (Math.random() - 0.5) * 0.45;
      sm.vy = 0.75 + Math.random() * 1.1;
      sm.vz = (Math.random() - 0.5) * 0.35;
      sm.life = 0;
      sm.maxLife = 1.4 + Math.random() * 1.1;
    }
  }

  // --------------------------------------------------------------------------
  // 微交互④ 状态：回廊古典课程钟摆速激发与声波扩散
  // --------------------------------------------------------------------------
  let clockRingTimer = 0;
  let clockCheckCount = 0;

  // --------------------------------------------------------------------------
  // 统一注册 4 处原著微交互（每处均配置 H.createFloorMarker 地面呼吸印记！）
  // --------------------------------------------------------------------------
  const interactables = [
    {
      id: 'charlotte_duel_board',
      label: '检视「夏洛特赌约公告栏」',
      prompt: '按 [E] 检视夏洛特赌约公告栏 · 唤醒冰火印记',
      x: -11.4,
      z: -1.6,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        duelInspectCount++;
        duelActiveTimer = 9.0;
        duelFxGroup.visible = true;
        for (let i = 0; i < duelPartCount; i++) resetDuelParticle(i);
        playSfx('magic');
        playSfx('fire');
        triggerAtmospherePulse({ color: 0xf97316, intensity: 6.5, x: -11.4, y: 3.0, z: -2.0 });

        const lines = [
          '【夏洛特的冰火赌约书】火漆印记骤然共鸣，寒冰六芒环与赤焰魔环在半空交锋迸溅！「赌注：一个月食堂焦糖布丁——维斯特利亚，不许放水！」',
          '赌约书角落留着夏洛特工整却略显急躁的附注：「上次演武场不算！这次我练成了三重赤焰连环，一定要让你记住本小姐的名字！」',
          '公告栏侧角还贴着艾诺导师的清瘦批注：「演武场切磋请注意结界耐久度。另：赌注布丁可分导师一份。」',
        ];
        notify(lines[(duelInspectCount - 1) % lines.length], 4600);
      },
    },
    {
      id: 'cloister_organ_rhythm',
      label: '奏响「光影柱廊风琴步调」',
      prompt: '按 [E] 启动/切换光影柱廊风琴共鸣乐章',
      x: 3.8,
      z: 0.9,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        organMode = !organMode;
        if (organMode) {
          organWaveTimer = 0;
          organWaveStep = 0;
          playSfx('organ');
          playSfx('chime');
          triggerAtmospherePulse({ color: 0x38bdf8, intensity: 5.5, x: 3.8, y: 3.4, z: 0.9 });
          notify('【光影柱廊风琴 · 开启】八盏魔导壁灯依次跃亮如水晶琴键！此刻沿回廊漫步经过每根石柱，脚步都将奏响光影风琴乐音！', 4800);
        } else {
          playSfx('chime');
          notify('【光影柱廊风琴 · 静谧】回廊重归沉静，只余踏过石柱时柔和轻漾的冰蓝微光。', 3600);
        }
      },
    },
    {
      id: 'winter_planter_bloom',
      label: '给冬青霜蓝风铃草浇灌温水',
      prompt: '按 [E] 浇灌温水 · 令窗台霜花绽放',
      x: -5.18,
      z: 1.95,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        waterCount++;
        triggerPlanterBloom();
        playSfx('water');
        playSfx('crystal');
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.4, x: -5.18, y: 1.5, z: 2.6 });
        const lines = [
          '温水倾入覆霜的冬青花箱，细白水汽氤氲升腾——七朵晶莹剔透的冰蓝霜花瞬间舒展绽放，空气里漫开清甜冷香。',
          '霜蓝风铃草的花瓣沾着温润露珠轻轻摇曳，仿佛在回应维斯特利亚家冰系魔力的温柔抚触。',
          '「到了异世界就要悠闲地生活呀……」给窗台花朵浇完温水，连寒冬回廊都变得格外惬意。',
        ];
        notify(lines[(waterCount - 1) % lines.length], 4200);
      },
    },
    {
      id: 'cloister_course_clock',
      label: '仰望回廊古典课程钟',
      prompt: '按 [E] 确认下节冰系课时间',
      x: 12.6,
      z: -1.6,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        clockCheckCount++;
        clockRingTimer = 4.2;
        playSfx('bell');
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.8, x: 12.6, y: 3.05, z: -2.6 });
        const lines = [
          '【铛——】黄铜大钟摆清越回荡，金色钟波层层荡开。距离艾诺导师的冰系小课还有一刻钟——静室仅有八个座位，切勿迟到！',
          '钟面指针稳稳指向下一堂课刻：先去冰系八座静室听艾诺导师讲授冰晶构型，下课后正好去东端食堂抢焦糖布丁。',
        ];
        notify(lines[(clockCheckCount - 1) % lines.length], 4400);
      },
    },
  ];

  // 为所有微交互在地面放置 H.createFloorMarker 呼吸印记，并将浮空大菱形缩小 65% 改为柔和冰蓝微光雪尘！
  interactables.forEach((inter) => {
    const mk = H.createFloorMarker(tracker, { color: 0x7dd3fc, radius: 0.58, isPortal: false });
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
    mk.group.position.set(inter.x, 0, inter.z);
    group.add(mk.group);
    interactMarkers.push(mk);
  });

  // 4.5 原著 NPC 彩蛋：夏洛特（傲娇赤焰宿敌兼好友，守在赌约公告栏旁）
  const npcs = [
    {
      spriteId: 'charlotte',
      name: '夏洛特',
      x: -12.6,
      z: -0.6,
      facing: 1,
      height: 2.38,
      greeting: '哼，维斯特利亚，可别忘了公告栏上的冰火之约——下一次演武场切磋，我的赤焰绝对不会输给你的寒冰！',
    },
  ];

  // 角色双层接地靴影贴片（抬升至 y=0.024..0.026 位于彩玻光斑与阳光斑之上，彻底杜绝 props 近景俯视靴影被洗白！）
  const playerFootShadow = typeof H.createContactShadowDecal === 'function'
    ? H.createContactShadowDecal(tracker, { w: 1.18, d: 0.72, opacity: 0.56, y: 0.024, color: 0x0a142a, shape: 'oval' })
    : null;
  if (playerFootShadow) {
    playerFootShadow.position.set(0.0, 0.024, 0.05);
    playerFootShadow.renderOrder = 3;
    group.add(playerFootShadow);
  }
  const playerBootCoreShadow = typeof H.createContactShadowDecal === 'function'
    ? H.createContactShadowDecal(tracker, { w: 0.64, d: 0.36, opacity: 0.72, y: 0.026, color: 0x050c1d, shape: 'oval' })
    : null;
  if (playerBootCoreShadow) {
    playerBootCoreShadow.position.set(0.0, 0.026, 0.03);
    playerBootCoreShadow.renderOrder = 4;
    group.add(playerBootCoreShadow);
  }
  const npcFootShadow = typeof H.createContactShadowDecal === 'function'
    ? H.createContactShadowDecal(tracker, { w: 1.08, d: 0.64, opacity: 0.52, y: 0.024, color: 0x0a142a, shape: 'oval' })
    : null;
  if (npcFootShadow) {
    npcFootShadow.position.set(-12.6, 0.024, -0.6);
    npcFootShadow.renderOrder = 3;
    group.add(npcFootShadow);
  }

  // 辅助色彩对象与主方向光阴影微调备份（于 dispose 100% 复原，消除白石栏锯齿阴影带！）
  const tmpColShaft = new THREE.Color();
  const tmpColLamp = new THREE.Color();
  const tmpColFill = new THREE.Color();
  const colWhite = new THREE.Color(0xffffff);
  const colDawnShaft = new THREE.Color(0xeef6ff);
  const colDuskShaft = new THREE.Color(0xffad66);
  const colNightShaft = new THREE.Color(0x7dd3fc);
  const colCoolDayFill = new THREE.Color(0xe8f3ff);
  const colWarmEveFill = new THREE.Color(0xffcb78);
  const colAmberLamp = new THREE.Color(0xffc971);
  const colOrganCyan = new THREE.Color(0x38bdf8);

  let shadowBackup = null;
  function tuneSceneShadowBiasOnce() {
    if (shadowBackup || !group.parent || !Array.isArray(group.parent.children)) return;
    const dl = group.parent.children.find((o) => o && o.isDirectionalLight && o.shadow);
    if (!dl) return;
    shadowBackup = { light: dl, bias: dl.shadow.bias, normalBias: dl.shadow.normalBias };
    dl.shadow.bias = -0.00022;
    dl.shadow.normalBias = 0.042;
  }

  // ==========================================================================
  // 实时驱动循环 update(dt, elapsed, env)
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    tuneSceneShadowBiasOnce();
    const clampDt = Math.min(dt || 0.016, 0.06);
    const sunF = env.sunFactor ?? 1.0;
    const duskF = env.duskFactor ?? 0.0;
    const nightF = env.nightFactor ?? 0.0;
    const rain = env.rainIntensity ?? 0.0;
    const fog = env.fogDensity ?? 0.0;
    const wind = env.windStrength ?? 0.25;
    const flash = env.lightningFlash ?? 0.0;
    const playerX = env.playerX;
    const playerZ = env.playerZ;

    // 实时同步希尔维亚双层接地靴影（props 近景俯视依然深沉清晰，彻底不漂浮！）
    if (typeof playerX === 'number' && Number.isFinite(playerX)) {
      const safeZ = typeof playerZ === 'number' && Number.isFinite(playerZ) ? playerZ : 0.05;
      if (playerFootShadow) {
        playerFootShadow.position.x = playerX;
        playerFootShadow.position.z = safeZ;
        if (typeof playerFootShadow.setOpacity === 'function') {
          playerFootShadow.setOpacity(0.46 + sunF * 0.14);
        }
      }
      if (playerBootCoreShadow) {
        playerBootCoreShadow.position.x = playerX;
        playerBootCoreShadow.position.z = safeZ - 0.02;
        if (typeof playerBootCoreShadow.setOpacity === 'function') {
          playerBootCoreShadow.setOpacity(0.62 + sunF * 0.14);
        }
      }
    }

    // 1. 传送门与微交互地面印记呼吸旋转
    for (let i = 0; i < portalMarkers.length; i++) portalMarkers[i].update(elapsed);
    for (let i = 0; i < interactMarkers.length; i++) interactMarkers[i].update(elapsed);

    // 2. 窗外雪松、庭院片叶灌木微风摇曳 & 高处哥特彩窗呼吸联动
    for (let i = 0; i < exteriorTrees.length; i++) exteriorTrees[i].update(elapsed, env);
    for (let i = 0; i < foliageClusters.length; i++) foliageClusters[i].update(elapsed, env);
    for (let i = 0; i < highWindows.length; i++) highWindows[i].update(elapsed, env);
    for (let i = 0; i < chandeliers.length; i++) chandeliers[i].update(elapsed);

    // 3. 8 面圣阿斯拉 GPT 织锦分支挂旗随穿堂微风柔和起伏（H.createHeraldicBannerMesh.sway）
    const bannerWind = 0.34 + wind * 1.15;
    for (let i = 0; i < animFlags.length; i++) {
      const f = animFlags[i];
      if (f.banner && typeof f.banner.sway === 'function') {
        f.banner.sway(elapsed + f.phase, bannerWind);
      }
    }

    // 4. 平行丁达尔阳光光束 + 克制地面斜切光斑（与大教堂蓝紫彩玻光斑和谐共融不洗白）
    const weatherAtten = Math.max(0.28, 1.0 - rain * 0.42 - fog * 0.48);
    if (duskF > 0.35) {
      tmpColShaft.copy(colDawnShaft).lerp(colDuskShaft, Math.min(1, duskF));
    } else if (nightF > 0.35) {
      tmpColShaft.copy(colDawnShaft).lerp(colNightShaft, Math.min(1, nightF));
    } else {
      tmpColShaft.copy(colDawnShaft);
    }
    const shaftOp = (0.08 + sunF * 0.06 + duskF * 0.08 + nightF * 0.045) * weatherAtten + flash * 0.18;
    const patchOp = (0.045 + sunF * 0.055 + duskF * 0.08 + nightF * 0.03) * weatherAtten + flash * 0.11;
    const duskShiftX = duskF * 0.95 - sunF * 0.25;

    for (let i = 0; i < sunShafts.length; i++) {
      const item = sunShafts[i];
      const breathe = 0.92 + 0.08 * Math.sin(elapsed * 0.9 + item.phase);
      item.shaft.setState(tmpColShaft, shaftOp * breathe, elapsed);
      item.shaft.mesh.rotation.z = 0.22 + duskF * 0.18;
      const pm = sunPatchMats[i];
      pm.mat.color.copy(tmpColShaft);
      pm.mat.opacity = patchOp * breathe;
      pm.mesh.position.x = pm.baseX + duskShiftX;
    }

    // 东西端出口柔光膜与 5 扇大门气窗/精雕门牌随昼夜柔和呼吸
    westVeilMat.opacity = (0.14 + sunF * 0.1 + nightF * 0.08 + flash * 0.18) * weatherAtten;
    eastVeilMat.opacity = 0.18 + duskF * 0.12 + nightF * 0.14 + Math.sin(elapsed * 2.2) * 0.025;
    for (let i = 0; i < doorGlowMats.length; i++) {
      const dm = doorGlowMats[i];
      if ('emissiveIntensity' in dm) {
        const isPlaque = dm.alphaTest > 0.01;
        dm.emissiveIntensity = isPlaque
          ? (0.12 + duskF * 0.14 + nightF * 0.26 + Math.sin(elapsed * 1.6 + i) * 0.03)
          : (0.32 + duskF * 0.24 + nightF * 0.42 + Math.sin(elapsed * 1.8 + i) * 0.05);
      } else {
        dm.opacity = 0.62 + Math.sin(elapsed * 2.6 + i) * 0.18;
      }
    }

    // 5. 核心亮点②：光影柱廊风琴步调（连锁华彩波 + 实时监听 env.playerX 脚步共鸣！）
    if (organWaveTimer >= 0) {
      organWaveTimer += clampDt;
      const targetStep = Math.floor(organWaveTimer / 0.15);
      while (organWaveStep <= targetStep && organWaveStep < wallLamps.length) {
        wallLamps[organWaveStep].resonance = 1.0;
        spawnOrganFeathers(wallLamps[organWaveStep].x, 10);
        organTargetLightX = wallLamps[organWaveStep].x;
        organWaveStep++;
      }
      if (organWaveStep >= wallLamps.length) {
        organWaveTimer = -1;
      }
    }

    // 实时监听玩家脚步 X 坐标，踏入任意主石柱区间即唤醒该柱风琴灯与光羽！
    if (typeof playerX === 'number' && Number.isFinite(playerX)) {
      let nearIdx = -1;
      for (let i = 0; i < PILLAR_XS.length; i++) {
        if (Math.abs(playerX - PILLAR_XS[i]) < 1.55) {
          nearIdx = i;
          break;
        }
      }
      if (nearIdx !== -1 && nearIdx !== lastFootPillarIdx) {
        lastFootPillarIdx = nearIdx;
        wallLamps[nearIdx].resonance = 1.0;
        spawnOrganFeathers(PILLAR_XS[nearIdx], organMode ? 10 : 5);
        organTargetLightX = PILLAR_XS[nearIdx];
        if (organMode && elapsed - lastChimeTime > 0.42 && typeof ctx.playSfx === 'function') {
          lastChimeTime = elapsed;
          ctx.playSfx('chime');
        }
      } else if (nearIdx === -1) {
        lastFootPillarIdx = -1;
      }
    }

    // 8 盏魔导水银壁灯昼夜冷暖对比 + 风琴共鸣色彩渐变
    const baseLampLv = 0.34 + duskF * 0.72 + nightF * 1.12 + fog * 0.35;
    let maxRes = 0;
    for (let i = 0; i < wallLamps.length; i++) {
      const wl = wallLamps[i];
      if (wl.resonance > 0) {
        wl.resonance = Math.max(0, wl.resonance - clampDt * (organMode ? 0.52 : 0.78));
      }
      if (wl.resonance > maxRes) maxRes = wl.resonance;

      const flicker = 0.94 + 0.06 * Math.sin(elapsed * 6.4 + i * 1.9);
      tmpColLamp.copy(colAmberLamp).lerp(colOrganCyan, wl.resonance * 0.85);
      wl.glassMat.emissive.copy(tmpColLamp);
      wl.glassMat.emissiveIntensity = (baseLampLv * 1.85 + wl.resonance * 2.4) * flicker;
      wl.coreMat.color.copy(tmpColLamp).lerp(colWhite, 0.45);
      wl.core.rotation.y = elapsed * (1.2 + wl.resonance * 4.5) + i;

      wl.haloMat.color.copy(tmpColLamp);
      wl.haloMat.opacity = Math.min(0.95, (baseLampLv * 0.46 + wl.resonance * 0.52) * flicker);
      const hScale = 1.95 + wl.resonance * 1.45;
      wl.halo.scale.set(hScale, hScale, 1);

      // 柱脚风琴共鸣音符环缩放与光韵（常态几乎隐形零地面灰斑，仅共鸣时闪耀）
      const or = organRings[i];
      const idleRingOp = organMode ? (0.14 + 0.06 * Math.sin(elapsed * 2.5 + i * 0.7)) : 0.012;
      or.ringMat.opacity = Math.min(0.92, idleRingOp + wl.resonance * 0.78);
      or.ring.scale.setScalar(1.0 + wl.resonance * 0.65);
      or.ring.rotation.z = elapsed * (0.4 + wl.resonance * 1.8) + i;
      or.starMat.opacity = Math.min(0.95, idleRingOp * 0.65 + wl.resonance * 0.82);
      or.star.rotation.z = -elapsed * (0.9 + wl.resonance * 2.5);
      or.star.scale.setScalar(1.0 + wl.resonance * 0.55);
    }

    // 共鸣台水晶动画与追随共振点光更新
    organCrystal.position.y = 1.58 + Math.sin(elapsed * (organMode ? 4.2 : 2.1)) * 0.09;
    organCrystal.rotation.y = elapsed * (organMode ? 2.6 : 0.9);
    organOrbitRing.rotation.x = Math.PI * 0.35 + Math.sin(elapsed * 1.4) * 0.25;
    organOrbitRing.rotation.y = -elapsed * (organMode ? 2.2 : 0.7);
    organCrystalMat.emissiveIntensity = organMode ? (1.45 + 0.35 * Math.sin(elapsed * 5)) : 0.65;
    organHaloMat.opacity = organMode ? 0.82 : 0.42;

    organPulseLight.position.x += (organTargetLightX - organPulseLight.position.x) * Math.min(1, clampDt * 7.0);
    organPulseLight.intensity = (organMode ? 1.4 : 0.25) + maxRes * 4.2;

    // 更新风琴光羽上升粒子池
    let anyFeather = false;
    for (let i = 0; i < featherCount; i++) {
      const fd = featherData[i];
      if (!fd.active) continue;
      anyFeather = true;
      fd.life += clampDt;
      if (fd.life >= fd.maxLife) {
        fd.active = false;
        featherPos[i * 3 + 1] = -20;
      } else {
        fd.x += (fd.vx + Math.sin(elapsed * 5 + i) * 0.32) * clampDt;
        fd.y += fd.vy * clampDt;
        fd.z += fd.vz * clampDt;
        featherPos[i * 3] = fd.x;
        featherPos[i * 3 + 1] = fd.y;
        featherPos[i * 3 + 2] = fd.z;
      }
    }
    if (anyFeather) featherGeo.attributes.position.needsUpdate = true;

    // 6. 分层全局点光昼夜动态调光（清晨走清透冷蓝补光消脏褐影，黄昏夜晚自然切回暖琥珀；压低中门牌上方过曝！）
    const eveMix = Math.min(1, duskF * 0.9 + nightF * 0.95);
    tmpColFill.copy(colCoolDayFill).lerp(colWarmEveFill, eveMix);
    westWarmLight.color.copy(tmpColFill);
    eastWarmLight.color.copy(tmpColFill);
    const sideInt = 1.05 + duskF * 1.35 + nightF * 1.75;
    westWarmLight.intensity = sideInt;
    eastWarmLight.intensity = sideInt;
    centerSkyLight.color.setHex(duskF > 0.4 ? 0xffd29d : nightF > 0.4 ? 0x93c5fd : 0xe4f1ff);
    centerSkyLight.intensity = 0.85 + sunF * 0.40 + flash * 2.0;
    cafeteriaWarmLight.intensity = 2.2 + duskF * 0.85 + nightF * 1.15 + Math.sin(elapsed * 4.1) * 0.2;

    // 7. 核心亮点①动画：夏洛特赌约公告栏 · 冰火对决双色魔纹阵与粒子流
    if (duelActiveTimer > 0) {
      duelActiveTimer = Math.max(0, duelActiveTimer - clampDt);
      const fadeIn = Math.min(1, (9.0 - duelActiveTimer) * 3.5);
      const fadeOut = Math.min(1, duelActiveTimer * 0.9);
      const envAlpha = fadeIn * fadeOut;

      duelFxGroup.visible = envAlpha > 0.01;
      const scalePop = 0.25 + 0.75 * envAlpha;
      iceRingGroup.scale.setScalar(scalePop);
      fireRingGroup.scale.setScalar(scalePop);

      // 左右双环在中心来回冲击博弈并高速反向旋转
      const clashOsc = Math.sin(elapsed * 6.5) * 0.14;
      iceRingGroup.position.x = -0.66 + clashOsc;
      fireRingGroup.position.x = 0.66 - clashOsc;
      iceOuterRing.rotation.z = elapsed * 2.6;
      iceHex1.rotation.z = -elapsed * 3.4;
      iceHex2.rotation.z = Math.PI - elapsed * 3.4;
      iceCoreCrystal.rotation.y = elapsed * 4.2;

      fireOuterRing.rotation.z = -elapsed * 2.8;
      fireOct1.rotation.z = elapsed * 3.8;
      fireOct2.rotation.z = Math.PI * 0.25 + elapsed * 3.8;
      fireCoreSun.rotation.y = -elapsed * 4.5;

      iceRingMat.opacity = 0.92 * envAlpha;
      fireRingMat.opacity = 0.92 * envAlpha;
      clashHaloMat.opacity = (0.55 + 0.35 * Math.sin(elapsed * 14)) * envAlpha;
      const cs = 1.9 + Math.sin(elapsed * 11) * 0.45;
      clashHalo.scale.set(cs, cs, 1);

      // 公告栏交互灯在冰蓝与赤焰间剧烈闪烁
      duelLight.color.setHex(Math.sin(elapsed * 12) > 0 ? 0xf97316 : 0x38bdf8);
      duelLight.intensity = 4.6 * envAlpha;

      // 更新冰晶与火星对撞迸溅粒子流
      for (let i = 0; i < duelPartCount; i++) {
        const v = duelPartVel[i];
        v.life += clampDt;
        if (v.life >= v.maxLife) {
          resetDuelParticle(i);
        } else {
          const px = duelPartPos[i * 3] + v.vx * clampDt;
          // 越过中线碰撞区时爆发横向散射
          if (Math.abs(px) < 0.18) {
            v.vy += (Math.sin(elapsed * 17 + i) * 3.2) * clampDt;
          }
          duelPartPos[i * 3] = px;
          duelPartPos[i * 3 + 1] += v.vy * clampDt;
          duelPartPos[i * 3 + 2] += v.vz * clampDt;
        }
      }
      duelPartMat.opacity = 0.95 * envAlpha;
      duelPartGeo.attributes.position.needsUpdate = true;
      duelPartGeo.attributes.color.needsUpdate = true;
    } else {
      duelFxGroup.visible = false;
      duelLight.color.setHex(0xffd28a);
      duelLight.intensity = 0.25 + nightF * 0.45;
    }

    // 8. 微交互③动画：窗台冬青盆栽 · 冰蓝霜花绽放与水汽星尘
    if (bloomHoldTimer > 0) {
      bloomHoldTimer = Math.max(0, bloomHoldTimer - clampDt);
      bloomProgress = Math.min(1, bloomProgress + clampDt * 2.2);
    } else {
      bloomProgress = Math.max(0, bloomProgress - clampDt * 0.35);
    }
    const bloomScale = 0.14 + bloomProgress * 1.05;
    for (let i = 0; i < frostBlooms.length; i++) {
      const fb = frostBlooms[i];
      const wave = 1.0 + Math.sin(elapsed * 3.1 + fb.phase) * 0.06 * bloomProgress;
      fb.group.scale.setScalar(bloomScale * wave);
      fb.group.rotation.y = elapsed * (0.35 + bloomProgress * 0.9) + fb.phase;
      fb.group.position.y = fb.baseY + bloomProgress * 0.12;
    }
    petalMat.emissiveIntensity = 0.35 + bloomProgress * 0.85;

    let anySteam = false;
    for (let i = 0; i < steamCount; i++) {
      const sm = steamMeta[i];
      if (sm.life < sm.maxLife) {
        anySteam = true;
        sm.life += clampDt;
        sm.x += (sm.vx + Math.sin(elapsed * 3 + i) * 0.15) * clampDt;
        sm.y += sm.vy * clampDt;
        sm.z += sm.vz * clampDt;
        steamPos[i * 3] = sm.x;
        steamPos[i * 3 + 1] = sm.y;
        steamPos[i * 3 + 2] = sm.z;
      } else if (steamPos[i * 3 + 1] > -10) {
        anySteam = true;
        steamPos[i * 3 + 1] = -15;
      }
    }
    if (anySteam) steamGeo.attributes.position.needsUpdate = true;

    // 9. 微交互④动画：回廊古典课程钟指针、钟摆加速与金钟声波扩散
    const clockSpeedBoost = clockRingTimer > 0 ? 2.4 : 1.0;
    const pendAmp = clockRingTimer > 0 ? 0.42 : 0.18;
    pendulumPivot.rotation.z = Math.sin(elapsed * 3.1 * clockSpeedBoost) * pendAmp;
    minHandPivot.rotation.z = -elapsed * 0.08 - (clockRingTimer > 0 ? Math.sin(elapsed * 24) * 0.04 : 0);
    hourHandPivot.rotation.z = -1.65 - elapsed * 0.008;

    if (clockRingTimer > 0) {
      clockRingTimer = Math.max(0, clockRingTimer - clampDt);
      const tPassed = 4.2 - clockRingTimer;
      for (let i = 0; i < bellRings.length; i++) {
        const br = bellRings[i];
        const localT = (tPassed - br.delay) % 1.4;
        if (tPassed >= br.delay && localT >= 0 && localT < 1.25) {
          const prog = localT / 1.25;
          br.mesh.scale.setScalar(1.0 + prog * 2.6);
          br.mat.opacity = (1.0 - prog) * 0.85 * Math.min(1, clockRingTimer);
        } else {
          br.mat.opacity = 0;
        }
      }
    } else {
      for (let i = 0; i < bellRings.length; i++) bellRings[i].mat.opacity = 0;
    }

    // 10. 环境微粒更新：柔和冰蓝微光雪尘 + 窗外中庭细雪
    dustMat.color.copy(tmpColShaft);
    dustMat.opacity = (0.26 + sunF * 0.16 + duskF * 0.18 + nightF * 0.12) * weatherAtten;
    for (let i = 0; i < dustCount; i++) {
      const dm = dustMeta[i];
      dustPos[i * 3] = dm.bx + Math.sin(elapsed * dm.spd + dm.ph) * 0.55;
      dustPos[i * 3 + 1] = dm.by + Math.cos(elapsed * dm.spd * 0.8 + dm.ph) * 0.32;
      dustPos[i * 3 + 2] = dm.bz + Math.sin(elapsed * dm.spd * 0.6 + dm.ph * 1.4) * 0.35;
    }
    dustGeo.attributes.position.needsUpdate = true;

    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] -= (0.28 + wind * 0.85) * clampDt;
      snowPos[i * 3 + 1] -= snowSpeeds[i] * (0.8 + rain * 0.7) * clampDt;
      if (snowPos[i * 3 + 1] < 0) {
        snowPos[i * 3] = (Math.random() - 0.5) * 64;
        snowPos[i * 3 + 1] = 10.5 + Math.random() * 2;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;
  }

  // ==========================================================================
  // 零泄漏资源清理 dispose()
  // ==========================================================================
  function dispose() {
    if (shadowBackup && shadowBackup.light && shadowBackup.light.shadow) {
      try {
        shadowBackup.light.shadow.bias = shadowBackup.bias;
        shadowBackup.light.shadow.normalBias = shadowBackup.normalBias;
      } catch (_) {}
      shadowBackup = null;
    }
    tracker.dispose();
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs,
    update,
    dispose,
  };
}
