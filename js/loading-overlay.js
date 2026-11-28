(function (global) {
  'use strict';

  const MIN_VISIBLE_MS = 300;
  let overlay;
  let message;
  let progress;
  let visibleSince;
  let hideTimer;

  function show(text) {
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'loading-overlay';
      overlay.innerHTML = `
        <div class="loading-overlay__content">
          <span class="loading-overlay__crystal" aria-hidden="true"></span>
          <p class="loading-overlay__message" role="status"></p>
          <progress class="loading-overlay__progress" max="1" aria-label="加载进度" hidden></progress>
        </div>`;
      message = overlay.querySelector('.loading-overlay__message');
      progress = overlay.querySelector('progress');
      document.body.appendChild(overlay);
    }

    global.clearTimeout(hideTimer);
    progress.hidden = true;
    if (!overlay.classList.contains('is-visible')) {
      visibleSince = global.performance.now();
      overlay.classList.add('is-visible');
    }
    message.textContent = text || '加载中…';
  }

  function hide() {
    if (!overlay || !overlay.classList.contains('is-visible')) return;

    global.clearTimeout(hideTimer);
    const remaining = Math.max(0, MIN_VISIBLE_MS - (global.performance.now() - visibleSince));
    hideTimer = global.setTimeout(function () {
      overlay.classList.remove('is-visible');
    }, remaining);
  }

  function setProgress(value) {
    if (!progress || !overlay.classList.contains('is-visible') || !Number.isFinite(value)) return;

    progress.value = Math.max(0, Math.min(1, value));
    progress.hidden = false;
  }

  global.LoadingOverlay = { show, hide, setProgress };
})(window);
