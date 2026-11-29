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
    mob:      { strength: 0.0,  dim: 0.22, preMs: 240, restoreMs: 140, inFrac: 0.0 },
    normal:   { strength: 0.55, dim: 0.45, preMs: 520, restoreMs: 220, inFrac: 0.62 },
    ultimate: { strength: 1.0,  dim: 0.62, preMs: 900, restoreMs: 320, inFrac: 0.70 }
  };
  var TIER_ORDER = ['mob', 'normal', 'ultimate'];

  var ELEM_GLYPH = {
    ice: '冰', water: '水', frost: '霜', shield: '盾', sword: '剑',
    earth: '岩', fire: '炎', wind: '风', wind_god: '神', dark: '影'
  };

  var DOT_COUNT = 8;

  var state = {
    seq: 0,
    active: false,
    token: 0,
    resolve: null,
    timers: [],
    raf: 0,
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
    if (side === 'ally') return 'normal';
    var info = skillInfo(ctx.skill);
    var instant = info.beats === 0 || /^(sword_1_basic|move_afterimage)$/.test(info.id);
    if (instant) return 'mob';
    if (info.tier >= 3 || Number(ctx.ampTier) >= 3) return 'ultimate';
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
    if (
      state.root && state.root.parentNode === field && state.root.isConnected !== false &&
      state.fx && state.fx.parentNode === field
    ) return state.root;
    removeRoot();
    var stale = field.querySelectorAll ? field.querySelectorAll(':scope > .' + ROOT_CLASS) : [];
    for (var si = 0; si < stale.length; si++) {
      if (stale[si].parentNode) stale[si].parentNode.removeChild(stale[si]);
    }

    var root = mkEl('div', ROOT_CLASS);
    root.setAttribute('aria-hidden', 'true');
    // 压暗 + 聚光洞 + 光晕：与艺术字/像素条分开挂载，层级 z7，使 VFX 画布（z8/9）不被压暗遮罩盖住
    var fx = mkEl('div', ROOT_CLASS + ' ' + FX_CLASS);
    fx.setAttribute('aria-hidden', 'true');
    var n = {};
    n.dim = mkEl('div', 'cc-dim', fx);
    var halo = mkEl('div', 'cc-halo', fx);
    n.halo = halo;
    mkEl('i', '', halo);
    n.barTop = mkEl('div', 'cc-bar cc-bar-top', root);
    n.barBot = mkEl('div', 'cc-bar cc-bar-bot', root);
    n.flash = mkEl('div', 'cc-flash', root);
    n.banner = mkEl('div', 'cc-banner', root);
    n.rule = mkEl('div', 'cc-rule', n.banner);
    n.titleWrap = mkEl('div', 'cc-titlewrap', n.banner);
    n.title = mkEl('span', 'cc-title', n.titleWrap);
    n.plate = mkEl('div', 'cc-plate', n.banner);
    mkEl('i', 'cc-plate-bg', n.plate);
    n.badge = mkEl('span', 'cc-badge', n.plate);
    n.sub = mkEl('span', 'cc-sub', n.plate);
    n.scan = mkEl('i', 'cc-scan', n.plate);
    n.dots = mkEl('div', 'cc-dots', n.banner);
    for (var i = 0; i < DOT_COUNT; i++) mkEl('i', '', n.dots);
    field.appendChild(fx);
    field.appendChild(root);
    state.root = root;
    state.fx = fx;
    state.nodes = n;
    return root;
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

  function applySpotlight(rec, field, tier) {
    var root = state.root;
    if (!root) return;
    var sz = fieldSize(field, rec);
    var cx = rec ? rec.centerX : sz.w * 0.5;
    var cy = rec ? rec.centerY : sz.h * 0.5;
    var h = rec && rec.screenH ? rec.screenH : sz.h * 0.28;
    var mult = tier === 'ultimate' ? 1.5 : 1.3;
    var R = clampNum(h * mult, 90, Math.max(120, Math.min(sz.w, sz.h) * 0.62));
    if (Math.abs(cx - state.lastX) < 0.75 && Math.abs(cy - state.lastY) < 0.75 && Math.abs(R - state.lastR) < 1) return;
    state.lastX = cx;
    state.lastY = cy;
    state.lastR = R;
    var vx = cx.toFixed(1) + 'px';
    var vy = cy.toFixed(1) + 'px';
    var vr0 = (R * 0.55).toFixed(1) + 'px';
    var vr1 = (R * 1.2).toFixed(1) + 'px';
    var vhs = (R / 200).toFixed(3);
    var targets = state.fx ? [root, state.fx] : [root];
    for (var ti = 0; ti < targets.length; ti++) {
      var st = targets[ti].style;
      st.setProperty('--cc-x', vx);
      st.setProperty('--cc-y', vy);
      st.setProperty('--cc-r0', vr0);
      st.setProperty('--cc-r1', vr1);
      st.setProperty('--cc-halo-s', vhs);
    }
  }

  function estimateBanner(tier, text, vw) {
    var fs = tier === 'ultimate' ? clampNum(vw * 0.052, 44, 84) : tier === 'normal' ? clampNum(vw * 0.034, 30, 52) : 16;
    var tw = text.length * fs * 1.12 + fs * 0.4;
    if (tier === 'mob') return { w: tw + 26, h: fs * 1.12 + 8 };
    var plateW = tier === 'ultimate' ? 300 : 220;
    return { w: Math.max(tw, plateW), h: fs * 1.12 + (tier === 'ultimate' ? 58 : 42) };
  }

  function placeBanner(rec, field, tier, side) {
    var n = state.nodes;
    var root = state.root;
    if (!n || !root) return;
    var sz = fieldSize(field, rec);
    var bx;
    var by;
    if (tier === 'mob') {
      bx = rec ? (rec.headX != null ? rec.headX : rec.centerX) : sz.w * 0.5;
      by = rec ? (rec.headY != null ? rec.headY : rec.centerY) - 28 : sz.h * 0.3;
    } else {
      var shift = side === 'enemy' ? 0.08 : -0.08;
      bx = sz.w * (0.5 + shift);
      by = sz.h * (tier === 'ultimate' ? 0.42 : 0.36);
    }
    // 以估算宽高夹取（不读 offsetWidth，避免同步强制布局 / 首次 CJK 字体回退卡顿）
    var est = estimateBanner(tier, n.title.textContent || '', global.innerWidth || sz.w);
    var bw = est.w;
    var bh = est.h;
    bx = clampNum(bx, bw * 0.5 + 8, Math.max(bw * 0.5 + 8, sz.w - bw * 0.5 - 8));
    by = clampNum(by, bh * 0.5 + 8, Math.max(bh * 0.5 + 8, sz.h - bh * 0.5 - 8));
    root.style.setProperty('--cc-bx', bx.toFixed(1) + 'px');
    root.style.setProperty('--cc-by', by.toFixed(1) + 'px');
  }

  function startTracking(field, tier, token) {
    if (typeof global.requestAnimationFrame !== 'function') return;
    var tick = function () {
      state.raf = 0;
      if (!state.active || state.token !== token || !state.root) return;
      var rec = project(state.actorKey);
      if (rec) applySpotlight(rec, field, tier);
      state.raf = global.requestAnimationFrame(tick);
    };
    state.raf = global.requestAnimationFrame(tick);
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
    if (typeof prev === 'number' && t0 - prev < REPEAT_WINDOW_MS) tier = degradeTier(tier);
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

    // 时间线先挂：纯 setTimeout + performance.now，自 play() 入口起算；
    // 不等待 rAF / animationend / 字体 / 3D 回调，后面的 DOM 与 3D 工作都不影响 resolve 时刻
    var promise = new Promise(function (resolve) {
      state.resolve = resolve;
    });
    later(function () {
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
        if (state.raf && typeof global.cancelAnimationFrame === 'function') {
          global.cancelAnimationFrame(state.raf);
          state.raf = 0;
        }
      } catch (e) {}
      later(function () {
        timing.restoreEndAt = nowMs();
        state.active = false;
        hideRoot();
      }, restoreMs + 40, token);
    }, preMs - (nowMs() - t0), token);

    try {
      var root = ensureRoot(field);
      var n = state.nodes;
      var dimOk = stage3dActive();
      var elem = String(opts.elem || '');

      var fxRoot = state.fx;
      var roots = fxRoot ? [root, fxRoot] : [root];
      for (var gi = 0; gi < roots.length; gi++) {
        var rg = roots[gi];
        rg.setAttribute('data-tier', tier);
        rg.setAttribute('data-side', side === 'enemy' ? 'enemy' : 'player');
        rg.setAttribute('data-elem', elem);
        if (dimOk) rg.removeAttribute('data-nodim');
        else rg.setAttribute('data-nodim', '1');
      }

      n.title.textContent = skillName;
      n.title.setAttribute('data-text', skillName);
      n.badge.textContent = ELEM_GLYPH[elem] || (side === 'enemy' ? '敌' : '术');
      var sub = String(opts.subLabel || '').trim();
      if (!sub) sub = tier === 'ultimate' ? 'ULTIMATE' : side === 'enemy' ? 'ENEMY ARTS' : 'CAST';
      n.sub.textContent = sub;

      for (var vi = 0; vi < roots.length; vi++) {
        var st = roots[vi].style;
        st.setProperty('--cc-a', (cfg.dim * 0.9).toFixed(3));
        st.setProperty('--cc-dim-in', Math.round((tier === 'mob' ? 80 : tier === 'normal' ? 160 : 240) * scale) + 'ms');
        st.setProperty('--cc-bar-in', Math.round(140 * scale) + 'ms');
        st.setProperty('--cc-title-delay', Math.round((tier === 'mob' ? 20 : tier === 'normal' ? 80 : 180) * scale) + 'ms');
        st.setProperty('--cc-title-in', Math.round((tier === 'mob' ? 100 : tier === 'normal' ? 220 : 320) * scale) + 'ms');
        st.setProperty('--cc-plate-delay', Math.round((tier === 'normal' ? 160 : 300) * scale) + 'ms');
        st.setProperty('--cc-plate-in', Math.round((tier === 'normal' ? 240 : 320) * scale) + 'ms');
        st.setProperty('--cc-flash-delay', Math.round(preMs * 0.55) + 'ms');
        st.setProperty('--cc-out', restoreMs + 'ms');
        roots[vi].classList.remove('is-out');
        roots[vi].classList.remove('is-in');
      }
      var rec = project(actorKey);
      applySpotlight(rec, field, tier);
      placeBanner(rec, field, tier, side);
      // 重启动画（节点复用）：摘下再挂回，无需同步强制布局
      for (var ai = 0; ai < roots.length; ai++) {
        if (roots[ai].parentNode === field) field.removeChild(roots[ai]);
        field.appendChild(roots[ai]);
        roots[ai].setAttribute('data-active', '1');
        roots[ai].classList.add('is-in');
      }

      // 3D 推镜（mob 不推镜；reduced-motion 不推镜但仍压暗）
      var s3 = stage3d();
      state.used3d = false;
      if (dimOk && tier !== 'mob' && s3 && typeof s3.castCinematic === 'function') {
        try {
          s3.castCinematic({
            actorKey: actorKey,
            strength: reduced ? 0 : cfg.strength,
            dim: cfg.dim,
            inMs: inMs,
            holdMs: Math.max(0, preMs - inMs)
          });
          state.used3d = true;
        } catch (e) {}
      }

      if (tier === 'ultimate') playSfx('cast_ult_in', { force: true });
      else if (tier === 'normal') playSfx('cast_in', { force: true });

      if (dimOk) startTracking(field, tier, token);
    } catch (e) {}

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
