/**
 * world-boot.js
 * Dual-protocol (file:// + http/https) classic loader for WorldStage3D.
 * Mirrors js/boot-loader.js so double-clicking index.html or world-explorer.html
 * directly under file:// works 100% natively with zero CORS blocks!
 */
(function (global) {
  'use strict';

  var isFile = global.location && global.location.protocol === 'file:';
  var isStandalone = !!document.documentElement.hasAttribute('data-world3d-standalone');
  var loadedPromise = null;
  var pendingOpenScene = null;
  var VALID_CAM_PRESETS = { hero: true, near: true, props: true, far: true };

  // Ensure optional 3-layer scene refinement registry exists for file:// classic bundles
  if (!global.__WORLD3D_LAYERS__) {
    global.__WORLD3D_LAYERS__ = Object.create(null);
  }

  function readCamPreset(params) {
    if (!params) return '';
    var raw = String(params.get('cam') || '').toLowerCase().trim();
    return VALID_CAM_PRESETS[raw] ? raw : '';
  }

  function applyCamPresetIfAny(camPreset) {
    if (camPreset && global.WorldStage3D && typeof global.WorldStage3D.setInspectCamera === 'function') {
      global.WorldStage3D.setInspectCamera(camPreset);
    }
  }

  function loadCore() {
    if (loadedPromise) return loadedPromise;
    if (isFile) {
      loadedPromise = new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = new URL('js/world3d/world-engine.file.min.js', document.baseURI).href;
        s.onload = function () {
          s.remove();
          if (global.WorldStage3D) resolve(global.WorldStage3D);
          else reject(new Error('world-engine.file.min.js did not initialize WorldStage3D'));
        };
        s.onerror = function () {
          s.remove();
          reject(new Error('Failed to load js/world3d/world-engine.file.min.js'));
        };
        document.head.appendChild(s);
      });
    } else {
      var target = isStandalone
        ? new URL('js/world3d/world-engine.js', document.baseURI).href
        : new URL('js/world3d/world-game-bridge.js', document.baseURI).href;
      loadedPromise = import(target).then(function () {
        return global.WorldStage3D;
      });
    }
    loadedPromise.then(function () {
      var params = null;
      try {
        params = new URLSearchParams(global.location.search || '');
      } catch (_) {}
      var camPreset = readCamPreset(params);

      if (isStandalone) {
        var stage = document.getElementById('world3d-stage');
        var startScene = (params && params.get('scene')) || 'town';
        if (stage && global.WorldStage3D) {
          var ok = global.WorldStage3D.init(stage, { mode: 'explorer' });
          if (ok) {
            global.WorldStage3D.onExitExplorer = function () {
              global.location.href = './index.html';
            };
            applyCamPresetIfAny(camPreset);
            var loadRet = global.WorldStage3D.loadScene(startScene, { spawnId: 'default', showBanner: true });
            if (camPreset && loadRet && typeof loadRet.then === 'function') {
              loadRet.then(function () {
                applyCamPresetIfAny(camPreset);
              });
            }
          } else {
            stage.innerHTML = '<div style="color:#fff;padding:40px;font-family:sans-serif">当前浏览器未启用 WebGL 硬件加速，无法启动 3D 实景巡游。</div>';
          }
        }
      } else {
        applyCamPresetIfAny(camPreset);
        if (pendingOpenScene !== null && typeof global.openWorldStageExplorer === 'function') {
          var sc = pendingOpenScene;
          pendingOpenScene = null;
          global.openWorldStageExplorer(sc || undefined);
        }
      }
    }).catch(function (err) {
      console.error('[world-boot] Failed to boot WorldStage3D:', err);
      if (pendingOpenScene !== null) {
        pendingOpenScene = null;
        var msg = '3D 实景巡游加载失败：' + (err && err.message ? err.message : String(err));
        if (typeof global.toast === 'function') global.toast(msg);
        else alert(msg);
      }
    });
    return loadedPromise;
  }

  // Catch early clicks on "实景巡游" / "巡游" before the async core finishes loading
  if (!isStandalone) {
    document.addEventListener('click', function (ev) {
      if (typeof global.openWorldStageExplorer === 'function') return;
      var hit = ev.target && ev.target.closest ? ev.target.closest('#btn-world3d-title, #btn-world3d') : null;
      if (!hit) return;
      ev.stopPropagation();
      pendingOpenScene = hit.id === 'btn-world3d-title' ? 'town' : ((global.S && global.S.loc) || 'town');
      if (typeof global.toast === 'function') global.toast('正在载入 45 场景 HD-2D 实景引擎…');
      loadCore();
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadCore, { once: true });
  } else {
    loadCore();
  }
})(window);
