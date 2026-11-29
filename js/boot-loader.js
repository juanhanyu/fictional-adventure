/*
 * boot-loader.js — 3D 战斗舞台（three.js + js/stage3d/*）按需懒加载
 *
 * 启动阶段不再 modulepreload / 同步挂载约 2MB 的 3D 模块，改为：
 *   1) 标题页空闲时（requestIdleCallback，超时兜底）预热导入；
 *   2) 玩家首次任意交互（pointerdown / keydown）立即导入，确保进战前就绪；
 *   3) 模块自身在 window.CombatStage3D 就绪时派发 combatstage3d:ready，
 *      模块下载与每场战斗的 3D 首帧分别管理。
 * 对外暴露 window.ensureCombatStage3D() → Promise，供需要等待就绪的调用方使用。
 */
(function (global) {
  'use strict';

  var MODULE_URL = new URL('js/stage3d/combat-stage-3d.js?v=20261129a', document.baseURI).href;
  var IDLE_TIMEOUT_MS = 1500;
  var MAX_ATTEMPTS = 2;

  var promise = null;
  var attempts = 0;

  function ensureCombatStage3D() {
    if (global.CombatStage3D) return Promise.resolve(global.CombatStage3D);
    if (promise) return promise;
    attempts += 1;
    promise = import(MODULE_URL).then(function (mod) {
      return global.CombatStage3D || (mod && (mod.CombatStage3D || mod.default)) || null;
    }, function (err) {
      promise = null;
      if (attempts < MAX_ATTEMPTS) return ensureCombatStage3D();
      if (global.console && console.error) console.error('[boot-loader] CombatStage3D import failed:', err);
      return null;
    });
    return promise;
  }

  global.ensureCombatStage3D = ensureCombatStage3D;

  const SHOW_DELAY_MS = 150;
  const LOAD_TIMEOUT_MS = 15000;
  const LOAD_TEXT = '战斗场景加载中…';
  const stage3DDisabled = /^(0|off|false)$/i.test(
    new URLSearchParams(global.location.search).get('stage3d') || ''
  );
  let currentEntry = null;

  function isLive(entry) {
    return currentEntry === entry && entry.pending && entry.field.isConnected &&
      !entry.screen.classList.contains('hidden');
  }

  function finish(entry) {
    entry.pending = false;
    global.clearTimeout(entry.showTimer);
    global.clearTimeout(entry.timeout);
    if (entry.raf) global.cancelAnimationFrame(entry.raf);
    if (entry.shown) global.LoadingOverlay.hide();
  }

  function mount(entry) {
    entry.raf = 0;
    if (!isLive(entry) || global.performance.now() >= entry.deadline) {
      if (entry.pending) finish(entry);
      return;
    }

    const stage = entry.stage;
    try {
      entry.allowMount = true;
      if (!stage.mountForBattle(entry.battle, entry.field)) return;
      entry.allowMount = false;

      // The deadline limits the wait to start mounting. A successful first draw
      // can finish after it because WebGL initialization and rendering are synchronous.
      if (isLive(entry)) global.CombatPixelVFX.syncStage(entry.battle);
      if (!isLive(entry)) stage.cleanup();
    } catch (error) {
      if (stage.isActive()) stage.cleanup();
      console.warn('[boot-loader] CombatStage3D startup failed:', error);
    } finally {
      entry.allowMount = false;
      if (entry.pending) finish(entry);
    }
  }

  function showOverlay(entry) {
    if (entry.delayElapsed) return;
    entry.delayElapsed = true;
    if (global.LoadingOverlay) {
      global.LoadingOverlay.show(LOAD_TEXT);
      entry.shown = true;
    }
  }

  function scheduleMount(entry) {
    if (!isLive(entry) || !entry.stage || entry.raf) return;
    if (global.performance.now() >= entry.showAt) showOverlay(entry);
    // Even a pooled renderer and biome need a synchronous first draw.
    // Give the loading screen time to paint before starting the 3D mount.
    if (!entry.delayElapsed && entry.stage.needsLoadingScreen()) return;

    if (entry.shown) {
      entry.raf = global.requestAnimationFrame(() => {
        entry.raf = global.requestAnimationFrame(() => mount(entry));
      });
    } else {
      mount(entry);
    }
  }

  function cancel() {
    if (currentEntry && currentEntry.pending) finish(currentEntry);
  }

  function start(battle, screen) {
    if (stage3DDisabled || !screen || currentEntry?.battle === battle) return;
    const field = screen.querySelector('.cb-arena-field');
    if (!field) return;

    cancel();
    const startedAt = global.performance.now();
    const entry = {
      battle,
      screen,
      field,
      showAt: startedAt + SHOW_DELAY_MS,
      deadline: startedAt + LOAD_TIMEOUT_MS,
      stage: null,
      pending: true,
      allowMount: false,
      delayElapsed: false,
      shown: false,
      raf: 0,
    };
    currentEntry = entry;

    entry.showTimer = global.setTimeout(() => {
      if (!isLive(entry) || global.performance.now() >= entry.deadline) {
        if (entry.pending) finish(entry);
        return;
      }
      showOverlay(entry);
      scheduleMount(entry);
    }, SHOW_DELAY_MS);
    entry.timeout = global.setTimeout(() => finish(entry), LOAD_TIMEOUT_MS);

    ensureCombatStage3D().then(stage => {
      if (!isLive(entry)) return;
      if (!stage || global.performance.now() >= entry.deadline) {
        finish(entry);
        return;
      }
      entry.stage = stage;
      scheduleMount(entry);
    }).catch(() => {
      if (entry.pending) finish(entry);
    });
  }

  function isBlockingInput() {
    if (!currentEntry || currentEntry.screen.classList.contains('hidden')) return false;
    if (currentEntry.pending) return true;
    const overlay = currentEntry.shown && document.getElementById('loading-overlay');
    return !!overlay && global.getComputedStyle(overlay).visibility === 'visible';
  }

  global.CombatStage3DEntry = {
    start,
    cancel,
    isBlockingInput,
    hasEntry: () => !!currentEntry,
    canMount: battle => !currentEntry || !!(
      currentEntry.allowMount && currentEntry.battle.battleInstanceId === battle?.battleInstanceId
    ),
  };

  function kick() {
    detachInteraction();
    ensureCombatStage3D();
  }

  function onInteraction() { kick(); }

  function detachInteraction() {
    global.removeEventListener('pointerdown', onInteraction, true);
    global.removeEventListener('keydown', onInteraction, true);
  }

  global.addEventListener('pointerdown', onInteraction, true);
  global.addEventListener('keydown', onInteraction, true);

  function scheduleIdle() {
    if (typeof global.requestIdleCallback === 'function') {
      global.requestIdleCallback(kick, { timeout: IDLE_TIMEOUT_MS });
    } else {
      global.setTimeout(kick, IDLE_TIMEOUT_MS);
    }
  }

  if (document.readyState === 'complete') {
    scheduleIdle();
  } else {
    global.addEventListener('load', scheduleIdle, { once: true });
  }
})(window);
