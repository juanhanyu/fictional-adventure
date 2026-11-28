/*
 * boot-loader.js — 3D 战斗舞台（three.js + js/stage3d/*）按需懒加载
 *
 * 启动阶段不再 modulepreload / 同步挂载约 2MB 的 3D 模块，改为：
 *   1) 标题页空闲时（requestIdleCallback，超时兜底）预热导入；
 *   2) 玩家首次任意交互（pointerdown / keydown）立即导入，确保进战前就绪；
 *   3) 模块自身在 window.CombatStage3D 就绪时派发 combatstage3d:ready，
 *      若此时战斗画面已显示会自动升级挂载 3D 舞台（见 combat-stage-3d.js 末尾）。
 * 对外暴露 window.ensureCombatStage3D() → Promise，供需要等待就绪的调用方使用。
 */
(function (global) {
  'use strict';

  var MODULE_URL = new URL('js/stage3d/combat-stage-3d.js?v=20261127b', document.baseURI).href;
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
