/**
 * js/world3d/layers/clocktower/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 钟塔顶层观风台 — 英雄级细致物品景、烟火微细节与微交互层（Props Layer · R5/R6/R7/R8）
 *
 * 规范铁律：
 *   - 严禁任何 import 语句，纯 LF 行尾；仅导出 enhanceProps(THREE, ctx, built)
 *   - 无 DOM 环境下 Canvas 纹理安全返回 null，确保 Node 运行态冒烟零报错
 *   - 严格控制新增 PointLight 总计 <= 2（且 isSoftware 时自动关闭为 0）
 *   - 严格冬日雪瓷配色（雪瓷白 / 皇家蓝 / 冰青 / 淡紫风铃草 / 香槟金 / 霜绿），杜绝突兀亮粉
 *   - 可逆替换右侧橘猫陶盆上的低模 DodecahedronGeometry 猫薄荷球为精细植物叶簇，dispose() 100% 复原
 *   - 新增 2 处原著轻小说感 [E] 微交互严格落于 walkBounds 内，与所有既有出口/交互/出生点间距 >= 2.75m
 */

const ASTROLABE_NOTES = [
  '轻轻拨动黄铜黄道环，刻度尺咔哒停在正北偏西——顺着铜镜望去，云海尽头那七座落着晚霞的雪峰，再往北翻过山口，便是维斯特利亚家的领地。',
  '冰晶天球心随齿轮微颤泛起淡蓝清辉。站在百米高空俯瞰整座阿斯拉的尖顶与灯火，课业与王都那些纷扰似乎都被高空风吹得很远了。',
  '把折光铜镜微微调低半格，恰好能看清下方星穹图书馆的青瓦飞檐与中庭小径——平时走惯了的校园，从云端望下去倒像一方精致的微缩庭院。',
  '黄昏的高空风带着北境雪峰的清冽气息。转动一圈子午环听完铜齿轻响，便顺手收拢袖口，转身去右阶替晒暖的橘猫挡一会儿风。',
];

const BELLFLOWER_LETTER_NOTES = [
  '掀开压在纸角的青灰小石子，淡蓝信笺上字迹清隽：“五点半的风最柔，若赶在钟声敲响前带一壶薄荷热茶上来，右阶那只橘猫会赏脸蹭你的靴尖。”',
  '石台边的雪瓷瓶里插着几枝刚采的高山风铃草，花瓣在风里微微晃动。旁边的手札夹页里夹了半片干枯枫叶，像是哪位前辈留给后来人的偷闲指南。',
  '端起雪瓷银边茶杯啜了一口尚带余温的薄荷白花茶，热气被风吹散成薄薄一缕。能这样什么也不必操心地吹着晚风、偶尔逗逗猫，正是我最想要的生活。',
  '翻过信笺背面，右下角画了一只圆滚滚的橘猫剪影，旁边批着行小字：“别把鱼干全藏在风衣口袋里，它会顺着香味一路跟到螺旋铁梯口。”',
];

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 程序化黄铜浑天仪黄道刻度环带贴图（无 DOM 自动返回 null） */
function createZodiacBandTex(THREE, tracker) {
  const w = 512;
  const h = 96;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#c7973e');
  bg.addColorStop(0.5, '#f1cf77');
  bg.addColorStop(1.0, '#a67628');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 上下深古铜细线
  g.strokeStyle = '#3b240c';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 10); g.lineTo(w, 10);
  g.moveTo(0, h - 10); g.lineTo(w, h - 10);
  g.stroke();

  // 72 等分黄道度刻度
  for (let i = 0; i < 72; i++) {
    const x = (i / 72) * w;
    const major = i % 6 === 0;
    g.strokeStyle = major ? '#2a1807' : 'rgba(59, 36, 12, 0.72)';
    g.lineWidth = major ? 2.4 : 1.2;
    const len = major ? 18 : 10;
    g.beginPath();
    g.moveTo(x, 10); g.lineTo(x, 10 + len);
    g.moveTo(x, h - 10); g.lineTo(x, h - 10 - len);
    g.stroke();
  }

  // 十二宫纯几何星象菱标与圆点刻符（零罗马数字与字母）
  g.fillStyle = '#241406';
  g.strokeStyle = '#3b240c';
  g.lineWidth = 1.6;
  for (let i = 0; i < 12; i++) {
    const cx = ((i + 0.5) / 12) * w;
    const cy = h * 0.5;
    if (i % 3 === 0) {
      // 四正宫：精雕四角星芒
      g.beginPath();
      g.moveTo(cx, cy - 11);
      g.lineTo(cx + 3.5, cy - 3.5);
      g.lineTo(cx + 11, cy);
      g.lineTo(cx + 3.5, cy + 3.5);
      g.lineTo(cx, cy + 11);
      g.lineTo(cx - 3.5, cy + 3.5);
      g.lineTo(cx - 11, cy);
      g.lineTo(cx - 3.5, cy - 3.5);
      g.closePath();
      g.fill();
    } else if (i % 2 === 0) {
      // 偶宫：实心菱形 + 双小星点
      g.beginPath();
      g.moveTo(cx, cy - 8);
      g.lineTo(cx + 7, cy);
      g.lineTo(cx, cy + 8);
      g.lineTo(cx - 7, cy);
      g.closePath();
      g.fill();
    } else {
      // 奇宫：空心双环星印
      g.beginPath();
      g.arc(cx, cy, 7, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.arc(cx, cy, 2.5, 0, Math.PI * 2);
      g.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 程序化风铃草信笺羊皮纸贴图（淡蓝花饰 + 原神/枫丹风花体书信 + 绯红蜡印，无 DOM 安全返回 null） */
function createBellflowerLetterTex(THREE, tracker, H) {
  const w = 256;
  const h = 320;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  // 暖象牙信纸底色
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0.0, '#fbf5e8');
  bg.addColorStop(0.55, '#f3e7cf');
  bg.addColorStop(1.0, '#e8d7b8');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 淡皇家蓝细框线
  g.strokeStyle = 'rgba(22, 88, 235, 0.36)';
  g.lineWidth = 2.4;
  g.strokeRect(14, 14, w - 28, h - 28);
  g.lineWidth = 1;
  g.strokeRect(20, 20, w - 40, h - 40);

  // 左上角淡蓝风铃草水彩剪影
  g.strokeStyle = '#3b6b59';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(42, 84);
  g.quadraticCurveTo(46, 52, 68, 36);
  g.stroke();
  g.fillStyle = 'rgba(125, 165, 245, 0.78)';
  [[56, 46], [68, 42], [48, 62]].forEach(([fx, fy]) => {
    g.beginPath();
    g.arc(fx, fy, 7, 0, Math.PI * 2);
    g.fill();
  });

  // 隽秀枫丹风手写异世界花体书信（零汉字/英文字母）
  if (typeof H?.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(g, 34, 94, w - 68, h - 134, {
      size: 11,
      lineHeight: 19,
      lines: 7,
      color: 'rgba(42, 54, 82, 0.76)',
      titleColor: '#1e3a8a',
      accentColor: '#c59e50',
      seed: 1205,
      withHeader: true,
      withDivider: true,
    });
  } else {
    g.strokeStyle = 'rgba(42, 54, 82, 0.64)';
    g.lineWidth = 1.6;
    for (let row = 0; row < 9; row++) {
      const y = 104 + row * 18;
      const endX = row === 8 ? 148 : 218 - ((row * 17) % 28);
      g.beginPath();
      g.moveTo(36, y);
      for (let x = 44; x <= endX; x += 14) {
        g.lineTo(x, y + Math.sin(x * 0.19 + row) * 2.1);
      }
      g.stroke();
    }
  }

  // 右下绯红蜡印印记
  g.fillStyle = '#9f1d28';
  g.beginPath();
  g.arc(198, 266, 17, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#e5c16b';
  g.lineWidth = 1.8;
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 可逆隐藏 clocktower.js 中右侧橘猫陶土花盆上粗糙低模的 DodecahedronGeometry 猫薄荷绿球，
 * 原位以精工植物叶簇替换，同时 100% 保留花盆、石阶、毛毯与橘猫！
 */
function hideLowPolyCatmintBall(built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return hidden;
  }
  built.group.traverse((obj) => {
    if (
      obj &&
      obj.isMesh &&
      obj.geometry &&
      obj.geometry.type === 'DodecahedronGeometry'
    ) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
    }
  });
  return hidden;
}

/* ============================================================================
 * 细致物品景与原著微交互主入口：enhanceProps(THREE, ctx, built)
 * ============================================================================ */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'clocktower_props_layer';

  const hiddenBaseNodes = hideLowPolyCatmintBall(built);
  const updaters = [];
  const instMeshes = [];

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const darkWoodTex = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;

  // -------------------------------------------------------------------------
  // 精密机械浑天仪专属几何构建器（零 import、零悬空、全数 tracker 管理）
  // -------------------------------------------------------------------------

  /** 精密渐开线梯形齿廓倒角正齿轮（ExtrudeGeometry + 弧形轮辐镂空 + 车削轴毂，平置于 XZ 平面） */
  function createPrecisionSpurGear({
    pitchR = 0.18,
    teeth = 24,
    moduleVal = 0.015,
    thickness = 0.036,
    boreR = 0.024,
    spokes = 6,
    gearMat,
    hubMat,
    accentMat,
  }) {
    const g = new THREE.Group();
    const tipR = pitchR + moduleVal * 0.80;
    const rootR = pitchR - moduleVal * 1.00;
    const step = (Math.PI * 2) / teeth;

    const shape = new THREE.Shape();
    for (let i = 0; i < teeth; i++) {
      const aC = i * step;
      const a0 = aC - step * 0.36;
      const a1 = aC - step * 0.16;
      const a2 = aC + step * 0.16;
      const a3 = aC + step * 0.36;
      const x0 = Math.cos(a0) * rootR;
      const y0 = Math.sin(a0) * rootR;
      if (i === 0) shape.moveTo(x0, y0);
      else shape.lineTo(x0, y0);
      shape.lineTo(Math.cos(a1) * tipR, Math.sin(a1) * tipR);
      shape.lineTo(Math.cos(a2) * tipR, Math.sin(a2) * tipR);
      shape.lineTo(Math.cos(a3) * rootR, Math.sin(a3) * rootR);
    }
    shape.closePath();

    // 中心轴孔（顺时针绕向）
    const boreHole = new THREE.Path();
    boreHole.absarc(0, 0, boreR, 0, Math.PI * 2, true);
    shape.holes.push(boreHole);

    // 弧形扇窗减重镂空（Web Cutouts，顺时针绕向避免三角化退化）
    const holeOuter = rootR - Math.max(0.016, rootR * 0.135);
    const holeInner = boreR + Math.max(0.016, rootR * 0.145);
    if (spokes >= 3 && holeOuter > holeInner + 0.016) {
      const spokeStep = (Math.PI * 2) / spokes;
      const halfSpoke = Math.max(0.15, spokeStep * 0.18);
      const arcSteps = 8;
      for (let s = 0; s < spokes; s++) {
        const sa0 = s * spokeStep + halfSpoke;
        const sa1 = (s + 1) * spokeStep - halfSpoke;
        if (sa1 <= sa0 + 0.08) continue;
        const hole = new THREE.Path();
        for (let k = arcSteps; k >= 0; k--) {
          const a = sa0 + ((sa1 - sa0) * k) / arcSteps;
          const hx = Math.cos(a) * holeOuter;
          const hy = Math.sin(a) * holeOuter;
          if (k === arcSteps) hole.moveTo(hx, hy);
          else hole.lineTo(hx, hy);
        }
        for (let k = 0; k <= arcSteps; k++) {
          const a = sa0 + ((sa1 - sa0) * k) / arcSteps;
          hole.lineTo(Math.cos(a) * holeInner, Math.sin(a) * holeInner);
        }
        hole.closePath();
        shape.holes.push(hole);
      }
    }

    const gearGeo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.0032,
      bevelSegments: 2,
      curveSegments: 10,
    }));
    gearGeo.translate(0, 0, -thickness * 0.5);
    gearGeo.rotateX(-Math.PI * 0.5);

    const gearMesh = new THREE.Mesh(gearGeo, gearMat);
    gearMesh.castShadow = true;
    gearMesh.receiveShadow = true;
    g.add(gearMesh);

    // 车削轮毂台肩与精雕轮缘细倒角环
    const hubCyl = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(holeInner * 0.90, holeInner * 0.98, thickness + 0.014, 20)),
      hubMat
    );
    const rimRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry((rootR + holeOuter) * 0.5, 0.0034, 6, 36)),
      accentMat
    );
    rimRing.rotation.x = Math.PI * 0.5;
    rimRing.position.y = thickness * 0.5 + 0.0035;
    g.add(hubCyl, rimRing);
    return g;
  }

  /** 精密倒角刻度缺口万向环（ExtrudeGeometry 倒角环体 + 径向分度凸耳阵列 + 实心金属耳轴销，平置于 XZ 平面） */
  function createNotchedGimbalRing({
    innerR,
    outerR,
    depth,
    ringMat,
    lugMat,
    trimMat,
    pinMat,
    lugCount = 36,
    majorEvery = 3,
    lugMinorLen = 0.013,
    lugMajorLen = 0.021,
    pinAxis = null,
    pinSpanOuter = 0.030,
    withHexCaps = true,
  }) {
    const g = new THREE.Group();
    const sh = new THREE.Shape();
    sh.absarc(0, 0, outerR, 0, Math.PI * 2, false);
    const hl = new THREE.Path();
    hl.absarc(0, 0, innerR, 0, Math.PI * 2, true);
    sh.holes.push(hl);

    const ringGeo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.0042,
      bevelSize: 0.0036,
      bevelSegments: 2,
      curveSegments: 48,
    }));
    ringGeo.translate(0, 0, -depth * 0.5);
    ringGeo.rotateX(-Math.PI * 0.5);
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.castShadow = true;
    ringMesh.receiveShadow = true;
    g.add(ringMesh);

    // 上下精雕棱线饰箍（增强金属斜切倒角反光层次）
    const trimGeo = tracker.geo(new THREE.TorusGeometry((innerR + outerR) * 0.5, 0.0028, 6, 48));
    const trimTop = new THREE.Mesh(trimGeo, trimMat);
    trimTop.rotation.x = Math.PI * 0.5;
    trimTop.position.y = depth * 0.5 + 0.0028;
    const trimBot = new THREE.Mesh(trimGeo, trimMat);
    trimBot.rotation.x = Math.PI * 0.5;
    trimBot.position.y = -(depth * 0.5 + 0.0028);
    g.add(trimTop, trimBot);

    // 径向分度刻度凸耳（避开耳轴销位置，1 次 InstancedMesh 合批）
    const pinAngles = pinAxis === 'x' ? [0, Math.PI] : pinAxis === 'z' ? [Math.PI * 0.5, Math.PI * 1.5] : [];
    const lugEntries = [];
    for (let i = 0; i < lugCount; i++) {
      const a = (i / lugCount) * Math.PI * 2;
      let nearPin = false;
      for (let p = 0; p < pinAngles.length; p++) {
        let diff = Math.abs(a - pinAngles[p]) % (Math.PI * 2);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < 0.13) { nearPin = true; break; }
      }
      if (nearPin) continue;
      const isMajor = (i % majorEvery === 0);
      lugEntries.push({ a, isMajor });
    }
    if (lugEntries.length > 0) {
      const lugGeo = tracker.geo(new THREE.BoxGeometry(1.0, depth * 0.72, 0.0115));
      const lugInst = new THREE.InstancedMesh(lugGeo, lugMat, lugEntries.length);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < lugEntries.length; i++) {
        const le = lugEntries[i];
        const len = le.isMajor ? lugMajorLen : lugMinorLen;
        const r = outerR + len * 0.40;
        dummy.position.set(Math.cos(le.a) * r, 0, Math.sin(le.a) * r);
        dummy.rotation.set(0, -le.a, 0);
        dummy.scale.set(len, le.isMajor ? 1.08 : 0.84, le.isMajor ? 1.18 : 0.86);
        dummy.updateMatrix();
        lugInst.setMatrixAt(i, dummy.matrix);
      }
      lugInst.instanceMatrix.needsUpdate = true;
      instMeshes.push(lugInst);
      g.add(lugInst);
    }

    // 实心对置精密耳轴销 + 车削轴承套 + 六角防松螺帽（真正物理衔接相邻万向环，零浮空环！）
    if (pinAxis === 'x' || pinAxis === 'z') {
      const pinTotalLen = (outerR - innerR) * 0.55 + pinSpanOuter;
      const pinGeo = tracker.geo(new THREE.CylinderGeometry(0.0085, 0.0085, pinTotalLen, 10));
      const collarGeo = tracker.geo(new THREE.CylinderGeometry(0.0155, 0.0175, 0.015, 12));
      const hexCapGeo = withHexCaps ? tracker.geo(new THREE.CylinderGeometry(0.0115, 0.0115, 0.010, 6)) : null;
      const pinCenterR = outerR + (pinSpanOuter - (outerR - innerR) * 0.55) * 0.5;
      [-1, 1].forEach((side) => {
        const pin = new THREE.Mesh(pinGeo, pinMat);
        const col = new THREE.Mesh(collarGeo, trimMat);
        if (pinAxis === 'x') {
          pin.rotation.z = Math.PI * 0.5;
          pin.position.set(side * pinCenterR, 0, 0);
          col.rotation.z = Math.PI * 0.5;
          col.position.set(side * (outerR + 0.006), 0, 0);
        } else {
          pin.rotation.x = Math.PI * 0.5;
          pin.position.set(0, 0, side * pinCenterR);
          col.rotation.x = Math.PI * 0.5;
          col.position.set(0, 0, side * (outerR + 0.006));
        }
        g.add(pin, col);
        if (hexCapGeo) {
          const cap = new THREE.Mesh(hexCapGeo, pinMat);
          if (pinAxis === 'x') {
            cap.rotation.z = Math.PI * 0.5;
            cap.position.set(side * (outerR + pinSpanOuter + 0.002), 0, 0);
          } else {
            cap.rotation.x = Math.PI * 0.5;
            cap.position.set(0, 0, side * (outerR + pinSpanOuter + 0.002));
          }
          g.add(cap);
        }
      });
    }

    return g;
  }

  /** 深色金属三维测地线球笼（真实 120 根三维圆柱金属棱杆 + 42 枚顶点铆珠，规避 WebGL 1px 线宽限制） */
  function createGeodesicWireframeCage(radius, strutRadius, strutMat, nodeMat, bushingMat) {
    const g = new THREE.Group();
    const tmpGeo = new THREE.IcosahedronGeometry(radius, 1);
    const posAttr = tmpGeo.attributes.position;
    const vertMap = new Map();
    const verts = [];
    const getVertIdx = (x, y, z) => {
      const k = `${Math.round(x * 10000)},${Math.round(y * 10000)},${Math.round(z * 10000)}`;
      let idx = vertMap.get(k);
      if (idx === undefined) {
        idx = verts.length;
        vertMap.set(k, idx);
        verts.push(new THREE.Vector3(x, y, z));
      }
      return idx;
    };

    const edgeSet = new Set();
    const edges = [];
    const addEdge = (a, b) => {
      const lo = a < b ? a : b;
      const hi = a < b ? b : a;
      const k = `${lo}_${hi}`;
      if (!edgeSet.has(k)) {
        edgeSet.add(k);
        edges.push([lo, hi]);
      }
    };

    const indexAttr = tmpGeo.index;
    if (indexAttr) {
      for (let i = 0; i < indexAttr.count; i += 3) {
        const i0 = indexAttr.getX(i);
        const i1 = indexAttr.getX(i + 1);
        const i2 = indexAttr.getX(i + 2);
        const a = getVertIdx(posAttr.getX(i0), posAttr.getY(i0), posAttr.getZ(i0));
        const b = getVertIdx(posAttr.getX(i1), posAttr.getY(i1), posAttr.getZ(i1));
        const c = getVertIdx(posAttr.getX(i2), posAttr.getY(i2), posAttr.getZ(i2));
        addEdge(a, b); addEdge(b, c); addEdge(c, a);
      }
    } else {
      for (let i = 0; i < posAttr.count; i += 3) {
        const a = getVertIdx(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
        const b = getVertIdx(posAttr.getX(i + 1), posAttr.getY(i + 1), posAttr.getZ(i + 1));
        const c = getVertIdx(posAttr.getX(i + 2), posAttr.getY(i + 2), posAttr.getZ(i + 2));
        addEdge(a, b); addEdge(b, c); addEdge(c, a);
      }
    }
    tmpGeo.dispose();

    const strutGeo = tracker.geo(new THREE.CylinderGeometry(strutRadius, strutRadius, 1.0, 6));
    const strutInst = new THREE.InstancedMesh(strutGeo, strutMat, edges.length);
    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    const mid = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3();
    const mat4 = new THREE.Matrix4();

    for (let i = 0; i < edges.length; i++) {
      const va = verts[edges[i][0]];
      const vb = verts[edges[i][1]];
      dir.subVectors(vb, va);
      const len = dir.length();
      if (len < 1e-5) continue;
      dir.multiplyScalar(1 / len);
      mid.addVectors(va, vb).multiplyScalar(0.5);
      quat.setFromUnitVectors(up, dir);
      scl.set(1, len, 1);
      mat4.compose(mid, quat, scl);
      strutInst.setMatrixAt(i, mat4);
    }
    strutInst.instanceMatrix.needsUpdate = true;
    instMeshes.push(strutInst);
    g.add(strutInst);

    const nodeGeo = tracker.geo(new THREE.OctahedronGeometry(strutRadius * 1.85, 0));
    const nodeInst = new THREE.InstancedMesh(nodeGeo, nodeMat, verts.length);
    const unitScale = new THREE.Vector3(1, 1, 1);
    const idQuat = new THREE.Quaternion();
    for (let i = 0; i < verts.length; i++) {
      mat4.compose(verts[i], idQuat, unitScale);
      nodeInst.setMatrixAt(i, mat4);
    }
    nodeInst.instanceMatrix.needsUpdate = true;
    instMeshes.push(nodeInst);
    g.add(nodeInst);

    // 上下极轴黄铜轴套（实体固联于中心黄铜立轴）
    const bushGeo = tracker.geo(new THREE.CylinderGeometry(0.017, 0.022, 0.024, 12));
    [-1, 1].forEach((side) => {
      const bush = new THREE.Mesh(bushGeo, bushingMat);
      bush.position.y = side * radius;
      if (side < 0) bush.rotation.x = Math.PI;
      g.add(bush);
    });

    return g;
  }

  // =========================================================================
  // 共享精工材质库（雪瓷石材 × 抛光黄铜 × 深胡桃木 × 冰晶玻璃 × 风铃草紫蓝）
  // =========================================================================
  const mats = {
    snowStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2ebf6,
      bumpMap: ashlarBump,
      bumpScale: 0.024,
      roughness: 0.56,
      metalness: 0.06,
    })),
    snowMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf2f7fe,
      bumpMap: marbleBump,
      bumpScale: 0.016,
      roughnessMap: marbleRough,
      roughness: 0.22,
      metalness: 0.05,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
    })),
    brassBright: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8b86e,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.18,
      roughness: 0.28,
      metalness: 0.84,
      envMapIntensity: 1.28,
    })),
    brassAged: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb08b4a,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.16,
      roughness: 0.32,
      metalness: 0.82,
      envMapIntensity: 1.24,
    })),
    bronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6c5030,
      emissive: new THREE.Color(0x4a3414),
      emissiveIntensity: 0.14,
      roughness: 0.38,
      metalness: 0.82,
      envMapIntensity: 1.20,
    })),
    royalBlueGlaze: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x1658eb,
      roughness: 0.18,
      metalness: 0.08,
      clearcoat: 0.90,
      clearcoatRoughness: 0.10,
    })),
    pottingSoil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b2c22,
      roughness: 0.96,
      metalness: 0.0,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4d278,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.20,
      roughness: 0.22,
      metalness: 0.90,
      envMapIntensity: 1.32,
    })),
    iron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x222b3d,
      emissive: new THREE.Color(0x162238),
      emissiveIntensity: 0.14,
      roughness: 0.36,
      metalness: 0.84,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2e1e,
      map: darkWoodTex || null,
      roughness: 0.48,
      metalness: 0.08,
    })),
    // 精密机械浑天仪专属钟表级 PBR 金属材质库（防背光变黑：拉丝古铜 0x5c4218 0.16–0.24 × 烤蓝钢 0x162238 0.14–0.20 × 金阳星核 0.50–0.62）
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc4a154,
      bumpMap: ironBump,
      bumpScale: 0.008,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.20,
      roughness: 0.27,
      metalness: 0.86,
      envMapIntensity: 1.30,
    })),
    antiqueBrassBright: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdfc074,
      bumpMap: ironBump,
      bumpScale: 0.006,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.24,
      roughness: 0.21,
      metalness: 0.90,
      envMapIntensity: 1.35,
    })),
    bluedSteel: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x335386,
      bumpMap: ironBump,
      bumpScale: 0.008,
      emissive: new THREE.Color(0x1f3d72),
      emissiveIntensity: 0.30,
      roughness: 0.27,
      metalness: 0.82,
      envMapIntensity: 1.85,
      clearcoat: 0.52,
      clearcoatRoughness: 0.22,
    })),
    bluedSteelDeep: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x2b446e,
      emissive: new THREE.Color(0x1b3464),
      emissiveIntensity: 0.26,
      roughness: 0.30,
      metalness: 0.84,
      envMapIntensity: 1.72,
      clearcoat: 0.44,
      clearcoatRoughness: 0.26,
    })),
    turnedBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7a5c36,
      bumpMap: ironBump,
      bumpScale: 0.010,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.16,
      roughness: 0.33,
      metalness: 0.84,
      envMapIntensity: 1.24,
    })),
    sunGoldCore: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffe494,
      emissive: new THREE.Color(0xffbe42),
      emissiveIntensity: 0.56,
      roughness: 0.22,
      metalness: 0.32,
    })),
    orbitalHairline: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xedd48a,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.22,
      roughness: 0.20,
      metalness: 0.90,
      envMapIntensity: 1.32,
    })),
    lensGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      emissive: new THREE.Color(0x1d4ed8),
      emissiveIntensity: 0.24,
      roughness: 0.06,
      metalness: 0.15,
      clearcoat: 1.0,
    })),
    porcelainBottle: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeef6ff,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    })),
    bellflowerPetal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9ab7f8,
      emissive: new THREE.Color(0x3b63d6),
      emissiveIntensity: 0.10,
      roughness: 0.52,
      side: THREE.DoubleSide,
    })),
    bellflowerDeep: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7b98ec,
      roughness: 0.54,
      side: THREE.DoubleSide,
    })),
    frostStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b7468,
      roughness: 0.72,
    })),
    waxSeal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9f1d28,
      roughness: 0.36,
      metalness: 0.08,
    })),
    pebble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7a889e,
      roughness: 0.68,
      metalness: 0.06,
    })),
    warmLampGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfff6dc,
      emissive: new THREE.Color(0xffc96b),
      emissiveIntensity: 1.65,
      roughness: 0.14,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.92,
    })),
  };

  // =========================================================================
  // 0. 精准替换右侧橘猫雪瓷蓝金花盆上的低模十二面体猫薄荷球为精工霜绿叶簇
  // =========================================================================
  const catmintCluster = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'ivy',
    width: 0.42,
    height: 0.34,
    depth: 0.42,
    layers: 6,
    color: 0xcbe8d6,
    swayAmp: 0.042,
    withShadow: false,
    seed: 808,
  });
  catmintCluster.position.set(10.07, 0.70, -1.43);
  group.add(catmintCluster);
  updaters.push((dt, elapsed, env) => {
    catmintCluster.update(elapsed, env);
  });

  // =========================================================================
  // 1. R5 英雄级招牌物 A：阿斯拉精密机械浑天仪（对标标杆级机械天体仪）+ 独立错开望远镜
  //    浑天仪 (-2.55, 0, 1.40)，望远镜独立外移至 (-4.85, 0, 1.48) 朝向窗外远景雪峰！
  // =========================================================================
  const observatoryGroup = new THREE.Group();
  observatoryGroup.name = 'clocktower_hero_armillary_observatory';
  group.add(observatoryGroup);

  // 1A. 精密机械黄铜 × 烤蓝钢浑天仪本体（八角雪瓷大理石柱基 + 齐平车削法兰底座 + 3 枚精确咬合倒角齿轮 +
  //     弧形烤蓝钢托臂 + 5 层交替拉丝古铜/烤蓝钢刻度缺口万向环 + 测地线金属球笼暖金太阳核 + 细丝轨道黄铜行星）
  const armillaryRoot = new THREE.Group();
  armillaryRoot.position.set(-2.55, 0, 1.40);
  observatoryGroup.add(armillaryRoot);

  // 柔和冷灰蓝落地接触阴影
  armillaryRoot.add(H.createContactShadowDecal(tracker, {
    w: 1.56,
    d: 1.56,
    opacity: 0.38,
    y: 0.009,
    color: 0x243452,
  }));

  // 雕花大理石八角柱基（3 阶八角柱础 + 竖棱八角柱身 + 宽檐八角石冠顶面 y = 0.910）
  const octBase1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.50, 0.11, 8)), mats.snowStone);
  octBase1.position.y = 0.055;
  octBase1.rotation.y = Math.PI / 8;
  octBase1.castShadow = true;
  octBase1.receiveShadow = true;

  const octBase2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.43, 0.10, 8)), mats.snowMarble);
  octBase2.position.y = 0.16;
  octBase2.rotation.y = Math.PI / 8;

  const octShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.52, 8)), mats.snowMarble);
  octShaft.position.y = 0.47;
  octShaft.rotation.y = Math.PI / 8;
  octShaft.castShadow = true;
  octShaft.receiveShadow = true;

  const octCap1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.41, 0.25, 0.11, 8)), mats.snowStone);
  octCap1.position.y = 0.785;
  octCap1.rotation.y = Math.PI / 8;

  const octCap2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.45, 0.42, 0.07, 8)), mats.snowMarble);
  octCap2.position.y = 0.875;
  octCap2.rotation.y = Math.PI / 8;
  octCap2.castShadow = true;
  octCap2.receiveShadow = true;
  armillaryRoot.add(octBase1, octBase2, octShaft, octCap1, octCap2);

  // 八角柱身 8 条精致垂直雕棱与上下古铜八角线脚箍
  const octRibGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.50, 6));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rib = new THREE.Mesh(octRibGeo, mats.snowStone);
    rib.position.set(Math.cos(a) * 0.255, 0.47, Math.sin(a) * 0.255);
    armillaryRoot.add(rib);
  }

  const collarLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.37, 0.022, 8, 8)), mats.antiqueBrass);
  collarLow.rotation.x = Math.PI * 0.5;
  collarLow.rotation.z = Math.PI / 8;
  collarLow.position.y = 0.21;
  const collarMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.26, 0.016, 8, 8)), mats.antiqueBrassBright);
  collarMid.rotation.x = Math.PI * 0.5;
  collarMid.rotation.z = Math.PI / 8;
  collarMid.position.y = 0.725;
  const collarTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.43, 0.020, 8, 8)), mats.antiqueBrass);
  collarTop.rotation.x = Math.PI * 0.5;
  collarTop.rotation.z = Math.PI / 8;
  collarTop.position.y = 0.902;
  armillaryRoot.add(collarLow, collarMid, collarTop);

  // -------------------------------------------------------------------------
  // 1A-i. 实心车削烤蓝钢/青铜法兰底座与黄铜齿轮甲板（严丝合缝坐落于大理石冠顶 y=0.910，零悬空爪！）
  // -------------------------------------------------------------------------
  const steelFlangeProfile = [
    new THREE.Vector2(0.002, 0.906),
    new THREE.Vector2(0.415, 0.906),
    new THREE.Vector2(0.415, 0.930),
    new THREE.Vector2(0.396, 0.956),
    new THREE.Vector2(0.372, 0.962),
    new THREE.Vector2(0.002, 0.962),
  ];
  const steelBaseFlange = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(steelFlangeProfile, 40)), mats.bluedSteel);
  steelBaseFlange.castShadow = true;
  steelBaseFlange.receiveShadow = true;

  const brassDeckProfile = [
    new THREE.Vector2(0.002, 0.958),
    new THREE.Vector2(0.368, 0.958),
    new THREE.Vector2(0.368, 0.992),
    new THREE.Vector2(0.354, 1.005),
    new THREE.Vector2(0.002, 1.005),
  ];
  const brassGearDeck = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(brassDeckProfile, 40)), mats.antiqueBrass);
  brassGearDeck.castShadow = true;
  brassGearDeck.receiveShadow = true;

  // 甲板外侧车削刻度铭环（复用无字几何黄道刻度贴图）与顶面精密刻线沟槽环
  const zodiacTex = createZodiacBandTex(THREE, tracker);
  const zodiacCollarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: zodiacTex ? 0xe8d094 : 0xc4a154,
    map: zodiacTex,
    emissive: new THREE.Color(0x5c4218),
    emissiveIntensity: 0.18,
    roughness: 0.28,
    metalness: 0.86,
    envMapIntensity: 1.26,
  }));
  const deckZodiacCollar = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.370, 0.370, 0.032, 40, 1, true)),
    zodiacCollarMat
  );
  deckZodiacCollar.position.y = 0.976;

  const deckGrooveRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.335, 0.0045, 8, 44)),
    mats.bluedSteelDeep
  );
  deckGrooveRing.rotation.x = Math.PI * 0.5;
  deckGrooveRing.position.y = 1.005;

  // 中心实心车削青铜/烤蓝钢阶梯轴承座（由甲板 y=1.002 连续向上承托主齿轮与中央黄铜主轴！）
  const centerBossProfile = [
    new THREE.Vector2(0.002, 1.000),
    new THREE.Vector2(0.132, 1.000),
    new THREE.Vector2(0.124, 1.012),
    new THREE.Vector2(0.068, 1.016),
    new THREE.Vector2(0.056, 1.058),
    new THREE.Vector2(0.044, 1.066),
    new THREE.Vector2(0.044, 1.115),
    new THREE.Vector2(0.034, 1.124),
    new THREE.Vector2(0.002, 1.124),
  ];
  const centerMountingBoss = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(centerBossProfile, 32)), mats.turnedBronze);
  centerMountingBoss.castShadow = true;

  // 主轴下段烤蓝钢精车轴套（精准还原标杆中心烤蓝钢柱套！）
  const spindleSleeve = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.030, 0.036, 0.135, 20)),
    mats.bluedSteel
  );
  spindleSleeve.position.y = 1.186;
  const spindleSleeveCap = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.031, 0.0055, 8, 20)),
    mats.antiqueBrassBright
  );
  spindleSleeveCap.rotation.x = Math.PI * 0.5;
  spindleSleeveCap.position.y = 1.252;
  armillaryRoot.add(steelBaseFlange, brassGearDeck, deckZodiacCollar, deckGrooveRing, centerMountingBoss, spindleSleeve, spindleSleeveCap);

  // -------------------------------------------------------------------------
  // 1A-ii. 3 枚数学精确啮合的倒角正齿轮组（ExtrudeGeometry 倒角 + 扇窗镂空，模数 m=0.015）
  // -------------------------------------------------------------------------
  const GEAR_Y = 1.036;
  const GEAR_MOD = 0.015;

  // 主驱动轮：24 齿，分度圆 R1 = 0.180，居于中心轴承座之上
  const gearMain = createPrecisionSpurGear({
    pitchR: 0.180,
    teeth: 24,
    moduleVal: GEAR_MOD,
    thickness: 0.034,
    boreR: 0.045,
    spokes: 6,
    gearMat: mats.antiqueBrassBright,
    hubMat: mats.turnedBronze,
    accentMat: mats.antiqueBrass,
  });
  gearMain.position.set(0, GEAR_Y, 0);
  armillaryRoot.add(gearMain);

  // 前左副齿轮：14 齿，分度圆 R2 = 0.105，精确中心距 d12 = 0.285，角度 theta2 = 2.28 rad
  const theta2 = 2.28;
  const d12 = 0.180 + 0.105;
  const g2X = Math.cos(theta2) * d12;
  const g2Z = Math.sin(theta2) * d12;
  const gearFrontL = createPrecisionSpurGear({
    pitchR: 0.105,
    teeth: 14,
    moduleVal: GEAR_MOD,
    thickness: 0.032,
    boreR: 0.020,
    spokes: 5,
    gearMat: mats.antiqueBrass,
    hubMat: mats.bluedSteel,
    accentMat: mats.antiqueBrassBright,
  });
  gearFrontL.position.set(g2X, GEAR_Y, g2Z);
  const gearFrontLPhase = (Math.PI - 24 * theta2) / 14 - (theta2 + Math.PI);
  gearFrontL.rotation.y = gearFrontLPhase;

  const g2Post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.030, 0.072, 16)), mats.bluedSteel);
  g2Post.position.set(g2X, 1.036, g2Z);
  const g2Cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.014, 6)), mats.antiqueBrassBright);
  g2Cap.position.set(g2X, 1.076, g2Z);
  armillaryRoot.add(gearFrontL, g2Post, g2Cap);

  // 前右副齿轮：16 齿，分度圆 R3 = 0.120，精确中心距 d13 = 0.300，角度 theta3 = 0.32 rad
  const theta3 = 0.32;
  const d13 = 0.180 + 0.120;
  const g3X = Math.cos(theta3) * d13;
  const g3Z = Math.sin(theta3) * d13;
  const gearFrontR = createPrecisionSpurGear({
    pitchR: 0.120,
    teeth: 16,
    moduleVal: GEAR_MOD,
    thickness: 0.032,
    boreR: 0.022,
    spokes: 5,
    gearMat: mats.antiqueBrass,
    hubMat: mats.bluedSteel,
    accentMat: mats.antiqueBrassBright,
  });
  gearFrontR.position.set(g3X, GEAR_Y, g3Z);
  const gearFrontRPhase = (Math.PI - 24 * theta3) / 16 - (theta3 + Math.PI);
  gearFrontR.rotation.y = gearFrontRPhase;

  const g3Post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.032, 0.072, 16)), mats.bluedSteel);
  g3Post.position.set(g3X, 1.036, g3Z);
  const g3Cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.014, 6)), mats.antiqueBrassBright);
  g3Cap.position.set(g3X, 1.076, g3Z);
  armillaryRoot.add(gearFrontR, g3Post, g3Cap);

  // -------------------------------------------------------------------------
  // 1A-iii. 18 枚精密六角螺栓 + 铜垫圈（外圈法兰 8 枚 + 中心轴座 6 枚 + 弧形托臂底座 4 枚，2 次合批）
  // -------------------------------------------------------------------------
  const boltCoords = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    boltCoords.push([Math.cos(a) * 0.382, 0.958, Math.sin(a) * 0.382]);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    boltCoords.push([Math.cos(a) * 0.112, 1.013, Math.sin(a) * 0.112]);
  }
  [-1, 1].forEach((side) => {
    boltCoords.push([-0.030, 1.030, side * 0.295]);
    boltCoords.push([ 0.030, 1.030, side * 0.295]);
  });
  const hexBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, 0.014, 6));
  const washerGeo = tracker.geo(new THREE.CylinderGeometry(0.019, 0.020, 0.004, 12));
  const hexBoltInst = new THREE.InstancedMesh(hexBoltGeo, mats.antiqueBrassBright, boltCoords.length);
  const washerInst = new THREE.InstancedMesh(washerGeo, mats.bluedSteelDeep, boltCoords.length);
  const bDummy = new THREE.Object3D();
  for (let i = 0; i < boltCoords.length; i++) {
    const [bx, by, bz] = boltCoords[i];
    bDummy.position.set(bx, by + 0.008, bz);
    bDummy.rotation.set(0, i * 0.4, 0);
    bDummy.updateMatrix();
    hexBoltInst.setMatrixAt(i, bDummy.matrix);
    bDummy.position.set(bx, by + 0.002, bz);
    bDummy.updateMatrix();
    washerInst.setMatrixAt(i, bDummy.matrix);
  }
  hexBoltInst.instanceMatrix.needsUpdate = true;
  washerInst.instanceMatrix.needsUpdate = true;
  instMeshes.push(hexBoltInst, washerInst);
  armillaryRoot.add(hexBoltInst, washerInst);

  // -------------------------------------------------------------------------
  // 1A-iv. 弧形烤蓝钢托臂（Curved Blued-Steel Cradle Arms）+ 中心黄铜极轴立柱
  //        前后双臂精准落座于齿轮甲板螺栓基靴 (0, 1.002, ±0.295)，与 3 枚齿轮净空 >= 5.7cm！
  // -------------------------------------------------------------------------
  const SPHERE_Y = 1.66;
  const cradleShoeGeo = tracker.geo(new THREE.BoxGeometry(0.094, 0.028, 0.068));
  const trunnionBlockGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.028, 0.044, 14));
  trunnionBlockGeo.rotateX(Math.PI * 0.5);
  const trunnionHexGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.016, 6));
  trunnionHexGeo.rotateX(Math.PI * 0.5);
  const cradleCollarGeo = tracker.geo(new THREE.TorusGeometry(0.023, 0.0055, 8, 16));

  [-1, 1].forEach((side) => {
    const shoe = new THREE.Mesh(cradleShoeGeo, mats.bluedSteel);
    shoe.position.set(0, 1.016, side * 0.295);
    shoe.castShadow = true;

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.018, side * 0.295),
      new THREE.Vector3(0, 1.062, side * 0.402),
      new THREE.Vector3(0, 1.215, side * 0.542),
      new THREE.Vector3(0, 1.448, side * 0.594),
      new THREE.Vector3(0, SPHERE_Y, side * 0.580),
    ]);
    const armMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(armCurve, 28, 0.020, 12, false)),
      mats.bluedSteel
    );
    armMesh.castShadow = true;

    // 托臂弯肘黄铜加强环 + 顶端青铜耳轴夹座与六角锁帽（精准咬合外环 z = ±0.556）
    const midCollar = new THREE.Mesh(cradleCollarGeo, mats.antiqueBrassBright);
    midCollar.position.set(0, 1.215, side * 0.542);
    midCollar.rotation.x = side * 0.65;

    const trunnion = new THREE.Mesh(trunnionBlockGeo, mats.turnedBronze);
    trunnion.position.set(0, SPHERE_Y, side * 0.568);
    const trunnionCap = new THREE.Mesh(trunnionHexGeo, mats.antiqueBrassBright);
    trunnionCap.position.set(0, SPHERE_Y, side * 0.596);
    armillaryRoot.add(shoe, armMesh, midCollar, trunnion, trunnionCap);
  });

  // 中央垂直拉丝黄铜极轴立柱（由中心轴承座 y=1.10 直贯太阳测地线球笼至天顶铜尖 y=2.26）
  const centralSpindle = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.011, 0.013, 1.15, 14)),
    mats.antiqueBrassBright
  );
  centralSpindle.position.y = 1.675;
  const zenithCollar = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.022, 0.016, 0.032, 14)),
    mats.bluedSteel
  );
  zenithCollar.position.y = 2.23;
  const zenithFinial = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.024, 0.095, 8)),
    mats.antiqueBrassBright
  );
  zenithFinial.position.y = 2.29;
  armillaryRoot.add(centralSpindle, zenithCollar, zenithFinial);

  // -------------------------------------------------------------------------
  // 1A-v. 5 层交替拉丝古铜 (#B8964E) × 深烤蓝钢 (#232D3F) 刻度缺口万向环（全实心耳轴销衔接）
  // -------------------------------------------------------------------------
  const sphereCenter = new THREE.Group();
  sphereCenter.position.set(0, SPHERE_Y, 0);
  armillaryRoot.add(sphereCenter);

  // Ring 0：外固定水平方位刻度环（拉丝古铜 #B8964E，受前后弧形烤蓝钢托臂耳轴承托）
  const outerRing0 = createNotchedGimbalRing({
    innerR: 0.518,
    outerR: 0.556,
    depth: 0.042,
    ringMat: mats.antiqueBrass,
    lugMat: mats.antiqueBrassBright,
    trimMat: mats.turnedBronze,
    pinMat: mats.bluedSteel,
    lugCount: 36,
    majorEvery: 3,
    lugMinorLen: 0.014,
    lugMajorLen: 0.023,
    pinAxis: 'z',
    pinSpanOuter: 0.016,
    withHexCaps: false,
  });
  sphereCenter.add(outerRing0);

  // Ring 1：外摆动万向环（深烤蓝钢 #232D3F，经 ±X 实心黄铜耳轴销铰接于 Ring 0）
  const gimbal1Pivot = new THREE.Group();
  gimbal1Pivot.rotation.x = 0.56;
  sphereCenter.add(gimbal1Pivot);
  const gimbalRing1 = createNotchedGimbalRing({
    innerR: 0.454,
    outerR: 0.490,
    depth: 0.036,
    ringMat: mats.bluedSteel,
    lugMat: mats.bluedSteel,
    trimMat: mats.antiqueBrassBright,
    pinMat: mats.antiqueBrassBright,
    lugCount: 36,
    majorEvery: 3,
    lugMinorLen: 0.012,
    lugMajorLen: 0.020,
    pinAxis: 'x',
    pinSpanOuter: 0.030,
    withHexCaps: true,
  });
  gimbal1Pivot.add(gimbalRing1);

  // Ring 2：中层黄道万向环（拉丝古铜 #B8964E，经 ±Z 烤蓝钢耳轴销铰接于 Ring 1）
  const gimbal2Pivot = new THREE.Group();
  gimbal2Pivot.rotation.z = -0.44;
  gimbal1Pivot.add(gimbal2Pivot);
  const gimbalRing2 = createNotchedGimbalRing({
    innerR: 0.390,
    outerR: 0.426,
    depth: 0.034,
    ringMat: mats.antiqueBrass,
    lugMat: mats.antiqueBrassBright,
    trimMat: mats.bluedSteelDeep,
    pinMat: mats.bluedSteel,
    lugCount: 32,
    majorEvery: 4,
    lugMinorLen: 0.011,
    lugMajorLen: 0.018,
    pinAxis: 'z',
    pinSpanOuter: 0.030,
    withHexCaps: true,
  });
  gimbal2Pivot.add(gimbalRing2);

  // Ring 3：内摆动万向环（深烤蓝钢 #232D3F，经 ±X 黄铜耳轴销铰接于 Ring 2）
  const gimbal3Pivot = new THREE.Group();
  gimbal3Pivot.rotation.x = -0.50;
  gimbal2Pivot.add(gimbal3Pivot);
  const gimbalRing3 = createNotchedGimbalRing({
    innerR: 0.326,
    outerR: 0.360,
    depth: 0.030,
    ringMat: mats.bluedSteel,
    lugMat: mats.bluedSteel,
    trimMat: mats.antiqueBrassBright,
    pinMat: mats.antiqueBrassBright,
    lugCount: 24,
    majorEvery: 3,
    lugMinorLen: 0.010,
    lugMajorLen: 0.016,
    pinAxis: 'x',
    pinSpanOuter: 0.032,
    withHexCaps: true,
  });
  gimbal3Pivot.add(gimbalRing3);

  // Ring 4：最内纤巧游标环（拉丝古铜 #B8964E，经 ±Z 烤蓝钢耳轴销铰接于 Ring 3）
  const gimbal4Pivot = new THREE.Group();
  gimbal4Pivot.rotation.z = 0.42;
  gimbal3Pivot.add(gimbal4Pivot);
  const gimbalRing4 = createNotchedGimbalRing({
    innerR: 0.278,
    outerR: 0.302,
    depth: 0.022,
    ringMat: mats.antiqueBrassBright,
    lugMat: mats.antiqueBrass,
    trimMat: mats.bluedSteelDeep,
    pinMat: mats.bluedSteel,
    lugCount: 24,
    majorEvery: 4,
    lugMinorLen: 0.008,
    lugMajorLen: 0.012,
    pinAxis: 'z',
    pinSpanOuter: 0.026,
    withHexCaps: false,
  });
  gimbal4Pivot.add(gimbalRing4);

  // -------------------------------------------------------------------------
  // 1A-vi. 3 条纤细发丝轨道环 + 车削黄铜行星组（位于球笼 r=0.132 与最内环 r=0.278 之间，零碰触！）
  // -------------------------------------------------------------------------
  const orbitCarrier = new THREE.Group();
  sphereCenter.add(orbitCarrier);

  // 轨道 1（内轨 r=0.168，亮黄铜小行星）
  const orbitPlane1 = new THREE.Group();
  orbitPlane1.rotation.set(0.28, 0.2, 0.14);
  orbitCarrier.add(orbitPlane1);
  const rail1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.168, 0.0030, 8, 56)), mats.orbitalHairline);
  rail1.rotation.x = Math.PI * 0.5;
  orbitPlane1.add(rail1);
  const planetOrbit1 = new THREE.Group();
  orbitPlane1.add(planetOrbit1);
  const planet1 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.015, 16, 12)), mats.antiqueBrassBright);
  planet1.position.set(0.168, 0, 0);
  const planet1Collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.018, 0.0022, 6, 18)), mats.bluedSteel);
  planet1Collar.rotation.x = Math.PI * 0.5;
  planet1Collar.position.set(0.168, 0, 0);
  planetOrbit1.add(planet1, planet1Collar);

  // 轨道 2（中轨 r=0.204，古铜主行星 + 微型伴星卫星环）
  const orbitPlane2 = new THREE.Group();
  orbitPlane2.rotation.set(-0.36, 0.9, 0.22);
  orbitCarrier.add(orbitPlane2);
  const rail2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.204, 0.0032, 8, 56)), mats.orbitalHairline);
  rail2.rotation.x = Math.PI * 0.5;
  orbitPlane2.add(rail2);
  const planetOrbit2 = new THREE.Group();
  orbitPlane2.add(planetOrbit2);
  const planet2Anchor = new THREE.Group();
  planet2Anchor.position.set(0.204, 0, 0);
  planetOrbit2.add(planet2Anchor);
  const planet2 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 18, 14)), mats.antiqueBrass);
  const planetMoonRail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.0018, 6, 24)), mats.orbitalHairline);
  planetMoonRail.rotation.x = Math.PI * 0.5 + 0.35;
  const planetMoonPivot = new THREE.Group();
  planetMoonPivot.rotation.x = 0.35;
  const planetMoon = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.007, 10, 8)), mats.antiqueBrassBright);
  planetMoon.position.set(0.034, 0, 0);
  planetMoonPivot.add(planetMoon);
  planet2Anchor.add(planet2, planetMoonRail, planetMoonPivot);

  // 轨道 3（外轨 r=0.242，车削古青铜环状行星 + 倾斜黄铜行星环）
  const orbitPlane3 = new THREE.Group();
  orbitPlane3.rotation.set(0.20, -0.5, -0.32);
  orbitCarrier.add(orbitPlane3);
  const rail3 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.242, 0.0032, 8, 60)), mats.orbitalHairline);
  rail3.rotation.x = Math.PI * 0.5;
  orbitPlane3.add(rail3);
  const planetOrbit3 = new THREE.Group();
  orbitPlane3.add(planetOrbit3);
  const planet3Anchor = new THREE.Group();
  planet3Anchor.position.set(0.242, 0, 0);
  planetOrbit3.add(planet3Anchor);
  const planet3 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 18, 14)), mats.turnedBronze);
  const planet3Ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.0042, 6, 28)), mats.antiqueBrassBright);
  planet3Ring.rotation.x = Math.PI * 0.5 + 0.42;
  planet3Ring.scale.set(1.0, 1.0, 0.35);
  planet3Anchor.add(planet3, planet3Ring);

  // -------------------------------------------------------------------------
  // 1A-vii. 温润发光暖金太阳核 + 深烤蓝钢三维测地线球笼（120 棱杆 + 42 顶点铆珠）+ 共鸣光晕
  // -------------------------------------------------------------------------
  const sunCoreOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.106, 24, 18)), mats.sunGoldCore);
  sphereCenter.add(sunCoreOrb);

  const geodesicCageGroup = createGeodesicWireframeCage(
    0.132,
    0.0032,
    mats.bluedSteel,
    mats.bluedSteel,
    mats.antiqueBrassBright
  );
  sphereCenter.add(geodesicCageGroup);

  const astrolabeHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffd67a,
    transparent: true,
    opacity: 0.15,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const astrolabeHalo = new THREE.Sprite(astrolabeHaloMat);
  astrolabeHalo.scale.set(0.58, 0.58, 1);
  sphereCenter.add(astrolabeHalo);

  // 贴身柔和斜掠射补光（仅非软渲染态启用，精准勾勒暖古铜齿轮齿与冷钴蓝钢拱架/子午环/测地笼双金属高光）
  if (!isSoftware) {
    const orreryGrazingLight = new THREE.PointLight(0xffe8c2, 1.18, 3.8, 1.9);
    orreryGrazingLight.position.set(0.46, 1.72, 0.86);
    armillaryRoot.add(orreryGrazingLight);
  }

  // 1B. 独立错开摆放的精雕黄铜折射望远镜三脚架（(-4.85, 0, 1.48)，与浑天仪拉距 2.30m，物镜昂首望向窗外远景七峰！）
  const telescopeRoot = new THREE.Group();
  telescopeRoot.position.set(-4.85, 0, 1.48);
  telescopeRoot.rotation.y = Math.PI - 0.30; // +Z 物镜朝向 -Z 窗外阿斯拉远景雪峰与银河！
  observatoryGroup.add(telescopeRoot);

  telescopeRoot.add(H.createContactShadowDecal(tracker, {
    w: 1.18,
    d: 1.18,
    opacity: 0.36,
    y: 0.009,
    color: 0x243452,
  }));

  // 3 根包铜箍胡桃木三脚架腿 + 铜脚尖垫座 + 三向水平拉杆 + 中层黄铜拉环联撑 + 实体黄铜经纬 U 形叉架（消除镜筒悬空！）
  const legGeo = tracker.geo(new THREE.CylinderGeometry(0.025, 0.019, 1.40, 10));
  const legCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.030, 0.030, 0.08, 10));
  const legPadGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.038, 0.024, 10));
  const spreaderGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.22, 6));
  spreaderGeo.rotateZ(Math.PI * 0.5);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const legG = new THREE.Group();
    legG.position.set(0, 1.28, 0);
    legG.rotation.y = a;
    const leg = new THREE.Mesh(legGeo, mats.walnut);
    leg.position.set(0.22, -0.65, 0);
    leg.rotation.z = 0.30;
    leg.castShadow = true;
    const footCap = new THREE.Mesh(legCollarGeo, mats.brassAged);
    footCap.position.set(0.41, -1.24, 0);
    footCap.rotation.z = 0.30;
    const footPad = new THREE.Mesh(legPadGeo, mats.bronze);
    footPad.position.set(0.425, -1.268, 0);
    const midCollar = new THREE.Mesh(legCollarGeo, mats.gold);
    midCollar.position.set(0.21, -0.62, 0);
    midCollar.rotation.z = 0.30;
    const spreader = new THREE.Mesh(spreaderGeo, mats.brassAged);
    spreader.position.set(0.11, -0.62, 0);
    legG.add(leg, footCap, footPad, midCollar, spreader);
    telescopeRoot.add(legG);
    const padSh = H.createContactShadowDecal(tracker, {
      w: 0.18,
      d: 0.18,
      opacity: 0.44,
      y: 0.0095,
      shape: 'oval',
      color: 0x1e2c46,
    });
    padSh.position.set(Math.cos(a) * 0.425, 0.0095, -Math.sin(a) * 0.425);
    telescopeRoot.add(padSh);
  }
  const tripodHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.125, 0.13, 18)), mats.bronze);
  tripodHub.position.y = 1.28;
  const tripodCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.015, 8, 20)), mats.gold);
  tripodCollar.rotation.x = Math.PI * 0.5;
  tripodCollar.position.y = 1.34;
  const tripodCenterPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.052, 0.14, 14)), mats.brassAged);
  tripodCenterPost.position.y = 1.37;
  // 实体黄铜 U 形叉架（严密连结中心云台柱与镜筒耳轴 y=1.48，彻底消灭望远镜悬空感！）
  const yokeBaseBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.036, 0.064)), mats.bronze);
  yokeBaseBar.position.y = 1.40;
  const yokeCheekGeo = tracker.geo(new THREE.BoxGeometry(0.032, 0.16, 0.060));
  const yokeKnobGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.05, 10));
  yokeKnobGeo.rotateZ(Math.PI * 0.5);
  [-0.098, 0.098].forEach((yx) => {
    const ch = new THREE.Mesh(yokeCheekGeo, mats.brassAged);
    ch.position.set(yx, 1.47, 0);
    const kn = new THREE.Mesh(yokeKnobGeo, mats.gold);
    kn.position.set(yx + Math.sign(yx) * 0.036, 1.50, 0);
    telescopeRoot.add(ch, kn);
  });
  const tripodBraceHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.048, 0.045, 12)), mats.gold);
  tripodBraceHub.position.y = 0.66;
  const tripodBraceRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.014, 8, 24)), mats.brassAged);
  tripodBraceRing.rotation.x = Math.PI * 0.5;
  tripodBraceRing.position.y = 0.66;
  const altArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.014, 8, 20, Math.PI)), mats.gold);
  altArc.rotation.y = Math.PI * 0.5;
  altArc.rotation.z = Math.PI;
  altArc.position.y = 1.50;
  telescopeRoot.add(tripodHub, tripodCollar, tripodCenterPost, yokeBaseBar, tripodBraceHub, tripodBraceRing, altArc);

  // LatheGeometry 多段阶梯收口黄铜主镜筒 + 双抱箍寻星镜 + 镀膜物镜（负 X 仰角让 +Z 物镜昂首望向雪峰！）
  const scopePivot = new THREE.Group();
  scopePivot.position.set(0, 1.50, 0);
  scopePivot.rotation.x = -0.30;
  telescopeRoot.add(scopePivot);

  const tubeProfile = [
    new THREE.Vector2(0.024, -0.58),
    new THREE.Vector2(0.038, -0.56),
    new THREE.Vector2(0.038, -0.45),
    new THREE.Vector2(0.052, -0.42),
    new THREE.Vector2(0.062, -0.08),
    new THREE.Vector2(0.076, 0.40),
    new THREE.Vector2(0.092, 0.44),
    new THREE.Vector2(0.094, 0.66),
    new THREE.Vector2(0.080, 0.66),
  ];
  const tubeGeo = tracker.geo(new THREE.LatheGeometry(tubeProfile, 20));
  tubeGeo.rotateX(Math.PI * 0.5);
  const mainTube = new THREE.Mesh(tubeGeo, mats.brassBright);
  mainTube.castShadow = true;

  const objLens = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.078, 18)), mats.lensGlass);
  objLens.position.z = 0.65;
  const finderScope = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.016, 0.38, 10)), mats.brassAged);
  finderScope.rotation.x = Math.PI * 0.5;
  finderScope.position.set(0.082, 0.084, 0.04);
  const finderBracketGeo = tracker.geo(new THREE.BoxGeometry(0.018, 0.072, 0.024));
  [-0.08, 0.14].forEach((fz) => {
    const fb = new THREE.Mesh(finderBracketGeo, mats.bronze);
    fb.position.set(0.055, 0.058, fz);
    fb.rotation.z = -0.75;
    scopePivot.add(fb);
  });
  const tubeBandA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.074, 0.011, 8, 20)), mats.gold);
  tubeBandA.position.z = 0.16;
  const tubeBandB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.060, 0.011, 8, 20)), mats.gold);
  tubeBandB.position.z = -0.22;
  const focusKnob = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.095, 12)), mats.gold);
  focusKnob.rotation.z = Math.PI * 0.5;
  focusKnob.position.set(0, -0.052, -0.44);
  scopePivot.add(mainTube, objLens, finderScope, tubeBandA, tubeBandB, focusKnob);

  // =========================================================================
  // 2. R5 英雄级招牌物 B：法式弯腿雕花细腿风铃草信笺茶桌（位置 3.25, 0, -1.65）
  //    纤细 S 形法式弯腿雕花细腿 + 鎏金滚边椭圆雪瓷大理石桌面 + 观星手札 + 风铃草信笺与暖茶
  // =========================================================================
  const tableRoot = new THREE.Group();
  tableRoot.name = 'clocktower_hero_bellflower_table';
  tableRoot.position.set(3.25, 0, -1.65);
  tableRoot.rotation.y = -0.22;
  group.add(tableRoot);

  // 柔和深冷蓝灰桌底整体环境接触阴影
  tableRoot.add(H.createContactShadowDecal(tracker, {
    w: 1.88,
    d: 1.28,
    opacity: 0.40,
    y: 0.0085,
    shape: 'oval',
    color: 0x1c2a44,
  }));

  // 2a. 比例精校的椭圆雪瓷大理石桌面 + 鎏金双线滚边 + 4 根饱满优雅法式 S 形弯腿（对照 1.65m 主角去细铁丝玩具感！）
  const tHalfW = 0.78;
  const tHalfD = 0.43;
  const tHeight = 0.86;
  const tableContour = new THREE.Shape();
  tableContour.absellipse(0, 0, tHalfW, tHalfD, 0, Math.PI * 2, false, 0);

  const tableTopGeo = tracker.geo(new THREE.ExtrudeGeometry(tableContour, {
    depth: 0.046,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 36,
  }));
  tableTopGeo.rotateX(Math.PI * 0.5);
  const tableTop = new THREE.Mesh(tableTopGeo, mats.snowMarble);
  tableTop.position.y = tHeight - 0.014;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  tableRoot.add(tableTop);

  // 桌面边缘纤细鎏金镶边与精致法式弧形桌裙
  const rimPts = [];
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    rimPts.push(new THREE.Vector3(Math.cos(a) * (tHalfW + 0.014), tHeight - 0.036, Math.sin(a) * (tHalfD + 0.014)));
  }
  const goldRimTube = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), 48, 0.014, 8, true)),
    mats.gold
  );
  tableRoot.add(goldRimTube);

  const apronGeo = tracker.geo(new THREE.ExtrudeGeometry(tableContour, {
    depth: 0.074,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 32,
  }));
  apronGeo.rotateX(Math.PI * 0.5);
  const tableApron = new THREE.Mesh(apronGeo, mats.snowStone);
  tableApron.scale.set(0.91, 1.0, 0.88);
  tableApron.position.y = tHeight - 0.056;
  tableRoot.add(tableApron);

  // 桌裙前后中心法式雕花金徽章
  [-1, 1].forEach((sz) => {
    const medal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), mats.gold);
    medal.scale.set(1.35, 0.88, 0.45);
    medal.position.set(0, tHeight - 0.104, sz * tHalfD * 0.88);
    tableRoot.add(medal);
  });

  // 4 根优雅饱满法式 S 形弯腿（Cabriole Legs，增粗至 0.033 告别细针感！）+ 腿顶雕花涡卷 + 膝部金花饰 + 鎏金脚套
  const cabCorners = [
    [-0.53, -0.26],
    [ 0.53, -0.26],
    [-0.53,  0.26],
    [ 0.53,  0.26],
  ];
  const kneeMedallionGeo = tracker.geo(new THREE.SphereGeometry(0.036, 10, 8));
  const topScrollGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.034, 0.08, 12));
  const sabotGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.036, 0.072, 12));
  for (let i = 0; i < cabCorners.length; i++) {
    const [cx, cz] = cabCorners[i];
    const cabCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx * 0.94, tHeight - 0.062, cz * 0.94),
      new THREE.Vector3(cx * 1.12, tHeight - 0.23,  cz * 1.14), // 优雅外弓弯膝
      new THREE.Vector3(cx * 0.95, tHeight * 0.46,  cz * 0.95), // 纤细收腰
      new THREE.Vector3(cx * 1.02, 0.16,            cz * 1.02),
      new THREE.Vector3(cx * 1.08, 0.015,           cz * 1.08), // 外撇法式脚尖紧贴石板
    ]);
    const legMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(cabCurve, 22, 0.033, 12, false)),
      mats.snowMarble
    );
    legMesh.castShadow = true;
    const topScroll = new THREE.Mesh(topScrollGeo, mats.snowStone);
    topScroll.position.set(cx * 0.96, tHeight - 0.10, cz * 0.96);
    const kneeGold = new THREE.Mesh(kneeMedallionGeo, mats.gold);
    kneeGold.scale.set(0.85, 1.35, 0.85);
    kneeGold.position.set(cx * 1.15, tHeight - 0.22, cz * 1.17);
    const sabot = new THREE.Mesh(sabotGeo, mats.gold);
    sabot.position.set(cx * 1.08, 0.033, cz * 1.08);
    sabot.castShadow = true;

    // 四足双层紧贴接触 AO（重点加重右前/左前金足尖小半径深色 contact AO 消除微悬空感）
    const isFrontFoot = cz > 0;
    const footX = cx * 1.08;
    const footZ = cz * 1.08;
    const legFootHalo = H.createContactShadowDecal(tracker, {
      w: isFrontFoot ? 0.34 : 0.29,
      d: isFrontFoot ? 0.28 : 0.24,
      opacity: isFrontFoot ? 0.44 : 0.35,
      y: 0.010,
      shape: 'oval',
      color: 0x162238,
    });
    legFootHalo.position.set(footX, 0.010, footZ);
    legFootHalo.renderOrder = 1;

    const legFootCore = H.createContactShadowDecal(tracker, {
      w: isFrontFoot ? 0.21 : 0.18,
      d: isFrontFoot ? 0.18 : 0.15,
      opacity: isFrontFoot ? 0.78 : 0.66,
      y: 0.0115,
      shape: 'oval',
      color: 0x0d1626,
    });
    legFootCore.position.set(footX, 0.0115, footZ);
    legFootCore.renderOrder = 2;

    tableRoot.add(legMesh, topScroll, kneeGold, sabot, legFootHalo, legFootCore);

    // 优雅弧形下联撑汇向桌下中心
    const stretcherCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx * 0.99, 0.22, cz * 0.99),
      new THREE.Vector3(cx * 0.48, 0.26, cz * 0.42),
      new THREE.Vector3(0, 0.23, 0),
    ]);
    const strMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(stretcherCurve, 14, 0.015, 8, false)),
      mats.brassAged
    );
    tableRoot.add(strMesh);
  }

  // 下联撑中央迷你车旋黄铜花饰尖瓮
  const finialUrn = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.038, 0.02),
      new THREE.Vector2(0.052, 0.065),
      new THREE.Vector2(0.024, 0.115),
      new THREE.Vector2(0.002, 0.165),
    ], 12)),
    mats.gold
  );
  finialUrn.position.set(0, 0.22, 0);
  tableRoot.add(finialUrn);

  const surfaceY = tHeight + 0.002;

  // 2b. 石台左侧：风中微翻的观星手札典籍（比例精校至 0.76 对齐 1.65m 主角尺度！）
  const tableBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.76,
    seed: 14,
    withShadow: true,
  });
  tableBooks.position.set(-0.46, surfaceY, 0.06);
  tableBooks.rotation.y = 0.14;
  tableRoot.add(tableBooks);
  updaters.push((dt, elapsed) => {
    tableBooks.update(elapsed);
  });

  // 2c. 石台中央：风铃草信笺 + 绯红蜡封 + 压纸圆鹅卵石 + 雪瓷小瓶风铃草花束
  const letterGroup = new THREE.Group();
  letterGroup.position.set(0.05, surfaceY, 0.08);
  tableRoot.add(letterGroup);

  const letterTex = createBellflowerLetterTex(THREE, tracker, H);
  const letterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: letterTex ? 0xffffff : 0xf6ebd4,
    map: letterTex,
    roughness: 0.84,
    side: THREE.DoubleSide,
  }));

  // 底层叠放信纸
  const bottomSheet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.24, 0.30)), letterMat);
  bottomSheet.rotation.x = -Math.PI * 0.5;
  bottomSheet.rotation.z = -0.18;
  bottomSheet.position.set(-0.02, 0.004, 0.01);
  letterGroup.add(bottomSheet);

  // 上层在微风中轻颤翘角的风铃草信笺
  const topLetterGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.30, 6, 8));
  topLetterGeo.rotateX(-Math.PI * 0.5);
  const topLetterMesh = new THREE.Mesh(topLetterGeo, letterMat);
  topLetterMesh.position.set(0.01, 0.010, -0.01);
  topLetterMesh.rotation.y = 0.12;
  letterGroup.add(topLetterMesh);
  const letterPosAttr = topLetterGeo.attributes.position;
  const letterRestY = new Float32Array(letterPosAttr.count);
  for (let i = 0; i < letterPosAttr.count; i++) {
    letterRestY[i] = letterPosAttr.getY(i);
  }

  // 立体绯红火漆蜡封 + 压住信角的温润青灰鹅卵石
  const waxDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.030, 0.012, 12)), mats.waxSeal);
  waxDisc.position.set(0.075, 0.016, 0.085);
  const paperweight = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 12, 10)), mats.pebble);
  paperweight.scale.set(1.25, 0.62, 0.96);
  paperweight.position.set(-0.068, 0.028, -0.085);
  paperweight.castShadow = true;
  letterGroup.add(waxDisc, paperweight);

  // 雪瓷小花瓶（LatheGeometry）+ 5 枝高山淡紫蓝风铃草垂钟花束
  const bottleGroup = new THREE.Group();
  bottleGroup.position.set(-0.08, 0, -0.22);
  letterGroup.add(bottleGroup);

  const bottleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.052, 0.0),
    new THREE.Vector2(0.068, 0.06),
    new THREE.Vector2(0.062, 0.13),
    new THREE.Vector2(0.026, 0.19),
    new THREE.Vector2(0.034, 0.23),
    new THREE.Vector2(0.026, 0.232),
  ];
  const bottleMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bottleProfile, 16)), mats.porcelainBottle);
  bottleMesh.castShadow = true;
  const bottleGoldNeck = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.004, 6, 16)), mats.gold);
  bottleGoldNeck.rotation.x = Math.PI * 0.5;
  bottleGoldNeck.position.y = 0.20;
  bottleGroup.add(bottleMesh, bottleGoldNeck);

  const bellFlowerBouquet = new THREE.Group();
  bellFlowerBouquet.position.y = 0.21;
  bottleGroup.add(bellFlowerBouquet);

  const bellCupGeo = tracker.geo(new THREE.ConeGeometry(0.024, 0.046, 7, 1, true));
  const stemGeo = tracker.geo(new THREE.CylinderGeometry(0.0035, 0.0045, 0.22, 5));
  const stemSpecs = [
    { rx: 0.18, rz: -0.22, h: 1.05, col: 0 },
    { rx: -0.15, rz: 0.26, h: 0.96, col: 1 },
    { rx: 0.24, rz: 0.14, h: 0.88, col: 0 },
    { rx: -0.22, rz: -0.18, h: 0.92, col: 1 },
    { rx: 0.05, rz: 0.06, h: 1.12, col: 0 },
  ];
  for (let i = 0; i < stemSpecs.length; i++) {
    const ss = stemSpecs[i];
    const st = new THREE.Group();
    st.rotation.set(ss.rx, i * 1.25, ss.rz);
    const stemMesh = new THREE.Mesh(stemGeo, mats.frostStem);
    stemMesh.scale.y = ss.h;
    stemMesh.position.y = 0.11 * ss.h;
    st.add(stemMesh);

    // 每枝悬垂 2 朵钟形淡紫蓝风铃草小花
    [0.16 * ss.h, 0.22 * ss.h].forEach((by, bi) => {
      const bell = new THREE.Mesh(bellCupGeo, ss.col === 0 ? mats.bellflowerPetal : mats.bellflowerDeep);
      bell.position.set(bi === 0 ? 0.022 : -0.016, by, 0.012);
      bell.rotation.z = bi === 0 ? -0.45 : 0.35;
      st.add(bell);
    });
    bellFlowerBouquet.add(st);
  }

  // 2d. 石台右侧：热气袅袅的雪瓷银边暖茶保温壶杯组（比例精校至 0.95 完美契合 1.65m 主角尺度！）
  const tableTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.95,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  tableTeaSet.position.set(0.45, surfaceY, 0.02);
  tableTeaSet.rotation.y = -0.24;
  tableRoot.add(tableTeaSet);
  updaters.push((dt, elapsed) => {
    tableTeaSet.update(elapsed);
  });

  // 2e. 石台左后角精巧黄铜防风桌灯（无 PointLight，新增 4 根纤细黄铜防风笼柱与暖光玻璃）
  const deskLamp = new THREE.Group();
  deskLamp.position.set(-0.56, surfaceY, -0.22);
  const dlBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.078, 0.095, 0.045, 14)), mats.bronze);
  dlBase.position.y = 0.022;
  const dlGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.056, 0.19, 8)), mats.warmLampGlass);
  dlGlass.position.y = 0.135;
  const dlRibGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.20, 5));
  for (let ri = 0; ri < 4; ri++) {
    const ra = (ri / 4) * Math.PI * 2 + Math.PI * 0.25;
    const dlRib = new THREE.Mesh(dlRibGeo, mats.brassAged);
    dlRib.position.set(Math.cos(ra) * 0.064, 0.135, Math.sin(ra) * 0.064);
    deskLamp.add(dlRib);
  }
  const dlCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.086, 0.082, 8)), mats.brassAged);
  dlCap.position.y = 0.268;
  const dlRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.030, 0.006, 6, 12)), mats.gold);
  dlRing.position.y = 0.326;
  deskLamp.add(dlBase, dlGlass, dlCap, dlRing);
  tableRoot.add(deskLamp);

  // 石台阅读微交互暖金柔光精灵
  const letterGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const letterGlow = new THREE.Sprite(letterGlowMat);
  letterGlow.position.set(0.06, surfaceY + 0.36, 0.06);
  letterGlow.scale.set(1.25, 1.05, 1);
  tableRoot.add(letterGlow);

  // =========================================================================
  // 3. R5 优雅古铜雕花壁灯 × 2（平贴背面雪瓷大扶壁平整石墙面 x = ±8.15, y = 3.55, z = -4.58，
  //    稳居内侧附壁圆柱 ±7.35 与皇家蓝垂旗 ±9.4 中间，零半截穿柱、零挡风向标！）
  // =========================================================================
  const lanternPosts = [];
  const wallSconceSpecs = [
    { x: -8.15, y: 3.55, z: -4.58, side: -1 },
    { x:  8.15, y: 3.55, z: -4.58, side:  1 },
  ];
  const sconceBackGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.52, 0.06));
  const sconceGlassGeo = tracker.geo(new THREE.CylinderGeometry(0.155, 0.115, 0.34, 6));
  const sconceCapGeo = tracker.geo(new THREE.ConeGeometry(0.19, 0.18, 6));
  const sconceBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.125, 0.075, 0.10, 6));

  for (let i = 0; i < wallSconceSpecs.length; i++) {
    const ws = wallSconceSpecs[i];
    const sconce = new THREE.Group();
    sconce.position.set(ws.x, ws.y, ws.z);

    const plate = new THREE.Mesh(sconceBackGeo, mats.bronze);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.08, 0.03),
      new THREE.Vector3(0, -0.14, 0.24),
      new THREE.Vector3(0, 0.02, 0.42),
    ]);
    const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 12, 0.024, 8, false)), mats.brassAged);
    const lBase = new THREE.Mesh(sconceBaseGeo, mats.bronze);
    lBase.position.set(0, 0.05, 0.42);
    const lGlass = new THREE.Mesh(sconceGlassGeo, mats.warmLampGlass);
    lGlass.position.set(0, 0.26, 0.42);
    const lCap = new THREE.Mesh(sconceCapGeo, mats.brassAged);
    lCap.position.set(0, 0.51, 0.42);
    const lTip = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), mats.gold);
    lTip.position.set(0, 0.62, 0.42);
    sconce.add(plate, arm, lBase, lGlass, lCap, lTip);

    let ptLight = null;
    if (!isSoftware) {
      ptLight = new THREE.PointLight(0xffd486, 1.35, 11.5, 1.75);
      ptLight.position.set(0, 0.26, 0.52);
      sconce.add(ptLight);
    }

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffd78c,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.26, 0.46);
    halo.scale.set(1.18, 1.18, 1);
    sconce.add(halo);

    group.add(sconce);
    lanternPosts.push({
      update(elapsed, env) {
        const df = env ? (env.duskFactor || 0.5) : 0.5;
        const nf = env ? (env.nightFactor || 0) : 0;
        const breath = 0.94 + 0.06 * Math.sin(elapsed * 4.2 + i * 1.9);
        if (ptLight) ptLight.intensity = (0.75 + df * 0.72 + nf * 1.15) * breath;
        haloMat.opacity = (0.16 + df * 0.16 + nf * 0.24) * breath;
      },
    });
  }

  // =========================================================================
  // 4. R6 雪瓷蓝金雕花花盆绿植 × 4（彻底删除石板地上所有无盆无土的「发霉灌木球」与杂乱灰石纸屑！）
  // =========================================================================
  const foliageClusters = [];
  const urnProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.24, 0.06),
    new THREE.Vector2(0.15, 0.12),
    new THREE.Vector2(0.14, 0.22),
    new THREE.Vector2(0.26, 0.34),
    new THREE.Vector2(0.32, 0.52),
    new THREE.Vector2(0.34, 0.62),
    new THREE.Vector2(0.29, 0.64),
    new THREE.Vector2(0.27, 0.56),
  ];
  const urnGeo = tracker.geo(new THREE.LatheGeometry(urnProfile, 24));
  const urnBlueBandGeo = tracker.geo(new THREE.CylinderGeometry(0.305, 0.255, 0.11, 24, 1, true));
  const urnGoldRimGeo = tracker.geo(new THREE.TorusGeometry(0.32, 0.018, 8, 28));
  const urnGoldBaseGeo = tracker.geo(new THREE.TorusGeometry(0.22, 0.015, 8, 24));
  const urnSoilGeo = tracker.geo(new THREE.CircleGeometry(0.275, 20));
  const urnHandleGeo = tracker.geo(new THREE.TorusGeometry(0.075, 0.015, 8, 14, Math.PI));

  const planterSpecs = [
    // 外移脱离螺旋铁梯石亭前柱 (-11.55,-0.55) 与 (-14.85,-0.55) 达 0.70m+，彻底消除花盆穿爆石柱！
    { x: -10.85, z: -0.45, style: 'frostBloom', color: 0xe6f2ff, seed: 601 },
    { x: -15.55, z: -0.45, style: 'frostBloom', color: 0xe2eeff, seed: 613 },
    { x: -11.45, z:  2.55, style: 'ivy',        color: 0xd0e8dc, seed: 631 },
    { x:  11.45, z:  2.55, style: 'frostBloom', color: 0xe6f2ff, seed: 641 },
  ];

  for (let i = 0; i < planterSpecs.length; i++) {
    const ps = planterSpecs[i];
    const potGroup = new THREE.Group();
    potGroup.position.set(ps.x, 0, ps.z);

    // 柔和冷灰蓝接地阴影
    potGroup.add(H.createContactShadowDecal(tracker, {
      w: 0.92,
      d: 0.92,
      opacity: 0.36,
      y: 0.009,
      color: 0x243452,
    }));

    const urn = new THREE.Mesh(urnGeo, mats.snowMarble);
    urn.castShadow = true;
    urn.receiveShadow = true;
    const blueBand = new THREE.Mesh(urnBlueBandGeo, mats.royalBlueGlaze);
    blueBand.position.y = 0.44;
    const rimGold = new THREE.Mesh(urnGoldRimGeo, mats.gold);
    rimGold.rotation.x = Math.PI * 0.5;
    rimGold.position.y = 0.62;
    const baseGold = new THREE.Mesh(urnGoldBaseGeo, mats.gold);
    baseGold.rotation.x = Math.PI * 0.5;
    baseGold.position.y = 0.07;
    const soil = new THREE.Mesh(urnSoilGeo, mats.pottingSoil);
    soil.rotation.x = -Math.PI * 0.5;
    soil.position.y = 0.57;

    // 左右优雅鎏金花盆耳环
    [-1, 1].forEach((side) => {
      const hdl = new THREE.Mesh(urnHandleGeo, mats.gold);
      hdl.position.set(side * 0.31, 0.48, 0);
      hdl.rotation.z = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      potGroup.add(hdl);
    });

    const flora = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: ps.style,
      width: 0.58,
      height: 0.52,
      depth: 0.58,
      layers: 6,
      seed: ps.seed,
      color: ps.color,
      swayAmp: 0.042,
      withShadow: false,
    });
    flora.position.set(0, 0.54, 0);
    potGroup.add(urn, blueBand, rimGold, baseGold, soil, flora);
    group.add(potGroup);
    foliageClusters.push(flora);
  }

  // 清扫石板地面所有杂乱灰石块与纸屑，保持雪瓷大理石拼花广场极致洁净！
  const scatterClusters = [];

  // =========================================================================
  // 5. R7 高空斜穿塔拱的晚霞金 × 星河蓝体积流光微尘（H.createSunbeamDustMotes × 3）
  // =========================================================================
  const dustMotes = [];
  const moteSpecs = [
    { x: 0.0,  y: 3.6, z: -1.6, w: 7.4, h: 5.2, d: 4.2, count: isSoftware ? 34 : 68, seed: 811 },
    { x: -2.9, y: 2.3, z: 1.3,  w: 3.8, h: 3.6, d: 3.2, count: isSoftware ? 24 : 48, seed: 823 },
    { x: 4.6,  y: 2.4, z: -1.4, w: 4.4, h: 3.6, d: 3.2, count: isSoftware ? 24 : 48, seed: 829 },
  ];
  for (let i = 0; i < moteSpecs.length; i++) {
    const ms = moteSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: ms.count,
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: [0xffe4a0, 0xffc97d, 0x93c5fd, 0xe0f2fe],
      size: 21,
      opacity: 0.68,
      speed: 0.30,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    dustMotes.push(dm);
  }

  // =========================================================================
  // 6. R8 新增 2 处原著感 [E] 微交互（带 H.createFloorMarker，间距 >= 2.45m）
  // =========================================================================
  const state = {
    astrolabeIdx: 0,
    astrolabeBoost: 0,
    letterIdx: 0,
    letterPulse: 0,
  };

  const interactDefs = [
    {
      id: 'armillary_astrolabe',
      label: '观星黄铜浑天仪',
      prompt: '按 [E] 转动观星黄铜浑天仪 · 眺望七座雪峰',
      x: -2.45,
      z: 1.05,
      radius: 1.65,
      markerColor: 0x93c5fd,
      onInteract(api) {
        const msg = ASTROLABE_NOTES[state.astrolabeIdx % ASTROLABE_NOTES.length];
        state.astrolabeIdx++;
        state.astrolabeBoost = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('crystal');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.5, x: -2.65, y: 1.85, z: 1.55 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
    {
      id: 'bellflower_letter_table',
      label: '风铃草信笺石台',
      prompt: '按 [E] 拾读石台上压着风铃草的信笺',
      x: 3.15,
      z: -0.95,
      radius: 1.65,
      markerColor: 0xe5c16b,
      onInteract(api) {
        const msg = BELLFLOWER_LETTER_NOTES[state.letterIdx % BELLFLOWER_LETTER_NOTES.length];
        state.letterIdx++;
        state.letterPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffe4a0, intensity: 4.0, x: 3.25, y: 1.25, z: -1.65 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
  ];

  // 默认隐藏道具区 [E] 交互贴地发光圆环（彻底清除茶桌正下方与星仪旁石板上的淡青白半透明圆环痕迹，100% 保留 [E] 交互热点）
  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.56,
      isPortal: false,
      opacity: 0.0,
    });
    mk.group.position.set(d.x, 0, d.z);
    if (mk.group && Array.isArray(mk.group.children)) {
      for (let ci = 0; ci < mk.group.children.length; ci++) {
        const ch = mk.group.children[ci];
        if (!ch) continue;
        ch.visible = false;
        if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
          ch.material.uniforms.uOpacity.value = 0.0;
        }
      }
      mk.group.visible = false;
    }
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

  // =========================================================================
  // 逐帧动态更新（零每帧 GC 对象分配）
  // =========================================================================
  let astroSpin = 0;
  let frameTick = 0;
  const lampEnv = { sunFactor: 0.35, duskFactor: 0.65, nightFactor: 0, windStrength: 0.35 };

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.08);
    const t = Number.isFinite(elapsed) ? elapsed : 0;
    const e = env || lampEnv;
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.35;
    const duskF = e.duskFactor ?? 0.65;
    const nightF = e.nightFactor ?? 0;

    lampEnv.sunFactor = e.sunFactor ?? 0.35;
    lampEnv.duskFactor = Math.max(duskF, 0.32);
    lampEnv.nightFactor = nightF;
    lampEnv.windStrength = wind;

    // 1. 精密机械浑天仪：3 枚正齿轮精确咬合传动 + 4 层正交万向环进动 + 3 轨黄铜行星公转 + 暖金太阳核脉冲
    if (state.astrolabeBoost > 0.001) {
      state.astrolabeBoost = Math.max(0, state.astrolabeBoost - safeDt * 0.42);
    }
    const boostWave = state.astrolabeBoost > 0.001 ? Math.sin(state.astrolabeBoost * Math.PI) : 0;
    astroSpin += (0.34 + boostWave * 2.4) * safeDt;
    gearMain.rotation.y = astroSpin;
    gearFrontL.rotation.y = gearFrontLPhase - astroSpin * (24 / 14);
    gearFrontR.rotation.y = gearFrontRPhase - astroSpin * (24 / 16);
    gimbal1Pivot.rotation.x = 0.56 + Math.sin(astroSpin * 0.72) * 0.14;
    gimbal2Pivot.rotation.z = -0.44 + Math.cos(astroSpin * 0.95) * 0.18;
    gimbal3Pivot.rotation.x = -0.50 + Math.sin(astroSpin * 1.18 + 0.8) * 0.20;
    gimbal4Pivot.rotation.z = 0.42 + Math.cos(astroSpin * 1.45 + 1.5) * 0.22;
    planetOrbit1.rotation.y = astroSpin * 2.40;
    planetOrbit2.rotation.y = -astroSpin * 1.55;
    planetMoonPivot.rotation.y = astroSpin * 4.20;
    planetOrbit3.rotation.y = astroSpin * 0.92;
    geodesicCageGroup.rotation.y = -astroSpin * 0.55;
    mats.sunGoldCore.emissiveIntensity = Math.min(0.92, 0.52 + duskF * 0.05 + nightF * 0.06 + Math.sin(t * 2.6) * 0.03 + boostWave * 0.32);
    astrolabeHaloMat.opacity = Math.min(0.64, (0.12 + duskF * 0.05 + nightF * 0.08 + boostWave * 0.38) * (0.92 + 0.08 * Math.sin(t * 2.2)));
    const haloScale = 0.56 + boostWave * 0.44;
    astrolabeHalo.scale.set(haloScale, haloScale, 1);

    // 2. 风铃草信笺纸角微颤 + 雪瓷花束轻曳 + 防风桌灯暖光呼吸 + 交互光晕
    if (!isSoftware || (frameTick & 1) === 0) {
      const flutterAmp = 0.012 + wind * 0.022 + state.letterPulse * 0.018;
      for (let i = 0; i < letterPosAttr.count; i++) {
        const lx = letterPosAttr.getX(i);
        const lz = letterPosAttr.getZ(i);
        // 压石位于左上 (-0.068, -0.085)，右下自由纸角随风轻掀
        const freeDist = Math.max(0, (lx + 0.08) * 2.8 + (lz + 0.10) * 2.2);
        const lift = Math.max(0, freeDist) * (0.35 + 0.65 * Math.sin(t * (2.6 + wind * 2.8) + lx * 8.0)) * flutterAmp;
        letterPosAttr.setY(i, letterRestY[i] + lift);
      }
      letterPosAttr.needsUpdate = true;
    }

    bellFlowerBouquet.rotation.z = Math.sin(t * (1.9 + wind * 2.2)) * (0.04 + wind * 0.06);
    bellFlowerBouquet.rotation.x = Math.cos(t * 1.4) * (0.025 + wind * 0.04);
    mats.warmLampGlass.emissiveIntensity = 1.25 + duskF * 0.65 + nightF * 1.05 + Math.sin(t * 5.2) * 0.12;

    if (state.letterPulse > 0.001) {
      state.letterPulse = Math.max(0, state.letterPulse - safeDt * 0.65);
      const lp = Math.sin(state.letterPulse * Math.PI);
      letterGlowMat.opacity = lp * 0.46;
      const sc = 1.15 + (1.0 - state.letterPulse) * 0.42;
      letterGlow.scale.set(sc, sc * 0.84, 1);
    } else if (letterGlowMat.opacity > 0) {
      letterGlowMat.opacity = 0;
    }

    // 3. 抗风铜灯柱、风铃草蕨簇、地面枫叶信纸散落、高空体积光尘、茶雾书页与微交互地标
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(t + i * 0.85, lampEnv);
    }
    for (let i = 0; i < foliageClusters.length; i++) {
      foliageClusters[i].update(t, e);
    }
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(t, e);
    }
    for (let i = 0; i < dustMotes.length; i++) {
      dustMotes[i].update(safeDt, t, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, t, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      if (interactMarkers[i].group && interactMarkers[i].group.visible) {
        interactMarkers[i].update(t + i * 0.9);
      }
    }

    frameTick++;
  }

  function dispose() {
    for (let i = 0; i < hiddenBaseNodes.length; i++) {
      const item = hiddenBaseNodes[i];
      try {
        if (item.obj) item.obj.visible = item.prevVisible;
      } catch (_) {}
    }
    hiddenBaseNodes.length = 0;
    for (let i = 0; i < instMeshes.length; i++) {
      try {
        if (typeof instMeshes[i].dispose === 'function') instMeshes[i].dispose();
      } catch (_) {}
    }
    instMeshes.length = 0;
    updaters.length = 0;
    tracker.dispose();
  }

  return {
    group,
    interactables,
    update,
    dispose,
  };
}
