/**
 * FrameScheduler — 全局按需主时钟与权威时间倍率 / 顿帧调度器
 *
 * 设计契约：
 * 1. 双通道时钟：realDt（秒，上限 clamp 0.05 防切屏爆炸）与
 *    worldDt = realDt * slowMoScale * hitStopScale；严禁 fixedStep 60Hz。
 * 2. 单一按需 requestAnimationFrame 主循环：仅当存在至少 1 个活跃未暂停任务时运行，
 *    无活跃任务时自动停帧（零 CPU 占用）；监听 document.visibilitychange 防止后台切回大 dt 跳帧。
 * 3. 多原因慢镜（取最小 scale，clamp 0.01..1.0）与全站唯一权威顿帧控制器
 *    （统一管理定时器和 CSS 类增删，杜绝双 setTimeout 竞写）。
 */
(function (root) {
  'use strict';

  const MAX_REAL_DT = 0.05;
  const FIRST_FRAME_DT = 1 / 60;
  const MIN_SLOWMO_SCALE = 0.01;
  const MAX_SLOWMO_SCALE = 1.0;
  const DEFAULT_HITSTOP_MS = 55;
  const DEFAULT_HITSTOP_SCALE = 0.06;
  const DEFAULT_HITSTOP_CLASS = 'cb-hitstop-75';
  const DEFAULT_HITSTOP_SELECTOR = '#cb-stage-wrap, .cb-arena-root';

  /** @type {Map<string, { id: string, fn: Function, channel: 'real'|'world', priority: number, paused: boolean, seq: number, removed: boolean }>} */
  const _tasks = new Map();
  let _orderedTasks = [];
  let _dirtyOrder = false;
  let _taskSeq = 0;
  let _autoIdSeq = 0;

  let _rafId = null;
  let _inTick = false;
  let _lastFrameTs = 0;
  let _frameCount = 0;
  let _lastRealDt = 0;
  let _lastWorldDt = 0;

  /** @type {Map<string, number>} */
  const _slowMoReasons = new Map();
  let _slowMoScale = 1.0;

  let _hitStopActive = false;
  let _hitStopScale = 1.0;
  let _hitStopToken = 0;
  let _hitStopTimer = null;
  let _hitStopEndAt = 0;
  let _hitStopCssClass = '';
  let _hitStopSelector = '';
  /** @type {Set<Element>} */
  const _hitStopAppliedNodes = new Set();

  function clamp(value, min, max) {
    if (value < min) return min;
    if (value > max) return max;
    return value;
  }

  function nowPerf() {
    if (root && root.performance && typeof root.performance.now === 'function') {
      return root.performance.now();
    }
    return Date.now();
  }

  function isPageHidden() {
    return typeof document !== 'undefined' && document.hidden === true;
  }

  function hasActiveTasks() {
    for (const task of _tasks.values()) {
      if (!task.paused && !task.removed) return true;
    }
    return false;
  }

  function rebuildOrderIfNeeded() {
    if (!_dirtyOrder) return;
    _orderedTasks = Array.from(_tasks.values()).sort(function (a, b) {
      if (b.priority !== a.priority) return b.priority - a.priority;
      return a.seq - b.seq;
    });
    _dirtyOrder = false;
  }

  function getSlowMoReasonsSnapshot() {
    const out = {};
    _slowMoReasons.forEach(function (val, key) {
      out[key] = val;
    });
    return out;
  }

  function dispatchTimeScaleEvent(source, reason) {
    if (!root || typeof root.dispatchEvent !== 'function') return;
    if (typeof CustomEvent !== 'function') return;
    const detail = {
      timeScale: _slowMoScale * _hitStopScale,
      slowMoScale: _slowMoScale,
      hitStopScale: _hitStopScale,
      hitStopActive: _hitStopActive,
      reasons: getSlowMoReasonsSnapshot(),
      source: source || 'unknown',
      reason: reason == null ? null : String(reason)
    };
    try {
      root.dispatchEvent(new CustomEvent('ves:timescale', { detail: detail }));
    } catch (err) {
      if (typeof console !== 'undefined' && typeof console.error === 'function') {
        console.error('[FrameScheduler] Failed to dispatch ves:timescale:', err);
      }
    }
  }

  function scheduleNextFrame() {
    if (_rafId !== null || isPageHidden() || !hasActiveTasks()) return;
    if (root && typeof root.requestAnimationFrame === 'function') {
      _rafId = root.requestAnimationFrame(tick);
    } else if (typeof requestAnimationFrame === 'function') {
      _rafId = requestAnimationFrame(tick);
    }
  }

  function stopLoop() {
    if (_rafId !== null) {
      const handle = _rafId;
      _rafId = null;
      try {
        if (root && typeof root.cancelAnimationFrame === 'function') {
          root.cancelAnimationFrame(handle);
        } else if (typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(handle);
        }
      } catch (err) {
        // 忽略非标准环境取消句柄异常
      }
    }
    _lastFrameTs = 0;
  }

  function ensureLoop() {
    if (_inTick) return;
    if (isPageHidden() || !hasActiveTasks()) {
      stopLoop();
      return;
    }
    scheduleNextFrame();
  }

  function tick() {
    _rafId = null;

    if (isPageHidden() || !hasActiveTasks()) {
      _lastFrameTs = 0;
      return;
    }

    const nowMs = nowPerf();
    let realDt;
    if (_lastFrameTs <= 0) {
      realDt = FIRST_FRAME_DT;
    } else {
      const rawDt = (nowMs - _lastFrameTs) / 1000;
      realDt = rawDt <= 0 ? 0 : (rawDt > MAX_REAL_DT ? MAX_REAL_DT : rawDt);
    }
    _lastFrameTs = nowMs;

    const slowMoScale = _slowMoScale;
    const hitStopScale = _hitStopScale;
    const timeScale = slowMoScale * hitStopScale;
    const worldDt = realDt * timeScale;

    _frameCount += 1;
    _lastRealDt = realDt;
    _lastWorldDt = worldDt;

    const frameInfo = {
      realDt: realDt,
      worldDt: worldDt,
      timeScale: timeScale,
      slowMoScale: slowMoScale,
      hitStopScale: hitStopScale
    };

    rebuildOrderIfNeeded();
    const snapshot = _orderedTasks.slice();

    _inTick = true;
    try {
      for (let i = 0; i < snapshot.length; i++) {
        const task = snapshot[i];
        if (!task || task.removed || task.paused) continue;
        const dt = task.channel === 'real' ? realDt : worldDt;
        try {
          task.fn(dt, nowMs, frameInfo);
        } catch (err) {
          if (typeof console !== 'undefined' && typeof console.error === 'function') {
            console.error('[FrameScheduler] Task "' + task.id + '" threw an error:', err);
          }
        }
      }
    } finally {
      _inTick = false;
    }

    if (!isPageHidden() && hasActiveTasks()) {
      scheduleNextFrame();
    } else {
      _lastFrameTs = 0;
    }
  }

  /* -------------------- 任务注册 / 暂停管理 -------------------- */

  function register(id, fn, options) {
    if (typeof fn !== 'function') {
      if (typeof console !== 'undefined' && typeof console.warn === 'function') {
        console.warn('[FrameScheduler] register() requires a function callback for id:', id);
      }
      return function () { return false; };
    }

    const opts = options && typeof options === 'object' ? options : {};
    const key = (id == null || String(id).trim() === '')
      ? 'task_' + (++_autoIdSeq)
      : String(id);
    const channel = opts.channel === 'real' ? 'real' : 'world';
    const rawPriority = Number(opts.priority);
    const priority = Number.isFinite(rawPriority) ? rawPriority : 0;
    const paused = !!opts.paused;

    const existing = _tasks.get(key);
    if (existing) {
      existing.removed = true;
    }

    const task = {
      id: key,
      fn: fn,
      channel: channel,
      priority: priority,
      paused: paused,
      seq: ++_taskSeq,
      removed: false
    };

    _tasks.set(key, task);
    _dirtyOrder = true;

    if (!paused) {
      ensureLoop();
    } else if (!hasActiveTasks() && !_inTick) {
      stopLoop();
    }

    return function unregisterHandle() {
      if (_tasks.get(key) !== task) return false;
      task.removed = true;
      _tasks.delete(key);
      _dirtyOrder = true;
      if (!hasActiveTasks() && !_inTick) {
        stopLoop();
      }
      return true;
    };
  }

  function unregister(id) {
    if (id == null) return false;
    const key = String(id);
    const task = _tasks.get(key);
    if (!task) return false;
    task.removed = true;
    _tasks.delete(key);
    _dirtyOrder = true;
    if (!hasActiveTasks() && !_inTick) {
      stopLoop();
    }
    return true;
  }

  function setPaused(id, bool) {
    if (id == null) return false;
    const key = String(id);
    const task = _tasks.get(key);
    if (!task || task.removed) return false;
    const nextPaused = !!bool;
    if (task.paused === nextPaused) return true;
    task.paused = nextPaused;
    if (!nextPaused) {
      ensureLoop();
    } else if (!hasActiveTasks() && !_inTick) {
      stopLoop();
    }
    return true;
  }

  /* -------------------- 多原因慢镜控制 -------------------- */

  function recomputeSlowMoScale() {
    if (_slowMoReasons.size === 0) {
      _slowMoScale = 1.0;
      return;
    }
    let minScale = MAX_SLOWMO_SCALE;
    _slowMoReasons.forEach(function (val) {
      if (val < minScale) minScale = val;
    });
    _slowMoScale = clamp(minScale, MIN_SLOWMO_SCALE, MAX_SLOWMO_SCALE);
  }

  function normalizeReason(reason) {
    return (reason == null || reason === '') ? 'default' : String(reason);
  }

  function setSlowMo(scale, reason) {
    const key = normalizeReason(reason);
    const parsed = Number(scale);
    const clamped = Number.isFinite(parsed)
      ? clamp(parsed, MIN_SLOWMO_SCALE, MAX_SLOWMO_SCALE)
      : MAX_SLOWMO_SCALE;

    if (clamped >= MAX_SLOWMO_SCALE) {
      _slowMoReasons.delete(key);
    } else {
      _slowMoReasons.set(key, clamped);
    }

    recomputeSlowMoScale();
    dispatchTimeScaleEvent('slowMo', key);
    return _slowMoScale;
  }

  function clearSlowMo(reason) {
    const key = normalizeReason(reason);
    _slowMoReasons.delete(key);
    recomputeSlowMoScale();
    dispatchTimeScaleEvent('slowMo', key);
    return _slowMoScale;
  }

  /* -------------------- 唯一权威顿帧控制器 -------------------- */

  function queryTargetNodes(selector) {
    if (typeof document === 'undefined' || !selector) return [];
    try {
      return Array.prototype.slice.call(document.querySelectorAll(selector));
    } catch (err) {
      if (typeof console !== 'undefined' && typeof console.warn === 'function') {
        console.warn('[FrameScheduler] Invalid hitStop targetSelector:', selector, err);
      }
      return [];
    }
  }

  function removeHitStopCss(cssClass, selector, appliedNodes) {
    if (!cssClass) return;
    if (appliedNodes && typeof appliedNodes.forEach === 'function') {
      appliedNodes.forEach(function (node) {
        if (node && node.classList) {
          node.classList.remove(cssClass);
        }
      });
    }
    const currentNodes = queryTargetNodes(selector);
    for (let i = 0; i < currentNodes.length; i++) {
      const node = currentNodes[i];
      if (node && node.classList) {
        node.classList.remove(cssClass);
      }
    }
  }

  function applyHitStopCss(cssClass, selector) {
    if (!cssClass) return;
    const nodes = queryTargetNodes(selector);
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (node && node.classList) {
        node.classList.add(cssClass);
        _hitStopAppliedNodes.add(node);
      }
    }
  }

  function finishHitStop(source, shouldEmit) {
    const prevCss = _hitStopCssClass;
    const prevSel = _hitStopSelector;
    const prevNodes = Array.from(_hitStopAppliedNodes);
    const wasActive = _hitStopActive || _hitStopScale !== 1.0;

    if (_hitStopTimer !== null) {
      clearTimeout(_hitStopTimer);
      _hitStopTimer = null;
    }

    _hitStopActive = false;
    _hitStopScale = 1.0;
    _hitStopEndAt = 0;
    _hitStopCssClass = '';
    _hitStopSelector = '';
    _hitStopAppliedNodes.clear();

    removeHitStopCss(prevCss, prevSel, prevNodes);

    if (shouldEmit && wasActive) {
      dispatchTimeScaleEvent('hitStop', source || 'clear');
    }
  }

  function triggerHitStop(durationMs, scale, opts) {
    const options = opts && typeof opts === 'object' ? opts : {};
    const rawDuration = durationMs === undefined ? DEFAULT_HITSTOP_MS : Number(durationMs);

    if (!Number.isFinite(rawDuration) || rawDuration <= 0) {
      clearHitStop();
      return false;
    }

    const dur = Math.min(rawDuration, 5000);
    const rawScale = scale === undefined ? DEFAULT_HITSTOP_SCALE : Number(scale);
    const nextScale = Number.isFinite(rawScale)
      ? clamp(rawScale, 0, 1.0)
      : DEFAULT_HITSTOP_SCALE;

    const cssClass = options.cssClass === false
      ? ''
      : (typeof options.cssClass === 'string' && options.cssClass.trim()
        ? options.cssClass.trim()
        : DEFAULT_HITSTOP_CLASS);
    const targetSelector = (typeof options.targetSelector === 'string' && options.targetSelector.trim())
      ? options.targetSelector.trim()
      : DEFAULT_HITSTOP_SELECTOR;

    // 先清旧定时器并递增代际令牌，彻底杜绝双 setTimeout 竞写同一 CSS 类
    if (_hitStopTimer !== null) {
      clearTimeout(_hitStopTimer);
      _hitStopTimer = null;
    }
    _hitStopToken += 1;
    const token = _hitStopToken;

    // 若 CSS 类或目标选择器变更，先清净旧类；若相同则直接无缝续期防闪烁
    if (_hitStopCssClass && (_hitStopCssClass !== cssClass || _hitStopSelector !== targetSelector)) {
      const prevNodes = Array.from(_hitStopAppliedNodes);
      _hitStopAppliedNodes.clear();
      removeHitStopCss(_hitStopCssClass, _hitStopSelector, prevNodes);
    }

    _hitStopActive = true;
    _hitStopScale = nextScale;
    _hitStopEndAt = nowPerf() + dur;
    _hitStopCssClass = cssClass;
    _hitStopSelector = targetSelector;
    applyHitStopCss(cssClass, targetSelector);

    dispatchTimeScaleEvent('hitStop', 'trigger');

    _hitStopTimer = setTimeout(function () {
      if (token !== _hitStopToken) return;
      _hitStopTimer = null;
      finishHitStop('timeout', true);
    }, dur);

    return true;
  }

  function clearHitStop() {
    _hitStopToken += 1;
    finishHitStop('clear', true);
  }

  /* -------------------- 状态查询与 F9 调试快照 -------------------- */

  function getTimeScale() {
    return _slowMoScale * _hitStopScale;
  }

  function getSlowMoScale() {
    return _slowMoScale;
  }

  function isHitStopActive() {
    return _hitStopActive;
  }

  function getDebugInfo() {
    rebuildOrderIfNeeded();
    const activeTasks = [];
    const allTasks = [];
    for (let i = 0; i < _orderedTasks.length; i++) {
      const task = _orderedTasks[i];
      if (!task || task.removed) continue;
      allTasks.push({
        id: task.id,
        channel: task.channel,
        priority: task.priority,
        paused: task.paused
      });
      if (!task.paused) {
        activeTasks.push({
          id: task.id,
          channel: task.channel,
          priority: task.priority
        });
      }
    }

    const hitStopRemainingMs = _hitStopActive
      ? Math.max(0, Math.round(_hitStopEndAt - nowPerf()))
      : 0;

    return {
      running: _rafId !== null || _inTick,
      hidden: isPageHidden(),
      frameCount: _frameCount,
      lastRealDt: _lastRealDt,
      lastWorldDt: _lastWorldDt,
      timeScale: _slowMoScale * _hitStopScale,
      slowMoScale: _slowMoScale,
      hitStopScale: _hitStopScale,
      hitStopActive: _hitStopActive,
      hitStopRemainingMs: hitStopRemainingMs,
      hitStopCssClass: _hitStopActive ? (_hitStopCssClass || null) : null,
      hitStopSelector: _hitStopActive ? (_hitStopSelector || null) : null,
      slowMoReasons: getSlowMoReasonsSnapshot(),
      activeTaskCount: activeTasks.length,
      totalTaskCount: allTasks.length,
      activeTasks: activeTasks,
      tasks: allTasks
    };
  }

  /* -------------------- 页面可见性防跳帧守卫 -------------------- */

  function onVisibilityChange() {
    if (isPageHidden()) {
      stopLoop();
    } else {
      _lastFrameTs = 0;
      if (hasActiveTasks()) {
        ensureLoop();
      }
    }
  }

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', onVisibilityChange);
  }

  /* -------------------- 导出公开 API -------------------- */

  const FrameScheduler = {
    register: register,
    unregister: unregister,
    setPaused: setPaused,
    setSlowMo: setSlowMo,
    clearSlowMo: clearSlowMo,
    triggerHitStop: triggerHitStop,
    clearHitStop: clearHitStop,
    getTimeScale: getTimeScale,
    getSlowMoScale: getSlowMoScale,
    isHitStopActive: isHitStopActive,
    getDebugInfo: getDebugInfo
  };

  if (root) {
    root.FrameScheduler = FrameScheduler;
  }
})(typeof window !== 'undefined' ? window : globalThis);
