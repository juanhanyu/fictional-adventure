/**
 * world-atmosphere.js
 * Dynamic Sky Dome with Horizon Fog Fusion, Procedural Offline PMREM IBL (5 Cached Profiles),
 * 4-Phase Moon, Twinkling Stars, Calibrated Warm-Cool Time-of-Day Lighting,
 * 5-Mode Weather (Clear / Drizzle / Fog / Rain+Leaves / Storm+Lightning),
 * Volumetric Mist Banks & Hardware/Software-adaptive Bloom Post-Processing.
 */

import { EffectComposer } from '../vendor/three/EffectComposer.js';
import { RenderPass } from '../vendor/three/RenderPass.js';
import { UnrealBloomPass } from '../vendor/three/UnrealBloomPass.js';
import { OutputPass } from '../vendor/three/OutputPass.js';

export const TIME_PRESETS = Object.freeze({
  dawn: {
    label: '清晨',
    skyTop: 0x2a69d6,
    skyMid: 0x8ec4f8,
    skyHor: 0xf8e5da,
    fogCol: 0xdfe6f2,
    fogTint: 0xe2eaf5,
    sunCol: 0xffe9c8,
    sunInt: 2.38,
    sunPos: [-18, 20, 14],
    skyGlowDir: [-0.56, 0.24, -0.79],
    skyGlowInt: 0.72,
    hemiSky: 0x82a6d9,
    hemiGnd: 0x8e7c94,
    hemiInt: 0.82,
    ambCol: 0x82a6d9,
    ambInt: 0.26,
    sunFactor: 1.0,
    duskFactor: 0.0,
    nightFactor: 0.0,
    starAlpha: 0.0,
    moonAlpha: 0.12,
    bloom: 0.26,
    envKey: 'dawn',
    envInt: 0.76,
    interiorEnvInt: 0.60,
  },
  day: {
    label: '晴昼',
    skyTop: 0x1658eb,
    skyMid: 0x7bc0fa,
    skyHor: 0xe8f3ff,
    fogCol: 0xd8e8f8,
    fogTint: 0xddebf8,
    sunCol: 0xfff3d8,
    sunInt: 2.46,
    sunPos: [-12, 24, 15],
    skyGlowDir: [-0.34, 0.42, -0.84],
    skyGlowInt: 0.60,
    hemiSky: 0x82a6d9,
    hemiGnd: 0x8f8790,
    hemiInt: 0.84,
    ambCol: 0x82a6d9,
    ambInt: 0.25,
    sunFactor: 1.0,
    duskFactor: 0.0,
    nightFactor: 0.0,
    starAlpha: 0.0,
    moonAlpha: 0.0,
    bloom: 0.24,
    envKey: 'day',
    envInt: 0.80,
    interiorEnvInt: 0.62,
  },
  dusk: {
    label: '黄昏',
    skyTop: 0x1e265a,
    skyMid: 0xa24c64,
    skyHor: 0xffb064,
    fogCol: 0xc88a7d,
    fogTint: 0xb98d96,
    sunCol: 0xff9e4c,
    sunInt: 2.48,
    sunPos: [22, 8.5, 11],
    skyGlowDir: [0.62, 0.16, -0.77],
    skyGlowInt: 0.95,
    hemiSky: 0x99b2ea,
    hemiGnd: 0x825060,
    hemiInt: 0.88,
    ambCol: 0xb28ca0,
    ambInt: 0.30,
    sunFactor: 0.3,
    duskFactor: 1.0,
    nightFactor: 0.25,
    starAlpha: 0.35,
    moonAlpha: 0.65,
    bloom: 0.44,
    envKey: 'sunset',
    envInt: 0.76,
    interiorEnvInt: 0.64,
  },
  sunset: {
    label: '暮霞',
    skyTop: 0x1e265a,
    skyMid: 0xa24c64,
    skyHor: 0xffb064,
    fogCol: 0xc88a7d,
    fogTint: 0xb98d96,
    sunCol: 0xff9e4c,
    sunInt: 2.48,
    sunPos: [22, 8.5, 11],
    skyGlowDir: [0.62, 0.16, -0.77],
    skyGlowInt: 0.95,
    hemiSky: 0x99b2ea,
    hemiGnd: 0x825060,
    hemiInt: 0.88,
    ambCol: 0xb28ca0,
    ambInt: 0.30,
    sunFactor: 0.3,
    duskFactor: 1.0,
    nightFactor: 0.25,
    starAlpha: 0.35,
    moonAlpha: 0.65,
    bloom: 0.44,
    envKey: 'sunset',
    envInt: 0.76,
    interiorEnvInt: 0.64,
  },
  night: {
    label: '夜晚',
    skyTop: 0x070e24,
    skyMid: 0x152752,
    skyHor: 0x2e477c,
    fogCol: 0x21355e,
    fogTint: 0x32466e,
    sunCol: 0xb0d3ff,
    sunInt: 1.48,
    sunPos: [11, 21, -15],
    skyGlowDir: [0.19, 0.35, -0.91],
    skyGlowInt: 0.45,
    hemiSky: 0x6e9ce2,
    hemiGnd: 0x42385c,
    hemiInt: 0.84,
    ambCol: 0x5776b2,
    ambInt: 0.38,
    sunFactor: 0.0,
    duskFactor: 0.0,
    nightFactor: 1.0,
    starAlpha: 1.0,
    moonAlpha: 1.0,
    bloom: 0.36,
    envKey: 'night',
    envInt: 0.48,
    interiorEnvInt: 0.56,
  },
});

export const PMREM_PROFILES = Object.freeze({
  dawn: Object.freeze({
    label: '晨曦金粉',
    top: 0x2f6fd6,
    mid: 0x9bc8f5,
    hor: 0xfce2d4,
    gndBounce: 0x928296,
    gnd: 0x5c5368,
    gain: 0.96,
    sigma: 0.035,
    orbs: Object.freeze([
      { pos: [-18, 14, 14], radius: 4.2, color: 0xffe6bd, intensity: 3.4 },
      { pos: [-17, 13, 13], radius: 9.2, color: 0xffd7c2, intensity: 1.3 },
      { pos: [20, 12, -10], radius: 7.5, color: 0x82a6d9, intensity: 1.35 },
      { pos: [-10, 2.5, -20], radius: 6.0, color: 0xffc8b0, intensity: 1.1 },
      { pos: [0, -18, 4], radius: 12.0, color: 0x9e8b8c, intensity: 0.36 },
    ]),
  }),
  day: Object.freeze({
    label: '雪瓷晴蓝',
    top: 0x1658eb,
    mid: 0x7ec2fa,
    hor: 0xeaf4ff,
    gndBounce: 0x8fa2bc,
    gnd: 0x62667a,
    gain: 0.98,
    sigma: 0.032,
    orbs: Object.freeze([
      { pos: [-12, 22, 14], radius: 3.8, color: 0xfff6dc, intensity: 3.9 },
      { pos: [-11, 20, 13], radius: 8.5, color: 0xffeac2, intensity: 1.25 },
      { pos: [18, 14, -12], radius: 8.0, color: 0x82a6d9, intensity: 1.45 },
      { pos: [6, 7, 20], radius: 7.0, color: 0xdce8fa, intensity: 0.95 },
      { pos: [0, -18, 2], radius: 12.0, color: 0x9ca4b4, intensity: 0.38 },
    ]),
  }),
  sunset: Object.freeze({
    label: '琥珀余晖',
    top: 0x1e2559,
    mid: 0xa94a62,
    hor: 0xffac59,
    gndBounce: 0x9c605e,
    gnd: 0x4c354b,
    gain: 1.06,
    sigma: 0.038,
    orbs: Object.freeze([
      { pos: [22, 7.5, 10], radius: 4.5, color: 0xff9d42, intensity: 4.4 },
      { pos: [20, 7.0, 9], radius: 10.5, color: 0xffbf6b, intensity: 1.55 },
      { pos: [-20, 15, -12], radius: 8.5, color: 0x7a96e8, intensity: 1.35 },
      { pos: [4, 5, -20], radius: 6.5, color: 0xf47a74, intensity: 1.15 },
      { pos: [0, -18, 0], radius: 11.0, color: 0x7d4c5c, intensity: 0.48 },
    ]),
  }),
  night: Object.freeze({
    label: '星月幽蓝',
    top: 0x070f28,
    mid: 0x142856,
    hor: 0x2f4d86,
    gndBounce: 0x2c3c64,
    gnd: 0x172038,
    gain: 1.05,
    sigma: 0.036,
    orbs: Object.freeze([
      { pos: [12, 20, -16], radius: 3.8, color: 0xd8ecff, intensity: 4.0 },
      { pos: [12, 18, -16], radius: 9.5, color: 0x7bb4ff, intensity: 1.65 },
      { pos: [-18, 9, -12], radius: 6.8, color: 0x5ec8ff, intensity: 1.75 },
      { pos: [-8, 1.5, 18], radius: 4.2, color: 0xffbd6b, intensity: 0.85 },
      { pos: [0, -18, 0], radius: 10.0, color: 0x263a66, intensity: 0.45 },
    ]),
  }),
  interior: Object.freeze({
    label: '暖烛大厅',
    top: 0x2a2434,
    mid: 0x5a463c,
    hor: 0xc99358,
    gndBounce: 0x7c5a44,
    gnd: 0x4a372e,
    gain: 1.04,
    sigma: 0.042,
    orbs: Object.freeze([
      { pos: [0, 16, 4], radius: 4.5, color: 0xffcf78, intensity: 3.4 },
      { pos: [-18, 5, 8], radius: 4.2, color: 0xffa64d, intensity: 2.4 },
      { pos: [17, 6, 10], radius: 3.8, color: 0xffbf66, intensity: 2.1 },
      { pos: [14, 10, -18], radius: 7.2, color: 0x9ad2ff, intensity: 1.85 },
      { pos: [-10, 8, -16], radius: 6.5, color: 0xf0dec6, intensity: 0.95 },
    ]),
  }),
});

export const PMREM_PROFILE_KEYS = Object.freeze(['dawn', 'day', 'sunset', 'night', 'interior']);

export const MOON_PHASES = Object.freeze([
  { id: 'full', label: '满月', offset: 0.0 },
  { id: 'waxing', label: '上弦月', offset: 0.55 },
  { id: 'crescent', label: '残月', offset: 0.95 },
  { id: 'new', label: '新月', offset: 1.65 },
]);

export const WEATHER_MODES = Object.freeze({
  clear: { id: 'clear', label: '晴朗', rain: 0, fog: 0.0, leaves: 0.18, wind: 0.22, storm: 0 },
  drizzle: { id: 'drizzle', label: '细雨', rain: 0.52, fog: 0.28, leaves: 0.15, wind: 0.45, storm: 0 },
  fog: { id: 'fog', label: '大雾', rain: 0.0, fog: 0.92, leaves: 0.12, wind: 0.18, storm: 0 },
  rain_leaves: { id: 'rain_leaves', label: '细雨+落叶', rain: 0.62, fog: 0.34, leaves: 0.85, wind: 0.68, storm: 0 },
  storm: { id: 'storm', label: '暴风雨+落叶', rain: 1.0, fog: 0.52, leaves: 1.0, wind: 1.0, storm: 1 },
});

export function createWorldAtmosphere(THREE, renderer, scene, camera, worldTex, { isSoftware = false, onThunder = null } = {}) {
  const disposables = [];
  const track = (x) => { disposables.push(x); return x; };

  // 0. Zero-External-Asset Offline PMREM (IBL) Generator & 5-Profile Cache
  const canBuildPMREM = !!(
    renderer
    && typeof renderer.render === 'function'
    && typeof renderer.getRenderTarget === 'function'
    && typeof renderer.setRenderTarget === 'function'
    && typeof THREE.PMREMGenerator === 'function'
  );
  let pmremGenerator = null;
  const pmremCache = new Map();
  let activeEnvTexture = null;
  if (canBuildPMREM) {
    try {
      pmremGenerator = new THREE.PMREMGenerator(renderer);
    } catch (_) {
      pmremGenerator = null;
    }
  }

  function buildPMREMTarget(profileKey) {
    if (!pmremGenerator) return null;
    const profile = PMREM_PROFILES[profileKey] || PMREM_PROFILES.dawn;
    const envScene = new THREE.Scene();
    const tempDisposables = [];
    try {
      const domeGeo = new THREE.SphereGeometry(42, 24, 16);
      const domeMat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTop: { value: new THREE.Color(profile.top) },
          uMid: { value: new THREE.Color(profile.mid) },
          uHor: { value: new THREE.Color(profile.hor) },
          uGndBounce: { value: new THREE.Color(profile.gndBounce) },
          uGnd: { value: new THREE.Color(profile.gnd) },
          uGain: { value: profile.gain },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uTop;
          uniform vec3 uMid;
          uniform vec3 uHor;
          uniform vec3 uGndBounce;
          uniform vec3 uGnd;
          uniform float uGain;
          varying vec3 vDir;
          void main() {
            vec3 d = normalize(vDir);
            float y = d.y;
            vec3 upper = mix(uHor, uMid, smoothstep(0.0, 0.32, max(y, 0.0)));
            upper = mix(upper, uTop, smoothstep(0.28, 0.88, max(y, 0.0)));
            vec3 lower = mix(uHor, uGndBounce, smoothstep(0.0, 0.22, max(-y, 0.0)));
            lower = mix(lower, uGnd, smoothstep(0.18, 0.82, max(-y, 0.0)));
            vec3 col = mix(lower, upper, smoothstep(-0.04, 0.04, y));
            float horRibbon = exp(-abs(y) * 14.0) * 0.14;
            col += uHor * horRibbon;
            gl_FragColor = vec4(col * uGain, 1.0);
          }
        `,
      });
      tempDisposables.push(domeGeo, domeMat);
      envScene.add(new THREE.Mesh(domeGeo, domeMat));

      const orbGeo = new THREE.SphereGeometry(1, 14, 10);
      tempDisposables.push(orbGeo);
      for (const orb of profile.orbs) {
        const orbColor = new THREE.Color(orb.color).multiplyScalar(orb.intensity);
        const orbMat = new THREE.MeshBasicMaterial({
          color: orbColor,
          toneMapped: false,
          depthWrite: false,
        });
        tempDisposables.push(orbMat);
        const mesh = new THREE.Mesh(orbGeo, orbMat);
        mesh.position.set(orb.pos[0], orb.pos[1], orb.pos[2]);
        mesh.scale.setScalar(orb.radius);
        envScene.add(mesh);
      }

      return pmremGenerator.fromScene(envScene, profile.sigma, 0.1, 100);
    } catch (_) {
      return null;
    } finally {
      for (const d of tempDisposables) {
        try { d.dispose(); } catch (_) {}
      }
    }
  }

  function ensurePMREMTarget(profileKey) {
    const key = PMREM_PROFILES[profileKey] ? profileKey : 'dawn';
    if (pmremCache.has(key)) return pmremCache.get(key);
    const rt = buildPMREMTarget(key);
    if (rt) pmremCache.set(key, rt);
    return rt;
  }

  // Pre-warm all 5 lightweight PMREM targets on hardware WebGL for 0ms hitch-free switching;
  // on software WebGL build lazily per-profile to keep initial boot fast.
  if (pmremGenerator && !isSoftware) {
    for (const key of PMREM_PROFILE_KEYS) {
      ensurePMREMTarget(key);
    }
  }

  // 1. Lighting Rig (Calibrated Warm Key vs Cornflower/Ice-Cyan Shadow Fill & Controlled Ground Bounce)
  const keyLight = new THREE.DirectionalLight(0xffe9c8, 2.38);
  keyLight.position.set(-18, 20, 14);
  if (!isSoftware) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -24;
    keyLight.shadow.camera.right = 24;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    keyLight.shadow.bias = -0.0005;
  }
  const hemiLight = new THREE.HemisphereLight(0x82a6d9, 0x8e7c94, 0.82);
  const ambLight = new THREE.AmbientLight(0x82a6d9, pmremGenerator ? 0.26 : 0.44);
  const pulseLight = new THREE.PointLight(0x7dd3fc, 0, 28, 1.4);
  pulseLight.position.set(0, 6, 2);
  scene.add(keyLight, hemiLight, ambLight, pulseLight);

  scene.fog = new THREE.FogExp2(0xdfe6f2, 0.0135);

  // 2. Gradient Sky Dome Shader (with Seamless Horizon Fog Band + Directional Mie Glow)
  const skyGeo = track(new THREE.SphereGeometry(115, 28, 18));
  const skyMat = track(new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(0x2a69d6) },
      uMid: { value: new THREE.Color(0x8ec4f8) },
      uHor: { value: new THREE.Color(0xf8e5da) },
      uFogColor: { value: new THREE.Color(0xdfe6f2) },
      uGlowDir: { value: new THREE.Vector3(-0.56, 0.24, -0.79).normalize() },
      uFogBand: { value: 0.16 },
      uGlowInt: { value: 0.72 },
      uFlash: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      void main() {
        vPos = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHor;
      uniform vec3 uFogColor;
      uniform vec3 uGlowDir;
      uniform float uFogBand;
      uniform float uGlowInt;
      uniform float uFlash;
      varying vec3 vPos;
      void main() {
        vec3 dir = normalize(vPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.28, h));
        col = mix(col, uTop, smoothstep(0.24, 0.84, h));

        // Soft atmospheric horizon scattering around sun / moon azimuth
        float gCos = max(dot(dir, normalize(uGlowDir)), 0.0);
        float mie = pow(gCos, 5.0) * 0.14 + pow(gCos, 24.0) * 0.12;
        col += mix(uHor, vec3(1.0, 0.96, 0.88), 0.42) * mie * uGlowInt * (1.0 - h * 0.55);

        // Seamless horizon mist veil fused with scene.fog (FogExp2)
        float horH = max(dir.y, 0.0);
        float bandH = mix(0.13, 0.42, clamp(uFogBand, 0.0, 1.0));
        float fogVeil = exp(-horH / max(bandH, 0.04));
        float belowMask = smoothstep(0.025, -0.045, dir.y);
        float veilStrength = clamp(max(fogVeil * mix(0.78, 0.96, clamp(uFogBand, 0.0, 1.0)), belowMask), 0.0, 1.0);
        col = mix(col, uFogColor, veilStrength);

        col += vec3(0.75, 0.85, 1.0) * uFlash * 0.7;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // 3. Celestial 4-Phase Moon Disc (Exact feature from Reference Video!)
  const moonGeo = track(new THREE.PlaneGeometry(11, 11));
  const moonMat = track(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uPhaseOffset: { value: 0.0 },
      uOpacity: { value: 1.0 },
      uColor: { value: new THREE.Color(0xfffbe6) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uPhaseOffset;
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float halo = exp(-r * r * 3.8) * 0.45 * (1.0 - smoothstep(0.9, 1.65, uPhaseOffset));
        float disc = 1.0 - smoothstep(0.45, 0.49, r);
        // Shadow disc carving crescent/waxing/new phase
        float shadowR = length(p - vec2(uPhaseOffset * 0.56, 0.06));
        float lit = uPhaseOffset < 0.05 ? 1.0 : smoothstep(0.42, 0.50, shadowR);
        float craters = 0.92 + 0.08 * sin(p.x * 16.0) * cos(p.y * 14.0);
        float alpha = clamp((disc * lit * craters + halo) * uOpacity, 0.0, 1.0);
        vec3 col = uColor * (1.15 + disc * 0.35);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  moonMesh.position.set(14, 24, -62);
  scene.add(moonMesh);

  // 4. Twinkling Starfield
  const starCount = isSoftware ? 180 : 480;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const rad = 92;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * rad;
    starPos[i * 3 + 1] = Math.cos(phi) * rad + 4;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * rad;
  }
  const starGeo = track(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = track(new THREE.PointsMaterial({
    color: 0xe6f2ff,
    size: 0.72,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // 5. Diagonal Volumetric Rain Streaks
  const rainCount = isSoftware ? 260 : 850;
  const rainPos = new Float32Array(rainCount * 6); // line segments
  const rainSpeeds = new Float32Array(rainCount);
  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * 44;
    const ry = Math.random() * 20;
    const rz = (Math.random() - 0.5) * 18;
    rainPos[i * 6] = rx; rainPos[i * 6 + 1] = ry; rainPos[i * 6 + 2] = rz;
    rainPos[i * 6 + 3] = rx - 0.25; rainPos[i * 6 + 4] = ry - 1.1; rainPos[i * 6 + 5] = rz;
    rainSpeeds[i] = 16 + Math.random() * 11;
  }
  const rainGeo = track(new THREE.BufferGeometry());
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = track(new THREE.LineBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  }));
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  scene.add(rainLines);

  // 6. Swirling 3D Falling Leaves / Snowflakes / Petals / Fireflies
  const leafCount = isSoftware ? 75 : 220;
  const leafGeo = track(new THREE.PlaneGeometry(0.42, 0.42));
  const leafMat = track(new THREE.MeshBasicMaterial({
    map: worldTex && typeof worldTex.leafSprite === 'function' ? worldTex.leafSprite('maple') : null,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
  const leafData = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < leafCount; i++) {
    leafData.push({
      x: (Math.random() - 0.5) * 40,
      y: Math.random() * 14,
      z: (Math.random() - 0.5) * 14,
      vx: -0.6 - Math.random() * 1.4,
      vy: -0.5 - Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
      scale: 0.55 + Math.random() * 0.95,
    });
  }
  scene.add(leafInst);

  // 7. Ground Drifting Mist Ribbons (for Fog & Storm!)
  const mistGroup = new THREE.Group();
  const mistMat = track(new THREE.SpriteMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0xcbd8ec,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  }));
  const mistSprites = [];
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Sprite(mistMat);
    sp.position.set((i - 8) * 3.8, 1.3 + (i % 3) * 0.7, -3.5 + (i % 4) * 2.4);
    sp.scale.set(13, 4.4, 1);
    mistGroup.add(sp);
    mistSprites.push({ sp, baseX: sp.position.x, speed: 0.35 + (i % 5) * 0.14 });
  }
  scene.add(mistGroup);

  // 8. Post-Processing Composer (Hardware Ultra Bloom vs Software direct)
  let composer = null;
  let bloomPass = null;
  if (!isSoftware && renderer && typeof renderer.getSize === 'function') {
    try {
      const sz = renderer.getSize(new THREE.Vector2());
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(Math.max(1, sz.x), Math.max(1, sz.y)), 0.30, 0.48, 1.04);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    } catch (_) {
      composer = null;
      bloomPass = null;
    }
  }

  // Live Environment State
  const state = {
    timeKey: 'dawn',
    moonIdx: 0,
    weatherKey: 'clear',
    autoCycle: false,
    autoPhase: 0,
    isInterior: false,
    leafType: 'maple',
    lightningFlash: 0,
    nextLightningAt: 4.5,
    pulseIntensity: 0,
    // Smoothly interpolated scalars passed to every scene's update()
    sunFactor: 1,
    duskFactor: 0,
    nightFactor: 0,
    rainIntensity: 0,
    fogDensity: 0,
    windStrength: 0.22,
    // Active PMREM IBL profile & smoothed intensity
    envKey: 'dawn',
    envIntensity: TIME_PRESETS.dawn.envInt,
  };

  const tmpTop = new THREE.Color();
  const tmpMid = new THREE.Color();
  const tmpHor = new THREE.Color();
  const tmpFog = new THREE.Color();
  const tmpWeatherFog = new THREE.Color();
  const tmpInteriorFog = new THREE.Color();
  const tmpSun = new THREE.Color();
  const tmpHS = new THREE.Color();
  const tmpHG = new THREE.Color();
  const tmpInteriorHG = new THREE.Color(0x7d6254);
  const tmpAmb = new THREE.Color();
  const tmpMistLight = new THREE.Color(0xf2f6ff);
  const tmpGlowDir = new THREE.Vector3(-0.56, 0.24, -0.79).normalize();
  const curSunPos = new THREE.Vector3(-18, 20, 14);
  const tmpSunPos = new THREE.Vector3();

  function resolveEnvKey(timeKey = state.timeKey, isInterior = state.isInterior) {
    if (isInterior) return 'interior';
    const tp = TIME_PRESETS[timeKey] || TIME_PRESETS.dawn;
    return tp.envKey || 'dawn';
  }

  function computeTargetEnvIntensity(tp) {
    if (state.isInterior) {
      const baseInt = tp.interiorEnvInt ?? 0.66;
      return Math.min(0.75, Math.max(0.55, baseInt));
    }
    const baseExt = tp.envInt ?? 0.84;
    if (tp.envKey === 'night') {
      // Preserve crisp 0.48 cold-blue rim highlights at night (brief lift on storm lightning)
      return baseExt + state.lightningFlash * 0.22;
    }
    // Gentle weather-fog softening while keeping outdoor IBL strictly within 0.68–0.92
    const fogSoften = tp.envKey === 'sunset' ? state.fogDensity * 0.08 : state.fogDensity * 0.14;
    return Math.min(0.92, Math.max(0.68, baseExt - fogSoften)) + state.lightningFlash * 0.16;
  }

  function syncEnvironmentTexture(snapIntensity = false) {
    const nextKey = resolveEnvKey(state.timeKey, state.isInterior);
    const tp = TIME_PRESETS[state.timeKey] || TIME_PRESETS.dawn;
    if (snapIntensity) {
      state.envIntensity = computeTargetEnvIntensity(tp);
      if (scene) scene.environmentIntensity = state.envIntensity;
    }
    if (nextKey === state.envKey && (activeEnvTexture || !pmremGenerator)) return;
    state.envKey = nextKey;
    if (!pmremGenerator || !scene) return;
    const rt = ensurePMREMTarget(nextKey);
    if (rt && rt.texture) {
      activeEnvTexture = rt.texture;
      scene.environment = rt.texture;
      scene.environmentIntensity = state.envIntensity;
    }
  }

  // Apply initial PMREM environment immediately on boot
  syncEnvironmentTexture(true);

  function setTime(key) {
    if (TIME_PRESETS[key]) {
      state.timeKey = key;
      syncEnvironmentTexture(false);
    }
  }
  function cycleMoon() {
    state.moonIdx = (state.moonIdx + 1) % MOON_PHASES.length;
    return MOON_PHASES[state.moonIdx];
  }
  function setWeather(key) {
    if (WEATHER_MODES[key]) state.weatherKey = key;
  }
  function setAutoCycle(v) {
    state.autoCycle = !!v;
  }
  function configureForScene({ isInterior = false, defaultTime = 'dawn', defaultWeather = 'clear', leafType = 'maple', keepUserOverride = false } = {}) {
    state.isInterior = !!isInterior;
    state.leafType = leafType || 'maple';
    if (worldTex && typeof worldTex.leafSprite === 'function') {
      leafMat.map = worldTex.leafSprite(state.leafType);
    }
    leafMat.blending = (state.leafType === 'firefly' || state.leafType === 'ember' || state.leafType === 'crystal')
      ? THREE.AdditiveBlending
      : THREE.NormalBlending;
    leafMat.needsUpdate = true;
    skyDome.visible = !isInterior;
    moonMesh.visible = !isInterior;
    stars.visible = !isInterior;
    if (!keepUserOverride) {
      if (TIME_PRESETS[defaultTime]) state.timeKey = defaultTime;
      if (WEATHER_MODES[defaultWeather]) state.weatherKey = defaultWeather;
    }
    syncEnvironmentTexture(false);
  }
  function triggerPulse({ color = 0x7dd3fc, intensity = 5.5, x = 0, y = 4, z = 1 } = {}) {
    pulseLight.color.setHex(color);
    pulseLight.position.set(x, y, z);
    state.pulseIntensity = intensity;
  }

  function update(dt, elapsed, camX = 0) {
    const clampDt = Math.min(dt, 0.08);
    if (state.autoCycle) {
      state.autoPhase = (state.autoPhase + clampDt * 0.045) % 3;
      const idx = Math.floor(state.autoPhase);
      state.timeKey = idx === 0 ? 'dawn' : idx === 1 ? 'dusk' : 'night';
    }

    const tp = TIME_PRESETS[state.timeKey] || TIME_PRESETS.dawn;
    const wm = WEATHER_MODES[state.weatherKey] || WEATHER_MODES.clear;
    const mp = MOON_PHASES[state.moonIdx] || MOON_PHASES[0];

    const lerpK = 1 - Math.exp(-clampDt * 3.2);
    state.sunFactor += (tp.sunFactor - state.sunFactor) * lerpK;
    state.duskFactor += (tp.duskFactor - state.duskFactor) * lerpK;
    state.nightFactor += (tp.nightFactor - state.nightFactor) * lerpK;
    state.rainIntensity += (wm.rain - state.rainIntensity) * lerpK;
    state.fogDensity += (wm.fog - state.fogDensity) * lerpK;
    state.windStrength += (wm.wind - state.windStrength) * lerpK;

    // Storm lightning flash + thunder callback
    if (wm.storm > 0.5) {
      if (elapsed >= state.nextLightningAt) {
        state.lightningFlash = 1.0;
        state.nextLightningAt = elapsed + 5.0 + Math.random() * 6.5;
        if (typeof onThunder === 'function') onThunder();
      }
    }
    state.lightningFlash = Math.max(0, state.lightningFlash - clampDt * 3.4);

    // PMREM IBL Texture Sync & Smooth Intensity Transition
    syncEnvironmentTexture(false);
    const targetEnvInt = computeTargetEnvIntensity(tp);
    state.envIntensity += (targetEnvInt - state.envIntensity) * lerpK;
    if (scene) {
      scene.environmentIntensity = state.envIntensity;
    }

    // Sky & Fog interpolation (Seamless Horizon Band + Aerial Perspective)
    tmpTop.setHex(tp.skyTop); tmpMid.setHex(tp.skyMid); tmpHor.setHex(tp.skyHor);
    tmpFog.setHex(tp.fogCol);
    if (state.fogDensity > 0.02) {
      tmpWeatherFog.setHex(tp.fogTint ?? (state.nightFactor > 0.5 ? 0x32466e : 0xdce7f5));
      tmpFog.lerp(tmpWeatherFog, state.fogDensity * 0.45);
    }
    if (state.isInterior) {
      tmpInteriorFog.setHex(state.nightFactor > 0.5 ? 0x26283d : state.duskFactor > 0.5 ? 0x6f595f : 0x9aa9be);
      tmpFog.lerp(tmpInteriorFog, 0.30);
    }
    skyMat.uniforms.uTop.value.lerp(tmpTop, lerpK);
    skyMat.uniforms.uMid.value.lerp(tmpMid, lerpK);
    skyMat.uniforms.uHor.value.lerp(tmpHor, lerpK);
    skyMat.uniforms.uFlash.value = state.lightningFlash;
    const gDir = tp.skyGlowDir || [-0.56, 0.24, -0.79];
    tmpGlowDir.set(gDir[0], gDir[1], gDir[2]).normalize();
    skyMat.uniforms.uGlowDir.value.lerp(tmpGlowDir, lerpK).normalize();
    skyMat.uniforms.uGlowInt.value += (((tp.skyGlowInt ?? 0.65) * (1 - state.fogDensity * 0.6)) - skyMat.uniforms.uGlowInt.value) * lerpK;
    skyMat.uniforms.uFogBand.value += ((0.16 + state.fogDensity * 0.80) - skyMat.uniforms.uFogBand.value) * lerpK;
    skyDome.position.x = camX;

    scene.fog.color.lerp(tmpFog, lerpK);
    skyMat.uniforms.uFogColor.value.copy(scene.fog.color);
    const baseFog = state.isInterior ? 0.0072 : 0.0135;
    scene.fog.density = baseFog + state.fogDensity * (state.isInterior ? 0.015 : 0.038);

    // Lights (Calibrated Warm-Key vs Cornflower/Ice-Cyan Cool Fill & Controlled Ground Bounce)
    const noPmremLift = activeEnvTexture ? 0.0 : 0.18;
    tmpSun.setHex(tp.sunCol); tmpHS.setHex(tp.hemiSky); tmpHG.setHex(tp.hemiGnd); tmpAmb.setHex(tp.ambCol);
    if (state.isInterior) {
      tmpHG.lerp(tmpInteriorHG, 0.45);
    }
    keyLight.color.lerp(tmpSun, lerpK);
    keyLight.intensity += ((tp.sunInt * (1 - state.fogDensity * 0.32) + state.lightningFlash * 3.8) - keyLight.intensity) * lerpK;
    tmpSunPos.set(tp.sunPos[0], tp.sunPos[1], tp.sunPos[2]);
    curSunPos.lerp(tmpSunPos, lerpK);
    keyLight.position.set(curSunPos.x + camX * 0.4, curSunPos.y, curSunPos.z);
    const interiorHemiLift = state.isInterior ? (0.05 + state.nightFactor * 0.11) : 0;
    const interiorAmbLift = state.isInterior ? (0.08 + state.nightFactor * 0.10) : 0;
    hemiLight.color.lerp(tmpHS, lerpK);
    hemiLight.groundColor.lerp(tmpHG, lerpK);
    hemiLight.intensity += ((tp.hemiInt + interiorHemiLift) - hemiLight.intensity) * lerpK;
    ambLight.color.lerp(tmpAmb, lerpK);
    ambLight.intensity += ((tp.ambInt + noPmremLift + interiorAmbLift) - ambLight.intensity) * lerpK;

    if (state.pulseIntensity > 0.01) {
      state.pulseIntensity = Math.max(0, state.pulseIntensity - clampDt * 3.0);
      pulseLight.intensity = state.pulseIntensity;
    } else {
      pulseLight.intensity = 0;
    }

    // Moon & Stars
    moonMesh.position.x = camX + 13;
    moonMat.uniforms.uPhaseOffset.value = mp.offset;
    moonMat.uniforms.uOpacity.value = tp.moonAlpha * (1.0 - state.fogDensity * 0.65);
    starMat.opacity = tp.starAlpha * (1.0 - state.fogDensity * 0.85) * (0.85 + 0.15 * Math.sin(elapsed * 1.8));
    stars.position.x = camX;

    // Rain update (exterior only — in snowy scenes render delicate wind-swept snow flurries instead of harsh rain lines!)
    const isSnowScene = state.leafType === 'snow';
    const activeRain = state.isInterior ? 0 : state.rainIntensity;
    rainLines.visible = activeRain > 0.02;
    if (rainLines.visible) {
      rainMat.opacity = activeRain * (isSnowScene ? 0.24 : 0.48);
      const arr = rainGeo.attributes.position.array;
      const slant = 0.28 + state.windStrength * (isSnowScene ? 1.05 : 0.72);
      const speedMult = isSnowScene ? 0.34 : 1.0;
      const segLen = isSnowScene ? 0.24 : (0.85 + activeRain * 0.55);
      for (let i = 0; i < rainCount; i++) {
        const idx = i * 6;
        const dy = rainSpeeds[i] * speedMult * clampDt;
        const dx = slant * dy * 0.36;
        arr[idx] -= dx;
        arr[idx + 1] -= dy;
        if (arr[idx + 1] < -0.5) {
          arr[idx] = camX + (Math.random() - 0.5) * 44;
          arr[idx + 1] = 17 + Math.random() * 5;
          arr[idx + 2] = (Math.random() - 0.5) * 16;
        }
        arr[idx + 3] = arr[idx] - slant * (isSnowScene ? 0.16 : 0.42);
        arr[idx + 4] = arr[idx + 1] - segLen;
        arr[idx + 5] = arr[idx + 2];
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    // Swirling Leaves / Snow / Petals / Fireflies
    const isFirefly = state.leafType === 'firefly' || state.leafType === 'ember' || state.leafType === 'crystal';
    const leafRatio = isFirefly
      ? (state.nightFactor > 0.3 || state.isInterior ? 0.75 : 0.35)
      : (state.isInterior ? 0.12 : wm.leaves);
    const activeCount = Math.floor(leafCount * leafRatio);
    leafInst.count = activeCount;
    leafInst.visible = activeCount > 0;
    if (activeCount > 0) {
      const gust = 0.4 + state.windStrength * 2.8;
      for (let i = 0; i < activeCount; i++) {
        const d = leafData[i];
        if (isFirefly) {
          d.x += Math.sin(elapsed * 0.8 + d.phase) * clampDt * 0.7;
          d.y += Math.cos(elapsed * 1.1 + d.phase * 1.3) * clampDt * 0.45;
          if (d.y < 0.4) d.y = 0.6;
          if (d.y > 7.5) d.y = 7.0;
        } else {
          d.x += d.vx * gust * clampDt + Math.sin(elapsed * 1.8 + d.phase) * clampDt * 0.8;
          d.y += d.vy * (0.7 + state.windStrength * 0.9) * clampDt;
          if (d.y < -0.3 || Math.abs(d.x - camX) > 24) {
            d.x = camX + (Math.random() - 0.35) * 40;
            d.y = 11 + Math.random() * 5;
            d.z = (Math.random() - 0.5) * 14;
          }
        }
        dummy.position.set(d.x, d.y, d.z);
        if (isFirefly) {
          const pulse = (0.55 + 0.45 * Math.sin(elapsed * 3.6 + d.phase)) * d.scale * 0.52;
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(pulse);
        } else {
          dummy.rotation.set(elapsed * 1.4 + d.phase, elapsed * 2.1 + d.phase, Math.sin(elapsed * 2 + d.phase));
          dummy.scale.setScalar(d.scale);
        }
        dummy.updateMatrix();
        leafInst.setMatrixAt(i, dummy.matrix);
      }
      leafInst.instanceMatrix.needsUpdate = true;
    }

    // Ground Mist Ribbons (Harmonized with FogExp2 Horizon Tint)
    const mistOp = (state.isInterior ? state.fogDensity * 0.14 : state.fogDensity * 0.36);
    mistGroup.visible = mistOp > 0.01;
    if (mistGroup.visible) {
      mistMat.opacity = mistOp;
      mistMat.color.copy(scene.fog.color).lerp(tmpMistLight, 0.24);
      for (const m of mistSprites) {
        m.sp.position.x = camX + (((m.baseX + elapsed * m.speed * (1 + state.windStrength) + 30) % 60) - 30);
      }
    }

    if (bloomPass) {
      bloomPass.strength = tp.bloom + state.lightningFlash * 0.35;
    }

    return {
      timeOfDay: state.timeKey,
      sunFactor: state.sunFactor,
      duskFactor: state.duskFactor,
      nightFactor: state.nightFactor,
      weather: state.weatherKey,
      rainIntensity: state.rainIntensity,
      fogDensity: state.fogDensity,
      windStrength: state.windStrength,
      lightningFlash: state.lightningFlash,
      moonPhase: mp.id,
      envKey: state.envKey,
      envIntensity: state.envIntensity,
    };
  }

  function resize(w, h) {
    if (composer) composer.setSize(w, h);
    if (bloomPass) bloomPass.setSize(w, h);
  }

  function render() {
    if (composer) composer.render();
    else if (renderer && typeof renderer.render === 'function') renderer.render(scene, camera);
  }

  function getEnvironmentInfo() {
    return {
      enabled: !!pmremGenerator,
      activeKey: state.envKey,
      intensity: state.envIntensity,
      cachedKeys: Array.from(pmremCache.keys()),
    };
  }

  function dispose() {
    if (scene && activeEnvTexture && scene.environment === activeEnvTexture) {
      scene.environment = null;
    }
    activeEnvTexture = null;
    for (const rt of pmremCache.values()) {
      try { rt.dispose(); } catch (_) {}
    }
    pmremCache.clear();
    if (pmremGenerator) {
      try { pmremGenerator.dispose(); } catch (_) {}
      pmremGenerator = null;
    }
    for (const d of disposables) { try { d.dispose(); } catch (_) {} }
    disposables.length = 0;
    if (bloomPass && typeof bloomPass.dispose === 'function') {
      try { bloomPass.dispose(); } catch (_) {}
      bloomPass = null;
    }
    if (composer && composer.dispose) {
      try { composer.dispose(); } catch (_) {}
      composer = null;
    }
  }

  return {
    state,
    setTime,
    cycleMoon,
    setWeather,
    setAutoCycle,
    configureForScene,
    triggerPulse,
    getEnvironmentInfo,
    update,
    resize,
    render,
    dispose,
  };
}
