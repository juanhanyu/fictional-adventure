/**
 * 分层输入焦点栈与改键路由（零依赖 IIFE）
 * - 单一 window 捕获阶段 keydown 总入口，按显式优先级降序分发
 * - 保护原生可编辑控件（INPUT / TEXTAREA / SELECT / contenteditable），严禁吞掉打字、方向键与退格
 * - 保障 AI_DRAWER_EDITABLE(80) > MODAL_ESCAPE(70) > COMBAT_PRISM(60)，杜绝 AI 抽屉 Escape 穿透
 * - 改键持久化统一落受管键 ojousama_keybinds_v1（优先 StorageAdapter，回退 localStorage）
 */
(function (global) {
  'use strict';

  if (!global) return;
  if (global.InputRouter && global.InputRouter.__installed) return;

  /* ==================== 1. 优先级常量表 ==================== */

  var PRIORITY = Object.freeze({
    DESKTOP_SHELL: 100,
    TIMING_RING: 90,
    AI_DRAWER_EDITABLE: 80,
    MODAL_ESCAPE: 70,
    COMBAT_PRISM: 60,
    VN_STAGE: 50,
    RAISING: 45,
    TITLE: 40
  });

  var KEYBINDS_STORAGE_KEY = 'ojousama_keybinds_v1';
  var FORBIDDEN_KEYS = Object.freeze({
    __proto__: true,
    constructor: true,
    prototype: true
  });

  /* ==================== 2. 内部状态 ==================== */

  var layersById = Object.create(null);
  var sortedLayersCache = null;
  var registerSeq = 0;
  var memoryKeybinds = Object.create(null);

  function logError(message, err) {
    try {
      if (typeof console !== 'undefined' && typeof console.error === 'function') {
        console.error('[InputRouter] ' + message, err);
      }
    } catch (e) {}
  }

  function logWarn(message) {
    try {
      if (typeof console !== 'undefined' && typeof console.warn === 'function') {
        console.warn('[InputRouter] ' + message);
      }
    } catch (e) {}
  }

  /* ==================== 3. 可编辑目标精准识别 ==================== */

  function isEditableTarget(target) {
    if (!target || typeof target !== 'object') return false;

    var el = target;
    if (el.nodeType === 3) {
      el = el.parentElement || el.parentNode || null;
    }
    if (!el || (el.nodeType !== undefined && el.nodeType !== 1)) {
      return false;
    }

    var tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      return true;
    }

    if (el.isContentEditable === true) {
      return true;
    }

    var cur = el;
    while (cur && (cur.nodeType === undefined || cur.nodeType === 1)) {
      if (cur.isContentEditable === true) {
        return true;
      }
      if (typeof cur.getAttribute === 'function') {
        var ceAttr = cur.getAttribute('contenteditable');
        if (ceAttr !== null && ceAttr !== undefined) {
          var ceNorm = String(ceAttr).trim().toLowerCase();
          if (ceNorm === 'false') return false;
          if (ceNorm === '' || ceNorm === 'true' || ceNorm === 'plaintext-only') {
            return true;
          }
        }
      } else if (typeof cur.contentEditable === 'string') {
        var ceProp = cur.contentEditable.trim().toLowerCase();
        if (ceProp === 'false') return false;
        if (ceProp === '' || ceProp === 'true' || ceProp === 'plaintext-only') {
          return true;
        }
      }
      cur = cur.parentElement || null;
    }

    return false;
  }

  function isEventTargetEditable(ev) {
    if (!ev) return false;
    var target = ev.target || null;
    if (isEditableTarget(target)) return true;
    if (target && target.shadowRoot && typeof ev.composedPath === 'function') {
      try {
        var path = ev.composedPath();
        if (path && path.length > 0 && path[0] !== target) {
          return isEditableTarget(path[0]);
        }
      } catch (e) {}
    }
    return false;
  }

  /* ==================== 4. 改键持久化（受管键 ojousama_keybinds_v1） ==================== */

  function isThenable(val) {
    return !!(val && (typeof val === 'object' || typeof val === 'function') && typeof val.then === 'function');
  }

  function isSafeActionKey(action) {
    return typeof action === 'string' && action.trim().length > 0 && !FORBIDDEN_KEYS[action];
  }

  function sanitizeKeybindMap(rawObj) {
    var clean = {};
    if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) {
      return clean;
    }
    var keys = Object.keys(rawObj);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (!isSafeActionKey(k)) continue;
      var v = rawObj[k];
      if (typeof v === 'string') {
        var trimmed = v.trim();
        if (trimmed) {
          clean[k] = trimmed;
        }
      }
    }
    return clean;
  }

  function parseKeybindsRaw(raw) {
    if (raw === null || raw === undefined || raw === '') return {};
    if (typeof raw === 'object') {
      return sanitizeKeybindMap(raw);
    }
    if (typeof raw === 'string') {
      try {
        return sanitizeKeybindMap(JSON.parse(raw));
      } catch (e) {
        return {};
      }
    }
    return {};
  }

  function clonePlainObject(src) {
    var out = {};
    if (!src) return out;
    var keys = Object.keys(src);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (isSafeActionKey(k)) {
        out[k] = src[k];
      }
    }
    return out;
  }

  function syncMemoryKeybinds(map) {
    var next = Object.create(null);
    var keys = Object.keys(map);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (isSafeActionKey(k)) {
        next[k] = map[k];
      }
    }
    memoryKeybinds = next;
  }

  function readStoredKeybinds() {
    var sa = global.StorageAdapter;
    if (sa && typeof sa === 'object') {
      try {
        if (typeof sa.getJSON === 'function') {
          var jsonVal = sa.getJSON(KEYBINDS_STORAGE_KEY, null);
          if (!isThenable(jsonVal)) {
            var parsedFromJson = parseKeybindsRaw(jsonVal);
            syncMemoryKeybinds(parsedFromJson);
            return parsedFromJson;
          }
        }
        if (typeof sa.getItem === 'function') {
          var itemVal = sa.getItem(KEYBINDS_STORAGE_KEY);
          if (!isThenable(itemVal)) {
            var parsedFromItem = parseKeybindsRaw(itemVal);
            syncMemoryKeybinds(parsedFromItem);
            return parsedFromItem;
          }
        }
        if (typeof sa.get === 'function') {
          var getVal = sa.get(KEYBINDS_STORAGE_KEY);
          if (!isThenable(getVal)) {
            var parsedFromGet = parseKeybindsRaw(getVal);
            syncMemoryKeybinds(parsedFromGet);
            return parsedFromGet;
          }
        }
      } catch (e) {}
    }

    try {
      if (global.localStorage && typeof global.localStorage.getItem === 'function') {
        var lsRaw = global.localStorage.getItem(KEYBINDS_STORAGE_KEY);
        var parsedFromLs = parseKeybindsRaw(lsRaw);
        syncMemoryKeybinds(parsedFromLs);
        return parsedFromLs;
      }
    } catch (e) {}

    return clonePlainObject(memoryKeybinds);
  }

  function writeStoredKeybinds(map) {
    var clean = sanitizeKeybindMap(map);
    syncMemoryKeybinds(clean);

    var sa = global.StorageAdapter;
    if (sa && typeof sa === 'object') {
      try {
        if (typeof sa.setJSON === 'function') {
          sa.setJSON(KEYBINDS_STORAGE_KEY, clean);
          return true;
        }
        if (typeof sa.setItem === 'function') {
          sa.setItem(KEYBINDS_STORAGE_KEY, JSON.stringify(clean));
          return true;
        }
        if (typeof sa.set === 'function') {
          sa.set(KEYBINDS_STORAGE_KEY, JSON.stringify(clean));
          return true;
        }
      } catch (e) {}
    }

    try {
      if (global.localStorage && typeof global.localStorage.setItem === 'function') {
        global.localStorage.setItem(KEYBINDS_STORAGE_KEY, JSON.stringify(clean));
        return true;
      }
    } catch (e) {}

    return false;
  }

  function removeStoredKeybinds() {
    memoryKeybinds = Object.create(null);

    var sa = global.StorageAdapter;
    if (sa && typeof sa === 'object') {
      try {
        if (typeof sa.removeItem === 'function') {
          sa.removeItem(KEYBINDS_STORAGE_KEY);
          return true;
        }
        if (typeof sa.remove === 'function') {
          sa.remove(KEYBINDS_STORAGE_KEY);
          return true;
        }
        if (typeof sa.delete === 'function') {
          sa.delete(KEYBINDS_STORAGE_KEY);
          return true;
        }
        if (typeof sa.del === 'function') {
          sa.del(KEYBINDS_STORAGE_KEY);
          return true;
        }
        if (typeof sa.setJSON === 'function') {
          sa.setJSON(KEYBINDS_STORAGE_KEY, {});
          return true;
        }
        if (typeof sa.setItem === 'function') {
          sa.setItem(KEYBINDS_STORAGE_KEY, '{}');
          return true;
        }
      } catch (e) {}
    }

    try {
      if (global.localStorage && typeof global.localStorage.removeItem === 'function') {
        global.localStorage.removeItem(KEYBINDS_STORAGE_KEY);
        return true;
      }
    } catch (e) {}

    return false;
  }

  function emitKeybindsChange(detail) {
    try {
      if (typeof global.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        global.dispatchEvent(new CustomEvent('inputrouter:keybindschange', { detail: detail }));
      }
    } catch (e) {}
  }

  function getKeybind(action, fallbackCode) {
    var fallback = fallbackCode !== undefined ? fallbackCode : null;
    if (!isSafeActionKey(action)) return fallback;
    var map = readStoredKeybinds();
    if (Object.prototype.hasOwnProperty.call(map, action) && typeof map[action] === 'string' && map[action]) {
      return map[action];
    }
    return fallback;
  }

  function setKeybind(action, code) {
    if (!isSafeActionKey(action)) return false;
    var map = readStoredKeybinds();
    if (code === null || code === undefined || code === '') {
      delete map[action];
    } else if (typeof code === 'string') {
      var trimmed = code.trim();
      if (!trimmed) {
        delete map[action];
      } else {
        map[action] = trimmed;
      }
    } else {
      return false;
    }
    writeStoredKeybinds(map);
    emitKeybindsChange({
      action: action,
      code: Object.prototype.hasOwnProperty.call(map, action) ? map[action] : null,
      reset: false,
      keybinds: clonePlainObject(map)
    });
    return true;
  }

  function resetKeybinds() {
    removeStoredKeybinds();
    emitKeybindsChange({
      action: null,
      code: null,
      reset: true,
      keybinds: {}
    });
    return {};
  }

  function getAllKeybinds() {
    return clonePlainObject(readStoredKeybinds());
  }

  function matchesKeybind(ev, action, fallbackCode) {
    if (!ev) return false;
    var bound = getKeybind(action, fallbackCode);
    if (!bound) return false;
    if (typeof ev.code === 'string' && ev.code === bound) return true;
    if (typeof ev.key === 'string') {
      if (ev.key === bound) return true;
      if (bound.length === 1 && ev.key.length === 1 && ev.key.toLowerCase() === bound.toLowerCase()) {
        return true;
      }
      if (!ev.code && bound.indexOf('Key') === 0 && bound.length === 4 && ev.key.length === 1) {
        if (ev.key.toUpperCase() === bound.charAt(3).toUpperCase()) {
          return true;
        }
      }
    }
    return false;
  }

  /* ==================== 5. 焦点层注册与优先级排序 ==================== */

  function getSortedLayers() {
    if (sortedLayersCache) return sortedLayersCache;
    var list = [];
    var ids = Object.keys(layersById);
    for (var i = 0; i < ids.length; i++) {
      var entry = layersById[ids[i]];
      if (entry) list.push(entry);
    }
    list.sort(function (a, b) {
      if (b.priority !== a.priority) {
        return b.priority - a.priority;
      }
      return b.seq - a.seq;
    });
    sortedLayersCache = list;
    return list;
  }

  function defaultIsActive() {
    return true;
  }

  function register(id, options) {
    if (typeof id !== 'string' || !id.trim()) {
      logWarn('register() requires a non-empty string id.');
      return function noopUnregister() { return false; };
    }
    var opts = options && typeof options === 'object' ? options : null;
    if (!opts || typeof opts.handler !== 'function') {
      logWarn('register("' + id + '") requires options.handler function.');
      return function noopUnregister() { return false; };
    }

    var priority = (typeof opts.priority === 'number' && isFinite(opts.priority))
      ? opts.priority
      : PRIORITY.TITLE;
    var isActiveFn = typeof opts.isActive === 'function'
      ? opts.isActive
      : (typeof opts.isActive === 'boolean'
          ? (function (val) { return function () { return val; }; })(opts.isActive)
          : defaultIsActive);

    var entry = {
      id: id,
      priority: priority,
      isActive: isActiveFn,
      handler: opts.handler,
      allowEditable: Boolean(opts.allowEditable),
      allowEscapeInEditable: Boolean(
        opts.allowEscapeInEditable || opts.allowEditableEscape || opts.allowEscape
      ),
      seq: ++registerSeq
    };

    layersById[id] = entry;
    sortedLayersCache = null;

    return function unregisterEntry() {
      if (layersById[id] === entry) {
        delete layersById[id];
        sortedLayersCache = null;
        return true;
      }
      return false;
    };
  }

  function unregister(id) {
    if (typeof id !== 'string' || !layersById[id]) return false;
    delete layersById[id];
    sortedLayersCache = null;
    return true;
  }

  /* ==================== 6. 单一捕获分发总入口 ==================== */

  function onKeyDown(ev) {
    if (!ev) return;

    var editable = isEventTargetEditable(ev);
    var isEscape = ev.key === 'Escape' || ev.key === 'Esc';
    var isComposing = Boolean(ev.isComposing || ev.keyCode === 229);
    var snapshot = getSortedLayers().slice();

    for (var i = 0; i < snapshot.length; i++) {
      var layer = snapshot[i];
      if (!layer || layersById[layer.id] !== layer) continue;

      if (editable && !layer.allowEditable && !(isEscape && layer.allowEscapeInEditable)) {
        continue;
      }

      var active = false;
      try {
        active = Boolean(layer.isActive(ev));
      } catch (err) {
        logError('isActive() threw in layer "' + layer.id + '":', err);
        continue;
      }
      if (!active) continue;

      var consumedFlag = false;
      var shouldStopImmediate = true;
      var ctx = {
        id: layer.id,
        priority: layer.priority,
        editable: editable,
        isEditable: editable,
        isEscape: isEscape,
        isComposing: isComposing,
        consumed: false,
        consume: function (consumeOpts) {
          consumedFlag = true;
          ctx.consumed = true;
          if (consumeOpts && consumeOpts.preventDefault && typeof ev.preventDefault === 'function') {
            ev.preventDefault();
          }
          if (consumeOpts && consumeOpts.stopImmediatePropagation === false) {
            shouldStopImmediate = false;
          }
        },
        getKeybind: getKeybind,
        matchesKeybind: matchesKeybind
      };

      var result;
      try {
        result = layer.handler(ev, ctx);
      } catch (err) {
        logError('handler() threw in layer "' + layer.id + '":', err);
        continue;
      }

      var consumed = (
        result === true ||
        consumedFlag ||
        ctx.consumed === true ||
        (Boolean(ev.defaultPrevented) && Boolean(ev.__inputRouterConsumed))
      );

      if (consumed) {
        try {
          ev.__inputRouterConsumed = true;
          ev.__inputRouterLayer = layer.id;
        } catch (e) {}

        if (shouldStopImmediate) {
          if (typeof ev.stopImmediatePropagation === 'function') {
            ev.stopImmediatePropagation();
          } else if (typeof ev.stopPropagation === 'function') {
            ev.stopPropagation();
          }
        }
        break;
      }
    }
  }

  /* ==================== 7. 调试快照（供 F9 调试台实时观测） ==================== */

  function createFallbackProbe() {
    var activeEl = null;
    try {
      if (typeof document !== 'undefined' && document) {
        activeEl = document.activeElement || null;
      }
    } catch (e) {}
    return {
      type: 'keydown',
      key: '',
      code: '',
      target: activeEl,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      shiftKey: false,
      isComposing: false,
      defaultPrevented: false
    };
  }

  function getStackSnapshot(probeEvent) {
    var list = getSortedLayers();
    var out = [];
    var fallbackProbe = null;

    for (var i = 0; i < list.length; i++) {
      var layer = list[i];
      var active = false;
      try {
        active = Boolean(layer.isActive(probeEvent));
      } catch (err) {
        if (probeEvent === undefined) {
          try {
            if (!fallbackProbe) fallbackProbe = createFallbackProbe();
            active = Boolean(layer.isActive(fallbackProbe));
          } catch (err2) {
            active = false;
          }
        } else {
          active = false;
        }
      }

      out.push({
        id: layer.id,
        priority: layer.priority,
        active: active,
        allowEditable: layer.allowEditable,
        allowEscapeInEditable: layer.allowEscapeInEditable,
        order: layer.seq
      });
    }
    return out;
  }

  /* ==================== 8. 安装捕获监听并挂载全局 ==================== */

  if (typeof global.addEventListener === 'function') {
    global.addEventListener('keydown', onKeyDown, true);
  }

  var InputRouter = Object.freeze({
    __installed: true,
    STORAGE_KEY: KEYBINDS_STORAGE_KEY,
    PRIORITY: PRIORITY,
    isEditableTarget: isEditableTarget,
    register: register,
    unregister: unregister,
    getKeybind: getKeybind,
    setKeybind: setKeybind,
    resetKeybinds: resetKeybinds,
    getAllKeybinds: getAllKeybinds,
    matchesKeybind: matchesKeybind,
    getStackSnapshot: getStackSnapshot
  });

  global.InputRouter = InputRouter;
})(typeof window !== 'undefined' ? window : globalThis);
