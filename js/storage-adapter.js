/**
 * 《转生千金～到了异世界就要悠闲地生活》
 * 统一同步存储适配器 (js/storage-adapter.js)
 *
 * 职责：
 * 1. 100% 同步读写语义 + 内存通写缓存（底层主写保持 localStorage，完全兼容 desktop-shell.js Tauri 镜像与旧档）
 * 2. 受管存储键白名单（ojousama_ / vn_ / ves_ / combat_ / codex_）
 * 3. FNV-1a 32-bit 校验和、v2 存档封装与旧版 v1 裸 JSON 兼容、${key}__bak 备份与损坏自动回退
 * 4. 音频与偏好单源收口（ojousama_settings_v1），一次性合并旧独立音量/静音键与 ojousama_vn_prefs_v1 音频字段
 * 5. Tauri 水合完成（indie:hydrated / indie:saves-hydrated）缓存刷新与事件派发（ves:storage-refreshed / ves:settingschange）
 * 6. 提供受管键、总字节数、备份键与封装状态诊断（供 F9 调试台读取）
 *
 * 导出：window.StorageAdapter
 */
(function (root) {
  'use strict';

  var MANAGED_PREFIXES = ['ojousama_', 'vn_', 'ves_', 'combat_', 'codex_'];
  var BACKUP_SUFFIX = '__bak';
  var DEFAULT_SCHEMA_VERSION = 2;

  var SETTINGS_KEY = 'ojousama_settings_v1';
  var VN_PREFS_KEY = 'ojousama_vn_prefs_v1';

  var LEGACY_AUDIO_KEYS = {
    MUTED: 'ojousama_muted',
    BGM_MUTED: 'ojousama_bgm_muted',
    MUSIC_VOL: 'ojousama_music_vol',
    SFX_VOL: 'ojousama_sfx_vol',
    VOICE_VOL: 'ojousama_voice_vol',
    VOICE_ENABLED: 'ojousama_voice_enabled',
    VOICE_AUTO_WAIT: 'ojousama_voice_auto_wait',
    VOICE_INTERRUPT: 'ojousama_voice_interrupt'
  };

  var DEFAULT_SETTINGS = {
    bgm: 0.5,
    sfx: 0.65,
    voiceVol: 0.90,
    voiceEnabled: true,
    voiceAutoWait: true,
    voiceInterrupt: true,
    muted: false,
    bgmMuted: false,
    bright: 1
  };

  var memCache = Object.create(null);
  var settingsCache = null;
  var legacyAudioMigrated = false;
  var lastError = null;
  var errorCount = 0;
  var memoryFallbackWrites = 0;

  /* ==================== 内部工具 ==================== */

  function hasOwn(obj, prop) {
    return Object.prototype.hasOwnProperty.call(obj, prop);
  }

  function getEventTarget() {
    if (typeof window !== 'undefined' && window) return window;
    return root;
  }

  function safeLocalStorage() {
    try {
      var target = getEventTarget();
      var ls = (target && target.localStorage) || (root && root.localStorage);
      if (
        ls &&
        typeof ls.getItem === 'function' &&
        typeof ls.setItem === 'function' &&
        typeof ls.removeItem === 'function'
      ) {
        return ls;
      }
    } catch (e) {
      recordError('access', 'localStorage', e);
    }
    return null;
  }

  function recordError(op, key, err) {
    errorCount += 1;
    lastError = {
      op: op,
      key: key || '',
      name: (err && err.name) || 'Error',
      message: (err && err.message) || String(err || 'unknown'),
      at: Date.now()
    };
  }

  function isQuotaError(err) {
    if (!err) return false;
    var name = String(err.name || '');
    var code = err.code;
    var msg = String(err.message || '');
    return (
      name === 'QuotaExceededError' ||
      name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      code === 22 ||
      code === 1014 ||
      /quota/i.test(msg)
    );
  }

  function clamp01(val, fallback) {
    var n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    if (n < 0) return 0;
    if (n > 1) return 1;
    return n;
  }

  function parseLegacyFloat(raw) {
    if (raw === null || raw === undefined || raw === '') return null;
    var n = parseFloat(raw);
    if (!Number.isFinite(n)) return null;
    return clamp01(n, null);
  }

  function parseLegacyBoolDefaultFalse(raw) {
    if (raw === null || raw === undefined || raw === '') return null;
    return raw === '1' || raw === 'true';
  }

  function parseLegacyBoolDefaultTrue(raw) {
    if (raw === null || raw === undefined || raw === '') return null;
    return raw !== '0' && raw !== 'false';
  }

  function utf8ByteLength(str) {
    var s = String(str == null ? '' : str);
    var bytes = 0;
    for (var i = 0; i < s.length; i++) {
      var code = s.charCodeAt(i);
      if (code <= 0x7f) {
        bytes += 1;
      } else if (code <= 0x7ff) {
        bytes += 2;
      } else if (code >= 0xd800 && code <= 0xdbff) {
        // UTF-16 代理对占 4 字节 UTF-8
        bytes += 4;
        i += 1;
      } else {
        bytes += 3;
      }
    }
    return bytes;
  }

  function dispatchGlobalEvent(name, detail) {
    try {
      var target = getEventTarget();
      if (!target || typeof target.dispatchEvent !== 'function') {
        return false;
      }
      var ev;
      var CustomEventCtor =
        (typeof target.CustomEvent === 'function' && target.CustomEvent) ||
        (typeof CustomEvent === 'function' && CustomEvent) ||
        null;
      if (CustomEventCtor) {
        ev = new CustomEventCtor(name, { detail: detail });
      } else if (typeof document !== 'undefined' && document && typeof document.createEvent === 'function') {
        ev = document.createEvent('CustomEvent');
        ev.initCustomEvent(name, false, false, detail);
      } else {
        ev = { type: name, detail: detail };
      }
      target.dispatchEvent(ev);
      return true;
    } catch (e) {
      recordError('dispatchEvent', name, e);
      return false;
    }
  }

  function clonePublicSettings(obj) {
    var out = {};
    var keys = Object.keys(obj || {});
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k === '_audioMigrated') continue;
      out[k] = obj[k];
    }
    return out;
  }

  /* ==================== 1. 受管前缀白名单 ==================== */

  function isManagedKey(key) {
    if (typeof key !== 'string' || !key) return false;
    for (var i = 0; i < MANAGED_PREFIXES.length; i++) {
      if (key.indexOf(MANAGED_PREFIXES[i]) === 0) return true;
    }
    return false;
  }

  /* ==================== 2. 同步读写与通写缓存 ==================== */

  function rawSetToLocalStorage(k, strVal) {
    var ls = safeLocalStorage();
    if (!ls) {
      return { ok: false, unavailable: true, quotaExceeded: false, error: 'storage-unavailable' };
    }
    try {
      ls.setItem(k, strVal);
      return { ok: true, unavailable: false, quotaExceeded: false, error: null };
    } catch (e) {
      recordError('setItem', k, e);
      return {
        ok: false,
        unavailable: false,
        quotaExceeded: isQuotaError(e),
        error: (e && e.name ? e.name + ': ' : '') + ((e && e.message) || String(e))
      };
    }
  }

  function getItem(key) {
    if (key === null || key === undefined) return null;
    var k = String(key);
    if (hasOwn(memCache, k)) {
      return memCache[k];
    }
    var ls = safeLocalStorage();
    if (!ls) return null;
    try {
      var val = ls.getItem(k);
      var out = val === undefined || val === null ? null : String(val);
      memCache[k] = out;
      return out;
    } catch (e) {
      recordError('getItem', k, e);
      return null;
    }
  }

  function setItem(key, val) {
    if (key === null || key === undefined) return false;
    var k = String(key);
    var strVal = String(val);
    var res = rawSetToLocalStorage(k, strVal);
    if (res.ok) {
      memCache[k] = strVal;
      if (k === SETTINGS_KEY) settingsCache = null;
      return true;
    }
    if (res.unavailable || !res.quotaExceeded) {
      // 隐私模式或受限环境降级到会话内内存缓存，避免运行期崩溃
      memCache[k] = strVal;
      memoryFallbackWrites += 1;
      if (k === SETTINGS_KEY) settingsCache = null;
    }
    return false;
  }

  function removeItem(key) {
    if (key === null || key === undefined) return false;
    var k = String(key);
    delete memCache[k];
    if (k === SETTINGS_KEY) settingsCache = null;
    var ls = safeLocalStorage();
    if (!ls) return true;
    try {
      ls.removeItem(k);
      return true;
    } catch (e) {
      recordError('removeItem', k, e);
      return false;
    }
  }

  function getJSON(key, fallback) {
    var defaultVal = arguments.length >= 2 && fallback !== undefined ? fallback : null;
    var raw = getItem(key);
    if (raw === null || raw === '') return defaultVal;
    try {
      var parsed = JSON.parse(raw);
      return parsed === undefined ? defaultVal : parsed;
    } catch (e) {
      recordError('getJSON', String(key || ''), e);
      return defaultVal;
    }
  }

  function setJSON(key, obj) {
    try {
      var serialized = JSON.stringify(obj);
      if (typeof serialized !== 'string') return false;
      return setItem(key, serialized);
    } catch (e) {
      recordError('setJSON', String(key || ''), e);
      return false;
    }
  }

  /* ==================== 3. 校验和与版本化封装 ==================== */

  function checksum(str) {
    var s = String(str == null ? '' : str);
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return ('00000000' + (h >>> 0).toString(16)).slice(-8);
  }

  function packEnvelope(payload, schemaVersion) {
    var ver =
      schemaVersion === undefined || schemaVersion === null
        ? DEFAULT_SCHEMA_VERSION
        : Number(schemaVersion);
    if (!Number.isFinite(ver) || ver < 1) {
      ver = DEFAULT_SCHEMA_VERSION;
    }
    var normalizedPayload = payload === undefined ? null : payload;
    var payloadJson = JSON.stringify(normalizedPayload);
    if (typeof payloadJson !== 'string') {
      throw new Error('payload-unserializable');
    }
    return {
      __vesEnvelope: true,
      schemaVersion: ver,
      savedAt: Date.now(),
      checksum: checksum(payloadJson),
      payload: normalizedPayload
    };
  }

  function unpackEnvelope(rawStr, migrateFn) {
    if (rawStr === null || rawStr === undefined || rawStr === '') {
      return {
        ok: false,
        data: null,
        version: 0,
        corrupted: false,
        error: 'empty'
      };
    }

    var parsed;
    if (typeof rawStr === 'string') {
      try {
        parsed = JSON.parse(rawStr);
      } catch (e) {
        return {
          ok: false,
          data: null,
          version: 0,
          corrupted: true,
          error: 'invalid-json: ' + ((e && e.message) || String(e))
        };
      }
    } else if (typeof rawStr === 'object') {
      parsed = rawStr;
    } else {
      return {
        ok: false,
        data: null,
        version: 0,
        corrupted: true,
        error: 'invalid-input-type'
      };
    }

    var version = 1;
    var data = parsed;

    if (parsed && typeof parsed === 'object' && parsed.__vesEnvelope === true) {
      var sv = parsed.schemaVersion;
      if (typeof sv !== 'number' || !Number.isFinite(sv) || sv < 1) {
        return {
          ok: false,
          data: null,
          version: 0,
          corrupted: true,
          error: 'invalid-schema-version'
        };
      }
      if (typeof parsed.checksum !== 'string' || !parsed.checksum) {
        return {
          ok: false,
          data: null,
          version: sv,
          corrupted: true,
          error: 'missing-checksum'
        };
      }
      if (!hasOwn(parsed, 'payload')) {
        return {
          ok: false,
          data: null,
          version: sv,
          corrupted: true,
          error: 'missing-payload'
        };
      }
      var serializedPayload;
      try {
        serializedPayload = JSON.stringify(parsed.payload);
      } catch (serErr) {
        return {
          ok: false,
          data: null,
          version: sv,
          corrupted: true,
          error: 'payload-unserializable'
        };
      }
      if (typeof serializedPayload !== 'string') {
        return {
          ok: false,
          data: null,
          version: sv,
          corrupted: true,
          error: 'invalid-payload'
        };
      }
      var expected = checksum(serializedPayload);
      if (expected !== parsed.checksum) {
        return {
          ok: false,
          data: null,
          version: sv,
          corrupted: true,
          error: 'checksum-mismatch'
        };
      }
      version = sv;
      data = parsed.payload;
    }

    if (typeof migrateFn === 'function') {
      try {
        data = migrateFn(data, version);
      } catch (migErr) {
        return {
          ok: false,
          data: null,
          version: version,
          corrupted: false,
          error: 'migrate-failed: ' + ((migErr && migErr.message) || String(migErr))
        };
      }
    }

    return {
      ok: true,
      data: data,
      version: version,
      corrupted: false,
      error: null
    };
  }

  function writeVersioned(key, payload, schemaVersion) {
    var k = String(key || '');
    if (!k) {
      return {
        ok: false,
        backedUp: false,
        retriedWithoutBackup: false,
        error: 'invalid-key'
      };
    }

    var ver =
      schemaVersion === undefined || schemaVersion === null
        ? DEFAULT_SCHEMA_VERSION
        : schemaVersion;
    var bakKey = k + BACKUP_SUFFIX;
    var envelope;
    var newRaw;

    try {
      envelope = packEnvelope(payload, ver);
      newRaw = JSON.stringify(envelope);
    } catch (e) {
      recordError('writeVersioned', k, e);
      return {
        ok: false,
        backedUp: false,
        retriedWithoutBackup: false,
        error: 'pack-failed: ' + ((e && e.message) || String(e))
      };
    }

    // 写入前若主键已有合法旧值，先备份到 ${key}__bak（受管前缀内）
    var backedUp = false;
    var prevRaw = getItem(k);
    if (prevRaw !== null && prevRaw !== '') {
      var prevCheck = unpackEnvelope(prevRaw);
      if (prevCheck.ok && !prevCheck.corrupted) {
        var bakRes = rawSetToLocalStorage(bakKey, prevRaw);
        if (bakRes.ok) {
          memCache[bakKey] = prevRaw;
          backedUp = true;
        } else if (bakRes.unavailable) {
          memCache[bakKey] = prevRaw;
          backedUp = true;
        }
      }
    }

    var writeRes = rawSetToLocalStorage(k, newRaw);
    if (writeRes.ok) {
      memCache[k] = newRaw;
      if (k === SETTINGS_KEY) settingsCache = null;
      return {
        ok: true,
        backedUp: backedUp,
        retriedWithoutBackup: false,
        schemaVersion: envelope.schemaVersion,
        checksum: envelope.checksum,
        savedAt: envelope.savedAt,
        error: null
      };
    }

    // 配额满时清理 ${key}__bak 后重试主写
    if (writeRes.quotaExceeded) {
      removeItem(bakKey);
      backedUp = false;
      var retryRes = rawSetToLocalStorage(k, newRaw);
      if (retryRes.ok) {
        memCache[k] = newRaw;
        if (k === SETTINGS_KEY) settingsCache = null;
        return {
          ok: true,
          backedUp: false,
          retriedWithoutBackup: true,
          schemaVersion: envelope.schemaVersion,
          checksum: envelope.checksum,
          savedAt: envelope.savedAt,
          error: null
        };
      }
      return {
        ok: false,
        backedUp: false,
        retriedWithoutBackup: true,
        quotaExceeded: retryRes.quotaExceeded,
        error: retryRes.error || 'quota-exceeded'
      };
    }

    // 隐私模式或无 localStorage 降级到内存
    if (writeRes.unavailable || !writeRes.quotaExceeded) {
      memCache[k] = newRaw;
      memoryFallbackWrites += 1;
      if (k === SETTINGS_KEY) settingsCache = null;
      return {
        ok: false,
        memoryOnly: true,
        backedUp: backedUp,
        retriedWithoutBackup: false,
        schemaVersion: envelope.schemaVersion,
        checksum: envelope.checksum,
        savedAt: envelope.savedAt,
        error: writeRes.error || 'storage-unavailable'
      };
    }

    return {
      ok: false,
      backedUp: backedUp,
      retriedWithoutBackup: false,
      error: writeRes.error || 'write-failed'
    };
  }

  function readVersioned(key, migrateFn) {
    var k = String(key || '');
    if (!k) {
      return {
        ok: false,
        data: null,
        version: 0,
        corrupted: false,
        recoveredFromBackup: false,
        error: 'invalid-key'
      };
    }

    var raw = getItem(k);
    if (raw === null || raw === '') {
      return {
        ok: false,
        data: null,
        version: 0,
        corrupted: false,
        recoveredFromBackup: false,
        error: 'not-found'
      };
    }

    var primary = unpackEnvelope(raw, migrateFn);
    if (primary.ok) {
      return {
        ok: true,
        data: primary.data,
        version: primary.version,
        corrupted: false,
        recoveredFromBackup: false,
        error: null
      };
    }

    if (primary.corrupted) {
      var bakKey = k + BACKUP_SUFFIX;
      var bakRaw = getItem(bakKey);
      if (bakRaw !== null && bakRaw !== '') {
        var backup = unpackEnvelope(bakRaw, migrateFn);
        if (backup.ok) {
          return {
            ok: true,
            data: backup.data,
            version: backup.version,
            corrupted: false,
            primaryCorrupted: true,
            recoveredFromBackup: true,
            error: null,
            primaryError: primary.error
          };
        }
        return {
          ok: false,
          data: null,
          version: primary.version,
          corrupted: true,
          recoveredFromBackup: false,
          error: primary.error,
          backupError: backup.error
        };
      }
      return {
        ok: false,
        data: null,
        version: primary.version,
        corrupted: true,
        recoveredFromBackup: false,
        error: primary.error
      };
    }

    return {
      ok: false,
      data: null,
      version: primary.version,
      corrupted: false,
      recoveredFromBackup: false,
      error: primary.error
    };
  }

  /* ==================== 4. 音量与偏好单源收口 ==================== */

  function readStoredSettingsRawObj() {
    var raw = getJSON(SETTINGS_KEY, null);
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      return raw;
    }
    return null;
  }

  function collectLegacyAudioState() {
    var patch = {};
    var sources = [];

    // 1) 先读取 ojousama_vn_prefs_v1 中的音频/亮度字段（优先级低于旧独立键与主设置键）
    var vnPrefs = getJSON(VN_PREFS_KEY, null);
    if (vnPrefs && typeof vnPrefs === 'object' && !Array.isArray(vnPrefs)) {
      var vnUsed = false;
      if (vnPrefs.bgmVol !== undefined && vnPrefs.bgmVol !== null) {
        var vb = clamp01(vnPrefs.bgmVol, null);
        if (vb !== null) { patch.bgm = vb; vnUsed = true; }
      }
      if (vnPrefs.sfxVol !== undefined && vnPrefs.sfxVol !== null) {
        var vs = clamp01(vnPrefs.sfxVol, null);
        if (vs !== null) { patch.sfx = vs; vnUsed = true; }
      }
      if (vnPrefs.voiceVol !== undefined && vnPrefs.voiceVol !== null) {
        var vv = clamp01(vnPrefs.voiceVol, null);
        if (vv !== null) { patch.voiceVol = vv; vnUsed = true; }
      }
      if (typeof vnPrefs.voiceEnabled === 'boolean') {
        patch.voiceEnabled = vnPrefs.voiceEnabled;
        vnUsed = true;
      }
      if (typeof vnPrefs.voiceAutoWait === 'boolean') {
        patch.voiceAutoWait = vnPrefs.voiceAutoWait;
        vnUsed = true;
      }
      if (vnPrefs.bright !== undefined && vnPrefs.bright !== null && Number.isFinite(Number(vnPrefs.bright))) {
        patch.bright = Number(vnPrefs.bright);
        vnUsed = true;
      }
      if (vnUsed) sources.push(VN_PREFS_KEY);
    }

    // 2) 再读取旧独立音量/静音键覆盖 vnPrefs
    var legBgm = parseLegacyFloat(getItem(LEGACY_AUDIO_KEYS.MUSIC_VOL));
    if (legBgm !== null) {
      patch.bgm = legBgm;
      sources.push(LEGACY_AUDIO_KEYS.MUSIC_VOL);
    }

    var legSfx = parseLegacyFloat(getItem(LEGACY_AUDIO_KEYS.SFX_VOL));
    if (legSfx !== null) {
      patch.sfx = legSfx;
      sources.push(LEGACY_AUDIO_KEYS.SFX_VOL);
    }

    var legVoiceVol = parseLegacyFloat(getItem(LEGACY_AUDIO_KEYS.VOICE_VOL));
    if (legVoiceVol !== null) {
      patch.voiceVol = legVoiceVol;
      sources.push(LEGACY_AUDIO_KEYS.VOICE_VOL);
    }

    var legVoiceEnabled = parseLegacyBoolDefaultTrue(getItem(LEGACY_AUDIO_KEYS.VOICE_ENABLED));
    if (legVoiceEnabled !== null) {
      patch.voiceEnabled = legVoiceEnabled;
      sources.push(LEGACY_AUDIO_KEYS.VOICE_ENABLED);
    }

    var legAutoWait = parseLegacyBoolDefaultTrue(getItem(LEGACY_AUDIO_KEYS.VOICE_AUTO_WAIT));
    if (legAutoWait !== null) {
      patch.voiceAutoWait = legAutoWait;
      sources.push(LEGACY_AUDIO_KEYS.VOICE_AUTO_WAIT);
    }

    var legInterrupt = parseLegacyBoolDefaultTrue(getItem(LEGACY_AUDIO_KEYS.VOICE_INTERRUPT));
    if (legInterrupt !== null) {
      patch.voiceInterrupt = legInterrupt;
      sources.push(LEGACY_AUDIO_KEYS.VOICE_INTERRUPT);
    }

    var legMuted = parseLegacyBoolDefaultFalse(getItem(LEGACY_AUDIO_KEYS.MUTED));
    if (legMuted !== null) {
      patch.muted = legMuted;
      sources.push(LEGACY_AUDIO_KEYS.MUTED);
    }

    var legBgmMuted = parseLegacyBoolDefaultFalse(getItem(LEGACY_AUDIO_KEYS.BGM_MUTED));
    if (legBgmMuted !== null) {
      patch.bgmMuted = legBgmMuted;
      sources.push(LEGACY_AUDIO_KEYS.BGM_MUTED);
    }

    // 沿用 game.js 旧逻辑：任一静音键为真时双向联动静音
    if (patch.muted === true || patch.bgmMuted === true) {
      patch.muted = true;
      patch.bgmMuted = true;
    }

    return { patch: patch, sources: sources };
  }

  function normalizeSettingsObject(rawObj) {
    var out = Object.assign({}, DEFAULT_SETTINGS, rawObj || {});
    out.bgm = clamp01(out.bgm, DEFAULT_SETTINGS.bgm);
    out.sfx = clamp01(out.sfx, DEFAULT_SETTINGS.sfx);
    out.voiceVol = clamp01(out.voiceVol, DEFAULT_SETTINGS.voiceVol);
    out.voiceEnabled = typeof out.voiceEnabled === 'boolean' ? out.voiceEnabled : DEFAULT_SETTINGS.voiceEnabled;
    out.voiceAutoWait = typeof out.voiceAutoWait === 'boolean' ? out.voiceAutoWait : DEFAULT_SETTINGS.voiceAutoWait;
    out.voiceInterrupt = typeof out.voiceInterrupt === 'boolean' ? out.voiceInterrupt : DEFAULT_SETTINGS.voiceInterrupt;
    out.muted = !!out.muted;
    out.bgmMuted = !!out.bgmMuted;
    out.bright = Number.isFinite(Number(out.bright)) ? Number(out.bright) : DEFAULT_SETTINGS.bright;
    return out;
  }

  function computeMergedSettings(existing, includeLegacy) {
    var merged = Object.assign({}, DEFAULT_SETTINGS);
    if (includeLegacy) {
      var legacy = collectLegacyAudioState();
      Object.assign(merged, legacy.patch);
    }
    if (existing && typeof existing === 'object') {
      Object.assign(merged, existing);
    }
    return normalizeSettingsObject(merged);
  }

  function migrateLegacyAudioSettingsOnce() {
    var existing = readStoredSettingsRawObj();
    if (legacyAudioMigrated || (existing && existing._audioMigrated === true)) {
      legacyAudioMigrated = true;
      return {
        migrated: false,
        alreadyMigrated: true,
        sources: [],
        settings: getSettings()
      };
    }

    var legacy = collectLegacyAudioState();
    var hasLegacy = legacy.sources.length > 0;

    if (!hasLegacy && !existing) {
      // 全新空档案不做多余落盘，等待用户改设置或 Tauri 水合后再合并
      return {
        migrated: false,
        alreadyMigrated: false,
        sources: [],
        settings: getSettings()
      };
    }

    var merged = Object.assign({}, DEFAULT_SETTINGS, legacy.patch, existing || {});
    merged = normalizeSettingsObject(merged);
    merged._audioMigrated = true;

    setJSON(SETTINGS_KEY, merged);
    legacyAudioMigrated = true;
    settingsCache = clonePublicSettings(merged);

    return {
      migrated: true,
      alreadyMigrated: false,
      sources: legacy.sources,
      settings: clonePublicSettings(settingsCache)
    };
  }

  function getSettings() {
    if (settingsCache) {
      return clonePublicSettings(settingsCache);
    }
    var existing = readStoredSettingsRawObj();
    var alreadyMigrated = !!(legacyAudioMigrated || (existing && existing._audioMigrated === true));
    if (existing && existing._audioMigrated === true) {
      legacyAudioMigrated = true;
    }
    var merged = computeMergedSettings(existing, !alreadyMigrated);
    settingsCache = clonePublicSettings(merged);
    return clonePublicSettings(settingsCache);
  }

  function patchSettings(partial) {
    var current = getSettings();
    var next = Object.assign({}, current);

    if (partial && typeof partial === 'object') {
      var keys = Object.keys(partial);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var v = partial[k];
        if (k === '_audioMigrated' || v === undefined) continue;
        if (k === 'bgmVol') {
          if (!hasOwn(partial, 'bgm')) next.bgm = v;
        } else if (k === 'sfxVol') {
          if (!hasOwn(partial, 'sfx')) next.sfx = v;
        } else {
          next[k] = v;
        }
      }
    }

    next = normalizeSettingsObject(next);
    var persisted = Object.assign({}, next, { _audioMigrated: true });

    // 单次写入 ojousama_settings_v1，避免触发多次磁盘 rename
    setJSON(SETTINGS_KEY, persisted);
    legacyAudioMigrated = true;
    settingsCache = clonePublicSettings(next);

    var detail = clonePublicSettings(settingsCache);
    dispatchGlobalEvent('ves:settingschange', detail);
    return detail;
  }

  /* ==================== 5. Tauri 水合刷新 ==================== */

  function refreshFromStorage() {
    memCache = Object.create(null);
    settingsCache = null;
    legacyAudioMigrated = false;

    var refreshedKeys = [];
    var ls = safeLocalStorage();
    if (ls) {
      try {
        for (var i = 0; i < ls.length; i++) {
          var k = ls.key(i);
          if (isManagedKey(k)) {
            var v = ls.getItem(k);
            memCache[k] = v === undefined || v === null ? null : String(v);
            refreshedKeys.push(k);
          }
        }
      } catch (e) {
        recordError('refreshFromStorage', '*', e);
      }
    }

    // 若水合带来了旧版音频键且尚未合并，一次性收口到 ojousama_settings_v1
    migrateLegacyAudioSettingsOnce();

    var settings = getSettings();
    var detail = {
      keys: refreshedKeys.slice().sort(),
      count: refreshedKeys.length,
      refreshedAt: Date.now()
    };

    dispatchGlobalEvent('ves:storage-refreshed', detail);
    dispatchGlobalEvent('ves:settingschange', settings);

    return {
      ok: true,
      count: refreshedKeys.length,
      keys: detail.keys,
      settings: settings
    };
  }

  /* ==================== 6. 诊断视图（F9 调试台） ==================== */

  function inspectRawValue(raw) {
    var trimmed = String(raw || '').trim();
    if (!trimmed) {
      return {
        envelope: false,
        schemaVersion: null,
        savedAt: null,
        checksum: null,
        checksumValid: null,
        status: 'plain',
        corrupted: false
      };
    }

    var looksJson = trimmed.charAt(0) === '{' || trimmed.charAt(0) === '[';
    var parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      return {
        envelope: false,
        schemaVersion: null,
        savedAt: null,
        checksum: null,
        checksumValid: null,
        status: looksJson ? 'corrupted-json' : 'plain',
        corrupted: looksJson
      };
    }

    if (parsed && typeof parsed === 'object' && parsed.__vesEnvelope === true) {
      var check = unpackEnvelope(raw);
      return {
        envelope: true,
        schemaVersion: typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : null,
        savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : null,
        checksum: typeof parsed.checksum === 'string' ? parsed.checksum : null,
        checksumValid: !!check.ok,
        status: check.ok ? 'envelope-ok' : 'envelope-corrupted',
        corrupted: !check.ok
      };
    }

    if (parsed && typeof parsed === 'object') {
      return {
        envelope: false,
        schemaVersion: 1,
        savedAt: null,
        checksum: null,
        checksumValid: null,
        status: 'legacy-json',
        corrupted: false
      };
    }

    return {
      envelope: false,
      schemaVersion: null,
      savedAt: null,
      checksum: null,
      checksumValid: null,
      status: 'plain',
      corrupted: false
    };
  }

  function getDiagnostics() {
    var ls = safeLocalStorage();
    var storageAvailable = !!ls;
    var keyMap = Object.create(null);

    if (ls) {
      try {
        for (var i = 0; i < ls.length; i++) {
          var k = ls.key(i);
          if (isManagedKey(k)) {
            var v = ls.getItem(k);
            if (v !== null && v !== undefined) {
              keyMap[k] = String(v);
            }
          }
        }
      } catch (e) {
        recordError('getDiagnostics', '*', e);
      }
    }

    // 合并仅存在于内存缓存中的受管键（隐私模式/降级写入）
    var cacheKeys = Object.keys(memCache);
    for (var c = 0; c < cacheKeys.length; c++) {
      var ck = cacheKeys[c];
      if (isManagedKey(ck) && memCache[ck] !== null && !hasOwn(keyMap, ck)) {
        keyMap[ck] = memCache[ck];
      }
    }

    var allKeys = Object.keys(keyMap).sort();
    var backupSet = Object.create(null);
    var backupKeys = [];
    var primaryKeys = [];

    for (var j = 0; j < allKeys.length; j++) {
      var keyName = allKeys[j];
      if (
        keyName.length > BACKUP_SUFFIX.length &&
        keyName.slice(-BACKUP_SUFFIX.length) === BACKUP_SUFFIX
      ) {
        backupSet[keyName] = true;
        backupKeys.push(keyName);
      } else {
        primaryKeys.push(keyName);
      }
    }

    var totalBytes = 0;
    var totalChars = 0;
    var envelopeSummary = {
      versionedOk: 0,
      versionedCorrupted: 0,
      legacyJson: 0,
      plain: 0,
      corruptedJson: 0
    };
    var entries = [];

    for (var m = 0; m < allKeys.length; m++) {
      var mk = allKeys[m];
      var rawVal = keyMap[mk];
      var bytes = utf8ByteLength(rawVal);
      var chars = rawVal.length;
      totalBytes += bytes;
      totalChars += chars;

      var info = inspectRawValue(rawVal);
      if (info.status === 'envelope-ok') envelopeSummary.versionedOk += 1;
      else if (info.status === 'envelope-corrupted') envelopeSummary.versionedCorrupted += 1;
      else if (info.status === 'legacy-json') envelopeSummary.legacyJson += 1;
      else if (info.status === 'corrupted-json') envelopeSummary.corruptedJson += 1;
      else envelopeSummary.plain += 1;

      var isBak = !!backupSet[mk];
      entries.push({
        key: mk,
        bytes: bytes,
        chars: chars,
        isBackup: isBak,
        hasBackup: !isBak && !!backupSet[mk + BACKUP_SUFFIX],
        envelope: info.envelope,
        schemaVersion: info.schemaVersion,
        savedAt: info.savedAt,
        checksum: info.checksum,
        checksumValid: info.checksumValid,
        status: info.status,
        corrupted: info.corrupted
      });
    }

    return {
      storageAvailable: storageAvailable,
      degradedMemoryOnly: !storageAvailable || memoryFallbackWrites > 0,
      managedPrefixes: MANAGED_PREFIXES.slice(),
      managedKeys: allKeys,
      primaryKeys: primaryKeys,
      backupKeys: backupKeys,
      keyCount: allKeys.length,
      backupCount: backupKeys.length,
      totalBytes: totalBytes,
      totalChars: totalChars,
      cacheEntries: Object.keys(memCache).length,
      legacyAudioMigrated: legacyAudioMigrated,
      envelopeSummary: envelopeSummary,
      entries: entries,
      lastError: lastError ? Object.assign({}, lastError) : null,
      errorCount: errorCount,
      generatedAt: Date.now()
    };
  }

  /* ==================== 7. 自动订阅水合事件 ==================== */

  function bindHydrationListeners() {
    try {
      var target = getEventTarget();
      if (!target || typeof target.addEventListener !== 'function') return;
      target.addEventListener('indie:hydrated', function () {
        refreshFromStorage();
      });
      target.addEventListener('indie:saves-hydrated', function () {
        refreshFromStorage();
      });
    } catch (e) {
      recordError('bindHydrationListeners', 'window', e);
    }
  }

  bindHydrationListeners();

  /* ==================== 导出接口 ==================== */

  var StorageAdapter = {
    MANAGED_PREFIXES: MANAGED_PREFIXES.slice(),
    SETTINGS_KEY: SETTINGS_KEY,
    VN_PREFS_KEY: VN_PREFS_KEY,
    BACKUP_SUFFIX: BACKUP_SUFFIX,

    isManagedKey: isManagedKey,

    getItem: getItem,
    setItem: setItem,
    removeItem: removeItem,
    getJSON: getJSON,
    setJSON: setJSON,

    checksum: checksum,
    packEnvelope: packEnvelope,
    unpackEnvelope: unpackEnvelope,
    writeVersioned: writeVersioned,
    readVersioned: readVersioned,

    migrateLegacyAudioSettingsOnce: migrateLegacyAudioSettingsOnce,
    getSettings: getSettings,
    patchSettings: patchSettings,

    refreshFromStorage: refreshFromStorage,
    getDiagnostics: getDiagnostics
  };

  root.StorageAdapter = StorageAdapter;
  if (typeof window !== 'undefined' && window && window !== root) {
    window.StorageAdapter = StorageAdapter;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = StorageAdapter;
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
