/* =========================================================
   转生千金 · 22 套像素骨骼按需懒加载器 (SpriteLoader)
   - 零外部依赖 IIFE，挂载 window.SpriteLoader
   - 兼容 HTTP / Tauri / file://（经典 <script> 注入，无 CORS/ESM 限制）
   - 并发去重、单失败不熔断整批且可重试、别名安全归一化
   - 空闲分批静默预热（requestIdleCallback / setTimeout），不阻塞首屏
   - 兼容 Node / JSDOM 测试环境与测试框架同步预载
   ========================================================= */
(function (global) {
  'use strict';

  var SPRITE_BASE_PATH = 'js/sprites/';
  var LOAD_TIMEOUT_MS = 15000;
  var IDLE_INITIAL_DELAY_MS = 600;
  var IDLE_CALLBACK_TIMEOUT_MS = 1500;
  var IDLE_FALLBACK_DELAY_MS = 120;
  var IDLE_BATCH_GAP_MS = 80;
  var IDLE_MIN_REMAINING_MS = 6;
  var IDLE_DEFAULT_BATCH_SIZE = 2;

  /* 精确 22 套像素骨骼文件清单（与 js/sprites/*.js 一一对应） */
  var SPRITE_IDS = Object.freeze([
    'sylvia_young',
    'sylvia_silver',
    'sylvia_disguise',
    'beatrice',
    'alice',
    'aino',
    'noelle',
    'rowan',
    'wind_god_avatar',
    'eastwing_commander',
    'corridor_vanguard',
    'wolf_alpha',
    'pack_wolf',
    'shadow_jackal',
    'abyss_behemoth',
    'reno',
    'charlotte',
    'jilan',
    'flame_mage',
    'tundra_brute',
    'frost_hound',
    'ridge_claw',
  ]);

  /* 空闲静默预热优先顺序（主角形态 -> 前期角色与友军 -> 中后期魔兽/Boss） */
  var IDLE_PRIORITY_ORDER = Object.freeze([
    'sylvia_young',
    'sylvia_silver',
    'sylvia_disguise',
    'beatrice',
    'reno',
    'rowan',
    'alice',
    'aino',
    'noelle',
    'charlotte',
    'jilan',
    'wolf_alpha',
    'pack_wolf',
    'shadow_jackal',
    'tundra_brute',
    'frost_hound',
    'abyss_behemoth',
    'ridge_claw',
    'corridor_vanguard',
    'flame_mage',
    'eastwing_commander',
    'wind_god_avatar',
  ]);

  var SPRITE_ID_SET = new Set(SPRITE_IDS);

  /* 战斗角色 ID / 关卡 ID / 形态别名 -> 规范骨骼文件 ID */
  var SPRITE_ALIASES = Object.freeze({
    // 主角形态别名
    sylvia: 'sylvia_silver',
    player: 'sylvia_silver',
    sylvia_teen: 'sylvia_silver',
    sylvia_teenage: 'sylvia_silver',
    sylvia_adult: 'sylvia_silver',
    sylvia_child: 'sylvia_young',
    sylvia_kid: 'sylvia_young',
    sylvia_vol1: 'sylvia_young',
    sylvia_vol3: 'sylvia_disguise',
    juanhanyu: 'sylvia_disguise',
    disguise: 'sylvia_disguise',

    // 友军别名
    reno_ally: 'reno',
    renaud: 'reno',
    charlotte_ally: 'charlotte',
    jilan_ally: 'jilan',

    // 敌方 / 关卡别名（与 combat-pixel-vfx.js ENEMY_SPRITE_ALIAS 对齐）
    beatrice_11: 'beatrice',
    alice_9: 'alice',
    aino_sparring: 'aino',
    noelle_14: 'noelle',
    rowan_eclipse: 'rowan',
    rowan_graveyard: 'rowan',
    wind_god_tempest: 'wind_god_avatar',
    wind_god_boss: 'wind_god_avatar',
    wind_god_eye: 'wind_god_avatar',
    wind_god: 'wind_god_avatar',
    fengshen: 'wind_god_avatar',
    eastwing_boss: 'eastwing_commander',
    eastwing: 'eastwing_commander',
    turning_point_corridor: 'eastwing_commander',
    inquisitor: 'corridor_vanguard',
    flame_mage_a: 'flame_mage',
    flame_mage_b: 'flame_mage',
    slime_fire: 'flame_mage',
    wolf_king: 'wolf_alpha',
    north_forest_hunt: 'wolf_alpha',
    wolf_a: 'pack_wolf',
    wolf_b: 'pack_wolf',
    wolf_c: 'pack_wolf',
    wolf_d: 'pack_wolf',
    wolf: 'pack_wolf',
    frost_hound_a: 'frost_hound',
    frost_hound_b: 'frost_hound',
    frost_hound_c: 'frost_hound',
    ice_wolf: 'frost_hound',
    jackal: 'shadow_jackal',
    jackal_minor: 'ridge_claw',
    hulan_brute: 'tundra_brute',
    hulan_lord: 'abyss_behemoth',
    hulan_beast_tide: 'abyss_behemoth',
    boar: 'tundra_brute',
    golem: 'tundra_brute',
    frost_lizard: 'abyss_behemoth',
  });

  /* 内部状态 */
  var _pending = new Map(); // canonicalId -> Promise<boolean>
  var _failed = new Set();  // canonicalId
  var _idleScheduled = false;
  var _idleRunning = false;
  var _idleBatchSize = IDLE_DEFAULT_BATCH_SIZE;
  var _idleDelayTimer = null;
  var _autoIdleBound = false;

  function isNonDomEnv() {
    if (typeof document === 'undefined' || !document) return true;
    if (typeof document.createElement !== 'function') return true;
    if (!(document.head || document.documentElement || document.body)) return true;
    return false;
  }

  function isJsdomEnv() {
    try {
      return typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '');
    } catch (e) {
      return false;
    }
  }

  function getScriptContainer() {
    if (typeof document === 'undefined' || !document) return null;
    return (
      document.head ||
      (document.getElementsByTagName && document.getElementsByTagName('head')[0]) ||
      document.documentElement ||
      document.body ||
      null
    );
  }

  function hasBankSprite(canonicalId) {
    if (!canonicalId) return false;
    var bank = global.PIXEL_SPRITE_BANK;
    if (!bank || typeof bank !== 'object') return false;
    var entry = bank[canonicalId];
    return !!(
      entry &&
      typeof entry === 'object' &&
      entry.w > 0 &&
      entry.h > 0 &&
      Array.isArray(entry.palette) &&
      Array.isArray(entry.frames) &&
      entry.frames.length > 0
    );
  }

  function lookupExact(key) {
    if (!key) return null;
    if (SPRITE_ID_SET.has(key)) return key;
    if (Object.prototype.hasOwnProperty.call(SPRITE_ALIASES, key)) {
      return SPRITE_ALIASES[key];
    }
    return null;
  }

  function resolveStringId(raw) {
    if (typeof raw !== 'string') return null;
    var key = raw.trim().toLowerCase();
    if (!key) return null;

    var hit = lookupExact(key);
    if (hit) return hit;

    // 兼容传入相对路径或文件名（如 js/sprites/sylvia_silver.js）
    if (key.indexOf('/') !== -1 || key.indexOf('\\') !== -1 || key.slice(-3) === '.js') {
      var base = key.replace(/^.*[\\/]/, '').replace(/\.js$/, '');
      hit = lookupExact(base);
      if (hit) return hit;
      key = base;
    }

    // 兼容战斗实体前缀（如 enemy:beatrice / ally:reno / custom_rowan / enemy_wolf_alpha）
    var stripped = key.replace(/^(?:enemy|ally|player|actor|sprite):/, '');
    if (stripped !== key) {
      hit = lookupExact(stripped);
      if (hit) return hit;
      key = stripped;
    }

    if (key.indexOf('custom_') === 0) {
      hit = lookupExact(key.slice(7));
      if (hit) return hit;
    }
    if (key.indexOf('enemy_') === 0) {
      hit = lookupExact(key.slice(6));
      if (hit) return hit;
    }

    // 兼容多体编号后缀（如 pack_wolf_2 / frost_hound_c）
    var withoutSuffix = key.replace(/_(?:\d+|[a-d])$/, '');
    if (withoutSuffix !== key) {
      hit = lookupExact(withoutSuffix);
      if (hit) return hit;
    }

    return null;
  }

  function resolveId(raw) {
    if (!raw) return null;
    if (typeof raw === 'string') return resolveStringId(raw);
    if (typeof raw === 'object') {
      var fields = ['spriteId', 'sprite', 'id', 'charId', 'aiType', 'crestKind'];
      for (var i = 0; i < fields.length; i++) {
        var candidate = raw[fields[i]];
        if (typeof candidate === 'string') {
          var resolved = resolveStringId(candidate);
          if (resolved) return resolved;
        }
      }
    }
    return null;
  }

  function collectCanonicalIds(input, outList, seenSet) {
    var list = outList || [];
    var seen = seenSet || new Set();
    if (!input) return list;

    if (typeof input === 'string') {
      var sid = resolveStringId(input);
      if (sid && !seen.has(sid)) {
        seen.add(sid);
        list.push(sid);
      }
      return list;
    }

    if (Array.isArray(input)) {
      for (var i = 0; i < input.length; i++) {
        collectCanonicalIds(input[i], list, seen);
      }
      return list;
    }

    if (typeof Set !== 'undefined' && input instanceof Set) {
      input.forEach(function (item) {
        collectCanonicalIds(item, list, seen);
      });
      return list;
    }

    if (typeof input === 'object') {
      // 支持直接传入 battleState / stageCfg 风格容器
      var hasStageShape =
        Array.isArray(input.enemies) ||
        Array.isArray(input.allies) ||
        Array.isArray(input.waves) ||
        (input.player && typeof input.player === 'object');
      if (hasStageShape) {
        if (input.player) collectCanonicalIds(input.player, list, seen);
        if (Array.isArray(input.allies)) collectCanonicalIds(input.allies, list, seen);
        if (Array.isArray(input.enemies)) collectCanonicalIds(input.enemies, list, seen);
        if (Array.isArray(input.waves)) {
          for (var w = 0; w < input.waves.length; w++) {
            var wave = input.waves[w];
            if (wave && Array.isArray(wave.enemies)) {
              collectCanonicalIds(wave.enemies, list, seen);
            }
          }
        }
        return list;
      }

      var objId = resolveId(input);
      if (objId && !seen.has(objId)) {
        seen.add(objId);
        list.push(objId);
      }
    }

    return list;
  }

  function isLoaded(id) {
    var canonicalId = resolveId(id);
    if (!canonicalId) return false;
    if (hasBankSprite(canonicalId)) {
      _failed.delete(canonicalId);
      return true;
    }
    return false;
  }

  function loadSingle(canonicalId) {
    if (!canonicalId || !SPRITE_ID_SET.has(canonicalId)) {
      return Promise.resolve(true);
    }

    if (hasBankSprite(canonicalId)) {
      _failed.delete(canonicalId);
      return Promise.resolve(true);
    }

    if (_pending.has(canonicalId)) {
      return _pending.get(canonicalId);
    }

    // Node / JSDOM 环境若无真实脚本执行能力，直接安全返回已就绪
    if (isNonDomEnv() || isJsdomEnv()) {
      return Promise.resolve(true);
    }

    var container = getScriptContainer();
    if (!container) {
      return Promise.resolve(true);
    }

    // 允许失败项重新发起加载
    _failed.delete(canonicalId);

    var promise = new Promise(function (resolve) {
      var script = document.createElement('script');
      var settled = false;
      var timerId = null;

      function finish(ok) {
        if (settled) return;
        settled = true;
        if (timerId !== null) {
          clearTimeout(timerId);
          timerId = null;
        }
        script.onload = null;
        script.onerror = null;
        _pending.delete(canonicalId);

        var loadedOk = !!(ok && hasBankSprite(canonicalId));
        if (loadedOk) {
          _failed.delete(canonicalId);
        } else {
          _failed.add(canonicalId);
          if (script.parentNode) {
            try {
              script.parentNode.removeChild(script);
            } catch (e) {}
          }
        }
        resolve(loadedOk);
      }

      script.type = 'text/javascript';
      script.async = false;
      script.src = SPRITE_BASE_PATH + canonicalId + '.js';
      script.setAttribute('data-sprite-id', canonicalId);

      script.onload = function () {
        finish(true);
      };
      script.onerror = function () {
        finish(false);
      };

      if (typeof setTimeout === 'function') {
        timerId = setTimeout(function () {
          finish(false);
        }, LOAD_TIMEOUT_MS);
      }

      try {
        container.appendChild(script);
      } catch (err) {
        finish(false);
      }
    });

    _pending.set(canonicalId, promise);
    return promise;
  }

  function ensure(ids) {
    var targets = collectCanonicalIds(ids);
    if (targets.length === 0) {
      return Promise.resolve(true);
    }

    var allReady = true;
    for (var i = 0; i < targets.length; i++) {
      if (!isLoaded(targets[i])) {
        allReady = false;
        break;
      }
    }
    if (allReady) {
      return Promise.resolve(true);
    }

    if (targets.length === 1) {
      return loadSingle(targets[0]);
    }

    var tasks = new Array(targets.length);
    for (var j = 0; j < targets.length; j++) {
      tasks[j] = loadSingle(targets[j]);
    }

    return Promise.all(tasks).then(function (results) {
      for (var k = 0; k < results.length; k++) {
        if (!results[k]) return false;
      }
      return true;
    });
  }

  function ensureAll() {
    return ensure(SPRITE_IDS);
  }

  function preloadForStage(actorIds, onReadyCallback) {
    var targets = collectCanonicalIds(actorIds);
    var p = ensure(targets);
    if (typeof onReadyCallback !== 'function') {
      return p;
    }
    return p.then(function (ok) {
      try {
        onReadyCallback(ok, targets.slice());
      } catch (err) {
        if (global.console && typeof global.console.error === 'function') {
          global.console.error('[SpriteLoader] preloadForStage callback error:', err);
        }
      }
      return ok;
    });
  }

  function pickNextIdleBatch(limit) {
    var batch = [];
    for (var i = 0; i < IDLE_PRIORITY_ORDER.length && batch.length < limit; i++) {
      var id = IDLE_PRIORITY_ORDER[i];
      if (hasBankSprite(id)) {
        _failed.delete(id);
        continue;
      }
      if (_pending.has(id) || _failed.has(id)) continue;
      batch.push(id);
    }
    return batch;
  }

  function scheduleIdleSlice(fn, delayMs) {
    if (isNonDomEnv() || isJsdomEnv()) return;

    function dispatchIdle() {
      if (typeof global.requestIdleCallback === 'function') {
        global.requestIdleCallback(fn, { timeout: IDLE_CALLBACK_TIMEOUT_MS });
      } else {
        setTimeout(function () {
          fn(null);
        }, IDLE_FALLBACK_DELAY_MS);
      }
    }

    if (delayMs > 0) {
      _idleDelayTimer = setTimeout(function () {
        _idleDelayTimer = null;
        dispatchIdle();
      }, delayMs);
    } else {
      dispatchIdle();
    }
  }

  function runIdleStep(deadline) {
    if (isNonDomEnv() || isJsdomEnv()) {
      _idleRunning = false;
      _idleScheduled = false;
      return;
    }

    if (
      deadline &&
      !deadline.didTimeout &&
      typeof deadline.timeRemaining === 'function' &&
      deadline.timeRemaining() < IDLE_MIN_REMAINING_MS
    ) {
      scheduleIdleSlice(runIdleStep, IDLE_BATCH_GAP_MS);
      return;
    }

    var batch = pickNextIdleBatch(_idleBatchSize);
    if (batch.length === 0) {
      _idleRunning = false;
      _idleScheduled = false;
      return;
    }

    _idleRunning = true;
    var tasks = new Array(batch.length);
    for (var i = 0; i < batch.length; i++) {
      tasks[i] = loadSingle(batch[i]);
    }

    Promise.all(tasks).then(function () {
      var remaining = pickNextIdleBatch(1);
      if (remaining.length === 0) {
        _idleRunning = false;
        _idleScheduled = false;
        return;
      }
      scheduleIdleSlice(runIdleStep, IDLE_BATCH_GAP_MS);
    });
  }

  function scheduleIdlePreload(options) {
    if (isNonDomEnv() || isJsdomEnv()) {
      return false;
    }

    if (options && typeof options.batchSize === 'number' && options.batchSize >= 1) {
      _idleBatchSize = Math.min(6, Math.floor(options.batchSize));
    }

    if (pickNextIdleBatch(1).length === 0) {
      return false;
    }

    if (_idleScheduled || _idleRunning) {
      return false;
    }

    _idleScheduled = true;

    var startDelay =
      options && typeof options.delayMs === 'number' && options.delayMs >= 0
        ? options.delayMs
        : IDLE_INITIAL_DELAY_MS;

    function startAfterLoad() {
      if (!_idleScheduled || _idleRunning) return;
      scheduleIdleSlice(runIdleStep, startDelay);
    }

    if (document.readyState === 'complete') {
      startAfterLoad();
    } else if (typeof global.addEventListener === 'function') {
      global.addEventListener('load', startAfterLoad, { once: true });
    } else {
      startAfterLoad();
    }

    return true;
  }

  function getStatus() {
    var loaded = 0;
    var pending = 0;
    var failed = 0;

    for (var i = 0; i < SPRITE_IDS.length; i++) {
      var id = SPRITE_IDS[i];
      if (hasBankSprite(id)) {
        _failed.delete(id);
        loaded++;
      } else if (_pending.has(id)) {
        pending++;
      } else if (_failed.has(id)) {
        failed++;
      }
    }

    return {
      total: SPRITE_IDS.length,
      loaded: loaded,
      pending: pending,
      failed: failed,
    };
  }

  function getFailedIds() {
    var out = [];
    _failed.forEach(function (id) {
      if (!hasBankSprite(id)) out.push(id);
    });
    return out;
  }

  // 真实浏览器首屏渲染完成后自动启动低优先级静默预热（Node / JSDOM 零副作用）
  function bindAutoIdlePreload() {
    if (_autoIdleBound || isNonDomEnv() || isJsdomEnv()) return;
    _autoIdleBound = true;
    if (document.readyState === 'complete') {
      scheduleIdlePreload();
    } else if (typeof global.addEventListener === 'function') {
      global.addEventListener(
        'load',
        function () {
          scheduleIdlePreload();
        },
        { once: true }
      );
    }
  }

  var SpriteLoader = {
    SPRITE_IDS: SPRITE_IDS,
    SPRITE_ALIASES: SPRITE_ALIASES,
    resolveId: resolveId,
    isLoaded: isLoaded,
    ensure: ensure,
    ensureAll: ensureAll,
    preloadForStage: preloadForStage,
    scheduleIdlePreload: scheduleIdlePreload,
    getStatus: getStatus,
    getFailedIds: getFailedIds,
  };

  global.SpriteLoader = SpriteLoader;
  if (typeof window !== 'undefined' && window !== global) {
    window.SpriteLoader = SpriteLoader;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SpriteLoader;
  }

  bindAutoIdlePreload();
})(typeof window !== 'undefined' ? window : globalThis);
