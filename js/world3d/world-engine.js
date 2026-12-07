/**
 * world-engine.js
 * 《转生千金～到了异世界就要悠闲地生活》 Ultra-Detailed 45-Scene HD-2D World Engine
 *
 * Exposes window.WorldStage3D.
 * Features:
 * - Lazy-loaded ES module architecture across all 45 interconnected scenes
 * - WASD + Shift sprint + [E] Portal & Micro-Interaction controls
 * - Live Time of Day (清晨 / 黄昏 / 夜晚), 4 Moon Phases, Auto-Cycle & 5 Weather Modes
 * - Procedural WebAudio SFX & Weather Ambience + Seamless integration with game.js BGM
 * - Dual Mode: Live 3D Backdrop during Story/Free-Roam + Full Interactive 45-Scene World Explorer
 */

import * as THREE from '../vendor/three/three.module.min.js';
import { EffectComposer } from '../vendor/three/EffectComposer.js';
import { RenderPass } from '../vendor/three/RenderPass.js';
import { UnrealBloomPass } from '../vendor/three/UnrealBloomPass.js';
import { Pass, FullScreenQuad } from '../vendor/three/Pass.js';
import { OutputPass } from '../vendor/three/OutputPass.js';
import { createPBRTextureLibrary } from '../stage3d/textures-pbr.js';
import { WORLD_REGIONS, WORLD_SCENES, WORLD_SCENE_LIST, resolveWorldSceneId, validateWorldGraph } from './world-map-registry.js';
import { createWorldTextureLibrary } from './world-textures.js';
import { createWorldHelpers } from './world-helpers.js';
import { createWorldAtmosphere, TIME_PRESETS, MOON_PHASES, WEATHER_MODES } from './world-atmosphere.js';
import { createSpriteActor } from './world-player.js';
import * as worldModels from './world-models.js';
import { LAYER_MANIFEST } from './layers/manifest.js';

const SOFTWARE_RE = /SwiftShader|llvmpipe|Software|Basic Render|Mesa OffScreen|Google SwiftShader/i;
const SOFTWARE_IDLE_GAP_MS = 180;

const LAYER_SPECS = Object.freeze([
  Object.freeze({ key: 'far', fnName: 'enhanceFar' }),
  Object.freeze({ key: 'near', fnName: 'enhanceNear' }),
  Object.freeze({ key: 'props', fnName: 'enhanceProps' }),
]);

export const INSPECT_CAMERA_PRESETS = Object.freeze(['hero', 'near', 'props', 'far']);

const WINDOWLESS_INTERIOR_SCENES = Object.freeze(new Set(['cellar', 'secret']));

// Cinematic grade (linear HDR, before ACES): time-of-day base keys, blended by env dusk/night factors
const WORLD_GRADE_BY_TIME = Object.freeze({
  dawn: Object.freeze({ exposure: 1.0, contrast: 1.06, saturation: 1.03, gain: Object.freeze([1.015, 1.0, 0.975]) }),
  dusk: Object.freeze({ exposure: 0.98, contrast: 1.10, saturation: 1.04, gain: Object.freeze([1.045, 0.99, 0.925]) }),
  night: Object.freeze({ exposure: 0.94, contrast: 1.12, saturation: 0.90, gain: Object.freeze([0.93, 0.98, 1.07]) }),
});
const WORLD_GRADE_INTERIOR = Object.freeze({ exposure: 1.06, contrast: 1.04, saturation: 1.02 });
// Optional per-scene multiplicative grade overrides: { exposure, contrast, saturation, gain: [r, g, b] }
const WORLD_SCENE_GRADE_OVERRIDES = Object.freeze({});
// Rough mean radiance of each procedural PMREM environment (sprite-actor fill estimate)
const ACTOR_ENV_RADIANCE = Object.freeze({ dawn: 0.55, day: 0.6, sunset: 0.42, night: 0.14, interior: 0.32 });
const ACTOR_FLASH_WHITE = new THREE.Color(0xe8f0ff);
// Painted-backdrop colour multipliers per time of day (applied relative to each painting's native time)
const BACKDROP_TIME_DAWN = new THREE.Color(1.0, 1.0, 1.0);
const BACKDROP_TIME_DUSK = new THREE.Color(0.92, 0.8, 0.72);
const BACKDROP_TIME_NIGHT = new THREE.Color(0.36, 0.42, 0.58);

const GRAND_EXPLORER_CAMERA_SCENES = Object.freeze(new Set([
  'auditorium',
  'chapel',
  'clocktower',
  'study',
  'library',
  'academy_gate',
  'wind_god_altar',
  'ice_palace_mind',
  'dream_duel_arena',
]));

const CAM_MIN_PITCH = (6 * Math.PI) / 180;
const CAM_MAX_PITCH = (62 * Math.PI) / 180;
const CAM_MAX_YAW = Math.PI;
const CAM_MIN_ZOOM = 0.28;
const CAM_MAX_ZOOM = 2.2;
const CAM_MIN_FLOOR_Y = 0.45;
const CAM_DAMP_RATE = 10.5;

const FEATURED_SCENE_IDS = Object.freeze([
  'town',
  'star_festival_plaza',
  'chenglan_town',
  'garden',
  'market',
  'capital_belltower',
  'academy_gate',
  'beach',
  'clocktower',
  'ice_palace_mind',
]);

/**
 * Explicit registry of scene IDs that ship optional 3-layer refinement plugins
 * under ./layers/<id>/{far,near,props}.js.
 * Staying opt-in guarantees zero speculative HTTP 404 noise for unsplit scenes.
 * Auto-populated on startup from ./layers/manifest.js (LAYER_MANIFEST) so both
 * HTTP ESM and file:// bundled runtimes discover all refined scenes with 0 404s.
 * Can also be extended at runtime via ENHANCED_LAYER_SCENES.add(id),
 * WorldStage3D.registerEnhancedScene(id, layers), window.__WORLD3D_LAYER_MANIFEST__,
 * window.__WORLD3D_LAYERS__[id], or sceneMeta.layers / built.layers.
 */
export const ENHANCED_LAYER_SCENES = new Set();

function _hasValidLayerEntry(spec) {
  if (!spec) return false;
  if (spec === true) return true;
  if (Array.isArray(spec)) return spec.some((k) => LAYER_SPECS.some((ls) => ls.key === k));
  if (spec instanceof Set) return LAYER_SPECS.some((ls) => spec.has(ls.key));
  if (typeof spec === 'object') return LAYER_SPECS.some((ls) => Boolean(spec[ls.key]));
  return false;
}

if (LAYER_MANIFEST && typeof LAYER_MANIFEST === 'object') {
  for (const [sceneId, layers] of Object.entries(LAYER_MANIFEST)) {
    if (sceneId && _hasValidLayerEntry(layers)) {
      ENHANCED_LAYER_SCENES.add(sceneId);
    }
  }
}

/**
 * Cinematic depth-of-field + grade pass (replaces the old screen-band tilt-shift).
 * Runs in linear HDR right after UnrealBloomPass and before OutputPass:
 * - Reads the MSAA-resolved scene depth, focuses on the hero (view-space distance set per frame)
 * - Half-res CoC + golden-angle scatter-as-gather bokeh (background cannot bleed over sharper
 *   foreground; near-field blur spreads softly over in-focus edges)
 * - Full-res composite keeps the focal plane razor-sharp, then applies the per-scene grade
 *   (exposure / white-balance gain / log contrast / saturation), split-toning and vignette
 * - Public `uniforms` keep the legacy tilt-shift names (uStrength, uSplitToneStrength, uShadowTint,
 *   uHighlightTint, uVignetteStrength, uVignetteColor, uResolution) so existing callers stay valid
 */
const DOF_FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const DOF_COC_GLSL = /* glsl */ `
  #include <packing>
  uniform float uCameraNear;
  uniform float uCameraFar;
  uniform float uFocusDist;
  uniform float uFocusBand;
  uniform float uFarK;
  uniform float uNearK;
  uniform float uMaxFar;
  uniform float uMaxNear;

  // Signed circle of confusion in full-res pixels: < 0 near field, > 0 far field, 0 inside the focal band
  float dofSignedCoc(float depth) {
    float z = -perspectiveDepthToViewZ(depth, uCameraNear, uCameraFar);
    float dz = z - uFocusDist;
    float farC = uFarK * max(0.0, dz - uFocusBand) / max(z, 0.05);
    float nearC = uNearK * max(0.0, -dz - uFocusBand * 0.75) / max(z, 0.05);
    return clamp(farC, 0.0, uMaxFar) - clamp(nearC, 0.0, uMaxNear);
  }
`;

const DOF_GRADE_UNIFORM_DEFAULTS = Object.freeze({
  exposure: 1.0,
  contrast: 1.0,
  saturation: 1.0,
  gain: Object.freeze([1.0, 1.0, 1.0]),
});

class WorldCinematicDofPass extends Pass {
  constructor(camera, width, height) {
    super();
    this.camera = camera;
    this.needsSwap = true;
    this.dofActive = false;

    const halfOpts = {
      type: THREE.HalfFloatType,
      depthBuffer: false,
      stencilBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    };
    this.halfA = new THREE.WebGLRenderTarget(1, 1, halfOpts);
    this.halfB = new THREE.WebGLRenderTarget(1, 1, halfOpts);
    this.halfA.texture.name = 'WorldDof.coc';
    this.halfB.texture.name = 'WorldDof.blur';

    // Shared focus/CoC uniforms (same objects referenced by all three materials)
    this.cocUniforms = {
      uCameraNear: { value: 0.2 },
      uCameraFar: { value: 260 },
      uFocusDist: { value: 12.0 },
      uFocusBand: { value: 2.6 },
      uFarK: { value: 9.0 },
      uNearK: { value: 12.0 },
      uMaxFar: { value: 8.5 },
      uMaxNear: { value: 12.0 },
    };

    this.uniforms = {
      tDiffuse: { value: null },
      tDepth: { value: null },
      tBlur: { value: null },
      uDofOn: { value: 0.0 },
      uResolution: { value: new THREE.Vector2(Math.max(1, width), Math.max(1, height)) },
      uStrength: { value: 1.0 },
      uGradeExposure: { value: DOF_GRADE_UNIFORM_DEFAULTS.exposure },
      uGradeContrast: { value: DOF_GRADE_UNIFORM_DEFAULTS.contrast },
      uGradeSaturation: { value: DOF_GRADE_UNIFORM_DEFAULTS.saturation },
      uGradeGain: { value: new THREE.Color(1, 1, 1) },
      uSplitToneStrength: { value: 0.56 },
      uShadowTint: { value: new THREE.Color(0.955, 0.982, 1.045) },
      uHighlightTint: { value: new THREE.Color(1.036, 1.012, 0.965) },
      uVignetteStrength: { value: 0.22 },
      uVignetteColor: { value: new THREE.Color(0.76, 0.84, 0.96) },
      ...this.cocUniforms,
    };

    this.cocMaterial = new THREE.ShaderMaterial({
      name: 'WorldDofCoc',
      uniforms: {
        tColor: { value: null },
        tDepth: { value: null },
        uSrcTexel: { value: new THREE.Vector2(1, 1) },
        ...this.cocUniforms,
      },
      vertexShader: DOF_FULLSCREEN_VERT,
      fragmentShader: /* glsl */ `
        ${DOF_COC_GLSL}
        uniform sampler2D tColor;
        uniform sampler2D tDepth;
        uniform vec2 uSrcTexel;
        varying vec2 vUv;
        void main() {
          vec3 col = texture2D(tColor, vUv).rgb;
          vec2 h = uSrcTexel * 0.5;
          float c0 = dofSignedCoc(texture2D(tDepth, vUv + vec2(-h.x, -h.y)).x);
          float c1 = dofSignedCoc(texture2D(tDepth, vUv + vec2( h.x, -h.y)).x);
          float c2 = dofSignedCoc(texture2D(tDepth, vUv + vec2(-h.x,  h.y)).x);
          float c3 = dofSignedCoc(texture2D(tDepth, vUv + vec2( h.x,  h.y)).x);
          // Front-most CoC wins: silhouettes never smear the sharp hero into the blurred backdrop
          float coc = min(min(c0, c1), min(c2, c3));
          gl_FragColor = vec4(max(col, vec3(0.0)), coc * 0.5);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });

    this.blurMaterial = new THREE.ShaderMaterial({
      name: 'WorldDofGather',
      defines: { DOF_TAPS: 36 },
      uniforms: {
        tInput: { value: null },
        uTexel: { value: new THREE.Vector2(1, 1) },
        uMaxRadius: { value: 6.0 },
      },
      vertexShader: DOF_FULLSCREEN_VERT,
      fragmentShader: /* glsl */ `
        uniform sampler2D tInput;
        uniform vec2 uTexel;
        uniform float uMaxRadius;
        varying vec2 vUv;
        void main() {
          vec4 c = texture2D(tInput, vUv);
          float cCoc = c.a;
          float cSize = abs(cCoc);
          vec3 acc = c.rgb;
          float tot = 1.0;
          float nearCov = 0.0;
          for (int i = 0; i < DOF_TAPS; i++) {
            float fi = float(i) + 0.5;
            float r = uMaxRadius * sqrt(fi / float(DOF_TAPS));
            float ang = fi * 2.39996323;
            vec2 uvS = clamp(vUv + vec2(cos(ang), sin(ang)) * r * uTexel, vec2(0.0005), vec2(0.9995));
            vec4 s = texture2D(tInput, uvS);
            float sSize = abs(s.a);
            // A sample behind the centre may only spread as far as the centre's own blur allows
            if (s.a > cCoc) sSize = min(sSize, cSize * 2.0);
            float m = smoothstep(r - 0.5, r + 0.5, sSize);
            acc += mix(acc / tot, s.rgb, m);
            tot += 1.0;
            if (s.a < -0.25) nearCov = max(nearCov, m * smoothstep(0.25, 1.25, -s.a));
          }
          gl_FragColor = vec4(acc / tot, nearCov);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });

    this.compositeMaterial = new THREE.ShaderMaterial({
      name: 'WorldDofCompositeGrade',
      uniforms: this.uniforms,
      vertexShader: DOF_FULLSCREEN_VERT,
      fragmentShader: /* glsl */ `
        ${DOF_COC_GLSL}
        uniform sampler2D tDiffuse;
        uniform sampler2D tDepth;
        uniform sampler2D tBlur;
        uniform float uDofOn;
        uniform vec2 uResolution;
        uniform float uStrength;
        uniform float uGradeExposure;
        uniform float uGradeContrast;
        uniform float uGradeSaturation;
        uniform vec3 uGradeGain;
        uniform float uSplitToneStrength;
        uniform vec3 uShadowTint;
        uniform vec3 uHighlightTint;
        uniform float uVignetteStrength;
        uniform vec3 uVignetteColor;
        varying vec2 vUv;

        float getLuma(vec3 c) {
          return dot(c, vec3(0.2126, 0.7152, 0.0722));
        }

        void main() {
          vec4 sharp = texture2D(tDiffuse, vUv);
          vec3 col = sharp.rgb;

          if (uDofOn > 0.5) {
            float coc = dofSignedCoc(texture2D(tDepth, vUv).x);
            vec4 bl = texture2D(tBlur, vUv);
            float selfMix = smoothstep(0.45, 1.9, abs(coc));
            float k = max(selfMix, clamp(bl.a, 0.0, 1.0));
            col = mix(col, bl.rgb, k);
          }

          col = max(col, vec3(0.0));

          // Per-scene grade in linear HDR (before ACES in OutputPass)
          col *= uGradeExposure * uGradeGain;
          vec3 logC = log2(max(col, vec3(1e-5)) / 0.18);
          col = 0.18 * exp2(logC * uGradeContrast);
          float gl = getLuma(col);
          col = max(mix(vec3(gl), col, uGradeSaturation), vec3(0.0));

          // Restrained split-toning (cool shadows / warm highlights)
          float luma = getLuma(col);
          float shadowMask = 1.0 - smoothstep(0.03, 0.34, luma);
          float highMask = smoothstep(0.38, 1.25, luma);
          float splitAmt = clamp(uSplitToneStrength, 0.0, 1.0);
          vec3 splitMul = mix(vec3(1.0), uShadowTint, shadowMask * splitAmt)
                        * mix(vec3(1.0), uHighlightTint, highMask * splitAmt);
          col *= splitMul;

          // Soft vignette
          vec2 vp = (vUv - 0.5) * vec2(1.04, 1.0);
          float distSq = dot(vp, vp);
          float vig = smoothstep(0.20, 0.78, distSq) * clamp(uVignetteStrength, 0.0, 1.0);
          col *= mix(vec3(1.0), uVignetteColor, vig);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });

    this.fsQuad = new FullScreenQuad(this.compositeMaterial);
    this.setSize(width, height);
  }

  setSize(width, height) {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    const hw = Math.max(1, Math.round(w * 0.5));
    const hh = Math.max(1, Math.round(h * 0.5));
    this.halfA.setSize(hw, hh);
    this.halfB.setSize(hw, hh);
    this.uniforms.uResolution.value.set(w, h);
    this.cocMaterial.uniforms.uSrcTexel.value.set(1 / w, 1 / h);
    this.blurMaterial.uniforms.uTexel.value.set(1 / hw, 1 / hh);
  }

  render(renderer, writeBuffer, readBuffer) {
    const depthTex = readBuffer && readBuffer.depthTexture ? readBuffer.depthTexture : null;
    const cam = this.camera;
    const maxCoc = Math.max(this.cocUniforms.uMaxFar.value, this.cocUniforms.uMaxNear.value);
    const dofOn = !!(depthTex && cam && maxCoc > 0.35);
    this.dofActive = dofOn;

    if (dofOn) {
      this.cocUniforms.uCameraNear.value = cam.near;
      this.cocUniforms.uCameraFar.value = cam.far;

      this.cocMaterial.uniforms.tColor.value = readBuffer.texture;
      this.cocMaterial.uniforms.tDepth.value = depthTex;
      this.fsQuad.material = this.cocMaterial;
      renderer.setRenderTarget(this.halfA);
      this.fsQuad.render(renderer);

      this.blurMaterial.uniforms.tInput.value = this.halfA.texture;
      this.blurMaterial.uniforms.uMaxRadius.value = Math.max(1.0, maxCoc * 0.5);
      this.fsQuad.material = this.blurMaterial;
      renderer.setRenderTarget(this.halfB);
      this.fsQuad.render(renderer);
    }

    this.uniforms.tDiffuse.value = readBuffer.texture;
    this.uniforms.tDepth.value = depthTex;
    this.uniforms.tBlur.value = this.halfB.texture;
    this.uniforms.uDofOn.value = dofOn ? 1.0 : 0.0;
    this.fsQuad.material = this.compositeMaterial;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.fsQuad.render(renderer);
  }

  dispose() {
    this.halfA.dispose();
    this.halfB.dispose();
    this.cocMaterial.dispose();
    this.blurMaterial.dispose();
    this.compositeMaterial.dispose();
    this.fsQuad.dispose();
  }
}

/* ============================================================================
 * Procedural Dynamic Wet Ground Puddles & Concentric Raindrop Ripples (GLSL)
 * Lightweight exterior ground overlay (y = 0.012, polygonOffset, zero transmission):
 * - Low-frequency FBM + cobblestone seam noise forms organic puddle islands
 * - Fresnel sky / sunset / cold-moon / elongated warm streetlamp reflections
 * - Dual-layer expanding concentric raindrop ripples driven by uTime & uRain
 * - Soft dark damp rim halo + automatic 0-cost sleep when puddleLevel <= 0.005
 * ============================================================================ */
function createDynamicWetPuddleOverlay(THREE, { width = 44, depth = 18, y = 0.012, centerX = 0, centerZ = 0 } = {}) {
  const geo = new THREE.PlaneGeometry(width, depth, 1, 1);
  geo.rotateX(-Math.PI * 0.5);

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    uniforms: {
      uTime: { value: 0 },
      uPuddleLevel: { value: 0 },
      uRainIntensity: { value: 0 },
      uDuskFactor: { value: 0 },
      uNightFactor: { value: 0 },
      uLightningFlash: { value: 0 },
      uSkyTopCol: { value: new THREE.Color(0x3b7be0) },
      uSkyHorCol: { value: new THREE.Color(0xdce8f8) },
      uLampCol: { value: new THREE.Color(0xffc36e) },
      uMoonCol: { value: new THREE.Color(0x8ec5ff) },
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
      uniform float uPuddleLevel;
      uniform float uRainIntensity;
      uniform float uDuskFactor;
      uniform float uNightFactor;
      uniform float uLightningFlash;
      uniform vec3 uSkyTopCol;
      uniform vec3 uSkyHorCol;
      uniform vec3 uLampCol;
      uniform vec3 uMoonCol;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      vec2 hash22(vec2 p) {
        float n = sin(dot(p, vec2(127.1, 311.7))) * 43758.5453;
        return fract(vec2(n, n * 1.2154));
      }

      float valueNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm3(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 3; i++) {
          v += a * valueNoise(p);
          p = rot * p * 2.04 + vec2(13.7, 9.2);
          a *= 0.48;
        }
        return v;
      }

      // Concentric expanding raindrop ripple layer -> returns (gradX, gradZ, ringCrest)
      vec3 rippleLayer(vec2 wp, float scale, float speed, float time) {
        vec2 p = wp * scale;
        vec2 cell = floor(p);
        vec2 f = fract(p);
        vec2 grad = vec2(0.0);
        float crest = 0.0;

        for (int oy = -1; oy <= 1; oy++) {
          for (int ox = -1; ox <= 1; ox++) {
            vec2 nb = cell + vec2(float(ox), float(oy));
            vec2 rnd = hash22(nb);
            float cycle = fract(time * speed + rnd.x * 3.7 + rnd.y * 5.3);
            vec2 center = vec2(float(ox), float(oy)) + 0.18 + rnd * 0.64;
            vec2 diff = f - center;
            float dist = length(diff);
            float radius = cycle * 0.88;
            float band = dist - radius;
            float env = exp(-abs(band) * 18.0) * (1.0 - cycle) * (1.0 - cycle) * smoothstep(0.02, 0.14, cycle);
            float wave = sin(band * 36.0) * env;
            vec2 dir = diff / max(dist, 0.001);
            grad += dir * wave;
            crest += max(0.0, cos(band * 36.0)) * env;
          }
        }
        return vec3(grad, crest);
      }

      void main() {
        float level = clamp(uPuddleLevel, 0.0, 1.0);
        if (level < 0.005) discard;

        // Soft fade at overlay edges so no rectangular boundary is ever visible
        float edgeX = smoothstep(0.0, 0.10, vUv.x) * smoothstep(0.0, 0.10, 1.0 - vUv.x);
        float edgeZ = smoothstep(0.0, 0.14, vUv.y) * smoothstep(0.0, 0.14, 1.0 - vUv.y);
        float edgeFade = edgeX * edgeZ;
        if (edgeFade < 0.004) discard;

        vec2 wp = vWorldPos.xz;

        // Organic low-frequency FBM puddle basin + subtle cobblestone mortar seam affinity
        float macro = fbm3(wp * 0.165 + vec2(3.1, -2.4));
        float detail = fbm3(wp * 0.44 + vec2(-6.7, 4.9));
        vec2 brickUv = wp * vec2(0.92, 1.38);
        brickUv.x += mod(floor(brickUv.y), 2.0) * 0.5;
        vec2 bf = abs(fract(brickUv) - 0.5);
        float seam = smoothstep(0.41, 0.49, max(bf.x, bf.y));
        float basin = macro * 0.72 + detail * 0.28 + seam * 0.085;

        float thresh = mix(0.75, 0.36, level);
        float puddleCore = smoothstep(thresh, thresh + 0.13, basin);
        float wetRim = smoothstep(thresh - 0.13, thresh + 0.02, basin) * (1.0 - puddleCore * 0.88);
        if (puddleCore + wetRim < 0.005) discard;

        // Expanding concentric raindrop ripples + subtle wind micro-wave
        float rippleAmt = mix(0.18, 1.0, clamp(uRainIntensity * 1.15, 0.0, 1.0));
        vec3 ripA = rippleLayer(wp, 0.78, 0.62, uTime);
        vec3 ripB = rippleLayer(wp + vec2(4.7, -2.9), 1.32, 0.84, uTime * 1.12 + 1.9);
        vec2 windWave = vec2(
          sin(wp.x * 1.9 + uTime * 1.3) * 0.018,
          cos(wp.y * 2.2 - uTime * 1.1) * 0.018
        );
        vec2 ripGrad = (ripA.xy * 0.095 + ripB.xy * 0.068) * rippleAmt + windWave;
        float ripCrest = clamp((ripA.z * 0.65 + ripB.z * 0.55) * rippleAmt, 0.0, 1.0);

        vec3 N = normalize(vec3(ripGrad.x, 1.0, ripGrad.y));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = 0.12 + 0.88 * pow(1.0 - ndotv, 3.4);

        // Sky / Sunset / Cold-Moon gradient reflection
        float skyMix = clamp(pow(1.0 - ndotv, 1.35) + ripGrad.y * 0.85, 0.0, 1.0);
        vec3 reflCol = mix(uSkyTopCol, uSkyHorCol, skyMix);
        float warmGlow = clamp(max(uDuskFactor * 0.90, uNightFactor * 0.95), 0.0, 1.0);

        // Elongated anisotropic warm streetlamp & window reflection columns along walkway
        float wobX = wp.x + ripGrad.x * 4.2 + sin(wp.y * 2.6 + uTime * 2.0) * 0.12;
        float lampCell = abs(fract((wobX + 3.4) / 6.8) - 0.5) * 6.8;
        float lampColA = exp(-lampCell * lampCell * 2.6) * smoothstep(-8.5, 5.0, wp.y);
        float lampCellB = abs(fract((wobX - 1.1) / 4.5) - 0.5) * 4.5;
        float lampColB = exp(-lampCellB * lampCellB * 4.4) * smoothstep(-6.0, 4.0, wp.y);
        float streakBreak = 0.68 + 0.32 * sin(wp.y * 5.2 + ripGrad.y * 22.0 - uTime * 2.6);
        float lampMask = clamp((lampColA * 0.92 + lampColB * 0.45) * streakBreak, 0.0, 1.2);
        reflCol += uLampCol * lampMask * (0.14 + warmGlow * 0.62);

        // Cool moonlight / ice-crystal cyan streak at night & subtle dawn sky shimmer
        float moonCell = abs(fract((wobX + 0.6) / 11.0) - 0.5) * 11.0;
        float moonStreak = exp(-moonCell * moonCell * 1.4) * (0.45 + 0.55 * streakBreak);
        reflCol += uMoonCol * moonStreak * (uNightFactor * 0.34 + (1.0 - warmGlow) * 0.14);

        // Lightning reflection pulse during storms (clamped to avoid bloom blowout)
        reflCol += vec3(0.68, 0.82, 1.0) * clamp(uLightningFlash, 0.0, 1.0) * 0.48;

        // Crisp delicate snow-porcelain ripple crest highlight
        reflCol += mix(vec3(0.76, 0.88, 1.0), uLampCol, warmGlow * 0.35) * ripCrest * (0.16 + 0.22 * fresnel);

        // Guard against overexposure / whiteout
        reflCol = min(reflCol, vec3(1.16));

        // Combine dark damp stone rim halo + mirror puddle core
        vec3 wetRimCol = mix(vec3(0.04, 0.06, 0.11), uSkyTopCol * 0.26, 0.35);
        vec3 coreBase = mix(vec3(0.05, 0.08, 0.14), reflCol, clamp(0.32 + fresnel * 0.68, 0.0, 1.0));

        float rimAlpha = wetRim * level * edgeFade * 0.34;
        float coreAlpha = puddleCore * level * edgeFade * clamp(0.34 + fresnel * 0.48 + ripCrest * 0.08, 0.0, 0.84);
        float finalAlpha = clamp(max(coreAlpha, rimAlpha), 0.0, 0.86);
        vec3 finalCol = mix(wetRimCol, coreBase, smoothstep(0.05, 0.65, puddleCore));

        gl_FragColor = vec4(finalCol, finalAlpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = '__world3d_dynamic_puddles__';
  mesh.position.set(centerX, y, centerZ);
  mesh.renderOrder = 2;
  mesh.frustumCulled = false;
  mesh.visible = false;

  const tmpSkyTop = new THREE.Color();
  const tmpSkyHor = new THREE.Color();
  const colDawnTop = new THREE.Color(0x3a7be0);
  const colDawnHor = new THREE.Color(0xdce9f8);
  const colDuskTop = new THREE.Color(0x2b346e);
  const colDuskHor = new THREE.Color(0xee9458);
  const colNightTop = new THREE.Color(0x132046);
  const colNightHor = new THREE.Color(0x4c78b8);

  return {
    mesh,
    update(elapsed, env, puddleLevel) {
      const lvl = THREE.MathUtils.clamp(Number(puddleLevel) || 0, 0, 1);
      mesh.visible = lvl > 0.005;
      if (!mesh.visible) return;

      const u = mat.uniforms;
      const dusk = env ? THREE.MathUtils.clamp(env.duskFactor || 0, 0, 1) : 0;
      const night = env ? THREE.MathUtils.clamp(env.nightFactor || 0, 0, 1) : 0;
      const rain = env ? THREE.MathUtils.clamp(env.rainIntensity || 0, 0, 1) : 0;
      const flash = env ? THREE.MathUtils.clamp(env.lightningFlash || 0, 0, 1) : 0;

      tmpSkyTop.copy(colDawnTop);
      tmpSkyHor.copy(colDawnHor);
      if (dusk > 0.01) {
        tmpSkyTop.lerp(colDuskTop, dusk);
        tmpSkyHor.lerp(colDuskHor, dusk);
      }
      if (night > 0.01) {
        tmpSkyTop.lerp(colNightTop, night);
        tmpSkyHor.lerp(colNightHor, night);
      }

      u.uTime.value = elapsed;
      u.uPuddleLevel.value = lvl;
      u.uRainIntensity.value = rain;
      u.uDuskFactor.value = dusk;
      u.uNightFactor.value = night;
      u.uLightningFlash.value = flash;
      u.uSkyTopCol.value.copy(tmpSkyTop);
      u.uSkyHorCol.value.copy(tmpSkyHor);
    },
    dispose() {
      if (mesh.parent) mesh.parent.remove(mesh);
      try { geo.dispose(); } catch (_) {}
      try { mat.dispose(); } catch (_) {}
    },
  };
}

/* ============================================================================
 * Interior dust motes that live only inside the window light shafts.
 * Points are sampled inside each shaft cone (cylinder local space), drift a few
 * centimetres, twinkle as they turn in the light and fade toward the floor end.
 * Brightness and tint follow the shafts' own animated opacity / colour.
 * ============================================================================ */
function createShaftDustMotes(THREE, shaftMeshes, localSpace, { perShaft = 64, maxTotal = 360 } = {}) {
  const usable = (shaftMeshes || []).filter((m) => m && m.isMesh && m.geometry);
  if (!usable.length) return null;
  const per = Math.max(12, Math.min(perShaft, Math.floor(maxTotal / usable.length)));
  const count = per * usable.length;
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count * 4);
  const tmp = new THREE.Vector3();
  let rngState = 1234567;
  const rand = () => {
    rngState = (rngState * 16807) % 2147483647;
    return (rngState - 1) / 2147483646;
  };
  let n = 0;
  for (const mesh of usable) {
    const p = mesh.geometry.parameters || {};
    let topR = Number(p.radiusTop);
    let botR = Number(p.radiusBottom);
    let height = Number(p.height);
    if (!(height > 0)) {
      mesh.geometry.computeBoundingBox();
      const bb = mesh.geometry.boundingBox;
      height = Math.max(0.5, bb.max.y - bb.min.y);
      const rr = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * 0.5;
      topR = rr * 0.4;
      botR = rr;
    }
    if (!(topR >= 0)) topR = 0.6;
    if (!(botR > 0)) botR = 2.0;
    for (let k = 0; k < per; k++) {
      const t = 0.1 + rand() * 0.78; // 0 = floor end, 1 = window end
      const radius = (botR + (topR - botR) * t) * 0.7 * Math.sqrt(rand());
      const ang = rand() * Math.PI * 2;
      tmp.set(Math.cos(ang) * radius, (t - 0.5) * height, Math.sin(ang) * radius);
      mesh.localToWorld(tmp);
      if (localSpace) localSpace.worldToLocal(tmp);
      pos[n * 3] = tmp.x;
      pos[n * 3 + 1] = tmp.y;
      pos[n * 3 + 2] = tmp.z;
      seed[n * 4] = rand() * Math.PI * 2;
      seed[n * 4 + 1] = 0.4 + rand() * 0.9;
      seed[n * 4 + 2] = 0.010 + rand() * 0.018;
      seed[n * 4 + 3] = t;
      n++;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPxPerUnit: { value: 1600 },
      uGain: { value: 0 },
      uColor: { value: new THREE.Color(1.0, 0.95, 0.86) },
    },
    vertexShader: /* glsl */ `
      attribute vec4 aSeed;
      uniform float uTime;
      uniform float uPxPerUnit;
      uniform float uGain;
      varying float vAlpha;
      void main() {
        float ph = aSeed.x;
        float sp = aSeed.y;
        vec3 p = position;
        p.x += sin(uTime * 0.11 * sp + ph) * 0.22 + sin(uTime * 0.29 * sp + ph * 2.1) * 0.06;
        p.y += sin(uTime * 0.07 * sp + ph * 1.7) * 0.30;
        p.z += cos(uTime * 0.09 * sp + ph * 0.7) * 0.22;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(-mv.z, 0.3);
        float px = aSeed.z * uPxPerUnit / dist;
        gl_PointSize = clamp(px, 1.2, 6.0);
        float tw = 0.5 + 0.5 * sin(uTime * (1.3 + sp * 1.7) + ph * 3.0);
        float beam = smoothstep(0.08, 0.35, aSeed.w) * (0.55 + 0.45 * aSeed.w);
        vAlpha = uGain * beam * (0.25 + 0.75 * tw * tw) * smoothstep(0.6, 1.6, px);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        vec2 q = gl_PointCoord * 2.0 - 1.0;
        float r2 = dot(q, q);
        if (r2 > 1.0) discard;
        float a = exp(-r2 * 3.2) * vAlpha;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });
  const points = new THREE.Points(geo, mat);
  points.name = '__world3d_shaft_dust_motes__';
  points.frustumCulled = false;
  points.renderOrder = 12;

  const tmpSize = new THREE.Vector2();
  const tmpCol = new THREE.Color();
  const warmWhite = new THREE.Color(1.0, 0.95, 0.86);
  return {
    points,
    update(elapsed, env, camera, renderer) {
      const u = mat.uniforms;
      u.uTime.value = elapsed;
      if (camera && renderer && typeof renderer.getDrawingBufferSize === 'function') {
        renderer.getDrawingBufferSize(tmpSize);
        u.uPxPerUnit.value = tmpSize.y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov || 36) * 0.5));
      }
      let opSum = 0;
      let cnt = 0;
      tmpCol.setRGB(0, 0, 0);
      for (const m of usable) {
        const mu = m.material && m.material.uniforms;
        if (mu && mu.uOpacity) {
          opSum += mu.uOpacity.value * (mu.uReadability ? mu.uReadability.value : 1.0);
          if (mu.uColor) tmpCol.add(mu.uColor.value);
        } else if (m.material) {
          opSum += Number(m.material.opacity) || 0.16;
          if (m.material.color) tmpCol.add(m.material.color);
        }
        cnt++;
      }
      const night = env ? THREE.MathUtils.clamp(env.nightFactor || 0, 0, 1) : 0;
      const shaftGain = cnt > 0 ? opSum / cnt / 0.20 : 0;
      u.uGain.value = THREE.MathUtils.clamp(shaftGain, 0, 1.4) * (1 - night * 0.45);
      if (cnt > 0) tmpCol.multiplyScalar(1 / cnt);
      u.uColor.value.copy(tmpCol).lerp(warmWhite, 0.55).multiplyScalar(1.6);
    },
    dispose() {
      if (points.parent) points.parent.remove(points);
      try { geo.dispose(); } catch (_) {}
      try { mat.dispose(); } catch (_) {}
    },
  };
}

/* ============================================================================
 * Procedural WebAudio SFX Synthesizer (Zero external audio files needed)
 * ============================================================================ */
function createWorldAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted || typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      try { ctx = new AC(); } catch (_) { return null; }
    }
    if (ctx.state === 'suspended') {
      try { ctx.resume(); } catch (_) {}
    }
    return ctx;
  }

  function tone(freq, dur = 0.25, type = 'sine', gainPeak = 0.08, delay = 0) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainPeak, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g); g.connect(c.destination);
    osc.start(now); osc.stop(now + dur + 0.02);
  }

  function playSfx(kind = 'chime') {
    if (muted) return;
    switch (kind) {
      case 'chime':
      case 'crystal':
        tone(880, 0.45, 'sine', 0.06, 0);
        tone(1318.5, 0.55, 'triangle', 0.05, 0.06);
        tone(1760, 0.7, 'sine', 0.04, 0.14);
        break;
      case 'bell':
        tone(523.25, 1.2, 'sine', 0.09, 0);
        tone(1046.5, 0.9, 'triangle', 0.045, 0.01);
        tone(1568, 0.65, 'sine', 0.025, 0.02);
        break;
      case 'organ':
        [261.6, 329.6, 392.0, 523.25].forEach((f, i) => tone(f, 1.35, 'sawtooth', 0.022, i * 0.04));
        break;
      case 'magic':
        [587.3, 739.9, 880, 1174.6, 1480].forEach((f, i) => tone(f, 0.4, 'sine', 0.045, i * 0.05));
        break;
      case 'water':
        tone(420, 0.14, 'sine', 0.05, 0);
        tone(640, 0.22, 'sine', 0.045, 0.07);
        break;
      case 'fire':
        tone(150, 0.22, 'sawtooth', 0.035, 0);
        tone(220, 0.18, 'triangle', 0.03, 0.05);
        break;
      case 'cat':
        tone(620, 0.16, 'triangle', 0.055, 0);
        tone(760, 0.24, 'sine', 0.05, 0.1);
        break;
      case 'door':
      case 'wood':
        tone(145, 0.16, 'triangle', 0.06, 0);
        tone(110, 0.2, 'sine', 0.05, 0.08);
        break;
      case 'thunder':
        tone(62, 1.1, 'sawtooth', 0.05, 0);
        tone(44, 1.4, 'triangle', 0.06, 0.12);
        break;
      case 'step':
        tone(160 + Math.random() * 45, 0.06, 'triangle', 0.022, 0);
        break;
      case 'wind':
        tone(260, 0.55, 'sine', 0.03, 0);
        tone(330, 0.65, 'sine', 0.025, 0.15);
        break;
      case 'paper':
      default:
        tone(520, 0.12, 'triangle', 0.04, 0);
        tone(680, 0.16, 'sine', 0.035, 0.05);
        break;
    }
  }

  return {
    playSfx,
    setMuted(v) { muted = !!v; },
    isMuted: () => muted,
    dispose() {
      if (ctx) {
        try {
          if (typeof ctx.close === 'function' && ctx.state !== 'closed') {
            const cp = ctx.close();
            if (cp && typeof cp.catch === 'function') cp.catch(() => {});
          }
        } catch (_) {}
        ctx = null;
      }
    },
  };
}

/* ============================================================================
 * Official 27-Track OST Registry & Dual-Protocol Crossfade BGM Engine
 * Zero external dependencies · Works natively under both http:// and file://
 * ============================================================================ */
const WORLD_BGM_VOL_STORAGE_KEY = 'ojousama_world3d_bgm_vol_v1';
const WORLD_BGM_MUTE_STORAGE_KEY = 'ojousama_world3d_bgm_muted_v1';
const WORLD_BGM_DEFAULT_VOLUME = 0.55;
const WORLD_BGM_CROSSFADE_MS = 750;

export const WORLD_BGM_TRACKS = Object.freeze([
  Object.freeze({ key: 'title_overture', file: 'Title - Main Theme.mp3', title: '雪晶序曲', scene: '主界面 · 奇幻开篇', gain: 0.98 }),
  Object.freeze({ key: 'peaceful1', file: 'Peaceful 1.mp3', title: '晨光圆舞 I', scene: '第一章 · 宅邸清晨日常', gain: 1.0 }),
  Object.freeze({ key: 'peaceful2', file: 'Peaceful 2.mp3', title: '公爵午后 II', scene: '宅邸午后 · 霁馆烟火', gain: 1.0 }),
  Object.freeze({ key: 'cheerful1', file: 'Cheerful 1.mp3', title: '阳光集市 I', scene: '集市小镇 · 花园 · 海滨', gain: 0.96 }),
  Object.freeze({ key: 'cheerful2', file: 'Cheerful 2.mp3', title: '庭院嬉游 II', scene: '三姐妹午后 · 澄岚公会', gain: 1.0 }),
  Object.freeze({ key: 'academy1', file: 'Magical Academy 1.mp3', title: '阿斯拉钟塔 I', scene: '魔法学院 · 教室 · 图书馆', gain: 0.72 }),
  Object.freeze({ key: 'academy2', file: 'Magical Academy 2.mp3', title: '星穹书库 II', scene: '学院走廊 · 课间日常', gain: 0.72 }),
  Object.freeze({ key: 'relax1', file: 'Peaceful & Relaxing 1.mp3', title: '雪夜壁炉 I', scene: '宿舍夜谈 · 篝火休憩', gain: 1.0 }),
  Object.freeze({ key: 'relax2', file: 'Peaceful & Relaxing 2.mp3', title: '霜月静思 II', scene: '雪夜露台 · 星祭 · 花坊', gain: 0.88 }),
  Object.freeze({ key: 'sacred1', file: 'Sacred 1.mp3', title: '贵族纹章 I', scene: '大礼堂 · 勇者之赐 · 仪典', gain: 1.0 }),
  Object.freeze({ key: 'sacred2', file: 'Sacred 2.mp3', title: '冰晶宫殿 II', scene: '礼拜堂 · 觉醒 · 七座山', gain: 1.0 }),
  Object.freeze({ key: 'emotional1', file: 'Emotional 1.mp3', title: '霜月挽歌', scene: '离巢告别 · 冰融 · 双轨终幕', gain: 1.0 }),
  Object.freeze({ key: 'romantic', file: 'Romantic.mp3', title: '炉火余韵', scene: '海与贝壳 · 黄昏谈心 · 求婚', gain: 1.0 }),
  Object.freeze({ key: 'northern_frontier', file: 'Travel - Northern Frontier.mp3', title: '北境远行', scene: '北风堡 · 赫兰雪原与冻土孤旅', gain: 0.90 }),
  Object.freeze({ key: 'starry_flight', file: 'Story - Starry Flight.mp3', title: '星河乘风', scene: '萤尾羊星河 · 乘风飞翔', gain: 0.92 }),
  Object.freeze({ key: 'sad1', file: 'Melancholic & Sad 1.mp3', title: '寒夜哀歌', scene: '政变火夜 · 悲剧哀悼', gain: 0.94 }),
  Object.freeze({ key: 'suspense1', file: 'Suspense - Investigation.mp3', title: '冰晶复调', scene: '血案推理 · 寒夜推演盘', gain: 0.98 }),
  Object.freeze({ key: 'upset', file: 'Upset.mp3', title: '上锁书房', scene: '暗潮对峙 · 地下酒窖 · 冰封峡谷', gain: 1.0 }),
  Object.freeze({ key: 'comedy_medium', file: 'Comical_medium-speed.mp3', title: '微服谐趣', scene: '微服私访 · 轻快诙谐', gain: 0.98 }),
  Object.freeze({ key: 'comedy_fast', file: 'Comical_fast-speed.mp3', title: '追风闹剧', scene: '高速搞笑 · 追逐彩蛋', gain: 0.98 }),
  Object.freeze({ key: 'duel1', file: 'Battle - Sparring Duel.mp3', title: '学院剑舞 I', scene: '姐妹切磋 · 学院比试战', gain: 0.98 }),
  Object.freeze({ key: 'duel2', file: 'Battle - Arena Lobby.mp3', title: '演武晴锋 II', scene: '演武大厅 · 贵族试手', gain: 0.98 }),
  Object.freeze({ key: 'battle1', file: 'Battle & Tension 1.mp3', title: '锋刃交错 I', scene: '魔兽遭遇 · 血案死斗 · 突围战', gain: 0.58 }),
  Object.freeze({ key: 'battle2', file: 'Battle & Tension 2.mp3', title: '霜原决意 II', scene: '强敌二阶段 · 宿命死斗', gain: 1.0 }),
  Object.freeze({ key: 'boss_windgod', file: 'Battle - Wind God Trial.mp3', title: '风神试剑', scene: '列强试炼 · 风神一阶段专属', gain: 1.0 }),
  Object.freeze({ key: 'boss_finale', file: 'Battle - Dragon Finale.mp3', title: '破冰终章', scene: '风神二阶段 · 终章斩龙史诗', gain: 0.95 }),
  Object.freeze({ key: 'victory1', file: 'Battle - Victory March.mp3', title: '凯旋乐章', scene: '战斗胜利 · 战术制胜与演武凯旋', gain: 1.0 }),
]);

const WORLD_BGM_MAP = Object.freeze(
  WORLD_BGM_TRACKS.reduce((acc, item) => {
    acc[item.key] = item;
    return acc;
  }, Object.create(null))
);

export const WORLD_BGM_GROUPS = Object.freeze({
  title: Object.freeze(['title_overture']),
  peaceful: Object.freeze(['peaceful1', 'peaceful2']),
  cheerful: Object.freeze(['cheerful1', 'cheerful2']),
  cheerful_market: Object.freeze(['cheerful1']),
  cheerful_noble: Object.freeze(['cheerful2']),
  academy: Object.freeze(['academy1', 'academy2']),
  relax: Object.freeze(['relax1', 'relax2']),
  sacred: Object.freeze(['sacred1', 'sacred2']),
  emotional: Object.freeze(['emotional1']),
  romantic: Object.freeze(['romantic']),
  journey: Object.freeze(['northern_frontier']),
  northern_frontier: Object.freeze(['northern_frontier']),
  flight: Object.freeze(['starry_flight']),
  starry_flight: Object.freeze(['starry_flight']),
  sad: Object.freeze(['sad1']),
  suspense: Object.freeze(['suspense1']),
  upset: Object.freeze(['upset']),
  comedy_medium: Object.freeze(['comedy_medium']),
  comedy_fast: Object.freeze(['comedy_fast']),
  comedy: Object.freeze(['comedy_medium', 'comedy_fast']),
  duel: Object.freeze(['duel1', 'duel2']),
  battle: Object.freeze(['battle1', 'battle2']),
  wind_god: Object.freeze(['boss_windgod']),
  finale_boss: Object.freeze(['boss_finale']),
  boss: Object.freeze(['boss_windgod', 'boss_finale']),
  victory: Object.freeze(['victory1']),
});

export function resolveWorldBgmTrack(keyOrGroup) {
  const raw = String(keyOrGroup || '').trim();
  if (!raw) return null;
  if (WORLD_BGM_MAP[raw]) return WORLD_BGM_MAP[raw];
  const group = WORLD_BGM_GROUPS[raw];
  if (group && group.length > 0 && WORLD_BGM_MAP[group[0]]) {
    return WORLD_BGM_MAP[group[0]];
  }
  const lower = raw.toLowerCase();
  if (WORLD_BGM_MAP[lower]) return WORLD_BGM_MAP[lower];
  const lowerGroup = WORLD_BGM_GROUPS[lower];
  if (lowerGroup && lowerGroup.length > 0 && WORLD_BGM_MAP[lowerGroup[0]]) {
    return WORLD_BGM_MAP[lowerGroup[0]];
  }
  const stripped = raw.replace(/^Music[\\/]/i, '').toLowerCase();
  for (let i = 0; i < WORLD_BGM_TRACKS.length; i++) {
    if (WORLD_BGM_TRACKS[i].file.toLowerCase() === stripped) {
      return WORLD_BGM_TRACKS[i];
    }
  }
  return null;
}

export function buildWorldBgmUrl(file) {
  const clean = String(file || '').replace(/^Music[\\/]/i, '').trim();
  if (!clean) return '';
  const rel = 'Music/' + encodeURIComponent(clean);
  if (typeof document !== 'undefined' && document.baseURI) {
    try {
      return new URL(rel, document.baseURI).href;
    } catch (_) {}
  }
  return rel;
}

function createWorldBgmPlayer({ onStateChange } = {}) {
  const readStoredVolume = () => {
    try {
      if (typeof localStorage === 'undefined') return WORLD_BGM_DEFAULT_VOLUME;
      const raw = localStorage.getItem(WORLD_BGM_VOL_STORAGE_KEY);
      if (raw === null || raw === '') return WORLD_BGM_DEFAULT_VOLUME;
      const num = parseFloat(raw);
      return Number.isFinite(num) ? Math.max(0, Math.min(1, num)) : WORLD_BGM_DEFAULT_VOLUME;
    } catch (_) {
      return WORLD_BGM_DEFAULT_VOLUME;
    }
  };
  const readStoredMuted = () => {
    try {
      if (typeof localStorage === 'undefined') return false;
      return localStorage.getItem(WORLD_BGM_MUTE_STORAGE_KEY) === '1';
    } catch (_) {
      return false;
    }
  };

  let volume = readStoredVolume();
  let muted = readStoredMuted();
  let currentTrack = null;
  let activeAudio = null;
  let fadingAudios = new Set();
  let isPlaying = false;
  let needsUnlock = false;
  let hostDelegated = false;
  let hostTouched = false;
  let unlockBound = false;
  let playSeq = 0;

  const notifyChange = () => {
    if (typeof onStateChange === 'function') {
      try { onStateChange(getState()); } catch (_) {}
    }
  };

  const clamp01 = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
  };

  const effectiveVolume = (track) => {
    if (muted) return 0;
    const gain = track && Number.isFinite(track.gain) ? track.gain : 1.0;
    return clamp01(volume * gain);
  };

  const isStandaloneDoc = () => {
    try {
      return typeof document !== 'undefined' &&
        document.documentElement &&
        document.documentElement.hasAttribute('data-world3d-standalone');
    } catch (_) {
      return false;
    }
  };

  const detectHostAudio = () => {
    if (typeof window === 'undefined') return false;
    if (typeof window.bgmPlayForLocation === 'function' || typeof window.playBgm === 'function') {
      return true;
    }
    if (isStandaloneDoc()) return false;
    return typeof window.bgmPlayType === 'function' || typeof window.bgmPlay === 'function';
  };

  const cancelFade = (el) => {
    if (!el) return;
    if (el._w3dFadeRaf) {
      try { cancelAnimationFrame(el._w3dFadeRaf); } catch (_) {}
      el._w3dFadeRaf = 0;
    }
    if (el._w3dFadeIv) {
      try { clearInterval(el._w3dFadeIv); } catch (_) {}
      el._w3dFadeIv = null;
    }
  };

  const destroyAudio = (el) => {
    if (!el) return;
    cancelFade(el);
    fadingAudios.delete(el);
    try { el.pause(); } catch (_) {}
    try { el.removeAttribute('src'); } catch (_) {}
    try { el.load(); } catch (_) {}
  };

  const fadeAudio = (el, targetVol, durationMs, onDone) => {
    if (!el) {
      if (onDone) onDone();
      return;
    }
    cancelFade(el);
    const dst = clamp01(targetVol);
    const dur = Math.max(0, Number(durationMs) || 0);
    if (dur <= 0 || typeof el.volume !== 'number') {
      try { el.volume = dst; } catch (_) {}
      if (onDone) onDone();
      return;
    }
    const startVol = Number.isFinite(el.volume) ? clamp01(el.volume) : 0;
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const useRaf = typeof requestAnimationFrame === 'function' && (typeof document === 'undefined' || !document.hidden);

    const step = () => {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const t = Math.min(1, Math.max(0, (now - t0) / dur));
      // Smooth cosine curve avoids audible clicks on crossfade transitions
      const eased = 0.5 - 0.5 * Math.cos(t * Math.PI);
      const nextVol = t >= 1 ? dst : clamp01(startVol + (dst - startVol) * eased);
      try { el.volume = nextVol; } catch (_) {}
      if (t >= 1) {
        cancelFade(el);
        if (onDone) onDone();
        return true;
      }
      return false;
    };

    if (useRaf) {
      const tick = () => {
        if (!step()) {
          el._w3dFadeRaf = requestAnimationFrame(tick);
        }
      };
      el._w3dFadeRaf = requestAnimationFrame(tick);
    } else {
      el._w3dFadeIv = setInterval(() => {
        step();
      }, 24);
    }
  };

  const stopAllLocal = (fadeOutMs = 0) => {
    playSeq++;
    const cur = activeAudio;
    activeAudio = null;
    isPlaying = false;
    needsUnlock = false;
    unbindGlobalUnlock();

    if (fadeOutMs <= 0) {
      if (cur) destroyAudio(cur);
      for (const oldEl of Array.from(fadingAudios)) {
        destroyAudio(oldEl);
      }
      fadingAudios.clear();
      return;
    }
    if (cur) {
      fadingAudios.add(cur);
      fadeAudio(cur, 0, fadeOutMs, () => destroyAudio(cur));
    }
    for (const oldEl of Array.from(fadingAudios)) {
      if (oldEl === cur) continue;
      fadeAudio(oldEl, 0, Math.min(fadeOutMs, 240), () => destroyAudio(oldEl));
    }
  };

  const onGlobalUnlockGesture = (ev) => {
    if (!needsUnlock || muted || hostDelegated) {
      unbindGlobalUnlock();
      return;
    }
    // Let dedicated BGM toggle/step controls and the N hotkey handle unlock directly without double-toggling
    if (ev && ev.type === 'keydown' && String(ev.key || '').toLowerCase() === 'n') {
      return;
    }
    if (
      ev &&
      ev.target &&
      typeof ev.target.closest === 'function' &&
      ev.target.closest('[data-w3d-bgm="toggle"], [data-w3d-bgm="prev"], [data-w3d-bgm="next"]')
    ) {
      return;
    }
    unlockAndResume();
  };

  const bindGlobalUnlock = () => {
    if (unlockBound || typeof window === 'undefined') return;
    unlockBound = true;
    window.addEventListener('pointerdown', onGlobalUnlockGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onGlobalUnlockGesture, { capture: true, passive: true });
  };

  const unbindGlobalUnlock = () => {
    if (!unlockBound || typeof window === 'undefined') return;
    unlockBound = false;
    window.removeEventListener('pointerdown', onGlobalUnlockGesture, { capture: true });
    window.removeEventListener('keydown', onGlobalUnlockGesture, { capture: true });
  };

  const startLocalTrack = (track, { fadeMs = WORLD_BGM_CROSSFADE_MS, force = false } = {}) => {
    if (!track) return false;
    const sameTrack = currentTrack && currentTrack.key === track.key;
    if (!force && sameTrack && activeAudio && !activeAudio.paused && !needsUnlock && !muted) {
      // Seamless continuation when adjacent scenes share the same BGM
      const targetVol = effectiveVolume(track);
      if (!activeAudio._w3dFadeRaf && !activeAudio._w3dFadeIv && Math.abs((activeAudio.volume || 0) - targetVol) > 0.01) {
        fadeAudio(activeAudio, targetVol, 220);
      }
      isPlaying = true;
      notifyChange();
      return true;
    }

    currentTrack = track;

    if (muted) {
      stopAllLocal(fadeMs > 0 ? Math.min(260, fadeMs) : 0);
      notifyChange();
      return true;
    }

    // Headless Node / jsdom fallback without Web Audio/HTMLAudioElement
    if (typeof Audio === 'undefined') {
      isPlaying = false;
      needsUnlock = false;
      notifyChange();
      return true;
    }

    const seq = ++playSeq;
    const prevAudio = activeAudio;
    const url = buildWorldBgmUrl(track.file);
    const nextAudio = new Audio();
    nextAudio.src = url;
    nextAudio.loop = true;
    nextAudio.preload = 'auto';
    try { nextAudio.volume = 0; } catch (_) {}

    nextAudio.addEventListener('error', () => {
      if (seq !== playSeq) return;
      console.warn(`[WorldStage3D] BGM failed to load: ${track.file} (${url})`);
      if (activeAudio === nextAudio) {
        isPlaying = false;
        notifyChange();
      }
    });

    // Cap simultaneous fading-out tracks before tracking prevAudio to avoid buildup on rapid hopping
    if (fadingAudios.size >= 2) {
      for (const stale of Array.from(fadingAudios)) {
        destroyAudio(stale);
      }
    }

    activeAudio = nextAudio;
    // Track prevAudio immediately so stopAllLocal/dispose/rapid switches can never orphan it
    if (prevAudio && prevAudio !== nextAudio) {
      fadingAudios.add(prevAudio);
    }

    const onPlaySuccess = () => {
      if (seq !== playSeq || activeAudio !== nextAudio) {
        destroyAudio(nextAudio);
        return;
      }
      needsUnlock = false;
      isPlaying = !muted;
      unbindGlobalUnlock();

      const targetVol = effectiveVolume(track);
      fadeAudio(nextAudio, targetVol, fadeMs);

      if (prevAudio && prevAudio !== nextAudio) {
        if (fadeMs > 0 && !prevAudio.paused) {
          fadeAudio(prevAudio, 0, fadeMs, () => destroyAudio(prevAudio));
        } else {
          destroyAudio(prevAudio);
        }
      }
      notifyChange();
    };

    const onPlayBlocked = (err) => {
      if (seq !== playSeq || activeAudio !== nextAudio) {
        destroyAudio(nextAudio);
        return;
      }
      if (err && err.name === 'AbortError') return;
      if (prevAudio && prevAudio !== nextAudio) {
        destroyAudio(prevAudio);
      }
      isPlaying = false;
      needsUnlock = true;
      bindGlobalUnlock();
      notifyChange();
    };

    try {
      const p = nextAudio.play();
      if (p && typeof p.then === 'function') {
        p.then(onPlaySuccess, onPlayBlocked);
      } else {
        onPlaySuccess();
      }
    } catch (err) {
      onPlayBlocked(err);
    }

    notifyChange();
    return true;
  };

  const unlockAndResume = () => {
    if (muted || hostDelegated) return false;
    if (!currentTrack) return false;
    if (typeof Audio === 'undefined') return false;

    const track = currentTrack;
    if (activeAudio) {
      const el = activeAudio;
      const seq = playSeq;
      try {
        el.volume = 0;
        const p = el.play();
        const finish = () => {
          if (seq !== playSeq || activeAudio !== el) return;
          needsUnlock = false;
          isPlaying = !muted;
          unbindGlobalUnlock();
          fadeAudio(el, effectiveVolume(track), WORLD_BGM_CROSSFADE_MS);
          notifyChange();
        };
        if (p && typeof p.then === 'function') {
          p.then(finish, () => {
            if (seq === playSeq) {
              needsUnlock = true;
              bindGlobalUnlock();
              notifyChange();
            }
          });
        } else {
          finish();
        }
        return true;
      } catch (_) {
        return startLocalTrack(track, { fadeMs: WORLD_BGM_CROSSFADE_MS, force: true });
      }
    }
    return startLocalTrack(track, { fadeMs: WORLD_BGM_CROSSFADE_MS, force: true });
  };

  const delegateToHost = (track, { sceneId = null, force = false } = {}) => {
    if (!track || typeof window === 'undefined') return false;
    hostDelegated = true;
    hostTouched = true;
    if (activeAudio || fadingAudios.size > 0) {
      stopAllLocal(0);
    }
    currentTrack = track;
    needsUnlock = false;
    try {
      if (typeof window.isMuted === 'function') {
        muted = !!window.isMuted();
      }
      if (typeof window.bgmGetVolume === 'function') {
        const hv = window.bgmGetVolume();
        if (Number.isFinite(hv)) volume = clamp01(hv);
      }
    } catch (_) {}

    try {
      if (!force && sceneId && typeof window.bgmPlayForLocation === 'function') {
        window.bgmPlayForLocation(sceneId, track.key);
      } else if (typeof window.playBgm === 'function') {
        window.playBgm(track.key, { force });
      } else if (force && typeof window.bgmPlay === 'function') {
        window.bgmPlay(track.key, { fade: true, fadeOutMs: WORLD_BGM_CROSSFADE_MS, fadeInMs: WORLD_BGM_CROSSFADE_MS });
      } else if (typeof window.bgmPlayType === 'function') {
        window.bgmPlayType(track.key, { force, fadeOutMs: WORLD_BGM_CROSSFADE_MS, fadeInMs: WORLD_BGM_CROSSFADE_MS });
      } else if (typeof window.bgmPlay === 'function') {
        window.bgmPlay(track.key, { fade: true, fadeOutMs: WORLD_BGM_CROSSFADE_MS, fadeInMs: WORLD_BGM_CROSSFADE_MS });
      }
    } catch (_) {}

    isPlaying = !muted;
    notifyChange();
    return true;
  };

  const playTrack = (keyOrGroup, { sceneId = null, fadeMs = WORLD_BGM_CROSSFADE_MS, force = false, userSelected = false } = {}) => {
    const track = resolveWorldBgmTrack(keyOrGroup);
    if (!track) return false;
    if (userSelected && muted) {
      muted = false;
      try { if (typeof localStorage !== 'undefined') localStorage.setItem(WORLD_BGM_MUTE_STORAGE_KEY, '0'); } catch (_) {}
      if (detectHostAudio() && typeof window.bgmSetMuted === 'function') {
        try { window.bgmSetMuted(false); } catch (_) {}
      }
    }
    if (detectHostAudio()) {
      return delegateToHost(track, { sceneId, force: force || userSelected });
    }
    hostDelegated = false;
    return startLocalTrack(track, { fadeMs, force });
  };

  const setVolume = (nextVol) => {
    volume = clamp01(nextVol);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(WORLD_BGM_VOL_STORAGE_KEY, String(Number(volume.toFixed(3))));
      }
    } catch (_) {}

    if (volume > 0.005 && muted) {
      muted = false;
      try { if (typeof localStorage !== 'undefined') localStorage.setItem(WORLD_BGM_MUTE_STORAGE_KEY, '0'); } catch (_) {}
      if (hostDelegated && typeof window !== 'undefined' && typeof window.bgmSetMuted === 'function') {
        try { window.bgmSetMuted(false); } catch (_) {}
      }
    }

    if (hostDelegated && typeof window !== 'undefined' && typeof window.bgmSetVolume === 'function') {
      try { window.bgmSetVolume(volume); } catch (_) {}
    } else if (activeAudio && currentTrack) {
      cancelFade(activeAudio);
      try { activeAudio.volume = effectiveVolume(currentTrack); } catch (_) {}
      if (!muted && (activeAudio.paused || needsUnlock)) {
        unlockAndResume();
      }
    } else if (!muted && currentTrack && !hostDelegated) {
      startLocalTrack(currentTrack, { fadeMs: 360, force: true });
    }

    notifyChange();
    return volume;
  };

  const setMuted = (nextMuted) => {
    const m = !!nextMuted;
    muted = m;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(WORLD_BGM_MUTE_STORAGE_KEY, m ? '1' : '0');
      }
    } catch (_) {}

    if (hostDelegated && typeof window !== 'undefined') {
      if (typeof window.bgmSetMuted === 'function') {
        try { window.bgmSetMuted(m); } catch (_) {}
      }
      isPlaying = !m;
      notifyChange();
      return muted;
    }

    if (m) {
      stopAllLocal(260);
    } else if (currentTrack) {
      startLocalTrack(currentTrack, { fadeMs: 420, force: true });
    }
    notifyChange();
    return muted;
  };

  const stepTrack = (delta = 1) => {
    const len = WORLD_BGM_TRACKS.length;
    const curIdx = currentTrack ? WORLD_BGM_TRACKS.findIndex((t) => t.key === currentTrack.key) : -1;
    const nextIdx = curIdx < 0 ? 0 : (curIdx + delta + len) % len;
    const nextTrack = WORLD_BGM_TRACKS[nextIdx];
    playTrack(nextTrack.key, { force: true, userSelected: true });
    return nextTrack;
  };

  const stopForExit = ({ restoreHost = true } = {}) => {
    if (hostDelegated) {
      if (restoreHost && hostTouched && typeof window !== 'undefined' && typeof window.bgmRestoreContext === 'function') {
        try { window.bgmRestoreContext(); } catch (_) {}
      }
      hostTouched = false;
      return;
    }
    stopAllLocal(360);
    notifyChange();
  };

  const dispose = () => {
    stopAllLocal(0);
    unbindGlobalUnlock();
    currentTrack = null;
    hostDelegated = false;
    hostTouched = false;
  };

  const getState = () => ({
    key: currentTrack ? currentTrack.key : null,
    file: currentTrack ? currentTrack.file : null,
    title: currentTrack ? currentTrack.title : '',
    scene: currentTrack ? currentTrack.scene : '',
    url: currentTrack ? buildWorldBgmUrl(currentTrack.file) : '',
    volume: Number(volume.toFixed(3)),
    muted,
    isPlaying: !muted && isPlaying,
    needsUnlock: !muted && !hostDelegated && needsUnlock,
    hostDelegated,
    trackCount: WORLD_BGM_TRACKS.length,
  });

  return {
    playTrack,
    unlockAndResume,
    stepTrack,
    setVolume,
    setMuted,
    stopForExit,
    dispose,
    getState,
    isMuted: () => muted,
    getVolume: () => volume,
    needsUnlock: () => !muted && !hostDelegated && needsUnlock,
  };
}

/* ============================================================================
 * Main WorldStage3D Engine
 * ============================================================================ */
class WorldStage3DController {
  constructor() {
    this.mounted = false;
    this.mode = 'backdrop'; // 'backdrop' | 'explorer'
    this.visible = false;
    this.isSoftware = false;
    this.container = null;
    this.canvas = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.texLib = null;
    this.worldTex = null;
    this.helpers = null;
    this.atmosphere = null;
    this.keyLight = null;
    this.shadowCenterX = 0;
    this.composer = null;
    this.bloomPass = null;
    this.tiltShiftPass = null;
    this.tiltShiftStrength = 1.0;
    this.player = null;
    this.audio = createWorldAudio();
    this.bgm = createWorldBgmPlayer({
      onStateChange: () => {
        this.musicEnabled = !this.bgm.isMuted();
        this.audio.setMuted(!this.musicEnabled);
        this._syncBgmUI();
      },
    });
    this._eventCleanups = [];

    this.currentSceneId = null;
    this.currentBuild = null;
    this.currentMeta = null;
    this.layerUpdaters = [];
    this.layerDisposers = [];
    this.activeLayers = [];
    this.cinemaUpdaters = [];
    this.cinemaShaftUpdaters = [];
    this.cinemaDisposers = [];
    this._hasWetGroundOverlay = false;
    this.puddleOverride = null; // null (follow weather) | 0..1 manual preview override
    this._activePuddleLevel = 0;
    this._registeredLayerMap = new Map();
    if (LAYER_MANIFEST && typeof LAYER_MANIFEST === 'object') {
      for (const [sceneId, layers] of Object.entries(LAYER_MANIFEST)) {
        const list = this._normalizeLayerList(layers);
        if (sceneId && list.length > 0) {
          ENHANCED_LAYER_SCENES.add(sceneId);
          this._registeredLayerMap.set(sceneId, list);
        }
      }
    }
    this.npcActors = [];
    this.activeRegionTab = 'manor';

    this.keys = Object.create(null);
    this._eConsumedByInteract = false;
    this.playerPos = new THREE.Vector3(0, 0, 0.6);
    this.walkBounds = { minX: -16, maxX: 16, minZ: -2.4, maxZ: 2.8 };
    this.camCfg = { height: 4.9, dist: 14.4, fov: 36, lookY: 2.1, minX: -12, maxX: 12 };
    this.inspectPreset = 'hero';
    this.camX = 0;
    this.camZ = 0;
    this._activeCamX = 0;
    this._activeCamZ = 0;
    this._activeLookX = 0;
    this._activeLookZ = 0;
    this.stepTimer = 0;

    // Interactive cinema camera controller (orbit / pan / zoom / free-cam with smooth exponential damping)
    this.camCtrl = {
      mode: 'follow', // 'follow' | 'free'
      yaw: 0,
      targetYaw: 0,
      pitchOffset: 0,
      targetPitchOffset: 0,
      zoom: 1.0,
      targetZoom: 1.0,
      panX: 0,
      panY: 0,
      panZ: 0,
      targetPanX: 0,
      targetPanY: 0,
      targetPanZ: 0,
      freeAnchorX: 0,
      freeAnchorZ: 0,
      basePitch: 0.19,
      baseDist: 14.4,
      dragMode: 'none', // 'none' | 'orbit' | 'pan'
      pointerId: null,
      lastClientX: 0,
      lastClientY: 0,
      movedPx: 0,
      activePointers: new Map(),
      lastPinchDist: 0,
      lastPinchMidX: 0,
      lastPinchMidY: 0,
      capsuleCollapsed: false,
      dockCollapsed: false,
    };
    this._camHudZoomLabel = '1.0x';
    this._tmpCamForward = new THREE.Vector3();
    this._tmpCamRight = new THREE.Vector3();
    this._tmpCamUp = new THREE.Vector3(0, 1, 0);
    this._tmpActorPos = new THREE.Vector3();

    this.activePrompt = null; // { type: 'portal'|'interactable'|'npc', item }
    this.hudEl = null;
    this.uiHidden = false;
    this.musicEnabled = !this.bgm.isMuted();
    this.audio.setMuted(!this.musicEnabled);
    this.userOverrodeEnv = false;
    this.transitioning = false;
    this.loadingScene = false;
    this._loadingLayers = false;
    this.rafId = null;
    this.lastTs = 0;
    this.lastRenderEndMs = 0;
    this.pendingImmediateRender = true;
    this.elapsed = 0;
    this.loadSeq = 0;
    this.onExitExplorer = null;
    this.onSceneChanged = null;

    this._tmpVignetteCol = new THREE.Color(0.76, 0.84, 0.96);
    this._vigDawnCol = new THREE.Color(0.76, 0.84, 0.96);
    this._vigDuskCol = new THREE.Color(0.84, 0.72, 0.78);
    this._vigNightCol = new THREE.Color(0.58, 0.68, 0.88);
    this._tmpShadowTint = new THREE.Color(0.955, 0.982, 1.045);
    this._tmpHighlightTint = new THREE.Color(1.036, 1.012, 0.965);
    this._shadowDawnCol = new THREE.Color(0.955, 0.982, 1.045);
    this._shadowDuskCol = new THREE.Color(0.948, 0.968, 1.048);
    this._shadowNightCol = new THREE.Color(0.935, 0.975, 1.062);
    this._highDawnCol = new THREE.Color(1.036, 1.012, 0.965);
    this._highDuskCol = new THREE.Color(1.058, 1.010, 0.942);
    this._highNightCol = new THREE.Color(1.052, 1.016, 0.948);
    this._tmpShaftWorldPos = new THREE.Vector3();
    this._tmpShaftCol = new THREE.Color();
    this._shaftDawnCol = new THREE.Color(0xbadcff);
    this._shaftDuskCol = new THREE.Color(0xffb45c);
    this._shaftNightCol = new THREE.Color(0x7aaeff);
  }

  init(containerEl, { mode = 'backdrop' } = {}) {
    if (this.mounted) {
      this.setMode(mode);
      return true;
    }
    if (!containerEl || typeof window === 'undefined') return false;
    // Silent no-op in jsdom
    if (/jsdom/i.test(navigator.userAgent || '')) return false;

    this.container = containerEl;
    this.mode = mode;

    let forceSoftware = false;
    let urlCamPreset = '';
    try {
      const sp = new URLSearchParams(window.location.search || '');
      if ((sp.get('perf') || '').toLowerCase() === 'low') forceSoftware = true;
      urlCamPreset = sp.get('cam') || '';
    } catch (_) {}

    try {
      const testCanvas = document.createElement('canvas');
      const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
      if (!gl) return false;
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const renStr = String(
        (dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) ||
        gl.getParameter(gl.RENDERER) ||
        ''
      );
      this.isSoftware = forceSoftware || SOFTWARE_RE.test(renStr);

      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftware,
        powerPreference: 'high-performance',
        alpha: false,
      });
      this.renderer.setPixelRatio(this.isSoftware ? 1.0 : Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.06;
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = this.isSoftware ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
      this.canvas = this.renderer.domElement;
      this.canvas.className = 'w3d-canvas';
      containerEl.appendChild(this.canvas);

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.2, 260);
      this.camera.position.set(0, 4.9, 14.4);
      this.camera.lookAt(0, 2.1, 0);

      this.texLib = createPBRTextureLibrary(THREE);
      const maxAniso = Math.min(
        8,
        Math.max(
          1,
          (this.renderer &&
            this.renderer.capabilities &&
            typeof this.renderer.capabilities.getMaxAnisotropy === 'function' &&
            this.renderer.capabilities.getMaxAnisotropy()) ||
            8
        )
      );
      this.worldTex = createWorldTextureLibrary(THREE, maxAniso, {
        onTextureUpdated: () => this._requestImmediateRender(),
      });
      this.helpers = createWorldHelpers(THREE, this.texLib, this.worldTex);
      if (this.helpers && typeof this.helpers === 'object') {
        if (!Object.isExtensible(this.helpers)) {
          this.helpers = Object.assign({}, this.helpers);
        }
        this.helpers.mountGLBOrFallback = worldModels.mountGLBOrFallback;
        this.helpers.MODEL_CATALOG = worldModels.MODEL_CATALOG;
        this.helpers.worldModels = worldModels;
      }
      this.atmosphere = createWorldAtmosphere(THREE, this.renderer, this.scene, this.camera, this.worldTex, {
        isSoftware: this.isSoftware,
        onThunder: () => this.audio.playSfx('thunder'),
      });

      this._setupShadowRig();
      this._setupPostProcessing();

      this.player = createSpriteActor(THREE, { spriteId: 'sylvia_silver', height: 2.45, name: '希尔维亚' });
      this.scene.add(this.player.group);

      this._buildHUD();
      this._bindEvents();
      this._handleResize();

      if (urlCamPreset) {
        this.setInspectCamera(urlCamPreset);
      }

      this.mounted = true;
      this.visible = true;
      this.lastTs = performance.now();
      this.lastRenderEndMs = 0;
      this.pendingImmediateRender = true;
      this._loop(this.lastTs);
      return true;
    } catch (err) {
      console.warn('[WorldStage3D] WebGL init fallback:', err);
      return false;
    }
  }

  _setupShadowRig() {
    this.keyLight = this.scene.children.find((o) => o && o.isDirectionalLight) || null;
    if (!this.keyLight) return;

    const mapSize = this.isSoftware ? 1024 : 2048;
    this.keyLight.castShadow = true;
    if (this.keyLight.shadow.map) {
      try { this.keyLight.shadow.map.dispose(); } catch (_) {}
      this.keyLight.shadow.map = null;
    }
    this.keyLight.shadow.mapSize.set(mapSize, mapSize);
    const sc = this.keyLight.shadow.camera;
    sc.left = -18;
    sc.right = 18;
    sc.top = 18;
    sc.bottom = -18;
    sc.near = 1.0;
    sc.far = 82;
    sc.updateProjectionMatrix();

    this.keyLight.shadow.bias = this.isSoftware ? -0.00055 : -0.00035;
    this.keyLight.shadow.normalBias = this.isSoftware ? 0.032 : 0.022;
    if (!this.isSoftware) {
      this.keyLight.shadow.radius = 2.0;
    }

    if (!this.keyLight.target.parent) {
      this.scene.add(this.keyLight.target);
    }
    this.keyLight.target.position.set(0, 0, 0);
    this.keyLight.target.updateMatrixWorld();
  }

  _setupPostProcessing() {
    this.composer = null;
    this.bloomPass = null;
    this.tiltShiftPass = null;
    // Skip post-processing composer under software rendering to guarantee responsive framerate
    if (this.isSoftware || !this.renderer || !this.scene || !this.camera) return;

    try {
      const sz = this.renderer.getSize(new THREE.Vector2());
      const w = Math.max(1, sz.x);
      const h = Math.max(1, sz.y);
      const pr = this.renderer.getPixelRatio();
      const rtW = Math.max(1, Math.floor(w * pr));
      const rtH = Math.max(1, Math.floor(h * pr));
      // 4x MSAA HDR scene target + resolved depth texture (anti-aliased edges, depth for the focus pass)
      const maxSamples = (this.renderer.capabilities && this.renderer.capabilities.maxSamples) || 0;
      const depthTexture = new THREE.DepthTexture(rtW, rtH);
      depthTexture.type = THREE.UnsignedIntType;
      const sceneTarget = new THREE.WebGLRenderTarget(rtW, rtH, {
        type: THREE.HalfFloatType,
        samples: Math.max(0, Math.min(4, maxSamples)),
        depthTexture,
      });
      sceneTarget.texture.name = 'EffectComposer.rt1';
      const composer = new EffectComposer(this.renderer, sceneTarget);
      composer.renderTarget2.texture.name = 'EffectComposer.rt2';
      composer.addPass(new RenderPass(this.scene, this.camera));

      const bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.30, 0.48, 1.04);
      composer.addPass(bloomPass);

      const dofPass = new WorldCinematicDofPass(this.camera, rtW, rtH);
      dofPass.uniforms.uStrength.value = this.tiltShiftStrength;
      composer.addPass(dofPass);

      composer.addPass(new OutputPass());
      // The custom target is sized in device pixels: re-anchor the composer to CSS size x pixel ratio
      composer.setPixelRatio(pr);
      composer.setSize(w, h);

      this.composer = composer;
      this.bloomPass = bloomPass;
      this.tiltShiftPass = dofPass;
    } catch (err) {
      console.warn('[WorldStage3D] Post-processing fallback to direct render:', err);
      this.composer = null;
      this.bloomPass = null;
      this.tiltShiftPass = null;
    }
  }

  _requestImmediateRender() {
    this.pendingImmediateRender = true;
  }

  setTiltShift(strength = 1.0) {
    const v = Number(strength);
    this.tiltShiftStrength = Number.isFinite(v) ? THREE.MathUtils.clamp(v, 0, 2.0) : 1.0;
    if (this.tiltShiftPass && this.tiltShiftPass.uniforms && this.tiltShiftPass.uniforms.uStrength) {
      this.tiltShiftPass.uniforms.uStrength.value = this.tiltShiftStrength;
    }
    this._requestImmediateRender();
    return this.tiltShiftStrength;
  }

  _syncTiltShiftPreset() {
    // Inspect presets scale the depth-of-field: far-layer inspection keeps the backdrop readable
    switch (this.inspectPreset) {
      case 'near':
        this._dofPresetScale = 0.85;
        break;
      case 'props':
        this._dofPresetScale = 0.7;
        break;
      case 'far':
        this._dofPresetScale = 0.2;
        break;
      case 'hero':
      default:
        this._dofPresetScale = 1.0;
        break;
    }
  }

  /** Focus the depth-of-field on the hero (explorer) or the camera look target (story backdrop). */
  _updateCinematicDof() {
    const pass = this.tiltShiftPass;
    if (!pass || !pass.cocUniforms || !this.camera) return;
    const cu = pass.cocUniforms;
    const cam = this.camera;
    cam.updateMatrixWorld();
    const tgt = this._tmpDofTarget || (this._tmpDofTarget = new THREE.Vector3());
    if (this.mode === 'explorer' && this.player && this.player.group && this.player.group.visible) {
      tgt.copy(this.player.group.position);
      tgt.y += 1.25;
    } else {
      tgt.set(
        Number.isFinite(this._activeLookX) ? this._activeLookX : 0,
        Number.isFinite(this._activeLookY) ? this._activeLookY : 1.6,
        Number.isFinite(this._activeLookZ) ? this._activeLookZ : 0
      );
    }
    tgt.applyMatrix4(cam.matrixWorldInverse);
    cu.uFocusDist.value = THREE.MathUtils.clamp(-tgt.z, 1.5, 160);

    const rtH = (this.composer && this.composer.readBuffer && this.composer.readBuffer.height) || 1080;
    const pxScale = Math.max(0.25, rtH / 1080);
    const presetScale = Number.isFinite(this._dofPresetScale) ? this._dofPresetScale : 1.0;
    const closeEase = Number.isFinite(this._dofCloseEase) ? this._dofCloseEase : 1.0;
    const strength = THREE.MathUtils.clamp(this.tiltShiftStrength, 0, 2) * presetScale * closeEase;
    const interior = !!(this.atmosphere && this.atmosphere.state && this.atmosphere.state.isInterior);
    cu.uFocusBand.value = interior ? 1.9 : 2.6;
    cu.uFarK.value = 9.0 * pxScale * strength;
    cu.uMaxFar.value = 8.5 * pxScale * strength;
    cu.uNearK.value = 12.0 * pxScale * strength;
    cu.uMaxNear.value = 12.0 * pxScale * strength;
  }

  /** Per-frame grade: time-of-day base x interior / weather modifiers x optional per-scene override. */
  _updateCinematicGrade(env) {
    const pass = this.tiltShiftPass;
    if (!pass || !pass.uniforms || !pass.uniforms.uGradeExposure || !env) return;
    const u = pass.uniforms;
    const dusk = THREE.MathUtils.clamp(env.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(env.nightFactor || 0, 0, 1);
    const rain = THREE.MathUtils.clamp(env.rainIntensity || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(env.fogDensity || 0, 0, 1);
    const interior = !!(this.atmosphere && this.atmosphere.state && this.atmosphere.state.isInterior);
    const g = this._gradeScratch || (this._gradeScratch = { exposure: 1, contrast: 1, saturation: 1, gain: [1, 1, 1] });
    const blendGrade = (a, b, t) => {
      g.exposure = a.exposure + (b.exposure - a.exposure) * t;
      g.contrast = a.contrast + (b.contrast - a.contrast) * t;
      g.saturation = a.saturation + (b.saturation - a.saturation) * t;
      for (let i = 0; i < 3; i++) g.gain[i] = a.gain[i] + (b.gain[i] - a.gain[i]) * t;
    };
    blendGrade(WORLD_GRADE_BY_TIME.dawn, WORLD_GRADE_BY_TIME.dusk, dusk);
    if (night > 0.001) {
      const tmp = { exposure: g.exposure, contrast: g.contrast, saturation: g.saturation, gain: g.gain.slice() };
      blendGrade(tmp, WORLD_GRADE_BY_TIME.night, night);
    }
    if (interior) {
      g.exposure *= WORLD_GRADE_INTERIOR.exposure;
      g.contrast *= WORLD_GRADE_INTERIOR.contrast;
      g.saturation *= WORLD_GRADE_INTERIOR.saturation;
    }
    // Rain: darker, cooler, less saturated (overcast); fog: flatter and greyer
    g.exposure *= 1 - rain * 0.12;
    g.saturation *= (1 - rain * 0.18) * (1 - fog * 0.12);
    g.contrast *= (1 - rain * 0.02) * (1 - fog * 0.10);
    g.gain[0] *= 1 - rain * 0.04;
    g.gain[2] *= 1 + rain * 0.04;
    const ov = WORLD_SCENE_GRADE_OVERRIDES[this.currentSceneId];
    if (ov) {
      if (Number.isFinite(ov.exposure)) g.exposure *= ov.exposure;
      if (Number.isFinite(ov.contrast)) g.contrast *= ov.contrast;
      if (Number.isFinite(ov.saturation)) g.saturation *= ov.saturation;
      if (Array.isArray(ov.gain)) for (let i = 0; i < 3; i++) g.gain[i] *= ov.gain[i];
    }
    u.uGradeExposure.value = g.exposure;
    u.uGradeContrast.value = g.contrast;
    u.uGradeSaturation.value = g.saturation;
    u.uGradeGain.value.setRGB(g.gain[0], g.gain[1], g.gain[2]);
  }

  setInspectCamera(preset = 'hero') {
    const norm = String(preset || 'hero').toLowerCase().trim();
    const valid = INSPECT_CAMERA_PRESETS.includes(norm) ? norm : 'hero';
    this.inspectPreset = valid;
    this.resetCamera({ snap: true, keepMode: false, silent: true });
    this._syncTiltShiftPreset();
    if (this.camera) {
      this._applyCameraPose(0, true);
    }
    this._requestImmediateRender();
    return this.inspectPreset;
  }

  _isCameraNeutral() {
    const c = this.camCtrl;
    if (!c) return true;
    return (
      c.mode === 'follow' &&
      Math.abs(c.yaw) < 1e-5 &&
      Math.abs(c.targetYaw) < 1e-5 &&
      Math.abs(c.pitchOffset) < 1e-5 &&
      Math.abs(c.targetPitchOffset) < 1e-5 &&
      Math.abs(c.zoom - 1.0) < 1e-4 &&
      Math.abs(c.targetZoom - 1.0) < 1e-4 &&
      Math.abs(c.panX) < 1e-5 &&
      Math.abs(c.targetPanX) < 1e-5 &&
      Math.abs(c.panY) < 1e-5 &&
      Math.abs(c.targetPanY) < 1e-5 &&
      Math.abs(c.panZ) < 1e-5 &&
      Math.abs(c.targetPanZ) < 1e-5
    );
  }

  _isCameraSettling() {
    const c = this.camCtrl;
    if (!c) return false;
    return (
      Math.abs(c.yaw - c.targetYaw) > 1e-4 ||
      Math.abs(c.pitchOffset - c.targetPitchOffset) > 1e-4 ||
      Math.abs(c.zoom - c.targetZoom) > 1e-4 ||
      Math.abs(c.panX - c.targetPanX) > 1e-4 ||
      Math.abs(c.panY - c.targetPanY) > 1e-4 ||
      Math.abs(c.panZ - c.targetPanZ) > 1e-4
    );
  }

  _clampPitchTarget() {
    const c = this.camCtrl;
    if (!c) return;
    const minOff = CAM_MIN_PITCH - c.basePitch;
    const maxOff = CAM_MAX_PITCH - c.basePitch;
    c.targetPitchOffset = THREE.MathUtils.clamp(c.targetPitchOffset, minOff, maxOff);
  }

  _clampPanTargets() {
    const c = this.camCtrl;
    if (!c) return;
    const wb = this.walkBounds || { minX: -16, maxX: 16, minZ: -2.4, maxZ: 2.8 };
    const cfg = this.camCfg || { lookY: 2.1 };
    const anchorX = c.mode === 'free' ? c.freeAnchorX : this.camX;
    const anchorZ = c.mode === 'free' ? c.freeAnchorZ : this.camZ;
    const minWorldX = Math.min(wb.minX - 18, -34);
    const maxWorldX = Math.max(wb.maxX + 18, 34);
    const minWorldZ = Math.min(wb.minZ - 26, -34);
    const maxWorldZ = Math.max(wb.maxZ + 14, 18);

    c.targetPanX = THREE.MathUtils.clamp(c.targetPanX, minWorldX - anchorX, maxWorldX - anchorX);
    c.targetPanZ = THREE.MathUtils.clamp(c.targetPanZ, minWorldZ - anchorZ, maxWorldZ - anchorZ);
    const minPanY = -(Math.max(0.25, cfg.lookY) - 0.25);
    const maxPanY = 12.0;
    c.targetPanY = THREE.MathUtils.clamp(c.targetPanY, minPanY, maxPanY);
  }

  _endCanvasDrag() {
    const c = this.camCtrl;
    if (!c) return;
    c.dragMode = 'none';
    c.pointerId = null;
    c.activePointers.clear();
    c.lastPinchDist = 0;
    if (this.canvas) {
      this.canvas.classList.remove('is-orbiting', 'is-panning');
    }
  }

  resetCamera({ snap = false, keepMode = false, silent = false } = {}) {
    const c = this.camCtrl;
    if (!c) return;
    if (!keepMode) {
      c.mode = 'follow';
    }
    c.targetYaw = 0;
    c.targetPitchOffset = 0;
    c.targetZoom = 1.0;
    c.targetPanX = 0;
    c.targetPanY = 0;
    c.targetPanZ = 0;
    if (snap) {
      c.yaw = 0;
      c.pitchOffset = 0;
      c.zoom = 1.0;
      c.panX = 0;
      c.panY = 0;
      c.panZ = 0;
      this._endCanvasDrag();
    }
    this._syncCameraCapsuleUI();
    this._requestImmediateRender();
    if (!silent && this.mode === 'explorer') {
      this.notify('视角已复位至默认跟随机位', 1800);
    }
  }

  setCameraMode(mode = 'follow', { silent = false } = {}) {
    const c = this.camCtrl;
    if (!c) return 'follow';
    const next = mode === 'free' ? 'free' : 'follow';
    if (next === c.mode) {
      this._syncCameraCapsuleUI();
      return c.mode;
    }
    if (next === 'free') {
      c.freeAnchorX = this.camX;
      c.freeAnchorZ = this.camZ;
      c.mode = 'free';
      if (!silent && this.mode === 'explorer') {
        this.notify('自由实景漫游：WASD 飞行平移 · Space/Ctrl 升降 · 左键旋转 · 滚轮缩放 · C 切回跟随', 3200);
      }
    } else {
      // Smoothly return focal point from free-cam world offset back to Sylvia
      const deltaX = c.freeAnchorX - this.camX;
      const deltaZ = (this.inspectPreset || 'hero') === 'hero' ? (c.freeAnchorZ - this.camZ) : 0;
      c.panX += deltaX;
      c.panZ += deltaZ;
      c.targetPanX = 0;
      c.targetPanY = 0;
      c.targetPanZ = 0;
      c.mode = 'follow';
      if (!silent && this.mode === 'explorer') {
        this.notify('跟随漫步模式：WASD 控制希尔维亚行走 · 左键旋转 · 右键平移 · 滚轮缩放', 2600);
      }
    }
    this._syncCameraCapsuleUI();
    this._requestImmediateRender();
    return c.mode;
  }

  toggleCameraMode() {
    const next = this.camCtrl && this.camCtrl.mode === 'free' ? 'follow' : 'free';
    return this.setCameraMode(next);
  }

  setCameraZoom(scale = 1.0, { pitchDeg = null, pitchOffset = null, snap = false } = {}) {
    const c = this.camCtrl;
    if (!c) return 1.0;
    const clamped = THREE.MathUtils.clamp(Number(scale) || 1.0, CAM_MIN_ZOOM, CAM_MAX_ZOOM);
    c.targetZoom = clamped;
    if (typeof pitchDeg === 'number' && Number.isFinite(pitchDeg)) {
      const targetRad = THREE.MathUtils.clamp((pitchDeg * Math.PI) / 180, CAM_MIN_PITCH, CAM_MAX_PITCH);
      c.targetPitchOffset = targetRad - c.basePitch;
      this._clampPitchTarget();
    } else if (typeof pitchOffset === 'number' && Number.isFinite(pitchOffset)) {
      c.targetPitchOffset = pitchOffset;
      if (Math.abs(pitchOffset) > 1e-5) this._clampPitchTarget();
    }
    if (snap) {
      c.zoom = c.targetZoom;
      c.pitchOffset = c.targetPitchOffset;
    }
    this._syncCameraCapsuleUI();
    this._requestImmediateRender();
    return c.targetZoom;
  }

  getCameraState() {
    const c = this.camCtrl;
    return {
      mode: c.mode,
      yaw: c.yaw,
      pitchOffset: c.pitchOffset,
      zoom: c.zoom,
      pan: [c.panX, c.panY, c.panZ],
      neutral: this._isCameraNeutral(),
    };
  }

  setPuddleOverride(value = null) {
    if (value === null || value === undefined || value === 'auto') {
      this.puddleOverride = null;
    } else if (typeof value === 'boolean') {
      this.puddleOverride = value ? 0.85 : 0;
    } else {
      const n = Number(value);
      this.puddleOverride = Number.isFinite(n) ? THREE.MathUtils.clamp(n, 0, 1) : null;
    }
    this._syncControlStates();
    this._syncCameraCapsuleUI();
    this._requestImmediateRender();
    return this.puddleOverride;
  }

  getPuddleOverride() {
    return this.puddleOverride;
  }

  _resolvePuddleLevel(env) {
    if (this.currentMeta && this.currentMeta.isInterior) return 0;
    if (this.puddleOverride !== null && Number.isFinite(this.puddleOverride)) {
      return THREE.MathUtils.clamp(this.puddleOverride, 0, 1);
    }
    const envInfo = this.atmosphere && typeof this.atmosphere.getEnvironmentInfo === 'function'
      ? this.atmosphere.getEnvironmentInfo()
      : null;
    if (envInfo && Number.isFinite(envInfo.puddleLevel)) {
      return THREE.MathUtils.clamp(envInfo.puddleLevel, 0, 1);
    }
    if (env && Number.isFinite(env.puddleLevel)) {
      return THREE.MathUtils.clamp(env.puddleLevel, 0, 1);
    }
    const w = (env && env.weather) || (this.atmosphere && this.atmosphere.state && this.atmosphere.state.weatherKey) || 'clear';
    const rain = env && Number.isFinite(env.rainIntensity) ? env.rainIntensity : 0;
    if (w === 'storm') return Math.max(0.92, rain);
    if (w === 'drizzle' || w === 'rain_leaves') return Math.max(0.78, rain * 0.9);
    if (w === 'fog') return 0.18;
    return rain > 0.05 ? THREE.MathUtils.clamp(rain * 0.85, 0, 0.92) : 0;
  }

  _syncCameraCapsuleUI() {
    if (!this.hudEl || !this.camCtrl) return;
    const c = this.camCtrl;
    const zVal = c.targetZoom;
    const zText = `${zVal.toFixed(zVal < 0.99 ? 2 : 1)}x`;
    if (zText !== this._camHudZoomLabel) {
      this._camHudZoomLabel = zText;
      const badge = this.hudEl.querySelector('[data-w3d="zoom-badge"]');
      if (badge) badge.textContent = zText;
    }

    const modeBtn = this.hudEl.querySelector('[data-w3d-cam="mode"]');
    if (modeBtn) {
      const isFree = c.mode === 'free';
      modeBtn.textContent = isFree ? '自由视角 (C)' : '跟随希尔维亚 (C)';
      modeBtn.classList.toggle('is-active', isFree);
      modeBtn.classList.toggle('is-free-mode', isFree);
    }

    const closeBtn = this.hudEl.querySelector('[data-w3d-cam="closeup"]');
    const defBtn = this.hudEl.querySelector('[data-w3d-cam="default"]');
    const overBtn = this.hudEl.querySelector('[data-w3d-cam="overview"]');
    if (closeBtn) closeBtn.classList.toggle('is-active', zVal <= 0.58);
    if (defBtn) defBtn.classList.toggle('is-active', zVal > 0.58 && zVal < 1.45);
    if (overBtn) overBtn.classList.toggle('is-active', zVal >= 1.45);

    const puddleBtn = this.hudEl.querySelector('[data-w3d-cam="puddle"]');
    if (puddleBtn) {
      const isInt = !!(this.currentMeta && this.currentMeta.isInterior);
      const effLvl = this._resolvePuddleLevel(null);
      const isOn = !isInt && effLvl > 0.05;
      if (isInt) {
        puddleBtn.textContent = '地面积水: 室内';
      } else if (this.puddleOverride !== null) {
        puddleBtn.textContent = this.puddleOverride > 0.05 ? '地面积水: 开' : '地面积水: 关';
      } else {
        puddleBtn.textContent = isOn ? '地面积水: 自动(开)' : '地面积水: 自动';
      }
      puddleBtn.classList.toggle('is-active', isOn);
      puddleBtn.disabled = isInt;
    }

    if (this.atmosphere && this.atmosphere.state) {
      const st = this.atmosphere.state;
      this.hudEl.querySelectorAll('[data-w3d-qweather]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.w3dQweather === st.weatherKey);
      });
      this.hudEl.querySelectorAll('[data-w3d-qtime]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.w3dQtime === st.timeKey);
      });
    }

    const moveTip = this.hudEl.querySelector('[data-w3d="move-tip"]');
    if (moveTip) {
      moveTip.textContent = c.mode === 'free' ? 'WASD 飞行 · Space/Ctrl 升降' : 'WASD 行走';
    }
    const dockMoveHint = this.hudEl.querySelector('[data-w3d="dock-move-hint"]');
    if (dockMoveHint) {
      dockMoveHint.textContent = c.mode === 'free' ? 'WASD 飞行 · Space/Ctrl 升降' : 'WASD 行走 · Shift 奔跑';
    }

    const capsule = this.hudEl.querySelector('[data-w3d="cam-capsule"]');
    if (capsule) {
      capsule.classList.toggle('is-collapsed', !!c.capsuleCollapsed);
      const toggleBtn = capsule.querySelector('[data-w3d-cam="collapse"]');
      if (toggleBtn) toggleBtn.setAttribute('aria-expanded', c.capsuleCollapsed ? 'false' : 'true');
    }
  }

  _syncSpriteBillboards() {
    if (!this.camera) return;
    const neutral = this._isCameraNeutral();
    const camX = this.camera.position.x;
    const camZ = this.camera.position.z;

    const alignActor = (actor) => {
      if (!actor || !actor.group) return;
      const g = actor.group;
      let targetRotY = 0;
      if (!neutral && this.mode === 'explorer') {
        const dx = camX - g.position.x;
        const dz = camZ - g.position.z;
        if (dx * dx + dz * dz > 1e-4) {
          targetRotY = Math.atan2(dx, dz);
        }
      }
      for (let i = 0; i < g.children.length; i++) {
        const ch = g.children[i];
        // Only rotate upright sprite body & reflection planes (never ground shadows or footstep particles)
        if (
          ch &&
          ch.isMesh &&
          !ch.isInstancedMesh &&
          ch.geometry &&
          ch.geometry.type === 'PlaneGeometry' &&
          (ch.userData?.isSpriteBillboard || Math.abs(ch.position.y) > 0.12)
        ) {
          ch.rotation.y = targetRotY;
        }
      }
    };

    if (this.player) alignActor(this.player);
    for (let i = 0; i < this.npcActors.length; i++) {
      alignActor(this.npcActors[i].actor);
    }
  }

  registerEnhancedScene(sceneId, layers = ['far', 'near', 'props']) {
    if (!sceneId) return;
    ENHANCED_LAYER_SCENES.add(sceneId);
    const list = this._normalizeLayerList(layers);
    if (list.length > 0) {
      this._registeredLayerMap.set(sceneId, list);
    }
  }

  getEnhancedScenes() {
    const out = new Set(ENHANCED_LAYER_SCENES);
    for (const id of this._registeredLayerMap.keys()) out.add(id);
    if (typeof window !== 'undefined') {
      const enhList = window.__WORLD3D_ENHANCED_LAYER_SCENES__;
      if (enhList instanceof Set || Array.isArray(enhList)) {
        for (const id of enhList) out.add(id);
      }
      const man = window.__WORLD3D_LAYER_MANIFEST__;
      if (man instanceof Set) {
        for (const id of man) out.add(id);
      } else if (Array.isArray(man)) {
        for (const id of man) out.add(id);
      } else if (man && typeof man === 'object') {
        for (const id of Object.keys(man)) {
          if (man[id]) out.add(id);
        }
      }
      const reg = window.__WORLD3D_LAYERS__;
      if (reg && typeof reg === 'object') {
        for (const id of Object.keys(reg)) {
          if (reg[id]) out.add(id);
        }
      }
    }
    return Array.from(out);
  }

  _buildHUD() {
    const hud = document.createElement('div');
    hud.className = 'w3d-hud';
    hud.innerHTML = `
      <div class="w3d-fade-veil"></div>

      <!-- Top-Left Scenic Location Plate -->
      <div class="w3d-loc-plate">
        <div class="w3d-loc-title-row">
          <span class="w3d-loc-icon" aria-hidden="true">☾</span>
          <span class="w3d-loc-title" data-w3d="title">维斯特利亚 · 实景巡游</span>
        </div>
        <div class="w3d-loc-sub" data-w3d="subtitle">正在载入高清 HD-2D 3D 场景……</div>
        <div class="w3d-loc-meta" data-w3d="meta"></div>
      </div>

      <!-- Top-Right Atmosphere, BGM & Camera Director Stack -->
      <div class="w3d-controls">
        <div class="w3d-ctrl-row">
          <button type="button" class="w3d-btn" data-w3d-time="dawn">1 清晨</button>
          <button type="button" class="w3d-btn" data-w3d-time="dusk">2 黄昏</button>
          <button type="button" class="w3d-btn" data-w3d-time="night">3 夜晚</button>
          <span class="w3d-sep"></span>
          <button type="button" class="w3d-btn" data-w3d-act="moon">月相: 满月</button>
          <button type="button" class="w3d-btn" data-w3d-act="autocycle">自动昼夜: 关</button>
          <button type="button" class="w3d-btn" data-w3d-act="outfit">服饰: 银发</button>
          <button type="button" class="w3d-btn" data-w3d-act="hideui">隐藏 UI</button>
          <button type="button" class="w3d-btn w3d-btn-exit" data-w3d-act="exit">返回游戏</button>
        </div>
        <!-- Official 27-Track OST BGM Control Capsule (Auto-hides with H) -->
        <div class="w3d-bgm-bar" data-w3d="bgm-bar">
          <button type="button" class="w3d-bgm-toggle" data-w3d-act="music" data-w3d-bgm="toggle" aria-label="播放或静音官方原声音乐 (快捷键 N)">
            <span class="w3d-bgm-note" aria-hidden="true">♪</span>
            <span class="w3d-bgm-title" data-w3d="bgm-title">点击开启原声音乐</span>
          </button>
          <span class="w3d-sep"></span>
          <button type="button" class="w3d-bgm-step" data-w3d-bgm="prev" aria-label="上一首官方原声">◂</button>
          <button type="button" class="w3d-bgm-step" data-w3d-bgm="next" aria-label="下一首官方原声">▸</button>
          <span class="w3d-sep"></span>
          <label class="w3d-bgm-vol-wrap" aria-label="原声音乐音量">
            <svg class="w3d-bgm-vol-svg" viewBox="0 0 18 18" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="3,7.2 6.6,7.2 10.2,4.2 10.2,13.8 6.6,10.8 3,10.8"/><path d="M12.6 6.4a3.6 3.6 0 010 5.2"/><path d="M14.7 4.4a6.4 6.4 0 010 9.2"/></svg>
            <input type="range" class="w3d-bgm-vol" data-w3d-bgm="volume" min="0" max="100" step="1" value="55" aria-label="调节原声音乐音量"/>
            <span class="w3d-bgm-vol-val" data-w3d="bgm-vol-val">55%</span>
          </label>
          <span class="w3d-sep"></span>
          <select class="w3d-bgm-select" data-w3d-bgm="select" aria-label="选择 27 首官方原声音乐试听"></select>
        </div>
        <div class="w3d-ctrl-row w3d-weather-row">
          <span class="w3d-tag">✦ 天气 (F1-F5)</span>
          <button type="button" class="w3d-btn" data-w3d-weather="clear">晴朗</button>
          <button type="button" class="w3d-btn" data-w3d-weather="drizzle">细雨</button>
          <button type="button" class="w3d-btn" data-w3d-weather="fog">大雾</button>
          <button type="button" class="w3d-btn" data-w3d-weather="rain_leaves">细雨+落叶</button>
          <button type="button" class="w3d-btn" data-w3d-weather="storm">暴风雨+落叶</button>
        </div>
        <!-- Collapsible Real-Time Cinema Camera Capsule -->
        <div class="w3d-cam-capsule" data-w3d="cam-capsule">
          <div class="w3d-cam-capsule-bar">
            <button type="button" class="w3d-cam-toggle" data-w3d-cam="collapse" data-indie-tip="展开或折叠实景相机操控胶囊" aria-expanded="true">
              <span class="w3d-cam-icon" aria-hidden="true">◈</span>
              <span class="w3d-cam-title">实景相机</span>
              <span class="w3d-cam-zoom-badge" data-w3d="zoom-badge">1.0x</span>
              <span class="w3d-cam-chevron" aria-hidden="true">▴</span>
            </button>
            <div class="w3d-cam-actions" data-w3d="cam-actions">
              <span class="w3d-sep"></span>
              <button type="button" class="w3d-cam-btn" data-w3d-cam="mode" data-indie-tip="切换跟随希尔维亚漫步 / 自由实景漫游 (快捷键 C)">跟随希尔维亚 (C)</button>
              <span class="w3d-sep"></span>
              <button type="button" class="w3d-cam-btn" data-w3d-cam="closeup" data-indie-tip="拉近特写检视材质细节 (0.42x)">拉近特写</button>
              <button type="button" class="w3d-cam-btn is-active" data-w3d-cam="default" data-indie-tip="默认电影视距 (1.0x)">默认视距</button>
              <button type="button" class="w3d-cam-btn" data-w3d-cam="overview" data-indie-tip="广角全景鸟瞰总览 (1.85x)">全景鸟瞰</button>
              <span class="w3d-sep"></span>
              <button type="button" class="w3d-cam-btn w3d-cam-btn-reset" data-w3d-cam="reset" data-indie-tip="丝滑复位默认跟随视角 (快捷键 R / 双击画布)">复位 (R)</button>
            </div>
          </div>
          <div class="w3d-cam-fx-row" data-w3d="cam-fx-row">
            <button type="button" class="w3d-fx-btn w3d-fx-puddle" data-w3d-cam="puddle" data-indie-tip="切换地面有机积水倒影与雨滴涟漪 (自动 / 强制开启 / 关闭)">地面积水: 自动</button>
            <span class="w3d-sep"></span>
            <button type="button" class="w3d-fx-btn" data-w3d-qweather="clear" data-indie-tip="晴朗澄澈天气">晴</button>
            <button type="button" class="w3d-fx-btn" data-w3d-qweather="rain_leaves" data-indie-tip="细雨落叶 + 地面积水倒影">细雨+水洼</button>
            <button type="button" class="w3d-fx-btn" data-w3d-qweather="storm" data-indie-tip="暴风雨 + 落叶 + 强涟漪闪电">雷暴+落叶</button>
            <span class="w3d-sep"></span>
            <button type="button" class="w3d-fx-btn" data-w3d-qtime="dawn" data-indie-tip="切换至清晨">清晨</button>
            <button type="button" class="w3d-fx-btn" data-w3d-qtime="dusk" data-indie-tip="切换至黄昏晚霞">黄昏</button>
            <button type="button" class="w3d-fx-btn" data-w3d-qtime="night" data-indie-tip="切换至星月夜色">夜晚</button>
          </div>
          <div class="w3d-cam-tips" data-w3d="cam-tips">
            左键拖拽 旋转 <span class="w3d-tip-div">|</span> 右键/Shift拖拽 移动视角 <span class="w3d-tip-div">|</span> 滚轮 放大缩小 <span class="w3d-tip-div">|</span> <span data-w3d="move-tip">WASD 行走</span> <span class="w3d-tip-div">|</span> R 复位
          </div>
        </div>
      </div>

      <!-- Center Banner on Scene Transition -->
      <div class="w3d-banner hidden" data-w3d="banner"></div>

      <!-- Floating Toast Whisper for Micro-Interactions -->
      <div class="w3d-toast hidden" data-w3d="toast"></div>

      <!-- Diegetic [E] Interaction / Portal Prompt Pill -->
      <button type="button" class="w3d-prompt hidden" data-w3d="prompt"></button>

      <!-- Bottom Scenic Navigation Bar (Collapsible 45-Scene Quick-Travel Dock) -->
      <div class="w3d-bottom-dock" data-w3d="bottom-dock">
        <div class="w3d-dock-top-row">
          <div class="w3d-hint-strip">
            <span data-w3d="dock-move-hint">WASD 行走 · Shift 奔跑</span>
            <span>E 交互 / 切换场景</span>
            <span>Q/E · +/- 缩放</span>
            <span>C 自由视角</span>
            <span>R 复位</span>
            <span>N 音乐</span>
            <span>H 隐藏UI</span>
          </div>
          <button type="button" class="w3d-dock-toggle" data-w3d-act="toggledock" aria-expanded="true" data-indie-tip="展开或折叠 45 场景快速传送栏">
            <span class="w3d-dock-toggle-star" aria-hidden="true">✦</span>
            <span data-w3d="dock-toggle-label">45 场景快速传送</span>
            <span class="w3d-dock-chevron" aria-hidden="true">▾</span>
          </button>
        </div>
        <div class="w3d-nav-shell" data-w3d="nav-shell">
          <div class="w3d-region-tabs" data-w3d="regions"></div>
          <button type="button" class="w3d-scroll-arrow" data-w3d-scroll="-260" aria-label="向左滚动场景">‹</button>
          <div class="w3d-scene-pills" data-w3d="scenes"></div>
          <button type="button" class="w3d-scroll-arrow" data-w3d-scroll="260" aria-label="向右滚动场景">›</button>
        </div>
      </div>

      <!-- Restore UI floating button when UI is hidden -->
      <button type="button" class="w3d-restore-ui hidden" data-w3d-act="showui">显示 UI (H)</button>
    `;

    this.container.appendChild(hud);
    this.hudEl = hud;

    // Render featured shortcut tab + all 5 canonical region tabs (covering all 45 scenes)
    const regBox = hud.querySelector('[data-w3d="regions"]');
    const featuredBtn = document.createElement('button');
    featuredBtn.type = 'button';
    featuredBtn.className = 'w3d-region-btn w3d-region-featured';
    featuredBtn.dataset.region = 'featured';
    featuredBtn.innerHTML = '✦ 旗舰精选';
    featuredBtn.addEventListener('click', () => {
      this.activeRegionTab = 'featured';
      this._renderScenePills();
    });
    regBox.appendChild(featuredBtn);

    WORLD_REGIONS.forEach((r) => {
      const count = WORLD_SCENE_LIST.filter((s) => s.region === r.id).length;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'w3d-region-btn';
      b.dataset.region = r.id;
      b.innerHTML = `${r.name}<span class="w3d-region-count">${count}</span>`;
      b.addEventListener('click', () => {
        this.activeRegionTab = r.id;
        this._renderScenePills();
      });
      regBox.appendChild(b);
    });

    // Wire top control clicks
    hud.querySelectorAll('[data-w3d-time]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.userOverrodeEnv = true;
        this.atmosphere.setAutoCycle(false);
        this.atmosphere.setTime(btn.dataset.w3dTime);
        this._syncControlStates();
        this._requestImmediateRender();
      });
    });
    hud.querySelectorAll('[data-w3d-weather]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.userOverrodeEnv = true;
        this.atmosphere.setWeather(btn.dataset.w3dWeather);
        this._syncControlStates();
        this._requestImmediateRender();
      });
    });

    hud.querySelector('[data-w3d-act="moon"]').addEventListener('click', () => {
      this.atmosphere.cycleMoon();
      this._syncControlStates();
      this._requestImmediateRender();
    });
    hud.querySelector('[data-w3d-act="autocycle"]').addEventListener('click', () => {
      this.atmosphere.setAutoCycle(!this.atmosphere.state.autoCycle);
      this._syncControlStates();
    });
    // Populate all 27 official OST tracks in the selector
    const bgmSelect = hud.querySelector('[data-w3d-bgm="select"]');
    if (bgmSelect) {
      WORLD_BGM_TRACKS.forEach((tr, idx) => {
        const opt = document.createElement('option');
        opt.value = tr.key;
        const num = String(idx + 1).padStart(2, '0');
        opt.textContent = `${num}. ${tr.title} · ${tr.scene}`;
        bgmSelect.appendChild(opt);
      });
      bgmSelect.addEventListener('change', () => {
        const key = bgmSelect.value;
        const tr = resolveWorldBgmTrack(key);
        if (tr) {
          this.playBgm(tr.key, { force: true, userSelected: true });
          this.notify(`♪ 正在试听：《${tr.title}》 — ${tr.scene}`, 2400);
        }
        try { bgmSelect.blur(); } catch (_) {}
      });
    }

    const bgmToggleBtn = hud.querySelector('[data-w3d-bgm="toggle"]');
    if (bgmToggleBtn) {
      bgmToggleBtn.addEventListener('click', () => {
        this.toggleBgmMuted({ fromButton: true });
      });
    }
    const bgmPrevBtn = hud.querySelector('[data-w3d-bgm="prev"]');
    if (bgmPrevBtn) {
      bgmPrevBtn.addEventListener('click', () => {
        const tr = this.prevBgm();
        if (tr) this.notify(`♪ 上一首：《${tr.title}》 — ${tr.scene}`, 2200);
      });
    }
    const bgmNextBtn = hud.querySelector('[data-w3d-bgm="next"]');
    if (bgmNextBtn) {
      bgmNextBtn.addEventListener('click', () => {
        const tr = this.nextBgm();
        if (tr) this.notify(`♪ 下一首：《${tr.title}》 — ${tr.scene}`, 2200);
      });
    }
    const bgmVolInput = hud.querySelector('[data-w3d-bgm="volume"]');
    if (bgmVolInput) {
      const onVolChange = () => {
        const v = Number(bgmVolInput.value) / 100;
        this.setBgmVolume(v);
      };
      bgmVolInput.addEventListener('input', onVolChange);
      bgmVolInput.addEventListener('change', () => {
        onVolChange();
        try { bgmVolInput.blur(); } catch (_) {}
      });
    }
    const outfits = [
      { id: 'sylvia_silver', label: '服饰: 银发' },
      { id: 'sylvia_young', label: '服饰: 幼年' },
      { id: 'sylvia_disguise', label: '服饰: 黑发旅装' },
    ];
    let outfitIdx = 0;
    hud.querySelector('[data-w3d-act="outfit"]').addEventListener('click', (e) => {
      outfitIdx = (outfitIdx + 1) % outfits.length;
      this.player.setSpriteId(outfits[outfitIdx].id);
      e.currentTarget.textContent = outfits[outfitIdx].label;
      this.notify(`切换外观：${outfits[outfitIdx].label.replace('服饰: ', '')}`);
      this._requestImmediateRender();
    });
    hud.querySelector('[data-w3d-act="hideui"]').addEventListener('click', () => this.setUIHidden(true));
    hud.querySelector('[data-w3d-act="showui"]').addEventListener('click', () => this.setUIHidden(false));
    hud.querySelector('[data-w3d-act="exit"]').addEventListener('click', () => {
      if (typeof this.onExitExplorer === 'function') this.onExitExplorer();
      else this.setMode('backdrop');
    });
    hud.querySelector('[data-w3d="prompt"]').addEventListener('click', () => this.triggerActivePrompt());
    hud.querySelectorAll('[data-w3d-scroll]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const scBox = hud.querySelector('[data-w3d="scenes"]');
        if (scBox) scBox.scrollBy({ left: Number(btn.dataset.w3dScroll) || 260, behavior: 'smooth' });
      });
    });

    // Wire collapsible cinema camera capsule buttons
    const camCollapseBtn = hud.querySelector('[data-w3d-cam="collapse"]');
    if (camCollapseBtn) {
      camCollapseBtn.addEventListener('click', () => {
        this.camCtrl.capsuleCollapsed = !this.camCtrl.capsuleCollapsed;
        this._syncCameraCapsuleUI();
      });
    }
    const camModeBtn = hud.querySelector('[data-w3d-cam="mode"]');
    if (camModeBtn) {
      camModeBtn.addEventListener('click', () => this.toggleCameraMode());
    }
    const camCloseBtn = hud.querySelector('[data-w3d-cam="closeup"]');
    if (camCloseBtn) {
      camCloseBtn.addEventListener('click', () => {
        this.setCameraZoom(0.42, { pitchDeg: 14 });
      });
    }
    const camDefBtn = hud.querySelector('[data-w3d-cam="default"]');
    if (camDefBtn) {
      camDefBtn.addEventListener('click', () => {
        this.setCameraZoom(1.0, { pitchOffset: 0 });
      });
    }
    const camOverBtn = hud.querySelector('[data-w3d-cam="overview"]');
    if (camOverBtn) {
      camOverBtn.addEventListener('click', () => {
        this.setCameraZoom(1.85, { pitchDeg: 38 });
      });
    }
    const camResetBtn = hud.querySelector('[data-w3d-cam="reset"]');
    if (camResetBtn) {
      camResetBtn.addEventListener('click', () => this.resetCamera({ snap: false, keepMode: false, silent: false }));
    }

    // Wire puddle preview toggle + quick weather/time experience chips
    const puddleBtn = hud.querySelector('[data-w3d-cam="puddle"]');
    if (puddleBtn) {
      puddleBtn.addEventListener('click', () => {
        if (this.currentMeta && this.currentMeta.isInterior) return;
        const curLvl = this._resolvePuddleLevel(null);
        if (this.puddleOverride === null) {
          // One-click instant visual feedback: if dry -> turn ON (0.85), if already wet -> turn OFF (0)
          const next = curLvl > 0.15 ? 0 : 0.85;
          this.setPuddleOverride(next);
          this.notify(next > 0 ? '地面积水倒影：强制开启预览' : '地面积水倒影：已关闭', 2000);
        } else if (this.puddleOverride > 0.05) {
          this.setPuddleOverride(0);
          this.notify('地面积水倒影：已关闭', 1800);
        } else {
          this.setPuddleOverride(null);
          this.notify('地面积水倒影：恢复随天气自动联动', 2000);
        }
      });
    }
    hud.querySelectorAll('[data-w3d-qweather]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const wKey = btn.dataset.w3dQweather;
        this.userOverrodeEnv = true;
        // Let puddles respond naturally when user picks weather preset
        if (wKey === 'rain_leaves' || wKey === 'storm') {
          this.puddleOverride = null;
        }
        this.atmosphere.setWeather(wKey);
        this._syncControlStates();
        this._requestImmediateRender();
      });
    });
    hud.querySelectorAll('[data-w3d-qtime]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.userOverrodeEnv = true;
        this.atmosphere.setAutoCycle(false);
        this.atmosphere.setTime(btn.dataset.w3dQtime);
        this._syncControlStates();
        this._requestImmediateRender();
      });
    });

    // Wire bottom 45-scene teleport dock collapse toggle
    const dockToggleBtn = hud.querySelector('[data-w3d-act="toggledock"]');
    if (dockToggleBtn) {
      dockToggleBtn.addEventListener('click', () => {
        this.camCtrl.dockCollapsed = !this.camCtrl.dockCollapsed;
        const dock = hud.querySelector('[data-w3d="bottom-dock"]');
        if (dock) dock.classList.toggle('is-dock-collapsed', this.camCtrl.dockCollapsed);
        dockToggleBtn.setAttribute('aria-expanded', this.camCtrl.dockCollapsed ? 'false' : 'true');
      });
    }

    this._renderScenePills();
    this._syncControlStates();
    this._syncCameraCapsuleUI();
    this.setMode(this.mode);
  }

  _renderScenePills() {
    if (!this.hudEl) return;
    this.hudEl.querySelectorAll('.w3d-region-btn').forEach((b) => {
      const active = b.dataset.region === this.activeRegionTab;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
      if (!active && document.activeElement === b) b.blur();
    });
    const box = this.hudEl.querySelector('[data-w3d="scenes"]');
    box.innerHTML = '';
    const list = this.activeRegionTab === 'featured'
      ? FEATURED_SCENE_IDS.map((id) => WORLD_SCENES[id]).filter(Boolean)
      : WORLD_SCENE_LIST.filter((s) => s.region === this.activeRegionTab);
    let currentBtn = null;
    list.forEach((sc) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'w3d-scene-pill' + (sc.id === this.currentSceneId ? ' is-current' : '');
      b.dataset.sceneId = sc.id;
      const shortName = sc.name.includes('·') ? sc.name.split('·')[1].trim() : sc.name;
      b.setAttribute('data-indie-tip', `${sc.name} — ${sc.subtitle || ''}`);
      b.innerHTML = `<span class="w3d-pill-dot"></span>${shortName}`;
      b.addEventListener('click', () => {
        this.transitionToScene(sc.id, 'default');
      });
      if (sc.id === this.currentSceneId) currentBtn = b;
      box.appendChild(b);
    });
    if (currentBtn) {
      requestAnimationFrame(() => {
        try { currentBtn.scrollIntoView({ behavior: 'instant', inline: 'center', block: 'nearest' }); } catch (_) {}
      });
    }
  }

  _syncBgmUI() {
    if (!this.hudEl || !this.bgm) return;
    const st = this.bgm.getState();
    const bar = this.hudEl.querySelector('[data-w3d="bgm-bar"]');
    const titleEl = this.hudEl.querySelector('[data-w3d="bgm-title"]');
    const toggleBtn = this.hudEl.querySelector('[data-w3d-bgm="toggle"]');
    const volInput = this.hudEl.querySelector('[data-w3d-bgm="volume"]');
    const volVal = this.hudEl.querySelector('[data-w3d="bgm-vol-val"]');
    const selectEl = this.hudEl.querySelector('[data-w3d-bgm="select"]');

    if (bar) {
      bar.classList.toggle('is-needs-unlock', !!st.needsUnlock);
      bar.classList.toggle('is-playing', !!st.isPlaying);
      bar.classList.toggle('is-muted', !!st.muted);
    }
    if (titleEl) {
      if (st.muted) {
        titleEl.textContent = st.title ? `已静音 · ${st.title}` : '音乐已静音';
      } else if (st.needsUnlock) {
        titleEl.textContent = '点击开启原声音乐';
      } else if (st.title) {
        titleEl.textContent = st.title;
      } else {
        titleEl.textContent = '官方原声就绪';
      }
    }
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', st.muted ? 'false' : 'true');
    }
    const pct = Math.round((Number.isFinite(st.volume) ? st.volume : WORLD_BGM_DEFAULT_VOLUME) * 100);
    if (volInput && document.activeElement !== volInput) {
      volInput.value = String(pct);
    }
    if (volVal) {
      volVal.textContent = `${pct}%`;
    }
    if (selectEl && st.key && selectEl.value !== st.key) {
      selectEl.value = st.key;
    }
  }

  _playSceneBgm(sceneId, bgmKey) {
    if (!this.bgm || this.mode !== 'explorer') return false;
    const rawKey = bgmKey || (WORLD_SCENES[sceneId] && WORLD_SCENES[sceneId].bgm) || 'peaceful1';
    const ok = this.bgm.playTrack(rawKey, { sceneId, fadeMs: WORLD_BGM_CROSSFADE_MS, force: false });
    this._syncBgmUI();
    return ok;
  }

  playBgm(keyOrGroup, opts = {}) {
    if (!this.bgm) return false;
    const ok = this.bgm.playTrack(keyOrGroup, opts);
    this.musicEnabled = !this.bgm.isMuted();
    this.audio.setMuted(!this.musicEnabled);
    this._syncBgmUI();
    return ok;
  }

  nextBgm() {
    if (!this.bgm) return null;
    const tr = this.bgm.stepTrack(1);
    this.musicEnabled = !this.bgm.isMuted();
    this.audio.setMuted(!this.musicEnabled);
    this._syncBgmUI();
    return tr;
  }

  prevBgm() {
    if (!this.bgm) return null;
    const tr = this.bgm.stepTrack(-1);
    this.musicEnabled = !this.bgm.isMuted();
    this.audio.setMuted(!this.musicEnabled);
    this._syncBgmUI();
    return tr;
  }

  setBgmVolume(vol) {
    if (!this.bgm) return WORLD_BGM_DEFAULT_VOLUME;
    const res = this.bgm.setVolume(vol);
    this.musicEnabled = !this.bgm.isMuted();
    this.audio.setMuted(!this.musicEnabled);
    this._syncBgmUI();
    return res;
  }

  setBgmMuted(muted) {
    if (!this.bgm) return false;
    const m = this.bgm.setMuted(muted);
    this.musicEnabled = !m;
    this.audio.setMuted(m);
    if (!m && !this.bgm.getState().key && this.currentMeta && this.currentMeta.bgm) {
      this._playSceneBgm(this.currentSceneId, this.currentMeta.bgm);
    }
    this._syncBgmUI();
    return m;
  }

  toggleBgmMuted() {
    if (!this.bgm) return false;
    if (this.bgm.needsUnlock()) {
      this.bgm.unlockAndResume();
      const st = this.bgm.getState();
      this._syncBgmUI();
      if (st.title) this.notify(`♪ 已开启官方原声：《${st.title}》`, 2200);
      return false;
    }
    const nextMuted = !this.bgm.isMuted();
    this.setBgmMuted(nextMuted);
    const st = this.bgm.getState();
    if (nextMuted) {
      this.notify('♪ 原声音乐已静音（按 N 恢复播放）', 2000);
    } else if (st.title) {
      this.notify(`♪ 正在播放：《${st.title}》`, 2200);
    }
    return nextMuted;
  }

  getBgmState() {
    return this.bgm ? this.bgm.getState() : null;
  }

  _syncControlStates() {
    if (!this.hudEl || !this.atmosphere) return;
    const st = this.atmosphere.state;
    this.hudEl.querySelectorAll('[data-w3d-time]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.w3dTime === st.timeKey);
    });
    this.hudEl.querySelectorAll('[data-w3d-weather]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.w3dWeather === st.weatherKey);
    });
    const mp = MOON_PHASES[st.moonIdx] || MOON_PHASES[0];
    this.hudEl.querySelector('[data-w3d-act="moon"]').textContent = `月相: ${mp.label}`;
    this.hudEl.querySelector('[data-w3d-act="autocycle"]').textContent = `自动昼夜: ${st.autoCycle ? '开' : '关'}`;
    this._syncBgmUI();
    this._syncCameraCapsuleUI();
  }

  setUIHidden(hidden) {
    this.uiHidden = !!hidden;
    if (!this.hudEl) return;
    this.hudEl.classList.toggle('w3d-ui-hidden', this.uiHidden);
    this.hudEl.querySelector('[data-w3d-act="showui"]').classList.toggle('hidden', !this.uiHidden);
  }

  setMode(mode) {
    const prevMode = this.mode;
    this.mode = mode === 'explorer' ? 'explorer' : 'backdrop';
    if (this.mode !== 'explorer') {
      this._endCanvasDrag();
      for (const key in this.keys) this.keys[key] = false;
      if (prevMode === 'explorer' && this.bgm) {
        this.bgm.stopForExit({ restoreHost: true });
      }
    }
    if (this.container) {
      this.container.dataset.mode = this.mode;
    }
    if (this.hudEl) {
      this.hudEl.classList.toggle('w3d-mode-explorer', this.mode === 'explorer');
      this.hudEl.classList.toggle('w3d-mode-backdrop', this.mode !== 'explorer');
    }
    if (this.player) {
      this.player.group.visible = this.mode === 'explorer';
    }
    if (this.mode === 'explorer' && prevMode !== 'explorer') {
      const wb = this.walkBounds || { minX: -16, maxX: 16, minZ: -2.4, maxZ: 2.8 };
      this.camX = THREE.MathUtils.clamp(this.playerPos.x, this.camCfg.minX, this.camCfg.maxX);
      this.camZ = THREE.MathUtils.clamp(this.playerPos.z, wb.minZ - 0.5, wb.maxZ + 0.5);
      if (this.camera && this.currentSceneId) {
        this._applyCameraPose(0, true);
      }
      if (this.currentMeta && this.currentMeta.bgm && !this.loadingScene) {
        this._playSceneBgm(this.currentSceneId, this.currentMeta.bgm);
      }
    }
    this._syncBgmUI();
    this._handleResize();
    this._requestImmediateRender();
  }

  setVisible(vis) {
    this.visible = !!vis;
    if (this.container) this.container.classList.toggle('hidden', !this.visible);
    if (this.visible) this._requestImmediateRender();
  }

  notify(msg, durationMs = 3400) {
    if (!this.hudEl || !msg) return;
    const el = this.hudEl.querySelector('[data-w3d="toast"]');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.add('hidden'), durationMs);
  }

  _showBanner(text) {
    if (!this.hudEl) return;
    const el = this.hudEl.querySelector('[data-w3d="banner"]');
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(this._bannerTimer);
    this._bannerTimer = setTimeout(() => el.classList.add('hidden'), 2100);
  }

  _applyCanvasPanDelta(dx, dy, altKey = false) {
    if (!this.camera || !this.camCtrl) return;
    const c = this.camCtrl;
    this.camera.getWorldDirection(this._tmpCamForward);
    this._tmpCamForward.y = 0;
    if (this._tmpCamForward.lengthSq() < 1e-5) {
      this._tmpCamForward.set(-Math.sin(c.yaw), 0, -Math.cos(c.yaw));
    } else {
      this._tmpCamForward.normalize();
    }
    this._tmpCamRight.crossVectors(this._tmpCamForward, this._tmpCamUp);
    if (this._tmpCamRight.lengthSq() < 1e-5) {
      this._tmpCamRight.set(1, 0, 0);
    } else {
      this._tmpCamRight.normalize();
    }

    const curDist = Math.max(2.2, c.baseDist * c.zoom);
    const panScale = curDist * 0.00145;

    // Horizontal screen drag translates focal point along camera right axis (grab-the-world feel)
    c.targetPanX -= this._tmpCamRight.x * dx * panScale;
    c.targetPanZ -= this._tmpCamRight.z * dx * panScale;

    if (altKey) {
      // Alt + Pan drag adjusts focal elevation (inspect roofs, stained glass, or ground cobblestones)
      c.targetPanY += dy * panScale * 0.92;
    } else {
      // Vertical drag glides along screen depth (XZ forward); blends gentle elevation when near eye-level
      const curPitch = THREE.MathUtils.clamp(c.basePitch + c.pitchOffset, CAM_MIN_PITCH, CAM_MAX_PITCH);
      const lowAngleBlend = THREE.MathUtils.clamp((0.32 - curPitch) / 0.22, 0, 1) * 0.35;
      const depthGain = 1.15 * (1 - lowAngleBlend * 0.45);
      c.targetPanX += this._tmpCamForward.x * dy * panScale * depthGain;
      c.targetPanZ += this._tmpCamForward.z * dy * panScale * depthGain;
      if (lowAngleBlend > 0.01) {
        c.targetPanY += dy * panScale * lowAngleBlend;
      }
    }

    this._clampPanTargets();
    this._requestImmediateRender();
  }

  _unbindEvents() {
    if (!Array.isArray(this._eventCleanups)) return;
    for (let i = this._eventCleanups.length - 1; i >= 0; i--) {
      try { this._eventCleanups[i](); } catch (_) {}
    }
    this._eventCleanups = [];
  }

  _bindEvents() {
    this._unbindEvents();
    const on = (target, type, fn, opts) => {
      if (!target || typeof target.addEventListener !== 'function') return;
      target.addEventListener(type, fn, opts);
      this._eventCleanups.push(() => {
        try { target.removeEventListener(type, fn, opts); } catch (_) {}
      });
    };

    on(window, 'resize', () => this._handleResize());
    on(window, 'blur', () => {
      for (const key in this.keys) this.keys[key] = false;
      this._eConsumedByInteract = false;
      this._endCanvasDrag();
    });
    on(window, 'pagehide', () => {
      if (this.bgm) this.bgm.dispose();
    });

    // Interactive camera mouse / pointer / wheel / touch bindings on WebGL canvas
    if (this.canvas) {
      on(this.canvas, 'contextmenu', (e) => {
        if (this.visible && this.mode === 'explorer') {
          e.preventDefault();
        }
      });

      on(this.canvas, 'pointerdown', (e) => {
        if (!this.visible || this.mode !== 'explorer') return;
        const c = this.camCtrl;
        c.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        // Multi-touch pinch-to-zoom + 2-finger pan
        if (c.activePointers.size === 2) {
          const pts = Array.from(c.activePointers.values());
          c.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          c.lastPinchMidX = (pts[0].x + pts[1].x) * 0.5;
          c.lastPinchMidY = (pts[0].y + pts[1].y) * 0.5;
          c.dragMode = 'pinch';
          this.canvas.classList.remove('is-orbiting', 'is-panning');
          return;
        }

        // Left button = Orbit; Right / Middle / Shift+Left = Pan
        if (e.button === 1) e.preventDefault();
        if (e.button === 2 || e.button === 1 || (e.button === 0 && e.shiftKey)) {
          c.dragMode = 'pan';
          this.canvas.classList.add('is-panning');
          this.canvas.classList.remove('is-orbiting');
        } else if (e.button === 0) {
          c.dragMode = 'orbit';
          this.canvas.classList.add('is-orbiting');
          this.canvas.classList.remove('is-panning');
        } else {
          return;
        }

        c.pointerId = e.pointerId;
        c.lastClientX = e.clientX;
        c.lastClientY = e.clientY;
        c.movedPx = 0;
        try {
          if (typeof this.canvas.setPointerCapture === 'function') {
            this.canvas.setPointerCapture(e.pointerId);
          }
        } catch (_) {}
      });

      on(window, 'pointermove', (e) => {
        if (!this.visible || this.mode !== 'explorer') return;
        const c = this.camCtrl;
        if (c.activePointers.has(e.pointerId)) {
          c.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }

        if (c.dragMode === 'pinch' && c.activePointers.size >= 2) {
          const pts = Array.from(c.activePointers.values());
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          const midX = (pts[0].x + pts[1].x) * 0.5;
          const midY = (pts[0].y + pts[1].y) * 0.5;
          if (c.lastPinchDist > 8 && dist > 8) {
            const ratio = c.lastPinchDist / dist;
            c.targetZoom = THREE.MathUtils.clamp(c.targetZoom * ratio, CAM_MIN_ZOOM, CAM_MAX_ZOOM);
            this._syncCameraCapsuleUI();
          }
          this._applyCanvasPanDelta(midX - c.lastPinchMidX, midY - c.lastPinchMidY, false);
          c.lastPinchDist = dist;
          c.lastPinchMidX = midX;
          c.lastPinchMidY = midY;
          this._requestImmediateRender();
          return;
        }

        if (c.dragMode === 'none' || c.pointerId !== e.pointerId) return;
        const dx = e.clientX - c.lastClientX;
        const dy = e.clientY - c.lastClientY;
        c.lastClientX = e.clientX;
        c.lastClientY = e.clientY;
        c.movedPx += Math.hypot(dx, dy);

        if (c.dragMode === 'orbit') {
          c.targetYaw = THREE.MathUtils.clamp(c.targetYaw - dx * 0.0052, -CAM_MAX_YAW, CAM_MAX_YAW);
          c.targetPitchOffset += dy * 0.0042;
          this._clampPitchTarget();
          this._requestImmediateRender();
        } else if (c.dragMode === 'pan') {
          this._applyCanvasPanDelta(dx, dy, e.altKey);
        }
      });

      const onPointerEnd = (e) => {
        const c = this.camCtrl;
        if (!c) return;
        c.activePointers.delete(e.pointerId);
        if (c.dragMode === 'pinch' && c.activePointers.size < 2) {
          c.dragMode = 'none';
          c.lastPinchDist = 0;
        }
        if (c.pointerId === e.pointerId) {
          c.dragMode = 'none';
          c.pointerId = null;
          if (this.canvas) {
            this.canvas.classList.remove('is-orbiting', 'is-panning');
            try {
              if (typeof this.canvas.releasePointerCapture === 'function') {
                this.canvas.releasePointerCapture(e.pointerId);
              }
            } catch (_) {}
          }
        }
      };
      on(window, 'pointerup', onPointerEnd);
      on(window, 'pointercancel', onPointerEnd);

      on(
        this.canvas,
        'wheel',
        (e) => {
          if (!this.visible || this.mode !== 'explorer') return;
          e.preventDefault();
          const c = this.camCtrl;
          const delta = THREE.MathUtils.clamp(e.deltaY, -180, 180);
          const factor = Math.exp(delta * 0.00115);
          c.targetZoom = THREE.MathUtils.clamp(c.targetZoom * factor, CAM_MIN_ZOOM, CAM_MAX_ZOOM);
          this._syncCameraCapsuleUI();
          this._requestImmediateRender();
        },
        { passive: false }
      );

      on(this.canvas, 'dblclick', (e) => {
        if (!this.visible || this.mode !== 'explorer') return;
        if (this.camCtrl && this.camCtrl.movedPx > 10) return;
        e.preventDefault();
        this.resetCamera({ snap: false, keepMode: false, silent: false });
      });
    }

    on(window, 'keydown', (e) => {
      if (!this.visible || this.mode !== 'explorer') return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const k = e.key.toLowerCase();
      this.keys[k] = true;

      // Never hijack browser shortcuts like Ctrl+R / Ctrl+C / Cmd+R
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (k === ' ' && this.camCtrl && this.camCtrl.mode === 'free') {
        e.preventDefault();
      } else if (k === 'e' || k === 'enter') {
        if (this.activePrompt && (!this.camCtrl || this.camCtrl.mode === 'follow')) {
          e.preventDefault();
          if (k === 'e') this._eConsumedByInteract = true;
          this.triggerActivePrompt();
        }
      } else if (k === 'r') {
        e.preventDefault();
        this.resetCamera({ snap: false, keepMode: false, silent: false });
      } else if (k === 'c') {
        e.preventDefault();
        this.toggleCameraMode();
      } else if (k === 'n') {
        e.preventDefault();
        this.toggleBgmMuted();
      } else if (k === '1') {
        this.userOverrodeEnv = true; this.atmosphere.setAutoCycle(false); this.atmosphere.setTime('dawn'); this._syncControlStates(); this._requestImmediateRender();
      } else if (k === '2') {
        this.userOverrodeEnv = true; this.atmosphere.setAutoCycle(false); this.atmosphere.setTime('dusk'); this._syncControlStates(); this._requestImmediateRender();
      } else if (k === '3') {
        this.userOverrodeEnv = true; this.atmosphere.setAutoCycle(false); this.atmosphere.setTime('night'); this._syncControlStates(); this._requestImmediateRender();
      } else if (k === 'f1') { e.preventDefault(); this.userOverrodeEnv = true; this.atmosphere.setWeather('clear'); this._syncControlStates(); this._requestImmediateRender(); }
      else if (k === 'f2') { e.preventDefault(); this.userOverrodeEnv = true; this.atmosphere.setWeather('drizzle'); this._syncControlStates(); this._requestImmediateRender(); }
      else if (k === 'f3') { e.preventDefault(); this.userOverrodeEnv = true; this.atmosphere.setWeather('fog'); this._syncControlStates(); this._requestImmediateRender(); }
      else if (k === 'f4') { e.preventDefault(); this.userOverrodeEnv = true; this.atmosphere.setWeather('rain_leaves'); this._syncControlStates(); this._requestImmediateRender(); }
      else if (k === 'f5') { e.preventDefault(); this.userOverrodeEnv = true; this.atmosphere.setWeather('storm'); this._syncControlStates(); this._requestImmediateRender(); }
      else if (k === 'h') { this.setUIHidden(!this.uiHidden); }
      else if (k === 'm') { this.atmosphere.cycleMoon(); this._syncControlStates(); this._requestImmediateRender(); }
      else if (k === 'escape' && this.onExitExplorer) { this.onExitExplorer(); }
    });
    on(window, 'keyup', (e) => {
      const k = e.key.toLowerCase();
      this.keys[k] = false;
      if (k === 'e') this._eConsumedByInteract = false;
    });
  }

  _handleResize() {
    if (!this.renderer || !this.container) return;
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width || window.innerWidth));
    const h = Math.max(1, Math.floor(rect.height || window.innerHeight));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      const pr = this.renderer.getPixelRatio();
      if (this.composer._pixelRatio !== pr) {
        this.composer.setPixelRatio(pr);
      }
      this.composer.setSize(w, h);
    } else if (this.atmosphere) {
      this.atmosphere.resize(w, h);
    }
    if (this.tiltShiftPass && this.tiltShiftPass.uniforms && this.tiltShiftPass.uniforms.uResolution) {
      this.tiltShiftPass.uniforms.uResolution.value.set(w, h);
    }
    this._requestImmediateRender();
  }

  _loadClassicScene(sceneId) {
    const cache = (window.__WORLD3D_SCENES__ = window.__WORLD3D_SCENES__ || Object.create(null));
    if (cache[sceneId]) return Promise.resolve(cache[sceneId]);
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = new URL(`js/world3d/scenes-file/${sceneId}.js`, document.baseURI).href;
      s.onload = () => {
        s.remove();
        if (cache[sceneId]) resolve(cache[sceneId]);
        else reject(new Error(`Classic scene "${sceneId}" did not register`));
      };
      s.onerror = () => {
        s.remove();
        reject(new Error(`Unable to load js/world3d/scenes-file/${sceneId}.js`));
      };
      document.head.appendChild(s);
    });
  }

  _normalizeLayerList(raw) {
    if (!raw) return [];
    const validKeys = LAYER_SPECS.map((s) => s.key);
    if (raw === true) return validKeys.slice();
    if (Array.isArray(raw)) {
      return validKeys.filter((k) => raw.includes(k));
    }
    if (raw instanceof Set) {
      return validKeys.filter((k) => raw.has(k));
    }
    if (typeof raw === 'object') {
      return validKeys.filter((k) => Boolean(raw[k]));
    }
    return [];
  }

  _extractLayerFn(entry, fnName) {
    if (!entry) return null;
    if (typeof entry === 'function') return entry;
    if (typeof entry === 'object') {
      if (typeof entry[fnName] === 'function') return entry[fnName];
      if (typeof entry.default === 'function') return entry.default;
    }
    return null;
  }

  _resolveDeclaredLayers(sceneId, sceneMeta, built) {
    const allowed = new Set();
    const inlineFns = Object.create(null);

    const addFromSpec = (spec) => {
      if (!spec) return;
      for (const k of this._normalizeLayerList(spec)) allowed.add(k);
      if (typeof spec === 'object' && !Array.isArray(spec) && !(spec instanceof Set)) {
        for (const ls of LAYER_SPECS) {
          const fn =
            this._extractLayerFn(spec[ls.key], ls.fnName) ||
            (typeof spec[ls.fnName] === 'function' ? spec[ls.fnName] : null);
          if (fn) {
            inlineFns[ls.key] = fn;
            allowed.add(ls.key);
          }
        }
      }
    };

    if (this._registeredLayerMap.has(sceneId)) {
      addFromSpec(this._registeredLayerMap.get(sceneId));
    } else if (LAYER_MANIFEST && typeof LAYER_MANIFEST === 'object' && LAYER_MANIFEST[sceneId]) {
      addFromSpec(LAYER_MANIFEST[sceneId]);
    } else if (ENHANCED_LAYER_SCENES.has(sceneId)) {
      addFromSpec(true);
    }

    if (typeof window !== 'undefined') {
      const manifest = window.__WORLD3D_LAYER_MANIFEST__;
      if (manifest && typeof manifest === 'object' && !Array.isArray(manifest) && !(manifest instanceof Set)) {
        if (manifest[sceneId]) addFromSpec(manifest[sceneId]);
      } else if (manifest instanceof Set) {
        if (manifest.has(sceneId) && allowed.size === 0) addFromSpec(true);
      } else if (Array.isArray(manifest)) {
        if (manifest.includes(sceneId) && allowed.size === 0) addFromSpec(true);
      }

      const enhList = window.__WORLD3D_ENHANCED_LAYER_SCENES__;
      if (allowed.size === 0) {
        if (enhList instanceof Set) {
          if (enhList.has(sceneId)) addFromSpec(true);
        } else if (Array.isArray(enhList)) {
          if (enhList.includes(sceneId)) addFromSpec(true);
        }
      }

      const globalLayers = window.__WORLD3D_LAYERS__ && window.__WORLD3D_LAYERS__[sceneId];
      if (globalLayers && typeof globalLayers === 'object') {
        for (const ls of LAYER_SPECS) {
          const fn =
            this._extractLayerFn(globalLayers[ls.key], ls.fnName) ||
            (typeof globalLayers[ls.fnName] === 'function' ? globalLayers[ls.fnName] : null);
          if (fn) {
            inlineFns[ls.key] = fn;
            allowed.add(ls.key);
          }
        }
      }
    }

    if (sceneMeta && sceneMeta.layers) addFromSpec(sceneMeta.layers);
    if (built && built.layers) addFromSpec(built.layers);

    return { keys: LAYER_SPECS.filter((s) => allowed.has(s.key)), inlineFns };
  }

  async _loadLayerModules(sceneId, declared, isFileProto) {
    const resolvedFns = Object.create(null);
    if (!declared || !declared.keys.length) return resolvedFns;

    const tasks = declared.keys.map(async (spec) => {
      if (declared.inlineFns[spec.key]) {
        resolvedFns[spec.key] = declared.inlineFns[spec.key];
        return;
      }
      // Under file:// only pre-registered window.__WORLD3D_LAYERS__[id] entries are read (zero 404/CORS)
      if (isFileProto) return;

      try {
        const layerPath = './layers/' + sceneId + '/' + spec.key + '.js';
        const layerMod = await import(layerPath);
        const fn = this._extractLayerFn(layerMod, spec.fnName);
        if (fn) resolvedFns[spec.key] = fn;
      } catch (_) {
        // Silent skip if optional layer module is absent
      }
    });

    await Promise.all(tasks);
    return resolvedFns;
  }

  _disposeCurrentCinema() {
    for (let i = this.cinemaDisposers.length - 1; i >= 0; i--) {
      try { this.cinemaDisposers[i](); } catch (_) {}
    }
    this.cinemaDisposers = [];
    this.cinemaUpdaters = [];
    this.cinemaShaftUpdaters = [];
    this._hasWetGroundOverlay = false;
    this._activePuddleLevel = 0;
  }

  _disposeCurrentLayers() {
    for (let i = this.layerDisposers.length - 1; i >= 0; i--) {
      try { this.layerDisposers[i](); } catch (_) {}
    }
    this.layerDisposers = [];
    this.layerUpdaters = [];
    this.activeLayers = [];
  }

  _attachCinemaEnhancements(sceneId, meta, sceneMeta, built) {
    if (!built || !built.group || !this.helpers) return;

    const H = this.helpers;
    const wb = this.walkBounds || { minX: -16, maxX: 16, minZ: -2.4, maxZ: 2.8 };
    const isInt = Boolean(sceneMeta?.isInterior ?? meta?.isInterior);
    const cinemaTracker = H.createTracker();
    const cinemaGroup = new THREE.Group();
    cinemaGroup.name = '__world3d_cinema_enhancements__';

    const localDisposers = [];
    const wetUpdaterSet = new Set();
    const shaftUpdaterSet = new Set();
    const existingShaftXs = [];
    const existingShaftMeshes = [];
    const autoShaftMeshes = [];
    let existingShaftCount = 0;
    let hasExistingWetOverlay = false;

    // 1. Scan built scene + 3-layer plugins for existing volumetric shafts & wet overlays
    built.group.updateMatrixWorld(true);
    built.group.traverse((o) => {
      if (!o || !o.userData) return;
      const ud = o.userData;
      if (o.userData?.isWetGroundOverlay || o.userData?.isWetGroundSheenOverlay) {
        hasExistingWetOverlay = true;
        if (typeof ud.update === 'function') {
          wetUpdaterSet.add(ud.update);
        }
      }
      if (ud.isVolumetricShaft) {
        existingShaftCount++;
        this._tmpShaftWorldPos.setFromMatrixPosition(o.matrixWorld);
        existingShaftXs.push(this._tmpShaftWorldPos.x);
        if (o.isMesh) existingShaftMeshes.push(o);
        if (typeof ud.update === 'function') {
          shaftUpdaterSet.add(ud.update);
        }
      }
    });
    for (const fn of wetUpdaterSet) {
      this.cinemaUpdaters.push((elapsed, env) => fn(elapsed, env));
    }

    // 2. Outdoor scenes (!isInt): auto-mount global rain/night wet-ground reflection sheen
    if (!isInt && !hasExistingWetOverlay && typeof H.createWetGroundSheenOverlay === 'function') {
      try {
        const centerX = (wb.minX + wb.maxX) * 0.5;
        const centerZ = (wb.minZ + wb.maxZ) * 0.5 + 0.35;
        const width = Math.max(32, (wb.maxX - wb.minX) + 12);
        const depth = Math.max(10, (wb.maxZ - wb.minZ) + 6.5);
        const overlay = H.createWetGroundSheenOverlay(cinemaTracker, {
          width,
          depth,
          length: depth,
          y: 0.018,
          centerX,
          centerZ,
          walkBounds: wb,
        });
        const obj = (overlay && overlay.isObject3D)
          ? overlay
          : (overlay && (overlay.group || overlay.mesh)) || null;
        if (obj && obj.isObject3D) {
          if (Math.abs(obj.position.x) < 1e-4 && Math.abs(centerX) > 1e-3) {
            obj.position.x = centerX;
          }
          if (Math.abs(obj.position.z) < 1e-4 && Math.abs(centerZ) > 1e-3) {
            obj.position.z = centerZ;
          }
          cinemaGroup.add(obj);
          this._hasWetGroundOverlay = true;
        }
        const updateFn =
          (overlay && typeof overlay.update === 'function' && ((elapsed, env) => overlay.update(elapsed, env))) ||
          (obj && obj.userData && typeof obj.userData.update === 'function' && ((elapsed, env) => obj.userData.update(elapsed, env))) ||
          null;
        if (updateFn) {
          this.cinemaUpdaters.push(updateFn);
        }
        if (overlay && typeof overlay.dispose === 'function') {
          localDisposers.push(() => overlay.dispose());
        }
      } catch (err) {
        console.warn(`[WorldStage3D] Auto wet-ground sheen failed on "${sceneId}":`, err);
      }
    } else if (hasExistingWetOverlay) {
      this._hasWetGroundOverlay = true;
    }

    // 2b. Outdoor scenes (!isInt): mount procedural organic GLSL puddles & raindrop ripples (y = 0.012, zero transmission)
    if (!isInt) {
      try {
        const centerX = (wb.minX + wb.maxX) * 0.5;
        const centerZ = (wb.minZ + wb.maxZ) * 0.5 + 0.35;
        const width = Math.max(36, (wb.maxX - wb.minX) + 14);
        const depth = Math.max(12, (wb.maxZ - wb.minZ) + 8.5);
        const puddle = createDynamicWetPuddleOverlay(THREE, {
          width,
          depth,
          y: 0.012,
          centerX,
          centerZ,
        });
        cinemaGroup.add(puddle.mesh);
        this.cinemaUpdaters.push((elapsed, env) => {
          const lvl = this._resolvePuddleLevel(env);
          this._activePuddleLevel = lvl;
          puddle.update(elapsed, env, lvl);
        });
        localDisposers.push(() => puddle.dispose());
      } catch (err) {
        console.warn(`[WorldStage3D] Auto dynamic puddles failed on "${sceneId}":`, err);
      }
    } else {
      this._activePuddleLevel = 0;
    }

    // 3. Windowed interiors (isInt && not cellar/secret): reinforce up to 3 angled 35° high-window shafts
    if (
      isInt &&
      !WINDOWLESS_INTERIOR_SCENES.has(sceneId) &&
      existingShaftCount < 3 &&
      typeof H.createVolumetricShaft === 'function'
    ) {
      try {
        const centerX = (wb.minX + wb.maxX) * 0.5;
        const halfSpan = Math.min(9.6, Math.max(4.4, (wb.maxX - wb.minX) * 0.28));
        const baseZ = wb.minZ - 0.6;
        const candidateSlots = [
          { x: centerX - halfSpan, y: 6.2, z: baseZ, topR: 0.78, botR: 2.45, height: 13.6, opacity: 0.16, color: 0xbadcff, phase: 0.0 },
          { x: centerX,            y: 6.8, z: baseZ, topR: 0.92, botR: 2.80, height: 14.2, opacity: 0.18, color: 0xdbeafe, phase: 1.7 },
          { x: centerX + halfSpan, y: 6.2, z: baseZ, topR: 0.78, botR: 2.45, height: 13.6, opacity: 0.16, color: 0xbadcff, phase: 3.4 },
        ];
        const needed = 3 - existingShaftCount;
        let chosenSlots = candidateSlots;
        if (existingShaftXs.length > 0 && needed < candidateSlots.length) {
          chosenSlots = candidateSlots
            .slice()
            .sort((a, b) => {
              const distA = Math.min(...existingShaftXs.map((ex) => Math.abs(a.x - ex)));
              const distB = Math.min(...existingShaftXs.map((ex) => Math.abs(b.x - ex)));
              return distB - distA;
            })
            .slice(0, needed);
        }

        for (const slot of chosenSlots) {
          const sh = H.createVolumetricShaft(cinemaTracker, {
            topR: slot.topR,
            botR: slot.botR,
            height: slot.height,
            color: slot.color,
            opacity: slot.opacity,
          });
          const mesh = (sh && sh.mesh) ? sh.mesh : (sh && sh.isObject3D ? sh : null);
          if (!mesh) continue;
          mesh.position.set(slot.x, slot.y, slot.z);
          // ~35 deg diagonal fall from upper rear stained-glass windows into room center without blocking sightlines
          mesh.rotation.set(-0.56, 0, 0.22);
          mesh.userData = mesh.userData || {};
          mesh.userData.isVolumetricShaft = true;
          mesh.userData.isEngineAutoShaft = true;
          mesh.userData.baseOpacity = slot.opacity;
          if (typeof mesh.userData.update !== 'function' && sh && typeof sh.setState === 'function') {
            const baseOp = slot.opacity;
            const phase = slot.phase;
            mesh.userData.update = (elapsed, env) => {
              const dusk = env ? THREE.MathUtils.clamp(env.duskFactor || 0, 0, 1) : 0;
              const night = env ? THREE.MathUtils.clamp(env.nightFactor || 0, 0, 1) : 0;
              const fog = env ? THREE.MathUtils.clamp(env.fogDensity || 0, 0, 1) : 0;
              this._tmpShaftCol.copy(this._shaftDawnCol);
              if (dusk > 0.01) this._tmpShaftCol.lerp(this._shaftDuskCol, dusk);
              if (night > 0.01) this._tmpShaftCol.lerp(this._shaftNightCol, night);
              const pulse = 0.92 + 0.08 * Math.sin(elapsed * 0.72 + phase);
              const timeGain = 1.0 + dusk * 0.18 - night * 0.14;
              const weatherAtten = 1.0 - fog * 0.22;
              sh.setState(this._tmpShaftCol, baseOp * timeGain * weatherAtten * pulse, elapsed + phase);
            };
          }
          if (typeof mesh.userData.update === 'function') {
            shaftUpdaterSet.add(mesh.userData.update);
          }
          cinemaGroup.add(mesh);
          autoShaftMeshes.push(mesh);
        }
      } catch (err) {
        console.warn(`[WorldStage3D] Auto interior volumetric shafts failed on "${sceneId}":`, err);
      }
    }

    for (const fn of shaftUpdaterSet) {
      this.cinemaShaftUpdaters.push(fn);
    }

    // 4. Interiors: the only indoor particle is dust drifting inside the window light shafts
    const moteShafts = existingShaftMeshes.concat(autoShaftMeshes);
    if (isInt && !this.isSoftware && moteShafts.length > 0) {
      try {
        if (!cinemaGroup.parent) built.group.add(cinemaGroup);
        built.group.updateMatrixWorld(true);
        const motes = createShaftDustMotes(THREE, moteShafts, cinemaGroup);
        if (motes) {
          cinemaGroup.add(motes.points);
          this.cinemaUpdaters.push((elapsed, env) => motes.update(elapsed, env, this.camera, this.renderer));
          localDisposers.push(() => motes.dispose());
        }
      } catch (err) {
        console.warn(`[WorldStage3D] Shaft dust motes failed on "${sceneId}":`, err);
      }
    }

    if (cinemaGroup.children.length > 0) {
      if (!cinemaGroup.parent) built.group.add(cinemaGroup);
    } else if (cinemaGroup.parent) {
      cinemaGroup.parent.remove(cinemaGroup);
    }

    let disposed = false;
    const disposeCinema = () => {
      if (disposed) return;
      disposed = true;
      for (let i = localDisposers.length - 1; i >= 0; i--) {
        try { localDisposers[i](); } catch (_) {}
      }
      localDisposers.length = 0;
      if (cinemaGroup.parent) {
        cinemaGroup.parent.remove(cinemaGroup);
      }
      try { cinemaTracker.dispose(); } catch (_) {}
    };

    this.cinemaDisposers.push(disposeCinema);

    // Also chain into built.dispose() so external callers disposing the scene clean up cinema overlays too
    const origDispose = typeof built.dispose === 'function' ? built.dispose : null;
    built.dispose = () => {
      disposeCinema();
      if (origDispose) origDispose.call(built);
    };
  }

  async _applySceneLayers(sceneId, built, ctx, preloadedFns, isFileProto, seq) {
    this._loadingLayers = true;
    try {
      // Check if buildScene() dynamically declared extra layers on built.layers
      let fns = preloadedFns || Object.create(null);
      if (built && built.layers) {
        const extraDecl = this._resolveDeclaredLayers(sceneId, null, built);
        const missingSpecs = extraDecl.keys.filter((s) => !fns[s.key]);
        if (missingSpecs.length > 0) {
          const extraFns = await this._loadLayerModules(
            sceneId,
            { keys: missingSpecs, inlineFns: extraDecl.inlineFns },
            isFileProto
          );
          if (seq !== this.loadSeq) return false;
          fns = Object.assign(Object.create(null), fns, extraFns);
        }
      }

      if (!built.group) {
        built.group = new THREE.Group();
        this.scene.add(built.group);
      }

      // Execute strictly in canonical order: far -> near -> props
      for (const spec of LAYER_SPECS) {
        const fn = fns[spec.key];
        if (typeof fn !== 'function') continue;

        let res = null;
        try {
          res = fn(THREE, ctx, built);
          if (res && typeof res.then === 'function') {
            res = await res;
            if (seq !== this.loadSeq) {
              if (res && typeof res.dispose === 'function') {
                try { res.dispose(); } catch (_) {}
              }
              return false;
            }
          }
        } catch (err) {
          console.warn(`[WorldStage3D] Layer "${sceneId}/${spec.key}" failed cleanly:`, err);
          continue;
        }

        this.activeLayers.push(spec.key);
        if (!res || typeof res !== 'object') continue;

        if (res.group && res.group !== built.group && res.group.parent !== built.group) {
          built.group.add(res.group);
        }
        if (typeof res.update === 'function') {
          this.layerUpdaters.push(res.update);
        }
        if (Array.isArray(res.interactables) && res.interactables.length > 0) {
          if (!Array.isArray(built.interactables)) built.interactables = [];
          for (const item of res.interactables) {
            if (item && !built.interactables.includes(item)) {
              built.interactables.push(item);
            }
          }
        }
        if (typeof res.dispose === 'function') {
          this.layerDisposers.push(res.dispose);
        }
      }
      return true;
    } finally {
      if (seq === this.loadSeq) {
        this._loadingLayers = false;
      }
    }
  }

  async transitionToScene(sceneId, spawnId = 'default') {
    if (this.transitioning) return;
    if (!WORLD_SCENES[sceneId]) return;
    this.transitioning = true;
    const veil = this.hudEl?.querySelector('.w3d-fade-veil');
    if (veil) veil.classList.add('is-dark');
    this.audio.playSfx('door');
    await new Promise((r) => setTimeout(r, 220));
    await this.loadScene(sceneId, { spawnId, showBanner: true });
    if (veil) veil.classList.remove('is-dark');
    this.transitioning = false;
  }

  async loadScene(sceneId, { spawnId = 'default', showBanner = false, keepEnv = false, bgCls = '' } = {}) {
    const resolvedId = WORLD_SCENES[sceneId] ? sceneId : resolveWorldSceneId(sceneId, bgCls);
    const meta = WORLD_SCENES[resolvedId];
    if (!meta || !this.mounted) return false;

    const seq = ++this.loadSeq;
    this.loadingScene = true;
    this._loadingLayers = false;
    try {
      const isFileProto = typeof window !== 'undefined' && window.location && window.location.protocol === 'file:';
      let mod = null;
      try {
        if (isFileProto) {
          mod = await this._loadClassicScene(resolvedId);
        } else {
          mod = await import(`./scenes/${resolvedId}.js`);
        }
      } catch (err) {
        console.error(`[WorldStage3D] Failed to import scene "${resolvedId}":`, err);
        this.notify(`场景「${meta.name}」加载失败：${err && err.message ? err.message : err}`, 4500);
        return false;
      }
      if (seq !== this.loadSeq) return false;

      const sceneMeta = Object.assign({}, meta, mod.SCENE_META || {});

      // Preload optional 3-layer refinement modules ONLY if declared (0 speculative 404s)
      const declaredLayers = this._resolveDeclaredLayers(resolvedId, sceneMeta, null);
      let preloadedLayerFns = Object.create(null);
      if (declaredLayers.keys.length > 0) {
        this._loadingLayers = true;
        try {
          preloadedLayerFns = await this._loadLayerModules(resolvedId, declaredLayers, isFileProto);
        } finally {
          if (seq === this.loadSeq) {
            this._loadingLayers = false;
          }
        }
        if (seq !== this.loadSeq) return false;
      }

      // Cleanly dispose previous cinema overlays, layers, scene & NPCs
      this._disposeCurrentCinema();
      this._disposeCurrentLayers();
      if (this.currentBuild) {
        if (this.currentBuild.group) this.scene.remove(this.currentBuild.group);
        if (typeof this.currentBuild.dispose === 'function') {
          try { this.currentBuild.dispose(); } catch (_) {}
        }
        this.currentBuild = null;
      }
      for (const npc of this.npcActors) {
        this.scene.remove(npc.actor.group);
        npc.actor.dispose();
      }
      this.npcActors = [];

      this.currentSceneId = resolvedId;
      this.currentMeta = sceneMeta;
      this.activeRegionTab = meta.region;
      this._actorLights = null;

      let H = this.helpers;
      if (H && typeof H === 'object') {
        if (!Object.isExtensible(H)) {
          H = Object.assign({}, H);
        }
        H.mountGLBOrFallback = worldModels.mountGLBOrFallback;
        H.MODEL_CATALOG = worldModels.MODEL_CATALOG;
        H.worldModels = worldModels;
      }

      const ctx = {
        texLib: this.texLib,
        worldTex: this.worldTex,
        models: worldModels,
        H,
        meta,
        sceneMeta,
        isSoftware: this.isSoftware,
        notify: (m, ms) => this.notify(m, ms),
        playSfx: (k) => this.audio.playSfx(k),
        triggerAtmospherePulse: (o) => this.atmosphere.triggerPulse(o),
        setWeather: (w) => { this.atmosphere.setWeather(w); this._syncControlStates(); this._requestImmediateRender(); },
        setTime: (t) => { this.atmosphere.setTime(t); this._syncControlStates(); this._requestImmediateRender(); },
      };

      const built = mod.buildScene(THREE, ctx);
      this.currentBuild = built;
      if (built.group) this.scene.add(built.group);

      // Hot-mount optional 3-layer scene refinement plugins (far -> near -> props)
      const layersOk = await this._applySceneLayers(resolvedId, built, ctx, preloadedLayerFns, isFileProto, seq);
      if (!layersOk || seq !== this.loadSeq) return false;

      // Walk bounds & camera framing
      this.walkBounds = Object.assign({ minX: -16, maxX: 16, minZ: -2.4, maxZ: 2.8 }, sceneMeta.walkBounds || {});
      this.camCfg = Object.assign({ height: 4.9, dist: 14.4, fov: 36, lookY: 2.1, minX: -11, maxX: 11 }, sceneMeta.camera || {});

      // Engine-level cinematic auto-enhancements (outdoor wet-ground sheen + interior 35° volumetric shafts)
      this._attachCinemaEnhancements(resolvedId, meta, sceneMeta, built);

      // Spawn player cleanly at matching arrival portal or default
      const sp = (built.spawns && (built.spawns[spawnId] || built.spawns.default)) || [0, 0.5];
      this.playerPos.set(
        THREE.MathUtils.clamp(sp[0], this.walkBounds.minX + 0.4, this.walkBounds.maxX - 0.4),
        0,
        THREE.MathUtils.clamp(sp[1], this.walkBounds.minZ + 0.2, this.walkBounds.maxZ - 0.2)
      );
      this.player.group.position.copy(this.playerPos);
      this.camX = THREE.MathUtils.clamp(this.playerPos.x, this.camCfg.minX, this.camCfg.maxX);
      this.camZ = THREE.MathUtils.clamp(
        this.playerPos.z,
        this.walkBounds.minZ - 0.5,
        this.walkBounds.maxZ + 0.5
      );
      this._activeCamX = this.camX;
      this._activeCamZ = this.camZ;
      this._activeLookX = this.camX;
      this._activeLookZ = this.camZ;
      this.resetCamera({ snap: true, keepMode: false, silent: true });
      this._syncTiltShiftPreset();
      this._applyCameraPose(0, true);
      this._updateShadowFollow(0, true);

      // Optional cameos / scene NPCs
      if (Array.isArray(built.npcs)) {
        for (const nd of built.npcs) {
          const actor = createSpriteActor(THREE, { spriteId: nd.spriteId || 'beatrice', height: nd.height || 2.35, name: nd.name });
          actor.group.position.set(nd.x, 0, nd.z);
          if (nd.facing) actor.setFacing(nd.facing);
          this.scene.add(actor.group);
          this.npcActors.push({ def: nd, actor });
        }
      }

      // Atmosphere defaults (respect bg-night override when synced from story)
      let initTime = sceneMeta.defaultTime || 'dawn';
      if (String(bgCls || '').includes('bg-night')) initTime = 'night';
      this.atmosphere.configureForScene({
        isInterior: !!sceneMeta.isInterior,
        defaultTime: initTime,
        defaultWeather: sceneMeta.defaultWeather || 'clear',
        leafType: sceneMeta.leafType || 'maple',
        keepUserOverride: keepEnv && this.userOverrodeEnv,
      });

      // Sync HUD text (computed after 3-layer plugins merge interactables)
      if (this.hudEl) {
        this.hudEl.querySelector('[data-w3d="title"]').textContent = sceneMeta.name;
        this.hudEl.querySelector('[data-w3d="subtitle"]').textContent = sceneMeta.subtitle || '';
        const innList = (sceneMeta.innovations || []).slice(0, 2).join(' · ');
        const portalCnt = (built.portals || []).length;
        const interCnt = (built.interactables || []).length;
        this.hudEl.querySelector('[data-w3d="meta"]').textContent =
          `连通出口 ${portalCnt} · 微交互 ${interCnt}${innList ? ' · 创意亮点: ' + innList : ''}`;
        this._renderScenePills();
        this._syncControlStates();
      }

      if (showBanner) this._showBanner(`踏入 · ${sceneMeta.name}`);

      // Play matching official OST BGM in Explorer mode (standalone crossfade or host delegation)
      if (this.mode === 'explorer') {
        this._playSceneBgm(resolvedId, sceneMeta.bgm || meta.bgm);
      }

      this._requestImmediateRender();
      if (typeof this.onSceneChanged === 'function') {
        this.onSceneChanged(resolvedId, sceneMeta);
      }
      return true;
    } finally {
      if (seq === this.loadSeq) {
        this.loadingScene = false;
        this._loadingLayers = false;
      }
    }
  }

  /** Sync 3D backdrop seamlessly with game.js story / roam state */
  syncFromGame({ locId, bgCls, ageY, alias, season } = {}) {
    if (!this.mounted) return;
    if (this.mode === 'explorer') return; // don't interrupt active world tour
    const targetId = resolveWorldSceneId(locId, bgCls);
    // Sync Sylvia outfit automatically
    if (alias) this.player?.setSpriteId('sylvia_disguise');
    else if ((ageY || 0) < 8) this.player?.setSpriteId('sylvia_young');
    else this.player?.setSpriteId('sylvia_silver');

    if (targetId !== this.currentSceneId) {
      this.loadScene(targetId, { spawnId: 'default', showBanner: false, keepEnv: false, bgCls });
    } else if (String(bgCls || '').includes('bg-night')) {
      this.atmosphere.setTime('night');
      this._requestImmediateRender();
    } else if (season === 3 && !this.currentMeta?.isInterior) {
      this.atmosphere.setWeather('rain_leaves');
      this._requestImmediateRender();
    }
  }

  triggerActivePrompt() {
    if (!this.activePrompt) return;
    const { type, item } = this.activePrompt;
    if (type === 'portal') {
      this.transitionToScene(item.to, item.spawnId || ('from_' + this.currentSceneId));
    } else if (type === 'interactable') {
      if (typeof item.onInteract === 'function') {
        item.onInteract({
          notify: (m, ms) => this.notify(m, ms),
          playSfx: (k) => this.audio.playSfx(k),
          triggerAtmospherePulse: (o) => { this.atmosphere.triggerPulse(o); this._requestImmediateRender(); },
          setWeather: (w) => { this.atmosphere.setWeather(w); this._syncControlStates(); this._requestImmediateRender(); },
          setTime: (t) => { this.atmosphere.setTime(t); this._syncControlStates(); this._requestImmediateRender(); },
          playerPos: this.playerPos,
        });
      }
    } else if (type === 'npc') {
      this.audio.playSfx('paper');
      this.notify(`${item.name}：「${item.greeting || '这里的风景很适合发呆呢。'}」`, 4200);
    }
  }

  _updateCameraKeyboard(dt) {
    if (this.mode !== 'explorer' || !this.camCtrl || dt <= 0) return;
    const c = this.camCtrl;

    // Keyboard fine zoom: Q / - (zoom out), E / + / = (zoom in; E yields to [E] prompt in follow mode)
    const eZoomAllowed =
      !!this.keys['e'] &&
      !this._eConsumedByInteract &&
      (c.mode === 'free' || !this.activePrompt);
    const zoomIn = !!(this.keys['+'] || this.keys['='] || eZoomAllowed);
    const zoomOut = !!(this.keys['-'] || this.keys['_'] || this.keys['q']);

    if (zoomIn !== zoomOut) {
      const rate = zoomIn ? -1.12 : 1.12;
      c.targetZoom = THREE.MathUtils.clamp(c.targetZoom * Math.exp(rate * dt), CAM_MIN_ZOOM, CAM_MAX_ZOOM);
      this._syncCameraCapsuleUI();
      this._requestImmediateRender();
    }

    // Free-cam smooth flying navigation via WASD / Arrows + Space/Ctrl (Shift boosts speed)
    if (c.mode === 'free' && this.camera) {
      let mx = 0;
      let mz = 0;
      let my = 0;
      if (this.keys['a'] || this.keys['arrowleft']) mx -= 1;
      if (this.keys['d'] || this.keys['arrowright']) mx += 1;
      if (this.keys['w'] || this.keys['arrowup']) mz += 1;
      if (this.keys['s'] || this.keys['arrowdown']) mz -= 1;
      if (this.keys[' '] || this.keys['pageup']) my += 1;
      if (this.keys['control'] || this.keys['pagedown']) my -= 1;

      if (mx !== 0 || mz !== 0 || my !== 0) {
        this.camera.getWorldDirection(this._tmpCamForward);
        this._tmpCamForward.y = 0;
        if (this._tmpCamForward.lengthSq() < 1e-5) {
          this._tmpCamForward.set(-Math.sin(c.yaw), 0, -Math.cos(c.yaw));
        } else {
          this._tmpCamForward.normalize();
        }
        this._tmpCamRight.crossVectors(this._tmpCamForward, this._tmpCamUp);
        if (this._tmpCamRight.lengthSq() < 1e-5) {
          this._tmpCamRight.set(1, 0, 0);
        } else {
          this._tmpCamRight.normalize();
        }

        const horizLen = Math.hypot(mx, mz) || 1;
        const speedBase = THREE.MathUtils.clamp(c.baseDist * c.zoom * 0.72, 4.4, 16.5);
        const speed = speedBase * (this.keys['shift'] ? 1.75 : 1.0);
        if (mx !== 0 || mz !== 0) {
          const stepX = (this._tmpCamRight.x * mx + this._tmpCamForward.x * mz) / horizLen;
          const stepZ = (this._tmpCamRight.z * mx + this._tmpCamForward.z * mz) / horizLen;
          c.targetPanX += stepX * speed * dt;
          c.targetPanZ += stepZ * speed * dt;
        }
        if (my !== 0) {
          c.targetPanY += my * speed * 0.62 * dt;
        }
        this._clampPanTargets();
        this._requestImmediateRender();
      }
    }
  }

  _applyCameraPose(dt, snap = false) {
    if (!this.camera) return;
    const cfg = this.camCfg;
    const preset = this.inspectPreset || 'hero';
    const c = this.camCtrl;

    let targetFov = cfg.fov;
    let posX = 0;
    let posY = cfg.height;
    let posZ = cfg.dist;
    let lookX = 0;
    let lookY = cfg.lookY;
    let lookZ = 0;

    const wb = this.walkBounds || { minX: -16, maxX: 16, minZ: -2.4, maxZ: 2.8 };
    const camZMin = wb.minZ - 0.5;
    const camZMax = wb.maxZ + 0.5;

    if (this.mode === 'explorer') {
      if (c && c.mode === 'free') {
        this.camX = c.freeAnchorX;
        this.camZ = c.freeAnchorZ;
      } else {
        const targetCamX = THREE.MathUtils.clamp(this.playerPos.x, cfg.minX, cfg.maxX);
        const targetCamZ = THREE.MathUtils.clamp(this.playerPos.z, camZMin, camZMax);
        if (snap) {
          this.camX = targetCamX;
          this.camZ = targetCamZ;
        } else {
          const safeDt = Math.max(dt, 0);
          this.camX += (targetCamX - this.camX) * (1 - Math.exp(-safeDt * 5.2));
          this.camZ += (targetCamZ - this.camZ) * (1 - Math.exp(-safeDt * 4.2));
        }
      }
    } else if (preset === 'hero') {
      const swayX = Math.sin(this.elapsed * 0.22) * 1.4;
      this.camX = THREE.MathUtils.clamp(swayX, cfg.minX, cfg.maxX);
      this.camZ = 0;
    } else {
      this.camX = THREE.MathUtils.clamp(0, cfg.minX, cfg.maxX);
      this.camZ = 0;
    }

    const zBias = this.mode === 'explorer'
      ? (c && c.mode === 'free' ? c.freeAnchorZ : this.playerPos.z)
      : 0;
    const custom =
      preset !== 'hero' &&
      this.currentMeta &&
      this.currentMeta.inspectCameras &&
      this.currentMeta.inspectCameras[preset];

    if (custom && Array.isArray(custom.pos) && Array.isArray(custom.look)) {
      posX = custom.pos[0] + (custom.relativeX ? this.camX : 0);
      posY = custom.pos[1];
      posZ = custom.pos[2];
      lookX = custom.look[0] + (custom.relativeX ? this.camX : 0);
      lookY = custom.look[1];
      lookZ = custom.look[2];
      targetFov = Number.isFinite(custom.fov) ? custom.fov : cfg.fov;
    } else if (preset === 'near') {
      // Low foreground + midground architecture detail framing
      posX = this.camX + 1.15;
      posY = Math.max(2.1, cfg.height * 0.45);
      posZ = Math.max(7.2, cfg.dist * 0.60) + zBias * 0.2;
      lookX = this.camX - 0.55;
      lookY = Math.max(1.75, cfg.lookY * 0.96);
      lookZ = -2.2;
      targetFov = Math.max(30, cfg.fov - 3);
    } else if (preset === 'props') {
      // Close elevated 3/4 top-down shot for props, ground textures & contact shadows
      posX = this.camX + 2.35;
      posY = Math.max(4.4, cfg.height * 0.94);
      posZ = Math.max(6.0, cfg.dist * 0.45) + zBias * 0.25;
      lookX = this.camX;
      lookY = 0.55;
      lookZ = 0.2;
      targetFov = Math.max(28, cfg.fov - 6);
    } else if (preset === 'far') {
      // Wide-angle upward vista capturing distant skyline, spires & sky dome
      posX = this.camX;
      posY = Math.max(2.4, cfg.height * 0.54);
      posZ = Math.min(22.0, cfg.dist * 1.18);
      lookX = this.camX;
      lookY = cfg.lookY + 4.4;
      lookZ = -18.0;
      targetFov = Math.min(54, cfg.fov + 12);
    } else if (this.mode === 'explorer') {
      // Explorer close-follow hero framing (reference-calibrated protagonist scale & pitch)
      const isInterior = Boolean(this.currentMeta && this.currentMeta.isInterior);
      const sceneId = this.currentSceneId || '';
      const isGrandScene =
        (isInterior && (cfg.lookY >= 3.0 || cfg.fov >= 42)) ||
        GRAND_EXPLORER_CAMERA_SCENES.has(sceneId);

      let followDist;
      let pitchRad;
      if (isGrandScene) {
        // Tier A: Grand tall interiors / sacred shrines (high stained glass + protagonist balance)
        targetFov = Math.max(35, Math.min(cfg.fov, 38));
        followDist = THREE.MathUtils.clamp(cfg.dist * 0.78, 12.2, 13.6);
        pitchRad = THREE.MathUtils.degToRad(8.2);
        lookY = THREE.MathUtils.clamp(cfg.lookY * 0.72, 2.25, 2.85);
      } else if (isInterior) {
        // Tier B: Cozy / regular interiors
        targetFov = 35.5;
        followDist = THREE.MathUtils.clamp(cfg.dist * 0.76, 10.4, 11.8);
        pitchRad = THREE.MathUtils.degToRad(10.5);
        lookY = THREE.MathUtils.clamp(cfg.lookY * 0.90, 1.95, 2.28);
      } else {
        // Tier C: Outdoor streets / plazas / nature exploration
        targetFov = 35.5;
        followDist = THREE.MathUtils.clamp(cfg.dist * 0.74, 11.4, 12.4);
        pitchRad = THREE.MathUtils.degToRad(11.0);
        lookY = 2.22;
      }

      const followZ = (c && c.mode === 'free') ? c.freeAnchorZ : this.camZ;
      lookX = this.camX;
      lookZ = followZ;
      posX = this.camX;
      posY = lookY + Math.sin(pitchRad) * followDist;
      posZ = followZ + Math.cos(pitchRad) * followDist;
    } else {
      // Standard hero HD-2D framing (story backdrop mode)
      const swayY = Math.cos(this.elapsed * 0.18) * 0.14;
      posX = this.camX;
      posY = cfg.height + swayY;
      posZ = cfg.dist;
      lookX = this.camX * 0.65;
      lookY = cfg.lookY;
      lookZ = 0;
      targetFov = cfg.fov;
    }

    const vdx = posX - lookX;
    const vdy = posY - lookY;
    const vdz = posZ - lookZ;
    const baseDist = Math.max(1.0, Math.hypot(vdx, vdy, vdz));
    const baseYaw = Math.atan2(vdx, vdz);
    const basePitch = Math.asin(THREE.MathUtils.clamp(vdy / baseDist, -0.96, 0.96));
    if (c) {
      c.basePitch = basePitch;
      c.baseDist = baseDist;
    }

    let finalPosX = posX;
    let finalPosY = posY;
    let finalPosZ = posZ;
    let finalLookX = lookX;
    let finalLookY = lookY;
    let finalLookZ = lookZ;
    let finalFov = targetFov;

    if (this.mode === 'explorer' && c && !this._isCameraNeutral()) {
      const alpha = snap ? 1 : (1 - Math.exp(-Math.max(dt, 0) * CAM_DAMP_RATE));
      const dampVal = (cur, tgt) => {
        const next = cur + (tgt - cur) * alpha;
        return Math.abs(tgt - next) < 1e-5 ? tgt : next;
      };
      c.yaw = dampVal(c.yaw, c.targetYaw);
      c.pitchOffset = dampVal(c.pitchOffset, c.targetPitchOffset);
      c.zoom = dampVal(c.zoom, c.targetZoom);
      c.panX = dampVal(c.panX, c.targetPanX);
      c.panY = dampVal(c.panY, c.targetPanY);
      c.panZ = dampVal(c.panZ, c.targetPanZ);

      const finalYaw = baseYaw + c.yaw;
      const pitchTouched = Math.abs(c.pitchOffset) > 1e-5 || Math.abs(c.targetPitchOffset) > 1e-5;
      const finalPitch = pitchTouched
        ? THREE.MathUtils.clamp(basePitch + c.pitchOffset, CAM_MIN_PITCH, CAM_MAX_PITCH)
        : basePitch;
      const finalDist = THREE.MathUtils.clamp(
        baseDist * c.zoom,
        1.8,
        Math.max(48, baseDist * CAM_MAX_ZOOM)
      );

      const candLookX = lookX + c.panX;
      const candLookY = Math.max(0.22, lookY + c.panY);
      const candLookZ = lookZ + c.panZ;

      const horiz = finalDist * Math.cos(finalPitch);
      let candPosX = candLookX + Math.sin(finalYaw) * horiz;
      let candPosY = candLookY + Math.sin(finalPitch) * finalDist;
      let candPosZ = candLookZ + Math.cos(finalYaw) * horiz;

      // Hard floor guardrail: camera never clips beneath ground
      if (candPosY < CAM_MIN_FLOOR_Y) candPosY = CAM_MIN_FLOOR_Y;

      // Subtle cinematic FOV breathing on extreme close-up / wide overview (0 delta at 1.0x)
      let fovShift = 0;
      if (c.zoom < 0.72) {
        fovShift = -((0.72 - c.zoom) / (0.72 - CAM_MIN_ZOOM)) * 4.0;
      } else if (c.zoom > 1.25) {
        fovShift = ((c.zoom - 1.25) / (CAM_MAX_ZOOM - 1.25)) * 5.0;
      }
      const candFov = THREE.MathUtils.clamp(targetFov + fovShift, 24, 58);

      if (
        Number.isFinite(candPosX) &&
        Number.isFinite(candPosY) &&
        Number.isFinite(candPosZ) &&
        Number.isFinite(candLookX) &&
        Number.isFinite(candLookY) &&
        Number.isFinite(candLookZ)
      ) {
        finalPosX = candPosX;
        finalPosY = candPosY;
        finalPosZ = candPosZ;
        finalLookX = candLookX;
        finalLookY = candLookY;
        finalLookZ = candLookZ;
        finalFov = candFov;
      }

      // Ease depth-of-field during close-up material inspection for razor-sharp textures
      const closeFactor = THREE.MathUtils.clamp((0.72 - c.zoom) / 0.44, 0, 1);
      this._dofCloseEase = 1.0 - closeFactor * 0.75;
    } else {
      this._dofCloseEase = 1.0;
    }

    if (Math.abs(this.camera.fov - finalFov) > 1e-3) {
      this.camera.fov = finalFov;
      this.camera.updateProjectionMatrix();
    }
    this.camera.position.set(finalPosX, finalPosY, finalPosZ);
    this.camera.lookAt(finalLookX, finalLookY, finalLookZ);
    this._activeCamX = finalPosX;
    this._activeCamZ = finalPosZ;
    this._activeLookX = finalLookX;
    this._activeLookY = finalLookY;
    this._activeLookZ = finalLookZ;
    this._syncSpriteBillboards();
  }

  _updateShadowFollow(dt, snap = false) {
    if (!this.keyLight || !this.atmosphere) return;
    const isFreeCam = this.mode === 'explorer' && this.camCtrl && this.camCtrl.mode === 'free';
    const anchorX = this.mode === 'explorer'
      ? (isFreeCam ? this._activeLookX : this.playerPos.x)
      : this.camX;
    if (snap) {
      this.shadowCenterX = anchorX;
    } else {
      this.shadowCenterX += (anchorX - this.shadowCenterX) * (1 - Math.exp(-dt * 6.5));
    }
    const tp = TIME_PRESETS[this.atmosphere.state.timeKey] || TIME_PRESETS.dawn;
    this.keyLight.target.position.set(this.shadowCenterX, 0, 0);
    this.keyLight.target.updateMatrixWorld();
    this.keyLight.position.set(
      this.shadowCenterX + tp.sunPos[0],
      tp.sunPos[1],
      tp.sunPos[2]
    );
  }

  _updatePlayerAndProximity(dt, env) {
    if (this.mode !== 'explorer') return;
    const isFreeCam = !!(this.camCtrl && this.camCtrl.mode === 'free');
    let dx = 0, dz = 0;
    if (!isFreeCam) {
      if (this.keys['a'] || this.keys['arrowleft']) dx -= 1;
      if (this.keys['d'] || this.keys['arrowright']) dx += 1;
      if (this.keys['w'] || this.keys['arrowup']) dz -= 1;
      if (this.keys['s'] || this.keys['arrowdown']) dz += 1;
    }

    const moving = dx !== 0 || dz !== 0;
    const sprinting = !!(this.keys['shift'] && moving);
    if (moving) {
      const len = Math.hypot(dx, dz) || 1;
      const spd = sprinting ? 9.4 : 5.4;
      this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x + (dx / len) * spd * dt, this.walkBounds.minX, this.walkBounds.maxX);
      this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z + (dz / len) * spd * dt, this.walkBounds.minZ, this.walkBounds.maxZ);
      if (dx !== 0) this.player.setFacing(dx);
      this.stepTimer += dt * (sprinting ? 1.55 : 1.0);
      if (this.stepTimer >= 0.36) {
        this.stepTimer = 0;
        this.audio.playSfx('step');
      }
    }
    this.player.group.position.copy(this.playerPos);
    this.player.update(dt, this.elapsed, { moving, sprinting, env });

    if (isFreeCam) {
      this.activePrompt = null;
      const pEl = this.hudEl?.querySelector('[data-w3d="prompt"]');
      if (pEl) pEl.classList.add('hidden');
      return;
    }

    // Find closest portal / interactable / NPC
    let best = null;
    let bestDist = Infinity;
    const px = this.playerPos.x, pz = this.playerPos.z;

    if (this.currentBuild) {
      for (const inter of this.currentBuild.interactables || []) {
        const d = Math.hypot(px - inter.x, pz - inter.z);
        const r = inter.radius || 2.1;
        if (d < r && d < bestDist) {
          bestDist = d;
          best = { type: 'interactable', item: inter, text: inter.prompt || `按 [E] ${inter.label}` };
        }
      }
      for (const p of this.currentBuild.portals || []) {
        const d = Math.hypot(px - p.x, pz - p.z);
        const r = p.radius || 2.2;
        if (d < r && d < bestDist) {
          bestDist = d;
          best = { type: 'portal', item: p, text: p.prompt || `按 [E] ${p.label}` };
        }
      }
    }
    for (const n of this.npcActors) {
      const d = Math.hypot(px - n.def.x, pz - n.def.z);
      if (d < 2.2 && d < bestDist) {
        bestDist = d;
        best = { type: 'npc', item: n.def, text: `按 [E] 与 ${n.def.name} 交谈` };
      }
    }

    this.activePrompt = best;
    const pEl = this.hudEl?.querySelector('[data-w3d="prompt"]');
    if (pEl) {
      if (best) {
        pEl.textContent = `✦ ${best.text}`;
        pEl.classList.remove('hidden');
      } else {
        pEl.classList.add('hidden');
      }
    }
  }

  _renderFrame(env) {
    if (this.composer && !this.isSoftware) {
      if (this.bloomPass && this.atmosphere) {
        const tp = TIME_PRESETS[this.atmosphere.state.timeKey] || TIME_PRESETS.dawn;
        this.bloomPass.strength = tp.bloom + ((env && env.lightningFlash) || 0) * 0.35;
      }
      if (this.tiltShiftPass && this.tiltShiftPass.uniforms && env) {
        const u = this.tiltShiftPass.uniforms;
        const dusk = THREE.MathUtils.clamp(env.duskFactor || 0, 0, 1);
        const night = THREE.MathUtils.clamp(env.nightFactor || 0, 0, 1);

        this._tmpVignetteCol.copy(this._vigDawnCol);
        if (dusk > 0.01) this._tmpVignetteCol.lerp(this._vigDuskCol, dusk);
        if (night > 0.01) this._tmpVignetteCol.lerp(this._vigNightCol, night);
        u.uVignetteColor.value.copy(this._tmpVignetteCol);

        if (u.uShadowTint && u.uHighlightTint) {
          this._tmpShadowTint.copy(this._shadowDawnCol);
          this._tmpHighlightTint.copy(this._highDawnCol);
          if (dusk > 0.01) {
            this._tmpShadowTint.lerp(this._shadowDuskCol, dusk);
            this._tmpHighlightTint.lerp(this._highDuskCol, dusk);
          }
          if (night > 0.01) {
            this._tmpShadowTint.lerp(this._shadowNightCol, night);
            this._tmpHighlightTint.lerp(this._highNightCol, night);
          }
          u.uShadowTint.value.copy(this._tmpShadowTint);
          u.uHighlightTint.value.copy(this._tmpHighlightTint);
        }
        this._updateCinematicGrade(env);
      }
      this._updateCinematicDof();
      this.composer.render();
    } else if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  _loop(ts) {
    this.rafId = requestAnimationFrame((t) => this._loop(t));
    if (!this.visible || (typeof document !== 'undefined' && document.hidden)) {
      this.lastTs = ts;
      return;
    }

    // Software renderer anti-starvation guardrail (SwiftShader / llvmpipe):
    // Keep a post-render breathing interval so Playwright 1920x1080 captures never timeout.
    if (
      this.isSoftware &&
      !this.pendingImmediateRender &&
      this.lastRenderEndMs > 0 &&
      (ts - this.lastRenderEndMs) < SOFTWARE_IDLE_GAP_MS
    ) {
      return;
    }
    this.pendingImmediateRender = false;

    const maxDt = this.isSoftware ? 0.25 : 0.08;
    const dt = Math.min(Math.max(0, (ts - this.lastTs) / 1000), maxDt);
    this.lastTs = ts;
    this.elapsed += dt;
    if (this._msaaProbeDone !== true) this._probeMsaaBudget(ts);

    const camPos = this.camera ? this.camera.position : null;
    const env = this.atmosphere.update(dt, this.elapsed, this._activeCamX, camPos);
    env.playerX = this.playerPos.x;
    env.playerZ = this.playerPos.z;
    if (camPos) {
      env.camPos = camPos;
      env.camX = camPos.x;
      env.camY = camPos.y;
      env.camZ = camPos.z;
    }

    this._updatePlayerAndProximity(dt, env);
    this._updateCameraKeyboard(dt);
    this._applyCameraPose(dt, false);
    this._updateShadowFollow(dt, false);

    if (this.camera) {
      env.camPos = this.camera.position;
      env.camX = this.camera.position.x;
      env.camY = this.camera.position.y;
      env.camZ = this.camera.position.z;
    }

    for (const n of this.npcActors) {
      n.actor.update(dt, this.elapsed, { moving: false, sprinting: false, env });
    }
    for (let i = 0; i < this.cinemaShaftUpdaters.length; i++) {
      try {
        this.cinemaShaftUpdaters[i](this.elapsed, env);
      } catch (err) {
        console.warn('[WorldStage3D] Volumetric shaft update error:', err);
      }
    }
    for (let i = 0; i < this.cinemaUpdaters.length; i++) {
      try {
        this.cinemaUpdaters[i](this.elapsed, env);
      } catch (err) {
        console.warn('[WorldStage3D] Cinema overlay update error:', err);
      }
    }
    if (this.currentBuild && typeof this.currentBuild.update === 'function') {
      this.currentBuild.update(dt, this.elapsed, env);
    }
    for (let i = 0; i < this.layerUpdaters.length; i++) {
      try {
        this.layerUpdaters[i](dt, this.elapsed, env);
      } catch (err) {
        console.warn('[WorldStage3D] Layer update error:', err);
      }
    }

    this._updateBackdropAerial(env);
    this._updateActorLighting(dt, env);
    this._renderFrame(env);
    if (this.isSoftware) {
      this.lastRenderEndMs = performance.now();
    }
  }

  /**
   * Painted backdrops: haze toward the live fog colour (more in fog / rain), mild desaturation, and a
   * time-of-day grade relative to the painting's native time (the scene's default time).
   */
  _updateBackdropAerial(env) {
    const H = this.helpers;
    if (!H || typeof H.setBackdropAerial !== 'function' || !env) return;
    const clamp01 = (v) => THREE.MathUtils.clamp(Number(v) || 0, 0, 1);
    const interior = !!(this.atmosphere && this.atmosphere.state && this.atmosphere.state.isInterior);
    const fog = clamp01(env.fogDensity);
    const rain = clamp01(env.rainIntensity);
    const amount = interior ? 0.06 + fog * 0.2 : 0.08 + fog * 0.4 + rain * 0.12;
    const desat = interior ? 0.06 : 0.08 + fog * 0.22 + rain * 0.12;
    const nativeKey = (this.currentMeta && this.currentMeta.defaultTime) || 'dawn';
    const np = TIME_PRESETS[nativeKey] || TIME_PRESETS.dawn;
    const cur = this._aerialCur || (this._aerialCur = new THREE.Color());
    const nat = this._aerialNat || (this._aerialNat = new THREE.Color());
    const timeMult = (out, d, n) => out.copy(BACKDROP_TIME_DAWN).lerp(BACKDROP_TIME_DUSK, clamp01(d)).lerp(BACKDROP_TIME_NIGHT, clamp01(n));
    timeMult(cur, env.duskFactor, env.nightFactor);
    timeMult(nat, np.duskFactor, np.nightFactor);
    const grade = this._aerialGrade || (this._aerialGrade = new THREE.Color());
    grade.setRGB(
      THREE.MathUtils.clamp(cur.r / Math.max(nat.r, 1e-3), 0.2, 1.15),
      THREE.MathUtils.clamp(cur.g / Math.max(nat.g, 1e-3), 0.2, 1.15),
      THREE.MathUtils.clamp(cur.b / Math.max(nat.b, 1e-3), 0.2, 1.15)
    );
    H.setBackdropAerial({ amount, desat, grade });
  }

  /** Re-scan point / spot lights (layers and scene scripts may add or toggle them). */
  _collectActorLights() {
    const lights = [];
    let hemi = null;
    let amb = null;
    if (this.scene) {
      this.scene.traverse((o) => {
        if (!o || !o.isLight) return;
        if (o.isPointLight || o.isSpotLight) lights.push(o);
        else if (o.isHemisphereLight && !hemi) hemi = o;
        else if (o.isAmbientLight && !amb) amb = o;
      });
    }
    this._actorLights = lights;
    this._actorHemi = hemi;
    this._actorAmb = amb;
    this._actorLightsAt = this.elapsed;
  }

  _isRenderVisible(obj) {
    for (let o = obj; o; o = o.parent) {
      if (!o.visible) return false;
    }
    return true;
  }

  /**
   * Sprite actors are unlit billboards: estimate the irradiance at each actor's chest from the key,
   * nearby practical lights and sky/IBL fill, turn it into a tint, and pick the strongest side/back
   * light as a coloured pixel rim (screen-space direction toward that light).
   */
  // Weak GPUs (e.g. an iGPU at 1080p): MSAA x4 on the HalfFloat scene target costs ~10-15 ms/frame.
  // Once per session, 3 s after a scene is ready, time 2 s of frames; above ~36 ms/frame (< 28 fps)
  // drop both composer targets to non-MSAA (the depth texture for DOF is kept).
  _probeMsaaBudget(ts) {
    const c = this.composer;
    const rt1 = c && c.renderTarget1;
    if (!rt1 || this.isSoftware || !(rt1.samples > 0)) { this._msaaProbeDone = true; return; }
    const p = this._msaaProbe || (this._msaaProbe = { t0: 0, w0: 0, n: 0 });
    if (this.loadingScene || this._loadingLayers || this.currentSceneId == null) { p.t0 = 0; p.w0 = 0; p.n = 0; return; }
    if (!p.t0) { p.t0 = ts; return; }
    if (ts - p.t0 < 3000) return;
    if (!p.w0) { p.w0 = ts; p.n = 0; return; }
    p.n += 1;
    const win = ts - p.w0;
    if (win < 2000) return;
    this._msaaProbeDone = true;
    const avg = win / Math.max(1, p.n);
    if (avg > 36) {
      for (const rt of [c.renderTarget1, c.renderTarget2]) {
        if (!rt) continue;
        rt.samples = 0;
        rt.dispose();
      }
      console.info(`[world3d] MSAA off for this GPU (${avg.toFixed(1)} ms/frame with MSAA x4)`);
    }
  }

  _updateActorLighting(dt, env) {
    if (!this.camera || !this.player || typeof this.player.setLightRig !== 'function') return;
    if (!this._actorLights || (this.elapsed - (this._actorLightsAt || 0)) > 2.0) {
      this._collectActorLights();
    }
    if (!this._rigTmp) {
      this._rigTmp = {
        p: new THREE.Vector3(),
        toCam: new THREE.Vector3(),
        toL: new THREE.Vector3(),
        lp: new THREE.Vector3(),
        tp: new THREE.Vector3(),
        right: new THREE.Vector3(),
        up: new THREE.Vector3(),
        rig: { tint: new THREE.Color(), rimColor: new THREE.Color(), rimStrength: 0, rimDirX: 0, rimDirY: 1 },
        rimSrc: new THREE.Color(),
      };
    }
    const T = this._rigTmp;
    const cam = this.camera;
    cam.updateMatrixWorld();
    T.right.setFromMatrixColumn(cam.matrixWorld, 0).normalize();
    T.up.setFromMatrixColumn(cam.matrixWorld, 1).normalize();
    const E_REF = 3.0;
    const flash = THREE.MathUtils.clamp((env && env.lightningFlash) || 0, 0, 1);
    const envFill = ((env && env.envIntensity) || 0) * (ACTOR_ENV_RADIANCE[(env && env.envKey) || 'dawn'] ?? 0.4);

    const evalActor = (actor) => {
      if (!actor || !actor.group || typeof actor.setLightRig !== 'function') return;
      const p = T.p.copy(actor.group.position);
      p.y += 1.3;
      T.toCam.copy(cam.position).sub(p).normalize();
      let er = 0;
      let eg = 0;
      let eb = 0;
      let bestW = 0;
      let bestDx = 0;
      let bestDy = 1;
      const consider = (color, lum, dir) => {
        if (!(lum > 1e-4)) return;
        const fd = dir.dot(T.toCam);
        const facing = 0.55 + 0.45 * fd;
        er += color.r * lum * facing;
        eg += color.g * lum * facing;
        eb += color.b * lum * facing;
        const back = Math.max(0, -fd);
        const side = 1 - Math.abs(fd);
        const w = lum * Math.max(back, side * 0.7) * (0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b);
        if (w > bestW) {
          bestW = w;
          T.rimSrc.copy(color);
          bestDx = dir.dot(T.right);
          bestDy = dir.dot(T.up);
        }
      };

      const kl = this.keyLight;
      if (kl && kl.intensity > 0 && this._isRenderVisible(kl)) {
        kl.getWorldPosition(T.lp);
        if (kl.target) kl.target.getWorldPosition(T.tp); else T.tp.set(0, 0, 0);
        T.toL.copy(T.lp).sub(T.tp);
        if (T.toL.lengthSq() > 1e-8) {
          T.toL.normalize();
          consider(kl.color, kl.intensity, T.toL);
        }
      }
      for (const L of this._actorLights) {
        if (!L || !(L.intensity > 0) || !this._isRenderVisible(L)) continue;
        L.getWorldPosition(T.lp);
        T.toL.copy(T.lp).sub(p);
        const d = T.toL.length();
        if (d < 1e-4) continue;
        if (L.distance > 0 && d >= L.distance) continue;
        T.toL.multiplyScalar(1 / d);
        let falloff = 1 / Math.max(Math.pow(d, L.decay ?? 2), 0.01);
        if (L.distance > 0) {
          const r = d / L.distance;
          const q = Math.max(0, 1 - r * r * r * r);
          falloff *= q * q;
        }
        if (L.isSpotLight && L.target) {
          L.target.getWorldPosition(T.tp);
          T.tp.sub(T.lp).normalize();
          const cosA = -T.toL.dot(T.tp);
          const coneCos = Math.cos(L.angle);
          const penCos = Math.cos(L.angle * (1 - (L.penumbra || 0)));
          falloff *= THREE.MathUtils.smoothstep(cosA, coneCos, Math.max(penCos, coneCos + 1e-4));
        }
        consider(L.color, L.intensity * falloff, T.toL);
      }
      const hemi = this._actorHemi;
      if (hemi && hemi.intensity > 0 && hemi.visible) {
        er += (hemi.color.r + hemi.groundColor.r) * 0.5 * hemi.intensity;
        eg += (hemi.color.g + hemi.groundColor.g) * 0.5 * hemi.intensity;
        eb += (hemi.color.b + hemi.groundColor.b) * 0.5 * hemi.intensity;
      }
      const amb = this._actorAmb;
      if (amb && amb.intensity > 0 && amb.visible) {
        er += amb.color.r * amb.intensity;
        eg += amb.color.g * amb.intensity;
        eb += amb.color.b * amb.intensity;
      }
      er += envFill * 0.92;
      eg += envFill;
      eb += envFill * 1.08;

      const rig = T.rig;
      rig.tint.setRGB(er / E_REF, eg / E_REF, eb / E_REF);
      const lum = 0.2126 * rig.tint.r + 0.7152 * rig.tint.g + 0.0722 * rig.tint.b;
      const targetLum = THREE.MathUtils.clamp(lum, 0.55, 1.08);
      if (lum > 1e-5) rig.tint.multiplyScalar(targetLum / lum); else rig.tint.setRGB(targetLum, targetLum, targetLum);
      // Keep the sprite's identity colours (lavender hair, blue dress) readable: at most 42% of the light's chroma
      const g = targetLum;
      rig.tint.setRGB(g + (rig.tint.r - g) * 0.42, g + (rig.tint.g - g) * 0.42, g + (rig.tint.b - g) * 0.42);
      if (flash > 0.05) rig.tint.lerp(ACTOR_FLASH_WHITE, flash * 0.8);

      const maxC = Math.max(T.rimSrc.r, T.rimSrc.g, T.rimSrc.b, 1e-4);
      rig.rimColor.copy(T.rimSrc).multiplyScalar(1 / maxC);
      rig.rimStrength = THREE.MathUtils.clamp((bestW / E_REF) * 1.2, 0, 0.7);
      const dl = Math.hypot(bestDx, bestDy);
      if (dl > 0.12) {
        rig.rimDirX = bestDx / dl;
        rig.rimDirY = bestDy / dl;
      } else {
        rig.rimDirX = 0;
        rig.rimDirY = 1;
      }
      actor.setLightRig(rig, dt);
    };

    evalActor(this.player);
    for (const n of this.npcActors) evalActor(n && n.actor);
  }

  getPendingTextureCount() {
    return this.worldTex?.getPendingLoadCount?.() || 0;
  }

  getPendingModelCount() {
    return worldModels.getPendingModelCount();
  }

  async waitForAssetsReady(timeoutMs = 8000) {
    try {
      const [texRes, modelRes] = await Promise.all([
        this.worldTex?.whenAllLoaded
          ? this.worldTex.whenAllLoaded(timeoutMs)
          : Promise.resolve({ pending: 0, timedOut: false }),
        worldModels.whenAllModelsLoaded(timeoutMs),
      ]);
      const pendingTextures = typeof texRes === 'object' && texRes !== null
        ? (texRes.pending ?? this.getPendingTextureCount())
        : this.getPendingTextureCount();
      const pendingModels = typeof modelRes === 'object' && modelRes !== null
        ? (modelRes.pending ?? worldModels.getPendingModelCount())
        : worldModels.getPendingModelCount();
      const timedOut = Boolean((texRes && texRes.timedOut) || (modelRes && modelRes.timedOut));
      return {
        pending: pendingTextures + pendingModels,
        pendingTextures,
        pendingModels,
        timedOut,
      };
    } finally {
      this._requestImmediateRender();
    }
  }

  dispose() {
    this.loadSeq++;
    if (this.rafId) {
      try { cancelAnimationFrame(this.rafId); } catch (_) {}
      this.rafId = null;
    }
    clearTimeout(this._toastTimer);
    clearTimeout(this._bannerTimer);
    this._toastTimer = null;
    this._bannerTimer = null;

    this._unbindEvents();
    this._endCanvasDrag();
    for (const key in this.keys) this.keys[key] = false;

    if (this.bgm) {
      try { this.bgm.dispose(); } catch (_) {}
    }
    if (this.audio && typeof this.audio.dispose === 'function') {
      try { this.audio.dispose(); } catch (_) {}
    }

    this._disposeCurrentCinema();
    this._disposeCurrentLayers();
    if (this.currentBuild) {
      if (this.scene && this.currentBuild.group) this.scene.remove(this.currentBuild.group);
      if (typeof this.currentBuild.dispose === 'function') {
        try { this.currentBuild.dispose(); } catch (_) {}
      }
      this.currentBuild = null;
    }
    for (const npc of this.npcActors) {
      if (this.scene && npc.actor && npc.actor.group) this.scene.remove(npc.actor.group);
      if (npc.actor && typeof npc.actor.dispose === 'function') {
        try { npc.actor.dispose(); } catch (_) {}
      }
    }
    this.npcActors = [];

    if (this.player) {
      if (this.scene && this.player.group) this.scene.remove(this.player.group);
      if (typeof this.player.dispose === 'function') {
        try { this.player.dispose(); } catch (_) {}
      }
      this.player = null;
    }
    if (this.atmosphere && typeof this.atmosphere.dispose === 'function') {
      try { this.atmosphere.dispose(); } catch (_) {}
    }
    this.atmosphere = null;

    if (this.composer && typeof this.composer.dispose === 'function') {
      try { this.composer.dispose(); } catch (_) {}
    }
    this.composer = null;
    this.bloomPass = null;
    this.tiltShiftPass = null;

    if (this.worldTex && typeof this.worldTex.dispose === 'function') {
      try { this.worldTex.dispose(); } catch (_) {}
    }
    if (this.texLib && typeof this.texLib.dispose === 'function') {
      try { this.texLib.dispose(); } catch (_) {}
    }
    this.worldTex = null;
    this.texLib = null;

    if (this.renderer) {
      try { this.renderer.dispose(); } catch (_) {}
    }
    if (this.canvas && this.canvas.parentNode) {
      try { this.canvas.parentNode.removeChild(this.canvas); } catch (_) {}
    }
    if (this.hudEl && this.hudEl.parentNode) {
      try { this.hudEl.parentNode.removeChild(this.hudEl); } catch (_) {}
    }

    this.renderer = null;
    this.canvas = null;
    this.hudEl = null;
    this.scene = null;
    this.camera = null;
    this.keyLight = null;
    this.currentSceneId = null;
    this.currentMeta = null;
    this.activePrompt = null;
    this.mounted = false;
    this.visible = false;
    this.loadingScene = false;
    this._loadingLayers = false;
    this.transitioning = false;
  }

  getState() {
    return {
      mounted: this.mounted,
      mode: this.mode,
      sceneId: this.currentSceneId,
      sceneCount: WORLD_SCENE_LIST.length,
      time: this.atmosphere?.state.timeKey,
      weather: this.atmosphere?.state.weatherKey,
      portals: (this.currentBuild?.portals || []).map((p) => p.to),
      interactables: (this.currentBuild?.interactables || []).map((i) => i.id),
      graphValid: validateWorldGraph().ok,
      isSoftware: this.isSoftware,
      inspectCamera: this.inspectPreset,
      cameraMode: this.camCtrl ? this.camCtrl.mode : 'follow',
      cameraZoom: this.camCtrl ? Number(this.camCtrl.zoom.toFixed(3)) : 1.0,
      tiltShift: this.tiltShiftStrength,
      layers: this.activeLayers.slice(),
      shadowMapSize: this.keyLight ? this.keyLight.shadow.mapSize.x : 0,
      wetGroundOverlay: this._hasWetGroundOverlay,
      puddleLevel: Number((this._activePuddleLevel || 0).toFixed(3)),
      puddleOverride: this.puddleOverride,
      volumetricShaftCount: this.cinemaShaftUpdaters.length,
      pendingTextures: this.getPendingTextureCount(),
      pendingModels: worldModels.getPendingModelCount(),
      bgm: this.bgm ? this.bgm.getState() : null,
    };
  }
}

const instance = new WorldStage3DController();
instance.ENHANCED_LAYER_SCENES = ENHANCED_LAYER_SCENES;
instance.LAYER_MANIFEST = LAYER_MANIFEST;
instance.INSPECT_CAMERA_PRESETS = INSPECT_CAMERA_PRESETS;
instance.WORLD_BGM_TRACKS = WORLD_BGM_TRACKS;
instance.WORLD_BGM_GROUPS = WORLD_BGM_GROUPS;
instance.resolveWorldBgmTrack = resolveWorldBgmTrack;
instance.buildWorldBgmUrl = buildWorldBgmUrl;
if (typeof window !== 'undefined') {
  window.WorldStage3D = instance;
}
export default instance;
export {
  WORLD_REGIONS,
  WORLD_SCENES,
  WORLD_SCENE_LIST,
  LAYER_MANIFEST,
  resolveWorldSceneId,
  validateWorldGraph,
};
