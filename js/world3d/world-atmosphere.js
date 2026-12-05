/**
 * world-atmosphere.js
 * Dynamic Sky Dome, 4-Phase Moon, Twinkling Stars, 3-Time-of-Day Lighting,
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
    skyTop: 0x3b78d8,
    skyMid: 0x9ac8f6,
    skyHor: 0xf4ece6,
    fogCol: 0xdce8f6,
    sunCol: 0xfff5e0,
    sunInt: 2.35,
    sunPos: [-16, 22, 14],
    hemiSky: 0xd8ecff,
    hemiGnd: 0x9eaec6,
    hemiInt: 1.15,
    ambCol: 0xcfe2f8,
    ambInt: 0.62,
    sunFactor: 1.0,
    duskFactor: 0.0,
    nightFactor: 0.0,
    starAlpha: 0.0,
    moonAlpha: 0.12,
    bloom: 0.34,
  },
  dusk: {
    label: '黄昏',
    skyTop: 0x262958,
    skyMid: 0xa64b5c,
    skyHor: 0xffb36c,
    fogCol: 0xbb7d76,
    sunCol: 0xffa85c,
    sunInt: 2.25,
    sunPos: [20, 9, 10],
    hemiSky: 0xffc899,
    hemiGnd: 0x5c3c4c,
    hemiInt: 0.92,
    ambCol: 0xd99b84,
    ambInt: 0.56,
    sunFactor: 0.3,
    duskFactor: 1.0,
    nightFactor: 0.25,
    starAlpha: 0.35,
    moonAlpha: 0.65,
    bloom: 0.44,
  },
  night: {
    label: '夜晚',
    skyTop: 0x091026,
    skyMid: 0x16254a,
    skyHor: 0x2a3f70,
    fogCol: 0x1c2b4a,
    sunCol: 0x9dc2ff,
    sunInt: 1.32,
    sunPos: [10, 22, -16],
    hemiSky: 0x7ba2de,
    hemiGnd: 0x2c3b5e,
    hemiInt: 0.96,
    ambCol: 0x6b88c0,
    ambInt: 0.72,
    sunFactor: 0.0,
    duskFactor: 0.0,
    nightFactor: 1.0,
    starAlpha: 1.0,
    moonAlpha: 1.0,
    bloom: 0.36,
  },
});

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

  // 1. Lighting Rig
  const keyLight = new THREE.DirectionalLight(0xfff5e0, 2.2);
  keyLight.position.set(-16, 22, 14);
  if (!isSoftware) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -24;
    keyLight.shadow.camera.right = 24;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    keyLight.shadow.bias = -0.0005;
  }
  const hemiLight = new THREE.HemisphereLight(0xd8ecff, 0x9eaec6, 1.1);
  const ambLight = new THREE.AmbientLight(0xcfe2f8, 0.58);
  const pulseLight = new THREE.PointLight(0x7dd3fc, 0, 28, 1.4);
  pulseLight.position.set(0, 6, 2);
  scene.add(keyLight, hemiLight, ambLight, pulseLight);

  scene.fog = new THREE.FogExp2(0xdce8f6, 0.012);

  // 2. Gradient Sky Dome Shader
  const skyGeo = track(new THREE.SphereGeometry(115, 28, 18));
  const skyMat = track(new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(0x3b78d8) },
      uMid: { value: new THREE.Color(0x9ac8f6) },
      uHor: { value: new THREE.Color(0xf4ece6) },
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
      uniform float uFlash;
      varying vec3 vPos;
      void main() {
        float h = clamp(vPos.y, 0.0, 1.0);
        vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.28, h));
        col = mix(col, uTop, smoothstep(0.24, 0.82, h));
        col += vec3(0.75, 0.85, 1.0) * uFlash * 0.7;
        gl_FragColor = vec4(col, 1.0);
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
    map: worldTex.leafSprite('maple'),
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
    map: worldTex.glowDisc(),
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
  if (!isSoftware) {
    try {
      const sz = renderer.getSize(new THREE.Vector2());
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(Math.max(1, sz.x), Math.max(1, sz.y)), 0.30, 0.48, 1.04);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    } catch (_) {
      composer = null;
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
  };

  const tmpTop = new THREE.Color();
  const tmpMid = new THREE.Color();
  const tmpHor = new THREE.Color();
  const tmpFog = new THREE.Color();
  const tmpSun = new THREE.Color();
  const tmpHS = new THREE.Color();
  const tmpHG = new THREE.Color();
  const tmpAmb = new THREE.Color();

  function setTime(key) {
    if (TIME_PRESETS[key]) state.timeKey = key;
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
    leafMat.map = worldTex.leafSprite(state.leafType);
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

    // Sky & Fog interpolation
    tmpTop.setHex(tp.skyTop); tmpMid.setHex(tp.skyMid); tmpHor.setHex(tp.skyHor);
    tmpFog.setHex(tp.fogCol);
    if (state.fogDensity > 0.1) {
      tmpFog.lerp(new THREE.Color(state.nightFactor > 0.5 ? 0x3b4968 : 0xdce4ee), state.fogDensity * 0.45);
    }
    skyMat.uniforms.uTop.value.lerp(tmpTop, lerpK);
    skyMat.uniforms.uMid.value.lerp(tmpMid, lerpK);
    skyMat.uniforms.uHor.value.lerp(tmpHor, lerpK);
    skyMat.uniforms.uFlash.value = state.lightningFlash;
    skyDome.position.x = camX;

    scene.fog.color.lerp(tmpFog, lerpK);
    const baseFog = state.isInterior ? 0.0085 : 0.011;
    scene.fog.density = baseFog + state.fogDensity * (state.isInterior ? 0.018 : 0.036);

    // Lights
    tmpSun.setHex(tp.sunCol); tmpHS.setHex(tp.hemiSky); tmpHG.setHex(tp.hemiGnd); tmpAmb.setHex(tp.ambCol);
    keyLight.color.lerp(tmpSun, lerpK);
    keyLight.intensity += ((tp.sunInt * (1 - state.fogDensity * 0.35) + state.lightningFlash * 3.8) - keyLight.intensity) * lerpK;
    keyLight.position.set(tp.sunPos[0] + camX * 0.4, tp.sunPos[1], tp.sunPos[2]);
    hemiLight.color.lerp(tmpHS, lerpK);
    hemiLight.groundColor.lerp(tmpHG, lerpK);
    hemiLight.intensity += ((tp.hemiInt + (state.isInterior ? 0.25 : 0)) - hemiLight.intensity) * lerpK;
    ambLight.color.lerp(tmpAmb, lerpK);
    ambLight.intensity += ((tp.ambInt + (state.isInterior ? 0.25 : 0)) - ambLight.intensity) * lerpK;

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

    // Ground Mist Ribbons
    const mistOp = (state.isInterior ? state.fogDensity * 0.14 : state.fogDensity * 0.36);
    mistGroup.visible = mistOp > 0.01;
    if (mistGroup.visible) {
      mistMat.opacity = mistOp;
      mistMat.color.setHex(state.nightFactor > 0.5 ? 0x5c729c : 0xe2eaf6);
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
    };
  }

  function resize(w, h) {
    if (composer) composer.setSize(w, h);
    if (bloomPass) bloomPass.setSize(w, h);
  }

  function render() {
    if (composer) composer.render();
    else renderer.render(scene, camera);
  }

  function dispose() {
    for (const d of disposables) { try { d.dispose(); } catch (_) {} }
    disposables.length = 0;
    if (composer && composer.dispose) { try { composer.dispose(); } catch (_) {} }
  }

  return {
    state,
    setTime,
    cycleMoon,
    setWeather,
    setAutoCycle,
    configureForScene,
    triggerPulse,
    update,
    resize,
    render,
    dispose,
  };
}
