/**
 * world-engine.js
 * 《转生千金～到了异世界就要悠闲地生活》 Ultra-Detailed 45-Scene HD-2D World Engine
 *
 * Exposes window.WorldStage3D.
 * Features:
 * - Lazy-loaded ES module architecture across all 45 interconnected scenes
 * - WASD + Shift sprint + [E] Portal & Micro-Interaction controls
 * - Live Time of Day (清晨 / 黄昏 / 夜晚), 4 Moon Phases, Auto-Cycle & 5 Weather Modes
 * - Procedural WebAudio SFX & Weather Ambience + Seamless integration with game.js BGM
 * - Dual Mode: Live 3D Backdrop during Story/Free-Roam + Full Interactive 45-Scene World Explorer
 */

import * as THREE from '../vendor/three/three.module.min.js';
import { createPBRTextureLibrary } from '../stage3d/textures-pbr.js';
import { WORLD_REGIONS, WORLD_SCENES, WORLD_SCENE_LIST, resolveWorldSceneId, validateWorldGraph } from './world-map-registry.js';
import { createWorldTextureLibrary } from './world-textures.js';
import { createWorldHelpers } from './world-helpers.js';
import { createWorldAtmosphere, TIME_PRESETS, MOON_PHASES, WEATHER_MODES } from './world-atmosphere.js';
import { createSpriteActor } from './world-player.js';

const SOFTWARE_RE = /SwiftShader|llvmpipe|Software|Basic Render|Mesa OffScreen/i;

/* ============================================================================
 * Procedural WebAudio SFX Synthesizer (Zero external audio files needed)
 * ============================================================================ */
function createWorldAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted || typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      try { ctx = new AC(); } catch (_) { return null; }
    }
    if (ctx.state === 'suspended') {
      try { ctx.resume(); } catch (_) {}
    }
    return ctx;
  }

  function tone(freq, dur = 0.25, type = 'sine', gainPeak = 0.08, delay = 0) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainPeak, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g); g.connect(c.destination);
    osc.start(now); osc.stop(now + dur + 0.02);
  }

  function playSfx(kind = 'chime') {
    if (muted) return;
    switch (kind) {
      case 'chime':
      case 'crystal':
        tone(880, 0.45, 'sine', 0.06, 0);
        tone(1318.5, 0.55, 'triangle', 0.05, 0.06);
        tone(1760, 0.7, 'sine', 0.04, 0.14);
        break;
      case 'bell':
        tone(523.25, 1.2, 'sine', 0.09, 0);
        tone(1046.5, 0.9, 'triangle', 0.045, 0.01);
        tone(1568, 0.65, 'sine', 0.025, 0.02);
        break;
      case 'organ':
        [261.6, 329.6, 392.0, 523.25].forEach((f, i) => tone(f, 1.35, 'sawtooth', 0.022, i * 0.04));
        break;
      case 'magic':
        [587.3, 739.9, 880, 1174.6, 1480].forEach((f, i) => tone(f, 0.4, 'sine', 0.045, i * 0.05));
        break;
      case 'water':
        tone(420, 0.14, 'sine', 0.05, 0);
        tone(640, 0.22, 'sine', 0.045, 0.07);
        break;
      case 'fire':
        tone(150, 0.22, 'sawtooth', 0.035, 0);
        tone(220, 0.18, 'triangle', 0.03, 0.05);
        break;
      case 'cat':
        tone(620, 0.16, 'triangle', 0.055, 0);
        tone(760, 0.24, 'sine', 0.05, 0.1);
        break;
      case 'door':
      case 'wood':
        tone(145, 0.16, 'triangle', 0.06, 0);
        tone(110, 0.2, 'sine', 0.05, 0.08);
        break;
      case 'thunder':
        tone(62, 1.1, 'sawtooth', 0.05, 0);
        tone(44, 1.4, 'triangle', 0.06, 0.12);
        break;
      case 'step':
        tone(160 + Math.random() * 45, 0.06, 'triangle', 0.022, 0);
        break;
      case 'wind':
        tone(260, 0.55, 'sine', 0.03, 0);
        tone(330, 0.65, 'sine', 0.025, 0.15);
        break;
      case 'paper':
      default:
        tone(520, 0.12, 'triangle', 0.04, 0);
        tone(680, 0.16, 'sine', 0.035, 0.05);
        break;
    }
  }

  return {
    playSfx,
    setMuted(v) { muted = !!v; },
    isMuted: () => muted,
  };
}

/* ============================================================================
 * Main WorldStage3D Engine
 * ============================================================================ */
class WorldStage3DController {
  constructor() {
    this.mounted = false;
    this.mode = 'backdrop'; // 'backdrop' | 'explorer'
    this.visible = false;
    this.isSoftware = false;
    this.container = null;
    this.canvas = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.texLib = null;
    this.worldTex = null;
    this.helpers = null;
    this.atmosphere = null;
    this.player = null;
    this.audio = createWorldAudio();

    this.currentSceneId = null;
    this.currentBuild = null;
    this.currentMeta = null;
    this.npcActors = [];
    this.activeRegionTab = 'manor';

    this.keys = Object.create(null);
    this.playerPos = new THREE.Vector3(0, 0, 0.6);
    this.walkBounds = { minX: -16, maxX: 16, minZ: -2.4, maxZ: 2.8 };
    this.camCfg = { height: 4.9, dist: 14.4, fov: 36, lookY: 2.1, minX: -12, maxX: 12 };
    this.camX = 0;
    this.stepTimer = 0;

    this.activePrompt = null; // { type: 'portal'|'interactable'|'npc', item }
    this.hudEl = null;
    this.uiHidden = false;
    this.musicEnabled = true;
    this.userOverrodeEnv = false;
    this.transitioning = false;
    this.rafId = null;
    this.lastTs = 0;
    this.elapsed = 0;
    this.loadSeq = 0;
    this.onExitExplorer = null;
    this.onSceneChanged = null;
  }

  init(containerEl, { mode = 'backdrop' } = {}) {
    if (this.mounted) {
      this.setMode(mode);
      return true;
    }
    if (!containerEl || typeof window === 'undefined') return false;
    // Silent no-op in jsdom
    if (/jsdom/i.test(navigator.userAgent || '')) return false;

    this.container = containerEl;
    this.mode = mode;

    try {
      const testCanvas = document.createElement('canvas');
      const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
      if (!gl) return false;
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const renStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
      this.isSoftware = SOFTWARE_RE.test(renStr);

      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftware,
        powerPreference: 'high-performance',
        alpha: false,
      });
      this.renderer.setPixelRatio(this.isSoftware ? 1.0 : Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
      if (!this.isSoftware) {
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      }
      this.canvas = this.renderer.domElement;
      this.canvas.className = 'w3d-canvas';
      containerEl.appendChild(this.canvas);

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.2, 260);
      this.camera.position.set(0, 4.9, 14.4);
      this.camera.lookAt(0, 2.1, 0);

      this.texLib = createPBRTextureLibrary(THREE);
      this.worldTex = createWorldTextureLibrary(THREE);
      this.helpers = createWorldHelpers(THREE, this.texLib, this.worldTex);
      this.atmosphere = createWorldAtmosphere(THREE, this.renderer, this.scene, this.camera, this.worldTex, {
        isSoftware: this.isSoftware,
        onThunder: () => this.audio.playSfx('thunder'),
      });

      this.player = createSpriteActor(THREE, { spriteId: 'sylvia_silver', height: 2.45, name: '希尔维亚' });
      this.scene.add(this.player.group);

      this._buildHUD();
      this._bindEvents();
      this._handleResize();

      this.mounted = true;
      this.visible = true;
      this.lastTs = performance.now();
      this._loop(this.lastTs);
      return true;
    } catch (err) {
      console.warn('[WorldStage3D] WebGL init fallback:', err);
      return false;
    }
  }

  _buildHUD() {
    const hud = document.createElement('div');
    hud.className = 'w3d-hud';
    hud.innerHTML = `
      <div class="w3d-fade-veil"></div>

      <!-- Top-Left Scenic Location Plate -->
      <div class="w3d-loc-plate">
        <div class="w3d-loc-title-row">
          <span class="w3d-loc-icon" aria-hidden="true">☾</span>
          <span class="w3d-loc-title" data-w3d="title">维斯特利亚 · 实景巡游</span>
        </div>
        <div class="w3d-loc-sub" data-w3d="subtitle">正在载入高清 HD-2D 3D 场景……</div>
        <div class="w3d-loc-meta" data-w3d="meta"></div>
      </div>

      <!-- Top-Right Atmosphere & Weather Director Bar (Matching Reference Video!) -->
      <div class="w3d-controls">
        <div class="w3d-ctrl-row">
          <button type="button" class="w3d-btn" data-w3d-time="dawn">1 清晨</button>
          <button type="button" class="w3d-btn" data-w3d-time="dusk">2 黄昏</button>
          <button type="button" class="w3d-btn" data-w3d-time="night">3 夜晚</button>
          <span class="w3d-sep"></span>
          <button type="button" class="w3d-btn" data-w3d-act="moon">月相: 满月</button>
          <button type="button" class="w3d-btn" data-w3d-act="autocycle">自动昼夜: 关</button>
          <button type="button" class="w3d-btn" data-w3d-act="music">音乐: 开</button>
          <button type="button" class="w3d-btn" data-w3d-act="outfit">服饰: 银发</button>
          <button type="button" class="w3d-btn" data-w3d-act="hideui">隐藏 UI</button>
          <button type="button" class="w3d-btn w3d-btn-exit" data-w3d-act="exit">返回游戏</button>
        </div>
        <div class="w3d-ctrl-row w3d-weather-row">
          <span class="w3d-tag">✦ 天气 (F1-F5)</span>
          <button type="button" class="w3d-btn" data-w3d-weather="clear">晴朗</button>
          <button type="button" class="w3d-btn" data-w3d-weather="drizzle">细雨</button>
          <button type="button" class="w3d-btn" data-w3d-weather="fog">大雾</button>
          <button type="button" class="w3d-btn" data-w3d-weather="rain_leaves">细雨+落叶</button>
          <button type="button" class="w3d-btn" data-w3d-weather="storm">暴风雨+落叶</button>
        </div>
      </div>

      <!-- Center Banner on Scene Transition -->
      <div class="w3d-banner hidden" data-w3d="banner"></div>

      <!-- Floating Toast Whisper for Micro-Interactions -->
      <div class="w3d-toast hidden" data-w3d="toast"></div>

      <!-- Diegetic [E] Interaction / Portal Prompt Pill -->
      <button type="button" class="w3d-prompt hidden" data-w3d="prompt"></button>

      <!-- Bottom Scenic Navigation Bar (Region Tabs + Quick-Travel to all 45 scenes) -->
      <div class="w3d-bottom-dock">
        <div class="w3d-hint-strip">
          <span>WASD / 方向键 移动</span>
          <span>Shift 奔跑</span>
          <span>E 交互 / 切换场景</span>
          <span>1-3 昼夜</span>
          <span>F1-F5 天气</span>
          <span>H 隐藏UI</span>
        </div>
        <div class="w3d-nav-shell">
          <div class="w3d-region-tabs" data-w3d="regions"></div>
          <button type="button" class="w3d-scroll-arrow" data-w3d-scroll="-260" aria-label="向左滚动场景">‹</button>
          <div class="w3d-scene-pills" data-w3d="scenes"></div>
          <button type="button" class="w3d-scroll-arrow" data-w3d-scroll="260" aria-label="向右滚动场景">›</button>
        </div>
      </div>

      <!-- Restore UI floating button when UI is hidden -->
      <button type="button" class="w3d-restore-ui hidden" data-w3d-act="showui">显示 UI (H)</button>
    `;

    this.container.appendChild(hud);
    this.hudEl = hud;

    // Render region tabs
    const regBox = hud.querySelector('[data-w3d="regions"]');
    WORLD_REGIONS.forEach((r) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'w3d-region-btn';
      b.dataset.region = r.id;
      b.textContent = r.name;
      b.addEventListener('click', () => {
        this.activeRegionTab = r.id;
        this._renderScenePills();
      });
      regBox.appendChild(b);
    });

    // Wire top control clicks
    hud.querySelectorAll('[data-w3d-time]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.userOverrodeEnv = true;
        this.atmosphere.setAutoCycle(false);
        this.atmosphere.setTime(btn.dataset.w3dTime);
        this._syncControlStates();
      });
    });
    hud.querySelectorAll('[data-w3d-weather]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.userOverrodeEnv = true;
        this.atmosphere.setWeather(btn.dataset.w3dWeather);
        this._syncControlStates();
      });
    });

    hud.querySelector('[data-w3d-act="moon"]').addEventListener('click', () => {
      this.atmosphere.cycleMoon();
      this._syncControlStates();
    });
    hud.querySelector('[data-w3d-act="autocycle"]').addEventListener('click', () => {
      this.atmosphere.setAutoCycle(!this.atmosphere.state.autoCycle);
      this._syncControlStates();
    });
    hud.querySelector('[data-w3d-act="music"]').addEventListener('click', () => {
      this.musicEnabled = !this.musicEnabled;
      this.audio.setMuted(!this.musicEnabled);
      if (typeof window.bgmSetMuted === 'function') {
        try { window.bgmSetMuted(!this.musicEnabled); } catch (_) {}
      }
      this._syncControlStates();
    });
    const outfits = [
      { id: 'sylvia_silver', label: '服饰: 银发' },
      { id: 'sylvia_young', label: '服饰: 幼年' },
      { id: 'sylvia_disguise', label: '服饰: 黑发旅装' },
    ];
    let outfitIdx = 0;
    hud.querySelector('[data-w3d-act="outfit"]').addEventListener('click', (e) => {
      outfitIdx = (outfitIdx + 1) % outfits.length;
      this.player.setSpriteId(outfits[outfitIdx].id);
      e.currentTarget.textContent = outfits[outfitIdx].label;
      this.notify(`切换外观：${outfits[outfitIdx].label.replace('服饰: ', '')}`);
    });
    hud.querySelector('[data-w3d-act="hideui"]').addEventListener('click', () => this.setUIHidden(true));
    hud.querySelector('[data-w3d-act="showui"]').addEventListener('click', () => this.setUIHidden(false));
    hud.querySelector('[data-w3d-act="exit"]').addEventListener('click', () => {
      if (typeof this.onExitExplorer === 'function') this.onExitExplorer();
      else this.setMode('backdrop');
    });
    hud.querySelector('[data-w3d="prompt"]').addEventListener('click', () => this.triggerActivePrompt());
    hud.querySelectorAll('[data-w3d-scroll]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const scBox = hud.querySelector('[data-w3d="scenes"]');
        if (scBox) scBox.scrollBy({ left: Number(btn.dataset.w3dScroll) || 260, behavior: 'smooth' });
      });
    });

    this._renderScenePills();
    this._syncControlStates();
    this.setMode(this.mode);
  }

  _renderScenePills() {
    if (!this.hudEl) return;
    this.hudEl.querySelectorAll('.w3d-region-btn').forEach((b) => {
      const active = b.dataset.region === this.activeRegionTab;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
      if (!active && document.activeElement === b) b.blur();
    });
    const box = this.hudEl.querySelector('[data-w3d="scenes"]');
    box.innerHTML = '';
    const list = WORLD_SCENE_LIST.filter((s) => s.region === this.activeRegionTab);
    let currentBtn = null;
    list.forEach((sc) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'w3d-scene-pill' + (sc.id === this.currentSceneId ? ' is-current' : '');
      b.dataset.sceneId = sc.id;
      const shortName = sc.name.includes('·') ? sc.name.split('·')[1].trim() : sc.name;
      b.innerHTML = `<span class="w3d-pill-dot"></span>${shortName}`;
      b.addEventListener('click', () => {
        this.transitionToScene(sc.id, 'default');
      });
      if (sc.id === this.currentSceneId) currentBtn = b;
      box.appendChild(b);
    });
    if (currentBtn) {
      requestAnimationFrame(() => {
        try { currentBtn.scrollIntoView({ behavior: 'instant', inline: 'center', block: 'nearest' }); } catch (_) {}
      });
    }
  }

  _syncControlStates() {
    if (!this.hudEl || !this.atmosphere) return;
    const st = this.atmosphere.state;
    this.hudEl.querySelectorAll('[data-w3d-time]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.w3dTime === st.timeKey);
    });
    this.hudEl.querySelectorAll('[data-w3d-weather]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.w3dWeather === st.weatherKey);
    });
    const mp = MOON_PHASES[st.moonIdx] || MOON_PHASES[0];
    this.hudEl.querySelector('[data-w3d-act="moon"]').textContent = `月相: ${mp.label}`;
    this.hudEl.querySelector('[data-w3d-act="autocycle"]').textContent = `自动昼夜: ${st.autoCycle ? '开' : '关'}`;
    this.hudEl.querySelector('[data-w3d-act="music"]').textContent = `音乐: ${this.musicEnabled ? '开' : '关'}`;
  }

  setUIHidden(hidden) {
    this.uiHidden = !!hidden;
    if (!this.hudEl) return;
    this.hudEl.classList.toggle('w3d-ui-hidden', this.uiHidden);
    this.hudEl.querySelector('[data-w3d-act="showui"]').classList.toggle('hidden', !this.uiHidden);
  }

  setMode(mode) {
    this.mode = mode === 'explorer' ? 'explorer' : 'backdrop';
    if (this.container) {
      this.container.dataset.mode = this.mode;
    }
    if (this.hudEl) {
      this.hudEl.classList.toggle('w3d-mode-explorer', this.mode === 'explorer');
      this.hudEl.classList.toggle('w3d-mode-backdrop', this.mode !== 'explorer');
    }
    if (this.player) {
      this.player.group.visible = this.mode === 'explorer';
    }
    this._handleResize();
  }

  setVisible(vis) {
    this.visible = !!vis;
    if (this.container) this.container.classList.toggle('hidden', !this.visible);
  }

  notify(msg, durationMs = 3400) {
    if (!this.hudEl || !msg) return;
    const el = this.hudEl.querySelector('[data-w3d="toast"]');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.add('hidden'), durationMs);
  }

  _showBanner(text) {
    if (!this.hudEl) return;
    const el = this.hudEl.querySelector('[data-w3d="banner"]');
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(this._bannerTimer);
    this._bannerTimer = setTimeout(() => el.classList.add('hidden'), 2100);
  }

  _bindEvents() {
    window.addEventListener('resize', () => this._handleResize());
    window.addEventListener('keydown', (e) => {
      if (!this.visible || this.mode !== 'explorer') return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const k = e.key.toLowerCase();
      this.keys[k] = true;

      if (k === 'e' || k === 'enter') {
        if (this.activePrompt) {
          e.preventDefault();
          this.triggerActivePrompt();
        }
      } else if (k === '1') {
        this.userOverrodeEnv = true; this.atmosphere.setAutoCycle(false); this.atmosphere.setTime('dawn'); this._syncControlStates();
      } else if (k === '2') {
        this.userOverrodeEnv = true; this.atmosphere.setAutoCycle(false); this.atmosphere.setTime('dusk'); this._syncControlStates();
      } else if (k === '3') {
        this.userOverrodeEnv = true; this.atmosphere.setAutoCycle(false); this.atmosphere.setTime('night'); this._syncControlStates();
      } else if (k === 'f1') { e.preventDefault(); this.userOverrodeEnv = true; this.atmosphere.setWeather('clear'); this._syncControlStates(); }
      else if (k === 'f2') { e.preventDefault(); this.userOverrodeEnv = true; this.atmosphere.setWeather('drizzle'); this._syncControlStates(); }
      else if (k === 'f3') { e.preventDefault(); this.userOverrodeEnv = true; this.atmosphere.setWeather('fog'); this._syncControlStates(); }
      else if (k === 'f4') { e.preventDefault(); this.userOverrodeEnv = true; this.atmosphere.setWeather('rain_leaves'); this._syncControlStates(); }
      else if (k === 'f5') { e.preventDefault(); this.userOverrodeEnv = true; this.atmosphere.setWeather('storm'); this._syncControlStates(); }
      else if (k === 'h') { this.setUIHidden(!this.uiHidden); }
      else if (k === 'm') { this.atmosphere.cycleMoon(); this._syncControlStates(); }
      else if (k === 'escape' && this.onExitExplorer) { this.onExitExplorer(); }
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
    });
  }

  _handleResize() {
    if (!this.renderer || !this.container) return;
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width || window.innerWidth));
    const h = Math.max(1, Math.floor(rect.height || window.innerHeight));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.atmosphere) this.atmosphere.resize(w, h);
  }

  _loadClassicScene(sceneId) {
    const cache = (window.__WORLD3D_SCENES__ = window.__WORLD3D_SCENES__ || Object.create(null));
    if (cache[sceneId]) return Promise.resolve(cache[sceneId]);
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = new URL(`js/world3d/scenes-file/${sceneId}.js`, document.baseURI).href;
      s.onload = () => {
        s.remove();
        if (cache[sceneId]) resolve(cache[sceneId]);
        else reject(new Error(`Classic scene "${sceneId}" did not register`));
      };
      s.onerror = () => {
        s.remove();
        reject(new Error(`Unable to load js/world3d/scenes-file/${sceneId}.js`));
      };
      document.head.appendChild(s);
    });
  }

  async transitionToScene(sceneId, spawnId = 'default') {
    if (this.transitioning) return;
    if (!WORLD_SCENES[sceneId]) return;
    this.transitioning = true;
    const veil = this.hudEl?.querySelector('.w3d-fade-veil');
    if (veil) veil.classList.add('is-dark');
    this.audio.playSfx('door');
    await new Promise((r) => setTimeout(r, 220));
    await this.loadScene(sceneId, { spawnId, showBanner: true });
    if (veil) veil.classList.remove('is-dark');
    this.transitioning = false;
  }

  async loadScene(sceneId, { spawnId = 'default', showBanner = false, keepEnv = false, bgCls = '' } = {}) {
    const resolvedId = WORLD_SCENES[sceneId] ? sceneId : resolveWorldSceneId(sceneId, bgCls);
    const meta = WORLD_SCENES[resolvedId];
    if (!meta || !this.mounted) return false;

    const seq = ++this.loadSeq;
    let mod = null;
    try {
      const isFileProto = typeof window !== 'undefined' && window.location && window.location.protocol === 'file:';
      if (isFileProto) {
        mod = await this._loadClassicScene(resolvedId);
      } else {
        mod = await import(`./scenes/${resolvedId}.js`);
      }
    } catch (err) {
      console.error(`[WorldStage3D] Failed to import scene "${resolvedId}":`, err);
      this.notify(`场景「${meta.name}」加载失败：${err && err.message ? err.message : err}`, 4500);
      return false;
    }
    if (seq !== this.loadSeq) return false;

    // Cleanly dispose previous scene & NPCs
    if (this.currentBuild) {
      if (this.currentBuild.group) this.scene.remove(this.currentBuild.group);
      if (typeof this.currentBuild.dispose === 'function') {
        try { this.currentBuild.dispose(); } catch (_) {}
      }
      this.currentBuild = null;
    }
    for (const npc of this.npcActors) {
      this.scene.remove(npc.actor.group);
      npc.actor.dispose();
    }
    this.npcActors = [];

    const sceneMeta = Object.assign({}, meta, mod.SCENE_META || {});
    this.currentSceneId = resolvedId;
    this.currentMeta = sceneMeta;
    this.activeRegionTab = meta.region;

    const ctx = {
      texLib: this.texLib,
      worldTex: this.worldTex,
      H: this.helpers,
      meta,
      notify: (m, ms) => this.notify(m, ms),
      playSfx: (k) => this.audio.playSfx(k),
      triggerAtmospherePulse: (o) => this.atmosphere.triggerPulse(o),
      setWeather: (w) => { this.atmosphere.setWeather(w); this._syncControlStates(); },
      setTime: (t) => { this.atmosphere.setTime(t); this._syncControlStates(); },
    };

    const built = mod.buildScene(THREE, ctx);
    this.currentBuild = built;
    if (built.group) this.scene.add(built.group);

    // Walk bounds & camera framing
    this.walkBounds = Object.assign({ minX: -16, maxX: 16, minZ: -2.4, maxZ: 2.8 }, sceneMeta.walkBounds || {});
    this.camCfg = Object.assign({ height: 4.9, dist: 14.4, fov: 36, lookY: 2.1, minX: -11, maxX: 11 }, sceneMeta.camera || {});
    this.camera.fov = this.camCfg.fov;
    this.camera.updateProjectionMatrix();

    // Spawn player cleanly at matching arrival portal or default
    const sp = (built.spawns && (built.spawns[spawnId] || built.spawns.default)) || [0, 0.5];
    this.playerPos.set(
      THREE.MathUtils.clamp(sp[0], this.walkBounds.minX + 0.4, this.walkBounds.maxX - 0.4),
      0,
      THREE.MathUtils.clamp(sp[1], this.walkBounds.minZ + 0.2, this.walkBounds.maxZ - 0.2)
    );
    this.player.group.position.copy(this.playerPos);
    this.camX = THREE.MathUtils.clamp(this.playerPos.x, this.camCfg.minX, this.camCfg.maxX);

    // Optional cameos / scene NPCs
    if (Array.isArray(built.npcs)) {
      for (const nd of built.npcs) {
        const actor = createSpriteActor(THREE, { spriteId: nd.spriteId || 'beatrice', height: nd.height || 2.35, name: nd.name });
        actor.group.position.set(nd.x, 0, nd.z);
        if (nd.facing) actor.setFacing(nd.facing);
        this.scene.add(actor.group);
        this.npcActors.push({ def: nd, actor });
      }
    }

    // Atmosphere defaults (respect bg-night override when synced from story)
    let initTime = sceneMeta.defaultTime || 'dawn';
    if (String(bgCls || '').includes('bg-night')) initTime = 'night';
    this.atmosphere.configureForScene({
      isInterior: !!sceneMeta.isInterior,
      defaultTime: initTime,
      defaultWeather: sceneMeta.defaultWeather || 'clear',
      leafType: sceneMeta.leafType || 'maple',
      keepUserOverride: keepEnv && this.userOverrodeEnv,
    });

    // Sync HUD text
    if (this.hudEl) {
      this.hudEl.querySelector('[data-w3d="title"]').textContent = sceneMeta.name;
      this.hudEl.querySelector('[data-w3d="subtitle"]').textContent = sceneMeta.subtitle || '';
      const innList = (sceneMeta.innovations || []).slice(0, 2).join(' · ');
      const portalCnt = (built.portals || []).length;
      const interCnt = (built.interactables || []).length;
      this.hudEl.querySelector('[data-w3d="meta"]').textContent =
        `连通出口 ${portalCnt} · 微交互 ${interCnt}${innList ? ' · 创意亮点: ' + innList : ''}`;
      this._renderScenePills();
      this._syncControlStates();
    }

    if (showBanner) this._showBanner(`踏入 · ${sceneMeta.name}`);

    // Play matching game BGM in Explorer mode
    if (this.mode === 'explorer' && this.musicEnabled && meta.bgm && typeof window.bgmPlayType === 'function') {
      try { window.bgmPlayType(meta.bgm); } catch (_) {}
    }

    if (typeof this.onSceneChanged === 'function') {
      this.onSceneChanged(resolvedId, sceneMeta);
    }
    return true;
  }

  /** Sync 3D backdrop seamlessly with game.js story / roam state */
  syncFromGame({ locId, bgCls, ageY, alias, season } = {}) {
    if (!this.mounted) return;
    if (this.mode === 'explorer') return; // don't interrupt active world tour
    const targetId = resolveWorldSceneId(locId, bgCls);
    // Sync Sylvia outfit automatically
    if (alias) this.player?.setSpriteId('sylvia_disguise');
    else if ((ageY || 0) < 8) this.player?.setSpriteId('sylvia_young');
    else this.player?.setSpriteId('sylvia_silver');

    if (targetId !== this.currentSceneId) {
      this.loadScene(targetId, { spawnId: 'default', showBanner: false, keepEnv: false, bgCls });
    } else if (String(bgCls || '').includes('bg-night')) {
      this.atmosphere.setTime('night');
    } else if (season === 3 && !this.currentMeta?.isInterior) {
      this.atmosphere.setWeather('rain_leaves');
    }
  }

  triggerActivePrompt() {
    if (!this.activePrompt) return;
    const { type, item } = this.activePrompt;
    if (type === 'portal') {
      this.transitionToScene(item.to, item.spawnId || ('from_' + this.currentSceneId));
    } else if (type === 'interactable') {
      if (typeof item.onInteract === 'function') {
        item.onInteract({
          notify: (m, ms) => this.notify(m, ms),
          playSfx: (k) => this.audio.playSfx(k),
          triggerAtmospherePulse: (o) => this.atmosphere.triggerPulse(o),
          setWeather: (w) => { this.atmosphere.setWeather(w); this._syncControlStates(); },
          setTime: (t) => { this.atmosphere.setTime(t); this._syncControlStates(); },
          playerPos: this.playerPos,
        });
      }
    } else if (type === 'npc') {
      this.audio.playSfx('paper');
      this.notify(`${item.name}：「${item.greeting || '这里的风景很适合发呆呢。'}」`, 4200);
    }
  }

  _updatePlayerAndProximity(dt, env) {
    if (this.mode !== 'explorer') return;
    let dx = 0, dz = 0;
    if (this.keys['a'] || this.keys['arrowleft']) dx -= 1;
    if (this.keys['d'] || this.keys['arrowright']) dx += 1;
    if (this.keys['w'] || this.keys['arrowup']) dz -= 1;
    if (this.keys['s'] || this.keys['arrowdown']) dz += 1;

    const moving = dx !== 0 || dz !== 0;
    const sprinting = !!(this.keys['shift'] && moving);
    if (moving) {
      const len = Math.hypot(dx, dz) || 1;
      const spd = sprinting ? 9.4 : 5.4;
      this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x + (dx / len) * spd * dt, this.walkBounds.minX, this.walkBounds.maxX);
      this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z + (dz / len) * spd * dt, this.walkBounds.minZ, this.walkBounds.maxZ);
      if (dx !== 0) this.player.setFacing(dx);
      this.stepTimer += dt * (sprinting ? 1.55 : 1.0);
      if (this.stepTimer >= 0.36) {
        this.stepTimer = 0;
        this.audio.playSfx('step');
      }
    }
    this.player.group.position.copy(this.playerPos);
    this.player.update(dt, this.elapsed, { moving, sprinting, env });

    // Smooth camera follow
    const targetCamX = THREE.MathUtils.clamp(this.playerPos.x, this.camCfg.minX, this.camCfg.maxX);
    this.camX += (targetCamX - this.camX) * (1 - Math.exp(-dt * 5.2));
    this.camera.position.set(this.camX, this.camCfg.height, this.camCfg.dist + this.playerPos.z * 0.25);
    this.camera.lookAt(this.camX, this.camCfg.lookY, 0);

    // Find closest portal / interactable / NPC
    let best = null;
    let bestDist = Infinity;
    const px = this.playerPos.x, pz = this.playerPos.z;

    if (this.currentBuild) {
      for (const inter of this.currentBuild.interactables || []) {
        const d = Math.hypot(px - inter.x, pz - inter.z);
        const r = inter.radius || 2.1;
        if (d < r && d < bestDist) {
          bestDist = d;
          best = { type: 'interactable', item: inter, text: inter.prompt || `按 [E] ${inter.label}` };
        }
      }
      for (const p of this.currentBuild.portals || []) {
        const d = Math.hypot(px - p.x, pz - p.z);
        const r = p.radius || 2.2;
        if (d < r && d < bestDist) {
          bestDist = d;
          best = { type: 'portal', item: p, text: p.prompt || `按 [E] ${p.label}` };
        }
      }
    }
    for (const n of this.npcActors) {
      const d = Math.hypot(px - n.def.x, pz - n.def.z);
      if (d < 2.2 && d < bestDist) {
        bestDist = d;
        best = { type: 'npc', item: n.def, text: `按 [E] 与 ${n.def.name} 交谈` };
      }
    }

    this.activePrompt = best;
    const pEl = this.hudEl?.querySelector('[data-w3d="prompt"]');
    if (pEl) {
      if (best) {
        pEl.textContent = `✦ ${best.text}`;
        pEl.classList.remove('hidden');
      } else {
        pEl.classList.add('hidden');
      }
    }
  }

  _loop(ts) {
    this.rafId = requestAnimationFrame((t) => this._loop(t));
    if (!this.visible) { this.lastTs = ts; return; }
    const dt = Math.min((ts - this.lastTs) / 1000, 0.08);
    this.lastTs = ts;
    this.elapsed += dt;

    // Gentle parallax breathing camera in backdrop story mode
    if (this.mode !== 'explorer') {
      const swayX = Math.sin(this.elapsed * 0.22) * 1.4;
      const swayY = Math.cos(this.elapsed * 0.18) * 0.14;
      this.camX = THREE.MathUtils.clamp(swayX, this.camCfg.minX, this.camCfg.maxX);
      this.camera.position.set(this.camX, this.camCfg.height + swayY, this.camCfg.dist);
      this.camera.lookAt(this.camX * 0.65, this.camCfg.lookY, 0);
    }

    const env = this.atmosphere.update(dt, this.elapsed, this.camX);
    env.playerX = this.playerPos.x;
    env.playerZ = this.playerPos.z;

    this._updatePlayerAndProximity(dt, env);

    for (const n of this.npcActors) {
      n.actor.update(dt, this.elapsed, { moving: false, sprinting: false, env });
    }
    if (this.currentBuild && typeof this.currentBuild.update === 'function') {
      this.currentBuild.update(dt, this.elapsed, env);
    }

    this.atmosphere.render();
  }

  getState() {
    return {
      mounted: this.mounted,
      mode: this.mode,
      sceneId: this.currentSceneId,
      sceneCount: WORLD_SCENE_LIST.length,
      time: this.atmosphere?.state.timeKey,
      weather: this.atmosphere?.state.weatherKey,
      portals: (this.currentBuild?.portals || []).map((p) => p.to),
      interactables: (this.currentBuild?.interactables || []).map((i) => i.id),
      graphValid: validateWorldGraph().ok,
    };
  }
}

const instance = new WorldStage3DController();
if (typeof window !== 'undefined') {
  window.WorldStage3D = instance;
}
export default instance;
export { WORLD_REGIONS, WORLD_SCENES, WORLD_SCENE_LIST, resolveWorldSceneId, validateWorldGraph };
