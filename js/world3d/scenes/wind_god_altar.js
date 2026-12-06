/**
 * wind_god_altar.js
 * 《转生千金～到了异世界就要悠闲地生活》 HD-2D 3D 场景模块
 * 场景：风暴眼 · 云巅风神古祭坛（卷三第 4.2 章《风暴眼》史诗 Boss 级苍穹神域）
 *
 * 五阶段只增不减精制架构：
 * 1. 精制：万丈翻涌云海浮空地貌、三层同心古白石圆台、左右浮空断桥、8 根后弧残破巨柱、云海浮空古神殿断柱群与悬浮巨岩碎片；
 * 2. 再精细化：4 套高分辨率程序化 Canvas 纹理（星盘符文阵/符文环带/三段刻铭碑/发光飞羽）、四大核心地标精雕；
 * 3. 高质量化：5 套自定义 GLSL Shader（漩涡云海、26m 雷云风暴墙、高空风暴眼极光风冠、猎猎风绸带、通天螺旋风柱）、6 道 3D 锯齿青白闪电弧与实时动态光影；
 * 4. 创意化：「风暴眼全开·风神试剑雷环」+「云海御风滑翔点」2 大震撼奇观 + 铭文逐段点亮 + 青铜风仪实时逆转全场气流；
 * 5. 检查：零外部 import、严格 walkBounds/视角防遮挡、tracker 全资源释放、update 零 GC 分配；
 *    终章精修增补：替换远景两侧简陋黑圆锥为漂浮在云海中的风化古神殿断裂石柱与悬浮巨岩碎片，相机后撤约 7.3%（dist 16.4→17.6, lookY 5.35, fov 44）让最外层巨型翠绿风神符文石环顶部完整入框不切顶。
 */

export const SCENE_META = {
  id: 'wind_god_altar',
  walkBounds: { minX: -16.5, maxX: 16.5, minZ: -2.4, maxZ: 2.5 },
  camera: { height: 5.5, dist: 17.6, fov: 44, lookY: 5.35, minX: -10.5, maxX: 10.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['风暴眼全开·风神试剑雷环', '云海御风滑翔点'],
};

/* ============================================================================
 * 确定性伪随机数与辅助工具（零外部依赖）
 * ============================================================================ */
function createSeededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/* ============================================================================
 * 自定义高分辨率程序化 Canvas 纹理生成器（均由 tracker.tex 统一释放）
 * ============================================================================ */

/** 1. 风神星盘与青金羽翼浮雕符文阵（漫反射 + 青金自发光双贴图，1024x1024） */
function createAltarAstrolabeTextures(THREE, tracker) {
  const sz = 1024;
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  const rng = createSeededRandom(90421);

  const diffC = makeCanvas(sz, sz);
  const dctx = diffC.getContext('2d');
  const emC = makeCanvas(sz, sz);
  const ectx = emC.getContext('2d');

  // 古白石径向基底
  const bg = dctx.createRadialGradient(cx, cy, 40, cx, cy, 512);
  bg.addColorStop(0, '#eef4fb');
  bg.addColorStop(0.45, '#d7e2ef');
  bg.addColorStop(0.82, '#b9c8da');
  bg.addColorStop(1, '#8fa2b8');
  dctx.fillStyle = bg;
  dctx.fillRect(0, 0, sz, sz);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, sz, sz);

  // 风蚀大理石斑驳与微裂纹
  for (let i = 0; i < 1400; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const rad = 2 + rng() * 14;
    dctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(52,68,94,0.055)';
    dctx.beginPath();
    dctx.arc(px, py, rad, 0, Math.PI * 2);
    dctx.fill();
  }

  // 放射状古石板拼接缝
  dctx.strokeStyle = 'rgba(54,70,94,0.45)';
  dctx.lineWidth = 3;
  const ringRadii = [124, 218, 326, 424, 488];
  ringRadii.forEach((r) => {
    dctx.beginPath();
    dctx.arc(cx, cy, r, 0, Math.PI * 2);
    dctx.stroke();
  });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = i % 3 === 0 ? 124 : 218;
    dctx.beginPath();
    dctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    dctx.lineTo(cx + Math.cos(a) * 498, cy + Math.sin(a) * 498);
    dctx.stroke();
  }

  // 青金星盘双层轨道（同时绘制到漫反射与自发光贴图）
  const drawRuneArcs = (ctx2d, strokeMain, strokeSub, glow) => {
    ctx2d.save();
    if (glow) {
      ctx2d.shadowColor = '#38f8e8';
      ctx2d.shadowBlur = 14;
    }
    [134, 210, 318, 340, 416, 468].forEach((r, idx) => {
      ctx2d.strokeStyle = idx % 2 === 0 ? strokeMain : strokeSub;
      ctx2d.lineWidth = idx === 2 || idx === 4 ? 5 : 2.8;
      ctx2d.beginPath();
      ctx2d.arc(cx, cy, r, 0, Math.PI * 2);
      ctx2d.stroke();
    });

    // 八方位苍穹圣羽浮雕与风神星芒
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const isMajor = i % 2 === 0;
      ctx2d.save();
      ctx2d.translate(cx, cy);
      ctx2d.rotate(a);

      // 锋利羽翼指针
      ctx2d.strokeStyle = isMajor ? strokeMain : strokeSub;
      ctx2d.lineWidth = isMajor ? 4.5 : 2.6;
      ctx2d.beginPath();
      ctx2d.moveTo(64, 0);
      ctx2d.lineTo(isMajor ? 412 : 316, 0);
      ctx2d.stroke();

      // 羽翼两侧弧纹
      ctx2d.beginPath();
      ctx2d.moveTo(138, 0);
      ctx2d.quadraticCurveTo(220, -34, 306, -12);
      ctx2d.quadraticCurveTo(250, -4, 152, 0);
      ctx2d.moveTo(138, 0);
      ctx2d.quadraticCurveTo(220, 34, 306, 12);
      ctx2d.quadraticCurveTo(250, 4, 152, 0);
      ctx2d.stroke();

      // 外圈菱形风神节点
      ctx2d.fillStyle = strokeMain;
      ctx2d.beginPath();
      ctx2d.moveTo(416, -12);
      ctx2d.lineTo(432, 0);
      ctx2d.lineTo(416, 12);
      ctx2d.lineTo(400, 0);
      ctx2d.closePath();
      ctx2d.fill();
      ctx2d.restore();
    }

    // 中圈 36 枚古代风神刻符
    ctx2d.strokeStyle = strokeMain;
    ctx2d.lineWidth = 2.6;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      ctx2d.save();
      ctx2d.translate(cx + Math.cos(a) * 378, cy + Math.sin(a) * 378);
      ctx2d.rotate(a + Math.PI * 0.5);
      ctx2d.beginPath();
      ctx2d.moveTo(-10, -12);
      ctx2d.lineTo(0, 12);
      ctx2d.lineTo(10, -12);
      if (i % 2 === 0) {
        ctx2d.moveTo(-7, 0);
        ctx2d.lineTo(7, 0);
      } else {
        ctx2d.moveTo(0, -14);
        ctx2d.lineTo(0, 14);
      }
      ctx2d.stroke();
      ctx2d.restore();
    }

    // 中央涡旋双翼星阵
    ctx2d.strokeStyle = strokeMain;
    ctx2d.lineWidth = 4;
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      ctx2d.beginPath();
      ctx2d.arc(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44, 52, a - 0.9, a + 1.5);
      ctx2d.stroke();
    }
    ctx2d.restore();
  };

  drawRuneArcs(dctx, '#4ea8b8', '#c9ad6a', false);
  drawRuneArcs(ectx, '#3ef6ea', '#e6c87a', true);

  const map = tracker.tex(new THREE.CanvasTexture(diffC));
  const emissiveMap = tracker.tex(new THREE.CanvasTexture(emC));
  if ('SRGBColorSpace' in THREE) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  map.anisotropy = 4;
  emissiveMap.anisotropy = 4;
  return { map, emissiveMap };
}

/** 2. 疾风符文石环雕纹条带纹理（1024x128 · 精雕大理石拱石拼缝 + 典雅稀疏香槟金与淡冰青星轨刻符） */
function createRuneRingStripTextures(THREE, tracker) {
  const w = 1024;
  const h = 128;
  const rng = createSeededRandom(55213);
  const diffC = makeCanvas(w, h);
  const dctx = diffC.getContext('2d');
  const emC = makeCanvas(w, h);
  const ectx = emC.getContext('2d');

  // 温润雪瓷大理石拱石基底
  const g = dctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#c6d5e8');
  g.addColorStop(0.22, '#edf4fc');
  g.addColorStop(0.55, '#e2edf9');
  g.addColorStop(0.84, '#cad8ea');
  g.addColorStop(1, '#a9bdd6');
  dctx.fillStyle = g;
  dctx.fillRect(0, 0, w, h);

  // 细腻大理石自然云纹与微风蚀肌理
  for (let i = 0; i < 360; i++) {
    dctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(64,86,118,0.05)';
    dctx.fillRect(rng() * w, rng() * h, 8 + rng() * 34, 2 + rng() * 5);
  }

  // 纪念碑式石环拱石（Voussoir）分段拼缝线（每 128px 一块精雕巨石）
  for (let x = 0; x < w; x += 128) {
    dctx.fillStyle = 'rgba(58,76,104,0.34)';
    dctx.fillRect(x, 0, 3, h);
    dctx.fillStyle = 'rgba(255,255,255,0.42)';
    dctx.fillRect(x + 3, 0, 2, h);
  }

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  const drawAstrolabeBand = (ctx2d, colCyan, colGold, glow) => {
    ctx2d.save();
    if (glow) {
      ctx2d.shadowColor = '#7dd3fc';
      ctx2d.shadowBlur = 6;
    }
    // 双侧纤细古金镶边槽线
    ctx2d.fillStyle = colGold;
    ctx2d.fillRect(0, 14, w, 3);
    ctx2d.fillRect(0, h - 17, w, 3);

    // 稀疏精雅星盘分度与手写体苍穹风符（绝非密集绿色波纹风管！）
    ctx2d.strokeStyle = colGold;
    ctx2d.lineWidth = 1.8;
    for (let x = 16; x < w; x += 32) {
      const major = x % 128 === 64;
      ctx2d.beginPath();
      ctx2d.moveTo(x, 20);
      ctx2d.lineTo(x, major ? 34 : 27);
      ctx2d.moveTo(x, h - 20);
      ctx2d.lineTo(x, major ? h - 34 : h - 27);
      ctx2d.stroke();
    }

    ctx2d.strokeStyle = colCyan;
    ctx2d.lineWidth = 2.4;
    for (let i = 0; i < 8; i++) {
      const cx = i * 128 + 64;
      const cy = h * 0.5;
      // 典雅流线风翼星弧铭记
      ctx2d.beginPath();
      ctx2d.moveTo(cx - 28, cy);
      ctx2d.quadraticCurveTo(cx - 10, cy - 16, cx + 10, cy);
      ctx2d.quadraticCurveTo(cx + 22, cy + 12, cx + 32, cy - 4);
      ctx2d.stroke();

      // 精细菱星节点
      ctx2d.strokeStyle = colGold;
      ctx2d.lineWidth = 1.8;
      ctx2d.beginPath();
      ctx2d.moveTo(cx, cy - 11);
      ctx2d.lineTo(cx + 7, cy);
      ctx2d.lineTo(cx, cy + 11);
      ctx2d.lineTo(cx - 7, cy);
      ctx2d.closePath();
      ctx2d.stroke();
      ctx2d.strokeStyle = colCyan;
      ctx2d.lineWidth = 2.4;
    }
    ctx2d.restore();
  };

  drawAstrolabeBand(dctx, '#4f86a6', '#c9aa5e', false);
  drawAstrolabeBand(ectx, '#7be6ff', '#e8c776', true);

  const map = tracker.tex(new THREE.CanvasTexture(diffC));
  const emissiveMap = tracker.tex(new THREE.CanvasTexture(emC));
  [map, emissiveMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 1);
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
  });
  return { map, emissiveMap };
}

/** 3. 左侧风神刻铭巨石碑纹理（手写书法体古风神符文 + 展翼浮雕 + 风蚀裂纹，512x768） */
function createInscriptionSteleTextures(THREE, tracker) {
  const w = 512;
  const h = 768;
  const rng = createSeededRandom(31907);

  const diffC = makeCanvas(w, h);
  const dctx = diffC.getContext('2d');
  const emC = makeCanvas(w, h);
  const ectx = emC.getContext('2d');

  // 温润风蚀浅雪瓷花岗石底
  const g = dctx.createLinearGradient(0, 0, w * 0.25, h);
  g.addColorStop(0, '#dae4f0');
  g.addColorStop(0.5, '#c2d0e2');
  g.addColorStop(1, '#98aac2');
  dctx.fillStyle = g;
  dctx.fillRect(0, 0, w, h);

  // 有机大理石矿脉与风霜斑驳
  for (let i = 0; i < 520; i++) {
    dctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(42,58,82,0.065)';
    dctx.beginPath();
    dctx.ellipse(rng() * w, rng() * h, 6 + rng() * 24, 2 + rng() * 6, rng() * Math.PI, 0, Math.PI * 2);
    dctx.fill();
  }

  // 自然风蚀分叉细裂纹（暗影槽 + 亮沿高光，凸显千年古碑质感）
  const drawCrack = (x0, y0, steps, dxBase, dyBase) => {
    let cx = x0;
    let cy = y0;
    const pts = [[cx, cy]];
    for (let s = 0; s < steps; s++) {
      cx += dxBase + (rng() - 0.5) * 26;
      cy += dyBase + (rng() - 0.35) * 24;
      pts.push([cx, cy]);
    }
    dctx.strokeStyle = 'rgba(48,62,84,0.44)';
    dctx.lineWidth = 2.0;
    dctx.beginPath();
    pts.forEach(([px, py], idx) => (idx === 0 ? dctx.moveTo(px, py) : dctx.lineTo(px, py)));
    dctx.stroke();
    dctx.strokeStyle = 'rgba(244,250,255,0.34)';
    dctx.lineWidth = 1.2;
    dctx.beginPath();
    pts.forEach(([px, py], idx) => (idx === 0 ? dctx.moveTo(px + 1.5, py + 1.0) : dctx.lineTo(px + 1.5, py + 1.0)));
    dctx.stroke();
  };
  drawCrack(48, 162, 6, 18, 22);
  drawCrack(466, 392, 7, -16, 26);
  drawCrack(92, 690, 5, 20, -14);

  // 拱顶式古典凹刻碑框（双线斜角浮雕明暗，告别生硬矩形框）
  dctx.strokeStyle = 'rgba(66,84,110,0.52)';
  dctx.lineWidth = 6;
  dctx.beginPath();
  dctx.moveTo(34, h - 34);
  dctx.lineTo(34, 134);
  dctx.quadraticCurveTo(34, 34, w * 0.5, 34);
  dctx.quadraticCurveTo(w - 34, 34, w - 34, 134);
  dctx.lineTo(w - 34, h - 34);
  dctx.closePath();
  dctx.stroke();
  dctx.strokeStyle = 'rgba(240,248,255,0.52)';
  dctx.lineWidth = 2;
  dctx.stroke();

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  // 手写书法体风神古篆笔画绘制器（零重复游戏手柄按键网格！）
  const drawCalligraphicScript = (ctx2d, colMain, colGold, glow) => {
    ctx2d.save();
    ctx2d.lineCap = 'round';
    ctx2d.lineJoin = 'round';
    if (glow) {
      ctx2d.shadowColor = '#74e6ff';
      ctx2d.shadowBlur = 9;
    }

    // 碑顶展翼苍穹风神浮雕徽记（双侧流线三羽 + 中心风眼旋涡）
    const emX = w * 0.5;
    const emY = 122;
    ctx2d.strokeStyle = colGold;
    ctx2d.lineWidth = 3.2;
    ctx2d.beginPath();
    for (let s = 0; s <= 72; s++) {
      const t = s / 72;
      const a = t * Math.PI * 3.5;
      const r = 3 + t * 24;
      const sx = emX + Math.cos(a) * r;
      const sy = emY + Math.sin(a) * r;
      if (s === 0) ctx2d.moveTo(sx, sy);
      else ctx2d.lineTo(sx, sy);
    }
    ctx2d.stroke();

    [-1, 1].forEach((side) => {
      ctx2d.strokeStyle = colMain;
      ctx2d.lineWidth = 3.2;
      for (let f = 0; f < 3; f++) {
        const reach = 136 - f * 24;
        const lift = 34 - f * 14;
        ctx2d.beginPath();
        ctx2d.moveTo(emX + side * 26, emY + f * 10 - 6);
        ctx2d.quadraticCurveTo(emX + side * (reach * 0.56), emY - lift, emX + side * reach, emY - lift * 0.35 + f * 12);
        ctx2d.stroke();
      }
    });

    // 三段古神域连笔铭文（流动书法曲线 + 变宽起收笔 + 卷草段隔线）
    const scriptRng = createSeededRandom(82019);
    const sections = [212, 396, 578];
    sections.forEach((sy) => {
      // 古典风卷分段饰线
      ctx2d.strokeStyle = colGold;
      ctx2d.lineWidth = 2.0;
      ctx2d.beginPath();
      ctx2d.moveTo(78, sy - 26);
      ctx2d.quadraticCurveTo(w * 0.5, sy - 38, w - 78, sy - 26);
      ctx2d.stroke();
      ctx2d.beginPath();
      ctx2d.arc(w * 0.5, sy - 32, 4, 0, Math.PI * 2);
      ctx2d.stroke();

      // 每段 4 行有机古风神手写连笔符文
      ctx2d.strokeStyle = colMain;
      for (let line = 0; line < 4; line++) {
        const baseY = sy + line * 31;
        const margin = line === 3 ? 115 : 74 + (scriptRng() - 0.5) * 14;
        let xCur = margin;
        const xEnd = w - margin;
        while (xCur < xEnd - 22) {
          const wordSpan = 26 + scriptRng() * 44;
          const xNext = Math.min(xEnd, xCur + wordSpan);
          const steps = 3 + Math.floor(scriptRng() * 3);
          ctx2d.lineWidth = 2.1 + scriptRng() * 1.4;
          ctx2d.beginPath();
          ctx2d.moveTo(xCur, baseY + (scriptRng() - 0.5) * 8);
          for (let k = 1; k <= steps; k++) {
            const frac = k / steps;
            const px = xCur + (xNext - xCur) * frac;
            const py = baseY + (scriptRng() - 0.5) * 16;
            const cx = xCur + (xNext - xCur) * (frac - 0.5 / steps);
            const cy = baseY + (scriptRng() - 0.5) * 24;
            ctx2d.quadraticCurveTo(cx, cy, px, py);
          }
          ctx2d.stroke();

          // 偶尔点缀纤细古体斜竖锋或上扬点饰
          if (scriptRng() > 0.45) {
            const mx = (xCur + xNext) * 0.5;
            ctx2d.lineWidth = 1.6;
            ctx2d.beginPath();
            ctx2d.moveTo(mx + 3, baseY - 12);
            ctx2d.quadraticCurveTo(mx - 4, baseY, mx - 2, baseY + 11);
            ctx2d.stroke();
          }
          if (scriptRng() > 0.62) {
            ctx2d.fillStyle = colGold;
            ctx2d.beginPath();
            ctx2d.arc(xCur + (xNext - xCur) * 0.35, baseY - 13, 2.2, 0, Math.PI * 2);
            ctx2d.fill();
          }
          xCur = xNext + 10 + scriptRng() * 14;
        }
      }
    });
    ctx2d.restore();
  };

  drawCalligraphicScript(dctx, '#496782', '#b89448', false);
  drawCalligraphicScript(ectx, '#68ecff', '#f4d58d', true);

  const map = tracker.tex(new THREE.CanvasTexture(diffC));
  const emissiveMap = tracker.tex(new THREE.CanvasTexture(emC));
  if ('SRGBColorSpace' in THREE) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  return { map, emissiveMap };
}

/** 4. 3D 青白光羽粒子与滑翔风翼纹理（128x256） */
function createFeatherGlowTexture(THREE, tracker) {
  const w = 128;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, 12, 0, h - 12);
  grad.addColorStop(0, 'rgba(255,255,255,0.98)');
  grad.addColorStop(0.35, 'rgba(155,250,245,0.92)');
  grad.addColorStop(0.78, 'rgba(64,225,220,0.68)');
  grad.addColorStop(1, 'rgba(56,189,248,0.0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 10);
  ctx.bezierCurveTo(w * 0.92, 58, w * 0.88, 168, w * 0.5, 240);
  ctx.bezierCurveTo(w * 0.12, 168, w * 0.08, 58, w * 0.5, 10);
  ctx.closePath();
  ctx.fill();

  // 中央羽轴高光与细羽枝
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 18);
  ctx.lineTo(w * 0.5, 244);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(220,255,255,0.45)';
  ctx.lineWidth = 1.6;
  for (let y = 46; y < 206; y += 18) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5, y);
    ctx.lineTo(w * 0.5 - 32, y - 16);
    ctx.moveTo(w * 0.5, y);
    ctx.lineTo(w * 0.5 + 32, y - 16);
    ctx.stroke();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ============================================================================
 * 立体 3D 锯齿青白闪电弧构造器（真正带厚度的 3D 交叉亮光带，Bloom 效果炸裂）
 * ============================================================================ */
function createLightningBoltMesh(THREE, tracker, start, end, seed, width = 0.22) {
  const rng = createSeededRandom(seed);
  const segs = 14;
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = start[0] + (end[0] - start[0]) * t;
    const y = start[1] + (end[1] - start[1]) * t;
    const z = start[2] + (end[2] - start[2]) * t;
    const edgeFade = Math.sin(t * Math.PI);
    const jitter = edgeFade * 1.45;
    pts.push(
      x + (rng() - 0.5) * jitter * 1.6,
      y + (rng() - 0.5) * jitter * 0.5,
      z + (rng() - 0.5) * jitter * 1.2
    );
  }

  // 构建主干双正交十字扁带 + 2 条分叉细电弧
  const positions = [];
  const uvs = [];
  const indices = [];
  let vCursor = 0;

  const pushRibbon = (arrPts, ribWidth) => {
    const n = arrPts.length / 3;
    for (let plane = 0; plane < 2; plane++) {
      const ox = plane === 0 ? ribWidth : 0;
      const oz = plane === 1 ? ribWidth : 0;
      for (let i = 0; i < n; i++) {
        const px = arrPts[i * 3];
        const py = arrPts[i * 3 + 1];
        const pz = arrPts[i * 3 + 2];
        const taper = 1.0 - (i / (n - 1)) * 0.45;
        positions.push(px - ox * taper, py, pz - oz * taper);
        positions.push(px + ox * taper, py, pz + oz * taper);
        const v = i / (n - 1);
        uvs.push(0, v, 1, v);
        if (i < n - 1) {
          const base = vCursor + i * 2;
          indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        }
      }
      vCursor += n * 2;
    }
  };

  pushRibbon(pts, width);

  // 添加两条闪电分叉
  [4, 8].forEach((branchIdx, bi) => {
    const bx = pts[branchIdx * 3];
    const by = pts[branchIdx * 3 + 1];
    const bz = pts[branchIdx * 3 + 2];
    const bPts = [bx, by, bz];
    const dirX = (bi === 0 ? -1 : 1) * (1.2 + rng() * 1.4);
    for (let k = 1; k <= 4; k++) {
      const f = k / 4;
      bPts.push(
        bx + dirX * f + (rng() - 0.5) * 0.65,
        by - f * (2.6 + rng() * 1.4),
        bz + (rng() - 0.5) * 1.1
      );
    }
    pushRibbon(bPts, width * 0.52);
  });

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
      uIntensity: { value: 0.0 },
      uColorCore: { value: new THREE.Color(0xf2ffff) },
      uColorEdge: { value: new THREE.Color(0x38f8e8) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      uniform vec3 uColorCore;
      uniform vec3 uColorEdge;
      varying vec2 vUv;
      void main() {
        float edge = 1.0 - abs(vUv.x - 0.5) * 2.0;
        float core = pow(clamp(edge, 0.0, 1.0), 2.4);
        float glow = pow(clamp(edge, 0.0, 1.0), 0.7);
        vec3 col = mix(uColorEdge, uColorCore, core) * (1.4 + uIntensity * 1.2);
        float alpha = glow * uIntensity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  return { mesh, mat };
}

/* ============================================================================
 * 希腊 / 哥特浮空云海神殿高精度建筑构件工厂（零 NaN，全登记 tracker）
 * ============================================================================ */

/** 1. 真实 16 道凹槽古典大理石柱身（支持经典卷杀收分 + 自然斜断风蚀切面与凹凸断口封盖） */
function createFlutedMarbleShaftGeo(THREE, tracker, {
  rTop = 0.46,
  rBot = 0.56,
  height = 8.0,
  flutes = 16,
  radialPerFlute = 4,
  heightSegs = 14,
  fluteDepth = 0.048,
  entasis = 0.032,
  obliqueTop = null,
  obliqueBottom = null,
  seed = 101,
} = {}) {
  const safeH = Math.max(0.5, height);
  const radSegs = Math.max(12, flutes * radialPerFlute);
  const stride = radSegs + 1;
  const positions = [];
  const uvs = [];
  const indices = [];

  const evalRimRadius = (u, v, botFade, topFade) => {
    const rLin = rBot + (rTop - rBot) * v;
    const rEnt = rLin * (1.0 + Math.sin(v * Math.PI) * entasis);
    const fPhase = (u * flutes) % 1.0;
    let groove = 0;
    if (fPhase > 0.12 && fPhase < 0.88) {
      const lt = (fPhase - 0.12) / 0.76;
      groove = Math.pow(Math.max(0, Math.sin(lt * Math.PI)), 0.75);
    }
    const env = Math.min(botFade, topFade);
    return Math.max(0.08, rEnt - groove * fluteDepth * env);
  };

  const evalBounds = (theta) => {
    const nx = Math.cos(theta);
    const nz = Math.sin(theta);
    let yMin = 0;
    let yMax = safeH;
    if (obliqueBottom) {
      const rgh = obliqueBottom.rough !== undefined ? obliqueBottom.rough : 1.0;
      const jag = (Math.sin(theta * 3.0 + seed * 1.3) * 0.075 + Math.cos(theta * 7.0 - seed) * 0.038) * rgh;
      yMin = (obliqueBottom.tiltX * nx + obliqueBottom.tiltZ * nz) * rBot + jag;
    }
    if (obliqueTop) {
      const rgh = obliqueTop.rough !== undefined ? obliqueTop.rough : 1.0;
      const jag = (Math.sin(theta * 3.0 + seed) * 0.085 + Math.cos(theta * 7.0 + seed * 1.7) * 0.042) * rgh;
      yMax = safeH + (obliqueTop.tiltX * nx + obliqueTop.tiltZ * nz) * rTop + jag;
    }
    if (yMax < yMin + 0.25) yMax = yMin + 0.25;
    return [yMin, yMax];
  };

  // 侧面凹槽柱身顶点与索引
  const topRim = [];
  const botRim = [];
  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs;
    const botFade = obliqueBottom ? 1.0 : Math.min(1.0, v / 0.055);
    const topFade = obliqueTop ? 1.0 : Math.min(1.0, (1.0 - v) / 0.055);
    for (let ix = 0; ix <= radSegs; ix++) {
      const u = ix / radSegs;
      const theta = u * Math.PI * 2;
      const [yMin, yMax] = evalBounds(theta);
      const r = evalRimRadius(u, v, botFade, topFade);
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      const y = yMin + (yMax - yMin) * v;
      positions.push(x, y, z);
      uvs.push(u * 2.0, v * (safeH * 0.45));
      if (iy === heightSegs && ix < radSegs) topRim.push([x, y, z, theta, r]);
      if (iy === 0 && ix < radSegs) botRim.push([x, y, z, theta, r]);
    }
  }
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radSegs; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  // 独立法线折痕的顶/底斜断石质封盖（两环立体凹凸石纹断口，彻底杜绝平滑齐切感）
  const appendCap = (rim, isTop, obCfg) => {
    const baseIdx = positions.length / 3;
    const n = rim.length;
    const avgY = rim.reduce((acc, p) => acc + p[1], 0) / Math.max(1, n);
    const sign = isTop ? 1 : -1;
    const centerRelief = obCfg ? sign * (obCfg.centerLift !== undefined ? obCfg.centerLift : 0.075) : 0;

    // 中心点
    positions.push(0, avgY + centerRelief, 0);
    uvs.push(0.5, 0.5);

    // 内圈折面断口环（r * 0.54）与外沿环（独立顶点保持棱角折痕）
    const midStart = baseIdx + 1;
    const outerStart = midStart + n;
    for (let i = 0; i < n; i++) {
      const [rx, ry, rz, th] = rim[i];
      const stepJag = obCfg ? sign * (Math.sin(th * 5.0 + seed * 2.1) * 0.055 + Math.cos(th * 2.0 - seed) * 0.04) : 0;
      const mx = rx * 0.52;
      const mz = rz * 0.52;
      const my = avgY + (ry - avgY) * 0.55 + stepJag;
      positions.push(mx, my, mz);
      uvs.push(0.5 + Math.cos(th) * 0.26, 0.5 + Math.sin(th) * 0.26);
    }
    for (let i = 0; i < n; i++) {
      const [rx, ry, rz, th] = rim[i];
      positions.push(rx, ry, rz);
      uvs.push(0.5 + Math.cos(th) * 0.5, 0.5 + Math.sin(th) * 0.5);
    }

    for (let i = 0; i < n; i++) {
      const iNext = (i + 1) % n;
      const m0 = midStart + i;
      const m1 = midStart + iNext;
      const o0 = outerStart + i;
      const o1 = outerStart + iNext;
      if (isTop) {
        indices.push(baseIdx, m1, m0);
        indices.push(m0, m1, o1, m0, o1, o0);
      } else {
        indices.push(baseIdx, m0, m1);
        indices.push(m0, o1, m1, m0, o0, o1);
      }
    }
  };

  appendCap(topRim, true, obliqueTop);
  appendCap(botRim, false, obliqueBottom);

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** 2. 完整希腊阿提卡 / 哥特多阶大理石柱础（方石踏步 + 凹弧双圆环车床柱脚 + 黄铜镶环） */
function createClassicalColumnBase(THREE, tracker, radius, whiteMat, weatheredMat, brassMat) {
  const g = new THREE.Group();
  const s = radius / 0.56;

  // 双阶倒角方石柱座
  const plinthLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76 * s, 0.28, 1.76 * s)), weatheredMat);
  plinthLow.position.y = 0.14;
  plinthLow.receiveShadow = true;
  plinthLow.castShadow = true;

  const plinthHigh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52 * s, 0.22, 1.52 * s)), whiteMat);
  plinthHigh.position.y = 0.39;
  plinthHigh.receiveShadow = true;
  plinthHigh.castShadow = true;

  // 阿提卡双圆线脚车床柱脚（下圆环 -> 凹弧 Scotia -> 上圆环 -> 柱颈圆线）
  const atticProfile = [
    new THREE.Vector2(0.75 * s, 0.0),
    new THREE.Vector2(0.77 * s, 0.09),
    new THREE.Vector2(0.72 * s, 0.16),
    new THREE.Vector2(0.62 * s, 0.24),
    new THREE.Vector2(0.68 * s, 0.33),
    new THREE.Vector2(0.65 * s, 0.40),
    new THREE.Vector2(0.58 * s, 0.46),
  ];
  const atticBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(atticProfile, 24)), whiteMat);
  atticBase.position.y = 0.50;
  atticBase.receiveShadow = true;
  atticBase.castShadow = true;

  const brassCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.61 * s, 0.028, 8, 28)), brassMat);
  brassCollar.rotation.x = Math.PI * 0.5;
  brassCollar.position.y = 0.94;

  g.add(plinthLow, plinthHigh, atticBase, brassCollar);
  return { group: g, topY: 0.96 };
}

/** 3. 精雕希腊科林斯-哥特柱头（颈环 + 钟形雕花托 + 双层 16 瓣毛茛风翼叶饰 + 四角涡卷 Volutes + 多阶冠板） */
function createCarvedTempleCapital(THREE, tracker, radius, whiteMat, weatheredMat, brassMat, runeMat) {
  const g = new THREE.Group();
  const s = radius / 0.46;

  // 柱颈线脚与黄铜细箍
  const neckRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.49 * s, 0.036, 8, 24)), brassMat);
  neckRing.rotation.x = Math.PI * 0.5;
  neckRing.position.y = 0.02;
  const runeRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.51 * s, 0.02, 6, 24)), runeMat);
  runeRing.rotation.x = Math.PI * 0.5;
  runeRing.position.y = 0.08;

  // 钟形喇叭状柱头体（LatheGeometry）
  const bellProfile = [
    new THREE.Vector2(0.46 * s, 0.0),
    new THREE.Vector2(0.49 * s, 0.16),
    new THREE.Vector2(0.58 * s, 0.42),
    new THREE.Vector2(0.74 * s, 0.68),
    new THREE.Vector2(0.80 * s, 0.78),
  ];
  const bell = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bellProfile, 20)), whiteMat);
  bell.position.y = 0.04;
  bell.castShadow = true;
  g.add(neckRing, runeRing, bell);

  // 双层雕刻毛茛风翼叶片（下层 8 瓣 + 上层错位 8 瓣）
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.11, 0.08, 0.13, 0.24, 0.06, 0.38);
  leafShape.lineTo(0, 0.46);
  leafShape.lineTo(-0.06, 0.38);
  leafShape.bezierCurveTo(-0.13, 0.24, -0.11, 0.08, 0, 0);
  const leafGeo = tracker.geo(new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 6,
  }));
  leafGeo.translate(0, 0, -0.022);

  for (let tier = 0; tier < 2; tier++) {
    const count = 8;
    const rOff = (tier === 0 ? 0.51 : 0.59) * s;
    const yOff = tier === 0 ? 0.08 : 0.34;
    const tiltOut = tier === 0 ? 0.28 : 0.44;
    const lScale = (tier === 0 ? 0.88 : 1.04) * s;
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2 + tier * (Math.PI / count);
      const leaf = new THREE.Mesh(leafGeo, tier === 0 ? weatheredMat : whiteMat);
      leaf.scale.setScalar(lScale);
      leaf.position.set(Math.cos(a) * rOff, yOff, Math.sin(a) * rOff);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = -a + Math.PI * 0.5;
      leaf.rotation.x = tiltOut;
      g.add(leaf);
    }
  }

  // 四角古典实体涡卷角饰（温润实体大理石螺鼓 + 淡金浮雕螺旋线，彻底消除暗洞机器人眼！）
  const voluteDrumGeo = tracker.geo(new THREE.CylinderGeometry(0.145 * s, 0.145 * s, 0.125 * s, 18));
  const voluteReliefRingGeo = tracker.geo(new THREE.TorusGeometry(0.095 * s, 0.015 * s, 6, 18));
  const voluteBossGeo = tracker.geo(new THREE.SphereGeometry(0.042 * s, 10, 8));
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
    const vx = Math.cos(a) * 0.70 * s;
    const vz = Math.sin(a) * 0.70 * s;
    const vHolder = new THREE.Group();
    vHolder.position.set(vx, 0.68, vz);
    vHolder.rotation.y = -a;
    const drum = new THREE.Mesh(voluteDrumGeo, whiteMat);
    drum.rotation.z = Math.PI * 0.5;
    const reliefL = new THREE.Mesh(voluteReliefRingGeo, brassMat);
    reliefL.rotation.y = Math.PI * 0.5;
    reliefL.position.x = 0.064 * s;
    const reliefR = reliefL.clone();
    reliefR.position.x = -0.064 * s;
    const bossL = new THREE.Mesh(voluteBossGeo, brassMat);
    bossL.scale.set(0.45, 1.0, 1.0);
    bossL.position.x = 0.066 * s;
    const bossR = bossL.clone();
    bossR.position.x = -0.066 * s;
    vHolder.add(drum, reliefL, reliefR, bossL, bossR);
    g.add(vHolder);
  }

  // 多阶雕花柱顶冠板（Abacus）与黄铜镶线
  const abacusLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36 * s, 0.14, 1.36 * s)), weatheredMat);
  abacusLow.position.y = 0.86;
  const abacusBrass = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.44 * s, 0.05, 1.44 * s)), brassMat);
  abacusBrass.position.y = 0.95;
  const abacusTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56 * s, 0.16, 1.56 * s)), whiteMat);
  abacusTop.position.y = 1.05;
  abacusTop.castShadow = true;
  g.add(abacusLow, abacusBrass, abacusTop);

  return { group: g, height: 1.13 };
}

/** 连续光滑圆柱弧面实体额枋/挑檐扫掠几何器（零乐高台阶拼块！） */
function createSmoothArcBandGeo(THREE, tracker, rInner, rOuter, yBot, yTop, angStart, angEnd, segs = 24) {
  const n = Math.max(4, segs);
  const pos = [];
  const uv = [];
  const idx = [];
  const pushQuad = (a, b, c, d, u0, u1) => {
    const base = pos.length / 3;
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
    uv.push(u0, 0, u1, 0, u1, 1, u0, 1);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  for (let i = 0; i < n; i++) {
    const f0 = i / n;
    const f1 = (i + 1) / n;
    const a0 = angStart + (angEnd - angStart) * f0;
    const a1 = angStart + (angEnd - angStart) * f1;
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    const ib0 = [c0 * rInner, yBot, s0 * rInner];
    const ib1 = [c1 * rInner, yBot, s1 * rInner];
    const it0 = [c0 * rInner, yTop, s0 * rInner];
    const it1 = [c1 * rInner, yTop, s1 * rInner];
    const ob0 = [c0 * rOuter, yBot, s0 * rOuter];
    const ob1 = [c1 * rOuter, yBot, s1 * rOuter];
    const ot0 = [c0 * rOuter, yTop, s0 * rOuter];
    const ot1 = [c1 * rOuter, yTop, s1 * rOuter];
    // 外弧面、内弧面、顶面、底面（独立法线棱角清晰）
    pushQuad(ob0, ob1, ot1, ot0, f0, f1);
    pushQuad(ib1, ib0, it0, it1, f1, f0);
    pushQuad(it0, ot0, ot1, it1, f0, f1);
    pushQuad(ib1, ob1, ob0, ib0, f1, f0);
    if (i === 0) pushQuad(ib0, ob0, ot0, it0, 0, 1);
    if (i === n - 1) pushQuad(ob1, ib1, it1, ot1, 0, 1);
  }
  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** 4. 连续光滑圆弧古典神殿额枋檐口（无乐高台阶拼接块、无残口十二面体石骰！） */
function createCurvedArchitraveSpan(THREE, tracker, {
  radius = 8.65,
  centerZ = -4.2,
  angleStart,
  angleEnd,
  yBase = 9.05,
  segs = 18,
  brokenStart = false,
  brokenEnd = false,
  whiteMat,
  weatheredMat,
  brassMat,
} = {}) {
  const g = new THREE.Group();
  const totalAng = angleEnd - angleStart;
  if (!Number.isFinite(totalAng) || Math.abs(totalAng) < 0.04) return g;

  const arcHolder = new THREE.Group();
  arcHolder.position.set(0, yBase, centerZ);
  g.add(arcHolder);

  const smoothSegs = Math.max(12, segs * 4);
  const trimStart = brokenStart ? 0.028 : 0.0;
  const trimEnd = brokenEnd ? 0.028 : 0.0;

  // 连续圆弧多阶古典线脚剖面：双层额枋 + 香槟金冠线 + 凹刻檐壁 + 挑檐板 + 冠顶线脚
  const layers = [
    { hw: 0.51, y0: 0.00, y1: 0.27, insetS: 0, insetE: 0, mat: weatheredMat },
    { hw: 0.57, y0: 0.27, y1: 0.52, insetS: trimStart * 0.35, insetE: trimEnd * 0.35, mat: whiteMat },
    { hw: 0.62, y0: 0.52, y1: 0.59, insetS: trimStart * 0.45, insetE: trimEnd * 0.45, mat: brassMat },
    { hw: 0.49, y0: 0.59, y1: 1.09, insetS: trimStart * 0.70, insetE: trimEnd * 0.70, mat: weatheredMat },
    { hw: 0.63, y0: 1.09, y1: 1.22, insetS: trimStart * 0.90, insetE: trimEnd * 0.90, mat: whiteMat },
    { hw: 0.77, y0: 1.22, y1: 1.44, insetS: trimStart * 1.15, insetE: trimEnd * 1.15, mat: whiteMat },
    { hw: 0.82, y0: 1.44, y1: 1.52, insetS: trimStart * 1.30, insetE: trimEnd * 1.30, mat: brassMat },
  ];

  layers.forEach((ly) => {
    const aS = angleStart + ly.insetS;
    const aE = angleEnd - ly.insetE;
    if (aE - aS <= 0.025) return;
    const geo = createSmoothArcBandGeo(
      THREE,
      tracker,
      radius - ly.hw,
      radius + ly.hw,
      ly.y0,
      ly.y1,
      aS,
      aE,
      smoothSegs
    );
    const mesh = new THREE.Mesh(geo, ly.mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    arcHolder.add(mesh);
  });

  // 檐壁内侧克制精致的古典三联纵槽（Triglyph，平贴曲面不凸出成方块）
  const triglyphCount = Math.max(2, Math.floor(Math.abs(totalAng) / 0.16));
  const triglyphGeo = tracker.geo(new THREE.BoxGeometry(0.065, 0.42, 0.05));
  for (let i = 1; i < triglyphCount; i++) {
    const a = angleStart + (i / triglyphCount) * totalAng;
    const tg = new THREE.Group();
    tg.position.set(Math.cos(a) * (radius - 0.50), 0.84, Math.sin(a) * (radius - 0.50));
    tg.rotation.y = -a + Math.PI * 0.5;
    for (let r = -1; r <= 1; r++) {
      const flute = new THREE.Mesh(triglyphGeo, whiteMat);
      flute.position.x = r * 0.095;
      tg.add(flute);
    }
    arcHolder.add(tg);
  }

  return g;
}

/** 5. 柔和云团多层程序化体积积云贴图（边缘严格归零无硬边，绝不使用多面体球！） */
function createSoftCumulusPuffTex(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  // 多瓣积云有机叠加：上缘柔亮银白、下腹微敛冷蓝灰，边界严格高斯柔化归零
  const lobes = [
    { x: 0.50, y: 0.48, rx: 0.30, ry: 0.24, top: 'rgba(248,252,255,0.68)', mid: 'rgba(196,222,248,0.40)' },
    { x: 0.34, y: 0.52, rx: 0.24, ry: 0.19, top: 'rgba(240,248,255,0.58)', mid: 'rgba(176,206,238,0.34)' },
    { x: 0.66, y: 0.51, rx: 0.25, ry: 0.20, top: 'rgba(242,249,255,0.58)', mid: 'rgba(178,208,240,0.34)' },
    { x: 0.44, y: 0.38, rx: 0.22, ry: 0.19, top: 'rgba(255,255,255,0.72)', mid: 'rgba(212,234,252,0.36)' },
    { x: 0.58, y: 0.40, rx: 0.21, ry: 0.18, top: 'rgba(255,255,255,0.66)', mid: 'rgba(205,230,250,0.34)' },
    { x: 0.23, y: 0.58, rx: 0.17, ry: 0.13, top: 'rgba(220,238,252,0.44)', mid: 'rgba(148,182,222,0.22)' },
    { x: 0.77, y: 0.57, rx: 0.18, ry: 0.13, top: 'rgba(222,238,252,0.44)', mid: 'rgba(148,182,222,0.22)' },
    { x: 0.50, y: 0.60, rx: 0.28, ry: 0.15, top: 'rgba(182,208,236,0.48)', mid: 'rgba(116,150,196,0.26)' },
  ];

  lobes.forEach((lb) => {
    const cx = lb.x * sz;
    const cy = lb.y * sz;
    const rad = Math.max(lb.rx, lb.ry) * sz;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(lb.rx / Math.max(lb.rx, lb.ry), lb.ry / Math.max(lb.rx, lb.ry));
    const grad = ctx.createRadialGradient(0, -rad * 0.18, rad * 0.04, 0, 0, rad);
    grad.addColorStop(0.0, lb.top);
    grad.addColorStop(0.48, lb.mid);
    grad.addColorStop(0.82, 'rgba(155,190,228,0.08)');
    grad.addColorStop(1.0, 'rgba(155,190,228,0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 外缘安全柔化蒙版：确保四边边缘 100% 透明无任何方框裁切线
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createRadialGradient(sz * 0.5, sz * 0.5, sz * 0.14, sz * 0.5, sz * 0.5, sz * 0.49);
  mask.addColorStop(0.0, 'rgba(255,255,255,1)');
  mask.addColorStop(0.68, 'rgba(255,255,255,0.88)');
  mask.addColorStop(0.92, 'rgba(255,255,255,0.16)');
  mask.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, sz, sz);
  ctx.globalCompositeOperation = 'source-over';

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** 6. 单批合批柔和体积云海云团系统（84 团分层积云柔和公告板，单 Draw Call、零硬边多面体球！） */
function createSoftCloudBankSystem(THREE, tracker, cloudPuffTex, cloudSpecs) {
  const count = cloudSpecs.length;
  const positions = new Float32Array(count * 4 * 3);
  const centers = new Float32Array(count * 4 * 3);
  const sizes = new Float32Array(count * 4 * 2);
  const metas = new Float32Array(count * 4 * 4);
  const uvs = new Float32Array(count * 4 * 2);
  const indices = [];

  const cornerPos = [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.5, 0.5],
    [-0.5, 0.5],
  ];
  const cornerUv = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];

  for (let i = 0; i < count; i++) {
    const sp = cloudSpecs[i];
    const vBase = i * 4;
    for (let k = 0; k < 4; k++) {
      const idx3 = (vBase + k) * 3;
      const idx2 = (vBase + k) * 2;
      const idx4 = (vBase + k) * 4;
      positions[idx3] = cornerPos[k][0];
      positions[idx3 + 1] = cornerPos[k][1];
      positions[idx3 + 2] = 0;

      centers[idx3] = sp.x;
      centers[idx3 + 1] = sp.y;
      centers[idx3 + 2] = sp.z;

      sizes[idx2] = sp.w;
      sizes[idx2 + 1] = sp.h;

      metas[idx4] = sp.phase;
      metas[idx4 + 1] = sp.driftAmp;
      metas[idx4 + 2] = sp.tier; // 0: 近缘雾气, 1: 中景托岛积云, 2: 远峰巍峨云层
      metas[idx4 + 3] = sp.opacity;

      uvs[idx2] = cornerUv[k][0];
      uvs[idx2 + 1] = cornerUv[k][1];
    }
    indices.push(vBase, vBase + 1, vBase + 2, vBase, vBase + 2, vBase + 3);
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aCenter', new THREE.BufferAttribute(centers, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 2));
  geo.setAttribute('aMeta', new THREE.BufferAttribute(metas, 4));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -18), 90);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uMap: { value: cloudPuffTex },
      uTime: { value: 0 },
      uFlowPhase: { value: 0 },
      uFlowDir: { value: 1.0 },
      uFlash: { value: 0 },
      uTrial: { value: 0 },
      uTopCol: { value: new THREE.Color(0xeef7ff) },
      uBellyCol: { value: new THREE.Color(0x6da6dc) },
      uRimCol: { value: new THREE.Color(0x7be8ff) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aCenter;
      attribute vec2 aSize;
      attribute vec4 aMeta;
      uniform float uTime;
      uniform float uFlowPhase;
      uniform float uFlowDir;
      varying vec2 vUv;
      varying vec4 vMeta;
      varying float vRadial;

      void main() {
        vUv = uv;
        vMeta = aMeta;

        // 围绕云海轻柔涌动飘移（与风仪流向无缝联动）
        vec3 wc = aCenter;
        float sway = sin(uFlowPhase * 0.42 + aMeta.x) * aMeta.y;
        float lift = cos(uTime * 0.35 + aMeta.x * 1.4) * (aMeta.y * 0.28);
        wc.x += sway * uFlowDir;
        wc.y += lift;
        wc.z += cos(uFlowPhase * 0.31 + aMeta.x * 0.8) * (aMeta.y * 0.45);

        vec4 mvCenter = modelViewMatrix * vec4(wc, 1.0);
        float rot = sin(uTime * 0.14 + aMeta.x) * 0.06;
        float cs = cos(rot);
        float sn = sin(rot);
        vec2 off = position.xy * aSize;
        vec2 rOff = vec2(off.x * cs - off.y * sn, off.x * sn + off.y * cs);
        mvCenter.xy += rOff;
        vRadial = length(wc.xz - vec2(0.0, -4.2));
        gl_Position = projectionMatrix * mvCenter;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uTime;
      uniform float uFlash;
      uniform float uTrial;
      uniform vec3 uTopCol;
      uniform vec3 uBellyCol;
      uniform vec3 uRimCol;
      varying vec2 vUv;
      varying vec4 vMeta;
      varying float vRadial;

      void main() {
        // 轻微有机热流扰动 UV，使云团呈现缓慢翻卷的呼吸感
        vec2 uvWarp = vUv + vec2(
          sin(vUv.y * 5.0 + uTime * 0.35 + vMeta.x) * 0.022,
          cos(vUv.x * 4.5 - uTime * 0.28 + vMeta.x) * 0.016
        );
        vec4 tex = texture2D(uMap, clamp(uvWarp, 0.0, 1.0));
        if (tex.a < 0.01) discard;

        // 上沿亮银积云顶 + 下腹深蔚蓝阴影 + 风暴眼青金边缘折射
        float heightGrad = smoothstep(0.18, 0.86, vUv.y);
        float silverLining = pow(clamp(tex.r * heightGrad, 0.0, 1.0), 1.4);
        vec3 col = mix(uBellyCol, uTopCol, 0.28 + 0.72 * heightGrad);
        col = mix(col, uTopCol * 1.16, silverLining * 0.45);

        float eyeGlow = exp(-abs(vRadial - 18.0) * 0.07) * (0.22 + uTrial * 0.55);
        col += uRimCol * (eyeGlow * heightGrad + uFlash * 0.28 * silverLining);
        col += vec3(0.62, 0.84, 1.0) * uFlash * (0.24 + 0.32 * heightGrad);

        // 柔和压肩防白爆
        col = col / (vec3(1.0) + col * 0.22);
        float alpha = tex.a * vMeta.w;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.86));
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return { mesh, mat };
}

/** 7. 远景柔和云雾雪岭远峰（平滑多棱山脊几何 + GLSL 底部云雾融隐着色器，零硬黑圆锥/硬边球！） */
function createSoftAtmosphericPeaks(THREE, tracker) {
  const g = new THREE.Group();
  const peakSpecs = [
    { x: -38.0, y: -4.2, z: -43.0, r: 15.5, h: 21.5, seed: 11 },
    { x: -23.5, y: -3.8, z: -47.0, r: 14.0, h: 24.0, seed: 23 },
    { x: -11.5, y: -4.6, z: -50.5, r: 11.5, h: 17.8, seed: 37 },
    { x: 12.2,  y: -4.5, z: -50.0, r: 12.0, h: 18.6, seed: 53 },
    { x: 24.5,  y: -3.8, z: -46.5, r: 14.5, h: 23.5, seed: 71 },
    { x: 38.5,  y: -4.2, z: -42.5, r: 15.8, h: 20.8, seed: 89 },
  ];

  const peakMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uFlash: { value: 0 },
      uTrial: { value: 0 },
      uRockShadow: { value: new THREE.Color(0x162b52) },
      uRidgeLit: { value: new THREE.Color(0x7cb6de) },
      uMistCol: { value: new THREE.Color(0x3a649c) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalW;
      varying float vHFrac;
      varying vec3 vWorldPos;
      void main() {
        vHFrac = uv.y;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlash;
      uniform float uTrial;
      uniform vec3 uRockShadow;
      uniform vec3 uRidgeLit;
      uniform vec3 uMistCol;
      varying vec3 vNormalW;
      varying float vHFrac;
      varying vec3 vWorldPos;

      void main() {
        vec3 sunDir = normalize(vec3(0.45, 0.72, 0.52));
        float ndl = clamp(dot(normalize(vNormalW), sunDir) * 0.5 + 0.5, 0.0, 1.0);
        float snowLine = smoothstep(0.56, 0.92, vHFrac + ndl * 0.18);

        vec3 col = mix(uRockShadow, uRidgeLit, smoothstep(0.2, 0.85, ndl));
        col = mix(col, uRidgeLit * 1.28 + vec3(0.12, 0.16, 0.20), snowLine * 0.55);

        // 山腰柔和云雾带与底部渐隐：与周围积云层自然融为一体
        float mistWave = 0.5 + 0.5 * sin(vWorldPos.x * 0.11 + uTime * 0.22);
        float baseMist = 1.0 - smoothstep(0.08, 0.54 + mistWave * 0.12, vHFrac);
        col = mix(col, uMistCol, baseMist * 0.78);

        // 风暴眼青金与雷电远天映辉
        col += vec3(0.32, 0.92, 0.90) * (uTrial * 0.18 + uFlash * 0.34) * smoothstep(0.35, 0.95, vHFrac);

        float alpha = smoothstep(0.02, 0.36, vHFrac) * 0.78;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  peakSpecs.forEach((sp) => {
    const radSegs = 28;
    const hSegs = 12;
    const stride = radSegs + 1;
    const pos = [];
    const uv = [];
    const idx = [];
    for (let iy = 0; iy <= hSegs; iy++) {
      const v = iy / hSegs; // 0 = 山脚, 1 = 山顶
      for (let ix = 0; ix <= radSegs; ix++) {
        const u = ix / radSegs;
        const th = u * Math.PI * 2;
        const ridge = 1.0
          + 0.24 * Math.sin(th * 3.0 + sp.seed)
          + 0.14 * Math.cos(th * 5.0 - sp.seed * 0.7)
          + 0.07 * Math.sin(th * 8.0 + sp.seed * 1.3);
        const profile = Math.pow(1.0 - v, 1.28);
        const r = sp.r * profile * ridge;
        const shoulder = Math.sin(v * Math.PI) * 0.14 * sp.h * Math.cos(th * 2.0 + sp.seed);
        const x = Math.cos(th) * r + Math.sin(sp.seed) * v * 1.4;
        const z = Math.sin(th) * r * 0.72;
        const y = v * sp.h + shoulder * (1.0 - v * 0.65);
        pos.push(x, y, z);
        uv.push(u, v);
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
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, peakMat);
    mesh.position.set(sp.x, sp.y, sp.z);
    mesh.renderOrder = -2;
    g.add(mesh);
  });

  return { group: g, mat: peakMat };
}

/** 8. 风蚀符文石碑造型生成器（倒角风蚀轮廓石身 + 斜断碑顶 + 青铜修补扣件，绝非平淡长方盒！） */
function createWindErodedMonolithGeo(THREE, tracker, w, h, d, seed = 17, slantDir = 1) {
  const hw = w * 0.5;
  const rngL = createSeededRandom(seed);
  const sh = new THREE.Shape();
  sh.moveTo(-hw * 1.06, 0);
  sh.lineTo(hw * 1.06, 0);
  // 右侧风蚀阶梯缺口
  sh.lineTo(hw * 1.02, h * 0.28);
  sh.lineTo(hw * (0.94 - rngL() * 0.05), h * 0.34);
  sh.lineTo(hw * 0.98, h * 0.62);
  sh.lineTo(hw * (0.88 - rngL() * 0.06), h * 0.70);
  sh.lineTo(hw * 0.92, h * (slantDir > 0 ? 0.90 : 0.98));
  // 自然斜断风蚀碑顶
  sh.lineTo(hw * 0.22 * slantDir, h * 1.04);
  sh.lineTo(-hw * 0.35 * slantDir, h * 0.96);
  sh.lineTo(-hw * 0.92, h * (slantDir > 0 ? 0.97 : 0.88));
  // 左侧风蚀凹痕
  sh.lineTo(-hw * (0.86 - rngL() * 0.05), h * 0.66);
  sh.lineTo(-hw * 0.98, h * 0.56);
  sh.lineTo(-hw * (0.93 - rngL() * 0.05), h * 0.24);
  sh.closePath();

  const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
    depth: d,
    bevelEnabled: true,
    bevelThickness: Math.min(0.06, d * 0.16),
    bevelSize: Math.min(0.05, w * 0.06),
    bevelSegments: 2,
    curveSegments: 4,
  }));
  geo.translate(0, 0, -d * 0.5);
  return geo;
}

/* ============================================================================
 * 主场景构建器
 * ============================================================================ */
export function buildScene(THREE, ctx) {
  const { H, worldTex, texLib, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const rng = createSeededRandom(202642);

  // 共享 PBR 贴图安全可选链引用（严禁放进 tracker.tex()！）
  const pbrMarble = texLib?.marble || null;
  const pbrStone = texLib?.courtyardStone || null;
  const fbMarbleNorm = worldTex?.normals?.marble || null;
  const fbMarbleRough = worldTex?.roughness?.marble || null;
  const fbStoneNorm = worldTex?.normals?.ashlar || null;
  const fbStoneRough = worldTex?.roughness?.ashlar || null;

  // 共享程序化纹理
  const astrolabeTex = createAltarAstrolabeTextures(THREE, tracker);
  const ringStripTex = createRuneRingStripTextures(THREE, tracker);
  const steleTex = createInscriptionSteleTextures(THREE, tracker);
  const featherTex = createFeatherGlowTexture(THREE, tracker);
  const cloudPuffTex = createSoftCumulusPuffTex(THREE, tracker);
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : featherTex;

  // 共享高精度 PBR 材质（挂接 texLib?.marble / courtyardStone 法线与粗糙度，优雅克制防白爆）
  const whiteStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8e6f4,
    normalMap: pbrMarble?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.46, 0.46),
    roughnessMap: pbrMarble?.roughnessMap || fbMarbleRough || null,
    roughness: 0.56,
    metalness: 0.08,
    envMapIntensity: 0.62,
  }));
  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa4b6cc,
    normalMap: pbrStone?.normalMap || fbStoneNorm || null,
    normalScale: new THREE.Vector2(0.58, 0.58),
    roughnessMap: pbrStone?.roughnessMap || fbStoneRough || null,
    roughness: 0.78,
    metalness: 0.06,
    envMapIntensity: 0.54,
  }));
  const deepCliffMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c6d87,
    normalMap: pbrStone?.normalMap || fbStoneNorm || null,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.9,
    metalness: 0.05,
    flatShading: true,
  }));
  const bronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc8a45c,
    roughness: 0.30,
    metalness: 0.86,
    envMapIntensity: 0.76,
  }));
  const brassOrbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdfb968,
    emissive: new THREE.Color(0x4a340b),
    emissiveIntensity: 0.34,
    roughness: 0.24,
    metalness: 0.90,
    envMapIntensity: 0.82,
  }));
  const darkBronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x584c3a,
    roughness: 0.45,
    metalness: 0.78,
  }));
  const cyanGoldRuneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2fff8,
    emissive: new THREE.Color(0x30f2e2),
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.25,
  }));

  // 统一浮空石块/残柱自转浮沉动画容器（远景古神殿断柱碎片 + 断桥碎石 + 祭坛悬浮上柱 + 断额枋共享）
  const floatingDebris = [];

  /* --------------------------------------------------------------------------
   * 一、万丈翻涌云海（双层自定义 GLSL 气旋云海 + 远景破云孤峰剪影）
   * -------------------------------------------------------------------------- */
  const cloudSeaGeo = tracker.geo(new THREE.PlaneGeometry(150, 110, 64, 48));
  cloudSeaGeo.rotateX(-Math.PI * 0.5);
  const cloudSeaMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uFlowPhase: { value: 0 },
      uFlowDir: { value: 1.0 },
      uFlash: { value: 0.0 },
      uTrial: { value: 0.0 },
      uGlide: { value: 0.0 },
      uDeepCol: { value: new THREE.Color(0x2c5694) },
      uMidCol: { value: new THREE.Color(0x72b0e4) },
      uCrestCol: { value: new THREE.Color(0xe8f6ff) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlowPhase;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vWave;
      void main() {
        vUv = uv;
        vec3 p = position;
        float r = length(p.xz);
        float ang = atan(p.z, p.x);
        float swell = sin(r * 0.24 - uFlowPhase * 0.9 + ang * 3.0) * 0.55
                    + cos(p.x * 0.12 + uTime * 0.7) * 0.35;
        p.y += swell * smoothstep(6.0, 26.0, r);
        vWave = swell;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlowPhase;
      uniform float uFlowDir;
      uniform float uFlash;
      uniform float uTrial;
      uniform float uGlide;
      uniform vec3 uDeepCol;
      uniform vec3 uMidCol;
      uniform vec3 uCrestCol;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vWave;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = m * p * 2.04;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 xz = vWorldPos.xz - vec2(0.0, -3.5);
        float r = length(xz);
        float ang = atan(xz.y, xz.x);

        // 气旋漩涡坐标扭曲：风仪切换方向时会实时反向旋转
        float swirl = ang + (uFlowPhase * 0.20) + uFlowDir * (4.6 / (r + 7.5));
        vec2 q = vec2(cos(swirl), sin(swirl)) * (r * 0.075);
        float n1 = fbm(q * 1.40 + vec2(uFlowPhase * 0.14, -uFlowPhase * 0.10));
        float n2 = fbm(q * 2.60 - vec2(uFlowPhase * 0.24, uFlowPhase * 0.16) + n1 * 1.15);
        float billow = smoothstep(0.18, 0.82, n1 * 0.56 + n2 * 0.44 + vWave * 0.10);

        // 明亮银蓝高山云海调色，无缝融接手绘全景云海（零漆黑空洞！）
        float eyeRing = exp(-pow((r - 17.5) * 0.10, 2.0)) * 0.42;
        vec3 col = mix(uDeepCol, uMidCol, smoothstep(0.05, 0.78, billow));
        float crest = smoothstep(0.46, 0.90, billow + eyeRing * 0.30);
        col = mix(col, uCrestCol, crest * (0.74 + uGlide * 0.18));
        col += vec3(0.99, 0.93, 0.78) * crest * 0.14;

        // 闪电与试剑青金受光边缘
        float electricEdge = smoothstep(0.66, 0.92, n2) * (uFlash * 1.15 + uTrial * 0.46);
        col += vec3(0.45, 0.94, 0.98) * electricEdge;
        col += vec3(0.68, 0.86, 1.0) * uFlash * (0.24 + crest * 0.36);

        float edgeFade = 1.0 - smoothstep(48.0, 74.0, r);
        float alpha = clamp((0.82 + billow * 0.16) * edgeFade, 0.0, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const cloudSeaMain = new THREE.Mesh(cloudSeaGeo, cloudSeaMat);
  cloudSeaMain.position.set(0, -2.40, -8.0);
  group.add(cloudSeaMain);

  // 下层柔和银蓝高山云海基底（彻底删除漆黑 #060d20 与同心靶环 sin(a*5+r*14)！）
  const deepCloudMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uFlowPhase: { value: 0 },
      uFlash: { value: 0 },
      uColorA: { value: new THREE.Color(0x325d9a) },
      uColorB: { value: new THREE.Color(0x7cb8e8) },
      uColorCrest: { value: new THREE.Color(0xe6f5ff) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uFlowPhase;
      uniform float uFlash;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec3 uColorCrest;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.53);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = m * p * 2.02;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        vec2 q = vUv * vec2(7.5, 6.0) + vec2(uFlowPhase * 0.08, -uFlowPhase * 0.05);
        float n1 = fbm(q);
        float n2 = fbm(q * 1.9 - vec2(uFlowPhase * 0.12, uFlowPhase * 0.07) + vec2(n1 * 0.85, -n1 * 0.65));
        float cloud = smoothstep(0.22, 0.82, n1 * 0.55 + n2 * 0.45);
        vec3 col = mix(uColorA, uColorB, cloud);
        col = mix(col, uColorCrest, smoothstep(0.55, 0.92, cloud) * 0.55);
        col += vec3(0.45, 0.78, 0.96) * uFlash * 0.28;
        float alpha = (1.0 - smoothstep(0.62, 1.0, r)) * 0.92;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const deepCloudPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(185, 145)),
    deepCloudMat
  );
  deepCloudPlane.rotation.x = -Math.PI * 0.5;
  deepCloudPlane.position.set(0, -4.6, -10.0);
  group.add(deepCloudPlane);

  // 终章精修：柔和云海多层次云团 + 远景云雾雪岭群峰（标注 farMaskTarget 供 far.js 可逆掩隐）
  const atmosphericPeaks = createSoftAtmosphericPeaks(THREE, tracker);
  atmosphericPeaks.group.userData.farMaskTarget = 'atmosphericPeaks';
  group.add(atmosphericPeaks.group);

  // 84 团分层柔和体积积云（近缘崖边薄雾 + 中景托岛翻涌积云 + 远峰巍峨云团层次）
  const softCloudSpecs = [];
  const cloudRng = createSeededRandom(88421);
  // 层 1：祭坛与左右断桥外缘下方涌动的柔和云气（绝不遮挡步行区与相机平视视野）
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2;
    const rad = 12.2 + (i % 3) * 2.8 + cloudRng() * 1.6;
    const cx = Math.cos(ang) * rad * 1.25;
    const cz = -4.2 + Math.sin(ang) * rad * 0.78;
    const cy = cz > 1.5 ? (-2.9 - cloudRng() * 0.9) : (-2.2 + (cloudRng() - 0.5) * 1.1);
    softCloudSpecs.push({
      x: cx,
      y: cy,
      z: cz,
      w: 8.5 + cloudRng() * 5.8,
      h: 3.6 + cloudRng() * 2.2,
      phase: cloudRng() * Math.PI * 2,
      driftAmp: 1.2 + cloudRng() * 0.9,
      tier: 0,
      opacity: 0.42 + cloudRng() * 0.18,
    });
  }
  // 层 2：环绕中远景浮空古神殿残岛的丰沛积云层（托举 5 座遗迹残岛破云而出）
  for (let i = 0; i < 34; i++) {
    const t = i / 33;
    const cx = (t - 0.5) * 76.0 + (cloudRng() - 0.5) * 5.0;
    const distCenter = Math.abs(cx);
    const cz = -16.5 - cloudRng() * 18.0;
    const cy = -2.6 + (distCenter * 0.08) + (cloudRng() - 0.3) * 4.2;
    softCloudSpecs.push({
      x: cx,
      y: cy,
      z: cz,
      w: 13.5 + cloudRng() * 9.5,
      h: 5.8 + cloudRng() * 3.8,
      phase: cloudRng() * Math.PI * 2,
      driftAmp: 1.8 + cloudRng() * 1.4,
      tier: 1,
      opacity: 0.48 + cloudRng() * 0.22,
    });
  }
  // 层 3：远景群峰山腰与两侧苍穹巍峨积云海（左右高耸云团层次，正中风暴眼通透留白）
  for (let i = 0; i < 30; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const wingBand = 10.0 + cloudRng() * 36.0;
    const cx = i < 6 ? (cloudRng() - 0.5) * 24.0 : side * wingBand;
    const cz = -33.0 - cloudRng() * 18.0;
    const cy = i < 6 ? (-2.2 + cloudRng() * 2.6) : (-1.0 + cloudRng() * 10.5);
    softCloudSpecs.push({
      x: cx,
      y: cy,
      z: cz,
      w: 18.5 + cloudRng() * 13.5,
      h: 7.8 + cloudRng() * 5.6,
      phase: cloudRng() * Math.PI * 2,
      driftAmp: 2.2 + cloudRng() * 1.8,
      tier: 2,
      opacity: 0.42 + cloudRng() * 0.22,
    });
  }
  const softCloudBanks = createSoftCloudBankSystem(THREE, tracker, cloudPuffTex, softCloudSpecs);
  group.add(softCloudBanks.mesh);

  // 远景漂浮在云海中的希腊/哥特凹槽风化古神殿断裂石柱群与悬浮巨岩碎片（z: -19..-33）
  const distantTempleStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9bb2cc,
    normalMap: pbrMarble?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.35, 0.35),
    emissive: new THREE.Color(0x1f3d5e),
    emissiveIntensity: 0.40,
    roughness: 0.76,
    metalness: 0.08,
  }));
  const distantWeatheredMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6f84a1,
    normalMap: pbrStone?.normalMap || fbStoneNorm || null,
    normalScale: new THREE.Vector2(0.45, 0.45),
    emissive: new THREE.Color(0x162c4a),
    emissiveIntensity: 0.36,
    roughness: 0.86,
    metalness: 0.06,
    flatShading: true,
  }));
  const distantBoulderMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8ea6c4,
    emissive: new THREE.Color(0x2d507e),
    emissiveIntensity: 0.32,
    roughness: 0.82,
    metalness: 0.05,
  }));
  const distantRuneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbefcf5,
    emissive: new THREE.Color(0x2ee6d8),
    emissiveIntensity: 0.95,
    roughness: 0.28,
    metalness: 0.2,
  }));

  // 共享远景遗迹构件（远景柱身同步升级为凹槽自然斜断大理石断柱，石块高细分光滑雕刻零黑骰）
  const distRockDodecGeo = tracker.geo(new THREE.IcosahedronGeometry(1.0, 2));
  const distRockIcoGeo = tracker.geo(new THREE.IcosahedronGeometry(1.0, 2));
  const distFlutedBreakGeoA = createFlutedMarbleShaftGeo(THREE, tracker, {
    rTop: 0.48,
    rBot: 0.58,
    height: 1.0,
    flutes: 12,
    radialPerFlute: 3,
    heightSegs: 6,
    fluteDepth: 0.04,
    obliqueTop: { tiltX: 0.28, tiltZ: -0.18, rough: 0.5, centerLift: 0.04 },
    seed: 511,
  });
  const distFlutedBreakGeoB = createFlutedMarbleShaftGeo(THREE, tracker, {
    rTop: 0.46,
    rBot: 0.52,
    height: 1.65,
    flutes: 12,
    radialPerFlute: 3,
    heightSegs: 6,
    fluteDepth: 0.04,
    obliqueTop: { tiltX: -0.24, tiltZ: 0.22, rough: 0.6, centerLift: 0.05 },
    obliqueBottom: { tiltX: 0.30, tiltZ: -0.16, rough: 0.6, centerLift: 0.05 },
    seed: 613,
  });
  const distPlinthGeo = tracker.geo(new THREE.BoxGeometry(1.75, 0.56, 1.75));
  const distRuneBandGeo = tracker.geo(new THREE.TorusGeometry(0.6, 0.055, 6, 20));
  const distBeamGeo = tracker.geo(new THREE.BoxGeometry(1.0, 0.52, 0.96));
  const distGemGeo = tracker.geo(new THREE.CylinderGeometry(0.0, 0.24, 0.48, 6));

  // 5 组漂浮于云海中的风化古神殿断裂凹槽石柱残岛（标注 farMaskTarget 供 far.js 可逆隐藏，让手绘雪峰无遮绽放）
  const ruinedIslandSpecs = [
    { x: -24.8, y: 0.6, z: -22.2, scale: 1.08, tiltZ: 0.09, tiltX: -0.05, cols: 2, hasLintel: true, hA: 6.4, hB: 4.1 },
    { x: -16.4, y: 3.1, z: -29.2, scale: 1.24, tiltZ: -0.06, tiltX: 0.04, cols: 2, hasLintel: true, hA: 7.2, hB: 5.2 },
    { x: 24.4, y: 0.8, z: -21.6, scale: 1.06, tiltZ: -0.08, tiltX: -0.04, cols: 2, hasLintel: true, hA: 6.1, hB: 3.9 },
    { x: 17.2, y: 3.0, z: -28.6, scale: 1.22, tiltZ: 0.07, tiltX: 0.05, cols: 2, hasLintel: true, hA: 7.0, hB: 4.8 },
    { x: -1.2, y: 4.6, z: -33.2, scale: 1.32, tiltZ: 0.03, tiltX: -0.03, cols: 2, hasLintel: false, hA: 6.6, hB: 5.5 },
  ];

  ruinedIslandSpecs.forEach((spec, idx) => {
    const island = new THREE.Group();
    island.userData.farMaskTarget = 'ruinedIsland';
    island.position.set(spec.x, spec.y, spec.z);
    island.scale.setScalar(spec.scale);
    island.rotation.set(spec.tiltX, (idx % 2 === 0 ? 1 : -1) * (0.28 + idx * 0.12), spec.tiltZ);
    group.add(island);

    // 1. 多层错落棱岩拼合的悬浮断岛岩基
    const rockParts = [
      [0, -1.25, 0, 3.2, 1.45, 2.35, 0.2, 0.4],
      [-1.55, -2.05, 0.35, 1.95, 1.75, 1.65, -0.3, 0.9],
      [1.48, -2.18, -0.25, 1.85, 1.9, 1.55, 0.4, -0.6],
      [0.15, -3.15, 0.1, 1.35, 2.1, 1.25, 0.15, 1.2],
    ];
    rockParts.forEach(([rx, ry, rz, sx, sy, sz, rotX, rotY], rIdx) => {
      const rMesh = new THREE.Mesh(rIdx % 2 === 0 ? distRockDodecGeo : distRockIcoGeo, distantBoulderMat);
      rMesh.position.set(rx, ry, rz);
      rMesh.scale.set(sx, sy, sz);
      rMesh.rotation.set(rotX, rotY, (rIdx - 1.5) * 0.18);
      island.add(rMesh);
    });

    // 2. 双阶残破古神殿石台基
    const templeDeck = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(5.6, 0.58, 3.1)),
      distantWeatheredMat
    );
    templeDeck.position.set(0, -0.15, 0);
    const templeDeckTrim = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(5.9, 0.16, 3.4)),
      distantTempleStoneMat
    );
    templeDeckTrim.position.set(0, 0.18, 0);
    island.add(templeDeck, templeDeckTrim);

    // 3. 成对风化古神殿凹槽斜断大理石柱（高矮错落 + 自然斜断切面 + 青金风纹环）
    const colOffsets = [-1.65, 1.65];
    const colHeights = [spec.hA, spec.hB];
    colOffsets.forEach((cx, ci) => {
      const ch = colHeights[ci];
      const plinth = new THREE.Mesh(distPlinthGeo, distantWeatheredMat);
      plinth.position.set(cx, 0.48, 0);
      island.add(plinth);

      const shaft = new THREE.Mesh(distFlutedBreakGeoA, distantTempleStoneMat);
      shaft.scale.set(1.0, ch, 1.0);
      shaft.position.set(cx, 0.72, 0);
      shaft.rotation.y = ci * Math.PI + idx * 0.5;
      island.add(shaft);

      // 青金古风纹残环
      const band = new THREE.Mesh(distRuneBandGeo, distantRuneMat);
      band.rotation.x = Math.PI * 0.5;
      band.position.set(cx, 0.72 + ch * 0.56, 0);
      island.add(band);
    });

    // 4. 断裂倾覆的双阶神殿额枋残梁
    if (spec.hasLintel) {
      const lintel = new THREE.Mesh(distBeamGeo, distantTempleStoneMat);
      lintel.scale.set(3.2, 1.0, 1.0);
      lintel.position.set(-0.75, 0.72 + spec.hA + 0.35, 0);
      lintel.rotation.z = idx % 2 === 0 ? -0.12 : 0.11;
      const corniceLip = new THREE.Mesh(distBeamGeo, distantWeatheredMat);
      corniceLip.scale.set(3.45, 0.42, 1.28);
      corniceLip.position.set(-0.75, 0.72 + spec.hA + 0.72, 0);
      corniceLip.rotation.z = lintel.rotation.z;
      island.add(lintel, corniceLip);
    }

    // 5. 在较矮断柱正上方悬空浮起一截斜断凹槽柱段与青金晶棱，随风缓缓浮沉
    const floatColPiece = new THREE.Group();
    const floatBaseY = 0.72 + spec.hB + 1.55;
    floatColPiece.position.set(1.65, floatBaseY, 0);
    const upperFrag = new THREE.Mesh(distFlutedBreakGeoB, distantTempleStoneMat);
    upperFrag.position.y = -0.82;
    upperFrag.rotation.set(0.16, idx * 0.7, -0.20);
    const upperGem = new THREE.Mesh(distGemGeo, distantRuneMat);
    upperGem.position.set(0, -1.12, 0);
    floatColPiece.add(upperFrag, upperGem);
    island.add(floatColPiece);
    floatingDebris.push({
      mesh: floatColPiece,
      baseY: floatBaseY,
      amp: 0.36,
      spd: 0.95 + idx * 0.14,
      phase: idx * 1.35,
      rotSpd: 0.18 * (idx % 2 === 0 ? 1 : -1),
    });

    // 整座远景断柱残岛本身亦随苍穹气流极其缓慢沉浮，增强天空神域失重感
    floatingDebris.push({
      mesh: island,
      baseY: spec.y,
      amp: 0.28,
      spd: 0.42 + idx * 0.07,
      phase: idx * 1.9,
      rotSpd: 0.0,
    });
  });

  // 18 块错落漂浮在云海左右两侧与雷云壁之间的「悬浮巨岩碎片群」（动态缓缓浮沉自转）
  const skyBoulderSpecs = [
    // 左侧漂浮巨岩碎片与风蚀断石
    [-30.5, 4.2, -20.5, 2.1, 1.35, 1.75, true],
    [-27.2, 7.6, -24.5, 1.55, 1.9, 1.3, false],
    [-21.4, -0.8, -19.2, 1.85, 1.15, 1.45, false],
    [-20.6, 5.8, -25.8, 1.35, 0.95, 1.25, true],
    [-14.2, 1.4, -23.5, 1.25, 1.55, 1.1, false],
    [-12.8, 8.6, -27.2, 1.15, 0.82, 1.05, true],
    [-28.8, 0.2, -27.8, 2.35, 1.5, 1.9, false],
    [-18.5, 9.2, -31.0, 1.45, 1.1, 1.2, false],
    [-9.5, 6.8, -30.5, 1.05, 0.85, 0.95, true],
    // 右侧漂浮巨岩碎片与风蚀断石
    [30.2, 4.5, -19.8, 2.05, 1.4, 1.65, true],
    [26.8, 7.8, -24.0, 1.5, 1.85, 1.35, false],
    [21.6, -0.6, -18.8, 1.8, 1.2, 1.4, false],
    [20.2, 6.2, -25.4, 1.3, 0.95, 1.2, true],
    [14.4, 1.6, -23.2, 1.2, 1.5, 1.05, false],
    [13.0, 8.8, -27.5, 1.12, 0.85, 1.0, true],
    [28.5, 0.5, -27.2, 2.25, 1.45, 1.85, false],
    [18.8, 9.4, -30.8, 1.4, 1.08, 1.18, false],
    [9.8, 7.0, -30.2, 1.02, 0.84, 0.92, true],
  ];
  skyBoulderSpecs.forEach(([bx, by, bz, sx, sy, sz, hasRuinSlab], bi) => {
    const chunk = new THREE.Group();
    chunk.userData.farMaskTarget = 'skyBoulder';
    chunk.position.set(bx, by, bz);
    const body = new THREE.Mesh(
      bi % 2 === 0 ? distRockDodecGeo : distRockIcoGeo,
      bi % 3 === 0 ? distantWeatheredMat : distantBoulderMat
    );
    body.scale.set(sx, sy, sz);
    body.rotation.set(bi * 0.7, bi * 1.1, bi * 0.45);
    chunk.add(body);

    // 部分悬浮巨岩附着风化神殿残砖或微光风晶，强化古神殿崩裂遗迹质感
    if (hasRuinSlab) {
      const slab = new THREE.Mesh(distBeamGeo, distantTempleStoneMat);
      slab.scale.set(sx * 1.15, 0.65, sz * 0.75);
      slab.position.set(0, sy * 0.68, 0);
      slab.rotation.set(0.18, bi * 0.6, -0.22);
      chunk.add(slab);
      if (bi % 4 === 0) {
        const shard = new THREE.Mesh(distGemGeo, distantRuneMat);
        shard.position.set(sx * 0.45, sy * 0.95, 0);
        chunk.add(shard);
      }
    }

    group.add(chunk);
    floatingDebris.push({
      mesh: chunk,
      baseY: by,
      amp: 0.34 + (bi % 4) * 0.12,
      spd: 0.62 + (bi % 5) * 0.14,
      phase: bi * 0.93,
      rotSpd: (bi % 2 === 0 ? 1 : -1) * (0.08 + (bi % 3) * 0.05),
    });
  });

  /* --------------------------------------------------------------------------
   * 二、26 米高巨型半圆柱「风暴眼雷云壁」+ 苍穹极光风冠 Shader（绝不遮挡 +Z 视线）
   * -------------------------------------------------------------------------- */
  const stormWallGeo = tracker.geo(
    new THREE.CylinderGeometry(39, 36, 27, 48, 10, true, Math.PI * 0.42, Math.PI * 1.16)
  );
  const stormWallMat = tracker.mat(new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uFlowPhase: { value: 0 },
      uFlash: { value: 0 },
      uTrial: { value: 0 },
      uBaseCol: { value: new THREE.Color(0x2c5694) },
      uMidCol: { value: new THREE.Color(0x72b0e4) },
      uGlowCol: { value: new THREE.Color(0x6de6f8) },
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
      uniform float uFlowPhase;
      uniform float uFlash;
      uniform float uTrial;
      uniform vec3 uBaseCol;
      uniform vec3 uMidCol;
      uniform vec3 uGlowCol;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float s = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          s += a * vnoise(p);
          p *= 2.07;
          a *= 0.5;
        }
        return s;
      }

      void main() {
        vec2 uv = vec2(vUv.x * 7.0 + uFlowPhase * 0.16, vUv.y * 3.4);
        float c1 = fbm(uv);
        float c2 = fbm(uv * 2.1 - vec2(uFlowPhase * 0.25, uTime * 0.08) + c1);
        float cloud = smoothstep(0.24, 0.86, c1 * 0.58 + c2 * 0.42);

        // 云墙内部周期性雷云暗闪脉动
        float cellPulse = pow(max(0.0, sin(vUv.x * 19.0 + uTime * 2.4) * cos(vUv.y * 7.0 - uTime * 1.9)), 6.0);
        float innerFlash = cellPulse * (0.28 + uTrial * 0.85) + uFlash * (0.65 + cloud * 0.55);

        vec3 col = mix(uBaseCol, uMidCol, cloud);
        col += uGlowCol * innerFlash * smoothstep(0.35, 0.9, c2);

        // 上缘消隐至风暴眼清澈苍穹，左右端头柔化过渡
        float vFade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float hFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        float alpha = clamp((0.45 + cloud * 0.52) * vFade * hFade, 0.0, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const stormWall = new THREE.Mesh(stormWallGeo, stormWallMat);
  stormWall.userData.farMaskTarget = 'stormWall';
  stormWall.position.set(0, 9.8, -2.0);
  group.add(stormWall);

  // 高空「风暴眼苍穹极光风冠」Shader（中心留出清澈风暴眼天窗，边缘青金气旋呼应）
  const skyCrownMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uFlowPhase: { value: 0 },
      uFlowDir: { value: 1.0 },
      uTrial: { value: 0 },
      uFlash: { value: 0 },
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
      uniform float uFlowPhase;
      uniform float uFlowDir;
      uniform float uTrial;
      uniform float uFlash;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float eyeBand = smoothstep(0.32, 0.56, r) * (1.0 - smoothstep(0.76, 1.0, r));
        float spiral = 0.5 + 0.5 * sin(a * 6.0 + r * 12.0 * uFlowDir - uFlowPhase * 1.35);
        float fine = 0.5 + 0.5 * cos(a * 14.0 - uTime * 1.8 + r * 9.0);
        float intensity = eyeBand * (0.38 + spiral * 0.44 + fine * 0.22);
        vec3 col = mix(vec3(0.18, 0.58, 0.88), vec3(0.32, 0.98, 0.90), spiral);
        col += vec3(0.75, 0.96, 1.0) * (uFlash * 0.4 + uTrial * 0.35);
        float alpha = intensity * (0.24 + uTrial * 0.34 + uFlash * 0.22);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const skyCrown = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(76, 56)), skyCrownMat);
  skyCrown.rotation.x = Math.PI * 0.5 + 0.14;
  skyCrown.position.set(0, 18.8, -14.0);
  group.add(skyCrown);

  /* --------------------------------------------------------------------------
   * 三、浮空古白石圆形主祭坛（与正上方三道石环同轴 z = -4.2）+ 左右浮空断桥 + 滑翔悬崖
   * -------------------------------------------------------------------------- */
  const altarGroup = new THREE.Group();
  group.add(altarGroup);

  const ALTAR_Z = -4.2;

  // 倒锥形浮空巨岩底部与发光风晶簇
  const islandCore = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(9.6, 5.4, 12)), deepCliffMat);
  islandCore.rotation.x = Math.PI;
  islandCore.position.set(0, -3.15, ALTAR_Z);
  altarGroup.add(islandCore);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + 0.25;
    const rad = 4.6 + (i % 3) * 1.45;
    const stal = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(1.0 + (i % 2) * 0.45, 2.7 + (i % 3) * 0.9, 6)),
      deepCliffMat
    );
    stal.rotation.x = Math.PI;
    stal.position.set(Math.cos(ang) * rad, -2.25 - (i % 2) * 0.48, ALTAR_Z + Math.sin(ang) * rad * 0.85);
    altarGroup.add(stal);
  }

  // 多阶同心古希腊神殿三层浮雕石坛基座（Crepidoma：外扩三阶同心圆台 + 环周浮雕齿饰 + 黄铜镶边）
  const crepidomaSpecs = [
    { rTop: 9.85, rBot: 9.35, h: 0.42, y: -0.92, mat: weatheredStoneMat },
    { rTop: 9.38, rBot: 9.02, h: 0.38, y: -0.52, mat: whiteStoneMat },
    { rTop: 8.95, rBot: 8.75, h: 0.24, y: -0.22, mat: weatheredStoneMat },
  ];
  crepidomaSpecs.forEach((cs) => {
    const tierMesh = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(cs.rTop, cs.rBot, cs.h, 48)),
      cs.mat
    );
    tierMesh.position.set(0, cs.y, ALTAR_Z);
    tierMesh.receiveShadow = true;
    altarGroup.add(tierMesh);
  });

  // 环周两道黄铜星轨嵌边环箍 + 36 枚神殿浮雕挑檐齿饰（Dentil Corbels）
  const outerBrassTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(9.42, 0.045, 8, 64)), brassOrbMat);
  outerBrassTrim.rotation.x = Math.PI * 0.5;
  outerBrassTrim.position.set(0, -0.34, ALTAR_Z);
  const innerBrassTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(8.46, 0.038, 8, 64)), brassOrbMat);
  innerBrassTrim.rotation.x = Math.PI * 0.5;
  innerBrassTrim.position.set(0, -0.02, ALTAR_Z);
  altarGroup.add(outerBrassTrim, innerBrassTrim);

  const dentilCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.28, 0.42));
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const dent = new THREE.Mesh(dentilCorbelGeo, i % 3 === 0 ? whiteStoneMat : weatheredStoneMat);
    dent.position.set(Math.cos(a) * 9.36, -0.56, ALTAR_Z + Math.sin(a) * 9.36);
    dent.rotation.y = -a + Math.PI * 0.5;
    altarGroup.add(dent);
  }

  // 外缘 24 块古白石压顶楔块 + 嵌入青铜卡扣
  const capBlockGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.16, 0.58));
  const capClampGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.18, 0.34));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const bx = Math.cos(a) * 8.92;
    const bz = ALTAR_Z + Math.sin(a) * 8.92;
    const block = new THREE.Mesh(capBlockGeo, whiteStoneMat);
    block.position.set(bx, -0.08, bz);
    block.rotation.y = -a + Math.PI * 0.5;
    block.receiveShadow = true;
    altarGroup.add(block);
    if (i % 2 === 0) {
      const clamp = new THREE.Mesh(capClampGeo, bronzeMat);
      clamp.position.set(Math.cos(a + Math.PI / 24) * 8.92, -0.075, ALTAR_Z + Math.sin(a + Math.PI / 24) * 8.92);
      clamp.rotation.y = -(a + Math.PI / 24) + Math.PI * 0.5;
      altarGroup.add(clamp);
    }
  }

  // 主行走风神星盘圆盘（顶面精确平齐 y = 0.004，挂接 marble PBR 法线与粗糙度）
  const astrolabeFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: astrolabeTex.map,
    normalMap: pbrMarble?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.36, 0.36),
    roughnessMap: pbrMarble?.roughnessMap || fbMarbleRough || null,
    emissiveMap: astrolabeTex.emissiveMap,
    emissive: new THREE.Color(0x44fff2),
    emissiveIntensity: 0.68,
    roughness: 0.44,
    metalness: 0.16,
    envMapIntensity: 0.58,
  }));
  const tier2Side = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(8.35, 8.6, 0.18, 48)),
    whiteStoneMat
  );
  tier2Side.position.set(0, -0.1, ALTAR_Z);
  tier2Side.receiveShadow = true;
  altarGroup.add(tier2Side);

  const astrolabeDisc = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(8.32, 64)),
    astrolabeFloorMat
  );
  astrolabeDisc.rotation.x = -Math.PI * 0.5;
  astrolabeDisc.position.set(0, 0.004, ALTAR_Z);
  astrolabeDisc.receiveShadow = true;
  altarGroup.add(astrolabeDisc);

  // 内圈发光青金镶边细环（远距完全淡隐 opacity = 0，仅靠近试剑碑或试剑激活时浮现）+ 试剑冲击波扩张光环
  const altarInnerHaloMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x6de8ff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const altarInnerHalo = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(4.24, 4.38, 64)),
    altarInnerHaloMat
  );
  altarInnerHalo.rotation.x = -Math.PI * 0.5;
  altarInnerHalo.position.set(0, 0.015, ALTAR_Z);
  altarInnerHalo.visible = false;
  altarGroup.add(altarInnerHalo);

  const shockwaveMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x52fff4,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const shockwaveRing = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(0.82, 1.0, 64)),
    shockwaveMat
  );
  shockwaveRing.rotation.x = -Math.PI * 0.5;
  shockwaveRing.position.set(0, 0.028, -2.85);
  altarGroup.add(shockwaveRing);

  // 悬空弧形迎风观云主走道（确保 walkBounds [-16.5..16.5, -2.4..2.5] 全域踏实，同时前方 z > 2.65 完全留给万丈云海！）
  const mainDeck = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(20.8, 0.26, 5.15)),
    whiteStoneMat
  );
  mainDeck.position.set(0, -0.145, 0.05);
  mainDeck.receiveShadow = true;
  altarGroup.add(mainDeck);

  // 主走道下方浮空石拱托梁，凸显悬崖凌空结构
  [-7.6, 0, 7.6].forEach((bx) => {
    const underCorbel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.55, 2.2, 6)), deepCliffMat);
    underCorbel.rotation.x = Math.PI;
    underCorbel.position.set(bx, -1.35, 1.15);
    altarGroup.add(underCorbel);
  });

  // 左右两侧「浮空断裂白石阶梯」与出口跃台 + 伴随悬浮碎石块（复用前文声明的 floatingDebris 容器）
  const buildFloatingBridge = (dir) => {
    // dir = -1 左侧通向冰封峡谷，dir = +1 右侧通向安魂之地
    const steps = [
      { x: dir * 11.4, w: 2.3, d: 3.6, yOff: 0.0 },
      { x: dir * 13.6, w: 2.0, d: 3.1, yOff: -0.02 },
      { x: dir * 15.55, w: 2.6, d: 3.5, yOff: 0.0 },
    ];
    steps.forEach((st, idx) => {
      const slab = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(st.w, 0.34, st.d)),
        idx === 2 ? whiteStoneMat : weatheredStoneMat
      );
      slab.position.set(st.x, -0.18 + st.yOff, 0.35);
      slab.receiveShadow = true;
      altarGroup.add(slab);

      // 端头下方锥形浮岩托底
      const subRock = new THREE.Mesh(
        tracker.geo(new THREE.ConeGeometry(st.w * 0.58, 1.8 + idx * 0.35, 6)),
        deepCliffMat
      );
      subRock.rotation.x = Math.PI;
      subRock.position.set(st.x, -1.25, 0.35);
      altarGroup.add(subRock);

      // 青金导风石条
      const railTrim = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(st.w * 0.85, 0.05, 0.14)),
        cyanGoldRuneMat
      );
      railTrim.position.set(st.x, 0.01, -st.d * 0.42 + 0.35);
      altarGroup.add(railTrim);
    });

    // 出口跃台后侧两根矮残石标柱（位于 z < -1.1，六面双锥晶饰，绝不挡视线）
    const p1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.3, 2.2, 12)), whiteStoneMat);
    p1.position.set(dir * 16.2, 1.1, -1.15);
    const pCap = new THREE.Group();
    pCap.position.set(dir * 16.2, 2.55, -1.15);
    const pCapTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0, 0.16, 0.26, 6)), cyanGoldRuneMat);
    pCapTop.position.y = 0.13;
    const pCapBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.0, 0.26, 6)), cyanGoldRuneMat);
    pCapBot.position.y = -0.13;
    pCap.add(pCapTop, pCapBot);
    altarGroup.add(p1, pCap);
    floatingDebris.push({ mesh: pCap, baseY: 2.55, amp: 0.18, spd: 2.1, phase: dir * 1.4, rotSpd: 0.9 });

    // 桥畔风蚀倒角大理石残板（3 块精简残块，彻底淘汰低模十二面体石骰）
    for (let k = 0; k < 3; k++) {
      const rMesh = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.46 + rng() * 0.28, 0.16 + rng() * 0.10, 0.36 + rng() * 0.22)),
        weatheredStoneMat
      );
      const rx = dir * (12.0 + k * 1.85 + (rng() - 0.5) * 0.5);
      const ry = -0.75 + (rng() - 0.5) * 0.9;
      const rz = -1.9 - rng() * 1.8;
      rMesh.position.set(rx, ry, rz);
      rMesh.rotation.set(0.25 + rng() * 0.5, rng() * Math.PI, -0.22 + rng() * 0.44);
      altarGroup.add(rMesh);
      floatingDebris.push({
        mesh: rMesh,
        baseY: ry,
        amp: 0.20 + rng() * 0.14,
        spd: 0.9 + rng() * 0.7,
        phase: rng() * Math.PI * 2,
        rotSpd: 0.16 + rng() * 0.20,
      });
    }
  };
  buildFloatingBridge(-1);
  buildFloatingBridge(1);

  // 前景极低矮外缘碎石压边（仅在最左/最右外侧且高度 <= 0.42m，严守 z > 3.2 零遮挡铁律）
  [-12.4, -7.8, 12.6].forEach((fx, idx) => {
    const lowRim = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(1.6, 0.34, 0.45)),
      weatheredStoneMat
    );
    lowRim.position.set(fx, 0.12, 2.72);
    lowRim.rotation.y = (idx - 1) * 0.18;
    altarGroup.add(lowRim);
  });

  /* --------------------------------------------------------------------------
   * 四、8 根残破苍穹巨柱（严格分布在祭坛后半弧 z < -2.9）+ 浮空断柱 + 轻盈锥形半透明风丝带
   * -------------------------------------------------------------------------- */
  const ribbons = [];
  const ribbonMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uFlowDir: { value: 1.0 },
      uWindPower: { value: 1.0 },
      uTrial: { value: 0.0 },
      uColA: { value: new THREE.Color(0xeaf8ff) },
      uColB: { value: new THREE.Color(0x7dd3fc) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlowDir;
      uniform float uWindPower;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float dist = uv.x; // 0 在绑扎端，1 在纤细飘尾端
        float wave = sin(dist * 7.2 - uTime * (4.0 + uWindPower * 3.4)) * 0.32
                   + cos(dist * 12.5 - uTime * (6.4 + uWindPower * 4.0)) * 0.12;
        p.x *= uFlowDir;
        p.y += wave * dist * (0.55 + uWindPower * 0.38) - dist * dist * 0.24;
        p.z += cos(dist * 5.0 - uTime * 3.2) * 0.28 * dist;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColA;
      uniform vec3 uColB;
      uniform float uTrial;
      varying vec2 vUv;
      void main() {
        // 纵向高斯柔边羽化 + 尾端优雅消隐，呈现轻盈通透丝绸质感
        float across = (vUv.y - 0.5) * 2.0;
        float silkMask = exp(-across * across * 3.6);
        float headFade = smoothstep(0.0, 0.06, vUv.x);
        float tailFade = smoothstep(1.0, 0.36, vUv.x);
        float shimmer = 0.5 + 0.5 * sin(vUv.x * 24.0);
        vec3 col = mix(uColB, uColA, silkMask * 0.72 + shimmer * 0.16)
                 + vec3(0.95, 0.88, 0.68) * (1.0 - silkMask) * 0.22
                 + vec3(0.45, 0.92, 1.0) * uTrial * 0.32;
        float alpha = clamp(silkMask * headFade * tailFade * (0.44 + uTrial * 0.22), 0.0, 0.68);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  /* --------------------------------------------------------------------------
   * 四、高耸 16 凹槽希腊/哥特大理石柱列 + 多阶雕花额枋檐口 Architrave + 自然斜断浮空残柱
   * -------------------------------------------------------------------------- */
  const pillarTopPositions = [];
  const pillarAngles = [];
  const pillarCount = 8;
  const INTACT_SHAFT_H = 7.95; // 完整柱柱身高度 -> 柱础 0.96 + 柱身 7.95 + 柱头 1.13 = 10.04m 统一神殿额枋檐口基准线！
  const ENTABLATURE_Y = 0.96 + INTACT_SHAFT_H + 1.12;

  // 完整柱共享 16 凹槽大理石柱身几何
  const intactFlutedShaftGeo = createFlutedMarbleShaftGeo(THREE, tracker, {
    rTop: 0.46,
    rBot: 0.56,
    height: INTACT_SHAFT_H,
    flutes: 16,
    radialPerFlute: 4,
    heightSegs: 14,
    fluteDepth: 0.048,
    entasis: 0.032,
    seed: 101,
  });

  for (let i = 0; i < pillarCount; i++) {
    // 角度覆盖 -166° 到 -14°，以 ALTAR_Z (-4.2) 为圆心沿祭坛后半弧环绕三道石环（与 layers/near.js 严格同坐标！）
    const frac = i / (pillarCount - 1);
    const angle = Math.PI + 0.24 + frac * (Math.PI - 0.48);
    pillarAngles.push(angle);
    const radius = 8.65;
    const px = Math.cos(angle) * radius;
    const pz = ALTAR_Z + Math.sin(angle) * radius; // sin(angle) < 0 => pz < -6.2
    const isBrokenFloat = i === 1 || i === 3 || i === 4 || i === 6;
    const baseHeight = isBrokenFloat ? (4.7 + (i % 2) * 0.95) : INTACT_SHAFT_H;

    const pGroup = new THREE.Group();
    pGroup.position.set(px, 0, pz);
    group.add(pGroup);

    // 1. 完整希腊阿提卡 / 哥特多阶大理石柱础
    const colBase = createClassicalColumnBase(THREE, tracker, 0.56, whiteStoneMat, weatheredStoneMat, brassOrbMat);
    pGroup.add(colBase.group);

    // 2. 16 凹槽古典大理石主柱身（破损柱带自然斜断风蚀切面！）
    const tiltDir = i < 4 ? 1 : -1;
    const shaftGeo = isBrokenFloat
      ? createFlutedMarbleShaftGeo(THREE, tracker, {
          rTop: 0.49,
          rBot: 0.56,
          height: baseHeight,
          flutes: 16,
          radialPerFlute: 4,
          heightSegs: 12,
          fluteDepth: 0.048,
          entasis: 0.028,
          obliqueTop: {
            tiltX: tiltDir * 0.42,
            tiltZ: (i % 2 === 0 ? -0.26 : 0.28),
            rough: 1.05,
            centerLift: 0.08,
          },
          seed: 311 + i * 73,
        })
      : intactFlutedShaftGeo;
    const shaft = new THREE.Mesh(shaftGeo, whiteStoneMat);
    shaft.position.y = colBase.topY;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    pGroup.add(shaft);

    // 柱身缠绕两道发光青金风纹与黄铜镶箍
    [0.34, 0.72].forEach((hf, hi) => {
      const band = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(0.55 - hf * 0.05, 0.040, 8, 28)),
        hi === 0 ? brassOrbMat : cyanGoldRuneMat
      );
      band.rotation.x = Math.PI * 0.5;
      band.position.y = colBase.topY + baseHeight * hf;
      pGroup.add(band);
    });

    if (isBrokenFloat) {
      // 3a. 悬浮于半空的自然斜断上截凹槽柱段（上下皆为风蚀斜断切面 + 伴随悬浮石碎屑）
      const floatH = 2.25 + (i % 2) * 0.62;
      const floatBaseY = colBase.topY + baseHeight + 1.42;
      const upperHolder = new THREE.Group();
      upperHolder.position.y = floatBaseY;
      upperHolder.rotation.set((i % 2 === 0 ? 1 : -1) * 0.07, 0, -tiltDir * 0.10);

      const upperShaftGeo = createFlutedMarbleShaftGeo(THREE, tracker, {
        rTop: 0.45,
        rBot: 0.49,
        height: floatH,
        flutes: 16,
        radialPerFlute: 4,
        heightSegs: 8,
        fluteDepth: 0.046,
        entasis: 0.018,
        obliqueBottom: {
          tiltX: tiltDir * 0.44,
          tiltZ: (i % 2 === 0 ? -0.24 : 0.26),
          rough: 1.0,
          centerLift: 0.07,
        },
        obliqueTop: (i === 3 || i === 4)
          ? { tiltX: -tiltDir * 0.36, tiltZ: 0.24, rough: 1.0, centerLift: 0.08 }
          : null,
        seed: 719 + i * 59,
      });
      const upperShaft = new THREE.Mesh(upperShaftGeo, whiteStoneMat);
      upperShaft.castShadow = true;
      upperHolder.add(upperShaft);

      // 侧翼断柱 i=1/6 的悬浮上柱段保留半残雕花柱头，讲述古神殿受风神剑意斩裂之史诗
      if (i === 1 || i === 6) {
        const capRemnant = createCarvedTempleCapital(THREE, tracker, 0.45, whiteStoneMat, weatheredStoneMat, brassOrbMat, cyanGoldRuneMat);
        capRemnant.group.position.y = floatH;
        upperHolder.add(capRemnant.group);
      }

      // 断口缝隙中微光悬浮的六棱冰晶核
      const riftCrystal = new THREE.Group();
      riftCrystal.position.y = -0.52;
      const rcTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0, 0.10, 0.19, 6)), cyanGoldRuneMat);
      rcTop.position.y = 0.095;
      const rcBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.10, 0.0, 0.19, 6)), cyanGoldRuneMat);
      rcBot.position.y = -0.095;
      riftCrystal.add(rcTop, rcBot);
      upperHolder.add(riftCrystal);

      pGroup.add(upperHolder);
      floatingDebris.push({
        mesh: upperHolder,
        baseY: floatBaseY,
        amp: 0.26,
        spd: 1.12 + i * 0.12,
        phase: i * 1.1,
        rotSpd: 0.045,
      });

      // 断口周围 2 块精雕风蚀大理石残片（替代旧粗糙十二面体石骰）
      [0, 1].forEach((ci) => {
        const chipW = 0.30 - ci * 0.06;
        const chunk = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(chipW, 0.12, chipW * 0.78)),
          weatheredStoneMat
        );
        const cy = floatBaseY - 0.52 + ci * 1.08;
        chunk.position.set((ci === 0 ? 0.64 : -0.56) * tiltDir, cy, 0.20 - ci * 0.32);
        chunk.rotation.set(0.32, ci * 1.1, (ci === 0 ? -0.28 : 0.35) * tiltDir);
        pGroup.add(chunk);
        floatingDebris.push({
          mesh: chunk,
          baseY: cy,
          amp: 0.20,
          spd: 1.45 + ci * 0.30,
          phase: i * 2.0 + ci * 1.4,
          rotSpd: 0.26 * (ci === 0 ? 1 : -1),
        });
      });

      pillarTopPositions.push([px, floatBaseY + floatH, pz]);
    } else {
      // 3b. 完整高耸神殿科林斯-哥特雕花柱头（双层 16 瓣毛茛风翼叶饰 + 实体淡金涡卷 + 多阶冠板）
      const cap = createCarvedTempleCapital(THREE, tracker, 0.46, whiteStoneMat, weatheredStoneMat, brassOrbMat, cyanGoldRuneMat);
      cap.group.position.y = colBase.topY + baseHeight;
      pGroup.add(cap.group);
      pillarTopPositions.push([px, colBase.topY + baseHeight + cap.height + 1.55, pz]);
    }

    // 柱顶纤细锥形半透明轻纱风带（由 0.22m 丝滑收尖至 0.025m 飘尾，彻底告别宽矩形板条！）
    if (!isBrokenFloat) {
      const ribLen = 3.2 + (i % 2) * 0.6;
      const ribGeo = tracker.geo(new THREE.PlaneGeometry(ribLen, 0.22, 22, 3));
      const rPos = ribGeo.attributes.position;
      for (let vi = 0; vi < rPos.count; vi++) {
        const vx = rPos.getX(vi) + ribLen * 0.5;
        const vy = rPos.getY(vi);
        const u = Math.max(0, Math.min(1, vx / ribLen));
        const taper = 1.0 - Math.pow(u, 0.85) * 0.88;
        rPos.setXYZ(vi, vx, vy * taper, rPos.getZ(vi));
      }
      rPos.needsUpdate = true;
      const ribMesh = new THREE.Mesh(ribGeo, ribbonMat);
      ribMesh.position.set(0, colBase.topY + baseHeight - 0.18, 0.12);
      pGroup.add(ribMesh);
      ribbons.push(ribMesh);
    }

    // 柱脚点缀青金风晶簇
    if (i % 2 === 0 && typeof H.createCrystalCluster === 'function') {
      const crys = H.createCrystalCluster(tracker, { scale: 0.62, color: 0x99f6e4, emissive: 0x0d9488 });
      crys.group.position.set(px * 0.88, 0.0, pz * 0.88 + 0.2);
      group.add(crys.group);
    }
  }

  // 4. 弧形多阶雕花额枋檐口（Architrave + Triglyph Frieze + Dentil Cornice）
  //    左右双翼神殿柱廊挑檐宏伟合围，正中 3↔4 风暴眼天窗保持开阔，断柱 1/6 上方衔接悬浮折断额枋残段！
  const leftWingArchitraveA = createCurvedArchitraveSpan(THREE, tracker, {
    radius: 8.65,
    centerZ: ALTAR_Z,
    angleStart: pillarAngles[0] - 0.06,
    angleEnd: pillarAngles[0] + (pillarAngles[1] - pillarAngles[0]) * 0.62,
    yBase: ENTABLATURE_Y,
    segs: 3,
    brokenStart: false,
    brokenEnd: true,
    whiteMat: whiteStoneMat,
    weatheredMat: weatheredStoneMat,
    brassMat: brassOrbMat,
    runeMat: cyanGoldRuneMat,
  });
  const leftWingArchitraveB = createCurvedArchitraveSpan(THREE, tracker, {
    radius: 8.65,
    centerZ: ALTAR_Z,
    angleStart: pillarAngles[1] + (pillarAngles[2] - pillarAngles[1]) * 0.44,
    angleEnd: pillarAngles[2] + (pillarAngles[3] - pillarAngles[2]) * 0.36,
    yBase: ENTABLATURE_Y,
    segs: 4,
    brokenStart: true,
    brokenEnd: true,
    whiteMat: whiteStoneMat,
    weatheredMat: weatheredStoneMat,
    brassMat: brassOrbMat,
    runeMat: cyanGoldRuneMat,
  });
  const rightWingArchitraveA = createCurvedArchitraveSpan(THREE, tracker, {
    radius: 8.65,
    centerZ: ALTAR_Z,
    angleStart: pillarAngles[5] - (pillarAngles[5] - pillarAngles[4]) * 0.36,
    angleEnd: pillarAngles[5] + (pillarAngles[6] - pillarAngles[5]) * 0.56,
    yBase: ENTABLATURE_Y,
    segs: 4,
    brokenStart: true,
    brokenEnd: true,
    whiteMat: whiteStoneMat,
    weatheredMat: weatheredStoneMat,
    brassMat: brassOrbMat,
    runeMat: cyanGoldRuneMat,
  });
  const rightWingArchitraveB = createCurvedArchitraveSpan(THREE, tracker, {
    radius: 8.65,
    centerZ: ALTAR_Z,
    angleStart: pillarAngles[6] + (pillarAngles[7] - pillarAngles[6]) * 0.38,
    angleEnd: pillarAngles[7] + 0.06,
    yBase: ENTABLATURE_Y,
    segs: 3,
    brokenStart: true,
    brokenEnd: false,
    whiteMat: whiteStoneMat,
    weatheredMat: weatheredStoneMat,
    brassMat: brassOrbMat,
    runeMat: cyanGoldRuneMat,
  });
  group.add(leftWingArchitraveA, leftWingArchitraveB, rightWingArchitraveA, rightWingArchitraveB);

  // 4 根完整主柱檐口顶端的精雕古典希腊忍冬掌状隅饰（ExtrudeGeometry Anthemion Palmette Scrolls，彻底告别尖刺圆锥！）
  const anthemionShape = new THREE.Shape();
  anthemionShape.moveTo(-0.46, 0.0);
  anthemionShape.bezierCurveTo(-0.48, 0.24, -0.34, 0.34, -0.22, 0.28);
  anthemionShape.bezierCurveTo(-0.34, 0.44, -0.28, 0.66, -0.14, 0.62);
  anthemionShape.bezierCurveTo(-0.14, 0.80, -0.06, 0.96, 0.0, 1.02);
  anthemionShape.bezierCurveTo(0.06, 0.96, 0.14, 0.80, 0.14, 0.62);
  anthemionShape.bezierCurveTo(0.28, 0.66, 0.34, 0.44, 0.22, 0.28);
  anthemionShape.bezierCurveTo(0.34, 0.34, 0.48, 0.24, 0.46, 0.0);
  anthemionShape.closePath();

  const anthemionGeo = tracker.geo(new THREE.ExtrudeGeometry(anthemionShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.026,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  anthemionGeo.translate(0, 0, -0.07);

  const anthemionCoreShape = new THREE.Shape();
  anthemionCoreShape.moveTo(-0.14, 0.06);
  anthemionCoreShape.quadraticCurveTo(-0.12, 0.56, 0.0, 0.78);
  anthemionCoreShape.quadraticCurveTo(0.12, 0.56, 0.14, 0.06);
  anthemionCoreShape.closePath();
  const anthemionCoreGeo = tracker.geo(new THREE.ExtrudeGeometry(anthemionCoreShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 1,
    curveSegments: 8,
  }));
  anthemionCoreGeo.translate(0, 0, -0.09);

  [0, 2, 5, 7].forEach((pi) => {
    const a = pillarAngles[pi];
    const acro = new THREE.Group();
    acro.position.set(Math.cos(a) * 8.65, ENTABLATURE_Y + 1.52, ALTAR_Z + Math.sin(a) * 8.65);
    acro.rotation.y = -a + Math.PI * 0.5;
    const baseBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.18, 0.44)), whiteStoneMat);
    baseBlock.position.y = 0.09;
    const baseGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.04, 0.48)), brassOrbMat);
    baseGold.position.y = 0.19;
    const palmette = new THREE.Mesh(anthemionGeo, whiteStoneMat);
    palmette.position.y = 0.20;
    const palmetteGold = new THREE.Mesh(anthemionCoreGeo, brassOrbMat);
    palmetteGold.position.y = 0.22;
    acro.add(baseBlock, baseGold, palmette, palmetteGold);
    group.add(acro);
  });

  // 破损柱 i=1 与 i=6 缺口上方悬空浮沉的「折断额枋石段」（强化失重浮空奇观！）
  [1, 6].forEach((bi, idx) => {
    const a = pillarAngles[bi];
    const floatArch = createCurvedArchitraveSpan(THREE, tracker, {
      radius: 8.65,
      centerZ: ALTAR_Z,
      angleStart: a - 0.13,
      angleEnd: a + 0.13,
      yBase: 0,
      segs: 2,
      brokenStart: true,
      brokenEnd: true,
      whiteMat: whiteStoneMat,
      weatheredMat: weatheredStoneMat,
      brassMat: brassOrbMat,
      runeMat: cyanGoldRuneMat,
    });
    const floatY = ENTABLATURE_Y + 0.75;
    floatArch.position.y = floatY;
    floatArch.rotation.z = idx === 0 ? 0.035 : -0.035;
    group.add(floatArch);
    floatingDebris.push({
      mesh: floatArch,
      baseY: floatY,
      amp: 0.24,
      spd: 0.85 + idx * 0.15,
      phase: idx * 2.2,
      rotSpd: 0.0,
    });
  });

  // 6 座沿后半弧柱脚点亮的青白冷焰风灯石钵
  const brazierFlames = [];
  const brazierLights = [];
  [-8.6, -5.0, -2.3, 2.3, 5.0, 8.6].forEach((bx, idx) => {
    const bz = -3.4 - Math.abs(bx) * 0.14;
    const bowl = new THREE.Group();
    bowl.position.set(bx, 0, bz);
    group.add(bowl);

    const ped = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.36, 0.78, 8)), weatheredStoneMat);
    ped.position.y = 0.39;
    const basin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.22, 0.28, 8)), bronzeMat);
    basin.position.y = 0.86;
    const flameMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x6efcf2,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const flame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.72, 7)), flameMat);
    flame.position.y = 1.24;

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x4ef6ea,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 1.26;
    halo.scale.set(2.2, 2.2, 1);

    bowl.add(ped, basin, flame, halo);
    brazierFlames.push({ flame, haloMat, phase: idx * 1.17 });

    if (idx === 1 || idx === 4) {
      const pt = new THREE.PointLight(0x4ef6ea, 2.4, 15, 1.6);
      pt.position.set(bx, 1.5, bz + 0.6);
      group.add(pt);
      brazierLights.push(pt);
    }
  });

  /* --------------------------------------------------------------------------
   * 五、震撼主视觉焦点：三道精雕倒角大理石拱石「疾风星盘石环」（x:0, y:5.75, z:-4.2，顶部留足清澈苍穹余白）
   *     彻底淘汰绿色波纹风管 Torus 与尖刺乱环，升级为八面倒角石砌星环 + 嵌套晶簇 filigree 核心！
   * -------------------------------------------------------------------------- */
  const runeRingsRoot = new THREE.Group();
  runeRingsRoot.position.set(0, 5.75, -4.2);
  group.add(runeRingsRoot);

  const ringStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: ringStripTex.map,
    normalMap: pbrMarble?.normalMap || fbMarbleNorm || null,
    normalScale: new THREE.Vector2(0.36, 0.36),
    emissiveMap: ringStripTex.emissiveMap,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.42,
    roughness: 0.46,
    metalness: 0.14,
  }));

  // 八面建筑倒角石砌星环几何（平直精雕环面 + 45° 建筑斜角，绝非圆管波纹风管！）
  function createArchitecturalRingGeo(radius, radialHalfW, depthHalf, segs = 72) {
    const ch = Math.min(radialHalfW, depthHalf) * 0.34;
    // 8 顶点倒角矩形截面 (dr, dz) + 展开截面周长坐标 v
    const profile = [
      [radialHalfW - ch, depthHalf, 0.00],
      [radialHalfW, depthHalf - ch, 0.10],
      [radialHalfW, -depthHalf + ch, 0.35],
      [radialHalfW - ch, -depthHalf, 0.45],
      [-radialHalfW + ch, -depthHalf, 0.55],
      [-radialHalfW, -depthHalf + ch, 0.65],
      [-radialHalfW, depthHalf - ch, 0.90],
      [-radialHalfW + ch, depthHalf, 1.00],
    ];
    const pCount = profile.length;
    const pos = [];
    const uv = [];
    const idx = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const a = u * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      for (let j = 0; j <= pCount; j++) {
        const pt = profile[j % pCount];
        const r = radius + pt[0];
        pos.push(ca * r, sa * r, pt[1]);
        uv.push(u * 4.0, j === pCount ? 1.0 : pt[2]);
      }
    }
    const stride = pCount + 1;
    for (let i = 0; i < segs; i++) {
      for (let j = 0; j < pCount; j++) {
        const a = i * stride + j;
        const b = a + stride;
        const c = b + 1;
        const d = a + 1;
        idx.push(a, b, c, a, c, d);
      }
    }
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  const buildRuneRing = (radius, bandW, bandD, keystoneCount, tiltX, tiltZ) => {
    const holder = new THREE.Group();
    holder.rotation.set(tiltX, 0, tiltZ);
    const spinGroup = new THREE.Group();
    holder.add(spinGroup);

    // 精雕倒角大理石拱石星环主体
    const mainRing = new THREE.Mesh(
      createArchitecturalRingGeo(radius, bandW, bandD, 72),
      ringStoneMat
    );
    spinGroup.add(mainRing);

    // 内外双侧纤细香槟金星轨镶边
    [-bandD * 0.96, bandD * 0.96].forEach((tz) => {
      const trim = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(radius, bandW * 0.14, 6, 72)),
        brassOrbMat
      );
      trim.position.z = tz;
      spinGroup.add(trim);
    });

    // 精雕大理石拱心锁石与淡金卡扣（替代尖刺圆锥与裸八面体）
    const claspStoneGeo = tracker.geo(new THREE.BoxGeometry(bandW * 2.38, bandW * 0.92, bandD * 2.26));
    const claspGoldGeo = tracker.geo(new THREE.BoxGeometry(bandW * 2.48, bandW * 0.24, bandD * 2.36));
    for (let i = 0; i < keystoneCount; i++) {
      const a = (i / keystoneCount) * Math.PI * 2;
      const kg = new THREE.Group();
      kg.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
      kg.rotation.z = a;
      const stone = new THREE.Mesh(claspStoneGeo, whiteStoneMat);
      const gold = new THREE.Mesh(claspGoldGeo, brassOrbMat);
      kg.add(stone, gold);
      spinGroup.add(kg);
    }

    runeRingsRoot.add(holder);
    return { holder, spinGroup, baseTiltX: tiltX, baseTiltZ: tiltZ };
  };

  const outerRuneRing = buildRuneRing(4.85, 0.22, 0.15, 8, 0.34, 0.16);
  const midRuneRing = buildRuneRing(3.55, 0.18, 0.13, 6, -0.44, -0.22);
  const innerRuneRing = buildRuneRing(2.30, 0.14, 0.11, 4, 0.22, -0.38);

  // 合并精简为单道清雅香槟金天球星轨细环（无尖刺指针、留足顶部天空呼吸感）
  const skyBrassOrbitA = (() => {
    const holder = new THREE.Group();
    holder.rotation.set(0.46, 0, -0.20);
    const spin = new THREE.Group();
    holder.add(spin);
    const r = 5.28;
    const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r, 0.036, 8, 84)), brassOrbMat);
    spin.add(hoop);
    const studGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.08));
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const stud = new THREE.Mesh(studGeo, brassOrbMat);
      stud.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
      stud.rotation.z = a + Math.PI * 0.25;
      spin.add(stud);
    }
    runeRingsRoot.add(holder);
    return { holder, spin };
  })();

  // 重建「风暴眼苍穹核心晶簇」：多面嵌套八棱冰晶主尖 + 4 枚斜生侧晶针 + 镂空香槟金花丝托冠 + 柔润菲涅尔内辉（绝非裸八面体！）
  const coreCrystal = new THREE.Group();
  const coreGemMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6fbff,
    emissive: new THREE.Color(0x46d8f8),
    emissiveIntensity: 0.72,
    roughness: 0.08,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 1.0,
    transparent: true,
    opacity: 0.92,
    flatShading: true,
  }));
  const coreNeedleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd0f4ff,
    emissive: new THREE.Color(0x6de6ff),
    emissiveIntensity: 0.56,
    roughness: 0.12,
    metalness: 0.18,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.88,
    flatShading: true,
  }));

  // 1. 中央八面多棱双锥主晶尖
  const mainTipTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0, 0.34, 0.88, 8)), coreGemMat);
  mainTipTop.position.y = 0.66;
  const mainWaist = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.36, 0.44, 8)), coreGemMat);
  const mainTipBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.0, 0.88, 8)), coreGemMat);
  mainTipBot.position.y = -0.66;
  coreCrystal.add(mainTipTop, mainWaist, mainTipBot);

  // 2. 柔润内层菲涅尔边缘微光晶壳
  const fresnelShellMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uRimCol: { value: new THREE.Color(0x9eeeff) },
      uGoldCol: { value: new THREE.Color(0xf6dc92) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uRimCol;
      uniform vec3 uGoldCol;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        float fres = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewDir))), 2.2);
        vec3 col = mix(uGoldCol, uRimCol, fres);
        gl_FragColor = vec4(col, clamp(fres * 0.62, 0.0, 0.72));
      }
    `,
  }));
  const fresnelShellTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0, 0.39, 0.94, 8)), fresnelShellMat);
  fresnelShellTop.position.y = 0.68;
  const fresnelShellBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.39, 0.0, 0.94, 8)), fresnelShellMat);
  fresnelShellBot.position.y = -0.68;
  coreCrystal.add(fresnelShellTop, fresnelShellBot);

  // 3. 4 枚高低错落、斜角簇生的六棱伴生水晶针
  const needleSpecs = [
    { ang: 0.35, r: 0.28, h: 0.72, rad: 0.11, tilt: 0.34, y: 0.14 },
    { ang: 1.92, r: 0.30, h: 0.58, rad: 0.095, tilt: 0.42, y: -0.06 },
    { ang: 3.55, r: 0.29, h: 0.68, rad: 0.105, tilt: 0.36, y: 0.08 },
    { ang: 5.10, r: 0.27, h: 0.54, rad: 0.09, tilt: 0.40, y: -0.10 },
  ];
  needleSpecs.forEach((ns) => {
    const ng = new THREE.Group();
    ng.position.set(Math.cos(ns.ang) * ns.r, ns.y, Math.sin(ns.ang) * ns.r);
    ng.rotation.y = -ns.ang;
    ng.rotation.z = -ns.tilt;
    const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(ns.rad * 0.85, ns.rad, ns.h * 0.65, 6)), coreNeedleMat);
    const tipA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0, ns.rad * 0.85, ns.h * 0.45, 6)), coreNeedleMat);
    tipA.position.y = ns.h * 0.55;
    const tipB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(ns.rad, 0.0, ns.h * 0.35, 6)), coreNeedleMat);
    tipB.position.y = -ns.h * 0.50;
    ng.add(body, tipA, tipB);
    coreCrystal.add(ng);
  });

  // 4. 镂空香槟金花丝托冠（赤道金圈 + 4 道弧形托爪 + 4 枚金珠花冠）
  const crownBelt = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.026, 8, 32)), brassOrbMat);
  crownBelt.rotation.x = Math.PI * 0.5;
  const crownUpper = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.38, 0.016, 6, 28)), brassOrbMat);
  crownUpper.rotation.x = Math.PI * 0.5;
  crownUpper.position.y = 0.36;
  const crownLower = crownUpper.clone();
  crownLower.position.y = -0.36;
  coreCrystal.add(crownBelt, crownUpper, crownLower);

  const prongCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, -0.58, 0),
    new THREE.Vector3(0.50, -0.22, 0),
    new THREE.Vector3(0.52, 0.22, 0),
    new THREE.Vector3(0.32, 0.58, 0),
  ]);
  const prongGeo = tracker.geo(new THREE.TubeGeometry(prongCurve, 14, 0.018, 6, false));
  const crownBeadGeo = tracker.geo(new THREE.SphereGeometry(0.042, 8, 8));
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2;
    const prong = new THREE.Mesh(prongGeo, brassOrbMat);
    prong.rotation.y = a;
    const bead = new THREE.Mesh(crownBeadGeo, brassOrbMat);
    bead.position.set(Math.cos(a) * 0.52, 0, Math.sin(a) * 0.52);
    coreCrystal.add(prong, bead);
  }
  runeRingsRoot.add(coreCrystal);

  const coreHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7de6ff,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const coreHalo = new THREE.Sprite(coreHaloMat);
  coreHalo.scale.set(3.6, 3.6, 1);
  runeRingsRoot.add(coreHalo);

  const ringsLight = new THREE.PointLight(0x7dd3fc, 3.2, 26, 1.4);
  ringsLight.position.set(0, 5.75, -3.5);
  group.add(ringsLight);

  /* --------------------------------------------------------------------------
   * 六、通天青金体积风柱（创意亮点 ① 高潮核心：双层 VolumetricShaft + 螺旋风筒）
   * -------------------------------------------------------------------------- */
  const trialPillarGroup = new THREE.Group();
  trialPillarGroup.position.set(0, 0, -2.85);
  group.add(trialPillarGroup);

  const outerShaft = H.createVolumetricShaft(tracker, {
    topR: 2.8,
    botR: 1.9,
    height: 24,
    color: 0x38f8e8,
    opacity: 0.0,
  });
  outerShaft.mesh.position.y = 12.0;
  trialPillarGroup.add(outerShaft.mesh);

  const innerShaft = H.createVolumetricShaft(tracker, {
    topR: 1.15,
    botR: 0.82,
    height: 24,
    color: 0xe8ffff,
    opacity: 0.0,
  });
  innerShaft.mesh.position.y = 12.0;
  trialPillarGroup.add(innerShaft.mesh);

  // 螺旋疾风风痕光筒 Shader（平时微弱隐约，试剑开启时化作冲天青金气旋柱）
  const vortexColumnMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uFlowDir: { value: 1.0 },
      uPower: { value: 0.08 },
      uColorA: { value: new THREE.Color(0x38f8e8) },
      uColorB: { value: new THREE.Color(0xf4e29a) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPower;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float flare = 1.0 + uv.y * 0.45 + sin(uv.y * 10.0 - uTime * 7.0) * 0.06 * uPower;
        p.x *= flare;
        p.z *= flare;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlowDir;
      uniform float uPower;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        float spiral1 = sin(vUv.x * 25.1327 * uFlowDir + vUv.y * 22.0 - uTime * 9.5);
        float spiral2 = sin(vUv.x * 12.5663 * uFlowDir - vUv.y * 14.0 - uTime * 6.2);
        float streak = smoothstep(0.35, 0.96, spiral1 * 0.65 + spiral2 * 0.35);
        float vFade = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        vec3 col = mix(uColorA, uColorB, smoothstep(0.65, 0.98, streak));
        float alpha = (0.14 + streak * 0.86) * vFade * uPower;
        gl_FragColor = vec4(col * (1.2 + uPower * 0.6), alpha);
      }
    `,
  }));
  const vortexColumn = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(2.35, 1.35, 22, 28, 16, true)),
    vortexColumnMat
  );
  vortexColumn.position.y = 11.0;
  trialPillarGroup.add(vortexColumn);

  /* --------------------------------------------------------------------------
   * 七、6 条立体 3D 锯齿青白闪电弧（定期在雷云壁与残柱/符文环间凌厉劈落）
   * -------------------------------------------------------------------------- */
  const boltPairs = [
    [[-22, 19.5, -18], pillarTopPositions[0] || [-9.2, 8.2, -4.2]],
    [[-12, 20.5, -21], pillarTopPositions[2] || [-4.5, 9.0, -9.8]],
    [[-3.5, 21.0, -18], [-4.2, 8.8, -4.2]],
    [[3.5, 21.0, -18], [4.2, 8.8, -4.2]],
    [[12, 20.5, -21], pillarTopPositions[5] || [4.5, 9.0, -9.8]],
    [[22, 19.5, -18], pillarTopPositions[7] || [9.2, 8.2, -4.2]],
  ];
  const lightningBolts = boltPairs.map(([st, ed], idx) => {
    const b = createLightningBoltMesh(THREE, tracker, st, ed, 7701 + idx * 193, 0.24);
    group.add(b.mesh);
    return {
      mesh: b.mesh,
      mat: b.mat,
      life: 0,
      nextStrike: 1.2 + idx * 0.9 + rng() * 2.5,
    };
  });

  const boltFlashLight = new THREE.PointLight(0xa5f3fc, 0, 42, 1.3);
  boltFlashLight.position.set(0, 12, -8);
  group.add(boltFlashLight);

  /* --------------------------------------------------------------------------
   * 八、四大核心叙事地标装置
   * -------------------------------------------------------------------------- */

  // 装置 ① · 祭坛中央「多阶同心浮雕石坛 + 悬浮黄铜星轨环 + 风蚀裂风符文剑碑」 (x: 0, z: -2.85)
  const swordSteleGroup = new THREE.Group();
  swordSteleGroup.position.set(0, 0, -2.85);
  group.add(swordSteleGroup);

  // 流畅车床古典三阶大理石圣坛基座（48 段平滑旋削，彻底清除 48 块多米诺棱柱与 8 块冗余斜墩！）
  const centralPodiumGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(2.74, 0.0),
    new THREE.Vector2(2.68, 0.18),
    new THREE.Vector2(2.58, 0.24),
    new THREE.Vector2(2.14, 0.24),
    new THREE.Vector2(2.08, 0.42),
    new THREE.Vector2(1.98, 0.48),
    new THREE.Vector2(1.56, 0.48),
    new THREE.Vector2(1.48, 0.68),
    new THREE.Vector2(1.36, 0.78),
    new THREE.Vector2(0.01, 0.78),
  ], 48));
  const centralPodium = new THREE.Mesh(centralPodiumGeo, whiteStoneMat);
  centralPodium.receiveShadow = true;
  centralPodium.castShadow = true;
  swordSteleGroup.add(centralPodium);

  // 两道克制精致的平嵌香槟金线脚环（贴合阶缘，绝不遮挡裂风剑碑！）
  [
    { r: 2.12, y: 0.44 },
    { r: 1.48, y: 0.72 },
  ].forEach((tr) => {
    const trim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(tr.r, 0.020, 8, 56)), brassOrbMat);
    trim.rotation.x = Math.PI * 0.5;
    trim.position.y = tr.y;
    swordSteleGroup.add(trim);
  });

  // 彻底清理西尔维娅头后的 3 道杂乱缠绕铜丝毛球环！仅在碑座肩部保留 1 道低矮清雅水平圣环（y = 0.96）
  const altarBrassRoot = new THREE.Group();
  altarBrassRoot.position.set(0, 0.96, 0.0);
  swordSteleGroup.add(altarBrassRoot);

  const altarSanctuaryRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.36, 0.022, 8, 56)),
    brassOrbMat
  );
  altarSanctuaryRing.rotation.x = Math.PI * 0.5;
  altarBrassRoot.add(altarSanctuaryRing);

  // 裂为两瓣的风蚀符文剑碑（自定义倒角风蚀轮廓石碑 + 青铜裂纹卡扣 + 发光剑槽）
  const steleHalfGeoL = createWindErodedMonolithGeo(THREE, tracker, 0.68, 2.75, 0.52, 419, -1);
  const steleHalfGeoR = createWindErodedMonolithGeo(THREE, tracker, 0.68, 2.75, 0.52, 523, 1);
  const steleL = new THREE.Mesh(steleHalfGeoL, whiteStoneMat);
  steleL.position.set(-0.46, 0.76, 0);
  steleL.rotation.z = 0.075;
  steleL.castShadow = true;
  const steleR = new THREE.Mesh(steleHalfGeoR, whiteStoneMat);
  steleR.position.set(0.46, 0.76, 0);
  steleR.rotation.z = -0.075;
  steleR.castShadow = true;

  // 碑身古铜修补夹扣与发光风纹裂槽
  [1.45, 2.38].forEach((cy) => {
    [-0.56, 0.56].forEach((cx) => {
      const clamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.08, 0.60)), bronzeMat);
      clamp.position.set(cx, cy, 0);
      clamp.rotation.z = cx < 0 ? 0.075 : -0.075;
      swordSteleGroup.add(clamp);
    });
  });

  const swordSlotGlow = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.18, 2.42, 0.26)),
    cyanGoldRuneMat
  );
  swordSlotGlow.position.set(0, 1.98, 0.06);
  swordSteleGroup.add(steleL, steleR, swordSlotGlow);

  // 插于剑槽中的精雕青铜裂风残剑影（倒角菱形宽剑刃 + 血槽风纹 + 展翼黄铜护手 + 车床剑柄）
  const swordGroup = new THREE.Group();
  swordGroup.position.set(0, 2.05, 0.08);
  swordSteleGroup.add(swordGroup);

  const bladeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8f3f0,
    emissive: new THREE.Color(0x38f8e8),
    emissiveIntensity: 0.75,
    roughness: 0.20,
    metalness: 0.88,
  }));
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, -1.12);
  bladeShape.lineTo(0.095, -0.78);
  bladeShape.lineTo(0.082, 0.08);
  bladeShape.lineTo(0.058, 0.16); // 风战细微崩口
  bladeShape.lineTo(0.092, 0.26);
  bladeShape.lineTo(0.105, 0.92);
  bladeShape.lineTo(-0.105, 0.92);
  bladeShape.lineTo(-0.088, 0.12);
  bladeShape.lineTo(-0.095, -0.78);
  bladeShape.closePath();
  const bladeGeo = tracker.geo(new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.014,
    bevelSegments: 1,
  }));
  bladeGeo.translate(0, 0, -0.018);
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  const bladeFuller = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 1.48, 0.072)), cyanGoldRuneMat);
  bladeFuller.position.y = -0.04;
  const guardWingL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.11, 0.15)), brassOrbMat);
  guardWingL.position.set(-0.26, 0.96, 0);
  guardWingL.rotation.z = 0.28;
  const guardWingR = guardWingL.clone();
  guardWingR.position.x = 0.26;
  guardWingR.rotation.z = -0.28;
  const guardCenter = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.12, 1)), cyanGoldRuneMat);
  guardCenter.position.set(0, 0.94, 0);
  const hilt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.064, 0.58, 12)), darkBronzeMat);
  hilt.position.y = 1.26;
  const pommel = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.105, 1)), cyanGoldRuneMat);
  pommel.position.y = 1.60;
  swordGroup.add(blade, bladeFuller, guardWingL, guardWingR, guardCenter, hilt, pommel);

  // 装置 ② · 左侧「风蚀符文古铭巨石碑」 (x: -6.8, z: -2.85)
  const inscGroup = new THREE.Group();
  inscGroup.position.set(-6.8, 0, -2.85);
  inscGroup.rotation.y = 0.24;
  group.add(inscGroup);

  // 多阶风蚀碑座 + 两侧护碑矮翼
  const inscPlinth1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.26, 1.28)), weatheredStoneMat);
  inscPlinth1.position.y = 0.13;
  const inscPlinth2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.98, 0.24, 1.02)), whiteStoneMat);
  inscPlinth2.position.y = 0.38;
  const inscBrassBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.05, 1.08)), brassOrbMat);
  inscBrassBase.position.y = 0.51;

  // 风蚀斜顶雕刻石碑本体（替代原直棱方盒）
  const inscBodyGeo = createWindErodedMonolithGeo(THREE, tracker, 1.76, 3.45, 0.52, 911, 1);
  const inscBody = new THREE.Mesh(inscBodyGeo, whiteStoneMat);
  inscBody.position.y = 0.48;
  inscBody.castShadow = true;

  // 两侧风蚀斜肩护墩与青铜加固扣
  [-0.96, 0.96].forEach((sx) => {
    const cheek = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 1.45, 0.64)), weatheredStoneMat);
    cheek.position.set(sx, 1.15, -0.02);
    cheek.rotation.z = -Math.sign(sx) * 0.12;
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.08, 0.62)), bronzeMat);
    strap.position.set(sx * 0.88, 2.55, 0);
    inscGroup.add(cheek, strap);
  });

  const inscFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: steleTex.map,
    normalMap: pbrStone?.normalMap || fbStoneNorm || null,
    normalScale: new THREE.Vector2(0.32, 0.32),
    emissiveMap: steleTex.emissiveMap,
    emissive: new THREE.Color(0x44fff2),
    emissiveIntensity: 0.35,
    roughness: 0.54,
  }));
  const inscFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.48, 2.86)), inscFaceMat);
  inscFace.position.set(0, 2.08, 0.32);
  inscGroup.add(inscPlinth1, inscPlinth2, inscBrassBase, inscBody, inscFace);

  // 三道对应三段铭文的浮空流光带（半径 1.38 严格宽于石碑四角最大包络 1.13，零穿角，未解读前透明隐去）
  const inscTierRings = [1.32, 2.16, 3.00].map((ry) => {
    const rm = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x72e6ff,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.38, 0.020, 8, 48)), rm);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    inscGroup.add(ring);
    return { ring, mat: rm };
  });

  // 碑顶悬浮的「风神残章六棱晶簇」：随三段铭文解读进度逐级拔升加速并爆发明亮青金光晕
  const inscPrismMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdfffff,
    emissive: new THREE.Color(0x52e2ff),
    emissiveIntensity: 0.58,
    roughness: 0.16,
    metalness: 0.24,
  }));
  const inscPrism = new THREE.Group();
  inscPrism.position.y = 4.65;
  const ipTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0, 0.18, 0.30, 6)), inscPrismMat);
  ipTop.position.y = 0.21;
  const ipMid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 6)), inscPrismMat);
  const ipBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.0, 0.30, 6)), inscPrismMat);
  ipBot.position.y = -0.21;
  const ipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.016, 6, 20)), brassOrbMat);
  ipRing.rotation.x = Math.PI * 0.5;
  inscPrism.add(ipTop, ipMid, ipBot, ipRing);
  inscGroup.add(inscPrism);

  const inscHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x4ef6ea,
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const inscHalo = new THREE.Sprite(inscHaloMat);
  inscHalo.position.y = 4.65;
  inscHalo.scale.set(1.6, 1.6, 1);
  inscGroup.add(inscHalo);

  // 附加 4 座环绕后坛内圈的「风蚀守望符文石碑」（严格在 z = -5.6..-7.8，零侵入步行区与视线！）
  const sentinelSteleSpecs = [
    { x: -5.4, z: -6.4, ry: 0.42, h: 2.65, seed: 1201, slant: 1 },
    { x: -2.8, z: -7.6, ry: 0.18, h: 2.95, seed: 1303, slant: -1 },
    { x: 2.8,  z: -7.6, ry: -0.18, h: 2.95, seed: 1409, slant: 1 },
    { x: 5.4,  z: -6.4, ry: -0.42, h: 2.65, seed: 1511, slant: -1 },
  ];
  sentinelSteleSpecs.forEach((ss, si) => {
    const sg = new THREE.Group();
    sg.position.set(ss.x, 0, ss.z);
    sg.rotation.y = ss.ry;
    const sBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.28, 0.68)), weatheredStoneMat);
    sBase.position.y = 0.14;
    const sBody = new THREE.Mesh(
      createWindErodedMonolithGeo(THREE, tracker, 0.92, ss.h, 0.34, ss.seed, ss.slant),
      si % 2 === 0 ? whiteStoneMat : weatheredStoneMat
    );
    sBody.position.y = 0.26;
    sBody.castShadow = true;
    const sRuneBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, ss.h * 0.68, 0.39)), cyanGoldRuneMat);
    sRuneBar.position.set(0, 0.26 + ss.h * 0.46, 0);
    const sClamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.07, 0.42)), bronzeMat);
    sClamp.position.set(0, 0.26 + ss.h * 0.32, 0);
    sg.add(sBase, sBody, sRuneBar, sClamp);
    group.add(sg);
  });

  // 装置 ③ · 中右区「古青铜星风浑天风仪」 (x: 5.4, z: -2.85)
  const astroGroup = new THREE.Group();
  astroGroup.position.set(5.4, 0, -2.85);
  astroGroup.rotation.y = -0.22;
  group.add(astroGroup);

  const astroPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.86, 1.04, 0.28, 12)), weatheredStoneMat);
  astroPlinth.position.y = 0.14;
  const astroPedGeo = createFlutedMarbleShaftGeo(THREE, tracker, {
    rTop: 0.56,
    rBot: 0.68,
    height: 0.88,
    flutes: 12,
    radialPerFlute: 3,
    heightSegs: 6,
    fluteDepth: 0.032,
    seed: 809,
  });
  const astroPed = new THREE.Mesh(astroPedGeo, whiteStoneMat);
  astroPed.position.y = 0.26;
  const astroCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.76, 0.68, 0.20, 16)), brassOrbMat);
  astroCollar.position.y = 1.18;
  const astroStand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.16, 1.32, 10)), darkBronzeMat);
  astroStand.position.y = 1.88;
  astroGroup.add(astroPlinth, astroPed, astroCollar, astroStand);

  const astroRingsCenter = new THREE.Group();
  astroRingsCenter.position.y = 2.65;
  astroGroup.add(astroRingsCenter);

  const astroRing1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.22, 0.06, 10, 44)), brassOrbMat);
  const astroRing2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.94, 0.052, 10, 38)), brassOrbMat);
  const astroRing3 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.66, 0.042, 10, 32)), cyanGoldRuneMat);
  // 外环精雕 12 枚黄铜星度刻齿
  const aTickGeo = tracker.geo(new THREE.BoxGeometry(0.045, 0.16, 0.07));
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    const tk = new THREE.Mesh(aTickGeo, k % 3 === 0 ? cyanGoldRuneMat : brassOrbMat);
    tk.position.set(Math.cos(a) * 1.28, Math.sin(a) * 1.28, 0);
    tk.rotation.z = a - Math.PI * 0.5;
    astroRing1.add(tk);
  }
  astroRingsCenter.add(astroRing1, astroRing2, astroRing3);

  // 中央苍穹尖羽风向指针
  const vaneGroup = new THREE.Group();
  const vaneShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 2.25, 8)), brassOrbMat);
  vaneShaft.rotation.z = Math.PI * 0.5;
  const vaneTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.45, 4)), cyanGoldRuneMat);
  vaneTip.rotation.z = -Math.PI * 0.5;
  vaneTip.position.x = 1.18;
  const vaneTail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.28, 0.04)), brassOrbMat);
  vaneTail.position.x = -1.04;
  vaneGroup.add(vaneShaft, vaneTip, vaneTail);
  astroRingsCenter.add(vaneGroup);

  // 可拨动的青铜锁位拨杆
  const leverPivot = new THREE.Group();
  leverPivot.position.set(0, 1.18, 0.64);
  const leverRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.04, 0.68, 8)), brassOrbMat);
  leverRod.position.y = 0.34;
  const leverKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.095, 10, 10)), cyanGoldRuneMat);
  leverKnob.position.y = 0.68;
  leverPivot.add(leverRod, leverKnob);
  astroGroup.add(leverPivot);

  // 装置 ④ · 右前悬崖「云海御风滑翔断台」+ 创意亮点 ② 双层风翼虚影与托举风环 (x: 9.8, z: 1.0)
  const glideDeckGroup = new THREE.Group();
  glideDeckGroup.position.set(9.8, 0, 1.0);
  group.add(glideDeckGroup);

  // 向外探出云海的羽翼尖角古石台（顶面平齐 y = 0，低矮石桩不遮挡镜头）
  const deckBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2, 0.36, 2.8)), whiteStoneMat);
  deckBody.position.set(0, -0.19, 0.35);
  deckBody.receiveShadow = true;
  const deckProw = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.1, 1.85, 0.36, 3)), whiteStoneMat);
  deckProw.rotation.y = Math.PI;
  deckProw.position.set(0, -0.19, 2.05);
  deckProw.scale.set(0.92, 1, 0.68);
  const deckUnder = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.75, 2.3, 6)), deepCliffMat);
  deckUnder.rotation.x = Math.PI;
  deckUnder.position.set(0, -1.48, 0.85);
  const deckStripeL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, 0.04, 2.2)), cyanGoldRuneMat);
  deckStripeL.position.set(-0.92, 0.01, 0.55);
  const deckStripeR = deckStripeL.clone();
  deckStripeR.position.x = 0.92;
  // 极低矮护角短柱（高 0.52m，绝不遮挡视角）
  [-1.35, 1.35].forEach((px) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.52, 0.28)), weatheredStoneMat);
    post.position.set(px, 0.24, 1.45);
    glideDeckGroup.add(post);
  });
  glideDeckGroup.add(deckBody, deckProw, deckUnder, deckStripeL, deckStripeR);

  // 滑翔双层青翠风翼虚影（左右各由主翼 + 内羽组成，激活后绚丽绽放舒展！）
  const windWingsGroup = new THREE.Group();
  windWingsGroup.position.set(0, 1.45, -0.15);
  glideDeckGroup.add(windWingsGroup);

  const wingOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: featherTex,
    color: 0x3ef8c8,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const wingInnerMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: featherTex,
    color: 0xdfffff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));

  const buildWingSide = (side) => {
    const pivot = new THREE.Group();
    const specs = [
      { w: 0.72, h: 2.85, rz: -side * 1.12, y: 0.62, x: side * 1.35, mat: wingOuterMat },
      { w: 0.62, h: 2.35, rz: -side * 1.34, y: 0.12, x: side * 1.18, mat: wingOuterMat },
      { w: 0.52, h: 1.85, rz: -side * 1.56, y: -0.34, x: side * 0.92, mat: wingInnerMat },
      { w: 0.48, h: 2.05, rz: -side * 0.96, y: 0.42, x: side * 0.98, mat: wingInnerMat },
    ];
    specs.forEach((sp) => {
      const f = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), sp.mat);
      f.position.set(sp.x, sp.y, -0.08);
      f.rotation.z = sp.rz;
      pivot.add(f);
    });
    windWingsGroup.add(pivot);
    return pivot;
  };
  const leftWingPivot = buildWingSide(-1);
  const rightWingPivot = buildWingSide(1);

  // 滑翔台 3 道上升托举风环
  const updraftRings = [0, 1, 2].map((idx) => {
    const rm = tracker.mat(new THREE.MeshBasicMaterial({
      color: idx === 1 ? 0xdfffff : 0x4ef8c8,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const ring = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.15, 1.48, 36)), rm);
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.set(0, 0.15 + idx * 0.85, 0.2);
    glideDeckGroup.add(ring);
    return { ring, mat: rm, phase: idx / 3 };
  });

  const glideLight = new THREE.PointLight(0x4ef8c8, 0.0, 14, 1.5);
  glideLight.position.set(9.8, 2.2, 1.2);
  group.add(glideLight);

  /* --------------------------------------------------------------------------
   * 九、漫天轻盈 3D 发光青白飞羽粒子（150 片精巧尺寸 0.14×0.34，严禁飞入近镜区 fz <= 2.8！）
   * -------------------------------------------------------------------------- */
  const featherCount = 150;
  const featherGeo = tracker.geo(new THREE.PlaneGeometry(0.14, 0.34));
  const featherMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: featherTex,
    color: 0xd8f8ff,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const featherInst = new THREE.InstancedMesh(featherGeo, featherMat, featherCount);
  const featherData = [];
  for (let i = 0; i < featherCount; i++) {
    featherData.push({
      angle: rng() * Math.PI * 2,
      radius: 4.2 + rng() * 14.0,
      y: -1.4 + rng() * 13.8,
      vy: 0.32 + rng() * 0.62,
      angSpd: 0.20 + rng() * 0.40,
      scale: 0.55 + rng() * 0.52,
      phase: rng() * Math.PI * 2,
    });
  }
  group.add(featherInst);

  // 滑翔台专属近景环绕光羽（48 片）
  const glideFeatherCount = 48;
  const glideFeatherMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: featherTex,
    color: 0x7efce0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const glideFeatherInst = new THREE.InstancedMesh(featherGeo, glideFeatherMat, glideFeatherCount);
  const glideFeatherData = [];
  for (let i = 0; i < glideFeatherCount; i++) {
    glideFeatherData.push({
      angle: rng() * Math.PI * 2,
      radius: 0.9 + rng() * 2.5,
      y: rng() * 4.2,
      vy: 1.1 + rng() * 1.4,
      angSpd: 1.6 + rng() * 1.8,
      scale: 0.65 + rng() * 0.7,
      phase: rng() * Math.PI * 2,
    });
  }
  glideDeckGroup.add(glideFeatherInst);

  /* --------------------------------------------------------------------------
   * 十、权威出口（buildPortalsFromMeta）与 4 个微交互（含地面微交互光环）
   * -------------------------------------------------------------------------- */
  const positionOverrides = {
    ice_canyon: { x: -15.4, z: 0.4, spawnX: -13.3, spawnZ: 0.5, radius: 2.25, color: 0x7dd3fc },
    requiem_basin: { x: 15.4, z: 0.4, spawnX: 13.3, spawnZ: 0.5, radius: 2.25, color: 0x38f8e8 },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    positionOverrides,
    SCENE_META.walkBounds
  );
  spawns.default = [0, 1.45];

  // 隐藏出口光环悬浮八面体，并为其登记近距渐显（远距完全隐去）
  const portalMarkerMeta = markers.map((m, idx) => {
    for (let ci = 1; ci < m.group.children.length; ci++) {
      m.group.children[ci].visible = false;
    }
    const ringMesh = m.group.children[0] || null;
    if (ringMesh) {
      ringMesh.visible = false;
      if (ringMesh.material && ringMesh.material.uniforms && ringMesh.material.uniforms.uOpacity) {
        ringMesh.material.uniforms.uOpacity.value = 0;
      }
    }
    const px = portals[idx] ? portals[idx].x : (m.group.position.x || 0);
    const pz = portals[idx] ? portals[idx].z : (m.group.position.z || 0);
    return { marker: m, ringMesh, x: px, z: pz, fadeStart: 6.0, fadeFull: 3.2 };
  });

  // 交互实时状态机
  let trialTimer = 0;       // > 0 时开启 12 秒风暴眼试剑狂暴异象
  let trialBlend = 0;       // 0..1 平滑过渡因子
  let glideTimer = 0;       // > 0 时开启 10 秒御风滑翔异象
  let glideBlend = 0;       // 0..1 平滑过渡因子
  let inscriptionStage = 0; // 0..3 三段铭文点亮进度
  let inscReadCursor = 0;   // 顺序轮播三段史诗铭文索引
  let astrolabeMode = 0;    // 0: 顺风恒流, 1: 逆风倒卷, 2: 狂飙涡旋

  const ASTROLABE_MODES = [
    { name: '顺风 · 苍穹恒流', dir: 1.0, speed: 1.0, leverTilt: -0.42 },
    { name: '逆风 · 回旋倒卷', dir: -1.0, speed: 1.42, leverTilt: 0.0 },
    { name: '狂飙 · 极速涡旋', dir: 1.0, speed: 2.45, leverTilt: 0.46 },
  ];
  let smoothFlowDir = 1.0;
  let smoothFlowSpeed = 1.0;
  let flowPhase = 0.0;

  const INSCRIPTION_CHAPTERS = [
    '【风神古铭·其一】「凡逆暴雪登临云海之巅者，须先闻风之哀歌，再辨雷之轨路。」——碑身第一道青金刻痕流光亮起！',
    '【风神古铭·其二】「风暴眼内并非死寂，乃万千疾风收束之剑鞘；唯有不惧失重者，方可借风折翼而行。」——第二道苍穹铭文苏醒！',
    '【风神古铭·其三】「赫兰极北之约犹在——若终章暗雪覆天，愿执霜雪之剑的旅人，携吾一缕青风赴安魂深渊。」——三段古铭全数共鸣！',
  ];

  // 地面微交互光环构建助手（永久隐藏悬浮八面体，远距 opacity = 0，近距柔和显现）
  const interactMarkers = [];
  const addInteractMarker = (x, z, color) => {
    const m = H.createFloorMarker(tracker, { color, radius: 0.65, isPortal: false });
    m.group.position.set(x, 0, z);
    for (let ci = 1; ci < m.group.children.length; ci++) {
      m.group.children[ci].visible = false;
    }
    const ringMesh = m.group.children[0] || null;
    if (ringMesh) {
      ringMesh.visible = false;
      if (ringMesh.material && ringMesh.material.uniforms && ringMesh.material.uniforms.uOpacity) {
        ringMesh.material.uniforms.uOpacity.value = 0;
      }
    }
    group.add(m.group);
    interactMarkers.push({ marker: m, ringMesh, x, z, fadeStart: 2.55, fadeFull: 1.45 });
  };

  addInteractMarker(0.0, -1.4, 0x38f8e8);
  addInteractMarker(9.8, 1.0, 0x6ee7b7);
  addInteractMarker(-6.8, -1.3, 0x7dd3fc);
  addInteractMarker(5.4, -1.4, 0xf6d379);

  const interactables = [
    {
      id: 'awaken_wind_god_trial',
      label: '触碰风神试剑古碑·开启风暴眼雷环',
      prompt: '按 [E] 触碰风神试剑碑（风暴眼全开·试剑雷环）',
      x: 0.0,
      z: -1.4,
      radius: 2.35,
      onInteract(actCtx) {
        if (trialTimer > 0.5) {
          trialTimer = 0;
          actCtx.playSfx('wind');
          actCtx.playSfx('chime');
          actCtx.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.2, x: 0, y: 5.5, z: -2.8 });
          actCtx.notify('你轻按裂风残剑收束剑意，三道疾风石环渐归静谧，风暴眼重归凛冽澄明。', 4200);
        } else {
          trialTimer = 12.0;
          actCtx.playSfx('thunder');
          actCtx.playSfx('magic');
          actCtx.playSfx('wind');
          actCtx.triggerAtmospherePulse({ color: 0x38f8e8, intensity: 9.0, x: 0, y: 5.8, z: -2.8 });
          // 瞬间引爆全部 6 道青白雷弧共振狂劈
          for (let i = 0; i < lightningBolts.length; i++) {
            lightningBolts[i].life = 0.42 + (i % 3) * 0.14;
            lightningBolts[i].nextStrike = 0.45 + i * 0.16;
          }
          actCtx.notify(
            '剑意贯入风神古碑！三道巨型青金石环骤然超频逆转，通天风柱撕裂云海——「风暴眼已开，接下苍穹的一剑吧！」',
            5000
          );
        }
      },
    },
    {
      id: 'cloudsea_wind_glide',
      label: '踏上云海御风滑翔断台',
      prompt: '按 [E] 展开风翼·御风俯瞰万丈云海',
      x: 9.8,
      z: 1.0,
      radius: 2.25,
      onInteract(actCtx) {
        if (glideTimer > 0.5) {
          glideTimer = 0;
          actCtx.playSfx('chime');
          actCtx.notify('双层青翠风翼化作点点羽光消散，你安稳落回古石断台边缘。', 3600);
        } else {
          glideTimer = 10.0;
          actCtx.playSfx('wind');
          actCtx.playSfx('chime');
          actCtx.triggerAtmospherePulse({ color: 0x6ee7b7, intensity: 6.0, x: 9.8, y: 2.4, z: 1.0 });
          actCtx.notify(
            '上升气流托起衣袂，双层青翠风翼在崖畔舒展！万丈云海在脚下疾驰翻涌，仿佛正与风神并肩御风掠过苍穹。',
            4800
          );
        }
      },
    },
    {
      id: 'read_wind_inscription',
      label: '拂去冰尘·解读风神古老铭文',
      prompt: '按 [E] 解读风神试炼古老铭文',
      x: -6.8,
      z: -1.3,
      radius: 2.15,
      onInteract(actCtx) {
        const idx = inscReadCursor % 3;
        inscReadCursor += 1;
        inscriptionStage = Math.min(3, Math.max(inscriptionStage, idx + 1));
        actCtx.playSfx('chime');
        actCtx.playSfx('paper');
        actCtx.triggerAtmospherePulse({
          color: 0x4ef6ea,
          intensity: idx === 2 ? 6.8 : 4.8,
          x: -6.8,
          y: 2.8,
          z: -2.4,
        });
        actCtx.notify(INSCRIPTION_CHAPTERS[idx], 5200);
      },
    },
    {
      id: 'adjust_wind_astrolabe',
      label: '拨动古青铜风仪·逆转旋风流向',
      prompt: '按 [E] 拨动青铜风仪（逆转/加速旋风流向）',
      x: 5.4,
      z: -1.4,
      radius: 2.15,
      onInteract(actCtx) {
        astrolabeMode = (astrolabeMode + 1) % ASTROLABE_MODES.length;
        const cfg = ASTROLABE_MODES[astrolabeMode];
        actCtx.playSfx('bell');
        actCtx.playSfx('wind');
        actCtx.triggerAtmospherePulse({ color: 0xf6d379, intensity: 5.2, x: 5.4, y: 2.8, z: -2.4 });
        actCtx.notify(
          `青铜风仪三环咔哒锁位！【${cfg.name}】——整座风暴眼的云海漩涡、漫天飞羽与符文石环应声转向！`,
          4400
        );
      },
    },
  ];

  /* --------------------------------------------------------------------------
   * 十一、逐帧零 GC 分配动态驱动（update）与完整释放（dispose）
   * -------------------------------------------------------------------------- */
  const dummyObj = new THREE.Object3D();
  const tmpDeepCol = new THREE.Color();
  const tmpMidCol = new THREE.Color();
  const tmpCrestCol = new THREE.Color();
  const tmpBellyCol = new THREE.Color();
  // 提亮夜晚高山云海配色，与手绘全景 wind_god_altar_far.webp 银蓝云海无缝衔接（零漆黑空洞！）
  const cNightDeep = new THREE.Color(0x2c5694);
  const cNightMid = new THREE.Color(0x72b0e4);
  const cNightCrest = new THREE.Color(0xe8f6ff);
  const cDuskDeep = new THREE.Color(0x3f4378);
  const cDuskMid = new THREE.Color(0x9a7da8);
  const cDuskCrest = new THREE.Color(0xffe4be);
  const cDawnDeep = new THREE.Color(0x4578b4);
  const cDawnMid = new THREE.Color(0x90c4eb);
  const cDawnCrest = new THREE.Color(0xf4fbff);

  let ringOuterAngle = 0;
  let ringMidAngle = 0;
  let ringInnerAngle = 0;

  function update(dt, elapsed, env = {}) {
    const cdt = Math.min(Math.max(dt || 0, 0), 0.08);
    const sunF = env.sunFactor || 0;
    const duskF = env.duskFactor || 0;
    const nightF = env.nightFactor !== undefined ? env.nightFactor : 1;
    const windStr = env.windStrength !== undefined ? env.windStrength : 0.85;
    const envFlash = env.lightningFlash || 0;

    // 1. 试剑与滑翔状态机平滑过渡
    if (trialTimer > 0) trialTimer = Math.max(0, trialTimer - cdt);
    if (glideTimer > 0) glideTimer = Math.max(0, glideTimer - cdt);

    const kSmooth = 1 - Math.exp(-cdt * 3.8);
    trialBlend += ((trialTimer > 0 ? 1 : 0) - trialBlend) * kSmooth;
    glideBlend += ((glideTimer > 0 ? 1 : 0) - glideBlend) * kSmooth;

    // 2. 青铜风仪驱动全场气流方向与流速
    const modeCfg = ASTROLABE_MODES[astrolabeMode];
    const targetSpeed = modeCfg.speed * (1.0 + windStr * 0.35 + trialBlend * 1.45 + glideBlend * 0.9);
    smoothFlowDir += (modeCfg.dir - smoothFlowDir) * (1 - Math.exp(-cdt * 2.8));
    smoothFlowSpeed += (targetSpeed - smoothFlowSpeed) * (1 - Math.exp(-cdt * 2.8));
    flowPhase += cdt * smoothFlowSpeed * smoothFlowDir;

    // 3. 3D 立体青白闪电弧随机触发与试剑狂暴共振
    let localFlash = 0;
    for (let i = 0; i < lightningBolts.length; i++) {
      const b = lightningBolts[i];
      if (b.life > 0) {
        b.life = Math.max(0, b.life - cdt);
        const flicker = 0.55 + 0.45 * Math.sin(elapsed * 58.0 + i * 3.7);
        const inten = Math.min(1.0, (b.life / 0.28) * flicker);
        b.mat.uniforms.uIntensity.value = inten;
        b.mesh.visible = inten > 0.03;
        if (inten > localFlash) localFlash = inten;
      } else {
        b.mesh.visible = false;
        b.nextStrike -= cdt * (1.0 + windStr * 0.5 + trialBlend * 4.4);
        if (b.nextStrike <= 0 || (envFlash > 0.72 && i % 2 === 0)) {
          b.life = 0.24 + (i % 3) * 0.08 + trialBlend * 0.14;
          b.nextStrike = trialBlend > 0.35 ? (0.45 + (i % 4) * 0.22) : (4.2 + (i % 5) * 1.6);
        }
      }
    }
    const combinedFlash = Math.min(1.4, envFlash + localFlash * 0.85);
    boltFlashLight.intensity = combinedFlash * (7.5 + trialBlend * 5.0);

    // 4. 云海与雷云壁昼夜自适应调色 + Shader 更新
    tmpDeepCol.copy(cNightDeep).lerp(cDuskDeep, duskF).lerp(cDawnDeep, sunF);
    tmpMidCol.copy(cNightMid).lerp(cDuskMid, duskF).lerp(cDawnMid, sunF);
    tmpCrestCol.copy(cNightCrest).lerp(cDuskCrest, duskF).lerp(cDawnCrest, sunF);

    cloudSeaMat.uniforms.uTime.value = elapsed;
    cloudSeaMat.uniforms.uFlowPhase.value = flowPhase;
    cloudSeaMat.uniforms.uFlowDir.value = smoothFlowDir;
    cloudSeaMat.uniforms.uFlash.value = combinedFlash;
    cloudSeaMat.uniforms.uTrial.value = trialBlend;
    cloudSeaMat.uniforms.uGlide.value = glideBlend;
    cloudSeaMat.uniforms.uDeepCol.value.copy(tmpDeepCol);
    cloudSeaMat.uniforms.uMidCol.value.copy(tmpMidCol);
    cloudSeaMat.uniforms.uCrestCol.value.copy(tmpCrestCol);

    deepCloudMat.uniforms.uFlowPhase.value = flowPhase * 0.7;
    deepCloudMat.uniforms.uFlash.value = combinedFlash;
    deepCloudMat.uniforms.uColorA.value.copy(tmpDeepCol);
    deepCloudMat.uniforms.uColorB.value.copy(tmpMidCol);
    deepCloudMat.uniforms.uColorCrest.value.copy(tmpCrestCol);

    stormWallMat.uniforms.uTime.value = elapsed;
    stormWallMat.uniforms.uFlowPhase.value = flowPhase;
    stormWallMat.uniforms.uFlash.value = combinedFlash;
    stormWallMat.uniforms.uTrial.value = trialBlend;
    stormWallMat.uniforms.uBaseCol.value.copy(tmpDeepCol);
    stormWallMat.uniforms.uMidCol.value.copy(tmpMidCol);

    skyCrownMat.uniforms.uTime.value = elapsed;
    skyCrownMat.uniforms.uFlowPhase.value = flowPhase;
    skyCrownMat.uniforms.uFlowDir.value = smoothFlowDir;
    skyCrownMat.uniforms.uTrial.value = trialBlend;
    skyCrownMat.uniforms.uFlash.value = combinedFlash;

    // 4b. 柔和云团系统与远景云雾雪岭群峰联动昼夜调色与风流
    softCloudBanks.mat.uniforms.uTime.value = elapsed;
    softCloudBanks.mat.uniforms.uFlowPhase.value = flowPhase;
    softCloudBanks.mat.uniforms.uFlowDir.value = smoothFlowDir;
    softCloudBanks.mat.uniforms.uFlash.value = combinedFlash;
    softCloudBanks.mat.uniforms.uTrial.value = trialBlend;
    softCloudBanks.mat.uniforms.uTopCol.value.copy(tmpCrestCol);
    tmpBellyCol.copy(tmpMidCol).lerp(tmpCrestCol, 0.22);
    softCloudBanks.mat.uniforms.uBellyCol.value.copy(tmpBellyCol);

    atmosphericPeaks.mat.uniforms.uTime.value = elapsed;
    atmosphericPeaks.mat.uniforms.uFlash.value = combinedFlash;
    atmosphericPeaks.mat.uniforms.uTrial.value = trialBlend;
    atmosphericPeaks.mat.uniforms.uRockShadow.value.copy(tmpDeepCol);
    atmosphericPeaks.mat.uniforms.uRidgeLit.value.copy(tmpCrestCol);
    atmosphericPeaks.mat.uniforms.uMistCol.value.copy(tmpMidCol);

    // 5. 三道逆向旋动的精雕石砌星环 + 单道清雅黄铜天球细环 + 试剑超频收束共鸣
    const ringSpinBase = smoothFlowDir * (0.36 + smoothFlowSpeed * 0.24 + trialBlend * 2.4);
    ringOuterAngle += cdt * ringSpinBase * 0.68;
    ringMidAngle -= cdt * ringSpinBase * 1.12;
    ringInnerAngle += cdt * ringSpinBase * 1.65;

    outerRuneRing.spinGroup.rotation.z = ringOuterAngle;
    midRuneRing.spinGroup.rotation.z = ringMidAngle;
    innerRuneRing.spinGroup.rotation.z = ringInnerAngle;
    skyBrassOrbitA.spin.rotation.z = -ringOuterAngle * 0.56;

    // 低位单道祭坛水平圣环缓慢转动（绝不干扰西尔维娅头后与剑碑剪影）
    altarSanctuaryRing.rotation.z += cdt * (0.32 + trialBlend * 1.8) * smoothFlowDir;
    altarBrassRoot.position.y = 0.96 + Math.sin(elapsed * 1.35) * 0.04 + trialBlend * 0.16;
    brassOrbMat.emissiveIntensity = 0.24 + trialBlend * 0.62 + combinedFlash * 0.22;

    // 试剑开启时三环向中心收束对齐并微幅律动（基准高度 5.75 留足顶部清朗天空余白）
    const squeeze = 1.0 - trialBlend * 0.55;
    outerRuneRing.holder.rotation.x = outerRuneRing.baseTiltX * squeeze + Math.sin(elapsed * 1.4) * 0.05;
    midRuneRing.holder.rotation.x = midRuneRing.baseTiltX * squeeze + Math.cos(elapsed * 1.8) * 0.07;
    innerRuneRing.holder.rotation.x = innerRuneRing.baseTiltX * squeeze + Math.sin(elapsed * 2.4) * 0.09;
    runeRingsRoot.position.y = 5.75 + Math.sin(elapsed * 1.2) * 0.18 + trialBlend * 0.42;

    coreCrystal.rotation.y = elapsed * (0.85 + trialBlend * 3.8) * smoothFlowDir;
    coreCrystal.rotation.z = Math.sin(elapsed * 1.8) * 0.12;
    const coreScale = 1.0 + trialBlend * 0.32 + 0.05 * Math.sin(elapsed * 4.2);
    coreCrystal.scale.setScalar(coreScale);
    coreHaloMat.opacity = 0.30 + trialBlend * 0.40 + combinedFlash * 0.20;
    const haloSz = 3.6 + trialBlend * 2.8 + Math.sin(elapsed * 3.4) * 0.32;
    coreHalo.scale.set(haloSz, haloSz, 1);

    ringStoneMat.emissiveIntensity = 0.38 + 0.10 * Math.sin(elapsed * 2.2) + trialBlend * 1.35 + combinedFlash * 0.36;
    cyanGoldRuneMat.emissiveIntensity = 1.05 + 0.24 * Math.sin(elapsed * 3.0) + trialBlend * 1.35;
    ringsLight.intensity = 3.0 + trialBlend * 6.2 + combinedFlash * 2.0;

    // 6. 祭坛星盘自发光 + 近距渐显内圈细环 + 试剑冲击波 + 通天风柱 + 裂风残剑浮升震颤
    astrolabeFloorMat.emissiveIntensity = 0.42 + 0.14 * Math.sin(elapsed * 2.1) + trialBlend * 1.35 + combinedFlash * 0.32;

    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    let trialProx = 0;
    if (hasPlayer) {
      const distTrial = Math.hypot(env.playerX, env.playerZ - (-1.4));
      trialProx = THREE.MathUtils.clamp((2.55 - distTrial) / 1.15, 0, 1);
      trialProx = trialProx * trialProx * (3 - 2 * trialProx);
    }
    const haloVis = Math.max(trialProx * 0.42, trialBlend * 0.78);
    altarInnerHalo.visible = haloVis > 0.01;
    altarInnerHaloMat.opacity = haloVis * (0.88 + 0.12 * Math.sin(elapsed * 3.2));
    altarInnerHalo.rotation.z = flowPhase * 0.35;

    if (trialBlend > 0.02) {
      const swCyc = (elapsed * 0.95) % 1.0;
      const swScale = 1.2 + swCyc * 11.5;
      shockwaveRing.scale.set(swScale, swScale, 1);
      shockwaveMat.opacity = (1.0 - swCyc) * (1.0 - swCyc) * trialBlend * 0.88;
      shockwaveRing.visible = true;
    } else {
      shockwaveRing.visible = false;
    }

    outerShaft.setState(0x38f8e8, 0.03 + trialBlend * 0.44, elapsed * (1.0 + trialBlend * 2.4));
    innerShaft.setState(0xe6ffff, 0.02 + trialBlend * 0.52, elapsed * (1.4 + trialBlend * 3.0));
    vortexColumnMat.uniforms.uTime.value = elapsed;
    vortexColumnMat.uniforms.uFlowDir.value = smoothFlowDir;
    vortexColumnMat.uniforms.uPower.value = 0.06 + trialBlend * 0.88;

    swordGroup.position.y = 2.05 + trialBlend * 0.62 + Math.sin(elapsed * (2.6 + trialBlend * 12.0)) * (0.04 + trialBlend * 0.06);
    swordGroup.rotation.y = trialBlend * elapsed * 2.8;
    bladeMat.emissiveIntensity = 0.72 + trialBlend * 2.4 + combinedFlash * 0.6;

    // 7. 悬崖滑翔双层风翼虚影（贴合玩家朝向呼吸偏航）+ 托举风环 + 专属近景飞羽
    const wingAlpha = glideBlend * (0.78 + 0.18 * Math.sin(elapsed * 4.5));
    wingOuterMat.opacity = wingAlpha;
    wingInnerMat.opacity = glideBlend * 0.92;
    const wingSpan = 0.35 + glideBlend * 0.82;
    windWingsGroup.scale.set(wingSpan, wingSpan, 1);
    const pxOff = env.playerX !== undefined ? THREE.MathUtils.clamp((env.playerX - 9.8) * 0.18, -0.35, 0.35) : 0;
    windWingsGroup.position.x += (pxOff - windWingsGroup.position.x) * kSmooth;
    windWingsGroup.position.y = 1.45 + Math.sin(elapsed * 2.6) * 0.12 * glideBlend;
    const flap = Math.sin(elapsed * 3.4) * 0.14 * glideBlend;
    leftWingPivot.rotation.y = 0.22 + flap;
    rightWingPivot.rotation.y = -0.22 - flap;
    glideLight.intensity = glideBlend * 4.8;

    for (let i = 0; i < updraftRings.length; i++) {
      const ur = updraftRings[i];
      const cyc = (elapsed * (0.45 + glideBlend * 1.15) + ur.phase) % 1.0;
      ur.ring.position.y = 0.12 + cyc * (1.8 + glideBlend * 2.4);
      const sc = 0.68 + cyc * (0.55 + glideBlend * 0.75);
      ur.ring.scale.set(sc, sc, 1);
      ur.mat.opacity = Math.sin(cyc * Math.PI) * (0.14 + glideBlend * 0.74);
    }

    glideFeatherMat.opacity = glideBlend * 0.92;
    glideFeatherInst.visible = glideBlend > 0.02;
    if (glideFeatherInst.visible) {
      for (let i = 0; i < glideFeatherCount; i++) {
        const fd = glideFeatherData[i];
        fd.angle += cdt * fd.angSpd * smoothFlowDir;
        fd.y += cdt * fd.vy * (0.8 + glideBlend * 1.4);
        if (fd.y > 4.6) fd.y = 0.05;
        const r = fd.radius * (0.75 + (fd.y / 4.6) * 0.55);
        dummyObj.position.set(Math.cos(fd.angle) * r, fd.y, Math.sin(fd.angle) * r + 0.2);
        dummyObj.rotation.set(elapsed * 2.2 + fd.phase, fd.angle + Math.PI * 0.5, 0.45);
        dummyObj.scale.setScalar(fd.scale * (0.5 + glideBlend * 0.6));
        dummyObj.updateMatrix();
        glideFeatherInst.setMatrixAt(i, dummyObj.matrix);
      }
      glideFeatherInst.instanceMatrix.needsUpdate = true;
    }

    // 8. 左侧风神铭文碑三层点亮动画（未解读层完全透明）+ 碑顶六棱晶簇悬升
    const inscGlowBase = 0.28 + inscriptionStage * 0.58;
    inscFaceMat.emissiveIntensity = inscGlowBase + 0.14 * Math.sin(elapsed * 2.8);
    for (let i = 0; i < inscTierRings.length; i++) {
      const lit = i < inscriptionStage ? 1 : 0;
      const tr = inscTierRings[i];
      tr.mat.opacity += ((lit ? 0.56 + 0.14 * Math.sin(elapsed * 3.4 + i) : 0.0) - tr.mat.opacity) * kSmooth;
      tr.ring.visible = tr.mat.opacity > 0.008;
      tr.ring.rotation.z = elapsed * (0.8 + i * 0.35) * (i % 2 === 0 ? 1 : -1);
    }
    const prismBaseY = 4.55 + inscriptionStage * 0.24;
    inscPrism.position.y = prismBaseY + Math.sin(elapsed * (2.0 + inscriptionStage * 0.8)) * 0.12;
    inscPrism.rotation.y += cdt * (0.8 + inscriptionStage * 0.9) * smoothFlowDir;
    inscPrismMat.emissiveIntensity = 0.58 + inscriptionStage * 0.68 + 0.18 * Math.sin(elapsed * 3.6);
    inscHalo.position.y = inscPrism.position.y;
    const iHaloSz = 1.3 + inscriptionStage * 0.65;
    inscHalo.scale.set(iHaloSz, iHaloSz, 1);
    inscHaloMat.opacity = 0.20 + inscriptionStage * 0.20;

    // 9. 古青铜浑天风仪联动旋转与拨杆锁位
    astroRing1.rotation.y += cdt * 0.65 * smoothFlowDir * smoothFlowSpeed;
    astroRing1.rotation.x = 0.32 + Math.sin(elapsed * 0.9) * 0.12;
    astroRing2.rotation.x -= cdt * 0.92 * smoothFlowDir * smoothFlowSpeed;
    astroRing2.rotation.z = 0.28;
    astroRing3.rotation.y -= cdt * 1.45 * smoothFlowDir * smoothFlowSpeed;
    astroRing3.rotation.x += cdt * 0.85 * smoothFlowSpeed;
    const targetVaneRot = smoothFlowDir > 0 ? 0.0 : Math.PI;
    vaneGroup.rotation.y += (targetVaneRot - vaneGroup.rotation.y) * (1 - Math.exp(-cdt * 4.5));
    leverPivot.rotation.z += (modeCfg.leverTilt - leverPivot.rotation.z) * (1 - Math.exp(-cdt * 6.0));

    // 10. 残柱风绸带、悬浮断石、冷焰石钵更新
    ribbonMat.uniforms.uTime.value = elapsed;
    ribbonMat.uniforms.uFlowDir.value = smoothFlowDir;
    ribbonMat.uniforms.uWindPower.value = smoothFlowSpeed * (0.85 + trialBlend * 0.9);
    ribbonMat.uniforms.uTrial.value = trialBlend;

    for (let i = 0; i < floatingDebris.length; i++) {
      const fd = floatingDebris[i];
      fd.mesh.position.y = fd.baseY + Math.sin(elapsed * fd.spd + fd.phase) * fd.amp * (1.0 + trialBlend * 0.8);
      fd.mesh.rotation.y += cdt * fd.rotSpd * smoothFlowDir;
    }

    const nightBoost = 0.55 + nightF * 0.65 + duskF * 0.4 + trialBlend * 0.7;
    for (let i = 0; i < brazierFlames.length; i++) {
      const bf = brazierFlames[i];
      const flick = 0.88 + 0.22 * Math.sin(elapsed * 12.5 + bf.phase);
      bf.flame.scale.set(0.92 + 0.1 * flick, flick * (1.0 + trialBlend * 0.45), 0.92 + 0.1 * flick);
      bf.flame.rotation.z = -smoothFlowDir * (0.14 + smoothFlowSpeed * 0.08);
      bf.haloMat.opacity = Math.min(0.95, 0.52 * nightBoost * flick);
    }
    for (let i = 0; i < brazierLights.length; i++) {
      brazierLights[i].intensity = (2.2 + 0.35 * Math.sin(elapsed * 9.5 + i)) * nightBoost;
    }

    // 11. 漫天轻盈 150 片青白飞羽螺旋盘旋上升（严格限制 fz <= 2.8，近镜区与主角正前方平滑缩隐！）
    const fSpdMult = smoothFlowSpeed * (1.0 + trialBlend * 1.45 + glideBlend * 0.65);
    featherMat.opacity = Math.min(0.76, 0.50 + trialBlend * 0.18 + glideBlend * 0.12);
    for (let i = 0; i < featherCount; i++) {
      const fd = featherData[i];
      fd.angle += cdt * fd.angSpd * smoothFlowDir * fSpdMult;
      fd.y += cdt * fd.vy * (0.75 + fSpdMult * 0.55);
      if (fd.y > 13.0) fd.y = -1.6;
      const fx = Math.cos(fd.angle) * fd.radius;
      const rawZ = -5.8 + Math.sin(fd.angle) * fd.radius * 0.46;
      const fz = Math.min(2.8, rawZ);
      // 严禁飞入近镜区（fz > 2.0 渐隐）与主角站位中心区，杜绝贴脸巨型白米粒！
      const camZoneFade = THREE.MathUtils.clamp((2.8 - rawZ) / 1.4, 0, 1);
      const heroClear = (Math.abs(fx) < 2.2 && fz > -1.2 && fd.y < 3.6) ? 0.0 : 1.0;
      const sc = fd.scale * (1.0 + trialBlend * 0.25) * camZoneFade * heroClear;
      dummyObj.position.set(fx, fd.y, fz);
      dummyObj.rotation.set(
        Math.sin(elapsed * 1.8 + fd.phase) * 0.65,
        -fd.angle + Math.PI * 0.5,
        Math.cos(elapsed * 2.1 + fd.phase) * 0.55
      );
      dummyObj.scale.setScalar(sc);
      dummyObj.updateMatrix();
      featherInst.setMatrixAt(i, dummyObj.matrix);
    }
    featherInst.instanceMatrix.needsUpdate = true;

    // 12. 出口与微交互地面光环近距渐显（远距 opacity = 0，永久隐藏悬浮八面体）
    const applyProxMarker = (entry, phaseOff) => {
      entry.marker.update(elapsed + phaseOff);
      for (let ci = 1; ci < entry.marker.group.children.length; ci++) {
        entry.marker.group.children[ci].visible = false;
      }
      let prox = 0;
      if (hasPlayer) {
        const dist = Math.hypot(env.playerX - entry.x, env.playerZ - entry.z);
        prox = THREE.MathUtils.clamp((entry.fadeStart - dist) / Math.max(0.01, entry.fadeStart - entry.fadeFull), 0, 1);
        prox = prox * prox * (3 - 2 * prox);
      }
      if (entry.ringMesh) {
        entry.ringMesh.visible = prox > 0.01;
        if (entry.ringMesh.material && entry.ringMesh.material.uniforms && entry.ringMesh.material.uniforms.uOpacity) {
          entry.ringMesh.material.uniforms.uOpacity.value *= prox;
        }
      }
    };
    for (let i = 0; i < portalMarkerMeta.length; i++) applyProxMarker(portalMarkerMeta[i], 0);
    for (let i = 0; i < interactMarkers.length; i++) applyProxMarker(interactMarkers[i], i * 0.7);
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose,
  };
}
