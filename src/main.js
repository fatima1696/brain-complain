import { SceneManager } from './sceneManager.js';
import { drawEditorialHUD } from './hud.js';
import { drawSyncedCaptions } from './captions.js';

const params = new URLSearchParams(window.location.search);
const lang = params.get('lang') === 'es' ? 'es' : 'en';

let sceneManager = null;
let captionsData = null;
let duration = 75.0;

const glCanvas = document.getElementById('gl-canvas');
const hudCanvas = document.getElementById('hud-canvas');
const hudCtx = hudCanvas.getContext('2d');

async function init() {
  const shotsRes = await fetch('./config/shots.json');
  const shotsConfig = await shotsRes.json();

  try {
    const capRes = await fetch(`./captions_${lang}.json`);
    if (capRes.ok) {
      captionsData = await capRes.json();
      if (captionsData.duration && Number.isFinite(captionsData.duration)) {
        duration = captionsData.duration;
      }
    }
  } catch (_) {}

  sceneManager = new SceneManager(glCanvas, shotsConfig);

  window.setTime = (t) => {
    const state = sceneManager.renderAt(t, duration);
    drawEditorialHUD(hudCtx, state, lang, t);
    drawSyncedCaptions(hudCtx, captionsData, t);
  };

  window.setTime(0);
  window.__READY__ = true;
}

init().catch((err) => {
  console.error('[main] Init error:', err);
});
