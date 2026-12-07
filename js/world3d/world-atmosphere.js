/**
 * world-atmosphere.js
 * Dynamic Sky Dome with Horizon Fog Fusion, Procedural Offline PMREM IBL (5 Cached Profiles),
 * 4-Phase Moon, Twinkling Stars, Calibrated Warm-Cool Time-of-Day Lighting,
 * Weather & Wetness/Puddle State (Clear / Drizzle / Fog / Rain+Leaves / Storm / Puddle),
 * Dual-Tone 3-Depth GPU Bokeh Fireflies, 5-Lobed Palmate Maple Leaves & Near-Lens Bokeh Flyby,
 * Soft Volumetric God Rays, Volumetric Mist Banks & Hardware/Software-adaptive Bloom.
 */

import { EffectComposer } from '../vendor/three/EffectComposer.js';
import { RenderPass } from '../vendor/three/RenderPass.js';
import { UnrealBloomPass } from '../vendor/three/UnrealBloomPass.js';
import { OutputPass } from '../vendor/three/OutputPass.js';

export const TIME_PRESETS = Object.freeze({
  dawn: {
    label: '清晨',
    skyTop: 0x2866d2,
    skyMid: 0x8dc2f6,
    skyHor: 0xfaebde,
    fogCol: 0xdfe6f4,
    fogTint: 0xe3e9f6,
    sunCol: 0xffecd0,
    sunInt: 3.05,
    sunPos: [-18, 17, 14],
    skyGlowDir: [-0.56, 0.24, -0.79],
    skyGlowInt: 0.72,
    hemiSky: 0x8aa8dc,
    hemiGnd: 0x6e6880,
    hemiInt: 0.42,
    ambCol: 0x8a9cc4,
    ambInt: 0.05,
    sunFactor: 1.0,
    duskFactor: 0.0,
    nightFactor: 0.0,
    starAlpha: 0.0,
    moonAlpha: 0.12,
    bloom: 0.24,
    envKey: 'dawn',
    envInt: 0.52,
    interiorEnvInt: 0.45,
  },
  day: {
    label: '晴昼',
    skyTop: 0x1658eb,
    skyMid: 0x7bc0fa,
    skyHor: 0xe8f3ff,
    fogCol: 0xd8e8f8,
    fogTint: 0xddebf8,
    sunCol: 0xfff6e6,
    sunInt: 3.15,
    sunPos: [-12, 24, 15],
    skyGlowDir: [-0.34, 0.42, -0.84],
    skyGlowInt: 0.60,
    hemiSky: 0x89b0e2,
    hemiGnd: 0x707488,
    hemiInt: 0.46,
    ambCol: 0x86a3d4,
    ambInt: 0.05,
    sunFactor: 1.0,
    duskFactor: 0.0,
    nightFactor: 0.0,
    starAlpha: 0.0,
    moonAlpha: 0.0,
    bloom: 0.22,
    envKey: 'day',
    envInt: 0.55,
    interiorEnvInt: 0.46,
  },
  dusk: {
    label: '黄昏',
    skyTop: 0x192356,
    skyMid: 0x9e4966,
    skyHor: 0xffaa5c,
    fogCol: 0xc4867e,
    fogTint: 0xab8298,
    sunCol: 0xff8a3a,
    sunInt: 2.95,
    sunPos: [24, 5.4, 9],
    skyGlowDir: [0.62, 0.16, -0.77],
    skyGlowInt: 0.94,
    hemiSky: 0x6a78c0,
    hemiGnd: 0x4a3048,
    hemiInt: 0.34,
    ambCol: 0x6d6aa0,
    ambInt: 0.05,
    sunFactor: 0.3,
    duskFactor: 1.0,
    nightFactor: 0.25,
    starAlpha: 0.35,
    moonAlpha: 0.65,
    bloom: 0.40,
    envKey: 'sunset',
    envInt: 0.44,
    interiorEnvInt: 0.42,
  },
  sunset: {
    label: '暮霞',
    skyTop: 0x192356,
    skyMid: 0x9e4966,
    skyHor: 0xffaa5c,
    fogCol: 0xc4867e,
    fogTint: 0xab8298,
    sunCol: 0xff8a3a,
    sunInt: 2.95,
    sunPos: [24, 5.4, 9],
    skyGlowDir: [0.62, 0.16, -0.77],
    skyGlowInt: 0.94,
    hemiSky: 0x6a78c0,
    hemiGnd: 0x4a3048,
    hemiInt: 0.34,
    ambCol: 0x6d6aa0,
    ambInt: 0.05,
    sunFactor: 0.3,
    duskFactor: 1.0,
    nightFactor: 0.25,
    starAlpha: 0.35,
    moonAlpha: 0.65,
    bloom: 0.40,
    envKey: 'sunset',
    envInt: 0.44,
    interiorEnvInt: 0.42,
  },
  night: {
    label: '夜晚',
    skyTop: 0x060d24,
    skyMid: 0x122450,
    skyHor: 0x29447a,
    fogCol: 0x1c305a,
    fogTint: 0x2a3f6b,
    sunCol: 0x8fb0f5,
    sunInt: 0.70,
    sunPos: [11, 21, -15],
    skyGlowDir: [0.19, 0.35, -0.91],
    skyGlowInt: 0.46,
    hemiSky: 0x3d5fa8,
    hemiGnd: 0x161c34,
    hemiInt: 0.24,
    ambCol: 0x2a3a66,
    ambInt: 0.04,
    sunFactor: 0.0,
    duskFactor: 0.0,
    nightFactor: 1.0,
    starAlpha: 1.0,
    moonAlpha: 1.0,
    bloom: 0.40,
    envKey: 'night',
    envInt: 0.26,
    interiorEnvInt: 0.36,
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
  clear: { id: 'clear', label: '晴朗', rain: 0, fog: 0.0, leaves: 0.22, wind: 0.22, storm: 0, wetness: 0.0, puddleLevel: 0.0 },
  drizzle: { id: 'drizzle', label: '细雨', rain: 0.52, fog: 0.28, leaves: 0.18, wind: 0.45, storm: 0, wetness: 0.72, puddleLevel: 0.64 },
  fog: { id: 'fog', label: '大雾', rain: 0.0, fog: 0.92, leaves: 0.14, wind: 0.18, storm: 0, wetness: 0.26, puddleLevel: 0.16 },
  rain_leaves: { id: 'rain_leaves', label: '细雨+落叶', rain: 0.62, fog: 0.34, leaves: 0.88, wind: 0.68, storm: 0, wetness: 0.82, puddleLevel: 0.76 },
  storm: { id: 'storm', label: '暴风雨+落叶', rain: 1.0, fog: 0.52, leaves: 1.0, wind: 1.0, storm: 1, wetness: 0.95, puddleLevel: 0.92 },
  puddle: { id: 'puddle', label: '细雨+水洼', rain: 0.38, fog: 0.24, leaves: 0.26, wind: 0.34, storm: 0, wetness: 0.88, puddleLevel: 0.84 },
});

const WEATHER_ALIASES = Object.freeze({
  rain: 'drizzle',
  storm_leaves: 'storm',
  rain_puddle: 'puddle',
  drizzle_puddle: 'puddle',
  wet: 'puddle',
});

// Sacred high-contrast interior light rig (cathedral / gallery / hall / library):
// Low un-bleached Ambient (0.15-0.19) & Hemisphere (0.42-0.54) with deep warm-umber/midnight shadows,
// paired with +18% directional key shafts and bold dawn/dusk/night temperature contrast.
const INTERIOR_LIGHT_PROFILES = Object.freeze({
  dawn: Object.freeze({
    keyCol: 0xffeede,
    keyBoost: 1.05,
    hemiSky: 0x7b9fd4,
    hemiGnd: 0x3f333a,
    hemiInt: 0.30,
    ambCol: 0x334160,
    ambInt: 0.05,
    fogCol: 0x34435e,
  }),
  day: Object.freeze({
    keyCol: 0xdceeff,
    keyBoost: 1.02,
    hemiSky: 0x7ca4d9,
    hemiGnd: 0x443638,
    hemiInt: 0.32,
    ambCol: 0x384660,
    ambInt: 0.05,
    fogCol: 0x3c4b66,
  }),
  dusk: Object.freeze({
    keyCol: 0xff8a3a,
    keyBoost: 1.0,
    hemiSky: 0x6f6899,
    hemiGnd: 0x3e2524,
    hemiInt: 0.28,
    ambCol: 0x3e2e40,
    ambInt: 0.05,
    fogCol: 0x4a2e32,
  }),
  sunset: Object.freeze({
    keyCol: 0xff8a3a,
    keyBoost: 1.0,
    hemiSky: 0x6f6899,
    hemiGnd: 0x3e2524,
    hemiInt: 0.28,
    ambCol: 0x3e2e40,
    ambInt: 0.05,
    fogCol: 0x4a2e32,
  }),
  night: Object.freeze({
    keyCol: 0x8fb0f5,
    keyBoost: 1.0,
    hemiSky: 0x3a5b99,
    hemiGnd: 0x1c233c,
    hemiInt: 0.20,
    ambCol: 0x1d2c4e,
    ambInt: 0.04,
    fogCol: 0x151e36,
  }),
});

// 2-layer ground-hugging low FBM mist opacity targets by weather mode:
// clear: 0.04-0.08 | rain/rain_leaves/puddle: 0.15-0.22 | fog/storm: 0.30-0.42
const LOW_MIST_OPACITY = Object.freeze({
  clear: Object.freeze([0.065, 0.055]),
  drizzle: Object.freeze([0.185, 0.168]),
  puddle: Object.freeze([0.168, 0.152]),
  rain_leaves: Object.freeze([0.215, 0.192]),
  storm: Object.freeze([0.345, 0.315]),
  fog: Object.freeze([0.405, 0.365]),
});

// Crisp, luminous 3-tier autumn maple palette (zero muddy dark burgundy):
// Scarlet #E52D35 (55%) / Tangerine #F56028 (28%) / Amber Gold #F8B03C (17%)
const MAPLE_LEAF_TIERS = Object.freeze([0xe52d35, 0xf56028, 0xf8b03c]);

const NEAR_FLYBY_PALETTES = Object.freeze({
  // Deterministic 55% scarlet / 28% tangerine / 17% amber-gold sequence across near-lens slots
  maple: Object.freeze([
    0xe52d35, 0xf56028, 0xe52d35, 0xf8b03c, 0xe52d35, 0xf56028,
    0xe52d35, 0xe52d35, 0xf8b03c, 0xf56028, 0xe52d35, 0xf56028,
  ]),
  petal: Object.freeze([0xfff1f5, 0xfbcfe8, 0xf9a8d4, 0xfda4af, 0xffe4ec]),
  snow: Object.freeze([0xffffff, 0xe0f2fe, 0xdbeafe, 0xf0f9ff, 0xbae6fd]),
  crystal: Object.freeze([0xe0f2fe, 0x7dd3fc, 0x60a5fa, 0xbae6fd, 0x93c5fd]),
  ember: Object.freeze([0xfef08a, 0xfb923c, 0xf97316, 0xfdba74, 0xef4444]),
  firefly: Object.freeze([0xffcb60, 0xffe488, 0x7affcc, 0xffcb60, 0x78eeff]),
});

// 4-quadrant near-lens flyby lanes (depth 2.4m..5.2m, 1080p visual size 75..180px, clear of hero center)
const NEAR_QUADRANT_LANES = Object.freeze([
  // 0: Top-Left framing lane (close soft bokeh)
  { uStart: -0.34, uEnd: -1.02, vStart: 0.92, vEnd: 0.24, depth: 2.65, targetPx: 158, swayU: 0.055, swayV: 0.045, initProg: 0.22 },
  // 1: Top-Right framing lane (close soft bokeh)
  { uStart: 1.02, uEnd: 0.36, vStart: 0.90, vEnd: 0.26, depth: 2.95, targetPx: 144, swayU: 0.055, swayV: 0.045, initProg: 0.56 },
  // 2: Bottom-Left framing lane (closest hero bokeh)
  { uStart: -0.36, uEnd: -1.02, vStart: -0.22, vEnd: -0.90, depth: 2.48, targetPx: 168, swayU: 0.050, swayV: 0.045, initProg: 0.40 },
  // 3: Bottom-Right framing lane (mid-near bokeh)
  { uStart: 1.00, uEnd: 0.34, vStart: -0.18, vEnd: -0.88, depth: 3.35, targetPx: 126, swayU: 0.055, swayV: 0.045, initProg: 0.72 },
  // 4: Right-margin sweeping lane (5th slot for puddle/rain_leaves/storm)
  { uStart: 0.96, uEnd: 0.44, vStart: 0.70, vEnd: -0.22, depth: 4.10, targetPx: 102, swayU: 0.065, swayV: 0.055, initProg: 0.34 },
  // 5: Left-margin sweeping lane (6th slot for rain_leaves/storm)
  { uStart: -0.44, uEnd: -0.98, vStart: 0.62, vEnd: -0.44, depth: 4.55, targetPx: 92, swayU: 0.065, swayV: 0.055, initProg: 0.64 },
  // 6: Upper canopy sweep lane (7th slot for storm)
  { uStart: 0.74, uEnd: -0.14, vStart: 0.94, vEnd: 0.46, depth: 4.95, targetPx: 84, swayU: 0.070, swayV: 0.045, initProg: 0.48 },
  // 7: Lower-left outer sweep
  { uStart: -0.18, uEnd: -0.86, vStart: -0.44, vEnd: -0.94, depth: 3.85, targetPx: 112, swayU: 0.055, swayV: 0.045, initProg: 0.18 },
  // 8: Bottom-Right hero close bokeh
  { uStart: 0.94, uEnd: 0.46, vStart: -0.34, vEnd: -0.92, depth: 2.45, targetPx: 174, swayU: 0.050, swayV: 0.040, initProg: 0.50 },
  // 9: Top-Left secondary bokeh
  { uStart: -0.42, uEnd: -0.96, vStart: 0.86, vEnd: 0.34, depth: 3.12, targetPx: 134, swayU: 0.055, swayV: 0.045, initProg: 0.76 },
  // 10: Far-near right edge
  { uStart: 0.92, uEnd: 0.54, vStart: 0.48, vEnd: -0.60, depth: 4.42, targetPx: 96, swayU: 0.060, swayV: 0.055, initProg: 0.28 },
  // 11: Far-near left edge
  { uStart: -0.54, uEnd: -0.94, vStart: 0.36, vEnd: -0.72, depth: 5.10, targetPx: 79, swayU: 0.065, swayV: 0.055, initProg: 0.68 },
]);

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

  // 1. Lighting Rig (Calibrated Warm Key vs Lavender-Azure Airy Shadow Fill & Controlled Ground Bounce)
  const keyLight = new THREE.DirectionalLight(0xfff4e4, 2.22);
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
  const hemiLight = new THREE.HemisphereLight(0x90aedc, 0x8c87a3, 0.86);
  const ambLight = new THREE.AmbientLight(0x8a9cc4, pmremGenerator ? 0.27 : 0.45);
  const pulseLight = new THREE.PointLight(0x7dd3fc, 0, 28, 1.4);
  pulseLight.position.set(0, 6, 2);
  scene.add(keyLight, hemiLight, ambLight, pulseLight);

  scene.fog = new THREE.FogExp2(0xdfe6f4, 0.0135);

  // 2. Gradient Sky Dome Shader (with Seamless Horizon Fog Band + Directional Mie Glow)
  const skyGeo = track(new THREE.SphereGeometry(115, 28, 18));
  const skyMat = track(new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(0x2866d2) },
      uMid: { value: new THREE.Color(0x8dc2f6) },
      uHor: { value: new THREE.Color(0xfaebde) },
      uFogColor: { value: new THREE.Color(0xdfe6f4) },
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

  // 6. Swirling 3D Falling Leaves / Snowflakes / Petals / Fireflies (with 5-Lobed Palmate Maple)
  const leafCount = isSoftware ? 75 : 220;
  let crispMapleTex = null;

  function drawNearBokehPath(ctx, type) {
    if (type === 'petal') {
      ctx.beginPath();
      ctx.moveTo(0, 88);
      ctx.bezierCurveTo(-80, 26, -74, -74, -8, -64);
      ctx.quadraticCurveTo(0, -48, 8, -64);
      ctx.bezierCurveTo(74, -74, 80, 26, 0, 88);
      ctx.closePath();
    } else if (type === 'crystal') {
      ctx.beginPath();
      ctx.moveTo(0, -94);
      ctx.lineTo(44, -18);
      ctx.lineTo(28, 64);
      ctx.lineTo(0, 94);
      ctx.lineTo(-28, 64);
      ctx.lineTo(-44, -18);
      ctx.closePath();
    } else if (type === 'ember' || type === 'firefly') {
      ctx.beginPath();
      ctx.moveTo(0, -88);
      ctx.bezierCurveTo(52, -30, 56, 36, 0, 86);
      ctx.bezierCurveTo(-56, 36, -52, -30, 0, -88);
      ctx.closePath();
    } else {
      // Ultra-crisp 5-lobed palmate Japanese/autumn maple silhouette with deep V-sinuses,
      // sharp serrated teeth and a slender gracefully curved petiole
      ctx.beginPath();
      // Lobe 1 (Central vertical apex)
      ctx.moveTo(0, -108);
      ctx.lineTo(10, -80);
      ctx.lineTo(19, -84);
      ctx.lineTo(20, -60);
      ctx.lineTo(29, -63);
      ctx.lineTo(21, -38);
      // Deep upper-right V-sinus
      ctx.lineTo(17, -23);
      // Lobe 2 (Upper-right sweeping serrated lobe)
      ctx.lineTo(47, -50);
      ctx.lineTo(48, -39);
      ctx.lineTo(68, -50);
      ctx.lineTo(64, -36);
      ctx.lineTo(98, -36);
      ctx.lineTo(72, -19);
      ctx.lineTo(78, -10);
      ctx.lineTo(52, -7);
      // Deep lower-right V-sinus
      ctx.lineTo(29, 6);
      // Lobe 3 (Lower-right sharp basal lobe)
      ctx.lineTo(60, 11);
      ctx.lineTo(54, 20);
      ctx.lineTo(74, 34);
      ctx.lineTo(46, 32);
      ctx.lineTo(45, 41);
      ctx.lineTo(22, 33);
      ctx.lineTo(8, 27);
      // Slender curved petiole (leaf stem)
      ctx.quadraticCurveTo(3.5, 62, 6.5, 100);
      ctx.lineTo(1.0, 102);
      ctx.quadraticCurveTo(-1.5, 62, -6, 27);
      // Lobe 4 (Lower-left sharp basal lobe)
      ctx.lineTo(-22, 33);
      ctx.lineTo(-45, 41);
      ctx.lineTo(-46, 32);
      ctx.lineTo(-74, 34);
      ctx.lineTo(-54, 20);
      ctx.lineTo(-60, 11);
      // Deep lower-left V-sinus
      ctx.lineTo(-29, 6);
      // Lobe 5 (Upper-left sweeping serrated lobe)
      ctx.lineTo(-52, -7);
      ctx.lineTo(-78, -10);
      ctx.lineTo(-72, -19);
      ctx.lineTo(-98, -36);
      ctx.lineTo(-64, -36);
      ctx.lineTo(-68, -50);
      ctx.lineTo(-48, -39);
      ctx.lineTo(-47, -50);
      // Deep upper-left V-sinus -> back to central apex
      ctx.lineTo(-17, -23);
      ctx.lineTo(-21, -38);
      ctx.lineTo(-29, -63);
      ctx.lineTo(-20, -60);
      ctx.lineTo(-19, -84);
      ctx.lineTo(-10, -80);
      ctx.closePath();
    }
  }

  function drawMapleVeins(ctx, { strokeColor = 'rgba(255, 250, 228, 0.78)', shadowColor = 'rgba(176, 56, 36, 0.24)', mainWidth = 3.2, subWidth = 1.65 } = {}) {
    const hubX = 0;
    const hubY = 22;
    const drawNetwork = (col, widthScale) => {
      ctx.strokeStyle = col;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // 5 primary radiating palmate veins + slender petiole midrib
      ctx.lineWidth = mainWidth * widthScale;
      ctx.beginPath();
      // Petiole rib
      ctx.moveTo(3.5, 97);
      ctx.quadraticCurveTo(1.2, 60, hubX, hubY);
      // Central primary vein
      ctx.moveTo(hubX, hubY);
      ctx.lineTo(0, -94);
      // Upper-right & upper-left primary veins
      ctx.moveTo(hubX, hubY);
      ctx.quadraticCurveTo(36, -6, 86, -31);
      ctx.moveTo(hubX, hubY);
      ctx.quadraticCurveTo(-36, -6, -86, -31);
      // Lower-right & lower-left basal veins
      ctx.moveTo(hubX, hubY);
      ctx.quadraticCurveTo(32, 24, 64, 30);
      ctx.moveTo(hubX, hubY);
      ctx.quadraticCurveTo(-32, 24, -64, 30);
      ctx.stroke();

      // Secondary pinnate lateral veinlets for sunlit backlit translucency
      ctx.lineWidth = subWidth * widthScale;
      ctx.beginPath();
      // Central lobe branches
      ctx.moveTo(0, -16); ctx.lineTo(17, -40);
      ctx.moveTo(0, -16); ctx.lineTo(-17, -40);
      ctx.moveTo(0, -44); ctx.lineTo(19, -66);
      ctx.moveTo(0, -44); ctx.lineTo(-19, -66);
      ctx.moveTo(0, -68); ctx.lineTo(12, -82);
      ctx.moveTo(0, -68); ctx.lineTo(-12, -82);
      // Upper side lobe branches
      ctx.moveTo(36, -6); ctx.lineTo(54, -36);
      ctx.moveTo(36, -6); ctx.lineTo(62, -9);
      ctx.moveTo(60, -19); ctx.lineTo(74, -40);
      ctx.moveTo(-36, -6); ctx.lineTo(-54, -36);
      ctx.moveTo(-36, -6); ctx.lineTo(-62, -9);
      ctx.moveTo(-60, -19); ctx.lineTo(-74, -40);
      // Basal lobe branches
      ctx.moveTo(34, 24); ctx.lineTo(54, 15);
      ctx.moveTo(34, 24); ctx.lineTo(44, 36);
      ctx.moveTo(-34, 24); ctx.lineTo(-54, 15);
      ctx.moveTo(-34, 24); ctx.lineTo(-44, 36);
      ctx.stroke();
    };
    drawNetwork(shadowColor, 1.38);
    drawNetwork(strokeColor, 1.0);
  }

  function getCrispMapleTexture() {
    if (crispMapleTex) return crispMapleTex;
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

      ctx.save();
      ctx.translate(cx, cy);
      // Luminous bright-neutral warm blade gradient so #E52D35 / #F56028 / #F8B03C instance hues stay vivid & translucent
      const bladeGrad = ctx.createRadialGradient(0, -8, 6, 0, 6, 114);
      bladeGrad.addColorStop(0.0, '#ffffff');
      bladeGrad.addColorStop(0.45, '#fff8f2');
      bladeGrad.addColorStop(0.82, '#ffece2');
      bladeGrad.addColorStop(1.0, '#f5d4c8');
      ctx.fillStyle = bladeGrad;
      drawNearBokehPath(ctx, 'maple');
      ctx.fill();

      // Delicate translucent warm edge definition (keeps 5-lobed teeth razor sharp without darkening)
      ctx.strokeStyle = 'rgba(214, 96, 72, 0.30)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Clip warm sunlit palmate venation neatly inside blade & petiole
      ctx.save();
      drawNearBokehPath(ctx, 'maple');
      ctx.clip();
      drawMapleVeins(ctx, {
        strokeColor: 'rgba(255, 252, 232, 0.80)',
        shadowColor: 'rgba(178, 62, 40, 0.24)',
        mainWidth: 3.1,
        subWidth: 1.6,
      });
      ctx.restore();
      ctx.restore();

      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = 4;
      if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      crispMapleTex = tex;
      return tex;
    } catch (_) {
      return null;
    }
  }

  function resolveLeafTexture(type) {
    if (type === 'maple') {
      const proc = getCrispMapleTexture();
      if (proc) return proc;
    }
    return worldTex && typeof worldTex.leafSprite === 'function' ? worldTex.leafSprite(type) : null;
  }

  // Enlarged 0.62 x 0.62 airborne leaf plane with 0.75-1.35x scale variety for unmistakable 5-lobed silhouettes at 1080p
  const leafGeo = track(new THREE.PlaneGeometry(0.62, 0.62));
  const leafMat = track(new THREE.MeshBasicMaterial({
    map: resolveLeafTexture('maple'),
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
  leafInst.frustumCulled = false;
  const leafData = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < leafCount; i++) {
    // Strictly weighted luminous 3-tier maple distribution:
    // 55% scarlet #E52D35 (0) / 28% tangerine #F56028 (1) / 17% amber-gold #F8B03C (2)
    const r = ((i * 0.61803398875) % 1 + 1) % 1;
    const colorTier = r < 0.55 ? 0 : (r < 0.83 ? 1 : 2);
    leafData.push({
      x: (Math.random() - 0.5) * 20.0,
      y: 0.35 + Math.random() * 8.4,
      z: -6.2 + Math.random() * 14.0,
      vx: -0.55 - Math.random() * 1.15,
      vy: -0.42 - Math.random() * 0.85,
      phase: Math.random() * Math.PI * 2,
      scale: 0.72 + Math.random() * 0.54, // natural 0.72..1.26x variety
      swingFreq: 1.15 + Math.random() * 1.15,
      swingAmp: 0.55 + Math.random() * 0.85,
      tumbleX: (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 1.25),
      tumbleY: (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 1.55),
      colorTier,
    });
  }
  const tmpInstLeafColor = new THREE.Color();
  const tmpInstWhite = new THREE.Color(0xffffff);
  const tmpDuskAmber = new THREE.Color(0xf8b03c);
  function refreshLeafColors(leafType, duskBoost = 0) {
    if (typeof leafInst.setColorAt !== 'function') return;
    const isMaple = leafType === 'maple';
    for (let i = 0; i < leafCount; i++) {
      if (isMaple) {
        const tier = leafData[i].colorTier;
        tmpInstLeafColor.setHex(MAPLE_LEAF_TIERS[tier % MAPLE_LEAF_TIERS.length]);
        if (duskBoost > 0.05 && tier === 1) {
          tmpInstLeafColor.lerp(tmpDuskAmber, duskBoost * 0.16);
        }
        leafInst.setColorAt(i, tmpInstLeafColor);
      } else {
        leafInst.setColorAt(i, tmpInstWhite);
      }
    }
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
  }
  refreshLeafColors('maple', 0);
  weatherParticlesGroup.add(leafInst);

  // 6b. Near-Lens Out-of-Focus Bokeh Flyby Leaves / Petals / Snowflakes (4-Quadrant Frustum Anchored)
  const nearFlybyCount = isSoftware ? 8 : 12;
  const nearLeafTexCache = new Map();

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
      } else if (key === 'maple') {
        // Luminous bright-neutral maple blade so per-instance #E52D35 / #F56028 / #F8B03C render pure & radiant
        const haloGrad = ctx.createRadialGradient(0, -10, 8, 0, 8, 108);
        haloGrad.addColorStop(0.0, '#fff7f0');
        haloGrad.addColorStop(0.60, '#ffdcd0');
        haloGrad.addColorStop(1.0, '#f5b8a8');

        const bodyGrad = ctx.createLinearGradient(0, -102, 0, 96);
        bodyGrad.addColorStop(0.0, '#ffffff');
        bodyGrad.addColorStop(0.50, '#fff6ee');
        bodyGrad.addColorStop(0.86, '#ffe4d8');
        bodyGrad.addColorStop(1.0, '#f5cfc0');

        // Pass 1: wide translucent shallow-DOF bokeh halo (scaled to 0.90 to prevent edge clipping)
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.10);
        ctx.scale(0.95, 0.95);
        ctx.globalAlpha = 0.36;
        applyBlur(9.5);
        ctx.fillStyle = haloGrad;
        drawNearBokehPath(ctx, 'maple');
        ctx.fill();
        ctx.restore();

        // Pass 2: soft-feathered 5-lobed palmate body preserving unmistakable sharp serrated silhouette & petiole
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.10);
        ctx.scale(0.86, 0.86);
        ctx.globalAlpha = 0.95;
        applyBlur(2.3);
        ctx.fillStyle = bodyGrad;
        drawNearBokehPath(ctx, 'maple');
        ctx.fill();

        // Pass 3: luminous backlit 5-vein palmate venation & petiole sheen
        ctx.globalAlpha = 0.68;
        applyBlur(1.4);
        drawMapleVeins(ctx, {
          strokeColor: 'rgba(255, 252, 232, 0.86)',
          shadowColor: 'rgba(182, 60, 38, 0.24)',
          mainWidth: 3.4,
          subWidth: 1.75,
        });
        applyBlur(0);
        ctx.restore();
      } else {
        const fills = {
          petal: ['#ffffff', '#ffe4f0', '#fbcfe8'],
          crystal: ['#f0f9ff', '#bae6fd', '#60a5fa'],
          ember: ['#fef9c3', '#fdba74', '#f97316'],
          firefly: ['#fff8d6', '#ffcb60', '#7affcc'],
        }[key] || ['#ffffff', '#fff2e8', '#ffd8c4'];

        const grad = ctx.createLinearGradient(0, -90, 0, 90);
        grad.addColorStop(0, fills[0]);
        grad.addColorStop(0.55, fills[1]);
        grad.addColorStop(1, fills[2]);

        // Pass 1: wide translucent shallow-DOF bokeh halo
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.12);
        ctx.scale(0.94, 0.94);
        ctx.globalAlpha = 0.36;
        applyBlur(10);
        ctx.fillStyle = grad;
        drawNearBokehPath(ctx, key);
        ctx.fill();
        ctx.restore();

        // Pass 2: soft-feathered core body
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.12);
        ctx.scale(0.86, 0.86);
        ctx.globalAlpha = 0.92;
        applyBlur(3.2);
        ctx.fillStyle = grad;
        drawNearBokehPath(ctx, key);
        ctx.fill();

        // Pass 3: subtle luminous central rib / bokeh sheen
        ctx.globalAlpha = 0.36;
        applyBlur(2.8);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -52);
        ctx.lineTo(0, 48);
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
  const nearLeafBokeh = new Float32Array(nearFlybyCount);
  const nearLeafAlphaAttr = new THREE.InstancedBufferAttribute(nearLeafAlphas, 1);
  const nearLeafTintAttr = new THREE.InstancedBufferAttribute(nearLeafTints, 3);
  const nearLeafBokehAttr = new THREE.InstancedBufferAttribute(nearLeafBokeh, 1);
  nearLeafGeo.setAttribute('aAlpha', nearLeafAlphaAttr);
  nearLeafGeo.setAttribute('aTint', nearLeafTintAttr);
  nearLeafGeo.setAttribute('aBokeh', nearLeafBokehAttr);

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
      uDuskGlow: { value: 0.0 },
      uBokehScale: { value: isSoftware ? 0.006 : 0.014 },
    },
    vertexShader: /* glsl */ `
      attribute float aAlpha;
      attribute vec3 aTint;
      attribute float aBokeh;
      varying vec2 vUv;
      varying float vAlpha;
      varying vec3 vTint;
      varying float vBokeh;
      void main() {
        vUv = uv;
        vAlpha = aAlpha;
        vTint = aTint;
        vBokeh = aBokeh;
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
      uniform float uDuskGlow;
      uniform float uBokehScale;
      varying vec2 vUv;
      varying float vAlpha;
      varying vec3 vTint;
      varying float vBokeh;
      void main() {
        vec4 tex;
        if (uHasMap > 0.5) {
          vec4 center = texture2D(uMap, vUv);
          float blurOff = clamp(vBokeh, 0.0, 1.0) * uBokehScale;
          if (blurOff > 0.0015) {
            vec4 b1 = texture2D(uMap, clamp(vUv + vec2(blurOff, blurOff), 0.0, 1.0));
            vec4 b2 = texture2D(uMap, clamp(vUv + vec2(-blurOff, blurOff), 0.0, 1.0));
            vec4 b3 = texture2D(uMap, clamp(vUv + vec2(blurOff, -blurOff), 0.0, 1.0));
            vec4 b4 = texture2D(uMap, clamp(vUv + vec2(-blurOff, -blurOff), 0.0, 1.0));
            vec4 halo = (b1 + b2 + b3 + b4) * 0.25;
            tex = mix(center, halo, clamp(vBokeh * 0.56, 0.0, 0.60));
            tex.a = max(tex.a, halo.a * (0.50 + 0.32 * vBokeh));
          } else {
            tex = center;
          }
          tex.rgb = pow(max(tex.rgb, vec3(0.0)), vec3(2.2));
        } else {
          float r = length((vUv - 0.5) * 2.0);
          float soft = 1.0 - smoothstep(0.25, 0.95, r);
          tex = vec4(vec3(0.95), soft);
        }
        float alpha = clamp(tex.a * vAlpha * uOpacity, 0.0, 0.92);
        if (alpha < 0.004) discard;
        // Luminous backlit translucency so near-lens scarlet/tangerine/amber leaves read vividly even at dusk/night
        vec3 baseCol = tex.rgb * vTint * uAmbientTint;
        vec3 sssGlow = vTint * (0.20 + uDuskGlow * 0.24) * smoothstep(0.10, 0.90, tex.a);
        float edgeGlow = smoothstep(0.18, 0.86, 1.0 - tex.a) * (0.14 + uDuskGlow * 0.34);
        vec3 col = baseCol + sssGlow + mix(vTint, vec3(1.0, 0.54, 0.16), 0.45) * edgeGlow;
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));

  const nearFlybyLeaves = new THREE.InstancedMesh(nearLeafGeo, nearLeafMat, nearFlybyCount);
  const nearLeafInst = nearFlybyLeaves;
  nearFlybyLeaves.name = 'nearFlybyLeaves';
  nearFlybyLeaves.frustumCulled = false;
  nearFlybyLeaves.renderOrder = 12;
  nearFlybyLeaves.visible = false;

  const nearFlybyData = [];
  const tmpLeafColor = new THREE.Color();
  const tmpLeafWhite = new THREE.Color(0xfffaf4);
  function refreshNearLeafTints(leafType) {
    const pal = NEAR_FLYBY_PALETTES[leafType] || NEAR_FLYBY_PALETTES.maple;
    const whiteBlend = leafType === 'maple' ? 0.05 : 0.28;
    for (let i = 0; i < nearFlybyCount; i++) {
      tmpLeafColor.setHex(pal[i % pal.length]);
      tmpLeafColor.lerp(tmpLeafWhite, whiteBlend);
      nearLeafTints[i * 3] = tmpLeafColor.r;
      nearLeafTints[i * 3 + 1] = tmpLeafColor.g;
      nearLeafTints[i * 3 + 2] = tmpLeafColor.b;
    }
    nearLeafTintAttr.needsUpdate = true;
  }

  for (let i = 0; i < nearFlybyCount; i++) {
    const lane = NEAR_QUADRANT_LANES[i % NEAR_QUADRANT_LANES.length];
    const depthNorm = Math.max(0, Math.min(1, (lane.depth - 2.4) / 2.8));
    const bokeh = Math.max(0.22, Math.min(1.0, 1.0 - depthNorm * 0.78));
    const item = {
      laneIdx: i % NEAR_QUADRANT_LANES.length,
      depth: lane.depth,
      targetPx: lane.targetPx,
      prog: lane.initProg,
      progRate: 0.072 + ((i * 0.019) % 0.068),
      rotZ: ((i * 1.17) % (Math.PI * 2)),
      spinZ: (i % 2 === 0 ? 1 : -1) * (0.65 + (i % 4) * 0.22),
      flutterFreq: 1.25 + (i % 5) * 0.26,
      phase: i * 1.43,
      bokeh,
      // Closer optical bokeh leaves slightly softer (0.64), mid-near crisper (0.86)
      baseAlpha: 0.64 + depthNorm * 0.22,
    };
    nearFlybyData.push(item);
    nearLeafAlphas[i] = item.baseAlpha;
    nearLeafBokeh[i] = item.bokeh;
  }
  nearLeafAlphaAttr.needsUpdate = true;
  nearLeafBokehAttr.needsUpdate = true;
  refreshNearLeafTints('maple');
  weatherParticlesGroup.add(nearFlybyLeaves);

  // 6c. Independent Dual-Tone 3-Depth GPU Bokeh Fireflies (Camera-Anchored 3-Tier Depth)
  // Strict Dual-Tone: 55% Warm Gold (#FFCB60 / #FFE488) + 45% Ice-Cyan Mint (#7AFFCC / #78EEFF)
  // 20% Near-Camera Soft Bokeh (2.6..6.2m, 30..58px) | 52% Midground Heroes (Y:0.7..5.4, Z:-5.5..4.5, 13..24px) | 28% Far Stardust (Z:-14..-5.5, 5..10px)
  const fireflyCount = isSoftware ? 56 : 72;
  // Near-camera bokeh orb tier removed: big floating discs in front of the lens read as lens dirt / particle soup
  const ffNearCount = 0;
  const ffMidCount = Math.round(fireflyCount * 0.60);
  const ffNearEnd = ffNearCount;
  const ffMidEnd = ffNearEnd + ffMidCount;
  const ffPositions = new Float32Array(fireflyCount * 3);
  const ffSeeds = new Float32Array(fireflyCount * 4);
  const ffMeta = new Float32Array(fireflyCount * 3);

  // Deterministic 16:9 perimeter & top/bottom framing anchors for Tier 0 near-camera bokeh orbs
  const nearFrameAnchors = [
    [-0.86,  0.66], [ 0.84,  0.62], [-0.88, -0.58], [ 0.86, -0.56],
    [-0.52,  0.76], [ 0.48,  0.78], [-0.54, -0.74], [ 0.50, -0.72],
    [-0.92,  0.14], [ 0.90, -0.10], [ 0.04,  0.80], [-0.14, -0.78],
    [-0.70,  0.42], [ 0.72,  0.34], [-0.72, -0.32], [ 0.70, -0.36],
    [-0.30,  0.72], [ 0.28, -0.74],
  ];

  const phiGold = 0.61803398875;
  const phiSilver = 0.75487766625;
  for (let i = 0; i < fireflyCount; i++) {
    let layer, x, y, z, sizeScale, localIdx;
    if (i < ffNearEnd) {
      // Tier 0 (~16%): Near-Camera Soft Bokeh Orbs anchored to camera frustum (depth 2.6m..6.2m)
      // Stored in position as (u0, v0, depth0)
      layer = 0.0;
      localIdx = i;
      const anchor = nearFrameAnchors[localIdx % nearFrameAnchors.length];
      const jitterU = (((localIdx * 0.371) % 1) - 0.5) * 0.14;
      const jitterV = (((localIdx * 0.529) % 1) - 0.5) * 0.12;
      x = Math.max(-1.02, Math.min(1.02, anchor[0] + jitterU));
      y = Math.max(-0.90, Math.min(0.90, anchor[1] + jitterV));
      z = 2.6 + ((localIdx * phiGold) % 1) * 3.6; // strictly 2.6m..6.2m in front of camera
      sizeScale = 0.86 + ((localIdx * phiSilver) % 1) * 0.42;
    } else if (i < ffMidEnd) {
      // Tier 1 (~54%): Midground Hero Fireflies (street/canal/canopy/lanterns: Y in [0.7, 5.4], Z in [-5.5, +4.5])
      // Stored in position as (normX in [-1, 1], y0, z0)
      layer = 1.0;
      localIdx = i - ffNearEnd;
      const uNorm = ((localIdx + 0.5) / Math.max(1, ffMidCount)) * 2.0 - 1.0;
      const jitter = (((localIdx * phiGold) % 1) - 0.5) * (1.4 / Math.max(1, ffMidCount));
      x = Math.max(-1.0, Math.min(1.0, uNorm + jitter));
      y = 0.7 + ((localIdx * phiGold) % 1) * 4.7;     // strictly [0.7, 5.4]
      z = -5.5 + ((localIdx * phiSilver) % 1) * 10.0; // strictly [-5.5, +4.5]
      sizeScale = 0.82 + (((localIdx * 0.413) % 1)) * 0.44;
    } else {
      // Tier 2 (~30%): Far Background Stardust above distant eaves/canopies (Z in [-14.0, -5.5])
      layer = 2.0;
      localIdx = i - ffMidEnd;
      const farTotal = Math.max(1, fireflyCount - ffMidEnd);
      const uNorm = ((localIdx + 0.5) / farTotal) * 2.0 - 1.0;
      x = Math.max(-1.0, Math.min(1.0, uNorm + (((localIdx * phiGold) % 1) - 0.5) * 0.08));
      y = 1.8 + ((localIdx * phiGold) % 1) * 5.8;     // [1.8, 7.6] above rooftops & canopies
      z = -14.0 + ((localIdx * phiSilver) % 1) * 8.5; // strictly [-14.0, -5.5]
      sizeScale = 0.78 + (((localIdx * 0.389) % 1)) * 0.44;
    }
    ffPositions[i * 3] = x;
    ffPositions[i * 3 + 1] = y;
    ffPositions[i * 3 + 2] = z;

    // Independent phase, slow breathing freq (0.22..0.40 Hz -> rad/s), gentle drift speed, size multiplier
    const breathHz = 0.22 + ((i * phiSilver) % 1) * 0.18;
    ffSeeds[i * 4] = ((i * 2.39996323) % (Math.PI * 2));
    ffSeeds[i * 4 + 1] = breathHz * Math.PI * 2.0;
    ffSeeds[i * 4 + 2] = 0.16 + ((i * 0.293) % 1) * 0.24;
    ffSeeds[i * 4 + 3] = sizeScale;

    // Quasi-random dual-tone assignment guaranteeing exact 60% Warm Gold + 40% Ice-Cyan Mint in EVERY depth tier
    ffMeta[i * 3] = layer;
    ffMeta[i * 3 + 1] = ((localIdx * phiGold + layer * 0.19) % 1.0);
    ffMeta[i * 3 + 2] = ((localIdx * phiSilver + layer * 0.31) % 1.0);
  }

  const fireflyGeo = track(new THREE.BufferGeometry());
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(ffPositions, 3));
  fireflyGeo.setAttribute('aSeed', new THREE.BufferAttribute(ffSeeds, 4));
  fireflyGeo.setAttribute('aMeta', new THREE.BufferAttribute(ffMeta, 3));

  const tmpRendererSize = new THREE.Vector2(1920, 1080);
  let cachedCssHeight = 1080;
  let gpuMaxPointSize = isSoftware ? 96.0 : 144.0;
  try {
    const glCtx = renderer && typeof renderer.getContext === 'function' ? renderer.getContext() : null;
    if (glCtx && typeof glCtx.getParameter === 'function' && glCtx.ALIASED_POINT_SIZE_RANGE) {
      const ptRange = glCtx.getParameter(glCtx.ALIASED_POINT_SIZE_RANGE);
      if (ptRange && ptRange.length >= 2 && Number.isFinite(ptRange[1]) && ptRange[1] >= 32) {
        gpuMaxPointSize = Math.min(isSoftware ? 96.0 : 160.0, ptRange[1]);
      }
    }
  } catch (_) {}

  function readViewportMetrics() {
    let cssH = cachedCssHeight;
    let dpr = 1.0;
    if (renderer && typeof renderer.getSize === 'function') {
      try {
        renderer.getSize(tmpRendererSize);
        if (Number.isFinite(tmpRendererSize.y) && tmpRendererSize.y >= 180) {
          cssH = tmpRendererSize.y;
          cachedCssHeight = cssH;
        }
      } catch (_) {}
    }
    if (renderer && typeof renderer.getPixelRatio === 'function') {
      try {
        const pr = renderer.getPixelRatio();
        if (Number.isFinite(pr) && pr > 0) dpr = Math.min(2.0, Math.max(0.5, pr));
      } catch (_) {}
    }
    const viewportScale = Math.min(1.6, Math.max(0.55, cssH / 1080.0));
    return { cssH, dpr, viewportScale };
  }

  const initVp = readViewportMetrics();
  const fireflyMat = track(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uCamPos: { value: new THREE.Vector3(0, 4.9, 12.0) },
      uCamRight: { value: new THREE.Vector3(1, 0, 0) },
      uCamUp: { value: new THREE.Vector3(0, 1, 0) },
      uCamFwd: { value: new THREE.Vector3(0, 0, -1) },
      uTanHalfFov: { value: Math.tan(18 * (Math.PI / 180)) },
      uAspect: { value: 16 / 9 },
      uCamDistMid: { value: 12.5 },
      uCamDistFar: { value: 21.5 },
      uHalfWAtMid: { value: 10.5 },
      uHalfWAtFar: { value: 16.5 },
      uWindDrift: { value: 0 },
      uViewportScale: { value: initVp.viewportScale },
      uDpr: { value: initVp.dpr },
      uMaxPointSize: { value: gpuMaxPointSize },
      uWarmRatio: { value: 0.55 },
      uIntensity: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      attribute vec4 aSeed;
      attribute vec3 aMeta;
      uniform float uTime;
      uniform vec3 uCamPos;
      uniform vec3 uCamRight;
      uniform vec3 uCamUp;
      uniform vec3 uCamFwd;
      uniform float uTanHalfFov;
      uniform float uAspect;
      uniform float uCamDistMid;
      uniform float uCamDistFar;
      uniform float uHalfWAtMid;
      uniform float uHalfWAtFar;
      uniform float uWindDrift;
      uniform float uViewportScale;
      uniform float uDpr;
      uniform float uMaxPointSize;
      uniform float uWarmRatio;
      varying float vLayer;
      varying float vBreath;
      varying float vWarm;
      varying float vHueVar;
      varying float vEdgeFade;

      void main() {
        float phase = aSeed.x;
        float freq = aSeed.y;
        float spd = aSeed.z;
        float sizeScale = aSeed.w;
        float layer = aMeta.x;
        float tone = aMeta.y;
        float hueVar = aMeta.z;

        // Smooth slow-rhythm breathing pulse (0.22-0.40 Hz) keeping rich frame-to-frame visibility
        float s = clamp(0.5 + 0.5 * sin(uTime * freq + phase), 0.0, 1.0);
        float breath = 0.05 + 0.95 * pow(max(s, 0.0001), 3.2);

        vec3 pos;
        float cssDia;
        float edgeFade = 1.0;

        if (layer < 0.5) {
          // Tier 0 (~20%): Near-Camera Soft Bokeh Orbs anchored in camera frustum (2.6m..6.2m)
          float depth0 = clamp(position.z, 2.6, 6.2);
          float depth = clamp(depth0 + sin(uTime * 0.24 + phase * 0.91) * 0.32, 2.6, 6.2);
          float parallaxU = -uCamPos.x * (0.042 / max(depth, 2.2)) - uWindDrift * 0.014;
          float driftU = sin(uTime * (0.22 + spd * 0.35) + phase) * 0.075
                       + cos(uTime * (0.37 + spd * 0.28) + phase * 1.63) * 0.035;
          float u = mod(position.x + driftU + parallaxU + 1.12, 2.24) - 1.12;
          float driftV = sin(uTime * (0.28 + spd * 0.32) + phase * 1.37) * 0.075
                       + cos(uTime * (0.18 + spd * 0.22) + phase * 2.07) * 0.035;
          float v = clamp(position.y + driftV, -0.94, 0.94);

          float halfH = depth * uTanHalfFov;
          float halfW = halfH * uAspect;
          pos = uCamPos + uCamFwd * depth + uCamRight * (u * halfW) + uCamUp * (v * halfH);

          // 1080p visual diameter strictly 30-58px scaled smoothly by proximity
          cssDia = clamp(42.0 * sizeScale * (4.20 / max(depth, 2.2)) * (0.90 + 0.14 * breath), 30.0, 58.0);

          float centerDist = length(vec2(u / 0.34, v / 0.34));
          float centerMask = mix(0.26, 1.0, smoothstep(0.55, 1.25, centerDist));
          float uvFade = (1.0 - smoothstep(0.92, 1.12, abs(u))) * (1.0 - smoothstep(0.84, 1.00, abs(v)));
          edgeFade = uvFade * centerMask;
        } else if (layer < 1.5) {
          // Tier 1 (~52%): Midground Hero Fireflies (Y in [0.7, 5.4], Z in [-5.5, +4.5])
          float w1 = 0.26 + spd * 0.42;
          float w2 = 0.49 + spd * 0.54;
          float driftX = sin(uTime * w1 + phase) * 0.54
                       + cos(uTime * w2 + phase * 1.73) * 0.22
                       + uWindDrift * 0.56;
          float driftY = sin(uTime * (0.34 + spd * 0.40) + phase * 1.37) * 0.28
                       + cos(uTime * (0.19 + spd * 0.26) + phase * 2.13) * 0.14;
          float driftZ = cos(uTime * (0.28 + spd * 0.38) + phase * 0.89) * 0.32;

          float halfSpan = uHalfWAtMid;
          float span = max(halfSpan * 2.0, 1.0);
          float baseX = position.x * halfSpan;
          float relX = mod(baseX + driftX - uCamPos.x + halfSpan, span) - halfSpan;
          float safeZ = min(position.z + driftZ, uCamPos.z - 2.4);
          pos = vec3(uCamPos.x + relX, clamp(position.y + driftY, 0.70, 5.40), safeZ);

          edgeFade = 1.0 - smoothstep(max(0.5, halfSpan - 3.2), halfSpan, abs(relX));
          cssDia = 11.0 * sizeScale * (0.88 + 0.16 * breath);
        } else {
          // Tier 2 (~28%): Far Background Stardust above distant eaves/canopies (Z in [-14.0, -5.5])
          float w1 = 0.22 + spd * 0.32;
          float driftX = sin(uTime * w1 + phase) * 0.48 + uWindDrift * 0.30;
          float driftY = sin(uTime * (0.28 + spd * 0.30) + phase * 1.41) * 0.24;
          float driftZ = cos(uTime * (0.22 + spd * 0.28) + phase * 0.93) * 0.26;

          float halfSpan = uHalfWAtFar;
          float span = max(halfSpan * 2.0, 1.0);
          float baseX = position.x * halfSpan;
          float relX = mod(baseX + driftX - uCamPos.x + halfSpan, span) - halfSpan;
          float safeZ = min(position.z + driftZ, uCamPos.z - 4.0);
          pos = vec3(uCamPos.x + relX, clamp(position.y + driftY, 1.60, 7.80), safeZ);

          edgeFade = 1.0 - smoothstep(max(0.5, halfSpan - 3.6), halfSpan, abs(relX));
          cssDia = 5.6 * sizeScale * (0.88 + 0.16 * breath);
        }

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        float dist = max(-mvPosition.z, 1.0);

        if (layer >= 0.5 && layer < 1.5) {
          float perspRatio = clamp(uCamDistMid / dist, 0.75, 1.42);
          cssDia = clamp(cssDia * perspRatio, 7.0, 15.0);
          edgeFade *= smoothstep(1.2, 2.8, -mvPosition.z);
        } else if (layer >= 1.5) {
          float perspRatio = clamp(uCamDistFar / dist, 0.75, 1.32);
          cssDia = clamp(cssDia * perspRatio, 3.5, 7.5);
          edgeFade *= smoothstep(2.0, 4.5, -mvPosition.z);
        }

        float minPx = layer < 0.5 ? 14.0 : (layer < 1.5 ? 4.0 : 2.5);
        gl_PointSize = clamp(cssDia * uViewportScale * uDpr, minPx, uMaxPointSize);

        vLayer = layer;
        vBreath = breath;
        // Crisp 55% Warm Gold vs 45% Ice-Cyan Mint split (zero muddy intermediate band)
        vWarm = 1.0 - smoothstep(max(0.01, uWarmRatio - 0.008), min(0.99, uWarmRatio + 0.008), tone);
        vHueVar = hueVar;
        vEdgeFade = clamp(edgeFade, 0.0, 1.0);

        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying float vLayer;
      varying float vBreath;
      varying float vWarm;
      varying float vHueVar;
      varying float vEdgeFade;

      void main() {
        vec2 p = (gl_PointCoord - 0.5) * 2.0;
        float r2 = dot(p, p);
        if (r2 > 1.0) discard;
        float r = sqrt(r2);

        // High-chroma linear dual-tone fantasy palette (zero desaturated white blowout under ACES + Bloom):
        // 55% Saturated Warm Gold (#FFCB60 / #FFA834) with golden-amber core (#FFE488)
        vec3 warmHalo = mix(vec3(1.000, 0.480, 0.035), vec3(1.000, 0.650, 0.095), vHueVar);
        vec3 warmCore = vec3(1.000, 0.805, 0.240);
        // Secondary tone: natural yellow-green firefly bioluminescence (replaces the ice-cyan mint)
        vec3 greenHalo = mix(vec3(0.560, 0.820, 0.080), vec3(0.740, 0.900, 0.150), vHueVar);
        vec3 greenCore = vec3(0.900, 1.000, 0.500);

        vec3 haloCol = mix(greenHalo, warmHalo, vWarm);
        vec3 coreCol = mix(greenCore, warmCore, vWarm);

        vec3 col;
        float alpha;
        if (vLayer < 0.5) {
          // Tier 0 (20%): Pure saturated creamy radial-Gaussian near-camera bokeh orbs (no white core!)
          float gauss = exp(-r2 * 2.6);
          float velvet = exp(-r2 * 1.25) * (1.0 - smoothstep(0.45, 1.0, r));
          float edgeSoft = 1.0 - smoothstep(0.68, 1.0, r);
          float shape = mix(velvet, gauss, 0.52) * edgeSoft;
          col = haloCol * mix(0.88, 1.04, gauss);
          alpha = shape * mix(0.32, 0.48, vBreath);
        } else if (vLayer < 1.5) {
          // Tier 1 (52%): Midground Hero Fireflies (compact color-tinted core + vibrant dual-tone outer halo)
          float core = exp(-r2 * 28.0);
          float satRing = exp(-r2 * 4.0);
          float outerHalo = exp(-r * 2.3) * (1.0 - smoothstep(0.60, 1.0, r));
          float edgeSoft = 1.0 - smoothstep(0.76, 1.0, r);
          float shape = clamp(core * 0.72 + satRing * 0.78 + outerHalo * 0.52, 0.0, 1.0) * edgeSoft;
          col = mix(haloCol * 1.02, coreCol * 1.08, clamp(core * 0.82, 0.0, 0.82));
          alpha = shape * vBreath;
        } else {
          // Tier 2 (28%): Far Background Saturated Warm-Gold / Ice-Cyan Stardust
          float core = exp(-r2 * 20.0);
          float halo = exp(-r2 * 3.4) * (1.0 - smoothstep(0.66, 1.0, r));
          float edgeSoft = 1.0 - smoothstep(0.78, 1.0, r);
          float shape = clamp(core * 0.72 + halo * 0.68, 0.0, 1.0) * edgeSoft;
          col = mix(haloCol * 0.96, coreCol * 1.02, core * 0.58);
          alpha = shape * mix(0.10, 0.80, vBreath);
        }

        float finalAlpha = clamp(alpha * uIntensity * vEdgeFade, 0.0, 1.0);
        if (finalAlpha < 0.003) discard;

        gl_FragColor = vec4(col, finalAlpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));

  const ambientFireflies = new THREE.Points(fireflyGeo, fireflyMat);
  ambientFireflies.name = 'ambientFireflies';
  ambientFireflies.frustumCulled = false;
  ambientFireflies.renderOrder = 11;
  ambientFireflies.visible = false;
  scene.add(ambientFireflies);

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

  // 7b. Lightweight Soft Volumetric God Rays (22°-28° Inclined Fresnel-Feathered Additive Shafts)
  const godRayGroup = new THREE.Group();
  godRayGroup.name = 'volumetricGodRays';
  const godRaySpecsAll = [
    { offsetX: -14.8, y: 7.4, z: -3.8, width: 5.4, height: 18.8, tiltDeg: 24.5, alpha: 0.145, phase: 0.2, freq: 16.0 },
    { offsetX: -7.0,  y: 7.9, z: -6.2, width: 6.4, height: 20.2, tiltDeg: 26.8, alpha: 0.132, phase: 1.7, freq: 13.5 },
    { offsetX: 0.6,   y: 7.6, z: -4.4, width: 5.8, height: 19.4, tiltDeg: 23.0, alpha: 0.150, phase: 3.1, freq: 18.0 },
    { offsetX: 8.6,   y: 8.0, z: -6.8, width: 6.8, height: 20.5, tiltDeg: 27.6, alpha: 0.128, phase: 4.5, freq: 14.5 },
    { offsetX: 15.8,  y: 7.3, z: -3.2, width: 5.2, height: 18.2, tiltDeg: 22.4, alpha: 0.135, phase: 5.4, freq: 17.0 },
    { offsetX: -2.8,  y: 8.2, z: -9.4, width: 8.0, height: 21.8, tiltDeg: 25.8, alpha: 0.108, phase: 2.4, freq: 11.5 },
  ];
  const godRayCount = isSoftware ? 4 : godRaySpecsAll.length;
  const godRaySpecs = godRaySpecsAll.slice(0, godRayCount);
  const godRayGeo = track(new THREE.PlaneGeometry(1, 1, 1, 1));
  const godRayMetaArr = new Float32Array(godRayCount * 4);
  const godRayMetaAttr = new THREE.InstancedBufferAttribute(godRayMetaArr, 4);
  godRayGeo.setAttribute('aRayMeta', godRayMetaAttr);
  for (let i = 0; i < godRayCount; i++) {
    const sp = godRaySpecs[i];
    godRayMetaArr[i * 4] = sp.phase;
    godRayMetaArr[i * 4 + 1] = sp.alpha;
    godRayMetaArr[i * 4 + 2] = sp.freq;
    godRayMetaArr[i * 4 + 3] = 1.0;
  }
  godRayMetaAttr.needsUpdate = true;

  const godRayMat = track(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.0 },
      uFlash: { value: 0.0 },
      uColorTop: { value: new THREE.Color(0xfff4e0) },
      uColorBot: { value: new THREE.Color(0xe6efff) },
    },
    vertexShader: /* glsl */ `
      attribute vec4 aRayMeta;
      varying vec2 vUv;
      varying vec4 vRayMeta;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        vRayMeta = aRayMeta;
        #ifdef USE_INSTANCING
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vec3 wn = mat3(modelMatrix) * (mat3(instanceMatrix) * normal);
        #else
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vec3 wn = mat3(modelMatrix) * normal;
        #endif
        vWorldPos = wp.xyz;
        float wnLen = length(wn);
        vWorldNormal = wnLen > 1e-4 ? (wn / wnLen) : vec3(0.0, 0.0, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform float uFlash;
      uniform vec3 uColorTop;
      uniform vec3 uColorBot;
      varying vec2 vUv;
      varying vec4 vRayMeta;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        float phase = vRayMeta.x;
        float baseAlpha = vRayMeta.y;
        float rayFreq = vRayMeta.z;
        float wrapFade = vRayMeta.w;

        // Soft Fresnel view-angle fade so grazing views never reveal flat geometry edges
        vec3 toCam = cameraPosition - vWorldPos;
        float camDist = length(toCam);
        vec3 viewDir = camDist > 1e-4 ? (toCam / camDist) : vec3(0.0, 0.0, 1.0);
        float ndv = abs(dot(normalize(vWorldNormal), viewDir));
        float fresnelSoft = pow(clamp(ndv, 0.0, 1.0), 0.85);

        // Smooth horizontal bell falloff reaching zero slope at left/right boundaries
        float dx = abs(vUv.x - 0.5) * 2.0;
        float horizMask = pow(clamp(1.0 - dx, 0.0, 1.0), 2.15);

        // Delicate volumetric light striations resembling canopy / Gothic tracery shafts
        float drift = uTime * 0.11 + phase;
        float stria = 0.72
          + 0.18 * sin(vUv.x * rayFreq + drift * 1.35)
          + 0.10 * cos(vUv.x * (rayFreq * 0.53) - drift * 0.85 + phase);

        // Feathered upper entry and smooth downward misty dissolution
        float topFade = smoothstep(1.0, 0.74, vUv.y);
        float botFade = smoothstep(0.0, 0.28, vUv.y);
        float atten = 0.34 + 0.66 * pow(clamp(vUv.y, 0.0, 1.0), 0.76);
        float vertMask = topFade * botFade * atten;

        float dust = 0.92 + 0.08 * sin(vUv.y * 11.5 - uTime * 0.36 + phase * 2.7);
        float breath = 0.88 + 0.12 * sin(uTime * 0.42 + phase * 1.9);

        float alpha = horizMask * vertMask * fresnelSoft * stria * dust * breath * baseAlpha * wrapFade * uIntensity;
        alpha = clamp(alpha, 0.0, 0.22);
        if (alpha < 0.002) discard;

        vec3 col = mix(uColorBot, uColorTop, smoothstep(0.14, 0.88, vUv.y));
        col += vec3(0.55, 0.72, 0.96) * uFlash * 0.32;

        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));

  const godRayInst = new THREE.InstancedMesh(godRayGeo, godRayMat, godRayCount);
  godRayInst.name = 'volumetricGodRayShafts';
  godRayInst.frustumCulled = false;
  godRayInst.renderOrder = 7;
  godRayGroup.add(godRayInst);
  scene.add(godRayGroup);

  // 8. Post-Processing Composer (Hardware Ultra Bloom vs Software direct)
  let composer = null;
  let bloomPass = null;
  if (
    !isSoftware
    && renderer
    && typeof renderer.getSize === 'function'
    && typeof renderer.getRenderTarget === 'function'
    && typeof renderer.setRenderTarget === 'function'
  ) {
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
    // Smoothly interpolated scalars passed to every scene's update() & getEnvironmentInfo()
    sunFactor: 1,
    duskFactor: 0,
    nightFactor: 0,
    moonFactor: TIME_PRESETS.dawn.moonAlpha,
    rainIntensity: 0,
    fogDensity: 0,
    fogFactor: 0,
    windStrength: 0.22,
    windFactor: 0.22,
    wetness: 0,
    puddleLevel: 0,
    rainRippleTime: 0,
    flybyWeight: 0.22,
    fireflyIntensity: 0,
    fireflyWindDrift: 0,
    godRayIntensity: 0.48,
    godRayTiltSign: 1.0,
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
  const tmpNearDusk = new THREE.Color(0xfff0dc);
  const tmpNearNight = new THREE.Color(0xd2dff7);
  const tmpNearTint = new THREE.Color();
  const tmpLeafDayCol = new THREE.Color(0xffffff);
  const tmpLeafDuskCol = new THREE.Color(0xfff1de);
  const tmpLeafNightCol = new THREE.Color(0xcbd9f4);
  const tmpLeafAmbient = new THREE.Color(0xffffff);
  const tmpRayDawnTop = new THREE.Color(0xfff4e0);
  const tmpRayDawnBot = new THREE.Color(0xe6efff);
  const tmpRayDuskTop = new THREE.Color(0xffb46e);
  const tmpRayDuskBot = new THREE.Color(0xf2907a);
  const tmpRayNightTop = new THREE.Color(0x9bc2ff);
  const tmpRayNightBot = new THREE.Color(0x5d84d6);
  const tmpRayTop = new THREE.Color();
  const tmpRayBot = new THREE.Color();
  const tmpLowMistCol = new THREE.Color();
  const tmpLowMistHi = new THREE.Color();
  const tmpGlowDir = new THREE.Vector3(-0.56, 0.24, -0.79).normalize();
  const curSunPos = new THREE.Vector3(-18, 20, 14);
  const curSunDir = new THREE.Vector3(-18, 20, 14).normalize();
  const tmpSunPos = new THREE.Vector3();
  const camPos = new THREE.Vector3(0, 4.9, 12.0);
  const camRight = new THREE.Vector3(1, 0, 0);
  const camUp = new THREE.Vector3(0, 1, 0);
  const camFwd = new THREE.Vector3(0, 0, -1);
  const camQuat = new THREE.Quaternion();
  const tmpSpinQuat = new THREE.Quaternion();
  const tmpEuler = new THREE.Euler();
  const fallbackLookMat = new THREE.Matrix4().lookAt(
    new THREE.Vector3(0, 4.9, 12.0),
    new THREE.Vector3(0, 2.1, 0),
    new THREE.Vector3(0, 1, 0)
  );
  const fallbackCamQuat = new THREE.Quaternion().setFromRotationMatrix(fallbackLookMat);

  function clamp01(v) {
    if (!Number.isFinite(v)) return 0;
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function resolveCameraFrame(safeCamX, cameraPosArg = null) {
    // Support explicit cameraPos ({x,y,z} / Vector3) or scalar camZ, live Three.js camera, or fallback camZ = 12
    if (typeof cameraPosArg === 'number' && Number.isFinite(cameraPosArg)) {
      camPos.set(safeCamX, 4.9, cameraPosArg);
    } else if (cameraPosArg && typeof cameraPosArg === 'object') {
      const px = Number.isFinite(cameraPosArg.x) ? cameraPosArg.x : safeCamX;
      const py = Number.isFinite(cameraPosArg.y) ? cameraPosArg.y : 4.9;
      const pz = Number.isFinite(cameraPosArg.z) ? cameraPosArg.z : 12.0;
      camPos.set(px, py, pz);
    } else if (
      camera && camera.position
      && Number.isFinite(camera.position.x)
      && Number.isFinite(camera.position.y)
      && Number.isFinite(camera.position.z)
    ) {
      camPos.copy(camera.position);
    } else {
      camPos.set(safeCamX, 4.9, 12.0);
    }

    if (
      camera && camera.quaternion
      && Number.isFinite(camera.quaternion.x)
      && Number.isFinite(camera.quaternion.y)
      && Number.isFinite(camera.quaternion.z)
      && Number.isFinite(camera.quaternion.w)
      && camera.quaternion.lengthSq() > 1e-6
    ) {
      camQuat.copy(camera.quaternion).normalize();
    } else {
      camQuat.copy(fallbackCamQuat);
    }
    camRight.set(1, 0, 0).applyQuaternion(camQuat).normalize();
    camUp.set(0, 1, 0).applyQuaternion(camQuat).normalize();
    camFwd.set(0, 0, -1).applyQuaternion(camQuat).normalize();

    const fovDeg = (camera && Number.isFinite(camera.fov) && camera.fov > 5 && camera.fov < 140) ? camera.fov : 36;
    const aspect = (camera && Number.isFinite(camera.aspect) && camera.aspect > 0.2 && camera.aspect < 6) ? camera.aspect : (16 / 9);
    const tanHalfFov = Math.tan(fovDeg * 0.5 * (Math.PI / 180));
    return { fovDeg, aspect, tanHalfFov };
  }

  function resolveEnvKey(timeKey = state.timeKey, isInterior = state.isInterior) {
    if (isInterior) return 'interior';
    const tp = TIME_PRESETS[timeKey] || TIME_PRESETS.dawn;
    return tp.envKey || 'dawn';
  }

  function computeTargetMoonFactor(tp, mp) {
    if (state.isInterior) return 0.0;
    const phaseLum = Math.max(0.08, 1.0 - clamp01((mp.offset || 0) / 1.65) * 0.88);
    return clamp01((tp.moonAlpha || 0) * phaseLum * (1.0 - state.fogDensity * 0.55));
  }

  function computeTargetWetness(wm) {
    if (state.isInterior) return 0.0;
    const base = Number.isFinite(wm.wetness) ? wm.wetness : (wm.rain > 0.05 ? Math.min(0.95, 0.55 + wm.rain * 0.40) : 0.0);
    return clamp01(base);
  }

  function computeTargetPuddleLevel(wm) {
    if (state.isInterior) return 0.0;
    const base = Number.isFinite(wm.puddleLevel) ? wm.puddleLevel : (wm.rain > 0.05 ? Math.min(0.92, 0.45 + wm.rain * 0.46) : 0.0);
    return clamp01(base);
  }

  function computeTargetFireflyIntensity(wm) {
    if (state.isInterior) return 0.0;
    // One motivated particle type per scene: fireflies belong to firefly biomes only,
    // appear after sunset, and vanish in rain / storm.
    if ((state.leafType || 'maple') !== 'firefly') return 0.0;
    const timeWeight = Math.max(state.nightFactor * 0.92, state.duskFactor * 0.55);
    if (timeWeight <= 0.01) return 0.0;
    const wetAtten = clamp01(1.0 - state.rainIntensity * 1.6 - (wm.storm || 0));
    return clamp01(timeWeight * wetAtten);
  }

  function computeTargetFireflyWarmRatio() {
    // 65% warm gold + 35% soft yellow-green bioluminescence
    return 0.65;
  }

  // One motivated particle type per scene for the instanced fall layer (leaves / petals / snow / motes).
  // Interiors render none here: dust motes inside the window light shafts are owned by the engine.
  function computeLeafRatio(wm) {
    if (state.isInterior) return 0.0;
    const lt = state.leafType || 'maple';
    const raining = state.rainIntensity > 0.05 || (wm.rain || 0) > 0.05;
    if (lt === 'firefly') return 0.0;
    if (lt === 'snow') return Math.min(1.0, 0.55 + (wm.storm || 0) * 0.35 + state.windStrength * 0.1);
    if (lt === 'crystal' || lt === 'ember') {
      if (raining) return 0.0;
      return state.nightFactor > 0.3 ? 0.45 : 0.25;
    }
    if (raining) {
      // Rain owns the frame; only the explicit rain + leaves weather keeps a sparse wind-blown scatter by day
      return (state.weatherKey === 'rain_leaves' && state.nightFactor < 0.5) ? 0.2 : 0.0;
    }
    const duskLift = state.weatherKey === 'clear' ? state.duskFactor * 0.08 : 0.0;
    return Math.min(0.6, (wm.leaves || 0) * 0.9 + duskLift) * (1.0 - clamp01(state.nightFactor) * 0.6);
  }

  function computeTargetGodRayIntensity(wm) {
    if (state.isInterior) {
      // Subtle clerestory / cathedral window light shafts indoors
      const baseInt = 0.34 + state.duskFactor * 0.14 + state.fogDensity * 0.12;
      return clamp01(baseInt * (1.0 - (wm.storm || 0) * 0.25));
    }
    const lt = state.leafType || 'maple';
    const dawnBase = state.sunFactor * 0.48;
    const duskBase = state.duskFactor * 0.72;
    const nightBase = state.nightFactor * (0.20 + state.moonFactor * 0.36);
    const timeBase = Math.max(dawnBase, duskBase, nightBase);
    const fogCatch = state.fogDensity * 0.44;
    const canopyLift = (lt === 'firefly' || lt === 'petal' || lt === 'maple') ? 0.08 : 0.0;
    // Sun shafts need a sun: overcast rain / storm veils them almost completely
    const overcastVeil = Math.max(0.0, 1.0 - state.rainIntensity * 1.6 - (wm.storm || 0));
    return clamp01((timeBase + fogCatch + canopyLift) * 0.7 * overcastVeil);
  }

  function computeTargetEnvIntensity(tp) {
    if (state.isInterior) {
      const baseInt = tp.interiorEnvInt ?? 0.45;
      return Math.min(0.6, Math.max(0.3, baseInt));
    }
    const baseExt = tp.envInt ?? 0.80;
    // Wet cobbles/puddles/slate roofs gain crisp specular reflection lift under rain/puddle weather
    const wetSpecBoost = state.wetness * (tp.envKey === 'night' ? 0.14 : 0.12);
    if (tp.envKey === 'night') {
      // Preserve crisp cold-blue rim highlights at night (lifted subtly when wet or during lightning)
      return Math.min(0.76, baseExt + wetSpecBoost) + state.lightningFlash * 0.22;
    }
    // Gentle weather-fog softening balanced with wet specular gain, safely below whiteout ceiling
    const fogSoften = tp.envKey === 'sunset' ? state.fogDensity * 0.08 : state.fogDensity * 0.14;
    return Math.min(0.95, Math.max(0.34, baseExt - fogSoften + wetSpecBoost)) + state.lightningFlash * 0.16;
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
    const lt = state.leafType || 'maple';
    // Same particle as the fall layer, so only for clear-weather maple / petal scenes; gone at night
    if (state.weatherKey !== 'clear') return 0.0;
    if (lt !== 'maple' && lt !== 'petal') return 0.0;
    return (0.42 + state.duskFactor * 0.12) * (1.0 - clamp01(state.nightFactor) * 0.9);
  }

  const tmpOvercastKey = new THREE.Color(0xc6cedc);
  const tmpOvercastSky = new THREE.Color(0x8e9bb4);
  const tmpOvercastGnd = new THREE.Color(0x3e4250);

  function applySkyFogLights(tp, wm, effLerp, camX = 0) {
    const intProfile = INTERIOR_LIGHT_PROFILES[state.timeKey] || INTERIOR_LIGHT_PROFILES.dawn;

    // Sky & Fog interpolation (Seamless Horizon Band + Aerial Perspective)
    tmpTop.setHex(tp.skyTop); tmpMid.setHex(tp.skyMid); tmpHor.setHex(tp.skyHor);
    tmpFog.setHex(tp.fogCol);
    if (state.fogDensity > 0.02) {
      tmpWeatherFog.setHex(tp.fogTint ?? (state.nightFactor > 0.5 ? 0x2a3f6b : 0xe3e9f6));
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
    // Under wet/puddle/rain weather, slightly temper harsh diffuse contrast while PMREM specular lifts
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
      // Overcast rain: the sun is veiled (weak, desaturated key), the cool grey sky becomes the soft fill
      const overcast = clamp01(state.rainIntensity * 1.2);
      if (overcast > 0.001) {
        tmpSun.lerp(tmpOvercastKey, overcast * 0.5);
        tmpHS.lerp(tmpOvercastSky, overcast * 0.6);
        tmpHG.lerp(tmpOvercastGnd, overcast * 0.6);
      }
      targetKeyInt = tp.sunInt * (1 - state.fogDensity * 0.30) * (1.0 - overcast * 0.72) + state.lightningFlash * 3.8;
      targetHemiInt = tp.hemiInt * (1.0 + overcast * 0.25);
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

  function syncGodRayVisuals(tp, elapsed, effLerp, camX) {
    const targetSign = (tp.sunPos && tp.sunPos[0] > 0) ? -1.0 : 1.0;
    state.godRayTiltSign += (targetSign - state.godRayTiltSign) * effLerp;
    const effectiveInt = state.godRayIntensity * (0.35 + 0.65 * Math.abs(state.godRayTiltSign));
    godRayGroup.visible = effectiveInt > 0.015;
    if (!godRayGroup.visible) return;

    tmpRayTop.copy(tmpRayDawnTop);
    tmpRayBot.copy(tmpRayDawnBot);
    if (state.duskFactor > 0.01) {
      tmpRayTop.lerp(tmpRayDuskTop, clamp01(state.duskFactor));
      tmpRayBot.lerp(tmpRayDuskBot, clamp01(state.duskFactor));
    }
    if (state.nightFactor > 0.01) {
      tmpRayTop.lerp(tmpRayNightTop, clamp01(state.nightFactor));
      tmpRayBot.lerp(tmpRayNightBot, clamp01(state.nightFactor));
    }
    const u = godRayMat.uniforms;
    u.uTime.value = elapsed;
    u.uIntensity.value = effectiveInt;
    u.uFlash.value = state.lightningFlash;
    u.uColorTop.value.copy(tmpRayTop);
    u.uColorBot.value.copy(tmpRayBot);

    const span = 38.0;
    const halfSpan = span * 0.5;
    const widthScale = state.isInterior ? 0.72 : 1.0;
    const heightScale = state.isInterior ? 0.84 : 1.0;
    const zScale = state.isInterior ? 0.65 : 1.0;
    const zShift = state.isInterior ? -1.0 : 0.0;

    for (let i = 0; i < godRayCount; i++) {
      const sp = godRaySpecs[i];
      const rawX = sp.offsetX - camX * 0.16;
      const relX = ((((rawX + halfSpan) % span) + span) % span) - halfSpan;
      const driftX = Math.sin(elapsed * 0.14 + sp.phase) * 0.42;
      const wrapFade = clamp01((halfSpan - Math.abs(relX)) / 4.2);
      godRayMetaArr[i * 4 + 3] = wrapFade;

      const tiltRad = sp.tiltDeg * (Math.PI / 180) * state.godRayTiltSign;
      dummy.position.set(camX + relX + driftX, sp.y, sp.z * zScale + zShift);
      dummy.rotation.set(-0.08, 0, tiltRad);
      dummy.scale.set(sp.width * widthScale, sp.height * heightScale, 1);
      dummy.updateMatrix();
      godRayInst.setMatrixAt(i, dummy.matrix);
    }
    godRayInst.instanceMatrix.needsUpdate = true;
    godRayMetaAttr.needsUpdate = true;
  }

  function syncFireflyVisuals(clampDt, elapsed, camX, camFrame = null) {
    const activeFF = state.isInterior ? 0.0 : state.fireflyIntensity;
    ambientFireflies.visible = activeFF > 0.015;
    if (!ambientFireflies.visible) return;

    const frame = camFrame || resolveCameraFrame(camX, null);
    const vp = readViewportMetrics();
    const camDistMid = Math.max(5.5, Math.abs(camPos.z - (-0.5)));
    const camDistFar = Math.max(9.0, Math.abs(camPos.z - (-9.5)));
    const halfWAtMid = Math.min(22.0, Math.max(7.5, camDistMid * frame.tanHalfFov * frame.aspect * 1.15));
    const halfWAtFar = Math.min(28.0, Math.max(11.0, camDistFar * frame.tanHalfFov * frame.aspect * 1.10));

    state.fireflyWindDrift += clampDt * (0.08 + state.windStrength * 0.22);
    const u = fireflyMat.uniforms;
    u.uTime.value = elapsed;
    u.uCamPos.value.copy(camPos);
    u.uCamRight.value.copy(camRight);
    u.uCamUp.value.copy(camUp);
    u.uCamFwd.value.copy(camFwd);
    u.uTanHalfFov.value = frame.tanHalfFov;
    u.uAspect.value = frame.aspect;
    u.uCamDistMid.value = camDistMid;
    u.uCamDistFar.value = camDistFar;
    u.uHalfWAtMid.value = halfWAtMid;
    u.uHalfWAtFar.value = halfWAtFar;
    u.uWindDrift.value = state.fireflyWindDrift;
    u.uViewportScale.value = vp.viewportScale;
    u.uDpr.value = vp.dpr;
    u.uMaxPointSize.value = gpuMaxPointSize;
    u.uWarmRatio.value = computeTargetFireflyWarmRatio();
    u.uIntensity.value = activeFF;
  }

  function syncNearFlybyVisuals(clampDt, elapsed, wm, camFrame) {
    const activeFlyby = state.isInterior ? 0 : state.flybyWeight;
    nearLeafInst.visible = activeFlyby > 0.015;
    if (!nearLeafInst.visible) return;

    const isSnowScene = state.leafType === 'snow';
    const isStormFlyby = state.weatherKey === 'storm';
    const isRainLeavesFlyby = state.weatherKey === 'rain_leaves';
    const isPuddleFlyby = state.weatherKey === 'puddle';
    const isWindyFlyby = state.rainIntensity > 0.22 || (wm && wm.storm > 0.5);

    // Guarantee stable 4-7 visible near-lens bokeh leaves in rain_leaves / storm / puddle
    let targetSlots;
    if (isStormFlyby) targetSlots = 7;
    else if (isRainLeavesFlyby) targetSlots = 6;
    else if (isPuddleFlyby) targetSlots = 5;
    else if (state.weatherKey === 'drizzle' || state.weatherKey === 'fog') targetSlots = 4;
    else targetSlots = 2;
    const activeNearCount = Math.max(1, Math.min(nearFlybyCount, targetSlots));
    nearLeafInst.count = activeNearCount;

    const speedMult = (isStormFlyby ? 1.55 : (isRainLeavesFlyby ? 1.15 : (isPuddleFlyby ? 0.85 : 0.65))) * (isSnowScene ? 0.72 : 1.0);
    const opacityFloor = (isStormFlyby || isRainLeavesFlyby) ? 0.90 : (isPuddleFlyby ? 0.84 : 0.66);
    nearLeafMat.uniforms.uOpacity.value = Math.min(0.94, Math.max(opacityFloor * clamp01(activeFlyby * 1.35), activeFlyby * 0.92));
    nearLeafMat.uniforms.uDuskGlow.value = state.leafType === 'maple' ? clamp01(state.duskFactor) : 0.0;

    tmpNearTint.copy(tmpNearBase);
    if (state.duskFactor > 0.02) tmpNearTint.lerp(tmpNearDusk, clamp01(state.duskFactor) * 0.55);
    if (state.nightFactor > 0.02) tmpNearTint.lerp(tmpNearNight, clamp01(state.nightFactor) * 0.34);
    if (state.lightningFlash > 0.01) tmpNearTint.lerp(tmpRainFlash, Math.min(1, state.lightningFlash * 0.42));
    nearLeafMat.uniforms.uAmbientTint.value.copy(tmpNearTint);

    // Effective blade fill ratio inside 256x256 canvas is ~0.78 -> exact 75..180px visual leaf diameter at 1080p
    const leafCanvasFill = state.leafType === 'maple' ? 0.78 : 0.74;
    const smooth01 = (e0, e1, x) => {
      const t = clamp01((x - e0) / Math.max(1e-4, e1 - e0));
      return t * t * (3 - 2 * t);
    };

    for (let i = 0; i < activeNearCount; i++) {
      const d = nearFlybyData[i];
      const lane = NEAR_QUADRANT_LANES[d.laneIdx];
      d.prog += d.progRate * speedMult * clampDt;
      if (d.prog >= 1.0) {
        d.prog -= Math.floor(d.prog);
        d.phase += 1.6180339;
        d.rotZ += 1.05;
      }

      const p = d.prog;
      const swayArg = elapsed * d.flutterFreq + d.phase;
      const camParallaxU = Math.sin(camPos.x * 0.11 + d.phase) * 0.035;
      const u = lane.uStart + (lane.uEnd - lane.uStart) * p + Math.sin(swayArg) * lane.swayU + camParallaxU;
      const v = lane.vStart + (lane.vEnd - lane.vStart) * p + Math.cos(swayArg * 0.85) * lane.swayV;
      const depth = Math.max(2.4, Math.min(5.2, d.depth + Math.sin(swayArg * 0.45) * 0.14));

      const halfH = depth * camFrame.tanHalfFov;
      const halfW = halfH * camFrame.aspect;
      dummy.position
        .copy(camPos)
        .addScaledVector(camFwd, depth)
        .addScaledVector(camRight, u * halfW)
        .addScaledVector(camUp, v * halfH);

      // Expressive face-on shallow-DOF 3D flutter (bounded tilt so 5-lobed silhouette never collapses edge-on)
      const tiltScale = isWindyFlyby ? 1.0 : 0.85;
      const pitch = Math.sin(swayArg) * 0.34 * tiltScale;
      const yaw = Math.cos(swayArg * 0.82) * 0.38 * tiltScale;
      const roll = d.rotZ + elapsed * d.spinZ * (isWindyFlyby ? 1.15 : 0.72);
      tmpEuler.set(pitch, yaw, roll);
      tmpSpinQuat.setFromEuler(tmpEuler);
      dummy.quaternion.copy(camQuat).multiply(tmpSpinQuat);

      // Exact FOV-invariant 1080p visual size (75..168px for maple; capped <= 86px for delicate petals)
      const viewHeightAtDepth = 2.0 * halfH;
      const effTargetPx = state.leafType === 'petal' ? Math.min(d.targetPx, 86) : d.targetPx;
      const worldSize = (effTargetPx / (1080.0 * leafCanvasFill)) * viewHeightAtDepth;
      dummy.scale.set(worldSize, worldSize, 1);
      dummy.updateMatrix();
      nearLeafInst.setMatrixAt(i, dummy.matrix);

      // Smooth lane entry/exit fade + respectful hero-portrait center protection
      const fadeIn = smooth01(0.0, 0.12, p);
      const fadeOut = 1.0 - smooth01(0.88, 1.0, p);
      const centerDist = Math.hypot(u / 0.30, (v + 0.04) / 0.34);
      const centerClear = 0.18 + 0.82 * smooth01(0.62, 1.24, centerDist);
      nearLeafAlphas[i] = d.baseAlpha * fadeIn * fadeOut * centerClear;
    }
    nearLeafInst.instanceMatrix.needsUpdate = true;
    nearLeafAlphaAttr.needsUpdate = true;
  }

  function setTime(key) {
    if (TIME_PRESETS[key]) {
      state.timeKey = key;
      syncEnvironmentTexture(false);
      if (state.leafType === 'maple') {
        const tp = TIME_PRESETS[key];
        refreshLeafColors('maple', tp.duskFactor || 0);
      }
    }
  }
  function cycleMoon() {
    state.moonIdx = (state.moonIdx + 1) % MOON_PHASES.length;
    return MOON_PHASES[state.moonIdx];
  }
  function setWeather(key) {
    const norm = normalizeWeatherKey(key);
    if (norm) {
      state.weatherKey = norm;
      const wm = WEATHER_MODES[norm] || WEATHER_MODES.clear;
      // Gently kick puddle state above UI active threshold on entering wet mode while preserving smooth ramp
      const nextPuddle = computeTargetPuddleLevel(wm);
      if (!state.isInterior && nextPuddle > 0.05 && state.puddleLevel < 0.055) {
        state.puddleLevel = 0.06;
      }
    }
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
    leafMat.map = resolveLeafTexture(state.leafType);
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
      ambientFireflies.visible = false;
    }

    if (!keepUserOverride) {
      if (TIME_PRESETS[defaultTime]) state.timeKey = defaultTime;
      const normW = normalizeWeatherKey(defaultWeather);
      if (normW) state.weatherKey = normW;
    }

    const tpNow = TIME_PRESETS[state.timeKey] || TIME_PRESETS.dawn;
    refreshLeafColors(state.leafType, tpNow.duskFactor || 0);

    const hardCut = !keepUserOverride || prevInterior !== state.isInterior || prevTime !== state.timeKey || prevWeather !== state.weatherKey;
    syncEnvironmentTexture(hardCut);

    if (hardCut) {
      const tp = TIME_PRESETS[state.timeKey] || TIME_PRESETS.dawn;
      const wm = WEATHER_MODES[state.weatherKey] || WEATHER_MODES.clear;
      const mp = MOON_PHASES[state.moonIdx] || MOON_PHASES[0];
      state.sunFactor = tp.sunFactor;
      state.duskFactor = tp.duskFactor;
      state.nightFactor = tp.nightFactor;
      state.rainIntensity = wm.rain;
      state.fogDensity = wm.fog;
      state.fogFactor = wm.fog;
      state.windStrength = wm.wind;
      state.windFactor = wm.wind;
      state.moonFactor = computeTargetMoonFactor(tp, mp);
      state.wetness = computeTargetWetness(wm);
      state.puddleLevel = computeTargetPuddleLevel(wm);
      state.flybyWeight = computeTargetFlybyWeight();
      state.fireflyIntensity = computeTargetFireflyIntensity(wm);
      state.godRayIntensity = computeTargetGodRayIntensity(wm);
      state.godRayTiltSign = (tp.sunPos && tp.sunPos[0] > 0) ? -1.0 : 1.0;
      const initCamX = (camera && camera.position && Number.isFinite(camera.position.x)) ? camera.position.x : 0;
      const initCamFrame = resolveCameraFrame(initCamX, null);
      applySkyFogLights(tp, wm, 1.0, initCamX);
      syncLowMistVisuals(0, 0, 1.0, initCamX);
      syncGodRayVisuals(tp, 0, 1.0, initCamX);
      syncFireflyVisuals(0, 0, initCamX, initCamFrame);
      syncNearFlybyVisuals(0, 0, wm, initCamFrame);
    }
  }
  function triggerPulse({ color = 0x7dd3fc, intensity = 5.5, x = 0, y = 4, z = 1 } = {}) {
    pulseLight.color.setHex(color);
    pulseLight.position.set(x, y, z);
    state.pulseIntensity = intensity;
  }

  function update(dt, elapsed, camX = 0, cameraPos = null) {
    const clampDt = (Number.isFinite(dt) && dt > 0) ? Math.min(dt, 0.08) : 0;
    const safeElapsed = Number.isFinite(elapsed) ? elapsed : 0;
    const safeCamX = Number.isFinite(camX) ? camX : 0;
    const camFrame = resolveCameraFrame(safeCamX, cameraPos);

    if (state.autoCycle) {
      state.autoPhase = (state.autoPhase + clampDt * 0.045) % 3;
      const idx = Math.floor(state.autoPhase);
      state.timeKey = idx === 0 ? 'dawn' : idx === 1 ? 'dusk' : 'night';
    }

    const tp = TIME_PRESETS[state.timeKey] || TIME_PRESETS.dawn;
    const wm = WEATHER_MODES[state.weatherKey] || WEATHER_MODES.clear;
    const mp = MOON_PHASES[state.moonIdx] || MOON_PHASES[0];

    const lerpK = clampDt > 0 ? (1 - Math.exp(-clampDt * 3.2)) : 0;
    const wetLerpK = clampDt > 0 ? (1 - Math.exp(-clampDt * 2.6)) : 0;
    state.sunFactor += (tp.sunFactor - state.sunFactor) * lerpK;
    state.duskFactor += (tp.duskFactor - state.duskFactor) * lerpK;
    state.nightFactor += (tp.nightFactor - state.nightFactor) * lerpK;
    state.rainIntensity += (wm.rain - state.rainIntensity) * lerpK;
    state.fogDensity += (wm.fog - state.fogDensity) * lerpK;
    state.fogFactor = state.fogDensity;
    state.windStrength += (wm.wind - state.windStrength) * lerpK;
    state.windFactor = state.windStrength;
    state.moonFactor += (computeTargetMoonFactor(tp, mp) - state.moonFactor) * lerpK;
    state.wetness += (computeTargetWetness(wm) - state.wetness) * wetLerpK;
    state.puddleLevel += (computeTargetPuddleLevel(wm) - state.puddleLevel) * wetLerpK;
    state.flybyWeight += (computeTargetFlybyWeight() - state.flybyWeight) * lerpK;
    state.fireflyIntensity += (computeTargetFireflyIntensity(wm) - state.fireflyIntensity) * lerpK;
    state.godRayIntensity += (computeTargetGodRayIntensity(wm) - state.godRayIntensity) * lerpK;

    // Monotonically advancing raindrop ripple clock for engine puddle/wet-ground shaders
    const rippleRate = state.isInterior ? 0.25 : (0.55 + state.rainIntensity * 1.45 + state.puddleLevel * 0.35);
    state.rainRippleTime += clampDt * rippleRate;

    // Storm lightning flash + thunder callback
    if (wm.storm > 0.5) {
      if (safeElapsed >= state.nextLightningAt) {
        state.lightningFlash = 1.0;
        state.nextLightningAt = safeElapsed + 5.0 + Math.random() * 6.5;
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
    applySkyFogLights(tp, wm, lerpK, safeCamX);

    if (state.pulseIntensity > 0.01) {
      state.pulseIntensity = Math.max(0, state.pulseIntensity - clampDt * 3.0);
      pulseLight.intensity = state.pulseIntensity;
    } else {
      pulseLight.intensity = 0;
    }

    // Moon & Stars
    moonMesh.position.x = safeCamX + 13;
    moonMat.uniforms.uPhaseOffset.value = mp.offset;
    moonMat.uniforms.uOpacity.value = tp.moonAlpha * (1.0 - state.fogDensity * 0.65);
    starMat.opacity = tp.starAlpha * (1.0 - state.fogDensity * 0.85) * (0.85 + 0.15 * Math.sin(safeElapsed * 1.8));
    stars.position.x = safeCamX;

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
        if (arr[idx + 1] < -0.5 || arr[idx] < safeCamX - 28 || arr[idx] > safeCamX + 34) {
          arr[idx] = safeCamX + (Math.random() - 0.32) * 54;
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

    // Swirling 3D Falling Leaves / Snow / Petals / Fireflies
    // Calm/dusk breeze: slow "falling-leaf pendulum" 3-axis 3D tumble;
    // Rain/storm wind: 25°-45° oblique aerodynamic drift
    const isFirefly = state.leafType === 'firefly' || state.leafType === 'ember' || state.leafType === 'crystal';
    const leafRatio = computeLeafRatio(wm);
    const activeCount = Math.floor(leafCount * leafRatio);
    leafInst.count = activeCount;
    leafInst.visible = activeCount > 0;
    if (activeCount > 0) {
      if (isFirefly) {
        leafMat.color.setHex(0xffffff);
      } else {
        tmpLeafAmbient.copy(tmpLeafDayCol);
        if (state.duskFactor > 0.02) tmpLeafAmbient.lerp(tmpLeafDuskCol, clamp01(state.duskFactor) * 0.56);
        // Natural moonlight atmospheric integration so night leaves never read like flat bright 2D cutouts
        if (state.nightFactor > 0.02) tmpLeafAmbient.lerp(tmpLeafNightCol, clamp01(state.nightFactor) * 0.52);
        if (state.nightFactor > 0.35) tmpLeafAmbient.multiplyScalar(1.0 - clamp01(state.nightFactor) * 0.16);
        leafMat.color.copy(tmpLeafAmbient);
      }

      const isWindyLeaves = state.rainIntensity > 0.22 || wm.storm > 0.5;
      const windT = clamp01((state.windStrength - 0.35) / 0.65);
      const leafSlantRad = (25 + windT * 20) * (Math.PI / 180); // 25°-45° oblique wind flight
      const sinLeafSlant = Math.sin(leafSlantRad);
      const cosLeafSlant = Math.cos(leafSlantRad);
      const maxLeafZ = Math.min(8.4, camPos.z - 3.6);
      const minLeafZ = Math.min(-6.4, maxLeafZ - 9.8);
      const leafZSpan = Math.max(6.0, maxLeafZ - minLeafZ);

      for (let i = 0; i < activeCount; i++) {
        const d = leafData[i];
        if (isFirefly) {
          d.x += Math.sin(safeElapsed * 0.8 + d.phase) * clampDt * 0.7;
          d.y += Math.cos(safeElapsed * 1.1 + d.phase * 1.3) * clampDt * 0.45;
          if (d.y < 0.4) d.y = 0.6;
          if (d.y > 7.5) d.y = 7.0;
        } else if (isWindyLeaves) {
          const speed = (1.85 + state.windStrength * 3.2) * (0.78 + (d.scale - 0.72) * 0.34);
          d.x += (-speed * sinLeafSlant + Math.sin(safeElapsed * 2.2 + d.phase) * 0.72) * clampDt;
          d.y += (-speed * cosLeafSlant + Math.cos(safeElapsed * 1.9 + d.phase) * 0.32) * clampDt;
          if (d.y < -0.2 || Math.abs(d.x - safeCamX) > 13.5) {
            d.x = safeCamX + (Math.random() - 0.28) * 22.0;
            d.y = 7.4 + Math.random() * 3.6;
            d.z = minLeafZ + Math.random() * leafZSpan;
          }
        } else {
          // Graceful falling-leaf pendulum glide in calm clear/dusk breeze
          const pendArg = safeElapsed * d.swingFreq + d.phase;
          const glideStall = 0.42 + 0.52 * Math.abs(Math.sin(pendArg));
          d.x += (d.vx * (0.26 + state.windStrength * 0.85) + Math.cos(pendArg) * d.swingAmp * 1.12) * clampDt;
          d.y += d.vy * (glideStall + state.windStrength * 0.30) * clampDt;
          if (d.y < -0.2 || Math.abs(d.x - safeCamX) > 13.0) {
            d.x = safeCamX + (Math.random() - 0.35) * 21.0;
            d.y = 7.4 + Math.random() * 3.4;
            d.z = minLeafZ + Math.random() * leafZSpan;
          }
        }
        dummy.position.set(d.x, d.y, d.z);
        if (isFirefly) {
          const pulse = (0.55 + 0.45 * Math.sin(safeElapsed * 3.6 + d.phase)) * d.scale * 0.52;
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(pulse);
        } else if (isWindyLeaves) {
          dummy.rotation.set(
            safeElapsed * d.tumbleX * 1.45 + d.phase,
            safeElapsed * d.tumbleY * 1.75 + d.phase,
            Math.sin(safeElapsed * 2.6 + d.phase) * 1.15
          );
          dummy.scale.setScalar(d.scale);
        } else {
          const pendArg = safeElapsed * d.swingFreq + d.phase;
          dummy.rotation.set(
            Math.sin(pendArg) * 0.78 + safeElapsed * d.tumbleX * 0.32,
            safeElapsed * d.tumbleY * 0.52 + Math.cos(pendArg * 0.72) * 0.64,
            Math.cos(pendArg) * 0.66
          );
          dummy.scale.setScalar(d.scale);
        }
        dummy.updateMatrix();
        leafInst.setMatrixAt(i, dummy.matrix);
      }
      leafInst.instanceMatrix.needsUpdate = true;
    }

    // Near-Lens Out-of-Focus Bokeh Hero Leaves (4-Quadrant Camera-Frustum Anchored)
    syncNearFlybyVisuals(clampDt, safeElapsed, wm, camFrame);

    // Independent GPU Dual-Tone 3-Depth Bokeh Fireflies (60% Warm Gold + 40% Ice-Cyan Mint)
    syncFireflyVisuals(clampDt, safeElapsed, safeCamX, camFrame);

    // Ground Mist Ribbons (Harmonized with FogExp2 Horizon Tint)
    const mistOp = (state.isInterior ? state.fogDensity * 0.12 : state.fogDensity * 0.24);
    mistGroup.visible = mistOp > 0.01;
    if (mistGroup.visible) {
      mistMat.opacity = mistOp;
      mistMat.color.copy(scene.fog.color).lerp(tmpMistLight, 0.24);
      for (const m of mistSprites) {
        m.sp.position.x = safeCamX + (((m.baseX + safeElapsed * m.speed * (1 + state.windStrength) + 30) % 60) - 30);
      }
    }

    // 2-Layer Custom GLSL FBM Low Ground Flowing Mist (y = 0.18 ~ 1.65, exterior & waterfront)
    syncLowMistVisuals(clampDt, safeElapsed, lerpK, safeCamX);

    // Soft Volumetric God Rays (22°-28° inclined Fresnel shafts following camX)
    syncGodRayVisuals(tp, safeElapsed, lerpK, safeCamX);

    if (bloomPass) {
      bloomPass.strength = tp.bloom + state.lightningFlash * 0.35;
    }

    return {
      timeOfDay: state.timeKey,
      sunFactor: state.sunFactor,
      duskFactor: state.duskFactor,
      nightFactor: state.nightFactor,
      moonFactor: state.moonFactor,
      sunDir: curSunDir,
      sunColor: keyLight.color,
      weather: state.weatherKey,
      rainIntensity: state.rainIntensity,
      fogDensity: state.fogDensity,
      fogFactor: state.fogFactor,
      windStrength: state.windStrength,
      windFactor: state.windFactor,
      wetness: state.wetness,
      puddleLevel: state.puddleLevel,
      rainRippleTime: state.rainRippleTime,
      fireflyIntensity: state.fireflyIntensity,
      godRayIntensity: state.godRayIntensity,
      lightningFlash: state.lightningFlash,
      moonPhase: mp.id,
      envKey: state.envKey,
      envIntensity: state.envIntensity,
    };
  }

  function resize(w, h) {
    if (composer) composer.setSize(w, h);
    if (bloomPass) bloomPass.setSize(w, h);
    if (Number.isFinite(h) && h >= 180) {
      cachedCssHeight = h;
    }
    if (fireflyMat && fireflyMat.uniforms) {
      const vp = readViewportMetrics();
      if (fireflyMat.uniforms.uViewportScale) fireflyMat.uniforms.uViewportScale.value = vp.viewportScale;
      if (fireflyMat.uniforms.uDpr) fireflyMat.uniforms.uDpr.value = vp.dpr;
    }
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
      timeOfDay: state.timeKey,
      weather: state.weatherKey,
      isInterior: state.isInterior,
      sunFactor: state.sunFactor,
      duskFactor: state.duskFactor,
      nightFactor: state.nightFactor,
      moonFactor: state.moonFactor,
      lightningFlash: state.lightningFlash,
      rainIntensity: state.rainIntensity,
      fogDensity: state.fogDensity,
      fogFactor: state.fogFactor,
      windStrength: state.windStrength,
      windFactor: state.windFactor,
      wetness: state.wetness,
      puddleLevel: state.puddleLevel,
      rainRippleTime: state.rainRippleTime,
      fireflyIntensity: state.fireflyIntensity,
      godRayIntensity: state.godRayIntensity,
    };
  }

  function dispose() {
    if (scene && activeEnvTexture && scene.environment === activeEnvTexture) {
      scene.environment = null;
    }
    activeEnvTexture = null;
    for (const obj of [
      keyLight, hemiLight, ambLight, pulseLight,
      skyDome, moonMesh, stars, weatherParticlesGroup,
      ambientFireflies, mistGroup, lowMistGroup, godRayGroup,
    ]) {
      if (obj && obj.parent) {
        try { obj.parent.remove(obj); } catch (_) {}
      }
    }
    for (const rt of pmremCache.values()) {
      try { rt.dispose(); } catch (_) {}
    }
    pmremCache.clear();
    if (pmremGenerator) {
      try { pmremGenerator.dispose(); } catch (_) {}
      pmremGenerator = null;
    }
    if (crispMapleTex) {
      try { crispMapleTex.dispose(); } catch (_) {}
      crispMapleTex = null;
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
