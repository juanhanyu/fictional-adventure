/**
 * world-game-bridge.js
 * Connects window.WorldStage3D seamlessly to 《转生千金》 (index.html + game.js).
 * - Title Screen: "实景巡游" launches 45-scene HD-2D interactive explorer mode
 * - In-Game HUD: "巡游" toggles interactive WASD 3D walking mode for current/all scenes
 * - Story & Free Roam: Live 3D HD-2D scene automatically runs as dynamic backdrop behind #stage
 * - Title & 3D Combat: Automatically yields GPU cleanly with zero overlap
 */

import WorldStage3D from './world-engine.js';

function bootBridge() {
  if (document.documentElement.hasAttribute('data-world3d-standalone')) return;
  if (window.__WORLD3D_BRIDGE_BOOTED__) return;
  window.__WORLD3D_BRIDGE_BOOTED__ = true;

  const stageEl = document.getElementById('world3d-stage');
  if (!stageEl) return;

  const ok = WorldStage3D.init(stageEl, { mode: 'backdrop' });
  if (!ok) {
    const showNoWebGL = () => {
      const msg = '当前浏览器未启用 WebGL 硬件加速，无法启动 3D 实景巡游。请在浏览器设置中开启图形加速后重试。';
      if (typeof window.toast === 'function') window.toast(msg);
      else alert(msg);
    };
    window.openWorldStageExplorer = showNoWebGL;
    document.addEventListener('click', (ev) => {
      if (ev.target && ev.target.closest && ev.target.closest('#btn-world3d-title, #btn-world3d')) {
        showNoWebGL();
      }
    });
    return;
  }
  WorldStage3D.setVisible(false);

  let returnTarget = 'title'; // 'title' | 'game'

  function openExplorer(startSceneId) {
    if (typeof window.closeHudMoreDrawer === 'function') {
      try { window.closeHudMoreDrawer(); } catch (_) {}
    }
    const titleEl = document.getElementById('title-screen');
    const inTitle = titleEl && !titleEl.classList.contains('hidden');
    returnTarget = inTitle ? 'title' : 'game';

    const locId = startSceneId || (!inTitle && window.S && window.S.loc) || 'town';
    WorldStage3D.setVisible(true);
    WorldStage3D.setMode('explorer');
    WorldStage3D.loadScene(locId, { spawnId: 'default', showBanner: true });
  }

  WorldStage3D.onExitExplorer = () => {
    if (returnTarget === 'title') {
      WorldStage3D.setMode('backdrop');
      WorldStage3D.setVisible(false);
      document.body.classList.remove('world3d-backdrop-on');
    } else {
      WorldStage3D.setMode('backdrop');
      WorldStage3D.setVisible(true);
      document.body.classList.add('world3d-backdrop-on');
      if (window.S) {
        WorldStage3D.syncFromGame({
          locId: window.S.loc,
          bgCls: window.S.bg,
          ageY: window.S.ageY,
          alias: window.S.alias,
          season: window.S.season,
        });
      }
    }
  };

  window.openWorldStageExplorer = openExplorer;

  // Resilient delegated click handler works even if title/HUD buttons are reordered or inside drawer
  document.addEventListener('click', (ev) => {
    const hit = ev.target && ev.target.closest ? ev.target.closest('#btn-world3d-title, #btn-world3d') : null;
    if (!hit) return;
    ev.stopPropagation();
    if (hit.id === 'btn-world3d-title') openExplorer('town');
    else openExplorer((window.S && window.S.loc) || 'town');
  });

  // Listen for live background/location changes from game.js setBG()
  window.addEventListener('world3d:sync', (ev) => {
    if (!WorldStage3D.mounted) return;
    if (WorldStage3D.mode === 'explorer') return;
    const d = (ev && ev.detail) || {};
    const cls = String(d.bgCls || '');
    const titleEl = document.getElementById('title-screen');
    const battleEl = document.getElementById('battle-screen');
    const onTitle = titleEl && !titleEl.classList.contains('hidden');
    const inBattle = (battleEl && !battleEl.classList.contains('hidden')) || cls.includes('bg-battle');

    if (onTitle || inBattle || cls === 'bg-title') {
      WorldStage3D.setVisible(false);
      document.body.classList.remove('world3d-backdrop-on');
      return;
    }

    WorldStage3D.setMode('backdrop');
    WorldStage3D.setVisible(true);
    document.body.classList.add('world3d-backdrop-on');
    WorldStage3D.syncFromGame({
      locId: d.locId,
      bgCls: cls,
      ageY: d.ageY,
      alias: d.alias,
      season: d.season,
    });
  });

  // Also support ?explorer=1 or ?scene=<id> URL shortcut on index.html
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('explorer') === '1' || params.get('world3d')) {
      openExplorer(params.get('world3d') || params.get('scene') || 'town');
    }
  } catch (_) {}
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootBridge, { once: true });
} else {
  bootBridge();
}
