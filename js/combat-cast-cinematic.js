/* =========================================================================
   《转生千金》· 技能释放过渡总控  window.CombatCastCinematic
   文件：js/combat-cast-cinematic.js  （样式：css/combat-cast-cinematic.css）

   流程：镜头推向施法者 → 环境压暗（聚光洞保亮施法者）→ 艺术字技能名 + 像素 UI → 出招 → 环境恢复
   接口：
     play(opts) → Promise<void>   在“出招时刻”（preMs 结束）resolve，随后后台恢复环境
     cancel()                     立即清理 DOM / 计时器 / 3D 状态（并 resolve 未决 Promise）
     isEnabled() / setEnabled(b)  偏好键 combat_cast_cinematic（默认开，'0' 为关）
     resolveTier(ctx)             分级工具（引擎统一调用，勿自行分级）
   依赖（惰性取用，缺失优雅降级）：
     CombatStage3D.{isActive,projectActorPoints,getActorScreenBox,castCinematic,castCinematicRelease,isCastCinematicActive}
     CrystalSFX.play('cast_in' | 'cast_ult_in' | 'cast_out', ...)
   数值 / 判定窗口一律不改；本模块不参与任何伤害或判定逻辑。
   ========================================================================= */
(function (global) {
  'use strict';

  var PREF_KEY = 'combat_cast_cinematic';
  var REPEAT_WINDOW_MS = 4000;
  var ROOT_CLASS = 'cb-cast-cine';
  var FX_CLASS = 'cb-cast-cine-fx'; // 压暗/聚光层：独立挂载点，z7（3D 画布之上、VFX 画布之下）

  // 规格第 1 节：分级表
  var TIERS = {
    mob:      { strength: 0.0,  dim: 0.22, preMs: 200, restoreMs: 120, inFrac: 0.0 },
    normal:   { strength: 0.55, dim: 0.45, preMs: 440, restoreMs: 190, inFrac: 0.62 },
    ultimate: { strength: 1.0,  dim: 0.62, preMs: 780, restoreMs: 280, inFrac: 0.70 }
  };
  var TIER_ORDER = ['mob', 'normal', 'ultimate'];

  var ELEM_GLYPH = {
    ice: '冰', water: '水', frost: '霜', shield: '盾', sword: '剑',
    earth: '岩', fire: '炎', wind: '风', wind_god: '神', dark: '影'
  };

  var DOT_COUNT = 8;
  var MIN_TIME_SCALE = 0.05; // 保底最小推进倍率，防 FrameScheduler.getTimeScale() === 0 死锁
  var MAX_RAF_DT_MS = 50;

  var state = {
    seq: 0,
    active: false,
    token: 0,
    resolve: null,
    timers: [],
    raf: 0,
    clock: null,
    used3d: false,
    root: null,
    fx: null,
    nodes: null,
    actorKey: null,
    lastX: NaN,
    lastY: NaN,
    lastR: NaN,
    timing: null,
    recent: {}, // actorKey|skill → timestamp，用于连发降级
    forceVisible: false
  };

  /* ------------------------------ 环境工具 ------------------------------ */

  function nowMs() {
    try {
      if (global.performance && typeof global.performance.now === 'function') return global.performance.now();
    } catch (e) {}
    return Date.now();
  }

  function isJsdom() {
    try {
      var ua = (global.navigator && global.navigator.userAgent) || '';
      return /jsdom/i.test(ua);
    } catch (e) {
      return false;
    }
  }

  function prefersReducedMotion() {
    try {
      return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) {
      return false;
    }
  }

  function stage3d() {
    return global.CombatStage3D || null;
  }

  function stage3dActive() {
    var s = stage3d();
    if (!s) return false;
    try {
      if (typeof s.isActive === 'function') return !!s.isActive();
    } catch (e) {
      return false;
    }
    return typeof s.projectActorPoints === 'function';
  }

  function safeCall(obj, name, a, b) {
    try {
      if (obj && typeof obj[name] === 'function') return obj[name](a, b);
    } catch (e) {}
    return undefined;
  }

  function playSfx(name, opts) {
    try {
      var sfx = global.CrystalSFX;
      if (sfx && typeof sfx.play === 'function') sfx.play(name, opts);
    } catch (e) {}
  }

  function getField() {
    try {
      if (!global.document) return null;
      return global.document.querySelector('#battle-screen .cb-arena-field');
    } catch (e) {
      return null;
    }
  }

  /* ------------------------------ 偏好键 ------------------------------ */

  function isEnabled() {
    try {
      if (global.localStorage) return global.localStorage.getItem(PREF_KEY) !== '0';
    } catch (e) {}
    return true;
  }

  function setEnabled(on) {
    try {
      if (global.localStorage) global.localStorage.setItem(PREF_KEY, on ? '1' : '0');
    } catch (e) {}
    if (!on) cancel();
    return !!on;
  }

  /* ------------------------------ 分级 ------------------------------ */

  function normTier(t) {
    return t === 'mob' || t === 'normal' || t === 'ultimate' ? t : 'normal';
  }

  function skillInfo(skill) {
    var id = '';
    var tier = 0;
    var beats = null;
    if (typeof skill === 'string') {
      id = skill;
    } else if (skill && typeof skill === 'object') {
      id = String(skill.id || skill.skillId || '');
      tier = Number(skill.tier) || 0;
      if (typeof skill.beats === 'number') beats = skill.beats;
    }
    if (!tier) {
      var m = /_(\d)_/.exec(id);
      if (m) tier = Number(m[1]) || 0;
    }
    return { id: id, tier: tier, beats: beats };
  }

  function isBossEnemy(enemy) {
    if (!enemy) return false;
    if (enemy.boss === true || enemy.isBoss === true) return true;
    var id = String(enemy.id || enemy.key || '');
    return /boss|commander|eastwing|windgod|wind_god/i.test(id);
  }

  function intentIsHeavy(intent) {
    if (!intent) return false;
    if (typeof intent === 'string') return intent === 'HEAVY_WINDUP';
    var v = intent.id || intent.kind || intent.type || intent.key || intent.stance || intent.pattern;
    return v === 'HEAVY_WINDUP' || intent.heavy === true;
  }

  /**
   * ctx = { side, skill?, ampTier?, enemy?, intent?, isPhase2First? }
   * 规则（与规格 1 对齐）：
   *   player / ally 技能：
   *     0 拍瞬发（sword_1_basic / move_afterimage / skill.beats===0）并且非 ally → mob
   *     skill.tier>=3 或 ampTier>=3（星霜极限）→ ultimate（仅 player）
   *     其余 → normal；ally 一律 normal
   *   enemy：
   *     首领 且（HEAVY_WINDUP 或 二阶段首招）→ ultimate；非首领的二阶段首招同样 ultimate
   *     noBlockPrompt===true，或 rank<=2 且非首领 → mob
   *     其余（精英/首领常规招）→ normal
   */
  function resolveTier(ctx) {
    ctx = ctx || {};
    var side = ctx.side === 'enemy' ? 'enemy' : ctx.side === 'ally' ? 'ally' : 'player';
    if (side === 'enemy') {
      var en = ctx.enemy || null;
      var boss = isBossEnemy(en);
      if (ctx.isPhase2First === true) return 'ultimate';
      if (boss && intentIsHeavy(ctx.intent)) return 'ultimate';
      if (en) {
        if (en.noBlockPrompt === true) return 'mob';
        var rank = Number(en.rank);
        if (!boss && isFinite(rank) && rank <= 2) return 'mob';
      }
      return 'normal';
    }
    // 主角：普通攻击（sword_1_basic）套杂兵档，其余所有技能一律为技能档；盟友同为技能档；大招档只用于敌方
    if (side === 'ally') return 'normal';
    var info = skillInfo(ctx.skill);
    if (info.id === 'sword_1_basic' || String(ctx.skillId || '') === 'sword_1_basic') return 'mob';
    return 'normal';
  }

  function degradeTier(tier) {
    var i = TIER_ORDER.indexOf(tier);
    return TIER_ORDER[Math.max(0, i - 1)];
  }

  /* ------------------------------ DOM ------------------------------ */

  function mkEl(tag, cls, parent) {
    var el = global.document.createElement(tag);
    if (cls) el.className = cls;
    if (parent) parent.appendChild(el);
    return el;
  }

  function ensureRoot(field) {
    if (state.root && state.root.parentNode === field && state.root.isConnected !== false) return state.root;
    removeRoot();
    var stale = field.querySelectorAll ? field.querySelectorAll(':scope > .' + ROOT_CLASS) : [];
    for (var si = 0; si < stale.length; si++) {
      if (stale[si].parentNode) stale[si].parentNode.removeChild(stale[si]);
    }
    // 朴素像素画字：仅一个挂在施法者头顶的技能名，无压暗、无横条、无黑边
    var root = mkEl('div', ROOT_CLASS);
    root.setAttribute('aria-hidden', 'true');
    var n = {};
    n.tag = mkEl('div', 'cc-px-tag', root);
    n.title = mkEl('span', 'cc-px-text', n.tag); // 仅存文本（供调试/读屏），画面由 canvas 呈现
    n.canvasSlot = mkEl('div', 'cc-px-canvas', n.tag);
    field.appendChild(root);
    state.root = root;
    state.fx = null;
    state.nodes = n;
    return root;
  }

  /* ------------------------------ 像素画字 ------------------------------ */

  // 原始栅格字号 / 整数放大倍数：杂兵最小，一般次之，大招保持大号
  var PX_SPEC = {
    mob:      { px: 12, scale: 2 },
    normal:   { px: 14, scale: 3 },
    ultimate: { px: 20, scale: 4 }
  };
  // 色阶（亮→中→暗，自上而下三段）+ 1px 外描边 + 1px 投影
  var PX_PAL = {
    player: { ramp: ['#ffffff', '#d8f1ff', '#8fc6ff'], line: '#0b1838', shadow: '#050b1c' },
    enemy:  { ramp: ['#ffffff', '#ffd9e3', '#ff8aa6'], line: '#2a0716', shadow: '#12030a' },
    gold:   { ramp: ['#fffbe8', '#f6dc8e', '#d29a3c'], line: '#2b1a05', shadow: '#120a02' }
  };
  var pxCache = {};
  var pxCacheKeys = [];

  function hexRgb(hx) {
    return [parseInt(hx.slice(1, 3), 16), parseInt(hx.slice(3, 5), 16), parseInt(hx.slice(5, 7), 16)];
  }

  /* 小尺寸栅格化 → 阈值去抗锯齿得到硬边像素 → 逐像素描边/色阶/投影 → 由 CSS 整数倍无平滑放大 */
  function renderPixelText(text, px, palKey) {
    var ck = palKey + '|' + px + '|' + text;
    if (pxCache[ck]) return pxCache[ck];
    var doc = global.document;
    var pal = PX_PAL[palKey] || PX_PAL.player;
    var pad = 3;
    var c = doc.createElement('canvas');
    var x = c.getContext('2d');
    if (!x) return null;
    var font = '900 ' + px + 'px "Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei","Hiragino Sans GB",sans-serif';
    x.font = font;
    var w = Math.max(8, Math.ceil(x.measureText(text).width) + pad * 2);
    var h = Math.ceil(px * 1.25) + pad * 2;
    c.width = w;
    c.height = h;
    x.font = font;
    x.textBaseline = 'middle';
    x.fillStyle = '#000';
    x.fillText(text, pad, h / 2 + 1);
    var src = x.getImageData(0, 0, w, h).data;
    var m = new Uint8Array(w * h);
    var top = h;
    var bot = 0;
    for (var i = 0; i < w * h; i++) {
      if (src[i * 4 + 3] > 120) {
        m[i] = 1;
        var yy = (i / w) | 0;
        if (yy < top) top = yy;
        if (yy > bot) bot = yy;
      }
    }
    var ow = w + 1;
    var oh = h + 1;
    var o = doc.createElement('canvas');
    o.width = ow;
    o.height = oh;
    var ox = o.getContext('2d');
    var img = ox.createImageData(ow, oh);
    var d = img.data;
    var ramp = pal.ramp.map(hexRgb);
    var line = hexRgb(pal.line);
    var sh = hexRgb(pal.shadow);
    var span = Math.max(1, bot - top + 1);
    function on(px_, py) { return px_ >= 0 && py >= 0 && px_ < w && py < h && m[py * w + px_] === 1; }
    function put(px_, py, rgb) {
      if (px_ < 0 || py < 0 || px_ >= ow || py >= oh) return;
      var k = (py * ow + px_) * 4;
      d[k] = rgb[0]; d[k + 1] = rgb[1]; d[k + 2] = rgb[2]; d[k + 3] = 255;
    }
    var y, xx, dx, dy;
    // 投影：轮廓整体右下偏移 1px
    for (y = 0; y < h; y++) for (xx = 0; xx < w; xx++) {
      if (!on(xx, y)) continue;
      for (dy = 0; dy <= 2; dy++) for (dx = 0; dx <= 2; dx++) if (!on(xx + dx - 1, y + dy - 1)) put(xx + dx, y + dy, sh);
    }
    // 外描边（8 邻域）
    for (y = 0; y < h; y++) for (xx = 0; xx < w; xx++) {
      if (!on(xx, y)) continue;
      for (dy = -1; dy <= 1; dy++) for (dx = -1; dx <= 1; dx++) if (!on(xx + dx, y + dy)) put(xx + dx, y + dy, line);
    }
    // 本体三段色阶 + 顶边高光
    for (y = 0; y < h; y++) for (xx = 0; xx < w; xx++) {
      if (!on(xx, y)) continue;
      var t = (y - top) / span;
      var col = ramp[t < 0.34 ? 0 : t < 0.7 ? 1 : 2];
      if (!on(xx, y - 1)) col = ramp[0];
      put(xx, y, col);
    }
    ox.putImageData(img, 0, 0);
    pxCache[ck] = o;
    pxCacheKeys.push(ck);
    if (pxCacheKeys.length > 64) delete pxCache[pxCacheKeys.shift()];
    return o;
  }

  function hideRoot() {
    var r = state.root;
    if (!r) return;
    r.classList.remove('is-in');
    r.classList.remove('is-out');
    r.removeAttribute('data-active');
    var f = state.fx;
    if (f) {
      f.classList.remove('is-in');
      f.classList.remove('is-out');
      f.removeAttribute('data-active');
    }
  }

  function removeRoot() {
    var r = state.root;
    if (r && r.parentNode) r.parentNode.removeChild(r);
    var f = state.fx;
    if (f && f.parentNode) f.parentNode.removeChild(f);
    state.root = null;
    state.fx = null;
    state.nodes = null;
  }

  function clampNum(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  /* ------------------------------ 投影与追踪 ------------------------------ */

  function fieldSize(field, rec) {
    var w = (rec && rec.fieldW) || (field && field.clientWidth) || 1280;
    var h = (rec && rec.fieldH) || (field && field.clientHeight) || 520;
    return { w: Math.max(64, w), h: Math.max(64, h) };
  }

  function project(actorKey) {
    var s = stage3d();
    if (!s) return null;
    var rec = safeCall(s, 'projectActorPoints', actorKey);
    if (rec && isFinite(rec.centerX) && isFinite(rec.centerY) && rec.onScreen !== false) return rec;
    var box = safeCall(s, 'getActorScreenBox', actorKey);
    if (box && typeof box === 'object') {
      var cx = isFinite(box.centerX) ? box.centerX : isFinite(box.x) ? box.x : NaN;
      var cy = isFinite(box.centerY) ? box.centerY : isFinite(box.y) ? box.y : NaN;
      if (isFinite(cx) && isFinite(cy)) {
        var h = box.screenH || box.height || 140;
        return { centerX: cx, centerY: cy, screenH: h, headX: cx, headY: cy - h * 0.5, fieldW: box.fieldW, fieldH: box.fieldH };
      }
    }
    return null;
  }

  /* 技能名放在施法者头顶：取投影的 top（头顶）向上留 10px，按画字尺寸夹在场地内 */
  function placeTag(rec, field) {
    var root = state.root;
    if (!root) return;
    var sz = fieldSize(field, rec);
    var hx = rec ? (isFinite(rec.headX) ? rec.headX : rec.centerX) : sz.w * 0.5;
    var topY = rec ? (isFinite(rec.top) ? rec.top : isFinite(rec.headY) ? rec.headY : rec.centerY - (rec.screenH || 140) * 0.5) : sz.h * 0.3;
    var tw = state.tagW || 120;
    var th = state.tagH || 40;
    var bx = clampNum(hx, tw * 0.5 + 6, Math.max(tw * 0.5 + 6, sz.w - tw * 0.5 - 6));
    var by = clampNum(topY - 10, th + 6, sz.h - 6); // by = 画字底边
    if (Math.abs(bx - state.lastX) < 0.5 && Math.abs(by - state.lastY) < 0.5) return;
    state.lastX = bx;
    state.lastY = by;
    root.style.setProperty('--cc-bx', bx.toFixed(1) + 'px');
    root.style.setProperty('--cc-by', by.toFixed(1) + 'px');
  }

  function getEffectiveTimeScale() {
    var fs = global && global.FrameScheduler;
    var raw = (fs && typeof fs.getTimeScale === 'function') ? fs.getTimeScale() : 1;
    if (raw == null) return 1;
    var num = Number(raw);
    if (!isFinite(num)) return 1;
    return clampNum(num, MIN_TIME_SCALE, 4);
  }

  function startTracking(field, tier, token, live3d, onPreDone, onRestoreDone) {
    if (typeof global.requestAnimationFrame !== 'function') return false;
    var lastTs = NaN;
    var tick = function (ts) {
      state.raf = 0;
      if (state.token !== token) return;
      var now = (typeof ts === 'number' && isFinite(ts)) ? ts : nowMs();
      var rawDt;
      if (!isFinite(lastTs)) {
        rawDt = 16;
        lastTs = now;
      } else {
        rawDt = now - lastTs;
        lastTs = now;
        if (!isFinite(rawDt) || rawDt < 0) rawDt = 16;
        else if (rawDt > MAX_RAF_DT_MS) rawDt = MAX_RAF_DT_MS;
      }
      var timeScale = getEffectiveTimeScale();
      var dt = Math.max(0.5, rawDt * timeScale); // 保底最小推进防 0 死锁

      if (live3d && state.root) {
        var rec = project(state.actorKey);
        if (rec) placeTag(rec, field);
      }

      var clk = state.clock;
      if (clk && clk.token === token) {
        clk.elapsedMs += dt;
        clk.totalScaledMs += dt;
        if (state.timing) {
          state.timing.scaledElapsedMs = Math.round(clk.totalScaledMs);
          state.timing.lastTimeScale = timeScale;
        }
        if (clk.phase === 'pre' && clk.elapsedMs >= clk.preMs) {
          clk.phase = 'restore';
          clk.elapsedMs = 0;
          if (typeof onPreDone === 'function') onPreDone();
        } else if (clk.phase === 'restore' && clk.elapsedMs >= clk.restoreEndMs) {
          clk.phase = 'done';
          if (typeof onRestoreDone === 'function') onRestoreDone();
          return;
        }
      }

      if (state.active && state.token === token) {
        state.raf = global.requestAnimationFrame(tick);
      }
    };
    state.raf = global.requestAnimationFrame(tick);
    return true;
  }

  /* ------------------------------ 生命周期 ------------------------------ */

  function clearTimers() {
    for (var i = 0; i < state.timers.length; i++) {
      try { global.clearTimeout(state.timers[i]); } catch (e) {}
    }
    state.timers.length = 0;
    if (state.raf && typeof global.cancelAnimationFrame === 'function') {
      try { global.cancelAnimationFrame(state.raf); } catch (e) {}
    }
    state.raf = 0;
    state.clock = null;
  }

  function release3d(ms) {
    var s = stage3d();
    if (!s) return;
    var live = false;
    try {
      live = state.used3d || (typeof s.isCastCinematicActive === 'function' && !!s.isCastCinematicActive());
    } catch (e) {}
    if (live) safeCall(s, 'castCinematicRelease', ms);
    state.used3d = false;
  }

  function settlePromise() {
    var r = state.resolve;
    state.resolve = null;
    if (r) {
      try { r(); } catch (e) {}
    }
  }

  function cancel() {
    if (state.timing) {
      var tn = nowMs();
      if (state.timing.resolvedAt == null) state.timing.resolvedAt = tn;
      if (state.timing.restoreEndAt == null) state.timing.restoreEndAt = tn;
    }
    state.token++;
    clearTimers();
    release3d(0);
    state.active = false;
    hideRoot();
    settlePromise();
    return undefined;
  }

  function later(fn, ms, token) {
    var id = global.setTimeout(function () {
      if (state.token !== token) return;
      fn();
    }, Math.max(0, ms));
    state.timers.push(id);
    return id;
  }

  /* ------------------------------ 主入口 ------------------------------ */

  function canRunVisuals() {
    if (!global.document || !global.document.body) return false;
    if (isJsdom() && !state.forceVisible) return false;
    try {
      if (global.document.hidden) return false;
    } catch (e) {}
    return true;
  }

  function play(opts) {
    opts = opts || {};
    // 后来者取代前者
    if (state.active || state.resolve) cancel();
    if (!isEnabled() || !canRunVisuals()) return Promise.resolve();
    var field = getField();
    if (!field) return Promise.resolve();

    var tier = normTier(opts.tier);
    var side = opts.side === 'enemy' ? 'enemy' : opts.side === 'ally' ? 'ally' : 'player';
    var actorKey = String(opts.actorKey || (side === 'player' ? 'player' : side === 'enemy' ? 'enemy:0' : 'ally:0'));
    var skillName = String(opts.skillName || '').trim();
    if (!skillName) return Promise.resolve();

    var t0 = nowMs();

    // 连发降级：同一施法者 4 秒内再次施放同一技能降一级
    var repKey = actorKey + '|' + String(opts.skillId || skillName);
    var prev = state.recent[repKey];
    if (side === 'enemy' && typeof prev === 'number' && t0 - prev < REPEAT_WINDOW_MS) tier = degradeTier(tier);
    state.recent[repKey] = t0;
    var keys = Object.keys(state.recent);
    if (keys.length > 48) {
      for (var ki = 0; ki < keys.length; ki++) {
        if (t0 - state.recent[keys[ki]] > REPEAT_WINDOW_MS) delete state.recent[keys[ki]];
      }
    }

    var cfg = TIERS[tier];
    var reduced = prefersReducedMotion();
    var scale = reduced ? 0.6 : 1;
    var preMs = Math.round(cfg.preMs * scale);
    var restoreMs = Math.round(cfg.restoreMs * scale);
    var inMs = Math.round(preMs * cfg.inFrac);

    var token = ++state.token;
    state.active = true;
    state.actorKey = actorKey;
    state.lastX = state.lastY = state.lastR = NaN;
    var timing = {
      tier: tier,
      side: side,
      startedAt: t0,
      resolvedAt: null,
      restoreEndAt: null,
      preMs: preMs,
      restoreMs: restoreMs
    };
    state.timing = timing;

    // 时间线：优先经 rAF 吃统一 FrameScheduler.getTimeScale()（保底最小推进防 0 死锁），
    // 并保留 setTimeout 兜底（无 rAF / 后台页签 rAF 暂停时确保 Promise 绝不挂起）
    var promise = new Promise(function (resolve) {
      state.resolve = resolve;
    });
    var preDone = false;
    var restoreDone = false;
    var rafStarted = false;
    var finishRestore = function () {
      if (restoreDone || state.token !== token) return;
      restoreDone = true;
      timing.restoreEndAt = nowMs();
      state.active = false;
      state.clock = null;
      if (state.raf && typeof global.cancelAnimationFrame === 'function') {
        global.cancelAnimationFrame(state.raf);
        state.raf = 0;
      }
      hideRoot();
    };
    var finishPre = function () {
      if (preDone || state.token !== token) return;
      preDone = true;
      if (state.clock && state.clock.token === token && state.clock.phase === 'pre') {
        state.clock.phase = 'restore';
        state.clock.elapsedMs = 0;
      }
      var resolve = state.resolve;
      state.resolve = null;
      timing.resolvedAt = nowMs();
      if (resolve) {
        try { resolve(); } catch (e) {}
      }
      try {
        var rs = state.fx ? [state.root, state.fx] : [state.root];
        for (var ri = 0; ri < rs.length; ri++) {
          if (!rs[ri]) continue;
          rs[ri].classList.remove('is-in');
          rs[ri].classList.add('is-out');
        }
        release3d(restoreMs);
        if (tier !== 'mob') playSfx('cast_out', { gain: 0.7 });
      } catch (e) {}
      var restoreDelay = rafStarted
        ? Math.min(4000, Math.max((restoreMs + 40) * 6, 1500))
        : Math.max(0, Math.round((restoreMs + 40) / getEffectiveTimeScale()));
      later(finishRestore, restoreDelay, token);
    };

    var live3d = false;
    try {
      var root = ensureRoot(field);
      var n = state.nodes;
      live3d = stage3dActive();
      var elem = String(opts.elem || '');

      root.setAttribute('data-tier', tier);
      root.setAttribute('data-side', side === 'enemy' ? 'enemy' : 'player');
      root.setAttribute('data-elem', elem);

      // 像素画字：一般/杂兵冰蓝、我方大招淡金、敌方粉红
      var palKey = side === 'enemy' ? 'enemy' : (tier === 'ultimate' ? 'gold' : 'player');
      var spec = PX_SPEC[tier];
      n.title.textContent = skillName;
      while (n.canvasSlot.firstChild) n.canvasSlot.removeChild(n.canvasSlot.firstChild);
      var pc = renderPixelText(skillName, spec.px, palKey);
      if (pc) {
        pc.style.width = (pc.width * spec.scale) + 'px';
        pc.style.height = (pc.height * spec.scale) + 'px';
        n.canvasSlot.appendChild(pc);
        state.tagW = pc.width * spec.scale;
        state.tagH = pc.height * spec.scale;
      }

      var st = root.style;
      st.setProperty('--cc-in', Math.round((tier === 'mob' ? 90 : tier === 'normal' ? 140 : 200) * scale) + 'ms');
      st.setProperty('--cc-out', restoreMs + 'ms');
      root.classList.remove('is-out');
      root.classList.remove('is-in');
      state.lastX = state.lastY = NaN;
      placeTag(project(actorKey), field);
      // 重启动画（节点复用）：摘下再挂回，无需同步强制布局
      if (root.parentNode === field) field.removeChild(root);
      field.appendChild(root);
      root.setAttribute('data-active', '1');
      root.classList.add('is-in');

      // 3D 推镜（mob 不推镜；去掉压暗：dim 恒为 0）
      var s3 = stage3d();
      state.used3d = false;
      if (live3d && tier !== 'mob' && !reduced && s3 && typeof s3.castCinematic === 'function') {
        try {
          s3.castCinematic({
            actorKey: actorKey,
            strength: cfg.strength,
            dim: 0,
            inMs: inMs,
            holdMs: Math.max(0, preMs - inMs)
          });
          state.used3d = true;
        } catch (e) {}
      }

      if (tier === 'ultimate') playSfx('cast_ult_in', { force: true });
      else if (tier === 'normal') playSfx('cast_in', { force: true });
    } catch (e) {}

    state.clock = {
      token: token,
      phase: 'pre',
      elapsedMs: 0,
      totalScaledMs: 0,
      preMs: preMs,
      restoreEndMs: restoreMs + 40
    };
    rafStarted = startTracking(field, tier, token, live3d, finishPre, finishRestore);
    var preDelay = rafStarted
      ? Math.min(8000, Math.max(preMs * 6, 2500))
      : Math.max(0, Math.round((preMs - (nowMs() - t0)) / getEffectiveTimeScale()));
    later(finishPre, preDelay, token);

    return promise;
  }

  function getLastTiming() {
    var t = state.timing;
    if (!t) return null;
    return {
      tier: t.tier,
      side: t.side,
      startedAt: t.startedAt,
      resolvedAt: t.resolvedAt,
      restoreEndAt: t.restoreEndAt,
      preMs: t.preMs,
      restoreMs: t.restoreMs
    };
  }

  /* ------------------------------ 导出 ------------------------------ */

  var api = {
    play: play,
    cancel: cancel,
    isEnabled: isEnabled,
    setEnabled: setEnabled,
    resolveTier: resolveTier,
    getLastTiming: getLastTiming,
    PREF_KEY: PREF_KEY,
    TIERS: TIERS,
    isActive: function () { return !!state.active; },
    // 仅供自测：JSDOM 下强制走可视分支
    __test: {
      forceVisible: function (on) { state.forceVisible = !!on; },
      getRoot: function () { return state.root; },
      getFxRoot: function () { return state.fx; },
      resetRecent: function () { state.recent = {}; },
      removeRoot: removeRoot
    }
  };

  global.CombatCastCinematic = api;
})(typeof window !== 'undefined' ? window : globalThis);
