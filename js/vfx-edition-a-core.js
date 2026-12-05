/* ============================================================================
   《转生千金》方案 A 全套战斗特效 · 插件化核心底座 (js/vfx-edition-a-core.js)
   导出：window.VfxEditionAFull（兼容 CommonJS module.exports）
   逻辑画布：640×360（16:9 高清展示，自动适配任意分辨率目标 Canvas）

   架构特性：
   1. 48 并发 PixelFX 精灵槽位 + 640 粒子池 + 离屏 _scratchCache（直接复用全局 window.PixelFX，安全兜底零报错）
   2. 补齐全部 27/27 PixelFX 零裁边 PFX_BOUNDS 包围盒
   3. 24 套高饱和明亮宝石色板（原有 14 套 + 扩展 10 套，严禁暗黑脏灰）
   4. 原版 8 招（tri_prism_ice / starfrost_scatter / raging_surge / water_cleave /
      frost_thorn_field / steel_ice_curtain / sword_send_slash / wind_afterimage）
      及 ice_crystal 完整内置，支持外部 Pack 动态注册与同名覆盖
   5. 插件注册机制 registerPack(packName, skillsMetaArray, handlersMap, extraAliases)
      与现役 / V3.1 全技能别名解析器 resolveSkillId(rawId)
   6. 升级版运行时 kit 工具箱：归一化入参 o、spawnPfx(flipX/angle/palette/layer)、
      多色矢量图层覆写、任意 spriteId 残像、3 种新增粒子形态('cross'/'petal'/'ringlet')
      及统一生命周期自定义绘制层 kit.addCustomDrawable(layer, obj)
   ============================================================================ */
(function (global) {
  'use strict';

  const LOGICAL_W = 640;
  const LOGICAL_H = 360;
  const MAX_PFX_SLOTS = 48;
  const MAX_PARTICLES = 640;
  const MAX_AFTERIMAGE_CACHE = 160;

  /* -------------------- 24 套宝石明亮色板（原有 14 套 + 扩展 10 套） -------------------- */
  const PALETTES = {
    // 原有 14 套核心明亮色板
    ice:          ['#1E40AF', '#1658EB', '#0284C7', '#0EA5E9', '#38BDF8', '#7DD3FC', '#E0F7FF', '#FFFFFF'],
    iceGold:      ['#1658EB', '#0284C7', '#0EA5E9', '#38BDF8', '#67E8F9', '#FDE68A', '#FEF9C3', '#FFFFFF'],
    water:        ['#0369A1', '#0284C7', '#0EA5E9', '#06B6D4', '#22D3EE', '#67E8F9', '#CFFAFE', '#FFFFFF'],
    slash:        ['#1D4ED8', '#0284C7', '#0EA5E9', '#38BDF8', '#67E8F9', '#E0F9FF', '#FFFFFF'],
    slashGold:    ['#1658EB', '#0EA5E9', '#38BDF8', '#67E8F9', '#FDE68A', '#FEF9C3', '#FFFFFF'],
    slashWind:    ['#047857', '#059669', '#10B981', '#2DD4BF', '#6EE7B7', '#CCFBF1', '#FFFFFF'],
    shield:       ['#1658EB', '#0284C7', '#0EA5E9', '#38BDF8', '#7DD3FC', '#BAE6FD', '#FDE68A', '#FFFFFF'],
    wind:         ['#047857', '#059669', '#10B981', '#14B8A6', '#2DD4BF', '#6EE7B7', '#CCFBF1', '#FFFFFF'],
    gold:         ['#B45309', '#D97706', '#F59E0B', '#FBBF24', '#FCD34D', '#FDE68A', '#FEF9C3', '#FFFFFF'],
    gold7:        ['#D97706', '#F59E0B', '#FBBF24', '#FCD34D', '#FDE68A', '#FEF9C3', '#FFFFFF'],
    cyanSpark:    ['#FFFFFF', '#E0F7FF', '#67E8F9', '#0EA5E9'],
    goldSpark:    ['#FFFFFF', '#FEF9C3', '#FDE68A', '#F59E0B'],
    aquaSpark:    ['#FFFFFF', '#CFFAFE', '#22D3EE', '#0284C7'],
    windSpark:    ['#FFFFFF', '#CCFBF1', '#6EE7B7', '#059669'],

    // 新增 10 套明亮高饱和宝石色板
    fire:         ['#B91C1C', '#DC2626', '#EA580C', '#F97316', '#FB923C', '#FCD34D', '#FEF08A', '#FFFFFF'],
    fireSpark:    ['#FFFFFF', '#FEF08A', '#FDBA74', '#EA580C'],
    eclipse:      ['#4C1D95', '#6D28D9', '#7C3AED', '#8B5CF6', '#A78BFA', '#DDD6FE', '#F5F3FF', '#FFFFFF'],
    eclipseSpark: ['#FFFFFF', '#F5F3FF', '#C4B5FD', '#7C3AED'],
    bloodRuby:    ['#9F1239', '#BE123C', '#E11D48', '#F43F5E', '#FB7185', '#FDA4AF', '#FFE4E6', '#FFFFFF'],
    earthGold:    ['#78350F', '#92400E', '#B45309', '#D97706', '#F59E0B', '#FCD34D', '#FEF3C7', '#FFFFFF'],
    heal:         ['#047857', '#059669', '#10B981', '#34D399', '#6EE7B7', '#A7F3D0', '#ECFDF5', '#FFFFFF'],
    clawBright:   ['#9A3412', '#C2410C', '#EA580C', '#F97316', '#FBBF24', '#FDE68A', '#FFFBEB', '#FFFFFF'],
    silverIce:    ['#1E3A8A', '#1D4ED8', '#2563EB', '#60A5FA', '#93C5FD', '#DBEAFE', '#F8FAFC', '#FFFFFF'],
    jilanViolet:  ['#4338CA', '#4F46E5', '#6366F1', '#818CF8', '#A5B4FC', '#E0E7FF', '#FFFFFF']
  };

  /* -------------------- 全部 27/27 PixelFX 零裁边局部包围盒 -------------------- */
  const PFX_BOUNDS = {
    // 原有 18 项
    magic_circle_cast: { w: 120, h: 112, ox: -60,  oy: -68 },
    ice_lance:         { w: 168, h: 64,  ox: -144, oy: -32 },
    ice_crystal:       { w: 80,  h: 96,  ox: -40,  oy: -72 },
    ice_shatter:       { w: 144, h: 108, ox: -64,  oy: -76 },
    frost_nova:        { w: 256, h: 104, ox: -128, oy: -82 },
    ice_spikes:        { w: 210, h: 104, ox: -28,  oy: -80 },
    icicle_fall:       { w: 108, h: 136, ox: -54,  oy: -108 },
    snowflake_burst:   { w: 132, h: 124, ox: -66,  oy: -108 },
    blizzard_vortex:   { w: 120, h: 140, ox: -60,  oy: -106 },
    water_jet:         { w: 248, h: 76,  ox: -28,  oy: -30 },
    wave_crash:        { w: 236, h: 92,  ox: -118, oy: -76 },
    splash:            { w: 140, h: 120, ox: -70,  oy: -86 },
    sword_slash:       { w: 168, h: 124, ox: -74,  oy: -98 },
    double_slash:      { w: 144, h: 124, ox: -18,  oy: -88 },
    divine_shield:     { w: 96,  h: 96,  ox: -48,  oy: -72 },
    crit_hit:          { w: 168, h: 120, ox: -68,  oy: -84 },
    parry:             { w: 176, h: 100, ox: -88,  oy: -80 },
    hit_spark:         { w: 132, h: 88,  ox: -40,  oy: -64 },

    // 精准补齐其余 9 项（27/27 全覆盖）
    claw_swipe:        { w: 96,  h: 84,  ox: -16,  oy: -58 },
    heavy_cleave:      { w: 188, h: 140, ox: -60,  oy: -98 },
    fireball:          { w: 156, h: 96,  ox: -108, oy: -48 },
    flame_pillar:      { w: 188, h: 256, ox: -94,  oy: -210 },
    fire_ring:         { w: 232, h: 118, ox: -116, oy: -74 },
    eclipse:           { w: 168, h: 144, ox: -80,  oy: -78 },
    shadow_tendrils:   { w: 144, h: 132, ox: -72,  oy: -84 },
    time_stop:         { w: 144, h: 152, ox: -78,  oy: -108 },
    ground_slam:       { w: 264, h: 162, ox: -132, oy: -110 }
  };

  /* -------------------- 数学、缓动与色彩辅助 -------------------- */
  const TAU = Math.PI * 2;
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeOutQuart = t => 1 - Math.pow(1 - clamp(t, 0, 1), 4);
  const easeInQuad = t => { const u = clamp(t, 0, 1); return u * u; };
  const easeInOutSine = t => -(Math.cos(Math.PI * clamp(t, 0, 1)) - 1) * 0.5;
  const easeOutBack = t => {
    const u = clamp(t, 0, 1);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
  };

  function quadBezier(p0, p1, p2, t) {
    const u = 1 - t;
    return {
      x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
      y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y
    };
  }

  function quadBezierTangent(p0, p1, p2, t) {
    const dx = 2 * (1 - t) * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
    const dy = 2 * (1 - t) * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
    return Math.atan2(dy, dx);
  }

  function makeRng(seed) {
    let s = (seed >>> 0) || 1337;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function resolvePalette(pal) {
    if (!pal) return null;
    if (typeof pal === 'string') return PALETTES[pal] || null;
    if (Array.isArray(pal) && pal.length) return pal;
    return null;
  }

  const _rgbCache = new Map();
  const _zeroAlphaCache = new Map();
  const MAX_COLOR_CACHE = 256;

  function parseHexRgb(hex) {
    if (typeof hex !== 'string') return null;
    if (_rgbCache.has(hex)) return _rgbCache.get(hex);
    const raw = hex.trim();
    let res = null;
    if (raw[0] === '#') {
      let body = raw.slice(1);
      if (body.length === 3) {
        body = body[0] + body[0] + body[1] + body[1] + body[2] + body[2];
      }
      if (body.length >= 6) {
        const n = parseInt(body.slice(0, 6), 16);
        if (!Number.isNaN(n)) {
          res = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
        }
      }
    } else {
      const m = raw.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
      if (m) res = [Number(m[1]) & 255, Number(m[2]) & 255, Number(m[3]) & 255];
    }
    if (_rgbCache.size >= MAX_COLOR_CACHE) {
      const oldest = _rgbCache.keys().next().value;
      if (oldest !== undefined) _rgbCache.delete(oldest);
    }
    _rgbCache.set(hex, res);
    return res;
  }

  function toRgba(col, alpha) {
    const rgb = parseHexRgb(col);
    if (!rgb) return `rgba(56,189,248,${clamp(alpha, 0, 1)})`;
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${clamp(alpha, 0, 1)})`;
  }

  function withZeroAlpha(col) {
    if (typeof col === 'string' && _zeroAlphaCache.has(col)) {
      return _zeroAlphaCache.get(col);
    }
    const rgb = parseHexRgb(col);
    const out = rgb ? `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)` : 'rgba(56,189,248,0)';
    if (typeof col === 'string') {
      if (_zeroAlphaCache.size >= MAX_COLOR_CACHE) {
        const oldest = _zeroAlphaCache.keys().next().value;
        if (oldest !== undefined) _zeroAlphaCache.delete(oldest);
      }
      _zeroAlphaCache.set(col, out);
    }
    return out;
  }

  function pickPal(pal, ratio) {
    const n = pal.length;
    const idx = clamp(Math.round(ratio * (n - 1)), 0, n - 1);
    return pal[idx];
  }

  /* -------------------- 全局 window.PixelFX 复用（无内联 190KB，安全兜底） -------------------- */
  function getPixelFX() {
    if (global.PixelFX && global.PixelFX.FX && typeof global.PixelFX.createFx === 'function') {
      return global.PixelFX;
    }
    return null;
  }

  /* -------------------- 共享可复用 PixelFX 离屏像素画布池（零 GC 抖动） -------------------- */
  const _scratchCache = new Map();
  function getScratchSurface(PFX, w, h, ox, oy) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
    const key = `${w}x${h}`;
    let s = _scratchCache.get(key);
    if (!s) {
      const cvs = document.createElement('canvas');
      cvs.width = w;
      cvs.height = h;
      const ctx = cvs.getContext('2d', { alpha: true });
      if (!ctx) return null;
      ctx.imageSmoothingEnabled = false;
      const imgData = ctx.createImageData(w, h);
      const frame = PFX.createFrame(w, h, ox, oy);
      s = { canvas: cvs, ctx, imgData, frame };
      _scratchCache.set(key, s);
    }
    s.frame.ox = ox | 0;
    s.frame.oy = oy | 0;
    return s;
  }

  /* -------------------- PixelFX 每槽专属帧缓存画布池（慢镜/同帧跳过软光栅与 putImageData） -------------------- */
  const _slotCanvasPool = new Map();
  const MAX_SLOT_POOL_PER_SIZE = 16;
  let _pfxSlotSeq = 0;
  const _palCacheIds = typeof WeakMap === 'function' ? new WeakMap() : null;
  let _palCacheSeq = 0;

  function getPaletteCacheId(pal) {
    if (pal == null) return '';
    if (typeof pal === 'object') {
      if (!_palCacheIds) return 'obj';
      let id = _palCacheIds.get(pal);
      if (!id) {
        id = ++_palCacheSeq;
        _palCacheIds.set(pal, id);
      }
      return id;
    }
    return String(pal);
  }

  function acquireSlotCanvas(w, h) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
    const key = `${w}x${h}`;
    const bucket = _slotCanvasPool.get(key);
    if (bucket && bucket.length > 0) {
      return bucket.pop();
    }
    const cvs = document.createElement('canvas');
    cvs.width = w;
    cvs.height = h;
    const ctx = cvs.getContext('2d', { alpha: true });
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = false;
    return { canvas: cvs, ctx, w, h, key };
  }

  function releaseSlotCanvas(sl) {
    if (!sl) return;
    const surf = sl._cacheSurf;
    sl._cacheSurf = null;
    sl._lastCacheKey = null;
    if (!surf) return;
    let bucket = _slotCanvasPool.get(surf.key);
    if (!bucket) {
      bucket = [];
      _slotCanvasPool.set(surf.key, bucket);
    }
    if (bucket.length < MAX_SLOT_POOL_PER_SIZE) {
      bucket.push(surf);
    }
  }

  /* -------------------- 离屏径向光晕 Sprite LRU 缓存（64×64，最多 96 枚） -------------------- */
  const GLOW_SPRITE_SIZE = 64;
  const MAX_GLOW_SPRITE_CACHE = 96;
  const _glowSpriteCache = new Map();
  const _glowSpriteStats = { hits: 0, misses: 0, evictions: 0 };

  function _getCachedGlowSprite(innerColor, midColor, outerColor, midStop, innerRatio) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
    if (!innerColor) return null;
    const hasMid = !!midColor;
    const outCol = outerColor || withZeroAlpha(midColor || innerColor);
    const mStop = hasMid ? clamp(midStop != null ? midStop : 0.5, 0.01, 0.99) : 0;
    const iRatio = innerRatio != null ? clamp(innerRatio, 0, 0.45) : 0;
    const key = hasMid
      ? `${innerColor}|${midColor}@${mStop}|${outCol}|${iRatio}`
      : `${innerColor}||${outCol}|${iRatio}`;

    const cached = _glowSpriteCache.get(key);
    if (cached) {
      _glowSpriteCache.delete(key);
      _glowSpriteCache.set(key, cached);
      _glowSpriteStats.hits++;
      return cached;
    }

    const cvs = document.createElement('canvas');
    cvs.width = GLOW_SPRITE_SIZE;
    cvs.height = GLOW_SPRITE_SIZE;
    const gctx = cvs.getContext('2d', { alpha: true });
    if (!gctx) return null;

    const half = GLOW_SPRITE_SIZE * 0.5;
    try {
      const g = gctx.createRadialGradient(half, half, half * iRatio, half, half, half);
      g.addColorStop(0, innerColor);
      if (hasMid) g.addColorStop(mStop, midColor);
      g.addColorStop(1, outCol);
      gctx.fillStyle = g;
      gctx.beginPath();
      gctx.arc(half, half, half, 0, TAU);
      gctx.fill();
    } catch (e) {
      return null;
    }

    if (_glowSpriteCache.size >= MAX_GLOW_SPRITE_CACHE) {
      const oldestKey = _glowSpriteCache.keys().next().value;
      if (oldestKey !== undefined) {
        _glowSpriteCache.delete(oldestKey);
        _glowSpriteStats.evictions++;
      }
    }
    _glowSpriteCache.set(key, cvs);
    _glowSpriteStats.misses++;
    return cvs;
  }

  function getGlowCacheStats() {
    return {
      size: _glowSpriteCache.size,
      maxSize: MAX_GLOW_SPRITE_CACHE,
      spriteSize: GLOW_SPRITE_SIZE,
      hits: _glowSpriteStats.hits,
      misses: _glowSpriteStats.misses,
      evictions: _glowSpriteStats.evictions
    };
  }

  /* -------------------- 插件化技能注册表与现役 / V3.1 别名路由 -------------------- */
  const SKILLS = [];
  const SKILL_MAP = Object.create(null);
  const HANDLERS = Object.create(null);
  const PACKS = Object.create(null);

  /* 现役战斗技能 + V3.1 技能 + 友军 / 敌方 / 系统演出全别名映射表
     说明：优先直击 HANDLERS 同名注册项，其次按候选列表顺序命中已注册招式 */
  const SKILL_ALIASES = Object.assign(Object.create(null), {
    // 1) 现役 23 招玩家战术技能 (js/combat-engine.js TACTICAL_SKILLS)
    basic_attack:            ['basic_attack', 'sword_basic_slash', 'sword_send_slash'],
    hand_water_surge:        ['hand_water_surge', 'raging_surge'],
    hand_ice_crystal:        ['hand_ice_crystal', 'ice_crystal'],
    hand_ice_wall:           ['hand_ice_wall', 'ice_wall', 'steel_ice_curtain'],
    hand_frost_floor:        ['hand_frost_floor', 'frost_floor', 'frost_thorn_field'],
    hand_root_shield:        ['hand_root_shield', 'root_shield', 'steel_ice_curtain'],
    hand_water_veil:         ['hand_water_veil', 'water_veil', 'steel_ice_curtain'],
    hand_thorn_field:        ['hand_thorn_field', 'frost_thorn_field'],
    remote_blind_shot:       ['remote_blind_shot', 'blind_shot', 'ice_crystal'],
    remote_snap_spike:       ['remote_snap_spike', 'snap_spike', 'ice_crystal'],
    sword_root_step:         ['sword_root_step', 'root_step', 'steel_ice_curtain'],
    sword_water_edge:        ['sword_water_edge', 'sword_send_slash', 'water_cleave'],
    sword_wind_afterimage:   ['sword_wind_afterimage', 'wind_afterimage'],
    insight_beatrice_pillar: ['insight_beatrice_pillar', 'beatrice_pillar', 'frost_thorn_field'],
    insight_rowan_prism:     ['insight_rowan_prism', 'rowan_prism', 'starfrost_scatter'],
    insight_alice_cage:      ['insight_alice_cage', 'alice_cage', 'frost_thorn_field'],
    insight_aino_bead:       ['insight_aino_bead', 'aino_bead', 'ice_crystal'],
    insight_noelle_sever:    ['insight_noelle_sever', 'noelle_sever', 'frost_thorn_field'],
    insight_jackal_throat:   ['insight_jackal_throat', 'jackal_throat', 'water_cleave'],
    insight_hulan_resonance: ['insight_hulan_resonance', 'hulan_resonance', 'starfrost_scatter'],
    insight_eastwing_draft:  ['insight_eastwing_draft', 'eastwing_draft', 'raging_surge'],
    insight_wind_stillness:  ['insight_wind_stillness', 'wind_stillness', 'wind_afterimage'],
    insight_generic_flaw:    ['insight_generic_flaw', 'generic_flaw', 'tri_prism_ice'],

    // 2) V3.1 / 旧版 / 简写技能别名
    attack:                  ['basic_attack', 'sword_basic_slash', 'sword_send_slash'],
    sword_basic_slash:       ['sword_basic_slash', 'basic_attack', 'sword_send_slash'],
    water_ball:              ['hand_water_surge', 'raging_surge'],
    water_surge:             ['hand_water_surge', 'raging_surge'],
    ice_wall:                ['hand_ice_wall', 'ice_wall', 'steel_ice_curtain'],
    frost_floor:             ['hand_frost_floor', 'frost_floor', 'frost_thorn_field'],
    root_shield:             ['hand_root_shield', 'steel_ice_curtain'],
    root_ice:                ['hand_root_shield', 'steel_ice_curtain'],
    frost_armor:             ['hand_ice_wall', 'steel_ice_curtain'],
    water_veil:              ['hand_water_veil', 'water_veil', 'steel_ice_curtain'],
    water_veil_s:            ['hand_water_veil', 'water_veil', 'steel_ice_curtain'],
    thorn_field:             ['hand_thorn_field', 'frost_thorn_field'],
    domain_frost:            ['hand_thorn_field', 'frost_thorn_field'],
    zero_field:              ['starfrost_scatter'],
    silk_thread:             ['silk_thread', 'tri_prism_ice'],
    soft_cut:                ['sword_water_edge', 'sword_send_slash'],
    frost_edge:              ['sword_water_edge', 'water_cleave'],
    stealth_edge:            ['sword_water_edge', 'water_cleave'],
    root_step:               ['sword_root_step', 'steel_ice_curtain'],
    wind_step_s:             ['wind_afterimage'],
    instant_ice:             ['remote_snap_spike', 'ice_crystal'],
    blind_shot:              ['remote_blind_shot', 'ice_crystal'],
    snap_spike:              ['remote_snap_spike', 'ice_crystal'],
    ice_sphere:              ['ice_crystal'],
    mirror_ice:              ['insight_rowan_prism', 'steel_ice_curtain'],
    mana_cycle:              ['mana_cycle', 'raging_surge'],
    multi_cast:              ['tri_prism_ice'],
    sword_mana:              ['sword_send_slash'],
    hand_tri_prism:          ['tri_prism_ice'],
    hand_starfrost:          ['starfrost_scatter'],
    sword_water_cleave:      ['water_cleave'],
    sword_send:              ['sword_send_slash'],
    v3_tri_prism:            ['tri_prism_ice'],
    v3_starfrost:            ['starfrost_scatter'],
    v3_water_cleave:         ['water_cleave'],
    v3_sword_send:           ['sword_send_slash'],
    v3_raging_surge:         ['raging_surge'],
    v3_frost_thorn:          ['frost_thorn_field'],
    v3_steel_curtain:        ['steel_ice_curtain'],
    v3_wind_afterimage:      ['wind_afterimage'],
    heal_touch:              ['heal_touch', 'item_heal', 'steel_ice_curtain'],
    mana_sip:                ['mana_sip', 'item_mana', 'steel_ice_curtain'],
    ice_palace:              ['palace_time_stop', 'palace_timestop', 'starfrost_scatter'],

    // 3) 系统 / 增幅 / 破盾 / 道具 / 再动演出别名
    wand_toggle:             ['wand_toggle', 'eclipse_wand', 'starfrost_scatter'],
    eclipse_wand:            ['eclipse_wand', 'wand_toggle', 'starfrost_scatter'],
    palace_time_stop:        ['palace_time_stop', 'palace_timestop', 'starfrost_scatter'],
    palace_timestop:         ['palace_time_stop', 'palace_timestop', 'starfrost_scatter'],
    amp_charge:              ['amp_charge_burst', 'amp_charge', 'steel_ice_curtain'],
    amp_charge_burst:        ['amp_charge_burst', 'amp_charge', 'steel_ice_curtain'],
    aino_spear:              ['aino_spear_support', 'aino_spear', 'starfrost_scatter'],
    aino_spear_support:      ['aino_spear_support', 'aino_spear', 'starfrost_scatter'],
    one_more:                ['one_more', 'amp_charge_burst', 'starfrost_scatter'],
    shield_break:            ['shield_break', 'guard_break', 'tri_prism_ice'],
    guard_break:             ['guard_break', 'shield_break', 'tri_prism_ice'],
    frost_combo:             ['frost_combo', 'starfrost_scatter'],
    item_heal:               ['item_heal', 'heal_touch', 'steel_ice_curtain'],
    item_mana:               ['item_mana', 'mana_sip', 'steel_ice_curtain'],

    // 4) 友军援护 / 心念共鸣 / 敌方招式路由别名
    ally_reno_earth:         ['ally_reno_earth', 'reno_earth', 'frost_thorn_field'],
    ally_reno_fire:          ['ally_reno_fire', 'reno_fire', 'raging_surge'],
    ally_reno_wind:          ['ally_reno_wind', 'reno_wind', 'wind_afterimage'],
    ally_reno_water:         ['ally_reno_water', 'reno_water', 'raging_surge'],
    ally_reno_guard:         ['ally_reno_guard', 'reno_guard', 'steel_ice_curtain'],
    bond_reno:               ['bond_reno', 'ally_reno_guard', 'ally_reno_earth', 'steel_ice_curtain'],
    bond_charlotte:          ['bond_charlotte', 'ally_charlotte', 'steel_ice_curtain'],
    bond_jilan:              ['bond_jilan', 'ally_jilan', 'sword_send_slash'],
    bond_alice:              ['bond_alice', 'ally_alice', 'wind_afterimage'],
    bond_noelle:             ['bond_noelle', 'ally_noelle', 'raging_surge'],
    bond_aino:               ['bond_aino', 'ally_aino', 'starfrost_scatter'],
    bond_beatrice:           ['bond_beatrice', 'ally_beatrice', 'raging_surge'],
    enemy_fire_melee:        ['enemy_fire_melee', 'enemy_heavy_cleave', 'sword_send_slash'],
    enemy_fire_magic:        ['enemy_fire_magic', 'enemy_fireball', 'raging_surge'],
    enemy_rowan_eclipse:     ['enemy_rowan_eclipse', 'rowan_eclipse', 'starfrost_scatter'],
    enemy_wind_dash:         ['enemy_wind_dash', 'enemy_alice_wind', 'wind_afterimage'],
    enemy_aino_ice:          ['enemy_aino_ice', 'aino_ice_lance', 'ice_crystal'],
    enemy_noelle_water:      ['enemy_noelle_water', 'noelle_water_jet', 'raging_surge'],
    enemy_beast_claw:        ['enemy_beast_claw', 'enemy_claw', 'water_cleave'],
    enemy_beast_slam:        ['enemy_beast_slam', 'enemy_ground_slam', 'frost_thorn_field'],
    enemy_parried:           ['enemy_parried', 'parry_riposte', 'sword_send_slash'],
    enemy_evaded:            ['enemy_evaded', 'wind_evade', 'wind_afterimage'],
    enemy_blocked:           ['enemy_blocked', 'shield_block', 'steel_ice_curtain'],

    // 5) V3.2 全 15 招规范技能 ID 精准路由别名
    ice_1_crystal:           ['ice_crystal'],
    ice_2_prism:             ['tri_prism_ice'],
    ice_3_starfrost:         ['starfrost_scatter'],
    water_1_ball:            ['water_orb', 'raging_surge'],
    water_2_surge:           ['raging_surge'],
    water_3_blade:           ['water_cleave'],
    frost_1_step:            ['frost_step_floor', 'frost_thorn_field'],
    frost_2_breath:          ['frost_breath', 'frost_thorn_field'],
    frost_3_thorns:          ['frost_thorn_field'],
    shield_1_ice:            ['ice_shield', 'steel_ice_curtain'],
    shield_2_mirror:         ['mirror_frost_wall', 'steel_ice_curtain'],
    shield_3_steel:          ['prism_aegis', 'steel_ice_curtain'],
    sword_1_basic:           ['basic_attack', 'sword_basic_slash', 'sword_send_slash'],
    sword_2_cold_edge:       ['sword_send_slash', 'silver_ice_slash'],
    move_afterimage:         ['sword_root_step', 'wind_afterimage']
  });

  function resolveSkillId(rawId) {
    if (rawId == null) return null;
    const key = String(rawId).trim();
    if (!key) return null;
    if (HANDLERS[key]) return key;

    const lower = key.toLowerCase();
    if (HANDLERS[lower]) return lower;

    const visited = new Set([key, lower]);
    const queue = [];
    const pushTarget = entry => {
      if (!entry) return;
      if (typeof entry === 'string') {
        queue.push(entry);
      } else if (Array.isArray(entry)) {
        for (let i = 0; i < entry.length; i++) {
          if (typeof entry[i] === 'string') queue.push(entry[i]);
        }
      }
    };

    pushTarget(SKILL_ALIASES[key]);
    if (lower !== key) pushTarget(SKILL_ALIASES[lower]);

    while (queue.length) {
      const cand = queue.shift();
      if (HANDLERS[cand]) return cand;
      if (visited.has(cand)) continue;
      visited.add(cand);
      pushTarget(SKILL_ALIASES[cand]);
    }

    return null;
  }

  function hasSkill(rawId) {
    const id = resolveSkillId(rawId);
    return !!(id && HANDLERS[id]);
  }

  function listSkills(filterPack) {
    if (filterPack) {
      return SKILLS.filter(s => s.pack === filterPack);
    }
    return SKILLS.slice();
  }

  function getDuration(rawId) {
    const id = resolveSkillId(rawId) || rawId;
    return (SKILL_MAP[id] && Number.isFinite(SKILL_MAP[id].duration)) ? SKILL_MAP[id].duration : 1250;
  }

  function getPeakTime(rawId) {
    const id = resolveSkillId(rawId) || rawId;
    const meta = SKILL_MAP[id];
    if (meta && Number.isFinite(meta.peakMs)) return meta.peakMs;
    return Math.round(getDuration(id) * 0.44);
  }

  function registerAliases(aliasMap) {
    if (!aliasMap || typeof aliasMap !== 'object') return;
    const keys = Object.keys(aliasMap);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = aliasMap[k];
      if (typeof v === 'string' || Array.isArray(v)) {
        SKILL_ALIASES[k] = v;
      }
    }
  }

  function registerPack(packName, skillsMetaArray, handlersMap, extraAliases) {
    const pName = String(packName || 'anonymous_pack');
    const metaList = Array.isArray(skillsMetaArray) ? skillsMetaArray : [];
    const hMap = handlersMap && typeof handlersMap === 'object' ? handlersMap : {};
    const registered = [];
    const overridden = [];

    for (let i = 0; i < metaList.length; i++) {
      const item = metaList[i];
      if (!item || !item.id) continue;
      const id = String(item.id);
      const existed = !!SKILL_MAP[id];
      const merged = Object.assign(
        {
          duration: 1250,
          peakMs: 520,
          kind: 'magic',
          targetMode: 'single',
          accent: '#38BDF8'
        },
        existed ? SKILL_MAP[id] : null,
        item,
        { id, pack: pName }
      );
      SKILL_MAP[id] = merged;
      if (existed) {
        const idx = SKILLS.findIndex(s => s.id === id);
        if (idx >= 0) SKILLS[idx] = merged;
        else SKILLS.push(merged);
        overridden.push(id);
      } else {
        SKILLS.push(merged);
        registered.push(id);
      }
      if (Array.isArray(item.aliases)) {
        for (let a = 0; a < item.aliases.length; a++) {
          const al = String(item.aliases[a] || '').trim();
          if (al && al !== id) SKILL_ALIASES[al] = id;
        }
      }
    }

    const hKeys = Object.keys(hMap);
    for (let i = 0; i < hKeys.length; i++) {
      const id = hKeys[i];
      const fn = hMap[id];
      if (typeof fn !== 'function') continue;
      const hadHandler = !!HANDLERS[id];
      HANDLERS[id] = fn;
      if (!SKILL_MAP[id]) {
        const fallbackMeta = {
          id,
          name: id,
          en: id,
          kind: 'magic',
          targetMode: 'single',
          duration: 1250,
          peakMs: 520,
          accent: '#38BDF8',
          desc: '',
          pack: pName
        };
        SKILL_MAP[id] = fallbackMeta;
        SKILLS.push(fallbackMeta);
        if (!registered.includes(id) && !overridden.includes(id)) registered.push(id);
      } else if (hadHandler && !overridden.includes(id) && !registered.includes(id)) {
        overridden.push(id);
      }
    }

    if (extraAliases && typeof extraAliases === 'object') {
      registerAliases(extraAliases);
    }

    PACKS[pName] = {
      name: pName,
      registered: registered.slice(),
      overridden: overridden.slice(),
      skillIds: Array.from(new Set(metaList.map(m => m && m.id).concat(hKeys).filter(Boolean)))
    };

    return {
      pack: pName,
      registered,
      overridden,
      totalSkills: SKILLS.length
    };
  }

  /* -------------------- 绘制辅助（明亮雪瓷高可读性矢量/像素混合原语） -------------------- */
  function drawStarFlare(ctx, x, y, radius, innerRatio, points, rot, outerColor, coreColor, alpha) {
    if (alpha <= 0.01 || radius <= 0.5) return;
    const mainAlpha = clamp(alpha, 0, 1);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    // 紧凑明亮星晕（零模糊脏边，优先命中离屏径向光晕缓存并免嵌套 save/restore）
    const glowR = radius * 0.56;
    const glowSpr = _getCachedGlowSprite(coreColor, outerColor, withZeroAlpha(outerColor), 0.32);
    ctx.globalAlpha = clamp(alpha * 0.48, 0, 1);
    if (glowSpr) {
      ctx.drawImage(glowSpr, -glowR, -glowR, glowR * 2, glowR * 2);
    } else {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, glowR);
      g.addColorStop(0, coreColor);
      g.addColorStop(0.32, outerColor);
      g.addColorStop(1, withZeroAlpha(outerColor));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = mainAlpha;

    // 锐利外层菱星
    ctx.fillStyle = outerColor;
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = (i * Math.PI) / points;
      const r = i % 2 === 0 ? radius : radius * innerRatio;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // 纯白尖锐星芯
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = (i * Math.PI) / points;
      const r = i % 2 === 0 ? radius * 0.68 : radius * innerRatio * 0.55;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawMagicCircle(ctx, mc) {
    const p = clamp(mc.age / mc.dur, 0, 1);
    const envIn = easeOutBack(clamp(mc.age / mc.fadeIn, 0, 1));
    const envOut = mc.age > mc.dur - mc.fadeOut ? clamp((mc.dur - mc.age) / mc.fadeOut, 0, 1) : 1;
    const alpha = envOut * mc.alpha;
    if (alpha <= 0.01) return;

    const r = mc.radius * (0.35 + 0.65 * envIn);
    const sy = mc.sy;

    ctx.save();
    ctx.translate(mc.x, mc.y);
    ctx.scale(1, sy);
    ctx.globalAlpha = clamp(alpha, 0, 1);

    // 底部明亮折射光盘（内/外半径恒定比例 0.08，精确复用离屏径向光晕缓存）
    const bgR = r * 1.25;
    const bgSpr = _getCachedGlowSprite(mc.innerGlow, mc.outerGlow, withZeroAlpha(mc.outerGlow), 0.65, 0.08);
    if (bgSpr) {
      ctx.drawImage(bgSpr, -bgR, -bgR, bgR * 2, bgR * 2);
    } else {
      const bg = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, bgR);
      bg.addColorStop(0, mc.innerGlow);
      bg.addColorStop(0.65, mc.outerGlow);
      bg.addColorStop(1, withZeroAlpha(mc.outerGlow));
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(0, 0, bgR, 0, TAU);
      ctx.fill();
    }

    // 外双环 + 符文刻度
    ctx.rotate(mc.rot);
    ctx.strokeStyle = mc.rimColor;
    ctx.lineWidth = mc.lineW;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1, mc.lineW * 0.45);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.87, 0, TAU);
    ctx.stroke();

    // 12 个发光符文棱点
    ctx.fillStyle = mc.runeColor;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const rx = Math.cos(a) * r * 0.935;
      const ry = Math.sin(a) * r * 0.935;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(a + Math.PI * 0.25);
      const sz = i % 3 === 0 ? 3.2 : 1.9;
      ctx.fillRect(-sz * 0.5, -sz * 0.5, sz, sz);
      ctx.restore();
    }

    // 反向旋转六芒星
    ctx.rotate(-mc.rot * 2.1);
    ctx.strokeStyle = mc.starColor;
    ctx.lineWidth = Math.max(1.2, mc.lineW * 0.65);
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + (k * Math.PI) / 3;
        const px = Math.cos(a) * r * 0.84;
        const py = Math.sin(a) * r * 0.84;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // 三阶香槟金外星环
    if (mc.goldTriple) {
      ctx.rotate(mc.rot * 3.0);
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.18, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([9, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.29, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#FEF9C3';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        const gx = Math.cos(a) * r * 1.23;
        const gy = Math.sin(a) * r * 1.23;
        ctx.beginPath();
        ctx.moveTo(gx, gy - 4);
        ctx.lineTo(gx + 3, gy);
        ctx.lineTo(gx, gy + 4);
        ctx.lineTo(gx - 3, gy);
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.restore();

    // 脉冲上升晶芒光丝
    if (p < 0.78) {
      const pulse = Math.sin(clamp(p / 0.78, 0, 1) * Math.PI);
      ctx.save();
      ctx.globalAlpha = pulse * 0.34 * alpha;
      const colH = r * 1.7;
      const cg = ctx.createLinearGradient(mc.x, mc.y, mc.x, mc.y - colH);
      const beamBase = mc.beamColor || (mc.goldTriple ? 'rgba(253,230,138,0.65)' : toRgba(mc.starColor || '#38BDF8', 0.55));
      const beamMid = mc.beamMidColor || toRgba(mc.runeColor || '#7DD3FC', 0.22);
      cg.addColorStop(0, beamBase);
      cg.addColorStop(0.55, beamMid);
      cg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = cg;
      ctx.fillRect(mc.x - r * 0.65, mc.y - colH, r * 1.3, colH);
      ctx.restore();
    }
  }

  function buildLightningPoints(x0, y0, x1, y1, jitter, depth, rng) {
    let pts = [{ x: x0, y: y0 }, { x: x1, y: y1 }];
    let amp = jitter;
    for (let d = 0; d < depth; d++) {
      const next = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const off = (rng() - 0.5) * 2 * amp;
        next.push({ x: mx + nx * off, y: my + ny * off }, b);
      }
      pts = next;
      amp *= 0.56;
    }
    return pts;
  }

  function drawLightningArc(ctx, arc) {
    const p = clamp(arc.age / arc.dur, 0, 1);
    const alpha = (1 - easeInQuad(p)) * (0.72 + 0.28 * Math.sin(arc.age * 0.09));
    if (alpha <= 0.02 || arc.pts.length < 2) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = clamp(alpha, 0, 1);

    const strokePath = pts => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
    };

    ctx.strokeStyle = arc.outerColor;
    ctx.lineWidth = arc.width * 3.1;
    ctx.globalAlpha = clamp(alpha * 0.42, 0, 1);
    strokePath(arc.pts);

    ctx.strokeStyle = arc.midColor;
    ctx.lineWidth = arc.width * 1.75;
    ctx.globalAlpha = clamp(alpha * 0.92, 0, 1);
    strokePath(arc.pts);

    ctx.strokeStyle = arc.coreColor || '#FFFFFF';
    ctx.lineWidth = Math.max(1.1, arc.width * 0.72);
    ctx.globalAlpha = clamp(alpha, 0, 1);
    strokePath(arc.pts);

    if (arc.branches && arc.branches.length) {
      for (let b = 0; b < arc.branches.length; b++) {
        const br = arc.branches[b];
        ctx.strokeStyle = arc.midColor;
        ctx.lineWidth = Math.max(1.1, arc.width * 0.95);
        ctx.globalAlpha = clamp(alpha * 0.78, 0, 1);
        strokePath(br);
        ctx.strokeStyle = arc.coreColor || '#FFFFFF';
        ctx.lineWidth = 0.9;
        strokePath(br);
      }
    }
    ctx.restore();
  }

  /* 棱镜通透多面体护盾（默认冰蓝×淡金，支持可选 colors / palette 覆写） */
  function resolveShieldTheme(sh) {
    const pal = resolvePalette(sh.palette);
    const c = sh.colors || {};
    if (!pal && !sh.colors) {
      return {
        dome0: 'rgba(224,247,255,0.08)',
        dome1: 'rgba(56,189,248,0.16)',
        dome2: 'rgba(22,88,235,0.28)',
        dome3: 'rgba(253,230,138,0.44)',
        outerFrame: 'rgba(22,88,235,0.78)',
        facetLine: 'rgba(56,189,248,0.82)',
        innerFrame: 'rgba(245,158,11,0.78)',
        rimGold: '#FDE68A',
        studAlt: '#FDE68A',
        ring0: 'rgba(14,165,233,0.92)',
        ring1: 'rgba(245,158,11,0.88)',
        gemDark0: '#1658EB',
        gemLight0: '#BAE6FD',
        gemDark1: '#D97706',
        gemLight1: '#FEF08A',
        lockRing: '#F59E0B'
      };
    }
    const baseDark = pal ? pickPal(pal, 0.16) : '#1658EB';
    const baseMid = pal ? pickPal(pal, 0.52) : '#38BDF8';
    const baseBright = pal ? pickPal(pal, 0.80) : '#BAE6FD';
    const accent = pal ? pickPal(pal, 0.72) : '#FDE68A';
    return {
      dome0: c.dome0 || toRgba(baseBright, 0.09),
      dome1: c.dome1 || toRgba(baseMid, 0.17),
      dome2: c.dome2 || toRgba(baseDark, 0.28),
      dome3: c.dome3 || toRgba(accent, 0.44),
      outerFrame: c.outerFrame || toRgba(baseDark, 0.82),
      facetLine: c.facetLine || toRgba(baseMid, 0.84),
      innerFrame: c.innerFrame || toRgba(accent, 0.80),
      rimGold: c.rimGold || baseBright,
      studAlt: c.studAlt || accent,
      ring0: c.ring0 || toRgba(baseMid, 0.92),
      ring1: c.ring1 || toRgba(accent, 0.88),
      gemDark0: c.gemDark0 || baseDark,
      gemLight0: c.gemLight0 || baseBright,
      gemDark1: c.gemDark1 || '#D97706',
      gemLight1: c.gemLight1 || '#FEF08A',
      lockRing: c.lockRing || accent
    };
  }

  function drawPrismShield(ctx, sh) {
    const enter = easeOutBack(clamp(sh.age / 240, 0, 1));
    const exit = sh.age > sh.dur - 280 ? clamp((sh.dur - sh.age) / 280, 0, 1) : 1;
    const alpha = exit;
    if (alpha <= 0.01) return;

    const th = resolveShieldTheme(sh);
    const r = sh.radius * (0.45 + 0.55 * enter);
    const lockFlash = sh.age >= sh.lockAt && sh.age < sh.lockAt + 210
      ? Math.sin(((sh.age - sh.lockAt) / 210) * Math.PI)
      : 0;

    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.globalAlpha = clamp(alpha, 0, 1);

    // 1) 通透明亮多面体穹顶底光
    const domeGrad = ctx.createRadialGradient(0, -4, r * 0.15, 0, 0, r * 1.08);
    domeGrad.addColorStop(0, th.dome0);
    domeGrad.addColorStop(0.55, th.dome1);
    domeGrad.addColorStop(0.84, th.dome2);
    domeGrad.addColorStop(1, th.dome3);
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.PI / 8;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r * 1.06;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // 2) 多面棱镜内折射晶格
    const rot = sh.age * 0.0014;
    ctx.strokeStyle = th.outerFrame;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.PI / 8;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r * 1.06;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = th.facetLine;
    ctx.lineWidth = 1.5;
    const innerR = r * 0.68;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.PI / 8;
      const ix = Math.cos(a) * innerR;
      const iy = Math.sin(a) * innerR * 1.04;
      const ox = Math.cos(a) * r * 0.98;
      const oy = Math.sin(a) * r * 1.04;
      ctx.moveTo(ix, iy);
      ctx.lineTo(ox, oy);
    }
    ctx.stroke();

    ctx.strokeStyle = th.innerFrame;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.PI / 8;
      const ix = Math.cos(a) * innerR;
      const iy = Math.sin(a) * innerR * 1.04;
      if (i === 0) ctx.moveTo(ix, iy);
      else ctx.lineTo(ix, iy);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = lockFlash > 0.1 ? '#FFFFFF' : th.rimGold;
    ctx.lineWidth = 2.0 + lockFlash * 2.0;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.PI / 8;
      const px = Math.cos(a) * (r + 1.8);
      const py = Math.sin(a) * (r * 1.06 + 1.8);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.PI / 8;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r * 1.06;
      ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : th.studAlt;
      ctx.beginPath();
      ctx.arc(px, py, 2.6, 0, TAU);
      ctx.fill();
    }

    // 3) 斜向通透玻璃扫光带
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.PI / 8;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r * 1.06;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.clip();
    const sweepPos = -r * 1.6 + ((sh.age * 0.24) % (r * 3.4));
    ctx.rotate(-0.55);
    const sg = ctx.createLinearGradient(sweepPos - 16, 0, sweepPos + 16, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)');
    sg.addColorStop(0.5, `rgba(255,255,255,${0.32 + lockFlash * 0.28})`);
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(sweepPos - 16, -r * 1.5, 32, r * 3);
    ctx.restore();

    // 4) 倾斜 3D 旋转微光环 + 3 枚公转钻石棱晶
    for (let ringIdx = 0; ringIdx < (sh.ampTier >= 2 ? 2 : 1); ringIdx++) {
      const tilt = ringIdx === 0 ? -0.26 : 0.30;
      const orbR = r * (ringIdx === 0 ? 1.24 : 1.36);
      const dir = ringIdx === 0 ? 1 : -1;
      ctx.save();
      ctx.rotate(tilt);
      ctx.strokeStyle = ringIdx === 0 ? th.ring0 : th.ring1;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, orbR, orbR * 0.30, 0, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([12, 10]);
      ctx.lineDashOffset = -sh.age * 0.09 * dir;
      ctx.beginPath();
      ctx.ellipse(0, 0, orbR * 0.96, orbR * 0.28, 0, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);

      for (let c = 0; c < 3; c++) {
        const ca = rot * 2.4 * dir + (c / 3) * TAU;
        const cx = Math.cos(ca) * orbR;
        const cy = Math.sin(ca) * orbR * 0.30;
        const depth = Math.sin(ca);
        const csz = 6.8 + depth * 2.2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = ringIdx === 0 ? th.gemDark0 : th.gemDark1;
        ctx.beginPath();
        ctx.moveTo(0, -csz * 1.4);
        ctx.lineTo(csz * 0.75, 0);
        ctx.lineTo(0, csz * 1.4);
        ctx.lineTo(-csz * 0.75, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = ringIdx === 0 ? th.gemLight0 : th.gemLight1;
        ctx.beginPath();
        ctx.moveTo(0, -csz * 1.35);
        ctx.lineTo(0, csz * 1.35);
        ctx.lineTo(-csz * 0.7, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, -csz * 0.35, 1.9, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // 5) 护幕落成闪光波纹
    if (lockFlash > 0.02) {
      const lp = clamp((sh.age - sh.lockAt) / 210, 0, 1);
      const lr = r * (1.0 + lp * 0.58);
      ctx.strokeStyle = th.lockRing;
      ctx.lineWidth = 4.2 * (1 - lp);
      ctx.globalAlpha = clamp(lockFlash * 0.92, 0, 1);
      ctx.beginPath();
      ctx.arc(0, 0, lr, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.0 * (1 - lp);
      ctx.beginPath();
      ctx.arc(0, 0, lr * 0.98, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* 凌厉清晰分层月牙刀光 */
  function drawCrescentSlash(ctx, sl) {
    const p = clamp(sl.age / sl.dur, 0, 1);
    if (p <= 0 || p >= 1) return;

    const sweepP = easeOutQuart(clamp(p / 0.30, 0, 1));
    const tailP = easeInQuad(clamp((p - 0.16) / 0.84, 0, 1));
    const alpha = p < 0.72 ? 1 : clamp((1 - p) / 0.28, 0, 1);
    if (alpha <= 0.02) return;

    const aHead = lerp(sl.startAngle, sl.endAngle, sweepP);
    const aTail = lerp(sl.startAngle, sl.endAngle, tailP * 0.85);
    if (Math.abs(aHead - aTail) < 0.03) return;

    const segs = 28;
    const thick = sl.thickness * (1 - tailP * 0.42);
    const rx = sl.rx;
    const ry = sl.ry;

    function buildCrescentPoly(widthScale, radialOffset) {
      const outer = [];
      const inner = [];
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const a = lerp(aTail, aHead, u);
        const profile = Math.pow(Math.sin(u * Math.PI), 0.58) * (0.45 + 0.65 * u);
        const w = thick * widthScale * profile;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);
        outer.push({ x: cosA * (rx + radialOffset), y: sinA * (ry + radialOffset) });
        inner.push({ x: cosA * Math.max(4, rx + radialOffset - w), y: sinA * Math.max(4, ry + radialOffset - w) });
      }
      ctx.beginPath();
      ctx.moveTo(outer[0].x, outer[0].y);
      for (let i = 1; i <= segs; i++) ctx.lineTo(outer[i].x, outer[i].y);
      for (let i = segs; i >= 0; i--) ctx.lineTo(inner[i].x, inner[i].y);
      ctx.closePath();
    }

    ctx.save();
    ctx.translate(sl.x, sl.y);
    ctx.rotate(sl.tilt);
    ctx.globalAlpha = clamp(alpha, 0, 1);

    ctx.fillStyle = sl.outerColor;
    buildCrescentPoly(1.22, 3.0);
    ctx.fill();

    ctx.fillStyle = sl.midColor;
    buildCrescentPoly(0.86, 1.2);
    ctx.fill();

    ctx.fillStyle = sl.hiColor;
    buildCrescentPoly(0.42, 0.5);
    ctx.fill();

    ctx.strokeStyle = sl.coreColor || '#FFFFFF';
    ctx.lineWidth = Math.max(2.0, thick * 0.13);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const a = lerp(aTail, aHead, u);
      const px = Math.cos(a) * rx;
      const py = Math.sin(a) * ry;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    if (p < 0.60) {
      const tipX = Math.cos(aHead) * rx;
      const tipY = Math.sin(aHead) * ry;
      drawStarFlare(ctx, tipX, tipY, 17 * (1 - p * 0.8), 0.20, 4, aHead, sl.midColor, sl.coreColor || '#FFFFFF', alpha);
    }

    ctx.restore();
  }

  /* 真实像素骨骼晶透残像缓存（支持任意 spriteId + 可选 colors / palette 晶化色带） */
  const _afterimageCache = new Map();
  const _BANK_CHARS = '.abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!@#$%^&()_+-=<>?[]{}|~';
  const _BANK_LUT = (function () {
    const lut = new Int8Array(128).fill(-1);
    for (let i = 0; i < _BANK_CHARS.length; i++) {
      const c = _BANK_CHARS.charCodeAt(i);
      if (c < 128) lut[c] = i;
    }
    return lut;
  })();

  const DEFAULT_AFTERIMAGE_RAMP = [
    [4, 120, 87, 230],
    [16, 185, 129, 215],
    [52, 211, 153, 215],
    [167, 243, 208, 225],
    [242, 255, 252, 242]
  ];

  function buildAfterimageRamp(paletteOrColors) {
    const pal = resolvePalette(paletteOrColors && paletteOrColors.palette ? paletteOrColors.palette : paletteOrColors);
    if (!pal) return { key: 'emerald', ramp: DEFAULT_AFTERIMAGE_RAMP };
    const alphas = [230, 215, 215, 225, 242];
    const stops = [0.05, 0.30, 0.56, 0.82, 0.98];
    const ramp = [];
    for (let i = 0; i < 5; i++) {
      const hex = pickPal(pal, stops[i]);
      const rgb = parseHexRgb(hex) || [52, 211, 153];
      ramp.push([rgb[0], rgb[1], rgb[2], alphas[i]]);
    }
    return { key: pal.join(','), ramp };
  }

  function getCrystalAfterimageCanvas(frameIdx, spriteId, paletteOrColors) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
    const bank = global.PIXEL_SPRITE_BANK;
    if (!bank) return null;
    const entry = (spriteId && bank[spriteId]) || bank.sylvia_silver || bank.sylvia_young || bank.sylvia_disguise;
    if (!entry || !Array.isArray(entry.frames) || !entry.frames.length) return null;

    let resolvedIdx = frameIdx;
    if (resolvedIdx == null) {
      if (entry.animMap && Array.isArray(entry.animMap.run) && entry.animMap.run.length) {
        resolvedIdx = entry.animMap.run[0];
      } else {
        resolvedIdx = 0;
      }
    }
    const idx = clamp(resolvedIdx | 0, 0, entry.frames.length - 1);
    const rampPack = buildAfterimageRamp(paletteOrColors);
    const key = `${entry.id}:${idx}:${rampPack.key}`;
    if (_afterimageCache.has(key)) return _afterimageCache.get(key);

    if (_afterimageCache.size >= MAX_AFTERIMAGE_CACHE) {
      const oldest = _afterimageCache.keys().next().value;
      if (oldest != null) _afterimageCache.delete(oldest);
    }

    const w = entry.w | 0;
    const h = entry.h | 0;
    const cvs = document.createElement('canvas');
    cvs.width = w;
    cvs.height = h;
    const c = cvs.getContext('2d');
    if (!c) return null;
    const img = c.createImageData(w, h);
    const rgba = img.data;
    const palLum = entry.palette.map(hex => {
      if (!hex || hex.length < 7) return -1;
      const n = parseInt(hex.slice(1, 7), 16);
      const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
      return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    });

    const ramp = rampPack.ramp;
    const rows = entry.frames[idx] || [];
    for (let y = 0; y < h && y < rows.length; y++) {
      const row = rows[y];
      if (!row) continue;
      let x = 0;
      const rLen = row.length;
      for (let i = 0; i < rLen && x < w; i++) {
        const code = row.charCodeAt(i);
        let rep = 1;
        if (i + 1 < rLen && row.charCodeAt(i + 1) === 42) {
          let j = i + 2, n = 0;
          while (j < rLen) {
            const d = row.charCodeAt(j) - 48;
            if (d < 0 || d > 9) break;
            n = n * 10 + d;
            j++;
          }
          rep = n > 0 ? n : 1;
          i = j - 1;
        }
        if (code === 46) { x += rep; continue; }
        const pi = code < 128 ? _BANK_LUT[code] : -1;
        const lum = pi > 0 ? palLum[pi] : -1;
        if (lum < 0) { x += rep; continue; }
        const col = ramp[Math.min(4, Math.max(0, Math.floor(lum * 4.8)))];
        const endX = Math.min(w, x + rep);
        for (; x < endX; x++) {
          const off = (y * w + x) << 2;
          rgba[off] = col[0];
          rgba[off + 1] = col[1];
          rgba[off + 2] = col[2];
          rgba[off + 3] = col[3];
        }
      }
    }
    c.putImageData(img, 0, 0);
    const res = {
      canvas: cvs,
      w,
      h,
      facing: entry.facing || 'right',
      feet: (entry.anchors && entry.anchors.feet) || [w * 0.5, h - 4]
    };
    _afterimageCache.set(key, res);
    return res;
  }

  /* 晶透光影残像（支持任意 spriteId 与可选 colors / palette 覆写） */
  function drawWindAfterimage(ctx, af) {
    const p = clamp(af.age / af.dur, 0, 1);
    const alpha = (1 - easeInQuad(p) * 0.82) * af.alpha;
    if (alpha <= 0.02) return;

    const pal = resolvePalette(af.palette);
    const c = af.colors || {};
    const lineA = c.lineA || (pal ? toRgba(pickPal(pal, 0.35), 0.58) : 'rgba(16,185,129,0.58)');
    const lineB = c.lineB || (pal ? toRgba(pickPal(pal, 0.85), 0.85) : 'rgba(204,251,241,0.85)');
    const auraColor = c.aura || (pal ? pickPal(pal, 0.56) : 'rgba(52,211,153,0.34)');
    const auraStart = c.aura || (pal ? toRgba(auraColor, 0.34) : 'rgba(52,211,153,0.34)');
    const auraEnd = withZeroAlpha(auraColor);
    const faceDir = (af.facing != null && af.facing < 0) ? -1 : 1;

    const spr = getCrystalAfterimageCanvas(
      af.frameIdx != null ? af.frameIdx : (af.spriteId ? null : 8),
      af.spriteId || null,
      af.palette || af.colors || null
    );

    ctx.save();
    ctx.translate(af.x, af.y);
    ctx.globalAlpha = clamp(alpha, 0, 1);

    // 背后疾风尾流扫线（自动随 faceDir 镜像）
    ctx.save();
    if (faceDir < 0) ctx.scale(-1, 1);
    for (let i = 0; i < 6; i++) {
      const ly = -76 + i * 12;
      const lw = 18 + (i % 3) * 11;
      const ox = -24 - lw - p * 16;
      ctx.fillStyle = i % 2 === 0 ? lineA : lineB;
      ctx.fillRect(ox, ly, lw, 2.2);
    }
    ctx.restore();

    if (spr) {
      const sc = af.scale * 0.88;
      const nativeDir = spr.facing === 'left' ? -1 : 1;
      ctx.scale(faceDir * nativeDir, 1);
      const dw = spr.w * sc;
      const dh = spr.h * sc;
      const dx = -spr.feet[0] * sc;
      const dy = -spr.feet[1] * sc;
      const auraCy = -dh * 0.48;
      const auraR = dw * 0.46;

      const auraSpr = _getCachedGlowSprite(auraStart, null, auraEnd, 0.5, 0.1);
      if (auraSpr && auraR > 0.5) {
        ctx.drawImage(auraSpr, -auraR, auraCy - auraR, auraR * 2, auraR * 2);
      } else {
        const bg = ctx.createRadialGradient(0, auraCy, 6, 0, auraCy, auraR);
        bg.addColorStop(0, auraStart);
        bg.addColorStop(1, auraEnd);
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(0, auraCy, auraR, 0, TAU);
        ctx.fill();
      }

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr.canvas, dx, dy, dw, dh);
    } else {
      const s = af.scale * 0.96;
      ctx.scale(faceDir * s, s);
      const grad = ctx.createLinearGradient(-18, -72, 22, -4);
      grad.addColorStop(0, c.sil0 || (pal ? toRgba(pickPal(pal, 0.20), 0.78) : 'rgba(5,150,105,0.78)'));
      grad.addColorStop(0.55, c.sil1 || (pal ? toRgba(pickPal(pal, 0.56), 0.82) : 'rgba(52,211,153,0.82)'));
      grad.addColorStop(1, c.sil2 || (pal ? toRgba(pickPal(pal, 0.92), 0.95) : 'rgba(240,255,250,0.95)'));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-24, -60);
      ctx.quadraticCurveTo(-4, -76, 10, -68);
      ctx.quadraticCurveTo(16, -60, 10, -48);
      ctx.lineTo(28, -42);
      ctx.lineTo(12, -36);
      ctx.lineTo(20, -8);
      ctx.lineTo(-14, -8);
      ctx.lineTo(-22, -32);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    ctx.restore();
  }

  /* 高大晶亮多面英雄棘簇（默认冰蓝，支持可选 colors / palette 覆写） */
  function resolveThornsTheme(th) {
    const pal = resolvePalette(th.palette);
    const c = th.colors || {};
    if (!pal && !th.colors) {
      return {
        glowInner: 'rgba(224,247,255,0.82)',
        glowMid: 'rgba(56,189,248,0.45)',
        glowEdge: 'rgba(14,165,233,0)',
        leftTop: '#FFFFFF',
        leftMid: th.goldAccent ? '#FEF9C3' : '#BAE6FD',
        leftBot: '#38BDF8',
        rightTop: '#67E8F9',
        rightMid: '#0EA5E9',
        rightBot: '#1658EB',
        stroke: '#1E40AF',
        ridge: '#FFFFFF',
        flareOuter: th.goldAccent ? '#FDE68A' : '#38BDF8',
        flareCore: '#FFFFFF'
      };
    }
    const pStroke = pal ? pickPal(pal, 0.0) : '#1E40AF';
    const pDark = pal ? pickPal(pal, 0.18) : '#1658EB';
    const pMid = pal ? pickPal(pal, 0.44) : '#0EA5E9';
    const pBright = pal ? pickPal(pal, 0.62) : '#38BDF8';
    const pHi = pal ? pickPal(pal, 0.78) : '#67E8F9';
    const pPale = pal ? pickPal(pal, 0.90) : '#BAE6FD';
    const pCore = pal ? pickPal(pal, 1.0) : '#FFFFFF';
    return {
      glowInner: c.glowInner || toRgba(pPale, 0.82),
      glowMid: c.glowMid || toRgba(pBright, 0.45),
      glowEdge: c.glowEdge || withZeroAlpha(pMid),
      leftTop: c.leftTop || pCore,
      leftMid: c.leftMid || (th.goldAccent ? '#FEF9C3' : pPale),
      leftBot: c.leftBot || pBright,
      rightTop: c.rightTop || pHi,
      rightMid: c.rightMid || pMid,
      rightBot: c.rightBot || pDark,
      stroke: c.stroke || pStroke,
      ridge: c.ridge || '#FFFFFF',
      flareOuter: c.flareOuter || (th.goldAccent ? '#FDE68A' : pBright),
      flareCore: c.flareCore || '#FFFFFF'
    };
  }

  function drawHeroThorns(ctx, th) {
    const p = clamp(th.age / th.dur, 0, 1);
    const erupt = easeOutBack(clamp(th.age / 190, 0, 1));
    const exit = th.age > th.dur - 260 ? clamp((th.dur - th.age) / 260, 0, 1) : 1;
    const alpha = exit;
    if (alpha <= 0.02) return;

    const col = resolveThornsTheme(th);

    ctx.save();
    ctx.translate(th.x, th.y);
    ctx.globalAlpha = clamp(alpha, 0, 1);

    // 底部明亮辉光
    const gg = ctx.createRadialGradient(0, 0, 3, 0, 0, 38 * erupt);
    gg.addColorStop(0, col.glowInner);
    gg.addColorStop(0.55, col.glowMid);
    gg.addColorStop(1, col.glowEdge);
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.ellipse(0, 2, 38 * erupt, 12 * erupt, 0, 0, TAU);
    ctx.fill();

    for (let i = 0; i < th.spikes.length; i++) {
      const sp = th.spikes[i];
      const spErupt = easeOutBack(clamp((th.age - sp.delay) / 180, 0, 1));
      if (spErupt <= 0.02) continue;
      const h = sp.h * spErupt * (1 - clamp((p - 0.78) / 0.22, 0, 1) * 0.25);
      const w = sp.w;
      const tipX = sp.dx + sp.lean * spErupt;
      const tipY = -h;
      const baseL = sp.dx - w * 0.52;
      const baseR = sp.dx + w * 0.52;
      const midX = sp.dx - w * 0.1 + sp.lean * spErupt * 0.45;

      const leftG = ctx.createLinearGradient(tipX, tipY, baseL, 0);
      leftG.addColorStop(0, col.leftTop);
      leftG.addColorStop(0.35, col.leftMid);
      leftG.addColorStop(1, col.leftBot);
      ctx.fillStyle = leftG;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(baseL, 2);
      ctx.lineTo(midX, 2);
      ctx.closePath();
      ctx.fill();

      const rightG = ctx.createLinearGradient(tipX, tipY, baseR, 0);
      rightG.addColorStop(0, col.rightTop);
      rightG.addColorStop(0.42, col.rightMid);
      rightG.addColorStop(1, col.rightBot);
      ctx.fillStyle = rightG;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(midX, 2);
      ctx.lineTo(baseR, 2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = col.stroke;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(baseL, 2);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(baseR, 2);
      ctx.stroke();

      ctx.strokeStyle = col.ridge;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY + 1);
      ctx.lineTo(midX, 0);
      ctx.stroke();

      if (th.age > sp.delay + 120 && th.age < th.dur - 240 && sp.primary) {
        const tw = 0.65 + 0.35 * Math.sin(th.age * 0.02 + i * 1.9);
        drawStarFlare(ctx, tipX, tipY, 10 * tw, 0.24, 4, th.age * 0.004, col.flareOuter, col.flareCore, alpha * tw);
      }
    }
    ctx.restore();
  }

  /* 地面晶亮脉络（默认冰脉，支持可选 colors / palette 覆写） */
  function resolveVeinTheme(vein) {
    const pal = resolvePalette(vein.palette);
    const c = vein.colors || {};
    if (!pal && !vein.colors) {
      return {
        glow: 'rgba(56,189,248,0.48)',
        outer: '#1658EB',
        mid: '#67E8F9',
        core: '#FFFFFF',
        spurOuter: '#0EA5E9',
        spurInner: '#E0F7FF',
        sparkOuter: '#38BDF8',
        sparkCore: '#FFFFFF'
      };
    }
    const pOuter = pal ? pickPal(pal, 0.18) : '#1658EB';
    const pSpur = pal ? pickPal(pal, 0.44) : '#0EA5E9';
    const pMid = pal ? pickPal(pal, 0.72) : '#67E8F9';
    const pPale = pal ? pickPal(pal, 0.88) : '#E0F7FF';
    const pCore = pal ? pickPal(pal, 1.0) : '#FFFFFF';
    return {
      glow: c.glow || toRgba(pMid, 0.48),
      outer: c.outer || pOuter,
      mid: c.mid || pMid,
      core: c.core || pCore,
      spurOuter: c.spurOuter || pSpur,
      spurInner: c.spurInner || pPale,
      sparkOuter: c.sparkOuter || pMid,
      sparkCore: c.sparkCore || pCore
    };
  }

  function drawIceVein(ctx, vein) {
    const grow = vein._isHolding
      ? clamp(vein.holdProgress != null ? vein.holdProgress : 0.88, 0, 1)
      : (vein._holdSnapped
        ? 1
        : (vein._gatedHold
          ? 0.86 * easeOutCubic(clamp(vein.age / vein.growMs, 0, 1))
          : easeOutCubic(clamp(vein.age / vein.growMs, 0, 1))));
    const exit = vein._isHolding
      ? 1
      : (vein.age > vein.dur - 320 ? clamp((vein.dur - vein.age) / 320, 0, 1) : 1);
    if (grow <= 0.01 || exit <= 0.01) return;

    const pts = vein.pts;
    if (!pts || pts.length < 2) return;
    const totalSegs = pts.length - 1;
    const maxSeg = grow * totalSegs;
    const col = resolveVeinTheme(vein);

    function tracePartial() {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 0; i < totalSegs; i++) {
        if (i + 1 <= maxSeg) {
          ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
        } else if (i < maxSeg) {
          const frac = maxSeg - i;
          ctx.lineTo(lerp(pts[i].x, pts[i + 1].x, frac), lerp(pts[i].y, pts[i + 1].y, frac));
          break;
        }
      }
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = clamp(exit, 0, 1);

    ctx.strokeStyle = col.glow;
    ctx.lineWidth = vein.width * 3.1;
    tracePartial();
    ctx.stroke();

    ctx.strokeStyle = col.outer;
    ctx.lineWidth = vein.width * 1.7;
    tracePartial();
    ctx.stroke();

    ctx.strokeStyle = col.mid;
    ctx.lineWidth = vein.width;
    tracePartial();
    ctx.stroke();

    ctx.strokeStyle = col.core;
    ctx.lineWidth = Math.max(1.2, vein.width * 0.42);
    tracePartial();
    ctx.stroke();

    const spurs = vein.spurs || [];
    for (let b = 0; b < spurs.length; b++) {
      const sp = spurs[b];
      if (grow < sp.at) continue;
      const spP = easeOutCubic(clamp((grow - sp.at) / 0.14, 0, 1));
      ctx.strokeStyle = col.spurOuter;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y);
      ctx.lineTo(sp.x + sp.dx * spP, sp.y + sp.dy * spP);
      ctx.stroke();

      ctx.strokeStyle = col.spurInner;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y);
      ctx.lineTo(sp.x + sp.dx * spP, sp.y + sp.dy * spP);
      ctx.stroke();
    }

    if (grow < 0.99) {
      const idx = Math.min(totalSegs - 1, Math.floor(maxSeg));
      const frac = maxSeg - idx;
      const hx = lerp(pts[idx].x, pts[idx + 1].x, frac);
      const hy = lerp(pts[idx].y, pts[idx + 1].y, frac);
      const flareR = vein._isHolding ? (14 + 3 * Math.sin((vein._holdWaitMs || 0) * 0.02)) : 12;
      drawStarFlare(ctx, hx, hy, flareR, 0.28, 4, (vein.age + (vein._holdWaitMs || 0)) * 0.02, col.sparkOuter, col.sparkCore, 1);
    }

    ctx.restore();
  }

  /* 高空倾斜落下的明亮星霜冰柱/光雨（支持可选 colors / palette 覆写） */
  function drawSkyIcicleBeam(ctx, bm) {
    const p = clamp(bm.age / bm.dur, 0, 1);
    if (!bm._isHolding && (p <= 0 || p >= 1)) return;

    const pal = resolvePalette(bm.palette);
    const c = bm.colors || {};
    const glowMid = c.glowMid || (pal ? toRgba(pickPal(pal, 0.60), 0.74) : (bm.gold ? 'rgba(253,230,138,0.75)' : 'rgba(56,189,248,0.72)'));
    const glowHead = c.glowHead || (pal ? pickPal(pal, 0.80) : (bm.gold ? '#FDE68A' : '#67E8F9'));
    const edgeColor = c.edge || (pal ? pickPal(pal, 0.22) : (bm.gold ? '#F59E0B' : '#1658EB'));
    const tipColor = c.tip || (pal ? pickPal(pal, 0.45) : '#0EA5E9');
    const impactColor = c.impact || (pal ? pickPal(pal, 0.65) : (bm.gold ? '#FDE68A' : '#38BDF8'));
    const coreColor = c.core || '#FFFFFF';

    const travelRef = Number.isFinite(bm.holdTravelMs) && bm.holdTravelMs > 0 ? bm.holdTravelMs : (bm.dur * 0.48);
    let fallP;
    let fade;
    let showImpact = false;
    if (bm._isHolding) {
      fallP = clamp(bm.holdProgress != null ? bm.holdProgress : 0.88, 0.05, 0.96);
      fade = 1;
      showImpact = false;
    } else if (bm._gatedHold && !bm._holdSnapped) {
      fallP = 0.86 * easeInQuad(clamp(bm.age / travelRef, 0, 1));
      fade = 1;
      showImpact = false;
    } else {
      fallP = easeInQuad(clamp(p / 0.48, 0, 1));
      fade = p < 0.48 ? 1 : clamp(1 - (p - 0.48) / 0.52, 0, 1);
      showImpact = p >= 0.46;
    }

    const headX = lerp(bm.x0, bm.x1, fallP);
    const headY = lerp(bm.y0, bm.y1, fallP);
    const tailFrac = Math.max(0, fallP - 0.45);
    const tailX = lerp(bm.x0, bm.x1, tailFrac);
    const tailY = lerp(bm.y0, bm.y1, tailFrac);

    ctx.save();
    ctx.globalAlpha = clamp(fade, 0, 1);
    ctx.lineCap = 'round';

    const g = ctx.createLinearGradient(tailX, tailY, headX, headY);
    g.addColorStop(0, withZeroAlpha(glowHead));
    g.addColorStop(0.55, glowMid);
    g.addColorStop(1, glowHead);
    ctx.strokeStyle = g;
    ctx.lineWidth = bm.width * 2.4;
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(headX, headY);
    ctx.stroke();

    ctx.strokeStyle = edgeColor;
    ctx.lineWidth = bm.width * 1.15;
    ctx.beginPath();
    ctx.moveTo(lerp(tailX, headX, 0.25), lerp(tailY, headY, 0.25));
    ctx.lineTo(headX, headY);
    ctx.stroke();

    ctx.strokeStyle = coreColor;
    ctx.lineWidth = Math.max(1.8, bm.width * 0.48);
    ctx.beginPath();
    ctx.moveTo(lerp(tailX, headX, 0.35), lerp(tailY, headY, 0.35));
    ctx.lineTo(headX, headY);
    ctx.stroke();

    if (bm._isHolding || (bm._gatedHold && !bm._holdSnapped) || p < 0.58) {
      const ang = Math.atan2(bm.y1 - bm.y0, bm.x1 - bm.x0);
      ctx.save();
      ctx.translate(headX, headY);
      ctx.rotate(ang);
      ctx.fillStyle = tipColor;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-4, -5.5);
      ctx.lineTo(-14, 0);
      ctx.lineTo(-4, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-3, -2.8);
      ctx.lineTo(-9, 0);
      ctx.lineTo(-3, 2.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (showImpact) {
      const ip = clamp((p - 0.46) / 0.54, 0, 1);
      const ir = 10 + easeOutCubic(ip) * 28;
      ctx.strokeStyle = impactColor;
      ctx.lineWidth = 2.6 * (1 - ip);
      ctx.beginPath();
      ctx.ellipse(bm.x1, bm.y1, ir, ir * 0.32, 0, 0, TAU);
      ctx.stroke();
      drawStarFlare(ctx, bm.x1, bm.y1 - 4, 18 * (1 - ip * 0.8), 0.22, 4, ip * 1.2, impactColor, coreColor, 1 - ip);
    }

    ctx.restore();
  }

  /* 连续流光轨迹/丝带 */
  function drawLuminousRibbon(ctx, rb) {
    const pts = rb.pts;
    if (!pts || pts.length < 2) return;
    const fade = rb._isHolding
      ? 1
      : (rb.age > rb.dur - rb.fadeOut ? clamp((rb.dur - rb.age) / rb.fadeOut, 0, 1) : 1);
    if (fade <= 0.01) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = clamp(fade * rb.alpha, 0, 1);

    const coreColor = rb.coreColor || '#FFFFFF';
    for (let i = 1; i < pts.length; i++) {
      const u = i / (pts.length - 1);
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const w = rb.width * (0.22 + 0.78 * Math.sin(u * Math.PI * 0.85));

      ctx.strokeStyle = rb.outerColor;
      ctx.lineWidth = w * 2.1;
      ctx.globalAlpha = clamp(fade * rb.alpha * 0.36 * u, 0, 1);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      ctx.strokeStyle = rb.midColor;
      ctx.lineWidth = w;
      ctx.globalAlpha = clamp(fade * rb.alpha * 0.92 * u, 0, 1);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      ctx.strokeStyle = coreColor;
      ctx.lineWidth = Math.max(1.2, w * 0.38);
      ctx.globalAlpha = clamp(fade * rb.alpha * u, 0, 1);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* 高压水流/能量光束增亮层（默认清透碧蓝水柱，支持可选 colors / palette 覆写） */
  function resolveWaterStreamTheme(ws) {
    const pal = resolvePalette(ws.palette);
    const c = ws.colors || {};
    if (!pal && !ws.colors) {
      return {
        edge: 'rgba(3,105,161,0.0)',
        mid: 'rgba(14,165,233,0.58)',
        inner: 'rgba(103,232,249,0.82)',
        strand: 'rgba(224,249,255,0.88)',
        core: 'rgba(255,255,255,0.92)',
        ring: '#67E8F9',
        ringHot: '#FFFFFF'
      };
    }
    const pEdge = pal ? pickPal(pal, 0.08) : '#0369A1';
    const pMid = pal ? pickPal(pal, 0.42) : '#0EA5E9';
    const pInner = pal ? pickPal(pal, 0.72) : '#67E8F9';
    const pPale = pal ? pickPal(pal, 0.90) : '#E0F9FF';
    const pCore = pal ? pickPal(pal, 1.0) : '#FFFFFF';
    return {
      edge: c.edge || withZeroAlpha(pEdge),
      mid: c.mid || toRgba(pMid, 0.58),
      inner: c.inner || toRgba(pInner, 0.82),
      strand: c.strand || toRgba(pPale, 0.88),
      core: c.core || toRgba(pCore, 0.92),
      ring: c.ring || pInner,
      ringHot: c.ringHot || '#FFFFFF'
    };
  }

  function drawWaterStreamOverlay(ctx, ws) {
    const grow = ws._isHolding
      ? clamp(ws.holdProgress != null ? ws.holdProgress : 0.88, 0, 1)
      : (ws._holdSnapped
        ? 1
        : (ws._gatedHold
          ? 0.86 * easeOutCubic(clamp(ws.age / ws.extendMs, 0, 1))
          : easeOutCubic(clamp(ws.age / ws.extendMs, 0, 1))));
    const fade = ws._isHolding
      ? 1
      : (ws.age > ws.dur - 190 ? clamp((ws.dur - ws.age) / 190, 0, 1) : 1);
    if (grow <= 0.02 || fade <= 0.02) return;

    const col = resolveWaterStreamTheme(ws);
    const dx = ws.x1 - ws.x0;
    const dy = ws.y1 - ws.y0;
    const dist = Math.hypot(dx, dy) || 1;
    const ang = Math.atan2(dy, dx);
    const len = dist * grow;
    const animAge = ws.age + (ws._holdWaitMs || 0);
    const w = ws.width * (0.85 + 0.15 * Math.sin(animAge * 0.045));

    ctx.save();
    ctx.translate(ws.x0, ws.y0);
    ctx.rotate(ang);
    ctx.globalAlpha = clamp(fade, 0, 1);

    const g = ctx.createLinearGradient(0, -w, 0, w);
    g.addColorStop(0, col.edge);
    g.addColorStop(0.2, col.mid);
    g.addColorStop(0.5, col.inner);
    g.addColorStop(0.8, col.mid);
    g.addColorStop(1, col.edge);
    ctx.fillStyle = g;
    ctx.fillRect(0, -w, len, w * 2);

    ctx.lineWidth = 2.6;
    ctx.strokeStyle = col.strand;
    for (let strand = 0; strand < 2; strand++) {
      ctx.beginPath();
      const ph = strand * Math.PI - ws.age * 0.026;
      for (let x = 0; x <= len; x += 8) {
        const y = Math.sin(x * 0.055 + ph) * (w * 0.62);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    ctx.fillStyle = col.core;
    ctx.fillRect(0, -w * 0.19, len, w * 0.38);

    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const rp = ((ws.age * 0.0045 + rIdx / 3) % 1);
      const rx = rp * len;
      ctx.strokeStyle = rp > 0.7 ? col.ringHot : col.ring;
      ctx.lineWidth = 2.0 * (1 - rp * 0.4);
      ctx.beginPath();
      ctx.ellipse(rx, 0, 5, w * (0.85 + rp * 0.35), 0, 0, TAU);
      ctx.stroke();
    }

    ctx.restore();
  }

  const SQRT3_HALF = 0.8660254037844386;

  /* 粒子绘制（含原有 shard/drop/snow/leaf/spark/star + 新增 cross/petal/ringlet）
     高频无旋转分支（star/mote/cross）免 save/restore，旋转/缩放分支保留 save/restore 防串味 */
  function drawParticle(ctx, pt, batchMode) {
    const lifeRatio = clamp(pt.life / pt.maxLife, 0, 1);
    const alpha = Math.min(1, lifeRatio * 2.4) * pt.alpha;
    if (alpha <= 0.02) return;

    const kind = pt.kind;
    const px = pt.x;
    const py = pt.y;
    const a = clamp(alpha, 0, 1);

    if (kind === 'cross') {
      // 新增形态 1：治疗翠绿十字光尘（清透发光十字 + 离屏缓存柔光微晕，无旋转免 save/restore）
      let prevAlpha, prevFill, prevComp;
      if (!batchMode) {
        prevAlpha = ctx.globalAlpha;
        prevFill = ctx.fillStyle;
        prevComp = ctx.globalCompositeOperation;
      }
      ctx.globalAlpha = a;

      const tw = 0.80 + 0.20 * Math.sin(pt.age * 0.02 + pt.seed);
      const s = pt.size * tw;
      const haloR = s * 1.85;
      const colMain = pt.color || '#34D399';
      const colEdge = pt.color2 || '#059669';

      if (haloR > 0.5) {
        const haloInner = toRgba(colMain, 0.52);
        const haloOuter = withZeroAlpha(colMain);
        const haloSpr = _getCachedGlowSprite(haloInner, null, haloOuter);
        if (haloSpr) {
          ctx.drawImage(haloSpr, px - haloR, py - haloR, haloR * 2, haloR * 2);
        } else {
          const hg = ctx.createRadialGradient(px, py, 0, px, py, haloR);
          hg.addColorStop(0, haloInner);
          hg.addColorStop(1, haloOuter);
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(px, py, haloR, 0, TAU);
          ctx.fill();
        }
      }

      const armOuter = s * 1.32;
      const barOuter = Math.max(2.0, s * 0.56);
      ctx.fillStyle = colEdge;
      ctx.fillRect(px - barOuter * 0.5, py - armOuter, barOuter, armOuter * 2);
      ctx.fillRect(px - armOuter, py - barOuter * 0.5, armOuter * 2, barOuter);

      const armMid = s * 1.14;
      const barMid = Math.max(1.4, s * 0.38);
      ctx.fillStyle = colMain;
      ctx.fillRect(px - barMid * 0.5, py - armMid, barMid, armMid * 2);
      ctx.fillRect(px - armMid, py - barMid * 0.5, armMid * 2, barMid);

      const armCore = s * 0.86;
      const barCore = Math.max(1.0, s * 0.20);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(px - barCore * 0.5, py - armCore, barCore, armCore * 2);
      ctx.fillRect(px - armCore, py - barCore * 0.5, armCore * 2, barCore);

      if (!batchMode) {
        ctx.globalAlpha = prevAlpha;
        ctx.fillStyle = prevFill;
        if (ctx.globalCompositeOperation !== prevComp) ctx.globalCompositeOperation = prevComp;
      }
      return;
    }

    if (
      kind === 'star' || kind === 'mote' || (
        kind !== 'shard' && kind !== 'drop' && kind !== 'snow' &&
        kind !== 'leaf' && kind !== 'spark' && kind !== 'petal' && kind !== 'ringlet'
      )
    ) {
      // 'star' / 'mote': 高频璀璨菱形微星（无旋转免 save/restore）
      let prevAlpha, prevFill, prevComp;
      if (!batchMode) {
        prevAlpha = ctx.globalAlpha;
        prevFill = ctx.fillStyle;
        prevComp = ctx.globalCompositeOperation;
      }
      ctx.globalAlpha = a;

      const tw = 0.72 + 0.28 * Math.sin(pt.age * 0.024 + pt.seed);
      const s = pt.size * tw;
      const sOuter = s * 1.4;
      const sDiag = s * 0.55;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(px, py - sOuter);
      ctx.lineTo(px + sDiag, py - sDiag);
      ctx.lineTo(px + sOuter, py);
      ctx.lineTo(px + sDiag, py + sDiag);
      ctx.lineTo(px, py + sOuter);
      ctx.lineTo(px - sDiag, py + sDiag);
      ctx.lineTo(px - sOuter, py);
      ctx.lineTo(px - sDiag, py - sDiag);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1, s * 0.42), 0, TAU);
      ctx.fill();

      if (!batchMode) {
        ctx.globalAlpha = prevAlpha;
        ctx.fillStyle = prevFill;
        if (ctx.globalCompositeOperation !== prevComp) ctx.globalCompositeOperation = prevComp;
      }
      return;
    }

    // 涉及旋转 / 缩放 / lineCap 的粒子形态统一保留 save/restore 保证零状态串味
    ctx.save();
    ctx.translate(px, py);
    ctx.globalAlpha = a;

    if (kind === 'shard') {
      ctx.rotate(pt.rot);
      const s = pt.size;
      ctx.fillStyle = pt.color2 || '#1658EB';
      ctx.beginPath();
      ctx.moveTo(s * 1.4, 0);
      ctx.lineTo(0, -s * 0.68);
      ctx.lineTo(-s * 1.2, 0);
      ctx.lineTo(0, s * 0.68);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(s * 1.4, 0);
      ctx.lineTo(0, -s * 0.68);
      ctx.lineTo(-s * 1.2, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-s * 0.15, -s * 0.35, Math.max(1.5, s * 0.55), Math.max(1.2, s * 0.25));
    } else if (kind === 'drop') {
      const ang = Math.atan2(pt.vy, pt.vx);
      ctx.rotate(ang);
      const s = pt.size;
      ctx.fillStyle = pt.color2 || '#0284C7';
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 1.5, s * 0.78, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.ellipse(s * 0.15, -s * 0.1, s * 1.15, s * 0.52, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(s * 0.45, -s * 0.2, Math.max(1, s * 0.28), 0, TAU);
      ctx.fill();
    } else if (kind === 'snow') {
      ctx.rotate(pt.rot);
      const s = pt.size;
      const hx = s * 0.5;
      const hy = s * SQRT3_HALF;
      ctx.strokeStyle = pt.color2 || '#38BDF8';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-s, 0); ctx.lineTo(s, 0);
      ctx.moveTo(-hx, -hy); ctx.lineTo(hx, hy);
      ctx.moveTo(hx, -hy); ctx.lineTo(-hx, hy);
      ctx.stroke();

      const s2 = s * 0.85;
      const hx2 = s2 * 0.5;
      const hy2 = s2 * SQRT3_HALF;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-s2, 0); ctx.lineTo(s2, 0);
      ctx.moveTo(-hx2, -hy2); ctx.lineTo(hx2, hy2);
      ctx.moveTo(hx2, -hy2); ctx.lineTo(-hx2, hy2);
      ctx.stroke();
    } else if (kind === 'leaf') {
      ctx.rotate(pt.rot);
      const flip = Math.cos(pt.age * 0.011 + pt.seed);
      ctx.scale(1, 0.35 + 0.65 * Math.abs(flip));
      const s = pt.size;
      ctx.fillStyle = pt.color2 || '#059669';
      ctx.beginPath();
      ctx.moveTo(s * 1.45, 0);
      ctx.quadraticCurveTo(0, -s * 0.85, -s * 1.35, 0);
      ctx.quadraticCurveTo(0, s * 0.85, s * 1.45, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(s * 1.3, 0);
      ctx.quadraticCurveTo(0, -s * 0.55, -s * 1.1, 0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-s * 1.0, 0);
      ctx.lineTo(s * 1.1, 0);
      ctx.stroke();
    } else if (kind === 'spark') {
      const ang = Math.atan2(pt.vy, pt.vx);
      const spd = Math.hypot(pt.vx, pt.vy);
      const len = clamp(pt.size * 2.2 + spd * 0.025, 5, 24);
      ctx.rotate(ang);
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = pt.size * 0.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(2, 0);
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(1, pt.size * 0.42);
      ctx.beginPath();
      ctx.moveTo(-len * 0.55, 0);
      ctx.lineTo(2, 0);
      ctx.stroke();
    } else if (kind === 'petal') {
      // 新增形态 2：红莲火瓣 / 风花瓣（3D 翻滚双瓣心缺轮廓 + 亮棱高光）
      ctx.rotate(pt.rot);
      const flip = Math.cos(pt.age * 0.012 + pt.seed);
      ctx.scale(1, 0.36 + 0.64 * Math.abs(flip));
      const s = pt.size;
      const colEdge = pt.color2 || '#EA580C';
      const colFill = pt.color || '#FCD34D';

      ctx.fillStyle = colEdge;
      ctx.beginPath();
      ctx.moveTo(-s * 1.15, 0);
      ctx.bezierCurveTo(-s * 0.45, -s * 0.95, s * 0.85, -s * 0.95, s * 1.25, -s * 0.28);
      ctx.lineTo(s * 0.88, 0);
      ctx.lineTo(s * 1.25, s * 0.28);
      ctx.bezierCurveTo(s * 0.85, s * 0.95, -s * 0.45, s * 0.95, -s * 1.15, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = colFill;
      ctx.beginPath();
      ctx.moveTo(-s * 0.90, -s * 0.04);
      ctx.bezierCurveTo(-s * 0.28, -s * 0.72, s * 0.68, -s * 0.72, s * 1.05, -s * 0.20);
      ctx.lineTo(s * 0.64, 0);
      ctx.quadraticCurveTo(0, s * 0.18, -s * 0.90, -s * 0.04);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(-s * 0.78, 0);
      ctx.quadraticCurveTo(s * 0.15, -s * 0.28, s * 0.82, -s * 0.12);
      ctx.stroke();
    } else if (kind === 'ringlet') {
      // 新增形态 3：蚀月紫银微环（优雅自旋微环 + 珍珠钻石光珠，免内嵌 save/restore）
      const ageP = 1 - lifeRatio;
      const s = pt.size * (0.72 + 0.58 * easeOutCubic(ageP));
      const sy = pt.sy != null ? pt.sy : 0.86;
      const colRing = pt.color || '#DDD6FE';
      const colOuter = pt.color2 || '#6D28D9';

      ctx.rotate(pt.rot);

      ctx.globalAlpha = clamp(alpha * 0.62, 0, 1);
      ctx.strokeStyle = colOuter;
      ctx.lineWidth = Math.max(1.8, pt.size * 0.42);
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 1.04, s * sy * 1.04, 0, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = a;

      ctx.strokeStyle = colRing;
      ctx.lineWidth = Math.max(1.1, pt.size * 0.24);
      ctx.beginPath();
      ctx.ellipse(0, 0, s, s * sy, 0, 0, TAU);
      ctx.stroke();

      // 月牙银白亮缘 + 钻石光点
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(0.9, pt.size * 0.16);
      ctx.beginPath();
      ctx.ellipse(0, 0, s, s * sy, 0, -0.75, 0.85);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(s, 0, Math.max(1.2, pt.size * 0.24), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ============================================================================
     核心内置 9 招原版元数据与编排（8 招保持原版不变 + ice_crystal 供 Pack 1 覆盖）
     ============================================================================ */
  const CORE_SKILLS_META = [
    {
      id: 'ice_crystal',
      name: '冰晶术',
      en: 'Ice Crystal',
      kind: 'projectile',
      targetMode: 'single',
      duration: 1220,
      peakMs: 510,
      accent: '#38BDF8',
      desc: '明亮聚能晶环 → 电光冰枪疾射 → 裂纹晶块爆裂飞散'
    },
    {
      id: 'tri_prism_ice',
      name: '三棱冰晶',
      en: 'Tri-Prism Ice',
      kind: 'barrage',
      targetMode: 'single',
      duration: 1400,
      peakMs: 590,
      accent: '#0EA5E9',
      desc: '上/中/下三轨错峰 110ms 齐射棱晶冰枪 → 三连晶爆电弧'
    },
    {
      id: 'starfrost_scatter',
      name: '星霜散华',
      en: 'Starfrost Scatter',
      kind: 'ultimate',
      targetMode: 'single',
      duration: 1720,
      peakMs: 880,
      accent: '#7DD3FC',
      desc: '旋转冰蓝天穹法阵 + 8 道倾斜星霜光雨 → 巨型雪花金星爆'
    },
    {
      id: 'raging_surge',
      name: '激流涌',
      en: 'Raging Surge',
      kind: 'beam',
      targetMode: 'single',
      duration: 1460,
      peakMs: 580,
      accent: '#06B6D4',
      desc: '碧蓝涌泉 → 精准胸口高压清透水柱 + 翻涌巨浪满屏水花'
    },
    {
      id: 'water_cleave',
      name: '断水刃',
      en: 'Water Cleave',
      kind: 'melee',
      targetMode: 'single',
      duration: 1180,
      peakMs: 430,
      accent: '#22D3EE',
      desc: '极速跃进双连天蓝×电光青×纯白锋芒月牙交叉斩 + 飞溅水珠'
    },
    {
      id: 'frost_thorn_field',
      name: '霜域棘阵',
      en: 'Frost Thorn Field',
      kind: 'aoe',
      targetMode: 'multi',
      duration: 1680,
      peakMs: 680,
      accent: '#38BDF8',
      desc: '冰脉迅速蔓延 3 敌 → 70ms 节拍依次破土高大冰棘 + 飘雪全覆盖'
    },
    {
      id: 'steel_ice_curtain',
      name: '钢冰护幕',
      en: 'Steel Ice Curtain',
      kind: 'buff',
      targetMode: 'self',
      duration: 1520,
      peakMs: 620,
      accent: '#FDE68A',
      desc: '通透明亮冰蓝×淡金多面棱镜护盾 + 旋转晶环 + 落成闪光'
    },
    {
      id: 'sword_send_slash',
      name: '送刀斩',
      en: 'Sword Send Slash',
      kind: 'melee',
      targetMode: 'single',
      duration: 1220,
      peakMs: 430,
      accent: '#67E8F9',
      desc: '凌厉冰青×纯白大弧刀光 + 二段反手十字晶斩 + 高能爆星'
    },
    {
      id: 'wind_afterimage',
      name: '风行残像',
      en: 'Wind Afterimage',
      kind: 'dash',
      targetMode: 'single',
      duration: 1380,
      peakMs: 500,
      accent: '#34D399',
      desc: '明亮翡翠青双道旋风疾驰 + 三重晶透残像 + 飘散风叶星光'
    }
  ];

  const CORE_HANDLERS = {
    /* ---------- 1. 冰晶术 (ice_crystal，1 拍门控，可由 Pack 1 覆盖) ---------- */
    ice_crystal(kit, o) {
      const { from, to, groundY, targetGroundY, amp, ampScale, icePal } = o;
      const dir = o.facing < 0 ? -1 : 1;
      const travelMs = 200;
      kit.scheduleTimeline([
        {
          at: 0,
          fn() {
            kit.spawnPfx('magic_circle_cast', { palette: icePal }, {
              x: from.x - 16 * dir, y: groundY + 2, scale: 1.2 * ampScale,
              preWarmSec: 0.92, timeScale: 2.1, durMs: 420, layer: 'back',
              glowColor: 'rgba(56,189,248,0.45)', glowRadius: 48, glowAlpha: 0.45
            });
            kit.addMagicCircle({
              x: from.x - 16 * dir, y: groundY + 2, radius: 42 * ampScale, sy: 0.32,
              goldTriple: amp >= 3, dur: 460
            });
            kit.spawnPfx('ice_crystal', { palette: icePal, height: 22 }, {
              x: from.x + 8 * dir, y: from.y + 24, scale: 0.84 * ampScale,
              durMs: 260, fadeOutMs: 80, layer: 'front'
            });
            kit.addStarFlare({
              x: from.x + 8 * dir, y: from.y, r0: 4, r1: 28 * ampScale,
              outerColor: '#38BDF8', coreColor: '#FFFFFF', dur: 240
            });
            kit.triggerAmpCastAura(from.x - 16 * dir, groundY, amp, false);
            kit.spawnBurstParticles(from.x + 8 * dir, from.y, 12, 'star', {
              spdMin: 25, spdMax: 85, colors: ['#E0F7FF', '#67E8F9', '#38BDF8'],
              gravity: -20, lifeMin: 220, lifeMax: 380
            });
          }
        },
        {
          at: 165,
          fn() {
            const startX = from.x + 6 * dir;
            const dx = to.x - startX;
            const dy = to.y - from.y;
            const ang = Math.atan2(dy, dx);
            const ribbon = kit.addRibbon({
              pts: [{ x: startX, y: from.y }],
              width: 6.0 * ampScale,
              outerColor: '#1658EB',
              midColor: '#38BDF8',
              alpha: 0.92,
              dur: 420,
              fadeOut: 220,
              holdGate: 0,
              holdTravelMs: travelMs
            });

            kit.spawnPfx('ice_lance', { palette: icePal, length: 44 }, {
              x: startX, y: from.y,
              angle: ang,
              scale: 1.15 * ampScale,
              timeScale: 1.4,
              durMs: travelMs + 70,
              fadeInMs: 25,
              fadeOutMs: 60,
              layer: 'front',
              glowColor: 'rgba(56,189,248,0.50)', glowRadius: 26, glowAlpha: 0.44,
              holdGate: 0,
              holdTravelMs: travelMs,
              snapFadeMs: 55,
              onUpdate(slot, dtSec, age) {
                const p = kit.evalHoldProgress(slot, travelMs);
                slot.x = lerp(startX, to.x, p);
                slot.y = lerp(from.y, to.y, p);
                if (p < 0.995) {
                  ribbon.pts.push({ x: slot.x, y: slot.y });
                  if (ribbon.pts.length > 20) ribbon.pts.shift();
                  if (!slot._isHolding || Math.random() < 0.35) {
                    kit.addParticle({
                      kind: Math.random() < 0.55 ? 'shard' : 'star',
                      x: slot.x - Math.cos(ang) * 12 + (Math.random() - 0.5) * 10,
                      y: slot.y - Math.sin(ang) * 12 + (Math.random() - 0.5) * 10,
                      vx: -Math.cos(ang) * 52 + (Math.random() - 0.5) * 36,
                      vy: -Math.sin(ang) * 52 + (Math.random() - 0.5) * 36,
                      size: 2.2 + Math.random() * 2.2,
                      color: Math.random() < 0.35 ? '#FFFFFF' : '#67E8F9',
                      color2: '#1658EB',
                      life: 220 + Math.random() * 160
                    });
                  }
                }
              }
            });

            kit.addShockRing({
              x: from.x + 12 * dir, y: from.y, r0: 6, r1: 28, sy: 0.85,
              color: '#67E8F9', coreColor: '#FFFFFF', lineW: 2.8, dur: 200, layer: 'front'
            });
          }
        },
        {
          at: 365,
          gate: 0,
          preTelegraphMs: 240,
          gateMeta: { beatIdx: 0, totalBeats: 1, targetIdx: 0 },
          fn() {
            kit.safeCall(o.onImpact, 0, to, true);
            kit.safeCall(o.onShake, 6.5 + amp * 2.2, 240);
            kit.safeCall(o.onHitStop, 50 + amp * 14);

            kit.spawnPfx('ice_shatter', { palette: icePal }, {
              x: to.x, y: targetGroundY - 2,
              scale: 1.18 * ampScale,
              preWarmSec: 0.50,
              timeScale: 1.68,
              durMs: 820,
              fadeInMs: 12,
              fadeOutMs: 220,
              layer: 'main',
              glowColor: 'rgba(56,189,248,0.44)', glowRadius: 40 * ampScale, glowAlpha: 0.40
            });

            kit.spawnPfx('hit_spark', { palette: PALETTES.slash, height: 20, aim: 0.1 }, {
              x: to.x, y: to.y + 24, scale: 1.22 * ampScale,
              durMs: 360, layer: 'front'
            });

            kit.addFlash(to.x, to.y, 38 * ampScale, '#38BDF8', 150, 0.40);
            kit.addStarFlare({
              x: to.x, y: to.y, r0: 8, r1: 38 * ampScale, points: 8,
              outerColor: '#38BDF8', coreColor: '#FFFFFF', dur: 260
            });
            kit.addShockRing({
              x: to.x, y: targetGroundY + 2, r0: 10, r1: 66 * ampScale, sy: 0.30,
              color: '#0EA5E9', coreColor: '#FFFFFF', lineW: 3.4, dur: 440
            });

            kit.spawnBurstParticles(to.x, to.y, 22 + amp * 7, 'shard', {
              spdMin: 72, spdMax: 225, sizeMin: 2.5, sizeMax: 5.2,
              colors: ['#FFFFFF', '#E0F7FF', '#67E8F9', '#38BDF8'],
              color2: '#1658EB',
              groundY: targetGroundY, bounce: 0.44, lifeMin: 440, lifeMax: 740
            });

            if (amp >= 2) {
              kit.spawnPfx('frost_nova', { palette: icePal, reach: 56 }, {
                x: to.x, y: targetGroundY + 2, scale: 0.96 * ampScale,
                preWarmSec: 0.38, timeScale: 1.45, durMs: 640, layer: 'back'
              });
            }
            kit.triggerAmpImpactUpgrade(to.x, to.y, targetGroundY, amp);
          }
        },
        {
          at: 510,
          fn() {
            kit.safeCall(o.onShake, 5.0 + amp, 170);
            kit.addFlash(to.x, to.y - 6, 38 * ampScale, '#67E8F9', 155, 0.36);
            kit.addStarFlare({
              x: to.x, y: to.y - 8, r0: 8, r1: 40 * ampScale, points: 8,
              outerColor: amp >= 3 ? '#FDE68A' : '#38BDF8', coreColor: '#FFFFFF', dur: 300
            });
            kit.addShockRing({
              x: to.x, y: to.y - 6, r0: 12, r1: 56 * ampScale, sy: 0.85,
              color: '#67E8F9', coreColor: '#FFFFFF', lineW: 2.9, dur: 320, layer: 'front'
            });
            kit.spawnBurstParticles(to.x, to.y - 8, 28, 'shard', {
              spdMin: 95, spdMax: 260, upBias: 92, sizeMin: 2.6, sizeMax: 5.8,
              colors: ['#FFFFFF', '#E0F7FF', '#67E8F9', '#38BDF8', '#0EA5E9'],
              color2: '#1658EB',
              groundY: targetGroundY, bounce: 0.46, lifeMin: 400, lifeMax: 680
            });
            kit.spawnBurstParticles(to.x, to.y - 16, 16, 'snow', {
              spdMin: 20, spdMax: 72, upBias: 48, gravity: 24,
              sizeMin: 2.4, sizeMax: 4.4,
              colors: ['#FFFFFF', '#E0F7FF'], color2: '#38BDF8',
              lifeMin: 420, lifeMax: 680
            });
          }
        }
      ]);
    },

    /* ---------- 2. 三棱冰晶 (tri_prism_ice，精致缩容 + 3 拍串行门控) ---------- */
    tri_prism_ice(kit, o) {
      const { from, to, groundY, targetGroundY, amp, ampScale, icePal } = o;
      const dir = o.facing < 0 ? -1 : 1;
      const arcs = [-44, 0, 36];
      const travelMs = 170;
      const betweenBeatGap = 60;

      const cues = [
        {
          at: 0,
          fn() {
            kit.spawnPfx('magic_circle_cast', { palette: icePal }, {
              x: from.x - 14 * dir, y: groundY + 2, scale: 1.12 * ampScale,
              preWarmSec: 0.95, timeScale: 2.2, durMs: 780, layer: 'back'
            });
            kit.addMagicCircle({
              x: from.x - 14 * dir, y: groundY + 2, radius: 40 * ampScale, sy: 0.32,
              goldTriple: amp >= 3, dur: 860
            });
            kit.triggerAmpCastAura(from.x - 14 * dir, groundY, amp, false);
            for (let k = 0; k < 3; k++) {
              const cy = from.y + (k - 1) * 14;
              kit.addStarFlare({
                x: from.x + 10 * dir, y: cy, r0: 3, r1: 18,
                outerColor: '#38BDF8', coreColor: '#FFFFFF', dur: 220 + k * 70
              });
            }
          }
        }
      ];

      for (let k = 0; k < 3; k++) {
        const launchAt = 110 + k * (travelMs + betweenBeatGap);
        const hitAt = launchAt + travelMs;
        const arcLift = arcs[k];
        const p0 = { x: from.x + 10 * dir, y: from.y + (k - 1) * 10 };
        const p2 = { x: to.x + (k - 1) * 8, y: to.y + (k - 1) * 10 };
        const p1 = { x: (p0.x + p2.x) * 0.5, y: (p0.y + p2.y) * 0.5 + arcLift };

        cues.push({
          at: launchAt,
          fn() {
            kit.addStarFlare({
              x: p0.x, y: p0.y, r0: 3, r1: 17 * ampScale, points: 4,
              outerColor: k === 2 && amp >= 2 ? '#FDE68A' : '#67E8F9', coreColor: '#FFFFFF', dur: 170
            });

            const ribbon = kit.addRibbon({
              pts: [p0],
              width: 4.6 * ampScale,
              outerColor: '#1658EB',
              midColor: k === 1 ? '#67E8F9' : '#38BDF8',
              alpha: 0.94,
              dur: 480,
              fadeOut: 200,
              holdGate: k,
              holdTravelMs: travelMs
            });

            kit.spawnPfx('ice_lance', { palette: icePal, length: 38 }, {
              x: p0.x, y: p0.y,
              angle: quadBezierTangent(p0, p1, p2, 0),
              scale: 0.98 * ampScale,
              timeScale: 1.45,
              durMs: travelMs + 55,
              fadeInMs: 16,
              fadeOutMs: 48,
              layer: 'front',
              glowColor: 'rgba(56,189,248,0.44)', glowRadius: 18, glowAlpha: 0.38,
              holdGate: k,
              holdTravelMs: travelMs,
              snapFadeMs: 45,
              onUpdate(slot, dtSec, age) {
                const t = kit.evalHoldProgress(slot, travelMs);
                const pos = quadBezier(p0, p1, p2, t);
                slot.x = pos.x;
                slot.y = pos.y;
                slot.angle = quadBezierTangent(p0, p1, p2, Math.min(0.99, t));
                if (t < 0.995) {
                  ribbon.pts.push({ x: pos.x, y: pos.y });
                  if (ribbon.pts.length > 22) ribbon.pts.shift();
                  if ((!slot._isHolding && Math.random() < 0.64) || (slot._isHolding && Math.random() < 0.28)) {
                    kit.addParticle({
                      kind: 'star',
                      x: pos.x + (Math.random() - 0.5) * 8,
                      y: pos.y + (Math.random() - 0.5) * 8,
                      vx: (Math.random() - 0.5) * 38,
                      vy: (Math.random() - 0.5) * 38,
                      size: 2.2 + Math.random() * 2.0,
                      color: k === 1 ? '#FFFFFF' : '#67E8F9',
                      life: 220 + Math.random() * 140
                    });
                  }
                }
              }
            });
          }
        });

        cues.push({
          at: hitAt,
          gate: k,
          preTelegraphMs: 240,
          gateMeta: { beatIdx: k, totalBeats: 3, targetIdx: 0 },
          fn() {
            const isLast = k === 2;
            kit.safeCall(o.onImpact, 0, p2, isLast);
            kit.safeCall(o.onShake, isLast ? (7.5 + amp * 2.0) : 4.2, isLast ? 220 : 110);
            kit.safeCall(o.onHitStop, isLast ? (56 + amp * 12) : 26);

            kit.spawnPfx(isLast ? 'crit_hit' : 'hit_spark', {
              palette: isLast ? icePal : PALETTES.slash,
              height: 20,
              aim: (k - 1) * 0.28
            }, {
              x: p2.x, y: p2.y + 22,
              scale: (isLast ? 1.12 : 0.95) * ampScale,
              durMs: isLast ? 500 : 360,
              layer: 'front'
            });

            kit.addFlash(p2.x, p2.y, (isLast ? 38 : 26) * ampScale, '#38BDF8', 130, isLast ? 0.42 : 0.34);
            kit.addStarFlare({
              x: p2.x, y: p2.y,
              r0: 6, r1: (isLast ? 36 : 24) * ampScale,
              points: isLast ? 8 : 4,
              outerColor: isLast && amp >= 2 ? '#FDE68A' : '#38BDF8',
              coreColor: '#FFFFFF',
              dur: isLast ? 300 : 230
            });
            kit.addShockRing({
              x: p2.x, y: p2.y, r0: 6, r1: (isLast ? 48 : 34) * ampScale, sy: 0.78,
              color: '#67E8F9', coreColor: '#FFFFFF', lineW: isLast ? 2.8 : 2.2, dur: 290, layer: 'front'
            });

            kit.addLightning(p2.x - 22, p2.y - 22, p2.x + 24, p2.y + 18, {
              outerColor: '#1658EB', midColor: '#67E8F9', width: 1.8, dur: 220, branches: 2
            });

            kit.spawnBurstParticles(p2.x, p2.y, isLast ? 22 : 12, 'shard', {
              spdMin: 72, spdMax: 215, sizeMin: 2.4, sizeMax: 4.6,
              colors: ['#FFFFFF', '#E0F7FF', '#67E8F9', '#38BDF8'],
              color2: '#1658EB',
              groundY: targetGroundY, bounce: 0.4, lifeMin: 360, lifeMax: 620
            });
            kit.spawnBurstParticles(p2.x, p2.y, isLast ? 16 : 8, 'spark', {
              spdMin: 120, spdMax: 280, sizeMin: 2.0, sizeMax: 3.4,
              colors: ['#FFFFFF', '#67E8F9', '#FDE68A'],
              gravity: 160, lifeMin: 220, lifeMax: 380
            });

            if (isLast) {
              kit.spawnPfx('ice_shatter', { palette: icePal }, {
                x: to.x, y: targetGroundY - 2, scale: 1.12 * ampScale,
                preWarmSec: 0.56, timeScale: 1.75, durMs: 680, layer: 'main',
                glowColor: 'rgba(56,189,248,0.42)', glowRadius: 36 * ampScale, glowAlpha: 0.38
              });
              kit.triggerAmpImpactUpgrade(to.x, to.y, targetGroundY, amp);
            }
          }
        });
      }

      kit.scheduleTimeline(cues);
    },

    /* ---------- 3. 星霜散华 (starfrost_scatter，精致微收 + [2, 2] 两拍四锥串行门控) ---------- */
    starfrost_scatter(kit, o) {
      const { from, to, groundY, targetGroundY, amp, ampScale, icePal } = o;
      const dir = o.facing < 0 ? -1 : 1;
      const diveMs1 = 180;
      const diveMs2 = 185;
      const beat1Launch = 150;
      const beat1Hit = beat1Launch + diveMs1; // 330
      const beat2Launch = beat1Hit + 110;     // 440 (+110ms)
      const beat2Hit = beat2Launch + diveMs2; // 625

      const beat1Offsets = [-46, 38];
      const beat2Offsets = [-20, 22];

      const cues = [
        {
          at: 0,
          fn() {
            kit.spawnPfx('magic_circle_cast', { palette: icePal }, {
              x: from.x - 10 * dir, y: groundY + 4, scale: 1.42 * ampScale,
              preWarmSec: 0.88, timeScale: 1.9, durMs: 820, layer: 'back',
              glowColor: 'rgba(56,189,248,0.40)', glowRadius: 50, glowAlpha: 0.36
            });
            kit.addMagicCircle({
              x: from.x - 10 * dir, y: groundY + 4, radius: 52 * ampScale, sy: 0.30,
              goldTriple: amp >= 2, dur: 960, fadeIn: 140, fadeOut: 240
            });
            kit.addMagicCircle({
              x: to.x - 18 * dir, y: 46, radius: 86 * ampScale, sy: 0.27,
              rimColor: '#0EA5E9', starColor: '#FDE68A', runeColor: '#FFFFFF',
              innerGlow: 'rgba(224,247,255,0.62)', outerGlow: 'rgba(56,189,248,0.28)',
              goldTriple: true, lineW: 2.4,
              dur: 1200, fadeIn: 140, fadeOut: 260, layer: 'front'
            });
            kit.triggerAmpCastAura(from.x - 10 * dir, groundY, amp, false);
          }
        },
        // 拍 1：2 枚冰蓝冰锥俯冲
        {
          at: beat1Launch,
          fn() {
            for (let i = 0; i < beat1Offsets.length; i++) {
              const tx = to.x + beat1Offsets[i];
              const ty = targetGroundY + (i === 0 ? -4 : 4);
              kit.addSkyBeam({
                x0: tx - 86 * dir, y0: -16,
                x1: tx, y1: ty,
                width: 4.4 * ampScale,
                gold: amp >= 3,
                dur: 460,
                holdGate: 0,
                holdTravelMs: diveMs1
              });
            }
          }
        },
        {
          at: beat1Hit,
          gate: 0,
          preTelegraphMs: 240,
          gateMeta: { beatIdx: 0, totalBeats: 2, targetIdx: 0 },
          fn() {
            kit.safeCall(o.onImpact, 0, to, false);
            kit.safeCall(o.onShake, 5.8 + amp * 1.4, 175);
            kit.safeCall(o.onHitStop, 42 + amp * 8);

            for (let i = 0; i < beat1Offsets.length; i++) {
              const tx = to.x + beat1Offsets[i];
              const ty = targetGroundY + (i === 0 ? -4 : 4);
              kit.spawnPfx('icicle_fall', { palette: amp >= 3 ? PALETTES.iceGold : PALETTES.ice }, {
                x: tx, y: ty, scale: 1.15 * ampScale,
                preWarmSec: 0.50, timeScale: 1.75, durMs: 640, layer: 'main'
              });
              kit.addStarFlare({
                x: tx, y: ty - 14, r0: 6, r1: 32 * ampScale, points: 6,
                outerColor: '#38BDF8', coreColor: '#FFFFFF', dur: 270
              });
              kit.spawnBurstParticles(tx, ty - 8, 12, 'shard', {
                spdMin: 60, spdMax: 180, upBias: 68, sizeMin: 2.6, sizeMax: 5.0,
                colors: ['#FFFFFF', '#BAE6FD', '#38BDF8'],
                groundY: ty, bounce: 0.36, lifeMin: 320, lifeMax: 560
              });
            }
            kit.addFlash(to.x, to.y - 6, 46 * ampScale, '#7DD3FC', 145, 0.34);
            kit.addShockRing({
              x: to.x, y: targetGroundY + 2, r0: 12, r1: 88 * ampScale, sy: 0.28,
              color: '#38BDF8', coreColor: '#FFFFFF', lineW: 3.2, dur: 380
            });
          }
        },
        // 拍 2（+110ms）：2 枚金冰主锥俯冲
        {
          at: beat2Launch,
          fn() {
            kit.addStarFlare({
              x: to.x - 18 * dir, y: 46, r0: 8, r1: 42 * ampScale, points: 8,
              outerColor: '#FDE68A', coreColor: '#FFFFFF', dur: 240
            });
            for (let i = 0; i < beat2Offsets.length; i++) {
              const tx = to.x + beat2Offsets[i];
              const ty = targetGroundY + (i === 0 ? -2 : 2);
              kit.addSkyBeam({
                x0: tx - 92 * dir, y0: -18,
                x1: tx, y1: ty,
                width: 5.6 * ampScale,
                gold: true,
                dur: 520,
                holdGate: 1,
                holdTravelMs: diveMs2
              });
            }
          }
        },
        {
          at: beat2Hit,
          gate: 1,
          preTelegraphMs: 240,
          gateMeta: { beatIdx: 1, totalBeats: 2, targetIdx: 0 },
          fn() {
            kit.safeCall(o.onImpact, 0, to, true);
            kit.safeCall(o.onShake, 10.2 + amp * 2.4, 340);
            kit.safeCall(o.onHitStop, 72 + amp * 14);

            for (let i = 0; i < beat2Offsets.length; i++) {
              const tx = to.x + beat2Offsets[i];
              const ty = targetGroundY + (i === 0 ? -2 : 2);
              kit.spawnPfx('icicle_fall', { palette: PALETTES.iceGold }, {
                x: tx, y: ty, scale: 1.15 * ampScale,
                preWarmSec: 0.50, timeScale: 1.75, durMs: 680, layer: 'main'
              });
            }

            kit.spawnPfx('frost_nova', { palette: amp >= 2 ? PALETTES.iceGold : PALETTES.ice, reach: 96 }, {
              x: to.x, y: targetGroundY + 4,
              scale: 1.40 * ampScale,
              preWarmSec: 0.42, timeScale: 1.42, durMs: 880,
              layer: 'back',
              glowColor: 'rgba(56,189,248,0.34)', glowRadius: 58 * ampScale, glowAlpha: 0.30
            });

            kit.spawnPfx('snowflake_burst', { palette: PALETTES.ice, count: 11 }, {
              x: to.x, y: targetGroundY + 10,
              scale: 1.48 * ampScale,
              preWarmSec: 0.22, timeScale: 1.25, durMs: 920,
              layer: 'front',
              glowColor: 'rgba(125,211,252,0.28)', glowRadius: 48, glowAlpha: 0.26
            });

            kit.spawnPfx('crit_hit', { palette: PALETTES.gold, height: 24, aim: 0.08 }, {
              x: to.x, y: to.y + 30,
              scale: 1.42 * ampScale, durMs: 520, layer: 'front'
            });

            kit.addFlash(to.x, to.y - 10, 56 * ampScale, '#7DD3FC', 180, 0.34);
            kit.addStarFlare({
              x: to.x, y: to.y - 12, r0: 12, r1: 62 * ampScale, inner: 0.16, points: 8,
              outerColor: '#FDE68A', coreColor: '#FFFFFF', dur: 460
            });
            kit.addStarFlare({
              x: to.x, y: to.y - 12, r0: 8, r1: 48 * ampScale, inner: 0.22, points: 6, rot: 0.3,
              outerColor: '#38BDF8', coreColor: '#FFFFFF', dur: 420
            });
            kit.addShockRing({
              x: to.x, y: targetGroundY + 4, r0: 16, r1: 118 * ampScale, sy: 0.28,
              color: '#F59E0B', coreColor: '#FEF9C3', lineW: 4.0, dur: 520
            });
            kit.addShockRing({
              x: to.x, y: targetGroundY + 4, r0: 10, r1: 96 * ampScale, sy: 0.28,
              color: '#38BDF8', coreColor: '#FFFFFF', lineW: 3.2, dur: 480
            });

            kit.spawnBurstParticles(to.x, to.y - 16, 30 + amp * 8, 'star', {
              spdMin: 68, spdMax: 255, upBias: 68, gravity: 95,
              sizeMin: 3.4, sizeMax: 7.0,
              colors: ['#FDE68A', '#FCD34D', '#FFFFFF', '#67E8F9', '#38BDF8'],
              lifeMin: 520, lifeMax: 880
            });
            kit.spawnBurstParticles(to.x, to.y - 32, 30, 'snow', {
              spdMin: 42, spdMax: 165, upBias: 80, gravity: 26,
              sizeMin: 3.4, sizeMax: 6.8,
              colors: ['#FFFFFF', '#E0F7FF', '#FEF9C3'], color2: '#0EA5E9',
              lifeMin: 580, lifeMax: 920
            });

            kit.triggerAmpImpactUpgrade(to.x, to.y, targetGroundY, amp);
          }
        }
      ];

      kit.scheduleTimeline(cues);
    },

    /* ---------- 4. 激流涌 (raging_surge，双浪串行 2 拍门控) ---------- */
    raging_surge(kit, o) {
      const { from, to, groundY, targetGroundY, amp, ampScale } = o;
      const dir = o.facing < 0 ? -1 : 1;
      const jetStart = { x: from.x + 8 * dir, y: from.y - 2 };
      const jetEnd = { x: to.x, y: to.y - 4 };
      const dx = jetEnd.x - jetStart.x;
      const dy = jetEnd.y - jetStart.y;
      const dist = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const wave1Scale = 1.28 * (1 + amp * 0.05);
      const wave2Scale = 1.60 * (1 + amp * 0.06);
      const extendMs1 = 165;
      const extendMs2 = 170;
      const wave1Launch = 110;
      const wave1Hit = wave1Launch + extendMs1; // 275
      const wave2Launch = wave1Hit + 110;       // 385 (+110ms 蓄势)
      const wave2Hit = wave2Launch + extendMs2; // 555

      kit.scheduleTimeline([
        {
          at: 0,
          fn() {
            kit.addMagicCircle({
              x: from.x - 8 * dir, y: groundY + 2, radius: 44 * ampScale, sy: 0.30,
              rimColor: '#0284C7', starColor: '#22D3EE', runeColor: '#CFFAFE',
              innerGlow: 'rgba(207,250,254,0.72)', outerGlow: 'rgba(6,182,212,0.34)',
              goldTriple: amp >= 3, dur: 760
            });
            kit.spawnPfx('splash', { palette: PALETTES.water, stone: false }, {
              x: from.x - 4 * dir, y: groundY + 4, scale: 1.32 * ampScale,
              preWarmSec: 0.22, timeScale: 1.45, durMs: 500, layer: 'back'
            });
            kit.addShockRing({
              x: jetStart.x, y: jetStart.y, r0: 6, r1: 32, sy: 0.85,
              color: '#22D3EE', coreColor: '#FFFFFF', lineW: 3.4, dur: 240, layer: 'front'
            });
            kit.triggerAmpCastAura(from.x - 8 * dir, groundY, amp, false);
            kit.spawnBurstParticles(jetStart.x, jetStart.y, 14, 'drop', {
              spdMin: 55, spdMax: 155, upBias: 55, sizeMin: 2.8, sizeMax: 5.2,
              colors: ['#CFFAFE', '#67E8F9', '#22D3EE'], color2: '#0284C7',
              groundY, lifeMin: 260, lifeMax: 420
            });
          }
        },
        // 拍 1：急流飞矢逼近
        {
          at: wave1Launch,
          fn() {
            const pfxLen1 = Math.max(60, Math.min(205, Math.round(dist / wave1Scale)));
            kit.spawnPfx('water_jet', { palette: PALETTES.water, length: pfxLen1 }, {
              x: jetStart.x, y: jetStart.y - 4,
              angle: ang,
              scale: wave1Scale,
              timeScale: 1.45,
              durMs: 360,
              fadeInMs: 20,
              fadeOutMs: 130,
              layer: 'front',
              clipRight: 0.08,
              glowColor: 'rgba(34,211,238,0.36)', glowRadius: 32, glowAlpha: 0.34,
              holdGate: 0,
              holdTravelMs: extendMs1,
              snapFadeMs: 145,
              onUpdate(slot, dtSec, age) {
                const p = kit.evalHoldProgress(slot, extendMs1);
                slot.clipRight = clamp(0.08 + 0.92 * p, 0.08, 1);
              }
            });

            kit.addWaterStream({
              x0: jetStart.x, y0: jetStart.y,
              x1: jetEnd.x, y1: jetEnd.y,
              width: 12.5 * ampScale,
              extendMs: extendMs1,
              dur: 370,
              holdGate: 0,
              holdTravelMs: extendMs1,
              snapFadeMs: 145
            });
          }
        },
        // 拍 1 爆裂
        {
          at: wave1Hit,
          gate: 0,
          preTelegraphMs: 240,
          gateMeta: { beatIdx: 0, totalBeats: 2, targetIdx: 0 },
          fn() {
            kit.safeCall(o.onImpact, 0, to, false);
            kit.safeCall(o.onShake, 5.6 + amp * 1.4, 170);
            kit.safeCall(o.onHitStop, 38 + amp * 8);

            kit.spawnPfx('splash', { palette: PALETTES.water, stone: false }, {
              x: to.x, y: targetGroundY + 4,
              scale: 1.56 * ampScale,
              preWarmSec: 0.18, timeScale: 1.38, durMs: 620,
              layer: 'front'
            });
            kit.addFlash(to.x, to.y, 46 * ampScale, '#22D3EE', 140, 0.38);
            kit.addStarFlare({
              x: to.x, y: to.y, r0: 8, r1: 38 * ampScale, points: 6,
              outerColor: '#22D3EE', coreColor: '#FFFFFF', dur: 260
            });
            kit.addShockRing({
              x: to.x, y: targetGroundY + 4, r0: 12, r1: 92 * ampScale, sy: 0.28,
              color: '#0EA5E9', coreColor: '#CFFAFE', lineW: 3.6, dur: 400
            });
            kit.spawnBurstParticles(to.x, to.y, 26 + amp * 6, 'drop', {
              spdMin: 85, spdMax: 270, upBias: 110, gravity: 430,
              sizeMin: 3.0, sizeMax: 6.0,
              colors: ['#FFFFFF', '#CFFAFE', '#67E8F9', '#22D3EE'],
              color2: '#0284C7',
              groundY: targetGroundY, bounce: 0.30, lifeMin: 380, lifeMax: 680
            });
          }
        },
        // 110ms 蓄势 → 拍 2 高压巨浪逼近
        {
          at: wave2Launch,
          fn() {
            kit.addShockRing({
              x: jetStart.x, y: jetStart.y, r0: 36 * ampScale, r1: 8, sy: 0.85,
              color: '#67E8F9', coreColor: '#FFFFFF', lineW: 3.8, dur: 170, layer: 'front'
            });
            kit.spawnBurstParticles(jetStart.x, jetStart.y, 18, 'drop', {
              spdMin: 70, spdMax: 195, upBias: 60, sizeMin: 3.0, sizeMax: 5.8,
              colors: ['#FFFFFF', '#CFFAFE', '#22D3EE'], color2: '#0284C7',
              groundY, lifeMin: 240, lifeMax: 420
            });

            const pfxLen2 = Math.max(60, Math.min(205, Math.round(dist / wave2Scale)));
            kit.spawnPfx('water_jet', { palette: PALETTES.water, length: pfxLen2 }, {
              x: jetStart.x, y: jetStart.y - 6,
              angle: ang,
              scale: wave2Scale,
              timeScale: 1.35,
              durMs: 560,
              fadeInMs: 22,
              fadeOutMs: 180,
              layer: 'front',
              clipRight: 0.08,
              glowColor: 'rgba(34,211,238,0.42)', glowRadius: 40, glowAlpha: 0.38,
              holdGate: 1,
              holdTravelMs: extendMs2,
              onUpdate(slot, dtSec, age) {
                const p = kit.evalHoldProgress(slot, extendMs2);
                slot.clipRight = clamp(0.08 + 0.92 * p, 0.08, 1);
              }
            });

            kit.addWaterStream({
              x0: jetStart.x, y0: jetStart.y,
              x1: jetEnd.x, y1: jetEnd.y,
              width: 18.5 * ampScale,
              extendMs: extendMs2,
              dur: 560,
              holdGate: 1,
              holdTravelMs: extendMs2
            });
          }
        },
        // 拍 2 巨浪终爆
        {
          at: wave2Hit,
          gate: 1,
          preTelegraphMs: 240,
          gateMeta: { beatIdx: 1, totalBeats: 2, targetIdx: 0 },
          fn() {
            kit.safeCall(o.onImpact, 0, to, true);
            kit.safeCall(o.onShake, 9.2 + amp * 2.2, 320);
            kit.safeCall(o.onHitStop, 60 + amp * 12);

            kit.spawnPfx('wave_crash', { palette: PALETTES.water }, {
              x: to.x + 36 * dir, y: targetGroundY + 6,
              scale: 2.02 * ampScale,
              preWarmSec: 0.56, timeScale: 1.48, durMs: 960,
              layer: 'main',
              glowColor: 'rgba(14,165,233,0.42)', glowRadius: 72 * ampScale, glowAlpha: 0.42
            });

            kit.spawnPfx('splash', { palette: PALETTES.water, stone: false }, {
              x: to.x, y: targetGroundY + 4,
              scale: 1.98 * ampScale,
              preWarmSec: 0.24, timeScale: 1.32, durMs: 860,
              layer: 'front'
            });

            kit.addFlash(to.x, to.y, 62 * ampScale, '#22D3EE', 175, 0.44);
            kit.addStarFlare({
              x: to.x, y: to.y, r0: 10, r1: 52 * ampScale, points: 8,
              outerColor: amp >= 3 ? '#FDE68A' : '#22D3EE', coreColor: '#FFFFFF', dur: 320
            });
            kit.addShockRing({
              x: to.x, y: targetGroundY + 4, r0: 16, r1: 128 * ampScale, sy: 0.28,
              color: '#0EA5E9', coreColor: '#CFFAFE', lineW: 4.5, dur: 540
            });

            kit.spawnBurstParticles(to.x, to.y, 48 + amp * 12, 'drop', {
              spdMin: 95, spdMax: 330, upBias: 135, gravity: 460,
              sizeMin: 3.4, sizeMax: 7.4,
              colors: ['#FFFFFF', '#CFFAFE', '#67E8F9', '#22D3EE', '#38BDF8'],
              color2: '#0284C7',
              groundY: targetGroundY, bounce: 0.32, lifeMin: 460, lifeMax: 840
            });
            kit.spawnBurstParticles(to.x, to.y - 14, 18, 'star', {
              spdMin: 60, spdMax: 210, upBias: 80, gravity: 120,
              sizeMin: 3, sizeMax: 6,
              colors: ['#FFFFFF', '#CFFAFE', '#67E8F9'],
              lifeMin: 400, lifeMax: 720
            });

            kit.triggerAmpImpactUpgrade(to.x, to.y, targetGroundY, amp);
          }
        },
        {
          at: wave2Hit + 165,
          fn() {
            kit.spawnBurstParticles(to.x + 12 * dir, targetGroundY - 26, 24, 'drop', {
              spdMin: 80, spdMax: 245, upBias: 115, gravity: 420,
              sizeMin: 3, sizeMax: 6.0,
              colors: ['#FFFFFF', '#CFFAFE', '#67E8F9', '#38BDF8'],
              color2: '#0369A1',
              groundY: targetGroundY, bounce: 0.28, lifeMin: 380, lifeMax: 680
            });
            kit.addShockRing({
              x: to.x + 6 * dir, y: targetGroundY + 4, r0: 24, r1: 148 * ampScale, sy: 0.26,
              color: '#22D3EE', coreColor: '#FFFFFF', lineW: 3.2, dur: 500
            });
          }
        }
      ]);
    },

    /* ---------- 5. 断水刃 (water_cleave，2 拍串行：跃进斜斩 → 旋身蓄刃上挑终爆) ---------- */
    water_cleave(kit, o) {
      const { from, to, groundY, targetGroundY, amp, ampScale } = o;
      const dir = o.facing < 0 ? -1 : 1;
      const dashMs = 195;
      const spinChargeAt = dashMs + 110; // 305 (+110ms 旋身蓄刃)
      const spinDur = 155;
      const beat2Hit = spinChargeAt + spinDur; // 460
      const p0 = { x: from.x, y: from.y + 12 };
      const p2 = { x: to.x - 32 * dir, y: to.y + 4 };
      const p1 = { x: (p0.x + p2.x) * 0.5, y: Math.min(p0.y, p2.y) - 52 };

      kit.scheduleTimeline([
        // 拍 1 蓄势：跃进斜斩疾驰
        {
          at: 0,
          fn() {
            kit.addShockRing({
              x: from.x, y: groundY + 2, r0: 8, r1: 48, sy: 0.30,
              color: '#0EA5E9', coreColor: '#CFFAFE', lineW: 3.5, dur: 280
            });
            kit.triggerAmpCastAura(from.x, groundY, amp, false);

            const dashRibbon = kit.addRibbon({
              pts: [p0],
              width: 10.5 * ampScale,
              outerColor: '#0284C7',
              midColor: '#22D3EE',
              alpha: 0.90,
              dur: 460,
              fadeOut: 220,
              holdGate: 0,
              holdTravelMs: dashMs
            });

            kit.addCustomDrawable('front', {
              age: 0, dur: dashMs + 45,
              holdGate: 0,
              holdTravelMs: dashMs,
              snapFadeMs: 45,
              update() {
                const t = kit.evalHoldProgress(this, dashMs);
                const pos = quadBezier(p0, p1, p2, t);
                this.cx = pos.x;
                this.cy = pos.y;
                this.ang = quadBezierTangent(p0, p1, p2, Math.min(0.99, t));
                if (t < 0.995) {
                  dashRibbon.pts.push({ x: pos.x, y: pos.y });
                  if (dashRibbon.pts.length > 22) dashRibbon.pts.shift();
                }
              },
              draw(ctx) {
                const cx = this.cx != null ? this.cx : p0.x;
                const cy = this.cy != null ? this.cy : p0.y;
                const pulse = this._isHolding ? (1 + 0.16 * Math.sin((this._holdWaitMs || 0) * 0.025)) : 1;
                drawStarFlare(ctx, cx, cy, 22 * ampScale * pulse, 0.20, 4, (this.ang || 0) - 0.4, '#22D3EE', '#FFFFFF', 0.95);
              }
            });

            kit.spawnBurstParticles(from.x + 12 * dir, from.y, 16, 'drop', {
              angleBase: dir > 0 ? -0.3 : Math.PI + 0.3, spread: 0.9, spdMin: 120, spdMax: 260,
              sizeMin: 2.8, sizeMax: 5.5,
              colors: ['#FFFFFF', '#67E8F9', '#22D3EE'], color2: '#0284C7',
              groundY, lifeMin: 260, lifeMax: 450
            });
          }
        },
        // 拍 1：水月斩
        {
          at: dashMs,
          gate: 0,
          preTelegraphMs: 240,
          gateMeta: { beatIdx: 0, totalBeats: 2, targetIdx: 0 },
          fn() {
            kit.safeCall(o.onImpact, 0, to, false);
            kit.safeCall(o.onShake, 5.4 + amp * 1.2, 145);
            kit.safeCall(o.onHitStop, 38 + amp * 8);

            const swScale = 1.72 * ampScale;
            kit.spawnPfx('sword_slash', {
              palette: amp >= 3 ? PALETTES.slashGold : PALETTES.slash,
              sparks: PALETTES.aquaSpark,
              radius: 44
            }, {
              x: to.x - 24 * dir * swScale,
              y: to.y + 34 * swScale,
              scale: swScale,
              flipX: dir < 0,
              timeScale: 1.15,
              durMs: 520,
              fadeInMs: 10,
              fadeOutMs: 150,
              layer: 'front'
            });

            kit.addSlash({
              x: to.x - 4 * dir, y: to.y + 2,
              rx: 88 * ampScale, ry: 54 * ampScale,
              tilt: dir > 0 ? -0.58 : 0.58,
              startAngle: dir > 0 ? -2.45 : 2.45,
              endAngle: dir > 0 ? 0.72 : -0.72,
              thickness: 22 * ampScale,
              outerColor: '#0284C7',
              midColor: '#22D3EE',
              hiColor: '#A5F3FC',
              dur: 460
            });

            kit.addStarFlare({
              x: to.x, y: to.y, r0: 8, r1: 38 * ampScale, points: 4, rot: -0.58,
              outerColor: '#22D3EE', coreColor: '#FFFFFF', dur: 260
            });

            kit.spawnBurstParticles(to.x, to.y, 22, 'drop', {
              angleBase: dir > 0 ? -0.6 : Math.PI + 0.6, spread: 1.3, spdMin: 110, spdMax: 290, upBias: 60,
              sizeMin: 3.2, sizeMax: 6.2,
              colors: ['#FFFFFF', '#CFFAFE', '#67E8F9', '#22D3EE'],
              color2: '#0284C7', groundY: targetGroundY, bounce: 0.35,
              lifeMin: 360, lifeMax: 620
            });
          }
        },
        // 110ms 旋身蓄刃
        {
          at: spinChargeAt,
          fn() {
            kit.addCustomDrawable('front', {
              age: 0, dur: spinDur + 45,
              holdGate: 1,
              holdTravelMs: spinDur,
              snapFadeMs: 45,
              draw(ctx) {
                const t = kit.evalHoldProgress(this, spinDur);
                const r = lerp(52, 24, t) * ampScale;
                const ang0 = lerp(Math.PI * 0.9, -Math.PI * 0.35, t) * dir;
                ctx.save();
                ctx.translate(to.x - 10 * dir, to.y + 12);
                ctx.strokeStyle = '#22D3EE';
                ctx.lineWidth = (3.4 + t * 2.4) * ampScale;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.arc(0, 0, r, ang0 - 1.25, ang0);
                ctx.stroke();
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 1.8 * ampScale;
                ctx.beginPath();
                ctx.arc(0, 0, r * 0.94, ang0 - 0.85, ang0);
                ctx.stroke();
                const tipX = Math.cos(ang0) * r;
                const tipY = Math.sin(ang0) * r;
                const pulse = this._isHolding ? (1 + 0.18 * Math.sin((this._holdWaitMs || 0) * 0.028)) : 1;
                drawStarFlare(ctx, tipX, tipY, 20 * ampScale * pulse, 0.20, 4, ang0, '#38BDF8', '#FFFFFF', 0.95);
                ctx.restore();
              }
            });

            kit.spawnBurstParticles(to.x - 10 * dir, to.y + 14, 14, 'drop', {
              spdMin: 50, spdMax: 150, upBias: 95, sizeMin: 2.6, sizeMax: 5.0,
              colors: ['#FFFFFF', '#CFFAFE', '#22D3EE'], color2: '#0284C7',
              groundY: targetGroundY, lifeMin: 220, lifeMax: 400
            });
          }
        },
        // 拍 2：上挑十字水刃终爆
        {
          at: beat2Hit,
          gate: 1,
          preTelegraphMs: 240,
          gateMeta: { beatIdx: 1, totalBeats: 2, targetIdx: 0 },
          fn() {
            kit.safeCall(o.onImpact, 0, to, true);
            kit.safeCall(o.onShake, 8.6 + amp * 2.2, 240);
            kit.safeCall(o.onHitStop, 62 + amp * 12);

            const dsScale = 1.92 * ampScale;
            kit.spawnPfx('double_slash', {
              palette: amp >= 3 ? PALETTES.slashGold : PALETTES.slash,
              sparks: PALETTES.aquaSpark
            }, {
              x: to.x - 34 * dir * dsScale,
              y: to.y + 23 * dsScale,
              scale: dsScale,
              flipX: dir < 0,
              timeScale: 1.08,
              durMs: 720,
              fadeInMs: 10,
              fadeOutMs: 180,
              layer: 'front'
            });

            kit.addSlash({
              x: to.x + 2 * dir, y: to.y - 2,
              rx: 94 * ampScale, ry: 58 * ampScale,
              tilt: dir > 0 ? 0.56 : -0.56,
              startAngle: dir > 0 ? 2.48 : -2.48,
              endAngle: dir > 0 ? -0.78 : 0.78,
              thickness: 25 * ampScale,
              outerColor: '#1658EB',
              midColor: '#0EA5E9',
              hiColor: '#67E8F9',
              dur: 460
            });
            kit.addSlash({
              x: to.x - 2 * dir, y: to.y,
              rx: 84 * ampScale, ry: 48 * ampScale,
              tilt: dir > 0 ? -0.52 : 0.52,
              startAngle: dir > 0 ? -2.35 : 2.35,
              endAngle: dir > 0 ? 0.72 : -0.72,
              thickness: 19 * ampScale,
              outerColor: '#0284C7',
              midColor: '#67E8F9',
              hiColor: '#FFFFFF',
              dur: 420
            });

            kit.spawnPfx('splash', { palette: PALETTES.water, stone: false }, {
              x: to.x + 6 * dir, y: targetGroundY + 2, scale: 1.55 * ampScale,
              preWarmSec: 0.24, timeScale: 1.38, durMs: 680, layer: 'main'
            });

            kit.addFlash(to.x, to.y, 48 * ampScale, '#38BDF8', 150, 0.36);
            kit.addStarFlare({
              x: to.x, y: to.y, r0: 10, r1: 48 * ampScale, points: 8, rot: 0.56,
              outerColor: amp >= 3 ? '#FDE68A' : '#38BDF8', coreColor: '#FFFFFF', dur: 320
            });
            kit.addShockRing({
              x: to.x, y: targetGroundY + 2, r0: 14, r1: 96 * ampScale, sy: 0.28,
              color: '#0EA5E9', coreColor: '#CFFAFE', lineW: 3.8, dur: 420
            });

            kit.spawnBurstParticles(to.x, to.y, 36 + amp * 8, 'drop', {
              angleBase: 0.4, spread: 2.4, spdMin: 120, spdMax: 320, upBias: 95,
              sizeMin: 3.4, sizeMax: 7.0,
              colors: ['#FFFFFF', '#CFFAFE', '#67E8F9', '#38BDF8', '#0EA5E9'],
              color2: '#0369A1', groundY: targetGroundY, bounce: 0.35,
              lifeMin: 420, lifeMax: 760
            });

            kit.triggerAmpImpactUpgrade(to.x, to.y, targetGroundY, amp);
          }
        }
      ]);
    },

    /* ---------- 6. 霜域棘阵 · 动态 1–6 目标逐拍穿刺门控 (frost_thorn_field) ---------- */
    frost_thorn_field(kit, o) {
      const { from, groundY, targets, amp, ampScale, icePal } = o;
      const dir = o.facing < 0 ? -1 : 1;
      const targetCount = Math.max(1, targets.length);
      const rawBeatGap = Number(o.beatGapMs);
      const hasCustomGap = Number.isFinite(rawBeatGap) && rawBeatGap >= 20;
      const firstSpreadMs = 185;
      const nextSpreadMs = o.gated ? 155 : (hasCustomGap ? clamp(rawBeatGap, 50, 520) : 140);
      const chainGapMs = o.gated ? 45 : (hasCustomGap ? 20 : 30);

      let cursorAt = 95;
      let lastEruptAt = cursorAt + firstSpreadMs;
      const totalSpanEst = firstSpreadMs + Math.max(0, targetCount - 1) * (nextSpreadMs + chainGapMs);

      const cues = [
        {
          at: 0,
          fn() {
            kit.spawnPfx('magic_circle_cast', { palette: icePal }, {
              x: from.x - 10 * dir, y: groundY + 4, scale: 1.38 * ampScale,
              preWarmSec: 0.95, timeScale: 2.0, durMs: Math.max(620, 360 + totalSpanEst), layer: 'back'
            });
            kit.addMagicCircle({
              x: from.x - 10 * dir, y: groundY + 4, radius: 48 * ampScale, sy: 0.30,
              goldTriple: amp >= 3, dur: Math.max(680, 420 + totalSpanEst)
            });
            kit.triggerAmpCastAura(from.x - 10 * dir, groundY, amp, false);
          }
        }
      ];

      for (let idx = 0; idx < targets.length; idx++) {
        const tg = targets[idx];
        const prev = idx === 0
          ? { x: from.x + 6 * dir, y: groundY + 2 }
          : { x: targets[idx - 1].x, y: targets[idx - 1].groundY + 2 };
        const spreadAt = idx === 0 ? cursorAt : (lastEruptAt + chainGapMs);
        const spreadDur = idx === 0 ? firstSpreadMs : nextSpreadMs;
        const eruptAt = spreadAt + spreadDur;
        lastEruptAt = eruptAt;
        const isLast = idx === targets.length - 1;
        const targetRealIdx = Number.isFinite(tg.enemyIdx) ? tg.enemyIdx : idx;
        const anchorTargetKey = tg.anchorTargetKey || `enemy:${targetRealIdx}`;

        cues.push({
          at: spreadAt,
          fn() {
            const rng = makeRng(kit.nextSeed() + idx * 17);
            const sx = prev.x;
            const sy = prev.y;
            const ex = tg.x;
            const ey = tg.groundY + 2;
            const segs = 7;
            const pts = [{ x: sx, y: sy }];
            const spurs = [];
            for (let s = 1; s < segs; s++) {
              const u = s / segs;
              const jx = (rng() - 0.5) * 14;
              const jy = (rng() - 0.5) * 12;
              const px = lerp(sx, ex, u) + jx;
              const py = lerp(sy, ey, u) + jy;
              pts.push({ x: px, y: py });
              spurs.push({
                at: u,
                x: px, y: py,
                dx: (rng() - 0.3) * 24,
                dy: (rng() < 0.5 ? -1 : 1) * (10 + rng() * 12)
              });
            }
            pts.push({ x: ex, y: ey });

            kit.addIceVein({
              pts,
              spurs,
              width: 3.4 * ampScale,
              growMs: spreadDur,
              dur: 1120,
              holdGate: idx,
              holdTravelMs: spreadDur
            });

            // 目标脚下破土蓄裂冰环（随脉络抵达 0.85->0.96 蓄压发光）
            kit.addCustomDrawable('back', {
              age: 0, dur: spreadDur + 80,
              holdGate: idx,
              holdTravelMs: spreadDur,
              snapFadeMs: 55,
              draw(ctx) {
                const p = kit.evalHoldProgress(this, spreadDur);
                const build = clamp((p - 0.52) / 0.48, 0, 1);
                if (build <= 0.02) return;
                const pulse = this._isHolding ? (1 + 0.14 * Math.sin((this._holdWaitMs || 0) * 0.026)) : 1;
                const rx = (22 + 18 * build) * ampScale * pulse;
                const ry = rx * 0.32;
                ctx.save();
                ctx.translate(tg.x, tg.groundY + 3);
                ctx.globalAlpha = 0.86 * build;
                const gg = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
                gg.addColorStop(0, 'rgba(255,255,255,0.88)');
                gg.addColorStop(0.55, 'rgba(56,189,248,0.52)');
                gg.addColorStop(1, 'rgba(22,88,235,0)');
                ctx.fillStyle = gg;
                ctx.beginPath();
                ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
                ctx.fill();
                ctx.strokeStyle = '#E0F7FF';
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.ellipse(0, 0, rx * 0.86, ry * 0.86, 0, 0, TAU);
                ctx.stroke();
                ctx.restore();
              }
            });

            if (idx === 0) {
              kit.spawnPfx('ice_spikes', { palette: icePal, reach: 130, height: 32 }, {
                x: from.x + 28 * dir, y: groundY + 4,
                scale: 1.32 * ampScale,
                flipX: dir < 0,
                timeScale: 1.75, durMs: Math.max(700, 480 + totalSpanEst), layer: 'back'
              });
            }
          }
        });

        cues.push({
          at: eruptAt,
          gate: idx,
          preTelegraphMs: 240,
          gateMeta: {
            beatIdx: idx,
            totalBeats: targets.length,
            targetIdx: idx,
            targetRealIdx,
            anchorTargetKey
          },
          fn() {
            kit.safeCall(o.onImpact, idx, tg, isLast);
            kit.safeCall(o.onShake, isLast ? (9 + amp * 2) : 5.2, isLast ? 280 : 140);
            if (isLast) kit.safeCall(o.onHitStop, 58 + amp * 12);

            kit.spawnPfx('ice_spikes', { palette: icePal, reach: 58, height: 64 }, {
              x: tg.x - 36 * dir, y: tg.groundY + 5,
              scale: 1.62 * ampScale,
              flipX: dir < 0,
              preWarmSec: 0.08, timeScale: 1.48, durMs: 920,
              layer: 'main',
              glowColor: 'rgba(56,189,248,0.56)', glowRadius: 54 * ampScale, glowAlpha: 0.50
            });

            kit.spawnPfx('frost_nova', { palette: icePal, reach: 48 }, {
              x: tg.x, y: tg.groundY + 4,
              scale: 1.26 * ampScale,
              preWarmSec: 0.42, timeScale: 1.5, durMs: 740,
              layer: 'back'
            });

            const rng = makeRng(kit.nextSeed() + idx * 31);
            kit.addHeroThorns({
              x: tg.x, y: tg.groundY + 4,
              goldAccent: amp >= 3,
              dur: 960,
              spikes: [
                { dx: -24, h: 52 * ampScale, w: 15, lean: -14, delay: 20, primary: false },
                { dx: 24,  h: 56 * ampScale, w: 16, lean: 16,  delay: 25, primary: false },
                { dx: -8,  h: 82 * ampScale, w: 20, lean: -7,  delay: 0,  primary: true },
                { dx: 10,  h: 74 * ampScale, w: 18, lean: 10,  delay: 12, primary: true },
                { dx: 0,   h: (94 + rng() * 10) * ampScale, w: 23, lean: ((idx % 3) - 1) * 6, delay: 0, primary: true }
              ]
            });

            kit.addFlash(tg.x, tg.y + 6, 48 * ampScale, '#38BDF8', 160, 0.48);
            kit.addStarFlare({
              x: tg.x, y: tg.y - 12, r0: 8, r1: 40 * ampScale, points: 6,
              outerColor: amp >= 3 ? '#FDE68A' : '#38BDF8', coreColor: '#FFFFFF', dur: 300
            });
            kit.addShockRing({
              x: tg.x, y: tg.groundY + 4, r0: 10, r1: 68 * ampScale, sy: 0.30,
              color: '#0EA5E9', coreColor: '#FFFFFF', lineW: 3.6, dur: 420
            });

            kit.spawnBurstParticles(tg.x, tg.groundY - 12, 18 + amp * 4, 'shard', {
              spdMin: 75, spdMax: 230, upBias: 135, sizeMin: 3.2, sizeMax: 6.8,
              colors: ['#FFFFFF', '#E0F7FF', '#67E8F9', '#38BDF8'],
              color2: '#1658EB',
              groundY: tg.groundY, bounce: 0.4, lifeMin: 440, lifeMax: 760
            });

            if (isLast) {
              kit.triggerAmpImpactUpgrade(tg.x, tg.y, tg.groundY, amp);
            } else if (amp >= 3) {
              kit.addLightning(tg.x, tg.y, targets[idx + 1].x, targets[idx + 1].y, {
                outerColor: '#D97706', midColor: '#FDE68A', width: 2.3, dur: 280, branches: 2
              });
            }
          }
        });
      }

      cues.push({
        at: lastEruptAt + 110,
        fn() {
          const leftX = targets[0].x;
          const rightX = targets[targets.length - 1].x;
          const midX = (leftX + rightX) * 0.5;

          kit.spawnPfx('snowflake_burst', { palette: icePal, count: 9 }, {
            x: leftX + 10, y: groundY - 4, scale: 1.46 * ampScale,
            preWarmSec: 0.14, timeScale: 1.25, durMs: 900, layer: 'front'
          });
          kit.spawnPfx('snowflake_burst', { palette: icePal, count: 9 }, {
            x: rightX - 10, y: groundY + 4, scale: 1.46 * ampScale,
            preWarmSec: 0.14, timeScale: 1.25, durMs: 900, layer: 'front'
          });

          const rng = makeRng(kit.nextSeed());
          for (let i = 0; i < 42; i++) {
            kit.addParticle({
              kind: i % 4 === 0 ? 'star' : 'snow',
              x: midX + (rng() - 0.5) * 260,
              y: 36 + rng() * 145,
              vx: (rng() - 0.5) * 32,
              vy: 24 + rng() * 44,
              gravity: 10,
              drag: 0.4,
              size: 3.2 + rng() * 4.2,
              rot: rng() * TAU,
              vrot: (rng() - 0.5) * 3.2,
              color: i % 5 === 0 && amp >= 3 ? '#FDE68A' : '#FFFFFF',
              color2: '#38BDF8',
              life: 700 + rng() * 420,
              groundY: groundY + 22
            });
          }
        }
      });

      kit.scheduleTimeline(cues);
    },

    /* ---------- 7. 钢冰护幕 (steel_ice_curtain，原版照搬) ---------- */
    steel_ice_curtain(kit, o) {
      const { from, groundY, amp, ampScale } = o;
      const cx = from.x - 16;
      const cy = from.y + 4;

      kit.scheduleTimeline([
        {
          at: 0,
          fn() {
            kit.spawnPfx('magic_circle_cast', { palette: PALETTES.shield }, {
              x: cx, y: groundY + 4, scale: 1.48 * ampScale,
              preWarmSec: 0.88, timeScale: 1.85, durMs: 760, layer: 'back',
              glowColor: 'rgba(56,189,248,0.36)', glowRadius: 60, glowAlpha: 0.36
            });
            kit.addMagicCircle({
              x: cx, y: groundY + 4, radius: 58 * ampScale, sy: 0.30,
              rimColor: '#0EA5E9', starColor: '#FDE68A', runeColor: '#FFFFFF',
              innerGlow: 'rgba(224,247,255,0.58)', outerGlow: 'rgba(253,230,138,0.30)',
              goldTriple: amp >= 2, dur: 1220, fadeIn: 140, fadeOut: 280
            });
            kit.triggerAmpCastAura(cx, groundY, amp, false);

            kit.spawnBurstParticles(cx, groundY - 4, 24, 'star', {
              spdMin: 30, spdMax: 95, upBias: 120, gravity: -35,
              sizeMin: 3, sizeMax: 6.5,
              colors: ['#FFFFFF', '#BAE6FD', '#38BDF8', '#FDE68A'],
              lifeMin: 480, lifeMax: 840
            });
          }
        },
        {
          at: 190,
          fn() {
            kit.spawnPfx('divine_shield', { palette: PALETTES.shield, radius: 34 }, {
              x: cx, y: cy + 44,
              scale: 1.94 * ampScale,
              alpha: 0.72,
              lightGain: 0.9,
              timeScale: 1.15, durMs: 1180,
              fadeInMs: 140, fadeOutMs: 280,
              layer: 'main',
              glowColor: 'rgba(56,189,248,0.28)', glowRadius: 68 * ampScale, glowAlpha: 0.28
            });

            kit.addPrismShield({
              x: cx, y: cy - 2,
              radius: 64 * ampScale,
              ampTier: amp,
              lockAt: 260,
              dur: 1180
            });
          }
        },
        {
          at: 450,
          fn() {
            kit.safeCall(o.onImpact, 0, { x: cx, y: cy }, true);
            kit.safeCall(o.onShake, 3.8 + amp, 150);

            kit.spawnPfx('parry', { palette: PALETTES.gold7, height: 28 }, {
              x: cx, y: cy + 46, scale: 1.55 * ampScale,
              alpha: 0.56, durMs: 420, layer: 'front'
            });

            kit.addStarFlare({
              x: cx, y: cy - 62 * ampScale, r0: 8, r1: 36 * ampScale, points: 8,
              outerColor: '#FDE68A', coreColor: '#FFFFFF', dur: 460
            });
            kit.addStarFlare({
              x: cx - 58 * ampScale, y: cy - 4, r0: 6, r1: 24 * ampScale, points: 4,
              outerColor: '#38BDF8', coreColor: '#FFFFFF', dur: 420
            });
            kit.addStarFlare({
              x: cx + 58 * ampScale, y: cy - 4, r0: 6, r1: 24 * ampScale, points: 4,
              outerColor: '#38BDF8', coreColor: '#FFFFFF', dur: 420
            });
            kit.addShockRing({
              x: cx, y: cy, r0: 52 * ampScale, r1: 108 * ampScale, sy: 0.96,
              color: '#F59E0B', coreColor: '#FFFFFF', lineW: 3.6, dur: 440, layer: 'front'
            });
            kit.addShockRing({
              x: cx, y: groundY + 4, r0: 18, r1: 98 * ampScale, sy: 0.30,
              color: '#38BDF8', coreColor: '#FEF9C3', lineW: 3.4, dur: 480
            });

            kit.spawnBurstParticles(cx, cy, 24 + amp * 6, 'star', {
              spdMin: 68, spdMax: 175, upBias: 35, gravity: -15,
              sizeMin: 3.5, sizeMax: 7,
              colors: ['#FFFFFF', '#FDE68A', '#67E8F9', '#38BDF8'],
              lifeMin: 480, lifeMax: 820
            });

            if (amp >= 3) {
              kit.addMagicCircle({
                x: cx, y: groundY + 4, radius: 74, sy: 0.30,
                rimColor: '#F59E0B', starColor: '#FDE68A', runeColor: '#FFFFFF',
                innerGlow: 'rgba(254,249,195,0.45)', outerGlow: 'rgba(245,158,11,0.28)',
                goldTriple: true, dur: 760, fadeIn: 90, fadeOut: 240
              });
              for (let b = 0; b < 4; b++) {
                const a = (b / 4) * TAU + 0.4;
                const rIn = 58 * ampScale;
                const rOut = 92 * ampScale;
                kit.addLightning(
                  cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn * 0.85,
                  cx + Math.cos(a + 0.55) * rOut, cy + Math.sin(a + 0.55) * rOut * 0.85,
                  { outerColor: '#D97706', midColor: '#FDE68A', width: 2.2, dur: 300, branches: 2 }
                );
              }
            }
          }
        }
      ]);
    },

    /* ---------- 8. 送刀斩 (sword_send_slash，1 拍门控：0→195ms 疾奔蓄刃 → gate:0 十字二连斩) ---------- */
    sword_send_slash(kit, o) {
      const { from, to, groundY, targetGroundY, amp, ampScale } = o;
      const dir = o.facing < 0 ? -1 : 1;
      const dashMs = 195;
      const p0 = { x: from.x + 8 * dir, y: from.y };
      const p2 = { x: to.x - 24 * dir, y: to.y };

      kit.scheduleTimeline([
        {
          at: 0,
          fn() {
            kit.addStarFlare({
              x: from.x + 12 * dir, y: from.y - 4, r0: 6, r1: 36 * ampScale, points: 4,
              outerColor: '#67E8F9', coreColor: '#FFFFFF', dur: 220
            });
            kit.addShockRing({
              x: from.x - 6 * dir, y: groundY + 2, r0: 8, r1: 42 * ampScale, sy: 0.30,
              color: '#38BDF8', coreColor: '#FFFFFF', lineW: 3.0, dur: 240
            });
            kit.triggerAmpCastAura(from.x - 10 * dir, groundY, amp, false);

            const dashRibbon = kit.addRibbon({
              pts: [p0],
              width: 9.2 * ampScale,
              outerColor: '#1658EB',
              midColor: '#67E8F9',
              alpha: 0.94,
              dur: 460,
              fadeOut: 220,
              holdGate: 0,
              holdTravelMs: dashMs
            });

            // 0→195ms 贴身疾奔蓄刃光锋（gate:0 挂起时于 0.85→0.96 蓄压闪烁）
            kit.addCustomDrawable('front', {
              age: 0, dur: dashMs + 50,
              holdGate: 0,
              holdTravelMs: dashMs,
              snapFadeMs: 45,
              update() {
                const t = kit.evalHoldProgress(this, dashMs);
                const cx = lerp(p0.x, p2.x, t);
                const cy = lerp(p0.y, p2.y, t) - Math.sin(t * Math.PI) * 14;
                this.cx = cx;
                this.cy = cy;
                this.prog = t;
                if (t < 0.995) {
                  dashRibbon.pts.push({ x: cx, y: cy });
                  if (dashRibbon.pts.length > 20) dashRibbon.pts.shift();
                  if ((!this._isHolding && Math.random() < 0.65) || (this._isHolding && Math.random() < 0.25)) {
                    kit.addParticle({
                      kind: 'spark',
                      x: cx + (Math.random() - 0.5) * 10,
                      y: cy + (Math.random() - 0.5) * 10,
                      vx: -dir * (65 + Math.random() * 80),
                      vy: (Math.random() - 0.5) * 55,
                      size: 2.2 + Math.random() * 1.8,
                      color: Math.random() < 0.4 ? '#FFFFFF' : '#67E8F9',
                      gravity: 80,
                      life: 180 + Math.random() * 140
                    });
                  }
                }
              },
              draw(ctx) {
                const cx = this.cx != null ? this.cx : p0.x;
                const cy = this.cy != null ? this.cy : p0.y;
                const t = this.prog || 0;
                const pulse = this._isHolding ? (1 + 0.20 * Math.sin((this._holdWaitMs || 0) * 0.03)) : 1;
                const bladeLen = (24 + t * 22) * ampScale * pulse;
                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate(dir > 0 ? -0.35 : 0.35);
                ctx.strokeStyle = '#38BDF8';
                ctx.lineWidth = 4.2 * ampScale;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(-bladeLen * 0.65 * dir, 0);
                ctx.lineTo(bladeLen * 0.65 * dir, 0);
                ctx.stroke();
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 2.0 * ampScale;
                ctx.beginPath();
                ctx.moveTo(-bladeLen * 0.52 * dir, 0);
                ctx.lineTo(bladeLen * 0.52 * dir, 0);
                ctx.stroke();
                drawStarFlare(ctx, bladeLen * 0.25 * dir, 0, (16 + t * 14) * ampScale * pulse, 0.16, 4, 0, '#67E8F9', '#FFFFFF', 0.96);
                ctx.restore();
              }
            });
          }
        },
        {
          at: dashMs,
          gate: 0,
          preTelegraphMs: 240,
          gateMeta: { beatIdx: 0, totalBeats: 1, targetIdx: 0 },
          fn() {
            kit.safeCall(o.onImpact, 0, to, true);
            kit.safeCall(o.onShake, 9.8 + amp * 2.4, 280);
            kit.safeCall(o.onHitStop, 72 + amp * 15);

            const swScale = 1.78 * ampScale;
            kit.spawnPfx('sword_slash', {
              palette: amp >= 3 ? PALETTES.slashGold : PALETTES.slash,
              sparks: PALETTES.cyanSpark,
              radius: 46
            }, {
              x: to.x - 24 * dir * swScale,
              y: to.y + 34 * swScale,
              scale: swScale,
              flipX: dir < 0,
              durMs: 560,
              fadeInMs: 10,
              fadeOutMs: 150,
              layer: 'front'
            });

            const dsScale = 1.98 * ampScale;
            kit.spawnPfx('double_slash', {
              palette: amp >= 3 ? PALETTES.slashGold : PALETTES.slash,
              sparks: amp >= 2 ? PALETTES.goldSpark : PALETTES.cyanSpark
            }, {
              x: to.x - 34 * dir * dsScale,
              y: to.y + 23 * dsScale,
              scale: dsScale,
              flipX: dir < 0,
              durMs: 740,
              fadeInMs: 10,
              fadeOutMs: 190,
              layer: 'front'
            });

            kit.addSlash({
              x: to.x, y: to.y,
              rx: 102 * ampScale, ry: 56 * ampScale,
              tilt: dir > 0 ? 0.68 : -0.68,
              startAngle: dir > 0 ? 2.55 : -2.55,
              endAngle: dir > 0 ? -0.78 : 0.78,
              thickness: 25 * ampScale,
              outerColor: '#1658EB',
              midColor: '#0EA5E9',
              hiColor: '#E0F9FF',
              dur: 450
            });
            kit.addSlash({
              x: to.x, y: to.y,
              rx: 96 * ampScale, ry: 52 * ampScale,
              tilt: dir > 0 ? -0.68 : 0.68,
              startAngle: dir > 0 ? -2.55 : 2.55,
              endAngle: dir > 0 ? 0.78 : -0.78,
              thickness: 23 * ampScale,
              outerColor: '#0284C7',
              midColor: '#67E8F9',
              hiColor: '#FFFFFF',
              dur: 450
            });

            kit.spawnPfx('crit_hit', {
              palette: amp >= 2 ? PALETTES.iceGold : PALETTES.ice,
              height: 26, aim: 0.05
            }, {
              x: to.x, y: to.y + 38,
              scale: 1.82 * ampScale, durMs: 640, layer: 'front',
              lightGain: 0.85,
              glowColor: 'rgba(103,232,249,0.32)', glowRadius: 52 * ampScale, glowAlpha: 0.28
            });

            kit.spawnPfx('parry', {
              palette: amp >= 2 ? PALETTES.gold7 : PALETTES.slash,
              height: 28
            }, {
              x: to.x, y: to.y + 42, scale: 1.58 * ampScale,
              durMs: 520, layer: 'front'
            });

            kit.addFlash(to.x, to.y, 58 * ampScale, '#67E8F9', 150, 0.34);
            kit.addStarFlare({
              x: to.x, y: to.y, r0: 14, r1: 72 * ampScale, inner: 0.14, points: 8,
              outerColor: amp >= 2 ? '#FDE68A' : '#38BDF8', coreColor: '#FFFFFF', dur: 420
            });
            kit.addStarFlare({
              x: to.x, y: to.y, r0: 10, r1: 96 * ampScale, inner: 0.08, points: 4, rot: Math.PI * 0.25,
              outerColor: '#38BDF8', coreColor: '#FFFFFF', dur: 380
            });
            kit.addShockRing({
              x: to.x, y: targetGroundY + 2, r0: 14, r1: 112 * ampScale, sy: 0.28,
              color: '#0EA5E9', coreColor: '#FFFFFF', lineW: 4, dur: 460
            });

            kit.spawnBurstParticles(to.x, to.y, 32 + amp * 8, 'spark', {
              spdMin: 160, spdMax: 380, sizeMin: 2.6, sizeMax: 5.0,
              colors: ['#FFFFFF', '#E0F9FF', '#67E8F9', '#FDE68A'],
              gravity: 110, lifeMin: 300, lifeMax: 560
            });
            kit.spawnBurstParticles(to.x, to.y, 20, 'shard', {
              spdMin: 80, spdMax: 240, sizeMin: 3.2, sizeMax: 6.5,
              colors: ['#FFFFFF', '#BAE6FD', '#38BDF8'], color2: '#1658EB',
              groundY: targetGroundY, bounce: 0.4, lifeMin: 400, lifeMax: 720
            });

            kit.triggerAmpImpactUpgrade(to.x, to.y, targetGroundY, amp);
          }
        }
      ]);
    },

    /* ---------- 9. 风行残像 (wind_afterimage，原版照搬) ---------- */
    wind_afterimage(kit, o) {
      const { from, to, groundY, targetGroundY, amp, ampScale } = o;
      const p0 = { x: from.x - 10, y: from.y + 8 };
      const p2 = { x: to.x + 18, y: to.y + 6 };
      const p1 = { x: (p0.x + p2.x) * 0.5, y: Math.min(p0.y, p2.y) - 44 };

      kit.scheduleTimeline([
        {
          at: 0,
          fn() {
            kit.spawnPfx('blizzard_vortex', { palette: PALETTES.wind, height: 64 }, {
              x: from.x - 12, y: groundY + 4,
              scale: 1.42 * ampScale, timeScale: 1.4, durMs: 560,
              fadeInMs: 40, fadeOutMs: 220, layer: 'back',
              glowColor: 'rgba(52,211,153,0.40)', glowRadius: 52, glowAlpha: 0.38
            });
            kit.addMagicCircle({
              x: from.x - 12, y: groundY + 4, radius: 44 * ampScale, sy: 0.30,
              rimColor: '#059669', starColor: '#34D399', runeColor: '#CCFBF1',
              innerGlow: 'rgba(204,251,241,0.68)', outerGlow: 'rgba(16,185,129,0.32)',
              goldTriple: amp >= 3, dur: 580
            });
            kit.triggerAmpCastAura(from.x - 12, groundY, amp, true);
          }
        },
        {
          at: 110,
          fn() {
            const upperPts = [];
            const lowerPts = [];
            const steps = 26;
            for (let i = 0; i <= steps; i++) {
              const t = i / steps;
              const base = quadBezier(p0, p1, p2, t);
              const wave = Math.sin(t * Math.PI * 3.5) * 18;
              upperPts.push({ x: base.x, y: base.y - 10 + wave });
              lowerPts.push({ x: base.x, y: base.y + 12 - wave });
            }
            kit.addRibbon({
              pts: upperPts,
              width: 10.5 * ampScale,
              outerColor: '#059669',
              midColor: '#34D399',
              alpha: 0.90,
              dur: 720,
              fadeOut: 300
            });
            kit.addRibbon({
              pts: lowerPts,
              width: 8.2 * ampScale,
              outerColor: '#0D9488',
              midColor: '#6EE7B7',
              alpha: 0.84,
              dur: 740,
              fadeOut: 320
            });

            for (let i = 0; i < 24; i++) {
              const t = i / 24;
              const pos = quadBezier(p0, p1, p2, t);
              kit.addParticle({
                kind: i % 3 === 0 ? 'star' : 'leaf',
                x: pos.x + (Math.random() - 0.5) * 30,
                y: pos.y + (Math.random() - 0.5) * 36,
                vx: 45 + Math.random() * 90,
                vy: -35 + Math.random() * 55,
                gravity: 16, drag: 0.85,
                size: 4.5 + Math.random() * 3.8,
                rot: Math.random() * TAU,
                vrot: (Math.random() - 0.5) * 8,
                color: i % 3 === 0 ? '#FFFFFF' : '#6EE7B7',
                color2: '#059669',
                life: 640 + Math.random() * 440
              });
            }
          }
        },
        {
          at: 140,
          fn() {
            const pos = quadBezier(p0, p1, p2, 0.22);
            kit.addAfterimage({
              x: pos.x, y: groundY - 2, scale: 1.00, facing: 1, frameIdx: 7,
              spriteId: o.spriteId || null,
              alpha: 0.72, dur: 680
            });
          }
        },
        {
          at: 215,
          fn() {
            const pos = quadBezier(p0, p1, p2, 0.49);
            kit.addAfterimage({
              x: pos.x, y: groundY - 10, scale: 1.04, facing: 1, frameIdx: 8,
              spriteId: o.spriteId || null,
              alpha: 0.86, dur: 680
            });
          }
        },
        {
          at: 290,
          fn() {
            const pos = quadBezier(p0, p1, p2, 0.75);
            kit.addAfterimage({
              x: pos.x, y: groundY - 4, scale: 1.08, facing: 1, frameIdx: 9,
              spriteId: o.spriteId || null,
              alpha: 0.96, dur: 680
            });
          }
        },
        {
          at: 365,
          fn() {
            kit.safeCall(o.onImpact, 0, to, true);
            kit.safeCall(o.onShake, 7.0 + amp * 2.0, 240);
            kit.safeCall(o.onHitStop, 52 + amp * 12);

            kit.spawnPfx('blizzard_vortex', { palette: PALETTES.wind, height: 80 }, {
              x: to.x, y: targetGroundY + 6,
              scale: 1.72 * ampScale, timeScale: 1.35, durMs: 860,
              fadeInMs: 40, fadeOutMs: 260, layer: 'main',
              glowColor: 'rgba(52,211,153,0.40)', glowRadius: 62 * ampScale, glowAlpha: 0.38
            });

            const swScale = 1.78 * ampScale;
            kit.spawnPfx('sword_slash', {
              palette: PALETTES.slashWind,
              sparks: PALETTES.windSpark,
              radius: 44
            }, {
              x: to.x - 24 * swScale,
              y: to.y + 36 * swScale,
              scale: swScale, durMs: 580, layer: 'front'
            });

            kit.addSlash({
              x: to.x, y: to.y,
              rx: 92 * ampScale, ry: 54 * ampScale,
              tilt: -0.34,
              startAngle: -2.45, endAngle: 0.82,
              thickness: 22 * ampScale,
              outerColor: '#059669',
              midColor: '#34D399',
              hiColor: '#CCFBF1',
              dur: 390
            });

            kit.addFlash(to.x, to.y, 58 * ampScale, '#34D399', 160, 0.36);
            kit.addStarFlare({
              x: to.x, y: to.y, r0: 10, r1: 52 * ampScale, points: 8,
              outerColor: amp >= 3 ? '#FDE68A' : '#34D399', coreColor: '#FFFFFF', dur: 360
            });
            kit.addShockRing({
              x: to.x, y: targetGroundY + 4, r0: 14, r1: 118 * ampScale, sy: 0.28,
              color: '#10B981', coreColor: '#CCFBF1', lineW: 4, dur: 480
            });

            kit.spawnBurstParticles(to.x, to.y - 10, 36 + amp * 8, 'leaf', {
              spdMin: 70, spdMax: 255, upBias: 95, gravity: 22, drag: 1.05,
              sizeMin: 4.5, sizeMax: 8.2,
              colors: ['#A7F3D0', '#6EE7B7', '#34D399', '#CCFBF1'],
              color2: '#059669', lifeMin: 560, lifeMax: 960
            });
            kit.spawnBurstParticles(to.x, to.y - 8, 26, 'star', {
              spdMin: 60, spdMax: 210, upBias: 70, gravity: 18,
              sizeMin: 3.2, sizeMax: 6.8,
              colors: ['#FFFFFF', '#CCFBF1', '#6EE7B7', '#FDE68A'],
              lifeMin: 480, lifeMax: 840
            });

            kit.triggerAmpImpactUpgrade(to.x, to.y, targetGroundY, amp);
          }
        }
      ]);
    }
  };

  // 将核心 9 招以基础包注册入插件表
  registerPack('core_base', CORE_SKILLS_META, CORE_HANDLERS);

  /* -------------------- 实例化引擎工厂 create(canvas, config) -------------------- */
  function create(canvas, config) {
    if (!canvas) throw new Error('VfxEditionAFull.create(canvas) requires a valid canvas element');
    const cfg = config || {};
    const autoClear = cfg.autoClear !== false;
    const ctx = canvas.getContext('2d', { alpha: true });

    let _seedSeq = 101;
    const nextSeed = () => {
      _seedSeq = (_seedSeq * 1664525 + 1013904223) >>> 0;
      return (_seedSeq % 9999) + 1;
    };

    let _playSeq = 0;
    let _lastPlayId = null;
    let _lastPlayHandle = null;
    let _currentPlaySession = null;

    const state = {
      timeMs: 0,
      playSessions: new Map(),
      timelines: [],
      pfxSlots: [],
      magicCircles: [],
      ribbons: [],
      waterStreams: [],
      iceVeins: [],
      heroThorns: [],
      shields: [],
      slashes: [],
      skyBeams: [],
      afterimages: [],
      lightningArcs: [],
      starFlares: [],
      shockRings: [],
      particles: [],
      flashes: [],
      customDrawables: {
        back: [],
        main: [],
        front: []
      }
    };

    /* =====================================================================
       实时锚点位移层（Live Anchor）
       - 每个 play() 会话在开始时记录自己的锚点（from / to / targets）快照 _a0，
         之后每帧读 window.CombatPixelVFX.getLiveAnchor(key, kind, 'logical', out)，
         位移 d = live − _a0；读不到时 d 冻结在最后有效值（从未读到则为 0，与旧版一致）。
       - 实体不改写自己的 x/y，渲染时叠加 d；粒子速度积分不受影响。
       - 快照取 play() 时刻（而非实体 spawn 时刻）：handler 的坐标都来自 play() 时的 opts，
         晚于 play() 出生的实体（节拍门、延时 cue）才能在出生当帧就落在角色此刻的位置。
       ===================================================================== */
    const ANCHOR_SNAP_PX = 70;
    const ANCHOR_SNAP_PX2 = ANCHOR_SNAP_PX * ANCHOR_SNAP_PX;
    const ANCHOR_LINE_MIN2 = 24 * 24;
    const ANCHOR_LINGER_MS = 6000;
    const ANCHOR_MAX = 10;
    const _liveCache = new Map();
    const _anchorSessions = [];
    const _rd = { x: 0, y: 0 };
    const _fw = { T: 0, w: 0 };
    const _od = { dx: 0, dy: 0 };
    let _readStamp = 0;

    function getLiveHost() {
      const cpv = global.CombatPixelVFX;
      return (cpv && typeof cpv.getLiveAnchor === 'function') ? cpv : null;
    }

    // 同一帧同一 key|kind 只读一次（结果缓存在 rec 上）
    function readLiveAnchor(ck, key, kind, includeDash) {
      let r = _liveCache.get(ck);
      if (!r) {
        r = { x: 0, y: 0, ok: false, stamp: -1 };
        _liveCache.set(ck, r);
      }
      if (r.stamp !== _readStamp) {
        r.stamp = _readStamp;
        r.ok = false;
        const cpv = getLiveHost();
        if (cpv) {
          let ok = false;
          try { ok = !!cpv.getLiveAnchor(key, kind, 'logical', _rd, includeDash); } catch (e) { ok = false; }
          if (ok && Number.isFinite(_rd.x) && Number.isFinite(_rd.y)) {
            r.x = _rd.x;
            r.y = _rd.y;
            r.ok = true;
          }
        }
      }
      return r;
    }

    function buildSessionAnchors(o, rawOpts) {
      const A = o && o.anchors;
      if (!A || !A.from || !A.from.key || !getLiveHost()) return null;
      const raw = rawOpts || {};
      const a = { n: 0, ck: [], key: [], kind: [], gx: [], gy: [], gv: [], a0x: [], a0y: [], a0ok: [], dx: [], dy: [] };
      a.includeDash = A.includeDash === true;
      const add = (ref, gpt) => {
        if (!ref || !ref.key || a.n >= ANCHOR_MAX) return;
        const kind = ref.kind || 'hit';
        const hasG = !!(gpt && Number.isFinite(gpt.x) && Number.isFinite(gpt.y));
        a.ck.push(ref.key + '|' + kind + (a.includeDash ? '|live' : ''));
        a.key.push(String(ref.key));
        a.kind.push(kind);
        a.gx.push(hasG ? gpt.x : 0);
        a.gy.push(hasG ? gpt.y : 0);
        a.gv.push(hasG ? 1 : 0);
        a.a0x.push(0); a.a0y.push(0); a.a0ok.push(0);
        a.dx.push(0); a.dy.push(0);
        a.n++;
      };
      add(A.from, raw.from);
      const aT = Array.isArray(A.targets) ? A.targets : [];
      const rT = Array.isArray(raw.targets) ? raw.targets : null;
      const alignT = !!(rT && rT.length === aT.length);
      for (let i = 0; i < aT.length; i++) add(aT[i], alignT ? rT[i] : null);
      if (A.to && A.to.key) add(A.to, raw.to);
      if (a.n < 1) return null;
      _readStamp++;
      for (let k = 0; k < a.n; k++) {
        const r = readLiveAnchor(a.ck[k], a.key[k], a.kind[k], a.includeDash);
        if (!r.ok) continue;
        a.a0ok[k] = 1;
        a.a0x[k] = r.x;
        a.a0y[k] = r.y;
        if (!a.gv[k]) { a.gx[k] = r.x; a.gy[k] = r.y; a.gv[k] = 1; }
      }
      return a;
    }

    function refreshSessionAnchors(a) {
      for (let k = 0; k < a.n; k++) {
        const r = readLiveAnchor(a.ck[k], a.key[k], a.kind[k], a.includeDash);
        if (!r.ok) continue; // 读不到：d 冻结在最后有效值
        if (!a.a0ok[k]) {
          a.a0ok[k] = 1;
          a.a0x[k] = r.x;
          a.a0y[k] = r.y;
          if (!a.gv[k]) { a.gx[k] = r.x; a.gy[k] = r.y; a.gv[k] = 1; }
          a.dx[k] = 0;
          a.dy[k] = 0;
          continue;
        }
        a.dx[k] = r.x - a.a0x[k];
        a.dy[k] = r.y - a.a0y[k];
      }
    }

    // 每帧（update 开头与 render 开头各一次）对所有活跃会话的锚点各读一次
    function refreshAllAnchors() {
      if (!_anchorSessions.length) return;
      _readStamp++;
      const now = state.timeMs;
      for (let i = _anchorSessions.length - 1; i >= 0; i--) {
        const s = _anchorSessions[i];
        if (s.completed) {
          if (s._aDoneAt == null) s._aDoneAt = now;
          else if (now - s._aDoneAt > ANCHOR_LINGER_MS) { _anchorSessions.splice(i, 1); continue; }
        }
        refreshSessionAnchors(s.anc);
      }
    }

    /* 判定规则：点 P（play() 时的坐标系）→ 锚点权重 (T, w)，位移 = lerp(d_from, d_T, w)
       1. T = 离 P 最近的 target（含 to）；没有 target 则全部归 from；
       2. P 离 from 或 T 在 70px 内（贴地法阵、命中爆发、施法起手）：取更近者，w = 0 或 1；
       3. 否则 t = P 在 from→T 连线上的投影比例（clamp 0..1），w = smoothstep(0.2, 0.8, t)：
          t<0.2 归 from，t>0.8 归 T，中段（弹道、丝带）线性混合；
       4. from→T 距离 < 24px（自身增益 / 近身）：取更近者。
       坐标无效（NaN）：归第一个 target。 */
    function fieldWeights(sess, x, y) {
      const a = sess.anc;
      _fw.T = 0;
      _fw.w = 0;
      if (!a || a.n < 2) return;
      let best = -1;
      let bd = Infinity;
      const okXY = Number.isFinite(x) && Number.isFinite(y);
      for (let k = 1; k < a.n; k++) {
        if (!a.gv[k]) continue;
        if (!okXY) { best = k; break; }
        const ex = x - a.gx[k];
        const ey = y - a.gy[k];
        const d2 = ex * ex + ey * ey;
        if (d2 < bd) { bd = d2; best = k; }
      }
      if (best < 0) return;
      _fw.T = best;
      if (!okXY) { _fw.w = 1; return; }
      if (!a.gv[0]) { _fw.w = 1; return; }
      const fx = a.gx[0];
      const fy = a.gy[0];
      const dF2 = (x - fx) * (x - fx) + (y - fy) * (y - fy);
      if (dF2 <= ANCHOR_SNAP_PX2 || bd <= ANCHOR_SNAP_PX2) { _fw.w = dF2 <= bd ? 0 : 1; return; }
      const lx = a.gx[best] - fx;
      const ly = a.gy[best] - fy;
      const L2 = lx * lx + ly * ly;
      if (L2 < ANCHOR_LINE_MIN2) { _fw.w = dF2 <= bd ? 0 : 1; return; }
      let t = ((x - fx) * lx + (y - fy) * ly) / L2;
      t = t < 0 ? 0 : (t > 1 ? 1 : t);
      const u = clamp((t - 0.2) / 0.6, 0, 1);
      _fw.w = u * u * (3 - 2 * u);
    }

    function weightsToD(a, T, w, out) {
      const t = (T > 0 && T < a.n) ? T : 0;
      const d0x = a.dx[0];
      const d0y = a.dy[0];
      const ox = d0x + (a.dx[t] - d0x) * w;
      const oy = d0y + (a.dy[t] - d0y) * w;
      out.dx = Number.isFinite(ox) ? ox : 0;
      out.dy = Number.isFinite(oy) ? oy : 0;
    }

    // 坐标驱动：按 (x,y) 当前位置现算（pfx 槽、丝带点、闪电折线点、水柱 / 天光束端点）
    function fieldD(sess, x, y, out) {
      if (!sess || !sess.anc) { out.dx = 0; out.dy = 0; return; }
      fieldWeights(sess, x, y);
      weightsToD(sess.anc, _fw.T, _fw.w, out);
    }

    // 实体登记：记录所属会话与锚定方式（离 target 近 → T；离 from 近 → from；中段 → 连线参数混合）
    function bindAnchor(item, x, y) {
      const sess = _currentPlaySession;
      if (!sess || !sess.anc) { item._as = null; return item; }
      item._as = sess;
      fieldWeights(sess, x, y);
      item._aT = _fw.T;
      item._aW = _fw.w;
      item._aSkip = false;
      return item;
    }

    // 已登记实体的当前位移（权重固定 / 上一帧追踪权重）
    function entityD(item, out) {
      const sess = item._as;
      if (!sess || item._aSkip) { out.dx = 0; out.dy = 0; return false; }
      weightsToD(sess.anc, item._aT, item._aW, out);
      return out.dx !== 0 || out.dy !== 0;
    }

    // 点列按点位移（丝带 / 闪电 / 冰脉）：绘制前 shift、绘制后 unshift 精确还原（缓冲每实体只分配一次）
    // a：主点列；b：附点列（冰脉 spurs）；nested：嵌套点列（闪电 branches）
    function shiftPts(item, a, b, nested) {
      const sess = item._as;
      if (!sess || !a) return;
      let n = a.length + (b ? b.length : 0);
      if (nested) for (let k = 0; k < nested.length; k++) n += nested[k].length;
      let buf = item._aBuf;
      if (!buf || buf.length < n * 2) buf = item._aBuf = new Float64Array(n * 2 + 32);
      let j = 0;
      for (let i = 0; i < a.length; i++) j = shiftOnePt(sess, buf, j, a[i]);
      if (b) for (let i = 0; i < b.length; i++) j = shiftOnePt(sess, buf, j, b[i]);
      if (nested) for (let k = 0; k < nested.length; k++) { const l = nested[k]; for (let i = 0; i < l.length; i++) j = shiftOnePt(sess, buf, j, l[i]); }
    }

    function shiftOnePt(sess, buf, j, p) {
      buf[j] = p.x;
      buf[j + 1] = p.y;
      fieldD(sess, p.x, p.y, _od);
      p.x += _od.dx;
      p.y += _od.dy;
      return j + 2;
    }

    function unshiftPts(item, a, b, nested) {
      const buf = item._aBuf;
      if (!item._as || !a || !buf) return;
      let j = 0;
      for (let i = 0; i < a.length; i++) { a[i].x = buf[j++]; a[i].y = buf[j++]; }
      if (b) for (let i = 0; i < b.length; i++) { b[i].x = buf[j++]; b[i].y = buf[j++]; }
      if (nested) for (let k = 0; k < nested.length; k++) { const l = nested[k]; for (let i = 0; i < l.length; i++) { l[i].x = buf[j++]; l[i].y = buf[j++]; } }
    }

    // 追踪型 ctx（只给 customDrawable 用）：记录 draw 回调实际落笔的位置，估出它属于施法者还是目标。
    // 不改写任何绘制调用，只在转发前累计平移 / 缩放栈与落笔点均值。
    const _trk = { tx: 0, ty: 0, sx: 1, sy: 1, sumX: 0, sumY: 0, n: 0, full: false, stack: [] };
    let _trkCtx = null;
    function getTrackedCtx() {
      if (_trkCtx || typeof Proxy !== 'function') return _trkCtx;
      const real = ctx;
      const T = _trk;
      const rec = (x, y) => {
        const px = T.tx + T.sx * x;
        const py = T.ty + T.sy * y;
        if (Number.isFinite(px) && Number.isFinite(py)) { T.sumX += px; T.sumY += py; T.n++; }
      };
      const wrap = Object.create(null);
      wrap.save = function () { T.stack.push(T.tx, T.ty, T.sx, T.sy); return real.save(); };
      wrap.restore = function () {
        if (T.stack.length >= 4) { T.sy = T.stack.pop(); T.sx = T.stack.pop(); T.ty = T.stack.pop(); T.tx = T.stack.pop(); }
        return real.restore();
      };
      wrap.translate = function (x, y) { T.tx += T.sx * x; T.ty += T.sy * y; return real.translate(x, y); };
      wrap.scale = function (x, y) { T.sx *= x; T.sy *= y; return real.scale(x, y); };
      wrap.moveTo = function (x, y) { rec(x, y); return real.moveTo(x, y); };
      wrap.lineTo = function (x, y) { rec(x, y); return real.lineTo(x, y); };
      wrap.arc = function (x, y) { rec(x, y); return real.arc.apply(real, arguments); };
      wrap.ellipse = function (x, y) { rec(x, y); return real.ellipse.apply(real, arguments); };
      wrap.rect = function (x, y, w, h) { rec(x + w * 0.5, y + h * 0.5); return real.rect(x, y, w, h); };
      const rectLike = (name) => function (x, y, w, h) {
        if (Math.abs(w * T.sx) >= 540 && Math.abs(h * T.sy) >= 300) T.full = true;
        else rec(x + w * 0.5, y + h * 0.5);
        return real[name](x, y, w, h);
      };
      wrap.fillRect = rectLike('fillRect');
      wrap.strokeRect = rectLike('strokeRect');
      wrap.quadraticCurveTo = function (cx, cy, x, y) { rec(x, y); return real.quadraticCurveTo(cx, cy, x, y); };
      wrap.bezierCurveTo = function (a, b, c, d, x, y) { rec(x, y); return real.bezierCurveTo(a, b, c, d, x, y); };
      wrap.fillText = function (t, x, y) { rec(x, y); return real.fillText.apply(real, arguments); };
      wrap.strokeText = function (t, x, y) { rec(x, y); return real.strokeText.apply(real, arguments); };
      wrap.drawImage = function (img, a1, a2, a3, a4, a5, a6, a7, a8) {
        const n = arguments.length;
        if (n >= 9) rec(a5 + a7 * 0.5, a6 + a8 * 0.5);
        else if (n >= 5) rec(a1 + a3 * 0.5, a2 + a4 * 0.5);
        else rec(a1, a2);
        return real.drawImage.apply(real, arguments);
      };
      const cache = new Map();
      _trkCtx = new Proxy(real, {
        get(t, prop) {
          const w = wrap[prop];
          if (w !== undefined) return w;
          const v = t[prop];
          if (typeof v === 'function') {
            let b = cache.get(prop);
            if (!b) { b = v.bind(t); cache.set(prop, b); }
            return b;
          }
          return v;
        },
        set(t, prop, v) { t[prop] = v; return true; }
      });
      return _trkCtx;
    }

    /* --- 节拍门实体绑定与 0.85→0.96 蓄压悬停辅助 --- */
    function bindSessionEntity(item, src, extraOpts) {
      const s = src || {};
      const ex = extraOpts || {};
      const sess = _currentPlaySession;
      item._playId = sess ? sess.id : null;
      item._session = sess || null;
      const hg = Number.isInteger(s.holdGate) && s.holdGate >= 0 ? s.holdGate : null;
      item.holdGate = hg;
      item.holdTravelMs = Number.isFinite(s.holdTravelMs) && s.holdTravelMs > 0
        ? s.holdTravelMs
        : (Number.isFinite(ex.defaultTravelMs) ? ex.defaultTravelMs : null);
      item.snapFadeMs = Number.isFinite(s.snapFadeMs) && s.snapFadeMs > 0 ? s.snapFadeMs : null;
      item._keepAliveOnGate = !!ex.keepAliveOnGate;
      item._gatedHold = !!(sess && sess.gated && hg != null);
      item._isHolding = false;
      item._holdSnapped = false;
      item._holdWaitMs = 0;
      item.holdProgress = 0;
      item._autoHeld = false;
      return item;
    }

    function computeHoldHover(waitMs) {
      const w = Math.max(0, Number(waitMs) || 0);
      const val = 0.86 + 0.092 * (1 - Math.exp(-w / 340)) + 0.005 * Math.sin(w * 0.022);
      return clamp(val, 0.85, 0.96);
    }

    function evalHoldProgress(entity, travelMs, easeFn) {
      const ease = typeof easeFn === 'function' ? easeFn : easeOutCubic;
      const dur = (Number.isFinite(travelMs) && travelMs > 0)
        ? travelMs
        : ((entity && (entity.holdTravelMs || entity.extendMs || entity.growMs || entity.dur)) || 200);
      if (!entity || !entity._gatedHold) {
        return ease(clamp((entity ? entity.age : 0) / dur, 0, 1));
      }
      if (entity._holdSnapped) return 1;
      if (entity._isHolding) {
        return clamp(entity.holdProgress != null ? entity.holdProgress : 0.88, 0.85, 0.96);
      }
      return 0.86 * ease(clamp(entity.age / dur, 0, 1));
    }

    function sessionHasWaitingGate(sess) {
      if (!sess || !sess.gated) return false;
      for (let i = 0; i < sess.timelines.length; i++) {
        const tl = sess.timelines[i];
        if (!tl.done && tl.waitingCue && !tl.waitingCue.released) return true;
      }
      return false;
    }

    function sessionIsGateWaiting(sess, beatIdx) {
      if (!sess || !sess.gated) return false;
      for (let i = 0; i < sess.timelines.length; i++) {
        const tl = sess.timelines[i];
        if (!tl.done && tl.waitingCue && tl.waitingCue.gate === beatIdx && !tl.waitingCue.released) {
          return true;
        }
      }
      return false;
    }

    function stepEntityAge(item, dt, defaultTravelMs) {
      if (item._gatedHold && !item._holdSnapped) {
        const sess = item._session;
        if (!sess || sess.completed || sess.releasedGates.has(item.holdGate)) {
          item._holdSnapped = true;
          item._isHolding = false;
          item.holdProgress = 1;
          item.age += dt;
          return item.age >= item.dur;
        }
        const travelMs = Math.max(1, item.holdTravelMs || defaultTravelMs || item.dur || 180);
        const gateWaiting = sessionIsGateWaiting(sess, item.holdGate);
        if (gateWaiting || item.age + dt >= travelMs) {
          item._isHolding = true;
          item._holdWaitMs = (item._holdWaitMs || 0) + dt;
          item.holdProgress = computeHoldHover(item._holdWaitMs);
          item.age = Math.min(travelMs, Math.max(1, item.dur - 2));
          return false;
        }
        item.age += dt;
        item.holdProgress = 0.86 * easeOutCubic(clamp(item.age / travelMs, 0, 1));
        return false;
      }

      if (item._session && sessionHasWaitingGate(item._session) && (item._session.autoImpactGate || item._keepAliveOnGate)) {
        item._autoHeld = true;
        item._holdWaitMs = (item._holdWaitMs || 0) + dt;
        const safeCap = Math.max(1, item.dur - Math.max(item.fadeOut || 0, 48) - 2);
        if (item.age < safeCap) {
          item.age = Math.min(safeCap, item.age + dt * 0.15);
        }
        return false;
      }

      item._autoHeld = false;
      item.age += dt;
      return item.age >= item.dur;
    }

    function snapHoldEntities(playId, beatIdx) {
      const snapOne = (it, kind) => {
        if (!it || it._playId !== playId) return;
        if (it._autoHeld) it._autoHeld = false;
        if (it.holdGate !== beatIdx || it._holdSnapped) return;
        it._holdSnapped = true;
        it._isHolding = false;
        it.holdProgress = 1;
        if (kind === 'skyBeam') {
          const hitAge = it.dur * 0.48;
          if (it.age < hitAge) it.age = hitAge;
        } else if (kind === 'waterStream') {
          if (it.age < it.extendMs) it.age = it.extendMs;
        } else if (kind === 'iceVein') {
          if (it.age < it.growMs) it.age = it.growMs;
        } else if (Number.isFinite(it.holdTravelMs) && it.age < it.holdTravelMs) {
          it.age = it.holdTravelMs;
        }
        const prevSess = _currentPlaySession;
        _currentPlaySession = it._session || null;
        try {
          if (typeof it.onUpdate === 'function') {
            try { it.onUpdate(it, 0, it.age, 1); } catch (e) {}
          }
          if (typeof it.update === 'function') {
            try { it.update(0, 0, 1); } catch (e) {}
          }
        } finally {
          _currentPlaySession = prevSess;
        }
        if (Number.isFinite(it.snapFadeMs)) {
          it.dur = Math.min(it.dur, it.age + Math.max(1, it.snapFadeMs));
        }
      };

      for (let i = 0; i < state.pfxSlots.length; i++) snapOne(state.pfxSlots[i], 'pfx');
      for (let i = 0; i < state.ribbons.length; i++) snapOne(state.ribbons[i], 'ribbon');
      for (let i = 0; i < state.waterStreams.length; i++) snapOne(state.waterStreams[i], 'waterStream');
      for (let i = 0; i < state.iceVeins.length; i++) snapOne(state.iceVeins[i], 'iceVein');
      for (let i = 0; i < state.skyBeams.length; i++) snapOne(state.skyBeams[i], 'skyBeam');
      const layers = ['back', 'main', 'front'];
      for (let l = 0; l < layers.length; l++) {
        const list = state.customDrawables[layers[l]];
        for (let i = 0; i < list.length; i++) snapOne(list[i], 'custom');
      }
    }

    /* --- PixelFX 48 槽位生成器（完整支持 flipX / angle / palette 覆写 / layer / holdGate） --- */
    function spawnPfx(fxName, opts, cfgSlot) {
      const PFX = getPixelFX();
      if (!PFX || !PFX.FX || !PFX.FX[fxName]) return null;
      const def = PFX.FX[fxName];
      const c = cfgSlot || {};
      const b = PFX_BOUNDS[fxName] || { w: 160, h: 120, ox: -80, oy: -80 };

      if (state.pfxSlots.length >= MAX_PFX_SLOTS) {
        releaseSlotCanvas(state.pfxSlots.shift());
      }

      const rawOpts = opts || {};
      const instOpts = Object.assign({ seed: nextSeed() }, rawOpts, {
        x: 0,
        y: 0,
        flip: false,
        angle: 0
      });

      // 支持在 opts.palette 或 cfgSlot.palette 中传入数组或 PALETTES 键名
      const palOverride = resolvePalette(c.palette != null ? c.palette : instOpts.palette);
      if (palOverride) {
        instOpts.palette = palOverride;
      }
      if (typeof instOpts.sparks === 'string' && PALETTES[instOpts.sparks]) {
        instOpts.sparks = PALETTES[instOpts.sparks];
      }
      if (c.sparks != null) {
        const spPal = resolvePalette(c.sparks);
        if (spPal) instOpts.sparks = spPal;
      }

      let inst = null;
      try {
        inst = PFX.createFx(def, instOpts);
      } catch (e) {
        return null;
      }

      const preWarm = c.preWarmSec || 0;
      if (preWarm > 0) {
        const step = 0.025;
        let rem = preWarm;
        while (rem > 1e-4) {
          const d = rem > step ? step : rem;
          inst.update(d);
          rem -= d;
        }
      }

      const layer = (c.layer === 'back' || c.layer === 'front') ? c.layer : 'main';
      const flipX = c.flipX != null ? !!c.flipX : !!(rawOpts.flipX || rawOpts.flip);
      const flipY = c.flipY != null ? !!c.flipY : !!rawOpts.flipY;
      const angle = Number.isFinite(c.angle)
        ? c.angle
        : (Number.isFinite(rawOpts.angle) ? rawOpts.angle : 0);

      const slot = {
        fxName,
        inst,
        layer,
        bufW: c.bufW || b.w,
        bufH: c.bufH || b.h,
        ox: c.ox != null ? c.ox : b.ox,
        oy: c.oy != null ? c.oy : b.oy,
        x: c.x || 0,
        y: c.y || 0,
        scale: c.scale || 1.5,
        angle,
        flipX,
        flipY,
        timeScale: c.timeScale || 1.0,
        alpha: c.alpha != null ? c.alpha : 1.0,
        lightGain: c.lightGain != null ? c.lightGain : 1.15,
        glowColor: c.glowColor || null,
        glowRadius: c.glowRadius || 0,
        glowAlpha: c.glowAlpha || 0,
        clipRight: c.clipRight != null ? c.clipRight : 1.0,
        age: 0,
        dur: c.durMs || 900,
        fadeIn: c.fadeInMs != null ? c.fadeInMs : 40,
        fadeOut: c.fadeOutMs != null ? c.fadeOutMs : 180,
        onUpdate: c.onUpdate || null,
        _pfxId: ++_pfxSlotSeq,
        _cacheSurf: null,
        _lastCacheKey: null
      };
      bindSessionEntity(slot, c, { defaultTravelMs: c.holdTravelMs || c.durMs || 900 });
      bindAnchor(slot, slot.x, slot.y);
      state.pfxSlots.push(slot);
      return slot;
    }

    function addParticle(p) {
      if (state.particles.length >= MAX_PARTICLES) {
        state.particles.shift();
      }
      const item = Object.assign({
        kind: 'star',
        x: 0, y: 0, vx: 0, vy: 0,
        gravity: 0, drag: 1.5,
        size: 4, rot: 0, vrot: 0,
        color: '#38BDF8', color2: '#1658EB',
        alpha: 1, life: 500, maxLife: 500,
        age: 0, groundY: 9999, bounce: 0,
        sy: null,
        seed: Math.random() * 100
      }, p, { maxLife: (p && p.life) || 500 });
      bindAnchor(item, item.x, item.y);
      state.particles.push(item);
      return item;
    }

    function addShockRing(r) {
      const item = Object.assign({
        x: 0, y: 0, r0: 8, r1: 72, sy: 0.34,
        color: '#38BDF8', coreColor: '#FFFFFF',
        lineW: 4, age: 0, dur: 380, layer: 'back'
      }, r);
      bindAnchor(item, item.x, item.y);
      state.shockRings.push(item);
      return item;
    }

    function addStarFlare(f) {
      const item = Object.assign({
        x: 0, y: 0, r0: 6, r1: 36, inner: 0.22,
        points: 4, rot: 0, vrot: 0.003,
        outerColor: '#38BDF8', coreColor: '#FFFFFF',
        alpha: 1, age: 0, dur: 320
      }, f);
      bindAnchor(item, item.x, item.y);
      state.starFlares.push(item);
      return item;
    }

    function addLightning(x0, y0, x1, y1, opts) {
      const o = opts || {};
      const rng = makeRng(nextSeed());
      const pts = buildLightningPoints(x0, y0, x1, y1, o.jitter || 14, o.depth || 4, rng);
      const branches = [];
      const bCount = o.branches != null ? o.branches : 2;
      for (let i = 0; i < bCount; i++) {
        const idx = Math.max(1, Math.min(pts.length - 2, Math.floor(pts.length * (0.28 + i * 0.26))));
        const st = pts[idx];
        const bx = st.x + (rng() - 0.5) * 48;
        const by = st.y + (rng() - 0.5) * 38;
        branches.push(buildLightningPoints(st.x, st.y, bx, by, 7, 3, rng));
      }
      const item = {
        pts,
        branches,
        outerColor: o.outerColor || '#1658EB',
        midColor: o.midColor || '#67E8F9',
        coreColor: o.coreColor || '#FFFFFF',
        width: o.width || 2.2,
        age: 0,
        dur: o.dur || 230
      };
      bindAnchor(item, (x0 + x1) * 0.5, (y0 + y1) * 0.5);
      state.lightningArcs.push(item);
      return item;
    }

    function addMagicCircle(mc) {
      const src = mc || {};
      const pal = resolvePalette(src.palette);
      const palDefaults = pal ? {
        rimColor: pickPal(pal, 0.36),
        starColor: pickPal(pal, 0.65),
        runeColor: pickPal(pal, 0.92),
        innerGlow: toRgba(pickPal(pal, 0.88), 0.65),
        outerGlow: toRgba(pickPal(pal, 0.45), 0.28)
      } : null;
      const item = Object.assign({
        x: 0, y: 0, radius: 42, sy: 0.34,
        rot: 0, vrot: 0.0022,
        rimColor: '#0EA5E9', runeColor: '#E0F7FF', starColor: '#38BDF8',
        innerGlow: 'rgba(224,247,255,0.65)', outerGlow: 'rgba(14,165,233,0.28)',
        lineW: 2.2, alpha: 0.95, goldTriple: false,
        age: 0, dur: 520, fadeIn: 130, fadeOut: 180, layer: 'back'
      }, palDefaults, src);
      bindSessionEntity(item, src, { keepAliveOnGate: true });
      bindAnchor(item, item.x, item.y);
      state.magicCircles.push(item);
      return item;
    }

    function addFlash(x, y, r, color, dur, alpha) {
      const item = {
        x, y, r, color: color || '#38BDF8',
        age: 0, dur: dur || 180, alpha: alpha != null ? alpha : 0.62
      };
      bindAnchor(item, x, y);
      state.flashes.push(item);
      return item;
    }

    function addRibbon(rb) {
      const src = rb || {};
      const pal = resolvePalette(src.palette);
      const palDefaults = pal ? {
        outerColor: pickPal(pal, 0.20),
        midColor: pickPal(pal, 0.62),
        coreColor: pickPal(pal, 1.0)
      } : null;
      const item = Object.assign({
        pts: [],
        width: 9,
        outerColor: '#1658EB',
        midColor: '#38BDF8',
        coreColor: '#FFFFFF',
        alpha: 0.92,
        age: 0,
        dur: 480,
        fadeOut: 220
      }, palDefaults, src);
      bindSessionEntity(item, src, { defaultTravelMs: src.holdTravelMs || item.dur });
      bindAnchor(item, null, null);
      state.ribbons.push(item);
      return item;
    }

    function addWaterStream(ws) {
      const src = ws || {};
      const item = Object.assign({
        x0: 0, y0: 0, x1: 100, y1: 0,
        width: 16,
        extendMs: 150,
        colors: null,
        palette: null,
        age: 0,
        dur: 600
      }, src);
      bindSessionEntity(item, src, { defaultTravelMs: src.holdTravelMs || item.extendMs });
      bindAnchor(item, null, null);
      state.waterStreams.push(item);
      return item;
    }

    function addIceVein(vein) {
      const src = vein || {};
      let pts = src.pts;
      let spurs = src.spurs;
      if ((!Array.isArray(pts) || pts.length < 2) && Number.isFinite(src.x0) && Number.isFinite(src.x1)) {
        const rng = makeRng(nextSeed());
        const segs = src.segs || 7;
        const jit = src.jitter != null ? src.jitter : 14;
        pts = [{ x: src.x0, y: src.y0 || 0 }];
        spurs = [];
        for (let s = 1; s < segs; s++) {
          const u = s / segs;
          const px = lerp(src.x0, src.x1, u) + (rng() - 0.5) * jit;
          const py = lerp(src.y0 || 0, src.y1 || 0, u) + (rng() - 0.5) * (jit * 0.85);
          pts.push({ x: px, y: py });
          spurs.push({
            at: u,
            x: px, y: py,
            dx: (rng() - 0.3) * 26,
            dy: (rng() < 0.5 ? -1 : 1) * (10 + rng() * 14)
          });
        }
        pts.push({ x: src.x1, y: src.y1 || 0 });
      }
      const item = Object.assign({
        pts: pts || [],
        spurs: spurs || [],
        width: 3.4,
        growMs: 260,
        colors: null,
        palette: null,
        age: 0,
        dur: 1100
      }, src, { pts: pts || [], spurs: spurs || [] });
      bindSessionEntity(item, src, { defaultTravelMs: src.holdTravelMs || item.growMs });
      bindAnchor(item, null, null);
      state.iceVeins.push(item);
      return item;
    }

    function addHeroThorns(th) {
      const src = th || {};
      const sc = Number.isFinite(src.scale) ? src.scale : 1;
      const defaultSpikes = [
        { dx: -22 * sc, h: 48 * sc, w: 14 * sc, lean: -12 * sc, delay: 20, primary: false },
        { dx: 22 * sc,  h: 52 * sc, w: 15 * sc, lean: 14 * sc,  delay: 25, primary: false },
        { dx: -8 * sc,  h: 76 * sc, w: 19 * sc, lean: -6 * sc,  delay: 0,  primary: true },
        { dx: 9 * sc,   h: 70 * sc, w: 17 * sc, lean: 9 * sc,   delay: 12, primary: true },
        { dx: 0,        h: 88 * sc, w: 22 * sc, lean: 0,        delay: 0,  primary: true }
      ];
      const item = Object.assign({
        x: 0, y: 0,
        goldAccent: false,
        colors: null,
        palette: null,
        spikes: defaultSpikes,
        age: 0,
        dur: 920
      }, src);
      bindAnchor(item, item.x, item.y);
      state.heroThorns.push(item);
      return item;
    }

    function addPrismShield(sh) {
      const item = Object.assign({
        x: 0, y: 0,
        radius: 62,
        ampTier: 0,
        lockAt: 260,
        colors: null,
        palette: null,
        age: 0,
        dur: 1120
      }, sh);
      bindAnchor(item, item.x, item.y);
      state.shields.push(item);
      return item;
    }

    function addSlash(sl) {
      const src = sl || {};
      const pal = resolvePalette(src.palette);
      const palDefaults = pal ? {
        outerColor: pickPal(pal, 0.16),
        midColor: pickPal(pal, 0.56),
        hiColor: pickPal(pal, 0.86),
        coreColor: pickPal(pal, 1.0)
      } : null;
      const item = Object.assign({
        x: 0, y: 0,
        rx: 92, ry: 56,
        tilt: -0.35,
        startAngle: -2.45, endAngle: 0.82,
        thickness: 22,
        outerColor: '#1658EB',
        midColor: '#38BDF8',
        hiColor: '#CFFAFE',
        coreColor: '#FFFFFF',
        age: 0,
        dur: 440
      }, palDefaults, src);
      bindAnchor(item, item.x, item.y);
      state.slashes.push(item);
      return item;
    }

    function addSkyBeam(bm) {
      const src = bm || {};
      const item = Object.assign({
        x0: 0, y0: -16, x1: 100, y1: 280,
        width: 7,
        gold: false,
        colors: null,
        palette: null,
        age: 0,
        dur: 540
      }, src);
      bindSessionEntity(item, src, { defaultTravelMs: src.holdTravelMs || (item.dur * 0.48) });
      bindAnchor(item, null, null);
      state.skyBeams.push(item);
      return item;
    }

    function addAfterimage(af) {
      const item = Object.assign({
        x: 0, y: 0,
        scale: 1.0,
        facing: 1,
        frameIdx: null,
        spriteId: null,
        colors: null,
        palette: null,
        alpha: 0.85,
        age: 0,
        dur: 680
      }, af);
      bindAnchor(item, item.x, item.y);
      state.afterimages.push(item);
      return item;
    }

    /* --- 自定义绘制层 kit.addCustomDrawable(layer, obj) --- */
    function addCustomDrawable(layer, obj) {
      let targetLayer = layer;
      let item = obj;
      if (layer && typeof layer === 'object' && obj == null) {
        item = layer;
        targetLayer = item.layer || 'main';
      }
      if (!item || typeof item.draw !== 'function') return null;
      const normLayer = (targetLayer === 'back' || targetLayer === 'front') ? targetLayer : 'main';
      if (!Number.isFinite(item.age)) item.age = 0;
      if (!Number.isFinite(item.dur) || item.dur <= 0) item.dur = 600;
      item.layer = normLayer;
      bindSessionEntity(item, item, { defaultTravelMs: item.holdTravelMs || item.dur });
      bindAnchor(item, item.x, item.y);
      state.customDrawables[normLayer].push(item);
      return item;
    }

    function spawnBurstParticles(x, y, count, kind, opts) {
      const o = opts || {};
      const rng = makeRng(nextSeed());
      const pal = resolvePalette(o.palette);
      const colors = o.colors || (pal ? [pickPal(pal, 1.0), pickPal(pal, 0.82), pickPal(pal, 0.62), pickPal(pal, 0.45)] : null);
      const defaultColor2 = o.color2 || (pal ? pickPal(pal, 0.16) : (
        kind === 'cross' ? '#059669'
          : kind === 'petal' ? '#EA580C'
            : kind === 'ringlet' ? '#6D28D9'
              : '#1658EB'
      ));
      const defaultColor1 = kind === 'cross' ? '#34D399'
        : kind === 'petal' ? '#FCD34D'
          : kind === 'ringlet' ? '#DDD6FE'
            : '#67E8F9';
      const defaultGravity = kind === 'snow' || kind === 'mote' ? 28
        : kind === 'cross' ? -28
          : kind === 'petal' ? 32
            : kind === 'ringlet' ? -12
              : 340;

      for (let i = 0; i < count; i++) {
        const a = o.angleBase != null
          ? o.angleBase + (rng() - 0.5) * (o.spread || 1.2)
          : rng() * TAU;
        const spd = lerp(o.spdMin || 65, o.spdMax || 240, rng());
        addParticle({
          kind,
          x: x + (rng() - 0.5) * (o.jitter || 10),
          y: y + (rng() - 0.5) * (o.jitter || 10),
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - (o.upBias != null ? o.upBias : 30),
          gravity: o.gravity != null ? o.gravity : defaultGravity,
          drag: o.drag != null ? o.drag : 1.3,
          size: lerp(o.sizeMin || 3, o.sizeMax || 6.5, rng()),
          rot: rng() * TAU,
          vrot: (rng() - 0.5) * 10,
          color: colors ? colors[Math.floor(rng() * colors.length)] : defaultColor1,
          color2: defaultColor2,
          alpha: o.alpha != null ? o.alpha : 1,
          sy: o.sy != null ? o.sy : null,
          life: lerp(o.lifeMin || 360, o.lifeMax || 720, rng()),
          groundY: o.groundY != null ? o.groundY : 9999,
          bounce: o.bounce != null ? o.bounce : 0.35
        });
      }
    }

    /* --- 魔力增幅（ampTier 0..3）统一炫彩升级钩子 --- */
    function triggerAmpCastAura(x, groundY, ampTier, isEmeraldOrTheme) {
      if (ampTier <= 0) return;
      const isEmerald = isEmeraldOrTheme === true || isEmeraldOrTheme === 'wind' || isEmeraldOrTheme === 'heal';
      const customPal = typeof isEmeraldOrTheme === 'string' && !isEmerald ? resolvePalette(isEmeraldOrTheme) : null;
      const rimCol = ampTier >= 3 ? '#F59E0B' : (customPal ? pickPal(customPal, 0.36) : (isEmerald ? '#10B981' : '#0EA5E9'));
      const starCol = ampTier >= 3 ? '#FDE68A' : (customPal ? pickPal(customPal, 0.68) : (isEmerald ? '#34D399' : '#38BDF8'));
      const arcOuter = ampTier === 3 ? '#D97706' : (customPal ? pickPal(customPal, 0.20) : '#1658EB');
      const arcMid = ampTier === 3 ? '#FDE68A' : (customPal ? pickPal(customPal, 0.72) : '#67E8F9');

      addMagicCircle({
        x, y: groundY + 2,
        radius: 38 + ampTier * 8,
        sy: 0.32,
        rimColor: rimCol,
        starColor: starCol,
        runeColor: '#FFFFFF',
        goldTriple: ampTier >= 3,
        dur: 460 + ampTier * 60
      });
      if (ampTier >= 2) {
        for (let i = 0; i < (ampTier === 3 ? 3 : 2); i++) {
          const ang = -Math.PI * 0.8 + i * 0.75;
          addLightning(
            x + Math.cos(ang) * 26, groundY - 22,
            x + Math.cos(ang + 1.2) * 34, groundY - 68,
            {
              outerColor: arcOuter,
              midColor: arcMid,
              width: ampTier === 3 ? 2.4 : 1.7,
              dur: 210
            }
          );
        }
      }
    }

    function triggerAmpImpactUpgrade(x, y, groundY, ampTier) {
      if (ampTier <= 0) return;
      addShockRing({
        x, y: groundY + 2,
        r0: 14, r1: 68 + ampTier * 22, sy: 0.30,
        color: ampTier >= 3 ? '#F59E0B' : '#0EA5E9',
        coreColor: ampTier >= 3 ? '#FEF9C3' : '#FFFFFF',
        lineW: 3.2 + ampTier * 0.8,
        dur: 400 + ampTier * 50
      });

      if (ampTier >= 2) {
        const boltCount = ampTier === 3 ? 5 : 2;
        for (let i = 0; i < boltCount; i++) {
          const a = (i / boltCount) * TAU + 0.35;
          const dist = 48 + ampTier * 16;
          addLightning(x, y, x + Math.cos(a) * dist, y + Math.sin(a) * dist * 0.72, {
            outerColor: ampTier === 3 ? '#D97706' : '#1658EB',
            midColor: ampTier === 3 ? '#FDE68A' : '#67E8F9',
            width: ampTier === 3 ? 2.6 : 1.9,
            dur: 260,
            branches: ampTier === 3 ? 3 : 1
          });
        }
      }

      if (ampTier === 3) {
        addMagicCircle({
          x, y: groundY + 2,
          radius: 58, sy: 0.31,
          rimColor: '#F59E0B', starColor: '#FDE68A', runeColor: '#FFFFFF',
          innerGlow: 'rgba(254,249,195,0.68)', outerGlow: 'rgba(245,158,11,0.32)',
          goldTriple: true,
          dur: 640, fadeIn: 90, fadeOut: 220
        });
        spawnPfx('crit_hit', {
          palette: PALETTES.gold,
          height: 24,
          aim: 0.1
        }, {
          x, y: y + 32, scale: 1.55, durMs: 560, layer: 'front',
          glowColor: 'rgba(253,230,138,0.55)', glowRadius: 56, glowAlpha: 0.55
        });
        addStarFlare({
          x, y, r0: 12, r1: 62, inner: 0.20, points: 8,
          outerColor: '#FDE68A', coreColor: '#FFFFFF', dur: 420
        });
        spawnBurstParticles(x, y, 22, 'star', {
          spdMin: 80, spdMax: 240, sizeMin: 3.5, sizeMax: 7.5,
          colors: ['#FDE68A', '#FCD34D', '#67E8F9', '#FFFFFF'],
          gravity: 110, lifeMin: 420, lifeMax: 760
        });
      }
    }

    /* --- 原生节拍门时间轴引擎 (gate / preTelegraphMs / autoImpactGate / releaseGate) --- */
    function safeCall(fn, ...args) {
      if (typeof fn === 'function') {
        try { fn(...args); } catch (e) {}
      }
    }

    function runCueFn(cue, session) {
      if (typeof cue.fn !== 'function') return;
      const prevSess = _currentPlaySession;
      _currentPlaySession = session || null;
      try {
        cue.fn(cue.releasePayload);
      } finally {
        _currentPlaySession = prevSess;
      }
    }

    function cueContainsImpact(c) {
      if (c.isImpact) return true;
      if (typeof c.fn !== 'function') return false;
      try {
        return /\bonImpact\b/.test(Function.prototype.toString.call(c.fn));
      } catch (e) {
        return false;
      }
    }

    function injectAutoImpactGates(tl, session) {
      const desired = (session.gateCount != null && session.gateCount > 0) ? session.gateCount : 1;
      const impactCues = [];
      for (let i = 0; i < tl.cues.length; i++) {
        if (cueContainsImpact(tl.cues[i])) impactCues.push(tl.cues[i]);
      }
      let assigned = 0;
      let lastGatedCue = null;
      for (let i = 0; i < impactCues.length && assigned < desired; i++) {
        impactCues[i].gate = assigned;
        lastGatedCue = impactCues[i];
        assigned++;
      }
      if (assigned === 0) {
        const fallbackCue = tl.cues.find(c => c.at > 0) || tl.cues[0];
        if (fallbackCue) {
          fallbackCue.gate = 0;
          lastGatedCue = fallbackCue;
          assigned = 1;
        }
      }
      if (assigned < desired && lastGatedCue) {
        for (let i = 0; i < tl.cues.length && assigned < desired; i++) {
          const c = tl.cues[i];
          if (c.gate == null && c.at >= lastGatedCue.at + 40) {
            c.gate = assigned;
            lastGatedCue = c;
            assigned++;
          }
        }
        while (assigned < desired) {
          const synthAt = lastGatedCue.at + 200;
          const synthCue = {
            at: synthAt,
            fn: null,
            gate: assigned,
            gateMeta: null,
            preTelegraphMs: session.opts.preTelegraphMs,
            isImpact: true,
            fired: false,
            preTelegraphFired: false,
            readyFired: false,
            released: false,
            waiting: false,
            waitMs: 0,
            releasePayload: undefined,
            _origIdx: tl.cues.length
          };
          tl.cues.push(synthCue);
          lastGatedCue = synthCue;
          assigned++;
        }
      }
    }

    function buildGateMeta(cue, session) {
      const rawMeta = cue.gateMeta || {};
      const opts = session.opts;
      const targetIdx = Number.isFinite(rawMeta.targetIdx)
        ? rawMeta.targetIdx
        : (Number.isFinite(opts.targetIdx) ? opts.targetIdx : 0);
      const tg = (Array.isArray(opts.targets) && (opts.targets[targetIdx] || opts.targets[0])) || null;
      const targetRealIdx = Number.isFinite(rawMeta.targetRealIdx)
        ? rawMeta.targetRealIdx
        : ((tg && Number.isFinite(tg.enemyIdx)) ? tg.enemyIdx : targetIdx);
      const anchorTargetKey = rawMeta.anchorTargetKey
        || opts.anchorTargetKey
        || (tg && tg.anchorTargetKey)
        || (opts.facing < 0 ? 'player' : `enemy:${targetRealIdx}`);
      const totalBeats = Number.isFinite(rawMeta.totalBeats)
        ? rawMeta.totalBeats
        : Math.max(1, session.totalBeats);
      return Object.assign({}, rawMeta, {
        playId: session.id,
        skillId: session.skillId,
        beatIdx: cue.gate,
        totalBeats,
        targetIdx,
        targetRealIdx,
        anchorTargetKey,
        at: cue.at
      });
    }

    function checkSessionComplete(session) {
      if (!session || session.completed) return;
      for (let i = 0; i < session.timelines.length; i++) {
        if (!session.timelines[i].done) return;
      }
      session.completed = true;
      state.playSessions.delete(session.id);
      if (session.gated && !session.allBeatsCompleteFired) {
        session.allBeatsCompleteFired = true;
        safeCall(session.opts.onAllBeatsComplete, session.id, session.skillId);
      }
      if (session.gated && session.pendingOnComplete && !session.onCompleteFired) {
        session.onCompleteFired = true;
        safeCall(session.pendingOnComplete, session.skillId, session.opts);
      }
    }

    function scheduleTimeline(cues) {
      const list = Array.isArray(cues) ? cues : [];
      const session = _currentPlaySession;
      const isGated = !!(session && session.gated);
      const defaultPreMs = (session && Number.isFinite(session.opts.preTelegraphMs))
        ? session.opts.preTelegraphMs
        : 240;

      const normalized = list.map((c, idx) => ({
        at: Number.isFinite(c && c.at) ? c.at : 0,
        fn: c && c.fn,
        gate: (c && Number.isInteger(c.gate) && c.gate >= 0) ? c.gate : null,
        gateMeta: (c && c.gateMeta) || null,
        preTelegraphMs: (c && Number.isFinite(c.preTelegraphMs)) ? Math.max(0, c.preTelegraphMs) : defaultPreMs,
        isImpact: !!(c && c.isImpact),
        fired: false,
        preTelegraphFired: false,
        readyFired: false,
        released: false,
        waiting: false,
        waitMs: 0,
        releasePayload: undefined,
        resolvedMeta: null,
        _origIdx: idx
      }));

      normalized.sort((a, b) => (a.at - b.at) || (a._origIdx - b._origIdx));

      const tl = {
        age: 0,
        cues: normalized,
        done: false,
        session: session || null,
        waitingCue: null
      };

      if (isGated) {
        const hasExplicitGate = tl.cues.some(c => c.gate != null);
        if (!hasExplicitGate && session.autoImpactGate) {
          injectAutoImpactGates(tl, session);
          tl.cues.sort((a, b) => (a.at - b.at) || (a._origIdx - b._origIdx));
        }
        const gatedCues = tl.cues.filter(c => c.gate != null);
        if (gatedCues.length) {
          session.totalBeats = Math.max(session.totalBeats, gatedCues.length);
          for (let i = 0; i < gatedCues.length; i++) {
            const gc = gatedCues[i];
            if (session.releasedGates.has(gc.gate)) gc.released = true;
            session.gates.set(gc.gate, { tl, cue: gc });
          }
          for (let i = 0; i < gatedCues.length; i++) {
            gatedCues[i].resolvedMeta = buildGateMeta(gatedCues[i], session);
          }
        }
        session.timelines.push(tl);
      } else if (session) {
        session.timelines.push(tl);
      }

      for (let i = 0; i < tl.cues.length; i++) {
        const c = tl.cues[i];
        if (c.at <= 0 && !(isGated && c.gate != null && !c.released)) {
          c.fired = true;
          runCueFn(c, session);
        }
      }

      if (isGated) {
        const nextPendingGate = tl.cues.find(c => !c.fired && c.gate != null && !c.released);
        if (nextPendingGate && !nextPendingGate.preTelegraphFired && (nextPendingGate.at - nextPendingGate.preTelegraphMs) <= 0) {
          nextPendingGate.preTelegraphFired = true;
          safeCall(session.opts.onPreTelegraph, nextPendingGate.gate, nextPendingGate.resolvedMeta);
        }
      }

      if (tl.cues.every(c => c.fired)) {
        tl.done = true;
        if (session) checkSessionComplete(session);
        return tl;
      }

      state.timelines.push(tl);
      return tl;
    }

    function releaseCueImmediate(tl, cue, payload) {
      const session = tl.session;
      cue.released = true;
      cue.releasePayload = payload;
      if (session) {
        session.releasedGates.add(cue.gate);
        snapHoldEntities(session.id, cue.gate);
      }
      if (tl.waitingCue === cue) {
        cue.waiting = false;
        tl.waitingCue = null;
        if (!cue.fired) {
          cue.fired = true;
          runCueFn(cue, session);
        }
        // 放行后立刻执行同时间戳的后续非门控 cue（不越过下一道未放行门）
        for (let i = 0; i < tl.cues.length; i++) {
          const c = tl.cues[i];
          if (c.fired) continue;
          if (c.at > tl.age) break;
          if (c.gate != null && !c.released) break;
          c.fired = true;
          runCueFn(c, session);
        }
        if (tl.cues.every(c => c.fired)) {
          tl.done = true;
          const idx = state.timelines.indexOf(tl);
          if (idx >= 0) state.timelines.splice(idx, 1);
          if (session) checkSessionComplete(session);
        }
      }
      return true;
    }

    function resolveTargetSessions(playIdOrAll) {
      if (playIdOrAll == null || playIdOrAll === 'all' || playIdOrAll === '*') {
        return Array.from(state.playSessions.values());
      }
      if (typeof playIdOrAll === 'object') {
        const id = playIdOrAll.id || playIdOrAll.playId;
        if (id && state.playSessions.has(id)) return [state.playSessions.get(id)];
        return [];
      }
      if (typeof playIdOrAll === 'string' && state.playSessions.has(playIdOrAll)) {
        return [state.playSessions.get(playIdOrAll)];
      }
      return [];
    }

    function releaseGate(playIdOrAll, beatIdx, payload) {
      let targetArg = playIdOrAll;
      let targetBeat = beatIdx;
      let relPayload = payload;
      if (typeof playIdOrAll === 'number') {
        targetBeat = playIdOrAll;
        relPayload = beatIdx;
        targetArg = 'all';
      }
      const sessions = resolveTargetSessions(targetArg);
      let releasedAny = false;
      for (let sIdx = 0; sIdx < sessions.length; sIdx++) {
        const sess = sessions[sIdx];
        if (!sess || !sess.gated) continue;
        let rec = null;
        if (Number.isInteger(targetBeat) && targetBeat >= 0) {
          rec = sess.gates.get(targetBeat) || null;
        } else {
          // 未指定 beatIdx 时优先放行当前等待中的门，否则放行最早未触发的门
          for (let t = 0; t < sess.timelines.length; t++) {
            const tl = sess.timelines[t];
            if (!tl.done && tl.waitingCue && !tl.waitingCue.fired) {
              rec = { tl, cue: tl.waitingCue };
              break;
            }
          }
          if (!rec) {
            for (const entry of sess.gates.values()) {
              if (!entry.cue.fired && !entry.cue.released) {
                rec = entry;
                break;
              }
            }
          }
        }
        if (rec && rec.cue && !rec.cue.fired) {
          releaseCueImmediate(rec.tl, rec.cue, relPayload);
          releasedAny = true;
        }
      }
      return releasedAny;
    }

    function releaseAllGates(playIdOrAll, payload) {
      let targetArg = playIdOrAll;
      let relPayload = payload;
      if (playIdOrAll && typeof playIdOrAll === 'object' && !playIdOrAll.id && !playIdOrAll.playId) {
        relPayload = playIdOrAll;
        targetArg = 'all';
      }
      const sessions = resolveTargetSessions(targetArg);
      let releasedAny = false;
      for (let sIdx = 0; sIdx < sessions.length; sIdx++) {
        const sess = sessions[sIdx];
        if (!sess || !sess.gated) continue;
        for (const [bIdx, rec] of sess.gates.entries()) {
          if (!rec.cue.fired) {
            rec.cue.released = true;
            rec.cue.releasePayload = relPayload;
            sess.releasedGates.add(bIdx);
            snapHoldEntities(sess.id, bIdx);
            releasedAny = true;
          }
        }
        for (let t = 0; t < sess.timelines.length; t++) {
          const tl = sess.timelines[t];
          if (!tl.done && tl.waitingCue && !tl.waitingCue.fired) {
            releaseCueImmediate(tl, tl.waitingCue, relPayload);
            releasedAny = true;
          }
        }
      }
      return releasedAny;
    }

    function getPendingGates(playId) {
      const sess = state.playSessions.get(playId);
      if (!sess) return [];
      const out = [];
      for (const [bIdx, rec] of sess.gates.entries()) {
        if (!rec.cue.fired && !rec.cue.released) out.push(bIdx);
      }
      return out;
    }

    function getLastPlayHandle() {
      return _lastPlayHandle;
    }

    /* --- 共享运行时 kit 工具箱（供所有内置招式与外部 Pack 统一调用） --- */
    const kit = {
      LOGICAL_W,
      LOGICAL_H,
      PALETTES,
      PFX_BOUNDS,
      state,
      math: {
        TAU,
        clamp,
        lerp,
        easeOutCubic,
        easeOutQuart,
        easeInQuad,
        easeInOutSine,
        easeOutBack,
        quadBezier,
        quadBezierTangent
      },
      color: {
        resolvePalette,
        toRgba,
        withZeroAlpha,
        pickPal
      },
      nextSeed,
      makeRng,
      safeCall,
      evalHoldProgress,
      scheduleTimeline,
      spawnPfx,
      addMagicCircle,
      addRibbon,
      addWaterStream,
      addIceVein,
      addHeroThorns,
      addPrismShield,
      addSlash,
      addSkyBeam,
      addAfterimage,
      addLightning,
      addShockRing,
      addStarFlare,
      addFlash,
      addParticle,
      spawnBurstParticles,
      triggerAmpCastAura,
      triggerAmpImpactUpgrade,
      addCustomDrawable,
      drawStarFlare
    };

    /* --- 入参归一化：自动解算 facing / amp / ampScale 并完整透传扩展标志 --- */
    function normalizePlayOpts(rawSkillId, resolvedId, rawOpts) {
      const raw = rawOpts || {};
      const groundY = Number.isFinite(raw.groundY) ? raw.groundY : 286;
      const from = raw.from && Number.isFinite(raw.from.x) && Number.isFinite(raw.from.y)
        ? { x: raw.from.x, y: raw.from.y }
        : { x: 158, y: 216 };
      const to = raw.to && Number.isFinite(raw.to.x) && Number.isFinite(raw.to.y)
        ? { x: raw.to.x, y: raw.to.y }
        : { x: 472, y: 218 };
      const facing = Number.isFinite(raw.facing)
        ? (raw.facing >= 0 ? 1 : -1)
        : (to.x >= from.x ? 1 : -1);
      const rawAmp = Number.isFinite(raw.ampTier)
        ? raw.ampTier
        : (Number.isFinite(raw.amp) ? raw.amp : 0);
      const amp = clamp(Math.round(rawAmp), 0, 3);
      const ampScale = 1 + amp * 0.095;
      const targetGroundY = Number.isFinite(raw.targetGroundY)
        ? raw.targetGroundY
        : (raw.to && Number.isFinite(raw.to.groundY) ? raw.to.groundY : groundY);
      const targets = Array.isArray(raw.targets) && raw.targets.length
        ? raw.targets.map((t, idx) => Object.assign({}, t, {
            x: Number.isFinite(t.x) ? t.x : to.x,
            y: Number.isFinite(t.y) ? t.y : to.y,
            groundY: Number.isFinite(t.groundY)
              ? t.groundY
              : (Number.isFinite(t.footY) ? t.footY : targetGroundY),
            enemyIdx: Number.isFinite(t.enemyIdx)
              ? t.enemyIdx
              : (Number.isFinite(t.targetRealIdx)
                ? t.targetRealIdx
                : (Number.isFinite(t.realIdx) ? t.realIdx : idx))
          }))
        : [
            { x: 410, y: 210, groundY: groundY - 12, enemyIdx: 0 },
            { x: 486, y: 222, groundY: groundY, enemyIdx: 1 },
            { x: 560, y: 234, groundY: groundY + 10, enemyIdx: 2 }
          ];
      const icePal = amp >= 3 ? PALETTES.iceGold : PALETTES.ice;
      const rawGateCount = Number(raw.gateCount);

      return Object.assign({}, raw, {
        rawSkillId,
        skillId: resolvedId,
        from,
        to,
        facing,
        groundY,
        targetGroundY,
        targets,
        amp,
        ampTier: amp,
        ampScale,
        icePal,
        variant: raw.variant != null ? raw.variant : null,
        mode: raw.mode != null ? raw.mode : null,
        theme: raw.theme != null ? raw.theme : null,
        heavy: !!raw.heavy,
        usedWand: !!raw.usedWand,
        shattered: !!raw.shattered,
        overwhelmed: !!raw.overwhelmed,
        frostCombo: !!raw.frostCombo,
        fizzle: !!raw.fizzle,
        spriteId: raw.spriteId || null,
        oneMore: !!raw.oneMore,
        gated: raw.gated === true,
        autoImpactGate: raw.autoImpactGate === true,
        gateCount: (Number.isFinite(rawGateCount) && rawGateCount > 0) ? Math.round(rawGateCount) : null,
        preTelegraphMs: Number.isFinite(Number(raw.preTelegraphMs)) ? Math.max(0, Number(raw.preTelegraphMs)) : 240,
        anchorTargetKey: raw.anchorTargetKey || null,
        anchors: (raw.anchors && typeof raw.anchors === 'object') ? raw.anchors : null,
        targetIdx: Number.isFinite(Number(raw.targetIdx)) ? Math.round(Number(raw.targetIdx)) : 0,
        onPreTelegraph: raw.onPreTelegraph,
        onBeatReady: raw.onBeatReady,
        onAllBeatsComplete: raw.onAllBeatsComplete,
        onImpact: raw.onImpact,
        onShake: raw.onShake,
        onHitStop: raw.onHitStop,
        onComplete: raw.onComplete
      });
    }

    function play(skillId, opts) {
      const resolvedId = resolveSkillId(skillId) || 'ice_crystal';
      const handler = HANDLERS[resolvedId] || HANDLERS.ice_crystal;
      const o = normalizePlayOpts(skillId, resolvedId, opts);
      const playId = `play_${++_playSeq}`;

      const session = {
        id: playId,
        skillId: resolvedId,
        rawSkillId: skillId,
        opts: o,
        gated: o.gated === true,
        autoImpactGate: o.autoImpactGate === true,
        gateCount: o.gateCount,
        timelines: [],
        gates: new Map(),
        releasedGates: new Set(),
        totalBeats: 0,
        completed: false,
        allBeatsCompleteFired: false,
        pendingOnComplete: typeof o.onComplete === 'function' ? o.onComplete : null,
        onCompleteFired: false
      };

      // 实时锚点：play() 时刻快照 _a0（getLiveAnchor 不存在 / 无 anchors 时为 null，位移恒 0）
      session.anc = buildSessionAnchors(o, opts);
      if (session.anc) _anchorSessions.push(session);

      state.playSessions.set(playId, session);
      const prevSession = _currentPlaySession;
      _currentPlaySession = session;
      try {
        if (typeof handler === 'function') {
          handler(kit, o);
        }
        if (session.gated) {
          // 在主时间轴末尾挂载收尾结算锚点，确保末拍释放并播完收尾后再触发 onAllBeatsComplete / onComplete
          const activeTl = session.timelines.find(t => !t.done && t.cues.some(c => c.gate != null))
            || session.timelines.find(t => !t.done)
            || null;
          if (activeTl) {
            let maxCueAt = 0;
            let maxGateAt = -1;
            for (let i = 0; i < activeTl.cues.length; i++) {
              const c = activeTl.cues[i];
              if (c.at > maxCueAt) maxCueAt = c.at;
              if (c.gate != null && c.at > maxGateAt) maxGateAt = c.at;
            }
            const outroAt = maxGateAt >= 0
              ? Math.max(maxCueAt + 40, maxGateAt + 220)
              : (maxCueAt + 160);
            activeTl.cues.push({
              at: outroAt,
              fn: null,
              gate: null,
              gateMeta: null,
              preTelegraphMs: 0,
              isImpact: false,
              fired: false,
              preTelegraphFired: false,
              readyFired: false,
              released: false,
              waiting: false,
              waitMs: 0,
              releasePayload: undefined,
              resolvedMeta: null,
              _origIdx: activeTl.cues.length
            });
          } else {
            scheduleTimeline([{ at: 160, fn: null }]);
          }
        } else if (typeof o.onComplete === 'function') {
          let dur = getDuration(resolvedId);
          if (resolvedId === 'frost_thorn_field') {
            const rawBeatGap = Number(o.beatGapMs);
            if (Number.isFinite(rawBeatGap) && rawBeatGap > 70) {
              const extraBeats = Math.max(0, (Array.isArray(o.targets) ? o.targets.length : 1) - 1);
              dur += extraBeats * (clamp(rawBeatGap, 20, 600) - 70);
            }
          }
          scheduleTimeline([{ at: dur, fn: () => safeCall(o.onComplete, resolvedId, o) }]);
        }
      } finally {
        _currentPlaySession = prevSession;
      }

      if (!session.gated && session.timelines.every(t => t.done)) {
        checkSessionComplete(session);
      }

      const handle = {
        id: playId,
        playId,
        skillId: resolvedId,
        resolvedId,
        gated: session.gated,
        releaseGate: (beatIdx, payload) => releaseGate(playId, beatIdx, payload),
        releaseAll: (payload) => releaseAllGates(playId, payload),
        releaseAllGates: (payload) => releaseAllGates(playId, payload),
        getPendingGates: () => getPendingGates(playId),
        isDone: () => !!session.completed,
        toString: () => resolvedId
      };
      _lastPlayId = playId;
      _lastPlayHandle = handle;

      return session.gated ? handle : resolvedId;
    }

    /* -------------------- 状态推进 update(dtMs) -------------------- */
    function update(dtMs) {
      const dt = clamp(Number.isFinite(dtMs) ? dtMs : 16.67, 0, 80);
      const dtSec = dt * 0.001;
      state.timeMs += dt;
      refreshAllAnchors();

      // 1. 调度时间轴（含原生节拍门控 + 透明直通双路径）
      for (let i = state.timelines.length - 1; i >= 0; i--) {
        const tl = state.timelines[i];
        const session = tl.session;
        const isGated = !!(session && session.gated);

        if (!isGated) {
          tl.age += dt;
          let allFired = true;
          for (let j = 0; j < tl.cues.length; j++) {
            const c = tl.cues[j];
            if (!c.fired) {
              if (tl.age >= c.at) {
                c.fired = true;
                runCueFn(c, session);
              } else {
                allFired = false;
              }
            }
          }
          if (allFired) {
            tl.done = true;
            state.timelines.splice(i, 1);
            if (session) checkSessionComplete(session);
          }
          continue;
        }

        // 门控路径：当前有门挂起未放行时，严格锁住 tl.age = cue.at
        if (tl.waitingCue && !tl.waitingCue.released) {
          tl.age = tl.waitingCue.at;
          tl.waitingCue.waitMs = (tl.waitingCue.waitMs || 0) + dt;
          continue;
        }

        const nextAge = tl.age + dt;

        // 查找最早一道尚未放行且将被触及的门控 cue
        let blockingCue = null;
        let nextPendingGate = null;
        for (let j = 0; j < tl.cues.length; j++) {
          const c = tl.cues[j];
          if (c.fired) continue;
          if (c.gate != null && !c.released) {
            if (!nextPendingGate) nextPendingGate = c;
            if (nextAge >= c.at && !blockingCue) {
              blockingCue = c;
              break;
            }
          }
        }

        const targetAge = blockingCue ? blockingCue.at : nextAge;

        // 到达 cue.at - preTelegraphMs 时触发一次 onPreTelegraph（仅针对下一道待触发门）
        if (nextPendingGate && !nextPendingGate.preTelegraphFired) {
          const preAt = Math.max(0, nextPendingGate.at - nextPendingGate.preTelegraphMs);
          if (targetAge >= preAt) {
            nextPendingGate.preTelegraphFired = true;
            safeCall(session.opts.onPreTelegraph, nextPendingGate.gate, nextPendingGate.resolvedMeta);
          }
        }

        // 先执行所有早于阻塞门（或早于 nextAge）的非阻塞 cue
        let blockedNow = false;
        for (let j = 0; j < tl.cues.length; j++) {
          const c = tl.cues[j];
          if (c.fired) continue;
          if (c === blockingCue) {
            tl.age = c.at;
            if (!c.released) {
              c.waiting = true;
              c.waitMs = 0;
              tl.waitingCue = c;
              if (!c.readyFired) {
                c.readyFired = true;
                safeCall(session.opts.onBeatReady, c.gate, c.resolvedMeta);
              }
              // 若 onBeatReady 内同步调用了 releaseGate，c.fired 已为 true
              if (!c.released && !c.fired) {
                blockedNow = true;
                break;
              }
            } else {
              c.fired = true;
              runCueFn(c, session);
            }
            continue;
          }
          if (c.at <= targetAge) {
            if (c.gate != null && !c.released) {
              tl.age = c.at;
              c.waiting = true;
              c.waitMs = 0;
              tl.waitingCue = c;
              if (!c.preTelegraphFired) {
                c.preTelegraphFired = true;
                safeCall(session.opts.onPreTelegraph, c.gate, c.resolvedMeta);
              }
              if (!c.readyFired) {
                c.readyFired = true;
                safeCall(session.opts.onBeatReady, c.gate, c.resolvedMeta);
              }
              if (!c.released && !c.fired) {
                blockedNow = true;
                break;
              }
            } else {
              c.fired = true;
              runCueFn(c, session);
            }
          }
        }

        if (!blockedNow && !tl.waitingCue) {
          tl.age = targetAge;
        }

        if (tl.cues.every(c => c.fired)) {
          tl.done = true;
          const curIdx = state.timelines.indexOf(tl);
          if (curIdx >= 0) state.timelines.splice(curIdx, 1);
          checkSessionComplete(session);
        }
      }

      // 2. PixelFX 48 并发池推进（支持 holdGate 蓄压与自动敌攻悬停）
      for (let i = state.pfxSlots.length - 1; i >= 0; i--) {
        const sl = state.pfxSlots[i];
        const expired = stepEntityAge(sl, dt, sl.holdTravelMs || sl.dur);
        if (expired) {
          releaseSlotCanvas(sl);
          state.pfxSlots.splice(i, 1);
          continue;
        }
        if (sl.onUpdate) {
          const prevSess = _currentPlaySession;
          _currentPlaySession = sl._session || null;
          try {
            sl.onUpdate(sl, dtSec, sl.age, sl._gatedHold ? evalHoldProgress(sl, sl.holdTravelMs || sl.dur) : clamp(sl.age / sl.dur, 0, 1));
          } finally {
            _currentPlaySession = prevSess;
          }
        }
        const rateMul = (sl._isHolding || sl._autoHeld) ? 0.32 : 1.0;
        let stepRem = dtSec * sl.timeScale * rateMul;
        while (stepRem > 1e-4) {
          const d = stepRem > 0.04 ? 0.04 : stepRem;
          sl.inst.update(d);
          stepRem -= d;
        }
      }

      // 3. 其余矢量图层推进
      const advanceList = (list, extra, travelKey) => {
        // 逆序遍历 + 原地压缩（保持迭代顺序与存活项相对顺序，避免 splice O(n²)）
        let w = list.length;
        for (let i = w - 1; i >= 0; i--) {
          const it = list[i];
          const expired = stepEntityAge(it, dt, travelKey ? it[travelKey] : it.dur);
          if (extra) extra(it, dt, dtSec);
          if (!expired) list[--w] = it;
        }
        if (w > 0) list.splice(0, w);
      };

      advanceList(state.magicCircles, mc => { mc.rot += mc.vrot * dt; });
      advanceList(state.ribbons);
      advanceList(state.waterStreams, null, 'extendMs');
      advanceList(state.iceVeins, null, 'growMs');
      advanceList(state.heroThorns);
      advanceList(state.shields);
      advanceList(state.slashes);
      advanceList(state.skyBeams);
      advanceList(state.afterimages);
      advanceList(state.lightningArcs);
      advanceList(state.starFlares, f => { f.rot += f.vrot * dt; });
      advanceList(state.shockRings);
      advanceList(state.flashes);

      // 3B. 自定义绘制层统一生命周期推进
      const customLayers = ['back', 'main', 'front'];
      for (let l = 0; l < customLayers.length; l++) {
        const list = state.customDrawables[customLayers[l]];
        for (let i = list.length - 1; i >= 0; i--) {
          const it = list[i];
          const expired = stepEntityAge(it, dt, it.holdTravelMs || it.dur);
          if (typeof it.update === 'function') {
            const prevSess = _currentPlaySession;
            _currentPlaySession = it._session || null;
            try {
              const effP = it._gatedHold ? evalHoldProgress(it, it.holdTravelMs || it.dur) : clamp(it.age / it.dur, 0, 1);
              it.update(dt, dtSec, effP);
            } catch (e) {} finally {
              _currentPlaySession = prevSess;
            }
          }
          if (expired) {
            list.splice(i, 1);
          }
        }
      }

      // 4. 粒子物理更新
      const _parts = state.particles;
      let _pw = 0;
      for (let i = 0, _pn = _parts.length; i < _pn; i++) {
        const p = _parts[i];
        p.age += dt;
        p.life -= dt;
        if (p.life <= 0) continue;
        _parts[_pw++] = p;
        p.vy += p.gravity * dtSec;
        const damp = Math.max(0, 1 - p.drag * dtSec);
        p.vx *= damp;
        p.vy *= damp;
        if (p.kind === 'snow' || p.kind === 'leaf' || p.kind === 'petal') {
          p.vx += Math.sin(p.age * 0.006 + p.seed) * 24 * dtSec;
        } else if (p.kind === 'cross') {
          p.vx += Math.sin(p.age * 0.005 + p.seed) * 16 * dtSec;
        }
        p.x += p.vx * dtSec;
        p.y += p.vy * dtSec;
        p.rot += p.vrot * dtSec;
        if (p.y >= p.groundY && p.vy > 0) {
          p.y = p.groundY;
          if (p.bounce > 0 && p.vy > 45) {
            p.vy = -p.vy * p.bounce;
            p.vx *= 0.68;
            p.vrot *= 0.6;
          } else {
            p.vy = 0;
            p.vx *= 0.5;
          }
        }
      }
      _parts.length = _pw;
    }

    /* -------------------- PixelFX 单槽高清亮彩光栅合成（按逻辑帧签名缓存，跳过同帧重绘） -------------------- */
    function renderPfxLayer(layerName) {
      const PFX = getPixelFX();
      if (!PFX) return;
      for (let i = 0; i < state.pfxSlots.length; i++) {
        const sl = state.pfxSlots[i];
        if (sl.layer !== layerName) continue;

        const envIn = sl.fadeIn > 0 ? clamp(sl.age / sl.fadeIn, 0, 1) : 1;
        const envOut = (sl._isHolding || sl._autoHeld)
          ? 1
          : (sl.age > sl.dur - sl.fadeOut ? clamp((sl.dur - sl.age) / Math.max(1, sl.fadeOut), 0, 1) : 1);
        const alpha = envIn * envOut * sl.alpha;
        if (alpha <= 0.01) continue;

        const bufW = sl.bufW;
        const bufH = sl.bufH;
        const oxI = sl.ox | 0;
        const oyI = sl.oy | 0;

        let slotSurf = sl._cacheSurf;
        if (slotSurf && (slotSurf.w !== bufW || slotSurf.h !== bufH)) {
          releaseSlotCanvas(sl);
          slotSurf = null;
        }
        if (!slotSurf) {
          slotSurf = acquireSlotCanvas(bufW, bufH);
          if (!slotSurf) continue;
          sl._cacheSurf = slotSurf;
          sl._lastCacheKey = null;
        }

        const inst = sl.inst;
        const meta = inst && inst.meta;
        const fps = (meta && meta.fps > 0) ? meta.fps : 30;
        const rawT = (inst && Number.isFinite(inst.t)) ? inst.t : 0;
        const frameIdx = Math.floor(rawT * fps + 1e-6);
        const opt = inst && inst.options;
        const optLight = (opt && opt.light != null) ? opt.light : 1;
        const optHue = (sl.hue != null) ? sl.hue : ((opt && opt.hue != null) ? opt.hue : 0);
        const optFlip = (opt && opt.flip) ? 1 : 0;
        const optAng = (opt && opt.angle) || 0;
        const optX = (opt && opt.x) || 0;
        const optY = (opt && opt.y) || 0;
        const palId = getPaletteCacheId(sl.palette != null ? sl.palette : (opt && opt.palette));
        const sparksId = getPaletteCacheId(sl.sparks != null ? sl.sparks : (opt && opt.sparks));
        const cacheKey = `${sl._pfxId}|${sl.fxName}|${frameIdx}|${bufW}x${bufH}|${oxI},${oyI}|${sl.lightGain}|${optLight}|${optHue}|${optFlip}|${optAng}|${optX},${optY}|${palId}|${sparksId}`;

        if (sl._lastCacheKey !== cacheKey) {
          const scratch = getScratchSurface(PFX, bufW, bufH, oxI, oyI);
          if (!scratch) continue;
          PFX.clearFrame(scratch.frame);
          inst.draw(scratch.frame);
          PFX.composite(scratch.frame, scratch.imgData.data, null, sl.lightGain);
          slotSurf.ctx.putImageData(scratch.imgData, 0, 0);
          sl._lastCacheKey = cacheKey;
        }

        ctx.save();
        if (sl._as) {
          fieldD(sl._as, sl.x, sl.y, _od);
          ctx.translate(sl.x + _od.dx, sl.y + _od.dy);
        } else {
          ctx.translate(sl.x, sl.y);
        }

        if (sl.glowColor && sl.glowRadius > 2 && sl.glowAlpha > 0) {
          const gr = sl.glowRadius;
          const glowOuter = withZeroAlpha(sl.glowColor);
          const glowSpr = _getCachedGlowSprite(sl.glowColor, null, glowOuter);
          ctx.globalAlpha = clamp(alpha * sl.glowAlpha, 0, 1);
          if (glowSpr) {
            ctx.drawImage(glowSpr, -gr, -14 - gr, gr * 2, gr * 2);
          } else {
            const g = ctx.createRadialGradient(0, -14, 2, 0, -14, gr);
            g.addColorStop(0, sl.glowColor);
            g.addColorStop(1, glowOuter);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, -14, gr, 0, TAU);
            ctx.fill();
          }
        }

        ctx.rotate(sl.angle);
        ctx.scale(sl.flipX ? -sl.scale : sl.scale, sl.flipY ? -sl.scale : sl.scale);
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.imageSmoothingEnabled = false;

        if (sl.clipRight < 0.999) {
          const visW = Math.max(2, Math.floor(bufW * sl.clipRight));
          ctx.drawImage(slotSurf.canvas, 0, 0, visW, bufH, sl.ox, sl.oy, visW, bufH);
        } else {
          ctx.drawImage(slotSurf.canvas, sl.ox, sl.oy);
        }

        ctx.restore();
      }
    }

    function renderShockRings(layerName) {
      const rings = state.shockRings;
      const n = rings.length;
      if (n === 0) return;
      let saved = false;
      let prevAlpha = 1;
      let prevStroke = null;
      let prevLineW = 1;
      let prevComp = null;

      for (let i = 0; i < n; i++) {
        const r = rings[i];
        if (r.layer !== layerName) continue;
        const p = clamp(r.age / r.dur, 0, 1);
        const rad = lerp(r.r0, r.r1, easeOutCubic(p));
        const alpha = 1 - easeInQuad(p);
        if (alpha <= 0.02) continue;

        if (!saved) {
          saved = true;
          prevAlpha = ctx.globalAlpha;
          prevStroke = ctx.strokeStyle;
          prevLineW = ctx.lineWidth;
          prevComp = ctx.globalCompositeOperation;
        }
        const shifted = entityD(r, _od);
        const rx = shifted ? r.x + _od.dx : r.x;
        const ry = shifted ? r.y + _od.dy : r.y;
        ctx.globalAlpha = clamp(alpha, 0, 1);

        ctx.strokeStyle = r.color;
        ctx.lineWidth = Math.max(1.2, r.lineW * (1 - p * 0.65));
        ctx.beginPath();
        ctx.ellipse(rx, ry, rad, rad * r.sy, 0, 0, TAU);
        ctx.stroke();

        ctx.strokeStyle = r.coreColor;
        ctx.lineWidth = Math.max(0.9, r.lineW * 0.42 * (1 - p * 0.6));
        ctx.beginPath();
        ctx.ellipse(rx, ry, rad * 0.96, rad * r.sy * 0.96, 0, 0, TAU);
        ctx.stroke();
      }

      if (saved) {
        ctx.globalAlpha = prevAlpha;
        ctx.strokeStyle = prevStroke;
        ctx.lineWidth = prevLineW;
        if (ctx.globalCompositeOperation !== prevComp) ctx.globalCompositeOperation = prevComp;
      }
    }

    function renderCustomLayer(layerName) {
      const list = state.customDrawables[layerName];
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        const p = clamp(it.age / it.dur, 0, 1);
        ctx.save();
        const tctx = it._as ? getTrackedCtx() : null;
        if (tctx) {
          // 先套用上一帧估出的位移，再用追踪 ctx 记下本帧实际落笔位置，更新下一帧的锚定权重
          if (entityD(it, _od)) ctx.translate(_od.dx, _od.dy);
          _trk.tx = 0; _trk.ty = 0; _trk.sx = 1; _trk.sy = 1;
          _trk.sumX = 0; _trk.sumY = 0; _trk.n = 0; _trk.full = false;
          _trk.stack.length = 0;
          try {
            it.draw(tctx, p, it);
          } catch (e) {}
          if (_trk.n > 0) {
            fieldWeights(it._as, _trk.sumX / _trk.n, _trk.sumY / _trk.n);
            it._aT = _fw.T;
            it._aW = _fw.w;
          }
          it._aSkip = _trk.full && _trk.n === 0;
        } else {
          try {
            it.draw(ctx, p, it);
          } catch (e) {}
        }
        ctx.restore();
      }
    }

    // 按实体登记的锚点位移绘制（translate 包裹；无会话 / 位移为 0 时直通，与旧版逐字节一致）
    function drawShifted(drawFn, item) {
      if (item._as && entityD(item, _od)) {
        ctx.save();
        ctx.translate(_od.dx, _od.dy);
        drawFn(ctx, item);
        ctx.restore();
      } else {
        drawFn(ctx, item);
      }
    }

    /* -------------------- 分层高清渲染 render(preserveExisting) -------------------- */
    function render(preserveExisting) {
      if (!ctx) return;
      refreshAllAnchors();
      const cw = canvas.width || LOGICAL_W;
      const ch = canvas.height || LOGICAL_H;

      if (autoClear && !preserveExisting) {
        ctx.clearRect(0, 0, cw, ch);
      }

      ctx.save();
      if (cw !== LOGICAL_W || ch !== LOGICAL_H) {
        ctx.scale(cw / LOGICAL_W, ch / LOGICAL_H);
      }

      // Layer 0 (back): 地面法阵、地面脉络、后景震荡环、后景 PixelFX、后景自定义图层
      for (let i = 0; i < state.magicCircles.length; i++) {
        if (state.magicCircles[i].layer === 'back') drawShifted(drawMagicCircle, state.magicCircles[i]);
      }
      for (let i = 0; i < state.iceVeins.length; i++) {
        const vn = state.iceVeins[i];
        if (vn._as) {
          shiftPts(vn, vn.pts, vn.spurs, null);
          drawIceVein(ctx, vn);
          unshiftPts(vn, vn.pts, vn.spurs, null);
        } else {
          drawIceVein(ctx, vn);
        }
      }
      renderShockRings('back');
      renderPfxLayer('back');
      renderCustomLayer('back');

      // Layer 1 (main): 英雄棘簇、主体 PixelFX、护盾、流光丝带、晶透残像、水柱、主体自定义图层
      for (let i = 0; i < state.heroThorns.length; i++) {
        drawShifted(drawHeroThorns, state.heroThorns[i]);
      }
      renderPfxLayer('main');
      for (let i = 0; i < state.shields.length; i++) {
        drawShifted(drawPrismShield, state.shields[i]);
      }
      for (let i = 0; i < state.ribbons.length; i++) {
        const rbn = state.ribbons[i];
        if (rbn._as) {
          shiftPts(rbn, rbn.pts, null, null);
          drawLuminousRibbon(ctx, rbn);
          unshiftPts(rbn, rbn.pts, null, null);
        } else {
          drawLuminousRibbon(ctx, rbn);
        }
      }
      for (let i = 0; i < state.afterimages.length; i++) {
        drawShifted(drawWindAfterimage, state.afterimages[i]);
      }
      for (let i = 0; i < state.waterStreams.length; i++) {
        const wsm = state.waterStreams[i];
        if (wsm._as) {
          const sx0 = wsm.x0, sy0 = wsm.y0, sx1 = wsm.x1, sy1 = wsm.y1;
          fieldD(wsm._as, sx0, sy0, _od);
          wsm.x0 = sx0 + _od.dx; wsm.y0 = sy0 + _od.dy;
          fieldD(wsm._as, sx1, sy1, _od);
          wsm.x1 = sx1 + _od.dx; wsm.y1 = sy1 + _od.dy;
          drawWaterStreamOverlay(ctx, wsm);
          wsm.x0 = sx0; wsm.y0 = sy0; wsm.x1 = sx1; wsm.y1 = sy1;
        } else {
          drawWaterStreamOverlay(ctx, wsm);
        }
      }
      renderCustomLayer('main');

      // Layer 2 (front): 天穹法阵、高空光雨、月牙刀光、前景 PixelFX、前景震荡环、电弧、前景自定义图层
      for (let i = 0; i < state.magicCircles.length; i++) {
        if (state.magicCircles[i].layer !== 'back') drawShifted(drawMagicCircle, state.magicCircles[i]);
      }
      for (let i = 0; i < state.skyBeams.length; i++) {
        const sbm = state.skyBeams[i];
        if (sbm._as) {
          const bx0 = sbm.x0, by0 = sbm.y0, bx1 = sbm.x1, by1 = sbm.y1;
          fieldD(sbm._as, bx0, by0, _od);
          sbm.x0 = bx0 + _od.dx; sbm.y0 = by0 + _od.dy;
          fieldD(sbm._as, bx1, by1, _od);
          sbm.x1 = bx1 + _od.dx; sbm.y1 = by1 + _od.dy;
          drawSkyIcicleBeam(ctx, sbm);
          sbm.x0 = bx0; sbm.y0 = by0; sbm.x1 = bx1; sbm.y1 = by1;
        } else {
          drawSkyIcicleBeam(ctx, sbm);
        }
      }
      for (let i = 0; i < state.slashes.length; i++) {
        drawShifted(drawCrescentSlash, state.slashes[i]);
      }
      renderPfxLayer('front');
      renderShockRings('front');
      for (let i = 0; i < state.lightningArcs.length; i++) {
        const lna = state.lightningArcs[i];
        if (lna._as) {
          shiftPts(lna, lna.pts, null, lna.branches);
          drawLightningArc(ctx, lna);
          unshiftPts(lna, lna.pts, null, lna.branches);
        } else {
          drawLightningArc(ctx, lna);
        }
      }
      renderCustomLayer('front');

      // Layer 3 (overlay): 晶莹粒子 + 命中柔光闪 + 锐利星芒
      if (state.particles.length > 0) {
        const prevAlpha = ctx.globalAlpha;
        const prevFill = ctx.fillStyle;
        const prevComp = ctx.globalCompositeOperation;
        for (let i = 0, pn = state.particles.length; i < pn; i++) {
          const prt = state.particles[i];
          if (prt._as && entityD(prt, _od)) {
            const px0 = prt.x, py0 = prt.y;
            prt.x = px0 + _od.dx;
            prt.y = py0 + _od.dy;
            drawParticle(ctx, prt, true);
            prt.x = px0;
            prt.y = py0;
          } else {
            drawParticle(ctx, prt, true);
          }
        }
        ctx.globalAlpha = prevAlpha;
        ctx.fillStyle = prevFill;
        if (ctx.globalCompositeOperation !== prevComp) ctx.globalCompositeOperation = prevComp;
      }
      if (state.flashes.length > 0) {
        const prevAlpha = ctx.globalAlpha;
        const prevFill = ctx.fillStyle;
        const prevComp = ctx.globalCompositeOperation;
        for (let i = 0, fn = state.flashes.length; i < fn; i++) {
          const fl = state.flashes[i];
          const p = clamp(fl.age / fl.dur, 0, 1);
          const a = (1 - p) * (1 - p) * fl.alpha;
          if (a <= 0.01) continue;
          const rad = fl.r * (0.5 + 0.7 * easeOutCubic(p));
          if (rad <= 0.5) continue;
          const fsh = entityD(fl, _od);
          const fx = fsh ? fl.x + _od.dx : fl.x;
          const fy = fsh ? fl.y + _od.dy : fl.y;
          const flOuter = withZeroAlpha(fl.color);
          const flSpr = _getCachedGlowSprite('#FFFFFF', fl.color, flOuter, 0.35);
          ctx.globalAlpha = clamp(a, 0, 1);
          if (flSpr) {
            ctx.drawImage(flSpr, fx - rad, fy - rad, rad * 2, rad * 2);
          } else {
            const g = ctx.createRadialGradient(fx, fy, Math.min(1, rad * 0.5), fx, fy, rad);
            g.addColorStop(0, '#FFFFFF');
            g.addColorStop(0.35, fl.color);
            g.addColorStop(1, flOuter);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(fx, fy, rad, 0, TAU);
            ctx.fill();
          }
        }
        ctx.globalAlpha = prevAlpha;
        ctx.fillStyle = prevFill;
        if (ctx.globalCompositeOperation !== prevComp) ctx.globalCompositeOperation = prevComp;
      }
      for (let i = 0; i < state.starFlares.length; i++) {
        const f = state.starFlares[i];
        const p = clamp(f.age / f.dur, 0, 1);
        const rad = p < 0.25
          ? lerp(f.r0, f.r1, easeOutBack(p / 0.25))
          : lerp(f.r1, f.r0 * 0.4, easeInQuad((p - 0.25) / 0.75));
        const a = (p < 0.7 ? 1 : clamp((1 - p) / 0.3, 0, 1)) * f.alpha;
        if (entityD(f, _od)) drawStarFlare(ctx, f.x + _od.dx, f.y + _od.dy, rad, f.inner, f.points, f.rot, f.outerColor, f.coreColor, a);
        else drawStarFlare(ctx, f.x, f.y, rad, f.inner, f.points, f.rot, f.outerColor, f.coreColor, a);
      }

      ctx.restore();
    }

    function clear() {
      _anchorSessions.length = 0;
      state.playSessions.clear();
      state.timelines.length = 0;
      for (let i = 0; i < state.pfxSlots.length; i++) {
        releaseSlotCanvas(state.pfxSlots[i]);
      }
      state.pfxSlots.length = 0;
      state.magicCircles.length = 0;
      state.ribbons.length = 0;
      state.waterStreams.length = 0;
      state.iceVeins.length = 0;
      state.heroThorns.length = 0;
      state.shields.length = 0;
      state.slashes.length = 0;
      state.skyBeams.length = 0;
      state.afterimages.length = 0;
      state.lightningArcs.length = 0;
      state.starFlares.length = 0;
      state.shockRings.length = 0;
      state.particles.length = 0;
      state.flashes.length = 0;
      state.customDrawables.back.length = 0;
      state.customDrawables.main.length = 0;
      state.customDrawables.front.length = 0;
      if (ctx) {
        const cw = canvas.width || LOGICAL_W;
        const ch = canvas.height || LOGICAL_H;
        ctx.clearRect(0, 0, cw, ch);
      }
    }

    function isActive() {
      return !!(
        state.timelines.length ||
        state.pfxSlots.length ||
        state.magicCircles.length ||
        state.ribbons.length ||
        state.waterStreams.length ||
        state.iceVeins.length ||
        state.heroThorns.length ||
        state.shields.length ||
        state.slashes.length ||
        state.skyBeams.length ||
        state.afterimages.length ||
        state.lightningArcs.length ||
        state.starFlares.length ||
        state.shockRings.length ||
        state.particles.length ||
        state.flashes.length ||
        state.customDrawables.back.length ||
        state.customDrawables.main.length ||
        state.customDrawables.front.length
      );
    }

    function getStats() {
      const customCount =
        state.customDrawables.back.length +
        state.customDrawables.main.length +
        state.customDrawables.front.length;
      return {
        pfxActive: state.pfxSlots.length,
        particles: state.particles.length,
        customDrawables: customCount,
        totalLayers: state.pfxSlots.length + state.magicCircles.length + state.heroThorns.length +
          state.slashes.length + state.skyBeams.length + state.ribbons.length +
          state.afterimages.length + customCount,
        glowCache: getGlowCacheStats()
      };
    }

    function getKit() {
      return kit;
    }

    return {
      play,
      releaseGate,
      releaseAllGates,
      getLastPlayHandle,
      get lastPlayId() {
        return _lastPlayId;
      },
      update,
      render,
      clear,
      isActive,
      getDuration,
      getPeakTime,
      hasSkill,
      listSkills,
      resolveSkillId,
      getStats,
      getKit
    };
  }

  /* -------------------- 统一对外暴露接口 window.VfxEditionAFull -------------------- */
  const api = {
    meta: {
      id: 'edition_a_full',
      name: '方案 A · 全套战斗特效插件化核心底座',
      subtitle: '48 槽 PixelFX 复用 + 27/27 零裁边包围盒 + 24 套宝石明亮色板 + 插件化 Pack 注册',
      styleTag: '炫彩明亮像素 · 插件化核心底座',
      version: '2.0.0',
      logicalWidth: LOGICAL_W,
      logicalHeight: LOGICAL_H
    },
    LOGICAL_W,
    LOGICAL_H,
    MAX_PFX_SLOTS,
    MAX_PARTICLES,
    GLOW_SPRITE_SIZE,
    MAX_GLOW_SPRITE_CACHE,
    PALETTES,
    PFX_BOUNDS,
    SKILLS,
    SKILL_MAP,
    SKILL_ALIASES,
    PACKS,
    registerPack,
    registerAliases,
    resolveSkillId,
    hasSkill,
    listSkills,
    getDuration,
    getPeakTime,
    getGlowCacheStats,
    create
  };

  global.VfxEditionAFull = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
