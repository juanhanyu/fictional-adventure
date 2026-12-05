/* Offline pixel backgrounds for the raising cutscenes. */
(function (g) {
  'use strict';

  const scriptUrl = document.currentScript && document.currentScript.src;
  const scenes = new Set(['garden', 'terrace', 'wild', 'village', 'study', 'night', 'classroom', 'salon', 'bedroom']);
  const pending = new Map();
  const images = new Map();

  function ready(sceneId) {
    if (!scenes.has(sceneId)) return Promise.reject(new Error('Unknown pixel background scene'));
    if (!scriptUrl) return Promise.reject(new Error('Could not resolve the pixel background asset directory'));
    if (!pending.has(sceneId)) {
      const loading = new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => {
          images.set(sceneId, image);
          resolve();
        };
        image.onerror = () => reject(new Error('Could not load pixel background: ' + sceneId));
        image.src = new URL('../assets/raising-anim/bg/' + sceneId + '.png', scriptUrl).href;
      }).catch(error => {
        if (sceneId !== 'bedroom') pending.delete(sceneId);
        throw error;
      });
      pending.set(sceneId, loading);
    }
    return pending.get(sceneId);
  }

  function draw(ctx, sceneId) {
    const image = images.get(sceneId);
    if (image) ctx.drawImage(image, 0, 0, 320, 180);
  }

  g.RaisingAnimBackgrounds = g.RaisingAnimBackgrounds || {};
  g.RaisingAnimBackgrounds.pixel = { ready, draw };
})(window);
