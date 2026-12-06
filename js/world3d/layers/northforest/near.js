/**
 * js/world3d/layers/northforest/near.js
 * 澄岚北林 · 雪松魔兽幽林（northforest）— 前景框景、中景建筑精修与林地融雪镜面层
 *
 * 严格遵循零 import、零新增 PointLight、零每帧 GC、不遮挡中央林径与四机位视锥铁律：
 *   - R2 电影级 HD-2D 前景框景（z >= walkBounds.maxZ + 0.6，严守画面极左右边角与上角）：
 *       * 盘根错节的苍老古松树干、裸露树根与斜探覆雪松枝（TubeGeometry + snowPine 多层松针冠）
 *       * 上方左右角垂挂晶莹棱柱冰凌簇（LatheGeometry 折射冷蓝清漆 MeshPhysicalMaterial + 月光微闪）
 *   - R3 中景林桥、古碑、石灯解积木化与可逆替换粗糙占位：
 *       * 寒霜爪痕碑后侧及古根溪桥东西桥头风化符文苍石拱架（H.createExtrudedGothicArch + PBR 粗石）
 *       * 古石界柱与风折树桠挂设澄岚公会警示巡林布条/褪色绳旗（H.createDrapedFabricBanner）
 *       * 可逆掩隐原场景 2 处低模十二面体前景黑灌与 5 座石灯粗糙方块芯，原位替换为高精雪松灌木与柔光暖灯芯
 *   - R4 林径 4 处有机融雪冰水倒影洼（H.createWetPuddleMirror，含主角踏水冰涟漪）
 *       + 古松、溪桥、石灯、爪痕碑、路标等全量接触阴影（H.createContactShadowDecal）
 *   - R7 穿林月色与寒雾冰青/银白双色微尘（H.createSunbeamDustMotes）与松枝风摆
 */

function sampleTerrainY(wx, wz) {
  const riverCx = 2.2 + Math.sin(wz * 0.13) * 0.65;
  const distRiver = Math.abs(wx - riverCx);
  let y = 0;
  if (distRiver < 4.5) {
    const t = Math.cos((distRiver / 4.5) * Math.PI * 0.5);
    y -= t * t * 0.74;
  }
  if (wz < -4.2) {
    const backH = Math.min(1, (-wz - 4.2) / 20);
    y += backH * backH * 2.6 + Math.sin(wx * 0.22 + wz * 0.18) * 0.28 * backH;
  } else if (wz > 3.6) {
    const fgT = Math.min(1, (wz - 3.6) / 10);
    y += fgT * 0.52 + Math.sin(wx * 0.35 + wz * 0.2) * 0.08 * fgT;
  }
  return y;
}

function sampleSurfaceY(wx, wz) {
  let y = sampleTerrainY(wx, wz);
  const onLeftTrail = wx >= -22.2 && wx <= -0.5 && wz >= -1.8 && wz <= 2.2;
  const onRightTrail = wx >= 5.1 && wx <= 23.6 && wz >= -1.6 && wz <= 2.2;
  if ((onLeftTrail || onRightTrail) && y < 0.011) y = 0.011;
  return y;
}

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** 光滑变径棱纹管道几何（零等粗黑橡皮管，支持树干根颈外扩与树根逐级收尖） */
function buildNearTaperedTube(THREE, tracker, curve, {
  tubularSegs = 16,
  radialSegs = 8,
  rStart = 0.40,
  rEnd = 0.14,
  baseFlare = 0.0,
  fluteAmp = 0.08,
  fluteFreq = 5,
  uvRepeatU = 2.0,
  uvRepeatV = 3.5,
  capEnd = false,
} = {}) {
  const segT = Math.max(4, Math.floor(tubularSegs));
  const segR = Math.max(5, Math.floor(radialSegs));
  const frames = curve.computeFrenetFrames(segT, false);
  const ringVerts = segR + 1;
  const positions = [];
  const uvs = [];
  const indices = [];
  const safeN = new THREE.Vector3(1, 0, 0);
  const safeB = new THREE.Vector3(0, 0, 1);

  for (let i = 0; i <= segT; i++) {
    const t = i / segT;
    const pt = curve.getPointAt(t);
    const nRaw = frames.normals[i];
    const bRaw = frames.binormals[i];
    const N = (nRaw && Number.isFinite(nRaw.x) && nRaw.lengthSq() > 1e-6) ? nRaw : safeN;
    const B = (bRaw && Number.isFinite(bRaw.x) && bRaw.lengthSq() > 1e-6) ? bRaw : safeB;
    const baseR = (rStart + (rEnd - rStart) * t) + baseFlare * Math.pow(Math.max(0, 1 - t * 3.0), 2.0);
    const safeR = Math.max(0.008, Number.isFinite(baseR) ? baseR : 0.05);

    for (let j = 0; j <= segR; j++) {
      const u = j / segR;
      const ang = u * Math.PI * 2;
      const flute = fluteAmp > 0 ? (1 + fluteAmp * Math.sin(ang * fluteFreq + t * 3.8) * (1 - t * 0.45)) : 1;
      const r = safeR * flute;
      const cx = -Math.cos(ang);
      const sy = Math.sin(ang);
      positions.push(
        pt.x + r * (cx * N.x + sy * B.x),
        pt.y + r * (cx * N.y + sy * B.y),
        pt.z + r * (cx * N.z + sy * B.z)
      );
      uvs.push(u * uvRepeatU, t * uvRepeatV);
    }
  }

  for (let i = 0; i < segT; i++) {
    for (let j = 0; j < segR; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const c = (i + 1) * ringVerts + (j + 1);
      const d = i * ringVerts + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  if (capEnd) {
    const cIdx = positions.length / 3;
    const p1 = curve.getPointAt(1);
    const baseRing = segT * ringVerts;
    positions.push(p1.x, p1.y, p1.z);
    uvs.push(0.5, 0.5);
    for (let j = 0; j < segR; j++) {
      indices.push(cIdx, baseRing + j, baseRing + j + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 柔和边缘羽化的贴地霜雪斑块贴图（替代生硬棉花糖雪球领圈，自然融入冻苔地表） */
function createFeatheredFrostApronTex(THREE, tracker, seed = 409) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);
  ctx.clearRect(0, 0, 256, 256);

  // 多重柔和偏心雪雾斑叠合
  for (let i = 0; i < 18; i++) {
    const a = rng() * Math.PI * 2;
    const d = rng() * 44;
    const cx = 128 + Math.cos(a) * d;
    const cy = 128 + Math.sin(a) * d;
    const rad = 42 + rng() * 58;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    g.addColorStop(0.0, 'rgba(222, 238, 252, 0.28)');
    g.addColorStop(0.55, 'rgba(182, 210, 232, 0.13)');
    g.addColorStop(1.0, 'rgba(160, 194, 220, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  // 细微雪粒肌理
  for (let i = 0; i < 220; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * 102;
    const fade = Math.max(0, 1 - d / 112);
    ctx.fillStyle = `rgba(235, 246, 255, ${(fade * (0.08 + rng() * 0.16)).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 1.5 + rng() * 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 北境古拱风化粗苍石 PBR 贴图套件（真实石块分缝 + 寒苔浸染 + 风化微裂纹 + 哑光粗石粗糙度，彻底告别光滑灰瓷橡皮泥感） */
function createWeatheredArchStonePbr(THREE, tracker) {
  const sz = 512;
  const c = makeSafeCanvas(sz, sz);
  const bc = makeSafeCanvas(sz, sz);
  const rc = makeSafeCanvas(sz, sz);
  if (!c || !bc || !rc) return null;
  const ctx = c.getContext('2d');
  const bctx = bc.getContext('2d');
  const rctx = rc.getContext('2d');
  if (!ctx || !bctx || !rctx) return null;

  const rng = makeSeededRng(70913);

  // 1. 深暗砂浆缝底色
  ctx.fillStyle = '#1f2933';
  ctx.fillRect(0, 0, sz, sz);
  bctx.fillStyle = '#242424';
  bctx.fillRect(0, 0, sz, sz);
  rctx.fillStyle = '#f2f2f2';
  rctx.fillRect(0, 0, sz, sz);

  // 2. 6 层交错砌筑的风化北境苍石块（带自然色差、崩边倒角、表面麻点）
  const rows = 6;
  const rowH = sz / rows;
  const drawWrappedRect = (target, x, y, w, h) => {
    for (let ox = -sz; ox <= sz; ox += sz) {
      if (x + ox + w < 0 || x + ox > sz) continue;
      target.fillRect(x + ox, y, w, h);
    }
  };

  for (let row = 0; row < rows; row++) {
    const cols = row % 2 === 0 ? 3 : 4;
    const baseW = sz / cols;
    const offset = (row % 2 === 1 ? baseW * 0.48 : baseW * 0.14) + (rng() - 0.5) * 18;
    const y0 = row * rowH + 3.5;
    const bh = rowH - 7.0;

    for (let col = 0; col < cols; col++) {
      const x0 = (col * baseW + offset) % sz;
      const bw = baseW - 7.5;
      const tone = Math.round(94 + (rng() - 0.5) * 26);
      const rCol = Math.max(62, Math.min(144, tone - 6));
      const gCol = Math.max(74, Math.min(158, tone + 6));
      const bCol = Math.max(88, Math.min(174, tone + 20));

      ctx.fillStyle = `rgb(${rCol},${gCol},${bCol})`;
      drawWrappedRect(ctx, x0, y0, bw, bh);

      // 冷月斜照石块顶缘与左侧微倒角银蓝亮唇（强化石拱块石立体层次，防黑成剪影）
      ctx.fillStyle = 'rgba(196, 218, 240, 0.26)';
      drawWrappedRect(ctx, x0 + 1, y0, bw - 2, 3.2);
      ctx.fillStyle = 'rgba(176, 202, 228, 0.16)';
      drawWrappedRect(ctx, x0, y0 + 3, 2.5, bh - 5);

      // 凹凸贴图石块隆起面 + 柔边倒角
      const bTone = Math.round(166 + (rng() - 0.5) * 34);
      bctx.fillStyle = `rgb(${bTone},${bTone},${bTone})`;
      drawWrappedRect(bctx, x0 + 2, y0 + 2, bw - 4, bh - 4);

      // 石面高粗糙度哑光基调（0.86 ~ 0.96）
      const rTone = Math.round(220 + rng() * 24);
      rctx.fillStyle = `rgb(${rTone},${rTone},${rTone})`;
      drawWrappedRect(rctx, x0, y0, bw, bh);

      // 块石内部矿物麻点与浅霜风化层理
      for (let k = 0; k < 28; k++) {
        const sx = (x0 + 4 + rng() * (bw - 8)) % sz;
        const sy = y0 + 3 + rng() * (bh - 6);
        const sw = 3 + rng() * 18;
        const sh = 2 + rng() * 8;
        const dark = rng() < 0.55;
        ctx.fillStyle = dark
          ? `rgba(18, 26, 36, ${(0.08 + rng() * 0.14).toFixed(3)})`
          : `rgba(166, 188, 208, ${(0.07 + rng() * 0.11).toFixed(3)})`;
        drawWrappedRect(ctx, sx, sy, sw, sh);
        bctx.fillStyle = dark ? 'rgba(84,84,84,0.22)' : 'rgba(210,210,210,0.16)';
        drawWrappedRect(bctx, sx, sy, sw, sh);
      }
    }
  }

  // 3. 沿水平石缝与石角自然浸染深寒苔藓与微霜渍（无缝环绕）
  for (let i = 0; i < 64; i++) {
    const mx = rng() * sz;
    const rowPick = Math.floor(rng() * rows);
    const my = (rowPick * rowH + (rng() - 0.5) * 18 + sz) % sz;
    const rad = 10 + rng() * 26;
    const isMoss = rng() < 0.72;
    for (let ox = -sz; ox <= sz; ox += sz) {
      for (let oy = -sz; oy <= sz; oy += sz) {
        const cx = mx + ox;
        const cy = my + oy;
        if (cx + rad < 0 || cx - rad > sz || cy + rad < 0 || cy - rad > sz) continue;
        const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, rad);
        if (isMoss) {
          g.addColorStop(0, 'rgba(34, 68, 56, 0.52)');
          g.addColorStop(0.55, 'rgba(28, 56, 48, 0.24)');
          g.addColorStop(1, 'rgba(28, 56, 48, 0)');
        } else {
          g.addColorStop(0, 'rgba(176, 198, 218, 0.28)');
          g.addColorStop(1, 'rgba(176, 198, 218, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 4. 风化微裂纹与纵向雨霜水痕
  ctx.lineCap = 'round';
  bctx.lineCap = 'round';
  for (let i = 0; i < 24; i++) {
    let px = rng() * sz;
    let py = rng() * sz;
    ctx.strokeStyle = 'rgba(16, 22, 30, 0.54)';
    ctx.lineWidth = 1.2 + rng() * 1.1;
    bctx.strokeStyle = 'rgba(24, 24, 24, 0.68)';
    bctx.lineWidth = 2.0;
    ctx.beginPath();
    bctx.beginPath();
    ctx.moveTo(px, py);
    bctx.moveTo(px, py);
    for (let s = 0; s < 5; s++) {
      px += (rng() - 0.5) * 26;
      py += 8 + rng() * 20;
      ctx.lineTo(px, py);
      bctx.lineTo(px, py);
    }
    ctx.stroke();
    bctx.stroke();
  }

  const map = tracker.tex(new THREE.CanvasTexture(c));
  const bumpMap = tracker.tex(new THREE.CanvasTexture(bc));
  const roughnessMap = tracker.tex(new THREE.CanvasTexture(rc));
  [map, bumpMap, roughnessMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(0.55, 0.55);
    t.anisotropy = 4;
    t.needsUpdate = true;
  });
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap, roughnessMap };
}

/** 有机暗镜融雪冰水洼（纯 2D 各向同性细涟漪反射 + 柔和霜边过渡 + 主角踏水同心涟漪，彻底消灭条形码蓝横纹！） */
function createIceMeltMirrorPuddle(THREE, tracker, {
  radiusX = 1.35,
  radiusZ = 0.68,
  color = 0x527ea8,
  opacity = 0.72,
  seed = 17,
  y = 0.022,
} = {}) {
  const g = new THREE.Group();
  const rng = makeSeededRng(seed * 613 + 17);

  const p1 = rng() * Math.PI * 2;
  const p2 = rng() * Math.PI * 2;
  const p3 = rng() * Math.PI * 2;
  const contourPts = [];
  const segs = 36;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const mod = 1.0
      + 0.18 * Math.cos(2 * a + p1)
      + 0.12 * Math.sin(3 * a + p2)
      + 0.07 * Math.cos(5 * a + p3);
    contourPts.push(new THREE.Vector2(Math.cos(a) * radiusX * mod, Math.sin(a) * radiusZ * mod));
  }

  const shape = new THREE.Shape();
  const lastPt = contourPts[contourPts.length - 1];
  shape.moveTo((lastPt.x + contourPts[0].x) * 0.5, (lastPt.y + contourPts[0].y) * 0.5);
  for (let i = 0; i < contourPts.length; i++) {
    const curr = contourPts[i];
    const next = contourPts[(i + 1) % contourPts.length];
    shape.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
  }
  shape.closePath();

  const puddleGeo = tracker.geo(new THREE.ShapeGeometry(shape, 16));
  puddleGeo.computeBoundingBox();
  const bb = puddleGeo.boundingBox;
  const spanX = Math.max(0.01, bb.max.x - bb.min.x);
  const spanY = Math.max(0.01, bb.max.y - bb.min.y);
  const uvAttr = puddleGeo.attributes.uv;
  const posAttr = puddleGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    uvAttr.setXY(i, (posAttr.getX(i) - bb.min.x) / spanX, (posAttr.getY(i) - bb.min.y) / spanY);
  }
  uvAttr.needsUpdate = true;
  puddleGeo.rotateX(-Math.PI * 0.5);

  // 底层微湿暗泥渗透边
  const dampRimMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x0b1420,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const dampRim = new THREE.Mesh(puddleGeo, dampRimMat);
  dampRim.scale.set(1.10, 1, 1.10);
  dampRim.position.y = y - 0.003;
  g.add(dampRim);

  const uniforms = {
    uTime: { value: 0 },
    uOpacity: { value: opacity },
    uRain: { value: 0 },
    uNight: { value: 1.0 },
    uDusk: { value: 0.0 },
    uSeed: { value: (seed % 97) * 0.37 },
    uTint: { value: new THREE.Color(color) },
    uRippleCenter: { value: new THREE.Vector2(0.5, 0.5) },
    uRippleAge: { value: 9.0 },
  };

  const puddleMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uRain;
      uniform float uNight;
      uniform float uDusk;
      uniform float uSeed;
      uniform vec3 uTint;
      uniform vec2 uRippleCenter;
      uniform float uRippleAge;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm2d(vec2 p) {
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        float v = 0.0;
        float amp = 0.52;
        for (int i = 0; i < 3; i++) {
          v += amp * vnoise(p);
          p = rot * p * 2.12 + vec2(3.7, 1.9);
          amp *= 0.48;
        }
        return v;
      }

      void main() {
        vec2 cUv = vUv - vec2(0.5);
        float radialD = length(cUv * 2.0);
        // 2D 有机扰动平滑羽化岸边（绝无硬边或蓝条纹）
        float shoreNoise = fbm2d(vUv * 5.2 + uSeed) * 0.24;
        float shoreMask = 1.0 - smoothstep(0.64, 0.98, radialD + shoreNoise - 0.10);
        if (shoreMask <= 0.005) discard;

        vec2 wp = vWorldPos.xz;
        float t = uTime * 0.45;
        // 各向同性 2D 缓动水波纹法线扰动（零 1D 水平条形码）
        float nA = fbm2d(wp * 2.2 + vec2(t * 0.35, -t * 0.28) + uSeed);
        float nB = fbm2d(wp * 4.1 + vec2(-t * 0.42, t * 0.31) - uSeed * 1.3);
        float rippleMod = (nA * 0.62 + nB * 0.38) - 0.5;

        // 踏水同心冰涟漪
        float stepWave = 0.0;
        if (uRippleAge < 1.35) {
          float rd = length(vUv - uRippleCenter);
          float front = uRippleAge * 0.42;
          float ring = exp(-pow((rd - front) * 24.0, 2.0)) * (1.0 - uRippleAge / 1.35);
          stepWave = ring * 0.55;
        }

        // 柔和菲涅尔暗镜反射：深幽墨蓝冰水底 -> 掠射角承接冷月银蓝天光与淡暖灯晕
        vec3 viewV = normalize(cameraPosition - vWorldPos);
        float fresnel = 0.16 + 0.84 * pow(1.0 - clamp(viewV.y, 0.0, 1.0), 2.8);

        vec3 deepWater = vec3(0.032, 0.068, 0.115);
        vec3 moonRefl = mix(vec3(0.32, 0.52, 0.74), uTint, 0.42);
        vec3 duskRefl = vec3(0.52, 0.44, 0.56);
        vec3 skyRefl = mix(moonRefl, duskRefl, uDusk * 0.45);

        // 柔和云月暗影倒影团块（2D 模糊块，无横线）
        float skyPatch = smoothstep(0.28, 0.82, fbm2d(wp * 0.95 + vec2(rippleMod * 0.45, rippleMod * 0.35)));
        vec3 col = mix(deepWater, skyRefl, clamp(fresnel * (0.42 + skyPatch * 0.48), 0.0, 0.82));

        // 冰缘极细浅霜凝晶（紧贴岸边 0.12 过渡带）
        float frostEdge = smoothstep(0.54, 0.84, radialD + shoreNoise - 0.08) * shoreMask;
        col = mix(col, vec3(0.68, 0.82, 0.94), frostEdge * 0.24);
        col += vec3(0.62, 0.82, 0.96) * stepWave;

        float rainGloss = 1.0 + uRain * 0.22;
        float alpha = clamp(shoreMask * uOpacity * (0.68 + fresnel * 0.32) * rainGloss, 0.0, 0.86);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const puddleMesh = new THREE.Mesh(puddleGeo, puddleMat);
  puddleMesh.position.y = y;
  puddleMesh.renderOrder = 2;
  g.add(puddleMesh);

  let lastElapsed = 0;
  function triggerRipple(localX = 0, localZ = 0) {
    uniforms.uRippleCenter.value.set(
      THREE.MathUtils.clamp(0.5 + localX / Math.max(0.5, radiusX * 2), 0.15, 0.85),
      THREE.MathUtils.clamp(0.5 + localZ / Math.max(0.5, radiusZ * 2), 0.15, 0.85)
    );
    uniforms.uRippleAge.value = 0.0;
  }

  function update(elapsed = 0, env = null) {
    const dtStep = Math.max(0, Math.min(0.1, elapsed - lastElapsed));
    lastElapsed = elapsed;
    uniforms.uTime.value = elapsed;
    if (uniforms.uRippleAge.value < 2.0) {
      uniforms.uRippleAge.value += dtStep;
    }
    if (env) {
      uniforms.uRain.value = typeof env.rainIntensity === 'number' ? env.rainIntensity : 0;
      uniforms.uNight.value = env.nightFactor ?? 1.0;
      uniforms.uDusk.value = env.duskFactor ?? 0.0;
    }
  }

  g.mesh = puddleMesh;
  g.material = puddleMat;
  g.uniforms = uniforms;
  g.triggerRipple = triggerRipple;
  g.update = update;
  return g;
}

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, texLib, meta, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'northforest_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || (meta && meta.walkBounds) || {
    minX: -20, maxX: 20, minZ: -2.4, maxZ: 2.8,
  };
  const fgEdgeZ = walkBounds.maxZ + 0.65; // 3.45

  // 共用 PBR 贴图引用（绝不传入 tracker.tex，所有权归 worldTex/texLib）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpCobble = (worldTex && worldTex.bumps && worldTex.bumps.cobble) || null;
  const bumpBark = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const roughBark = (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const barkLib = (texLib && texLib.darkBark) || null;

  // 核心共用材质（树皮绑定真实纹理且采用风化棕灰，告别纯黑橡皮管）
  const barkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: barkLib && barkLib.map ? 0x6b5646 : 0x3b2e24,
    map: (barkLib && barkLib.map) || null,
    normalMap: (barkLib && barkLib.normalMap) || null,
    bumpMap: !(barkLib && barkLib.normalMap) ? bumpBark : null,
    bumpScale: 0.034,
    roughnessMap: (barkLib && barkLib.roughnessMap) || roughBark,
    roughness: 0.91,
    metalness: 0.03,
  }));

  const archStonePbr = createWeatheredArchStonePbr(THREE, tracker);
  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: archStonePbr ? 0xc8d8e8 : 0x5c7288,
    map: archStonePbr ? archStonePbr.map : null,
    bumpMap: (archStonePbr && archStonePbr.bumpMap) || bumpAshlar,
    bumpScale: 0.052,
    roughnessMap: (archStonePbr && archStonePbr.roughnessMap) || roughAshlar,
    emissive: new THREE.Color(0x1b304b),
    emissiveIntensity: 0.24,
    roughness: 0.88,
    metalness: 0.04,
  }));

  const weatheredArchTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6a85a0,
    bumpMap: bumpIron,
    bumpScale: 0.024,
    emissive: new THREE.Color(0x203854),
    emissiveIntensity: 0.22,
    roughness: 0.56,
    metalness: 0.42,
  }));

  const mossStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2f4d46,
    bumpMap: bumpCobble,
    bumpScale: 0.028,
    roughness: 0.92,
    metalness: 0.02,
  }));

  const snowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6f2fc,
    roughness: 0.78,
    metalness: 0.02,
  }));

  const frostApronTex = createFeatheredFrostApronTex(THREE, tracker, 409);
  const frostApronMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: frostApronTex,
    color: 0xdfeefb,
    transparent: true,
    opacity: 0.82,
    roughness: 0.86,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2533,
    bumpMap: bumpIron,
    bumpScale: 0.018,
    roughnessMap: roughIron,
    roughness: 0.42,
    metalness: 0.84,
  }));

  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff6ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.36,
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
    transparent: true,
    opacity: 0.80,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const maskedOriginals = [];

  /* ==========================================================================
   * 【零】可逆掩隐原场景低模粗糙占位（仅掩隐可能残留的 z>=6 十二面体黑灌，
   *      不再对新版北欧石雕锻铁引路灯做任何重复叠壳！）
   * ========================================================================== */
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj) continue;

      if (
        obj.isMesh &&
        !obj.isInstancedMesh &&
        obj.geometry &&
        obj.geometry.type === 'DodecahedronGeometry' &&
        obj.position &&
        obj.position.z >= 6.0
      ) {
        maskedOriginals.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
        const fy = sampleTerrainY(obj.position.x, obj.position.z);
        const rep = H.createLayeredFoliageCluster(tracker, {
          variant: 'bush',
          style: 'snowPine',
          width: 2.35,
          height: 1.35,
          depth: 1.65,
          layers: 7,
          swayAmp: 0.042,
          seed: 910 + i,
          withShadow: false,
        });
        rep.position.set(obj.position.x, Math.max(0, fy) - 0.05, obj.position.z);
        group.add(rep);
        foliageAnimators.push(rep);
      }
    }
  }

  /* ==========================================================================
   * 【一】R2 电影级 HD-2D 前景框景（z >= walkBounds.maxZ + 0.65，严守画面极边缘与上角）
   *       严格留空中央林径与 hero/near/props/far 四机位中心视锥！
   * ========================================================================== */

  // 预构造车削有机晶莹棱柱冰凌几何（带自然融水波节，告别生硬光锥）
  const icicleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.016, 0.16),
    new THREE.Vector2(0.030, 0.34),
    new THREE.Vector2(0.025, 0.44),
    new THREE.Vector2(0.046, 0.66),
    new THREE.Vector2(0.042, 0.78),
    new THREE.Vector2(0.064, 0.94),
    new THREE.Vector2(0.072, 1.0),
    new THREE.Vector2(0.002, 1.0),
  ];
  const sharedIcicleGeo = tracker.geo(new THREE.LatheGeometry(icicleProfile, 6));
  sharedIcicleGeo.translate(0, -1.0, 0); // 顶缘锚于 y = 0 便于直接自树枝下垂

  function addHangingIcicleCluster(parent, branchCurve, count, seedOffset) {
    // 严格沿实心主木枝内中段 (u ∈ [0.14, 0.48]) 采样，顶面锚入粗木枝下腹，彻底杜绝最外缘叶尖凭空直垂无依托长冰棱！
    const cluster = new THREE.Group();
    const pt = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const t = i / Math.max(1, count - 1);
      const u = 0.14 + t * 0.34;
      branchCurve.getPoint(u, pt);
      const len = 0.22 + ((i * 37 + seedOffset * 13) % 7) * 0.034;
      const thick = 0.62 + ((i * 19 + seedOffset) % 4) * 0.10;
      const ic = new THREE.Mesh(sharedIcicleGeo, icicleMat);
      ic.position.set(pt.x, pt.y - 0.03, pt.z);
      ic.scale.set(thick, len, thick);
      ic.rotation.y = i * 0.85;
      cluster.add(ic);
    }
    parent.add(cluster);
  }

  function addForegroundAncientPine({ x, z, dirSign, height = 6.5, reach = 2.45, seedBase = 100 }) {
    const gy = Math.max(0, sampleTerrainY(x, z));
    const rootG = new THREE.Group();
    rootG.position.set(x, gy - 0.12, z);

    // 1. P0-7: 变径棱纹盘曲古松主干（根颈自然外扩 + 真实树皮纹理，彻底告别等粗纯黑橡皮管）
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(dirSign * 0.14, height * 0.32, -0.06),
      new THREE.Vector3(-dirSign * 0.06, height * 0.66, -0.14),
      new THREE.Vector3(dirSign * 0.20, height, -0.22),
    ]);
    const trunkMesh = new THREE.Mesh(
      buildNearTaperedTube(THREE, tracker, trunkCurve, {
        tubularSegs: 18,
        radialSegs: 9,
        rStart: 0.42,
        rEnd: 0.15,
        baseFlare: 0.18,
        fluteAmp: 0.10,
        fluteFreq: 6,
        uvRepeatU: 2.2,
        uvRepeatV: 4.5,
      }),
      barkMat
    );
    rootG.add(trunkMesh);

    // 2. 4 条逐级收尖盘曲古树根 + 分叉次级细根（紧扣冻土，零橡胶水管）
    for (let r = 0; r < 4; r++) {
      const ang = (dirSign > 0 ? -0.75 : Math.PI - 0.75) + r * 0.68;
      const p0 = new THREE.Vector3(Math.cos(ang) * 0.26, 0.96, Math.sin(ang) * 0.26);
      const p1 = new THREE.Vector3(Math.cos(ang + 0.14) * 0.88, 0.36, Math.sin(ang + 0.14) * 0.88);
      const p2 = new THREE.Vector3(Math.cos(ang - 0.06) * 1.56, -0.04, Math.sin(ang - 0.06) * 1.56);
      const rCurve = new THREE.CatmullRomCurve3([p0, p1, p2]);
      const rMesh = new THREE.Mesh(
        buildNearTaperedTube(THREE, tracker, rCurve, {
          tubularSegs: 12,
          radialSegs: 7,
          rStart: 0.165,
          rEnd: 0.024,
          fluteAmp: 0.07,
          fluteFreq: 4,
          uvRepeatU: 1.4,
          uvRepeatV: 2.6,
          capEnd: true,
        }),
        barkMat
      );
      rootG.add(rMesh);

      // 分叉次级小根须
      const forkAng = ang + (r % 2 === 0 ? 0.38 : -0.38);
      const fCurve = new THREE.CatmullRomCurve3([
        p1.clone(),
        new THREE.Vector3(p1.x + Math.cos(forkAng) * 0.42, 0.16, p1.z + Math.sin(forkAng) * 0.42),
        new THREE.Vector3(p1.x + Math.cos(forkAng) * 0.82, -0.06, p1.z + Math.sin(forkAng) * 0.82),
      ]);
      rootG.add(new THREE.Mesh(
        buildNearTaperedTube(THREE, tracker, fCurve, {
          tubularSegs: 8,
          radialSegs: 6,
          rStart: 0.078,
          rEnd: 0.015,
          capEnd: true,
        }),
        barkMat
      ));
    }

    // P1-1: 柔边羽化贴地霜雪斑裙（取代生硬白球领圈，自然融入树根冻苔）
    const frostApronGeo = tracker.geo(new THREE.PlaneGeometry(2.65, 2.35));
    frostApronGeo.rotateX(-Math.PI * 0.5);
    const frostApron = new THREE.Mesh(frostApronGeo, frostApronMat);
    frostApron.position.set(dirSign * 0.24, 0.14, -0.14);
    rootG.add(frostApron);

    // 3. 斜探入镜的覆雪松枝枢轴（变径弯枝 + 贴枝渐变雪脊 + 多层松针冠 + 晶莹冰凌）
    const boughPivot = new THREE.Group();
    boughPivot.position.set(dirSign * 0.16, height * 0.78, -0.18);

    const mainBranchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.28, 0.10),
      new THREE.Vector3(dirSign * reach * 0.38, 0.12, -0.05),
      new THREE.Vector3(dirSign * reach * 0.76, -0.18, -0.22),
      new THREE.Vector3(dirSign * reach, -0.36, -0.34),
    ]);
    boughPivot.add(new THREE.Mesh(
      buildNearTaperedTube(THREE, tracker, mainBranchCurve, {
        tubularSegs: 14,
        radialSegs: 7,
        rStart: 0.11,
        rEnd: 0.028,
        capEnd: true,
      }),
      barkMat
    ));

    // 贴合枝脊的渐细积雪带
    const snowBranchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * 0.12, 0.36, 0.08),
      new THREE.Vector3(dirSign * reach * 0.42, 0.20, -0.06),
      new THREE.Vector3(dirSign * reach * 0.78, -0.10, -0.22),
      new THREE.Vector3(dirSign * reach * 0.96, -0.28, -0.32),
    ]);
    boughPivot.add(new THREE.Mesh(
      buildNearTaperedTube(THREE, tracker, snowBranchCurve, {
        tubularSegs: 12,
        radialSegs: 6,
        rStart: 0.068,
        rEnd: 0.016,
        capEnd: true,
      }),
      snowCapMat
    ));

    // 多层手绘雪松松针冠簇（snowPine）
    const pineCanopyA = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.65,
      height: 1.65,
      depth: 1.55,
      layers: 8,
      swayAmp: 0.048,
      seed: seedBase + 1,
      withShadow: false,
    });
    pineCanopyA.position.set(dirSign * reach * 0.74, -0.04, -0.20);
    boughPivot.add(pineCanopyA);
    foliageAnimators.push(pineCanopyA);

    const pineCanopyB = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.05,
      height: 1.38,
      depth: 1.32,
      layers: 6,
      swayAmp: 0.052,
      seed: seedBase + 2,
      withShadow: false,
    });
    pineCanopyB.position.set(dirSign * reach * 0.34, 0.36, -0.06);
    boughPivot.add(pineCanopyB);
    foliageAnimators.push(pineCanopyB);

    // 垂挂冷绿覆霜松萝藤蔓
    const frostMossVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.15,
      height: 1.55,
      depth: 0.40,
      layers: 4,
      color: 0xaad4e6,
      swayAmp: 0.06,
      seed: seedBase + 3,
      withShadow: false,
    });
    frostMossVine.position.set(dirSign * reach * 0.62, -0.18, -0.26);
    boughPivot.add(frostMossVine);
    foliageAnimators.push(frostMossVine);

    // 实心粗木枝腹垂挂晶莹短冰棱簇（严禁悬于外缘叶尖之下）
    addHangingIcicleCluster(
      boughPivot,
      mainBranchCurve,
      5,
      seedBase
    );

    rootG.add(boughPivot);
    group.add(rootG);
    boughSwayers.push({ pivot: boughPivot, seed: seedBase * 0.61, dirSign });

    // 古松根底接触阴影
    const sh = H.createContactShadowDecal(tracker, {
      width: 3.1, depth: 2.5, opacity: 0.46, y: gy + 0.014, shape: 'oval', color: 0x0b1524,
    });
    sh.position.set(x, gy + 0.014, z);
    group.add(sh);
  }

  // P0-7: 重新校准前景框景古松（彻底移除切片右边缘并挡住 guideLanternSpecs[0] 的 x=-6.65 粗黑树干！
  //       仅在世界极左/极右翼外缘 x = -20.6 / +21.4 优雅框景，出生点 x=-12.6 与中央林桥视域 100% 畅通）
  addForegroundAncientPine({ x: -20.6, z: fgEdgeZ + 2.05, dirSign: 1, height: 6.45, reach: 2.35, seedBase: 310 });
  addForegroundAncientPine({ x: 21.4, z: fgEdgeZ + 2.05, dirSign: -1, height: 6.45, reach: 2.35, seedBase: 410 });

  // 外缘底角低矮覆雪雪松矮灌（严避主径与引导灯视野；frostBloom 降饱和为冷雪灰蓝）
  [
    { x: -17.4, z: fgEdgeZ + 1.15, style: 'snowPine', color: 0x9ab6cc, seed: 511 },
    { x: 17.6, z: fgEdgeZ + 1.15, style: 'frostBloom', color: 0x9ab6cc, seed: 512 },
  ].forEach((fb) => {
    const gy = Math.max(0, sampleTerrainY(fb.x, fb.z));
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: fb.style,
      color: fb.color,
      width: 1.48,
      height: 0.84,
      depth: 1.10,
      layers: 6,
      swayAmp: 0.04,
      seed: fb.seed,
      withShadow: false,
    });
    bush.position.set(fb.x, gy - 0.06, fb.z);
    group.add(bush);
    foliageAnimators.push(bush);
  });

  /* ==========================================================================
   * 【二】R3 中景林桥、古碑、石灯解积木化 + 澄岚公会警示巡林布条
   * ========================================================================== */

  // 1. 寒霜爪痕碑后方风化粗石苍拱 + 古根溪桥东西桥头古石界门（统一覆盖为石块分缝苔藓风化粗石 PBR，告别灰瓷橡皮泥感！）
  function addWeatheredForestArch({ x, z, ry, width, height, frameWidth, depth, accentColor, withPlinthDeep = true }) {
    const gy = Math.max(0, sampleSurfaceY(x, z));
    const ag = new THREE.Group();
    ag.position.set(x, gy - 0.04, z);
    ag.rotation.y = ry;

    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.60,
      color: 0x4f6174,
      accentColor,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    // 将默认光滑大理石/瓷面材质全部替换为带石块分缝、苔藓浸染与风化裂纹的粗石 PBR 材质！
    arch.traverse((obj) => {
      if (!obj || !obj.isMesh) return;
      if (obj.material === arch.stoneMat) {
        obj.material = weatheredStoneMat;
      } else {
        obj.material = weatheredArchTrimMat;
      }
      obj.castShadow = true;
      obj.receiveShadow = true;
    });
    ag.add(arch);

    // 双侧夯实地基石墩（向下延伸至 -0.34，适应坡地起伏杜绝任何悬空）
    const halfSpan = width * 0.5 + frameWidth * 0.5;
    for (const side of [-1, 1]) {
      if (withPlinthDeep) {
        const subPlinth = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(frameWidth + 0.32, 0.44, depth + 0.34)),
          weatheredStoneMat
        );
        subPlinth.position.set(side * halfSpan, -0.18, 0);
        subPlinth.receiveShadow = true;
        ag.add(subPlinth);
      }
      const mossLump = new THREE.Mesh(
        tracker.geo(new THREE.DodecahedronGeometry(0.24, 1)),
        mossStoneMat
      );
      mossLump.scale.set(1.15, 0.48, 1.05);
      mossLump.position.set(side * (halfSpan + 0.24), 0.08, 0.14);
      ag.add(mossLump);
    }

    group.add(ag);
  }

  // (a) 寒霜爪痕碑护卫苍石古拱（拓宽至 width:3.45 并后退至 z:-5.15，彻底消除与界碑 plinthA 12cm 互插，并与碑顶保持充足呼吸净空！）
  addWeatheredForestArch({
    x: -6.8, z: -5.15, ry: 0,
    width: 3.45, height: 5.56, frameWidth: 0.34, depth: 0.44,
    accentColor: 0x5c7c96,
  });
  // (b) 古根溪桥西桥头风化苍石界门（净跨拓至 3.64m 使 subPlinth 内缘 0.15±1.66 彻底退出桥墩枕木 ±1.64，零穿模！）
  addWeatheredForestArch({
    x: -1.55, z: 0.15, ry: Math.PI * 0.5,
    width: 3.64, height: 4.38, frameWidth: 0.28, depth: 0.38,
    accentColor: 0x5c7c96,
  });
  // (c) 古根溪桥东桥头风化苍石界门
  addWeatheredForestArch({
    x: 6.55, z: 0.15, ry: Math.PI * 0.5,
    width: 3.64, height: 4.38, frameWidth: 0.28, depth: 0.38,
    accentColor: 0x5c7c96,
  });

  // 2. P1-4: GPT 二次元动漫风澄岚巡林与北境霜纹垂旗（H.createHeraldicBannerMesh，锻铁支架 100% 垂直贴死石拱柱侧面正中，含矛头全幅零浮空零穿柱！）
  const bracketPlateGeo = tracker.geo(new THREE.BoxGeometry(0.06, 0.36, 0.16));
  const bracketArmGeo = tracker.geo(new THREE.BoxGeometry(0.70, 0.042, 0.042));
  const bracketStrutGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.52, 6));
  const bracketRingGeo = tracker.geo(new THREE.TorusGeometry(0.030, 0.009, 6, 12));
  bracketRingGeo.rotateY(Math.PI * 0.5);
  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';

  // 挂旗 0/1 同步贴死拓宽后退后的古碑拱左右柱外侧 (x=-8.865/-4.735, z=-5.15)；挂旗 2/3 贴死东西桥头北柱西/东侧面 (x=-1.74/+6.74, z=-1.81)
  // 墙板位于 ad*0.66 精准嵌入石柱面 ~2.5cm，横挑 0.66m 使含矛头旗杆半宽 (<=0.645m) 与石柱保持洁净净空零穿柱！
  const bannerSpecs = [
    { x: -9.50, y: 3.74, z: -5.15, ry: 0, anchorDir: 1, w: 0.60, h: 1.20, key: 'banner_asra_ice', fringe: false },
    { x: -4.10, y: 3.74, z: -5.15, ry: 0, anchorDir: -1, w: 0.60, h: 1.20, key: 'banner_asra_ice', fringe: false },
    { x: -2.38, y: 3.28, z: -1.81, ry: 0, anchorDir: 1, w: 0.56, h: 1.12, key: 'banner_chenglan_town', fringe: true },
    { x: 7.38, y: 3.28, z: -1.81, ry: 0, anchorDir: -1, w: 0.56, h: 1.12, key: 'banner_chenglan_town', fringe: true },
  ];
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const holder = new THREE.Group();
    holder.position.set(bs.x, bs.y, bs.z);
    holder.rotation.y = bs.ry;

    // 锻铁悬挑支架（墙板紧贴并微嵌入石柱侧面 + 横挑铁臂直连挂杆中心 + 斜撑接实墙板底端 + 套环锁住挂杆）
    const ad = bs.anchorDir;
    const plate = new THREE.Mesh(bracketPlateGeo, forgedIronMat);
    plate.position.set(ad * 0.66, -0.10, 0);
    const arm = new THREE.Mesh(bracketArmGeo, forgedIronMat);
    arm.position.set(ad * 0.33, 0.032, 0);
    const strut = new THREE.Mesh(bracketStrutGeo, forgedIronMat);
    strut.position.set(ad * 0.44, -0.10, 0);
    strut.rotation.z = ad * -1.04;
    const ring = new THREE.Mesh(bracketRingGeo, forgedIronMat);
    ring.position.set(0, 0.032, 0);
    holder.add(plate, arm, strut, ring);

    const b = useHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: bs.key,
          width: bs.w,
          height: bs.h,
          hemStyle: 'straight',
          pleats: 3,
          foldDepth: 0.046,
          withRod: true,
          withFringe: bs.fringe,
          withBrackets: false,
          goldColor: 0xd8b464,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: bs.w,
          height: bs.h,
          primaryColor: '#1e3f6e',
          accentColor: '#e6c276',
          emblem: 'crystal',
          swallowtail: false,
          fringe: bs.fringe,
          withRod: true,
          anchor: 'top',
        });
    holder.add(b);
    group.add(holder);
    bannerAnimators.push({ banner: b, phase: i * 1.12 });
  }

  // 2 处风折古松树桠独立巡林警示木杆 + GPT 二次元动漫长旗（严格保留木杆位置避让路灯与侦察石冢）
  const snagPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.065, 3.05, 7));
  const snagArmGeo = tracker.geo(new THREE.CylinderGeometry(0.025, 0.032, 0.72, 6));
  [
    { x: -15.05, z: -3.35, ry: 0.14, key: 'banner_chenglan_town' },
    { x: 13.25, z: -3.15, ry: -0.16, key: 'banner_wind_altar' },
  ].forEach((sp, idx) => {
    const gy = Math.max(0, sampleTerrainY(sp.x, sp.z));
    const pg = new THREE.Group();
    pg.position.set(sp.x, gy, sp.z);
    pg.rotation.y = sp.ry;

    const pole = new THREE.Mesh(snagPoleGeo, barkMat);
    pole.position.y = 1.50;
    pole.rotation.z = idx === 0 ? 0.05 : -0.05;
    const arm = new THREE.Mesh(snagArmGeo, barkMat);
    arm.rotation.z = Math.PI * 0.5;
    arm.position.set(0.28, 2.74, 0.04);
    pg.add(pole, arm);

    const b = useHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: sp.key,
          width: 0.54,
          height: 1.08,
          hemStyle: 'straight',
          pleats: 3,
          foldDepth: 0.042,
          withRod: true,
          withFringe: false,
          withBrackets: false,
          goldColor: 0xd8b464,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: 0.54,
          height: 1.08,
          primaryColor: '#1f4e5f',
          accentColor: '#e2be68',
          emblem: 'crest',
          swallowtail: false,
          fringe: false,
          withRod: true,
          anchor: 'top',
        });
    b.position.set(0.32, 2.70, 0.06);
    pg.add(b);
    pg.add(H.createContactShadowDecal(tracker, { width: 0.96, depth: 0.96, opacity: 0.40 }));
    group.add(pg);
    bannerAnimators.push({ banner: b, phase: 4.5 + idx * 1.4 });
  });

  /* ==========================================================================
   * 【三】R4 P0-5: 冻林 4 处有机暗镜融雪冰水洼（纯 2D 平滑涟漪反射，彻底消灭条形码蓝横纹）
   * ========================================================================== */
  const puddleConfigs = [
    { x: -4.45, z: -0.35, rx: 1.44, rz: 0.74, col: 0x5284b4, baseOp: 0.72, seed: 17 },
    { x: -12.15, z: -1.78, rx: 1.24, rz: 0.58, col: 0x4b7ba8, baseOp: 0.68, seed: 29 },
    { x: 8.05, z: -1.55, rx: 1.24, rz: 0.56, col: 0x5488b8, baseOp: 0.70, seed: 43 },
    { x: 13.45, z: -0.35, rx: 1.42, rz: 0.74, col: 0x4e9694, baseOp: 0.70, seed: 61 },
  ];

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const py = sampleSurfaceY(pc.x, pc.z);
    const puddle = createIceMeltMirrorPuddle(THREE, tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      opacity: pc.baseOp,
      seed: pc.seed,
      y: 0.022,
    });
    puddle.position.set(pc.x, py, pc.z);
    puddle.visible = false;
    if (puddle.uniforms && puddle.uniforms.uOpacity) {
      puddle.uniforms.uOpacity.value = 0;
    }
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

  /* ==========================================================================
   * 【四】R4 既有全部核心地标接触阴影扎根（同步校准后的古松、北欧路灯、侦察石冢、路标坐标）
   * ========================================================================== */
  function addGroundedShadow(x, z, w, d, opacity = 0.44, shape = 'oval') {
    const gy = Math.max(-0.08, sampleSurfaceY(x, z));
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y: gy + 0.012,
      shape,
      color: 0x0a1424,
    });
    sh.position.set(x, gy + 0.012, z);
    group.add(sh);
  }

  // 4 棵盘根古松巨树（与 northforest.js ancientSpecs 严格对齐）
  [[-10.95, -7.15], [-1.9, -5.65], [12.8, -6.2], [-17.2, -5.55]].forEach(([tx, tz]) => {
    addGroundedShadow(tx, tz, 4.9, 4.3, 0.46, 'oval');
  });
  // 中景临道多树种高树（与调整后坐标严格对齐）
  [[-17.4, -7.8], [9.8, -9.6], [16.4, -6.4], [19.0, -5.2], [22.6, -5.4]].forEach(([tx, tz]) => {
    addGroundedShadow(tx, tz, 3.2, 2.8, 0.40, 'oval');
  });
  // 寒霜爪痕界碑 & 拓宽后退后的护卫拱柱
  addGroundedShadow(-6.8, -4.2, 3.4, 2.2, 0.50, 'rect');
  addGroundedShadow(-6.8, -5.15, 4.5, 1.4, 0.42, 'rect');
  // 5 座北欧哥特石雕锻铁引路灯（与 northforest.js lanternSpecs 严格对齐，lanternSpecs[3] 同步东移至 9.60,-2.55）
  [[-13.8, -2.25], [-8.35, -1.95], [-3.35, -1.95], [9.60, -2.55], [15.6, -2.35]].forEach(([lx, lz]) => {
    addGroundedShadow(lx, lz, 1.42, 1.42, 0.44, 'oval');
  });
  // 侦察石冢辅助外晕、公会挂灯、发光寒雾草（同步微东移后坐标）
  addGroundedShadow(-10.8, -2.35, 2.35, 2.15, 0.22, 'oval');
  addGroundedShadow(-16.6, -3.1, 1.35, 1.35, 0.42, 'oval');
  addGroundedShadow(-0.65, -2.9, 1.65, 1.45, 0.36, 'oval');
  // 溪桥东西苍石界门双柱（西桥头同步东移至 x=-1.55）
  [[-1.55, -1.72], [-1.55, 2.02], [6.55, -1.72], [6.55, 2.02]].forEach(([px, pz]) => {
    addGroundedShadow(px, pz, 1.35, 1.35, 0.44, 'rect');
  });
  // 2 座整合后的雕塑感木箭指路牌
  [[-18.8, -0.35], [17.9, -2.55]].forEach(([sx, sz]) => {
    addGroundedShadow(sx, sz, 1.35, 1.35, 0.40, 'oval');
  });

  /* ==========================================================================
   * 【五】R7 穿林月色与寒雾冰青/银白双色浮尘（H.createSunbeamDustMotes）
   *       + 轻量化 GPU 林间飘叶与萤火微光层（0 每帧 GC、0 PointLight，严格限高 y < 5.5 不越明月）
   * ========================================================================== */
  const dustConfigs = [
    {
      x: -10.8, y: 3.1, z: -1.8, rz: -0.20,
      opts: { count: 52, width: 6.4, height: 5.0, depth: 4.2, colors: [0xbae6fd, 0xe0f2fe, 0x38bdf8, 0xf8fafc], size: 20, opacity: 0.68, speed: 0.28, seed: 701 },
    },
    {
      x: -6.5, y: 3.5, z: -3.4, rz: -0.18,
      opts: { count: 56, width: 6.2, height: 5.4, depth: 4.0, colors: [0x7dd3fc, 0xe0f2fe, 0x6ee7b7, 0xf8fafc], size: 21, opacity: 0.72, speed: 0.30, seed: 702 },
    },
    {
      x: 2.2, y: 3.3, z: -1.2, rz: -0.16,
      opts: { count: 72, width: 8.6, height: 5.4, depth: 4.8, colors: [0xbae6fd, 0x38bdf8, 0xe0f2fe, 0xffe9a8], size: 21, opacity: 0.74, speed: 0.32, seed: 703 },
    },
    {
      x: 16.4, y: 3.2, z: -1.2, rz: -0.14,
      opts: { count: 64, width: 7.8, height: 5.2, depth: 4.4, colors: [0x6ee7b7, 0xa7f3d0, 0xbae6fd, 0xfef9c3], size: 21, opacity: 0.72, speed: 0.32, seed: 704 },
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

  // 轻量化 GPU 幽林飘叶与香槟金/冰青萤火微光（76 粒，严限 y ∈ [0.35, 5.45] 绝不侵入高空冷月）
  const nfMoteCount = 76;
  const nfPos = new Float32Array(nfMoteCount * 3);
  const nfCol = new Float32Array(nfMoteCount * 3);
  const nfSeed = new Float32Array(nfMoteCount * 3);
  const nfLeafPal = [
    [0.88, 0.74, 0.38], // 白桦霜金叶
    [0.78, 0.32, 0.24], // 高寒丹红枫叶
    [0.98, 0.86, 0.52], // 香槟金萤火
    [0.48, 0.92, 0.84], // 秘境冰青萤火
  ];
  let nfRngS = 60923;
  const nfRand = () => {
    nfRngS = (nfRngS * 1664525 + 1013904223) >>> 0;
    return nfRngS / 4294967296;
  };
  for (let i = 0; i < nfMoteCount; i++) {
    nfPos[i * 3] = -20.5 + nfRand() * 41.0;
    nfPos[i * 3 + 1] = 0.45 + nfRand() * 4.55;
    nfPos[i * 3 + 2] = -6.8 + nfRand() * 9.0;
    const isFirefly = i % 5 >= 2; // 60% 幽林萤火微光 + 40% 白桦/红枫慢飘残叶
    const pal = isFirefly ? nfLeafPal[2 + (i % 2)] : nfLeafPal[i % 2];
    nfCol[i * 3] = pal[0];
    nfCol[i * 3 + 1] = pal[1];
    nfCol[i * 3 + 2] = pal[2];
    nfSeed[i * 3] = nfRand() * 6.2831;
    nfSeed[i * 3 + 1] = 0.22 + nfRand() * 0.40;
    nfSeed[i * 3 + 2] = isFirefly ? 0.0 : 1.0;
  }
  const forestAmbientGeo = tracker.geo(new THREE.BufferGeometry());
  forestAmbientGeo.setAttribute('position', new THREE.BufferAttribute(nfPos, 3));
  forestAmbientGeo.setAttribute('aColor', new THREE.BufferAttribute(nfCol, 3));
  forestAmbientGeo.setAttribute('aSeed', new THREE.BufferAttribute(nfSeed, 3));
  const forestAmbientMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.25 },
      uOpacity: { value: 0.78 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute vec3 aSeed;
      uniform float uTime;
      uniform float uWind;
      varying vec3 vColor;
      varying float vKind;
      varying float vSpin;
      varying float vAlpha;
      void main() {
        float ph = aSeed.x;
        float spd = aSeed.y;
        vKind = aSeed.z;
        vec3 p = position;
        if (vKind > 0.5) {
          float fall = mod(uTime * (0.30 + spd * 0.36) + ph, 5.0);
          p.y = 5.35 - fall;
          p.x += sin(uTime * (0.72 + spd) + ph) * (0.65 + uWind * 0.75);
          p.z += cos(uTime * (0.60 + spd * 0.7) + ph * 1.4) * 0.42;
          vSpin = uTime * (1.5 + spd * 1.8) + ph;
          vAlpha = smoothstep(0.30, 0.95, p.y) * smoothstep(5.35, 4.45, p.y) * 0.72;
        } else {
          p.x += sin(uTime * (0.48 + spd * 0.6) + ph) * 0.68;
          p.y += sin(uTime * (0.76 + spd * 0.5) + ph * 1.6) * 0.42;
          p.z += cos(uTime * (0.44 + spd * 0.5) + ph * 1.2) * 0.48;
          p.y = clamp(p.y, 0.35, 5.20);
          vSpin = 0.0;
          float pulse = 0.32 + 0.68 * pow(0.5 + 0.5 * sin(uTime * (1.6 + spd * 2.2) + ph * 2.3), 1.8);
          vAlpha = pulse * 0.88;
        }
        vColor = aColor;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        float basePt = vKind > 0.5 ? 10.5 : 11.5;
        gl_PointSize = clamp(basePt * (14.0 / max(-mvPosition.z, 2.0)), 2.5, 16.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vKind;
      varying float vSpin;
      varying float vAlpha;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float alpha = 0.0;
        vec3 outCol = vColor;
        if (vKind > 0.5) {
          float cs = cos(vSpin);
          float sn = sin(vSpin);
          vec2 ruv = vec2(uv.x * cs - uv.y * sn, uv.x * sn + uv.y * cs);
          float leafMask = length(vec2(ruv.x * 1.45, ruv.y * 2.40 + abs(ruv.x) * 0.52));
          alpha = smoothstep(0.52, 0.24, leafMask);
        } else {
          float d = length(uv);
          float core = exp(-d * d * 34.0);
          float halo = exp(-d * d * 9.5) * 0.46;
          alpha = clamp(core + halo, 0.0, 1.0);
          outCol = mix(vColor, vec3(1.0, 0.99, 0.94), core * 0.55);
        }
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(outCol, alpha * vAlpha * uOpacity);
      }
    `,
  }));
  const forestAmbientPoints = new THREE.Points(forestAmbientGeo, forestAmbientMat);
  forestAmbientPoints.name = 'northforest_drifting_leaves_and_fireflies';
  forestAmbientPoints.frustumCulled = false;
  forestAmbientPoints.renderOrder = 4;
  group.add(forestAmbientPoints);

  /* ==========================================================================
   * 【六】实时更新循环 update(dt, elapsed, env)（零堆分配）与完整释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.25;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const fog = typeof safeEnv.fogDensity === 'number' ? safeEnv.fogDensity : 0.85;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor ?? 1.0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 垂挂晶莹冰凌随月光与寒雾魔光微微闪耀
    icicleMat.emissiveIntensity = 0.22 + night * 0.24 + lightning * 0.85
      + Math.sin(elapsed * 2.15) * 0.08 + Math.cos(elapsed * 3.9) * 0.04;

    // 2. 前景松枝、多层雪松松针冠与垂挂松萝随林风轻摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.012 + wind * 0.028;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.05 + wind * 1.25) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.78 + bs.seed) * boughAmp * 0.42;
    }

    // 3. 澄岚公会警示巡林布条与褪色绳旗风动
    const bannerStr = 0.45 + wind * 1.55;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStr);
    }

    // 4. 4 处有机暗镜融雪冰水洼：联动雨雾与主角踏水同心冰涟漪
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    const weatherStr = String(safeEnv.weather || '').toLowerCase();
    const isWet = weatherStr !== 'clear' && rain >= 0.05;
    const wetBlend = isWet ? Math.min(1, (rain - 0.04) / 0.42) : 0;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.visible = isWet;
      if (!isWet) {
        if (pe.puddle.uniforms && pe.puddle.uniforms.uOpacity) {
          pe.puddle.uniforms.uOpacity.value = 0;
        }
        continue;
      }
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.uniforms && pe.puddle.uniforms.uOpacity) {
        pe.puddle.uniforms.uOpacity.value = Math.min(0.82, pe.baseOp * (0.76 + rain * 0.28 + fog * 0.08) * wetBlend);
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.42) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.88) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 5. 穿林月色寒雾双色浮尘 + 幽林飘叶萤火微光
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
    forestAmbientMat.uniforms.uTime.value = elapsed;
    forestAmbientMat.uniforms.uWind.value = wind;
    forestAmbientMat.uniforms.uOpacity.value = Math.min(0.88, 0.58 + night * 0.22 + dusk * 0.10);
  }

  function dispose() {
    for (let i = 0; i < maskedOriginals.length; i++) {
      try {
        maskedOriginals[i].obj.visible = maskedOriginals[i].prevVisible;
      } catch (_) {}
    }
    maskedOriginals.length = 0;
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
