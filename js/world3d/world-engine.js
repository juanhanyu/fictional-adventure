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
import { ShaderPass } from '../vendor/three/ShaderPass.js';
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
 * Lightweight HD-2D Tilt-Shift Circular Bokeh + Subtle Split-Toning + Soft Luminous Vignette Shader.
 * Runs in linear HDR space right after UnrealBloomPass and before OutputPass:
 * - Middle walking promenade (screenY 0.16–0.88) stays strictly 100% razor-sharp (0 extra taps)
 * - Upper (far) and lower (near) viewport edges receive creamy 13-tap circular bokeh
 * - Subtle cool-shadow / warm-highlight split-toning enhances filmic depth without oversaturation
 * - Skipped automatically under SwiftShader software rendering to keep FPS smooth
 */
function createWorldTiltShiftShader(width, height) {
  return {
    name: 'WorldHD2DTiltShiftShader',
    uniforms: {
      tDiffuse: { value: null },
      uResolution: { value: new THREE.Vector2(Math.max(1, width), Math.max(1, height)) },
      uStrength: { value: 1.0 },
      uFocusCenter: { value: 0.52 },
      uFocusBandHalf: { value: 0.36 },
      uBlurRadiusPx: { value: 2.3 },
      uSplitToneStrength: { value: 0.56 },
      uShadowTint: { value: new THREE.Color(0.955, 0.982, 1.045) },
      uHighlightTint: { value: new THREE.Color(1.036, 1.012, 0.965) },
      uVignetteStrength: { value: 0.22 },
      uVignetteColor: { value: new THREE.Color(0.76, 0.84, 0.96) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform vec2 uResolution;
      uniform float uStrength;
      uniform float uFocusCenter;
      uniform float uFocusBandHalf;
      uniform float uBlurRadiusPx;
      uniform float uSplitToneStrength;
      uniform vec3 uShadowTint;
      uniform vec3 uHighlightTint;
      uniform float uVignetteStrength;
      uniform vec3 uVignetteColor;
      varying vec2 vUv;

      float getLuma(vec3 c) {
        return dot(c, vec3(0.2126, 0.7152, 0.0722));
      }

      void accumBokehTap(
        vec2 baseUv,
        vec2 offsetUv,
        float baseWeight,
        float coc,
        inout vec3 sumColor,
        inout float sumWeight
      ) {
        vec2 sampleUv = clamp(baseUv + offsetUv, vec2(0.001), vec2(0.999));
        vec3 s = texture2D(tDiffuse, sampleUv).rgb;
        float lum = getLuma(s);
        float bokehGain = 1.0 + smoothstep(0.88, 2.40, lum) * 0.42 * coc;
        float w = baseWeight * bokehGain;
        sumColor += s * w;
        sumWeight += w;
      }

      void main() {
        // screenY: 0.0 = top far sky/spires, 0.16–0.88 = 100% razor-sharp protagonist promenade, 1.0 = bottom foreground
        float screenY = 1.0 - vUv.y;

        float topStart = clamp(uFocusCenter - uFocusBandHalf, 0.04, 0.94);
        float topFull  = max(0.0, topStart - 0.18);
        float botStart = clamp(uFocusCenter + uFocusBandHalf, 0.06, 0.96);
        float botFull  = min(1.0, botStart + 0.16);

        // Strict edge0 < edge1 guards for cross-driver WebGL stability
        float farCoc  = (1.0 - smoothstep(min(topFull, topStart - 0.001), topStart, screenY)) * 0.70;
        float nearCoc = smoothstep(botStart, max(botStart + 0.001, botFull), screenY) * 0.45;
        float coc = max(farCoc, nearCoc) * clamp(uStrength, 0.0, 2.0);

        // Mild optical corner falloff strictly outside the sharp band (coc == 0 inside 0.16–0.88)
        float dx = vUv.x - 0.5;
        coc = clamp(coc * (1.0 + 0.16 * dx * dx), 0.0, 1.5);

        vec4 centerTexel = texture2D(tDiffuse, vUv);
        vec3 col = centerTexel.rgb;

        if (coc > 0.002 && uBlurRadiusPx > 0.05) {
          float invAspect = uResolution.y / max(uResolution.x, 1.0);
          float radiusV = (coc * uBlurRadiusPx) / 1080.0;
          vec2 scaleUv = vec2(radiusV * invAspect, radiusV);

          vec3 sumColor = col * 1.00;
          float sumWeight = 1.00;

          // Inner ring (4 taps @ 22.5 deg, radius ~0.48)
          accumBokehTap(vUv, vec2( 0.4435,  0.1837) * scaleUv, 0.92, coc, sumColor, sumWeight);
          accumBokehTap(vUv, vec2(-0.1837,  0.4435) * scaleUv, 0.92, coc, sumColor, sumWeight);
          accumBokehTap(vUv, vec2(-0.4435, -0.1837) * scaleUv, 0.92, coc, sumColor, sumWeight);
          accumBokehTap(vUv, vec2( 0.1837, -0.4435) * scaleUv, 0.92, coc, sumColor, sumWeight);

          // Outer ring (8 circular aperture taps, radius 1.0)
          accumBokehTap(vUv, vec2( 1.0000,  0.0000) * scaleUv, 0.84, coc, sumColor, sumWeight);
          accumBokehTap(vUv, vec2( 0.7071,  0.7071) * scaleUv, 0.84, coc, sumColor, sumWeight);
          accumBokehTap(vUv, vec2( 0.0000,  1.0000) * scaleUv, 0.84, coc, sumColor, sumWeight);
          accumBokehTap(vUv, vec2(-0.7071,  0.7071) * scaleUv, 0.84, coc, sumColor, sumWeight);
          accumBokehTap(vUv, vec2(-1.0000,  0.0000) * scaleUv, 0.84, coc, sumColor, sumWeight);
          accumBokehTap(vUv, vec2(-0.7071, -0.7071) * scaleUv, 0.84, coc, sumColor, sumWeight);
          accumBokehTap(vUv, vec2( 0.0000, -1.0000) * scaleUv, 0.84, coc, sumColor, sumWeight);
          accumBokehTap(vUv, vec2( 0.7071, -0.7071) * scaleUv, 0.84, coc, sumColor, sumWeight);

          col = sumColor / max(sumWeight, 1e-4);
        }

        col = max(col, vec3(0.0));

        // Subtle cinematic split-toning (cool ice-blue shadows / warm champagne highlights, restrained & natural)
        float luma = getLuma(col);
        float shadowMask = 1.0 - smoothstep(0.03, 0.34, luma);
        float highMask = smoothstep(0.38, 1.25, luma);
        float splitAmt = clamp(uSplitToneStrength, 0.0, 1.0);
        vec3 splitMul = mix(vec3(1.0), uShadowTint, shadowMask * splitAmt)
                      * mix(vec3(1.0), uHighlightTint, highMask * splitAmt);
        col *= splitMul;

        // Soft luminous vignette (preserves snow-porcelain clarity without muddy black corners)
        vec2 vp = (vUv - 0.5) * vec2(1.04, 1.0);
        float distSq = dot(vp, vp);
        float vigAmt = uVignetteStrength * (0.40 + 0.60 * clamp(uStrength, 0.0, 1.2));
        float vig = smoothstep(0.24, 0.80, distSq) * vigAmt;
        col *= mix(vec3(1.0), uVignetteColor, vig);

        gl_FragColor = vec4(col, centerTexel.a);
      }
    `,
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
    this.playerPos = new THREE.Vector3(0, 0, 0.6);
    this.walkBounds = { minX: -16, maxX: 16, minZ: -2.4, maxZ: 2.8 };
    this.camCfg = { height: 4.9, dist: 14.4, fov: 36, lookY: 2.1, minX: -12, maxX: 12 };
    this.inspectPreset = 'hero';
    this.camX = 0;
    this.stepTimer = 0;

    this.activePrompt = null; // { type: 'portal'|'interactable'|'npc', item }
    this.hudEl = null;
    this.uiHidden = false;
    this.musicEnabled = true;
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
      const composer = new EffectComposer(this.renderer);
      composer.addPass(new RenderPass(this.scene, this.camera));

      const bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.30, 0.48, 1.04);
      composer.addPass(bloomPass);

      const tiltShiftPass = new ShaderPass(createWorldTiltShiftShader(w, h));
      tiltShiftPass.uniforms.uStrength.value = this.tiltShiftStrength;
      composer.addPass(tiltShiftPass);

      composer.addPass(new OutputPass());

      this.composer = composer;
      this.bloomPass = bloomPass;
      this.tiltShiftPass = tiltShiftPass;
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
    if (!this.tiltShiftPass || !this.tiltShiftPass.uniforms) return;
    const u = this.tiltShiftPass.uniforms;
    switch (this.inspectPreset) {
      case 'near':
        u.uFocusCenter.value = 0.54;
        u.uFocusBandHalf.value = 0.36;
        break;
      case 'props':
        u.uFocusCenter.value = 0.50;
        u.uFocusBandHalf.value = 0.40;
        break;
      case 'far':
        u.uFocusCenter.value = 0.44;
        u.uFocusBandHalf.value = 0.34;
        break;
      case 'hero':
      default:
        u.uFocusCenter.value = 0.52;
        u.uFocusBandHalf.value = 0.36;
        break;
    }
  }

  setInspectCamera(preset = 'hero') {
    const norm = String(preset || 'hero').toLowerCase().trim();
    const valid = INSPECT_CAMERA_PRESETS.includes(norm) ? norm : 'hero';
    this.inspectPreset = valid;
    this._syncTiltShiftPreset();
    if (this.camera) {
      this._applyCameraPose(0, true);
    }
    this._requestImmediateRender();
    return this.inspectPreset;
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

      <!-- Top-Right Atmosphere & Weather Director Bar (Matching Reference Video!) -->
      <div class="w3d-controls">
        <div class="w3d-ctrl-row">
          <button type="button" class="w3d-btn" data-w3d-time="dawn">1 清晨</button>
          <button type="button" class="w3d-btn" data-w3d-time="dusk">2 黄昏</button>
          <button type="button" class="w3d-btn" data-w3d-time="night">3 夜晚</button>
          <span class="w3d-sep"></span>
          <button type="button" class="w3d-btn" data-w3d-act="moon">月相: 满月</button>
          <button type="button" class="w3d-btn" data-w3d-act="autocycle">自动昼夜: 关</button>
          <button type="button" class="w3d-btn" data-w3d-act="music">音乐: 开</button>
          <button type="button" class="w3d-btn" data-w3d-act="outfit">服饰: 银发</button>
          <button type="button" class="w3d-btn" data-w3d-act="hideui">隐藏 UI</button>
          <button type="button" class="w3d-btn w3d-btn-exit" data-w3d-act="exit">返回游戏</button>
        </div>
        <div class="w3d-ctrl-row w3d-weather-row">
          <span class="w3d-tag">✦ 天气 (F1-F5)</span>
          <button type="button" class="w3d-btn" data-w3d-weather="clear">晴朗</button>
          <button type="button" class="w3d-btn" data-w3d-weather="drizzle">细雨</button>
          <button type="button" class="w3d-btn" data-w3d-weather="fog">大雾</button>
          <button type="button" class="w3d-btn" data-w3d-weather="rain_leaves">细雨+落叶</button>
          <button type="button" class="w3d-btn" data-w3d-weather="storm">暴风雨+落叶</button>
        </div>
      </div>

      <!-- Center Banner on Scene Transition -->
      <div class="w3d-banner hidden" data-w3d="banner"></div>

      <!-- Floating Toast Whisper for Micro-Interactions -->
      <div class="w3d-toast hidden" data-w3d="toast"></div>

      <!-- Diegetic [E] Interaction / Portal Prompt Pill -->
      <button type="button" class="w3d-prompt hidden" data-w3d="prompt"></button>

      <!-- Bottom Scenic Navigation Bar (Region Tabs + Quick-Travel to all 45 scenes) -->
      <div class="w3d-bottom-dock">
        <div class="w3d-hint-strip">
          <span>WASD / 方向键 移动</span>
          <span>Shift 奔跑</span>
          <span>E 交互 / 切换场景</span>
          <span>1-3 昼夜</span>
          <span>F1-F5 天气</span>
          <span>H 隐藏UI</span>
        </div>
        <div class="w3d-nav-shell">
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

    // Render region tabs
    const regBox = hud.querySelector('[data-w3d="regions"]');
    WORLD_REGIONS.forEach((r) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'w3d-region-btn';
      b.dataset.region = r.id;
      b.textContent = r.name;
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
    hud.querySelector('[data-w3d-act="music"]').addEventListener('click', () => {
      this.musicEnabled = !this.musicEnabled;
      this.audio.setMuted(!this.musicEnabled);
      if (typeof window.bgmSetMuted === 'function') {
        try { window.bgmSetMuted(!this.musicEnabled); } catch (_) {}
      }
      this._syncControlStates();
    });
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

    this._renderScenePills();
    this._syncControlStates();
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
    const list = WORLD_SCENE_LIST.filter((s) => s.region === this.activeRegionTab);
    let currentBtn = null;
    list.forEach((sc) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'w3d-scene-pill' + (sc.id === this.currentSceneId ? ' is-current' : '');
      b.dataset.sceneId = sc.id;
      const shortName = sc.name.includes('·') ? sc.name.split('·')[1].trim() : sc.name;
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
    this.hudEl.querySelector('[data-w3d-act="music"]').textContent = `音乐: ${this.musicEnabled ? '开' : '关'}`;
  }

  setUIHidden(hidden) {
    this.uiHidden = !!hidden;
    if (!this.hudEl) return;
    this.hudEl.classList.toggle('w3d-ui-hidden', this.uiHidden);
    this.hudEl.querySelector('[data-w3d-act="showui"]').classList.toggle('hidden', !this.uiHidden);
  }

  setMode(mode) {
    this.mode = mode === 'explorer' ? 'explorer' : 'backdrop';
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

  _bindEvents() {
    window.addEventListener('resize', () => this._handleResize());
    window.addEventListener('keydown', (e) => {
      if (!this.visible || this.mode !== 'explorer') return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const k = e.key.toLowerCase();
      this.keys[k] = true;

      if (k === 'e' || k === 'enter') {
        if (this.activePrompt) {
          e.preventDefault();
          this.triggerActivePrompt();
        }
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
    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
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
        }
      } catch (err) {
        console.warn(`[WorldStage3D] Auto interior volumetric shafts failed on "${sceneId}":`, err);
      }
    }

    for (const fn of shaftUpdaterSet) {
      this.cinemaShaftUpdaters.push(fn);
    }

    if (cinemaGroup.children.length > 0) {
      built.group.add(cinemaGroup);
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

      // Play matching game BGM in Explorer mode
      if (this.mode === 'explorer' && this.musicEnabled && meta.bgm && typeof window.bgmPlayType === 'function') {
        try { window.bgmPlayType(meta.bgm); } catch (_) {}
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

  _applyCameraPose(dt, snap = false) {
    if (!this.camera) return;
    const cfg = this.camCfg;
    const preset = this.inspectPreset || 'hero';

    let targetFov = cfg.fov;
    let posX = 0;
    let posY = cfg.height;
    let posZ = cfg.dist;
    let lookX = 0;
    let lookY = cfg.lookY;
    let lookZ = 0;

    if (this.mode === 'explorer') {
      const targetCamX = THREE.MathUtils.clamp(this.playerPos.x, cfg.minX, cfg.maxX);
      if (snap) {
        this.camX = targetCamX;
      } else {
        this.camX += (targetCamX - this.camX) * (1 - Math.exp(-dt * 5.2));
      }
    } else if (preset === 'hero') {
      const swayX = Math.sin(this.elapsed * 0.22) * 1.4;
      this.camX = THREE.MathUtils.clamp(swayX, cfg.minX, cfg.maxX);
    } else {
      this.camX = THREE.MathUtils.clamp(0, cfg.minX, cfg.maxX);
    }

    const zBias = this.mode === 'explorer' ? this.playerPos.z : 0;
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
    } else {
      // Standard hero HD-2D framing
      const swayY = this.mode === 'explorer' ? 0 : Math.cos(this.elapsed * 0.18) * 0.14;
      posX = this.camX;
      posY = cfg.height + swayY;
      posZ = cfg.dist + zBias * 0.25;
      lookX = this.mode === 'explorer' ? this.camX : this.camX * 0.65;
      lookY = cfg.lookY;
      lookZ = 0;
      targetFov = cfg.fov;
    }

    if (Math.abs(this.camera.fov - targetFov) > 1e-3) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }
    this.camera.position.set(posX, posY, posZ);
    this.camera.lookAt(lookX, lookY, lookZ);
  }

  _updateShadowFollow(dt, snap = false) {
    if (!this.keyLight || !this.atmosphere) return;
    const anchorX = this.mode === 'explorer' ? this.playerPos.x : this.camX;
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
    let dx = 0, dz = 0;
    if (this.keys['a'] || this.keys['arrowleft']) dx -= 1;
    if (this.keys['d'] || this.keys['arrowright']) dx += 1;
    if (this.keys['w'] || this.keys['arrowup']) dz -= 1;
    if (this.keys['s'] || this.keys['arrowdown']) dz += 1;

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
      }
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

    const env = this.atmosphere.update(dt, this.elapsed, this.camX);
    env.playerX = this.playerPos.x;
    env.playerZ = this.playerPos.z;

    this._updatePlayerAndProximity(dt, env);
    this._applyCameraPose(dt, false);
    this._updateShadowFollow(dt, false);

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

    this._renderFrame(env);
    if (this.isSoftware) {
      this.lastRenderEndMs = performance.now();
    }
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
      tiltShift: this.tiltShiftStrength,
      layers: this.activeLayers.slice(),
      shadowMapSize: this.keyLight ? this.keyLight.shadow.mapSize.x : 0,
      wetGroundOverlay: this._hasWetGroundOverlay,
      volumetricShaftCount: this.cinemaShaftUpdaters.length,
      pendingTextures: this.getPendingTextureCount(),
      pendingModels: worldModels.getPendingModelCount(),
    };
  }
}

const instance = new WorldStage3DController();
instance.ENHANCED_LAYER_SCENES = ENHANCED_LAYER_SCENES;
instance.LAYER_MANIFEST = LAYER_MANIFEST;
instance.INSPECT_CAMERA_PRESETS = INSPECT_CAMERA_PRESETS;
if (typeof window !== 'undefined') {
  window.WorldStage3D = instance;
}
export default instance;
export { WORLD_REGIONS, WORLD_SCENES, WORLD_SCENE_LIST, LAYER_MANIFEST, resolveWorldSceneId, validateWorldGraph };
