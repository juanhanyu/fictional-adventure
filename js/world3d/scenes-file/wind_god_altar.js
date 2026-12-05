(function(global){
'use strict';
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

const SCENE_META = {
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

/** 2. 疾风符文石环雕纹条带纹理（1024x128） */
function createRuneRingStripTextures(THREE, tracker) {
  const w = 1024;
  const h = 128;
  const diffC = makeCanvas(w, h);
  const dctx = diffC.getContext('2d');
  const emC = makeCanvas(w, h);
  const ectx = emC.getContext('2d');

  const g = dctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#c7d4e6');
  g.addColorStop(0.5, '#e8eff8');
  g.addColorStop(1, '#9fb1c8');
  dctx.fillStyle = g;
  dctx.fillRect(0, 0, w, h);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  const drawBand = (ctx2d, colA, colB, glow) => {
    ctx2d.save();
    if (glow) {
      ctx2d.shadowColor = '#38f8e8';
      ctx2d.shadowBlur = 10;
    }
    ctx2d.fillStyle = colB;
    ctx2d.fillRect(0, 12, w, 6);
    ctx2d.fillRect(0, h - 18, w, 6);
    ctx2d.strokeStyle = colA;
    ctx2d.lineWidth = 4;
    for (let x = 24; x < w; x += 64) {
      ctx2d.beginPath();
      ctx2d.moveTo(x - 16, h * 0.5);
      ctx2d.lineTo(x, 28);
      ctx2d.lineTo(x + 16, h * 0.5);
      ctx2d.lineTo(x, h - 28);
      ctx2d.closePath();
      ctx2d.stroke();
      ctx2d.beginPath();
      ctx2d.moveTo(x + 24, 38);
      ctx2d.lineTo(x + 40, h * 0.5);
      ctx2d.lineTo(x + 24, h - 38);
      ctx2d.stroke();
    }
    ctx2d.restore();
  };

  drawBand(dctx, '#3a8fa2', '#c8a95f', false);
  drawBand(ectx, '#44fff0', '#f0cf78', true);

  const map = tracker.tex(new THREE.CanvasTexture(diffC));
  const emissiveMap = tracker.tex(new THREE.CanvasTexture(emC));
  [map, emissiveMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(4, 1);
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
  });
  return { map, emissiveMap };
}

/** 3. 左侧风神刻铭巨石碑纹理（含三段分层自发光刻痕，512x768） */
function createInscriptionSteleTextures(THREE, tracker) {
  const w = 512;
  const h = 768;
  const rng = createSeededRandom(31907);

  const diffC = makeCanvas(w, h);
  const dctx = diffC.getContext('2d');
  const emC = makeCanvas(w, h);
  const ectx = emC.getContext('2d');

  const g = dctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#cfd9e6');
  g.addColorStop(0.55, '#b6c4d6');
  g.addColorStop(1, '#8495ab');
  dctx.fillStyle = g;
  dctx.fillRect(0, 0, w, h);

  // 石材风蚀凹痕
  for (let i = 0; i < 650; i++) {
    dctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(30,44,64,0.08)';
    dctx.fillRect(rng() * w, rng() * h, 4 + rng() * 18, 2 + rng() * 5);
  }
  dctx.strokeStyle = '#60738b';
  dctx.lineWidth = 10;
  dctx.strokeRect(26, 26, w - 52, h - 52);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  const drawGlyphs = (ctx2d, col, glow) => {
    ctx2d.save();
    if (glow) {
      ctx2d.shadowColor = '#38f8e8';
      ctx2d.shadowBlur = 12;
    }
    ctx2d.strokeStyle = col;
    ctx2d.lineWidth = 4;

    // 碑顶展翼苍穹徽记
    ctx2d.beginPath();
    ctx2d.arc(w * 0.5, 118, 44, 0, Math.PI * 2);
    ctx2d.stroke();
    ctx2d.beginPath();
    ctx2d.moveTo(w * 0.5 - 120, 118);
    ctx2d.quadraticCurveTo(w * 0.5 - 60, 72, w * 0.5, 118);
    ctx2d.quadraticCurveTo(w * 0.5 + 60, 72, w * 0.5 + 120, 118);
    ctx2d.stroke();

    // 三段古神域铭文刻行
    const sections = [228, 408, 588];
    sections.forEach((sy, si) => {
      ctx2d.beginPath();
      ctx2d.moveTo(76, sy - 38);
      ctx2d.lineTo(w - 76, sy - 38);
      ctx2d.stroke();

      for (let row = 0; row < 3; row++) {
        const y = sy + row * 38;
        for (let colIdx = 0; colIdx < 7; colIdx++) {
          const x = 96 + colIdx * 54;
          const v = (si * 21 + row * 7 + colIdx) % 4;
          ctx2d.beginPath();
          if (v === 0) {
            ctx2d.moveTo(x - 10, y - 10);
            ctx2d.lineTo(x + 10, y);
            ctx2d.lineTo(x - 10, y + 10);
          } else if (v === 1) {
            ctx2d.moveTo(x, y - 12);
            ctx2d.lineTo(x, y + 12);
            ctx2d.moveTo(x - 10, y - 4);
            ctx2d.lineTo(x + 10, y - 4);
          } else if (v === 2) {
            ctx2d.arc(x, y, 8, 0, Math.PI * 2);
          } else {
            ctx2d.moveTo(x - 9, y + 9);
            ctx2d.lineTo(x, y - 11);
            ctx2d.lineTo(x + 9, y + 9);
          }
          ctx2d.stroke();
        }
      }
    });
    ctx2d.restore();
  };

  drawGlyphs(dctx, '#47687e', false);
  drawGlyphs(ectx, '#46fff2', true);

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

  // 四角科林斯/爱奥尼涡卷角饰（Volute Scrolls + 中心黄铜螺眼）
  const voluteGeo = tracker.geo(new THREE.TorusGeometry(0.14 * s, 0.046 * s, 8, 16));
  const voluteEyeGeo = tracker.geo(new THREE.CylinderGeometry(0.055 * s, 0.055 * s, 0.13 * s, 8));
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
    const vx = Math.cos(a) * 0.72 * s;
    const vz = Math.sin(a) * 0.72 * s;
    const vHolder = new THREE.Group();
    vHolder.position.set(vx, 0.68, vz);
    vHolder.rotation.y = -a;
    const scroll = new THREE.Mesh(voluteGeo, whiteMat);
    scroll.rotation.y = Math.PI * 0.5;
    const eye = new THREE.Mesh(voluteEyeGeo, brassMat);
    eye.rotation.z = Math.PI * 0.5;
    vHolder.add(scroll, eye);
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

/** 4. 弧形多阶雕花神殿额枋檐口（Architrave + 三联沟槽浮雕檐壁 Frieze + 齿饰挑檐 Dentil Cornice） */
function createCurvedArchitraveSpan(THREE, tracker, {
  radius = 8.65,
  centerZ = -4.2,
  angleStart,
  angleEnd,
  yBase = 9.05,
  segs = 8,
  brokenStart = false,
  brokenEnd = false,
  whiteMat,
  weatheredMat,
  brassMat,
  runeMat,
} = {}) {
  const g = new THREE.Group();
  const totalAng = angleEnd - angleStart;
  if (!Number.isFinite(totalAng) || Math.abs(totalAng) < 0.04) return g;

  const dAng = totalAng / segs;
  for (let i = 0; i < segs; i++) {
    const a0 = angleStart + dAng * i;
    const a1 = angleStart + dAng * (i + 1);
    const aMid = (a0 + a1) * 0.5;
    const chord = Math.max(0.25, 2.0 * radius * Math.sin(Math.abs(dAng) * 0.5));
    const isBrokenTip = (brokenStart && i === 0) || (brokenEnd && i === segs - 1);

    const segG = new THREE.Group();
    segG.position.set(Math.cos(aMid) * radius, yBase, centerZ + Math.sin(aMid) * radius);
    // 局部 +X 沿切线方向，局部 +Z 朝圆弧外侧（法向）
    segG.rotation.y = -aMid + Math.PI * 0.5;

    const len = isBrokenTip ? chord * 0.78 : chord * 1.03;
    const tipShift = isBrokenTip ? (brokenStart && i === 0 ? chord * 0.12 : -chord * 0.12) : 0;

    // 4a. 双阶踏步式额枋（Architrave Lower & Upper Fascia + 黄铜冠线 Taenia）
    const archLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.28, 1.06)), weatheredMat);
    archLow.position.set(tipShift, 0.14, 0);
    const archUp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.26, 1.18)), whiteMat);
    archUp.position.set(tipShift, 0.40, 0);
    const taenia = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.07, 1.28)), brassMat);
    taenia.position.set(tipShift, 0.56, 0);
    segG.add(archLow, archUp, taenia);

    // 4b. 雕花檐壁（Frieze：内凹石壁 + 立体三联沟槽 Triglyph + 青金风纹浮雕块 Metope）
    const friezeCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len * 0.99, 0.52, 0.96)), weatheredMat);
    friezeCore.position.set(tipShift, 0.85, 0);
    segG.add(friezeCore);

    if (!isBrokenTip) {
      // 内外双面立体三联沟槽（Triglyph）与青金菱形浮雕饰板（Metope）
      [-0.51, 0.51].forEach((fz) => {
        for (let r = -1; r <= 1; r++) {
          const rib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.46, 0.08)), whiteMat);
          rib.position.set(r * 0.11, 0.85, fz);
          segG.add(rib);
        }
        const metope = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.14, 0)), runeMat);
        metope.scale.set(1.1, 1.1, 0.35);
        metope.position.set(len * 0.34, 0.85, fz * 0.98);
        segG.add(metope);
      });
    }

    // 4c. 齿饰挑檐与飞翼顶冠（Dentil Row + Projecting Corona Cornice + Brass Lip）
    const dentilCount = Math.max(2, Math.floor(len / 0.28));
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.12, 0.14, 1.24));
    for (let d = 0; d < dentilCount; d++) {
      const dx = tipShift + ((d + 0.5) / dentilCount - 0.5) * len * 0.92;
      const dent = new THREE.Mesh(dentilGeo, whiteMat);
      dent.position.set(dx, 1.16, 0);
      segG.add(dent);
    }

    const corniceMain = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(isBrokenTip ? len * 0.84 : len * 1.03, 0.24, 1.56)),
      whiteMat
    );
    corniceMain.position.set(tipShift, 1.34, 0);
    const corniceCrown = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(isBrokenTip ? len * 0.72 : len * 1.02, 0.08, 1.66)),
      brassMat
    );
    corniceCrown.position.set(tipShift, 1.50, 0);
    segG.add(corniceMain, corniceCrown);

    // 断口端斜切风蚀碎岩装饰，呈现苍穹古迹折断沧桑感
    if (isBrokenTip) {
      const sideDir = brokenEnd && i === segs - 1 ? 1 : -1;
      const jagRock = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.36, 0)), weatheredMat);
      jagRock.scale.set(0.9, 1.45, 1.2);
      jagRock.position.set(tipShift + sideDir * len * 0.48, 0.72, 0);
      jagRock.rotation.set(0.3, 0.5, sideDir * -0.42);
      segG.add(jagRock);
    }

    g.add(segG);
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
      uTopCol: { value: new THREE.Color(0xcce8ff) },
      uBellyCol: { value: new THREE.Color(0x1f3c6e) },
      uRimCol: { value: new THREE.Color(0x4ef6ea) },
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
function buildScene(THREE, ctx) {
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
      uDeepCol: { value: new THREE.Color(0x0b1634) },
      uMidCol: { value: new THREE.Color(0x1f3b6e) },
      uCrestCol: { value: new THREE.Color(0x88d4f2) },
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
        float swirl = ang + (uFlowPhase * 0.24) + uFlowDir * (6.2 / (r + 5.5));
        vec2 q = vec2(cos(swirl), sin(swirl)) * (r * 0.085);
        float n1 = fbm(q * 1.45 + vec2(uFlowPhase * 0.16, -uFlowPhase * 0.11));
        float n2 = fbm(q * 2.8 - vec2(uFlowPhase * 0.28, uFlowPhase * 0.19) + n1 * 1.3);
        float billow = smoothstep(0.22, 0.82, n1 * 0.55 + n2 * 0.45 + vWave * 0.12);

        // 风暴眼核心环状空涡与亮边
        float eyeRing = exp(-pow((r - 16.5) * 0.11, 2.0)) * 0.55;
        vec3 col = mix(uDeepCol, uMidCol, billow);
        float crest = smoothstep(0.58, 0.94, billow + eyeRing * 0.35);
        col = mix(col, uCrestCol, crest * (0.62 + uGlide * 0.22));

        // 闪电与试剑青金受光边缘
        float electricEdge = smoothstep(0.66, 0.92, n2) * (uFlash * 1.35 + uTrial * 0.52);
        col += vec3(0.45, 0.98, 0.96) * electricEdge;
        col += vec3(0.62, 0.82, 1.0) * uFlash * (0.28 + crest * 0.45);

        float edgeFade = 1.0 - smoothstep(46.0, 74.0, r);
        float alpha = clamp((0.78 + billow * 0.22) * edgeFade, 0.0, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const cloudSeaMain = new THREE.Mesh(cloudSeaGeo, cloudSeaMat);
  cloudSeaMain.position.set(0, -2.55, -8.0);
  group.add(cloudSeaMain);

  // 下层深渊暗海漩涡云层（y = -5.1，强化海拔五千米的立体悬浮深度）
  const deepCloudMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uFlowPhase: { value: 0 },
      uFlash: { value: 0 },
      uColorA: { value: new THREE.Color(0x060d20) },
      uColorB: { value: new THREE.Color(0x162b54) },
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
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float bands = 0.5 + 0.5 * sin(a * 5.0 + r * 14.0 - uFlowPhase * 1.1);
        vec3 col = mix(uColorA, uColorB, bands * 0.65) + vec3(0.24, 0.65, 0.82) * uFlash * 0.35;
        float alpha = (1.0 - smoothstep(0.55, 1.0, r)) * 0.88;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const deepCloudPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(180, 140)),
    deepCloudMat
  );
  deepCloudPlane.rotation.x = -Math.PI * 0.5;
  deepCloudPlane.position.set(0, -5.1, -10.0);
  group.add(deepCloudPlane);

  // 终章精修：柔和云海多层次云团 + 远景云雾雪岭群峰（零硬边多面体球！）
  const atmosphericPeaks = createSoftAtmosphericPeaks(THREE, tracker);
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
    color: 0x4c6282,
    emissive: new THREE.Color(0x173152),
    emissiveIntensity: 0.38,
    roughness: 0.88,
    metalness: 0.05,
    flatShading: true,
  }));
  const distantRuneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbefcf5,
    emissive: new THREE.Color(0x2ee6d8),
    emissiveIntensity: 0.95,
    roughness: 0.28,
    metalness: 0.2,
  }));

  // 共享远景遗迹构件（远景柱身同步升级为凹槽自然斜断大理石断柱）
  const distRockDodecGeo = tracker.geo(new THREE.DodecahedronGeometry(1.0, 0));
  const distRockIcoGeo = tracker.geo(new THREE.IcosahedronGeometry(1.0, 0));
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
  const distGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.32, 0));

  // 5 组漂浮于云海中的风化古神殿断裂凹槽石柱残岛（左右对称呼应 + 深景苍穹残门）
  const ruinedIslandSpecs = [
    { x: -24.8, y: 0.6, z: -22.2, scale: 1.08, tiltZ: 0.09, tiltX: -0.05, cols: 2, hasLintel: true, hA: 6.4, hB: 4.1 },
    { x: -16.4, y: 3.1, z: -29.2, scale: 1.24, tiltZ: -0.06, tiltX: 0.04, cols: 2, hasLintel: true, hA: 7.2, hB: 5.2 },
    { x: 24.4, y: 0.8, z: -21.6, scale: 1.06, tiltZ: -0.08, tiltX: -0.04, cols: 2, hasLintel: true, hA: 6.1, hB: 3.9 },
    { x: 17.2, y: 3.0, z: -28.6, scale: 1.22, tiltZ: 0.07, tiltX: 0.05, cols: 2, hasLintel: true, hA: 7.0, hB: 4.8 },
    { x: -1.2, y: 4.6, z: -33.2, scale: 1.32, tiltZ: 0.03, tiltX: -0.03, cols: 2, hasLintel: false, hA: 6.6, hB: 5.5 },
  ];

  ruinedIslandSpecs.forEach((spec, idx) => {
    const island = new THREE.Group();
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
      uBaseCol: { value: new THREE.Color(0x0b1734) },
      uMidCol: { value: new THREE.Color(0x1d3566) },
      uGlowCol: { value: new THREE.Color(0x4ef6ea) },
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

  // 内圈发光青金镶边细环 + 试剑冲击波扩张光环
  const altarInnerHaloMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x3ef8ea,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const altarInnerHalo = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(4.2, 4.42, 64)),
    altarInnerHaloMat
  );
  altarInnerHalo.rotation.x = -Math.PI * 0.5;
  altarInnerHalo.position.set(0, 0.015, ALTAR_Z);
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

    // 出口跃台后侧两根矮残石标柱（位于 z < -1.1，绝不挡视线）
    const p1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.3, 2.2, 8)), whiteStoneMat);
    p1.position.set(dir * 16.2, 1.1, -1.15);
    const pCap = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), cyanGoldRuneMat);
    pCap.position.set(dir * 16.2, 2.55, -1.15);
    altarGroup.add(p1, pCap);
    floatingDebris.push({ mesh: pCap, baseY: 2.55, amp: 0.18, spd: 2.1, phase: dir * 1.4, rotSpd: 0.9 });

    // 桥畔悬浮碎石块
    for (let k = 0; k < 5; k++) {
      const rMesh = new THREE.Mesh(
        tracker.geo(new THREE.DodecahedronGeometry(0.32 + rng() * 0.34, 0)),
        weatheredStoneMat
      );
      const rx = dir * (11.6 + k * 1.35 + (rng() - 0.5) * 0.6);
      const ry = -0.8 + (rng() - 0.5) * 1.4;
      const rz = -1.8 - rng() * 2.2;
      rMesh.position.set(rx, ry, rz);
      rMesh.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      altarGroup.add(rMesh);
      floatingDebris.push({
        mesh: rMesh,
        baseY: ry,
        amp: 0.22 + rng() * 0.18,
        spd: 1.0 + rng() * 0.9,
        phase: rng() * Math.PI * 2,
        rotSpd: 0.25 + rng() * 0.35,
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
   * 四、8 根残破苍穹巨柱（严格分布在祭坛后半弧 z < -2.9）+ 浮空断柱 + 猎猎风绸带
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
      uColA: { value: new THREE.Color(0xcffafe) },
      uColB: { value: new THREE.Color(0x34d5d8) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlowDir;
      uniform float uWindPower;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float dist = uv.x; // 0 在绑扎端，1 在飘尾端
        float wave = sin(dist * 7.5 - uTime * (4.2 + uWindPower * 3.8)) * 0.42
                   + cos(dist * 13.0 - uTime * (6.8 + uWindPower * 4.5)) * 0.16;
        p.x *= uFlowDir;
        p.y += wave * dist * (0.6 + uWindPower * 0.45);
        p.z += cos(dist * 5.2 - uTime * 3.5) * 0.35 * dist;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColA;
      uniform vec3 uColB;
      uniform float uTrial;
      varying vec2 vUv;
      void main() {
        float border = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float edgeGlow = 1.0 - border;
        float tailFade = smoothstep(1.0, 0.72, vUv.x);
        float runeStripe = smoothstep(0.65, 0.95, sin(vUv.x * 36.0) * 0.5 + 0.5) * 0.35;
        vec3 col = mix(uColB, uColA, border) + vec3(0.4, 1.0, 0.96) * (edgeGlow * 0.55 + runeStripe + uTrial * 0.45);
        float alpha = (0.76 * tailFade) * (0.35 + 0.65 * border);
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

      // 断口缝隙中微光悬浮的青金风晶脉核
      const riftCrystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), cyanGoldRuneMat);
      riftCrystal.scale.set(0.75, 1.5, 0.75);
      riftCrystal.position.y = -0.52;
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

      // 断口周围 2 块风蚀碎石
      [0, 1].forEach((ci) => {
        const chunk = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.24 - ci * 0.06, 0)), weatheredStoneMat);
        const cy = floatBaseY - 0.55 + ci * 1.1;
        chunk.position.set((ci === 0 ? 0.68 : -0.58) * tiltDir, cy, 0.22 - ci * 0.35);
        pGroup.add(chunk);
        floatingDebris.push({
          mesh: chunk,
          baseY: cy,
          amp: 0.22,
          spd: 1.55 + ci * 0.35,
          phase: i * 2.0 + ci * 1.4,
          rotSpd: 0.42 * (ci === 0 ? 1 : -1),
        });
      });

      pillarTopPositions.push([px, floatBaseY + floatH, pz]);
    } else {
      // 3b. 完整高耸神殿科林斯-哥特雕花柱头（双层 16 瓣毛茛风翼叶饰 + 四角涡卷 + 多阶冠板）
      const cap = createCarvedTempleCapital(THREE, tracker, 0.46, whiteStoneMat, weatheredStoneMat, brassOrbMat, cyanGoldRuneMat);
      cap.group.position.y = colBase.topY + baseHeight;
      pGroup.add(cap.group);
      pillarTopPositions.push([px, colBase.topY + baseHeight + cap.height + 1.55, pz]);
    }

    // 柱顶迎风狂舞的破损青白风绸带
    const ribGeo = tracker.geo(new THREE.PlaneGeometry(3.6 + (i % 2) * 0.9, 0.48, 18, 2));
    ribGeo.translate(1.8 + (i % 2) * 0.45, 0, 0);
    const ribMesh = new THREE.Mesh(ribGeo, ribbonMat);
    ribMesh.position.set(0, colBase.topY + baseHeight - 0.35, 0.12);
    pGroup.add(ribMesh);
    ribbons.push(ribMesh);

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

  // 4 根完整主柱檐口顶端的希腊飞翼隅饰（Acroteria Palmette Finials）
  [0, 2, 5, 7].forEach((pi) => {
    const a = pillarAngles[pi];
    const acro = new THREE.Group();
    acro.position.set(Math.cos(a) * 8.65, ENTABLATURE_Y + 1.56, ALTAR_Z + Math.sin(a) * 8.65);
    acro.rotation.y = -a + Math.PI * 0.5;
    const baseBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.24, 0.68)), whiteStoneMat);
    baseBlock.position.y = 0.12;
    const spire = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.32, 0)), brassOrbMat);
    spire.scale.set(0.8, 1.85, 0.55);
    spire.position.y = 0.72;
    [-0.36, 0.36].forEach((wx) => {
      const wing = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.62, 4)), whiteStoneMat);
      wing.position.set(wx, 0.52, 0);
      wing.rotation.z = -Math.sign(wx) * 0.52;
      acro.add(wing);
    });
    acro.add(baseBlock, spire);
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
   * 五、震撼主视觉焦点：三道逆向狂转的青金色「疾风符文石环」（x:0, y:6.4, z:-4.2）
   * -------------------------------------------------------------------------- */
  const runeRingsRoot = new THREE.Group();
  runeRingsRoot.position.set(0, 6.4, -4.2);
  group.add(runeRingsRoot);

  const ringStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: ringStripTex.map,
    emissiveMap: ringStripTex.emissiveMap,
    emissive: new THREE.Color(0x40fff2),
    emissiveIntensity: 1.15,
    roughness: 0.42,
    metalness: 0.28,
  }));

  const buildRuneRing = (radius, tube, nodeCount, wingSpikes, tiltX, tiltZ) => {
    const holder = new THREE.Group();
    holder.rotation.set(tiltX, 0, tiltZ);
    const spinGroup = new THREE.Group();
    holder.add(spinGroup);

    // 主雕纹石环
    const mainTorus = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius, tube, 14, 72)),
      ringStoneMat
    );
    spinGroup.add(mainTorus);

    // 双侧青铜护箍细环
    [-tube * 0.82, tube * 0.82].forEach((tz) => {
      const trim = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(radius, tube * 0.24, 8, 56)),
        bronzeMat
      );
      trim.position.z = tz;
      spinGroup.add(trim);
    });

    // 发光符文晶石节点 + 浮空羽翼尖碑
    const nodeGeo = tracker.geo(new THREE.OctahedronGeometry(tube * 0.92, 0));
    const spikeGeo = tracker.geo(new THREE.ConeGeometry(tube * 0.72, tube * 4.4, 4));
    for (let i = 0; i < nodeCount; i++) {
      const a = (i / nodeCount) * Math.PI * 2;
      const nx = Math.cos(a) * radius;
      const ny = Math.sin(a) * radius;
      const gem = new THREE.Mesh(nodeGeo, cyanGoldRuneMat);
      gem.position.set(nx, ny, 0);
      gem.rotation.z = a;
      spinGroup.add(gem);

      if (wingSpikes && i % Math.max(1, Math.floor(nodeCount / wingSpikes)) === 0) {
        const spike = new THREE.Mesh(spikeGeo, whiteStoneMat);
        spike.position.set(Math.cos(a) * (radius + tube * 2.2), Math.sin(a) * (radius + tube * 2.2), 0);
        spike.rotation.z = a - Math.PI * 0.5;
        spinGroup.add(spike);
      }
    }

    runeRingsRoot.add(holder);
    return { holder, spinGroup, baseTiltX: tiltX, baseTiltZ: tiltZ };
  };

  const outerRuneRing = buildRuneRing(5.6, 0.24, 12, 4, 0.34, 0.16);
  const midRuneRing = buildRuneRing(4.1, 0.20, 8, 4, -0.46, -0.24);
  const innerRuneRing = buildRuneRing(2.6, 0.15, 6, 0, 0.22, -0.42);

  // 苍穹星轨外环：双道精雕悬浮黄铜天球星轨环（与三道石环交错旋动，带黄铜分度齿与四象指针）
  const buildBrassSkyOrbit = (r, tubeR, tickCount, tiltX, tiltZ) => {
    const holder = new THREE.Group();
    holder.rotation.set(tiltX, 0, tiltZ);
    const spin = new THREE.Group();
    holder.add(spin);
    const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r, tubeR, 10, 72)), brassOrbMat);
    const innerWire = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r - tubeR * 2.2, tubeR * 0.42, 8, 64)), brassOrbMat);
    spin.add(hoop, innerWire);

    const tickGeo = tracker.geo(new THREE.BoxGeometry(tubeR * 0.65, tubeR * 2.4, tubeR * 0.9));
    const ptrGeo = tracker.geo(new THREE.ConeGeometry(tubeR * 1.45, tubeR * 5.2, 4));
    for (let k = 0; k < tickCount; k++) {
      const a = (k / tickCount) * Math.PI * 2;
      const isCardinal = k % Math.max(1, Math.floor(tickCount / 4)) === 0;
      const piece = new THREE.Mesh(isCardinal ? ptrGeo : tickGeo, isCardinal ? cyanGoldRuneMat : brassOrbMat);
      const rr = isCardinal ? (r + tubeR * 2.4) : (r - tubeR * 1.1);
      piece.position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0);
      piece.rotation.z = a - Math.PI * 0.5;
      spin.add(piece);
    }
    runeRingsRoot.add(holder);
    return { holder, spin };
  };
  const skyBrassOrbitA = buildBrassSkyOrbit(6.25, 0.068, 24, 0.52, -0.22);
  const skyBrassOrbitB = buildBrassSkyOrbit(4.82, 0.056, 16, -0.36, 0.48);

  // 石环正中悬浮的「风暴眼苍穹核心棱晶」与光晕
  const coreCrystal = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.76, 0)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6ffff,
      emissive: new THREE.Color(0x38f8e8),
      emissiveIntensity: 2.2,
      roughness: 0.12,
      metalness: 0.3,
    }))
  );
  coreCrystal.scale.set(0.85, 1.55, 0.85);
  runeRingsRoot.add(coreCrystal);

  const coreHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x38f8e8,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const coreHalo = new THREE.Sprite(coreHaloMat);
  coreHalo.scale.set(5.2, 5.2, 1);
  runeRingsRoot.add(coreHalo);

  const ringsLight = new THREE.PointLight(0x38f8e8, 3.6, 26, 1.4);
  ringsLight.position.set(0, 6.4, -3.5);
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

  // 4 阶同心浮雕大理石祭台（每阶含浮雕竖肋、黄铜星轨镶圈与青金风槽）
  const daisTiers = [
    { rTop: 2.62, rBot: 2.86, h: 0.22, y: 0.11, mat: weatheredStoneMat, ribs: 16 },
    { rTop: 2.12, rBot: 2.30, h: 0.22, y: 0.33, mat: whiteStoneMat, ribs: 12 },
    { rTop: 1.64, rBot: 1.78, h: 0.20, y: 0.54, mat: weatheredStoneMat, ribs: 12 },
    { rTop: 1.18, rBot: 1.32, h: 0.18, y: 0.73, mat: whiteStoneMat, ribs: 8 },
  ];
  const daisRibGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.19, 0.16));
  daisTiers.forEach((dt, ti) => {
    const cyl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(dt.rTop, dt.rBot, dt.h, 32)), dt.mat);
    cyl.position.y = dt.y;
    cyl.receiveShadow = true;
    cyl.castShadow = true;
    swordSteleGroup.add(cyl);

    // 同心黄铜镶边与发光青金符文槽圈
    const ringTrim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(dt.rTop + 0.015, ti % 2 === 0 ? 0.028 : 0.022, 8, 48)),
      ti === 2 ? cyanGoldRuneMat : brassOrbMat
    );
    ringTrim.rotation.x = Math.PI * 0.5;
    ringTrim.position.y = dt.y + dt.h * 0.45;
    swordSteleGroup.add(ringTrim);

    // 阶壁立体雕刻浮雕棱柱
    for (let k = 0; k < dt.ribs; k++) {
      const a = (k / dt.ribs) * Math.PI * 2;
      const rr = (dt.rTop + dt.rBot) * 0.5;
      const rib = new THREE.Mesh(daisRibGeo, ti % 2 === 0 ? whiteStoneMat : weatheredStoneMat);
      rib.position.set(Math.cos(a) * rr, dt.y, Math.sin(a) * rr);
      rib.rotation.y = -a + Math.PI * 0.5;
      swordSteleGroup.add(rib);
    }
  });

  // 8 道向心雕刻石阶护肋（增强高祭台雕塑体量）
  const buttressGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.34, 0.78));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI * 0.125;
    const bt = new THREE.Mesh(buttressGeo, whiteStoneMat);
    bt.position.set(Math.cos(a) * 2.15, 0.24, Math.sin(a) * 2.15);
    bt.rotation.y = -a + Math.PI * 0.5;
    bt.rotation.x = 0.22;
    swordSteleGroup.add(bt);
  }

  // 祭坛中空环绕的 3 道精雕「悬浮黄铜星轨环」（带分度齿、黄道斜环与青金星枢）
  const altarBrassRoot = new THREE.Group();
  altarBrassRoot.position.set(0, 2.35, 0.02);
  swordSteleGroup.add(altarBrassRoot);

  const buildAltarBrassRing = (r, tubeR, ticks, tiltX, tiltZ) => {
    const holder = new THREE.Group();
    holder.rotation.set(tiltX, 0, tiltZ);
    const spin = new THREE.Group();
    holder.add(spin);
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r, tubeR, 10, 56)), brassOrbMat);
    const subWire = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r * 0.94, tubeR * 0.38, 6, 48)), brassOrbMat);
    spin.add(band, subWire);

    const tGeo = tracker.geo(new THREE.BoxGeometry(tubeR * 0.75, tubeR * 2.5, tubeR * 0.85));
    const nodeGeo = tracker.geo(new THREE.OctahedronGeometry(tubeR * 1.9, 0));
    for (let k = 0; k < ticks; k++) {
      const a = (k / ticks) * Math.PI * 2;
      const isNode = k % Math.max(1, Math.floor(ticks / 4)) === 0;
      const m = new THREE.Mesh(isNode ? nodeGeo : tGeo, isNode ? cyanGoldRuneMat : brassOrbMat);
      m.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
      m.rotation.z = a;
      spin.add(m);
    }
    altarBrassRoot.add(holder);
    return { holder, spin };
  };
  const altarBrassRing1 = buildAltarBrassRing(2.18, 0.048, 24, 1.18, 0.16);
  const altarBrassRing2 = buildAltarBrassRing(1.76, 0.040, 16, 0.72, -0.44);
  const altarBrassRing3 = buildAltarBrassRing(1.36, 0.032, 12, -0.58, 0.36);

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
  const guardCenter = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.14, 0)), cyanGoldRuneMat);
  guardCenter.position.set(0, 0.94, 0);
  const hilt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.064, 0.58, 8)), darkBronzeMat);
  hilt.position.y = 1.26;
  const pommel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.12, 0)), cyanGoldRuneMat);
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

  // 三道对应三段铭文的浮空流光带（解读一段亮起一道）
  const inscTierRings = [1.22, 2.04, 2.86].map((ry) => {
    const rm = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x4ef6ea,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.08, 0.032, 8, 32)), rm);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    inscGroup.add(ring);
    return { ring, mat: rm };
  });

  // 碑顶悬浮的「风神残章符文棱晶」：随三段铭文解读进度逐级拔升加速并爆发明亮青金光晕
  const inscPrismMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdfffff,
    emissive: new THREE.Color(0x38f8e8),
    emissiveIntensity: 0.65,
    roughness: 0.16,
    metalness: 0.28,
  }));
  const inscPrism = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.28, 0)), inscPrismMat);
  inscPrism.scale.set(0.8, 1.45, 0.8);
  inscPrism.position.y = 4.65;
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
   * 九、漫天 3D 发光青白飞羽粒子（260 片全局气旋 + 48 片滑翔台专属亮羽）
   * -------------------------------------------------------------------------- */
  const featherCount = 260;
  const featherGeo = tracker.geo(new THREE.PlaneGeometry(0.28, 0.62));
  const featherMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: featherTex,
    color: 0xc8fff9,
    transparent: true,
    opacity: 0.86,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const featherInst = new THREE.InstancedMesh(featherGeo, featherMat, featherCount);
  const featherData = [];
  for (let i = 0; i < featherCount; i++) {
    featherData.push({
      angle: rng() * Math.PI * 2,
      radius: 3.2 + rng() * 16.5,
      y: -1.8 + rng() * 14.5,
      vy: 0.35 + rng() * 0.72,
      angSpd: 0.22 + rng() * 0.45,
      scale: 0.55 + rng() * 0.95,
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

  // 地面微交互光环构建助手
  const interactMarkers = [];
  const addInteractMarker = (x, z, color) => {
    const m = H.createFloorMarker(tracker, { color, radius: 0.65, isPortal: false });
    m.group.position.set(x, 0, z);
    group.add(m.group);
    interactMarkers.push(m);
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
  const cNightDeep = new THREE.Color(0x09132e);
  const cNightMid = new THREE.Color(0x1b3768);
  const cNightCrest = new THREE.Color(0x88dcf5);
  const cDuskDeep = new THREE.Color(0x1e1838);
  const cDuskMid = new THREE.Color(0x6b3b5c);
  const cDuskCrest = new THREE.Color(0xffbe88);
  const cDawnDeep = new THREE.Color(0x284e82);
  const cDawnMid = new THREE.Color(0x67a0d6);
  const cDawnCrest = new THREE.Color(0xeef8ff);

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
    softCloudBanks.mat.uniforms.uBellyCol.value.copy(tmpMidCol);

    atmosphericPeaks.mat.uniforms.uTime.value = elapsed;
    atmosphericPeaks.mat.uniforms.uFlash.value = combinedFlash;
    atmosphericPeaks.mat.uniforms.uTrial.value = trialBlend;
    atmosphericPeaks.mat.uniforms.uRockShadow.value.copy(tmpDeepCol);
    atmosphericPeaks.mat.uniforms.uRidgeLit.value.copy(tmpCrestCol);
    atmosphericPeaks.mat.uniforms.uMistCol.value.copy(tmpMidCol);

    // 5. 三道逆向狂转的巨型「疾风符文石环」+ 双道苍穹黄铜星轨环 + 试剑超频收束共鸣
    const ringSpinBase = smoothFlowDir * (0.42 + smoothFlowSpeed * 0.28 + trialBlend * 2.6);
    ringOuterAngle += cdt * ringSpinBase * 0.72;
    ringMidAngle -= cdt * ringSpinBase * 1.18;
    ringInnerAngle += cdt * ringSpinBase * 1.85;

    outerRuneRing.spinGroup.rotation.z = ringOuterAngle;
    midRuneRing.spinGroup.rotation.z = ringMidAngle;
    innerRuneRing.spinGroup.rotation.z = ringInnerAngle;
    skyBrassOrbitA.spin.rotation.z = -ringOuterAngle * 0.62;
    skyBrassOrbitB.spin.rotation.z = ringMidAngle * 0.78;

    // 祭坛中层三道悬浮黄铜星轨环优雅进动（试剑时同步提速共鸣！）
    const altarBrassSpd = (0.45 + smoothFlowSpeed * 0.25 + trialBlend * 2.1) * smoothFlowDir;
    altarBrassRing1.spin.rotation.z += cdt * altarBrassSpd * 0.55;
    altarBrassRing2.spin.rotation.z -= cdt * altarBrassSpd * 0.88;
    altarBrassRing3.spin.rotation.z += cdt * altarBrassSpd * 1.32;
    altarBrassRoot.position.y = 2.35 + Math.sin(elapsed * 1.45) * 0.11 + trialBlend * 0.34;
    brassOrbMat.emissiveIntensity = 0.28 + trialBlend * 0.72 + combinedFlash * 0.25;

    // 试剑开启时三环向中心收束对齐并微幅律动
    const squeeze = 1.0 - trialBlend * 0.55;
    outerRuneRing.holder.rotation.x = outerRuneRing.baseTiltX * squeeze + Math.sin(elapsed * 1.4) * 0.06;
    midRuneRing.holder.rotation.x = midRuneRing.baseTiltX * squeeze + Math.cos(elapsed * 1.8) * 0.08;
    innerRuneRing.holder.rotation.x = innerRuneRing.baseTiltX * squeeze + Math.sin(elapsed * 2.4) * 0.1;
    runeRingsRoot.position.y = 6.4 + Math.sin(elapsed * 1.2) * 0.22 + trialBlend * 0.48;

    coreCrystal.rotation.y = elapsed * (1.2 + trialBlend * 4.5) * smoothFlowDir;
    coreCrystal.rotation.z = Math.sin(elapsed * 2.1) * 0.2;
    const coreScale = 1.0 + trialBlend * 0.42 + 0.08 * Math.sin(elapsed * 5.0);
    coreCrystal.scale.set(0.85 * coreScale, 1.55 * coreScale, 0.85 * coreScale);
    coreHaloMat.opacity = 0.55 + trialBlend * 0.42 + combinedFlash * 0.25;
    const haloSz = 5.2 + trialBlend * 4.0 + Math.sin(elapsed * 3.8) * 0.5;
    coreHalo.scale.set(haloSz, haloSz, 1);

    ringStoneMat.emissiveIntensity = 0.95 + 0.25 * Math.sin(elapsed * 2.4) + trialBlend * 1.85 + combinedFlash * 0.6;
    cyanGoldRuneMat.emissiveIntensity = 1.2 + 0.3 * Math.sin(elapsed * 3.0) + trialBlend * 1.5;
    ringsLight.intensity = 3.2 + trialBlend * 6.8 + combinedFlash * 2.2;

    // 6. 祭坛星盘自发光 + 试剑地面冲击波 + 通天青金体积风柱 + 裂风残剑浮升震颤
    astrolabeFloorMat.emissiveIntensity = 0.52 + 0.20 * Math.sin(elapsed * 2.1) + trialBlend * 1.45 + combinedFlash * 0.38;
    altarInnerHaloMat.opacity = 0.42 + 0.18 * Math.sin(elapsed * 3.2) + trialBlend * 0.45;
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

    // 8. 左侧风神铭文碑三层点亮动画 + 碑顶符文棱晶悬升
    const inscGlowBase = 0.35 + inscriptionStage * 0.62;
    inscFaceMat.emissiveIntensity = inscGlowBase + 0.18 * Math.sin(elapsed * 2.8);
    for (let i = 0; i < inscTierRings.length; i++) {
      const lit = i < inscriptionStage ? 1 : 0;
      const tr = inscTierRings[i];
      tr.mat.opacity += ((lit ? 0.62 + 0.18 * Math.sin(elapsed * 3.4 + i) : 0.05) - tr.mat.opacity) * kSmooth;
      tr.ring.rotation.z = elapsed * (0.8 + i * 0.35) * (i % 2 === 0 ? 1 : -1);
    }
    const prismBaseY = 4.55 + inscriptionStage * 0.24;
    inscPrism.position.y = prismBaseY + Math.sin(elapsed * (2.0 + inscriptionStage * 0.8)) * 0.12;
    inscPrism.rotation.y += cdt * (0.8 + inscriptionStage * 0.9) * smoothFlowDir;
    inscPrismMat.emissiveIntensity = 0.65 + inscriptionStage * 0.72 + 0.2 * Math.sin(elapsed * 3.6);
    inscHalo.position.y = inscPrism.position.y;
    const iHaloSz = 1.4 + inscriptionStage * 0.75;
    inscHalo.scale.set(iHaloSz, iHaloSz, 1);
    inscHaloMat.opacity = 0.22 + inscriptionStage * 0.22;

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

    // 11. 漫天 260 片 3D 发光青白飞羽螺旋盘旋上升
    const fSpdMult = smoothFlowSpeed * (1.0 + trialBlend * 1.45 + glideBlend * 0.65);
    featherMat.opacity = Math.min(0.98, 0.72 + trialBlend * 0.24 + glideBlend * 0.16);
    for (let i = 0; i < featherCount; i++) {
      const fd = featherData[i];
      fd.angle += cdt * fd.angSpd * smoothFlowDir * fSpdMult;
      fd.y += cdt * fd.vy * (0.75 + fSpdMult * 0.55);
      if (fd.y > 13.5) fd.y = -2.2;
      const fx = Math.cos(fd.angle) * fd.radius;
      const fz = -2.2 + Math.sin(fd.angle) * fd.radius * 0.72;
      dummyObj.position.set(fx, fd.y, fz);
      dummyObj.rotation.set(
        Math.sin(elapsed * 1.8 + fd.phase) * 0.65,
        -fd.angle + Math.PI * 0.5,
        Math.cos(elapsed * 2.1 + fd.phase) * 0.55
      );
      dummyObj.scale.setScalar(fd.scale * (1.0 + trialBlend * 0.35));
      dummyObj.updateMatrix();
      featherInst.setMatrixAt(i, dummyObj.matrix);
    }
    featherInst.instanceMatrix.needsUpdate = true;

    // 12. 出口与微交互地面光环旋转脉动
    for (let i = 0; i < markers.length; i++) markers[i].update(elapsed);
    for (let i = 0; i < interactMarkers.length; i++) interactMarkers[i].update(elapsed + i * 0.7);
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

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["wind_god_altar"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["wind_god_altar"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/wind_god_altar/far.js
 * 风暴眼 · 云巅风神古祭坛（wind_god_altar）— 远景增强层
 *
 * 规范与艺术定位：
 *   - 零 import 语句；统一通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - 挂载高清手绘全景远景 assets/world3d/backdrops/wind_god_altar_far.webp（同心弧幕精确对齐 lookY: 5.35 高空宏大视野）
 *   - 可逆掩隐与全景弧幕硬冲突的昏暗低模雷云筒壁（stormWall）与风暴眼中心占位远岛（dispose() 100% 复原）
 *   - 叠加 3 层明亮通透的翻涌万丈云海与高空卷云弧带（GLSL Shader 涡流涌动）、高空风暴眼冰青香槟金星环辉光、
 *     以及左右外翼远天浮空神殿遗迹剪影与星芒微粒，严守风暴眼核心视野完全通透
 *   - 坚持明亮通透日系奇幻色彩（通透冰青 #7dd3fc + 灿烂香槟金 #e8c776 + 云海银白暖霞），夜晚默认态亦澄明壮阔
 *   - 全部新建几何/材质/纹理交由 H.createTracker() 统一释放，绝不污染共享 worldTex 纹理
 */

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 构建与全景弧幕共享弧心（Z_center = zPos + radius）的同心圆柱弧面，
 * 确保任意相机横移与仰角下永不相互穿模。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 40, segsY = 4) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.48, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.20, Math.min(1.20, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 翻涌万丈云海 / 高空风暴卷云同心弧带（自定义 GLSL 气旋涌动 Shader）
 * 以纯程序化 fbm 涡流绘出云海银白暖霞与通透冰青气流，零 Canvas 依赖，Node/浏览器零报错。
 */
function createCloudSeaArcBand(THREE, tracker, {
  zPos,
  yPos,
  width,
  height,
  arcCenterZ,
  speed = 0.085,
  scaleX = 5.4,
  scaleY = 2.6,
  swirlAmp = 0.42,
  baseOpacity = 0.56,
  crestBias = 0.52,
  isUpperCirrus = false,
  parallax = 0.20,
}) {
  const geo = createConcentricArcGeo(THREE, tracker, width, height, arcCenterZ - zPos, 44, 6);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uFlowPhase: { value: 0 },
      uScale: { value: new THREE.Vector2(scaleX, scaleY) },
      uSwirlAmp: { value: swirlAmp },
      uCrestBias: { value: crestBias },
      uUpperMode: { value: isUpperCirrus ? 1.0 : 0.0 },
      uOpacity: { value: baseOpacity },
      uFlash: { value: 0 },
      uShadowCol: { value: new THREE.Color(0x3a649e) },
      uMidCol: { value: new THREE.Color(0x9bd6f8) },
      uCrestCol: { value: new THREE.Color(0xf6fbff) },
      uRimGoldCol: { value: new THREE.Color(0xf8e0a4) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlowPhase;
      uniform float uUpperMode;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float billow = sin(uv.x * 12.566 + uFlowPhase * 0.65) * 0.48
                     + cos(uv.x * 25.132 - uTime * 0.45) * 0.22;
        p.y += billow * (1.0 - abs(uv.x - 0.5) * 1.4) * (uUpperMode > 0.5 ? 0.35 : 0.65);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlowPhase;
      uniform vec2 uScale;
      uniform float uSwirlAmp;
      uniform float uCrestBias;
      uniform float uUpperMode;
      uniform float uOpacity;
      uniform float uFlash;
      uniform vec3 uShadowCol;
      uniform vec3 uMidCol;
      uniform vec3 uCrestCol;
      uniform vec3 uRimGoldCol;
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
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = rot * p * 2.03;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float centerX = uv.x - 0.5;
        // 向风暴眼外缘微微卷曲的气旋涌动
        float curl = sin(uv.x * 9.424 + uFlowPhase * 0.42) * uSwirlAmp;
        vec2 q = vec2(uv.x * uScale.x + uFlowPhase * 0.22, uv.y * uScale.y + curl * 0.25);

        float n1 = fbm(q);
        float n2 = fbm(q * 1.95 - vec2(uFlowPhase * 0.34, uTime * 0.06) + vec2(n1 * 1.15, -n1 * 0.65));
        float density = smoothstep(0.26, 0.84, n1 * 0.56 + n2 * 0.44);

        // 上缘云冠受光与香槟暖霞镶边
        float heightLit = clamp(uv.y * 0.82 + (n2 - 0.42) * 0.55, 0.0, 1.0);
        vec3 col = mix(uShadowCol, uMidCol, smoothstep(0.12, 0.72, heightLit));
        float crest = smoothstep(uCrestBias, 0.94, density * 0.62 + heightLit * 0.56);
        col = mix(col, uCrestCol, crest * 0.82);

        // 香槟金与冰青高空卷风边光
        float rimGlow = smoothstep(0.54, 0.92, n2) * smoothstep(0.32, 0.88, uv.y);
        col += uRimGoldCol * rimGlow * 0.36;
        col += vec3(0.55, 0.94, 1.0) * uFlash * (0.24 + crest * 0.45);

        // 高空卷云模式在中央留出清澈风暴眼天窗，绝不遮挡全景核心
        float eyeClear = uUpperMode > 0.5
          ? (0.34 + 0.66 * smoothstep(0.06, 0.34, abs(centerX)))
          : (0.76 + 0.24 * smoothstep(0.08, 0.38, abs(centerX)));

        float sideFade = smoothstep(0.0, 0.13, uv.x) * smoothstep(1.0, 0.87, uv.x);
        float vertFade = uUpperMode > 0.5
          ? smoothstep(0.0, 0.28, uv.y) * smoothstep(1.0, 0.72, uv.y)
          : smoothstep(0.0, 0.16, uv.y) * smoothstep(1.0, 0.58, uv.y);

        float alpha = clamp(density * sideFade * vertFade * eyeClear * uOpacity, 0.0, 0.84);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, yPos, zPos);
  return { mesh, mat, speed, baseOpacity, baseY: yPos, parallax, phase: 0 };
}

/**
 * 高空风暴眼星环辉光（Additive GLSL：外环冰青气旋 + 内环香槟金星轨，中心通透不遮背景）
 */
function createStormEyeStarHalo(THREE, tracker) {
  const geo = tracker.geo(new THREE.PlaneGeometry(52, 34, 1, 1));
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.58 },
      uFlash: { value: 0 },
      uCyanCol: { value: new THREE.Color(0x7dd3fc) },
      uGoldCol: { value: new THREE.Color(0xf4d58d) },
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
      uniform float uFlash;
      uniform vec3 uCyanCol;
      uniform vec3 uGoldCol;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float a = atan(p.y, p.x);

        // 主风暴眼发光气旋环（中心 r < 0.34 保持完全澄明）
        float outerRing = exp(-pow((r - 0.68) * 7.2, 2.0));
        float innerGoldRing = exp(-pow((r - 0.48) * 14.5, 2.0));
        float fineTrack = exp(-pow((r - 0.58) * 26.0, 2.0)) * (0.55 + 0.45 * sin(a * 16.0 - uTime * 1.4));

        // 螺旋疾风流光弧
        float spiral = 0.5 + 0.5 * sin(a * 5.0 + r * 11.0 - uTime * 0.95);
        float ribbon = smoothstep(0.38, 0.88, spiral) * outerRing;

        // 12 枚高空星环节点微芒
        float nodes = pow(max(0.0, cos(a * 6.0 - uTime * 0.25)), 16.0)
                    * exp(-pow((r - 0.58) * 16.0, 2.0));

        vec3 col = uCyanCol * (outerRing * 0.42 + ribbon * 0.72 + fineTrack * 0.38)
                 + uGoldCol * (innerGoldRing * 0.68 + nodes * 1.15);
        col += vec3(0.82, 0.96, 1.0) * uFlash * (outerRing + innerGoldRing) * 0.45;

        float edgeFade = 1.0 - smoothstep(0.76, 1.0, r);
        float alpha = clamp(
          (outerRing * 0.36 + ribbon * 0.42 + innerGoldRing * 0.52 + fineTrack * 0.24 + nodes * 0.55)
          * edgeFade * uIntensity,
          0.0,
          0.90
        );
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 15.8, -26.5);
  mesh.rotation.x = Math.PI * 0.36;
  return { mesh, mat };
}

/**
 * 远天浮空遗迹剪影（严格分布在左右远翼 |x| >= 22，绝不侵入中央风暴眼构图）
 * 使用低对比大气透视冰蓝/淡紫剪影与 InstancedMesh 合批渲染。
 */
function createFarFloatingRuinSilhouettes(THREE, tracker) {
  const g = new THREE.Group();

  const spireSpecs = [
    // 左远翼云海浮空古塔与断拱剪影
    { x: -39.5, y: 8.6, z: -34.2, sx: 1.85, sy: 6.4, sz: 1.5, rz: 0.08 },
    { x: -35.8, y: 10.2, z: -35.6, sx: 1.35, sy: 8.2, sz: 1.3, rz: -0.05 },
    { x: -31.2, y: 7.4, z: -33.0, sx: 1.60, sy: 5.2, sz: 1.4, rz: 0.11 },
    { x: -26.4, y: 12.6, z: -36.4, sx: 1.18, sy: 6.6, sz: 1.1, rz: -0.07 },
    // 右远翼云海浮空古塔与断拱剪影
    { x: 26.8, y: 12.4, z: -36.2, sx: 1.22, sy: 6.8, sz: 1.1, rz: 0.06 },
    { x: 31.6, y: 7.8, z: -33.2, sx: 1.55, sy: 5.4, sz: 1.4, rz: -0.09 },
    { x: 36.2, y: 10.5, z: -35.4, sx: 1.40, sy: 8.4, sz: 1.3, rz: 0.05 },
    { x: 40.0, y: 8.8, z: -34.0, sx: 1.80, sy: 6.2, sz: 1.5, rz: -0.08 },
  ];

  // 倒锥浮岩底座 + 哥特断塔剪影合批
  const rockGeo = tracker.geo(new THREE.ConeGeometry(1.0, 1.0, 6));
  rockGeo.rotateX(Math.PI);
  const spireGeo = tracker.geo(new THREE.CylinderGeometry(0.28, 0.56, 1.0, 6));
  spireGeo.translate(0, 0.5, 0);

  const silMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x6286ba,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    fog: false,
  }));

  const rockInst = new THREE.InstancedMesh(rockGeo, silMat, spireSpecs.length);
  const spireInst = new THREE.InstancedMesh(spireGeo, silMat, spireSpecs.length);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < spireSpecs.length; i++) {
    const s = spireSpecs[i];
    dummy.position.set(s.x, s.y - s.sy * 0.24, s.z);
    dummy.rotation.set(0, i * 0.7, s.rz);
    dummy.scale.set(s.sx * 1.35, s.sy * 0.52, s.sz * 1.2);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(s.x, s.y - 0.15, s.z);
    dummy.rotation.set(0, i * 0.5, s.rz);
    dummy.scale.set(s.sx * 0.75, s.sy, s.sz * 0.75);
    dummy.updateMatrix();
    spireInst.setMatrixAt(i, dummy.matrix);
  }
  rockInst.instanceMatrix.needsUpdate = true;
  spireInst.instanceMatrix.needsUpdate = true;
  g.add(rockInst, spireInst);

  return { group: g, material: silMat };
}

/**
 * 苍穹风暴眼远天星芒与浮空遗迹微光粒子（GLSL Points，冰青 + 香槟金闪烁）
 */
function createCelestialStormStars(THREE, tracker, rng) {
  const total = 156;
  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const cIce = new THREE.Color(0x9ee8ff);
  const cAqua = new THREE.Color(0x67f5e8);
  const cGold = new THREE.Color(0xf7dc92);
  const cPearl = new THREE.Color(0xf4faff);
  const tmp = new THREE.Color();

  for (let i = 0; i < total; i++) {
    if (i < 72) {
      // 环绕高空风暴眼星环的璀璨星点
      const ang = (i / 72) * Math.PI * 2 + (rng() - 0.5) * 0.18;
      const radX = 12.5 + rng() * 19.0;
      const radY = 5.5 + rng() * 9.5;
      positions[i * 3] = Math.cos(ang) * radX;
      positions[i * 3 + 1] = 15.2 + Math.sin(ang) * radY;
      positions[i * 3 + 2] = -28.0 - rng() * 9.0;
    } else {
      // 远天苍穹与左右浮空遗迹周边的星辉微芒
      const side = i % 2 === 0 ? -1 : 1;
      positions[i * 3] = side * (16.0 + rng() * 28.0);
      positions[i * 3 + 1] = 4.5 + rng() * 18.5;
      positions[i * 3 + 2] = -29.0 - rng() * 10.5;
    }

    const pick = rng();
    if (pick < 0.36) tmp.copy(cIce);
    else if (pick < 0.64) tmp.copy(cGold);
    else if (pick < 0.84) tmp.copy(cAqua);
    else tmp.copy(cPearl);

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;

    sizes[i] = 5.0 + rng() * 9.5;
    phases[i] = rng() * Math.PI * 2;
    speeds[i] = 0.9 + rng() * 2.2;
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.88 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aSpeed;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        vTwinkle = 0.56 + 0.30 * sin(uTime * aSpeed + aPhase) + 0.14 * cos(uTime * aSpeed * 0.53 + aPhase * 1.9);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = max(14.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (46.0 / dist) * (0.88 + 0.18 * vTwinkle), 2.0, 26.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        float core = exp(-d * d * 26.0);
        float halo = smoothstep(0.5, 0.04, d) * 0.40;
        float crossFlare = (exp(-abs(p.x) * 24.0) * exp(-abs(p.y) * 6.0) +
                            exp(-abs(p.y) * 24.0) * exp(-abs(p.x) * 6.0)) * 0.32;
        float alpha = clamp((core + halo + crossFlare) * vTwinkle * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.95), core * 0.55);
        gl_FragColor = vec4(col * (1.0 + core * 0.35), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 云巅风神古祭坛远景增强入口
 * @param {object} THREE
 * @param {object} ctx
 * @param {object} built
 */
function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'wind_god_altar_far_layer';

  const rng = makeSeededRng(20260904);

  /* ==========================================================================
   * 1. 可逆掩隐与全景弧幕硬冲突的昏暗低模雷云筒壁（stormWall）及中央占位远岛
   *    - stormWall 为 radius=39 暗蓝半圆柱（z=-41），会严密遮盖并压黑 wind_god_altar_far.webp
   *    - 中央极远端 (-1.2, 4.6, -33.2) 低模残岛恰挡风暴眼中心；隐藏后保留左右 4 座立体浮空断柱岛提供纵深视差
   *    - 绝不触碰中景、出口或交互，dispose() 100% 完整还原
   * ========================================================================== */
  const maskedFarObjs = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj) continue;

      const isDarkStormWall =
        obj.isMesh &&
        obj.geometry &&
        obj.geometry.type === 'CylinderGeometry' &&
        obj.geometry.parameters &&
        obj.geometry.parameters.radiusTop >= 35;

      const isCenterFarPlaceholderIsland =
        obj.isGroup &&
        obj.position &&
        obj.position.z <= -32 &&
        Math.abs(obj.position.x) <= 4.0;

      if (isDarkStormWall || isCenterFarPlaceholderIsland) {
        maskedFarObjs.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 2. GPT 高清手绘全景远景弧幕（wind_god_altar_far.webp）
   *    精准匹配 camera { height: 5.5, dist: 17.6, fov: 44, lookY: 5.35 } 与 far 广角仰视：
   *    z = -43.5, curveRadius = 64（共享同心弧心 ARC_CENTER_Z = +20.5）
   *    width = 128, height = 54, y = 7.2 → 下沿深入 y=-19.8 无穿帮，
   *    万丈云海地平线恰落于祭坛后缘 y≈1.5..3.5，风暴眼壮阔苍穹全景在 lookY=5.35 主视野中宏大铺陈！
   * ========================================================================== */
  const ARC_CENTER_Z = 20.5;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 7.2, -43.5);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/wind_god_altar_far.webp',
    fallbackType: 'storm',
    width: 128,
    height: 54,
    curveRadius: ARC_CENTER_Z - (-43.5),
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.84,
    parallax: 0.10,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 三层翻涌滚动的万丈云海与高空卷云同心弧带（GLSL Shader 涡流涌动）
   *    明亮通透银白/冰青/香槟暖霞配色，衔接脚下云海平面与全景地平线，绝不挡死风暴眼中心
   * ========================================================================== */
  const cloudBands = [
    createCloudSeaArcBand(THREE, tracker, {
      zPos: -38.8,
      yPos: -0.6,
      width: 118,
      height: 16.5,
      arcCenterZ: ARC_CENTER_Z,
      speed: 0.10,
      scaleX: 5.2,
      scaleY: 2.4,
      swirlAmp: 0.44,
      baseOpacity: 0.54,
      crestBias: 0.50,
      isUpperCirrus: false,
      parallax: 0.22,
    }),
    createCloudSeaArcBand(THREE, tracker, {
      zPos: -32.2,
      yPos: -2.1,
      width: 102,
      height: 11.8,
      arcCenterZ: ARC_CENTER_Z,
      speed: 0.155,
      scaleX: 6.4,
      scaleY: 2.8,
      swirlAmp: 0.52,
      baseOpacity: 0.44,
      crestBias: 0.54,
      isUpperCirrus: false,
      parallax: 0.15,
    }),
    createCloudSeaArcBand(THREE, tracker, {
      zPos: -36.8,
      yPos: 19.2,
      width: 114,
      height: 11.2,
      arcCenterZ: ARC_CENTER_Z,
      speed: 0.13,
      scaleX: 4.8,
      scaleY: 2.2,
      swirlAmp: 0.36,
      baseOpacity: 0.34,
      crestBias: 0.56,
      isUpperCirrus: true,
      parallax: 0.19,
    }),
  ];
  for (let i = 0; i < cloudBands.length; i++) {
    group.add(cloudBands[i].mesh);
  }

  /* ==========================================================================
   * 4. 高空风暴眼星环辉光 & 左右外翼远天浮空遗迹剪影 & 苍穹星芒粒子
   * ========================================================================== */
  const stormHalo = createStormEyeStarHalo(THREE, tracker);
  group.add(stormHalo.mesh);

  const farRuins = createFarFloatingRuinSilhouettes(THREE, tracker);
  group.add(farRuins.group);

  const stormStars = createCelestialStormStars(THREE, tracker, rng);
  group.add(stormStars.points);

  /* ==========================================================================
   * 5. 动态实时更新循环 update(dt, elapsed, env) — 热循环零 GC 分配
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -10.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 10.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 明亮通透日系奇幻调色板（确保默认夜晚/暴风下依然澄明绚丽，绝不灰暗发黑）
  const cDayBackdrop = new THREE.Color(0xfafdff);
  const cDuskBackdrop = new THREE.Color(0xfff0dc);
  const cNightBackdrop = new THREE.Color(0xa6cff8);
  const cFogDay = new THREE.Color(0xdff1ff);
  const cFogDusk = new THREE.Color(0xdfb8b4);
  const cFogNight = new THREE.Color(0x527ab5);
  const cFlash = new THREE.Color(0xe6f8ff);

  const cCloudShadDay = new THREE.Color(0x6398d4);
  const cCloudShadDusk = new THREE.Color(0x6a5c9a);
  const cCloudShadNight = new THREE.Color(0x2d538e);

  const cCloudMidDay = new THREE.Color(0xbce4fc);
  const cCloudMidDusk = new THREE.Color(0xd2bce8);
  const cCloudMidNight = new THREE.Color(0x6fb7e8);

  const cCloudCrestDay = new THREE.Color(0xf8fcff);
  const cCloudCrestDusk = new THREE.Color(0xfff1dc);
  const cCloudCrestNight = new THREE.Color(0xe4f5ff);

  const cCloudGoldDay = new THREE.Color(0xffe9b5);
  const cCloudGoldDusk = new THREE.Color(0xffcd8a);
  const cCloudGoldNight = new THREE.Color(0xf3d78e);

  const cRuinDay = new THREE.Color(0x7ca2d4);
  const cRuinDusk = new THREE.Color(0x746aa4);
  const cRuinNight = new THREE.Color(0x4b70a8);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();
  const tmpColC = new THREE.Color();
  const tmpColD = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor ?? 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0.25, e.windStrength ?? 0.78);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);

    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !safeDt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-safeDt * 5.0));
    }

    // 1. 全景弧幕视差与明亮通透昼夜融色（夜晚仍保持 0.76 高澄明度）
    backdropPivot.position.x = smoothCamX * 0.24;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.68);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.72);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.80);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.82);

      const hazeMix = Math.min(0.28, fog * 0.22 + rain * 0.06);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.36);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayLit = 0.86 + sun * 0.10;
      const duskLit = 0.84;
      const nightLit = 0.76;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.10);
      backdrop.material.emissiveIntensity = emit + lightning * 0.42;
    }

    // 2. 三层万丈云海与高空卷云弧带动态涌动
    tmpColA.copy(cCloudShadDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudShadDusk, dusk * 0.85);
    if (night > 0.01) tmpColA.lerp(cCloudShadNight, night * 0.85);

    tmpColB.copy(cCloudMidDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudMidDusk, dusk * 0.85);
    if (night > 0.01) tmpColB.lerp(cCloudMidNight, night * 0.85);

    tmpColC.copy(cCloudCrestDay);
    if (dusk > 0.01) tmpColC.lerp(cCloudCrestDusk, dusk * 0.82);
    if (night > 0.01) tmpColC.lerp(cCloudCrestNight, night * 0.78);

    tmpColD.copy(cCloudGoldDay);
    if (dusk > 0.01) tmpColD.lerp(cCloudGoldDusk, dusk * 0.85);
    if (night > 0.01) tmpColD.lerp(cCloudGoldNight, night * 0.82);

    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.phase += safeDt * cb.speed * (0.65 + wind * 1.15);
      const u = cb.mat.uniforms;
      u.uTime.value = elapsed;
      u.uFlowPhase.value = cb.phase;
      u.uFlash.value = lightning;
      u.uShadowCol.value.copy(tmpColA);
      u.uMidCol.value.copy(tmpColB);
      u.uCrestCol.value.copy(tmpColC);
      u.uRimGoldCol.value.copy(tmpColD);
      u.uOpacity.value = THREE.MathUtils.clamp(
        cb.baseOpacity * (0.90 + fog * 0.25 + rain * 0.12) + lightning * 0.14,
        0.18,
        0.74
      );
      cb.mesh.position.x = smoothCamX * cb.parallax;
      cb.mesh.position.y = cb.baseY + Math.sin(elapsed * 0.35 + i * 1.7) * 0.16;
    }

    // 3. 高空风暴眼星环辉光呼吸脉动
    stormHalo.mat.uniforms.uTime.value = elapsed;
    stormHalo.mat.uniforms.uFlash.value = lightning;
    stormHalo.mat.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.46 + dusk * 0.18 + night * 0.24 + lightning * 0.36) * (0.94 + 0.06 * Math.sin(elapsed * 1.4)),
      0.30,
      0.95
    );
    stormHalo.mesh.position.x = smoothCamX * 0.16;
    stormHalo.mesh.rotation.z = elapsed * 0.045;

    // 4. 远天浮空遗迹剪影轻缓浮沉 + 苍穹星芒闪烁
    tmpColA.copy(cRuinDay);
    if (dusk > 0.01) tmpColA.lerp(cRuinDusk, dusk * 0.82);
    if (night > 0.01) tmpColA.lerp(cRuinNight, night * 0.85);
    farRuins.material.color.copy(tmpColA);
    farRuins.material.opacity = THREE.MathUtils.clamp(0.38 - fog * 0.12 + night * 0.08, 0.18, 0.50);
    farRuins.group.position.x = smoothCamX * 0.18;
    farRuins.group.position.y = Math.sin(elapsed * 0.42) * 0.22;

    stormStars.material.uniforms.uTime.value = elapsed;
    stormStars.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.42 + dusk * 0.36 + night * 0.52 + lightning * 0.28) * (1.0 - fog * 0.28),
      0.28,
      1.25
    );
  }

  function dispose() {
    for (let i = 0; i < maskedFarObjs.length; i++) {
      try {
        maskedFarObjs[i].obj.visible = maskedFarObjs[i].prevVisible;
      } catch (_) {}
    }
    maskedFarObjs.length = 0;
    if (group.parent) {
      group.parent.remove(group);
    }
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
 * js/world3d/layers/wind_god_altar/near.js
 * 风暴眼 · 云巅风神古祭坛（wind_god_altar）— 前景框景与中景神殿精修层
 *
 * 严格遵循零 import、零新增 PointLight、纯 LF、绝不污染共享 worldTex 贴图、严防遮挡 4 机位铁律：
 *   1. 可逆替换粗糙占位（dispose() 100% 复原）：
 *      - 隐藏原景 6 座硬圆锥火焰火盆，原位精建雪瓷香槟金车床莲座灵火火盆 + GLSL 流动双色青金灵焰
 *      - 隐藏前缘 3 块粗方压边盒，原位精建风蚀斜角雕纹崖边护石
 *   2. R2 电影级前景框景（z >= 3.35 > walkBounds.maxZ + 0.75，严守左右外翼 |x| >= 7.4，零遮挡中央与 4 机位）：
 *      - 左右风蚀断折古神石拱翼（H.createExtrudedGothicArch + 浮岩托底 + 断口缺石块）
 *      - 6 道半透明冰青/银白/香槟金狂风流带（TubeGeometry + UV 疾驰流光 Shader 绕拱呼啸）
 *      - 极左右下角残柱断石自然吃足 HD-2D 移轴景深虚化
 *   3. R3 中景祭坛石阶、神柱与古石台立面解积木化：
 *      - 沿后弧 8 根神柱间增补 6 道风蚀斜角石拱与符文石肋（正中 3-4 跨完全留空，绝不遮挡风暴眼与巨环！）
 *      - PBR 古石雕浮雕线脚（worldTex.bumps.ashlar）包覆柱础、断桥跃台与祭坛外缘
 *      - 6 面迎风猎猎翻卷的冰青与香槟金神殿古绸幡（H.createDrapedFabricBanner）
 *   4. R4 祭坛石坪 3 处青金雨露石镜（H.createWetPuddleMirror）+ 全量接触阴影贴花（H.createContactShadowDecal）
 *   5. R7 螺旋升腾的冰青与香槟金体积魔力光尘（H.createSunbeamDustMotes）
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'wind_god_altar_near_layer';

  const walkBounds = (meta && meta.walkBounds) || { minX: -16.5, maxX: 16.5, minZ: -2.4, maxZ: 2.5 };
  const fgEdgeZ = walkBounds.maxZ + 0.85; // 3.35，严格位于 walkBounds 前缘之外
  const ALTAR_Z = -4.2;

  // 精确匹配祭坛圆盘 (y=0.004)、主走道 (y=-0.015) 与两侧断桥 (y=-0.01) 地表高度，杜绝悬浮与 Z-fighting
  function getSurfaceY(x, z) {
    const dx = x;
    const dz = z - ALTAR_Z;
    if (dx * dx + dz * dz <= 8.30 * 8.30) return 0.004;
    if (Math.abs(x) <= 10.4 && z >= -2.55 && z <= 2.65) return -0.015;
    return -0.010;
  }

  // 共享 PBR 凹凸/粗糙度贴图（严禁放进 tracker.tex()！）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 明亮通透雪瓷白石 / 风化圣石 / 香槟古铜 / 冰青符文材质
  const porcelainStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8f1fc,
    bumpMap: bumpAshlar,
    bumpScale: 0.024,
    roughnessMap: roughAshlar,
    roughness: 0.62,
    metalness: 0.07,
  }));

  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2d3e8,
    bumpMap: bumpAshlar,
    bumpScale: 0.030,
    roughnessMap: roughAshlar,
    roughness: 0.76,
    metalness: 0.06,
  }));

  const cliffRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7b93b5,
    bumpMap: bumpAshlar,
    bumpScale: 0.032,
    roughness: 0.84,
    metalness: 0.05,
    flatShading: true,
  }));

  const champagneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    bumpMap: bumpIron,
    bumpScale: 0.012,
    roughnessMap: roughIron,
    roughness: 0.28,
    metalness: 0.86,
  }));

  const bronzeFiligreeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6f6858,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.38,
    metalness: 0.82,
  }));

  const iceRuneGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8fcff,
    emissive: new THREE.Color(0x64eaf8),
    emissiveIntensity: 1.55,
    roughness: 0.16,
    metalness: 0.22,
  }));

  const goldRuneGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: new THREE.Color(0xf4cf76),
    emissiveIntensity: 1.35,
    roughness: 0.18,
    metalness: 0.30,
  }));

  // 动画与可逆掩隐容器
  const maskedNearObjs = [];
  const windFlowShaders = [];
  const spiritFlameMats = [];
  const spiritHaloEntries = [];
  const floatingShards = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];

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

  // 共享精细青金灵火火盆几何（LatheGeometry 车床雕花底座 + 莲瓣铜钵 + 镂空风笼）
  const brazierPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.40, 0.10),
    new THREE.Vector2(0.32, 0.18),
    new THREE.Vector2(0.21, 0.34),
    new THREE.Vector2(0.24, 0.56),
    new THREE.Vector2(0.19, 0.70),
    new THREE.Vector2(0.34, 0.80),
    new THREE.Vector2(0.002, 0.82),
  ], 14));

  const brazierBowlGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.78),
    new THREE.Vector2(0.24, 0.80),
    new THREE.Vector2(0.46, 0.96),
    new THREE.Vector2(0.50, 1.06),
    new THREE.Vector2(0.42, 1.08),
    new THREE.Vector2(0.32, 0.94),
    new THREE.Vector2(0.002, 0.90),
  ], 16));

  const brazierCollarGeo = tracker.geo(new THREE.TorusGeometry(0.465, 0.024, 8, 24));
  const brazierBaseRingGeo = tracker.geo(new THREE.TorusGeometry(0.35, 0.020, 8, 20));
  const brazierGuardCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.44, 1.04, 0),
    new THREE.Vector3(0.48, 1.30, 0),
    new THREE.Vector3(0.30, 1.54, 0),
    new THREE.Vector3(0.14, 1.62, 0),
  ]);
  const brazierGuardGeo = tracker.geo(new THREE.TubeGeometry(brazierGuardCurve, 12, 0.016, 6, false));

  // 双十字交错柔和曲面（用于 GLSL 流动双色青金灵焰，彻底淘汰硬圆锥！）
  const flamePlaneA = new THREE.PlaneGeometry(0.68, 1.02, 6, 12);
  flamePlaneA.translate(0, 0.46, 0);
  const flamePlaneB = flamePlaneA.clone();
  flamePlaneB.rotateY(Math.PI * 0.5);
  const pA = flamePlaneA.attributes.position.array;
  const pB = flamePlaneB.attributes.position.array;
  const uA = flamePlaneA.attributes.uv.array;
  const uB = flamePlaneB.attributes.uv.array;
  const iA = flamePlaneA.index.array;
  const iB = flamePlaneB.index.array;
  const mPos = new Float32Array(pA.length + pB.length);
  mPos.set(pA, 0);
  mPos.set(pB, pA.length);
  const mUv = new Float32Array(uA.length + uB.length);
  mUv.set(uA, 0);
  mUv.set(uB, uA.length);
  const vOff = flamePlaneA.attributes.position.count;
  const mIdx = new Uint16Array(iA.length + iB.length);
  mIdx.set(iA, 0);
  for (let k = 0; k < iB.length; k++) mIdx[iA.length + k] = iB[k] + vOff;
  flamePlaneA.dispose();
  flamePlaneB.dispose();

  const spiritFlameGeo = tracker.geo(new THREE.BufferGeometry());
  spiritFlameGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  spiritFlameGeo.setAttribute('uv', new THREE.BufferAttribute(mUv, 2));
  spiritFlameGeo.setIndex(new THREE.BufferAttribute(mIdx, 1));

  function createSpiritFlameMat(phase) {
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uPhase: { value: phase },
        uWind: { value: 0.7 },
        uBoost: { value: 1.0 },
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
          float sway = sin(uTime * 6.2 + h * 4.5 + uPhase) * 0.095 * h * h;
          float gust = (0.06 + uWind * 0.11) * h * h;
          p.x += sway + gust;
          p.z += cos(uTime * 5.1 + h * 3.8 + uPhase) * 0.065 * h * h;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        uniform float uBoost;
        varying vec2 vUv;
        void main() {
          vec2 uv = vUv;
          float cx = (uv.x - 0.5) * 2.0;
          float wNoise = sin(uv.y * 9.0 - uTime * 8.5 + uPhase) * 0.14
                       + cos(uv.y * 16.0 - uTime * 11.2 + uPhase * 1.7) * 0.07;
          float width = mix(0.72, 0.06, pow(uv.y, 0.82)) + wNoise * uv.y;
          float radial = 1.0 - smoothstep(width * 0.25, max(0.05, width), abs(cx));
          float vMask = smoothstep(0.0, 0.16, uv.y) * (1.0 - smoothstep(0.68, 1.0, uv.y));
          float core = smoothstep(0.55, 0.0, abs(cx) / max(0.08, width)) * (1.0 - uv.y * 0.65);

          vec3 outerCyan = vec3(0.32, 0.88, 0.99);
          vec3 midIce = vec3(0.72, 0.97, 1.0);
          vec3 innerGold = vec3(1.0, 0.95, 0.78);
          vec3 col = mix(outerCyan, midIce, smoothstep(0.2, 0.75, radial));
          col = mix(col, innerGold, core * 0.78);

          float alpha = clamp(radial * vMask * (0.85 + 0.15 * sin(uTime * 10.0 + uPhase)) * uBoost, 0.0, 0.96);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col * (1.15 + core * 0.5), alpha);
        }
      `,
    }));
    spiritFlameMats.push(mat);
    return mat;
  }

  brazierXs.forEach((bx, idx) => {
    const bz = -3.4 - Math.abs(bx) * 0.14;
    const bg = new THREE.Group();
    bg.position.set(bx, getSurfaceY(bx, bz), bz);

    const ped = new THREE.Mesh(brazierPedGeo, porcelainStoneMat);
    ped.castShadow = true;
    ped.receiveShadow = true;
    const bowl = new THREE.Mesh(brazierBowlGeo, bronzeFiligreeMat);
    bowl.castShadow = true;

    const collar = new THREE.Mesh(brazierCollarGeo, champagneGoldMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 1.04;
    const baseRing = new THREE.Mesh(brazierBaseRingGeo, champagneGoldMat);
    baseRing.rotation.x = Math.PI * 0.5;
    baseRing.position.y = 0.16;

    // 4 道雕花黄铜护风棱肋
    for (let k = 0; k < 4; k++) {
      const rib = new THREE.Mesh(brazierGuardGeo, champagneGoldMat);
      rib.rotation.y = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      bg.add(rib);
    }

    // 钵心青金风晶炭芯 + GLSL 双色流动灵火 + 柔光辉晕（零硬圆锥、零新增 PointLight）
    const ember = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 0)), iceRuneGlowMat);
    ember.scale.set(1.2, 0.65, 1.2);
    ember.position.y = 0.98;

    const flameMat = createSpiritFlameMat(idx * 1.37);
    const flame = new THREE.Mesh(spiritFlameGeo, flameMat);
    flame.position.y = 0.96;

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: idx % 2 === 0 ? 0x7dd3fc : 0xf5dc93,
      transparent: true,
      opacity: 0.54,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 1.38;
    halo.scale.set(2.35, 2.35, 1);
    spiritHaloEntries.push({ mat: haloMat, sprite: halo, phase: idx * 1.2 });

    bg.add(
      ped,
      bowl,
      collar,
      baseRing,
      ember,
      flame,
      halo,
      H.createContactShadowDecal(tracker, { w: 1.28, d: 1.28, opacity: 0.42, y: 0.010 })
    );
    group.add(bg);
  });

  // 替换前缘 3 块粗方压边盒为风蚀斜角雕纹崖边护石
  const cliffCurbGeo = tracker.geo(new THREE.CylinderGeometry(0.28, 0.34, 1.65, 6));
  cliffCurbGeo.rotateZ(Math.PI * 0.5);
  [-12.4, -7.8, 12.6].forEach((fx, idx) => {
    const cg = new THREE.Group();
    cg.position.set(fx, -0.01, 2.72);
    cg.rotation.y = (idx - 1) * 0.16;
    const stone = new THREE.Mesh(cliffCurbGeo, weatheredStoneMat);
    stone.scale.set(1.0, 0.52, 0.72);
    stone.position.y = 0.14;
    const trim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.04, 0.12)), champagneGoldMat);
    trim.position.set(0, 0.28, 0);
    cg.add(stone, trim, H.createContactShadowDecal(tracker, { w: 1.85, d: 0.66, opacity: 0.36, y: 0.012, shape: 'rect' }));
    group.add(cg);
  });

  /* ==========================================================================
   * 【一】R2：电影级前景框景 — 残破古神石拱与狂风流带（z >= 3.35，严守左右外翼）
   *       经 4 机位精确视锥验算：x = ±9.15, z = 5.15 仅在 hero/far 极左右边缘构图，
   *       central 70%（|x| < 7.4）、near、props 机位 100% 零遮挡！
   * ========================================================================== */
  const fractureRockGeo = tracker.geo(new THREE.DodecahedronGeometry(0.46, 0));
  const cliffPierGeo = tracker.geo(new THREE.ConeGeometry(1.65, 3.8, 7));
  cliffPierGeo.rotateX(Math.PI);

  function addForegroundBrokenArchWing(x, z, rotY, opts = {}) {
    const {
      width = 2.55,
      height = 7.45,
      frameWidth = 0.42,
      depth = 0.52,
      seed = 1,
    } = opts;
    const sideSign = x < 0 ? -1 : 1;

    const wing = new THREE.Group();
    wing.position.set(x, -0.35, z);
    wing.rotation.y = rotY;

    // 主体斜角残破古神石拱（H.createExtrudedGothicArch）
    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.56,
      color: 0xe6effa,
      accentColor: 0xe8c776,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    wing.add(arch);

    // 下方嶙峋浮岩托座（探入云海，绝不悬空截断）
    const spanW = width + frameWidth * 2 + 0.65;
    const slabBase = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 0.46, depth + 0.64)),
      weatheredStoneMat
    );
    slabBase.position.set(0, -0.18, 0);
    const slabCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.22, 0.14, depth + 0.80)),
      porcelainStoneMat
    );
    slabCap.position.set(0, 0.08, 0);
    const underRockA = new THREE.Mesh(cliffPierGeo, cliffRockMat);
    underRockA.position.set(-0.65, -2.05, 0);
    underRockA.scale.set(1.05, 1.0, 0.72);
    const underRockB = new THREE.Mesh(cliffPierGeo, cliffRockMat);
    underRockB.position.set(0.75, -2.25, 0.12);
    underRockB.scale.set(0.88, 1.12, 0.68);
    wing.add(slabBase, slabCap, underRockA, underRockB);

    // 拱肩风蚀断折碎石块与悬浮裂隙晶棱（凸显千年古神遗迹沧桑感）
    const notchSpecs = [
      { ox: -sideSign * (width * 0.46), oy: height * 0.84, oz: 0.12, sc: [0.95, 0.68, 0.85], r: [0.3, 0.6, 0.25] },
      { ox: sideSign * (width * 0.36), oy: height * 0.94, oz: -0.08, sc: [0.78, 0.58, 0.74], r: [-0.2, 1.1, -0.35] },
      { ox: 0.0, oy: height + 0.52, oz: 0.05, sc: [0.68, 0.52, 0.66], r: [0.25, 0.4, 0.15] },
    ];
    notchSpecs.forEach((ns, ni) => {
      const frag = new THREE.Mesh(fractureRockGeo, ni === 2 ? porcelainStoneMat : weatheredStoneMat);
      frag.position.set(ns.ox, ns.oy, ns.oz);
      frag.scale.set(ns.sc[0], ns.sc[1], ns.sc[2]);
      frag.rotation.set(ns.r[0], ns.r[1], ns.r[2]);
      wing.add(frag);
      if (ni === 2) {
        floatingShards.push({
          mesh: frag,
          baseY: ns.oy,
          amp: 0.20,
          spd: 1.3 + seed * 0.17,
          phase: seed * 1.4,
          rotSpd: 0.22 * sideSign,
        });
      }
    });

    // 内侧柱身冰青与香槟金发光风纹环箍（零 PointLight，纯自发光吃 Bloom）
    const innerX = -sideSign * (width * 0.5 + frameWidth * 0.5);
    [2.1, 3.6, 5.0].forEach((ry, ri) => {
      const band = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(frameWidth * 0.78, 0.032, 8, 20)),
        ri === 1 ? goldRuneGlowMat : iceRuneGlowMat
      );
      band.rotation.x = Math.PI * 0.5;
      band.position.set(innerX, ry, 0);
      wing.add(band);
    });

    group.add(wing);
    return wing;
  }

  // 主画面左右对称残破古神石拱翼（hero/far 边缘 10% 电影框景，near/props 100% 零遮挡）
  addForegroundBrokenArchWing(-8.65, fgEdgeZ + 1.80, 0.52, { width: 2.55, height: 7.45, frameWidth: 0.42, depth: 0.52, seed: 1 });
  addForegroundBrokenArchWing(8.65, fgEdgeZ + 1.80, -0.52, { width: 2.55, height: 7.45, frameWidth: 0.42, depth: 0.52, seed: 2 });

  // 东西远端漫游崖翼续接框景石拱
  addForegroundBrokenArchWing(-17.4, fgEdgeZ + 1.35, 0.46, { width: 2.20, height: 6.40, frameWidth: 0.36, depth: 0.46, seed: 3 });
  addForegroundBrokenArchWing(17.4, fgEdgeZ + 1.35, -0.46, { width: 2.20, height: 6.40, frameWidth: 0.36, depth: 0.46, seed: 4 });

  // 极左右下角残破断柱鼓石与风蚀方碑（仅在 |x| >= 7.35, z = 5.95..6.45，吃足底角移轴景深虚化）
  const cornerDrumGeo = tracker.geo(new THREE.CylinderGeometry(0.56, 0.64, 1.65, 10));
  const cornerStoneSpecs = [
    { x: -7.45, y: 0.85, z: 6.02, ry: 0.32, rz: 0.14, sc: 1.0 },
    { x: -8.35, y: 0.58, z: 6.45, ry: -0.45, rz: -0.22, sc: 0.82 },
    { x: 7.45, y: 0.85, z: 6.02, ry: -0.32, rz: -0.14, sc: 1.0 },
    { x: 8.35, y: 0.58, z: 6.45, ry: 0.45, rz: 0.22, sc: 0.82 },
  ];
  cornerStoneSpecs.forEach((cs) => {
    const cg = new THREE.Group();
    cg.position.set(cs.x, cs.y, cs.z);
    cg.rotation.set(0.08, cs.ry, cs.rz);
    cg.scale.setScalar(cs.sc);
    const drum = new THREE.Mesh(cornerDrumGeo, weatheredStoneMat);
    const capRock = new THREE.Mesh(fractureRockGeo, porcelainStoneMat);
    capRock.position.set(0.06, 0.92, 0);
    capRock.scale.set(1.1, 0.55, 1.0);
    const runeTrim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.60, 0.028, 6, 18)),
      iceRuneGlowMat
    );
    runeTrim.rotation.x = Math.PI * 0.5;
    runeTrim.position.y = 0.24;
    cg.add(drum, capRock, runeTrim);
    group.add(cg);
  });

  // 6 道半透明冰青/银白/香槟金狂风流带（TubeGeometry + UV 疾驰流光 Shader 绕前景残拱呼啸）
  function addGaleWindStream(pointsArr, radius, colA, colB, speed, phase) {
    const curve = new THREE.CatmullRomCurve3(pointsArr);
    const geo = tracker.geo(new THREE.TubeGeometry(curve, 36, radius, 7, false));
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: speed },
        uPhase: { value: phase },
        uOpacity: { value: 0.52 },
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
          float endFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.80, vUv.x);
          float streakA = smoothstep(0.25, 0.95, 0.5 + 0.5 * sin(vUv.x * 16.0 - uTime * uSpeed + uPhase));
          float streakB = smoothstep(0.45, 0.98, 0.5 + 0.5 * cos(vUv.x * 28.0 - uTime * (uSpeed * 1.45) + vUv.y * 6.283));
          float core = 0.28 + streakA * 0.48 + streakB * 0.42;
          vec3 col = mix(uColA, uColB, streakB * 0.72 + streakA * 0.22);
          float alpha = clamp(endFade * core * uOpacity, 0.0, 0.85);
          if (alpha < 0.005) discard;
          gl_FragColor = vec4(col * 1.25, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
    windFlowShaders.push({ mat, baseOpacity: 0.50, speed });
    return mesh;
  }

  // 左前景残拱环绕流带（2 股）+ 左上角掠空流带
  addGaleWindStream([
    new THREE.Vector3(-11.2, 1.6, 5.8),
    new THREE.Vector3(-9.4, 3.2, 4.4),
    new THREE.Vector3(-7.6, 4.9, 4.9),
    new THREE.Vector3(-8.4, 6.8, 5.7),
    new THREE.Vector3(-10.4, 8.6, 4.8),
  ], 0.085, 0x7dd3fc, 0xf2fbff, 3.8, 0.0);

  addGaleWindStream([
    new THREE.Vector3(-10.6, 2.8, 4.2),
    new THREE.Vector3(-8.2, 4.1, 5.6),
    new THREE.Vector3(-7.4, 6.2, 4.6),
    new THREE.Vector3(-9.2, 8.1, 5.3),
  ], 0.055, 0xf4d58d, 0xdff8ff, 4.6, 2.1);

  addGaleWindStream([
    new THREE.Vector3(-10.5, 9.6, 4.8),
    new THREE.Vector3(-7.8, 10.3, 4.3),
    new THREE.Vector3(-5.2, 10.6, 4.0),
  ], 0.050, 0x93e2ff, 0xfff4d6, 3.2, 4.0);

  // 右前景残拱环绕流带（2 股）+ 右上角掠空流带
  addGaleWindStream([
    new THREE.Vector3(11.2, 1.7, 5.8),
    new THREE.Vector3(9.4, 3.4, 4.4),
    new THREE.Vector3(7.6, 5.1, 4.9),
    new THREE.Vector3(8.4, 7.0, 5.7),
    new THREE.Vector3(10.4, 8.7, 4.8),
  ], 0.085, 0x7dd3fc, 0xf2fbff, 3.9, 1.3);

  addGaleWindStream([
    new THREE.Vector3(10.6, 2.9, 4.2),
    new THREE.Vector3(8.2, 4.3, 5.6),
    new THREE.Vector3(7.4, 6.3, 4.6),
    new THREE.Vector3(9.2, 8.2, 5.3),
  ], 0.055, 0xf4d58d, 0xdff8ff, 4.5, 3.4);

  addGaleWindStream([
    new THREE.Vector3(10.5, 9.6, 4.8),
    new THREE.Vector3(7.8, 10.3, 4.3),
    new THREE.Vector3(5.2, 10.6, 4.0),
  ], 0.050, 0x93e2ff, 0xfff4d6, 3.3, 5.1);

  /* ==========================================================================
   * 【二】R3：中景祭坛石阶、神柱与古石台立面解积木化
   *       - 沿后弧 8 根神柱（radius=8.65, center=(0,-4.2)）增补 6 道斜角石拱
   *         （正中 3-4 跨严格留空为低矮栏座，确保风暴眼与三道巨环 100% 澄明！）
   *       - PBR 浮雕线脚柱脚、断桥跃台线脚与迎风猎猎翻卷的 6 面冰青香槟金神殿古绸幡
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

  // 6 道跨接相邻神柱的风蚀斜角古神石拱（跳过正中 i=3..4 保留风暴眼中心视线！）
  const archBays = [
    { a: 0, b: 1, h: 5.55, w: 2.30, tracery: false },
    { a: 1, b: 2, h: 5.25, w: 2.30, tracery: true },
    { a: 2, b: 3, h: 4.75, w: 2.25, tracery: false },
    { a: 4, b: 5, h: 4.75, w: 2.25, tracery: false },
    { a: 5, b: 6, h: 5.25, w: 2.30, tracery: true },
    { a: 6, b: 7, h: 5.55, w: 2.30, tracery: false },
  ];

  archBays.forEach((bay) => {
    const pa = pillarCoords[bay.a];
    const pb = pillarCoords[bay.b];
    const mx = (pa.x + pb.x) * 0.5;
    const mz = (pa.z + pb.z) * 0.5;
    const dx = pb.x - pa.x;
    const dz = pb.z - pa.z;
    const rotY = Math.atan2(-dz, dx);

    const archObj = H.createExtrudedGothicArch(tracker, {
      width: bay.w,
      height: bay.h,
      frameWidth: 0.28,
      depth: 0.38,
      springRatio: 0.62,
      color: 0xe4eef9,
      accentColor: 0xe8c776,
      tracery: bay.tracery,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    archObj.position.set(mx, 0.02, mz);
    archObj.rotation.y = rotY;
    group.add(archObj);
    if (typeof archObj.update === 'function') gothicArchAnimators.push(archObj);

    // 拱间底部低矮雕纹护栏石槛（增强神殿圆环围合层次，去单薄方块感）
    const sill = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(bay.w + 0.55, 0.36, 0.52)),
      weatheredStoneMat
    );
    sill.position.set(mx, 0.18, mz);
    sill.rotation.y = rotY;
    const sillCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(bay.w + 0.68, 0.08, 0.60)),
      porcelainStoneMat
    );
    sillCap.position.set(mx, 0.40, mz);
    sillCap.rotation.y = rotY;
    group.add(sill, sillCap);
  });

  // 正中 3-4 跨仅铺设低矮雕纹神坛护槛与双侧矮石座（高 <= 0.85m，让风暴眼苍穹全景完美呈现！）
  {
    const p3 = pillarCoords[3];
    const p4 = pillarCoords[4];
    const mx = (p3.x + p4.x) * 0.5;
    const mz = (p3.z + p4.z) * 0.5;
    const lowCurb = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.65, 0.42, 0.58)),
      porcelainStoneMat
    );
    lowCurb.position.set(mx, 0.21, mz);
    const goldInlay = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.35, 0.06, 0.62)),
      champagneGoldMat
    );
    goldInlay.position.set(mx, 0.44, mz);
    const cyanRibbon = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.05, 0.04, 0.64)),
      iceRuneGlowMat
    );
    cyanRibbon.position.set(mx, 0.26, mz);
    group.add(lowCurb, goldInlay, cyanRibbon);
  }

  // 8 根后弧神柱精雕 PBR 阶梯浮雕柱础护裙（消解原方盒 plinth 硬边）
  const plinthMoldingGeo = tracker.geo(new THREE.CylinderGeometry(0.96, 1.12, 0.24, 8));
  const plinthTrimGeo = tracker.geo(new THREE.TorusGeometry(0.84, 0.036, 8, 16));
  const pilasterRibGeo = tracker.geo(new THREE.BoxGeometry(0.16, 1.35, 0.16));
  pillarCoords.forEach((pc) => {
    const collar = new THREE.Mesh(plinthMoldingGeo, porcelainStoneMat);
    collar.position.set(pc.x, 0.12, pc.z);
    collar.rotation.y = Math.PI / 8;
    const goldRing = new THREE.Mesh(plinthTrimGeo, champagneGoldMat);
    goldRing.rotation.x = Math.PI * 0.5;
    goldRing.position.set(pc.x, 0.50, pc.z);
    group.add(collar, goldRing);

    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const rib = new THREE.Mesh(pilasterRibGeo, weatheredStoneMat);
      rib.position.set(pc.x + Math.cos(a) * 0.68, 0.85, pc.z + Math.sin(a) * 0.68);
      group.add(rib);
    }
  });

  // 左右两侧浮空断桥石台精雕斜角压边线脚与香槟金风纹角柱（彻底去方块感）
  const bridgeEdgeGeo = tracker.geo(new THREE.BoxGeometry(2.36, 0.09, 0.16));
  const bridgeCornerCapGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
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
        corner.position.set(st.x + ox, 0.08, -st.d * 0.46 + 0.35);
        group.add(corner);
      });
    });
  });

  // 6 面迎风猎猎翻卷的冰青与香槟金神殿古绸幡（H.createDrapedFabricBanner）
  const bannerSpecs = [
    // 4 根完整后弧巨柱内侧悬垂主幡
    { x: pillarCoords[0].x + 0.42, y: 6.45, z: pillarCoords[0].z + 0.58, ry: 0.55, w: 0.92, h: 3.15, p: '#1f74b5', a: '#e8c776', emblem: 'crystal' },
    { x: pillarCoords[2].x + 0.25, y: 6.65, z: pillarCoords[2].z + 0.65, ry: 0.28, w: 0.88, h: 3.05, p: '#1658eb', a: '#f2d380', emblem: 'crest' },
    { x: pillarCoords[5].x - 0.25, y: 6.95, z: pillarCoords[5].z + 0.65, ry: -0.28, w: 0.88, h: 3.05, p: '#1658eb', a: '#f2d380', emblem: 'crest' },
    { x: pillarCoords[7].x - 0.42, y: 6.75, z: pillarCoords[7].z + 0.58, ry: -0.55, w: 0.92, h: 3.15, p: '#1f74b5', a: '#e8c776', emblem: 'crystal' },
    // 祭坛东西侧端独立古铜旗杆 + 香槟青金神殿风幡（位于 z=-2.55，零遮挡步行区与出口）
    { x: -9.55, y: 4.15, z: -2.55, ry: 0.18, w: 0.72, h: 2.25, p: '#2980b9', a: '#f4d58d', emblem: 'crystal', withPole: true },
    { x: 9.55, y: 4.15, z: -2.55, ry: -0.18, w: 0.72, h: 2.25, p: '#2980b9', a: '#f4d58d', emblem: 'crystal', withPole: true },
  ];

  const poleGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.062, 4.45, 8));
  const poleBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.30, 0.32, 8));
  const poleFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));

  bannerSpecs.forEach((bs, idx) => {
    if (bs.withPole) {
      const pg = new THREE.Group();
      pg.position.set(bs.x, getSurfaceY(bs.x, bs.z), bs.z);
      const pole = new THREE.Mesh(poleGeo, bronzeFiligreeMat);
      pole.position.y = 2.22;
      const base = new THREE.Mesh(poleBaseGeo, porcelainStoneMat);
      base.position.y = 0.16;
      const fin = new THREE.Mesh(poleFinialGeo, champagneGoldMat);
      fin.position.y = 4.55;
      pg.add(pole, base, fin, H.createContactShadowDecal(tracker, { w: 0.92, d: 0.92, opacity: 0.40, y: 0.012 }));
      group.add(pg);
    }

    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: bs.p,
      accentColor: bs.a,
      emblem: bs.emblem,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    banner.position.set(bs.x, bs.y, bs.z + (bs.withPole ? 0.10 : 0));
    banner.rotation.y = bs.ry;
    group.add(banner);
    bannerAnimators.push({ banner, phase: idx * 0.92 });
  });

  /* ==========================================================================
   * 【三】R4：3 处映照风暴苍穹的青金雨露石镜（H.createWetPuddleMirror）
   *       与全场景柱脚/石阶/石碑/仪器全量接触阴影（H.createContactShadowDecal）
   * ========================================================================== */
  const puddleConfigs = [
    { x: -1.95, z: 1.48, rx: 1.56, rz: 0.78, col: 0x93d9fa, baseOp: 0.66, seed: 421 },
    { x: 5.85, z: 1.32, rx: 1.48, rz: 0.74, col: 0x9cdcf9, baseOp: 0.64, seed: 422 },
    { x: -8.85, z: 0.72, rx: 1.36, rz: 0.70, col: 0xa4dcfa, baseOp: 0.62, seed: 423 },
  ];

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const surfY = getSurfaceY(pc.x, pc.z);
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: true,
      y: surfY + 0.018,
    });
    puddle.position.set(pc.x, 0, pc.z);
    group.add(puddle);
    puddleEntries.push({
      puddle,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      baseOp: pc.baseOp,
      lastStepRipple: -10,
    });
  }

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

  /* ==========================================================================
   * 【四】R7：风暴眼螺旋升腾的冰青与香槟金魔力星尘（H.createSunbeamDustMotes）
   * ========================================================================== */
  const dustConfigs = [
    {
      x: -6.2, y: 4.1, z: -4.2, rz: -0.14,
      opts: { count: 78, width: 6.4, height: 6.8, depth: 5.2, colors: [0x7dd3fc, 0xe8c776, 0xe0f7ff, 0x99f6e4], size: 22, opacity: 0.74, speed: 0.42, seed: 901 },
    },
    {
      x: 6.2, y: 4.1, z: -4.2, rz: 0.14,
      opts: { count: 78, width: 6.4, height: 6.8, depth: 5.2, colors: [0x7dd3fc, 0xe8c776, 0xe0f7ff, 0x99f6e4], size: 22, opacity: 0.74, speed: 0.42, seed: 902 },
    },
    {
      x: 0.0, y: 4.6, z: -0.8, rz: 0.0,
      opts: { count: 64, width: 8.6, height: 6.0, depth: 4.4, colors: [0xbae6fd, 0xfef3c7, 0x7dd3fc, 0xf4d58d], size: 20, opacity: 0.68, speed: 0.38, seed: 903 },
    },
  ];

  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 【五】动态更新循环 update(dt, elapsed, env) — 热循环零 GC 分配
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.12);
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.75;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0.25;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 符文自发光呼吸与雷电响应
    const runeBreath = 1.0 + 0.18 * Math.sin(elapsed * 2.6) + lightning * 0.55;
    iceRuneGlowMat.emissiveIntensity = (1.35 + dusk * 0.25 + night * 0.40) * runeBreath;
    goldRuneGlowMat.emissiveIntensity = (1.15 + dusk * 0.30 + night * 0.35) * runeBreath;

    // 2. 6 座青金灵火火盆流动灵焰与柔光辉晕
    const flameBoost = 0.85 + dusk * 0.18 + night * 0.24 + lightning * 0.30;
    for (let i = 0; i < spiritFlameMats.length; i++) {
      const u = spiritFlameMats[i].uniforms;
      u.uTime.value = elapsed;
      u.uWind.value = wind;
      u.uBoost.value = flameBoost;
    }
    for (let i = 0; i < spiritHaloEntries.length; i++) {
      const sh = spiritHaloEntries[i];
      const pulse = 0.90 + 0.12 * Math.sin(elapsed * 5.2 + sh.phase);
      sh.mat.opacity = Math.min(0.84, 0.44 * flameBoost * pulse);
      const sc = 2.15 + 0.28 * pulse;
      sh.sprite.scale.set(sc, sc, 1);
    }

    // 3. 前景狂风流带 UV 疾驰呼啸
    const windBoost = 0.85 + wind * 0.85;
    for (let i = 0; i < windFlowShaders.length; i++) {
      const wf = windFlowShaders[i];
      wf.mat.uniforms.uTime.value = elapsed * windBoost;
      wf.mat.uniforms.uOpacity.value = Math.min(0.76, wf.baseOpacity * (0.82 + wind * 0.34 + lightning * 0.25));
    }

    // 4. 前景残拱顶悬浮裂石微幅沉浮自转
    for (let i = 0; i < floatingShards.length; i++) {
      const fs = floatingShards[i];
      fs.mesh.position.y = fs.baseY + Math.sin(elapsed * fs.spd + fs.phase) * fs.amp;
      fs.mesh.rotation.y += safeDt * fs.rotSpd;
    }

    // 5. 6 面冰青香槟金神殿古绸幡强风猎猎烈摆
    const bannerStrength = 0.78 + wind * 1.65;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed * 1.25 + ba.phase, bannerStrength);
    }

    // 6. 3 处青金雨露石镜倒影涟漪 + 玩家踏水波纹
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.84, pe.baseOp * (0.78 + rain * 0.32));
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.38) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.90) {
          pe.puddle.triggerRipple(lx * 0.62, lz * 0.62);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 7. 螺旋升腾魔力星尘粒子与哥特拱更新
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }
    for (let i = 0; i < gothicArchAnimators.length; i++) {
      gothicArchAnimators[i].update(elapsed, safeEnv);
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
    floatingShards.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    gothicArchAnimators.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}

return { "enhanceNear": enhanceNear };
  })(),
  props: (function(){
'use strict';
/**
 * js/world3d/layers/wind_god_altar/props.js
 * 风暴眼 · 云巅风神古祭坛（wind_god_altar）— 英雄级核心细致物品景与史诗微交互层
 *
 * 严格遵循零 import、零新增 PointLight、纯 LF、绝不污染共享 worldTex、严防遮挡风暴眼核心铁律：
 *   1. R5 英雄级核心奇观（全零 PointLight，以自发光材质 + Shader + glowDisc 吃 Bloom）：
 *      - 旋转风纹浮石阵列（8 块刻纹多面体浮石分列祭坛左右外翼 |x| >= 5.6，自转 + 椭圆公转 + 冰青风纹槽线）
 *      - 古剑痕石台（(-3.75, -2.05)：三层八角阶梯石基 + 发光剑气裂痕 + ExtrudeGeometry 斜嵌古剑残锋
 *        + 历代试剑羊皮古卷石几 H.createDetailedBookstack + 青金风灯 H.createCarvedLanternPost(withLight:false)
 *        + 古神试炼铭文星穹画框石碑 H.createOrnateFramePainting，带安全 document 检查）
 *      - 冰青与香槟金共振星环（(+3.45, -1.55)：车床雪瓷黄铜祭座 + 同心双轴反向旋转精雕镂空星轨环与晶石节点
 *        + 中央双锥共振棱晶 + 伴生香槟金风灯 H.createCarvedLanternPost(withLight:false)）
 *   2. R6 次级微细节：8 处石缝顽强伏风的高山霜草/云间苔花（H.createLayeredFoliageCluster）、
 *      祭坛石缝风化石屑/风卷古羊皮残页/冰蓝风晶碎粒（H.createGroundScatterCluster + InstancedMesh 晶粒）
 *   3. R7 螺旋升腾冰青香槟金魔力光尘（H.createSunbeamDustMotes）+ 全动态零 GC update
 *   4. R8 新增 2 处原著 Act 09「风暴眼·风神试剑」史诗感 [E] 微交互（严避原景 4 交互与 2 出口）
 */

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'wind_god_altar_props_layer';

  const rng = makeSeededRng(20260942);
  const ALTAR_Z = -4.2;

  function getSurfaceY(x, z) {
    const dz = z - ALTAR_Z;
    if (x * x + dz * dz <= 8.30 * 8.30) return 0.004;
    if (Math.abs(x) <= 10.4 && z >= -2.55 && z <= 2.65) return -0.015;
    return -0.010;
  }

  // 安全延迟事件队列（由 update 驱动，dispose 清空，零定时器泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 PBR 凹凸/粗糙度贴图（严禁放进 tracker.tex()！）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 明亮通透日系奇幻核心材质集合
  const porcelainStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf2fc,
    bumpMap: bumpAshlar,
    bumpScale: 0.022,
    roughnessMap: roughAshlar,
    roughness: 0.60,
    metalness: 0.07,
  }));

  const carvedGraniteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc5d6eb,
    bumpMap: bumpAshlar,
    bumpScale: 0.028,
    roughnessMap: roughAshlar,
    roughness: 0.74,
    metalness: 0.08,
  }));

  const deepScarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x203556,
    roughness: 0.85,
    metalness: 0.12,
  }));

  const champagneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    bumpMap: bumpIron,
    bumpScale: 0.010,
    roughnessMap: roughIron,
    roughness: 0.26,
    metalness: 0.88,
  }));

  const ancientBronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9b8252,
    bumpMap: bumpIron,
    bumpScale: 0.014,
    roughnessMap: roughIron,
    roughness: 0.36,
    metalness: 0.84,
  }));

  const steelBladeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f4ff,
    emissive: new THREE.Color(0x52dcfa),
    emissiveIntensity: 0.52,
    roughness: 0.18,
    metalness: 0.90,
    clearcoat: 0.82,
    clearcoatRoughness: 0.14,
  }));

  const gripLeatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x293b5c,
    roughness: 0.76,
    metalness: 0.08,
  }));

  const iceCyanGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcfbff,
    emissive: new THREE.Color(0x66e6ff),
    emissiveIntensity: 1.75,
    roughness: 0.14,
    metalness: 0.20,
  }));

  const champagneGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: new THREE.Color(0xf4cf76),
    emissiveIntensity: 1.65,
    roughness: 0.16,
    metalness: 0.32,
  }));

  const scarGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8feff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 1.95,
    roughness: 0.12,
    metalness: 0.15,
  }));

  const parchmentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4ebd6,
    roughness: 0.86,
    metalness: 0.02,
  }));

  const foliageItems = [];
  const scatterClusters = [];
  const dustAnimators = [];
  const interactMarkers = [];
  const floatingStones = [];
  const carvedLanterns = [];

  /* ==========================================================================
   * 【一】R5 奇观 1：旋转风纹浮石阵列（8 块刻纹多面体浮石分列祭坛左右外翼 |x| >= 5.6）
   *       绝不挡死风暴眼核心与中央三道巨环，以自发光冰青槽线 + 香槟金刻环吃 Bloom
   * ========================================================================== */
  const stoneCoreGeoA = tracker.geo(new THREE.DodecahedronGeometry(0.56, 0));
  const stoneCoreGeoB = tracker.geo(new THREE.OctahedronGeometry(0.62, 0));
  const stoneCapGeo = tracker.geo(new THREE.ConeGeometry(0.42, 0.56, 6));
  const runeGrooveRingGeo = tracker.geo(new THREE.TorusGeometry(0.68, 0.028, 8, 28));
  const goldAccentRingGeo = tracker.geo(new THREE.TorusGeometry(0.76, 0.018, 6, 28));
  const microShardGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));

  const floatingStoneSpecs = [
    // 左翼旋转风纹浮石群
    { ax: -5.65, ay: 3.45, az: -2.65, orbRx: 0.34, orbRz: 0.24, sc: 0.92, spd: 0.78, spin: 0.52, phase: 0.4, cyanFirst: true },
    { ax: -8.35, ay: 5.15, az: -3.55, orbRx: 0.44, orbRz: 0.32, sc: 1.08, spd: 0.62, spin: -0.44, phase: 1.9, cyanFirst: false },
    { ax: -11.35, ay: 3.15, az: -2.25, orbRx: 0.38, orbRz: 0.28, sc: 0.96, spd: 0.72, spin: 0.58, phase: 3.3, cyanFirst: true },
    { ax: -10.15, ay: 6.45, az: -5.90, orbRx: 0.52, orbRz: 0.36, sc: 1.18, spd: 0.52, spin: -0.38, phase: 4.8, cyanFirst: false },
    // 右翼旋转风纹浮石群
    { ax: 5.65, ay: 3.55, az: -2.65, orbRx: 0.34, orbRz: 0.24, sc: 0.92, spd: 0.76, spin: -0.52, phase: 1.2, cyanFirst: false },
    { ax: 8.35, ay: 5.25, az: -3.55, orbRx: 0.44, orbRz: 0.32, sc: 1.08, spd: 0.64, spin: 0.46, phase: 2.7, cyanFirst: true },
    { ax: 11.35, ay: 3.20, az: -2.25, orbRx: 0.38, orbRz: 0.28, sc: 0.96, spd: 0.70, spin: -0.56, phase: 4.1, cyanFirst: false },
    { ax: 10.15, ay: 6.50, az: -5.90, orbRx: 0.52, orbRz: 0.36, sc: 1.18, spd: 0.54, spin: 0.40, phase: 5.5, cyanFirst: true },
  ];

  floatingStoneSpecs.forEach((sp, idx) => {
    const fg = new THREE.Group();
    fg.position.set(sp.ax, sp.ay, sp.az);
    fg.scale.setScalar(sp.sc);

    const spinPivot = new THREE.Group();
    fg.add(spinPivot);

    // 精雕刻纹浮石主核 + 上下尖棱石冠
    const body = new THREE.Mesh(idx % 2 === 0 ? stoneCoreGeoA : stoneCoreGeoB, porcelainStoneMat);
    body.scale.set(0.88, 1.32, 0.88);
    const capTop = new THREE.Mesh(stoneCapGeo, carvedGraniteMat);
    capTop.position.y = 0.76;
    const capBot = new THREE.Mesh(stoneCapGeo, carvedGraniteMat);
    capBot.rotation.x = Math.PI;
    capBot.position.y = -0.76;
    spinPivot.add(body, capTop, capBot);

    // 嵌于石身的冰青自发光风纹槽环 + 外围倾斜香槟金风轨细环
    const runeRing = new THREE.Mesh(runeGrooveRingGeo, sp.cyanFirst ? iceCyanGlowMat : champagneGlowMat);
    runeRing.rotation.set(Math.PI * 0.46, 0, 0.24);
    const goldRing = new THREE.Mesh(goldAccentRingGeo, sp.cyanFirst ? champagneGoldMat : iceCyanGlowMat);
    goldRing.rotation.set(-Math.PI * 0.36, 0.28, -0.32);
    spinPivot.add(runeRing, goldRing);

    // 2 枚伴随公转的微晶石碎粒
    const satPivot = new THREE.Group();
    [-1, 1].forEach((side) => {
      const sh = new THREE.Mesh(microShardGeo, side < 0 ? iceCyanGlowMat : champagneGlowMat);
      sh.position.set(side * 0.86, side * 0.22, 0);
      satPivot.add(sh);
    });
    fg.add(satPivot);

    // 柔和辉光贴片（吃 Bloom，零 PointLight）
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: sp.cyanFirst ? 0x7dd3fc : 0xf4d58d,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(2.2, 2.2, 1);
    fg.add(halo);

    group.add(fg);
    floatingStones.push({
      group: fg,
      spinPivot,
      satPivot,
      haloMat,
      spec: sp,
    });
  });

  /* ==========================================================================
   * 【二】R5 奇观 2：古剑痕石台（x: -3.75, z: -2.05）+ 古剑谱石几 + 风灯 + 星穹壁画石碑
   *       位于 hero/near/props 三机位视野黄金展示区，完全避开中央圆台与左侧刻铭碑
   * ========================================================================== */
  const swordDaisX = -3.95;
  const swordDaisZ = -1.95;
  const swordDaisGroup = new THREE.Group();
  swordDaisGroup.name = 'wind_altar_sword_scar_dais';
  swordDaisGroup.position.set(swordDaisX, getSurfaceY(swordDaisX, swordDaisZ), swordDaisZ);
  swordDaisGroup.rotation.y = 0.20;
  group.add(swordDaisGroup);

  // 底层接触阴影（覆盖完整阶梯石台）
  swordDaisGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.24, d: 2.24, opacity: 0.46, y: 0.010 })
  );

  // 三层精雕八角阶梯古石台 + 香槟金嵌边
  const step1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.98, 1.06, 0.18, 8)), carvedGraniteMat);
  step1.position.y = 0.09;
  step1.receiveShadow = true;
  const step2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.84, 0.94, 0.20, 8)), porcelainStoneMat);
  step2.position.y = 0.28;
  step2.castShadow = true;
  step2.receiveShadow = true;
  const step3 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.66, 0.74, 0.26, 8)), porcelainStoneMat);
  step3.position.y = 0.50;
  step3.castShadow = true;
  step3.receiveShadow = true;

  const stepTrim1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.92, 0.018, 8, 24)), champagneGoldMat);
  stepTrim1.rotation.x = Math.PI * 0.5;
  stepTrim1.position.y = 0.19;
  const stepTrim2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.71, 0.018, 8, 24)), champagneGoldMat);
  stepTrim2.rotation.x = Math.PI * 0.5;
  stepTrim2.position.y = 0.39;
  const topSlabRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.64, 0.022, 8, 24)), ancientBronzeMat);
  topSlabRing.rotation.x = Math.PI * 0.5;
  topSlabRing.position.y = 0.63;
  swordDaisGroup.add(step1, step2, step3, stepTrim1, stepTrim2, topSlabRing);

  // 石台顶面交叉古剑气裂痕（深槽 + 冰青发光剑气纹路）
  const scarSpecs = [
    { len: 1.16, w: 0.065, ry: 0.28, ox: 0.0, oz: 0.0, main: true },
    { len: 0.76, w: 0.036, ry: -0.62, ox: 0.16, oz: -0.10, main: false },
    { len: 0.62, w: 0.030, ry: 0.95, ox: -0.18, oz: 0.12, main: false },
  ];
  scarSpecs.forEach((sc) => {
    const channel = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(sc.len, 0.024, sc.w * 1.45)),
      deepScarMat
    );
    channel.position.set(sc.ox, 0.632, sc.oz);
    channel.rotation.y = sc.ry;
    const glowLine = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(sc.len * 0.94, 0.016, sc.w * 0.62)),
      scarGlowMat
    );
    glowLine.position.set(sc.ox, 0.640, sc.oz);
    glowLine.rotation.y = sc.ry;
    swordDaisGroup.add(channel, glowLine);
  });

  // ExtrudeGeometry 精雕倾斜半嵌古剑残锋（真实斜角宽剑轮廓 + 翼状黄铜护手 + 车床剑柄 + 冰晶配重球）
  const embeddedSwordGroup = new THREE.Group();
  embeddedSwordGroup.position.set(0.04, 0.62, 0.02);
  embeddedSwordGroup.rotation.set(0.10, 0.24, -0.34); // 凌厉斜插剑姿

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.085, -0.22);
  bladeShape.lineTo(0.085, -0.22);
  bladeShape.lineTo(0.072, 0.68);
  // 古战场斩断缺口斜锋
  bladeShape.lineTo(0.042, 0.78);
  bladeShape.lineTo(-0.025, 0.92);
  bladeShape.lineTo(-0.068, 0.76);
  bladeShape.lineTo(-0.076, 0.52);
  bladeShape.lineTo(-0.056, 0.46); // 刃侧细小崩口
  bladeShape.lineTo(-0.078, 0.40);
  bladeShape.closePath();

  const bladeExtrudeGeo = tracker.geo(new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  bladeExtrudeGeo.translate(0, 0, -0.014);
  const brokenBladeMesh = new THREE.Mesh(bladeExtrudeGeo, steelBladeMat);
  brokenBladeMesh.castShadow = true;

  // 剑脊冰青符文血槽辉光线
  const fullerLine = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.024, 0.88, 0.064)),
    scarGlowMat
  );
  fullerLine.position.set(-0.005, 0.34, 0);

  // 展翼香槟金古铜护手（双翼弯曲）
  const guardCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.96, 0),
    new THREE.Vector3(-0.14, 0.94, 0),
    new THREE.Vector3(-0.28, 1.04, 0),
    new THREE.Vector3(-0.34, 1.12, 0),
  ]);
  const guardCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.96, 0),
    new THREE.Vector3(0.14, 0.94, 0),
    new THREE.Vector3(0.28, 1.04, 0),
    new THREE.Vector3(0.34, 1.12, 0),
  ]);
  const guardL = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(guardCurveL, 12, 0.028, 7, false)), champagneGoldMat);
  const guardR = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(guardCurveR, 12, 0.028, 7, false)), champagneGoldMat);
  const guardCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.09, 0.09)), ancientBronzeMat);
  guardCollar.position.y = 0.95;

  // 车床卷纹剑柄 + 冰晶剑首
  const gripGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.036, 0.98),
    new THREE.Vector2(0.030, 1.08),
    new THREE.Vector2(0.034, 1.18),
    new THREE.Vector2(0.029, 1.28),
    new THREE.Vector2(0.038, 1.38),
  ], 10));
  const gripMesh = new THREE.Mesh(gripGeo, gripLeatherMat);
  const pommelRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.014, 8, 16)), champagneGoldMat);
  pommelRing.position.y = 1.44;
  const pommelGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.052, 0)), iceCyanGlowMat);
  pommelGem.position.y = 1.44;

  // 剑痕处轻柔冰青剑气辉晕
  const swordAuraMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const swordAura = new THREE.Sprite(swordAuraMat);
  swordAura.position.set(0, 0.56, 0);
  swordAura.scale.set(1.75, 1.75, 1);

  embeddedSwordGroup.add(brokenBladeMesh, fullerLine, guardL, guardR, guardCollar, gripMesh, pommelRing, pommelGem, swordAura);
  swordDaisGroup.add(embeddedSwordGroup);

  // 历代试炼者遗留古剑谱石几 + H.createDetailedBookstack + 羊皮卷轴（(-5.52, 0, -1.72)）
  const lecternGroup = new THREE.Group();
  lecternGroup.position.set(-5.52, getSurfaceY(-5.52, -1.72), -1.72);
  lecternGroup.rotation.y = 0.34;
  const lecBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.42, 0.62)), carvedGraniteMat);
  lecBase.position.y = 0.21;
  lecBase.castShadow = true;
  lecBase.receiveShadow = true;
  const lecTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.06, 0.68)), porcelainStoneMat);
  lecTop.position.y = 0.44;
  const lecTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.028, 0.65)), champagneGoldMat);
  lecTrim.position.y = 0.14;
  lecternGroup.add(
    lecBase,
    lecTop,
    lecTrim,
    H.createContactShadowDecal(tracker, { w: 1.12, d: 0.88, opacity: 0.42, y: 0.010, shape: 'rect' })
  );

  // 古剑谱旧书与展开手稿（H.createDetailedBookstack）
  const swordManuals = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.84,
    seed: 91,
    withShadow: true,
  });
  swordManuals.position.set(-0.08, 0.472, 0.02);
  swordManuals.rotation.y = 0.18;
  lecternGroup.add(swordManuals);

  // 2 卷束以香槟金丝带的古老羊皮剑卷
  const scrollTubeGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.34, 10));
  scrollTubeGeo.rotateZ(Math.PI * 0.5);
  const scrollTieGeo = tracker.geo(new THREE.TorusGeometry(0.038, 0.006, 6, 12));
  scrollTieGeo.rotateY(Math.PI * 0.5);
  [[-0.24, 0.508, 0.20, 0.24], [-0.14, 0.508, 0.24, -0.18]].forEach(([sx, sy, sz, ry]) => {
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    sg.rotation.y = ry;
    sg.add(new THREE.Mesh(scrollTubeGeo, parchmentMat), new THREE.Mesh(scrollTieGeo, champagneGoldMat));
    lecternGroup.add(sg);
  });
  group.add(lecternGroup);

  // 古神试炼铭文石碑画框（(-8.45, 0, -1.75)：雪瓷石座 + H.createOrnateFramePainting 星穹风眼壁画，带安全 document 检查）
  const muralSteleGroup = new THREE.Group();
  muralSteleGroup.position.set(-8.45, getSurfaceY(-8.45, -1.75), -1.75);
  muralSteleGroup.rotation.y = 0.32;
  group.add(muralSteleGroup);

  const muralPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.42, 0.54)), carvedGraniteMat);
  muralPlinth.position.y = 0.21;
  muralPlinth.castShadow = true;
  const muralBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 1.54, 0.22)), porcelainStoneMat);
  muralBack.position.y = 1.20;
  muralBack.castShadow = true;
  const muralCrown = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.06, 0.38, 4)), carvedGraniteMat);
  muralCrown.rotation.y = Math.PI * 0.25;
  muralCrown.scale.set(1.02, 1.0, 0.32);
  muralCrown.position.y = 2.16;
  const muralGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), iceCyanGlowMat);
  muralGem.position.set(0, 2.40, 0.04);
  muralSteleGroup.add(
    muralPlinth,
    muralBack,
    muralCrown,
    muralGem,
    H.createContactShadowDecal(tracker, { w: 1.88, d: 0.88, opacity: 0.44, y: 0.010, shape: 'rect' })
  );

  let trialMuralPainting = null;
  if (typeof document !== 'undefined' && document && typeof document.createElement === 'function') {
    trialMuralPainting = H.createOrnateFramePainting(tracker, {
      width: 1.32,
      height: 1.02,
      frameWidth: 0.095,
      subject: 'starry',
      seed: 9,
      frameColor: 0xe5c372,
      withLightBar: true,
      withPointLight: false,
      scale: 1.0,
    });
    trialMuralPainting.position.set(0, 1.24, 0.12);
    muralSteleGroup.add(trialMuralPainting);
  } else {
    // 无 document 运行环境（如纯 Node 冒烟）安全退化为石雕镶金嵌板
    const fallbackFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.28, 0.98, 0.05)), champagneGoldMat);
    fallbackFrame.position.set(0, 1.24, 0.13);
    const fallbackCore = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.08, 0.78)), deepScarMat);
    fallbackCore.position.set(0, 1.24, 0.16);
    muralSteleGroup.add(fallbackFrame, fallbackCore);
  }

  /* ==========================================================================
   * 【三】R5 奇观 3：冰青与香槟金共振星环（x: +3.45, z: -1.55）
   *       同心双轴反向旋转精雕黄铜/冰晶镂空星轨环 + 节点晶石 + 双锥共振核心，
   *       顶高约 2.75m，绝不遮挡后方 y=6.4 巨型符文石环与风暴眼核心！
   * ========================================================================== */
  const starRingX = 3.45;
  const starRingZ = -1.55;
  const starRingRoot = new THREE.Group();
  starRingRoot.name = 'wind_altar_resonant_star_ring';
  starRingRoot.position.set(starRingX, getSurfaceY(starRingX, starRingZ), starRingZ);
  group.add(starRingRoot);

  // 车床雪瓷香槟金共振祭座 + 接触阴影
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.58, 0.0),
    new THREE.Vector2(0.54, 0.12),
    new THREE.Vector2(0.42, 0.22),
    new THREE.Vector2(0.24, 0.42),
    new THREE.Vector2(0.20, 0.68),
    new THREE.Vector2(0.32, 0.84),
    new THREE.Vector2(0.42, 0.96),
    new THREE.Vector2(0.36, 1.02),
    new THREE.Vector2(0.002, 1.02),
  ];
  const starPedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 16)), porcelainStoneMat);
  starPedestal.castShadow = true;
  starPedestal.receiveShadow = true;

  const pedGoldCollarA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.44, 0.022, 8, 24)), champagneGoldMat);
  pedGoldCollarA.rotation.x = Math.PI * 0.5;
  pedGoldCollarA.position.y = 0.22;
  const pedGoldCollarB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.39, 0.022, 8, 24)), champagneGoldMat);
  pedGoldCollarB.rotation.x = Math.PI * 0.5;
  pedGoldCollarB.position.y = 0.96;
  const pedCyanBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.018, 8, 20)), iceCyanGlowMat);
  pedCyanBand.rotation.x = Math.PI * 0.5;
  pedCyanBand.position.y = 0.58;

  // 4 根弧形雕花黄铜托臂环抱上方星环悬浮腔
  const cradleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 0.96, 0),
    new THREE.Vector3(0.58, 1.18, 0),
    new THREE.Vector3(0.68, 1.48, 0),
    new THREE.Vector3(0.56, 1.72, 0),
  ]);
  const cradleGeo = tracker.geo(new THREE.TubeGeometry(cradleCurve, 14, 0.022, 7, false));
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Mesh(cradleGeo, champagneGoldMat);
    arm.rotation.y = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    starRingRoot.add(arm);
  }

  starRingRoot.add(
    starPedestal,
    pedGoldCollarA,
    pedGoldCollarB,
    pedCyanBand,
    H.createContactShadowDecal(tracker, { w: 1.56, d: 1.56, opacity: 0.46, y: 0.010 })
  );

  // 同心双轴反向旋转星环核心容器（悬停中心 y = 1.88）
  const starOrbitHub = new THREE.Group();
  starOrbitHub.position.set(0, 1.88, 0);
  starRingRoot.add(starOrbitHub);

  // 外环（香槟金精雕镂空星轨 + 8 枚刻纹刻度 + 4 枚冰青棱晶节点）
  const outerStarRing = new THREE.Group();
  outerStarRing.rotation.set(0.32, 0.18, 0.12);
  const outerMainTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.80, 0.036, 10, 48)), champagneGoldMat);
  const outerFineTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.88, 0.012, 6, 48)), champagneGlowMat);
  outerStarRing.add(outerMainTorus, outerFineTorus);

  const tickGeo = tracker.geo(new THREE.BoxGeometry(0.032, 0.11, 0.026));
  const nodeGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.072, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tx = Math.cos(a) * 0.84;
    const ty = Math.sin(a) * 0.84;
    if (i % 2 === 0) {
      const gem = new THREE.Mesh(nodeGemGeo, iceCyanGlowMat);
      gem.position.set(tx, ty, 0);
      gem.rotation.z = a;
      outerStarRing.add(gem);
    } else {
      const tick = new THREE.Mesh(tickGeo, champagneGoldMat);
      tick.position.set(tx, ty, 0);
      tick.rotation.z = a - Math.PI * 0.5;
      outerStarRing.add(tick);
    }
  }
  starOrbitHub.add(outerStarRing);

  // 中环（冰青自发光精雕星轨 + 双侧香槟金护箍 + 6 枚星珠，反向旋转）
  const midStarRing = new THREE.Group();
  midStarRing.rotation.set(-0.48, -0.22, -0.26);
  const midMainTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.60, 0.030, 10, 40)), iceCyanGlowMat);
  const midTrimA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.60, 0.010, 6, 40)), champagneGoldMat);
  midTrimA.position.z = 0.032;
  const midTrimB = midTrimA.clone();
  midTrimB.position.z = -0.032;
  midStarRing.add(midMainTorus, midTrimA, midTrimB);

  const pearlGeo = tracker.geo(new THREE.OctahedronGeometry(0.052, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pearl = new THREE.Mesh(pearlGeo, champagneGlowMat);
    pearl.position.set(Math.cos(a) * 0.60, Math.sin(a) * 0.60, 0);
    midStarRing.add(pearl);
  }
  starOrbitHub.add(midStarRing);

  // 内环（细雕香槟金浑天星环 + 双锥冰金共振核心棱晶）
  const innerStarRing = new THREE.Group();
  const innerTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.018, 8, 32)), champagneGlowMat);
  innerStarRing.add(innerTorus);
  starOrbitHub.add(innerStarRing);

  const corePrism = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 0)), iceCyanGlowMat);
  corePrism.scale.set(0.82, 1.48, 0.82);
  starOrbitHub.add(corePrism);

  // 共振中心柔和双色辉晕 + 交互扩张共振波环（零 PointLight）
  const starHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0x9be8ff,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const starHalo = new THREE.Sprite(starHaloMat);
  starHalo.scale.set(2.35, 2.35, 1);
  starOrbitHub.add(starHalo);

  const resonanceWaveMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf4d58d,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const resonanceWaveRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.74, 0.88, 36)), resonanceWaveMat);
  resonanceWaveRing.rotation.x = -Math.PI * 0.5;
  resonanceWaveRing.position.y = 0.036;
  starRingRoot.add(resonanceWaveRing);

  /* ==========================================================================
   * 【四】2 盏古神青金与香槟金雕花风灯（H.createCarvedLanternPost，严格 withLight: false！）
   *       左右对称守望古剑痕石台与共振星环，辅以柔和地面辉光倒影池吃 Bloom
   * ========================================================================== */
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.18, 24));
  poolGeo.rotateX(-Math.PI * 0.5);

  const lanternSpecs = [
    { x: -3.45, z: -3.28, ry: -0.78, color: 0x7dd3fc, height: 2.38, tag: 'sword' },
    { x: 4.52, z: -1.95, ry: Math.PI + 0.42, color: 0xf4d382, height: 2.35, tag: 'ring' },
  ];

  lanternSpecs.forEach((ls, idx) => {
    const sy = getSurfaceY(ls.x, ls.z);
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.height,
      style: 'curved',
      color: ls.color,
      ironColor: 0x2a3a54,
      goldTrim: true,
      withLight: false, // 绝对零新增 PointLight！
      withShadow: true,
      scale: 0.94,
    });
    post.position.set(ls.x, sy, ls.z);
    post.rotation.y = ls.ry;
    group.add(post);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: ls.color,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.set(ls.x + Math.cos(ls.ry) * 0.55, sy + 0.016, ls.z - Math.sin(ls.ry) * 0.55);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: idx * 1.65, tag: ls.tag });
  });

  /* ==========================================================================
   * 【五】R6 次级微细节与高空神韵：
   *       - 8 处石缝顽强伏风的高山霜草/云间苔花（H.createLayeredFoliageCluster）
   *       - 祭坛石缝风化石屑 / 风卷羊皮残页 / 冰蓝风晶碎粒（H.createGroundScatterCluster + InstancedMesh）
   * ========================================================================== */
  const alpineFoliageSpecs = [
    { x: -8.15, z: -5.35, style: 'frostBloom', variant: 'bush', w: 1.05, h: 0.62, d: 0.92, seed: 701 },
    { x: 8.15, z: -5.35, style: 'frostBloom', variant: 'bush', w: 1.05, h: 0.62, d: 0.92, seed: 702 },
    { x: -5.92, z: -2.92, style: 'frostBloom', variant: 'flowerbed', w: 0.94, h: 0.46, d: 0.72, seed: 703 },
    { x: -2.95, z: -2.75, style: 'wisteria', variant: 'flowerbed', w: 0.86, h: 0.42, d: 0.64, seed: 704 },
    { x: 4.55, z: -2.42, style: 'frostBloom', variant: 'flowerbed', w: 0.88, h: 0.44, d: 0.66, seed: 705 },
    { x: 7.45, z: -2.45, style: 'wisteria', variant: 'flowerbed', w: 0.92, h: 0.46, d: 0.68, seed: 706 },
    { x: -12.15, z: 2.38, style: 'frostBloom', variant: 'flowerbed', w: 0.98, h: 0.48, d: 0.64, seed: 707 },
    { x: 12.25, z: 2.38, style: 'frostBloom', variant: 'flowerbed', w: 0.98, h: 0.48, d: 0.64, seed: 708 },
  ];

  alpineFoliageSpecs.forEach((af) => {
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: af.variant,
      style: af.style,
      width: af.w,
      height: af.h,
      depth: af.d,
      layers: 6,
      swayAmp: 0.068,
      seed: af.seed,
      withShadow: true,
    });
    cluster.position.set(af.x, getSurfaceY(af.x, af.z), af.z);
    group.add(cluster);
    foliageItems.push(cluster);
  });

  // 地面石缝散落风化石屑、风卷古羊皮残页与淡冰晶碎瓣（H.createGroundScatterCluster）
  const scatterSpecs = [
    // 祭坛边缘风化石屑
    { x: -4.2, z: -2.4, opts: { type: 'pebbles', count: 24, radius: 2.6, scale: 0.76, color: 0xc2d4ea, y: 0.022, seed: 801 } },
    { x: 4.2, z: -2.1, opts: { type: 'pebbles', count: 24, radius: 2.5, scale: 0.76, color: 0xc2d4ea, y: 0.022, seed: 802 } },
    { x: -10.8, z: 0.9, opts: { type: 'pebbles', count: 18, width: 3.4, depth: 2.6, scale: 0.72, color: 0xb6c8df, y: 0.018, seed: 803 } },
    { x: 10.8, z: 0.9, opts: { type: 'pebbles', count: 18, width: 3.4, depth: 2.6, scale: 0.72, color: 0xb6c8df, y: 0.018, seed: 804 } },
    // 风卷古羊皮剑谱残页（散落在古剑痕石台与左侧铭文碑附近干燥石坪）
    { x: -4.45, z: -1.18, opts: { type: 'papers', count: 6, radius: 1.05, scale: 0.86, color: 0x1658eb, y: 0.026, seed: 811 } },
    { x: -6.35, z: -1.78, opts: { type: 'papers', count: 5, radius: 0.95, scale: 0.82, color: 0xc89b44, y: 0.026, seed: 812 } },
    // 冰青微霜花瓣/风晶碎粒（点缀在共振星环与中央石坪边沿）
    { x: 3.45, z: -0.95, opts: { type: 'petals', count: 22, radius: 1.65, scale: 0.92, color: 0xdff6ff, y: 0.024, seed: 821 } },
    { x: -3.55, z: -1.25, opts: { type: 'petals', count: 18, radius: 1.55, scale: 0.88, color: 0xe6f8ff, y: 0.024, seed: 822 } },
  ];

  scatterSpecs.forEach((sc) => {
    const cl = H.createGroundScatterCluster(tracker, sc.opts);
    cl.position.set(sc.x, getSurfaceY(sc.x, sc.z), sc.z);
    group.add(cl);
    scatterClusters.push(cl);
  });

  // 36 枚石缝自发光冰蓝与香槟金风晶碎粒（单批 InstancedMesh，零额外 draw call）
  const grainCount = 36;
  const grainGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));
  const grainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe4fcff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 1.25,
    roughness: 0.16,
    metalness: 0.25,
  }));
  const grainInst = new THREE.InstancedMesh(grainGeo, grainMat, grainCount);
  const grainDummy = new THREE.Object3D();
  const grainCol = new THREE.Color();
  const grainCenters = [
    [-3.75, -2.05, 1.55],
    [3.45, -1.55, 1.45],
    [0.0, -2.85, 3.15],
  ];
  for (let i = 0; i < grainCount; i++) {
    const c = grainCenters[i % grainCenters.length];
    const ang = rng() * Math.PI * 2;
    const rad = 0.65 + rng() * c[2];
    const gx = c[0] + Math.cos(ang) * rad;
    const gz = c[1] + Math.sin(ang) * rad;
    const gy = getSurfaceY(gx, gz) + 0.032;
    grainDummy.position.set(gx, gy, gz);
    grainDummy.rotation.set(rng() * 1.4, rng() * Math.PI * 2, rng() * 1.4);
    const sc = 0.65 + rng() * 1.15;
    grainDummy.scale.set(sc * 0.72, sc * 1.45, sc * 0.72);
    grainDummy.updateMatrix();
    grainInst.setMatrixAt(i, grainDummy.matrix);
    grainCol.setHex(i % 3 === 0 ? 0xf5dc93 : 0x7dd3fc);
    grainInst.setColorAt(i, grainCol);
  }
  grainInst.instanceMatrix.needsUpdate = true;
  if (grainInst.instanceColor) grainInst.instanceColor.needsUpdate = true;
  group.add(grainInst);

  /* ==========================================================================
   * 【六】R7：英雄道具专属螺旋魔力星尘（H.createSunbeamDustMotes）
   * ========================================================================== */
  const heroDustSpecs = [
    {
      x: swordDaisX, y: 1.85, z: swordDaisZ,
      opts: { count: 44, radius: 1.55, height: 3.1, colors: [0x7dd3fc, 0xe0f7ff, 0xf5dc93], size: 19, opacity: 0.74, speed: 0.44, seed: 941 },
    },
    {
      x: starRingX, y: 2.05, z: starRingZ,
      opts: { count: 48, radius: 1.45, height: 3.2, colors: [0xf4d58d, 0x7dd3fc, 0xfff8dc], size: 20, opacity: 0.78, speed: 0.48, seed: 942 },
    },
  ];
  heroDustSpecs.forEach((hd) => {
    const dm = H.createSunbeamDustMotes(tracker, hd.opts);
    dm.position.set(hd.x, hd.y, hd.z);
    group.add(dm);
    dustAnimators.push(dm);
  });

  /* ==========================================================================
   * 【七】R8：新增 2 处原著 Act 09「风暴眼·风神试剑」史诗感 [E] 微交互
   *       坐标严格位于 walkBounds [-16.5..16.5, -2.4..2.5] 内，严避原景 4 交互与 2 出口：
   *         1. wind_altar_sword_scars         @ (-3.75, -0.35), r = 1.65
   *         2. wind_altar_resonant_star_ring  @ (+3.40, +0.05), r = 1.60
   * ========================================================================== */
  const fxState = {
    swordBurstTimer: 0,
    swordBurstTotal: 4.6,
    swordDialogIdx: 0,

    ringBurstTimer: 0,
    ringBurstTotal: 4.8,
    ringDialogIdx: 0,
  };

  const swordScarLines = [
    '石台斜裂的剑痕深达半尺，断面却光滑得像被骤风一笔裁开。半截青铜古剑仍钉在缝里，指尖靠过去时，能感到极细的冰风正顺着刃脊微微震颤。',
    '旁边摊开的羊皮剑谱已经被高空寒霜浸得发硬，边角留着几行不同笔迹的批注——「第三步切莫迎风硬顶」「听见风眼转静的一瞬再出剑」。看来以前站在这里试剑的人，也吃过不少苦头。',
    '仔细看的话，几道较浅的斩痕彼此交错，像有人反复在同一处拆解着风的轨迹；唯独正中那道最深的裂隙笔直贯穿石阶，大概便是风神当年随手回礼的一剑吧。',
    '高空的风把残页吹得哗啦作响，石缝里的霜蓝小花却纹丝不动。……好吧，既然连古人留下的剑痕都这么坦诚，待会儿试剑的时候，我也不能太偷懒了。',
  ];

  const starRingLines = [
    '冰青与香槟金两道星环彼此逆向错转，掌心刚一靠近，环身刻着的古风纹便轻轻亮了一圈。风暴眼里的魔力比山脚下清澈得多，连呼吸都觉得轻快了些。',
    '双环在交错的瞬间发出一声极清脆的共鸣，像冰晶敲在黄铜钟沿上。外围肆虐的狂风被它们细细梳理过一遍，落在祭坛石坪上的只剩下恰到好处的微风。',
    '如果把自己的魔力稍微调到和星环一致的频率……嗯，环心那枚棱晶立刻跟着转快了半拍。这种借力而非对抗的运转方式，和冰晶护盾的构筑思路倒是异曲同工。',
    '星环散出的微光在湿润石面上映出一圈淡金涟漪。站在万丈云海之上听着风声和星环共振，刚才那点面对列强试炼的紧张，反倒悄悄散去了不少。',
  ];

  function addPropInteractMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    m.group.position.set(x, getSurfaceY(x, z), z);
    group.add(m.group);
    interactMarkers.push(m);
  }
  addPropInteractMarker(-3.95, -0.35, 0x7dd3fc);
  addPropInteractMarker(3.40, 0.05, 0xe8c776);

  const interactables = [
    {
      id: 'wind_altar_sword_scars',
      label: '细察古剑痕石台与残锋剑迹',
      prompt: '按 [E] 细察古剑痕石台 · 聆听历代试剑者的斩风余韵',
      x: -3.95,
      z: -0.35,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.swordBurstTimer = fxState.swordBurstTotal;
        playSfx('crystal');
        scheduleEvent(0.24, () => playSfx('magic'));
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.8, x: swordDaisX, y: 1.65, z: swordDaisZ });

        const msg = swordScarLines[fxState.swordDialogIdx % swordScarLines.length];
        fxState.swordDialogIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'wind_altar_resonant_star_ring',
      label: '触碰冰青与香槟金共振星环',
      prompt: '按 [E] 调谐共振星环 · 感应风暴眼内的魔力回响',
      x: 3.40,
      z: 0.05,
      radius: 1.60,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.ringBurstTimer = fxState.ringBurstTotal;
        playSfx('magic');
        scheduleEvent(0.26, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0xe8c776, intensity: 5.2, x: starRingX, y: 2.05, z: starRingZ });

        const msg = starRingLines[fxState.ringDialogIdx % starRingLines.length];
        fxState.ringDialogIdx++;
        notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 【八】逐帧零 GC 动态驱动 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  const flutterEnv = { windStrength: 0.65 };
  let outerRingAngle = 0;
  let midRingAngle = 0;
  let innerRingAngle = 0;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.12);
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.72;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 驱动安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互高亮平滑脉动衰减
    let swordBoost = 0;
    if (fxState.swordBurstTimer > 0) {
      fxState.swordBurstTimer = Math.max(0, fxState.swordBurstTimer - safeDt);
      swordBoost = Math.sin((1 - fxState.swordBurstTimer / fxState.swordBurstTotal) * Math.PI);
    }
    let ringBoost = 0;
    if (fxState.ringBurstTimer > 0) {
      fxState.ringBurstTimer = Math.max(0, fxState.ringBurstTimer - safeDt);
      ringBoost = Math.sin((1 - fxState.ringBurstTimer / fxState.ringBurstTotal) * Math.PI);
    }
    const sharedBoost = Math.max(swordBoost, ringBoost);

    // 3. 旋转风纹浮石阵列（流畅公转 + 自转 + 呼吸辉光）
    const stonePace = 1.0 + wind * 0.35 + sharedBoost * 1.15;
    for (let i = 0; i < floatingStones.length; i++) {
      const fs = floatingStones[i];
      const sp = fs.spec;
      const orbAng = elapsed * sp.spd * 0.62 + sp.phase;
      fs.group.position.x = sp.ax + Math.cos(orbAng) * sp.orbRx;
      fs.group.position.z = sp.az + Math.sin(orbAng) * sp.orbRz;
      fs.group.position.y = sp.ay + Math.sin(elapsed * (sp.spd * 1.35) + sp.phase) * (0.24 + sharedBoost * 0.12);
      fs.spinPivot.rotation.y += safeDt * sp.spin * stonePace;
      fs.spinPivot.rotation.z = Math.sin(elapsed * 0.9 + sp.phase) * 0.10;
      fs.satPivot.rotation.y -= safeDt * (1.25 + sharedBoost * 1.6);
      fs.satPivot.rotation.x = Math.sin(elapsed * 1.4 + sp.phase) * 0.32;
      fs.haloMat.opacity = Math.min(0.68, (0.28 + night * 0.12 + sharedBoost * 0.24 + lightning * 0.18));
    }

    // 4. 古剑痕石台剑气裂隙脉动 + 残剑微颤共鸣
    const scarPulse = 0.88 + 0.14 * Math.sin(elapsed * 3.1);
    scarGlowMat.emissiveIntensity = (1.55 + dusk * 0.25 + night * 0.45 + swordBoost * 2.2 + lightning * 0.6) * scarPulse;
    steelBladeMat.emissiveIntensity = 0.42 + swordBoost * 1.65 + lightning * 0.45;
    embeddedSwordGroup.rotation.z = -0.34 + Math.sin(elapsed * (2.8 + swordBoost * 10.0)) * (0.008 + swordBoost * 0.025);
    swordAuraMat.opacity = Math.min(0.85, (0.34 + night * 0.12 + swordBoost * 0.44) * scarPulse);
    const auraSc = 1.68 + swordBoost * 0.85 + Math.sin(elapsed * 3.6) * 0.10;
    swordAura.scale.set(auraSc, auraSc, 1);

    // 5. 冰青与香槟金共振星环双轴反向流畅旋转 + 交互共振波纹
    const spinRate = 1.0 + wind * 0.28 + ringBoost * 2.4;
    outerRingAngle += safeDt * 0.68 * spinRate;
    midRingAngle -= safeDt * 1.12 * spinRate;
    innerRingAngle += safeDt * 1.72 * spinRate;

    outerStarRing.rotation.z = outerRingAngle;
    outerStarRing.rotation.x = 0.32 + Math.sin(elapsed * 1.1) * 0.12;
    midStarRing.rotation.z = midRingAngle;
    midStarRing.rotation.y = -0.22 + Math.cos(elapsed * 1.35) * 0.16;
    innerStarRing.rotation.y = innerRingAngle;
    innerStarRing.rotation.x = 0.45 + elapsed * 0.72;

    starOrbitHub.position.y = 1.88 + Math.sin(elapsed * 1.8) * 0.07 + ringBoost * 0.14;
    corePrism.rotation.y = -elapsed * (1.5 + ringBoost * 3.8);
    corePrism.rotation.z = Math.sin(elapsed * 2.4) * 0.18;
    const prismSc = 1.0 + ringBoost * 0.28 + 0.06 * Math.sin(elapsed * 4.2);
    corePrism.scale.set(0.82 * prismSc, 1.48 * prismSc, 0.82 * prismSc);

    iceCyanGlowMat.emissiveIntensity = (1.45 + night * 0.35 + sharedBoost * 1.35 + lightning * 0.45) * scarPulse;
    champagneGlowMat.emissiveIntensity = (1.38 + dusk * 0.30 + night * 0.32 + ringBoost * 1.55 + lightning * 0.4) * scarPulse;
    starHaloMat.opacity = Math.min(0.88, 0.42 + night * 0.14 + ringBoost * 0.40 + lightning * 0.20);
    const sHaloSc = 2.25 + ringBoost * 1.15 + Math.sin(elapsed * 3.2) * 0.14;
    starHalo.scale.set(sHaloSc, sHaloSc, 1);

    if (ringBoost > 0.02) {
      const cyc = (elapsed * 1.15) % 1.0;
      const wSc = 0.85 + cyc * 2.85;
      resonanceWaveRing.scale.set(wSc, wSc, 1);
      resonanceWaveMat.opacity = (1.0 - cyc) * (1.0 - cyc) * ringBoost * 0.82;
      resonanceWaveRing.visible = true;
    } else {
      resonanceWaveRing.visible = false;
    }

    // 6. 双侧雕花风灯与地面辉光池、古书书签、星穹壁画顶灯条更新
    const lanternBright = 0.52 + dusk * 0.35 + night * 0.48;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'sword' ? swordBoost : ringBoost;
      cl.post.setForcedOn(tagBoost > 0.10);
      cl.post.update(elapsed, safeEnv);
      const flick = 0.90 + 0.10 * Math.sin(elapsed * 4.8 + cl.phase);
      cl.poolMat.opacity = Math.min(0.56, (0.16 + lanternBright * 0.14 + tagBoost * 0.22) * flick);
    }

    swordManuals.update(elapsed);
    if (trialMuralPainting && typeof trialMuralPainting.update === 'function') {
      trialMuralPainting.update(elapsed, safeEnv);
      if (trialMuralPainting.lampMat && swordBoost > 0.02) {
        trialMuralPainting.lampMat.emissiveIntensity += swordBoost * 1.4;
      }
    }

    // 7. 高山霜草花丛、散落残页碎粒与螺旋星尘动态呼吸（零每帧对象分配）
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    flutterEnv.windStrength = Math.max(wind, sharedBoost > 0.05 ? 0.95 : 0.45);
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }

    // 8. 地面微交互光环脉动
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.85);
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    dustAnimators.length = 0;
    interactMarkers.length = 0;
    floatingStones.length = 0;
    carvedLanterns.length = 0;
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
