/*
 * boot-loader.js — 3D 战斗舞台（three.js + js/stage3d/*）按需懒加载
 *
 * 启动阶段不再 modulepreload / 同步挂载约 2MB 的 3D 模块，改为：
 *   1) 标题页空闲时（requestIdleCallback，超时兜底）预热导入；
 *   2) 玩家首次任意交互（pointerdown / keydown）立即导入，确保进战前就绪；
 *   3) 模块自身在 window.CombatStage3D 就绪时派发 combatstage3d:ready，
 *      模块下载与每场战斗的 3D 首帧分别管理。
 * file:// 下使用随游戏分发的普通脚本，避免浏览器拒绝本地模块导入。
 * 对外暴露 window.ensureCombatStage3D() → Promise，供需要等待就绪的调用方使用。
 */
(function (global) {
  'use strict';

  var MODULE_URL = new URL('js/stage3d/combat-stage-3d.js?v=20261129a', document.baseURI).href;
  var localFile = global.location.protocol === 'file:';
  var RESOURCE_ERROR = localFile
    ? '3D 战斗资源加载失败，请完整解压游戏文件后重试。'
    : '3D 战斗资源加载失败，请检查网络后重试。';
  var IDLE_TIMEOUT_MS = 1500;
  var MAX_ATTEMPTS = 2;

  var promise = null;
  var attempts = 0;

  function loadCombatStage3D() {
    if (!localFile) return import(MODULE_URL);

    return new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = new URL('js/stage3d/combat-stage-3d.file.min.js', document.baseURI).href;
      script.onload = function () {
        script.remove();
        if (global.CombatStage3D) resolve();
        else reject(new Error('Local CombatStage3D script did not initialize'));
      };
      script.onerror = function () {
        script.remove();
        reject(new Error('Unable to load the local CombatStage3D script'));
      };
      document.head.appendChild(script);
    });
  }

  function ensureCombatStage3D() {
    if (global.CombatStage3D) return Promise.resolve(global.CombatStage3D);
    if (promise) return promise;
    attempts += 1;
    promise = loadCombatStage3D().then(function (mod) {
      return global.CombatStage3D || (mod && (mod.CombatStage3D || mod.default)) || null;
    }, function (err) {
      promise = null;
      if (attempts < MAX_ATTEMPTS) return ensureCombatStage3D();
      if (global.console && console.error) console.error('[boot-loader] CombatStage3D load failed:', err);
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
  // The renderer and last biome stay pooled across cleanup. Only take the
  // no-overlay path after this scene has submitted a successful first frame.

  function isLive(entry) {
    return currentEntry === entry && entry.screen.isConnected && (entry.preparing ||
      (entry.field?.isConnected && !entry.screen.classList.contains('hidden')));
  }

  function finishWaiting(entry) {
    if (!entry.pending) return;
    entry.pending = false;
    global.clearTimeout(entry.showTimer);
    global.clearTimeout(entry.timeout);
    if (entry.shown) global.LoadingOverlay.hide();
  }

  function showStageNotice(entry, message) {
    if (!isLive(entry)) return;
    finishWaiting(entry);
    if (!entry.notice) {
      const dialog = document.createElement('dialog');
      dialog.className = 'cb-stage-notice';
      dialog.setAttribute('aria-label', '3D 战斗舞台');
      const text = document.createElement('p');
      const leave = document.createElement('button');
      leave.textContent = '退出战斗';
      leave.onclick = () => global.CombatEngine.exitBattle(false);
      dialog.addEventListener('cancel', event => {
        event.preventDefault();
        leave.click();
      });
      dialog.append(text, leave);
      document.body.append(dialog);
      entry.notice = dialog;
      dialog.showModal();
    }
    entry.notice.firstElementChild.textContent = message;
  }

  function mount(entry) {
    entry.raf = 0;
    if (!isLive(entry)) {
      finishWaiting(entry);
      return;
    }

    const stage = entry.stage;
    try {
      entry.allowMount = true;
      if (!stage.mountForBattle(entry.battle, entry.field)) {
        showStageNotice(entry, stage.isSupported() ? '3D 战斗舞台启动失败，请退出后重试。' : '战斗需要 WebGL。请开启浏览器图形加速后重试。');
        return;
      }
      entry.allowMount = false;

      if (isLive(entry)) {
        global.CombatPixelVFX.syncStage(entry.battle);
      }
      if (!isLive(entry)) stage.cleanup();
      entry.notice?.remove();
      entry.notice = null;
    } catch (error) {
      if (stage.isActive()) stage.cleanup();
      showStageNotice(entry, '3D 战斗舞台启动失败，请退出后重试。');
      console.warn('[boot-loader] CombatStage3D startup failed:', error);
    } finally {
      entry.allowMount = false;
      finishWaiting(entry);
    }
  }

  function showOverlay(entry) {
    if (!entry.shown && global.LoadingOverlay) {
      global.LoadingOverlay.show(LOAD_TEXT);
      entry.shown = true;
    }
  }

  function afterOverlayPaint(entry, next) {
    entry.raf = global.requestAnimationFrame(() => {
      entry.raf = global.requestAnimationFrame(() => {
        entry.raf = 0;
        if (currentEntry !== entry) return;
        entry.overlayPainted = true;
        next(entry);
      });
    });
  }

  function scheduleMount(entry) {
    if (!isLive(entry) || !entry.stage || entry.raf) return;
    if (entry.pending && global.performance.now() >= entry.showAt) showOverlay(entry);
    if (entry.pending && entry.shown && !entry.overlayPainted) {
      afterOverlayPaint(entry, mount);
    } else {
      mount(entry);
    }
  }

  function cancel() {
    const entry = currentEntry;
    if (!entry) return;
    currentEntry = null;
    entry.notice?.remove();
    if (entry.raf) global.cancelAnimationFrame(entry.raf);
    finishWaiting(entry);
  }

  function start(battle, screen, prepareScreen, startedAt = global.performance.now()) {
    if (!screen || currentEntry?.battle === battle) return;
    cancel();
    const entry = {
      battle,
      screen,
      field: null,
      preparing: true,
      overlayPainted: false,
      showAt: startedAt + SHOW_DELAY_MS,
      stage: null,
      pending: true,
      allowMount: false,
      shown: false,
      raf: 0,
    };
    currentEntry = entry;

    entry.timeout = global.setTimeout(() => showStageNotice(entry,
      '3D 战斗舞台仍在加载。你可以继续等待，或退出战斗。'), LOAD_TIMEOUT_MS);

    function prepare() {
      if (currentEntry !== entry) return;
      entry.raf = 0;
      entry.preparing = false;
      try {
        if (prepareScreen && prepareScreen() === false) {
          cancel();
          return;
        }
      } catch (error) {
        cancel();
        throw error;
      }
      if (currentEntry !== entry) return;
      entry.field = screen.querySelector('.cb-arena-field');
      if (!isLive(entry)) {
        cancel();
        return;
      }
      if (stage3DDisabled) {
        showStageNotice(entry, '3D 舞台已禁用，请启用后重新进入战斗。');
        return;
      }

      ensureCombatStage3D().then(stage => {
        if (!isLive(entry)) return;
        if (!stage) {
          showStageNotice(entry, RESOURCE_ERROR);
          return;
        }
        entry.stage = stage;
        scheduleMount(entry);
      }).catch(() => showStageNotice(entry, RESOURCE_ERROR));
    }

    if (!stage3DDisabled && global.LoadingOverlay) {
      showOverlay(entry);
      afterOverlayPaint(entry, prepare);
    } else {
      entry.showTimer = global.setTimeout(() => {
        if (isLive(entry) && entry.pending) {
          showOverlay(entry);
          scheduleMount(entry);
        }
      }, Math.max(0, entry.showAt - global.performance.now()));
      prepare();
    }
  }

  function isBlockingInput() {
    if (!currentEntry) return false;
    if (currentEntry.preparing) return true;
    if (currentEntry.screen.classList.contains('hidden')) return false;
    if (currentEntry.pending || currentEntry.notice) return true;
    const overlay = document.getElementById('loading-overlay');
    return !!overlay && overlay.classList.contains('is-visible');
  }

  global.CombatStage3DEntry = {
    start,
    cancel,
    isBlockingInput,
    isPreparing: battle => currentEntry?.battle === battle && currentEntry.preparing,
    hasEntry: () => !!currentEntry,
    canMount: battle => !currentEntry || !!(
      currentEntry.allowMount && currentEntry.battle.battleInstanceId === battle?.battleInstanceId
    ),
  };

  function scheduleSpriteIdlePreload() {
    try {
      global.SpriteLoader?.scheduleIdlePreload?.();
    } catch (_) {}
  }

  function kick() {
    detachInteraction();
    ensureCombatStage3D();
  }

  function onInteraction() { kick(); }

  function onIdleWarmup() {
    kick();
    scheduleSpriteIdlePreload();
  }

  function detachInteraction() {
    global.removeEventListener('pointerdown', onInteraction, true);
    global.removeEventListener('keydown', onInteraction, true);
  }

  global.addEventListener('pointerdown', onInteraction, true);
  global.addEventListener('keydown', onInteraction, true);

  function scheduleIdle() {
    if (typeof global.requestIdleCallback === 'function') {
      global.requestIdleCallback(onIdleWarmup, { timeout: IDLE_TIMEOUT_MS });
    } else {
      global.setTimeout(onIdleWarmup, IDLE_TIMEOUT_MS);
    }
  }

  if (document.readyState === 'complete') {
    scheduleIdle();
  } else {
    global.addEventListener('load', scheduleIdle, { once: true });
  }
})(window);
