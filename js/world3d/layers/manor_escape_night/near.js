/**
 * js/world3d/layers/manor_escape_night/near.js
 * 转折点 · 逃亡雪夜与火光庄园（manor_escape_night）— 前景框景与中景地貌精修层（R2 + R3 + R4 + R6 + R7）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、零每帧 GC 与四机位零遮挡铁律：
 *   - R2 前景电影级框景（z > walkBounds.maxZ = 3.0）：左右对称暴雪压折断枝雪松、锯齿挂雪枯枝、
 *        低矮残损雪地木栅栏（InstancedMesh 合批）、前景斜掠暖橙火星与风雪丝带；严留中央雪径与四机位视野。
 *   - R3 中景石构解积木化：为密道岩门与庄园外围断壁叠加风化哥特尖拱石框（H.createExtrudedGothicArch）、
 *        PBR ashlar 凹凸/粗糙度贴图、积雪压檐与半透明冰凌，中轴火光庄园视野完全畅通。
 *   - R4 地坪、半冻黑冰水洼与接触阴影：4 处黑冰融雪水洼（H.createWetPuddleMirror，冷月蓝与远火橙双色微映 +
 *        踏水涟漪）、雪辙路缘石修边，以及全场景松树/巨石/石碑/断木/出口接触阴影彻底去悬浮。
 *   - R6 & R7 猎猎作响的深蓝残旗、低矮覆雪冷杉灌丛、双色雪沫/火星体积光尘。
 */

function sampleGroundY(wx, wz) {
  let y = 0;
  if (wz < -2.65) {
    const d = -2.65 - wz;
    const viewNotch = Math.exp(-Math.pow((wx - 1.8) / 6.8, 2));
    y += Math.min(2.6, d * 0.24) * (1.0 - viewNotch * 0.72);
    if (wz < -6.2) y -= (-6.2 - wz) * 0.18 * viewNotch;
  } else if (wz > 3.25) {
    y += Math.min(1.4, (wz - 3.25) * 0.22);
  }
  if (wx < -19.6) {
    y += Math.min(3.8, (-19.6 - wx) * 0.42);
  }
  const pathMask = (wz >= -2.55 && wz <= 3.15 && wx >= -19.5 && wx <= 19.6) ? 0.1 : 1.0;
  y += (Math.sin(wx * 0.38 + wz * 0.55) * 0.14 + Math.cos(wx * 0.82 - wz * 0.45) * 0.07) * pathMask;
  return y;
}

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 构建连续平滑渐细树干/枝干几何（Bishop 平行传输标架、底部板根扩张与树皮纵沟，杜绝双圆柱阶梯接缝）
 */
function buildTaperedBarkSplineGeo(THREE, curve, rStart, rEnd, tubularSegs = 14, radialSegs = 10, rootFlare = 0, seedPhase = 0) {
  const tSegs = Math.max(4, tubularSegs);
  const rSegs = Math.max(6, radialSegs);
  const ringVerts = rSegs + 1;
  const rings = tSegs + 1;
  const positions = new Float32Array((rings * ringVerts + 1) * 3);
  const uvs = new Float32Array((rings * ringVerts + 1) * 2);
  const indices = [];

  const P = new THREE.Vector3();
  const T = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const lastP = new THREE.Vector3();
  const lastT = new THREE.Vector3(0, 1, 0);
  const curveLen = Math.max(0.2, curve.getLength());
  const uvScaleV = curveLen / Math.max(0.18, rStart * Math.PI * 2);

  for (let i = 0; i <= tSegs; i++) {
    const t = i / tSegs;
    curve.getPoint(t, P);
    curve.getTangent(t, T);
    if (T.lengthSq() < 1e-10) T.set(0, 1, 0);
    else T.normalize();

    if (i === 0) {
      if (Math.abs(T.y) < 0.92) tmp.set(0, 1, 0);
      else tmp.set(1, 0, 0);
      N.crossVectors(tmp, T).normalize();
      B.crossVectors(T, N).normalize();
    } else {
      N.addScaledVector(T, -N.dot(T));
      if (N.lengthSq() < 1e-10) {
        if (Math.abs(T.y) < 0.92) tmp.set(0, 1, 0);
        else tmp.set(1, 0, 0);
        N.crossVectors(tmp, T).normalize();
      } else {
        N.normalize();
      }
      B.crossVectors(T, N).normalize();
    }

    if (i === tSegs) {
      lastP.copy(P);
      lastT.copy(T);
    }

    const baseR = rStart * Math.pow(Math.max(0.05, rEnd / rStart), Math.pow(t, 0.9));
    for (let j = 0; j <= rSegs; j++) {
      const u = j / rSegs;
      const theta = u * Math.PI * 2;
      let rad = baseR * (1.0 + 0.04 * Math.sin(t * Math.PI * 3.0 + seedPhase));
      if (rootFlare > 0 && t < 0.34) {
        const ft = 1.0 - t / 0.34;
        const lobe = 0.5 + 0.5 * Math.cos(theta * 5.0 + seedPhase);
        rad *= 1.0 + rootFlare * ft * ft * ft * (0.45 + 0.85 * lobe);
      }
      const furrow = Math.sin(theta * 6.0 + t * 2.2 + seedPhase) * 0.045;
      rad = Math.max(0.006, rad * (1.0 + furrow));

      const c = Math.cos(theta);
      const s = Math.sin(theta);
      const vi = i * ringVerts + j;
      positions[vi * 3] = P.x + (N.x * c + B.x * s) * rad;
      positions[vi * 3 + 1] = P.y + (N.y * c + B.y * s) * rad;
      positions[vi * 3 + 2] = P.z + (N.z * c + B.z * s) * rad;
      uvs[vi * 2] = u;
      uvs[vi * 2 + 1] = t * uvScaleV;
    }
  }

  for (let i = 0; i < tSegs; i++) {
    for (let j = 0; j < rSegs; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const c = (i + 1) * ringVerts + (j + 1);
      const d = i * ringVerts + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const tipIdx = rings * ringVerts;
  positions[tipIdx * 3] = lastP.x + lastT.x * Math.min(rEnd * 0.6, 0.06);
  positions[tipIdx * 3 + 1] = lastP.y + lastT.y * Math.min(rEnd * 0.6, 0.06);
  positions[tipIdx * 3 + 2] = lastP.z + lastT.z * Math.min(rEnd * 0.6, 0.06);
  uvs[tipIdx * 2] = 0.5;
  uvs[tipIdx * 2 + 1] = uvScaleV;
  const lastStart = tSegs * ringVerts;
  for (let j = 0; j < rSegs; j++) {
    indices.push(lastStart + j, tipIdx, lastStart + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 构建贴地柔和风吹哑光雪坡环裙 / 贴合石檐垂雪帽（零光滑球蛋）
 */
function createMatteSnowCollarGeo(THREE, seed, rx, rz, h = 0.16) {
  const geo = new THREE.PlaneGeometry(rx * 2, rz * 2, 14, 14);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / rx;
    const nz = z / rz;
    const r2 = nx * nx + nz * nz;
    const ang = Math.atan2(nz, nx);
    const asym = 1.0 + 0.15 * Math.sin(ang * 2.0 + seed) + 0.08 * Math.cos(ang * 3.0 - seed);
    const mound = Math.max(0, 1.0 - r2 / (asym * asym));
    pos.setY(i, -0.02 + Math.pow(mound, 1.55) * h);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createOverhangingSnowCapGeo(THREE, width, depth, thickness = 0.16, seed = 1.0) {
  const geo = new THREE.BoxGeometry(width + 0.12, thickness, depth + 0.12, 10, 3, 10);
  const pos = geo.attributes.position;
  const hw = (width + 0.12) * 0.5;
  const hd = (depth + 0.12) * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ax = Math.min(1, Math.abs(x) / Math.max(0.01, hw));
    const az = Math.min(1, Math.abs(z) / Math.max(0.01, hd));
    const edge = Math.max(ax, az);
    const drift = Math.sin(x * 3.6 + seed) * 0.022 + Math.cos(z * 4.1 - seed) * 0.018;
    if (y > 0) {
      // 顶面自然微拱并向迎风侧倾斜，边缘收薄
      const crown = (1.0 - edge * edge) * thickness * 0.42;
      pos.setY(i, y + crown + drift - edge * edge * thickness * 0.35);
    } else {
      // 下缘形成贴檐微垂雪唇（自然覆盖石檐，绝不鼓成圆面包）
      const lip = edge > 0.72 ? -0.038 * (edge - 0.72) / 0.28 * (0.65 + 0.35 * Math.sin(x * 7.5 + z * 6.0 + seed)) : 0;
      pos.setY(i, y + lip);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createAngularCurbSlateGeo(THREE, seed = 13.7) {
  // P0-3：自然棱角风化薄石片（彻底替换光滑圆球黑豆！）
  const raw = new THREE.IcosahedronGeometry(0.42, 1);
  const geo = raw.index && raw.toNonIndexed ? raw.toNonIndexed() : raw;
  if (geo !== raw) raw.dispose();
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const n = 0.85 + Math.abs(Math.sin(x * 5.1 + seed) * Math.cos(z * 4.3 - seed)) * 0.34;
    x *= n;
    z *= n * 0.78;
    y = y < -0.10 ? -0.10 + (y + 0.10) * 0.2 : y * 0.42 * n;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createBeveledFenceSnowGeo(THREE, seed = 5.4) {
  // P0-3 + P1-4：替换木栅栏上的 SphereGeometry 塑料球雪帽，改为不规则多面起伏压雪块
  const geo = new THREE.BoxGeometry(1.0, 1.0, 1.0, 5, 2, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const edge = Math.max(Math.abs(x) * 2.0, Math.abs(z) * 2.0);
    const wave = Math.sin(x * 6.8 + seed) * 0.14 + Math.cos(z * 7.2 - seed) * 0.10;
    if (y > 0) {
      y = y * (1.0 - edge * edge * 0.45) + wave;
    } else {
      y = y - (edge > 0.7 ? 0.16 * (0.5 + 0.5 * Math.sin(x * 9.0 + seed)) : 0);
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createChamferedStoneGeo(THREE, w, h, d, bevel = 0.025) {
  const b = Math.min(bevel, w * 0.22, h * 0.22, d * 0.22);
  const iw = Math.max(0.01, w - b * 2);
  const ih = Math.max(0.01, h - b * 2);
  const id = Math.max(0.01, d - b * 2);
  const hw = iw * 0.5;
  const hh = ih * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: id,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.translate(0, 0, -id * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function createFacetedTimberPostGeo(THREE) {
  const profile = [
    new THREE.Vector2(0.002, -0.50),
    new THREE.Vector2(0.088, -0.50),
    new THREE.Vector2(0.084, -0.20),
    new THREE.Vector2(0.076, 0.34),
    new THREE.Vector2(0.080, 0.38),
    new THREE.Vector2(0.068, 0.42),
    new THREE.Vector2(0.066, 0.46),
    new THREE.Vector2(0.028, 0.50),
    new THREE.Vector2(0.002, 0.515),
  ];
  const geo = new THREE.LatheGeometry(profile, 8);
  geo.rotateY(Math.PI / 8);
  geo.computeVertexNormals();
  return geo;
}

/**
 * P1-3 + P0-7：定制有机不规则半冻黑冰水洼（多八度 FBM 域扭曲有机轮廓 + 微冰裂纹 + 深蓝冰底 +
 * 迎火侧暖琥珀/橙红流动倒影，彻底告别规整椭圆贴纸白边与任何下雨白环扩散涟漪！）
 */
function createOrganicBlackIcePuddle(THREE, tracker, { x, z, rx, rz, baseOp = 0.84, fireBias = 0.52, seed = 19 }) {
  const spanX = rx * 2.45;
  const spanZ = rz * 2.45;
  const geo = tracker.geo(new THREE.PlaneGeometry(spanX, spanZ, 22, 14));
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  const baseGy = sampleGroundY(x, z);
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const lz = pos.getZ(i);
    const gy = sampleGroundY(x + lx, z + lz);
    pos.setY(i, (gy - baseGy) + 0.019);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seed * 1.37 },
      uBaseOpacity: { value: baseOp },
      uFireBias: { value: fireBias },
      uFirePulse: { value: 0.9 },
      uNight: { value: 0.85 },
      uStepGlow: { value: 0.0 },
      uStepPos: { value: new THREE.Vector2(0.0, 0.0) },
    },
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
      uniform float uSeed;
      uniform float uBaseOpacity;
      uniform float uFireBias;
      uniform float uFirePulse;
      uniform float uNight;
      uniform float uStepGlow;
      uniform vec2 uStepPos;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7) + uSeed);
        p += dot(p, p + 34.5);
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
        for (int i = 0; i < 3; i++) {
          v += a * vnoise(p);
          p = p * 2.07 + vec2(1.7, -1.3);
          a *= 0.5;
        }
        return v;
      }

      // 细微冰面折线裂纹距离场（Voronoi 细胞脊）
      float iceCrack(vec2 p) {
        vec2 n = floor(p);
        vec2 f = fract(p);
        float d1 = 8.0;
        float d2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(19.3, 7.1)));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < d1) {
              d2 = d1;
              d1 = d;
            } else if (d < d2) {
              d2 = d;
            }
          }
        }
        float edgeDist = sqrt(d2) - sqrt(d1);
        return 1.0 - smoothstep(0.007, 0.036, edgeDist);
      }

      void main() {
        vec2 q = (vUv - 0.5) * 2.0; // -1 .. +1
        // 域扭曲有机边缘噪波（彻底消除任何规整椭圆与贴纸白边！）
        vec2 warp = vec2(
          fbm(q * 2.4 + vec2(uSeed * 0.3, 1.2)),
          fbm(q * 2.4 + vec2(-2.1, uSeed * 0.5))
        ) - 0.5;
        vec2 qOrg = q + warp * 0.44;
        float ang = atan(qOrg.y, qOrg.x);
        float lobe = 0.74
          + 0.13 * sin(ang * 2.0 + uSeed)
          + 0.09 * cos(ang * 3.0 - uSeed * 1.4)
          + 0.06 * sin(ang * 5.0 + uSeed * 0.7);
        float dist = length(qOrg) / lobe;

        // 柔和自然融雪冰缘羽化
        float bodyMask = 1.0 - smoothstep(0.74, 1.00, dist);
        if (bodyMask < 0.004) discard;

        // 清晰深邃的黑冰深海蓝底色 + 中心更深邃
        float depthFrac = smoothstep(1.0, 0.18, dist);
        vec3 colDeepIce = vec3(0.032, 0.072, 0.165);
        vec3 colMidIce  = vec3(0.085, 0.175, 0.345);
        vec3 colEdgeFrost = vec3(0.56, 0.72, 0.88);
        vec3 baseCol = mix(colMidIce, colDeepIce, depthFrac);

        // 边缘极薄自然霜晶过渡带（无生硬白线！）
        float frostBand = smoothstep(0.62, 0.92, dist) * (0.45 + 0.55 * fbm(vWorldPos.xz * 4.2));
        baseCol = mix(baseCol, colEdgeFrost, frostBand * 0.46);

        // 冰面微裂纹脉络（细腻低饱和冰丝裂纹，自然透亮绝不糊成白网格！）
        float crackA = iceCrack(vWorldPos.xz * 2.15 + warp * 0.62);
        float crackB = iceCrack(vWorldPos.xz * 4.40 - warp * 0.40) * 0.38;
        float cracks = clamp(crackA * 0.68 + crackB, 0.0, 1.0) * smoothstep(0.96, 0.32, dist);
        baseCol += vec3(0.42, 0.66, 0.88) * cracks * 0.145;

        // 视角菲涅尔反射与远方火海暖橙红细碎倒影（零雨滴白环！）
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = 0.22 + 0.78 * pow(1.0 - clamp(viewDir.y, 0.0, 1.0), 2.4);
        float waveA = sin(vWorldPos.x * 5.4 + vWorldPos.z * 3.8 + uTime * 0.9 + uSeed);
        float waveB = cos(vWorldPos.x * 9.2 - vWorldPos.z * 7.6 - uTime * 1.1);
        float glintTex = smoothstep(0.12, 0.95, 0.5 + 0.32 * waveA + 0.24 * waveB + fbm(vWorldPos.xz * 3.6 + vec2(0.0, uTime * 0.12)) * 0.5);

        // 左半与偏北面承接远方燃烧公爵府的暖橙红倒影，右半面映出冷银月光
        float fireSide = smoothstep(0.52, -0.58, q.x) * smoothstep(0.62, -0.45, q.y);
        float fireShimm = glintTex * (0.58 + 0.42 * pow(max(0.0, waveA * waveB), 1.6));
        vec3 cFireDeep = vec3(0.88, 0.26, 0.08);
        vec3 cFireWarm = vec3(1.00, 0.58, 0.20);
        vec3 fireRefl = mix(cFireDeep, cFireWarm, smoothstep(0.28, 0.85, fireShimm))
          * fireSide * fireShimm * uFireBias * uFirePulse * (0.48 + 0.42 * uNight) * fresnel;

        float moonSide = smoothstep(-0.35, 0.78, q.x);
        vec3 moonRefl = vec3(0.42, 0.68, 0.96) * moonSide * (0.28 + 0.45 * glintTex) * fresnel * 0.34;

        // 仅在玩家踩踏时产生极柔微青冰面颤光（绝无下雨白环！）
        float stepDist = length(q - uStepPos);
        float stepShimmer = exp(-stepDist * stepDist * 14.0) * uStepGlow * 0.28;

        vec3 finalCol = baseCol + fireRefl + moonRefl + vec3(0.55, 0.82, 1.0) * stepShimmer;
        float alpha = clamp(bodyMask * uBaseOpacity * (0.76 + 0.24 * depthFrac), 0.0, 0.92);
        gl_FragColor = vec4(finalCol, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, baseGy, z);
  mesh.renderOrder = 2;
  return { mesh, material: mat };
}

/**
 * 构建前景深度带斜飞的细小暖橙拉丝火星余烬 + 细腻圆点微雪（P1-1：尺寸缩至原 35%，零十字星芒）
 */
function createForegroundEmberSnowSweep(THREE, tracker, rng, count = 74) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count * 3);

  const cEmber1 = new THREE.Color(0xff5e1a);
  const cEmber2 = new THREE.Color(0xff9f38);
  const cEmber3 = new THREE.Color(0xffe082);
  const cSnow1 = new THREE.Color(0xe0f2fe);
  const cSnow2 = new THREE.Color(0x93c5fd);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const isEmber = i < Math.floor(count * 0.50);
    positions[i * 3] = (rng() - 0.5) * 32;
    positions[i * 3 + 1] = 0.4 + rng() * 5.8;
    positions[i * 3 + 2] = 3.55 + rng() * 4.4;

    if (isEmber) {
      const p = rng();
      tmpCol.copy(p < 0.35 ? cEmber1 : p < 0.78 ? cEmber2 : cEmber3);
      sizes[i] = 3.0 + rng() * 4.2;
    } else {
      tmpCol.copy(rng() > 0.4 ? cSnow1 : cSnow2);
      sizes[i] = 2.0 + rng() * 2.8;
    }

    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
    seeds[i * 3] = rng();
    seeds[i * 3 + 1] = 0.75 + rng() * 0.9;
    seeds[i * 3 + 2] = isEmber ? 1.0 : 0.0;
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.72 },
      uIntensity: { value: 0.72 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute vec3 aSeed;
      uniform float uTime;
      uniform float uWind;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;

      void main() {
        float phase = aSeed.x;
        float spd = aSeed.y;
        float isEmber = aSeed.z;
        vKind = isEmber;
        vColor = aColor;

        vec3 p = position;
        float w = 0.6 + uWind * 1.3;
        if (isEmber > 0.5) {
          float cyc = fract(phase + uTime * 0.11 * spd * w);
          p.x = mix(-18.0, 18.0, cyc);
          p.y = 0.45 + fract(phase * 1.7 + cyc * 0.55) * 5.2 + sin(uTime * 3.2 + phase * 19.0) * 0.35;
          vAlpha = sin(cyc * 3.14159) * (0.64 + 0.32 * sin(uTime * 10.5 + phase * 24.0));
        } else {
          float cyc = fract(phase + uTime * 0.16 * spd * w);
          p.x = mix(19.0, -19.0, cyc);
          p.y = 6.4 - fract(phase * 1.3 + cyc * 0.85) * 6.0;
          vAlpha = sin(cyc * 3.14159) * 0.56;
        }

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(2.5, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (9.5 / dist), 1.4, 8.2);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;
      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        vec2 shaped = vKind > 0.5 ? vec2(c.x * 0.88 + c.y * 0.48, (-c.x * 0.48 + c.y * 0.88) * 2.2) : c;
        float d = length(shaped);
        if (d > 0.5) discard;
        float halo = smoothstep(0.5, 0.06, d);
        float hot = exp(-d * d * 28.0);
        float a = clamp((halo * 0.52 + hot * 0.55) * vAlpha * uIntensity, 0.0, 0.88);
        gl_FragColor = vec4(mix(vColor, vec3(1.0, 0.96, 0.88), hot * 0.38), a);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'manor_escape_night_near_layer';
  const rng = makeSeededRng(20260491);

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || (meta && meta.walkBounds) || {
    minX: -20, maxX: 20, minZ: -2.4, maxZ: 3.0,
  };
  const fgEdgeZ = walkBounds.maxZ + 0.54; // 3.54（贴合南侧雪坡前沿，不侵占步行区）

  // 共享 PBR 凹凸与粗糙度贴图（严禁传入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const roughWood = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const glowTex = (worldTex && typeof worldTex.glowDisc === 'function') ? worldTex.glowDisc() : null;

  // P0-2：月光冷褐松树皮材质（接入古木树皮 PBR，提亮暗部色阶杜绝 #060608 死黑电线杆！）
  let barkDiffTex = null;
  try {
    if (worldTex && typeof worldTex.bark === 'function') {
      const bRaw = worldTex.bark('ancient');
      barkDiffTex = bRaw && bRaw.isTexture ? bRaw : (bRaw && bRaw.map) || null;
    }
  } catch (_) {
    barkDiffTex = null;
  }
  const barkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: barkDiffTex ? 0x8e796b : 0x675447,
    ...(barkDiffTex ? { map: barkDiffTex } : {}),
    bumpMap: bumpWood,
    bumpScale: 0.030,
    roughnessMap: roughWood,
    roughness: 0.86,
    metalness: 0.02,
  }));

  const splinterWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8e6b4c,
    bumpMap: bumpWood,
    bumpScale: 0.018,
    roughness: 0.82,
    metalness: 0.02,
  }));

  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x677790,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar,
    roughness: 0.78,
    metalness: 0.07,
  }));

  const darkStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b5b74,
    bumpMap: bumpAshlar,
    bumpScale: 0.024,
    roughness: 0.84,
    metalness: 0.07,
  }));

  // P0-3：纯粹哑光自然风雪材质（roughness 0.90 >= 0.82，极低镜面高光，彻底禁用肥皂光泽）
  const snowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3effc,
    roughness: 0.90,
    metalness: 0.01,
  }));

  // P1-2：晶莹纤细半透明冰凌材质（彻底告别粗钝白鲨牙）
  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe2f5ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.10,
    roughness: 0.06,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2432,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughness: 0.42,
    metalness: 0.84,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const maskedBaseEntries = [];
  const shiftedBaseEntries = [];

  // 辅助函数：挂一排纤细晶透冰棱（针状比例 r = 0.014）
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.014, 1.0, 6));
  icicleGeo.rotateX(Math.PI);
  function addIcicleRow(parent, x0, x1, y, z, count, lenMin = 0.16, lenMax = 0.40) {
    for (let i = 0; i < count; i++) {
      const t = count > 1 ? i / (count - 1) : 0.5;
      const len = lenMin + rng() * (lenMax - lenMin);
      const ic = new THREE.Mesh(icicleGeo, icicleMat);
      ic.position.set(x0 + (x1 - x0) * t + (rng() - 0.5) * 0.04, y - len * 0.48, z + (rng() - 0.5) * 0.03);
      const radSc = 0.65 + rng() * 0.45;
      ic.scale.set(radSc, len, radSc);
      parent.add(ic);
    }
  }

  /* ==========================================================================
   * 【一】R2 前景电影级框景（z > walkBounds.maxZ，严格避开中央雪径与四机位视线）
   *   1. 左右对称暴雪压折断枝雪松主干 + 锯齿挂雪枯枝 + snowPine 叶簇
   *   2. 南坡残损低矮木栅栏分段（InstancedMesh 合批）
   *   3. 前景斜飞暖橙余烬与暴雪飞雪丝带
   * ========================================================================== */

  // P0-2：连续平滑渐细松干 + 自然覆雪寒松繁茂枝叶框景（彻底消灭阶梯双圆柱与白 PVC 管！）
  function addBrokenSnowPineWing({ x, z, dirSign, trunkH = 6.2, reach = 2.45, seedBase = 101 }) {
    const gy = sampleGroundY(x, z);
    const wing = new THREE.Group();
    wing.position.set(x, gy - 0.14, z);

    // 1. 一体成型有机弯弧渐细树干（带底部板根扩张 + 树皮沟壑，绝无两段圆柱错位）
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.18, 0),
      new THREE.Vector3(dirSign * 0.18, trunkH * 0.30, -0.04),
      new THREE.Vector3(dirSign * 0.44, trunkH * 0.66, -0.12),
      new THREE.Vector3(dirSign * 0.62, trunkH * 0.98, -0.18),
    ]);
    const trunkMesh = new THREE.Mesh(
      tracker.geo(buildTaperedBarkSplineGeo(THREE, trunkCurve, 0.33, 0.12, 16, 12, 0.58, seedBase * 0.37)),
      barkMat
    );
    trunkMesh.castShadow = true;
    trunkMesh.receiveShadow = true;
    wing.add(trunkMesh);

    // 顶端自然劈裂折茬（紧贴树干顶端延伸）
    const topPt = trunkCurve.getPoint(0.98);
    for (let s = 0; s < 3; s++) {
      const sh = 0.32 + s * 0.12;
      const splinter = new THREE.Mesh(
        tracker.geo(new THREE.ConeGeometry(0.038, sh, 6)),
        s === 1 ? splinterWoodMat : barkMat
      );
      splinter.position.set(
        topPt.x + (s - 1) * 0.045,
        topPt.y + sh * 0.35,
        topPt.z + (s % 2) * 0.04
      );
      splinter.rotation.z = -dirSign * 0.14 + (s - 1) * 0.18;
      wing.add(splinter);
    }

    // 根部哑光贴地风雪环裙 + 接触阴影
    const rootSnow = new THREE.Mesh(
      tracker.geo(createMatteSnowCollarGeo(THREE, seedBase + 1.9, 1.08, 0.96, 0.24)),
      snowMat
    );
    rootSnow.position.y = 0.08;
    wing.add(rootSnow);

    const sh = H.createContactShadowDecal(tracker, { w: 2.35, d: 2.15, opacity: 0.46, y: 0.14 });
    wing.add(sh);

    // 2. 向画面边缘优雅伸展的渐细寒松主侧枝 + 丰满多层雪松针叶枝簇（彻底移除白色 PVC 管！）
    const boughOrigin = trunkCurve.getPoint(0.76);
    const boughPivot = new THREE.Group();
    boughPivot.position.copy(boughOrigin);

    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.06, 0.04),
      new THREE.Vector3(dirSign * reach * 0.36, -0.06, -0.08),
      new THREE.Vector3(dirSign * reach * 0.72, -0.28, -0.20),
      new THREE.Vector3(dirSign * reach, -0.34, -0.28),
    ]);
    const mainBough = new THREE.Mesh(
      tracker.geo(buildTaperedBarkSplineGeo(THREE, mainCurve, 0.082, 0.018, 12, 8, 0, seedBase + 5.1)),
      barkMat
    );

    const forkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.28, -0.02, -0.06),
      new THREE.Vector3(dirSign * reach * 0.54, -0.46, -0.22),
      new THREE.Vector3(dirSign * reach * 0.76, -0.72, -0.32),
    ]);
    const forkBough = new THREE.Mesh(
      tracker.geo(buildTaperedBarkSplineGeo(THREE, forkCurve, 0.052, 0.014, 10, 7, 0, seedBase + 9.3)),
      barkMat
    );
    boughPivot.add(mainBough, forkBough);

    // 稀疏纤细晶透冰凌微饰
    addIcicleRow(boughPivot, dirSign * reach * 0.26, dirSign * reach * 0.74, -0.22, -0.18, 3, 0.14, 0.28);

    // 3. 三组错落饱满的覆雪寒松针叶枝冠（自然托覆松枝，完全隐藏枯棍感）
    const pineClusterShoulder = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.35,
      height: 1.52,
      depth: 1.48,
      layers: 7,
      swayAmp: 0.048,
      seed: seedBase + 0,
      withShadow: false,
    });
    pineClusterShoulder.position.set(dirSign * reach * 0.16, 0.12, -0.06);

    const pineClusterA = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.65,
      height: 1.68,
      depth: 1.55,
      layers: 8,
      swayAmp: 0.058,
      seed: seedBase + 1,
      withShadow: false,
    });
    pineClusterA.position.set(dirSign * reach * 0.62, -0.16, -0.18);

    const pineClusterB = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.05,
      height: 1.38,
      depth: 1.25,
      layers: 6,
      swayAmp: 0.064,
      seed: seedBase + 2,
      withShadow: false,
    });
    pineClusterB.position.set(dirSign * reach * 0.34, -0.78, -0.26);

    boughPivot.add(pineClusterShoulder, pineClusterA, pineClusterB);
    foliageAnimators.push(pineClusterShoulder, pineClusterA, pineClusterB);
    wing.add(boughPivot);
    group.add(wing);

    boughSwayers.push({ pivot: boughPivot, seed: seedBase * 0.67, dirSign });
  }

  // P0-2：将左侧前景寒松彻底退让至极左画框外缘 x = -12.85（校准 spawns.default[0] = -4.2），绝不切割画面左 1/3！
  addBrokenSnowPineWing({ x: -12.85, z: 5.85, dirSign: 1, trunkH: 6.1, reach: 2.20, seedBase: 111 });
  addBrokenSnowPineWing({ x: 11.40, z: 5.85, dirSign: -1, trunkH: 6.2, reach: 2.20, seedBase: 211 });
  // 东西远端漫游框景雪松
  addBrokenSnowPineWing({ x: -19.4, z: 5.45, dirSign: 1, trunkH: 5.8, reach: 2.10, seedBase: 311 });
  addBrokenSnowPineWing({ x: 19.2, z: 5.35, dirSign: -1, trunkH: 5.9, reach: 2.10, seedBase: 411 });

  // P1-4 + P0-4 #6：南坡厚实残损雪地木栅栏分段（加粗截面 + 锯齿木纹断茬 + 哑光多面覆雪 + 彻底消除断柱悬空上横梁！）
  const fenceBays = [
    [-18.6, -14.8],
    [-12.6, -8.2],
    [4.4, 9.0],
    [11.4, 15.6],
  ];
  const postList = [];
  const splinterTipList = [];
  const railList = [];
  const snowCapList = [];
  const bracketList = [];

  for (let b = 0; b < fenceBays.length; b++) {
    const [x0, x1] = fenceBays[b];
    const span = x1 - x0;
    const postCount = Math.max(3, Math.round(span / 1.35) + 1);
    const step = span / (postCount - 1);
    const bayPosts = [];

    for (let i = 0; i < postCount; i++) {
      const px = x0 + i * step;
      const pz = fgEdgeZ + (rng() - 0.5) * 0.12;
      const gy = sampleGroundY(px, pz);
      const broken = (i === 1 && b % 2 === 0);
      const h = broken ? 0.54 + rng() * 0.10 : 0.82 + rng() * 0.12;
      const tiltZ = (rng() - 0.5) * 0.16 + (broken ? 0.12 : 0);
      const tiltX = (rng() - 0.5) * 0.08;
      bayPosts.push({ x: px, y: gy, z: pz, h, broken, tiltZ });
      postList.push({ x: px, y: gy + h * 0.44, z: pz, h: h + 0.18, rx: tiltX, rz: tiltZ });

      const topX = px - Math.sin(tiltZ) * h * 0.48;
      if (broken) {
        // 断柱暴露浅棕木纹劈裂斜茬（P1-4）
        splinterTipList.push({ x: topX, y: gy + h * 0.90, z: pz, rx: tiltX + 0.12, rz: tiltZ + 0.18, sx: 0.072, sy: 0.18, sz: 0.068 });
        snowCapList.push({ x: topX + 0.015, y: gy + h * 0.92, z: pz, sx: 0.15, sy: 0.055, sz: 0.15, rz: tiltZ + 0.22 });
      } else {
        snowCapList.push({ x: topX, y: gy + h * 0.93, z: pz, sx: 0.19, sy: 0.072, sz: 0.18, rz: tiltZ });
      }
    }

    for (let i = 0; i < postCount - 1; i++) {
      const p0 = bayPosts[i];
      const p1 = bayPosts[i + 1];
      const midX = (p0.x + p1.x) * 0.5;
      const midZ = (p0.z + p1.z) * 0.5;
      const midY = sampleGroundY(midX, midZ);
      const anyBroken = p0.broken || p1.broken;
      const dropTop = anyBroken || (b === 2 && i === 1) || (b === 3 && i === 2);

      // 上横梁：遇到断柱时绝不悬空飘在上方，而是沿斜角稳稳一端搭柱、一端斜扎雪地！
      if (!anyBroken) {
        const y0 = p0.y + (dropTop ? 0.64 : 0.70);
        const y1 = p1.y + (dropTop ? 0.22 : 0.70);
        const dx = p1.x - p0.x;
        const dy = y1 - y0;
        const len = Math.hypot(dx, dy) * 1.02;
        const rz = Math.atan2(dy, dx);
        railList.push({
          x: midX,
          y: (y0 + y1) * 0.5,
          z: midZ + 0.04,
          len,
          rz,
        });
        if (!dropTop) {
          snowCapList.push({
            x: midX,
            y: (y0 + y1) * 0.5 + 0.062,
            z: midZ + 0.04,
            sx: len * 0.88,
            sy: 0.058,
            sz: 0.095,
            rz,
          });
        }
        bracketList.push({ x: p0.x, y: y0, z: p0.z + 0.075 });
      } else {
        // 断柱侧的折断上横梁斜落入雪（带断面木茬）
        const goodP = p0.broken ? p1 : p0;
        const dirToBroken = p0.broken ? -1 : 1;
        const yStart = goodP.y + 0.66;
        const xEnd = goodP.x + dirToBroken * step * 0.62;
        const yEnd = sampleGroundY(xEnd, midZ) + 0.03;
        const dx = xEnd - goodP.x;
        const dy = yEnd - yStart;
        const len = Math.hypot(dx, dy);
        const rz = Math.atan2(dy, dx);
        railList.push({
          x: (goodP.x + xEnd) * 0.5,
          y: (yStart + yEnd) * 0.5,
          z: midZ + 0.04,
          len,
          rz,
        });
        bracketList.push({ x: goodP.x, y: yStart, z: goodP.z + 0.075 });
      }

      // 下横梁始终连接两根柱身中下部（离地 0.32m，绝不悬空！）
      const ly0 = p0.y + 0.32;
      const ly1 = p1.y + 0.32;
      const ldx = p1.x - p0.x;
      const ldy = ly1 - ly0;
      railList.push({
        x: midX,
        y: (ly0 + ly1) * 0.5,
        z: midZ + 0.03,
        len: Math.hypot(ldx, ldy) * 1.02,
        rz: Math.atan2(ldy, ldx),
      });
    }
  }

  const tmpObj = new THREE.Object3D();
  function buildInst(geo, mat, list, applyFn) {
    if (!list.length) return null;
    const inst = new THREE.InstancedMesh(tracker.geo(geo), mat, list.length);
    for (let i = 0; i < list.length; i++) {
      tmpObj.position.set(0, 0, 0);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.scale.set(1, 1, 1);
      applyFn(tmpObj, list[i]);
      tmpObj.updateMatrix();
      inst.setMatrixAt(i, tmpObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
    return inst;
  }

  buildInst(createFacetedTimberPostGeo(THREE), barkMat, postList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(it.rx, 0, it.rz);
    o.scale.set(1, it.h, 1);
  });
  buildInst(new THREE.ConeGeometry(1.0, 1.0, 5), splinterWoodMat, splinterTipList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(it.rx, 0, it.rz);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInst(createChamferedStoneGeo(THREE, 1.0, 0.092, 0.072, 0.014), splinterWoodMat, railList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(0, 0, it.rz);
    o.scale.set(it.len, 1, 1);
  });
  buildInst(createBeveledFenceSnowGeo(THREE, 5.4), snowMat, snowCapList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(0, 0, it.rz);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInst(createChamferedStoneGeo(THREE, 0.115, 0.056, 0.044, 0.008), ironMat, bracketList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });

  // 3. 前景斜飞细小火星余烬与微圆点飘雪丝带（P1-1）
  const fgSweep = createForegroundEmberSnowSweep(THREE, tracker, rng, 74);
  group.add(fgSweep.points);

  /* ==========================================================================
   * 【二】R3 中景石墙残构与密道古石界门解积木化（H.createExtrudedGothicArch + PBR 凹凸 + 积雪冰凌）
   * ========================================================================== */

  // P0-1：左侧密道石暗门外覆斜角风化哥特拱框与积雪压檐（可逆隐藏基底重叠圆拱/门框柱，并统一按 sampleGroundY 抬高消除穿模与埋地）
  const secretGroundY = sampleGroundY(-20.4, -0.75);
  if (built && built.group && Array.isArray(built.group.children)) {
    for (let i = 0; i < built.group.children.length; i++) {
      const ch = built.group.children[i];
      if (!ch || !ch.isGroup) continue;
      const isSecretGroup = ch.name === 'secret_door_group'
        || (Math.abs(ch.position.x + 20.4) < 0.65 && Math.abs(ch.position.z + 0.75) < 0.65);
      if (!isSecretGroup) continue;

      if (Math.abs(ch.position.y - secretGroundY) > 0.001) {
        shiftedBaseEntries.push({ obj: ch, prevY: ch.position.y });
        ch.position.y = secretGroundY;
      }
      for (let j = 0; j < ch.children.length; j++) {
        const sub = ch.children[j];
        if (!sub || !sub.isMesh) continue;
        const geoType = sub.geometry ? sub.geometry.type : '';
        const params = sub.geometry && sub.geometry.parameters ? sub.geometry.parameters : null;
        const isBaseArch = Boolean(sub.userData && sub.userData.isSecretBaseArch)
          || geoType === 'TorusGeometry'
          || (geoType === 'BoxGeometry' && params && Math.abs(params.width - 0.46) < 0.05 && Math.abs(params.height - 2.3) < 0.12);
        const isBaseVine = Boolean(sub.userData && sub.userData.isSecretBaseVine)
          || (geoType === 'CylinderGeometry' && params
            && Math.abs((params.radiusTop || 0) - 0.03) < 0.008
            && Math.abs((params.radiusBottom || 0) - 0.015) < 0.008);
        if (isBaseArch || isBaseVine) {
          maskedBaseEntries.push({ obj: sub, prevVisible: sub.visible });
          sub.visible = false;
        }
      }
      break;
    }
  }

  const secretArchWrap = new THREE.Group();
  secretArchWrap.position.set(-20.4, secretGroundY, -0.75);
  secretArchWrap.rotation.y = Math.PI * 0.42;

  // 深入雪坡的哥特石门槛基座与前出踏步石阶（彻底消除抬高后的北侧底缝与埋地感）
  const secretPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.24, 0.56, 1.48)), darkStoneMat);
  secretPlinth.position.set(0, -0.25, 0.42);
  secretPlinth.receiveShadow = true;
  const secretStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.36, 0.38, 0.68)), weatheredStoneMat);
  secretStep.position.set(0, -0.17, 1.12);
  secretStep.receiveShadow = true;
  secretArchWrap.add(secretPlinth, secretStep);

  const secretGothicArch = H.createExtrudedGothicArch(tracker, {
    width: 3.10,
    height: 4.45,
    frameWidth: 0.36,
    depth: 0.56,
    springRatio: 0.58,
    color: 0x62738c,
    accentColor: 0x94a3b8,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: true,
  });
  secretGothicArch.position.set(0, 0, 0.68);
  secretArchWrap.add(secretGothicArch);

  // 沿 secretGothicArch 真实二次尖拱内腹曲线（innerHalfW=1.55, springY=2.581, innerApexY=4.036）重建贴拱覆霜藤蔓，
  // 彻底替换基底 5 根穿拱/悬空直圆柱藤（零穿外拱、零悬空）
  {
    const archInnerHalfW = 1.55;
    const archSpringY = 4.45 * 0.58;
    const archInnerApexY = 4.45 - 0.36 * 1.15;
    const archInnerRise = archInnerApexY - archSpringY;
    const evalIntradosY = (xVal) => {
      const ax = Math.min(archInnerHalfW, Math.abs(xVal));
      const u = Math.sqrt(Math.max(0, 1 - ax / archInnerHalfW));
      return archSpringY + archInnerRise * (1.24 * u - 0.24 * u * u);
    };
    const archVineMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x26434d,
      roughness: 0.84,
      metalness: 0.02,
    }));
    const frostLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4d7484,
      emissive: 0x162b38,
      emissiveIntensity: 0.12,
      roughness: 0.72,
    }));
    const frostLeafGeo = tracker.geo(new THREE.DodecahedronGeometry(0.048, 0));

    // 左右两枝紧贴尖拱内腹边缘攀援的主藤
    for (const side of [-1, 1]) {
      const climbPts = [];
      const steps = 7;
      for (let s = 0; s <= steps; s++) {
        const frac = s / steps;
        const cx = side * (1.48 - frac * 1.32);
        const cy = evalIntradosY(cx) - 0.022;
        const cz = 0.945 + Math.sin(frac * Math.PI) * 0.018;
        climbPts.push(new THREE.Vector3(cx, cy, cz));
      }
      const climbCurve = new THREE.CatmullRomCurve3(climbPts);
      const climbMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(climbCurve, 18, 0.022, 6, false)),
        archVineMat
      );
      secretArchWrap.add(climbMesh);
    }

    // 5 缕从拱腹石面直接生出自然垂落的覆霜藤须（顶端深锚入拱腹 1.5cm，严守内开口零穿外拱）
    const hangVineSpecs = [
      { x: -1.16, len: 0.72, driftX: 0.06, z: 0.93 },
      { x: -0.66, len: 0.88, driftX: -0.04, z: 0.94 },
      { x: -0.18, len: 0.64, driftX: 0.03, z: 0.95 },
      { x: 0.42,  len: 0.82, driftX: -0.05, z: 0.94 },
      { x: 0.96,  len: 0.70, driftX: -0.06, z: 0.93 },
    ];
    for (let v = 0; v < hangVineSpecs.length; v++) {
      const hs = hangVineSpecs[v];
      const yRoot = evalIntradosY(hs.x) - 0.005;
      const tCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(hs.x, yRoot, hs.z),
        new THREE.Vector3(hs.x + hs.driftX * 0.45, yRoot - hs.len * 0.36, hs.z + 0.025),
        new THREE.Vector3(hs.x + hs.driftX * 0.85, yRoot - hs.len * 0.72, hs.z + 0.045),
        new THREE.Vector3(hs.x + hs.driftX, yRoot - hs.len, hs.z + 0.055),
      ]);
      const tMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(tCurve, 10, 0.016, 5, false)),
        archVineMat
      );
      secretArchWrap.add(tMesh);
      for (let k = 0; k < 3; k++) {
        const pt = tCurve.getPoint(0.24 + k * 0.28);
        const leaf = new THREE.Mesh(frostLeafGeo, frostLeafMat);
        leaf.position.set(pt.x + (k % 2 === 0 ? 0.028 : -0.028), pt.y, pt.z + 0.018);
        leaf.scale.set(1.15, 0.72, 0.55);
        leaf.rotation.set(0.3, v + k * 1.1, (k % 2 === 0 ? 0.4 : -0.4));
        secretArchWrap.add(leaf);
      }
    }
  }

  // 两侧风化扶壁石墩（向下扎入基座、顶部阶梯错落高出门楣，彻底消除与门楣雪块穿插重叠）
  [-2.25, 2.25].forEach((bx) => {
    const buttress = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 5.25, 1.05)), weatheredStoneMat);
    buttress.position.set(bx, 2.42, 0.36);
    buttress.castShadow = true;
    buttress.receiveShadow = true;
    const bCap = new THREE.Mesh(
      tracker.geo(createOverhangingSnowCapGeo(THREE, 0.78, 1.10, 0.15, 11.2 + bx)),
      snowMat
    );
    bCap.position.set(bx, 5.10, 0.36);
    secretArchWrap.add(buttress, bCap);
  });
  const archCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.82, 0.30, 0.96)), darkStoneMat);
  archCornice.position.set(0, 4.68, 0.56);
  const archSnowDrift = new THREE.Mesh(
    tracker.geo(createOverhangingSnowCapGeo(THREE, 3.74, 0.98, 0.15, 4.2)),
    snowMat
  );
  archSnowDrift.position.set(0, 4.90, 0.56);
  secretArchWrap.add(archCornice, archSnowDrift);
  addIcicleRow(secretArchWrap, -1.72, 1.72, 4.53, 0.92, 9, 0.24, 0.58);
  group.add(secretArchWrap);

  // P0-4 #3 + #6：精雕倒角庄园外围残垣哥特双墩拱门与跟随地形连续矮石墙基座（带雕花柱头石顶饰与卷草鸢尾锻铁栏杆！）
  const ruinPierFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.20, 0.06),
    new THREE.Vector2(0.12, 0.12),
    new THREE.Vector2(0.17, 0.24),
    new THREE.Vector2(0.15, 0.34),
    new THREE.Vector2(0.06, 0.42),
    new THREE.Vector2(0.002, 0.48),
  ], 10));
  const ruinSpearTipGeo = tracker.geo(new THREE.ConeGeometry(0.032, 0.145, 4));
  const ruinSpearPetalGeo = tracker.geo(new THREE.ConeGeometry(0.019, 0.088, 4));
  const ruinFriezeRingGeo = tracker.geo(new THREE.TorusGeometry(0.062, 0.011, 5, 12));

  function buildRuinedEstateGatePier({ x, z, sideSign }) {
    const gy = sampleGroundY(x, z);
    const pg = new THREE.Group();
    pg.position.set(x, gy - 0.06, z);

    // 主内侧精雕风化石墩（深扎地形 0.85m 零悬空 + 倒角阶梯底座 + 哥特正面凹雕框 + 多层柱头檐口与石瓶顶饰）
    const subPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.90, 1.10)), darkStoneMat);
    subPlinth.position.y = -0.42;
    const plinth = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 1.06, 0.36, 1.02, 0.034)), darkStoneMat);
    plinth.position.y = 0.18;
    const plinthMolding = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 0.90, 0.12, 0.86, 0.022)), darkStoneMat);
    plinthMolding.position.y = 0.40;
    const shaft = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 0.78, 1.56, 0.76, 0.024)), weatheredStoneMat);
    shaft.position.y = 1.20;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    // 主石墩正面与外侧精致哥特凹雕线脚框
    const pierInsetF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 1.06, 0.04)), darkStoneMat);
    pierInsetF.position.set(0, 1.20, 0.375);
    const neck = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 0.86, 0.12, 0.84, 0.020)), darkStoneMat);
    neck.position.y = 1.98;
    const collar = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 0.96, 0.17, 0.94, 0.030)), darkStoneMat);
    collar.position.y = 2.10;
    const finial = new THREE.Mesh(ruinPierFinialGeo, weatheredStoneMat);
    finial.position.y = 2.18;
    finial.castShadow = true;
    const capSnow = new THREE.Mesh(
      tracker.geo(createOverhangingSnowCapGeo(THREE, 0.94, 0.92, 0.12, x * 0.7)),
      snowMat
    );
    capSnow.position.y = 2.21;
    pg.add(subPlinth, plinth, plinthMolding, shaft, pierInsetF, neck, collar, finial, capSnow);

    // 侧翼完整落地哥特残拱（两端稳稳落于主石墩与外侧收口副石墩之间，带柱头线脚绝无断头！）
    const archGroup = new THREE.Group();
    const archCenterX = sideSign * 1.16;
    const archLocalGy = sampleGroundY(x + archCenterX, z - 0.08) - gy;
    archGroup.position.set(archCenterX, archLocalGy, -0.08);
    archGroup.rotation.y = sideSign * -0.10;
    const archBasePlinth = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 1.96, 0.88, 0.68, 0.028)), darkStoneMat);
    archBasePlinth.position.set(0, -0.40, 0);
    const ruinArch = H.createExtrudedGothicArch(tracker, {
      width: 1.44,
      height: 2.12,
      frameWidth: 0.24,
      depth: 0.42,
      springRatio: 0.58,
      color: 0x677790,
      accentColor: 0x94a3b8,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    // 外侧完整收口副石墩（倒角底座 + 倒角石身 + 双层柱头帽石 + 小尖顶饰）
    const outerSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.88, 0.76)), darkStoneMat);
    outerSub.position.set(sideSign * 0.98, -0.40, 0);
    const outerBase = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 0.74, 0.28, 0.80, 0.026)), darkStoneMat);
    outerBase.position.set(sideSign * 0.98, 0.14, 0);
    const outerPier = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 0.62, 1.76, 0.70, 0.022)), weatheredStoneMat);
    outerPier.position.set(sideSign * 0.98, 1.14, 0);
    outerPier.castShadow = true;
    const outerNeck = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 0.70, 0.10, 0.76, 0.018)), darkStoneMat);
    outerNeck.position.set(sideSign * 0.98, 2.00, 0);
    const outerCap = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 0.80, 0.16, 0.86, 0.028)), darkStoneMat);
    outerCap.position.set(sideSign * 0.98, 2.11, 0);
    const outerFinial = new THREE.Mesh(ruinPierFinialGeo, weatheredStoneMat);
    outerFinial.scale.setScalar(0.76);
    outerFinial.position.set(sideSign * 0.98, 2.18, 0);
    const outerSnow = new THREE.Mesh(
      tracker.geo(createOverhangingSnowCapGeo(THREE, 0.78, 0.84, 0.11, x * 1.3)),
      snowMat
    );
    outerSnow.position.set(sideSign * 0.98, 2.21, 0);
    archGroup.add(archBasePlinth, ruinArch, outerSub, outerBase, outerPier, outerNeck, outerCap, outerFinial, outerSnow);
    pg.add(archGroup);

    // 跟随斜坡地形的精雕倒角残断矮石界墙（底部深扎地形 0.85m + 倒角墙盖 + 双道横梁卷草锻铁栏与三瓣鸢尾矛头！）
    const wallSpanX = sideSign * 3.10;
    const wallSpanZ = -0.26;
    const wallLocalGy = sampleGroundY(x + wallSpanX, z + wallSpanZ) - gy;
    const wallGrp = new THREE.Group();
    wallGrp.position.set(wallSpanX, wallLocalGy, wallSpanZ);
    wallGrp.rotation.y = sideSign * -0.14;
    const lowWallSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.12, 0.82, 0.50)), darkStoneMat);
    lowWallSub.position.y = -0.36;
    const lowWall = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 2.10, 1.12, 0.48, 0.022)), weatheredStoneMat);
    lowWall.position.y = 0.56;
    lowWall.castShadow = true;
    lowWall.receiveShadow = true;
    const lowWallCap = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 2.20, 0.14, 0.58, 0.028)), darkStoneMat);
    lowWallCap.position.y = 1.15;
    const wallSnow = new THREE.Mesh(
      tracker.geo(createOverhangingSnowCapGeo(THREE, 2.12, 0.50, 0.095, x * 1.1)),
      snowMat
    );
    wallSnow.position.y = 1.25;
    // 末端倒角矮石柱收口 + 雕花帽石
    const wallEndPost = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 0.48, 1.44, 0.56, 0.022)), darkStoneMat);
    wallEndPost.position.set(sideSign * 1.05, 0.66, 0);
    const wallEndCap = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 0.56, 0.13, 0.64, 0.024)), weatheredStoneMat);
    wallEndCap.position.set(sideSign * 1.05, 1.42, 0);
    wallGrp.add(lowWallSub, lowWall, lowWallCap, wallSnow, wallEndPost, wallEndCap);

    // 墙头精雕锻铁栏：双道上横梁 + 圆环卷草饰带 + 三瓣锻铁鸢尾矛头（深扎帽石零浮空）
    const wallRailTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.044, 0.044)), ironMat);
    wallRailTop.position.set(-sideSign * 0.06, 1.62, 0);
    const wallRailMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.036, 0.038)), ironMat);
    wallRailMid.position.set(-sideSign * 0.06, 1.46, 0);
    wallGrp.add(wallRailTop, wallRailMid);
    const barCnt = 5;
    for (let k = 0; k < barCnt; k++) {
      const sx = -0.74 + k * 0.36;
      const sp = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.68, 6)), ironMat);
      sp.position.set(sx, 1.36, 0);
      const tip = new THREE.Mesh(ruinSpearTipGeo, ironMat);
      tip.position.set(sx, 1.74, 0);
      const pL = new THREE.Mesh(ruinSpearPetalGeo, ironMat);
      pL.position.set(sx - 0.030, 1.69, 0);
      pL.rotation.z = 0.58;
      const pR = new THREE.Mesh(ruinSpearPetalGeo, ironMat);
      pR.position.set(sx + 0.030, 1.69, 0);
      pR.rotation.z = -0.58;
      wallGrp.add(sp, tip, pL, pR);
      if (k < barCnt - 1) {
        const ring = new THREE.Mesh(ruinFriezeRingGeo, ironMat);
        ring.position.set(sx + 0.18, 1.54, 0);
        wallGrp.add(ring);
      }
    }
    pg.add(wallGrp);

    addIcicleRow(pg, -0.36, 0.36, 2.02, 0.45, 4, 0.12, 0.24);
    pg.add(H.createContactShadowDecal(tracker, { w: 2.5, d: 1.65, opacity: 0.40, y: 0.08, shape: 'rect' }));
    group.add(pg);
  }

  buildRuinedEstateGatePier({ x: -8.65, z: -4.15, sideSign: -1 });
  buildRuinedEstateGatePier({ x: 8.95, z: -4.15, sideSign: 1 });

  // P1-3：观望悬崖八角哥特石护桩底缘哑光风雪坡裙与接触阴影（同步右移至 px = 0.25 + i * 1.45 彻底清开西林石柱灯！）
  for (let i = 0; i < 4; i++) {
    const px = 0.25 + i * 1.45;
    const pz = -2.95;
    const gy = sampleGroundY(px, pz);
    const frostDrift = new THREE.Mesh(
      tracker.geo(createMatteSnowCollarGeo(THREE, 31 + i * 9, 0.40, 0.34, 0.075)),
      snowMat
    );
    frostDrift.position.set(px, gy + 0.01, pz + 0.04);
    const sh = H.createContactShadowDecal(tracker, { w: 0.62, d: 0.58, opacity: 0.36, y: gy + 0.014 });
    sh.position.set(px, gy + 0.014, pz);
    group.add(frostDrift, sh);
  }

  /* ==========================================================================
   * 【三】R4 4 处有机半冻黑冰水洼（彻底零雨滴白环、零椭圆白边）+ 自然薄石片 + 全场景接触阴影
   * ========================================================================== */

  // P1-3 + P0-6 + P0-7：重做 4 处有机半冻结黑冰水洼（避开主角默认站位 (-3.6, 0.75)，清晰冰裂纹 + 深蓝底色 + 火光橙红倒影，彻底零下雨白环！）
  const puddleSpecs = [
    { x: -6.45, z: 1.25, rx: 1.24, rz: 0.62, baseOp: 0.84, fireBias: 0.50, seed: 19 },
    { x: -0.85, z: 1.65, rx: 1.68, rz: 0.82, baseOp: 0.88, fireBias: 0.62, seed: 37 }, // 英雄主水洼（联动 R8 交互）
    { x: 4.85, z: 1.05, rx: 1.38, rz: 0.68, baseOp: 0.82, fireBias: 0.46, seed: 53 },
    { x: 10.20, z: -0.55, rx: 1.32, rz: 0.64, baseOp: 0.80, fireBias: 0.40, seed: 71 },
  ];

  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const icePuddle = createOrganicBlackIcePuddle(THREE, tracker, ps);
    group.add(icePuddle.mesh);
    puddleEntries.push({
      mesh: icePuddle.mesh,
      material: icePuddle.material,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      baseOp: ps.baseOp,
      fireBias: ps.fireBias,
      phase: i * 1.65,
      stepGlow: 0,
      lastStepTime: -10,
    });
  }

  // P0-3：彻底清除原均匀排列的黑豆圆球（curbList），仅保留 8 处自然非均匀、半埋雪缘的棱角风化薄石片
  const naturalSlates = [
    { x: -16.8, z: -2.48, sx: 0.58, sy: 0.14, sz: 0.36, ry: 0.35 },
    { x: -11.4, z: 2.98, sx: 0.48, sy: 0.12, sz: 0.30, ry: -0.52 },
    { x: -7.9, z: -2.52, sx: 0.52, sy: 0.13, sz: 0.32, ry: 0.24 },
    { x: 5.4, z: 2.92, sx: 0.56, sy: 0.14, sz: 0.34, ry: -0.38 },
    { x: 8.6, z: -2.46, sx: 0.50, sy: 0.12, sz: 0.32, ry: 0.61 },
    { x: 13.8, z: 2.88, sx: 0.60, sy: 0.14, sz: 0.36, ry: -0.26 },
    { x: 16.5, z: -2.42, sx: 0.48, sy: 0.12, sz: 0.30, ry: 0.48 },
    { x: -15.2, z: 2.96, sx: 0.54, sy: 0.13, sz: 0.34, ry: -0.44 },
  ];
  buildInst(createAngularCurbSlateGeo(THREE, 19.3), darkStoneMat, naturalSlates, (o, it) => {
    o.position.set(it.x, sampleGroundY(it.x, it.z) + 0.015, it.z);
    o.rotation.set(0, it.ry, 0);
    o.scale.set(it.sx, it.sy, it.sz);
  });

  // 3. 全场景接触阴影扎根（与更新后坐标严格同步）
  function addGroundedShadow(x, z, w, d, opacity = 0.40, shape = 'oval') {
    const gy = sampleGroundY(x, z);
    const sh = H.createContactShadowDecal(tracker, {
      w,
      d,
      opacity,
      y: gy + 0.015,
      shape,
      color: 0x0b1224,
    });
    sh.position.set(x, gy + 0.015, z);
    group.add(sh);
  }

  // 原场景 18 棵雪松树根接触阴影（与更新后 pineSpecs 坐标严格同步）
  const basePineCoords = [
    [-22.4, -8.4, 1.16], [-17.8, -5.2, 1.15], [-15.2, -4.6, 1.26],
    [-15.8, -8.4, 1.18], [-16.6, -6.6, 1.12], [-14.2, -6.2, 1.04],
    [-15.6, 4.4, 0.92], [-11.2, 5.1, 0.90], [5.8, 4.7, 0.88],
    [13.8, 4.5, 0.95], [11.8, -7.0, 1.12], [12.4, -4.5, 1.26],
    [15.2, -6.6, 1.16], [17.8, -4.8, 1.30], [21.2, -3.5, 1.24],
    [22.4, -7.2, 1.38], [-19.4, -9.0, 1.35], [11.2, -9.6, 1.12],
  ];
  for (let i = 0; i < basePineCoords.length; i++) {
    const [tx, tz, sc] = basePineCoords[i];
    addGroundedShadow(tx, tz, 2.35 * sc, 2.15 * sc, 0.38, 'oval');
  }

  // 原场景 9 处多面冰岩群接触阴影（与更新后 rockSpecs 坐标严格同步）
  const baseRockCoords = [
    [-16.4, -3.5, 1.24], [-13.4, -4.3, 1.02], [-6.3, -3.7, 0.86],
    [5.7, -3.8, 1.08], [13.8, -3.65, 1.06], [15.6, -3.3, 1.08],
    [-13.7, 4.05, 0.84], [3.2, 4.10, 0.76], [16.6, 4.05, 0.94],
  ];
  for (let i = 0; i < baseRockCoords.length; i++) {
    const [rx, rz, sc] = baseRockCoords[i];
    addGroundedShadow(rx, rz, 2.0 * sc, 1.70 * sc, 0.40, 'oval');
  }

  // 原场景既有石碑、石灯、提灯木桩、马车残轮、半埋雪瓷石缘、蓝银缎带与北境木桩阴影
  addGroundedShadow(-2.95, -2.90, 1.35, 1.15, 0.42, 'rect');  // 西林旧石路标
  addGroundedShadow(-0.84, -3.00, 1.10, 1.10, 0.40, 'oval');  // 西林石柱灯（同步西移至 x=-0.84）
  addGroundedShadow(1.80, -1.10, 1.45, 1.18, 0.22, 'oval');   // 半埋雪瓷石缘（告别原 2.75m 大黑圈）
  addGroundedShadow(-9.20, -0.90, 1.45, 1.35, 0.44, 'oval');  // 留信木桩与提灯
  addGroundedShadow(7.40, -1.40, 2.65, 2.05, 0.46, 'oval');   // 倾覆残轮与皮箱
  addGroundedShadow(12.60, 0.90, 1.38, 1.14, 0.34, 'oval');   // 雪丘缎带
  addGroundedShadow(19.30, -1.10, 1.15, 1.15, 0.38, 'oval');  // 右侧路桩风灯
  addGroundedShadow(19.95, 2.10, 1.05, 1.05, 0.36, 'oval');   // 右侧南路桩

  /* ==========================================================================
   * 【四】R6 & R7 寒风残破深蓝旅旗 + 低矮覆雪冷杉灌丛 + 双色雪沫/火星光尘
   * ========================================================================== */

  // P1：寒风中猎猎作响的残破深蓝维斯特利亚旅旗（与更新后石墩 (-8.65, -4.15) & (8.95, -4.15) 严格对齐锚固零悬空）
  const pierGyL = sampleGroundY(-8.65, -4.15);
  const pierGyR = sampleGroundY(8.95, -4.15);
  const eastPoleGy = sampleGroundY(16.55, -2.28);
  const bannerSpecs = [
    { x: -8.65, y: pierGyL - 0.06 + 1.98, z: -3.68, ry: 0.14, w: 0.64, h: 1.48, p: '#163a8a', a: '#cbd5e1', emblem: 'crystal', fringe: true, wallMounted: true },
    { x: 8.95, y: pierGyR - 0.06 + 1.98, z: -3.68, ry: -0.14, w: 0.64, h: 1.48, p: '#163a8a', a: '#cbd5e1', emblem: 'crest', fringe: true, wallMounted: true },
    { x: 16.66, y: eastPoleGy + 2.38, z: -2.20, ry: -0.28, w: 0.54, h: 1.44, p: '#1e3a8a', a: '#e2c57e', emblem: 'fleur', fringe: true, wallMounted: false },
  ];
  // 为东侧路标残旗立一根微斜铁木旗杆（按 sampleGroundY 扎入雪地 + 风雪环裙 + 顶部横挑托臂物理衔接旗杆）
  const eastFlagPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.056, 2.74, 8)), barkMat);
  eastFlagPole.position.set(16.55, eastPoleGy + 1.24, -2.28);
  eastFlagPole.rotation.z = -0.10;
  eastFlagPole.castShadow = true;
  const eastPoleFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.062, 8, 7)), ironMat);
  eastPoleFinial.position.set(16.55 + Math.sin(0.10) * 1.38, eastPoleGy + 2.60, -2.28);
  const eastPoleArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.055, 0.16)), ironMat);
  eastPoleArm.position.set(16.66, eastPoleGy + 2.40, -2.24);
  const eastPoleSnow = new THREE.Mesh(
    tracker.geo(createMatteSnowCollarGeo(THREE, 92.4, 0.36, 0.34, 0.10)),
    snowMat
  );
  eastPoleSnow.position.set(16.55, eastPoleGy + 0.01, -2.28);
  group.add(eastFlagPole, eastPoleFinial, eastPoleArm, eastPoleSnow);
  addGroundedShadow(16.55, -2.28, 0.85, 0.85, 0.38, 'oval');

  const weatheredHemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x162d68,
    roughness: 0.88,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: bs.p,
      accentColor: bs.a,
      emblem: bs.emblem,
      pleats: 5,
      foldDepth: 0.105,
      swallowtail: true,
      fringe: bs.fringe,
      withRod: true,
      anchor: 'top',
    });
    // 为墙柱挂旗补充双道锻铁壁挂托臂，锚固于残垣石柱正面消除悬空缝隙
    if (bs.wallMounted) {
      for (const side of [-1, 1]) {
        const mountArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.048, 0.18)), ironMat);
        mountArm.position.set(side * (bs.w * 0.38), 0.03, -0.09);
        banner.add(mountArm);
      }
    }
    // P1：将刚性旋转残破下摆升级为贴合燕尾曲线的微弧曲面碎布绺（3×6 细分 + 逐顶点柔波动画）
    const shredStrips = [];
    for (let s = 0; s < 5; s++) {
      const u = (s + 0.5) / 5;
      const sx = (u - 0.5) * bs.w * 0.84;
      const centerDist = Math.abs(u - 0.5) * 2.0;
      const hemY = -bs.h + (1.0 - centerDist) * bs.h * 0.13 + 0.03;
      const slen = 0.16 + ((s * 3 + i) % 4) * 0.055;
      const sw = 0.052 + (s % 2) * 0.026;
      const stripGeo = tracker.geo(new THREE.PlaneGeometry(sw, slen, 3, 6));
      stripGeo.translate(0, -slen * 0.5, 0);
      const sPos = stripGeo.attributes.position;
      const pleatBaseZ = Math.sin(u * 5 * Math.PI * 2) * 0.088;
      for (let vi = 0; vi < sPos.count; vi++) {
        const vx = sPos.getX(vi);
        const vy = sPos.getY(vi);
        const downT = THREE.MathUtils.clamp(-vy / slen, 0, 1);
        const xNorm = vx / (sw * 0.5);
        // 底部呈风蚀锯齿渐尖撕裂轮廓 + 柔和微弧纵弯与横向杯弧
        const taper = 1.0 - 0.42 * downT * downT;
        const archZ = Math.sin(downT * Math.PI * 0.85) * 0.032 + (1.0 - xNorm * xNorm) * 0.012 * downT;
        const swayX = Math.sin(downT * Math.PI * 1.1 + s * 0.9) * 0.012 * downT;
        sPos.setXYZ(vi, vx * taper + swayX, vy, archZ);
      }
      sPos.needsUpdate = true;
      stripGeo.computeVertexNormals();
      const restPos = new Float32Array(sPos.array);
      const strip = new THREE.Mesh(stripGeo, weatheredHemMat);
      strip.position.set(sx, hemY, pleatBaseZ);
      banner.add(strip);
      shredStrips.push({ geo: stripGeo, restPos, len: slen, u, phase: i * 1.15 + s * 0.62 });
    }
    banner.position.set(bs.x, bs.y, bs.z);
    banner.rotation.y = bs.ry;
    group.add(banner);
    bannerAnimators.push({ banner, shredStrips, phase: i * 1.15 });
  }

  // 2. 低矮覆雪冷杉灌丛（与左/右残墙、拱门、南侧前景木栅栏与雪松保持清晰净空零穿插！）
  const bushCoords = [
    [-15.2, -3.15, 1.55, 0.96],
    [-7.1, -3.55, 1.38, 0.88],
    [12.4, -3.05, 1.46, 0.92],
    [15.2, -3.00, 1.52, 0.94],
    [-11.6, 4.72, 1.48, 0.90],
    [-8.2, 4.78, 1.42, 0.86],
    [6.2, 4.72, 1.46, 0.88],
    [14.6, 4.75, 1.52, 0.92],
  ];
  for (let i = 0; i < bushCoords.length; i++) {
    const [bx, bz, bw, bh] = bushCoords[i];
    const gy = sampleGroundY(bx, bz);
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'snowPine',
      width: bw,
      height: bh,
      depth: bw * 0.78,
      layers: 6,
      swayAmp: 0.055,
      seed: 601 + i * 17,
      withShadow: true,
    });
    bush.position.set(bx, gy - 0.05, bz);
    group.add(bush);
    foliageAnimators.push(bush);
  }

  // P1-1：细柔双色微粒光尘（尺寸缩小至原有 35%：size 6.0~6.6，彻底告别大颗粒脏塑料！）
  const dustConfigs = [
    {
      x: -6.2, y: 2.85, z: -0.6, rz: -0.34,
      opts: { count: 40, width: 11.5, height: 5.4, depth: 5.2, colors: [0xe0f2fe, 0xbae6fd, 0x93c5fd, 0xffffff], size: 6.0, opacity: 0.40, speed: 0.44, seed: 801 },
    },
    {
      x: 7.4, y: 2.95, z: -0.5, rz: -0.32,
      opts: { count: 38, width: 11.5, height: 5.4, depth: 5.2, colors: [0xe0f2fe, 0xbae6fd, 0x93c5fd, 0xffffff], size: 6.0, opacity: 0.38, speed: 0.42, seed: 802 },
    },
    {
      x: 0.6, y: 2.65, z: -1.65, rz: 0.24,
      opts: { count: 42, width: 9.8, height: 5.2, depth: 4.8, colors: [0xff5a1f, 0xff8c2b, 0xffc15e, 0xffe4a0], size: 6.6, opacity: 0.46, speed: 0.38, seed: 803 },
    },
    {
      x: -11.4, y: 2.55, z: -1.25, rz: 0.20,
      opts: { count: 32, width: 8.4, height: 4.8, depth: 4.2, colors: [0xff6b26, 0xff9e3c, 0xffd27a], size: 6.4, opacity: 0.44, speed: 0.35, seed: 804 },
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
   * 【五】动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()（零每帧 GC）
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = Math.max(0.25, typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.72);
    const rain = THREE.MathUtils.clamp(safeEnv.rainIntensity || 0, 0, 1);
    const night = THREE.MathUtils.clamp(safeEnv.nightFactor ?? 0.85, 0, 1);
    const dusk = THREE.MathUtils.clamp(safeEnv.duskFactor || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(safeEnv.lightningFlash || 0, 0, 1);
    const fireFlicker = 0.84 + 0.12 * Math.sin(elapsed * 6.3) + 0.04 * Math.cos(elapsed * 13.1);

    // 1. 前景与中景覆雪冷杉叶簇迎风剧烈摇摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.022 + wind * 0.044;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.8 + wind * 1.9) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 1.25 + bs.seed) * boughAmp * 0.42;
    }

    // 2. 寒风残破深蓝旅旗猎猎作响（同步逐顶点驱动碎裂下摆微弧曲面波浪，零刚性翻转与零 GC）
    const bannerWind = 1.25 + wind * 2.15;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      const swTime = elapsed * 1.35 + ba.phase;
      ba.banner.sway(swTime, bannerWind);
      const strips = ba.shredStrips;
      if (strips && strips.length) {
        const amp = (0.042 + wind * 0.046) * (0.75 + 0.25 * Math.sin(elapsed * 1.9 + ba.phase));
        for (let s = 0; s < strips.length; s++) {
          const st = strips[s];
          const sPos = st.geo.attributes.position;
          const rest = st.restPos;
          const invLen = 1.0 / st.len;
          // 锚端随主旗底缘同频轻移，尾端叠加二阶风卷弧浪
          const hemWave = Math.sin(swTime * 1.7 + st.u * 3.1) * 0.045 * Math.min(1.4, bannerWind * 0.45);
          for (let vi = 0; vi < sPos.count; vi++) {
            const rx = rest[vi * 3];
            const ry = rest[vi * 3 + 1];
            const rz = rest[vi * 3 + 2];
            const dtFrac = Math.max(0, Math.min(1, -ry * invLen));
            const curl = dtFrac * dtFrac;
            const dz = hemWave + (Math.sin(elapsed * (3.6 + wind * 2.8) - dtFrac * 4.2 + st.phase) * amp
              + Math.cos(elapsed * 5.8 - dtFrac * 6.5 + st.phase) * amp * 0.28) * curl;
            const dx = Math.sin(elapsed * 2.6 + st.phase - dtFrac * 2.4) * 0.018 * curl;
            sPos.setXYZ(vi, rx + dx, ry, rz + dz);
          }
          sPos.needsUpdate = true;
        }
      }
    }

    // 3. 4 处有机半冻结黑冰水洼：火光倒影呼吸 + 冰裂微辉（100% 彻底零下雨白环扩散涟漪！）
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      const u = pe.material.uniforms;
      u.uTime.value = elapsed;
      u.uNight.value = night;
      const pulse = 0.86 + 0.14 * Math.sin(elapsed * 4.8 + pe.phase);
      u.uFirePulse.value = fireFlicker * pulse * (0.85 + dusk * 0.15) + lightning * 0.22;
      if (playerMoved && (elapsed - pe.lastStepTime) > 0.45) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        const nx = lx / Math.max(0.2, pe.rx);
        const nz = lz / Math.max(0.2, pe.rz);
        if (nx * nx + nz * nz < 0.86) {
          u.uStepPos.value.set(nx * 0.72, nz * 0.72);
          pe.stepGlow = 1.0;
          pe.lastStepTime = elapsed;
        }
      }
      if (pe.stepGlow > 0) {
        pe.stepGlow = Math.max(0, pe.stepGlow - safeDt * 1.4);
      }
      u.uStepGlow.value = pe.stepGlow;
    }

    // 4. 前景细小斜飞余烬雪丝 + 瘦身双色体积光尘
    fgSweep.material.uniforms.uTime.value = elapsed;
    fgSweep.material.uniforms.uWind.value = wind;
    fgSweep.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.58 + night * 0.22) * fireFlicker,
      0.34,
      0.88
    );

    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }

    // 5. 冰凌冷蓝与雷电微折射
    icicleMat.emissiveIntensity = 0.12 + night * 0.14 + lightning * 0.55;
  }

  function dispose() {
    for (let i = 0; i < maskedBaseEntries.length; i++) {
      try {
        maskedBaseEntries[i].obj.visible = maskedBaseEntries[i].prevVisible;
      } catch (_) {}
    }
    maskedBaseEntries.length = 0;
    for (let i = 0; i < shiftedBaseEntries.length; i++) {
      try {
        shiftedBaseEntries[i].obj.position.y = shiftedBaseEntries[i].prevY;
      } catch (_) {}
    }
    shiftedBaseEntries.length = 0;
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
