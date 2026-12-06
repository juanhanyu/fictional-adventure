(function(global){
'use strict';
/**
 * academy_cloister.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉魔法大学 核心场景 #2：阿斯拉 · 哥特教学回廊（七通枢纽）
 *
 * 严格遵循五阶段只增不减 HD-2D 3D 场景精工工艺：
 * - 【阶段 1：精制】56 单位雪白哥特石拱连廊骨架、三层景深中庭雪景、5 扇风格迥异雕花拱门、2 座东西端廊拱、7 处精准传送门
 * - 【阶段 2：再精细化】复合束柱柱础柱头、交叉肋架拱顶、4 张定制程序化 CanvasTexture、8 面蓝银院旗、8 座冬青霜蓝风铃草花箱、8 盏魔导水银壁灯、长凳书卷与 NPC 夏洛特
 * - 【阶段 3：高质量化】9 道平行斜切丁达尔光束与地面发光阳光斑、昼夜天气实时色温联动、暖琥珀壁灯与冰蓝窗光冷暖对比、光尘与中庭飘雪微粒系统、零泄漏 dispose()
 * - 【阶段 4：创意化】4 处原著微交互 + 2 大独创核心亮点（夏洛特赌约公告栏·冰火对决印记双色魔纹阵对撞；光影柱廊风琴步调·全廊脚步联动+连锁华彩乐章）
 * - 【阶段 5：检查】node --check 零语法错误、全资源 tracker 追踪、贴图克隆隔离、导出契约与坐标防冲突自检
 */

const SCENE_META = {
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

/** 程序化晶莹通透斜棱铅条淡冰蓝玻璃纹理（锐利 #1E2538 哥特菱格铅条，令窗外手绘哥特钟塔与雪庭喷泉通透清晰！） */
function buildLeadedGlassTex(THREE, tracker, { tintHex = 'rgba(186, 230, 253, 0.12)', leadHex = 'rgba(30, 37, 56, 0.58)' } = {}) {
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

  // 锐利清晰的 #1E2538 哥特斜棱铅条网格（Diamond Quarries：step = 48, lineWidth = 1.6）
  ctx.strokeStyle = leadHex;
  ctx.lineWidth = 1.6;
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

/** 贴图 1：走廊细腻微磨石板皇家蓝金几何拼花 PBR 套件（1024×1024 单砖 ±8.5% Anti-Tiling + 深陷石缝 AO + 微磨损倒角 + 高对比颗粒粗糙度与 Sobel 切线法线） */
function buildCloisterFloorTex(THREE, tracker) {
  const S = 1024;
  const diffC = createSafeCanvas(S, S);
  const roughC = createSafeCanvas(S, S);
  const normC = createSafeCanvas(S, S);
  if (!diffC || !roughC || !normC) return { map: null, normalMap: null, roughnessMap: null };
  const ctx = diffC.getContext('2d');
  const rctx = roughC.getContext('2d');
  const nctx = normC.getContext('2d');
  if (!ctx || !rctx || !nctx) return { map: null, normalMap: null, roughnessMap: null };

  const clampVal = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const smooth = (e0, e1, x) => {
    const t = clampVal((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const hash2i = (ix, iy, seed) => {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const makePeriodicNoise = (p, seed) => {
    const stride = p + 1;
    const tbl = new Float32Array(stride * stride);
    for (let y = 0; y < p; y++) {
      const ro = y * stride;
      for (let x = 0; x < p; x++) tbl[ro + x] = hash2i(x, y, seed);
      tbl[ro + p] = tbl[ro];
    }
    const last = p * stride;
    for (let x = 0; x <= p; x++) tbl[last + x] = tbl[x];
    const mask = p - 1;
    return (u, v) => {
      const fx = u * p;
      const fy = v * p;
      const x0 = fx | 0;
      const y0 = fy | 0;
      const tx = fx - x0;
      const ty = fy - y0;
      const sx = tx * tx * tx * (tx * (tx * 6 - 15) + 10);
      const sy = ty * ty * ty * (ty * (ty * 6 - 15) + 10);
      const idx = (y0 & mask) * stride + (x0 & mask);
      const a = tbl[idx] + (tbl[idx + 1] - tbl[idx]) * sx;
      const b = tbl[idx + stride] + (tbl[idx + stride + 1] - tbl[idx + stride]) * sx;
      return a + (b - a) * sy;
    };
  };

  const nMacro = makePeriodicNoise(8, 20261);
  const nMid = makePeriodicNoise(32, 20323);
  const nFine = makePeriodicNoise(128, 20399);

  // 8×8 独立哈希回廊精切石砖（单砖 ±8.5% 明暗偏移 + 冷银/暖象牙石材色相微差，消除塑料均一感）
  const tile = 128;
  const cells = 8;
  const tiles = new Array(cells * cells);
  for (let gy = 0; gy < cells; gy++) {
    for (let gx = 0; gx < cells; gx++) {
      const alt = ((gx + gy) & 1) === 0;
      const hLum = hash2i(gx, gy, 20441);
      const hTemp = hash2i(gx, gy, 20483);
      const hElev = hash2i(gx, gy, 20521);
      const hRough = hash2i(gx, gy, 20563);
      const hTiltX = hash2i(gx, gy, 20611) - 0.5;
      const hTiltY = hash2i(gx, gy, 20641) - 0.5;

      const lumMul = 1.0 + (hLum - 0.5) * 0.17;
      const warm = (hTemp - 0.5) * 14.0;
      tiles[gy * cells + gx] = {
        alt,
        r: clampVal((alt ? 212 : 190) * lumMul + warm * 0.72, 146, 236),
        g: clampVal((alt ? 222 : 204) * lumMul + warm * 0.28, 156, 242),
        b: clampVal((alt ? 236 : 224) * lumMul - warm * 0.52, 170, 248),
        elev: 0.76 + (hElev - 0.5) * 0.065,
        roughBase: (alt ? 0.42 : 0.47) + (hRough - 0.5) * 0.06,
        tiltX: hTiltX * 10.5,
        tiltY: hTiltY * 10.5,
      };
    }
  }

  const diffImg = ctx.createImageData(S, S);
  const roughImg = rctx.createImageData(S, S);
  const dDst = diffImg.data;
  const rDst = roughImg.data;
  const heightField = new Float32Array(S * S);
  const invS = 1 / S;
  const groutHalf = 2.35;
  const bevelW = 6.2;

  for (let y = 0; y < S; y++) {
    const v = y * invS;
    const gy = y >> 7;
    const ly = y & 127;
    const distY = ly < 64 ? ly : 127 - ly;
    const cornerY = ly < 64 ? ly : 128 - ly;
    const dyC = (ly - 63.5) / 64;
    const rowOff = y * S;
    // 中央人行步频区域微磨较温润，外侧柱廊略粗粝
    const footZone = 1.0 - smooth(120, 340, Math.abs(y - 512));

    for (let x = 0; x < S; x++) {
      const u = x * invS;
      const gx = x >> 7;
      const lx = x & 127;
      const td = tiles[gy * cells + gx];

      const mac = nMacro(u, v);
      const mid = nMid(u, v);
      const fin = nFine(u, v);
      const spk = hash2i(x, y, 20707);

      const distX = lx < 64 ? lx : 127 - lx;
      const cornerX = lx < 64 ? lx : 128 - lx;
      const dxC = (lx - 63.5) / 64;
      const rawEdge = distX < distY ? distX : distY;
      const chip = (mid > 0.75 && fin < 0.27) ? (mid - 0.75) * 5.0 : 0.0;
      const edgeWobble = (mid - 0.5) * 1.65 + (fin - 0.5) * 0.95 - chip;
      const dEdge = rawEdge - groutHalf + edgeWobble;
      const slabMask = smooth(-0.75, 0.75, dEdge);

      // 深陷石缝灰浆（极哑光 0.92~0.98 + 深缝 AO）
      const gDepth = smooth(-groutHalf, 0.2, dEdge);
      const gShade = 0.72 + gDepth * 0.22;
      const gGrit = (fin - 0.5) * 20.0 + (spk - 0.5) * 15.0;
      const mr = clampVal(84 * gShade + gGrit, 42, 128);
      const mg = clampVal(98 * gShade + gGrit, 50, 142);
      const mb = clampVal(122 * gShade + gGrit, 64, 166);
      const mH = 0.07 + gDepth * 0.10 + (fin - 0.5) * 0.045;
      const mRough = clampVal(0.95 + (fin - 0.5) * 0.04 + (spk - 0.5) * 0.025, 0.92, 0.98);

      // 主体精切石板：微磨损倒角 + 深缝接触 AO + 细密矿物颗粒
      const bevelT = smooth(0.0, bevelW, dEdge);
      const seamAO = 0.75 + 0.25 * smooth(0.0, 9.5, dEdge);
      const rimGlow = Math.sin(bevelT * Math.PI) * 7.5 * (0.6 + 0.4 * fin);
      const pit = spk < 0.08 ? -1.0 : (spk > 0.945 ? 0.55 : 0.0);
      const grainCol = (mac - 0.5) * 14.0 + (mid - 0.5) * 11.0 + (fin - 0.5) * 13.0 + pit * 15.0;
      const tiltCol = dxC * td.tiltX + dyC * td.tiltY;

      const sr = (td.r + grainCol + tiltCol + rimGlow) * seamAO;
      const sg = (td.g + grainCol + tiltCol + rimGlow) * seamAO;
      const sb = (td.b + grainCol * 0.92 + tiltCol + rimGlow) * seamAO;
      const sH = td.elev - (1.0 - bevelT) * 0.32 + (mid - 0.5) * 0.06 + (fin - 0.5) * 0.042 + pit * 0.09;
      const sRough = clampVal(
        td.roughBase
        - footZone * 0.035
        + (1.0 - bevelT) * 0.06
        + (mid - 0.5) * 0.045
        + (fin - 0.5) * 0.05
        + (pit < 0 ? 0.05 : (pit > 0 ? -0.025 : 0)),
        0.36,
        0.52
      );

      let fr = mr + (sr - mr) * slabMask;
      let fg = mg + (sg - mg) * slabMask;
      let fb = mb + (sb - mb) * slabMask;
      let fH = mH + (sH - mH) * slabMask;
      let fRough = mRough + (sRough - mRough) * slabMask;

      // 砖格交汇处皇家蓝+冰青嵌石菱格（带真实刻槽法线与无缝周期跨界）
      const cManh = cornerX + cornerY;
      if (cManh < 13.5) {
        if (cManh > 10.8) {
          const st = 1.0 - smooth(0.4, 1.6, Math.abs(cManh - 12.1));
          fr *= (1.0 - 0.34 * st);
          fg *= (1.0 - 0.34 * st);
          fb *= (1.0 - 0.30 * st);
          fH = fH * (1.0 - st) + 0.14 * st;
          fRough = fRough * (1.0 - st) + 0.94 * st;
        } else {
          const isIceCore = cManh < 5.2;
          const mMod = (fin - 0.5) * 14.0 + (mid - 0.5) * 9.0;
          fr = (isIceCore ? 122 : 28) + mMod * 0.7;
          fg = (isIceCore ? 178 : 58) + mMod * 0.7;
          fb = (isIceCore ? 230 : 116) + mMod * 0.7;
          fH = (isIceCore ? 0.78 : 0.72) + (fin - 0.5) * 0.03;
          fRough = clampVal((isIceCore ? 0.60 : 0.64) + (fin - 0.5) * 0.08, 0.56, 0.80);
        }
      }

      // 走廊上下皇家蓝金嵌石滚边带（严格保留 y=70..138 与 y=886..954，确保与 near 层对齐）
      const inBandTop = y >= 70 && y < 138;
      const inBandBot = y >= 886 && y < 954;
      if (inBandTop || inBandBot) {
        const by = inBandTop ? (y - 70) : (y - 886);
        const bH = 68;
        const bEdgeY = Math.min(by, bH - 1 - by);
        const bxCell = x >> 6;
        const bLx = x & 63;
        const bDistX = Math.min(bLx, 63 - bLx);
        const bHash = hash2i(bxCell, inBandTop ? 1 : 2, 20809);
        const bMul = 0.91 + bHash * 0.18;
        const bGrit = (mid - 0.5) * 12.0 + (fin - 0.5) * 13.0 + pit * 11.0;

        if (bEdgeY < 2.2 || bDistX < 1.5) {
          // 嵌石滚边带深槽灰浆砖缝
          fr = clampVal(48 + (fin - 0.5) * 16, 26, 78);
          fg = clampVal(60 + (fin - 0.5) * 16, 34, 92);
          fb = clampVal(84 + (fin - 0.5) * 18, 48, 118);
          fH = 0.11 + (fin - 0.5) * 0.04;
          fRough = clampVal(0.95 + (fin - 0.5) * 0.03, 0.92, 0.98);
        } else if ((by >= 5 && by < 9) || (by >= bH - 9 && by < bH - 5)) {
          // 内外香槟金双细嵌条
          const gShift = (fin - 0.5) * 18.0 + (mid - 0.5) * 10.0;
          fr = clampVal(204 + gShift, 162, 232);
          fg = clampVal(168 + gShift * 0.85, 130, 198);
          fb = clampVal(88 + gShift * 0.55, 58, 122);
          fH = 0.74 + (fin - 0.5) * 0.03;
          fRough = clampVal(0.40 + (fin - 0.5) * 0.06, 0.34, 0.48);
        } else {
          const isInner = by >= 10 && by < bH - 10;
          const bAO = 0.80 + 0.20 * smooth(1.5, 6.0, Math.min(bEdgeY, bDistX));
          fr = clampVal(((isInner ? 37 : 24) * bMul + bGrit * 0.75) * bAO, 14, 78);
          fg = clampVal(((isInner ? 74 : 48) * bMul + bGrit * 0.80) * bAO, 28, 116);
          fb = clampVal(((isInner ? 144 : 98) * bMul + bGrit * 0.90) * bAO, 54, 186);
          fH = (isInner ? 0.73 : 0.76) + (mid - 0.5) * 0.045 + (fin - 0.5) * 0.035 + pit * 0.06;
          fRough = clampVal(
            (isInner ? 0.64 : 0.68) + (mid - 0.5) * 0.08 + (fin - 0.5) * 0.09 + (pit < 0 ? 0.11 : 0),
            0.56,
            0.84
          );

          // 嵌花冰蓝+淡金菱格连纹（x = 32, 96, ...）
          const dxD = Math.abs(bLx - 31.5) / 20.0;
          const dyD = Math.abs(by - bH * 0.5) / 16.0;
          const dDia = dxD + dyD;
          if (dDia < 1.12) {
            if (dDia > 0.86) {
              fr = clampVal(216 + (fin - 0.5) * 16, 174, 240);
              fg = clampVal(186 + (fin - 0.5) * 14, 146, 212);
              fb = clampVal(112 + (fin - 0.5) * 12, 78, 142);
              fH = 0.70;
              fRough = 0.41;
            } else {
              const cRad = Math.hypot(bLx - 31.5, by - bH * 0.5);
              if (cRad < 4.5) {
                fr = 216 + (fin - 0.5) * 12;
                fg = 232 + (fin - 0.5) * 12;
                fb = 248;
                fH = 0.80;
                fRough = 0.58;
              } else {
                fr = fr * 0.64 + (135 + bGrit * 0.5) * 0.36;
                fg = fg * 0.64 + (192 + bGrit * 0.5) * 0.36;
                fb = fb * 0.64 + (242 + bGrit * 0.5) * 0.36;
                fH = 0.71 + (fin - 0.5) * 0.03;
                fRough = clampVal(0.62 + (fin - 0.5) * 0.07, 0.55, 0.78);
              }
            }
          }
        }
      }

      // 中央主步行道嵌石星阵带（严格保留 y=412..612，与 near 层压边条及八角嵌花精准吻合）
      if (y >= 412 && y < 612) {
        const wy = y - 412; // 0..199
        const wEdge = Math.min(wy, 199 - wy);
        const wGrit = (mid - 0.5) * 11.0 + (fin - 0.5) * 12.0 + pit * 11.0;

        if (wEdge < 2.0) {
          // 步行道外缘深缝槽
          fr = 54 + (fin - 0.5) * 16;
          fg = 66 + (fin - 0.5) * 16;
          fb = 90 + (fin - 0.5) * 18;
          fH = 0.10 + (fin - 0.5) * 0.04;
          fRough = 0.95;
        } else if (wy < 10 || wy >= 190) {
          // 皇家蓝外压边石条（按 128px 分块带石缝）
          const curbSeam = distX < 1.8;
          if (curbSeam) {
            fr = 46; fg = 58; fb = 82;
            fH = 0.12; fRough = 0.95;
          } else {
            const cHash = 0.91 + hash2i(gx, wy < 10 ? 11 : 12, 20903) * 0.18;
            fr = clampVal(28 * cHash + wGrit * 0.6, 16, 62);
            fg = clampVal(62 * cHash + wGrit * 0.7, 36, 98);
            fb = clampVal(122 * cHash + wGrit * 0.8, 74, 162);
            fH = 0.75 + (fin - 0.5) * 0.03;
            fRough = clampVal(0.64 + (fin - 0.5) * 0.08, 0.56, 0.80);
          }
        } else if ((wy >= 14 && wy < 18) || (wy >= 182 && wy < 186)) {
          // 步行道香槟金内嵌线
          fr = clampVal(204 + (fin - 0.5) * 16, 166, 232);
          fg = clampVal(166 + (fin - 0.5) * 14, 130, 196);
          fb = clampVal(88 + (fin - 0.5) * 12, 58, 120);
          fH = 0.73;
          fRough = 0.39;
        } else {
          // 步行道微磨大理石基底（保留砖缝与单砖色差，略加亮温润衬托星阵）
          fr = fr * 0.74 + (206 + wGrit * 0.6) * 0.26;
          fg = fg * 0.74 + (218 + wGrit * 0.6) * 0.26;
          fb = fb * 0.74 + (235 + wGrit * 0.6) * 0.26;

          // 每 256px 一枚冰蓝八角几何嵌花与交叉四芒星（x = 128, 384, 640, 896）
          const mx = (x & 255) - 128;
          const my = y - 512;
          const mDist = Math.abs(mx) + Math.abs(my);
          if (mDist < 70.5) {
            if (mDist > 66.2) {
              // 嵌花外接石缝凹槽 + 香槟金镶边
              const isSeam = mDist > 68.8;
              if (isSeam) {
                fr *= 0.66; fg *= 0.68; fb *= 0.72;
                fH = 0.14; fRough = 0.94;
              } else {
                fr = clampVal(212 + (fin - 0.5) * 16, 174, 236);
                fg = clampVal(178 + (fin - 0.5) * 14, 142, 206);
                fb = clampVal(96 + (fin - 0.5) * 12, 68, 126);
                fH = 0.72; fRough = 0.40;
              }
            } else {
              const starR = Math.hypot(mx, my);
              // 四芒星内域判别：|x|/46 + |y|/14 < 1 或 |y|/46 + |x|/14 < 1（星尖46、腰宽14）
              const ax = Math.abs(mx);
              const ay = Math.abs(my);
              const inStar = (ax * 0.304 + ay < 14.2 && ax < 46) || (ay * 0.304 + ax < 14.2 && ay < 46);
              if (starR < 11.2) {
                // 中心香槟金菱晶圆嵌座
                const dome = Math.sqrt(Math.max(0, 1.0 - (starR / 11.2) * (starR / 11.2)));
                fr = clampVal(218 + dome * 20 + (fin - 0.5) * 12, 180, 244);
                fg = clampVal(192 + dome * 18 + (fin - 0.5) * 12, 152, 218);
                fb = clampVal(124 + dome * 14 + (fin - 0.5) * 10, 92, 152);
                fH = 0.78 + dome * 0.08;
                fRough = 0.38;
              } else if (inStar) {
                // 冰青石材四芒星嵌花（保留微石粒）
                fr = clampVal(138 + wGrit * 0.75, 102, 182);
                fg = clampVal(192 + wGrit * 0.80, 154, 228);
                fb = clampVal(238 + wGrit * 0.65, 198, 250);
                fH = 0.75 + (fin - 0.5) * 0.03;
                fRough = clampVal(0.60 + (fin - 0.5) * 0.08, 0.54, 0.76);
              } else {
                // 皇家蓝嵌石底盘（按 128px 保留细石拼缝 + 石材肌理）
                const sMul = 0.92 + hash2i(x >> 8, 7, 20981) * 0.16;
                fr = clampVal(45 * sMul + wGrit * 0.75, 24, 82);
                fg = clampVal(88 * sMul + wGrit * 0.80, 56, 128);
                fb = clampVal(158 * sMul + wGrit * 0.85, 112, 198);
                fH = 0.72 + (mid - 0.5) * 0.04 + (fin - 0.5) * 0.035;
                fRough = clampVal(0.63 + (mid - 0.5) * 0.08 + (fin - 0.5) * 0.08, 0.56, 0.80);
              }
            }
          }
        }
      }

      const idx = rowOff + x;
      const p = idx << 2;
      dDst[p] = clampVal(fr, 0, 255) | 0;
      dDst[p + 1] = clampVal(fg, 0, 255) | 0;
      dDst[p + 2] = clampVal(fb, 0, 255) | 0;
      dDst[p + 3] = 255;

      const rb = clampVal(Math.round(fRough * 255), 0, 255);
      rDst[p] = rb;
      rDst[p + 1] = rb;
      rDst[p + 2] = rb;
      rDst[p + 3] = 255;

      heightField[idx] = clampVal(fH, 0.0, 1.0);
    }
  }

  ctx.putImageData(diffImg, 0, 0);
  rctx.putImageData(roughImg, 0, 0);

  // 天然细腻大理石冰蓝灰脉纹（叠加在主石板区，不抹糊深陷石缝）
  const rng = makeRng(2026041);
  for (let gy = 0; gy < cells; gy++) {
    for (let gx = 0; gx < cells; gx++) {
      const bx = gx * tile;
      const by = gy * tile;
      if (by + tile <= 140 || by >= 884) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(bx + 4, by + 4, tile - 8, tile - 8);
      ctx.clip();
      for (let v = 0; v < 2; v++) {
        ctx.strokeStyle = `rgba(92, 118, 156, ${0.07 + rng() * 0.08})`;
        ctx.lineWidth = 1.0 + rng() * 1.6;
        ctx.beginPath();
        let vx = bx + rng() * tile;
        let vy = by + rng() * tile;
        ctx.moveTo(vx, vy);
        for (let s = 0; s < 4; s++) {
          vx += (rng() - 0.5) * 48;
          vy += (rng() - 0.5) * 44;
          ctx.lineTo(vx, vy);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 直接从连续 Float32Array 高度场构建 OpenGL 切线空间 Sobel 法线贴图（100% 像素对齐）
  const normImg = nctx.createImageData(S, S);
  const nDst = normImg.data;
  const nScale = 2.8 * 0.25;
  for (let y = 0; y < S; y++) {
    const ym = y === 0 ? S - 1 : y - 1;
    const yp = y === S - 1 ? 0 : y + 1;
    const rM = ym * S;
    const rC = y * S;
    const rP = yp * S;
    for (let x = 0; x < S; x++) {
      const xm = x === 0 ? S - 1 : x - 1;
      const xp = x === S - 1 ? 0 : x + 1;
      const gx = (heightField[rM + xp] + 2 * heightField[rC + xp] + heightField[rP + xp])
        - (heightField[rM + xm] + 2 * heightField[rC + xm] + heightField[rP + xm]);
      const gy = (heightField[rP + xm] + 2 * heightField[rP + x] + heightField[rP + xp])
        - (heightField[rM + xm] + 2 * heightField[rM + x] + heightField[rM + xp]);
      let nx = -gx * nScale;
      let ny = gy * nScale;
      let nz = 1.0;
      const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;
      const p = (rC + x) << 2;
      nDst[p] = clampVal((nx * 127.5 + 127.5 + 0.5) | 0, 0, 255);
      nDst[p + 1] = clampVal((ny * 127.5 + 127.5 + 0.5) | 0, 0, 255);
      nDst[p + 2] = clampVal((nz * 127.5 + 127.5 + 0.5) | 0, 0, 255);
      nDst[p + 3] = 255;
    }
  }
  nctx.putImageData(normImg, 0, 0);

  const map = canvasToTrackedTex(THREE, tracker, diffC, { repeat: true, rx: 11, ry: 1 });

  const normalMap = new THREE.CanvasTexture(normC);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(11, 1);
  normalMap.anisotropy = 4;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(11, 1);
  roughnessMap.anisotropy = 4;
  roughnessMap.needsUpdate = true;

  const trackedNorm = tracker.tex(normalMap);
  const trackedRough = tracker.tex(roughnessMap);
  if (map) {
    map.userData = Object.assign(map.userData || {}, {
      normalMap: trackedNorm,
      roughnessMap: trackedRough,
    });
  }

  return { map, normalMap: trackedNorm, roughnessMap: trackedRough };
}

/** 贴图 3：「夏洛特赌约公告栏」木框布告板（512×384，提瓦特/枫丹风花体羊皮卷、冰火双徽与鲜红火漆印） */
function buildBulletinBoardTex(THREE, tracker, H) {
  const c = createSafeCanvas(512, 384);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const rng = makeRng(88421);
  const hasFS = Boolean(H && typeof H.drawFantasyScript === 'function');
  const hasFGB = Boolean(H && typeof H.drawFantasyGlyphBlock === 'function');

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

  // 顶部皇家蓝鎏金提瓦特花体横带（零汉字/拉丁字）
  ctx.fillStyle = '#1e3a6e';
  ctx.fillRect(156, 22, 200, 28);
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(156, 22, 200, 28);
  if (hasFS) {
    H.drawFantasyScript(ctx, 256, 36, 174, {
      size: 13.5, color: '#fef3c7', accentColor: '#e5c16b', align: 'center', seed: 3001, density: 0.78, withFlourish: true,
    });
  }

  // 左右四张彩色提瓦特花体羊皮便签
  const drawNote = (x, y, w, h, rot, bgHex, headerHex, lineCount, seed) => {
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
    ctx.fillRect(-w * 0.5, -h * 0.5, w, 18);
    if (hasFS) {
      H.drawFantasyScript(ctx, 0, -h * 0.5 + 9, w - 18, {
        size: 8.5, color: '#ffffff', accentColor: '#fef08a', align: 'center', seed: seed * 31, density: 0.72,
      });
    }
    if (hasFGB) {
      H.drawFantasyGlyphBlock(ctx, -w * 0.5 + 9, -h * 0.5 + 26, w - 18, h - 34, {
        size: 8.5, lineHeight: 15, lines: lineCount, color: 'rgba(59, 44, 32, 0.78)', seed: seed * 47, withHeader: false, withDivider: false,
      });
    }
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(0, -h * 0.5 + 5, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawNote(28, 66, 128, 134, -0.05, '#f6ebd2', '#1d4ed8', 6, 3);
  drawNote(34, 218, 122, 124, 0.04, '#eef6ff', '#0284c7', 5, 7);
  drawNote(358, 64, 126, 142, 0.045, '#f3ecff', '#4f46e5', 6, 11);
  drawNote(354, 224, 130, 118, -0.035, '#fff4e0', '#b45309', 4, 13);

  // 正中央视觉焦点：提瓦特花体《冰火切磋赌约书》大羊皮纸 + 冰晶/赤焰双徽 + 鲜红火漆蜡印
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

  ctx.strokeStyle = '#9a3412';
  ctx.lineWidth = 3;
  ctx.strokeRect(-81, -121, 162, 238);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-76, -116, 152, 228);

  // 赌约顶部提瓦特暗红花体标题
  if (hasFS) {
    H.drawFantasyScript(ctx, 0, -92, 138, {
      size: 13.5, color: '#7f1d1d', accentColor: '#d97706', align: 'center', seed: 3061, density: 0.78, withFlourish: true,
    });
  }

  // 左右冰晶/赤焰几何对决双徽
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(-44, -46, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.0;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(-44, -46);
    ctx.lineTo(-44 + Math.cos(a) * 13, -46 + Math.sin(a) * 13);
    ctx.stroke();
  }

  ctx.strokeStyle = '#ea580c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(44, -46, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const r = i % 2 === 0 ? 13 : 5.5;
    const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(44 + Math.cos(a) * r, -46 + Math.sin(a) * r);
    else ctx.lineTo(44 + Math.cos(a) * r, -46 + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();

  // 中央交叉双剑纹饰
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-12, -56);
  ctx.lineTo(12, -36);
  ctx.moveTo(12, -56);
  ctx.lineTo(-12, -36);
  ctx.stroke();

  // 赌约正文提瓦特花体条款
  if (hasFGB) {
    H.drawFantasyGlyphBlock(ctx, -64, -14, 128, 78, {
      size: 10, lineHeight: 18, lines: 4, color: 'rgba(63, 39, 24, 0.85)', accentColor: '#9a3412', align: 'center', seed: 3088, withHeader: false, withDivider: false,
    });
  }

  // 鲜红火漆印章（立体高光 + 缎带 + 金色四角星徽）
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
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 9 : 3.5;
    const a = (i / 8) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, 88 + Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, 88 + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(-62, -118, 5, 0, Math.PI * 2);
  ctx.arc(62, -118, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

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

// 全廊已彻底移除门牌/房号牌，保留全部哥特尖拱门、彩绘玻璃与学院挂旗

/* ============================================================================
 * 主场景构建函数 buildScene(THREE, ctx)
 * ============================================================================ */
function buildScene(THREE, ctx) {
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
  const floorSuite = buildCloisterFloorTex(THREE, tracker) || {};
  const floorTex = floorSuite.map || null;
  const bulletinTex = buildBulletinBoardTex(THREE, tracker, H);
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

  // 1.2 长廊细腻微磨石板拼花地面（58 × 9.2，1024px 像素级对齐砖缝法线与高对比颗粒粗糙度，适度控曝衬托蓝紫彩玻地斑）
  const floorFallbackPbr = (!floorSuite.normalMap || !floorSuite.roughnessMap)
    ? buildPbrChannels(THREE, tracker, worldTex, 'marble', 11, 1.0, { normalScale: 0.36 })
    : {};
  const floorNormMap = floorSuite.normalMap || floorFallbackPbr.normalMap || null;
  const floorRoughMap = floorSuite.roughnessMap || floorFallbackPbr.roughnessMap || null;
  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2ccd8,
    ...(floorTex ? { map: floorTex } : {}),
    ...(floorNormMap ? { normalMap: floorNormMap, normalScale: new THREE.Vector2(0.68, 0.68) } : {}),
    ...(floorRoughMap ? { roughnessMap: floorRoughMap } : {}),
    roughness: floorRoughMap ? 1.0 : 0.44,
    metalness: 0.04,
    envMapIntensity: 0.44,
  }));

  // 大教堂彩窗专用锐利深铅条材质（#1E2538）
  const leadCameMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2538,
    roughness: 0.56,
    metalness: 0.68,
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

    // 微反光淡冰蓝斜棱铅条玻璃（通透可见窗外柔叶树冠与阿斯拉雪顶钟塔）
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

  // 远景中庭白石回廊剪影墙（far.js 可按尺寸无损替换为阿斯拉钟塔全景与 3D 塔群）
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

  function buildEndPortalArch(xPos, facingDir, { glowColor, glowOpacity }) {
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

    group.add(g);
    return veilMat;
  }

  const westVeilMat = buildEndPortalArch(-28.92, 1, {
    glowColor: 0x7dd3fc,
    glowOpacity: 0.2,
  });
  const eastVeilMat = buildEndPortalArch(28.92, -1, {
    glowColor: 0xfbbf24,
    glowOpacity: 0.24,
  });

  // 1.6 后壁 5 扇重塑哥特学院定制实木/髹漆/冰霜大门（东西端门微调至 ±18.45 宽 2.34m，彻底避让 ±16.25 簇柱墩与壁灯！）
  const doorSpecs = [
    {
      x: -18.45,
      width: 2.34,
      height: 4.18,
      archRise: 1.12,
      doubleLeaf: true,
      woodColor: 0x8a5842,
      moldingColor: 0xa67456,
      recessColor: 0x5c3727,
      woodTex: woodWarmTex,
      accent: 0xfde68a,
      emissive: 0xd97706,
      transomColor: 0xffffff,
      style: 'ceremonial',
    },
    {
      x: -7.5,
      width: 2.12,
      height: 3.74,
      archRise: 1.02,
      doubleLeaf: true,
      woodColor: 0x8d5a3b,
      moldingColor: 0xb07750,
      recessColor: 0x55331f,
      woodTex: woodWarmTex,
      accent: 0xfde68a,
      emissive: 0xd97706,
      transomColor: 0xffffff,
      style: 'dorm',
    },
    {
      x: 0.0,
      width: 2.24,
      height: 3.82,
      archRise: 1.06,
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
      style: 'water',
    },
    {
      x: 7.5,
      width: 2.12,
      height: 3.74,
      archRise: 1.02,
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
      style: 'ice',
    },
    {
      x: 18.45,
      width: 2.34,
      height: 4.18,
      archRise: 1.12,
      doubleLeaf: true,
      woodColor: 0x7e545e,
      moldingColor: 0x9b6e78,
      recessColor: 0x52343d,
      woodTex: woodWarmTex,
      accent: 0xc4b5fd,
      emissive: 0x7c3aed,
      transomColor: 0xffffff,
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
      [-d.width * 0.5 - 0.34, d.width * 0.5 + 0.34].forEach((sx) => {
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

  // 2.3 后壁高处大教堂蓝紫彩绘哥特花窗（蓝青紫宝石自发光 0.72–0.90 + 锐利 #1E2538 铅条格栅，零 #FFFFFF 过曝）
  const highWindowXs = [-13.0, 13.0];
  const highWindows = [];
  const hiCameSaddleGeo = tracker.geo(new THREE.BoxGeometry(1.78, 0.015, 0.012));
  const hiCameVertGeo = tracker.geo(new THREE.BoxGeometry(0.013, 1.48, 0.012));
  highWindowXs.forEach((wx, idx) => {
    const gw = H.createGothicWindow(tracker, {
      width: 1.84,
      height: 1.96,
      theme: 'stained_lancet_cathedral_violet',
      shaft: false,
      frameColor: 0xdbe6f4,
    });
    if (gw.glassMat) {
      gw.glassMat.color.setHex(0xc0d4ff);
      gw.glassMat.emissive.setHex(idx === 0 ? 0x6ea4ff : 0x7c92ff);
      gw.glassMat.emissiveIntensity = 0.80;
      gw.glassMat.envMapIntensity = 0.44;
      gw.glassMat.roughness = 0.20;
      gw.glassMat.metalness = 0.06;
      gw.glassMat.needsUpdate = true;
    }
    [-0.56, -0.08, 0.40].forEach((cy) => {
      const bar = new THREE.Mesh(hiCameSaddleGeo, leadCameMat);
      bar.position.set(0, cy, -0.018);
      gw.group.add(bar);
    });
    [-0.44, 0.44].forEach((cx) => {
      const vBar = new THREE.Mesh(hiCameVertGeo, leadCameMat);
      vBar.position.set(cx, -0.18, -0.018);
      gw.group.add(vBar);
    });
    gw.group.position.set(wx, 6.02, -3.7);
    group.add(gw.group);
    highWindows.push(gw);
  });

  // 2.4 8 面阿斯拉统一校徽分支 GPT 织锦挂旗（按后排簇柱真实前缘 z=-3.136 前移至 z=-2.94，
  //     抱柱双环直扣柱心 z_local=-0.51，背脊与斜撑严密贴靠附柱外缘绝不埋穿细柱！）
  const flagRingGeo = tracker.geo(new THREE.TorusGeometry(0.042, 0.011, 6, 14));
  const bannerTopCollarGeo = tracker.geo(new THREE.TorusGeometry(0.392, 0.024, 10, 28));
  const bannerTopCollarGoldGeo = tracker.geo(new THREE.TorusGeometry(0.402, 0.010, 8, 28));
  const bannerBotCollarGeo = tracker.geo(new THREE.TorusGeometry(0.326, 0.022, 10, 28));
  const bannerSpineGeo = tracker.geo(new THREE.BoxGeometry(0.076, 0.43, 0.044));
  const bannerStemGeo = tracker.geo(new THREE.BoxGeometry(0.056, 0.050, 0.19));
  const bannerHubGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.048, 0.068, 8));
  const bannerBraceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.36, -0.234),
    new THREE.Vector3(0, -0.22, -0.160),
    new THREE.Vector3(0, -0.06, -0.088),
    new THREE.Vector3(0, 0.025, -0.020),
  ]);
  const bannerBraceGeo = tracker.geo(new THREE.TubeGeometry(bannerBraceCurve, 14, 0.017, 8, false));

  const PILLAR_BANNER_PLAN = [
    { key: 'banner_asra_grand',  w: 0.66, h: 1.18, y: 6.00, fringe: true  }, // -22.75 西端礼堂仪典主挂毯（下调 -0.18m 避让柱头！）
    { key: 'banner_asra_combat', w: 0.50, h: 1.16, y: 5.94, fringe: true  }, // -16.25 公告栏/演武预告·双剑风翼
    { key: 'banner_asra_water',  w: 0.50, h: 1.16, y: 5.94, fringe: true  }, //  -9.75 宿舍外翼·水波圣杯
    { key: 'banner_asra_dorm',   w: 0.46, h: 1.12, y: 5.90, fringe: false }, //  -3.25 东区宿舍过渡（严让左透景大窗四叶花格！）
    { key: 'banner_asra_ice',    w: 0.46, h: 1.12, y: 5.90, fringe: true  }, //  +3.25 冰系八座静室引旗（严让右透景大窗四叶花格！）
    { key: 'banner_asra_combat', w: 0.50, h: 1.16, y: 5.94, fringe: true  }, //  +9.75 冰系/演武东翼·双剑风翼
    { key: 'banner_asra_dorm',   w: 0.50, h: 1.16, y: 5.94, fringe: false }, // +16.25 星穹藏书馆夜读·银月暖灯
    { key: 'banner_asra_grand',  w: 0.66, h: 1.18, y: 6.00, fringe: true  }, // +22.75 东端长廊·阿斯拉核心主挂毯
  ];

  const compactFinialBallGeo = tracker.geo(new THREE.SphereGeometry(0.028, 8, 6));
  const compactFinialTipGeo = tracker.geo(new THREE.ConeGeometry(0.018, 0.044, 8));

  PILLAR_XS.forEach((px, idx) => {
    const plan = PILLAR_BANNER_PLAN[idx] || PILLAR_BANNER_PLAN[0];
    const fg = new THREE.Group();
    // 后排石柱中心在 z = -3.45；挂旗前移至 z = -2.89 且整体下调 -0.18m，彻底脱离簇柱柱头与附柱外缘，零切柱！
    fg.position.set(px, plan.y, -2.89);

    // 实心锻铁+黄铜双抱柱箍环（直扣后排石柱中心 z_local = -0.56）+ 附柱前缘外贴背脊与加长托臂（0 埋穿柱头！）
    const topCollar = new THREE.Mesh(bannerTopCollarGeo, matIron);
    topCollar.rotation.x = Math.PI * 0.5;
    topCollar.position.set(0, 0.032, -0.56);
    const topCollarGold = new THREE.Mesh(bannerTopCollarGoldGeo, matGold);
    topCollarGold.rotation.x = Math.PI * 0.5;
    topCollarGold.position.set(0, 0.052, -0.56);
    const botCollar = new THREE.Mesh(bannerBotCollarGeo, matIron);
    botCollar.rotation.x = Math.PI * 0.5;
    botCollar.position.set(0, -0.36, -0.56);
    const spine = new THREE.Mesh(bannerSpineGeo, matIron);
    spine.position.set(0, -0.16, -0.218);
    const stem = new THREE.Mesh(bannerStemGeo, matIron);
    stem.position.set(0, 0.032, -0.130);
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

  // 2.7 4 张古典雕花铸铁扶手木长凳（外凳收至 ±14.55 彻底脱离 ±16.25 柱墩；左窗凳微移至 -4.72 与右窗凳对称紧凑，严保柱墩/落地灯/冰晶盆净距！）+ 4 盏黄金空隙水晶吊灯
  const benchXs = [-14.55, -4.72, 4.82, 14.55];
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
    const isWindowBench = isLeftWindowBench || isRightWindowBench;
    const bScale = isWindowBench ? 0.84 : 0.94;
    const bench = H.createWoodenBench(tracker, { scale: bScale });
    // 左右落地窗长椅均精准精炼横向尺寸（1.44m），彻底留足与宿舍落地灯、冰晶石盆及边几通道！
    if (isWindowBench) {
      bench.scale.set(0.75, 0.84, 0.84);
      bench.position.set(bx, 0, -2.74);
    } else {
      bench.position.set(bx, 0, -2.72);
    }
    // 弧形铸铁卷涡扶手顶端补古金亮边，凸显古典锻铁曲线
    const armX = isWindowBench ? 0.76 : 0.73;
    const armY = isWindowBench ? 0.60 : 0.59;
    const armZ = isWindowBench ? 0.27 : 0.25;
    [-armX, armX].forEach((ax) => {
      const armCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 8, 6)), matGold);
      armCap.position.set(ax, armY, armZ);
      bench.add(armCap);
    });
    group.add(bench);

    // 柔软蓬松滚金边丝绒长软垫（替代原纯色硬块！）
    const cGrp = new THREE.Group();
    if (isWindowBench) {
      cGrp.position.set(bx, 0.422, -2.73);
      cGrp.scale.set(0.76, 0.92, 0.90);
    } else {
      cGrp.position.set(bx, 0.47, -2.71);
      cGrp.scale.set(0.96, 0.96, 0.96);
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

  // 2.8 定制道具①：夏洛特赌约公告栏（西移至 x = -11.95 精炼宽 2.36m 彻底脱离 -9.75 簇柱墩 37cm+，升级枫丹哥特雕花木框+锻铁角件+黄铜画灯！）
  const bulletinGroup = new THREE.Group();
  bulletinGroup.position.set(-11.95, 2.35, -3.62);
  const oakFrameMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b2e1b, roughness: 0.62 }));
  const boardBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.36, 1.96, 0.15)), oakFrameMat);
  const boardGoldInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.24, 1.84, 0.165)), matGold);
  const boardFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bulletinTex,
    roughness: 0.68,
    metalness: 0.05,
  }));
  const boardFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.14, 1.72)), boardFaceMat);
  boardFace.position.z = 0.092;
  // 公告栏顶部阶梯哥特雕花冠檐、香槟金线脚、四角锻铁角铁与黄铜双头画灯
  const boardCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.52, 0.14, 0.26)), oakFrameMat);
  boardCrown.position.y = 1.04;
  const boardCrownGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.56, 0.036, 0.28)), matGold);
  boardCrownGold.position.y = 1.12;
  const boardCrest = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.018, 8, 18)), matGold);
  boardCrest.position.set(0, 1.24, 0.04);
  const boardLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.44, 0.11, 0.24)), oakFrameMat);
  boardLedge.position.y = -1.01;
  const boardLedgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.46, 0.028, 0.26)), matGold);
  boardLedgeGold.position.y = -0.95;
  [[-1.12, 0.92], [1.12, 0.92], [-1.12, -0.92], [1.12, -0.92]].forEach(([cx, cy]) => {
    const cornerStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.18)), matIron);
    cornerStrap.position.set(cx, cy, 0.01);
    const rivet = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 6)), matGold);
    rivet.position.set(cx, cy, 0.105);
    bulletinGroup.add(cornerStrap, rivet);
  });
  [-0.58, 0.58].forEach((lx) => {
    const lampArm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 8)), matGold);
    lampArm.rotation.x = Math.PI * 0.5;
    lampArm.position.set(lx, 1.04, 0.22);
    const lampShade = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.30, 10)), matGold);
    lampShade.rotation.z = Math.PI * 0.5;
    lampShade.position.set(lx, 1.02, 0.32);
    bulletinGroup.add(lampArm, lampShade);
  });
  // 立体鲜红火漆印章凸点
  const waxSeal = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.10, 0.11, 0.048, 14)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.3, roughness: 0.32 }))
  );
  waxSeal.rotation.x = Math.PI * 0.5;
  waxSeal.position.set(0.0, -0.32, 0.11);
  bulletinGroup.add(boardBack, boardGoldInlay, boardFace, boardCrown, boardCrownGold, boardCrest, boardLedge, boardLedgeGold, waxSeal);
  group.add(bulletinGroup);

  // 2.9 定制道具②：回廊哥特雕花古典课程钟（精准对中东高窗 x = 13.00, y = 2.60；顶冠 4.18m < 东高窗台 4.82m，与荣誉榜/壁画零冲突，彻底重铸告别 4 棱锥尖顶！）
  const clockGroup = new THREE.Group();
  clockGroup.position.set(13.00, 2.60, -3.55);
  const clockBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 2.18, 0.28)), oakFrameMat);
  clockBody.position.y = -0.22;
  const clockSideColGeo = tracker.geo(new THREE.CylinderGeometry(0.045, 0.052, 2.12, 10));
  [-0.60, 0.60].forEach((cx) => {
    const col = new THREE.Mesh(clockSideColGeo, oakFrameMat);
    col.position.set(cx, -0.22, 0.13);
    const colCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.052, 0.07, 10)), matGold);
    colCap.position.set(cx, 0.84, 0.13);
    const colFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.072, 0.07, 10)), matGold);
    colFoot.position.set(cx, -1.28, 0.13);
    // 顶部双座哥特小尖塔（Pinnacles）
    const pinBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.16, 0.11)), oakFrameMat);
    pinBase.position.set(cx, 1.06, 0.06);
    const pinTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.24, 8)), matGold);
    pinTip.position.set(cx, 1.26, 0.06);
    clockGroup.add(col, colCap, colFoot, pinBase, pinTip);
  });
  // 多层阶梯雕花檐口 + 优美弧形哥特山花钟冠（ExtrudeGeometry 替代生硬 4 棱锥！）
  const clockCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.11, 0.34)), oakFrameMat);
  clockCornice.position.y = 0.91;
  const clockCorniceGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.036, 0.36)), matGold);
  clockCorniceGold.position.y = 0.98;
  const clockHoodShape = new THREE.Shape();
  clockHoodShape.moveTo(-0.56, 0);
  clockHoodShape.quadraticCurveTo(-0.52, 0.26, 0, 0.44);
  clockHoodShape.quadraticCurveTo(0.52, 0.26, 0.56, 0);
  clockHoodShape.closePath();
  const clockHoodGeo = tracker.geo(new THREE.ExtrudeGeometry(clockHoodShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  clockHoodGeo.translate(0, 0, -0.12);
  const clockCrown = new THREE.Mesh(clockHoodGeo, oakFrameMat);
  clockCrown.position.set(0, 0.98, 0.02);
  const clockCrownBlue = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.12, 0.018, 8, 18)), matGold);
  clockCrownBlue.position.set(0, 1.18, 0.155);
  const clockFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.045, 0.20, 10)), matGold);
  clockFinial.position.set(0, 1.50, 0.02);
  // 钟底悬垂雕花木托基座
  const clockBaseMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.34, 0.12, 0.32)), oakFrameMat);
  clockBaseMold.position.y = -1.36;
  const clockBaseGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.032, 0.34)), matGold);
  clockBaseGold.position.y = -1.30;

  // 皇家蓝表盘角花底板 + 鎏金雕花表圈
  const dialSpandrel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 1.06, 0.04)), matRoyalSlate);
  dialSpandrel.position.set(0, 0.24, 0.145);
  const clockDialRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.52, 0.058, 10, 28)), matGold);
  clockDialRim.position.set(0, 0.24, 0.175);
  const clockDialMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.clockFace(),
    emissiveMap: worldTex.clockFace(),
    emissive: new THREE.Color(0xfff3d1),
    emissiveIntensity: 0.22,
    roughness: 0.3,
  }));
  const clockDial = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.50, 28)), clockDialMat);
  clockDial.position.set(0, 0.24, 0.172);

  // 3D 立体表针（时针与分针）
  const hourHandPivot = new THREE.Group();
  hourHandPivot.position.set(0, 0.24, 0.20);
  const hourHand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.046, 0.28, 0.018)), matIron);
  hourHand.position.y = 0.11;
  hourHandPivot.add(hourHand);

  const minHandPivot = new THREE.Group();
  minHandPivot.position.set(0, 0.24, 0.215);
  const minHand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.030, 0.38, 0.018)), matIron);
  minHand.position.y = 0.17;
  minHandPivot.add(minHand);

  // 下方嵌金窗格玻璃柜与实时摆动的古铜竖琴大钟摆
  const pendBox = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.76, 0.88, 0.10)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1a1412, roughness: 0.85 }))
  );
  pendBox.position.set(0, -0.82, 0.13);
  const pendFrameGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.94, 0.05)), matGold);
  pendFrameGold.position.set(0, -0.82, 0.145);

  const pendulumPivot = new THREE.Group();
  pendulumPivot.position.set(0, -0.40, 0.205);
  const pendRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 6)), matGold);
  pendRod.position.y = -0.36;
  const pendDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.145, 0.145, 0.042, 18)), matGold);
  pendDisc.rotation.x = Math.PI * 0.5;
  pendDisc.position.y = -0.72;
  const pendInnerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.012, 6, 16)), matIron);
  pendInnerRing.position.set(0, -0.72, 0.024);
  pendulumPivot.add(pendRod, pendDisc, pendInnerRing);

  // 钟面声波扩散金环（收束半径至 0.54..0.64 严防宽幅越界碰撞荣誉榜/壁画）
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
    const bMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.54, 0.64, 32)), bMat);
    bMesh.position.set(0, 0.24, 0.25 + i * 0.02);
    clockGroup.add(bMesh);
    bellRings.push({ mesh: bMesh, mat: bMat, delay: i * 0.22 });
  }

  clockGroup.add(
    clockBody, clockCornice, clockCorniceGold, clockCrown, clockCrownBlue, clockFinial,
    clockBaseMold, clockBaseGold, dialSpandrel, clockDialRim, clockDial,
    hourHandPivot, minHandPivot, pendFrameGold, pendBox, pendulumPivot
  );
  group.add(clockGroup);

  // 2.10 定制道具③：风琴柱廊魔导音叉共鸣台（重铸为八角凹槽雪瓷雕花台座+皇家蓝腰饰+四向鎏金卷草托臂+双环星仪！）
  const organStandGroup = new THREE.Group();
  organStandGroup.position.set(3.8, 0, 1.85);
  const standPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.46, 0.14, 8)), matTrimStone);
  standPlinth.position.y = 0.07;
  const standBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.30, 0.39, 0.20, 8)), matPureMarble);
  standBase.position.y = 0.24;
  const standBaseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.31, 0.018, 8, 16)), matGold);
  standBaseGold.rotation.x = Math.PI * 0.5;
  standBaseGold.position.y = 0.34;
  const standCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.21, 0.72, 12)), matPureMarble);
  standCol.position.y = 0.70;
  for (let f = 0; f < 6; f++) {
    const fa = (f / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.64, 0.032)), matTrimStone);
    rib.position.set(Math.cos(fa) * 0.185, 0.70, Math.sin(fa) * 0.185);
    rib.rotation.y = -fa;
    organStandGroup.add(rib);
  }
  const standBlueBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.195, 0.20, 0.09, 12)), matRoyalSlate);
  standBlueBand.position.y = 0.70;
  const standCapStone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.20, 0.14, 8)), matPureMarble);
  standCapStone.position.y = 1.10;
  const standPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.32, 0.08, 12)), matGold);
  standPlate.position.y = 1.20;
  // 四支锻金 S 卷草托臂承托音叉托盘
  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(ka), sa = Math.sin(ka);
    const sc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.18, 0.86, sa * 0.18),
      new THREE.Vector3(ca * 0.34, 1.00, sa * 0.34),
      new THREE.Vector3(ca * 0.34, 1.18, sa * 0.34),
    ]);
    organStandGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sc, 10, 0.017, 6, false)), matGold));
  }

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
  const organCrystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), organCrystalMat);
  organCrystal.position.y = 1.62;
  const organOrbitRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.35, 0.020, 8, 28)), matGold);
  organOrbitRing.position.y = 1.62;
  const organInnerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.012, 8, 24)), matPlatinum);
  organInnerRing.position.y = 1.62;
  organInnerRing.rotation.x = Math.PI * 0.38;

  const organHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const organHalo = new THREE.Sprite(organHaloMat);
  organHalo.position.y = 1.62;
  organHalo.scale.set(1.5, 1.5, 1);

  organStandGroup.add(
    standPlinth, standBase, standBaseGold, standCol, standBlueBand, standCapStone, standPlate,
    organCrystal, organOrbitRing, organInnerRing, organHalo
  );
  group.add(organStandGroup);

  // ==========================================================================
  // 【阶段 3：高质量化】电影级 PBR 光影、平行丁达尔光柱、昼夜天气联动与微粒系统
  // ==========================================================================

  // 3.1 柔化 35° 彩窗与落地拱窗体积光柱边缘衰减（无硬筒边），严格自后壁 4 扇真实外窗洞（±13.0 蓝紫彩窗 + ±3.95 落地雪庭大窗）朝前下方 35° 斜射入廊
  function softenCloisterShaftFade(shaft) {
    const mat = shaft && shaft.mesh && shaft.mesh.material;
    if (!mat || typeof mat.fragmentShader !== 'string') return shaft;
    let fs = mat.fragmentShader;
    const origBot = 'float botRaw = smoothstep(0.0, 0.38, vUv.y);';
    if (fs.includes(origBot)) {
      fs = fs.replace(origBot, 'float botRaw = smoothstep(0.04, 0.56, vUv.y);').replace(
        'float botFade = botRaw * botRaw * (1.32 - 0.32 * botRaw);',
        'float botFade = pow(botRaw, 1.65);'
      );
    }
    const origEdge = 'smoothstep(0.0, 0.20, ndotv)';
    if (fs.includes(origEdge)) {
      fs = fs.replace(origEdge, 'smoothstep(0.0, 0.32, ndotv)');
    }
    if (fs !== mat.fragmentShader) {
      mat.fragmentShader = fs;
      mat.needsUpdate = true;
    }
    return shaft;
  }

  const sunPatchGeo = tracker.geo(new THREE.PlaneGeometry(3.45, 4.6));
  const windowShaftSpecs = [
    { wx: -13.0, cx: -12.32, cy: 3.35, cz: -1.55, topR: 0.72, botR: 1.72, height: 7.6, color: 0xaec4ff, tintWeight: 0.38, stained: true },
    { wx: -3.95, cx: -3.25,  cy: 3.05, cz: -1.72, topR: 0.84, botR: 1.98, height: 7.8, color: 0xcce6ff, tintWeight: 0.28, stained: false },
    { wx: 3.95,  cx: 4.65,   cy: 3.05, cz: -1.72, topR: 0.84, botR: 1.98, height: 7.8, color: 0xcce6ff, tintWeight: 0.28, stained: false },
    { wx: 13.0,  cx: 13.68,  cy: 3.35, cz: -1.55, topR: 0.72, botR: 1.72, height: 7.6, color: 0xaec4ff, tintWeight: 0.38, stained: true },
  ];
  windowShaftSpecs.forEach((ws, idx) => {
    const shaft = softenCloisterShaftFade(H.createVolumetricShaft(tracker, {
      topR: ws.topR,
      botR: ws.botR,
      height: ws.height,
      color: ws.color,
      opacity: 0.135,
      readabilityBoost: 0.68,
      streakIntensity: 0.72,
      tintWeight: ws.tintWeight,
    }));
    // 严格自后壁窗洞（z ≈ -3.60..-3.82）以 35°（rx=-0.58, rz=+0.18）向前下方斜射至走廊地面（z ≈ +0.38..+0.50）
    shaft.mesh.position.set(ws.cx, ws.cy, ws.cz);
    shaft.mesh.rotation.set(-0.58, 0, 0.18);
    group.add(shaft.mesh);
    sunShafts.push({ shaft, baseX: ws.wx, phase: idx * 0.85, stained: ws.stained });

    const pMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: sunPatchTex,
      color: ws.stained ? 0xc2d0ff : 0xeaf4ff,
      transparent: true,
      opacity: 0.075,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const patch = new THREE.Mesh(sunPatchGeo, pMat);
    patch.rotation.x = -Math.PI * 0.5;
    patch.rotation.z = -0.18;
    patch.position.set(ws.wx + 1.25, 0.020, 0.28);
    group.add(patch);
    sunPatchMats.push({ mat: pMat, mesh: patch, baseX: ws.wx + 1.25 });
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
  duelLight.position.set(-11.95, 2.5, -2.0);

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
  duelFxGroup.position.set(-11.95, 2.48, -2.55);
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
      x: -11.75,
      z: -1.6,
      radius: 2.3,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        duelInspectCount++;
        duelActiveTimer = 9.0;
        duelFxGroup.visible = true;
        for (let i = 0; i < duelPartCount; i++) resetDuelParticle(i);
        playSfx('magic');
        playSfx('fire');
        triggerAtmospherePulse({ color: 0xf97316, intensity: 6.5, x: -11.95, y: 3.0, z: -2.0 });

        const lines = [
          '【夏洛特的冰火赌约书】火漆印记骤然共鸣，寒冰六芒环与赤焰魔环在半空交锋迸溅！「赌注：一个月食堂焦糖布丁——维斯特利亚，不许放水！」',
          '赌约书角落留着夏洛特工整却略显急躁的附注：「上次演武场不算！这次我练成了三重赤焰连环，一定要让你记住本小姐的名字！」',
          '公告栏侧角还贴着霍尔老师的清瘦批注：「演武场切磋请注意结界耐久度。另：赌注布丁可分导师一份。」',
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
      x: 12.85,
      z: -1.6,
      radius: 2.25,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        clockCheckCount++;
        clockRingTimer = 4.2;
        playSfx('bell');
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.8, x: 13.00, y: 2.85, z: -2.6 });
        const lines = [
          '【铛——】黄铜大钟摆清越回荡，金色钟波层层荡开。距离霍尔老师的冰系小课还有一刻钟——静室仅有八个座位，切勿迟到！',
          '钟面指针稳稳指向下一堂课刻：先去冰系八座静室听霍尔老师讲授冰晶构型，下课后正好去东端食堂抢焦糖布丁。',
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
    for (let i = 0; i < highWindows.length; i++) {
      highWindows[i].update(elapsed, env);
      if (highWindows[i].glassMat) {
        highWindows[i].glassMat.emissiveIntensity = Math.min(0.90, Math.max(0.72, 0.74 + sunF * 0.11 + duskF * 0.04 + flash * 0.05));
      }
    }
    for (let i = 0; i < chandeliers.length; i++) chandeliers[i].update(elapsed);

    // 3. 8 面阿斯拉 GPT 织锦分支挂旗随穿堂微风柔和起伏（H.createHeraldicBannerMesh.sway）
    const bannerWind = 0.34 + wind * 1.15;
    for (let i = 0; i < animFlags.length; i++) {
      const f = animFlags[i];
      if (f.banner && typeof f.banner.sway === 'function') {
        f.banner.sway(elapsed + f.phase, bannerWind);
      }
    }

    // 4. 4 道物理窗洞 35° 斜射体积柔光柱（0.12–0.16 无硬边）+ 地面斜切光斑
    const weatherAtten = Math.max(0.28, 1.0 - rain * 0.42 - fog * 0.48);
    if (duskF > 0.35) {
      tmpColShaft.copy(colDawnShaft).lerp(colDuskShaft, Math.min(1, duskF));
    } else if (nightF > 0.35) {
      tmpColShaft.copy(colDawnShaft).lerp(colNightShaft, Math.min(1, nightF));
    } else {
      tmpColShaft.copy(colDawnShaft);
    }
    const shaftOp = THREE.MathUtils.clamp(
      (0.124 + sunF * 0.018 + duskF * 0.018 - nightF * 0.008) * Math.max(0.82, weatherAtten) + flash * 0.018,
      0.12,
      0.16
    );
    const patchOp = (0.045 + sunF * 0.050 + duskF * 0.065 + nightF * 0.028) * weatherAtten + flash * 0.10;
    const duskShiftX = duskF * 0.32 - sunF * 0.10;

    for (let i = 0; i < sunShafts.length; i++) {
      const item = sunShafts[i];
      const breathe = 0.96 + 0.04 * Math.sin(elapsed * 0.9 + item.phase);
      const op = THREE.MathUtils.clamp(shaftOp * breathe, 0.12, 0.16);
      item.shaft.setState(item.stained ? (duskF > 0.45 ? 0xc0b6ff : 0xaec4ff) : tmpColShaft, op, elapsed);
      item.shaft.mesh.rotation.z = 0.18 + duskF * 0.05;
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

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["academy_cloister"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["academy_cloister"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/academy_cloister/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 哥特教学回廊 (academy_cloister) — 远景窗外雪庭与圣晶钟塔精修层（Far Layer）
 *
 * 严格零 import 铁律：全部依赖由 enhanceFar(THREE, ctx, built) 注入，支持 ESM 与 file:// 双轨加载。
 * 核心层次（R1 + R7 远景闭环）：
 *   1. 可逆隐藏基底遮挡视线的粗糙远景背板（farCloisterWall）与灰块矮墙（farRail），
 *      并将后壁东西段两扇哥特高窗（x = ±13.0）无损开洞 + 彩璃半透化，于 dispose() 中 100% 还原。
 *   2. 挂载阿斯拉雪庭钟塔高清弧形全景幕（H.createPaintedBackdropPlane · academy_cloister_far.webp），
 *      精准对准回廊两扇真透景落地拱窗（x = ±3.95）、两扇高窗（x = ±13.0）及西端拱门视域，
 *      随相机视差、晨昏星夜、雪雾与雷电实时调色融合。
 *   3. 原位精修中庭远景景深：雪瓷哥特雕花石栏（替代粗糙 farRail）、覆雪矮冬青/雪瓷花钵、
 *      多层柔边雪庭光雾飘带与圣晶钟塔高空微闪星辉光晕。
 *   4. 窗外雪庭飘雪微尘与斜切入廊的体积光尘（H.createSunbeamDustMotes），零每帧 GC。
 */

const BACK_WALL_Z = -4.05;

// 与 academy_cloister.js 两扇高处哥特花窗严格对齐（抬升至 y = 6.02 彻底避开课程钟顶檐 y <= 4.18 与公告栏 y <= 3.53）
const HIGH_WINDOWS = [
  { x: -13.0, y: 6.02, w: 1.78, h: 1.90, side: -1 },
  { x: 13.0, y: 6.02, w: 1.78, h: 1.90, side: 1 },
];

// 与 academy_cloister.js 两扇真透景落地中庭拱窗对齐
const TALL_WINDOWS = [
  { x: -3.95, y: 4.15, w: 2.1, h: 5.8 },
  { x: 3.95, y: 4.15, w: 2.1, h: 5.8 },
];

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 生成柔和四边羽化的雪庭远景光雾飘带贴图（无 DOM 环境安全降级返回 null） */
function createSnowMistRibbonTex(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const puffs = [
    [0.20, 0.56, 0.22, 0.36, 0.40],
    [0.42, 0.48, 0.28, 0.42, 0.54],
    [0.62, 0.52, 0.26, 0.38, 0.48],
    [0.80, 0.56, 0.20, 0.34, 0.36],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [bx, by, rx, ry, alpha] = puffs[i];
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const g = ctx.createRadialGradient(0, 0, 0.06, 0, 0, 1.0);
    g.addColorStop(0.0, `rgba(240, 249, 255, ${alpha})`);
    g.addColorStop(0.52, `rgba(202, 232, 255, ${(alpha * 0.48).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(202, 232, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 按原墙体宽高重映射开洞 ShapeGeometry 的 UV，确保石砌纹理 1:1 严丝合缝 */
function remapSegmentUv(geo, x0, segW, y0, segH) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!pos || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - x0) / segW, (pos.getY(i) - y0) / segH);
  }
  uv.needsUpdate = true;
}

/* ============================================================================
 * 远景增强主入口 enhanceFar(THREE, ctx, built)
 * ============================================================================ */
function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const sceneMeta = (ctx && (ctx.sceneMeta || ctx.meta)) || {};
  const camMeta = sceneMeta.camera || { minX: -18, maxX: 18 };
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'academy_cloister_far_layer';

  // 所有对基底场景的可逆修改统一登记于 restorers，于 dispose() 100% 复原
  const restorers = [];
  function hideReversibly(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => {
      try { obj.visible = prevVisible; } catch (_) {}
    });
  }

  // ==========================================================================
  // 1. 探测并可逆隐藏基底远景遮挡件（farCloisterWall / farRail）+ 高窗透景开洞
  // ==========================================================================
  const found = {
    farCloisterWall: null,
    farRail: null,
    snowGround: null,
    westBackWall: null,
    eastBackWall: null,
    highWindowPanes: [],
  };

  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      if (gType === 'PlaneGeometry' && Math.abs((p.width || 0) - 82) < 1.0 && tmpW.z < -4.2) {
        found.snowGround = obj;
        return;
      }

      if (gType === 'BoxGeometry') {
        // 1a. 遮挡中庭与钟塔视线的粗糙远墙（68 × 7.2 × 0.8 @ z = -22.5）
        if (
          Math.abs((p.width || 0) - 68) < 0.5 &&
          Math.abs((p.height || 0) - 7.2) < 0.3 &&
          tmpW.z < -20
        ) {
          found.farCloisterWall = obj;
          return;
        }
        // 1b. 落地窗外生硬灰盒矮墙（58 × 1.1 × 0.4 @ z = -8.5）
        if (
          Math.abs((p.width || 0) - 58) < 0.5 &&
          Math.abs((p.height || 0) - 1.1) < 0.15 &&
          Math.abs(tmpW.z - (-8.5)) < 0.6
        ) {
          found.farRail = obj;
          return;
        }
        // 1c. 后壁东西两段实心墙（width=23.8, height=8.6, depth=0.52 @ z = -4.05）
        if (
          Math.abs((p.width || 0) - 23.8) < 0.2 &&
          Math.abs((p.height || 0) - 8.6) < 0.2 &&
          Math.abs(tmpW.z - BACK_WALL_Z) < 0.25
        ) {
          if (tmpW.x < -10) found.westBackWall = obj;
          else if (tmpW.x > 10) found.eastBackWall = obj;
          return;
        }
      }

      // 1d. 后壁两扇高处哥特花窗的彩绘玻璃面（PlaneGeometry 1.9 × 2.2 @ x=±13, y=5.75, z=-3.7）
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((p.width || 0) - 1.9) < 0.12 &&
        Math.abs((p.height || 0) - 2.2) < 0.12 &&
        Math.abs(tmpW.y - 5.75) < 0.25 &&
        Math.abs(tmpW.z - (-3.7)) < 0.25 &&
        obj.material &&
        obj.material.isMeshStandardMaterial
      ) {
        found.highWindowPanes.push(obj);
      }
    });
  }

  // 可逆隐藏遮挡全景画幅的远墙、粗块矮墙与窗外纯灰雪板（dispose() 100% 复原）
  hideReversibly(found.farCloisterWall);
  hideReversibly(found.farRail);
  hideReversibly(found.snowGround);

  // 高窗内壁深石窗套与雪瓷材质（统一由 tracker 释放）
  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce7f5,
    roughness: 0.56,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));
  const revealGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe5c16b,
    roughness: 0.28,
    metalness: 0.84,
  }));

  // 1e. 将后壁东西两段在 x = ±13.0 高窗处无损开洞，让远景雪庭钟塔与蓝白尖顶同步透窗而出
  function pierceWallSegment(origWall, x0, x1, winCfg) {
    if (!origWall) return;
    hideReversibly(origWall);

    const segW = x1 - x0;
    const wallH = 8.6;
    const shape = new THREE.Shape();
    shape.moveTo(x0, 0);
    shape.lineTo(x1, 0);
    shape.lineTo(x1, wallH);
    shape.lineTo(x0, wallH);
    shape.closePath();

    const hx0 = winCfg.x - winCfg.w * 0.5;
    const hx1 = winCfg.x + winCfg.w * 0.5;
    const hy0 = winCfg.y - winCfg.h * 0.5;
    const hy1 = winCfg.y + winCfg.h * 0.5;

    const hole = new THREE.Path();
    hole.moveTo(hx0, hy0);
    hole.lineTo(hx0, hy1);
    hole.lineTo(hx1, hy1);
    hole.lineTo(hx1, hy0);
    hole.closePath();
    shape.holes.push(hole);

    // 前面石墙板（与原 0.52m 墙厚齐平）+ 深窗洞四壁内衬
    const frontGeo = tracker.geo(new THREE.ShapeGeometry(shape, 8));
    remapSegmentUv(frontGeo, x0, segW, 0, wallH);
    // 复用原墙材质，不交 tracker.mat 管理以免误释放基底材质
    const frontMesh = new THREE.Mesh(frontGeo, origWall.material);
    frontMesh.position.z = BACK_WALL_Z + 0.26;
    frontMesh.receiveShadow = true;

    const revDepth = 0.54;
    const revThick = 0.08;
    const sideGeo = tracker.geo(new THREE.BoxGeometry(revThick, winCfg.h + 0.08, revDepth));
    const topGeo = tracker.geo(new THREE.BoxGeometry(winCfg.w + 0.16, revThick, revDepth));

    const revL = new THREE.Mesh(sideGeo, revealStoneMat);
    revL.position.set(hx0 - revThick * 0.45, winCfg.y, BACK_WALL_Z);
    const revR = new THREE.Mesh(sideGeo, revealStoneMat);
    revR.position.set(hx1 + revThick * 0.45, winCfg.y, BACK_WALL_Z);
    const revT = new THREE.Mesh(topGeo, revealStoneMat);
    revT.position.set(winCfg.x, hy1 + revThick * 0.45, BACK_WALL_Z);
    const revB = new THREE.Mesh(topGeo, revealStoneMat);
    revB.position.set(winCfg.x, hy0 - revThick * 0.45, BACK_WALL_Z);

    // 窗洞深处纤细哥特石格与金线横梁（增添内外双层窗框立体视差）
    const outerV = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.055, winCfg.h, 0.065)),
      revealStoneMat
    );
    outerV.position.set(winCfg.x, winCfg.y, BACK_WALL_Z - 0.18);
    const outerH = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(winCfg.w, 0.055, 0.065)),
      revealStoneMat
    );
    outerH.position.set(winCfg.x, winCfg.y + 0.14, BACK_WALL_Z - 0.18);
    const goldBar = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(winCfg.w + 0.04, 0.026, 0.075)),
      revealGoldMat
    );
    goldBar.position.set(winCfg.x, winCfg.y + 0.14, BACK_WALL_Z - 0.15);

    group.add(frontMesh, revL, revR, revT, revB, outerV, outerH, goldBar);
  }

  pierceWallSegment(found.westBackWall, -28.8, -5.0, HIGH_WINDOWS[0]);
  pierceWallSegment(found.eastBackWall, 5.0, 28.8, HIGH_WINDOWS[1]);

  // 1f. 将两扇高处哥特彩窗玻璃改为清透琉璃（保留冰蓝/钴蓝花纹，同时清晰透出窗外雪庭与圣晶钟塔）
  for (let i = 0; i < found.highWindowPanes.length; i++) {
    const mat = found.highWindowPanes[i].material;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = 0.72;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    restorers.push(() => {
      try {
        mat.transparent = prev.transparent;
        mat.opacity = prev.opacity;
        mat.depthWrite = prev.depthWrite;
        mat.needsUpdate = true;
      } catch (_) {}
    });
  }

  // ==========================================================================
  // 2. 阿斯拉雪庭手绘高清远景全景幕（academy_cloister_far.webp · 100% 释放原画魅力！）
  //    精密射线相位对齐：
  //    - 原画右侧哥特蓝顶大钟塔 (u≈0.805) 精准对准右落地窗上大格黄金中轴 (X≈9.22)！
  //    - 原画左侧雪庭蓝顶哥特连廊与雪松林 (u≈0.23..0.30) 正对左落地窗 C 位！
  //    - 原画中景前景石柱 (u≈0.54) 严密藏于中央水系教室后壁实墙背后 (X≈+0.21)，零重影！
  //    - 后方加挂广角延展幕保障东西高窗与端拱门无边穿帮。
  // ==========================================================================
  const wideBackdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/academy_cloister_far.webp',
    fallbackType: 'academy',
    width: 96,
    height: 28,
    curveRadius: 96,
    fog: false,
    edgeFade: true,
    opacity: 0.96,
    tint: 0xeaf4ff,
    emissiveIntensity: 0.44,
    parallax: 0.08,
    segsX: 32,
    segsY: 4,
  });
  wideBackdrop.position.set(0.0, 4.4, -27.4);
  if (wideBackdrop.mesh) {
    wideBackdrop.mesh.renderOrder = -12;
  }
  group.add(wideBackdrop);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/academy_cloister_far.webp',
    fallbackType: 'academy',
    width: 34.0,
    height: 17.6,
    curveRadius: 120,
    fog: false,
    edgeFade: true,
    opacity: 0.99,
    tint: 0xffffff,
    emissiveIntensity: 0.56,
    parallax: 0.10,
    segsX: 36,
    segsY: 6,
  });
  backdrop.position.set(-1.15, 1.05, -24.5);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  group.add(backdrop);

  // ==========================================================================
  // 3. 英雄级 3D 窗外雪庭多级雪瓷喷泉 + 涌动冰晶水柱（精准锚定 hero 相机穿过右窗无柱遮挡中下开窗区！）
  //    3D 射线几何锁定（hero 相机 [0, 4.8, 14.8125] -> 右窗中挺右侧净开窗 X∈[4.01,4.84], Y∈[1.36,3.16]）：
  //    - 在 z = -12.2 焦段，无遮挡下大格视域为 X∈[5.77, 6.96], Y∈[-0.12, 2.44]；
  //    - 喷泉中心 (6.36, -0.10, -12.2)，scale=1.06，大池外径 0.54m (X∈[5.82,6.90])，水柱顶 y≈2.38 (<2.44)，
  //      完整落入无遮挡右窗开口内且不被前柱、后柱、窗中挺、窗台花瓶或雪松遮挡！
  // ==========================================================================
  const farFoliage = [];
  const farTrees = [];
  const fountainAnim = {
    plumeGroup: null,
    sprayCrown: null,
    ripples: [],
    waterStreamMat: null,
    plumeOuterMat: null,
    glowSpriteMat: null,
  };

  {
    const applyFountainAO = (geo, opts = {}) => {
      if (H && typeof H.applyVerticalCavityAO === 'function' && geo) {
        H.applyVerticalCavityAO(geo, {
          shadowColor: 0x526b94,
          maxDarken: 0.34,
          ...opts,
        });
      }
      return geo;
    };

    const carvedRaw = worldTex && typeof worldTex.carvedMarble === 'function' ? worldTex.carvedMarble('porcelain') : null;
    const fMarbleTex = carvedRaw && typeof carvedRaw.clone === 'function' ? tracker.tex(carvedRaw.clone()) : null;
    if (fMarbleTex) {
      fMarbleTex.wrapS = THREE.RepeatWrapping;
      fMarbleTex.wrapT = THREE.RepeatWrapping;
      fMarbleTex.repeat.set(1, 1);
      fMarbleTex.needsUpdate = true;
    }

    const fStoneAO = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0f6ff,
      ...(fMarbleTex ? { map: fMarbleTex } : {}),
      roughness: 0.44,
      metalness: 0.05,
      vertexColors: true,
      fog: false,
    }));
    const fTrimAO = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd6e4f6,
      ...(fMarbleTex ? { map: fMarbleTex } : {}),
      roughness: 0.50,
      metalness: 0.06,
      vertexColors: true,
      fog: false,
    }));
    const fSnowMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4faff,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.14,
      roughness: 0.66,
      metalness: 0.02,
      fog: false,
    }));
    const fRoyalBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1b4fb8,
      roughness: 0.34,
      metalness: 0.20,
      fog: false,
    }));
    const fGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdab35c,
      roughness: 0.28,
      metalness: 0.88,
      fog: false,
    }));
    const fWaterPoolMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x4cc4f8,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.34,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.90,
      fog: false,
    }));
    const fWaterStreamMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xd8f5ff,
      emissive: new THREE.Color(0x56c8ff),
      emissiveIntensity: 0.42,
      roughness: 0.10,
      metalness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.78,
      fog: false,
    }));
    const fPlumeCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4fcff,
      emissive: new THREE.Color(0xa5e6ff),
      emissiveIntensity: 0.48,
      roughness: 0.14,
      metalness: 0.04,
      transparent: true,
      opacity: 0.88,
      fog: false,
    }));
    const fIcicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdaf4ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.30,
      roughness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.84,
      fog: false,
    }));
    fountainAnim.waterStreamMat = fWaterStreamMat;
    fountainAnim.plumeOuterMat = fPlumeCoreMat;

    const fountain = new THREE.Group();
    fountain.name = 'academy_cloister_courtyard_fountain';
    fountain.position.set(6.36, -0.10, -12.2);
    fountain.scale.setScalar(1.06);

    // 3.1 雪庭八角过渡雪坪基台（柔和接地，与背景雪庭无缝衔接）
    const courtPad = new THREE.Mesh(
      applyFountainAO(tracker.geo(new THREE.CylinderGeometry(0.64, 0.74, 0.08, 8)), {
        bottomBand: 0.45, bottomStrength: 0.22,
      }),
      fSnowMat
    );
    courtPad.rotation.y = Math.PI / 8;
    courtPad.position.y = 0.02;
    fountain.add(courtPad);

    // 3.2 底层八角雪瓷大水池（外径 0.50m，确保完全处于无遮挡右窗开口内且两侧留白透气）
    const poolFoot = new THREE.Mesh(
      applyFountainAO(tracker.geo(new THREE.CylinderGeometry(0.49, 0.51, 0.10, 8)), {
        bottomBand: 0.42, bottomStrength: 0.28,
      }),
      fTrimAO
    );
    poolFoot.rotation.y = Math.PI / 8;
    poolFoot.position.y = 0.09;

    const poolWall = new THREE.Mesh(
      applyFountainAO(tracker.geo(new THREE.CylinderGeometry(0.46, 0.47, 0.28, 8)), {
        bottomBand: 0.25, bottomStrength: 0.24, topBand: 0.20, topStrength: 0.18,
      }),
      fStoneAO
    );
    poolWall.rotation.y = Math.PI / 8;
    poolWall.position.y = 0.26;

    const poolBlueBelt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.472, 0.472, 0.055, 8)), fRoyalBlueMat);
    poolBlueBelt.rotation.y = Math.PI / 8;
    poolBlueBelt.position.y = 0.25;

    const poolCoping = new THREE.Mesh(
      applyFountainAO(tracker.geo(new THREE.TorusGeometry(0.45, 0.052, 8, 8)), {
        bottomBand: 0.40, bottomStrength: 0.24, downwardStrength: 0.26,
      }),
      fStoneAO
    );
    poolCoping.rotation.set(Math.PI * 0.5, 0, Math.PI / 8);
    poolCoping.position.y = 0.41;

    const poolSnowRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.455, 0.026, 6, 8)), fSnowMat);
    poolSnowRim.rotation.set(Math.PI * 0.5, 0, Math.PI / 8);
    poolSnowRim.position.y = 0.452;

    const poolWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.415, 24)), fWaterPoolMat);
    poolWater.rotation.x = -Math.PI * 0.5;
    poolWater.position.y = 0.375;

    fountain.add(poolFoot, poolWall, poolBlueBelt, poolCoping, poolSnowRim, poolWater);

    // 池壁八角鎏金星徽饰钉
    const studGeo = tracker.geo(new THREE.OctahedronGeometry(0.028, 0));
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const st = new THREE.Mesh(studGeo, fGoldMat);
      st.scale.set(0.9, 1.2, 0.45);
      st.position.set(Math.cos(a) * 0.445, 0.25, Math.sin(a) * 0.445);
      st.rotation.y = -a + Math.PI * 0.5;
      fountain.add(st);
    }

    // 双道动态扩散冰蓝水波涟漪环
    for (let r = 0; r < 2; r++) {
      const rMat = tracker.mat(new THREE.MeshBasicMaterial({
        color: 0xc2f0ff,
        transparent: true,
        opacity: 0.46,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }));
      const rMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.11, 0.16, 24)), rMat);
      rMesh.rotation.x = -Math.PI * 0.5;
      rMesh.position.y = 0.384 + r * 0.004;
      fountain.add(rMesh);
      fountainAnim.ripples.push({ mesh: rMesh, mat: rMat, phase: r * 0.5 });
    }

    // 3.3 中央雕刻水柱 + 中层大莲瓣石盆 + 上层小石盆 + 鎏金喷水花蕾
    const lowerPed = new THREE.Mesh(
      applyFountainAO(tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.004, 0.35),
        new THREE.Vector2(0.18, 0.35),
        new THREE.Vector2(0.15, 0.44),
        new THREE.Vector2(0.10, 0.58),
        new THREE.Vector2(0.125, 0.72),
        new THREE.Vector2(0.095, 0.86),
        new THREE.Vector2(0.16, 0.94),
      ], 16)), { bottomBand: 0.28, bottomStrength: 0.24 }),
      fStoneAO
    );

    const midBasin = new THREE.Mesh(
      applyFountainAO(tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.004, 0.90),
        new THREE.Vector2(0.16, 0.92),
        new THREE.Vector2(0.31, 0.99),
        new THREE.Vector2(0.37, 1.07),
        new THREE.Vector2(0.35, 1.11),
        new THREE.Vector2(0.28, 1.05),
      ], 20)), { bottomBand: 0.36, bottomStrength: 0.26, downwardStrength: 0.28 }),
      fStoneAO
    );
    const midBasinRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.355, 0.018, 8, 24)), fGoldMat);
    midBasinRim.rotation.x = Math.PI * 0.5;
    midBasinRim.position.y = 1.09;
    const midBasinWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.325, 20)), fWaterPoolMat);
    midBasinWater.rotation.x = -Math.PI * 0.5;
    midBasinWater.position.y = 1.06;

    // 上层雕花石柱与精致小石盆
    const upperPed = new THREE.Mesh(
      applyFountainAO(tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.004, 1.04),
        new THREE.Vector2(0.105, 1.04),
        new THREE.Vector2(0.072, 1.20),
        new THREE.Vector2(0.088, 1.36),
        new THREE.Vector2(0.068, 1.48),
      ], 14)), { bottomBand: 0.28, bottomStrength: 0.22 }),
      fStoneAO
    );
    const topBasin = new THREE.Mesh(
      applyFountainAO(tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.004, 1.44),
        new THREE.Vector2(0.10, 1.46),
        new THREE.Vector2(0.195, 1.52),
        new THREE.Vector2(0.225, 1.58),
        new THREE.Vector2(0.205, 1.60),
      ], 16)), { bottomBand: 0.36, bottomStrength: 0.24, downwardStrength: 0.24 }),
      fStoneAO
    );
    const topBasinRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.215, 0.014, 8, 20)), fGoldMat);
    topBasinRim.rotation.x = Math.PI * 0.5;
    topBasinRim.position.y = 1.59;
    const topBasinWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.195, 16)), fWaterPoolMat);
    topBasinWater.rotation.x = -Math.PI * 0.5;
    topBasinWater.position.y = 1.57;

    // 顶部鎏金冰星出水花蕾
    const spoutFinial = new THREE.Mesh(
      tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.004, 1.55),
        new THREE.Vector2(0.068, 1.57),
        new THREE.Vector2(0.052, 1.67),
        new THREE.Vector2(0.026, 1.75),
        new THREE.Vector2(0.004, 1.78),
      ], 12)),
      fGoldMat
    );
    fountain.add(lowerPed, midBasin, midBasinRim, midBasinWater, upperPed, topBasin, topBasinRim, topBasinWater, spoutFinial);

    // 盆沿晶莹冬日小冰凌（点缀中层石盆下沿）
    const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.016, 0.11, 6));
    icicleGeo.rotateX(Math.PI);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      const ic = new THREE.Mesh(icicleGeo, fIcicleMat);
      ic.position.set(Math.cos(a) * 0.34, 1.00, Math.sin(a) * 0.34);
      ic.scale.set(1.0, 0.8 + (k % 3) * 0.22, 1.0);
      fountain.add(ic);
    }

    // 3.4 涌动冰晶水柱（总高严控至局部 y = 2.34 => 世界 y = 2.18 < 横棂投影 2.33，完整无遮挡！）
    const plumeGroup = new THREE.Group();
    plumeGroup.position.set(0, 1.74, 0);
    const plumeCore = new THREE.Mesh(
      tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.004, 0.0),
        new THREE.Vector2(0.030, 0.02),
        new THREE.Vector2(0.044, 0.20),
        new THREE.Vector2(0.056, 0.42),
        new THREE.Vector2(0.038, 0.56),
        new THREE.Vector2(0.004, 0.60),
      ], 14)),
      fPlumeCoreMat
    );
    const plumeSheath = new THREE.Mesh(
      tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.004, 0.02),
        new THREE.Vector2(0.046, 0.06),
        new THREE.Vector2(0.068, 0.24),
        new THREE.Vector2(0.088, 0.44),
        new THREE.Vector2(0.052, 0.56),
        new THREE.Vector2(0.004, 0.59),
      ], 14)),
      fWaterStreamMat
    );
    plumeGroup.add(plumeCore, plumeSheath);

    // 顶部 6 道优雅外绽喷水花弧（从水柱顶绽开落回上层小石盆）
    const sprayCrown = new THREE.Group();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const sprayCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.015, 0.46, sa * 0.015),
        new THREE.Vector3(ca * 0.11, 0.55, sa * 0.11),
        new THREE.Vector3(ca * 0.17, 0.28, sa * 0.17),
        new THREE.Vector3(ca * 0.175, -0.16, sa * 0.175),
      ]);
      sprayCrown.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sprayCurve, 12, 0.013, 6, false)), fWaterStreamMat));
    }
    plumeGroup.add(sprayCrown);
    fountain.add(plumeGroup);
    fountainAnim.plumeGroup = plumeGroup;
    fountainAnim.sprayCrown = sprayCrown;

    // 3.5 双层 16 道抛物线弧落叠水水帘（上盆->中盆、中盆->大水池，轮廓澄明立体！）
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const upperFall = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.20, 1.57, sa * 0.20),
        new THREE.Vector3(ca * 0.27, 1.38, sa * 0.27),
        new THREE.Vector3(ca * 0.30, 1.06, sa * 0.30),
      ]);
      fountain.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(upperFall, 10, 0.013, 6, false)), fWaterStreamMat));

      const a2 = a + Math.PI / 8;
      const ca2 = Math.cos(a2), sa2 = Math.sin(a2);
      const lowerFall = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca2 * 0.34, 1.07, sa2 * 0.34),
        new THREE.Vector3(ca2 * 0.39, 0.78, sa2 * 0.39),
        new THREE.Vector3(ca2 * 0.38, 0.38, sa2 * 0.38),
      ]);
      fountain.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(lowerFall, 12, 0.015, 6, false)), fWaterStreamMat));
    }

    // 3.6 喷泉水柱温和冰蓝微光精灵（克制不烧白）
    const fGlowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
    if (fGlowTex) {
      const fGlowMat = tracker.mat(new THREE.SpriteMaterial({
        map: fGlowTex,
        color: 0x9be6ff,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }));
      const fGlow = new THREE.Sprite(fGlowMat);
      fGlow.position.set(0, 1.88, 0);
      fGlow.scale.set(1.15, 1.45, 1);
      fountain.add(fGlow);
      fountainAnim.glowSpriteMat = fGlowMat;
    }

    group.add(fountain);

    // 3.7 两侧退让的覆雪松树（严格让开喷泉视线锥 X∈[5.90, 7.25]，从两侧烘托雪庭纵深而不挡喷泉！）
    if (typeof H.createStylizedTree === 'function') {
      const flankPineSpecs = [
        { x: 4.45, y: -0.18, z: -16.4, scale: 0.96, seed: 701 },
        { x: 9.25, y: -0.18, z: -15.8, scale: 1.04, seed: 719 },
      ];
      for (let i = 0; i < flankPineSpecs.length; i++) {
        const fp = flankPineSpecs[i];
        const tr = H.createStylizedTree(tracker, { style: 'snowPine', scale: fp.scale, seed: fp.seed });
        tr.group.position.set(fp.x, fp.y, fp.z);
        group.add(tr.group);
        farTrees.push(tr);
      }
    }
  }

  // ==========================================================================
  // 4. 雪庭远雾飘带（退至喷泉后方 z=-19..21 彻底不蒙白喷泉！）+ 圣晶钟塔微闪星辉
  // ==========================================================================
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const mistTex = createSnowMistRibbonTex(THREE, tracker);
  const mistRibbons = [];

  if (mistTex) {
    const ribbonSpecs = [
      { x: -16.5, y: 4.1, z: -16.5, w: 22, h: 4.2, baseOp: 0.08, phase: 0.4 },
      { x: -3.2,  y: 4.6, z: -18.5, w: 22, h: 4.0, baseOp: 0.07, phase: 1.9 },
      { x: 11.2,  y: 5.4, z: -20.2, w: 20, h: 3.6, baseOp: 0.045, phase: 3.3 },
      { x: 5.2,   y: 7.4, z: -20.8, w: 24, h: 4.4, baseOp: 0.055, phase: 4.8 },
    ];
    for (let i = 0; i < ribbonSpecs.length; i++) {
      const sp = ribbonSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistTex,
        color: 0xe6f4ff,
        transparent: true,
        opacity: sp.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.renderOrder = -5;
      group.add(mesh);
      mistRibbons.push({ mesh, mat, spec: sp });
    }
  }

  // 手绘主钟塔尖顶与表盘极柔圣光微辉（与校准后的 backdrop 钟塔 X=9.22 精确同步！）
  const spireAuraGroup = new THREE.Group();
  const SPIRE_BASE_X = 9.22;
  spireAuraGroup.position.set(SPIRE_BASE_X, 8.65, -23.6);
  group.add(spireAuraGroup);

  let spireHaloMat = null;
  let spireHalo = null;
  let spireClockGlowMat = null;
  let spireClockGlow = null;

  if (glowTex) {
    spireHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xd8f0ff,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    spireHalo = new THREE.Sprite(spireHaloMat);
    spireHalo.scale.set(6.4, 6.4, 1);
    spireHalo.renderOrder = -3;
    spireAuraGroup.add(spireHalo);

    spireClockGlowMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffe6a8,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    spireClockGlow = new THREE.Sprite(spireClockGlowMat);
    spireClockGlow.position.set(0.0, -3.72, 0.1);
    spireClockGlow.scale.set(3.2, 3.2, 1);
    spireClockGlow.renderOrder = -3;
    spireAuraGroup.add(spireClockGlow);
  }

  // 两扇真透景落地拱窗与两扇高窗外侧柔和天光溢出精灵（大幅降低右窗白雾遮蔽以凸显清晰 3D 雪庭喷泉！）
  const windowLightSprites = [];
  if (glowTex) {
    const winGlowSpecs = [
      { x: -3.95, y: 4.5, z: -4.45, sx: 4.6, sy: 7.0, baseOp: 0.16, phase: 0.5 },
      { x: 3.95,  y: 4.8, z: -4.45, sx: 4.2, sy: 6.4, baseOp: 0.08, phase: 2.1 },
      { x: -13.0, y: 5.8, z: -4.35, sx: 3.6, sy: 3.8, baseOp: 0.20, phase: 3.6 },
      { x: 13.0,  y: 5.8, z: -4.35, sx: 3.6, sy: 3.8, baseOp: 0.20, phase: 4.9 },
    ];
    for (let i = 0; i < winGlowSpecs.length; i++) {
      const wg = winGlowSpecs[i];
      const mat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xdbeafe,
        transparent: true,
        opacity: wg.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(mat);
      sp.position.set(wg.x, wg.y, wg.z);
      sp.scale.set(wg.sx, wg.sy, 1);
      group.add(sp);
      windowLightSprites.push({ mat, spec: wg });
    }
  }

  // ==========================================================================
  // 5. 窗外飘雪/雪晶微尘 & 透窗冰金光尘（H.createSunbeamDustMotes · R1 & R7）
  // ==========================================================================
  const moteDensity = isSoftware ? 0.58 : 1.0;
  const moteHandles = [];

  // 5a. 窗外雪庭广域飘雪与柔和冰蓝微光雪尘（大幅缩小 60%，告别大块杂尘）
  const exteriorSnowMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(112 * moteDensity),
    width: 48,
    height: 11.5,
    depth: 5.2,
    colors: [0xe0f2fe, 0xbae6fd, 0x7dd3fc, 0xf0f9ff],
    size: 10,
    opacity: 0.44,
    speed: 0.22,
    seed: 313,
  });
  exteriorSnowMotes.position.set(0, 5.6, -9.8);
  if (exteriorSnowMotes.points) exteriorSnowMotes.points.renderOrder = -2;
  group.add(exteriorSnowMotes);
  moteHandles.push(exteriorSnowMotes);

  // 5b. 透过两扇真透景落地拱窗斜洒入廊的柔和冰蓝微光雪尘
  for (let i = 0; i < TALL_WINDOWS.length; i++) {
    const tw = TALL_WINDOWS[i];
    const tallMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(42 * moteDensity),
      width: 2.6,
      height: 5.4,
      depth: 3.2,
      colors: [0xbae6fd, 0xe0f2fe, 0x7dd3fc, 0xfff8e6],
      size: 9,
      opacity: 0.36,
      speed: 0.24,
      seed: 419 + i * 37,
    });
    tallMotes.position.set(tw.x + 0.45, 3.25, -2.05);
    tallMotes.rotation.set(-0.58, 0, 0.18);
    group.add(tallMotes);
    moteHandles.push(tallMotes);
  }

  // 5c. 两扇高处哥特彩窗向廊内 35° 斜洒的细腻冰蓝微尘（与彩窗体积柔光柱同向对齐）
  for (let i = 0; i < HIGH_WINDOWS.length; i++) {
    const hw = HIGH_WINDOWS[i];
    const highMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(28 * moteDensity),
      width: 2.3,
      height: 3.6,
      depth: 2.4,
      colors: [0xbae6fd, 0xe0f2fe, 0x7dd3fc, 0x93c5fd],
      size: 8,
      opacity: 0.32,
      speed: 0.22,
      seed: 571 + i * 41,
    });
    highMotes.position.set(hw.x + 0.48, 4.35, -1.95);
    highMotes.rotation.set(-0.58, 0, 0.18);
    group.add(highMotes);
    moteHandles.push(highMotes);
  }

  // ==========================================================================
  // 6. 每帧昼夜/天气/风力/视差动态联动（严格零每帧 GC）
  // ==========================================================================
  const mistDayCol = new THREE.Color(0xe6f4ff);
  const mistDuskCol = new THREE.Color(0xffd2a8);
  const mistNightCol = new THREE.Color(0x4b74c2);
  const winDayCol = new THREE.Color(0xdbeafe);
  const winDuskCol = new THREE.Color(0xffcfa0);
  const winNightCol = new THREE.Color(0x7dd3fc);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.08, Math.max(0, dt || 0.016));
    const t = elapsed || 0;
    const e = env || {};
    const sunF = e.sunFactor ?? 1.0;
    const duskF = e.duskFactor ?? 0.0;
    const nightF = e.nightFactor ?? 0.0;
    const fog = e.fogDensity ?? 0.0;
    const wind = e.windStrength ?? 0.25;
    const flash = e.lightningFlash ?? 0.0;

    // 1. 全景雪庭钟塔弧幕与广角延展幕视差 + 昼夜/雾/闪电融合
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -18, camMeta.maxX ?? 18);
    wideBackdrop.update(t, e, camX);
    backdrop.update(t, e, camX);

    if (backdrop.material) {
      if (fog > 0.02) {
        tmpCol.copy(mistDayCol);
        if (duskF > 0.01) tmpCol.lerp(mistDuskCol, duskF * 0.6);
        if (nightF > 0.01) tmpCol.lerp(mistNightCol, nightF * 0.7);
        backdrop.material.color.lerp(tmpCol, Math.min(0.32, fog * 0.36));
      }
      if (flash > 0.01) {
        backdrop.material.emissiveIntensity += flash * 0.45;
      }
    }

    // 2. 窗外雪庭多级喷泉冰晶水柱脉动、水波涟漪与退让覆雪松树微风摇曳
    for (let i = 0; i < farFoliage.length; i++) {
      farFoliage[i].update(t, e);
    }
    for (let i = 0; i < farTrees.length; i++) {
      farTrees[i].update(t, e);
    }
    if (fountainAnim.plumeGroup) {
      const jetWave = 0.94 + 0.08 * Math.sin(t * 4.2) + 0.04 * Math.sin(t * 7.6);
      fountainAnim.plumeGroup.scale.set(0.96 + 0.05 * Math.cos(t * 3.8), jetWave, 0.96 + 0.05 * Math.cos(t * 3.8));
      fountainAnim.plumeGroup.rotation.y = t * 0.45;
    }
    if (fountainAnim.sprayCrown) {
      fountainAnim.sprayCrown.rotation.y = -t * 0.65;
    }
    for (let i = 0; i < fountainAnim.ripples.length; i++) {
      const rp = fountainAnim.ripples[i];
      const cyc = (t * 0.48 + rp.phase) % 1.0;
      rp.mesh.scale.setScalar(0.55 + cyc * 1.95);
      rp.mat.opacity = (1.0 - cyc) * (0.44 + nightF * 0.22);
    }
    if (fountainAnim.waterStreamMat) {
      fountainAnim.waterStreamMat.emissiveIntensity = 0.36 + duskF * 0.14 + nightF * 0.28 + Math.sin(t * 5.0) * 0.06;
    }
    if (fountainAnim.plumeOuterMat) {
      fountainAnim.plumeOuterMat.emissiveIntensity = 0.42 + duskF * 0.12 + nightF * 0.26 + Math.cos(t * 4.5) * 0.06;
    }
    if (fountainAnim.glowSpriteMat) {
      fountainAnim.glowSpriteMat.opacity = Math.min(0.42, (0.18 + duskF * 0.08 + nightF * 0.16) * (0.92 + 0.08 * Math.sin(t * 2.8)));
    }

    // 3. 远景雪庭雾带缓慢漂移与色温联动
    tmpCol.copy(mistDayCol);
    if (duskF > 0.01) tmpCol.lerp(mistDuskCol, duskF * 0.68);
    if (nightF > 0.01) tmpCol.lerp(mistNightCol, nightF * 0.74);

    const windBoost = 0.72 + wind * 1.45;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      r.mesh.position.x = sp.x + Math.sin(t * 0.16 * windBoost + sp.phase) * 3.4 + camX * 0.12;
      r.mesh.position.y = sp.y + Math.cos(t * 0.24 + sp.phase) * 0.28;
      r.mat.color.copy(tmpCol);
      const targetOp = sp.baseOp * (0.72 + fog * 1.3 + duskF * 0.24 + nightF * 0.18);
      r.mat.opacity = Math.min(0.34, targetOp + flash * 0.14);
    }

    // 4. 手绘钟塔尖顶晨曦与表盘暖金微辉呼吸（随主画幕视差同步微移，零偏飘）
    const bdShiftX = backdrop.mesh ? backdrop.mesh.position.x : 0;
    spireAuraGroup.position.x = SPIRE_BASE_X + bdShiftX;
    spireAuraGroup.position.y = 8.65 + Math.sin(t * 0.65) * 0.08;

    const beaconBoost = 0.55 + duskF * 0.42 + nightF * 0.72;
    const beaconPulse = 0.90 + 0.10 * Math.sin(t * 1.7);
    const fogMask = Math.max(0.45, 1.0 - fog * 0.35);
    if (spireHaloMat && spireHalo) {
      spireHaloMat.opacity = Math.min(0.48, 0.18 * beaconBoost * beaconPulse * fogMask + flash * 0.20);
      const hs = 6.2 + Math.sin(t * 1.1) * 0.40;
      spireHalo.scale.set(hs, hs, 1);
    }
    if (spireClockGlowMat) {
      spireClockGlowMat.opacity = Math.min(0.52, (0.10 + duskF * 0.28 + nightF * 0.42) * beaconPulse);
    }

    // 5. 透窗天光晕染精灵昼夜色温切换
    tmpCol.copy(winDayCol);
    if (duskF > 0.01) tmpCol.lerp(winDuskCol, duskF * 0.72);
    if (nightF > 0.01) tmpCol.lerp(winNightCol, nightF * 0.65);
    for (let i = 0; i < windowLightSprites.length; i++) {
      const item = windowLightSprites[i];
      const br = 0.90 + 0.10 * Math.sin(t * 1.2 + item.spec.phase);
      item.mat.color.copy(tmpCol);
      item.mat.opacity = Math.min(
        0.52,
        item.spec.baseOp * (0.55 + sunF * 0.55 + duskF * 0.45 + nightF * 0.28) * fogMask * br + flash * 0.25
      );
    }

    // 6. 窗外飘雪/冰晶与透窗体积微尘更新
    for (let i = 0; i < moteHandles.length; i++) {
      moteHandles[i].update(safeDt, t, e);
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
    dispose,
  };
}

return { "enhanceFar": enhanceFar };
  })(),
  near: (function(){
'use strict';
/**
 * js/world3d/layers/academy_cloister/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 哥特教学回廊 (academy_cloister) — 前景框景、中景解积木化与地坪水镜阴影精修层（Near Layer）
 *
 * 严格零 import 铁律：全部依赖由 enhanceNear(THREE, ctx, built) 注入，支持 ESM 与 file:// 双轨加载。
 * 核心层次（R2 + R3 + R4 + R7）：
 *   1. R2 前景电影级框景（z = 4.92 > walkBounds.maxZ = 2.6，留空中央通道与四机位 100% 通透）：
 *      - 4 跨宽幅斜角雪瓷哥特石拱框（H.createExtrudedGothicArch，中央主跨居中 x=-3.25、净宽 12.44m，
 *        柱墩严格对齐基底前柱 -22.75 / -9.75 / +3.25 / +16.25，确保 hero/near/props/far 四机位零遮挡）；
 *      - 严守冬日雪瓷蓝金配色：拱角垂挂覆霜冷银常春藤（ivy）与霜花冰藤（frostBloom），外柱脚点缀雪松丛（snowPine），
 *        严禁任何亮粉 cherry 叶簇；
 *      - 前景石柱内侧挂载阿斯拉统一校徽分支 GPT 织锦挂旗（H.createHeraldicBannerMesh），随寒风舒缓微摆，并铺设大教堂蓝紫彩玻投地光斑（H.createStainedGlassCaustics）。
 *   2. R3 中景主建筑立面解积木化：
 *      - 后壁 2 扇落地中庭拱窗（x=±3.95）、2 扇高处哥特花窗（x=±13.0）、5 扇雕花拱门（-18.2/-7.5/0/+7.5/+18.2）、
 *        4 处高墙盲拱间及东西端大拱门全部增补斜角哥特石拱券（H.createExtrudedGothicArch）；
 *      - 以纯净 carvedMarble / marble 与 plaster 微颗粒 PBR 贴图精修石雕齿饰、大理石护墙浮雕板、
 *        皇家蓝金纹章饰带与全部 20 根束柱柱脚/柱头线脚（彻底零砖缝斑马纹）。
 *   3. R4 地坪压条、窗下融雪水镜与全场接触阴影：
 *      - 长廊中央皇家蓝金嵌石步行道两侧增设低矮鎏金压边条与 5 扇拱门雪瓷门槛踏板；
 *      - 窗下与西拱门内侧点缀 3 处清浅融雪/窗露水镜（H.createWetPuddleMirror，支持主角踏水涟漪）；
 *      - 全场 20 根束柱、5 扇门阶、东西端拱墩、8 座花箱、4 张木长凳、风琴共鸣台、冰晶簇与前景拱墩
 *        全部铺设 H.createContactShadowDecal，彻底消除悬浮感。
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'academy_cloister_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -24,
    maxX: 24,
    minZ: -2.4,
    maxZ: 2.6,
  };
  // 严格置于可行走区与基底前栏杆(z=3.55)外侧（z = 4.92 > maxZ + 2.3），同时留出 props 镜头(z≈6.87)清晰通廊
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 2.32, 4.92);

  // 安全克隆共享 PBR 纹理以配置独立 repeat（绝不污染 worldTex 缓存实例）
  function cloneRepeatMap(tex, rx, ry) {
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
  const carvedMarbleTex = cloneRepeatMap(carvedMarbleRaw, 1, 1);
  const carvedMarbleArchTex = cloneRepeatMap(carvedMarbleRaw, 0.35, 0.35);

  const marbleNormal = cloneRepeatMap(worldTex && worldTex.normals ? worldTex.normals.marble : null, 1, 1);
  const marbleArchNormal = cloneRepeatMap(worldTex && worldTex.normals ? worldTex.normals.marble : null, 0.35, 0.35);
  const marbleBump = cloneRepeatMap(worldTex && worldTex.bumps ? worldTex.bumps.marble : null, 1, 1);
  const marbleArchBump = cloneRepeatMap(worldTex && worldTex.bumps ? worldTex.bumps.marble : null, 0.35, 0.35);
  const marbleRough = cloneRepeatMap(worldTex && worldTex.roughness ? worldTex.roughness.marble : null, 1, 1);
  const marbleArchRough = cloneRepeatMap(worldTex && worldTex.roughness ? worldTex.roughness.marble : null, 0.35, 0.35);

  const plasterNormal = cloneRepeatMap(worldTex && worldTex.normals ? worldTex.normals.plaster : null, 1, 1);
  const plasterArchNormal = cloneRepeatMap(worldTex && worldTex.normals ? worldTex.normals.plaster : null, 0.45, 0.45);
  const plasterBump = cloneRepeatMap(worldTex && worldTex.bumps ? worldTex.bumps.plaster : null, 1, 1);
  const plasterArchBump = cloneRepeatMap(worldTex && worldTex.bumps ? worldTex.bumps.plaster : null, 0.45, 0.45);
  const plasterRough = cloneRepeatMap(worldTex && worldTex.roughness ? worldTex.roughness.plaster : null, 1, 1);
  const plasterArchRough = cloneRepeatMap(worldTex && worldTex.roughness ? worldTex.roughness.plaster : null, 0.45, 0.45);

  const friezePlasterNormal = cloneRepeatMap(worldTex && worldTex.normals ? worldTex.normals.plaster : null, 12, 1);
  const friezePlasterBump = cloneRepeatMap(worldTex && worldTex.bumps ? worldTex.bumps.plaster : null, 12, 1);
  const friezePlasterRough = cloneRepeatMap(worldTex && worldTex.roughness ? worldTex.roughness.plaster : null, 12, 1);

  // 将斜角哥特拱券石材统一升级为纯净雪瓷大理石/灰泥微颗粒（彻底清除砖缝斑马纹）
  function refineArchToPureMarble(arch, { usePlaster = false } = {}) {
    if (!arch || !arch.stoneMat) return arch;
    const sm = arch.stoneMat;
    if (carvedMarbleArchTex && !usePlaster) sm.map = carvedMarbleArchTex;
    const nMap = usePlaster ? plasterArchNormal : marbleArchNormal;
    const bMap = usePlaster ? plasterArchBump : marbleArchBump;
    const rMap = usePlaster ? plasterArchRough : marbleArchRough;
    if (nMap) {
      sm.bumpMap = null;
      sm.normalMap = nMap;
      sm.normalScale = new THREE.Vector2(usePlaster ? 0.22 : 0.24, usePlaster ? 0.22 : 0.24);
    } else {
      sm.bumpMap = bMap || null;
      sm.bumpScale = 0.014;
    }
    sm.roughnessMap = rMap || null;
    sm.roughness = rMap ? (usePlaster ? 0.90 : 0.86) : 0.36;
    sm.metalness = 0.06;
    sm.needsUpdate = true;
    return arch;
  }

  // 安全为几何体烘焙垂直/凹槽环境光遮蔽（反塑料石雕核心工艺）
  function applyStoneAO(geo, opts = {}) {
    if (H && typeof H.applyVerticalCavityAO === 'function' && geo) {
      H.applyVerticalCavityAO(geo, {
        shadowColor: 0x586f96,
        maxDarken: 0.32,
        ...opts,
      });
    }
    return geo;
  }

  const ironNormal = cloneRepeatMap(worldTex && worldTex.normals ? worldTex.normals.iron : null, 2, 2);
  const ironRough = cloneRepeatMap(worldTex && worldTex.roughness ? worldTex.roughness.iron : null, 2, 2);

  // 共享雪瓷 / 皇家蓝 / 锻金 / 覆雪 PBR 纯净微颗粒材质库（全程零 ashlar 砖缝）
  const mats = {
    marbleTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdfe9f7,
      ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.24, 0.24) }
        : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.015 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: marbleRough ? 0.88 : 0.46,
      metalness: 0.07,
    })),
    marbleTrimAO: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0eaf8,
      ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.26, 0.26) }
        : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.015 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: marbleRough ? 0.90 : 0.50,
      metalness: 0.06,
      vertexColors: true,
    })),
    plasterFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6effa,
      ...(friezePlasterNormal ? { normalMap: friezePlasterNormal, normalScale: new THREE.Vector2(0.22, 0.22) }
        : (friezePlasterBump ? { bumpMap: friezePlasterBump, bumpScale: 0.014 } : {})),
      ...(friezePlasterRough ? { roughnessMap: friezePlasterRough } : {}),
      roughness: friezePlasterRough ? 0.90 : 0.60,
      metalness: 0.05,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf3f7fe,
      ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.24, 0.24) }
        : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.016 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: marbleRough ? 0.86 : 0.42,
      metalness: 0.06,
    })),
    marbleReliefAO: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f7fe,
      ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.26, 0.26) }
        : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.016 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: marbleRough ? 0.90 : 0.48,
      metalness: 0.05,
      vertexColors: true,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdfe9f7,
      ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
      ...(plasterNormal ? { normalMap: plasterNormal, normalScale: new THREE.Vector2(0.22, 0.22) }
        : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.016 } : {})),
      ...(plasterRough ? { roughnessMap: plasterRough } : (marbleRough ? { roughnessMap: marbleRough } : {})),
      roughness: (plasterRough || marbleRough) ? 0.88 : 0.46,
      metalness: 0.06,
    })),
    marblePlinthAO: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdfe9f7,
      ...(carvedMarbleTex ? { map: carvedMarbleTex } : {}),
      ...(plasterNormal ? { normalMap: plasterNormal, normalScale: new THREE.Vector2(0.24, 0.24) }
        : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.016 } : {})),
      ...(plasterRough ? { roughnessMap: plasterRough } : (marbleRough ? { roughnessMap: marbleRough } : {})),
      roughness: (plasterRough || marbleRough) ? 0.92 : 0.52,
      metalness: 0.06,
      vertexColors: true,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1649bd,
      roughness: 0.36,
      metalness: 0.20,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8b15a,
      ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
      ...(ironRough ? { roughnessMap: ironRough } : {}),
      roughness: ironRough ? 0.42 : 0.32,
      metalness: 0.90,
      envMapIntensity: 1.35,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc29848,
      ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.34, 0.34) } : {}),
      roughness: 0.36,
      metalness: 0.86,
      envMapIntensity: 1.25,
    })),
    ironBracket: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e2b42,
      roughness: 0.42,
      metalness: 0.80,
    })),
    snowCap: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      roughness: 0.68,
      metalness: 0.02,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.05,
    })),
  };

  const foliageClusters = [];
  const gothicArches = [];
  const drapedBanners = [];
  const stainedCaustics = [];
  const wetPuddles = [];
  const contactShadows = [];

  function addContactShadow(x, z, w, d, opacity = 0.40, { shape = 'oval', y = 0.009, rotY = 0, color = 0x101c34 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, color, shape });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    contactShadows.push({ decal, baseOp: opacity });
    return decal;
  }

  // ==========================================================================
  // 一、R2 前景电影级对称框景（z = 4.92，严格以 x = 0.0 轴对称，外缘柱位于 ±6.50 / ±19.50，
  //     彻底消灭右侧 x = +3.25 巨型方柱墓碑、漂浮白雪垫、乐高蓝条与穿模灌木，100% 让出三扇大门与门牌！）
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'academy_cloister_foreground_frame';
  group.add(fgGroup);

  const fgArchSpecs = [
    { x: -13.0, width: 12.10 }, // 柱中心严格落于 -19.50 与 -6.50
    { x: 0.0,   width: 12.10 }, // 黄金轴对称中央主跨：柱中心严格落于 -6.50 与 +6.50（hero 视野外缘，零遮挡！）
    { x: 13.0,  width: 12.10 }, // 柱中心严格落于 +6.50 与 +19.50
  ];

  for (let i = 0; i < fgArchSpecs.length; i++) {
    const sp = fgArchSpecs[i];
    const arch = refineArchToPureMarble(H.createExtrudedGothicArch(tracker, {
      width: sp.width,
      height: 8.65,
      frameWidth: 0.45,
      depth: 0.52,
      springRatio: 0.64,
      color: 0xf2f7fe,
      accentColor: 0xe5c16b,
      tracery: false,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    }));
    arch.position.set(sp.x, 0, frontArchZ);
    fgGroup.add(arch);
    gothicArches.push(arch);
  }

  // 前景外缘对称雪瓷哥特簇柱（注入 H.applyVerticalCavityAO 反塑料凹槽层次，仅在视野外缘优雅收框！）
  const fgPierXs = [-19.50, -6.50, 6.50, 19.50];
  const fgPlinthFootGeo = applyStoneAO(tracker.geo(new THREE.BoxGeometry(1.16, 0.16, 0.96)), {
    bottomBand: 0.45, bottomStrength: 0.26, downwardStrength: 0.18,
  });
  const fgPlinthDieGeo = applyStoneAO(tracker.geo(new THREE.BoxGeometry(1.00, 0.58, 0.84)), {
    bottomBand: 0.22, bottomStrength: 0.20, topBand: 0.20, topStrength: 0.18, downwardStrength: 0.18,
  });
  const fgPlinthCapGeo = applyStoneAO(tracker.geo(new THREE.BoxGeometry(1.10, 0.10, 0.92)), {
    bottomBand: 0.40, bottomStrength: 0.24, downwardStrength: 0.26,
  });
  const fgShaftGeo = applyStoneAO(tracker.geo(new THREE.CylinderGeometry(0.28, 0.30, 5.20, 16)), {
    bottomBand: 0.14, bottomStrength: 0.20, topBand: 0.14, topStrength: 0.22,
  });
  const fgSubGeo = applyStoneAO(tracker.geo(new THREE.CylinderGeometry(0.11, 0.12, 5.15, 10)), {
    bottomBand: 0.14, bottomStrength: 0.18, topBand: 0.14, topStrength: 0.20,
  });
  const fgRingGeo = tracker.geo(new THREE.TorusGeometry(0.34, 0.032, 8, 20));
  const fgCapGeo = applyStoneAO(tracker.geo(new THREE.CylinderGeometry(0.46, 0.30, 0.46, 8)), {
    bottomBand: 0.30, bottomStrength: 0.26, topBand: 0.16, topStrength: 0.14, downwardStrength: 0.28,
  });

  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const pFoot = new THREE.Mesh(fgPlinthFootGeo, mats.marblePlinthAO);
    pFoot.position.set(px, 0.08, frontArchZ);
    const pDie = new THREE.Mesh(fgPlinthDieGeo, mats.marbleReliefAO);
    pDie.position.set(px, 0.45, frontArchZ);
    const pCap = new THREE.Mesh(fgPlinthCapGeo, mats.marbleTrimAO);
    pCap.position.set(px, 0.79, frontArchZ);
    const pShaft = new THREE.Mesh(fgShaftGeo, mats.marbleReliefAO);
    pShaft.position.set(px, 3.44, frontArchZ);
    const pHead = new THREE.Mesh(fgCapGeo, mats.marbleReliefAO);
    pHead.rotation.y = Math.PI / 8;
    pHead.position.set(px, 6.18, frontArchZ);
    const pRing = new THREE.Mesh(fgRingGeo, mats.gold);
    pRing.rotation.x = Math.PI * 0.5;
    pRing.position.set(px, 5.96, frontArchZ);
    fgGroup.add(pFoot, pDie, pCap, pShaft, pHead, pRing);

    [[0.21, 0], [-0.21, 0], [0, 0.21], [0, -0.21]].forEach(([ox, oz]) => {
      const sub = new THREE.Mesh(fgSubGeo, mats.marbleReliefAO);
      sub.position.set(px + ox, 3.44, frontArchZ + oz);
      fgGroup.add(sub);
    });

    addContactShadow(px, frontArchZ, 1.52, 1.18, 0.36, { shape: 'rect', y: 0.009 });
  }

  // 前景顶部连续雪瓷哥特檐口与香槟金细线（高悬于 y = 8.65+，完全不压低视野）
  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(52.0, 0.76, 0.64)), mats.plasterFrieze);
  fgFrieze.position.set(0, 8.95, frontArchZ);
  const fgGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(52.0, 0.065, 0.70)), mats.gold);
  fgGoldFillet.position.set(0, 8.56, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldFillet);

  // 外缘对称耐寒柔和低矮雪松冬丛（外移至 ±7.95 / ±20.95、z = frontArchZ + 1.04 并收束尺度，100% 脱离前景柱墩 ±6.50 / ±19.50！）
  const fgBushSpecs = [
    { x: -7.95,  z: frontArchZ + 1.04, style: 'mapleBlue', w: 1.48, h: 1.08, d: 1.08, layers: 6, color: 0xe6f4ff, seed: 307 },
    { x: 7.95,   z: frontArchZ + 1.04, style: 'mapleBlue', w: 1.48, h: 1.08, d: 1.08, layers: 6, color: 0xe6f4ff, seed: 313 },
    { x: -20.95, z: frontArchZ + 1.04, style: 'oak',       w: 1.56, h: 1.15, d: 1.12, layers: 6, color: 0xdcf0e6, seed: 331 },
    { x: 20.95,  z: frontArchZ + 1.04, style: 'oak',       w: 1.56, h: 1.15, d: 1.12, layers: 6, color: 0xdcf0e6, seed: 337 },
  ];
  for (let i = 0; i < fgBushSpecs.length; i++) {
    const b = fgBushSpecs[i];
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: b.style,
      width: b.w,
      height: b.h,
      depth: b.d,
      layers: b.layers,
      color: b.color,
      swayAmp: 0.028,
      withShadow: false,
      seed: b.seed,
    });
    bush.position.set(b.x, 0, b.z);
    fgGroup.add(bush);
    foliageClusters.push(bush);
  }

  // 1.3 前景外缘柱内侧 4 面绝不雷同的 GPT 阿斯拉学院分支挂旗（前出至 z = frontArchZ - 0.56，彻底脱离前景柱附柱零擦挂！）
  const bracketArmGeo = tracker.geo(new THREE.BoxGeometry(0.064, 0.064, 0.50));
  const bracketBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.42, 6));
  const fgBannerSpecs = [
    { x: -19.50, y: 6.00, z: frontArchZ - 0.56, ry: 0.05,  w: 0.76, h: 1.54, key: 'banner_asra_dorm',   fringe: false, phase: 3.1 },
    { x: -6.50,  y: 6.00, z: frontArchZ - 0.56, ry: 0.06,  w: 0.76, h: 1.54, key: 'banner_asra_combat', fringe: true,  phase: 0.4 },
    { x: 6.50,   y: 6.00, z: frontArchZ - 0.56, ry: -0.06, w: 0.76, h: 1.54, key: 'banner_asra_ice',    fringe: true,  phase: 1.9 },
    { x: 19.50,  y: 6.00, z: frontArchZ - 0.56, ry: -0.05, w: 0.88, h: 1.38, key: 'banner_asra_grand',  fringe: true,  phase: 4.5 },
  ];
  for (let i = 0; i < fgBannerSpecs.length; i++) {
    const bs = fgBannerSpecs[i];
    const mount = new THREE.Group();
    mount.position.set(bs.x, bs.y, bs.z);
    mount.rotation.y = bs.ry;

    const arm = new THREE.Mesh(bracketArmGeo, mats.ironBracket);
    arm.position.set(0, 0.032, 0.25);
    const brace = new THREE.Mesh(bracketBraceGeo, mats.ironBracket);
    brace.position.set(0, -0.115, 0.23);
    brace.rotation.x = -0.68;
    mount.add(arm, brace);

    const banner = H.createHeraldicBannerMesh(tracker, {
      textureKey: bs.key,
      width: bs.w,
      height: bs.h,
      hemStyle: 'straight',
      pleats: 3,
      foldDepth: 0.056,
      withRod: true,
      withFringe: bs.fringe,
      withBrackets: false,
      goldColor: 0xd8b15a,
      anchor: 'top',
    });
    mount.add(banner);
    fgGroup.add(mount);
    drapedBanners.push({ banner, phase: bs.phase, strengthScale: 0.82 });
  }

  // ==========================================================================
  // 二、R3 中景主建筑立面解积木化（斜角尖拱券 + PBR 浮雕石雕 + 皇家蓝金纹章饰带）
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'academy_cloister_midground_architecture';
  group.add(midGroup);

  // 2.1 两扇真透景落地中庭高窗（x = -3.95, +3.95）窗台滴水线精修（拱框与四叶窗花已由 academy_cloister.js 高精度单一生成，零双拱重影！）
  [-3.95, 3.95].forEach((wx) => {
    const sillBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.44, 0.055, 0.52)), mats.royalBlue);
    sillBlue.position.set(wx, 1.13, -3.72);
    const sillGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.48, 0.028, 0.54)), mats.gold);
    sillGold.position.set(wx, 1.31, -3.71);
    midGroup.add(sillBlue, sillGold);
  });

  // 2.2 两扇高处哥特花窗（x = -13.0, +13.0，已删除与基底 H.createGothicWindow 错位互插的冗余 hiArch，仅保留精致雪瓷窗台滴水线！）
  [-13.0, 13.0].forEach((wx) => {
    const hiSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.30, 0.11, 0.28)), mats.marbleTrim);
    hiSill.position.set(wx, 4.92, -3.56);
    const hiGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 0.032, 0.30)), mats.gold);
    hiGold.position.set(wx, 4.85, -3.55);
    midGroup.add(hiSill, hiGold);
  });

  // 2.3 5 扇后壁拱门已由 academy_cloister.js 统一构建 40 段三阶雪瓷哥特尖拱，此处仅登记坐标供门槛与接触影对齐（同步 ±18.45, w=2.34！）
  const doorArchSpecs = [
    { x: -18.45, w: 2.34 },
    { x: -7.5,   w: 2.12 },
    { x: 0.0,    w: 2.24 },
    { x: 7.5,    w: 2.12 },
    { x: 18.45,  w: 2.34 },
  ];

  // 2.4 东西端宏伟哥特端拱门已由 academy_cloister.js 单一高精度双弧尖拱构建，此处不再叠加重复 endArch，彻底消除端拱重影与切穿门牌！

  // 2.5 后壁高段空墙处浅浮雕哥特盲拱（收束至 x = ±24.75, w = 1.92 严保两端簇柱与端拱净距，并在内框清晰承托端旗！）
  const blindArchSpecs = [
    { x: -24.75, y: 4.55, w: 1.92, h: 2.45 },
    { x: 24.75,  y: 4.55, w: 1.92, h: 2.45 },
  ];
  for (let i = 0; i < blindArchSpecs.length; i++) {
    const ba = blindArchSpecs[i];
    const blind = refineArchToPureMarble(H.createExtrudedGothicArch(tracker, {
      width: ba.w,
      height: ba.h,
      frameWidth: 0.15,
      depth: 0.10,
      springRatio: 0.56,
      color: 0xe2ecf8,
      accentColor: 0xe5c16b,
      tracery: true,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    }), { usePlaster: true });
    blind.position.set(ba.x, ba.y, -3.74);
    midGroup.add(blind);
  }

  // 2.6 后壁顶檐哥特石雕齿饰与皇家蓝金纹章饰带（InstancedMesh 单批次高效渲染）
  {
    const dentilXs = [];
    for (let dx = -25.8; dx <= 25.81; dx += 0.58) {
      dentilXs.push(dx);
    }
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.15, 0.16, 0.20));
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.marbleTrim, dentilXs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentilXs.length; i++) {
      dummy.position.set(dentilXs[i], 7.50, -3.56);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentilInst);

    // 顶檐皇家蓝纹章饰带 + 香槟金菱形浮雕星点
    const blueFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(56.6, 0.18, 0.26)), mats.royalBlue);
    blueFrieze.position.set(0, 7.30, -3.65);
    midGroup.add(blueFrieze);

    const starXs = [];
    for (let sx = -24.5; sx <= 24.51; sx += 1.75) starXs.push(sx);
    const starGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
    const starInst = new THREE.InstancedMesh(starGeo, mats.gold, starXs.length);
    for (let i = 0; i < starXs.length; i++) {
      dummy.position.set(starXs[i], 7.30, -3.50);
      dummy.scale.set(1.0, 1.25, 0.45);
      dummy.updateMatrix();
      starInst.setMatrixAt(i, dummy.matrix);
    }
    starInst.instanceMatrix.needsUpdate = true;
    midGroup.add(starInst);
  }

  // 2.7 后壁无门段雪瓷大理石护墙浮雕嵌板（精准收束于相邻簇柱墩之间，彻底消除嵌板端头插进 ±9.75 / ±16.25 柱墩！）
  const dadoPanels = [
    { x: -24.75, w: 1.90 },
    { x: -14.70, w: 1.66 },
    { x: -11.95, w: 2.05 },
    { x: 11.20,  w: 1.15 },
    { x: 14.70,  w: 1.66 },
    { x: 24.75,  w: 1.90 },
  ];
  const studGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));
  for (let i = 0; i < dadoPanels.length; i++) {
    const dp = dadoPanels[i];
    const outer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dp.w, 0.84, 0.05)), mats.marblePlinth);
    outer.position.set(dp.x, 0.62, -3.62);
    const inner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dp.w - 0.16, 0.66, 0.06)), mats.marbleRelief);
    inner.position.set(dp.x, 0.62, -3.612);
    const inlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dp.w - 0.34, 0.05, 0.066)), mats.royalBlue);
    inlay.position.set(dp.x, 0.62, -3.606);
    midGroup.add(outer, inner, inlay);

    const hx = (dp.w - 0.24) * 0.5;
    [[-hx, 0.26], [hx, 0.26], [-hx, -0.26], [hx, -0.26]].forEach(([ox, oy]) => {
      const stud = new THREE.Mesh(studGeo, mats.gold);
      stud.position.set(dp.x + ox, 0.62 + oy, -3.578);
      midGroup.add(stud);
    });
  }

  // 全部 20 根主束柱增补皇家蓝/香槟金柱头箍环（删除原与高台墩冲突的柱脚方领 collarBaseGeo！）
  const allPillarXs = [-27.6, -22.75, -16.25, -9.75, -3.25, 3.25, 9.75, 16.25, 22.75, 27.6];
  const capBlueRingGeo = tracker.geo(new THREE.TorusGeometry(0.35, 0.032, 8, 22));
  const capGoldRingGeo = tracker.geo(new THREE.TorusGeometry(0.41, 0.020, 8, 22));

  for (let i = 0; i < allPillarXs.length; i++) {
    const px = allPillarXs[i];
    [-3.45, 3.55].forEach((pz) => {
      const blueRing = new THREE.Mesh(capBlueRingGeo, mats.royalBlue);
      blueRing.rotation.x = Math.PI * 0.5;
      blueRing.position.set(px, 6.24, pz);
      const goldRing = new THREE.Mesh(capGoldRingGeo, mats.gold);
      goldRing.rotation.x = Math.PI * 0.5;
      goldRing.position.set(px, 6.74, pz);
      midGroup.add(blueRing, goldRing);
    });
  }

  // ==========================================================================
  // 三、R4 地坪压条精修、窗下融雪/窗露水镜（H.createWetPuddleMirror）与全场接触阴影
  // ==========================================================================
  const floorPolishGroup = new THREE.Group();
  floorPolishGroup.name = 'academy_cloister_floor_trim_and_puddles';
  group.add(floorPolishGroup);

  // 3.1 长廊中央皇家蓝金嵌石步行道两侧超低矮鎏金压边条与星纹铜扣（高度 <= 0.026m，绝对不绊脚挡路）
  const edgeRailGeo = tracker.geo(new THREE.BoxGeometry(49.6, 0.018, 0.055));
  const edgeBlueGeo = tracker.geo(new THREE.BoxGeometry(49.6, 0.014, 0.11));
  [-1.18, 1.38].forEach((rz) => {
    const goldStrip = new THREE.Mesh(edgeRailGeo, mats.antiqueBrass);
    goldStrip.position.set(0, 0.011, rz);
    const blueEdge = new THREE.Mesh(edgeBlueGeo, mats.royalBlue);
    blueEdge.position.set(0, 0.009, rz + (rz < 0 ? -0.06 : 0.06));
    floorPolishGroup.add(goldStrip, blueEdge);
  });

  // 沿压边条每隔 3.25m 点缀低矮黄铜菱钉锚座（InstancedMesh）
  {
    const rivetXs = [];
    for (let rx = -22.75; rx <= 22.76; rx += 3.25) rivetXs.push(rx);
    const rivetGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.068, 0.018, 8));
    const rivetInst = new THREE.InstancedMesh(rivetGeo, mats.gold, rivetXs.length * 2);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < rivetXs.length; i++) {
      for (const rz of [-1.18, 1.38]) {
        dummy.position.set(rivetXs[i], 0.015, rz);
        dummy.rotation.set(0, Math.PI / 8, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        rivetInst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    rivetInst.instanceMatrix.needsUpdate = true;
    floorPolishGroup.add(rivetInst);
  }

  // 5 扇后壁拱门门槛雪瓷精雕石阶压条
  doorArchSpecs.forEach((da) => {
    const brassNos = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(da.w + 0.66, 0.022, 0.06)),
      mats.gold
    );
    brassNos.position.set(da.x, 0.145, -3.08);
    floorPolishGroup.add(brassNos);
  });

  // 3.2 极薄贴地大理石八角几何嵌花（压平融进地砖纹理，彻底告别凸起“塑料杯垫”！）
  const inlaySlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b588c,
    roughness: 0.56,
    metalness: 0.08,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  const inlayMarbleFlushMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbd8ea,
    roughness: 0.46,
    metalness: 0.04,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const inlayBrassFlushMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc29e52,
    roughness: 0.42,
    metalness: 0.78,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const medallionXs = [-3.95, 3.95, -18.2, 18.2];
  const outerOctRingGeo = tracker.geo(new THREE.RingGeometry(0.76, 0.88, 8));
  const innerOctRingGeo = tracker.geo(new THREE.RingGeometry(0.46, 0.75, 8));
  const innerStarGeo = tracker.geo(new THREE.CircleGeometry(0.38, 4));
  const centerDotGeo = tracker.geo(new THREE.CircleGeometry(0.10, 8));
  for (let i = 0; i < medallionXs.length; i++) {
    const mx = medallionXs[i];
    const mg = new THREE.Group();
    mg.position.set(mx, 0.003, -0.35);
    const outer = new THREE.Mesh(outerOctRingGeo, inlaySlateMat);
    outer.rotation.set(-Math.PI * 0.5, 0, Math.PI / 8);
    const mid = new THREE.Mesh(innerOctRingGeo, inlayMarbleFlushMat);
    mid.rotation.set(-Math.PI * 0.5, 0, Math.PI / 8);
    mid.position.y = 0.0005;
    const starA = new THREE.Mesh(innerStarGeo, inlaySlateMat);
    starA.rotation.set(-Math.PI * 0.5, 0, 0);
    starA.position.y = 0.001;
    const starB = new THREE.Mesh(innerStarGeo, inlayBrassFlushMat);
    starB.rotation.set(-Math.PI * 0.5, 0, Math.PI / 4);
    starB.position.y = 0.0014;
    const core = new THREE.Mesh(centerDotGeo, inlaySlateMat);
    core.rotation.x = -Math.PI * 0.5;
    core.position.y = 0.0018;
    mg.add(outer, mid, starA, starB, core);
    floorPolishGroup.add(mg);
  }

  // 3.25 大教堂蓝紫彩玻投地光斑（H.createStainedGlassCaustics · cathedral_violet，柔和韵律且绝不洗白主角靴影！）
  if (typeof H.createStainedGlassCaustics === 'function') {
    const centerCaustics = H.createStainedGlassCaustics(tracker, {
      palette: 'cathedral_violet',
      width: 16.4,
      length: 5.2,
      skewX: 0.30,
      opacity: 0.42,
      windowCount: 4,
      elevation: 0.015,
    });
    centerCaustics.position.set(0.0, 0, 0.15);
    floorPolishGroup.add(centerCaustics);
    stainedCaustics.push(centerCaustics);

    // 东西两翼延续大教堂哥特尖拱蓝紫光带，保持 56m 长廊连贯圣光韵律
    [-16.2, 16.2].forEach((cx) => {
      const wingCaustics = H.createStainedGlassCaustics(tracker, {
        palette: 'cathedral_violet',
        width: 14.4,
        length: 5.2,
        skewX: 0.30,
        opacity: 0.46,
        windowCount: 3,
        elevation: 0.015,
      });
      wingCaustics.position.set(cx, 0, 0.15);
      floorPolishGroup.add(wingCaustics);
      stainedCaustics.push(wingCaustics);
    });
  }

  // 3.3 全场既有与新增落地物件接触阴影（克制柔和，零门下灰菱形脏贴片！）
  for (let i = 0; i < allPillarXs.length; i++) {
    const px = allPillarXs[i];
    addContactShadow(px, -3.45, 1.48, 1.42, 0.36, { shape: 'rect', y: 0.008 });
    addContactShadow(px, 3.55,  1.48, 1.42, 0.36, { shape: 'rect', y: 0.008 });
  }

  // 5 扇后壁拱门门阶底座柔和贴地影
  doorArchSpecs.forEach((da) => {
    addContactShadow(da.x, -3.48, da.w + 0.92, 0.72, 0.24, { shape: 'rect', y: 0.007 });
  });

  // 东西端大拱门两侧厚重石墩阴影（同步外移至 ±28.92）
  [-28.92, 28.92].forEach((ex) => {
    addContactShadow(ex, -3.25, 1.75, 2.75, 0.38, { shape: 'rect', y: 0.009 });
    addContactShadow(ex, 3.25,  1.75, 2.75, 0.38, { shape: 'rect', y: 0.009 });
  });

  // 8 座对称冬阳花箱底座阴影（同步 academy_cloister.js 对称坐标！）
  const basePlanters = [
    [-19.5, 3.02], [-13.0, 3.02], [-7.65, 3.02], [-5.18, 2.92],
    [5.18,  2.92], [7.65,  3.02], [13.0,  3.02], [19.5,  3.02],
  ];
  for (let i = 0; i < basePlanters.length; i++) {
    addContactShadow(basePlanters[i][0], basePlanters[i][1], 2.02, 0.96, 0.36, { shape: 'rect', y: 0.009 });
  }

  // 4 张后壁古典木长凳主体落影 + 左右铸铁凳脚独立贴地 Contact AO（与 academy_cloister.js ±14.55 / -4.72 / 4.82 坐标 100% 同步！）
  [
    { x: -14.55, z: -2.72, w: 2.24, footOff: 0.71 },
    { x: -4.72,  z: -2.74, w: 1.74, footOff: 0.57 },
    { x: 4.82,   z: -2.74, w: 1.74, footOff: 0.57 },
    { x: 14.55,  z: -2.72, w: 2.24, footOff: 0.71 },
  ].forEach((b) => {
    addContactShadow(b.x, b.z, b.w, 1.02, 0.34, { shape: 'rect', y: 0.009 });
    addContactShadow(b.x - b.footOff, b.z + 0.02, 0.34, 0.66, 0.34, { shape: 'oval', y: 0.010, color: 0x0d162a });
    addContactShadow(b.x + b.footOff, b.z + 0.02, 0.34, 0.66, 0.34, { shape: 'oval', y: 0.010, color: 0x0d162a });
  });

  // 风琴柱廊魔导音叉共鸣台底座阴影（已彻底清除原右门角 3 灰锥的 2 块幽灵阴影）
  addContactShadow(3.8, 1.85, 1.18, 1.18, 0.36, { shape: 'oval', y: 0.009 });

  // 前后墙实墙段踢脚台沿柔和环境光遮蔽暗带（严格避开 5 扇大门洞口！）
  [[-24.2, 8.2], [-12.7, 7.2], [-3.8, 4.4], [3.8, 4.4], [12.7, 7.2], [24.2, 8.2]].forEach(([sx, sw]) => {
    addContactShadow(sx, -3.38, sw, 0.36, 0.22, { shape: 'rect', y: 0.006 });
  });
  for (let i = 0; i < 8; i++) {
    const segX = -21.0 + i * 6.0;
    addContactShadow(segX, 3.36, 5.4, 0.36, 0.22, { shape: 'rect', y: 0.006 });
  }

  // ==========================================================================
  // 四、每帧动态联动 update(dt, elapsed, env) 与零泄漏 dispose()
  // ==========================================================================
  let lastPlayerX = null;
  let lastPlayerZ = null;
  let frameTick = 0;

  function update(dt, elapsed, env = {}) {
    const t = elapsed || 0;
    const e = env || {};
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.25;
    const sunF = typeof e.sunFactor === 'number' ? e.sunFactor : 1.0;
    const flash = typeof e.lightningFlash === 'number' ? e.lightningFlash : 0.0;

    // 1. 前景覆霜常春藤、冰霜花蔓与雪松丛微风摇曳
    for (let i = 0; i < foliageClusters.length; i++) {
      foliageClusters[i].update(t, e);
    }

    // 2. 哥特拱券更新（如含彩窗/材质响应）
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(t, e);
    }

    // 3. 前景皇家蓝金垂旗错相缓摆（软件渲染隔帧节流，首帧全量同步）
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    const bannerStrength = 0.36 + wind * 1.35;
    for (let i = start; i < drapedBanners.length; i += stride) {
      const item = drapedBanners[i];
      item.banner.sway(t + item.phase, bannerStrength * item.strengthScale);
    }
    frameTick++;

    // 4. 大教堂蓝紫彩玻投地光斑昼夜色温呼吸联动
    for (let i = 0; i < stainedCaustics.length; i++) {
      stainedCaustics[i].update(t, e);
    }

    // 5. 融雪/窗露水光镜面天色反射 + 主角踏水动态涟漪
    const hasPlayer = typeof e.playerX === 'number' && typeof e.playerZ === 'number';
    const playerMoved =
      hasPlayer &&
      (lastPlayerX === null || Math.hypot(e.playerX - lastPlayerX, e.playerZ - lastPlayerZ) > 0.04);

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      wp.puddle.update(t, e);
      if (playerMoved && t - wp.lastStepTime > 0.34) {
        const dx = e.playerX - wp.x;
        const dz = e.playerZ - wp.z;
        const lx = dx * wp.cosR - dz * wp.sinR;
        const lz = dx * wp.sinR + dz * wp.cosR;
        const normSq = (lx * lx) / (wp.rx * wp.rx) + (lz * lz) / (wp.rz * wp.rz);
        if (normSq < 0.88) {
          wp.puddle.triggerRipple(lx, lz);
          wp.lastStepTime = t;
        }
      }
    }
    if (hasPlayer) {
      lastPlayerX = e.playerX;
      lastPlayerZ = e.playerZ;
    }

    // 6. 全场接触阴影随昼夜亮度微调，雪帽响应雷电微光
    const shadowScale = 0.74 + 0.26 * sunF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shadowScale);
    }
    mats.snowCap.emissiveIntensity = 0.05 + flash * 0.42;
  }

  function dispose() {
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
function enhanceProps(THREE, ctx, built) {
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

return { "enhanceProps": enhanceProps };
  })()
};
})(window);
