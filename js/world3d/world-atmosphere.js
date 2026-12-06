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
    envInt: 0.78,
    interiorEnvInt: 0.66,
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
    envInt: 0.82,
    interiorEnvInt: 0.68,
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
    envInt: 0.78,
    interiorEnvInt: 0.68,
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
    envInt: 0.78,
    interiorEnvInt: 0.68,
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
    envInt: 0.52,
    interiorEnvInt: 0.64,
  },
});

export const PMREM_PROFILES = Object.freeze({
  dawn: Object.freeze({
    label: '晨曦金粉',
    top: 0x163c8c,
    mid: 0x7ab4eb,
    hor: 0xfce4d6,
    gndBounce: 0x6e6a82,
    gnd: 0x2a2d42,
    gain: 1.00,
    sigma: 0.015,
    vaultContrast: Object.freeze({ zenithDarken: 0.34, horizonCrisp: 0.24, ribDepth: 0.14, coolTint: 0x102248 }),
    orbs: Object.freeze([
      { pos: [-18, 14, 14], radius: 3.1, color: 0xffe8c2, intensity: 4.4 },
      { pos: [-17, 13, 13], radius: 7.4, color: 0xffd7c2, intensity: 1.15 },
      { pos: [20, 12, -10], radius: 6.2, color: 0x7cb0f2, intensity: 1.25 },
      { pos: [-10, 2.5, -20], radius: 5.0, color: 0xffcbb0, intensity: 1.05 },
      { pos: [0, -18, 4], radius: 10.5, color: 0x6e6478, intensity: 0.28 },
    ]),
    strips: Object.freeze([
      // Crisp morning sunrise golden specular blade
      { pos: [-22, 12, 16], size: [3.4, 16.5], color: 0xffe6b2, intensity: 7.4, mullions: 0 },
      // Tall cool sapphire-violet high-window light strips for cold-warm metallic contrast
      { pos: [22, 14, 10], size: [3.0, 15.0], color: 0x8cc6ff, intensity: 5.8, mullions: 2 },
      { pos: [16, 16, -18], size: [3.2, 15.5], color: 0x9fa8ff, intensity: 5.0, mullions: 2 },
      // Delicate warm-gold horizon rim strip
      { pos: [-12, 3.8, 24], size: [12.0, 1.5], color: 0xffd28c, intensity: 4.8, mullions: 0 },
      // Overhead skylight strip
      { pos: [0, 25, 4], size: [10.0, 2.8], color: 0xd8ecff, intensity: 4.2, mullions: 0 },
    ]),
    darkBaffles: Object.freeze([
      // Deep cool sapphire-slate negative-fill flags giving metals crisp dark reflection creases
      { pos: [0, 22, -16], size: [26.0, 14.0], color: 0x0b1630 },
      { pos: [-24, 6, -12], size: [18.0, 16.0], color: 0x111d38 },
      { pos: [18, -8, 18], size: [22.0, 14.0], color: 0x121b30 },
    ]),
  }),
  day: Object.freeze({
    label: '雪瓷晴蓝',
    top: 0x0d3699,
    mid: 0x69b4f4,
    hor: 0xeef6ff,
    gndBounce: 0x6a7c98,
    gnd: 0x26324a,
    gain: 1.02,
    sigma: 0.014,
    vaultContrast: Object.freeze({ zenithDarken: 0.36, horizonCrisp: 0.26, ribDepth: 0.16, coolTint: 0x0a1e46 }),
    orbs: Object.freeze([
      { pos: [-12, 22, 14], radius: 2.8, color: 0xfff8e2, intensity: 5.2 },
      { pos: [-11, 20, 13], radius: 7.0, color: 0xffecc8, intensity: 1.15 },
      { pos: [18, 14, -12], radius: 6.5, color: 0x78b2f8, intensity: 1.35 },
      { pos: [6, 7, 20], radius: 5.8, color: 0xdcecff, intensity: 0.90 },
      { pos: [0, -18, 2], radius: 10.5, color: 0x6c7a90, intensity: 0.28 },
    ]),
    strips: Object.freeze([
      // Razor-sharp solar key light-bar
      { pos: [-15, 21, 16], size: [3.2, 16.0], color: 0xfff6dc, intensity: 8.6, mullions: 0 },
      // Tall cool sapphire & lavender-violet architectural clerestory strips
      { pos: [23, 13, 8], size: [3.2, 17.0], color: 0x7cc8ff, intensity: 6.2, mullions: 3 },
      { pos: [-23, 11, -10], size: [3.0, 16.0], color: 0xa49eff, intensity: 5.2, mullions: 3 },
      // Warm champagne specular accent bar
      { pos: [12, 5.0, 22], size: [11.0, 1.4], color: 0xffdf9e, intensity: 4.8, mullions: 0 },
      // Crisp zenith ice-porcelain rim strip
      { pos: [2, 26, -6], size: [12.0, 2.6], color: 0xe6f5ff, intensity: 4.6, mullions: 0 },
    ]),
    darkBaffles: Object.freeze([
      // Deep cool cyan-indigo studio contrast planes to eliminate washed-out plastic metals
      { pos: [0, 23, -18], size: [28.0, 15.0], color: 0x08152e },
      { pos: [24, 2, -16], size: [18.0, 18.0], color: 0x0d1b36 },
      { pos: [-16, -9, 18], size: [24.0, 14.0], color: 0x101c32 },
    ]),
  }),
  sunset: Object.freeze({
    label: '琥珀余晖',
    top: 0x10173e,
    mid: 0x863b5a,
    hor: 0xffa854,
    gndBounce: 0x6c424e,
    gnd: 0x22182d,
    gain: 1.08,
    sigma: 0.015,
    vaultContrast: Object.freeze({ zenithDarken: 0.40, horizonCrisp: 0.28, ribDepth: 0.16, coolTint: 0x111536 }),
    orbs: Object.freeze([
      { pos: [22, 7.5, 10], radius: 3.2, color: 0xffa244, intensity: 5.6 },
      { pos: [20, 7.0, 9], radius: 8.4, color: 0xffc06e, intensity: 1.35 },
      { pos: [-20, 15, -12], radius: 7.0, color: 0x7e94f0, intensity: 1.35 },
      { pos: [4, 5, -20], radius: 5.5, color: 0xf07a74, intensity: 1.05 },
      { pos: [0, -18, 0], radius: 9.5, color: 0x563546, intensity: 0.34 },
    ]),
    strips: Object.freeze([
      // Bold warm amber-gold sunset specular bar
      { pos: [24, 8.0, 11], size: [14.0, 2.2], color: 0xffb24c, intensity: 8.8, mullions: 0 },
      // Tall cool twilight blue-violet stained-glass counter-strips
      { pos: [-23, 13, 8], size: [3.2, 16.5], color: 0x8a9aff, intensity: 5.8, mullions: 3 },
      { pos: [-16, 15, -18], size: [3.0, 15.5], color: 0xb682ff, intensity: 5.2, mullions: 3 },
      // Warm champagne candle rim bar
      { pos: [8, 4.0, 23], size: [9.5, 1.4], color: 0xffd27c, intensity: 5.0, mullions: 0 },
    ]),
    darkBaffles: Object.freeze([
      { pos: [0, 24, -10], size: [28.0, 16.0], color: 0x090e26 },
      { pos: [-22, -4, -14], size: [20.0, 16.0], color: 0x10132a },
      { pos: [14, -10, -18], size: [22.0, 14.0], color: 0x141226 },
    ]),
  }),
  night: Object.freeze({
    label: '星月幽蓝',
    top: 0x050a1e,
    mid: 0x10224c,
    hor: 0x2c4a82,
    gndBounce: 0x223054,
    gnd: 0x0d152a,
    gain: 1.08,
    sigma: 0.016,
    vaultContrast: Object.freeze({ zenithDarken: 0.36, horizonCrisp: 0.22, ribDepth: 0.14, coolTint: 0x060e24 }),
    orbs: Object.freeze([
      { pos: [12, 20, -16], radius: 2.9, color: 0xdceeff, intensity: 5.0 },
      { pos: [12, 18, -16], radius: 7.8, color: 0x7cb6ff, intensity: 1.45 },
      { pos: [-18, 9, -12], radius: 5.6, color: 0x5ec8ff, intensity: 1.55 },
      { pos: [-8, 1.5, 18], radius: 3.4, color: 0xffbf6c, intensity: 1.05 },
      { pos: [0, -18, 0], radius: 9.0, color: 0x1e3056, intensity: 0.34 },
    ]),
    strips: Object.freeze([
      // Crisp silver-moonlight vertical blade
      { pos: [14, 19, -18], size: [2.8, 15.0], color: 0xe2f2ff, intensity: 7.2, mullions: 0 },
      // Ice-cyan & amethyst stained-glass moonlit tall strips
      { pos: [-22, 11, 8], size: [2.8, 14.5], color: 0x66ccff, intensity: 4.8, mullions: 3 },
      { pos: [20, 12, 12], size: [2.6, 13.5], color: 0x9882ff, intensity: 4.2, mullions: 3 },
      // Warm lantern gold specular strip
      { pos: [-10, 3.2, 22], size: [7.5, 1.3], color: 0xffbe68, intensity: 4.4, mullions: 0 },
    ]),
    darkBaffles: Object.freeze([
      { pos: [0, 24, 6], size: [28.0, 16.0], color: 0x040916 },
      { pos: [-20, -6, -16], size: [22.0, 16.0], color: 0x060d1f },
    ]),
  }),
  interior: Object.freeze({
    label: '暖烛大厅',
    top: 0x0d152c,
    mid: 0x2b334f,
    hor: 0x9a7b5a,
    gndBounce: 0x423d50,
    gnd: 0x161b2c,
    gain: 1.08,
    sigma: 0.015,
    vaultContrast: Object.freeze({ zenithDarken: 0.44, horizonCrisp: 0.24, ribDepth: 0.22, coolTint: 0x091326 }),
    orbs: Object.freeze([
      { pos: [0, 16, 4], radius: 3.2, color: 0xffd27c, intensity: 4.2 },
      { pos: [-18, 5, 8], radius: 3.0, color: 0xffae52, intensity: 2.8 },
      { pos: [17, 6, 10], radius: 2.8, color: 0xffc670, intensity: 2.5 },
      { pos: [14, 10, -18], radius: 5.6, color: 0x8ecaff, intensity: 1.95 },
      { pos: [-10, 8, -16], radius: 5.0, color: 0xd4beff, intensity: 1.45 },
    ]),
    strips: Object.freeze([
      // Tall Gothic cathedral stained-glass lancet light-strips (cold sapphire, ice-cyan & amethyst violet)
      { pos: [-24, 11.5, 8], size: [3.2, 17.5], color: 0x82b8ff, intensity: 7.8, mullions: 4 },
      { pos: [-24, 11.5, -9], size: [3.2, 17.5], color: 0xb68cff, intensity: 7.2, mullions: 4 },
      { pos: [24, 11.5, 8], size: [3.0, 17.0], color: 0x70dcff, intensity: 7.0, mullions: 4 },
      { pos: [24, 11.5, -9], size: [3.0, 17.0], color: 0x9d8eff, intensity: 6.4, mullions: 4 },
      // High apse rose-window crown specular strip
      { pos: [0, 18.0, -24], size: [7.5, 7.5], color: 0x96d4ff, intensity: 5.8, mullions: 2 },
      // Razor-sharp warm champagne-gold chandelier & sconce candle specular bars
      { pos: [-11, 5.2, 19], size: [10.5, 1.35], color: 0xffd27a, intensity: 7.6, mullions: 0 },
      { pos: [11, 5.6, 19], size: [10.5, 1.35], color: 0xffbe5e, intensity: 6.8, mullions: 0 },
      { pos: [0, 13.5, 16], size: [12.0, 1.6], color: 0xffe4a8, intensity: 6.2, mullions: 0 },
    ]),
    darkBaffles: Object.freeze([
      // Deep cold cyan-indigo cathedral vault shadow bands so forged gold & iron gleam with true dark-edge contrast
      { pos: [0, 26, 0], size: [32.0, 20.0], color: 0x070d1c },
      { pos: [-16, 17, 15], size: [14.0, 12.0], color: 0x0a1428 },
      { pos: [16, 17, 15], size: [14.0, 12.0], color: 0x0a1428 },
      { pos: [0, -16, 12], size: [30.0, 16.0], color: 0x0b1222 },
      { pos: [0, 2, -25], size: [22.0, 14.0], color: 0x0d1528 },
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

const WEATHER_ALIASES = Object.freeze({
  rain: 'drizzle',
  storm_leaves: 'storm',
});

// Sacred high-contrast interior light rig (cathedral / gallery / hall / library):
// Low un-bleached Ambient (0.15-0.19) & Hemisphere (0.42-0.54) with deep warm-umber/midnight shadows,
// paired with +18% directional key shafts and bold dawn/dusk/night temperature contrast.
const INTERIOR_LIGHT_PROFILES = Object.freeze({
  dawn: Object.freeze({
    keyCol: 0xb8dcff,
    keyBoost: 1.18,
    hemiSky: 0x6f97cf,
    hemiGnd: 0x3b2c25,
    hemiInt: 0.48,
    ambCol: 0x2f3e5c,
    ambInt: 0.16,
    fogCol: 0x34435e,
  }),
  day: Object.freeze({
    keyCol: 0xd4e9ff,
    keyBoost: 1.18,
    hemiSky: 0x7ca4d9,
    hemiGnd: 0x44332a,
    hemiInt: 0.53,
    ambCol: 0x384660,
    ambInt: 0.18,
    fogCol: 0x3c4b66,
  }),
  dusk: Object.freeze({
    keyCol: 0xff9b42,
    keyBoost: 1.18,
    hemiSky: 0x745d88,
    hemiGnd: 0x3e251f,
    hemiInt: 0.46,
    ambCol: 0x452d36,
    ambInt: 0.17,
    fogCol: 0x4a2e32,
  }),
  sunset: Object.freeze({
    keyCol: 0xff9b42,
    keyBoost: 1.18,
    hemiSky: 0x745d88,
    hemiGnd: 0x3e251f,
    hemiInt: 0.46,
    ambCol: 0x452d36,
    ambInt: 0.17,
    fogCol: 0x4a2e32,
  }),
  night: Object.freeze({
    keyCol: 0x6b9dff,
    keyBoost: 1.18,
    hemiSky: 0x3a5b99,
    hemiGnd: 0x1e243a,
    hemiInt: 0.43,
    ambCol: 0x1e2d4f,
    ambInt: 0.16,
    fogCol: 0x151e36,
  }),
});

// 2-layer ground-hugging low FBM mist opacity targets by weather mode:
// clear: 0.04-0.08 | rain/rain_leaves: 0.16-0.22 | fog/storm: 0.30-0.42
const LOW_MIST_OPACITY = Object.freeze({
  clear: Object.freeze([0.065, 0.055]),
  drizzle: Object.freeze([0.185, 0.168]),
  rain_leaves: Object.freeze([0.215, 0.192]),
  storm: Object.freeze([0.345, 0.315]),
  fog: Object.freeze([0.405, 0.365]),
});

const NEAR_FLYBY_PALETTES = Object.freeze({
  maple: Object.freeze([0xff6e52, 0xe84232, 0xff9d48, 0xc92c28, 0xffba5c]),
  petal: Object.freeze([0xfff1f5, 0xfbcfe8, 0xf9a8d4, 0xfda4af, 0xffe4ec]),
  snow: Object.freeze([0xffffff, 0xe0f2fe, 0xdbeafe, 0xf0f9ff, 0xbae6fd]),
  crystal: Object.freeze([0xe0f2fe, 0x7dd3fc, 0x60a5fa, 0xbae6fd, 0x93c5fd]),
  ember: Object.freeze([0xfef08a, 0xfb923c, 0xf97316, 0xfdba74, 0xef4444]),
  firefly: Object.freeze([0xecfccb, 0x86efac, 0xbef264, 0x6ee7b7, 0xfef9c3]),
});

function normalizeWeatherKey(key) {
  if (!key) return null;
  const k = WEATHER_ALIASES[key] || key;
  return WEATHER_MODES[k] ? k : null;
}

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
    const vc = profile.vaultContrast || { zenithDarken: 0.30, horizonCrisp: 0.22, ribDepth: 0.14, coolTint: 0x0b162e };
    const envScene = new THREE.Scene();
    const tempDisposables = [];
    try {
      const domeGeo = new THREE.SphereGeometry(42, 28, 18);
      const domeMat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTop: { value: new THREE.Color(profile.top) },
          uMid: { value: new THREE.Color(profile.mid) },
          uHor: { value: new THREE.Color(profile.hor) },
          uGndBounce: { value: new THREE.Color(profile.gndBounce) },
          uGnd: { value: new THREE.Color(profile.gnd) },
          uCoolTint: { value: new THREE.Color(vc.coolTint ?? 0x0b162e) },
          uZenithDarken: { value: vc.zenithDarken ?? 0.30 },
          uHorizonCrisp: { value: vc.horizonCrisp ?? 0.22 },
          uRibDepth: { value: vc.ribDepth ?? 0.14 },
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
          uniform vec3 uCoolTint;
          uniform float uZenithDarken;
          uniform float uHorizonCrisp;
          uniform float uRibDepth;
          uniform float uGain;
          varying vec3 vDir;
          void main() {
            vec3 d = normalize(vDir);
            float y = d.y;
            vec3 upper = mix(uHor, uMid, smoothstep(0.0, 0.28, max(y, 0.0)));
            upper = mix(upper, uTop, smoothstep(0.24, 0.82, max(y, 0.0)));
            vec3 lower = mix(uHor, uGndBounce, smoothstep(0.0, 0.18, max(-y, 0.0)));
            lower = mix(lower, uGnd, smoothstep(0.15, 0.76, max(-y, 0.0)));
            // Crisp studio horizon transition so metallic bevels catch sharp sky-to-shadow breaks
            vec3 col = mix(lower, upper, smoothstep(-0.025, 0.025, y));
            float horRibbon = exp(-abs(y) * 20.0) * uHorizonCrisp;
            col += uHor * horRibbon;
            // Subtle cathedral dark vault contrast cap + azimuthal arch-rib modulation
            float zenithMask = smoothstep(0.45, 0.94, y);
            col = mix(col, uCoolTint, zenithMask * uZenithDarken);
            float az = atan(d.z, d.x);
            float vaultRibs = pow(0.5 + 0.5 * cos(az * 6.0), 4.0) * smoothstep(0.18, 0.78, y) * (1.0 - smoothstep(0.84, 0.98, y));
            col = mix(col, uCoolTint * 0.85, vaultRibs * uRibDepth);
            // Ground crease shadow fold right below the horizon line
            float subHorFold = exp(-pow((y + 0.14) * 9.0, 2.0)) * 0.22;
            col = mix(col, uCoolTint * 0.75, subHorFold);
            gl_FragColor = vec4(col * uGain, 1.0);
          }
        `,
      });
      tempDisposables.push(domeGeo, domeMat);
      envScene.add(new THREE.Mesh(domeGeo, domeMat));

      const panelGeo = new THREE.PlaneGeometry(1, 1);
      tempDisposables.push(panelGeo);

      // 1. Deep cool negative-fill dark baffles (studio flags for authentic metal dark folds)
      if (Array.isArray(profile.darkBaffles)) {
        for (const baffle of profile.darkBaffles) {
          const bMat = new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            toneMapped: false,
            uniforms: {
              uColor: { value: new THREE.Color(baffle.color ?? 0x081224) },
            },
            vertexShader: /* glsl */ `
              varying vec2 vUv;
              void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `,
            fragmentShader: /* glsl */ `
              uniform vec3 uColor;
              varying vec2 vUv;
              void main() {
                vec2 edge = smoothstep(0.0, 0.22, vUv) * smoothstep(0.0, 0.22, 1.0 - vUv);
                float mask = edge.x * edge.y;
                if (mask < 0.005) discard;
                gl_FragColor = vec4(uColor, mask * 0.90);
              }
            `,
          });
          tempDisposables.push(bMat);
          const mesh = new THREE.Mesh(panelGeo, bMat);
          mesh.position.set(baffle.pos[0], baffle.pos[1], baffle.pos[2]);
          mesh.lookAt(0, 0, 0);
          if (baffle.roll) mesh.rotateZ(baffle.roll);
          mesh.scale.set(baffle.size[0], baffle.size[1], 1);
          envScene.add(mesh);
        }
      }

      // 2. Soft bounce & primary celestial spheres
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

      // 3. High-contrast architectural HDR light-strips (tall stained-glass lancets + razor candle specular bars)
      if (Array.isArray(profile.strips)) {
        for (const strip of profile.strips) {
          const stripColor = new THREE.Color(strip.color).multiplyScalar(strip.intensity ?? 4.0);
          const sMat = new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            toneMapped: false,
            uniforms: {
              uColor: { value: stripColor },
              uMullions: { value: Number(strip.mullions) || 0.0 },
            },
            vertexShader: /* glsl */ `
              varying vec2 vUv;
              void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `,
            fragmentShader: /* glsl */ `
              uniform vec3 uColor;
              uniform float uMullions;
              varying vec2 vUv;
              void main() {
                vec2 p = abs(vUv - 0.5) * 2.0;
                // Pointed lancet arch silhouette top when mullions > 0, crisp softbox strip otherwise
                float archCut = uMullions > 0.5 ? smoothstep(0.68, 1.0, vUv.y) * 0.65 : 0.0;
                float edgeX = 1.0 - smoothstep(max(0.15, 0.84 - archCut), max(0.32, 1.0 - archCut * 0.85), p.x);
                float edgeY = 1.0 - smoothstep(0.86, 1.0, p.y);
                float mask = edgeX * edgeY;
                if (mask < 0.005) discard;
                // Razor-bright incandescent center core falling smoothly toward crisp frame edge
                float core = 0.68 + 0.52 * (1.0 - p.x * p.x) * (1.0 - p.y * p.y * 0.45);
                // Crisp dark lead transom/mullion bars for Gothic window specular reflections
                float lead = 1.0;
                if (uMullions > 0.5) {
                  float barV = smoothstep(0.035, 0.085, abs(vUv.x - 0.5));
                  float barH = smoothstep(0.025, 0.075, abs(fract(vUv.y * uMullions) - 0.5));
                  lead = mix(0.16, 1.0, barV * barH);
                }
                gl_FragColor = vec4(uColor * core * lead, mask);
              }
            `,
          });
          tempDisposables.push(sMat);
          const mesh = new THREE.Mesh(panelGeo, sMat);
          mesh.position.set(strip.pos[0], strip.pos[1], strip.pos[2]);
          mesh.lookAt(0, 0, 0);
          if (strip.roll) mesh.rotateZ(strip.roll);
          mesh.scale.set(strip.size[0], strip.size[1], 1);
          envScene.add(mesh);
        }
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

  // Weather Particle Container (Diagonal Rain Streaks + Ambient Leaves + Near-Lens Bokeh Flyby)
  const weatherParticlesGroup = new THREE.Group();
  weatherParticlesGroup.name = 'weatherParticles';
  scene.add(weatherParticlesGroup);

  // 5. Elongated Diagonal Silver-Blue Volumetric Rain Streaks (18°-28° Wind Tilt, 3 Depth Planes)
  const rainCount = isSoftware ? 300 : 1050;
  const rainPos = new Float32Array(rainCount * 6); // line segments (tail -> head)
  const rainCol = new Float32Array(rainCount * 6); // tapered vertex brightness (dim tail -> crisp head)
  const rainSpeeds = new Float32Array(rainCount);
  const rainLengths = new Float32Array(rainCount);
  const rainZMin = new Float32Array(rainCount);
  const rainZSpan = new Float32Array(rainCount);
  for (let i = 0; i < rainCount; i++) {
    const tier = i / rainCount;
    let zMin, zSpan, spdBase, spdRand, lenBase, lenRand, layerBright;
    if (tier < 0.24) {
      // Foreground near-camera streaks: fastest, longest, brightest silver-blue
      zMin = 5.0; zSpan = 6.2; spdBase = 23.0; spdRand = 9.5; lenBase = 1.65; lenRand = 0.72; layerBright = 1.0;
    } else if (tier < 0.70) {
      // Midground street & canal streaks
      zMin = -3.8; zSpan = 8.8; spdBase = 19.0; spdRand = 8.5; lenBase = 1.32; lenRand = 0.62; layerBright = 0.84;
    } else {
      // Background misty rain sheet
      zMin = -14.2; zSpan = 10.4; spdBase = 16.0; spdRand = 7.0; lenBase = 1.08; lenRand = 0.48; layerBright = 0.60;
    }
    rainZMin[i] = zMin;
    rainZSpan[i] = zSpan;
    rainSpeeds[i] = spdBase + Math.random() * spdRand;
    rainLengths[i] = lenBase + Math.random() * lenRand;

    const rx = (Math.random() - 0.35) * 52;
    const ry = Math.random() * 21;
    const rz = zMin + Math.random() * zSpan;
    const idx = i * 6;
    rainPos[idx] = rx; rainPos[idx + 1] = ry; rainPos[idx + 2] = rz;
    rainPos[idx + 3] = rx - 0.56; rainPos[idx + 4] = ry - 1.55; rainPos[idx + 5] = rz;

    // Subtle silver-blue comet taper: softer upper tail -> luminous crisp lower tip
    const tailB = layerBright * 0.40;
    const headB = layerBright * 1.0;
    rainCol[idx] = tailB * 0.88; rainCol[idx + 1] = tailB * 0.94; rainCol[idx + 2] = tailB;
    rainCol[idx + 3] = headB * 0.94; rainCol[idx + 4] = headB * 0.98; rainCol[idx + 5] = headB;
  }
  const rainGeo = track(new THREE.BufferGeometry());
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  rainGeo.setAttribute('color', new THREE.BufferAttribute(rainCol, 3));
  const rainMat = track(new THREE.LineBasicMaterial({
    color: 0xcce6ff,
    vertexColors: true,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  }));
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  rainLines.renderOrder = 8;
  weatherParticlesGroup.add(rainLines);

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
  leafInst.frustumCulled = false;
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
  weatherParticlesGroup.add(leafInst);

  // 6b. Near-Lens Out-of-Focus Bokeh Flyby Leaves / Petals / Snowflakes (16-22 HW / 8 SW)
  const nearFlybyCount = isSoftware ? 8 : 20;
  const nearLeafTexCache = new Map();

  function drawNearBokehPath(ctx, type) {
    if (type === 'petal') {
      ctx.beginPath();
      ctx.moveTo(0, 74);
      ctx.bezierCurveTo(-68, 22, -62, -62, -6, -54);
      ctx.quadraticCurveTo(0, -40, 6, -54);
      ctx.bezierCurveTo(62, -62, 68, 22, 0, 74);
      ctx.closePath();
    } else if (type === 'crystal') {
      ctx.beginPath();
      ctx.moveTo(0, -78);
      ctx.lineTo(38, -14);
      ctx.lineTo(24, 54);
      ctx.lineTo(0, 78);
      ctx.lineTo(-24, 54);
      ctx.lineTo(-38, -14);
      ctx.closePath();
    } else if (type === 'ember' || type === 'firefly') {
      ctx.beginPath();
      ctx.moveTo(0, -74);
      ctx.bezierCurveTo(44, -26, 48, 30, 0, 72);
      ctx.bezierCurveTo(-48, 30, -44, -26, 0, -74);
      ctx.closePath();
    } else {
      // Painterly 5-lobed autumn maple silhouette
      ctx.beginPath();
      ctx.moveTo(0, -78);
      ctx.quadraticCurveTo(15, -42, 24, -30);
      ctx.quadraticCurveTo(54, -44, 68, -26);
      ctx.quadraticCurveTo(46, -2, 36, 8);
      ctx.quadraticCurveTo(58, 28, 48, 42);
      ctx.quadraticCurveTo(22, 34, 8, 32);
      ctx.lineTo(4, 76);
      ctx.lineTo(-4, 76);
      ctx.lineTo(-8, 32);
      ctx.quadraticCurveTo(-22, 34, -48, 42);
      ctx.quadraticCurveTo(-58, 28, -36, 8);
      ctx.quadraticCurveTo(-46, -2, -68, -26);
      ctx.quadraticCurveTo(-54, -44, -24, -30);
      ctx.quadraticCurveTo(-15, -42, 0, -78);
      ctx.closePath();
    }
  }

  function getNearFlybyTexture(type = 'maple') {
    const key = NEAR_FLYBY_PALETTES[type] ? type : 'maple';
    if (nearLeafTexCache.has(key)) return nearLeafTexCache.get(key);
    if (typeof document === 'undefined' || !document.createElement) return null;
    try {
      const sz = 256;
      const cx = sz * 0.5;
      const cy = sz * 0.5;
      const c = document.createElement('canvas');
      c.width = sz;
      c.height = sz;
      const ctx = c.getContext('2d');
      if (!ctx) return null;
      ctx.clearRect(0, 0, sz, sz);

      const applyBlur = (px) => {
        try { ctx.filter = px > 0 ? `blur(${px}px)` : 'none'; } catch (_) {}
      };

      if (key === 'snow') {
        // Soft optical bokeh snow disc + blurred crystalline star
        const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, 108);
        halo.addColorStop(0, 'rgba(255,255,255,0.92)');
        halo.addColorStop(0.42, 'rgba(224,242,254,0.62)');
        halo.addColorStop(0.75, 'rgba(186,230,253,0.22)');
        halo.addColorStop(1, 'rgba(186,230,253,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, 108, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(cx, cy);
        applyBlur(5);
        ctx.strokeStyle = 'rgba(255,255,255,0.88)';
        ctx.lineCap = 'round';
        ctx.lineWidth = 10;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * 76, Math.sin(a) * 76);
          ctx.stroke();
        }
        applyBlur(0);
        ctx.restore();
      } else {
        const fills = {
          maple: ['#f25c43', '#cf2f24', '#851d1a'],
          petal: ['#fff5f7', '#fbcfe8', '#f472b6'],
          crystal: ['#f0f9ff', '#7dd3fc', '#2563eb'],
          ember: ['#fef08a', '#fb923c', '#dc2626'],
          firefly: ['#f7fee7', '#86efac', '#10b981'],
        }[key] || ['#f25c43', '#cf2f24', '#851d1a'];

        const grad = ctx.createLinearGradient(0, -82, 0, 82);
        grad.addColorStop(0, fills[0]);
        grad.addColorStop(0.55, fills[1]);
        grad.addColorStop(1, fills[2]);

        // Pass 1: wide translucent shallow-DOF bokeh halo
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.14);
        ctx.scale(1.13, 1.13);
        ctx.globalAlpha = 0.34;
        applyBlur(11);
        ctx.fillStyle = grad;
        drawNearBokehPath(ctx, key);
        ctx.fill();
        ctx.restore();

        // Pass 2: soft-feathered core body
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.14);
        ctx.globalAlpha = 0.86;
        applyBlur(4.5);
        ctx.fillStyle = grad;
        drawNearBokehPath(ctx, key);
        ctx.fill();

        // Pass 3: subtle luminous central rib / bokeh sheen
        ctx.globalAlpha = 0.32;
        applyBlur(3.5);
        ctx.strokeStyle = key === 'maple' ? '#fde68a' : '#ffffff';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -48);
        ctx.lineTo(0, 42);
        ctx.stroke();
        applyBlur(0);
        ctx.restore();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
      tex.needsUpdate = true;
      nearLeafTexCache.set(key, tex);
      return tex;
    } catch (_) {
      return null;
    }
  }

  const nearLeafGeo = track(new THREE.PlaneGeometry(1, 1));
  const nearLeafAlphas = new Float32Array(nearFlybyCount);
  const nearLeafTints = new Float32Array(nearFlybyCount * 3);
  const nearLeafAlphaAttr = new THREE.InstancedBufferAttribute(nearLeafAlphas, 1);
  const nearLeafTintAttr = new THREE.InstancedBufferAttribute(nearLeafTints, 3);
  nearLeafGeo.setAttribute('aAlpha', nearLeafAlphaAttr);
  nearLeafGeo.setAttribute('aTint', nearLeafTintAttr);

  const initialNearTex = getNearFlybyTexture('maple');
  const nearLeafMat = track(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: initialNearTex },
      uHasMap: { value: initialNearTex ? 1.0 : 0.0 },
      uOpacity: { value: 0.0 },
      uAmbientTint: { value: new THREE.Color(0xffffff) },
    },
    vertexShader: /* glsl */ `
      attribute float aAlpha;
      attribute vec3 aTint;
      varying vec2 vUv;
      varying float vAlpha;
      varying vec3 vTint;
      void main() {
        vUv = uv;
        vAlpha = aAlpha;
        vTint = aTint;
        #ifdef USE_INSTANCING
          vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        #else
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        #endif
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform float uOpacity;
      uniform vec3 uAmbientTint;
      varying vec2 vUv;
      varying float vAlpha;
      varying vec3 vTint;
      void main() {
        vec4 tex;
        if (uHasMap > 0.5) {
          tex = texture2D(uMap, vUv);
          tex.rgb = pow(max(tex.rgb, vec3(0.0)), vec3(2.2));
        } else {
          float r = length((vUv - 0.5) * 2.0);
          float soft = 1.0 - smoothstep(0.25, 0.95, r);
          tex = vec4(vec3(0.95), soft);
        }
        float alpha = tex.a * vAlpha * uOpacity;
        if (alpha < 0.004) discard;
        vec3 col = tex.rgb * vTint * uAmbientTint;
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));

  const nearFlybyLeaves = new THREE.InstancedMesh(nearLeafGeo, nearLeafMat, nearFlybyCount);
  nearFlybyLeaves.name = 'nearFlybyLeaves';
  nearFlybyLeaves.frustumCulled = false;
  nearFlybyLeaves.renderOrder = 12;
  nearFlybyLeaves.visible = false;

  const nearFlybyData = [];
  const tmpLeafColor = new THREE.Color();
  const tmpLeafWhite = new THREE.Color(0xf2f6ff);
  function refreshNearLeafTints(leafType) {
    const pal = NEAR_FLYBY_PALETTES[leafType] || NEAR_FLYBY_PALETTES.maple;
    for (let i = 0; i < nearFlybyCount; i++) {
      tmpLeafColor.setHex(pal[i % pal.length]);
      // Softly blend toward white so Canvas2D gradient hues remain authentic while each leaf varies
      tmpLeafColor.lerp(tmpLeafWhite, 0.42);
      nearLeafTints[i * 3] = tmpLeafColor.r;
      nearLeafTints[i * 3 + 1] = tmpLeafColor.g;
      nearLeafTints[i * 3 + 2] = tmpLeafColor.b;
    }
    nearLeafTintAttr.needsUpdate = true;
  }

  function spawnNearLeaf(d, initial = false) {
    d.depth = 2.15 + Math.random() * 2.35; // 2.15..4.5 units in front of camera lens
    if (initial) {
      let u = (Math.random() - 0.5) * 2.45;
      let v = (Math.random() - 0.5) * 2.15;
      // Keep initial hero framing open at dead center while sweeping edges/diagonals richly
      if (Math.abs(u) < 0.28 && Math.abs(v) < 0.28) {
        u = u < 0 ? -0.45 - Math.random() * 0.65 : 0.45 + Math.random() * 0.65;
      }
      d.u = u;
      d.v = v;
    } else if (Math.random() < 0.68) {
      // Enter from right edge sweeping diagonally down-left
      d.u = 1.28 + Math.random() * 0.42;
      d.v = -0.35 + Math.random() * 1.65;
    } else {
      // Enter from upper-right edge
      d.u = -0.20 + Math.random() * 1.55;
      d.v = 1.24 + Math.random() * 0.34;
    }
    d.vu = -(1.55 + Math.random() * 1.45);
    d.vv = -(0.68 + Math.random() * 0.72);
    d.sizeRatio = 0.095 + Math.random() * 0.085; // large out-of-focus foreground silhouette
    d.rotZ = Math.random() * Math.PI * 2;
    d.spinZ = (Math.random() < 0.5 ? -1 : 1) * (2.6 + Math.random() * 2.8);
    d.flutterFreq = 2.2 + Math.random() * 2.4;
    d.phase = Math.random() * Math.PI * 2;
    // Closer-to-lens bokeh leaves are slightly softer and more translucent
    const depthNorm = (d.depth - 2.15) / 2.35;
    d.baseAlpha = 0.46 + depthNorm * 0.34;
  }

  for (let i = 0; i < nearFlybyCount; i++) {
    const item = {};
    spawnNearLeaf(item, true);
    nearFlybyData.push(item);
    nearLeafAlphas[i] = item.baseAlpha;
  }
  nearLeafAlphaAttr.needsUpdate = true;
  refreshNearLeafTints('maple');
  weatherParticlesGroup.add(nearFlybyLeaves);

  // 7. Ground Drifting Mist Ribbons + 2-Layer Custom GLSL FBM Low Ground Mist (y = 0.18 ~ 1.65)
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

  const lowMistGroup = new THREE.Group();
  lowMistGroup.name = 'lowGroundMist';
  const lowMistVertexShader = /* glsl */ `
    varying vec2 vUv;
    varying float vLocalX;
    void main() {
      vUv = uv;
      vLocalX = position.x;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;
  const lowMistFragmentShader = /* glsl */ `
    uniform float uTime;
    uniform float uFlow;
    uniform float uCamX;
    uniform float uOpacity;
    uniform float uScaleX;
    uniform float uScaleY;
    uniform float uSeed;
    uniform float uFlash;
    uniform vec3 uColor;
    uniform vec3 uHighlightColor;
    varying vec2 vUv;
    varying float vLocalX;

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
      float amp = 0.52;
      mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
      for (int i = 0; i < 3; i++) {
        v += amp * vnoise(p);
        p = rot * p * 2.04 + vec2(17.1, 9.2);
        amp *= 0.5;
      }
      return v;
    }

    void main() {
      float wx = vLocalX + uCamX;
      vec2 p1 = vec2(wx * uScaleX + uFlow + uSeed, vUv.y * uScaleY + uSeed * 0.37);
      float n1 = fbm(p1);
      vec2 p2 = vec2(
        wx * (uScaleX * 1.48) + uFlow * 1.35 + n1 * 0.72 + uSeed * 1.7,
        vUv.y * (uScaleY * 1.28) - uTime * 0.055 + n1 * 0.42
      );
      float n2 = fbm(p2);

      // Soft feathered upper/lower/side edges with zero hard cutlines
      float density = smoothstep(0.24, 0.84, n1 * 0.52 + n2 * 0.64);
      float bottomFade = smoothstep(0.0, 0.32, vUv.y);
      float wispyTop = clamp(vUv.y + (n1 - 0.52) * 0.28, 0.0, 1.0);
      float topFade = 1.0 - smoothstep(0.38, 0.94, wispyTop);
      float sideFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);

      float alpha = clamp(density * bottomFade * topFade * sideFade * uOpacity, 0.0, 0.85);
      if (alpha < 0.002) discard;

      float crestMix = clamp(vUv.y * 0.62 + n2 * 0.38, 0.0, 1.0);
      vec3 col = mix(uColor * 0.94, uHighlightColor, crestMix);
      col += vec3(0.45, 0.58, 0.78) * uFlash * 0.42;

      gl_FragColor = vec4(col, alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `;

  const lowMistSpecs = [
    // Layer 0: Near walkable-band hugging mist (world Y: ~0.19 .. 1.29)
    { width: 66, height: 1.12, y: 0.74, z: 2.45, tiltX: -0.20, scaleX: 0.145, scaleY: 1.75, speed: 0.24, seed: 1.3, renderOrder: 6 },
    // Layer 1: Midground waterfront & canal rolling mist (world Y: ~0.22 .. 1.65)
    { width: 78, height: 1.44, y: 0.935, z: -3.60, tiltX: -0.15, scaleX: 0.105, scaleY: 1.45, speed: 0.36, seed: 7.9, renderOrder: 5 },
  ];
  const lowMistLayers = lowMistSpecs.map((spec, idx) => {
    const geo = track(new THREE.PlaneGeometry(spec.width, spec.height, 1, 1));
    const mat = track(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uFlow: { value: 0 },
        uCamX: { value: 0 },
        uOpacity: { value: LOW_MIST_OPACITY.clear[idx] },
        uScaleX: { value: spec.scaleX },
        uScaleY: { value: spec.scaleY },
        uSeed: { value: spec.seed },
        uFlash: { value: 0 },
        uColor: { value: new THREE.Color(0xdfe6f2) },
        uHighlightColor: { value: new THREE.Color(0xf4f8ff) },
      },
      vertexShader: lowMistVertexShader,
      fragmentShader: lowMistFragmentShader,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, spec.y, spec.z);
    mesh.rotation.x = spec.tiltX;
    mesh.frustumCulled = false;
    mesh.renderOrder = spec.renderOrder;
    lowMistGroup.add(mesh);
    return {
      mesh,
      mat,
      speed: spec.speed,
      flow: 0,
      opacity: LOW_MIST_OPACITY.clear[idx],
    };
  });
  scene.add(lowMistGroup);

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
    flybyWeight: 0,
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
  const tmpAmb = new THREE.Color();
  const tmpMistLight = new THREE.Color(0xf2f6ff);
  const tmpRainBase = new THREE.Color(0xcce6ff);
  const tmpRainDusk = new THREE.Color(0xd4dcf5);
  const tmpRainNight = new THREE.Color(0x9bc8ff);
  const tmpRainFlash = new THREE.Color(0xf2f8ff);
  const tmpRainTint = new THREE.Color();
  const tmpNearBase = new THREE.Color(0xffffff);
  const tmpNearDusk = new THREE.Color(0xffdfc2);
  const tmpNearNight = new THREE.Color(0xa6c4ff);
  const tmpNearTint = new THREE.Color();
  const tmpLowMistCol = new THREE.Color();
  const tmpLowMistHi = new THREE.Color();
  const tmpGlowDir = new THREE.Vector3(-0.56, 0.24, -0.79).normalize();
  const curSunPos = new THREE.Vector3(-18, 20, 14);
  const curSunDir = new THREE.Vector3(-18, 20, 14).normalize();
  const tmpSunPos = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  const camRight = new THREE.Vector3(1, 0, 0);
  const camUp = new THREE.Vector3(0, 1, 0);
  const camFwd = new THREE.Vector3(0, 0, -1);
  const camQuat = new THREE.Quaternion();
  const tmpSpinQuat = new THREE.Quaternion();
  const tmpEuler = new THREE.Euler();
  const fallbackLookMat = new THREE.Matrix4().lookAt(
    new THREE.Vector3(0, 4.9, 14.4),
    new THREE.Vector3(0, 2.1, 0),
    new THREE.Vector3(0, 1, 0)
  );
  const fallbackCamQuat = new THREE.Quaternion().setFromRotationMatrix(fallbackLookMat);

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

  function computeTargetFlybyWeight() {
    if (state.isInterior) return 0.0;
    if (state.weatherKey === 'storm') return 1.0;
    if (state.weatherKey === 'rain_leaves') return 0.80;
    return 0.0;
  }

  function applySkyFogLights(tp, wm, effLerp, camX = 0) {
    const intProfile = INTERIOR_LIGHT_PROFILES[state.timeKey] || INTERIOR_LIGHT_PROFILES.dawn;

    // Sky & Fog interpolation (Seamless Horizon Band + Aerial Perspective)
    tmpTop.setHex(tp.skyTop); tmpMid.setHex(tp.skyMid); tmpHor.setHex(tp.skyHor);
    tmpFog.setHex(tp.fogCol);
    if (state.fogDensity > 0.02) {
      tmpWeatherFog.setHex(tp.fogTint ?? (state.nightFactor > 0.5 ? 0x32466e : 0xdce7f5));
      tmpFog.lerp(tmpWeatherFog, state.fogDensity * 0.45);
    }
    if (state.isInterior) {
      tmpInteriorFog.setHex(intProfile.fogCol);
      tmpFog.lerp(tmpInteriorFog, 0.62);
    }
    skyMat.uniforms.uTop.value.lerp(tmpTop, effLerp);
    skyMat.uniforms.uMid.value.lerp(tmpMid, effLerp);
    skyMat.uniforms.uHor.value.lerp(tmpHor, effLerp);
    skyMat.uniforms.uFlash.value = state.lightningFlash;
    const gDir = tp.skyGlowDir || [-0.56, 0.24, -0.79];
    tmpGlowDir.set(gDir[0], gDir[1], gDir[2]).normalize();
    skyMat.uniforms.uGlowDir.value.lerp(tmpGlowDir, effLerp).normalize();
    skyMat.uniforms.uGlowInt.value += (((tp.skyGlowInt ?? 0.65) * (1 - state.fogDensity * 0.6)) - skyMat.uniforms.uGlowInt.value) * effLerp;
    skyMat.uniforms.uFogBand.value += ((0.16 + state.fogDensity * 0.80) - skyMat.uniforms.uFogBand.value) * effLerp;
    skyDome.position.x = camX;

    scene.fog.color.lerp(tmpFog, effLerp);
    skyMat.uniforms.uFogColor.value.copy(scene.fog.color);
    const baseFog = state.isInterior ? 0.0072 : 0.0135;
    scene.fog.density = baseFog + state.fogDensity * (state.isInterior ? 0.015 : 0.038);

    // Lights: Sacred High-Contrast Interior Rig vs Calibrated Exterior Warm-Cool Rig
    const noPmremLift = activeEnvTexture ? 0.0 : (state.isInterior ? 0.01 : 0.18);
    let targetKeyInt;
    let targetHemiInt;
    let targetAmbInt;
    if (state.isInterior) {
      tmpSun.setHex(intProfile.keyCol);
      tmpHS.setHex(intProfile.hemiSky);
      tmpHG.setHex(intProfile.hemiGnd);
      tmpAmb.setHex(intProfile.ambCol);
      targetKeyInt = tp.sunInt * intProfile.keyBoost * (1 - state.fogDensity * 0.12) + state.lightningFlash * 2.4;
      targetHemiInt = intProfile.hemiInt;
      targetAmbInt = intProfile.ambInt + noPmremLift;
    } else {
      tmpSun.setHex(tp.sunCol);
      tmpHS.setHex(tp.hemiSky);
      tmpHG.setHex(tp.hemiGnd);
      tmpAmb.setHex(tp.ambCol);
      targetKeyInt = tp.sunInt * (1 - state.fogDensity * 0.32) + state.lightningFlash * 3.8;
      targetHemiInt = tp.hemiInt;
      targetAmbInt = tp.ambInt + noPmremLift;
    }

    keyLight.color.lerp(tmpSun, effLerp);
    keyLight.intensity += (targetKeyInt - keyLight.intensity) * effLerp;
    tmpSunPos.set(tp.sunPos[0], tp.sunPos[1], tp.sunPos[2]);
    curSunPos.lerp(tmpSunPos, effLerp);
    if (curSunPos.lengthSq() > 1e-8) {
      curSunDir.copy(curSunPos).normalize();
    }
    keyLight.position.set(curSunPos.x + camX * 0.4, curSunPos.y, curSunPos.z);

    hemiLight.color.lerp(tmpHS, effLerp);
    hemiLight.groundColor.lerp(tmpHG, effLerp);
    hemiLight.intensity += (targetHemiInt - hemiLight.intensity) * effLerp;
    ambLight.color.lerp(tmpAmb, effLerp);
    ambLight.intensity += (targetAmbInt - ambLight.intensity) * effLerp;
  }

  function syncLowMistVisuals(clampDt, elapsed, effLerp, camX) {
    lowMistGroup.visible = !state.isInterior;
    if (!lowMistGroup.visible) return;
    const targets = LOW_MIST_OPACITY[state.weatherKey] || LOW_MIST_OPACITY.clear;
    tmpLowMistCol.copy(scene.fog.color).lerp(tmpMistLight, 0.28);
    tmpLowMistHi.copy(skyMat.uniforms.uHor.value).lerp(tmpMistLight, 0.42);
    const windFlowMult = 0.35 + state.windStrength * 1.25;
    for (let i = 0; i < lowMistLayers.length; i++) {
      const layer = lowMistLayers[i];
      layer.opacity += (targets[i] - layer.opacity) * effLerp;
      layer.flow += clampDt * layer.speed * windFlowMult;
      layer.mesh.position.x = camX;
      const u = layer.mat.uniforms;
      u.uTime.value = elapsed;
      u.uFlow.value = layer.flow;
      u.uCamX.value = camX;
      u.uOpacity.value = layer.opacity;
      u.uFlash.value = state.lightningFlash;
      u.uColor.value.copy(tmpLowMistCol);
      u.uHighlightColor.value.copy(tmpLowMistHi);
    }
  }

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
    const norm = normalizeWeatherKey(key);
    if (norm) state.weatherKey = norm;
  }
  function setAutoCycle(v) {
    state.autoCycle = !!v;
  }
  function configureForScene({ isInterior = false, defaultTime = 'dawn', defaultWeather = 'clear', leafType = 'maple', keepUserOverride = false } = {}) {
    const prevInterior = state.isInterior;
    const prevTime = state.timeKey;
    const prevWeather = state.weatherKey;

    state.isInterior = !!isInterior;
    state.leafType = leafType || 'maple';
    const isLuminousLeaf = state.leafType === 'firefly' || state.leafType === 'ember' || state.leafType === 'crystal';
    if (worldTex && typeof worldTex.leafSprite === 'function') {
      leafMat.map = worldTex.leafSprite(state.leafType);
    }
    leafMat.blending = isLuminousLeaf ? THREE.AdditiveBlending : THREE.NormalBlending;
    leafMat.needsUpdate = true;

    const nearTex = getNearFlybyTexture(state.leafType);
    nearLeafMat.uniforms.uMap.value = nearTex;
    nearLeafMat.uniforms.uHasMap.value = nearTex ? 1.0 : 0.0;
    nearLeafMat.blending = isLuminousLeaf ? THREE.AdditiveBlending : THREE.NormalBlending;
    nearLeafMat.needsUpdate = true;
    refreshNearLeafTints(state.leafType);

    skyDome.visible = !state.isInterior;
    moonMesh.visible = !state.isInterior;
    stars.visible = !state.isInterior;
    lowMistGroup.visible = !state.isInterior;
    if (state.isInterior) {
      nearFlybyLeaves.visible = false;
      rainLines.visible = false;
    }

    if (!keepUserOverride) {
      if (TIME_PRESETS[defaultTime]) state.timeKey = defaultTime;
      const normW = normalizeWeatherKey(defaultWeather);
      if (normW) state.weatherKey = normW;
    }

    const hardCut = !keepUserOverride || prevInterior !== state.isInterior || prevTime !== state.timeKey || prevWeather !== state.weatherKey;
    syncEnvironmentTexture(hardCut);

    if (hardCut) {
      const tp = TIME_PRESETS[state.timeKey] || TIME_PRESETS.dawn;
      const wm = WEATHER_MODES[state.weatherKey] || WEATHER_MODES.clear;
      state.sunFactor = tp.sunFactor;
      state.duskFactor = tp.duskFactor;
      state.nightFactor = tp.nightFactor;
      state.rainIntensity = wm.rain;
      state.fogDensity = wm.fog;
      state.windStrength = wm.wind;
      state.flybyWeight = computeTargetFlybyWeight();
      applySkyFogLights(tp, wm, 1.0, 0);
      syncLowMistVisuals(0, 0, 1.0, 0);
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
    state.flybyWeight += (computeTargetFlybyWeight() - state.flybyWeight) * lerpK;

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

    // Sky, Fog & Sacred Interior / Exterior Calibrated Lighting
    applySkyFogLights(tp, wm, lerpK, camX);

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

    // Rain update (exterior only — elongated 18°-28° wind-tilted silver-blue streaks across 3 depth layers;
    // in snowy scenes render delicate wind-swept snow flurries instead of harsh rain lines)
    const isSnowScene = state.leafType === 'snow';
    const activeRain = state.isInterior ? 0 : state.rainIntensity;
    rainLines.visible = activeRain > 0.02;
    if (rainLines.visible) {
      rainMat.opacity = activeRain * (isSnowScene ? 0.26 : (0.56 + wm.storm * 0.18));
      tmpRainTint.copy(tmpRainBase);
      if (state.duskFactor > 0.02) tmpRainTint.lerp(tmpRainDusk, Math.min(1, state.duskFactor) * 0.65);
      if (state.nightFactor > 0.02) tmpRainTint.lerp(tmpRainNight, Math.min(1, state.nightFactor) * 0.72);
      if (state.lightningFlash > 0.01) tmpRainTint.lerp(tmpRainFlash, Math.min(1, state.lightningFlash * 0.85));
      rainMat.color.copy(tmpRainTint);

      const arr = rainGeo.attributes.position.array;
      const windT = Math.min(1, Math.max(0, (state.windStrength - 0.22) / 0.78));
      const slantDeg = 18 + windT * 10; // strictly 18°-28° tilted with wind speed
      const slantRad = slantDeg * (Math.PI / 180);
      const sinSlant = Math.sin(slantRad);
      const cosSlant = Math.cos(slantRad);
      const tanSlant = sinSlant / cosSlant;
      const speedMult = isSnowScene ? 0.34 : (0.94 + wm.storm * 0.24);
      const lenScale = isSnowScene ? 0.19 : (0.92 + activeRain * 0.48 + state.windStrength * 0.16);

      for (let i = 0; i < rainCount; i++) {
        const idx = i * 6;
        const dy = rainSpeeds[i] * speedMult * clampDt;
        const dx = dy * tanSlant;
        arr[idx] -= dx;
        arr[idx + 1] -= dy;
        if (arr[idx + 1] < -0.5 || arr[idx] < camX - 28 || arr[idx] > camX + 34) {
          arr[idx] = camX + (Math.random() - 0.32) * 54;
          arr[idx + 1] = 17.5 + Math.random() * 6.0;
          arr[idx + 2] = rainZMin[i] + Math.random() * rainZSpan[i];
        }
        const segLen = rainLengths[i] * lenScale;
        arr[idx + 3] = arr[idx] - segLen * sinSlant;
        arr[idx + 4] = arr[idx + 1] - segLen * cosSlant;
        arr[idx + 5] = arr[idx + 2];
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    // Swirling Leaves / Snow / Petals / Fireflies
    const isFirefly = state.leafType === 'firefly' || state.leafType === 'ember' || state.leafType === 'crystal';
    const isOutdoorFall = state.leafType === 'snow' || state.leafType === 'maple' || state.leafType === 'petal';
    const leafRatio = isFirefly
      ? (state.nightFactor > 0.3 || state.isInterior ? 0.75 : 0.35)
      : (state.isInterior ? (isOutdoorFall ? 0 : 0.12) : wm.leaves);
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

    // Near-Lens Out-of-Focus Bokeh Flyby Leaves (rain_leaves / storm)
    const activeFlyby = state.isInterior ? 0 : state.flybyWeight;
    nearFlybyLeaves.visible = activeFlyby > 0.015;
    if (nearFlybyLeaves.visible) {
      if (camera && camera.position && camera.quaternion) {
        camPos.copy(camera.position);
        camQuat.copy(camera.quaternion);
      } else {
        camPos.set(camX, 4.9, 14.4);
        camQuat.copy(fallbackCamQuat);
      }
      camRight.set(1, 0, 0).applyQuaternion(camQuat);
      camUp.set(0, 1, 0).applyQuaternion(camQuat);
      camFwd.set(0, 0, -1).applyQuaternion(camQuat);

      const fovDeg = (camera && Number.isFinite(camera.fov) && camera.fov > 5) ? camera.fov : 36;
      const aspect = (camera && Number.isFinite(camera.aspect) && camera.aspect > 0.2) ? camera.aspect : (16 / 9);
      const tanHalfFov = Math.tan(fovDeg * 0.5 * (Math.PI / 180));

      const isStormFlyby = state.weatherKey === 'storm';
      const flySpeed = (isStormFlyby ? 1.42 : 0.96) * (isSnowScene ? 0.72 : 1.0);
      nearLeafMat.uniforms.uOpacity.value = activeFlyby * (isStormFlyby ? 0.74 : 0.62);

      tmpNearTint.copy(tmpNearBase);
      if (state.duskFactor > 0.02) tmpNearTint.lerp(tmpNearDusk, Math.min(1, state.duskFactor) * 0.65);
      if (state.nightFactor > 0.02) tmpNearTint.lerp(tmpNearNight, Math.min(1, state.nightFactor) * 0.72);
      if (state.lightningFlash > 0.01) tmpNearTint.lerp(tmpRainFlash, Math.min(1, state.lightningFlash * 0.45));
      nearLeafMat.uniforms.uAmbientTint.value.copy(tmpNearTint);

      for (let i = 0; i < nearFlybyCount; i++) {
        const d = nearFlybyData[i];
        d.u += d.vu * flySpeed * clampDt;
        d.v += (d.vv * flySpeed + Math.sin(elapsed * d.flutterFreq + d.phase) * 0.34) * clampDt;
        if (d.u < -1.52 || d.v < -1.42) {
          spawnNearLeaf(d, false);
        }

        const halfH = d.depth * tanHalfFov;
        const halfW = halfH * aspect;
        dummy.position
          .copy(camPos)
          .addScaledVector(camFwd, d.depth)
          .addScaledVector(camRight, d.u * halfW)
          .addScaledVector(camUp, d.v * halfH);

        const pitch = Math.sin(elapsed * d.flutterFreq + d.phase) * 0.56;
        const yaw = Math.cos(elapsed * d.flutterFreq * 0.85 + d.phase) * 0.62;
        const roll = d.rotZ + elapsed * d.spinZ;
        tmpEuler.set(pitch, yaw, roll);
        tmpSpinQuat.setFromEuler(tmpEuler);
        dummy.quaternion.copy(camQuat).multiply(tmpSpinQuat);

        const worldSize = d.depth * d.sizeRatio;
        dummy.scale.set(worldSize, worldSize, 1);
        dummy.updateMatrix();
        nearFlybyLeaves.setMatrixAt(i, dummy.matrix);

        // Soft edge fade near frustum entry/exit bounds
        const edgeU = Math.min(1, Math.max(0, (1.48 - Math.abs(d.u)) / 0.32));
        const edgeV = Math.min(1, Math.max(0, (1.38 - Math.abs(d.v)) / 0.32));
        nearLeafAlphas[i] = d.baseAlpha * Math.min(edgeU, edgeV);
      }
      nearFlybyLeaves.instanceMatrix.needsUpdate = true;
      nearLeafAlphaAttr.needsUpdate = true;
    }

    // Ground Mist Ribbons (Harmonized with FogExp2 Horizon Tint)
    const mistOp = (state.isInterior ? state.fogDensity * 0.12 : state.fogDensity * 0.24);
    mistGroup.visible = mistOp > 0.01;
    if (mistGroup.visible) {
      mistMat.opacity = mistOp;
      mistMat.color.copy(scene.fog.color).lerp(tmpMistLight, 0.24);
      for (const m of mistSprites) {
        m.sp.position.x = camX + (((m.baseX + elapsed * m.speed * (1 + state.windStrength) + 30) % 60) - 30);
      }
    }

    // 2-Layer Custom GLSL FBM Low Ground Flowing Mist (y = 0.18 ~ 1.65, exterior & waterfront)
    syncLowMistVisuals(clampDt, elapsed, lerpK, camX);

    if (bloomPass) {
      bloomPass.strength = tp.bloom + state.lightningFlash * 0.35;
    }

    return {
      timeOfDay: state.timeKey,
      sunFactor: state.sunFactor,
      duskFactor: state.duskFactor,
      nightFactor: state.nightFactor,
      sunDir: curSunDir,
      sunColor: keyLight.color,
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
    for (const tex of nearLeafTexCache.values()) {
      try { tex.dispose(); } catch (_) {}
    }
    nearLeafTexCache.clear();
    if (nearLeafMat && nearLeafMat.uniforms && nearLeafMat.uniforms.uMap) {
      nearLeafMat.uniforms.uMap.value = null;
      nearLeafMat.uniforms.uHasMap.value = 0.0;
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
